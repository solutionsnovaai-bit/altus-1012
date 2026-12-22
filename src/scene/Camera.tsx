import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { CX, CY, HOME, HOME_PE, ROOMS, WALLS } from '../plan';
import { useApp } from '../store';
import { acordar } from './luz';
import { toque } from './Apto';

export function CamMaquete() {
  const c = useRef<any>(null); const { camera, size } = useThree(); const view = useApp((s) => s.view), viagem = useApp((s) => s.viagem), drag = useApp((s) => s.drag), topo = useApp((s) => s.topo);
  const a = useRef({ on: false, p: new THREE.Vector3(), t: new THREE.Vector3() }); const primeira = useRef(true), deitado = useRef(false);
  useEffect(() => {
    const r = ROOMS.find((q) => q.id === view); const asp = size.width / size.height, pe = asp < 0.8, H = pe ? HOME_PE : HOME; const f = view === 'tudo' ? (pe ? Math.max(1, 0.53 / asp) * 1.46 : Math.max(1, 1.72 / asp)) : Math.max(1, 1.15 / asp) * (asp < 0.8 ? 0.82 : 1);
    const t = r ? [r.alvo[0] - CX, r.alvo[1], r.alvo[2] - CY] : [H.alvo[0] - CX, H.alvo[1], H.alvo[2] - CY]; const o = r ? r.cam : H.cam;
    if (topo) {
      const x0 = r ? Math.min(...r.rects.map((q) => q[0])) : 0, x1 = r ? Math.max(...r.rects.map((q) => q[2])) : 8.94, y0 = r ? Math.min(...r.rects.map((q) => q[1])) : 0, y1 = r ? Math.max(...r.rects.map((q) => q[3])) : 5.8;
      deitado.current = pe && x1 - x0 > y1 - y0; const [lx, ly] = deitado.current ? [y1 - y0, x1 - x0] : [x1 - x0, y1 - y0]; const alt = Math.max(ly * (pe ? 1.6 : 1.75), (lx * 1.12) / asp) / (2 * Math.tan((28 * Math.PI) / 360)); a.current.t.set((x0 + x1) / 2 - CX, 0, (y0 + y1) / 2 - CY); a.current.p.set(a.current.t.x, Math.max(alt, 5.5), a.current.t.z + 0.004);
    } else {
    a.current.t.set(t[0], t[1], t[2]); a.current.p.set(t[0] + o[0] * f, t[1] + o[1] * f, t[2] + o[2] * f); }
    const pc = camera as THREE.PerspectiveCamera; pc.fov = 28; pc.near = 0.5; pc.far = 90; pc.updateProjectionMatrix();
    if (primeira.current) { camera.position.copy(a.current.p).multiplyScalar(1.16); c.current?.target.copy(a.current.t); primeira.current = false; }
    a.current.on = true; acordar(2600);
  }, [view, viagem, topo, size.width > size.height]); // eslint-disable-line
  useFrame((_, dt) => {
    if (!a.current.on || !c.current) return; const k = 1 - Math.exp(-Math.min(dt, 0.05) * 3.6), tg = c.current.target as THREE.Vector3;
    // interpola em esferica: a volta para a planta de cima sai reta, sem torcer
    const at = new THREE.Spherical().setFromVector3(camera.position.clone().sub(tg)), go = new THREE.Spherical().setFromVector3(a.current.p.clone().sub(a.current.t)); if (go.phi < 0.02) go.theta = deitado.current ? Math.PI / 2 : 0;
    const dth = Math.atan2(Math.sin(go.theta - at.theta), Math.cos(go.theta - at.theta)); at.theta += dth * k; at.phi = Math.max(0.0005, at.phi + (go.phi - at.phi) * k); at.radius += (go.radius - at.radius) * k; tg.lerp(a.current.t, k);
    camera.position.setFromSpherical(at).add(tg); c.current.update(); acordar(120);
    if (Math.abs(dth) < 0.002 && Math.abs(go.phi - at.phi) < 0.002 && Math.abs(go.radius - at.radius) < 0.01 && tg.distanceTo(a.current.t) < 0.01) a.current.on = false;
  });
  return <OrbitControls ref={c} makeDefault enabled={!drag} enableDamping dampingFactor={0.08} minDistance={3} maxDistance={34} minPolarAngle={0} maxPolarAngle={1.35} rotateSpeed={0.7} zoomSpeed={0.8} onStart={() => { a.current.on = false; }} />;
}

