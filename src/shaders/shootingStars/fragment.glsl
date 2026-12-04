uniform float uTime;
uniform float uBrightness;
uniform vec3 uHeadColor;
uniform vec3 uTailColor;

varying vec2 vUv;
varying float vAgeNorm;
varying float vHeadAlive;
varying float vPathEnvelope;
varying vec2 vHeadLocal;
varying float vAheadMask;
varying float vSeed;

void main() {
    float across = abs(vUv.y - 0.5) * 2.0;

    // 1. Stationary Lingering Ionization Trail (decays smoothly over time after star passes)
    float timeDecay = pow(1.0 - vAgeNorm, 2.3);

    // Sharp glowing plasma filament + soft atmospheric afterglow sheath
    float filament = exp(-across * across * 20.0);
    float sheath = exp(-across * across * 4.2) * (1.0 - across);

    // Subtle cosmic dust shimmer as the wake dissipates into deep space
    float shimmerWave = 0.84 + 0.32 * sin(vUv.x * 34.0 + vSeed * 47.0 - uTime * 2.6)
                                    * cos(vUv.x * 17.0 - vSeed * 23.0 + uTime * 1.5);
    float wispBreakup = mix(1.0, clamp(shimmerWave, 0.42, 1.22), smoothstep(0.25, 0.95, vAgeNorm));

    float trailIntensity = (filament * 1.3 + sheath * 0.52)
                         * timeDecay * vPathEnvelope * vAheadMask * wispBreakup;

    vec3 trailColor = mix(uHeadColor, uTailColor, smoothstep(0.0, 0.38, vAgeNorm));

    // 2. Blazing Circular Gliding Star Head
    float headDist = length(vHeadLocal);
    float headCore = exp(-headDist * headDist * 6.8) * vHeadAlive;
    float headGlow = exp(-headDist * headDist * 1.2) * smoothstep(2.1, 0.0, headDist) * vHeadAlive;
    float headIntensity = headCore * 2.6 + headGlow * 0.85;

    vec3 color = trailColor * trailIntensity + mix(uTailColor, uHeadColor, 0.85) * headIntensity;
    float alpha = clamp(trailIntensity * 0.95 + headIntensity, 0.0, 1.0);

    if (alpha < 0.003) discard;

    gl_FragColor = vec4(color * uBrightness, alpha);
}
