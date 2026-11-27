import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { createEnvironment } from './scene/environment.js';
import { buildSkyline } from './scene/buildSkyline.js';
import { buildPenthouse } from './scene/buildPenthouse.js';
import { createScrollChoreography } from './scroll/choreography.js';
import { createHotspotsSystem } from './interaction/hotspots.js';

// 1. Renderer & Camera Setup
const canvas = document.getElementById('webgl-canvas');
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: 'high-performance',
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(
  48,
  window.innerWidth / window.innerHeight,
  0.15,
  450
);
camera.position.set(26, 26, 30);

// 2. Environment, Skyline & Procedural Penthouse
const env = createEnvironment(scene, renderer);
const skyline = buildSkyline(scene, env);
const penthouse = buildPenthouse(scene, env);

// 3. OrbitControls for 360° Free Explore Mode
const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.maxDistance = 65;
controls.minDistance = 2.0;
controls.maxPolarAngle = Math.PI * 0.54;
controls.enabled = false;

// 4. Scroll Choreography & UI Sync
const navPills = document.querySelectorAll('.nav-pill');
const progressFill = document.getElementById('progress-fill');
const progressCode = document.getElementById('progress-chapter-code');

const choreography = createScrollChoreography({
  onChapterChange: (idx) => {
    navPills.forEach((pill, i) => pill.classList.toggle('is-active', i === idx));
    progressCode.textContent = `0${idx + 1} / 04`;
  },
  onProgress: (p) => {
    progressFill.style.height = `${(p * 100).toFixed(1)}%`;
  },
});

// Nav Pill Smooth Scroll
document.querySelectorAll('[data-target], [data-scroll-to]').forEach((el) => {
  el.addEventListener('click', (e) => {
    e.preventDefault();
    if (choreography.state.isExplore) toggleExplore(false);
    const target = el.dataset.target || el.dataset.scrollTo;
    choreography.scrollTo(target);
  });
});

// 5. Mouse-Look Parallax (Smooth Damped)
const pointer = { x: 0, y: 0, smoothX: 0, smoothY: 0 };
window.addEventListener('pointermove', (e) => {
  pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
  pointer.y = (e.clientY / window.innerHeight) * 2 - 1;
});

// 6. Explore 360° Mode Toggle
const exploreBtn = document.getElementById('explore-toggle');
const exploreLabel = document.getElementById('explore-label');
const exploreBanner = document.getElementById('explore-banner');
const exitExploreBtn = document.getElementById('exit-explore');

const desiredPos = new THREE.Vector3();
const desiredTarget = new THREE.Vector3();

function toggleExplore(forceState) {
  const next = typeof forceState === 'boolean' ? forceState : !choreography.state.isExplore;
  choreography.setExploreMode(next);
  controls.enabled = next;

  if (next) {
    choreography.sampleCamera(desiredPos, desiredTarget);
    controls.target.copy(desiredTarget);
    controls.update();
  }

  document.body.classList.toggle('explore-active', next);
  exploreBtn.classList.toggle('is-active', next);
  exploreBtn.setAttribute('aria-pressed', String(next));
  exploreLabel.textContent = next ? 'Exit Explore' : 'Explore 360°';
  exploreBanner.hidden = !next;
}

exploreBtn.addEventListener('click', () => toggleExplore());
exitExploreBtn.addEventListener('click', () => toggleExplore(false));
document.querySelectorAll('[data-explore-here]').forEach((btn) => {
  btn.addEventListener('click', () => toggleExplore(true));
});

// 7. Day / Golden Hour / Night Lighting Switcher
const lightButtons = document.querySelectorAll('.light-btn');
lightButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    lightButtons.forEach((b) => b.classList.remove('is-active'));
    btn.classList.add('is-active');
    env.setMode(btn.dataset.light);
  });
});

// 8. Hotspots System
const hotspots = createHotspotsSystem(camera);

// 9. Private Viewing Modal (<dialog>)
const dialog = document.getElementById('inquiry-dialog');
const form = document.getElementById('inquiry-form');
const successBox = document.getElementById('inquiry-success');

const openDialog = () => {
  form.hidden = false;
  successBox.hidden = true;
  dialog.showModal();
};

document.getElementById('open-inquiry').addEventListener('click', openDialog);
document.getElementById('open-inquiry-bottom').addEventListener('click', openDialog);
document.getElementById('dialog-close').addEventListener('click', () => dialog.close());
document.getElementById('dialog-done').addEventListener('click', () => dialog.close());

dialog.addEventListener('click', (e) => {
  if (e.target === dialog) dialog.close();
});

form.addEventListener('submit', (e) => {
  e.preventDefault();
  form.hidden = true;
  successBox.hidden = false;
});

// 10. Preloader Dismissal
const preloader = document.getElementById('preloader');
const preloaderBar = document.getElementById('preloader-bar');
requestAnimationFrame(() => {
  preloaderBar.style.width = '100%';
  setTimeout(() => {
    preloader.classList.add('is-hidden');
  }, 450);
});

// 11. Resize Handler
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// 12. Render Loop
const clock = new THREE.Clock();
const camRight = new THREE.Vector3();
const camUp = new THREE.Vector3();

function animate() {
  requestAnimationFrame(animate);
  const elapsed = clock.getElapsedTime();

  // Smooth mouse parallax damping
  pointer.smoothX += (pointer.x - pointer.smoothX) * 0.055;
  pointer.smoothY += (pointer.y - pointer.smoothY) * 0.055;

  if (choreography.state.isExplore) {
    controls.update();
  } else {
    choreography.sampleCamera(desiredPos, desiredTarget);

    // Apply subtle parallax offset perpendicular to view direction
    camRight.subVectors(desiredTarget, desiredPos).cross(camera.up).normalize();
    camUp.copy(camera.up);

    const parallaxStrength = THREE.MathUtils.lerp(1.4, 0.35, choreography.state.progress);
    desiredPos.addScaledVector(camRight, pointer.smoothX * parallaxStrength);
    desiredPos.addScaledVector(camUp, -pointer.smoothY * parallaxStrength * 0.55);

    camera.position.lerp(desiredPos, 0.09);
    camera.lookAt(desiredTarget);
  }

  skyline.update(elapsed);
  penthouse.update(elapsed);
  hotspots.update();
  renderer.render(scene, camera);
}

animate();
