import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  DiningLayout,
  KidsLayout,
  LightingMode,
  MOVABLE_FURNITURE,
  PRESETS,
  RenderQuality,
  RoomKey,
  ViewMode,
  WallGroupKey,
} from '../data/catalog';

export interface MovableTransform {
  x: number;
  z: number;
  rot: number;
}

interface StudioState {
  viewMode: ViewMode;
  photoId: string;
  compareBeforeAfter: boolean;
  lighting: LightingMode;
  renderQuality: RenderQuality;
  wallHeight: number;
  activePresetId: string;
  activeCameraId: string;
  cameraTrigger: number;
  tourActive: boolean;

  walls: Record<WallGroupKey, string>;
  floors: Record<RoomKey, string>;
  cabinetColor: string;
  sofaColor: string;

  toggles: {
    furniture: boolean;
    boiserie: boolean;
    led: boolean;
    plants: boolean;
    balconyGlass: boolean;
    kitchenDoorOpen: boolean;
    showLabels: boolean;
  };

  diningLayout: DiningLayout;
  kidsLayout: KidsLayout;

  moveMode: boolean;
  snapEnabled: boolean;
  selectedMovableId: string | null;
  draggingId: string | null;
  movables: Record<string, MovableTransform>;

  // Actions
  setViewMode: (mode: ViewMode) => void;
  setPhotoId: (id: string) => void;
  setCompareBeforeAfter: (v: boolean) => void;
  setLighting: (mode: LightingMode) => void;
  setRenderQuality: (q: RenderQuality) => void;
  setWallHeight: (h: number) => void;
  setCameraPreset: (id: string) => void;
  setTourActive: (active: boolean) => void;

  applyPreset: (presetId: string) => void;
  setWallColor: (group: WallGroupKey, hex: string) => void;
  setAllWallsColor: (hex: string) => void;
  setFloorMaterial: (room: RoomKey, floorId: string) => void;
  setAllDryFloors: (floorId: string) => void;
  setCabinetColor: (hex: string) => void;
  setSofaColor: (hex: string) => void;
  setToggle: (key: keyof StudioState['toggles'], value: boolean) => void;
  setDiningLayout: (layout: DiningLayout) => void;
  setKidsLayout: (layout: KidsLayout) => void;

  setMoveMode: (enabled: boolean) => void;
  setSnapEnabled: (enabled: boolean) => void;
  setSelectedMovableId: (id: string | null) => void;
  setDraggingId: (id: string | null) => void;
  updateMovable: (id: string, x: number, z: number, rot?: number) => void;
  rotateSelectedMovable: () => void;
  resetMovables: () => void;
}

function buildDefaultMovables(): Record<string, MovableTransform> {
  const map: Record<string, MovableTransform> = {};
  for (const item of MOVABLE_FURNITURE) {
    map[item.id] = {
      x: item.defaultPos[0],
      z: item.defaultPos[1],
      rot: item.defaultRot,
    };
  }
  return map;
}

const defaultPreset = PRESETS[0];

