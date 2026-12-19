import React, { useState } from 'react';
import { Columns2, Download, Sparkles, ZoomIn, ZoomOut } from 'lucide-react';
import { STUDIO_PHOTOS } from '../data/catalog';
import { useStudioStore } from '../store/useStudioStore';

export const PhotoStudio: React.FC = () => {
  const photoId = useStudioStore((s) => s.photoId);
  const setPhotoId = useStudioStore((s) => s.setPhotoId);
  const compareBeforeAfter = useStudioStore((s) => s.compareBeforeAfter);
  const setCompareBeforeAfter = useStudioStore((s) => s.setCompareBeforeAfter);

  const [splitPercent, setSplitPercent] = useState(50);
  const [zoom, setZoom] = useState(1);

  const activePhoto = STUDIO_PHOTOS.find((p) => p.id === photoId) ?? STUDIO_PHOTOS[0];
  const emptyPhoto = STUDIO_PHOTOS.find((p) => p.id === 'iso-empty') ?? STUDIO_PHOTOS[3];
  const canCompare = activePhoto.category === 'Maquete Isométrica' && activePhoto.id !== 'iso-empty';

  return (
    <div className="relative w-full h-full flex flex-col bg-[#0b0d11] pt-16 pb-4 px-4 md:px-6 overflow-hidden">
      {/* Main Photorealistic Stage */}
      <div className="relative flex-1 min-h-0 rounded-2xl overflow-hidden border border-white/10 bg-zinc-950 shadow-2xl flex items-center justify-center">
        {compareBeforeAfter && canCompare ? (
          <div className="relative w-full h-full select-none overflow-hidden">
            {/* After (Decorado) */}
            <img
              src={activePhoto.url}
              alt={activePhoto.title}
              className="absolute inset-0 w-full h-full object-contain bg-zinc-950"
              style={{ transform: `scale(${zoom})`, transition: 'transform 0.2s ease' }}
            />
            {/* Before (Entrega Construtora) clipped */}
            <div
              className="absolute inset-0 overflow-hidden"
              style={{ clipPath: `inset(0 ${100 - splitPercent}% 0 0)` }}
            >
              <img
                src={emptyPhoto.url}
                alt="Entrega da Construtora"
                className="w-full h-full object-contain bg-zinc-950"
                style={{ transform: `scale(${zoom})`, transition: 'transform 0.2s ease' }}
              />
            </div>

            {/* Vertical Divider Handle */}
            <div
              className="absolute top-0 bottom-0 w-0.5 bg-emerald-400 shadow-[0_0_16px_rgba(52,211,153,0.9)] pointer-events-none"
              style={{ left: `${splitPercent}%` }}
            >
              <div className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-9 h-9 rounded-full bg-zinc-950/90 border-2 border-emerald-400 flex items-center justify-center text-emerald-300 shadow-xl">
                <Columns2 className="w-4 h-4" />
              </div>
            </div>

            {/* Invisible range slider across full stage */}
            <input
              type="range"
              min={5}
              max={95}
              value={splitPercent}
              onChange={(e) => setSplitPercent(Number(e.target.value))}
              aria-label="Comparar Antes e Depois"
              className="absolute inset-0 w-full h-full opacity-0 cursor-ew-resize z-20"
            />

            {/* Corner Labels */}
            <div className="absolute top-4 left-4 z-10 px-3 py-1 rounded-full bg-zinc-950/80 backdrop-blur-md border border-white/15 text-xs font-medium text-zinc-200">
              Entrega Construtora (Vazio)
            </div>
            <div className="absolute top-4 right-4 z-10 px-3 py-1 rounded-full bg-emerald-950/85 backdrop-blur-md border border-emerald-400/30 text-xs font-medium text-emerald-200">
              {activePhoto.title}
            </div>
          </div>
        ) : (
          <img
            src={activePhoto.url}
            alt={activePhoto.title}
            className="w-full h-full object-contain transition-transform duration-200"
            style={{ transform: `scale(${zoom})` }}
          />
        )}

        {/* Floating Info & Toolbar */}
        <div className="absolute bottom-4 left-4 right-4 z-10 flex flex-wrap items-end justify-between gap-3 pointer-events-none">
          <div className="pointer-events-auto max-w-xl px-4 py-3 rounded-xl bg-zinc-950/80 backdrop-blur-xl border border-white/10 shadow-xl">
            <div className="flex items-center gap-2 mb-0.5">
              <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                {activePhoto.badge}
              </span>
              <span className="text-[11px] text-zinc-400">{activePhoto.category}</span>
            </div>
            <h2 className="text-sm md:text-base font-semibold text-white">{activePhoto.title}</h2>
            <p className="text-xs text-zinc-400 mt-0.5">{activePhoto.subtitle}</p>
          </div>

          <div className="pointer-events-auto flex items-center gap-2">
            {canCompare && (
              <button
                onClick={() => setCompareBeforeAfter(!compareBeforeAfter)}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium border backdrop-blur-xl transition ${
                  compareBeforeAfter
                    ? 'bg-emerald-500/25 border-emerald-400/50 text-emerald-200'
                    : 'bg-zinc-950/80 border-white/15 text-zinc-200 hover:bg-zinc-900'
                }`}
              >
                <Columns2 className="w-3.5 h-3.5" />
                Antes & Depois
              </button>
            )}
            <button
              onClick={() => setZoom((z) => Math.max(1, Number((z - 0.25).toFixed(2))))}
              className="p-2 rounded-xl bg-zinc-950/80 border border-white/15 text-zinc-200 hover:bg-zinc-900 backdrop-blur-xl"
              title="Diminuir zoom"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <button
              onClick={() => setZoom((z) => Math.min(2.25, Number((z + 0.25).toFixed(2))))}
              className="p-2 rounded-xl bg-zinc-950/80 border border-white/15 text-zinc-200 hover:bg-zinc-900 backdrop-blur-xl"
              title="Aumentar zoom"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
            <a
              href={activePhoto.url}
              download={`${activePhoto.id}.jpg`}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-zinc-950/80 border border-white/15 text-xs font-medium text-zinc-200 hover:bg-zinc-900 backdrop-blur-xl"
            >
              <Download className="w-3.5 h-3.5" />
              Baixar HD
            </a>
          </div>
        </div>
      </div>

      {/* Thumbnail Strip */}
      <div className="mt-3 flex items-center gap-2.5 overflow-x-auto pb-1">
        {STUDIO_PHOTOS.map((photo) => {
          const active = photo.id === activePhoto.id;
          return (
            <button
              key={photo.id}
              onClick={() => {
                setPhotoId(photo.id);
                setZoom(1);
                if (photo.id === 'iso-empty' || photo.category !== 'Maquete Isométrica') {
                  setCompareBeforeAfter(false);
                }
              }}
              className={`group relative flex-shrink-0 w-36 md:w-44 h-20 rounded-xl overflow-hidden border transition ${
                active
                  ? 'border-emerald-400 ring-2 ring-emerald-400/30'
                  : 'border-white/10 opacity-75 hover:opacity-100 hover:border-white/30'
              }`}
            >
              <img
                src={photo.url}
                alt={photo.title}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />
              <div className="absolute bottom-1.5 left-2 right-2 text-left">
                <div className="flex items-center gap-1 text-[10px] font-semibold text-white truncate">
                  {active && <Sparkles className="w-2.5 h-2.5 text-emerald-400 flex-shrink-0" />}
                  <span className="truncate">{photo.title}</span>
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
