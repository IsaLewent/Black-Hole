import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import gsap from "gsap";
import { inject } from "@vercel/analytics";

//* Shaders
import starsVertexShader from "./shaders/stars/vertex.glsl";
import starsFragmentShader from "./shaders/stars/fragment.glsl";

import noisesVertexShader from "./shaders/noises/vertex.glsl";
import noisesFragmentShader from "./shaders/noises/fragment.glsl";

import blackHoleDiscVertexShader from "./shaders/blackHoleDisc/vertex.glsl";
import blackHoleDiscFragmentShader from "./shaders/blackHoleDisc/fragment.glsl";

import blackHoleParticlesVertexShader from "./shaders/blackHoleParticles/vertex.glsl";
import blackHoleParticlesFragmentShader from "./shaders/blackHoleParticles/fragment.glsl";

import blackHoleDistortionActiveVertexShader from "./shaders/blackHoleDistortionActive/vertex.glsl";
import blackHoleDistortionActiveFragmentShader from "./shaders/blackHoleDistortionActive/fragment.glsl";

import blackHoleDistortionMaskVertexShader from "./shaders/blackHoleDistortionMask/vertex.glsl";
import blackHoleDistortionMaskFragmentShader from "./shaders/blackHoleDistortionMask/fragment.glsl";

import blackHoleFinalSceneVertexShader from "./shaders/finalScene/vertex.glsl";
import blackHoleFinalSceneFragmentShader from "./shaders/finalScene/fragment.glsl";

import bloomDownsampleFragmentShader from "./shaders/bloom/downsampleFragment.glsl";
import bloomUpsampleFragmentShader from "./shaders/bloom/upsampleFragment.glsl";

import nebulaVertexShader from "./shaders/nebula/vertex.glsl";
import nebulaFragmentShader from "./shaders/nebula/fragment.glsl";

inject();

//? Mobile or Tablet Detection
const isMobile =
    (/Android|iPhone|iPod|Mobi/i.test(navigator.userAgent) ||
        window.matchMedia("(pointer: coarse)").matches) &&
    Math.min(window.innerWidth, window.innerHeight) <= 768;

//? UI Parameters
const params = {
    starsSize: 1.0,
    starsColorIntensity: 0.88,
    starsTwinkleStrength: 0.45,
    starsTwinkleSpeed: 1.6,
    particlesSize: isMobile ? 53.2 : 39.2,

    brightness: isMobile ? 3.1 : 6.0,
    uvXTimeFrequency: 0.26,
    uvYTimeFrequency: 0.17,
    particlesSpeed: isMobile ? 19.0 : 15.9,

    innerColor: isMobile ? "#ece5ed" : "#fff9f9",
    outerColor: isMobile ? "#1f19cc" : "#1510a7",

    distortionStrength: 2.0,
    distortionRadius: 0.2,
    distortionInnerValue: 1.4,

    filmicStrength: 0.22,
    redshiftStrength: 0.35,
    glowStrength: 0.15,
    glowRadius: 1.0,
    glowThreshold: isMobile ? 0.82 : 2.04,

    nebulaColorA: "#ab81ff",
    nebulaColorB: "#db4298",
    nebulaIntensity: 0.24,
    nebulaScale: 2.32,

    dopplerStrength: isMobile ? 0.98 : 0.72,
    dopplerColorShift: isMobile ? 0.36 : 0.87,
    spinDirection: isMobile ? -0.24 : -0.46,

    introDuration: 3.6,
    introEase: "expo.inOut",
    introDynamicFov: true,
    introStartFov: 30,
    introEndFov: 55,
};

//? Canvas & Scenes
const canvas = document.querySelector("canvas.webgl");
const spaceScene = new THREE.Scene();
const distortionScene = new THREE.Scene();
const finalScene = new THREE.Scene();

//? Sizes
const sizes = {
    width: window.innerWidth,
    height: window.innerHeight,
    pixelRatio: Math.min(window.devicePixelRatio, isMobile ? 1.25 : 2),
};

//? Cameras
const camera = new THREE.PerspectiveCamera(45, sizes.width / sizes.height, 0.1, 1000);
camera.position.set(-0.9950781030013188, 5.4978031828700376, 11.536204514917294);
camera.rotation.set(-0.44472812594572336, -0.07770975381383101, -0.03697996976497322);
spaceScene.add(camera);

const finalCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

//? Controls
const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;

//* GSAP Cinematic Camera Intro (Smooth Swooping Curve + Dynamic FOV)
const cameraCurve = new THREE.CatmullRomCurve3(
    [
        new THREE.Vector3(-18.0, 16.5, 22.0),
        new THREE.Vector3(-12.5, 8.2, 18.5),
        new THREE.Vector3(-5.5, 3.0, 14.2),
        new THREE.Vector3(-1.2, 2.0, 12.2),
        new THREE.Vector3(0.0, 2.2, 11.2),
    ],
    false,
    "centripetal",
    0.5,
);

const lookAtCurve = new THREE.CatmullRomCurve3(
    [
        new THREE.Vector3(2.8, 1.6, 0.0),
        new THREE.Vector3(1.0, 0.5, 0.0),
        new THREE.Vector3(0.0, 0.0, 0.0),
    ],
    false,
    "centripetal",
    0.5,
);

const introState = { progress: 0 };
const introTempPos = new THREE.Vector3();
const introTempLook = new THREE.Vector3();
let introTween = null;

const applyCameraIntro = (t) => {
    cameraCurve.getPointAt(t, introTempPos);
    lookAtCurve.getPointAt(t, introTempLook);
    camera.position.copy(introTempPos);
    camera.lookAt(introTempLook);

    const targetFov = params.introDynamicFov
        ? THREE.MathUtils.lerp(params.introStartFov, params.introEndFov, t)
        : 45;
    if (Math.abs(camera.fov - targetFov) > 0.01) {
        camera.fov = targetFov;
        camera.updateProjectionMatrix();
    }
};

const playCameraIntro = () => {
    if (introTween) introTween.kill();
    controls.enabled = false;
    introState.progress = 0;
    applyCameraIntro(0);

    introTween = gsap.to(introState, {
        progress: 1,
        duration: params.introDuration,
        ease: params.introEase,
        onUpdate: () => {
            applyCameraIntro(introState.progress);
        },
        onComplete: () => {
            controls.target.set(0, 0, 0);
            controls.update();
            controls.enabled = true;
        },
    });
};

//* Stars (3D Depth Shell + Astrophysical Magnitude & Spectral Seed)
const starsGeometry = new THREE.BufferGeometry();
const starsCount = isMobile ? 12000 : 50000;
const starsPosition = new Float32Array(starsCount * 3);
const starsMagnitude = new Float32Array(starsCount);
const starsSeed = new Float32Array(starsCount);

for (let i = 0; i < starsCount; i++) {
    const i3 = i * 3;
    const theta = Math.random() * 2 * Math.PI;
    const phi = Math.acos(2 * Math.random() - 1);
    const radius = 300 + Math.random() * 380;
    const sinPhi = Math.sin(phi);

    starsPosition[i3 + 0] = radius * sinPhi * Math.cos(theta);
    starsPosition[i3 + 1] = radius * sinPhi * Math.sin(theta);
    starsPosition[i3 + 2] = radius * Math.cos(phi);

    // Power-law distribution: vast majority crisp dust stars, rare bright jewel stars
    starsMagnitude[i] = Math.pow(Math.random(), 5.5);
    starsSeed[i] = Math.random();
}
starsGeometry.setAttribute("position", new THREE.BufferAttribute(starsPosition, 3));
starsGeometry.setAttribute("aSize", new THREE.BufferAttribute(starsMagnitude, 1));
starsGeometry.setAttribute("aSeed", new THREE.BufferAttribute(starsSeed, 1));

const starsMaterial = new THREE.ShaderMaterial({
    uniforms: {
        uTime: { value: 0.0 },
        uSize: { value: params.starsSize },
        uPixelRatio: { value: sizes.pixelRatio },
        uColorIntensity: { value: params.starsColorIntensity },
        uTwinkleStrength: { value: params.starsTwinkleStrength },
        uTwinkleSpeed: { value: params.starsTwinkleSpeed },
    },
    vertexShader: starsVertexShader,
    fragmentShader: starsFragmentShader,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
});

const stars = new THREE.Points(starsGeometry, starsMaterial);
stars.frustumCulled = false;
spaceScene.add(stars);

