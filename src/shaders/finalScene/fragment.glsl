uniform sampler2D uSpaceTexture;
uniform sampler2D uDistortionTexture;
uniform sampler2D uBloomTexture;
uniform vec2 uBlackHolePosition;
uniform float uDistortionStrength;
uniform float uFilmicStrength;
uniform float uRedshiftStrength;
uniform float uGlowStrength;

varying vec2 vUv;

// Highlight-preserving filmic roll-off:
// Leaves darks, stars, nebula, and midtones (< 0.68) 100% untouched while
// smoothly compressing blown-out HDR (> 1.0) plasma highlights to reveal inner disc filaments.
vec3 applyFilmicHighlights(vec3 col, float strength) {
    const float knee = 0.68;
    vec3 under = min(col, vec3(knee));
    vec3 over = max(col - vec3(knee), vec3(0.0));
    vec3 shoulder = under + (1.0 - knee) * (1.0 - exp(-over * 1.45));

    float peak = max(col.r, max(col.g, col.b));
    float luma = dot(shoulder, vec3(0.2126, 0.7152, 0.0722));
    shoulder = mix(shoulder, vec3(luma), smoothstep(1.4, 5.0, peak) * 0.28);

    return mix(clamp(col, 0.0, 1.0), shoulder, strength);
}

void main() {
    vec4 distortionColor = texture2D(uDistortionTexture, vUv);
    float distortionIntensity = distortionColor.r;

    vec2 towardCenter = vUv - uBlackHolePosition;
    towardCenter *= -distortionIntensity * uDistortionStrength;

    vec2 distortedUv = vUv + towardCenter;
    vec3 spaceColor = texture2D(uSpaceTexture, distortedUv).rgb;

    // Soft HDR Corona sampled smoothly across the lensed field
    vec2 bloomUv = mix(distortedUv, vUv, 0.35);
    vec3 bloomColor = texture2D(uBloomTexture, bloomUv).rgb * uGlowStrength;
    vec3 hdrColor = spaceColor + bloomColor;

    // Relativistic Gravitational Redshift deep inside the potential well (zero spatial RGB fringe)
    float wellFactor = smoothstep(0.22, 0.92, distortionIntensity) * uRedshiftStrength;
    float luma = dot(hdrColor, vec3(0.2126, 0.7152, 0.0722));
    vec3 redshifted = vec3(
        hdrColor.r * 1.16 + luma * 0.12,
        hdrColor.g * 0.84,
        hdrColor.b * 0.70
    );
    hdrColor = mix(hdrColor, redshifted, wellFactor);

    vec3 finalColor = applyFilmicHighlights(hdrColor, uFilmicStrength);

    gl_FragColor = vec4(finalColor, 1.0);
}
