import * as THREE from 'three';
import { createSkyscraperWindowTextures } from './textures.js';

/**
 * Builds a detailed Manhattan-style urban skyline around 880 Mercer:
 * - Stepped Art-Deco & modern glass curtain-wall towers
 * - Rooftop mechanical penthouses, spires, glowing crown bands, and FAA beacons
 * - Illuminated street/avenue grid far below for aerial depth
 */
export function buildSkyline(scene, env) {
  const skylineGroup = new THREE.Group();
  const beacons = [];

  const winSetA = createSkyscraperWindowTextures(1, 2);
  const winSetB = createSkyscraperWindowTextures(2, 3);

  const towerMatA = new THREE.MeshStandardMaterial({
    map: winSetA.map,
    emissiveMap: winSetA.emissiveMap,
    emissive: new THREE.Color('#ffdca8'),
    emissiveIntensity: 0.14,
    roughness: 0.24,
    metalness: 0.76,
  });

  const towerMatB = new THREE.MeshStandardMaterial({
    map: winSetB.map,
    emissiveMap: winSetB.emissiveMap,
    emissive: new THREE.Color('#c8e2ff'),
    emissiveIntensity: 0.14,
    color: new THREE.Color('#8ea2ba'),
    roughness: 0.18,
    metalness: 0.85,
  });

  const towerMatBronze = new THREE.MeshStandardMaterial({
    map: winSetA.map,
    emissiveMap: winSetA.emissiveMap,
    emissive: new THREE.Color('#ffcf96'),
    emissiveIntensity: 0.14,
    color: new THREE.Color('#6b5a4e'),
    roughness: 0.28,
    metalness: 0.78,
  });

  const crownGlowMat = new THREE.MeshStandardMaterial({
    color: 0xffe4b5,
    emissive: 0xffd28a,
    emissiveIntensity: 0.2,
    roughness: 0.3,
  });

  env.registerCityMaterial(towerMatA);
  env.registerCityMaterial(towerMatB);
  env.registerCityMaterial(towerMatBronze);
  env.registerCityMaterial(crownGlowMat);

  const spireMat = new THREE.MeshStandardMaterial({
    color: 0x3b4252,
    metalness: 0.88,
    roughness: 0.22,
  });

  const roofHvacMat = new THREE.MeshStandardMaterial({
    color: 0x262c36,
    roughness: 0.7,
    metalness: 0.4,
  });

  // Deterministic pseudo-random helper
  let seed = 42;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // Ground urban plane + glowing avenue grid far below (y = -68)
  const groundPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(520, 520),
    new THREE.MeshStandardMaterial({ color: 0x0b0e14, roughness: 0.92 })
  );
  groundPlane.rotation.x = -Math.PI / 2;
  groundPlane.position.y = -68;
  skylineGroup.add(groundPlane);

  const streetMat = new THREE.MeshStandardMaterial({
    color: 0x222630,
    emissive: 0xffc478,
    emissiveIntensity: 0.15,
  });
  env.registerCityMaterial(streetMat);

  for (let s = -160; s <= 160; s += 32) {
    const ave = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 360), streetMat);
    ave.rotation.x = -Math.PI / 2;
    ave.position.set(s, -67.92, 0);
    skylineGroup.add(ave);

    const cross = new THREE.Mesh(new THREE.PlaneGeometry(360, 0.9), streetMat);
    cross.rotation.x = -Math.PI / 2;
    cross.position.set(0, -67.92, s);
    skylineGroup.add(cross);
  }

  const mats = [towerMatA, towerMatB, towerMatBronze];
  const count = 64;

  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + rand() * 0.16;
    const radius = 33 + rand() * 96;
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;

    const width = 7.5 + rand() * 11;
    const depth = 7.5 + rand() * 11;
    const height = 42 + rand() * 54;
    const mat = mats[i % mats.length];

    // Base Podium
    const podiumH = 8 + rand() * 6;
    const podium = new THREE.Mesh(
      new THREE.BoxGeometry(width * 1.12, podiumH, depth * 1.12),
      mat
    );
    podium.position.set(x, -68 + podiumH / 2, z);
    skylineGroup.add(podium);

    // Main Tower Shaft
    const tower = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), mat);
    tower.position.set(x, -68 + height / 2, z);
    skylineGroup.add(tower);

    const topY = -68 + height;

    // Rooftop mechanical parapet & HVAC units
    const parapet = new THREE.Mesh(
      new THREE.BoxGeometry(width * 0.92, 0.7, depth * 0.92),
      roofHvacMat
    );
    parapet.position.set(x, topY + 0.35, z);
    skylineGroup.add(parapet);

    // Stepped architectural crown on taller skyscrapers
    if (rand() > 0.35) {
      const crownH = 5 + rand() * 10;
      const crown = new THREE.Mesh(
        new THREE.BoxGeometry(width * 0.66, crownH, depth * 0.66),
        mat
      );
      crown.position.set(x, topY + crownH / 2, z);
      skylineGroup.add(crown);

      // Glowing architectural crown trim
      const trim = new THREE.Mesh(
        new THREE.BoxGeometry(width * 0.68, 0.32, depth * 0.68),
        crownGlowMat
      );
      trim.position.set(x, topY + crownH - 0.4, z);
      skylineGroup.add(trim);

      if (rand() > 0.42) {
        const spireH = 9 + rand() * 8;
        const spire = new THREE.Mesh(
          new THREE.CylinderGeometry(0.06, 0.3, spireH, 6),
          spireMat
        );
        spire.position.set(x, topY + crownH + spireH / 2, z);
        skylineGroup.add(spire);

        // Red FAA aviation beacon at spire tip
        const beaconMat = new THREE.MeshBasicMaterial({ color: 0xff2a2a });
        const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), beaconMat);
        beacon.position.set(x, topY + crownH + spireH + 0.1, z);
        beacon.userData.phase = rand() * Math.PI * 2;
        skylineGroup.add(beacon);
        beacons.push(beacon);
      }
    }
  }

  scene.add(skylineGroup);

  return {
    group: skylineGroup,
    update(elapsed) {
      for (const b of beacons) {
        const pulse = Math.sin(elapsed * 2.4 + b.userData.phase);
        b.visible = pulse > -0.15;
      }
    },
  };
}
