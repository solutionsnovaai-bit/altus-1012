import { create } from 'zustand';
import { ITEMS, RoomId, View, itemById } from './plan';

export interface Pose { x: number; y: number; r: number; off?: boolean }
export interface Layout { pisos: Record<RoomId, string>; paredes: Record<RoomId, string>; sofa: string; itens: Record<string, Pose> }
export type Tab = 'pisos' | 'paredes' | 'moveis' | null;

export const padrao = (): Layout => ({
  pisos: { sala: 'carvalho', casal: 'carvalho', filho: 'carvalho', cozinha: 'ceramica', banho: 'ceramica', varanda: 'ceramica' },
  paredes: { sala: '#f1efeb', casal: '#f1efeb', filho: '#f1efeb', cozinha: '#f1efeb', banho: '#f1efeb', varanda: '#f1efeb' },
  sofa: '#cfc4b2',
  itens: Object.fromEntries(ITEMS.map((i) => [i.id, { x: i.x, y: i.y, r: 0 }])),
});

interface S {
  l: Layout; hist: Layout[]; view: View; tab: Tab; sel: string | null; drag: string | null; noite: boolean; topo: boolean; dentro: boolean; pronto: boolean; temDentro: boolean; aviso: string | null; viagem: number;
  mudar: (f: (l: Layout) => void, gravar?: boolean) => void; marcar: () => void; desfazer: () => void; zerar: () => void;
  set: (p: Partial<S>) => void; ver: (v: View) => void;
}
const KEY = 'altus-1012-v3';
const clone = (l: Layout): Layout => JSON.parse(JSON.stringify(l));

/** formato curto para caber no link: so grava o que saiu do padrao */
export function empacotar(l: Layout): string {
  const d = padrao(); const o: any = {};
  for (const k of ['pisos', 'paredes'] as const) for (const r in l[k]) if ((l[k] as any)[r] !== (d[k] as any)[r]) ((o[k[1]] ??= {})[r] = (l[k] as any)[r]);
  if (l.sofa !== d.sofa) o.s = l.sofa;
  for (const id in l.itens) { const a = l.itens[id], b = d.itens[id]; if (!b) continue; if (a.off || a.r !== b.r || Math.abs(a.x - b.x) > 0.004 || Math.abs(a.y - b.y) > 0.004) (o.m ??= {})[id] = [Math.round(a.x * 100), Math.round(a.y * 100), a.r, a.off ? 1 : 0]; }
  return btoa(JSON.stringify(o)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
export function abrir(s: string): Layout | null {
  try {
    const o = JSON.parse(atob(s.replace(/-/g, '+').replace(/_/g, '/'))); const l = padrao();
    for (const r in l.pisos) { if (typeof o.i?.[r] === 'string') (l.pisos as any)[r] = o.i[r]; if (/^#[0-9a-f]{6}$/i.test(o.a?.[r] ?? '')) (l.paredes as any)[r] = o.a[r]; }
    if (/^#[0-9a-f]{6}$/i.test(o.s ?? '')) l.sofa = o.s;
    for (const id in o.m ?? {}) { const v = o.m[id]; if (itemById[id] && Array.isArray(v) && v.every((n: unknown) => Number.isFinite(n))) l.itens[id] = { x: Math.min(8.8, Math.max(0.1, v[0] / 100)), y: Math.min(5.7, Math.max(0.1, v[1] / 100)), r: ((v[2] % 4) + 4) % 4, off: !!v[3] }; }
    return l;
  } catch { return null; }
}
function inicial(): Layout {
  const h = location.hash.match(/#p=([\w-]+)/);
  if (h) { const l = abrir(h[1]); history.replaceState(null, '', location.pathname + location.search); if (l) return l; }
  try { const s = localStorage.getItem(KEY); if (s) return abrir(s) ?? padrao(); } catch { /* sem armazenamento */ }
  return padrao();
}

export const useApp = create<S>()((set, get) => ({
  l: inicial(), hist: [], view: 'tudo', tab: null, sel: null, drag: null, noite: false, topo: false, dentro: false, pronto: false, temDentro: false, aviso: null, viagem: 0,
  marcar: () => set((s) => ({ hist: [...s.hist.slice(-29), clone(s.l)] })),
  mudar: (f, gravar = true) => { if (gravar) get().marcar(); const n = clone(get().l); f(n); set({ l: n }); },
  desfazer: () => set((s) => (s.hist.length ? { l: s.hist[s.hist.length - 1], hist: s.hist.slice(0, -1), sel: null } : s)),
  zerar: () => { get().marcar(); set({ l: padrao(), sel: null }); },
  set: (p) => set(p),
  ver: (view) => set((s) => ({ view, sel: null, viagem: s.viagem + 1 })),
}));
let t = 0;
useApp.subscribe((s, p) => { if (s.l !== p.l) { clearTimeout(t); t = window.setTimeout(() => { try { localStorage.setItem(KEY, empacotar(s.l)); } catch { /* idem */ } }, 300); } });