//? Renderer (initialized early so procedural textures bake once and dispose helpers)
const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: false,
    powerPreference: "high-performance",
});
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.setSize(sizes.width, sizes.height);
renderer.setPixelRatio(sizes.pixelRatio);
renderer.setClearColor("#000000");

//? One-Time Procedural Noise Texture Bake (disposes temporary mesh/material after bake)
const noiseRenderTarget = new THREE.WebGLRenderTarget(256, 256, {
    generateMipmaps: false,
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    wrapS: THREE.RepeatWrapping,
    wrapT: THREE.RepeatWrapping,
    depthBuffer: false,
});

{
    const noiseScene = new THREE.Scene();
    const noiseCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.0, 10);
    noiseCamera.position.set(0, 0, 1);
    const noiseGeometry = new THREE.PlaneGeometry(2, 2);
    const noiseMaterial = new THREE.ShaderMaterial({
        vertexShader: noisesVertexShader,
        fragmentShader: noisesFragmentShader,
    });
    noiseScene.add(new THREE.Mesh(noiseGeometry, noiseMaterial));

    renderer.setRenderTarget(noiseRenderTarget);
    renderer.render(noiseScene, noiseCamera);
    renderer.setRenderTarget(null);

    noiseGeometry.dispose();
    noiseMaterial.dispose();
}

const noiseTexture = noiseRenderTarget.texture;

//? Black Hole Accretion Disc
const discGeometry = new THREE.CylinderGeometry(5, 1, 0, 128, 32, true);
const discMaterial = new THREE.ShaderMaterial({
    vertexShader: blackHoleDiscVertexShader,
    fragmentShader: blackHoleDiscFragmentShader,
    uniforms: {
        uNoiseTexture: { value: noiseTexture },
        uTime: { value: 0.0 },
        uInnerColor: { value: new THREE.Color(params.innerColor) },
        uOuterColor: { value: new THREE.Color(params.outerColor) },
        uBrightness: { value: params.brightness },
        uvXTimeFrequency: { value: params.uvXTimeFrequency },
        uvYTimeFrequency: { value: params.uvYTimeFrequency },
        uDopplerStrength: { value: params.dopplerStrength },
        uDopplerColorShift: { value: params.dopplerColorShift },
        uSpinDirection: { value: params.spinDirection },
    },
    side: THREE.DoubleSide,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
});
const disc = new THREE.Mesh(discGeometry, discMaterial);
disc.rotation.x = Math.PI;
spaceScene.add(disc);

//* Black Hole Particles
const particlesCount = isMobile ? 25000 : 70000;
const particlesGeometry = new THREE.BufferGeometry();
const particlesPosition = new Float32Array(particlesCount * 3);
const particlesDistance = new Float32Array(particlesCount);
const particlesAngle = new Float32Array(particlesCount);
const particlesSize = new Float32Array(particlesCount);

for (let i = 0; i < particlesCount; i++) {
    const i3 = i * 3;
    particlesDistance[i] = 1.0 + Math.pow(Math.random(), 2.0) * 4.0;
    particlesAngle[i] = Math.random() * Math.PI * 2;
    particlesSize[i] = Math.random();

    const randomY = Math.pow(Math.random(), 3) * (Math.random() < 0.5 ? 1 : -1);
    particlesPosition[i3 + 1] = randomY * 0.05;
}
particlesGeometry.setAttribute("position", new THREE.BufferAttribute(particlesPosition, 3));
particlesGeometry.setAttribute("aDistance", new THREE.BufferAttribute(particlesDistance, 1));
particlesGeometry.setAttribute("aAngle", new THREE.BufferAttribute(particlesAngle, 1));
particlesGeometry.setAttribute("aSize", new THREE.BufferAttribute(particlesSize, 1));
// Explicit world-space radius prevents premature frustum culling while x/z are computed in vertex shader
particlesGeometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, 0), 5.5);

const particlesMaterial = new THREE.ShaderMaterial({
    vertexShader: blackHoleParticlesVertexShader,
    fragmentShader: blackHoleParticlesFragmentShader,
    uniforms: {
        uTime: { value: 0.0 },
        uSize: { value: params.particlesSize },
        uParticlesSpeed: { value: params.particlesSpeed },
        uInnerColor: { value: new THREE.Color(params.innerColor) },
        uOuterColor: { value: new THREE.Color(params.outerColor) },
    },
    transparent: true,
    depthTest: false,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
});
const particles = new THREE.Points(particlesGeometry, particlesMaterial);
spaceScene.add(particles);

