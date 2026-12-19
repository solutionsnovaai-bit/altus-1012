import React, { Suspense, useCallback, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';
import { Move, RotateCw } from 'lucide-react';
import { StudioLighting } from './components/StudioLighting';
import { ApartmentStructure } from './components/ApartmentStructure';
import { FurnitureLayer } from './components/FurnitureLayer';
import { CameraRig } from './components/CameraRig';
import { PostEffects } from './components/PostEffects';
import { PhotoStudio } from './components/PhotoStudio';
import { TopBar } from './components/TopBar';
import { ControlPanel } from './components/ControlPanel';
import { MOVABLE_FURNITURE } from './data/catalog';
import { useStudioStore } from './store/useStudioStore';

export default function App() {
  const [panelOpen, setPanelOpen] = useState(true);
  const viewMode = useStudioStore((s) => s.viewMode);
  const moveMode = useStudioStore((s) => s.moveMode);
  const selectedMovableId = useStudioStore((s) => s.selectedMovableId);
  const rotateSelectedMovable = useStudioStore((s) => s.rotateSelectedMovable);
  const setMoveMode = useStudioStore((s) => s.setMoveMode);

  const handleCaptureScreenshot = useCallback(() => {
    const canvas = document.querySelector('canvas');
    if (!canvas) return;
    const dataUrl = canvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.download = `altus-vila-prudente-3d-${Date.now()}.png`;
    link.href = dataUrl;
    link.click();
  }, []);

  const selectedSpec = selectedMovableId
    ? MOVABLE_FURNITURE.find((m) => m.id === selectedMovableId)
    : null;

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#0b0d11] select-none">
      <TopBar
        panelOpen={panelOpen}
        onTogglePanel={() => setPanelOpen((o) => !o)}
        onCaptureScreenshot={handleCaptureScreenshot}
      />

      {viewMode === '3d' ? (
        <main className="w-full h-full">
          <Canvas
            shadows="soft"
            dpr={[1, 2]}
            camera={{ position: [8.4, 7.6, 8.8], fov: 38, near: 0.1, far: 100 }}
            gl={{
              antialias: true,
              preserveDrawingBuffer: true,
              toneMapping: THREE.AgXToneMapping,
              toneMappingExposure: 1.05,
              powerPreference: 'high-performance',
            }}
          >
            <Suspense fallback={null}>
              <StudioLighting />
              <ApartmentStructure />
              <FurnitureLayer />
              <CameraRig />
              <PostEffects />
            </Suspense>
          </Canvas>

          {/* Bottom Floating Status / Move-Mode Bar */}
          <div className="fixed bottom-4 left-4 z-20 flex items-center gap-2 pointer-events-none">
            {moveMode ? (
              <div className="pointer-events-auto flex items-center gap-2.5 px-3.5 py-2 rounded-2xl bg-emerald-950/90 backdrop-blur-xl border border-emerald-400/45 shadow-2xl">
                <Move className="w-4 h-4 text-emerald-400" />
                <div className="text-xs text-emerald-100">
                  {selectedSpec ? (
                    <span>
                      <strong>{selectedSpec.name}</strong> — arraste para mover com cotas em cm
                    </span>
                  ) : (
                    <span>Clique e arraste qualquer móvel no 3D</span>
                  )}
                </div>
                {selectedSpec && (
                  <button
                    onClick={rotateSelectedMovable}
                    className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-400 text-zinc-950 text-[11px] font-semibold hover:bg-emerald-300"
                  >
                    <RotateCw className="w-3 h-3" />
                    Girar 90°
                  </button>
                )}
                <button
                  onClick={() => setMoveMode(false)}
                  className="px-2 py-1 rounded-lg bg-white/10 text-zinc-200 text-[11px] hover:bg-white/20"
                >
                  Sair
                </button>
              </div>
            ) : (
              <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full bg-zinc-950/75 backdrop-blur-md border border-white/10 text-[11px] text-zinc-400">
                <span>Arraste para girar</span>
                <span className="text-zinc-600">•</span>
                <span>Scroll para zoom</span>
                <span className="text-zinc-600">•</span>
                <span>Botão direito para mover</span>
              </div>
            )}
          </div>
        </main>
      ) : (
        <PhotoStudio />
      )}

      <ControlPanel open={panelOpen} onClose={() => setPanelOpen(false)} />
    </div>
  );
}
