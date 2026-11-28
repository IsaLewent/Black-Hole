uniform sampler2D uInputTexture;
uniform vec2 uTexelSize;
uniform float uRadius;

varying vec2 vUv;

void main() {
    // 8-tap Dual-Kawase tent upsample/blur for a wide, silky corona
    vec2 d = uTexelSize * uRadius;

    vec3 sum = vec3(0.0);
    sum += texture2D(uInputTexture, vUv + vec2(-d.x * 2.0, 0.0)).rgb;
    sum += texture2D(uInputTexture, vUv + vec2(-d.x,       d.y)).rgb * 2.0;
    sum += texture2D(uInputTexture, vUv + vec2( 0.0,       d.y * 2.0)).rgb;
    sum += texture2D(uInputTexture, vUv + vec2( d.x,       d.y)).rgb * 2.0;
    sum += texture2D(uInputTexture, vUv + vec2( d.x * 2.0, 0.0)).rgb;
    sum += texture2D(uInputTexture, vUv + vec2( d.x,      -d.y)).rgb * 2.0;
    sum += texture2D(uInputTexture, vUv + vec2( 0.0,      -d.y * 2.0)).rgb;
    sum += texture2D(uInputTexture, vUv + vec2(-d.x,      -d.y)).rgb * 2.0;

    gl_FragColor = vec4(sum * (1.0 / 12.0), 1.0);
}