//* Black Hole Distortion (Camera-Angle Billboard + Horizontal Disc Mask)
const distortionActiveGeometry = new THREE.PlaneGeometry(2, 2);
const distortionActiveMaterial = new THREE.ShaderMaterial({
    vertexShader: blackHoleDistortionActiveVertexShader,
    fragmentShader: blackHoleDistortionActiveFragmentShader,
    uniforms: {
        uDistortionRadius: { value: params.distortionRadius },
        uDistortionInnerValue: { value: params.distortionInnerValue },
    },
    side: THREE.DoubleSide,
    transparent: true,
});
const distortionActive = new THREE.Mesh(distortionActiveGeometry, distortionActiveMaterial);
distortionActive.scale.set(5, 5, 5);
distortionScene.add(distortionActive);

const distortionMaskGeometry = new THREE.PlaneGeometry(1, 1);
const distortionMaskMaterial = new THREE.ShaderMaterial({
    vertexShader: blackHoleDistortionMaskVertexShader,
    fragmentShader: blackHoleDistortionMaskFragmentShader,
    uniforms: {
        uDistortionRadius: { value: params.distortionRadius },
        uDistortionInnerValue: { value: params.distortionInnerValue },
    },
    side: THREE.BackSide,
    transparent: true,
});
const distortionMask = new THREE.Mesh(distortionMaskGeometry, distortionMaskMaterial);
distortionMask.scale.set(10, 10, 10);
distortionMask.rotation.x = Math.PI * 0.5;
distortionScene.add(distortionMask);

//* Render Targets (Space & Distortion)
// Note: depthBuffer MUST stay enabled (default true) on distortionRenderTarget so
// distortionActive depth-occludes the back half of distortionMask!
const spaceRenderTarget = new THREE.WebGLRenderTarget(
    Math.max(1, Math.floor(sizes.width * sizes.pixelRatio)),
    Math.max(1, Math.floor(sizes.height * sizes.pixelRatio)),
    {
        minFilter: THREE.LinearFilter,
        magFilter: THREE.LinearFilter,
        colorSpace: THREE.SRGBColorSpace,
        type: isMobile ? THREE.UnsignedByteType : THREE.HalfFloatType,
    },
);

const distortionRenderTarget = new THREE.WebGLRenderTarget(
    Math.max(1, Math.floor(sizes.width * 0.5)),
    Math.max(1, Math.floor(sizes.height * 0.5)),
    {
        minFilter: THREE.LinearFilter,
        magFilter: THREE.LinearFilter,
        colorSpace: THREE.SRGBColorSpace,
    },
);

//* Dual-Kawase Ultra-Light HDR Glow Buffers (1/4 & 1/8 Resolution)
const bloomBufferType = isMobile ? THREE.UnsignedByteType : THREE.HalfFloatType;
const bloomDownRenderTarget = new THREE.WebGLRenderTarget(
    Math.max(1, Math.floor(sizes.width * 0.25)),
    Math.max(1, Math.floor(sizes.height * 0.25)),
    {
        minFilter: THREE.LinearFilter,
        magFilter: THREE.LinearFilter,
        type: bloomBufferType,
        depthBuffer: false,
    },
);
const bloomUpRenderTarget = new THREE.WebGLRenderTarget(
    Math.max(1, Math.floor(sizes.width * 0.125)),
    Math.max(1, Math.floor(sizes.height * 0.125)),
    {
        minFilter: THREE.LinearFilter,
        magFilter: THREE.LinearFilter,
        type: bloomBufferType,
        depthBuffer: false,
    },
);

const quadGeometry = new THREE.PlaneGeometry(2, 2);

const bloomDownScene = new THREE.Scene();
const bloomDownMaterial = new THREE.ShaderMaterial({
    vertexShader: blackHoleFinalSceneVertexShader,
    fragmentShader: bloomDownsampleFragmentShader,
    uniforms: {
        uInputTexture: { value: spaceRenderTarget.texture },
        uTexelSize: { value: new THREE.Vector2(1 / spaceRenderTarget.width, 1 / spaceRenderTarget.height) },
        uThreshold: { value: params.glowThreshold },
    },
    depthWrite: false,
    depthTest: false,
});
bloomDownScene.add(new THREE.Mesh(quadGeometry, bloomDownMaterial));

