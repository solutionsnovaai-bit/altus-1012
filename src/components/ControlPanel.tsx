import React, { useState } from 'react';
import {
  Camera,
  Check,
  Compass,
  DoorOpen,
  Layers,
  Magnet,
  Move,
  Paintbrush,
  RotateCcw,
  RotateCw,
  Sparkles,
  X,
} from 'lucide-react';
import {
  CABINET_COLORS,
  CAMERA_PRESETS,
  FLOOR_MATERIALS,
  MOVABLE_FURNITURE,
  PAINT_COLORS,
  PRESETS,
  RoomKey,
  SOFA_COLORS,
  WallGroupKey,
} from '../data/catalog';
import { useStudioStore } from '../store/useStudioStore';

interface ControlPanelProps {
  open: boolean;
  onClose: () => void;
}

type PanelTab = 'estilos' | 'acabamentos' | 'moveis' | 'cameras';

export const ControlPanel: React.FC<ControlPanelProps> = ({ open, onClose }) => {
  const [tab, setTab] = useState<PanelTab>('estilos');
  const [selectedWallRoom, setSelectedWallRoom] = useState<WallGroupKey | 'all'>('all');
  const [selectedFloorRoom, setSelectedFloorRoom] = useState<RoomKey | 'dry'>('dry');

  const activePresetId = useStudioStore((s) => s.activePresetId);
  const wallHeight = useStudioStore((s) => s.wallHeight);
  const walls = useStudioStore((s) => s.walls);
  const floors = useStudioStore((s) => s.floors);
  const cabinetColor = useStudioStore((s) => s.cabinetColor);
  const sofaColor = useStudioStore((s) => s.sofaColor);
  const toggles = useStudioStore((s) => s.toggles);
  const diningLayout = useStudioStore((s) => s.diningLayout);
  const kidsLayout = useStudioStore((s) => s.kidsLayout);
  const moveMode = useStudioStore((s) => s.moveMode);
  const snapEnabled = useStudioStore((s) => s.snapEnabled);
  const selectedMovableId = useStudioStore((s) => s.selectedMovableId);
  const activeCameraId = useStudioStore((s) => s.activeCameraId);

  const applyPreset = useStudioStore((s) => s.applyPreset);
  const setWallHeight = useStudioStore((s) => s.setWallHeight);
  const setWallColor = useStudioStore((s) => s.setWallColor);
  const setAllWallsColor = useStudioStore((s) => s.setAllWallsColor);
  const setFloorMaterial = useStudioStore((s) => s.setFloorMaterial);
  const setAllDryFloors = useStudioStore((s) => s.setAllDryFloors);
  const setCabinetColor = useStudioStore((s) => s.setCabinetColor);
  const setSofaColor = useStudioStore((s) => s.setSofaColor);
  const setToggle = useStudioStore((s) => s.setToggle);
  const setDiningLayout = useStudioStore((s) => s.setDiningLayout);
  const setKidsLayout = useStudioStore((s) => s.setKidsLayout);
  const setMoveMode = useStudioStore((s) => s.setMoveMode);
  const setSnapEnabled = useStudioStore((s) => s.setSnapEnabled);
  const setSelectedMovableId = useStudioStore((s) => s.setSelectedMovableId);
  const rotateSelectedMovable = useStudioStore((s) => s.rotateSelectedMovable);
  const resetMovables = useStudioStore((s) => s.resetMovables);
  const setCameraPreset = useStudioStore((s) => s.setCameraPreset);
  const setViewMode = useStudioStore((s) => s.setViewMode);

  if (!open) return null;

  return (
    <aside className="fixed top-16 right-3 bottom-3 z-30 w-[330px] max-w-[calc(100vw-24px)] rounded-2xl bg-[#11141b]/90 backdrop-blur-2xl border border-white/10 shadow-2xl flex flex-col overflow-hidden">
      {/* Header + Tabs */}
      <div className="px-3.5 pt-3 pb-2 border-b border-white/10">
        <div className="flex items-center justify-between mb-2.5">
          <span className="text-xs font-semibold uppercase tracking-wider text-zinc-300">
            Painel Arquitetônico
          </span>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-4 gap-1 bg-black/35 p-1 rounded-xl border border-white/5">
          {(
            [
              { id: 'estilos', label: 'Estilos', icon: Sparkles },
              { id: 'acabamentos', label: 'Pisos', icon: Paintbrush },
              { id: 'moveis', label: 'Móveis', icon: Move },
              { id: 'cameras', label: 'Câmeras', icon: Camera },
            ] as const
          ).map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`flex flex-col items-center gap-0.5 py-1.5 rounded-lg text-[10px] font-medium transition ${
                tab === id
                  ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/35'
                  : 'text-zinc-400 hover:text-zinc-200 border border-transparent'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto p-3.5 space-y-5">
        {/* ==================== TAB 1: ESTILOS & ESTRUTURA ==================== */}
        {tab === 'estilos' && (
          <>
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400 mb-2">
                Projetos Prontos (3D + Fotos)
              </div>
              <div className="space-y-2">
                {PRESETS.map((p) => {
                  const active = activePresetId === p.id;
                  return (
                    <button
                      key={p.id}
                      onClick={() => applyPreset(p.id)}
                      className={`w-full text-left px-3 py-2.5 rounded-xl border transition flex items-center justify-between ${
                        active
                          ? 'bg-emerald-500/15 border-emerald-400/50 text-white'
                          : 'bg-white/[0.03] border-white/10 text-zinc-200 hover:bg-white/[0.07]'
                      }`}
                    >
                      <div>
                        <div className="text-xs font-semibold flex items-center gap-1.5">
                          <span>{p.name}</span>
                          <span className="px-1.5 py-0.5 rounded text-[9px] font-medium bg-white/10 text-zinc-300">
                            {p.badge}
                          </span>
                        </div>
                        <div className="text-[11px] text-zinc-400 mt-0.5">{p.subtitle}</div>
                      </div>
                      {active && <Check className="w-4 h-4 text-emerald-400 flex-shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Wall Height Cutaway Slider */}
            <div className="p-3 rounded-xl bg-white/[0.03] border border-white/10 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-zinc-200 flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-emerald-400" />
                  Altura das Paredes (Corte)
                </span>
                <span className="text-xs font-mono text-emerald-300">
                  {wallHeight.toFixed(2)} m
                </span>
              </div>
              <input
                type="range"
                min={0.45}
                max={2.65}
                step={0.05}
                value={wallHeight}
                onChange={(e) => setWallHeight(Number(e.target.value))}
                className="w-full studio-slider"
              />
              <div className="flex justify-between text-[10px] text-zinc-500 font-mono">
                <button onClick={() => setWallHeight(0.55)} className="hover:text-zinc-200">
                  Baixa (0.55m)
                </button>
                <button onClick={() => setWallHeight(1.55)} className="hover:text-zinc-200">
                  Meia (1.55m)
                </button>
                <button onClick={() => setWallHeight(2.6)} className="hover:text-zinc-200">
                  Real (2.60m)
                </button>
              </div>
            </div>

            {/* Architectural Toggles */}
            <div className="space-y-1.5">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400 mb-2">
                Elementos Arquitetônicos
              </div>
              {(
                [
                  { key: 'furniture', label: 'Mobiliário Completo' },
                  { key: 'boiserie', label: 'Boiserie (Sala & Casal)' },
                  { key: 'led', label: 'Fitas LED 3000K (HDR Bloom)' },
                  { key: 'balconyGlass', label: 'Envidraçamento da Sacada' },
                  { key: 'kitchenDoorOpen', label: 'Abrir Porta Cozinha ↔ Varanda' },
                  { key: 'plants', label: 'Plantas & Paisagismo' },
                  { key: 'showLabels', label: 'Etiquetas dos Cômodos (m²)' },
                ] as const
              ).map(({ key, label }) => {
                const on = toggles[key];
                return (
                  <button
                    key={key}
                    onClick={() => setToggle(key, !on)}
                    className="w-full flex items-center justify-between px-3 py-2 rounded-xl bg-white/[0.03] hover:bg-white/[0.06] border border-white/5 transition"
                  >
                    <span className="text-xs text-zinc-200 flex items-center gap-1.5">
                      {key === 'kitchenDoorOpen' && <DoorOpen className="w-3.5 h-3.5 text-emerald-400" />}
                      {label}
                    </span>
                    <div
                      className={`w-8 h-[18px] rounded-full p-0.5 transition-colors flex items-center ${
                        on ? 'bg-emerald-500 justify-end' : 'bg-zinc-700 justify-start'
                      }`}
                    >
                      <div className="w-3.5 h-3.5 rounded-full bg-white shadow" />
                    </div>
                  </button>
                );
              })}
            </div>
          </>
        )}

        {/* ==================== TAB 2: PISOS & PAREDES ==================== */}
        {tab === 'acabamentos' && (
          <>
            {/* Floor Selector */}
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400 mb-2">
                Revestimento de Piso (PBR 3D)
              </div>
              <div className="flex flex-wrap gap-1 mb-2.5">
                {(
                  [
                    { id: 'dry', label: 'Sala + Quartos' },
                    { id: 'living', label: 'Sala' },
                    { id: 'master', label: 'Casal' },
                    { id: 'kids', label: 'Adam' },
                    { id: 'kitchen', label: 'Cozinha' },
                    { id: 'bath', label: 'Banheiro' },
                    { id: 'balcony', label: 'Varanda' },
                  ] as const
                ).map((r) => (
                  <button
                    key={r.id}
                    onClick={() => setSelectedFloorRoom(r.id)}
                    className={`px-2 py-1 rounded-lg text-[10px] font-medium border transition ${
                      selectedFloorRoom === r.id
                        ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-200'
                        : 'bg-white/5 border-white/10 text-zinc-400 hover:text-white'
                    }`}
                  >
                    {r.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                {FLOOR_MATERIALS.map((mat) => {
                  const currentId =
                    selectedFloorRoom === 'dry' ? floors.living : floors[selectedFloorRoom];
                  const active = currentId === mat.id;
                  return (
                    <button
                      key={mat.id}
                      onClick={() =>
                        selectedFloorRoom === 'dry'
                          ? setAllDryFloors(mat.id)
                          : setFloorMaterial(selectedFloorRoom, mat.id)
                      }
                      className={`p-2 rounded-xl border text-left transition flex items-center gap-2 ${
                        active
                          ? 'bg-emerald-500/15 border-emerald-400/50'
                          : 'bg-white/[0.03] border-white/10 hover:bg-white/[0.07]'
                      }`}
                    >
                      <span
                        className="w-6 h-6 rounded-lg flex-shrink-0 border border-white/20 shadow-inner"
                        style={{
                          background: `linear-gradient(135deg, ${mat.baseHex}, ${mat.accentHex})`,
                        }}
                      />
                      <div className="min-w-0">
                        <div className="text-[10px] font-semibold text-zinc-100 truncate">
                          {mat.name}
                        </div>
                        <div className="text-[9px] text-zinc-400">{mat.category}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Wall Paint Selector */}
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400 mb-2">
                Tinta das Paredes (Suvinil / Coral)
              </div>
              <div className="flex flex-wrap gap-1 mb-2.5">
                {(
                  [
                    { id: 'all', label: 'Todo Apê' },
                    { id: 'living', label: 'Sala' },
                    { id: 'master', label: 'Casal' },
                    { id: 'kids', label: 'Adam' },
                    { id: 'kitchen', label: 'Cozinha' },
                    { id: 'bath', label: 'Banheiro' },
                  ] as const
                ).map((r) => (
                  <button
                    key={r.id}
                    onClick={() => setSelectedWallRoom(r.id)}
                    className={`px-2 py-1 rounded-lg text-[10px] font-medium border transition ${
                      selectedWallRoom === r.id
                        ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-200'
                        : 'bg-white/5 border-white/10 text-zinc-400 hover:text-white'
                    }`}
                  >
                    {r.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-3 gap-1.5">
                {PAINT_COLORS.map((c) => {
                  const currentHex =
                    selectedWallRoom === 'all' ? walls.living : walls[selectedWallRoom];
                  const active = currentHex.toLowerCase() === c.hex.toLowerCase();
                  return (
                    <button
                      key={c.id}
                      onClick={() =>
                        selectedWallRoom === 'all'
                          ? setAllWallsColor(c.hex)
                          : setWallColor(selectedWallRoom, c.hex)
                      }
                      className={`p-1.5 rounded-xl border text-left transition ${
                        active
                          ? 'bg-emerald-500/15 border-emerald-400/60'
                          : 'bg-white/[0.03] border-white/10 hover:bg-white/[0.07]'
                      }`}
                    >
                      <div
                        className="w-full h-6 rounded-lg border border-black/20 mb-1"
                        style={{ backgroundColor: c.hex }}
                      />
                      <div className="text-[10px] font-medium text-zinc-100 truncate">{c.name}</div>
                      <div className="text-[9px] text-zinc-500">{c.brand}</div>
                    </button>
                  );
                })}
              </div>
            </div>
          </>
        )}

        {/* ==================== TAB 3: MÓVEIS & MOTOR DE FÍSICA ==================== */}
        {tab === 'moveis' && (
          <>
            {/* Interactive Move Mode Master Card */}
            <div className="p-3 rounded-xl bg-gradient-to-br from-emerald-500/15 to-teal-900/15 border border-emerald-400/35 space-y-2.5">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs font-semibold text-white flex items-center gap-1.5">
                    <Move className="w-3.5 h-3.5 text-emerald-400" />
                    Mover Móveis (Física + Cotas cm)
                  </div>
                  <div className="text-[10px] text-zinc-300 mt-0.5">
                    Arraste no 3D com colisão real nas paredes
                  </div>
                </div>
                <button
                  onClick={() => {
                    setViewMode('3d');
                    setMoveMode(!moveMode);
                  }}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition ${
                    moveMode
                      ? 'bg-emerald-400 text-zinc-950'
                      : 'bg-white/15 text-white hover:bg-white/25'
                  }`}
                >
                  {moveMode ? 'ATIVO' : 'Ativar'}
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => setSnapEnabled(!snapEnabled)}
                  className={`flex-1 flex items-center justify-center gap-1 py-1.5 rounded-lg text-[11px] font-medium border transition ${
                    snapEnabled
                      ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-200'
                      : 'bg-black/30 border-white/10 text-zinc-400'
                  }`}
                >
                  <Magnet className="w-3 h-3" />
                  Snap 10 cm
                </button>
                <button
                  onClick={rotateSelectedMovable}
                  disabled={!selectedMovableId}
                  className="flex-1 flex items-center justify-center gap-1 py-1.5 rounded-lg text-[11px] font-medium bg-black/35 border border-white/15 text-zinc-100 hover:bg-white/10 disabled:opacity-40"
                >
                  <RotateCw className="w-3 h-3" />
                  Girar 90°
                </button>
                <button
                  onClick={resetMovables}
                  title="Resetar posições"
                  className="p-1.5 rounded-lg bg-black/35 border border-white/15 text-zinc-300 hover:text-white hover:bg-white/10"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Selectable Movable Items */}
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400 mb-2">
                Selecionar Móvel para Mover / Girar
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {MOVABLE_FURNITURE.map((m) => {
                  const selected = selectedMovableId === m.id;
                  return (
                    <button
                      key={m.id}
                      onClick={() => {
                        setViewMode('3d');
                        setMoveMode(true);
                        setSelectedMovableId(m.id);
                      }}
                      className={`p-2 rounded-xl border text-left transition ${
                        selected
                          ? 'bg-emerald-500/20 border-emerald-400/60 text-white'
                          : 'bg-white/[0.03] border-white/10 text-zinc-300 hover:bg-white/[0.07]'
                      }`}
                    >
                      <div className="text-[11px] font-medium truncate">{m.name}</div>
                      <div className="text-[9px] text-zinc-400 font-mono">
                        {Math.round(m.width * 100)}×{Math.round(m.depth * 100)} cm
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Room Layout Variants */}
            <div className="space-y-3">
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
                  Layout Sala de Jantar
                </div>
                <div className="grid grid-cols-3 gap-1">
                  {(
                    [
                      { id: 'canto-alemao', label: 'Canto Alemão' },
                      { id: 'mesa-4', label: 'Mesa 4 Lug.' },
                      { id: 'vazio', label: 'Sem Mesa' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      onClick={() => setDiningLayout(opt.id)}
                      className={`py-1.5 px-2 rounded-lg text-[10px] font-medium border transition ${
                        diningLayout === opt.id
                          ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-200'
                          : 'bg-white/5 border-white/10 text-zinc-400 hover:text-white'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
                  Layout Quarto do Adam
                </div>
                <div className="grid grid-cols-3 gap-1">
                  {(
                    [
                      { id: 'beliche-escrivaninha', label: 'Beliche + Esc.' },
                      { id: 'camas-l', label: 'Cama Solteiro' },
                      { id: 'vazio', label: 'Vazio' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      onClick={() => setKidsLayout(opt.id)}
                      className={`py-1.5 px-2 rounded-lg text-[10px] font-medium border transition ${
                        kidsLayout === opt.id
                          ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-200'
                          : 'bg-white/5 border-white/10 text-zinc-400 hover:text-white'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Cabinet & Sofa Finishes */}
            <div className="space-y-3">
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
                  Cor da Marcenaria (Shaker)
                </div>
                <div className="flex flex-wrap gap-2">
                  {CABINET_COLORS.map((c) => (
                    <button
                      key={c.id}
                      onClick={() => setCabinetColor(c.hex)}
                      title={c.name}
                      className={`w-8 h-8 rounded-full border-2 transition ${
                        cabinetColor.toLowerCase() === c.hex.toLowerCase()
                          ? 'border-emerald-400 scale-110'
                          : 'border-white/20 hover:scale-105'
                      }`}
                      style={{ backgroundColor: c.hex }}
                    />
                  ))}
                </div>
              </div>

              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
                  Tecido do Sofá & Estofados
                </div>
                <div className="flex flex-wrap gap-2">
                  {SOFA_COLORS.map((c) => (
                    <button
                      key={c.id}
                      onClick={() => setSofaColor(c.hex)}
                      title={c.name}
                      className={`w-8 h-8 rounded-full border-2 transition ${
                        sofaColor.toLowerCase() === c.hex.toLowerCase()
                          ? 'border-emerald-400 scale-110'
                          : 'border-white/20 hover:scale-105'
                      }`}
                      style={{ backgroundColor: c.hex }}
                    />
                  ))}
                </div>
              </div>
            </div>
          </>
        )}

        {/* ==================== TAB 4: CÂMERAS ==================== */}
        {tab === 'cameras' && (
          <div className="space-y-2">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400 mb-2">
              Ângulos de Câmera 3D
            </div>
            {CAMERA_PRESETS.map((cam) => {
              const active = activeCameraId === cam.id;
              return (
                <button
                  key={cam.id}
                  onClick={() => {
                    setViewMode('3d');
                    setCameraPreset(cam.id);
                  }}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl border text-xs font-medium transition ${
                    active
                      ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                      : 'bg-white/[0.03] border-white/10 text-zinc-200 hover:bg-white/[0.07]'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <Compass className="w-4 h-4 text-emerald-400" />
                    {cam.label}
                  </span>
                  {active && <Check className="w-3.5 h-3.5 text-emerald-400" />}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </aside>
  );
};
