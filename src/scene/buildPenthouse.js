import * as THREE from 'three';
import {
  createWoodTextures,
  createMarbleTexture,
  createTravertineTextures,
  createPoolTileTexture,
  createFlutedWoodTexture,
  createPaintingTexture,
  createSkyscraperWindowTextures,
} from './textures.js';

/**
 * Custom GLSL animated water surface with multi-wave ripples & Fresnel sky reflection.
 */
function createRealisticWaterMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true,
    uniforms: {
      uTime: { value: 0 },
      uShallowColor: { value: new THREE.Color('#2796b8') },
      uDeepColor: { value: new THREE.Color('#092c3e') },
      uSkyColor: { value: new THREE.Color('#b8dcf2') },
    },
    vertexShader: `
      uniform float uTime;
      varying vec2 vUv;
      varying vec3 vWorldPos;
      varying vec3 vNormalW;
      void main() {
        vUv = uv;
        vec3 p = position;
        float w1 = sin(p.x * 2.2 + uTime * 2.1) * 0.018;
        float w2 = cos(p.y * 3.1 - uTime * 1.7) * 0.014;
        float w3 = sin((p.x + p.y) * 4.5 + uTime * 2.8) * 0.007;
        p.z += w1 + w2 + w3;

        float dx = cos(p.x * 2.2 + uTime * 2.1) * 0.04 + cos((p.x + p.y) * 4.5 + uTime * 2.8) * 0.03;
        float dy = -sin(p.y * 3.1 - uTime * 1.7) * 0.04 + cos((p.x + p.y) * 4.5 + uTime * 2.8) * 0.03;
        vec3 n = normalize(vec3(-dx, -dy, 1.0));

        vec4 wp = modelMatrix * vec4(p, 1.0);
        vWorldPos = wp.xyz;
        vNormalW = normalize(mat3(modelMatrix) * n);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uShallowColor;
      uniform vec3 uDeepColor;
      uniform vec3 uSkyColor;
      varying vec2 vUv;
      varying vec3 vWorldPos;
      varying vec3 vNormalW;
      void main() {
        vec3 viewDir = normalize(cameraPosition - vWorldPos);
        float fresnel = pow(1.0 - max(dot(viewDir, vNormalW), 0.0), 3.0);

        // Subtle animated caustic shimmer
        float c1 = sin(vUv.x * 22.0 + uTime * 2.2) * cos(vUv.y * 16.0 - uTime * 1.8);
        float c2 = sin((vUv.x + vUv.y) * 18.0 - uTime * 2.5);
        float caustic = smoothstep(0.35, 0.95, (c1 + c2) * 0.5 + 0.35) * 0.22;

        vec3 base = mix(uDeepColor, uShallowColor, 0.55 + vUv.y * 0.35) + caustic;
        vec3 col = mix(base, uSkyColor, clamp(fresnel * 0.85, 0.08, 0.78));
        gl_FragColor = vec4(col, 0.82);
      }
    `,
  });
}

/**
 * Custom GLSL animated fire shader for realistic flickering flame tongues.
 */
function createFlameMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
    },
    vertexShader: `
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 p = position;
        float sway = sin(uTime * 6.5 + p.x * 5.0 + uv.y * 4.0) * 0.045 * uv.y;
        p.x += sway;
        p.z += cos(uTime * 5.2 + p.x * 4.0) * 0.03 * uv.y;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        float x = vUv.x * 8.0;
        float tongues = 0.5 + 0.5 * sin(x * 3.14 + uTime * 7.0) * cos(x * 1.7 - uTime * 5.3);
        float heightMask = smoothstep(0.98, 0.05, vUv.y + tongues * 0.28);
        float edgeMask = smoothstep(0.0, 0.12, vUv.x) * smoothstep(1.0, 0.88, vUv.x);
        float alpha = heightMask * edgeMask * (1.0 - vUv.y * 0.65);

        vec3 core = vec3(1.0, 0.95, 0.72);
        vec3 mid = vec3(1.0, 0.48, 0.08);
        vec3 tip = vec3(0.85, 0.14, 0.02);
        vec3 col = mix(core, mid, smoothstep(0.05, 0.45, vUv.y));
        col = mix(col, tip, smoothstep(0.45, 0.9, vUv.y));

        gl_FragColor = vec4(col * 1.35, alpha * 0.92);
      }
    `,
  });
}