const bloomUpScene = new THREE.Scene();
const bloomUpMaterial = new THREE.ShaderMaterial({
    vertexShader: blackHoleFinalSceneVertexShader,
    fragmentShader: bloomUpsampleFragmentShader,
    uniforms: {
        uInputTexture: { value: bloomDownRenderTarget.texture },
        uTexelSize: { value: new THREE.Vector2(1 / bloomDownRenderTarget.width, 1 / bloomDownRenderTarget.height) },
        uRadius: { value: params.glowRadius },
    },
    depthWrite: false,
    depthTest: false,
});
bloomUpScene.add(new THREE.Mesh(quadGeometry, bloomUpMaterial));

//* Final Composition Scene (Gravitational Lensing + Filmic HDR + Redshift + Soft Glow)
const finalMaterial = new THREE.ShaderMaterial({
    vertexShader: blackHoleFinalSceneVertexShader,
    fragmentShader: blackHoleFinalSceneFragmentShader,
    uniforms: {
        uSpaceTexture: { value: spaceRenderTarget.texture },
        uDistortionTexture: { value: distortionRenderTarget.texture },
        uBloomTexture: { value: bloomUpRenderTarget.texture },
        uBlackHolePosition: { value: new THREE.Vector2(0.5, 0.5) },
        uDistortionStrength: { value: params.distortionStrength },
        uFilmicStrength: { value: params.filmicStrength },
        uRedshiftStrength: { value: params.redshiftStrength },
        uGlowStrength: { value: params.glowStrength },
    },
    depthWrite: false,
    depthTest: false,
});
const finalMesh = new THREE.Mesh(quadGeometry, finalMaterial);
finalScene.add(finalMesh);

//? Nebula (2:1 Equirectangular Bake Matching 360° Sphere Proportions)
const nebulaRenderTarget = new THREE.WebGLRenderTarget(
    isMobile ? 1024 : 2048,
    isMobile ? 512 : 1024,
    {
        generateMipmaps: false,
        minFilter: THREE.LinearFilter,
        magFilter: THREE.LinearFilter,
        wrapS: THREE.RepeatWrapping,
        wrapT: THREE.RepeatWrapping,
        depthBuffer: false,
    },
);
const nebulaBakeScene = new THREE.Scene();
const nebulaBakeCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.0, 10);
nebulaBakeCamera.position.set(0, 0, 1);
const nebulaMaterial = new THREE.ShaderMaterial({
    vertexShader: nebulaVertexShader,
    fragmentShader: nebulaFragmentShader,
    uniforms: {
        uColorA: { value: new THREE.Color(params.nebulaColorA) },
        uColorB: { value: new THREE.Color(params.nebulaColorB) },
        uIntensity: { value: params.nebulaIntensity },
        uScale: { value: params.nebulaScale },
    },
});
nebulaBakeScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), nebulaMaterial));

const nebula = new THREE.Mesh(
    new THREE.SphereGeometry(600, 64, 64),
    new THREE.MeshBasicMaterial({
        map: nebulaRenderTarget.texture,
        side: THREE.BackSide,
    }),
);
nebula.renderOrder = -1;
nebula.frustumCulled = false;
spaceScene.add(nebula);

const bakeNebula = () => {
    renderer.setRenderTarget(nebulaRenderTarget);
    renderer.render(nebulaBakeScene, nebulaBakeCamera);
    renderer.setRenderTarget(null);
};
bakeNebula();

//? Lazy-Loaded Debug UI (#debug) — Keeps Main Production Bundle Lean & Clean
let stats = null;
let pane = null;
const perfStats = { drawCalls: 0, triangles: 0 };

