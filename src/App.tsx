import { Suspense, useEffect, useState } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { Environment, Lightformer, useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { useApp } from './store';
import { Apto } from './scene/Apto';
import { CamDentro, CamMaquete } from './scene/Camera';
import { Manifesto, acordar, carregando, ligarGL, ligarLoop } from './scene/luz';
import { Interface } from './ui/Interface';

export default function App() {
  const dentro = useApp((s) => s.dentro), noite = useApp((s) => s.noite), pronto = useApp((s) => s.pronto), set = useApp((s) => s.set);
  const [man, setMan] = useState<Manifesto | null>(null);
  useEffect(() => { fetch('/luz/luz.json').then((r) => r.json()).then((m: Manifesto) => { setMan(m); set({ temDentro: !!m.escala.interior_arq_dia }); }); }, [set]);
  return (
    <main className={`app ${noite ? 'noite' : ''} ${dentro ? 'dentro' : ''}`}>
      <Canvas flat={false} dpr={[1, 2]} frameloop="demand" camera={{ fov: 28, position: [8, 14, 11] }} onPointerMissed={() => set({ sel: null, aviso: null })}
        gl={{ antialias: true, powerPreference: 'high-performance', toneMapping: THREE.NeutralToneMapping, toneMappingExposure: 0.96 }}>
        <Ligar />
        <Fundo />
        <Suspense fallback={null}>
          {man && <Apto key={dentro ? 'i' : 'm'} modo={dentro ? 'interior' : 'maquete'} man={man} />}
          {man && <Pronto key={dentro ? 'pi' : 'pm'} />}
        </Suspense>
        {dentro ? <CamDentro /> : <CamMaquete />}
        <Environment resolution={128} frames={1}>
          <color attach="background" args={['#8b949d']} />
          <Lightformer form="rect" intensity={1.5} color="#eef4ff" scale={[14, 9, 1]} position={[0, 9, 0]} rotation={[Math.PI / 2, 0, 0]} />
          <Lightformer form="rect" intensity={3.2} color="#fff1dc" scale={[7, 3.4, 1]} position={[3, 3.4, -9]} />
          <Lightformer form="rect" intensity={1.4} color="#dfe9f5" scale={[4, 5, 1]} position={[-9, 3, 1]} rotation={[0, Math.PI / 2, 0]} />
        </Environment>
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
function Pronto() {
  useEffect(() => { let vivo = true; const ok = () => { if (vivo) { useApp.getState().set({ pronto: true }); acordar(2500); } }; setTimeout(() => carregando().then(ok), 60); const t = setTimeout(ok, 9000); return () => { vivo = false; clearTimeout(t); }; }, []);
  return null;
}
function Fundo() {
  const dentro = useApp((s) => s.dentro), noite = useApp((s) => s.noite); const { scene } = useThree();
  useEffect(() => { scene.background = new THREE.Color(dentro ? (noite ? '#101722' : '#cfe0ee') : noite ? '#0e1319' : '#3e4852'); acordar(); }, [dentro, noite, scene]);
  return null;
}
useGLTF.preload('/luz/maquete.glb', false, true);
