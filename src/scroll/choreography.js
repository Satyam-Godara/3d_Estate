import * as THREE from 'three';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger);

/**
 * Defines the 4-chapter camera spline & lookAt choreography:
 * 1. Aerial Height View -> 2. Facade Descent -> 3. Balcony POV -> 4. Interior Sanctuary
 */
export function createScrollChoreography({
  onChapterChange,
  onProgress,
}) {
  const posCurve = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(26, 26, 30),     // 01 Aerial Height View
      new THREE.Vector3(17, 7.2, 18.5),  // 02 Facade & Terrace Edge
      new THREE.Vector3(-2.6, 1.75, 9.6),// 03 Balcony POV (Eye-level)
      new THREE.Vector3(0.4, 1.72, 2.8), // Gliding through open pocket doors
      new THREE.Vector3(1.6, 1.85, -1.2),// 04 Interior Great Room & Kitchen
    ],
    false,
    'catmullrom',
    0.45
  );

  const targetCurve = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(0, 1.2, 2.0),    // 01 Looking at penthouse crown
      new THREE.Vector3(0, 2.0, 3.8),    // 02 Looking at curtain wall
      new THREE.Vector3(0.2, 1.7, 2.0),  // 03 Looking across terrace into interior
      new THREE.Vector3(-0.8, 1.65, -3.2),
      new THREE.Vector3(-1.2, 1.65, -3.5),// 04 Framing fireplace + island
    ],
    false,
    'catmullrom',
    0.45
  );

  const state = {
    progress: 0,
    activeChapter: 0,
    isExplore: false,
  };

  // Lenis smooth scroll synced with GSAP ScrollTrigger
  const lenis = new Lenis({
    duration: 1.25,
    easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    smoothWheel: true,
  });

  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((time) => {
    lenis.raf(time * 1000);
  });
  gsap.ticker.lagSmoothing(0);

  // Master scroll progress trigger across the entire scroll-container
  ScrollTrigger.create({
    trigger: '#scroll-container',
    start: 'top top',
    end: 'bottom bottom',
    scrub: 0.9,
    onUpdate: (self) => {
      state.progress = self.progress;
      onProgress?.(self.progress);
    },
  });

  // Chapter triggers for HUD active pills
  const chapters = document.querySelectorAll('.chapter');
  chapters.forEach((el, idx) => {
    ScrollTrigger.create({
      trigger: el,
      start: 'top 55%',
      end: 'bottom 55%',
      onEnter: () => {
        state.activeChapter = idx;
        onChapterChange?.(idx);
      },
      onEnterBack: () => {
        state.activeChapter = idx;
        onChapterChange?.(idx);
      },
    });
  });

  function scrollTo(selector) {
    const target = document.querySelector(selector);
    if (target) {
      lenis.scrollTo(target, { offset: 0, duration: 1.5 });
    }
  }

  function setExploreMode(enabled) {
    state.isExplore = enabled;
    if (enabled) {
      lenis.stop();
    } else {
      lenis.start();
    }
  }

  const tmpPos = new THREE.Vector3();
  const tmpTarget = new THREE.Vector3();

  function sampleCamera(outPos, outTarget) {
    const t = THREE.MathUtils.clamp(state.progress, 0, 1);
    posCurve.getPointAt(t, tmpPos);
    targetCurve.getPointAt(t, tmpTarget);
    outPos.copy(tmpPos);
    outTarget.copy(tmpTarget);
  }

  return {
    state,
    scrollTo,
    setExploreMode,
    sampleCamera,
  };
}