const initDebugUI = async () => {
    if (pane) return;
    const [{ Pane }, { default: Stats }] = await Promise.all([
        import("tweakpane"),
        import("stats.js"),
    ]);

    stats = new Stats();
    stats.showPanel(1);
    document.body.appendChild(stats.dom);

    pane = new Pane({ title: "Settings", expanded: false });

    const perfFolder = pane.addFolder({ title: "GPU Telemetry" });
    perfFolder.addBinding(perfStats, "drawCalls", { label: "Draw Calls", readonly: true, format: (v) => v.toFixed(0) });
    perfFolder.addBinding(perfStats, "triangles", { label: "Triangles", readonly: true, format: (v) => v.toFixed(0) });

    const blackHoleFolder = pane.addFolder({ title: "Black Hole" });
    blackHoleFolder.addBinding(params, "innerColor", { label: "Inner Color" }).on("change", (ev) => {
        discMaterial.uniforms.uInnerColor.value.set(ev.value);
        particlesMaterial.uniforms.uInnerColor.value.set(ev.value);
    });
    blackHoleFolder.addBinding(params, "outerColor", { label: "Outer Color" }).on("change", (ev) => {
        discMaterial.uniforms.uOuterColor.value.set(ev.value);
        particlesMaterial.uniforms.uOuterColor.value.set(ev.value);
    });
    blackHoleFolder.addBinding(params, "particlesSize", { label: "Particles Size", min: 0.1, max: 400.0, step: 0.1 }).on("change", (ev) => {
        particlesMaterial.uniforms.uSize.value = ev.value;
    });
    blackHoleFolder.addBinding(params, "brightness", { label: "Brightness", min: 0.1, max: 10.0, step: 0.1 }).on("change", (ev) => {
        discMaterial.uniforms.uBrightness.value = ev.value;
    });
    blackHoleFolder.addBinding(params, "uvXTimeFrequency", { label: "Disc X Speed", min: 0.01, max: 1.0, step: 0.01 }).on("change", (ev) => {
        discMaterial.uniforms.uvXTimeFrequency.value = ev.value;
    });
    blackHoleFolder.addBinding(params, "uvYTimeFrequency", { label: "Disc Y Speed", min: 0.01, max: 1.0, step: 0.01 }).on("change", (ev) => {
        discMaterial.uniforms.uvYTimeFrequency.value = ev.value;
    });
    blackHoleFolder.addBinding(params, "particlesSpeed", { label: "Particles Speed", min: 0.1, max: 50.0, step: 0.1 }).on("change", (ev) => {
        particlesMaterial.uniforms.uParticlesSpeed.value = ev.value;
    });
    blackHoleFolder.addBinding(params, "distortionStrength", { label: "Distortion Strength", min: 0.1, max: 5.0, step: 0.1 }).on("change", (ev) => {
        finalMaterial.uniforms.uDistortionStrength.value = ev.value;
    });
    blackHoleFolder.addBinding(params, "distortionRadius", { label: "Distortion Radius", min: 0.01, max: 1.0, step: 0.01 }).on("change", (ev) => {
        distortionActiveMaterial.uniforms.uDistortionRadius.value = ev.value;
        distortionMaskMaterial.uniforms.uDistortionRadius.value = ev.value;
    });
    blackHoleFolder.addBinding(params, "distortionInnerValue", { label: "Distortion Inner Value", min: 0.1, max: 5.0, step: 0.1 }).on("change", (ev) => {
        distortionActiveMaterial.uniforms.uDistortionInnerValue.value = ev.value;
        distortionMaskMaterial.uniforms.uDistortionInnerValue.value = ev.value;
    });

    const starsFolder = pane.addFolder({ title: "Spectral Starfield" });
    starsFolder.addBinding(params, "starsSize", { label: "Stars Scale", min: 0.2, max: 3.0, step: 0.05 }).on("change", (ev) => {
        starsMaterial.uniforms.uSize.value = ev.value;
    });
    starsFolder.addBinding(params, "starsColorIntensity", { label: "Spectral Color", min: 0.0, max: 1.0, step: 0.01 }).on("change", (ev) => {
        starsMaterial.uniforms.uColorIntensity.value = ev.value;
    });
    starsFolder.addBinding(params, "starsTwinkleStrength", { label: "Twinkle", min: 0.0, max: 1.0, step: 0.01 }).on("change", (ev) => {
        starsMaterial.uniforms.uTwinkleStrength.value = ev.value;
    });
    starsFolder.addBinding(params, "starsTwinkleSpeed", { label: "Twinkle Speed", min: 0.1, max: 5.0, step: 0.1 }).on("change", (ev) => {
        starsMaterial.uniforms.uTwinkleSpeed.value = ev.value;
    });

    const nebulaFolder = pane.addFolder({ title: "Nebula" });
    nebulaFolder.addBinding(params, "nebulaColorA", { label: "Color A" }).on("change", (ev) => {
        nebulaMaterial.uniforms.uColorA.value.set(ev.value);
        bakeNebula();
    });
    nebulaFolder.addBinding(params, "nebulaColorB", { label: "Color B" }).on("change", (ev) => {
        nebulaMaterial.uniforms.uColorB.value.set(ev.value);
        bakeNebula();
    });
    nebulaFolder.addBinding(params, "nebulaIntensity", { label: "Intensity", min: 0.0, max: 1.0, step: 0.01 }).on("change", (ev) => {
        nebulaMaterial.uniforms.uIntensity.value = ev.value;
        bakeNebula();
    });
    nebulaFolder.addBinding(params, "nebulaScale", { label: "Scale", min: 0.1, max: 10.0, step: 0.01 }).on("change", (ev) => {
        nebulaMaterial.uniforms.uScale.value = ev.value;
        bakeNebula();
    });

    const discMaterialFolder = pane.addFolder({ title: "Disc Material" });
    discMaterialFolder.addBinding(discMaterial.uniforms.uDopplerStrength, "value", { label: "Doppler Strength", min: 0.0, max: 1.0, step: 0.01 });
    discMaterialFolder.addBinding(discMaterial.uniforms.uDopplerColorShift, "value", { label: "Doppler Color Shift", min: 0.0, max: 1.0, step: 0.01 });
    discMaterialFolder.addBinding(discMaterial.uniforms.uSpinDirection, "value", { label: "Spin Direction", min: -1.0, max: 1.0, step: 0.01 });

    const hdrFolder = pane.addFolder({ title: "HDR, Redshift & Glow" });
    hdrFolder.addBinding(params, "filmicStrength", { label: "Filmic HDR", min: 0.0, max: 1.0, step: 0.01 }).on("change", (ev) => {
        finalMaterial.uniforms.uFilmicStrength.value = ev.value;
    });
    hdrFolder.addBinding(params, "redshiftStrength", { label: "Redshift", min: 0.0, max: 1.0, step: 0.01 }).on("change", (ev) => {
        finalMaterial.uniforms.uRedshiftStrength.value = ev.value;
    });
    hdrFolder.addBinding(params, "glowStrength", { label: "Plasma Glow", min: 0.0, max: 1.5, step: 0.01 }).on("change", (ev) => {
        finalMaterial.uniforms.uGlowStrength.value = ev.value;
    });
    hdrFolder.addBinding(params, "glowRadius", { label: "Glow Spread", min: 0.5, max: 5.0, step: 0.1 }).on("change", (ev) => {
        bloomUpMaterial.uniforms.uRadius.value = ev.value;
    });
    hdrFolder.addBinding(params, "glowThreshold", { label: "Glow Threshold", min: 0.4, max: 2.5, step: 0.02 }).on("change", (ev) => {
        bloomDownMaterial.uniforms.uThreshold.value = ev.value;
    });

    const cameraIntroFolder = pane.addFolder({ title: "Camera Intro (GSAP)" });
    cameraIntroFolder.addBinding(params, "introDuration", { label: "Duration (s)", min: 1.5, max: 9.0, step: 0.1 });
    cameraIntroFolder.addBinding(params, "introEase", {
        label: "Ease",
        options: {
            "expo.inOut (Seçili)": "expo.inOut",
            "power3.inOut": "power3.inOut",
            "power4.out": "power4.out",
            "expo.out": "expo.out",
            "power2.inOut": "power2.inOut",
            "sine.inOut": "sine.inOut",
        },
    });
    cameraIntroFolder.addBinding(params, "introDynamicFov", { label: "Dynamic FOV" });
    cameraIntroFolder.addBinding(params, "introStartFov", { label: "Start FOV", min: 20, max: 55, step: 1 });
    cameraIntroFolder.addBinding(params, "introEndFov", { label: "End FOV", min: 35, max: 75, step: 1 });
    cameraIntroFolder.addButton({ title: "Tekrar Oynat (Replay)" }).on("click", () => {
        playCameraIntro();
    });
};

