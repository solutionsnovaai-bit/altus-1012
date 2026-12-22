import { DOORS, Rect, WALLS } from './plan';

export const meia = (w: number, d: number, r: number): [number, number] => (r % 2 ? [d / 2, w / 2] : [w / 2, d / 2]);
const bate = (a: Rect, b: Rect, f = 0.002) => a[0] < b[2] - f && a[2] > b[0] + f && a[1] < b[3] - f && a[3] > b[1] + f;

/** empurra o movel para fora das paredes; se nao couber, fica onde estava */
export function encaixar(x: number, y: number, hx: number, hy: number, px: number, py: number, girou = false): [number, number] {
  x = Math.min(8.82 - hx, Math.max(0.12 + hx, x)); y = Math.min(5.66 - hy, Math.max(0.11 + hy, y));
  if (!girou && Math.abs(x - px) < 0.0005 && Math.abs(y - py) < 0.0005) return [px, py];
  for (let k = 0; k < 6; k++) {
    let ok = true;
    for (const w of WALLS) {
      const a: Rect = [x - hx, y - hy, x + hx, y + hy];
      if (!bate(a, w)) continue; ok = false;
      const e = a[2] - w[0], d = w[2] - a[0], c = a[3] - w[1], b = w[3] - a[1], m = Math.min(e, d, c, b);
      if (m === e) x -= e; else if (m === d) x += d; else if (m === c) y -= c; else y += b;
    }
    if (ok) break;
  }
  const a: Rect = [x - hx, y - hy, x + hx, y + hy];
  const fora = WALLS.some((w) => bate(a, w, 0.006)) || (x < 2.2 && y < 3.05) || x - hx < 0.1 || y - hy < 0.09 || x + hx > 8.84 || y + hy > 5.68;
  return fora ? [px, py] : [x, y];
}
export const portaBloqueada = (r: Rect) => DOORS.find((d) => bate(r, d.r, 0.05))?.nome ?? null;

export interface Cota { cm: number; de: [number, number]; ate: [number, number] }
export function cotas(r: Rect, outros: Rect[]): Cota[] {
  const [x0, y0, x1, y1] = r, mx = (x0 + x1) / 2, my = (y0 + y1) / 2; const obs = [...WALLS, ...outros]; const out: Cota[] = [];
  let e = 9, d = 9, c = 9, b = 9;
  for (const o of obs) {
    if (o[1] < my && o[3] > my) { if (o[2] <= x0 + 0.01) e = Math.min(e, x0 - o[2]); if (o[0] >= x1 - 0.01) d = Math.min(d, o[0] - x1); }
    if (o[0] < mx && o[2] > mx) { if (o[3] <= y0 + 0.01) c = Math.min(c, y0 - o[3]); if (o[1] >= y1 - 0.01) b = Math.min(b, o[1] - y1); }
  }
  const p = (v: number, de: [number, number], ate: [number, number]) => { if (v < 8 && v > 0.015) out.push({ cm: Math.round(v * 100), de, ate }); };
  p(e, [x0, my], [x0 - e, my]); p(d, [x1, my], [x1 + d, my]); p(c, [mx, y0], [mx, y0 - c]); p(b, [mx, y1], [mx, y1 + b]);
  return out;
}

/** a mesa leva junto as cadeiras que estao em volta dela */
export const levaJunto = (id: string, itens: Record<string, { x: number; y: number; off?: boolean }>) => (id !== 'mesa_jantar' ? [] : [1, 2, 3, 4].map((n) => `cadeira_${n}`).filter((c) => !itens[c].off && Math.hypot(itens[c].x - itens[id].x, itens[c].y - itens[id].y) < 1));
