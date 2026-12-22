import { Suspense, useEffect, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { useApp } from './store';
import { Apto } from './scene/Apto';
import { CamDentro, CamMaquete } from './scene/Camera';
import { Manifesto, acordar, carregando, ligarGL, ligarLoop } from './scene/luz';
import { Interface } from './ui/Interface';

export default function App() {
  const dentro = useApp((s) => s.dentro), noite = useApp((s) => s.noite), pronto = useApp((s) => s.pronto), set = useApp((s) => s.set);
  const [man, setMan] = useState<Manifesto | null>(null); const [liga, setLiga] = useState(false);
  useEffect(() => { fetch(`/luz/luz.json?v=${__V__}`).then((r) => r.json()).then((m: Manifesto) => { setMan(m); set({ temDentro: !!m.escala.interior_arq_dia }); }); }, [set]);
  return (
    <main className={`app ${noite ? 'noite' : ''} ${dentro ? 'dentro' : ''}`}>
      <Canvas flat={false} dpr={[1, 2]} frameloop={liga ? 'demand' : 'never'} camera={{ fov: 28, position: [8, 14, 11] }} onPointerMissed={() => set({ sel: null, aviso: null })}
        gl={{ antialias: true, powerPreference: 'high-performance', toneMapping: THREE.NeutralToneMapping, toneMappingExposure: 0.96 }}>
        <Ligar />
        <Fundo />
        <Suspense fallback={null}>
          {man && <Apto key={dentro ? 'i' : 'm'} modo={dentro ? 'interior' : 'maquete'} man={man} />}
          {man && <Pronto key={dentro ? 'pi' : 'pm'} ligar={setLiga} />}
        </Suspense>
        {dentro ? <CamDentro /> : <CamMaquete />}
      </Canvas>
      <div className={`cortina ${pronto ? 'foi' : ''}`}><span className="marca">Altus 1012</span><i /></div>
      <Interface />
    </main>
  );
}
function Ligar() {
  const { gl, invalidate } = useThree(); ligarGL(gl); ligarLoop(() => invalidate());
  useEffect(() => { acordar(3000); const v = () => acordar(600); window.addEventListener('resize', v); return () => window.removeEventListener('resize', v); }, []);
  return null;
}
/** compila os materiais em paralelo e so entao liga a cena: a tela nao congela na abertura */
function Pronto({ ligar }: { ligar: (v: boolean) => void }) {
  const { gl, scene, camera, setDpr, invalidate } = useThree();
  useEffect(() => {
    let vivo = true; ligar(false);
    const mostrar = () => { if (!vivo) return; ligar(true); requestAnimationFrame(() => { useApp.getState().set({ pronto: true }); acordar(2500); invalidate(); }); };
    const t = setTimeout(async () => { await Promise.race([Promise.all([carregando(), gl.compileAsync(scene, camera).catch(() => 0)]), new Promise((r) => setTimeout(r, 12000))]); mostrar(); }, 60);
    return () => { vivo = false; clearTimeout(t); };
  }, []); // eslint-disable-line
  // se o aparelho nao acompanhar, baixa a resolucao aos poucos
  const m = useRef({ n: 0, s: 0, i: 0, d: Math.min(2, window.devicePixelRatio || 1) });
  useFrame((_, dt) => { const q = m.current; if (dt > 0.5 || document.hidden) return; q.n++; q.s += dt; if (q.n < 14) return; const md = q.s / q.n; q.n = 0; q.s = 0; if (q.i++ > 0 && md > 0.045 && q.d > 0.75) { q.d = Math.max(0.75, q.d * 0.75); setDpr(q.d); } });
  return null;
}
function Fundo() {
  const dentro = useApp((s) => s.dentro), noite = useApp((s) => s.noite); const { scene } = useThree();
  useEffect(() => { scene.background = new THREE.Color(dentro ? (noite ? '#101722' : '#cfe0ee') : noite ? '#0e1319' : '#3e4852'); acordar(); }, [dentro, noite, scene]);
  return null;
}
useGLTF.preload(`/luz/maquete.glb?v=${__V__}`, false, true);
