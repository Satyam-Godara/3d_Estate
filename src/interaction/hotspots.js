import * as THREE from 'three';

const HOTSPOTS_DATA = [
  {
    id: 'pool',
    label: 'Infinity Plunge Pool',
    tag: 'OUTDOOR · SKY TERRACE',
    position: new THREE.Vector3(-7.6, 0.85, 8.2),
    maxDist: 56,
    description:
      'Heated saltwater infinity-edge plunge pool clad in honed basalt slate with underwater architectural illumination.',
    metrics: [
      { k: 'Dimensions', v: '26 ft × 15 ft' },
      { k: 'Decking', v: 'Roman Travertine' },
    ],
  },
  {
    id: 'fire-lounge',
    label: 'Sunken Fire Lounge',
    tag: 'OUTDOOR · ENTERTAINING',
    position: new THREE.Vector3(7.8, 0.9, 8.3),
    maxDist: 56,
    description:
      'Wind-sheltered outdoor lounge anchored by a monolithic Calacatta linear fire table and weather-resistant bouclé seating.',
    metrics: [
      { k: 'Seating', v: '8–10 Guests' },
      { k: 'Balustrade', v: 'Low-Iron Glass' },
    ],
  },
  {
    id: 'curtain-wall',
    label: 'Motorized Pocket Doors',
    tag: 'ENVELOPE · GLAZING',
    position: new THREE.Vector3(0.0, 2.4, 3.0),
    maxDist: 45,
    description:
      '20-foot span motorized triple-glazed pocket doors that retract seamlessly, merging the Great Room with the Sky Terrace.',
    metrics: [
      { k: 'Clear Height', v: '14 ft 6 in' },
      { k: 'Acoustic Rating', v: 'STC 48 Triple-Pane' },
    ],
  },
  {
    id: 'fireplace',
    label: 'Calacatta Hearth',
    tag: 'INTERIOR · GREAT ROOM',
    position: new THREE.Vector3(-9.6, 1.5, -3.2),
    maxDist: 30,
    description:
      'Floor-to-ceiling bookmatched Calacatta Gold marble hearth wall paired with a bespoke L-shaped bouclé sectional.',
    metrics: [
      { k: 'Flooring', v: 'European Herringbone' },
      { k: 'Fireplace', v: '72" Linear Gas' },
    ],
  },
  {
    id: 'kitchen-island',
    label: 'Chef’s Marble Island',
    tag: 'INTERIOR · GALLERY KITCHEN',
    position: new THREE.Vector3(6.2, 1.35, -3.2),
    maxDist: 30,
    description:
      '16-foot monolithic Calacatta waterfall island with brushed champagne brass pendants and integrated Gaggenau suite.',
    metrics: [
      { k: 'Appliances', v: 'Gaggenau 400 Series' },
      { k: 'Millwork', v: 'Smoked Walnut' },
    ],
  },
];

export function createHotspotsSystem(camera) {
  const layer = document.getElementById('hotspots-layer');
  const card = document.getElementById('hotspot-card');
  const tagEl = document.getElementById('hotspot-tag');
  const titleEl = document.getElementById('hotspot-title');
  const descEl = document.getElementById('hotspot-desc');
  const metricsEl = document.getElementById('hotspot-metrics');
  const closeBtn = document.getElementById('hotspot-close');

  let activeId = null;

  const pins = HOTSPOTS_DATA.map((item) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'hotspot-pin';
    btn.innerHTML = `<span class="hotspot-dot"></span><span>${item.label}</span>`;
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      selectHotspot(item.id);
    });
    layer.appendChild(btn);
    return { ...item, el: btn };
  });

  function selectHotspot(id) {
    const item = pins.find((p) => p.id === id);
    if (!item) return;

    activeId = id;
    pins.forEach((p) => p.el.classList.toggle('is-selected', p.id === id));

    tagEl.textContent = item.tag;
    titleEl.textContent = item.label;
    descEl.textContent = item.description;
    metricsEl.innerHTML = item.metrics
      .map((m) => `<div><dt>${m.k}</dt><dd>${m.v}</dd></div>`)
      .join('');
    card.hidden = false;
  }

  function closeCard() {
    activeId = null;
    card.hidden = true;
    pins.forEach((p) => p.el.classList.remove('is-selected'));
  }

  closeBtn.addEventListener('click', closeCard);

  const projected = new THREE.Vector3();

  function update() {
    const width = window.innerWidth;
    const height = window.innerHeight;

    for (const pin of pins) {
      const dist = camera.position.distanceTo(pin.position);
      projected.copy(pin.position).project(camera);

      const behindCamera = projected.z > 1 || projected.z < -1;
      const outOfRange = dist > pin.maxDist;
      const offScreen =
        projected.x < -0.92 ||
        projected.x > 0.92 ||
        projected.y < -0.88 ||
        projected.y > 0.88;

      if (behindCamera || outOfRange || offScreen) {
        pin.el.classList.add('is-hidden');
        continue;
      }

      pin.el.classList.remove('is-hidden');
      const x = (projected.x * 0.5 + 0.5) * width;
      const y = (-projected.y * 0.5 + 0.5) * height;
      pin.el.style.left = `${x.toFixed(1)}px`;
      pin.el.style.top = `${y.toFixed(1)}px`;
    }
  }

  return { update, closeCard, selectHotspot };
}