/** andar por dentro: arrasta para olhar, toca no piso para ir ate la, setas/WASD no teclado */
export function CamDentro() {
  const { camera, gl } = useThree(); const view = useApp((s) => s.view), viagem = useApp((s) => s.viagem);
  const e = useRef({ yaw: 0, pit: 0, ty: 0, tp: 0, alvo: new THREE.Vector3(), teclas: new Set<string>(), primeira: true });
  useEffect(() => {
    const r = ROOMS.find((q) => q.id === view) ?? ROOMS[0]; const [x, y, lx, ly] = r.dentro; const s = e.current; s.alvo.set(x - CX, 1.5, y - CY); s.ty = Math.atan2(-(lx - x), -(ly - y)); s.tp = view === 'banho' ? -0.34 : -0.19;
    const pc = camera as THREE.PerspectiveCamera; pc.fov = gl.domElement.clientWidth < gl.domElement.clientHeight ? 82 : 68; pc.near = 0.05; pc.far = 60; pc.updateProjectionMatrix();
    if (s.primeira || camera.position.distanceTo(s.alvo) > 0.2) { camera.position.copy(s.alvo); s.yaw = s.ty; s.pit = s.tp; s.primeira = false; } acordar(1500);
  }, [view, viagem]); // eslint-disable-line
  useEffect(() => {
    const el = gl.domElement, s = e.current; let d: { x: number; y: number; m: number } | null = null; const ray = new THREE.Raycaster(), pl = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), v = new THREE.Vector3();
    const dn = (ev: PointerEvent) => { toque.movel = false; if (ev.button === 0) d = { x: ev.clientX, y: ev.clientY, m: 0 }; };
    const mv = (ev: PointerEvent) => { if (!d || useApp.getState().drag) return; const dx = ev.clientX - d.x, dy = ev.clientY - d.y; d.x = ev.clientX; d.y = ev.clientY; d.m += Math.abs(dx) + Math.abs(dy); s.ty += dx * 0.0042; s.tp = Math.max(-1.1, Math.min(0.9, s.tp + dy * 0.0036)); acordar(700); };
    const up = (ev: PointerEvent) => {
      if (d && d.m < 6 && ev.target === el && !toque.movel && !useApp.getState().sel) { const r = el.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1), camera); if (ray.ray.intersectPlane(pl, v)) { const p = caminho(camera.position.x + CX, camera.position.z + CY, v.x + CX, v.z + CY); s.alvo.set(p[0] - CX, 1.5, p[1] - CY); acordar(2500); } } d = null; };
    const kd = (ev: KeyboardEvent) => { const k = ev.key.toLowerCase(); if (/^(w|a|s|d|arrow.*)$/.test(k)) { s.teclas.add(k); acordar(400); } }; const ku = (ev: KeyboardEvent) => s.teclas.delete(ev.key.toLowerCase());
    el.addEventListener('pointerdown', dn); window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up); window.addEventListener('keydown', kd); window.addEventListener('keyup', ku);
    return () => { el.removeEventListener('pointerdown', dn); window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); };
  }, [camera, gl]);
  useFrame((_, dt) => {
    const s = e.current, d = Math.min(dt, 0.05), k = 1 - Math.exp(-d * 14); s.yaw += (s.ty - s.yaw) * k; s.pit += (s.tp - s.pit) * k;
    if (s.teclas.size) { const f = (s.teclas.has('w') || s.teclas.has('arrowup') ? 1 : 0) - (s.teclas.has('s') || s.teclas.has('arrowdown') ? 1 : 0), l = (s.teclas.has('d') || s.teclas.has('arrowright') ? 1 : 0) - (s.teclas.has('a') || s.teclas.has('arrowleft') ? 1 : 0); const x = s.alvo.x + CX, y = s.alvo.z + CY; const p = caminho(x, y, x + (-Math.sin(s.yaw) * f + Math.cos(s.yaw) * l) * 1.9 * d, y + (-Math.cos(s.yaw) * f - Math.sin(s.yaw) * l) * 1.9 * d); s.alvo.x = p[0] - CX; s.alvo.z = p[1] - CY; acordar(300); }
    camera.position.lerp(s.alvo, 1 - Math.exp(-d * 5)); camera.rotation.set(s.pit, s.yaw, 0, 'YXZ');
  });
  return null;
}
/** anda em linha reta ate a parede mais proxima */
function caminho(x0: number, y0: number, x1: number, y1: number): [number, number] {
  const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 0.04)); let p: [number, number] = [x0, y0]; const m = 0.16;
  for (let i = 1; i <= n; i++) { const x = x0 + ((x1 - x0) * i) / n, y = y0 + ((y1 - y0) * i) / n; if (WALLS.some((w) => x > w[0] - m && x < w[2] + m && y > w[1] - m && y < w[3] + m) || x < 0.2 || y < 0.2 || x > 8.7 || y > 5.6) break; p = [x, y]; } return p;
}