export function buildPenthouse(scene, env) {
  const root = new THREE.Group();
  const flameMaterials = [];
  const animatedLights = [];
  let waterMat = null;

  // Procedural PBR Textures
  const wood = createWoodTextures(5, 4);
  const marbleMap = createMarbleTexture(1, 1);
  const travertineMap = createTravertineTextures(7, 4);
  const poolTileMap = createPoolTileTexture(6, 4);
  const flutedWoodMap = createFlutedWoodTexture(4, 1);
  const towerWin = createSkyscraperWindowTextures(2, 6);
  const artGoldMap = createPaintingTexture('gold');
  const artHorizonMap = createPaintingTexture('horizon');

  // Shared Architectural Materials
  const travertineMat = new THREE.MeshStandardMaterial({
    map: travertineMap,
    roughness: 0.72,
    metalness: 0.04,
  });

  const oakFloorMat = new THREE.MeshStandardMaterial({
    map: wood.map,
    roughnessMap: wood.roughnessMap,
    roughness: 0.46,
    metalness: 0.05,
  });

  const marbleMat = new THREE.MeshStandardMaterial({
    map: marbleMap,
    roughness: 0.16,
    metalness: 0.06,
  });

  const flutedOakMat = new THREE.MeshStandardMaterial({
    map: flutedWoodMap,
    roughness: 0.58,
    metalness: 0.04,
  });

  const darkBronzeMat = new THREE.MeshStandardMaterial({
    color: 0x221f1d,
    roughness: 0.3,
    metalness: 0.88,
  });

  const brushedBrassMat = new THREE.MeshStandardMaterial({
    color: 0xd4af72,
    roughness: 0.24,
    metalness: 0.92,
  });

  const plasterWallMat = new THREE.MeshStandardMaterial({
    color: 0xede8df,
    roughness: 0.82,
    metalness: 0.02,
  });

  const walnutMat = new THREE.MeshStandardMaterial({
    color: 0x3b2a1e,
    roughness: 0.52,
    metalness: 0.05,
  });

  const boucleMat = new THREE.MeshStandardMaterial({
    color: 0xf3eee6,
    roughness: 0.95,
    metalness: 0.0,
  });

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xdff0fa,
    transparent: true,
    opacity: 0.26,
    roughness: 0.05,
    metalness: 0.08,
    reflectivity: 0.95,
    ior: 1.5,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  // 1. REALISTIC SKYSCRAPER TOWER SHAFT BELOW 72ND FLOOR
  const towerFacadeMat = new THREE.MeshStandardMaterial({
    map: towerWin.map,
    emissiveMap: towerWin.emissiveMap,
    emissive: new THREE.Color('#ffd9a0'),
    emissiveIntensity: 0.14,
    roughness: 0.2,
    metalness: 0.82,
  });
  env.registerCityMaterial(towerFacadeMat);

  const towerCore = new THREE.Mesh(
    new THREE.BoxGeometry(24.5, 67.5, 22),
    towerFacadeMat
  );
  towerCore.position.set(0, -34.15, 0);
  towerCore.receiveShadow = true;
  root.add(towerCore);

  // Horizontal bronze spandrel bands + vertical architectural pilasters
  for (let i = 1; i <= 15; i++) {
    const band = new THREE.Mesh(new THREE.BoxGeometry(24.85, 0.28, 22.35), darkBronzeMat);
    band.position.set(0, -i * 4.2, 0);
    root.add(band);
  }
  [-12.2, -4.2, 4.2, 12.2].forEach((px) => {
    const pilasterF = new THREE.Mesh(new THREE.BoxGeometry(0.32, 67.5, 0.35), darkBronzeMat);
    pilasterF.position.set(px, -34.15, 11.08);
    const pilasterB = pilasterF.clone();
    pilasterB.position.z = -11.08;
    root.add(pilasterF, pilasterB);
  });

  // 2. CANTILEVERED SKY TERRACE & STRUCTURAL SLAB
  const terraceSlab = new THREE.Mesh(new THREE.BoxGeometry(28, 0.45, 22.5), travertineMat);
  terraceSlab.position.set(0, -0.225, 0.8);
  terraceSlab.receiveShadow = true;
  terraceSlab.castShadow = true;
  root.add(terraceSlab);

  // Bronze fascia edge trim around terrace slab
  const fascia = new THREE.Mesh(new THREE.BoxGeometry(28.12, 0.14, 22.62), darkBronzeMat);
  fascia.position.set(0, -0.05, 0.8);
  root.add(fascia);

  // Interior Oak Floor
  const interiorFloor = new THREE.Mesh(new THREE.BoxGeometry(23.8, 0.04, 12.2), oakFloorMat);
  interiorFloor.position.set(0, 0.02, -3.1);
  interiorFloor.receiveShadow = true;
  root.add(interiorFloor);

  // 3. REALISTIC INFINITY-EDGE PLUNGE POOL (Mosaic Basin, Steps, GLSL Water, Loungers)
  const poolOuter = new THREE.Mesh(new THREE.BoxGeometry(8.9, 0.56, 5.5), travertineMat);
  poolOuter.position.set(-7.6, 0.18, 8.2);
  poolOuter.receiveShadow = true;
  poolOuter.castShadow = true;
  root.add(poolOuter);

  const poolBasin = new THREE.Mesh(
    new THREE.BoxGeometry(8.3, 0.46, 4.9),
    new THREE.MeshStandardMaterial({ map: poolTileMap, roughness: 0.35 })
  );
  poolBasin.position.set(-7.6, 0.24, 8.2);
  poolBasin.receiveShadow = true;
  root.add(poolBasin);

  // Submerged terrazzo entry steps
  for (let s = 0; s < 3; s++) {
    const step = new THREE.Mesh(
      new THREE.BoxGeometry(1.4 - s * 0.35, 0.12, 1.5),
      travertineMat
    );
    step.position.set(-4.2 - s * 0.22, 0.36 - s * 0.11, 6.6);
    root.add(step);
  }

  // Brushed stainless pool grab rail
  const railTube = new THREE.Mesh(
    new THREE.TorusGeometry(0.28, 0.025, 10, 20, Math.PI),
    brushedBrassMat
  );
  railTube.position.set(-3.7, 0.65, 6.6);
  railTube.rotation.y = Math.PI / 2;
  root.add(railTube);

  waterMat = createRealisticWaterMaterial();
  const waterMesh = new THREE.Mesh(new THREE.PlaneGeometry(8.25, 4.85, 48, 28), waterMat);
  waterMesh.rotation.x = -Math.PI / 2;
  waterMesh.position.set(-7.6, 0.47, 8.2);
  root.add(waterMesh);

  const poolLight = new THREE.PointLight(0x3ad8ff, 1.35, 13);
  poolLight.position.set(-7.6, 0.75, 8.2);
  root.add(poolLight);
  env.registerPoolLight(poolLight, 1.35);

  // Two Teak & Cream Sun Loungers beside the pool
  [-9.6, -7.2].forEach((lx) => {
    const loungerFrame = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.14, 2.0), walnutMat);
    loungerFrame.position.set(lx, 0.14, 4.35);
    loungerFrame.castShadow = true;
    const cushion = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.1, 1.35), boucleMat);
    cushion.position.set(lx, 0.24, 4.65);
    const backrest = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.1, 0.65), boucleMat);
    backrest.position.set(lx, 0.36, 3.72);
    backrest.rotation.x = 0.45;
    root.add(loungerFrame, cushion, backrest);
  });

  // 4. REALISTIC FIRE SYSTEM HELPER (GLSL Flames + Lava Stones + Flickering Light)
  const addRealFire = (width, x, y, z, rotY = 0, lightOffset = new THREE.Vector3(0, 0.45, 0)) => {
    const fireGrp = new THREE.Group();
    fireGrp.position.set(x, y, z);
    fireGrp.rotation.y = rotY;

    // Charred lava stone bed
    const bed = new THREE.Mesh(
      new THREE.BoxGeometry(width, 0.08, 0.28),
      new THREE.MeshStandardMaterial({ color: 0x1e1b1a, roughness: 0.92 })
    );
    fireGrp.add(bed);

    const fMat = createFlameMaterial();
    flameMaterials.push(fMat);

    // Crossed flame planes for volumetric 3D look from any angle
    const fGeo = new THREE.PlaneGeometry(width * 0.92, 0.48, 16, 8);
    const f1 = new THREE.Mesh(fGeo, fMat);
    f1.position.y = 0.22;
    const f2 = f1.clone();
    f2.rotation.y = 0.28;
    const f3 = f1.clone();
    f3.rotation.y = -0.28;
    fireGrp.add(f1, f2, f3);

    const fLight = new THREE.PointLight(0xff7b29, 1.4, 11);
    fLight.position.copy(lightOffset);
    fireGrp.add(fLight);
    env.registerInteriorLight(fLight, 1.4);
    animatedLights.push(fLight);

    root.add(fireGrp);
  };

  // Outdoor Sunken Fire-Pit Lounge
  const outdoorSofaBase = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.42, 1.25), boucleMat);
  outdoorSofaBase.position.set(7.8, 0.22, 6.2);
  outdoorSofaBase.castShadow = true;
  outdoorSofaBase.receiveShadow = true;
  root.add(outdoorSofaBase);

  const outdoorSofaBack = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.48, 0.26), boucleMat);
  outdoorSofaBack.position.set(7.8, 0.64, 5.7);
  outdoorSofaBack.castShadow = true;
  root.add(outdoorSofaBack);

  // Outdoor Throw Pillows
  const pillowTerracotta = new THREE.MeshStandardMaterial({ color: 0xb85c38, roughness: 0.9 });
  const pillowOchre = new THREE.MeshStandardMaterial({ color: 0xc99a5b, roughness: 0.9 });
  [6.0, 7.8, 9.6].forEach((px, idx) => {
    const p = new THREE.Mesh(
      new THREE.BoxGeometry(0.45, 0.36, 0.14),
      idx % 2 === 0 ? pillowTerracotta : pillowOchre
    );
    p.position.set(px, 0.56, 5.92);
    p.rotation.x = -0.18;
    p.castShadow = true;
    root.add(p);
  });

  const fireTable = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.38, 1.35), marbleMat);
  fireTable.position.set(7.8, 0.19, 8.3);
  fireTable.castShadow = true;
  fireTable.receiveShadow = true;
  root.add(fireTable);

  addRealFire(1.5, 7.8, 0.39, 8.3, 0, new THREE.Vector3(0, 0.55, 0));

  // 5. FRAMELESS GLASS BALUSTRADES & BOLLARD PATH LIGHTS
  const addBalustrade = (w, x, z, rotY = 0) => {
    const grp = new THREE.Group();
    const glass = new THREE.Mesh(new THREE.BoxGeometry(w, 1.15, 0.04), glassMat);
    glass.position.y = 0.58;
    const rail = new THREE.Mesh(new THREE.BoxGeometry(w, 0.045, 0.065), darkBronzeMat);
    rail.position.y = 1.17;
    grp.add(glass, rail);
    grp.position.set(x, 0, z);
    grp.rotation.y = rotY;
    root.add(grp);
  };

  addBalustrade(27.8, 0, 11.9, 0);
  addBalustrade(17.5, -13.9, 3.2, Math.PI / 2);
  addBalustrade(17.5, 13.9, 3.2, Math.PI / 2);

  // Warm Architectural Bollard Lights along terrace
  [-11.5, -2.5, 2.5, 11.5].forEach((bx) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.65, 10), darkBronzeMat);
    post.position.set(bx, 0.325, 11.3);
    const glow = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.055, 0.12, 10),
      new THREE.MeshBasicMaterial({ color: 0xffd79c })
    );
    glow.position.set(bx, 0.56, 11.3);
    root.add(post, glow);
  });

  // 6. PERGOLA LOUVERS & SCULPTURAL OLIVE TREES
  const pergolaGroup = new THREE.Group();
  const pergolaBeamFront = new THREE.Mesh(new THREE.BoxGeometry(26.4, 0.22, 0.22), darkBronzeMat);
  pergolaBeamFront.position.set(0, 4.45, 6.2);
  pergolaGroup.add(pergolaBeamFront);

  [-12.6, 12.6].forEach((cx) => {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.22, 4.5, 0.22), darkBronzeMat);
    col.position.set(cx, 2.25, 6.2);
    col.castShadow = true;
    pergolaGroup.add(col);
  });

  for (let lx = -12; lx <= 12; lx += 0.75) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.14, 3.3), darkBronzeMat);
    slat.position.set(lx, 4.46, 4.65);
    slat.castShadow = true;
    pergolaGroup.add(slat);
  }
  root.add(pergolaGroup);

  const addPlanter = (x, z) => {
    const pot = new THREE.Mesh(
      new THREE.CylinderGeometry(0.58, 0.46, 0.78, 18),
      new THREE.MeshStandardMaterial({ color: 0x35373b, roughness: 0.72 })
    );
    pot.position.set(x, 0.39, z);
    pot.castShadow = true;

    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.1, 1.55, 8), walnutMat);
    trunk.position.set(x, 1.22, z);

    const leafMat = new THREE.MeshStandardMaterial({ color: 0x4f6847, roughness: 0.88 });
    const c1 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.68, 1), leafMat);
    c1.position.set(x, 2.15, z);
    c1.castShadow = true;
    const c2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.48, 1), leafMat);
    c2.position.set(x + 0.32, 1.9, z + 0.18);
    c2.castShadow = true;

    root.add(pot, trunk, c1, c2);
  };

  addPlanter(-12.4, 10.6);
  addPlanter(-12.4, 4.4);
  addPlanter(12.4, 10.6);
  addPlanter(12.4, 4.4);

  // 7. REAL HOUSE WALLS, TRIM, COVE LIGHTING & SHEER CURTAINS
  // Main Venetian Plaster Back Wall
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(24, 4.5, 0.35), plasterWallMat);
  backWall.position.set(0, 2.25, -9.15);
  backWall.receiveShadow = true;
  root.add(backWall);

  // Fluted Oak Feature Wall Paneling (Center Living/Gallery Zone)
  const flutedPanel = new THREE.Mesh(new THREE.BoxGeometry(10.5, 4.35, 0.08), flutedOakMat);
  flutedPanel.position.set(-4.5, 2.22, -8.94);
  flutedPanel.receiveShadow = true;
  root.add(flutedPanel);

  // Dark Bronze Architectural Baseboard
  const baseboard = new THREE.Mesh(new THREE.BoxGeometry(23.9, 0.12, 0.06), darkBronzeMat);
  baseboard.position.set(0, 0.08, -8.95);
  root.add(baseboard);

  // Ceiling Slab & Warm LED Cove Strip
  const ceilingSlab = new THREE.Mesh(new THREE.BoxGeometry(25.2, 0.32, 13.2), plasterWallMat);
  ceilingSlab.position.set(0, 4.62, -3.1);
  ceilingSlab.castShadow = true;
  root.add(ceilingSlab);

  const coveStrip = new THREE.Mesh(
    new THREE.BoxGeometry(23.2, 0.05, 0.12),
    new THREE.MeshBasicMaterial({ color: 0xffe4b8 })
  );
  coveStrip.position.set(0, 4.44, -8.85);
  root.add(coveStrip);

  for (let sx = -11.4; sx <= 11.4; sx += 0.65) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.1, 11.8), walnutMat);
    slat.position.set(sx, 4.42, -3.1);
    root.add(slat);
  }

  // Curtain Wall & Sheer Linen Drapes
  const addGlassBay = (w, x, z, rotY = 0) => {
    const pane = new THREE.Mesh(new THREE.BoxGeometry(w, 4.4, 0.05), glassMat);
    pane.position.set(x, 2.22, z);
    pane.rotation.y = rotY;
    root.add(pane);
  };

  addGlassBay(8.6, -7.7, 3.0);
  addGlassBay(8.6, 7.7, 3.0);
  addGlassBay(12.0, -12.0, -3.0, Math.PI / 2);
  addGlassBay(12.0, 12.0, -3.0, Math.PI / 2);

  [-12, -7.7, -3.4, 3.4, 7.7, 12].forEach((mx) => {
    const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.1, 4.5, 0.12), darkBronzeMat);
    mullion.position.set(mx, 2.25, 3.0);
    mullion.castShadow = true;
    root.add(mullion);
  });

  // Sheer linen drapes flanking the open pocket doors
  const drapeMat = new THREE.MeshStandardMaterial({
    color: 0xf4f0e8,
    roughness: 0.92,
    transparent: true,
    opacity: 0.85,
  });
  [-4.1, 4.1].forEach((dx) => {
    const drape = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.35, 4.35, 12), drapeMat);
    drape.position.set(dx, 2.2, 2.72);
    drape.scale.set(1.6, 1, 0.55);
    drape.castShadow = true;
    root.add(drape);
  });

  // 8. INTERIOR LIVING ZONE (Marble Hearth with Real Fire, Detailed Sofa, Rug, Decor)
  const fireplaceWall = new THREE.Mesh(new THREE.BoxGeometry(0.65, 4.45, 3.4), marbleMat);
  fireplaceWall.position.set(-10.2, 2.22, -3.2);
  fireplaceWall.castShadow = true;
  fireplaceWall.receiveShadow = true;
  root.add(fireplaceWall);

  const hearthRecess = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.62, 2.2),
    new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.7 })
  );
  hearthRecess.position.set(-9.94, 0.75, -3.2);
  root.add(hearthRecess);

  addRealFire(1.75, -9.86, 0.52, -3.2, Math.PI / 2, new THREE.Vector3(0, 0.5, 0.75));

  // Woven Wool Area Rug
  const rug = new THREE.Mesh(
    new THREE.BoxGeometry(7.0, 0.03, 5.4),
    new THREE.MeshStandardMaterial({ color: 0xd9d2c5, roughness: 0.96 })
  );
  rug.position.set(-4.8, 0.055, -2.8);
  rug.receiveShadow = true;
  root.add(rug);

  // L-Shaped Bouclé Sectional Sofa + Throw Pillows
  const sofaMain = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.45, 4.5), boucleMat);
  sofaMain.position.set(-2.5, 0.27, -2.8);
  sofaMain.castShadow = true;
  sofaMain.receiveShadow = true;
  root.add(sofaMain);

  const sofaMainBack = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.5, 4.5), boucleMat);
  sofaMainBack.position.set(-1.95, 0.68, -2.8);
  sofaMainBack.castShadow = true;
  root.add(sofaMainBack);

  const sofaChaise = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.45, 1.35), boucleMat);
  sofaChaise.position.set(-3.8, 0.27, -0.95);
  sofaChaise.castShadow = true;
  sofaChaise.receiveShadow = true;
  root.add(sofaChaise);

  [-4.2, -3.0, -1.8].forEach((pz, idx) => {
    const pil = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.36, 0.44),
      idx % 2 === 0 ? pillowTerracotta : pillowOchre
    );
    pil.position.set(-2.22, 0.62, pz);
    pil.rotation.z = 0.22;
    pil.castShadow = true;
    root.add(pil);
  });

  // Arching Brushed Brass Floor Lamp beside Sofa
  const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.28, 0.06, 16), marbleMat);
  lampBase.position.set(-1.55, 0.05, -0.5);
  const lampStem = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 2.25, 8), brushedBrassMat);
  lampStem.position.set(-1.55, 1.15, -0.5);
  const lampShade = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.34, 0.32, 20),
    new THREE.MeshStandardMaterial({
      color: 0xf6efe2,
      emissive: 0xffd79c,
      emissiveIntensity: 0.45,
      roughness: 0.8,
    })
  );
  lampShade.position.set(-1.95, 2.18, -0.75);
  root.add(lampBase, lampStem, lampShade);

  // Travertine Coffee Table + Art Books + Sculptural Vase
  const coffeeTable = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.34, 2.25), travertineMat);
  coffeeTable.position.set(-5.3, 0.22, -3.0);
  coffeeTable.castShadow = true;
  coffeeTable.receiveShadow = true;
  root.add(coffeeTable);

  const book1 = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.05, 0.32),
    new THREE.MeshStandardMaterial({ color: 0x22201e, roughness: 0.7 })
  );
  book1.position.set(-5.1, 0.415, -2.5);
  const book2 = new THREE.Mesh(
    new THREE.BoxGeometry(0.36, 0.045, 0.28),
    new THREE.MeshStandardMaterial({ color: 0xd6b27c, roughness: 0.6 })
  );
  book2.position.set(-5.1, 0.46, -2.5);
  book2.rotation.y = 0.14;

  const vase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.09, 0.14, 0.34, 16),
    new THREE.MeshStandardMaterial({ color: 0xc4b8a6, roughness: 0.4 })
  );
  vase.position.set(-5.5, 0.56, -3.45);
  vase.castShadow = true;
  root.add(book1, book2, vase);

  // 9. CHEF'S GALLERY KITCHEN & DECORATIONS
  const island = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.96, 1.55), marbleMat);
  island.position.set(6.2, 0.48, -3.2);
  island.castShadow = true;
  island.receiveShadow = true;
  root.add(island);

  // Sculptural Marble Bowl on Island
  const fruitBowl = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.18, 0.14, 20),
    travertineMat
  );
  fruitBowl.position.set(5.4, 1.03, -3.2);
  root.add(fruitBowl);

  // 3 Minimalist Brass & Bouclé Barstools with curved backrests
  [4.5, 6.2, 7.9].forEach((bx) => {
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.68, 10), brushedBrassMat);
    stem.position.set(bx, 0.34, -2.05);
    const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.22, 0.1, 16), boucleMat);
    seat.position.set(bx, 0.72, -2.05);
    seat.castShadow = true;
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.22, 0.06), boucleMat);
    back.position.set(bx, 0.86, -1.84);
    root.add(stem, seat, back);
  });

  // 3 Sculptural Brass Pendant Lights above Island
  [4.7, 6.2, 7.7].forEach((px) => {
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.8, 6), darkBronzeMat);
    cord.position.set(px, 3.5, -3.2);
    const shade = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.22, 20, 1, true), brushedBrassMat);
    shade.position.set(px, 2.55, -3.2);
    root.add(cord, shade);
  });

  const kitchenLight = new THREE.PointLight(0xffdfb0, 1.4, 14);
  kitchenLight.position.set(6.2, 3.2, -3.2);
  root.add(kitchenLight);
  env.registerInteriorLight(kitchenLight, 1.4);

  const greatRoomLight = new THREE.PointLight(0xffe6c4, 1.3, 16);
  greatRoomLight.position.set(-4.5, 3.8, -2.5);
  root.add(greatRoomLight);
  env.registerInteriorLight(greatRoomLight, 1.3);

  // Backlit Walnut & Fluted Glass Cabinetry Wall
  const cabinetry = new THREE.Mesh(new THREE.BoxGeometry(6.8, 3.8, 0.75), walnutMat);
  cabinetry.position.set(6.2, 1.9, -8.6);
  cabinetry.castShadow = true;
  cabinetry.receiveShadow = true;
  root.add(cabinetry);

  // Integrated Stainless Oven & Wine Showcase Niche
  const wineNiche = new THREE.Mesh(
    new THREE.BoxGeometry(2.0, 2.2, 0.1),
    new THREE.MeshStandardMaterial({
      color: 0x2a1f16,
      emissive: 0xffc878,
      emissiveIntensity: 0.25,
    })
  );
  wineNiche.position.set(8.1, 2.1, -8.2);
  root.add(wineNiche);

  // 10. FINE-ART GALLERY PAINTINGS WITH BRASS FRAMES
  const addPainting = (tex, w, h, x, y, z) => {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(w + 0.12, h + 0.12, 0.08), brushedBrassMat);
    frame.position.set(x, y, z);
    const canvasMesh = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, 0.04),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55 })
    );
    canvasMesh.position.set(x, y, z + 0.04);
    root.add(frame, canvasMesh);
  };

  addPainting(artGoldMap, 3.1, 1.95, -4.8, 2.25, -8.86);
  addPainting(artHorizonMap, 2.1, 1.55, 0.6, 2.25, -8.9);

  scene.add(root);

  return {
    root,
    update(elapsed) {
      if (waterMat) {
        waterMat.uniforms.uTime.value = elapsed;
      }
      for (const fm of flameMaterials) {
        fm.uniforms.uTime.value = elapsed;
      }
      for (const fl of animatedLights) {
        fl.intensity =
          fl.userData.baseIntensity *
          (0.88 + Math.sin(elapsed * 11.2) * 0.08 + Math.cos(elapsed * 17.5) * 0.04);
      }
    },
  };
}
