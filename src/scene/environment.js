import * as THREE from 'three';
import gsap from 'gsap';

const LIGHTING_PRESETS = {
  day: {
    zenith: new THREE.Color('#2d68a8'),
    horizon: new THREE.Color('#cfe4f5'),
    ground: new THREE.Color('#4a5568'),
    fogColor: new THREE.Color('#bfd5ea'),
    fogDensity: 0.0028,
    sunPos: new THREE.Vector3(55, 68, 42),
    sunColor: new THREE.Color('#fff8ed'),
    sunIntensity: 3.1,
    hemiSky: new THREE.Color('#cce4ff'),
    hemiGround: new THREE.Color('#6b5b4a'),
    hemiIntensity: 1.05,
    interiorIntensity: 0.4,
    poolGlow: 0.3,
    cityEmissive: 0.12,
    exposure: 1.08,
  },
  golden: {
    zenith: new THREE.Color('#1d2b53'),
    horizon: new THREE.Color('#f4976c'),
    ground: new THREE.Color('#2c2233'),
    fogColor: new THREE.Color('#d88c70'),
    fogDensity: 0.0034,
    sunPos: new THREE.Vector3(-68, 16, -42),
    sunColor: new THREE.Color('#ff9d52'),
    sunIntensity: 3.4,
    hemiSky: new THREE.Color('#ffbfa0'),
    hemiGround: new THREE.Color('#3b2c35'),
    hemiIntensity: 0.85,
    interiorIntensity: 1.65,
    poolGlow: 1.4,
    cityEmissive: 0.75,
    exposure: 1.05,
  },
  night: {
    zenith: new THREE.Color('#040711'),
    horizon: new THREE.Color('#121d36'),
    ground: new THREE.Color('#070910'),
    fogColor: new THREE.Color('#0b1222'),
    fogDensity: 0.0042,
    sunPos: new THREE.Vector3(-35, 48, -50),
    sunColor: new THREE.Color('#8cb4ff'),
    sunIntensity: 0.75,
    hemiSky: new THREE.Color('#253b6e'),
    hemiGround: new THREE.Color('#11131a'),
    hemiIntensity: 0.45,
    interiorIntensity: 2.8,
    poolGlow: 2.6,
    cityEmissive: 1.75,
    exposure: 1.15,
  },
};

export function createEnvironment(scene, renderer) {
  // Atmospheric gradient sky dome
  const skyGeo = new THREE.SphereGeometry(280, 32, 24);
  const skyUniforms = {
    uZenith: { value: LIGHTING_PRESETS.day.zenith.clone() },
    uHorizon: { value: LIGHTING_PRESETS.day.horizon.clone() },
    uGround: { value: LIGHTING_PRESETS.day.ground.clone() },
  };

  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: skyUniforms,
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 uZenith;
      uniform vec3 uHorizon;
      uniform vec3 uGround;
      varying vec3 vWorldPos;
      void main() {
        float h = normalize(vWorldPos).y;
        vec3 col = mix(uHorizon, uZenith, pow(max(h, 0.0), 0.55));
        col = mix(uGround, col, smoothstep(-0.18, 0.06, h));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });

  const skyMesh = new THREE.Mesh(skyGeo, skyMat);
  scene.add(skyMesh);

  scene.fog = new THREE.FogExp2(
    LIGHTING_PRESETS.day.fogColor.getHex(),
    LIGHTING_PRESETS.day.fogDensity
  );

  // Main directional sun/moon light with soft shadows
  const sunLight = new THREE.DirectionalLight(0xfff8ed, 3.1);
  sunLight.position.copy(LIGHTING_PRESETS.day.sunPos);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.near = 10;
  sunLight.shadow.camera.far = 180;
  const d = 26;
  sunLight.shadow.camera.left = -d;
  sunLight.shadow.camera.right = d;
  sunLight.shadow.camera.top = d;
  sunLight.shadow.camera.bottom = -d;
  sunLight.shadow.bias = -0.0005;
  scene.add(sunLight);

  // Hemisphere bounce light
  const hemiLight = new THREE.HemisphereLight(0xcce4ff, 0x6b5b4a, 1.05);
  scene.add(hemiLight);

  // Generate subtle physical IBL reflections using PMREMGenerator
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color('#9ab8d8');
  const envLight1 = new THREE.DirectionalLight(0xffffff, 2.5);
  envLight1.position.set(10, 15, 10);
  const envLight2 = new THREE.DirectionalLight(0xffd2a6, 1.2);
  envLight2.position.set(-10, 4, -10);
  envScene.add(envLight1, envLight2);
  const envRT = pmrem.fromScene(envScene, 0.04);
  scene.environment = envRT.texture;
  scene.environmentIntensity = 0.72;
  pmrem.dispose();

  const interiorLights = [];
  const poolLights = [];
  const cityMaterials = [];

  function registerInteriorLight(light, baseIntensity = 1) {
    light.userData.baseIntensity = baseIntensity;
    interiorLights.push(light);
  }

  function registerPoolLight(light, baseIntensity = 1) {
    light.userData.baseIntensity = baseIntensity;
    poolLights.push(light);
  }

  function registerCityMaterial(mat) {
    cityMaterials.push(mat);
  }

  function setMode(modeName, duration = 1.4) {
    const p = LIGHTING_PRESETS[modeName] || LIGHTING_PRESETS.day;

    const tweenColor = (target, dest) =>
      gsap.to(target, { r: dest.r, g: dest.g, b: dest.b, duration, ease: 'power2.inOut' });

    tweenColor(skyUniforms.uZenith.value, p.zenith);
    tweenColor(skyUniforms.uHorizon.value, p.horizon);
    tweenColor(skyUniforms.uGround.value, p.ground);
    tweenColor(scene.fog.color, p.fogColor);
    tweenColor(sunLight.color, p.sunColor);
    tweenColor(hemiLight.color, p.hemiSky);
    tweenColor(hemiLight.groundColor, p.hemiGround);

    gsap.to(scene.fog, { density: p.fogDensity, duration, ease: 'power2.inOut' });
    gsap.to(sunLight.position, {
      x: p.sunPos.x,
      y: p.sunPos.y,
      z: p.sunPos.z,
      duration,
      ease: 'power2.inOut',
    });
    gsap.to(sunLight, { intensity: p.sunIntensity, duration, ease: 'power2.inOut' });
    gsap.to(hemiLight, { intensity: p.hemiIntensity, duration, ease: 'power2.inOut' });
    gsap.to(renderer, { toneMappingExposure: p.exposure, duration, ease: 'power2.inOut' });
    gsap.to(scene, {
      environmentIntensity: modeName === 'night' ? 0.35 : 0.72,
      duration,
    });

    interiorLights.forEach((l) => {
      gsap.to(l, {
        intensity: l.userData.baseIntensity * p.interiorIntensity,
        duration,
        ease: 'power2.inOut',
      });
    });

    poolLights.forEach((l) => {
      gsap.to(l, {
        intensity: l.userData.baseIntensity * p.poolGlow,
        duration,
        ease: 'power2.inOut',
      });
    });

    cityMaterials.forEach((m) => {
      gsap.to(m, { emissiveIntensity: p.cityEmissive, duration, ease: 'power2.inOut' });
    });
  }

  return {
    setMode,
    registerInteriorLight,
    registerPoolLight,
    registerCityMaterial,
  };
}
