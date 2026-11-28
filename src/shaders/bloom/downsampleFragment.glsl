uniform sampler2D uInputTexture;
uniform vec2 uTexelSize;
uniform float uThreshold;

varying vec2 vUv;

vec3 extractSoftHdr(vec3 c, float threshold) {
    float brightness = max(c.r, max(c.g, c.b));
    float knee = threshold * 0.5;
    float soft = clamp(brightness - threshold + knee, 0.0, 2.0 * knee);
    soft = (soft * soft) / (4.0 * knee + 1e-4);
    float contribution = max(soft, brightness - threshold) / max(brightness, 1e-4);
    vec3 hdr = c * contribution;
    // Dampen extreme spikes to prevent particle fireflies
    return hdr / (1.0 + max(hdr.r, max(hdr.g, hdr.b)) * 0.25);
}

void main() {
    // 5-tap Dual-Kawase downsample (hardware bilinear gives smooth 16-texel footprint)
    vec2 h = uTexelSize * 1.5;
    vec3 c0 = extractSoftHdr(texture2D(uInputTexture, vUv).rgb, uThreshold) * 0.5;
    vec3 c1 = extractSoftHdr(texture2D(uInputTexture, vUv + vec2(-h.x, -h.y)).rgb, uThreshold) * 0.125;
    vec3 c2 = extractSoftHdr(texture2D(uInputTexture, vUv + vec2( h.x, -h.y)).rgb, uThreshold) * 0.125;
    vec3 c3 = extractSoftHdr(texture2D(uInputTexture, vUv + vec2(-h.x,  h.y)).rgb, uThreshold) * 0.125;
    vec3 c4 = extractSoftHdr(texture2D(uInputTexture, vUv + vec2( h.x,  h.y)).rgb, uThreshold) * 0.125;

    gl_FragColor = vec4(c0 + c1 + c2 + c3 + c4, 1.0);
}