if (window.location.hash === "#debug") {
    initDebugUI();
}
window.addEventListener("hashchange", () => {
    if (window.location.hash === "#debug") initDebugUI();
});

//? Black Hole Screen Position & Render Loop
renderer.info.autoReset = false;
const blackHoleScreenPosition = new THREE.Vector3();
const clock = new THREE.Timer();

const tick = () => {
    window.requestAnimationFrame(tick);
    if (document.hidden) return;

    if (stats) stats.begin();
    clock.update();
    renderer.info.reset();

    if (controls.enabled) controls.update();

    const elapsedTime = clock.getElapsed();
    starsMaterial.uniforms.uTime.value = elapsedTime;
    discMaterial.uniforms.uTime.value = elapsedTime;
    particlesMaterial.uniforms.uTime.value = elapsedTime;

    // Billboard distortion active plane toward the camera
    distortionActive.lookAt(camera.position);

    // Project black hole world origin (0, 0, 0) into screen UV [0, 1]
    blackHoleScreenPosition.set(0, 0, 0).project(camera);
    const isInFront = blackHoleScreenPosition.z < 1.0;
    finalMaterial.uniforms.uDistortionStrength.value = isInFront ? params.distortionStrength : 0.0;
    finalMaterial.uniforms.uBlackHolePosition.value.set(
        blackHoleScreenPosition.x * 0.5 + 0.5,
        blackHoleScreenPosition.y * 0.5 + 0.5,
    );

    // Pass 1: Render Space Scene
    renderer.setRenderTarget(spaceRenderTarget);
    renderer.render(spaceScene, camera);

    // Pass 2: Render Distortion Map
    renderer.setRenderTarget(distortionRenderTarget);
    renderer.render(distortionScene, camera);

    // Pass 2b: Ultra-light 1/4 & 1/8 Dual-Kawase HDR Glow (skipped when glowStrength == 0)
    if (params.glowStrength > 0.001) {
        renderer.setRenderTarget(bloomDownRenderTarget);
        renderer.render(bloomDownScene, finalCamera);

        renderer.setRenderTarget(bloomUpRenderTarget);
        renderer.render(bloomUpScene, finalCamera);
    }

    // Pass 3: Final Composition
    renderer.setRenderTarget(null);
    renderer.render(finalScene, finalCamera);

    if (stats) {
        perfStats.drawCalls = renderer.info.render.calls;
        perfStats.triangles = renderer.info.render.triangles;
        stats.end();
    }
};

