import * as THREE from 'three';

function createCanvas(size = 512) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  return { canvas, ctx: canvas.getContext('2d') };
}

function configureTexture(tex, repeatX = 1, repeatY = 1, srgb = true) {
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 8;
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * European oak herringbone/plank wood texture + roughness map.
 */
export function createWoodTextures(repeatX = 4, repeatY = 4) {
  const size = 512;
  const { canvas: colCanvas, ctx: colCtx } = createCanvas(size);
  const { canvas: roughCanvas, ctx: roughCtx } = createCanvas(size);

  colCtx.fillStyle = '#8b6848';
  colCtx.fillRect(0, 0, size, size);
  roughCtx.fillStyle = '#7a7a7a';
  roughCtx.fillRect(0, 0, size, size);

  const rows = 8;
  const cols = 4;
  const plankH = size / rows;
  const plankW = size / cols;

  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (plankW * 0.5);
    for (let c = -1; c <= cols; c++) {
      const x = c * plankW + offset;
      const y = r * plankH;
      const tone = 115 + Math.floor(Math.random() * 32);
      const rTone = 100 + Math.floor(Math.random() * 35);

      colCtx.fillStyle = `rgb(${tone + 26}, ${tone - 4}, ${tone - 36})`;
      colCtx.fillRect(x + 1, y + 1, plankW - 2, plankH - 2);

      roughCtx.fillStyle = `rgb(${rTone}, ${rTone}, ${rTone})`;
      roughCtx.fillRect(x + 1, y + 1, plankW - 2, plankH - 2);

      colCtx.strokeStyle = 'rgba(58, 36, 18, 0.16)';
      colCtx.lineWidth = 1;
      for (let g = 0; g < 6; g++) {
        const gy = y + 4 + (g / 6) * (plankH - 8);
        colCtx.beginPath();
        colCtx.moveTo(x + 2, gy);
        colCtx.bezierCurveTo(
          x + plankW * 0.33,
          gy + (Math.random() - 0.5) * 4,
          x + plankW * 0.66,
          gy + (Math.random() - 0.5) * 4,
          x + plankW - 2,
          gy
        );
        colCtx.stroke();
      }

      colCtx.strokeStyle = 'rgba(42, 26, 14, 0.45)';
      colCtx.strokeRect(x + 0.5, y + 0.5, plankW - 1, plankH - 1);
    }
  }

  return {
    map: configureTexture(new THREE.CanvasTexture(colCanvas), repeatX, repeatY, true),
    roughnessMap: configureTexture(new THREE.CanvasTexture(roughCanvas), repeatX, repeatY, false),
  };
}

/**
 * Veined Calacatta marble texture for kitchen island & fireplace.
 */
export function createMarbleTexture(repeatX = 1, repeatY = 1) {
  const size = 512;
  const { canvas, ctx } = createCanvas(size);

  const grad = ctx.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, '#f5f2ec');
  grad.addColorStop(0.5, '#ede8df');
  grad.addColorStop(1, '#f3efe8');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 18; i++) {
    const cx = Math.random() * size;
    const cy = Math.random() * size;
    const rad = 40 + Math.random() * 90;
    const rg = ctx.createRadialGradient(cx, cy, 4, cx, cy, rad);
    rg.addColorStop(0, 'rgba(195, 184, 168, 0.18)');
    rg.addColorStop(1, 'rgba(195, 184, 168, 0)');
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, size, size);
  }

  for (let v = 0; v < 9; v++) {
    let x = Math.random() * size;
    let y = 0;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.strokeStyle = v % 3 === 0 ? 'rgba(168, 138, 96, 0.34)' : 'rgba(110, 104, 96, 0.28)';
    ctx.lineWidth = 0.8 + Math.random() * 2.2;
    while (y < size) {
      y += 24;
      x += (Math.random() - 0.45) * 42;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  return configureTexture(new THREE.CanvasTexture(canvas), repeatX, repeatY, true);
}

/**
 * Honed Roman travertine stone pavers for the sky terrace.
 */
export function createTravertineTextures(repeatX = 6, repeatY = 6) {
  const size = 512;
  const { canvas, ctx } = createCanvas(size);

  ctx.fillStyle = '#d4cab9';
  ctx.fillRect(0, 0, size, size);

  const tiles = 4;
  const tileS = size / tiles;

  for (let r = 0; r < tiles; r++) {
    for (let c = 0; c < tiles; c++) {
      const x = c * tileS;
      const y = r * tileS;
      const v = 202 + Math.floor(Math.random() * 18);
      ctx.fillStyle = `rgb(${v + 8}, ${v}, ${v - 14})`;
      ctx.fillRect(x + 2, y + 2, tileS - 4, tileS - 4);

      ctx.fillStyle = 'rgba(140, 126, 108, 0.14)';
      for (let p = 0; p < 24; p++) {
        ctx.fillRect(
          x + 6 + Math.random() * (tileS - 18),
          y + 6 + Math.random() * (tileS - 12),
          4 + Math.random() * 12,
          1.5
        );
      }

      ctx.strokeStyle = 'rgba(110, 102, 92, 0.35)';
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 1, y + 1, tileS - 2, tileS - 2);
    }
  }

  return configureTexture(new THREE.CanvasTexture(canvas), repeatX, repeatY, true);
}

