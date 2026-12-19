import React from 'react';
import {
  Box,
  Camera,
  Image as ImageIcon,
  Moon,
  Play,
  SlidersHorizontal,
  Sparkles,
  Square,
  Sun,
  Sunset,
  Zap,
} from 'lucide-react';
import { useStudioStore } from '../store/useStudioStore';

interface TopBarProps {
  panelOpen: boolean;
  onTogglePanel: () => void;
  onCaptureScreenshot: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  panelOpen,
  onTogglePanel,
  onCaptureScreenshot,
}) => {
  const viewMode = useStudioStore((s) => s.viewMode);
  const setViewMode = useStudioStore((s) => s.setViewMode);
  const lighting = useStudioStore((s) => s.lighting);
  const setLighting = useStudioStore((s) => s.setLighting);
  const renderQuality = useStudioStore((s) => s.renderQuality);
  const setRenderQuality = useStudioStore((s) => s.setRenderQuality);
  const tourActive = useStudioStore((s) => s.tourActive);
  const setTourActive = useStudioStore((s) => s.setTourActive);

  return (
    <header className="fixed top-3 left-3 right-3 z-30 flex items-center justify-between gap-2 pointer-events-none">
      {/* Brand Pill */}
      <div className="pointer-events-auto flex items-center gap-2.5 px-3.5 py-2 rounded-2xl bg-zinc-950/80 backdrop-blur-xl border border-white/10 shadow-xl">
        <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-emerald-400 to-teal-700 flex items-center justify-center shadow-inner">
          <Box className="w-4 h-4 text-zinc-950" />
        </div>
        <div className="leading-tight">
          <div className="text-xs md:text-sm font-semibold tracking-tight text-white">
            Altus Vila Prudente
          </div>
          <div className="text-[10px] font-mono text-zinc-400">
            45 m² · FINAL 12 · ARCHVIZ PRO
          </div>
        </div>
      </div>

      {/* Center Mode Switcher */}
      <div className="pointer-events-auto flex items-center p-1 rounded-2xl bg-zinc-950/85 backdrop-blur-xl border border-white/10 shadow-xl">
        <button
          onClick={() => setViewMode('3d')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium transition ${
            viewMode === '3d'
              ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/40 shadow-sm'
              : 'text-zinc-400 hover:text-zinc-100 border border-transparent'
          }`}
        >
          <Box className="w-3.5 h-3.5" />
          <span>Maquete 3D</span>
        </button>
        <button
          onClick={() => setViewMode('studio')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium transition ${
            viewMode === 'studio'
              ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/40 shadow-sm'
              : 'text-zinc-400 hover:text-zinc-100 border border-transparent'
          }`}
        >
          <ImageIcon className="w-3.5 h-3.5" />
          <span>Estúdio Fotorrealista</span>
        </button>
      </div>

      {/* Right Quick Controls */}
      <div className="pointer-events-auto flex items-center gap-1.5">
        {viewMode === '3d' && (
          <>
            {/* Lighting Switcher */}
            <div className="hidden lg:flex items-center p-1 rounded-2xl bg-zinc-950/80 backdrop-blur-xl border border-white/10 shadow-xl">
              {(
                [
                  { id: 'day', icon: Sun, label: 'Dia' },
                  { id: 'sunset', icon: Sunset, label: 'Tarde' },
                  { id: 'night', icon: Moon, label: 'Noite' },
                ] as const
              ).map(({ id, icon: Icon, label }) => (
                <button
                  key={id}
                  onClick={() => setLighting(id)}
                  title={label}
                  className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-medium transition ${
                    lighting === id
                      ? 'bg-white/12 text-white'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{label}</span>
                </button>
              ))}
            </div>

            {/* Quality Toggle (Ultra N8AO+Bloom vs Performance) */}
            <button
              onClick={() =>
                setRenderQuality(renderQuality === 'ultra' ? 'balanced' : 'ultra')
              }
              title="Alternar Pós-Processamento N8AO + Bloom"
              className={`hidden md:flex items-center gap-1.5 px-3 py-2 rounded-2xl text-xs font-medium backdrop-blur-xl border shadow-xl transition ${
                renderQuality === 'ultra'
                  ? 'bg-emerald-950/80 border-emerald-400/40 text-emerald-200'
                  : 'bg-zinc-950/80 border-white/10 text-zinc-300 hover:bg-zinc-900'
              }`}
            >
              {renderQuality === 'ultra' ? (
                <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
              ) : (
                <Zap className="w-3.5 h-3.5 text-amber-400" />
              )}
              <span>{renderQuality === 'ultra' ? 'Ultra N8AO' : 'Leve'}</span>
            </button>

            {/* Guided 3D Tour */}
            <button
              onClick={() => setTourActive(!tourActive)}
              title="Tour 3D Automático"
              className={`hidden sm:flex items-center gap-1.5 px-3 py-2 rounded-2xl text-xs font-medium backdrop-blur-xl border shadow-xl transition ${
                tourActive
                  ? 'bg-amber-500/20 border-amber-400/50 text-amber-200'
                  : 'bg-zinc-950/80 border-white/10 text-zinc-200 hover:bg-zinc-900'
              }`}
            >
              {tourActive ? <Square className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span>Tour 3D</span>
            </button>

            {/* Screenshot */}
            <button
              onClick={onCaptureScreenshot}
              title="Salvar Print 3D em PNG"
              className="p-2 rounded-2xl bg-zinc-950/80 backdrop-blur-xl border border-white/10 text-zinc-200 hover:bg-zinc-900 shadow-xl"
            >
              <Camera className="w-4 h-4" />
            </button>
          </>
        )}

        {/* Sidebar Toggle */}
        <button
          onClick={onTogglePanel}
          title="Abrir / Fechar Painel de Controle"
          className={`flex items-center gap-1.5 px-3 py-2 rounded-2xl text-xs font-medium backdrop-blur-xl border shadow-xl transition ${
            panelOpen
              ? 'bg-white text-zinc-950 border-white'
              : 'bg-zinc-950/85 text-zinc-100 border-white/15 hover:bg-zinc-900'
          }`}
        >
          <SlidersHorizontal className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Configurar</span>
        </button>
      </div>
    </header>
  );
};