playCameraIntro();
tick();

//! Resize
window.addEventListener("resize", () => {
    sizes.width = window.innerWidth;
    sizes.height = window.innerHeight;
    sizes.pixelRatio = Math.min(window.devicePixelRatio, isMobile ? 1.25 : 2);

    camera.aspect = sizes.width / sizes.height;
    camera.updateProjectionMatrix();

    renderer.setSize(sizes.width, sizes.height);
    renderer.setPixelRatio(sizes.pixelRatio);
    starsMaterial.uniforms.uPixelRatio.value = sizes.pixelRatio;

    spaceRenderTarget.setSize(
        Math.max(1, Math.floor(sizes.width * sizes.pixelRatio)),
        Math.max(1, Math.floor(sizes.height * sizes.pixelRatio)),
    );
    distortionRenderTarget.setSize(
        Math.max(1, Math.floor(sizes.width * 0.5)),
        Math.max(1, Math.floor(sizes.height * 0.5)),
    );
    bloomDownRenderTarget.setSize(
        Math.max(1, Math.floor(sizes.width * 0.25)),
        Math.max(1, Math.floor(sizes.height * 0.25)),
    );
    bloomUpRenderTarget.setSize(
        Math.max(1, Math.floor(sizes.width * 0.125)),
        Math.max(1, Math.floor(sizes.height * 0.125)),
    );
    bloomDownMaterial.uniforms.uTexelSize.value.set(1 / spaceRenderTarget.width, 1 / spaceRenderTarget.height);
    bloomUpMaterial.uniforms.uTexelSize.value.set(1 / bloomDownRenderTarget.width, 1 / bloomDownRenderTarget.height);
});