/**
 * Deep slate & teal glass-mosaic tile texture for the infinity plunge pool basin.
 */
export function createPoolTileTexture(repeatX = 6, repeatY = 4) {
  const size = 256;
  const { canvas, ctx } = createCanvas(size);
  ctx.fillStyle = '#0c2c38';
  ctx.fillRect(0, 0, size, size);

  const n = 16;
  const cell = size / n;
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      const shade = Math.random();
      ctx.fillStyle =
        shade > 0.65
          ? '#174d61'
          : shade > 0.3
            ? '#113a4a'
            : '#0b2936';
      ctx.fillRect(c * cell + 1, r * cell + 1, cell - 2, cell - 2);
    }
  }
  return configureTexture(new THREE.CanvasTexture(canvas), repeatX, repeatY, true);
}

/**
 * Fluted vertical oak wood paneling texture for interior feature walls.
 */
export function createFlutedWoodTexture(repeatX = 4, repeatY = 2) {
  const size = 256;
  const { canvas, ctx } = createCanvas(size);
  ctx.fillStyle = '#523926';
  ctx.fillRect(0, 0, size, size);

  const flutes = 24;
  const fw = size / flutes;
  for (let i = 0; i < flutes; i++) {
    const x = i * fw;
    const g = ctx.createLinearGradient(x, 0, x + fw, 0);
    g.addColorStop(0, '#2a1b10');
    g.addColorStop(0.35, '#6e4e35');
    g.addColorStop(0.65, '#825f43');
    g.addColorStop(1, '#2a1b10');
    ctx.fillStyle = g;
    ctx.fillRect(x, 0, fw, size);
  }
  return configureTexture(new THREE.CanvasTexture(canvas), repeatX, repeatY, true);
}

/**
 * Fine-art abstract gallery painting textures (warm gold/ochre or serene indigo/slate).
 */
export function createPaintingTexture(variant = 'gold') {
  const size = 512;
  const { canvas, ctx } = createCanvas(size);

  if (variant === 'gold') {
    ctx.fillStyle = '#ece5d8';
    ctx.fillRect(0, 0, size, size);

    // Textured brushwork blocks
    const palette = ['#23201e', '#b88c52', '#d6b27c', '#7a5836', '#d8cfc0'];
    for (let i = 0; i < 28; i++) {
      ctx.fillStyle = palette[i % palette.length];
      ctx.globalAlpha = 0.28 + Math.random() * 0.55;
      const w = 60 + Math.random() * 220;
      const h = 40 + Math.random() * 180;
      ctx.fillRect(
        Math.random() * (size - w * 0.5),
        Math.random() * (size - h * 0.5),
        w,
        h
      );
    }
    ctx.globalAlpha = 1;
    // Expressive gold leaf arc
    ctx.strokeStyle = '#d6b27c';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(size * 0.52, size * 0.48, 120, 0.2, Math.PI * 1.45);
    ctx.stroke();
  } else {
    const grad = ctx.createLinearGradient(0, 0, 0, size);
    grad.addColorStop(0, '#cfd8e3');
    grad.addColorStop(0.55, '#6c8096');
    grad.addColorStop(1, '#1d2736');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    ctx.fillStyle = 'rgba(244, 232, 210, 0.72)';
    ctx.beginPath();
    ctx.arc(size * 0.65, size * 0.34, 52, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 3;
    for (let y = size * 0.58; y < size; y += 18) {
      ctx.beginPath();
      ctx.moveTo(40, y);
      ctx.lineTo(size - 40, y);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Illuminated skyscraper facade window grid (diffuse + emissive).
 */
export function createSkyscraperWindowTextures(repeatX = 1, repeatY = 2) {
  const size = 512;
  const { canvas: diffCanvas, ctx: diffCtx } = createCanvas(size);
  const { canvas: emCanvas, ctx: emCtx } = createCanvas(size);

  diffCtx.fillStyle = '#18202c';
  diffCtx.fillRect(0, 0, size, size);
  emCtx.fillStyle = '#000000';
  emCtx.fillRect(0, 0, size, size);

  const cols = 16;
  const rows = 32;
  const cw = size / cols;
  const ch = size / rows;

  for (let r = 0; r < rows; r++) {
    // Occasional dark mechanical floor
    if (r % 12 === 0) {
      diffCtx.fillStyle = '#10151d';
      diffCtx.fillRect(0, r * ch, size, ch);
      continue;
    }
    const floorLitProb = 0.25 + Math.random() * 0.45;
    for (let c = 0; c < cols; c++) {
      const x = c * cw + 3;
      const y = r * ch + 3;
      const w = cw - 6;
      const h = ch - 5;

      diffCtx.fillStyle = '#2c3d52';
      diffCtx.fillRect(x, y, w, h);

      if (Math.random() < floorLitProb) {
        const warm = Math.random() > 0.24;
        emCtx.fillStyle = warm
          ? `rgba(255, 214, 152, ${0.45 + Math.random() * 0.55})`
          : `rgba(182, 220, 255, ${0.35 + Math.random() * 0.45})`;
        emCtx.fillRect(x, y, w, h);
      }
    }
  }

  return {
    map: configureTexture(new THREE.CanvasTexture(diffCanvas), repeatX, repeatY, true),
    emissiveMap: configureTexture(new THREE.CanvasTexture(emCanvas), repeatX, repeatY, true),
  };
}
