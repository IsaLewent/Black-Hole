attribute vec3 aStartDir;
attribute vec3 aTangentDir;
attribute vec4 aTiming; // x: spawnTime, y: arcRand [-1..1], z: speedRand [-1..1], w: randomSeed [0..1]

uniform float uTime;
uniform float uSpeed;
uniform float uSpeedRandomness;
uniform float uArcLength;
uniform float uArcRandomness;
uniform float uTrailFade;
uniform float uHeadSize;

varying vec2 vUv;
varying float vAgeNorm;
varying float vHeadAlive;
varying float vPathEnvelope;
varying vec2 vHeadLocal;
varying float vAheadMask;
varying float vSeed;

void main() {
    float spawnTime = aTiming.x;
    float arcRand = aTiming.y;
    float speedRand = aTiming.z;
    float seed = aTiming.w;

    float radius = mix(310.0, 460.0, fract(seed * 7.13));
    float arcScale = max(0.18, 1.0 + arcRand * uArcRandomness);
    float speedScale = max(0.22, 1.0 + speedRand * uSpeedRandomness);

    float tau = uTime - spawnTime;
    float totalArc = max(uArcLength * arcScale, 0.03);
    float flightDur = totalArc / max(uSpeed * speedScale, 0.02);
    float fadeDur = max(uTrailFade * (0.85 + 0.3 * fract(seed * 13.37)), 0.08);
    float totalLife = flightDur + fadeDur;

    // Cull inactive or finished shooting star slots outside clip space (0 fragment cost)
    if (tau <= 0.0 || tau >= totalLife) {
        gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
        vAgeNorm = 1.0;
        vHeadAlive = 0.0;
        vPathEnvelope = 0.0;
        vHeadLocal = vec2(10.0);
        vAheadMask = 0.0;
        vUv = uv;
        vSeed = seed;
        return;
    }

    // Current parametric head position along the great-circle arc [0..1]
    float sHead = clamp(tau / flightDur, 0.0, 1.0);
    // Oldest still-visible tail position where lingering wake reaches fadeDur
    float sTail = clamp((tau - fadeDur) / flightDur, 0.0, 1.0);

    float halfWidth = uHeadSize * (radius / 380.0) * (0.80 + 0.40 * seed);
    float headPad = (halfWidth * 2.6) / max(radius * totalArc, 0.1);
    float sMax = min(1.0 + headPad, sHead + headPad);

    // Concentrate all ribbon segments onto the currently visible [sTail, sMax] interval
    float s = mix(sTail, sMax, uv.x);
    float sClamped = clamp(s, 0.0, 1.0);

    // Exact great-circle position and tangent on the background sky shell
    float theta = s * totalArc;
    float cosT = cos(theta);
    float sinT = sin(theta);
    vec3 dir = normalize(cosT * aStartDir + sinT * aTangentDir);
    vec3 tangent = normalize(-sinT * aStartDir + cosT * aTangentDir);
    vec3 centerPos = dir * radius;

    // Exact age of the stationary trail point since the meteor head passed through it
    float pointPassTime = min(s, sHead) * flightDur;
    float ageNorm = clamp((tau - pointPassTime) / fadeDur, 0.0, 1.0);

    // Camera-facing 3D billboard ribbon normal (visible cleanly from every orbit angle)
    vec3 viewDir = normalize(cameraPosition - centerPos);
    vec3 sideDir = normalize(cross(tangent, viewDir) + vec3(1e-5));

    // Ionized wake gently disperses/widens as it ages over time
    float wakeDispersion = mix(1.0, 1.45, ageNorm);
    float acrossWorld = position.y * 2.0 * halfWidth * wakeDispersion;
    vec3 worldPos = centerPos + sideDir * acrossWorld;

    gl_Position = projectionMatrix * viewMatrix * vec4(worldPos, 1.0);

    // Euclidean local coordinates around the moving meteor head (in units of halfWidth)
    float alongWorld = (s - sHead) * totalArc * radius;
    vHeadLocal = vec2(alongWorld / max(halfWidth, 1e-4), acrossWorld / max(halfWidth, 1e-4));
    vAheadMask = 1.0 - smoothstep(-0.1, 0.15, vHeadLocal.x);

    // Smooth atmospheric entry ignition and terminal burnout of the meteor head
    float entryIgnition = smoothstep(0.0, flightDur * 0.16, tau);
    float burnout = 1.0 - smoothstep(flightDur * 0.78, flightDur, tau);
    vHeadAlive = entryIgnition * burnout;

    // Natural taper at both ends of the sky trajectory so lingering trails never look blunt
    vPathEnvelope = smoothstep(0.0, 0.09, sClamped) * (1.0 - smoothstep(0.86, 1.0, sClamped));
    vAgeNorm = ageNorm;
    vUv = uv;
    vSeed = seed;
}