export const useStudioStore = create<StudioState>()(
  persist(
    (set, get) => ({
      viewMode: '3d',
      photoId: defaultPreset.photoId,
      compareBeforeAfter: false,
      lighting: 'day',
      renderQuality: 'ultra',
      wallHeight: 2.35,
      activePresetId: defaultPreset.id,
      activeCameraId: 'iso',
      cameraTrigger: 0,
      tourActive: false,

      walls: { ...defaultPreset.walls },
      floors: { ...defaultPreset.floors },
      cabinetColor: defaultPreset.cabinetColor,
      sofaColor: defaultPreset.sofaColor,
      toggles: { ...defaultPreset.toggles },
      diningLayout: defaultPreset.diningLayout,
      kidsLayout: defaultPreset.kidsLayout,

      moveMode: false,
      snapEnabled: true,
      selectedMovableId: null,
      draggingId: null,
      movables: buildDefaultMovables(),

      setViewMode: (viewMode) => set({ viewMode, tourActive: false }),
      setPhotoId: (photoId) => set({ photoId }),
      setCompareBeforeAfter: (compareBeforeAfter) => set({ compareBeforeAfter }),
      setLighting: (lighting) => set({ lighting }),
      setRenderQuality: (renderQuality) => set({ renderQuality }),
      setWallHeight: (wallHeight) => set({ wallHeight: Math.max(0.45, Math.min(2.65, wallHeight)) }),
      setCameraPreset: (activeCameraId) =>
        set((s) => ({
          activeCameraId,
          cameraTrigger: s.cameraTrigger + 1,
          tourActive: false,
        })),
      setTourActive: (tourActive) => set({ tourActive }),

      applyPreset: (presetId) => {
        const p = PRESETS.find((x) => x.id === presetId);
        if (!p) return;
        set({
          activePresetId: p.id,
          photoId: p.photoId,
          walls: { ...p.walls },
          floors: { ...p.floors },
          cabinetColor: p.cabinetColor,
          sofaColor: p.sofaColor,
          toggles: { ...p.toggles },
          diningLayout: p.diningLayout,
          kidsLayout: p.kidsLayout,
          selectedMovableId: null,
          draggingId: null,
        });
      },

      setWallColor: (group, hex) =>
        set((s) => ({
          activePresetId: 'custom',
          walls: { ...s.walls, [group]: hex },
        })),

      setAllWallsColor: (hex) =>
        set({
          activePresetId: 'custom',
          walls: {
            living: hex,
            master: hex,
            kids: hex,
            kitchen: hex,
            bath: hex,
          },
        }),

      setFloorMaterial: (room, floorId) =>
        set((s) => ({
          activePresetId: 'custom',
          floors: { ...s.floors, [room]: floorId },
        })),

      setAllDryFloors: (floorId) =>
        set((s) => ({
          activePresetId: 'custom',
          floors: {
            ...s.floors,
            living: floorId,
            master: floorId,
            kids: floorId,
          },
        })),

      setCabinetColor: (cabinetColor) => set({ activePresetId: 'custom', cabinetColor }),
      setSofaColor: (sofaColor) => set({ activePresetId: 'custom', sofaColor }),

      setToggle: (key, value) =>
        set((s) => ({
          toggles: { ...s.toggles, [key]: value },
        })),

      setDiningLayout: (diningLayout) => set({ diningLayout }),
      setKidsLayout: (kidsLayout) => set({ kidsLayout }),

      setMoveMode: (moveMode) =>
        set({
          moveMode,
          selectedMovableId: moveMode ? get().selectedMovableId : null,
          draggingId: null,
          tourActive: false,
        }),

      setSnapEnabled: (snapEnabled) => set({ snapEnabled }),
      setSelectedMovableId: (selectedMovableId) => set({ selectedMovableId }),
      setDraggingId: (draggingId) => set({ draggingId }),

      updateMovable: (id, x, z, rot) =>
        set((s) => {
          const prev = s.movables[id];
          if (!prev) return s;
          return {
            movables: {
              ...s.movables,
              [id]: {
                x,
                z,
                rot: rot !== undefined ? rot : prev.rot,
              },
            },
          };
        }),

      rotateSelectedMovable: () => {
        const { selectedMovableId, movables } = get();
        if (!selectedMovableId || !movables[selectedMovableId]) return;
        const curr = movables[selectedMovableId];
        const nextRot = (curr.rot + Math.PI / 2) % (Math.PI * 2);
        set({
          movables: {
            ...movables,
            [selectedMovableId]: { ...curr, rot: nextRot },
          },
        });
      },

      resetMovables: () =>
        set({
          movables: buildDefaultMovables(),
          selectedMovableId: null,
          draggingId: null,
        }),
    }),
    {
      name: 'altus-vila-prudente-3d-pro-v2',
      partialize: (state) => ({
        walls: state.walls,
        floors: state.floors,
        cabinetColor: state.cabinetColor,
        sofaColor: state.sofaColor,
        toggles: state.toggles,
        diningLayout: state.diningLayout,
        kidsLayout: state.kidsLayout,
        wallHeight: state.wallHeight,
        lighting: state.lighting,
        renderQuality: state.renderQuality,
        activePresetId: state.activePresetId,
        movables: state.movables,
      }),
    }
  )
);
