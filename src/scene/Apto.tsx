import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree, ThreeEvent } from '@react-three/fiber';
import { Html, useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { CX, CY, FIXOS, FLOORS, ITEMS, Rect, RoomId, itemById } from '../plan';
import { useApp } from '../store';
import { cotas, encaixar, levaJunto, meia, portaBloqueada } from '../fisica';
import { Manifesto, MatLuz, Sombra, acordado, acordar, matCeu, matVidro, renderOcc, tex, uNoite } from './luz';

type Modo = 'maquete' | 'interior';
const T = '/tex/';
const FIXO_POS: [string, number, number][] = [['cozinha', 8.54, 2.6], ['box_banho', 4.03, 4.9]];
export const tamanhos: Record<string, [number, number]> = {};
/** true quando o ultimo toque pegou um movel */
export const toque = { movel: false };

function vestirBase(m: MatLuz, o: THREE.MeshStandardMaterial) {
  const n = o.name; m.name = n; m.veste({ cor: o.color, r: o.roughness, m: o.metalness }); m.side = n === 'folha' ? THREE.DoubleSide : o.side;
  if (n.startsWith('parede') || n === 'teto') m.veste({ nor: T + 'pintura_n.webp', rep: 0.55, ns: 0.5, r: 0.9, cor: '#f1efeb' });
  if (n.startsWith('azulejo')) m.veste({ map: T + 'azulejo.webp', nor: T + 'azulejo_n.webp', rou: T + 'azulejo_r.webp', rep: 1.2, r: 1, ns: 0.5, cor: '#ffffff' });
  if (n === 'corte') m.veste({ cor: '#4a4d52', r: 0.9 });
  if (n === 'madeira' || n === 'madeira_escura') m.veste({ map: T + n + '.webp', rep: 0.8, cor: '#ffffff', r: 0.55 });
  if (['sofa', 'tecido_claro', 'tecido_cor', 'manta', 'tapete', 'tapete_b', 'abajur'].includes(n)) m.veste({ nor: T + 'linho_n.webp', rep: n.startsWith('tapete') ? 0.5 : 0.32, ns: 0.8, r: 1, bri: 0.4 });
  if (n === 'aluminio') m.veste({ m: 0.4, r: 0.42 });
  if (n === 'chao') m.veste({ cor: '#4a545e', r: 1, bri: 0 });
}
function vestirPiso(m: MatLuz, id: string) {
  const f = FLOORS.find((q) => q.id === id) ?? FLOORS[0]; const b = id === 'queimado' ? 'contrapiso' : f.id;
  m.veste({ map: T + f.id + '.webp', nor: T + b + '_n.webp', rou: T + b + '_r.webp', rep: f.tam, ns: f.normal, r: f.rough, cor: '#ffffff' });
}

export function Apto({ modo, man }: { modo: Modo; man: Manifesto }) {
  const { scene } = useGLTF(`/luz/${modo}.glb?v=${__V__}`, false, true);
  const { gl, invalidate } = useThree();
  const l = useApp((s) => s.l);
  const partes = useMemo(() => {
    const root = scene.clone(true); const itens: Record<string, THREE.Object3D> = {}; const mats: Record<string, MatLuz> = {}; const sofa: MatLuz[] = []; const livres: Record<string, { value: number }> = {};
    root.traverse((o) => { if (o.name.startsWith('m_') && !(o as any).isMaterial && !o.parent?.name.startsWith('m_')) itens[o.name.slice(2)] = o; });
    root.traverse((o) => {
      const h = o as THREE.Mesh; if (!h.isMesh) return;
      let id: string | null = null; for (let g: THREE.Object3D | null = h; g && g !== root; g = g.parent) if (g.name.startsWith('m_')) id = g.name.slice(2); // vale o nome do grupo, nao o das partes
      const o0 = h.material as THREE.MeshStandardMaterial, n = o0.name;
      if (id || !/^(parede|azulejo|piso|teto|corte)/.test(n)) h.raycast = () => {}; // so a alvenaria barra o toque
      if (n === 'vidro') { h.material = matVidro(); h.renderOrder = 3; return; }
      let m: MatLuz;
      if (id?.startsWith('tapete')) m = new MatLuz(man, modo, { dia: 'tapetes_dia', noite: 'tapetes_noite', sol: 'tapetes_sol' }, 1);
      else if (id) m = new MatLuz(man, modo, { vert: modo, uLivre: (livres[id] ??= { value: 0 }) }, 0);
      else if (n === 'chao') m = new MatLuz(man, modo, { dia: 'chao_dia', noite: 'chao_noite' }, 0, true);
      else if ((h.name + (h.parent?.name ?? '')).includes('detalhes')) m = new MatLuz(man, modo, { vert: 'interior' }, 0);
      else m = mats[n] = new MatLuz(man, modo, { dia: 'arq_dia', noite: 'arq_noite', sol: 'arq_sol' }, n.startsWith('piso_') || n === 'soleira' ? 1 : /^(parede_(sala|casal|filho)|azulejo)/.test(n) ? 2 : 0);
      vestirBase(m, o0); h.material = m; if (n === 'sofa') sofa.push(m);
    });
    const est = new THREE.Group(); for (const o of [...root.children]) if (!o.name.startsWith('m_')) est.add(o);
    for (const id in itens) { const o = itens[id], q = itemById[id]; if (q) { o.position.x -= q.x - CX; o.position.z -= q.y - CY; } o.removeFromParent(); o.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(o); (o as any).caixa = b; const s = b.getSize(new THREE.Vector3()); const k = id.startsWith('planta') ? 0.48 : 1; tamanhos[id] = [s.x * k, s.z * k]; }
    for (const id of FIXOS) if (itens[id]) est.add(itens[id]);
    return { est, itens, mats, sofa, livres };
  }, [scene, man, modo]);

  const ceu = useMemo(() => matCeu(), []);
  const sombras = useMemo(() => { const a = tex('/luz/sombras.webp'); return Object.fromEntries(Object.keys(partes.itens).filter((i) => !i.startsWith('tapete')).map((i) => [i, new Sombra(a, man, i)])); }, [partes, man]);
  useEffect(() => () => { Object.values(sombras).forEach((s) => s.fim()); }, [sombras]);
  useEffect(() => { for (const r in l.pisos) { const m = partes.mats['piso_' + r]; if (m) vestirPiso(m, l.pisos[r as RoomId]); } acordar(); }, [l.pisos, partes]);
  useEffect(() => { for (const r in l.paredes) { const c = l.paredes[r as RoomId]; partes.mats['parede_' + r]?.veste({ cor: c }); partes.mats['azulejo_' + r]?.veste({ cor: c === '#f1efeb' ? '#ffffff' : c }); } partes.sofa.forEach((m) => m.veste({ cor: l.sofa })); acordar(); }, [l.paredes, l.sofa, partes]);
  useEffect(() => { acordar(); }, [l.itens]);
  useEffect(() => { for (const [id, x, y] of FIXO_POS) sombras[id]?.por(x - CX, y - CY, 0, 1); acordar(1500); }, [partes, sombras]);

  useFrame((_, dt) => {
    const alvo = useApp.getState().noite ? 1 : 0; const d = Math.min(dt, 0.05);
    if (Math.abs(uNoite.value - alvo) > 0.002) { uNoite.value += (alvo - uNoite.value) * Math.min(1, d * 4); acordar(200); } else uNoite.value = alvo;
    renderOcc(gl); if (acordado()) invalidate();
  }, 0);

  return (
    <>
      <primitive object={partes.est} onPointerDown={(e: ThreeEvent<PointerEvent>) => e.stopPropagation()} onClick={(e: ThreeEvent<MouseEvent>) => { e.stopPropagation(); if (e.delta < 6 && !toque.movel && useApp.getState().sel) useApp.getState().set({ sel: null, aviso: null }); }} />
      {modo === 'interior' && <mesh material={ceu} raycast={() => null} renderOrder={-1}><sphereGeometry args={[40, 48, 32]} /></mesh>}
      {ITEMS.map((i) => partes.itens[i.id] && <Movel key={i.id} id={i.id} obj={partes.itens[i.id]} sombra={sombras[i.id]} livre={partes.livres[i.id]} modo={modo} />)}
      <Cotas />
    </>
  );
}

function Movel({ id, obj, sombra, livre, modo }: { id: string; obj: THREE.Object3D; sombra?: Sombra; livre?: { value: number }; modo: Modo }) {
  const g = useRef<THREE.Group>(null!); const p = useApp((s) => s.l.itens[id]); const sel = useApp((s) => s.sel === id); const drag = useApp((s) => s.drag === id);
  const spec = itemById[id]; const esc = useRef(p.off ? 0 : 1); const { camera, gl } = useThree();
  const [w, d] = tamanhos[id]; const caixa: THREE.Box3 = (obj as any).caixa;
  const c = useMemo(() => caixa.getCenter(new THREE.Vector3()), [caixa]), s = useMemo(() => caixa.getSize(new THREE.Vector3()), [caixa]);
  const giro = useRef(p.r * Math.PI / 2);
  useFrame((_, dt) => {
    const o = g.current; if (!o) return; const k = Math.min(1, Math.min(dt, 0.05) * (drag ? 26 : 13));
    const tx = p.x - CX, tz = p.y - CY; o.position.x += (tx - o.position.x) * k; o.position.z += (tz - o.position.z) * k; o.position.y += ((drag ? 0.05 : 0) - o.position.y) * k;
    let df = p.r * Math.PI / 2 - giro.current; df = Math.atan2(Math.sin(df), Math.cos(df)); giro.current += df * k; o.rotation.y = giro.current;
    esc.current += ((p.off ? 0 : 1) - esc.current) * k; const e = esc.current; o.visible = e > 0.02; o.scale.setScalar(0.85 + 0.15 * e);
    sombra?.por(o.position.x, o.position.z, p.r, e * (Math.abs(df) > 0.3 ? 0.4 : 1));
    if (livre) { const fora = p.r !== 0 || Math.hypot(p.x - spec.x, p.y - spec.y) > 0.35; livre.value += ((fora && modo === 'maquete' ? 1 : 0) - livre.value) * k; }
  });
  useEffect(() => { g.current.position.set(p.x - CX, 0, p.y - CY); }, []); // eslint-disable-line
  const baixar = (e: ThreeEvent<PointerEvent>) => {
    const st = useApp.getState(); if (p.off || e.nativeEvent.button > 0) return; toque.movel = true; e.stopPropagation(); if (st.sel !== id) return;
    st.set({ drag: id }); gl.domElement.setPointerCapture?.(e.pointerId);
    const ray = new THREE.Raycaster(), pl = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), v = new THREE.Vector3(), n = new THREE.Vector2(); const ini = { ...st.l.itens[id] }, junto = levaJunto(id, st.l.itens); let off: [number, number] | null = null, gravou = false;
    const mira = (ev: PointerEvent) => { const r = gl.domElement.getBoundingClientRect(); n.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(n, camera); return ray.ray.intersectPlane(pl, v); };
    const mover = (ev: PointerEvent) => {
      if (!mira(ev)) return; const X = v.x + CX, Y = v.z + CY; if (!off) { off = [ini.x - X, ini.y - Y]; return; }
      if (!gravou) { if (Math.hypot(X + off[0] - ini.x, Y + off[1] - ini.y) < 0.03) return; useApp.getState().marcar(); gravou = true; }
      const a = useApp.getState().l.itens[id]; const [hx, hy] = meia(w, d, a.r); let x = X + off[0], y = Y + off[1];
      if (spec.tapete) { x = Math.min(8.7, Math.max(0.3, x)); y = Math.min(5.5, Math.max(0.3, y)); } else { [x, y] = encaixar(x, y, hx, hy, a.x, a.y); }
      useApp.getState().mudar((q) => { for (const j of junto) { q.itens[j].x += x - q.itens[id].x; q.itens[j].y += y - q.itens[id].y; } q.itens[id].x = x; q.itens[id].y = y; }, false); avisar(id);
    };
    const fim = () => { window.removeEventListener('pointermove', mover); window.removeEventListener('pointerup', fim); window.removeEventListener('pointercancel', fim); useApp.getState().set({ drag: null }); acordar(); };
    mira(e.nativeEvent); off = [ini.x - (v.x + CX), ini.y - (v.z + CY)];
    window.addEventListener('pointermove', mover); window.addEventListener('pointerup', fim); window.addEventListener('pointercancel', fim);
  };
  const tocar = (e: ThreeEvent<MouseEvent>) => { if (p.off || e.delta > 6) return; e.stopPropagation(); if (!sel) { useApp.getState().set({ sel: id, tab: null }); avisar(id); acordar(); } };
  return (
    <group ref={g}>
      <primitive object={obj} />
      {!p.off && <mesh position={c} onPointerDown={baixar} onClick={tocar} visible={false} scale={[Math.max(w, 0.3), Math.max(s.y, 0.05), Math.max(d, 0.3)]}><boxGeometry /></mesh>}
      {sel && <Anel w={Math.max(w, 0.2)} d={Math.max(d, 0.2)} />}
    </group>
  );
}
export function avisar(id: string) {
  const st = useApp.getState(); const a = st.l.itens[id]; const [hx, hy] = meia(...tamanhos[id], a.r);
  const q = itemById[id].tapete || a.off ? null : portaBloqueada([a.x - hx, a.y - hy, a.x + hx, a.y + hy]); if (q !== st.aviso) st.set({ aviso: q });
}
function Anel({ w, d }: { w: number; d: number }) {
  const alerta = useApp((s) => !!s.aviso); const m = 0.05, W = w + m * 2, D = d + m * 2;
  const u = useMemo(() => ({ t: { value: new THREE.Vector2(W, D) }, c: { value: new THREE.Color() } }), [W, D]); u.c.value.set(alerta ? '#ff9d5c' : '#ffe2b8');
  return (<mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]} renderOrder={4} raycast={() => null}><planeGeometry args={[W + 0.2, D + 0.2]} />
    <shaderMaterial transparent depthWrite={false} uniforms={u} vertexShader="varying vec2 v; uniform vec2 t; void main(){ v=(uv-.5)*(t+.2); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }"
      fragmentShader="varying vec2 v; uniform vec2 t; uniform vec3 c; float b(vec2 p, vec2 h, float r){ vec2 q=abs(p)-h+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; } void main(){ float e=b(v,t*.5,.07); float l=1.-smoothstep(.008,.016,abs(e)); float g=exp(-abs(e)*26.)*.35; gl_FragColor=vec4(c, max(l,g)); }" /></mesh>);
}
function Cotas() {
  const sel = useApp((s) => s.sel), drag = useApp((s) => s.drag), l = useApp((s) => s.l); if (!sel || !tamanhos[sel] || l.itens[sel].off || itemById[sel].tapete) return null;
  const caixa = (id: string): Rect => { const a = l.itens[id]; const [x, y] = meia(...tamanhos[id], a.r); return [a.x - x, a.y - y, a.x + x, a.y + y]; };
  const cs = cotas(caixa(sel), ITEMS.filter((i) => i.id !== sel && !i.tapete && tamanhos[i.id] && !l.itens[i.id].off).map((i) => caixa(i.id)));
  return (<>{cs.map((c, i) => { const v = c.de[0] === c.ate[0]; const L = c.cm / 100; const mx = (c.de[0] + c.ate[0]) / 2 - CX, mz = (c.de[1] + c.ate[1]) / 2 - CY;
    return (<group key={i} position={[mx, 0.035, mz]}><mesh renderOrder={5} raycast={() => null}><boxGeometry args={v ? [0.012, 0.004, L] : [L, 0.004, 0.012]} /><meshBasicMaterial color="#ffe2b8" depthTest={false} transparent opacity={drag ? 1 : 0.7} /></mesh>
      {c.cm >= 8 && <Html center zIndexRange={[5, 0]} style={{ pointerEvents: 'none' }}><span className="cota">{c.cm} cm</span></Html>}</group>); })}</>);
}
