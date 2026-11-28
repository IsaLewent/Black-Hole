attribute float aSize;
attribute float aSeed;

uniform float uTime;
uniform float uSize;
uniform float uPixelRatio;
uniform float uColorIntensity;
uniform float uTwinkleStrength;
uniform float uTwinkleSpeed;

varying vec3 vColor;
varying float vBrightness;

// Curated Harvard O-B-A-F-G-K-M blackbody spectral palette
vec3 getSpectralColor(float t) {
    if (t < 0.20) {
        // O & B: Hot sapphire-blue to ice-cyan supergiants
        return mix(vec3(0.55, 0.74, 1.0), vec3(0.80, 0.90, 1.0), t / 0.20);
    } else if (t < 0.68) {
        // A & F: Crisp starlight white
        return mix(vec3(0.92, 0.96, 1.0), vec3(1.0, 0.98, 0.94), (t - 0.20) / 0.48);
    } else if (t < 0.88) {
        // G & K: Warm champagne to golden amber
        return mix(vec3(1.0, 0.90, 0.74), vec3(1.0, 0.76, 0.52), (t - 0.68) / 0.20);
    } else {
        // M: Soft rose-coral red giants
        return mix(vec3(1.0, 0.68, 0.54), vec3(1.0, 0.56, 0.52), (t - 0.88) / 0.12);
    }
}

void main() {
    vec4 viewPosition = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * viewPosition;

    // Power-law star size: ~82% crisp pinpoint dust (1.0-1.5px), ~18% multi-pixel bright stars (up to ~4.2px)
    float basePx = mix(1.05, 4.2, aSize);
    float perspective = clamp(520.0 / max(-viewPosition.z, 1.0), 0.65, 1.55);
    gl_PointSize = basePx * uSize * uPixelRatio * perspective;

    // Spectral color temperature
    vec3 spectral = getSpectralColor(aSeed);
    vColor = mix(vec3(1.0), spectral, uColorIntensity);

    // Calm, organic dual-wave scintillation computed per-vertex (zero fragment trig cost)
    float phaseA = aSeed * 62.83185;
    float phaseB = fract(aSeed * 19.31) * 62.83185;
    float freq = uTwinkleSpeed * (0.65 + fract(aSeed * 7.73) * 0.9);
    float shimmer = sin(uTime * freq + phaseA) * cos(uTime * freq * 0.47 + phaseB);
    float twinkle = 1.0 + shimmer * uTwinkleStrength * mix(0.48, 0.22, aSize);

    // Magnitude brightness hierarchy (faint cosmic dust to subtle HDR jewel stars)
    vBrightness = mix(0.42, 1.45, pow(aSize, 0.65)) * twinkle;
}
