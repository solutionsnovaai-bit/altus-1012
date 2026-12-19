import * as THREE from 'three';
import { FLOOR_MATERIALS, FloorMaterialSpec } from '../data/catalog';

export interface PBRTextureSet {
  map: THREE.CanvasTexture;
  normalMap: THREE.DataTexture;
  roughnessMap: THREE.CanvasTexture;
}

const pbrCache = new Map<string, PBRTextureSet>();
let plasterNormalCache: THREE.DataTexture | null = null;
let fabricNormalCache: THREE.DataTexture | null = null;
let woodGrainCache: PBRTextureSet | null = null;

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const n = parseInt(clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function mixRgb(a: [number, number, number], b: [number, number, number], t: number): string {
  const r = Math.round(a[0] + (b[0] - a[0]) * t);
  const g = Math.round(a[1] + (b[1] - a[1]) * t);
  const bl = Math.round(a[2] + (b[2] - a[2]) * t);
  return `rgb(${r},${g},${bl})`;
}

/**
 * Converts a grayscale heightmap canvas into a real Tangent-Space Normal Map
 * using a 3x3 Sobel convolution filter (OpenGL +Y convention).
 */
function heightCanvasToNormalTexture(
  heightCanvas: HTMLCanvasElement,
  strength: number,
  repeat: [number, number]
): THREE.DataTexture {
  const w = heightCanvas.width;
  const h = heightCanvas.height;
  const ctx = heightCanvas.getContext('2d')!;
  const src = ctx.getImageData(0, 0, w, h).data;
  const out = new Uint8Array(w * h * 4);

  const sample = (x: number, y: number): number => {
    const wx = ((x % w) + w) % w;
    const wy = ((y % h) + h) % h;
    return src[(wy * w + wx) * 4] / 255;
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const tl = sample(x - 1, y - 1);
      const t = sample(x, y - 1);
      const tr = sample(x + 1, y - 1);
      const l = sample(x - 1, y);
      const r = sample(x + 1, y);
      const bl = sample(x - 1, y + 1);
      const b = sample(x, y + 1);
      const br = sample(x + 1, y + 1);

      const dX = (tr + 2 * r + br - (tl + 2 * l + bl)) * strength;
      const dY = (bl + 2 * b + br - (tl + 2 * t + tr)) * strength;
      const dZ = 1.0;

      const invLen = 1.0 / Math.sqrt(dX * dX + dY * dY + dZ * dZ);
      const nx = -dX * invLen;
      const ny = -dY * invLen;
      const nz = dZ * invLen;

      const idx = (y * w + x) * 4;
      out[idx] = Math.round((nx * 0.5 + 0.5) * 255);
      out[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      out[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      out[idx + 3] = 255;
    }
  }

  const tex = new THREE.DataTexture(out, w, h, THREE.RGBAFormat);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat[0], repeat[1]);
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

function configureCanvasTexture(
  canvas: HTMLCanvasElement,
  repeat: [number, number],
  isColor: boolean
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat[0], repeat[1]);
  tex.anisotropy = 8;
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.needsUpdate = true;
  return tex;
}

export function getFloorPBR(floorId: string): PBRTextureSet {
  const cached = pbrCache.get(floorId);
  if (cached) return cached;

  const spec: FloorMaterialSpec =
    FLOOR_MATERIALS.find((f) => f.id === floorId) ?? FLOOR_MATERIALS[0];

  const SIZE = 512;
  const albedoCanvas = document.createElement('canvas');
  const heightCanvas = document.createElement('canvas');
  const roughCanvas = document.createElement('canvas');
  albedoCanvas.width = heightCanvas.width = roughCanvas.width = SIZE;
  albedoCanvas.height = heightCanvas.height = roughCanvas.height = SIZE;

  const aCtx = albedoCanvas.getContext('2d')!;
  const hCtx = heightCanvas.getContext('2d')!;
  const rCtx = roughCanvas.getContext('2d')!;

  const rand = mulberry32(floorId.split('').reduce((acc, c) => acc * 31 + c.charCodeAt(0), 7));
  const baseRgb = hexToRgb(spec.baseHex);
  const accentRgb = hexToRgb(spec.accentHex);
  const baseRoughByte = Math.round(spec.roughness * 255);

  aCtx.fillStyle = spec.baseHex;
  aCtx.fillRect(0, 0, SIZE, SIZE);
  hCtx.fillStyle = 'rgb(200,200,200)';
  hCtx.fillRect(0, 0, SIZE, SIZE);
  rCtx.fillStyle = `rgb(${baseRoughByte},${baseRoughByte},${baseRoughByte})`;
  rCtx.fillRect(0, 0, SIZE, SIZE);

  if (spec.pattern === 'planks') {
    const rows = 8;
    const rowH = SIZE / rows;
    for (let r = 0; r < rows; r++) {
      const y = r * rowH;
      const offset = (r % 2 === 0 ? 0.35 : 0.72) * SIZE;
      const splits = [0, offset, SIZE];

      for (let s = 0; s < splits.length - 1; s++) {
        const x0 = splits[s];
        const w = splits[s + 1] - x0;
        const shade = rand() * 0.65;
        aCtx.fillStyle = mixRgb(baseRgb, accentRgb, shade);
        aCtx.fillRect(x0, y, w, rowH);

        const hVal = Math.round(190 + (rand() - 0.5) * 26);
        hCtx.fillStyle = `rgb(${hVal},${hVal},${hVal})`;
        hCtx.fillRect(x0, y, w, rowH);

        const rVal = Math.max(40, Math.min(240, Math.round(baseRoughByte + (rand() - 0.5) * 35)));
        rCtx.fillStyle = `rgb(${rVal},${rVal},${rVal})`;
        rCtx.fillRect(x0, y, w, rowH);

        // Fine wood grain fibers
        for (let g = 0; g < 18; g++) {
          const gy = y + rand() * rowH;
          aCtx.strokeStyle =
            rand() > 0.5 ? 'rgba(60,35,15,0.09)' : 'rgba(255,245,230,0.07)';
          aCtx.lineWidth = 1 + rand() * 1.5;
          aCtx.beginPath();
          aCtx.moveTo(x0, gy);
          aCtx.bezierCurveTo(
            x0 + w * 0.33,
            gy + (rand() - 0.5) * 5,
            x0 + w * 0.66,
            gy + (rand() - 0.5) * 5,
            x0 + w,
            gy
          );
          aCtx.stroke();

          hCtx.strokeStyle = 'rgba(130,130,130,0.22)';
          hCtx.lineWidth = 1;
          hCtx.beginPath();
          hCtx.moveTo(x0, gy);
          hCtx.lineTo(x0 + w, gy);
          hCtx.stroke();
        }
      }

      // Plank bevel seam
      aCtx.fillStyle = spec.groutHex ?? '#7a5938';
      aCtx.fillRect(0, y, SIZE, 2);
      hCtx.fillStyle = 'rgb(70,70,70)';
      hCtx.fillRect(0, y, SIZE, 2.5);
      rCtx.fillStyle = 'rgb(220,220,220)';
      rCtx.fillRect(0, y, SIZE, 2.5);

      aCtx.fillRect(offset, y, 2, rowH);
      hCtx.fillRect(offset, y, 2.5, rowH);
    }
  } else if (spec.pattern === 'herringbone') {
    const step = 64;
    for (let y = -step; y < SIZE + step; y += step) {
      for (let x = -step; x < SIZE + step; x += step) {
        const shade1 = rand() * 0.7;
        const shade2 = rand() * 0.7;
        aCtx.fillStyle = mixRgb(baseRgb, accentRgb, shade1);
        aCtx.fillRect(x, y, step, step / 2);
        aCtx.strokeStyle = spec.groutHex ?? '#6c4928';
        aCtx.lineWidth = 2;
        aCtx.strokeRect(x, y, step, step / 2);

        aCtx.fillStyle = mixRgb(baseRgb, accentRgb, shade2);
        aCtx.fillRect(x, y + step / 2, step / 2, step / 2);
        aCtx.strokeRect(x, y + step / 2, step / 2, step / 2);

        hCtx.strokeStyle = 'rgb(60,60,60)';
        hCtx.lineWidth = 2.5;
        hCtx.strokeRect(x, y, step, step / 2);
        hCtx.strokeRect(x, y + step / 2, step / 2, step / 2);
      }
    }
  } else if (spec.pattern === 'marble') {
    // Organic Calacatta veins
    for (let v = 0; v < 22; v++) {
      let vx = rand() * SIZE;
      let vy = rand() * SIZE;
      aCtx.strokeStyle = `rgba(145, 140, 132, ${0.08 + rand() * 0.16})`;
      aCtx.lineWidth = 0.8 + rand() * 3.2;
      aCtx.beginPath();
      aCtx.moveTo(vx, vy);
      for (let k = 0; k < 6; k++) {
        vx += (rand() - 0.3) * 110;
        vy += (rand() - 0.4) * 90;
        aCtx.lineTo(vx, vy);
      }
      aCtx.stroke();
    }
    // Rectified 2x2 porcelain grout lines
    const tile = SIZE / 2;
    aCtx.strokeStyle = spec.groutHex ?? '#d4d0c8';
    aCtx.lineWidth = 2;
    hCtx.strokeStyle = 'rgb(95,95,95)';
    hCtx.lineWidth = 2.5;
    rCtx.strokeStyle = 'rgb(210,210,210)';
    rCtx.lineWidth = 2.5;
    for (let i = 0; i <= 2; i++) {
      const p = i * tile;
      aCtx.beginPath();
      aCtx.moveTo(p, 0);
      aCtx.lineTo(p, SIZE);
      aCtx.moveTo(0, p);
      aCtx.lineTo(SIZE, p);
      aCtx.stroke();

      hCtx.beginPath();
      hCtx.moveTo(p, 0);
      hCtx.lineTo(p, SIZE);
      hCtx.moveTo(0, p);
      hCtx.lineTo(SIZE, p);
      hCtx.stroke();

      rCtx.beginPath();
      rCtx.moveTo(p, 0);
      rCtx.lineTo(p, SIZE);
      rCtx.moveTo(0, p);
      rCtx.lineTo(SIZE, p);
      rCtx.stroke();
    }
  } else if (spec.pattern === 'large-tile' || spec.pattern === 'small-tile') {
    const count = spec.pattern === 'small-tile' ? 8 : 3;
    const cell = SIZE / count;
    for (let gy = 0; gy < count; gy++) {
      for (let gx = 0; gx < count; gx++) {
        const t = rand() * 0.55;
        aCtx.fillStyle = mixRgb(baseRgb, accentRgb, t);
        aCtx.fillRect(gx * cell, gy * cell, cell, cell);

        const hVal = Math.round(196 + (rand() - 0.5) * 18);
        hCtx.fillStyle = `rgb(${hVal},${hVal},${hVal})`;
        hCtx.fillRect(gx * cell, gy * cell, cell, cell);
      }
    }
    const lineW = spec.pattern === 'small-tile' ? 3 : 2.5;
    aCtx.strokeStyle = spec.groutHex ?? '#b5b8b4';
    aCtx.lineWidth = lineW;
    hCtx.strokeStyle = 'rgb(55,55,55)';
    hCtx.lineWidth = lineW + 1;
    rCtx.strokeStyle = 'rgb(235,235,235)';
    rCtx.lineWidth = lineW + 1;

    for (let i = 0; i <= count; i++) {
      const p = i * cell;
      [aCtx, hCtx, rCtx].forEach((ctx) => {
        ctx.beginPath();
        ctx.moveTo(p, 0);
        ctx.lineTo(p, SIZE);
        ctx.moveTo(0, p);
        ctx.lineTo(SIZE, p);
        ctx.stroke();
      });
    }
  } else if (spec.pattern === 'deck') {
    const slats = 10;
    const slatH = SIZE / slats;
    for (let i = 0; i < slats; i++) {
      const y = i * slatH;
      aCtx.fillStyle = mixRgb(baseRgb, accentRgb, rand() * 0.65);
      aCtx.fillRect(0, y, SIZE, slatH - 6);
      aCtx.fillStyle = spec.groutHex ?? '#3b2413';
      aCtx.fillRect(0, y + slatH - 6, SIZE, 6);

      hCtx.fillStyle = 'rgb(215,215,215)';
      hCtx.fillRect(0, y, SIZE, slatH - 6);
      hCtx.fillStyle = 'rgb(35,35,35)';
      hCtx.fillRect(0, y + slatH - 6, SIZE, 6);
    }
  } else {
    // Concrete / Screed mottled mineral surface
    for (let i = 0; i < 650; i++) {
      const x = rand() * SIZE;
      const y = rand() * SIZE;
      const rad = 8 + rand() * 34;
      aCtx.fillStyle =
        rand() > 0.5 ? 'rgba(255,255,255,0.035)' : 'rgba(30,30,30,0.045)';
      aCtx.beginPath();
      aCtx.arc(x, y, rad, 0, Math.PI * 2);
      aCtx.fill();

      const hShade = Math.round(165 + rand() * 55);
      hCtx.fillStyle = `rgba(${hShade},${hShade},${hShade},0.16)`;
      hCtx.beginPath();
      hCtx.arc(x, y, rad * 0.7, 0, Math.PI * 2);
      hCtx.fill();

      const rShade = Math.max(80, Math.min(245, Math.round(baseRoughByte + (rand() - 0.5) * 50)));
      rCtx.fillStyle = `rgba(${rShade},${rShade},${rShade},0.2)`;
      rCtx.beginPath();
      rCtx.arc(x, y, rad * 0.8, 0, Math.PI * 2);
      rCtx.fill();
    }
  }

  const result: PBRTextureSet = {
    map: configureCanvasTexture(albedoCanvas, spec.repeat, true),
    normalMap: heightCanvasToNormalTexture(heightCanvas, spec.normalStrength * 2.4, spec.repeat),
    roughnessMap: configureCanvasTexture(roughCanvas, spec.repeat, false),
  };

  pbrCache.set(floorId, result);
  return result;
}

/**
 * Subtle architectural plaster micro-bump normal map for walls
 */
export function getPlasterNormalMap(): THREE.DataTexture {
  if (plasterNormalCache) return plasterNormalCache;
  const SIZE = 256;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE;
  const ctx = canvas.getContext('2d')!;
  const rand = mulberry32(4242);
  ctx.fillStyle = 'rgb(128,128,128)';
  ctx.fillRect(0, 0, SIZE, SIZE);
  for (let i = 0; i < 1800; i++) {
    const v = Math.round(115 + rand() * 26);
    ctx.fillStyle = `rgba(${v},${v},${v},0.35)`;
    ctx.fillRect(rand() * SIZE, rand() * SIZE, 2 + rand() * 4, 2 + rand() * 4);
  }
  plasterNormalCache = heightCanvasToNormalTexture(canvas, 0.45, [4, 2]);
  return plasterNormalCache;
}

/**
 * Woven bouclé / linen fabric micro-normal map for sofas, cushions & bedding
 */
export function getFabricNormalMap(): THREE.DataTexture {
  if (fabricNormalCache) return fabricNormalCache;
  const SIZE = 128;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = 'rgb(128,128,128)';
  ctx.fillRect(0, 0, SIZE, SIZE);
  for (let y = 0; y < SIZE; y += 4) {
    for (let x = 0; x < SIZE; x += 4) {
      const checker = ((x + y) / 4) % 2 === 0;
      ctx.fillStyle = checker ? 'rgb(165,165,165)' : 'rgb(100,100,100)';
      ctx.fillRect(x, y, 3, 3);
    }
  }
  fabricNormalCache = heightCanvasToNormalTexture(canvas, 0.75, [10, 10]);
  return fabricNormalCache;
}

/**
 * Natural oak wood PBR set for TV slats (ripado), doors & furniture legs
 */
export function getWoodPBR(): PBRTextureSet {
  if (woodGrainCache) return woodGrainCache;
  const SIZE = 256;
  const aCanvas = document.createElement('canvas');
  const hCanvas = document.createElement('canvas');
  const rCanvas = document.createElement('canvas');
  aCanvas.width = hCanvas.width = rCanvas.width = SIZE;
  aCanvas.height = hCanvas.height = rCanvas.height = SIZE;
  const aCtx = aCanvas.getContext('2d')!;
  const hCtx = hCanvas.getContext('2d')!;
  const rCtx = rCanvas.getContext('2d')!;
  const rand = mulberry32(9911);

  aCtx.fillStyle = '#c49664';
  aCtx.fillRect(0, 0, SIZE, SIZE);
  hCtx.fillStyle = 'rgb(180,180,180)';
  hCtx.fillRect(0, 0, SIZE, SIZE);
  rCtx.fillStyle = 'rgb(120,120,120)';
  rCtx.fillRect(0, 0, SIZE, SIZE);

  for (let i = 0; i < 90; i++) {
    const x = rand() * SIZE;
    aCtx.strokeStyle = rand() > 0.5 ? 'rgba(92,58,28,0.18)' : 'rgba(245,222,190,0.12)';
    aCtx.lineWidth = 1 + rand() * 2;
    aCtx.beginPath();
    aCtx.moveTo(x, 0);
    aCtx.lineTo(x + (rand() - 0.5) * 8, SIZE);
    aCtx.stroke();

    hCtx.strokeStyle = 'rgba(130,130,130,0.25)';
    hCtx.beginPath();
    hCtx.moveTo(x, 0);
    hCtx.lineTo(x, SIZE);
    hCtx.stroke();
  }

  woodGrainCache = {
    map: configureCanvasTexture(aCanvas, [1, 1], true),
    normalMap: heightCanvasToNormalTexture(hCanvas, 0.85, [1, 1]),
    roughnessMap: configureCanvasTexture(rCanvas, [1, 1], false),
  };
  return woodGrainCache;
}
