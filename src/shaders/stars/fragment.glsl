varying vec3 vColor;
varying float vBrightness;

void main() {
    float dist = length(gl_PointCoord - vec2(0.5)) * 2.0;
    if (dist > 1.0) discard;

    // Pinpoint jewel core + smooth Airy halo falloff
    float core = exp(-dist * dist * 7.0);
    float edge = 1.0 - smoothstep(0.0, 1.0, dist);
    float alpha = clamp(core * 0.88 + edge * edge * 0.34, 0.0, 1.0);

    vec3 starColor = mix(vColor, vec3(1.0), core * 0.42) * vBrightness;

    gl_FragColor = vec4(starColor, alpha);
}
