import React, { useMemo, useRef, useState } from 'react';
import { ThreeEvent, useFrame } from '@react-three/fiber';
import { Html, Line } from '@react-three/drei';
import * as THREE from 'three';
import { MOVABLE_FURNITURE, MovableItemSpec, WALL_COLLIDERS } from '../data/catalog';
import { useStudioStore } from '../store/useStudioStore';
import { getFabricNormalMap, getWoodPBR } from '../utils/pbrTextures';
import {
  ClearanceResult,
  computeClearances,
  getOrientedHalfExtents,
  resolveFurniturePosition,
} from '../utils/physics';

interface MovableWrapperProps {
  spec: MovableItemSpec;
  isSelected: boolean;
  isDragging: boolean;
  moveMode: boolean;
  collided: boolean;
  x: number;
  z: number;
  rot: number;
  onStartDrag: (id: string, e: ThreeEvent<PointerEvent>) => void;
  children: React.ReactNode;
}

const MovableWrapper: React.FC<MovableWrapperProps> = ({
  spec,
  isSelected,
  isDragging,
  moveMode,
  collided,
  x,
  z,
  rot,
  onStartDrag,
  children,
}) => {
  const groupRef = useRef<THREE.Group | null>(null);
  const [hovered, setHovered] = useState(false);

  useFrame((_, delta) => {
    const g = groupRef.current;
    if (!g) return;
    const targetY = isDragging ? 0.065 : 0;
    g.position.x = THREE.MathUtils.lerp(g.position.x, x, Math.min(1, delta * 22));
    g.position.z = THREE.MathUtils.lerp(g.position.z, z, Math.min(1, delta * 22));
    g.position.y = THREE.MathUtils.lerp(g.position.y, targetY, Math.min(1, delta * 14));

    // Shortest-angle lerp for smooth 90-degree rotations
    let diff = rot - g.rotation.y;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    g.rotation.y += diff * Math.min(1, delta * 14);
  });

  const ringColor = collided ? '#f59e0b' : isDragging ? '#34d399' : '#38bdf8';

  return (
    <group
      ref={groupRef}
      position={[x, 0, z]}
      rotation={[0, rot, 0]}
      onPointerOver={(e) => {
        if (!moveMode) return;
        e.stopPropagation();
        setHovered(true);
        document.body.style.cursor = 'grab';
      }}
      onPointerOut={() => {
        setHovered(false);
        if (!isDragging) document.body.style.cursor = 'auto';
      }}
      onPointerDown={(e) => {
        if (!moveMode) return;
        e.stopPropagation();
        onStartDrag(spec.id, e);
      }}
    >
      {children}

      {/* Selection / Hover / Collision Footprint Ring */}
      {moveMode && (isSelected || hovered || isDragging) && (
        <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry
            args={[
              Math.max(spec.width, spec.depth) * 0.48,
              Math.max(spec.width, spec.depth) * 0.54,
              40,
            ]}
          />
          <meshBasicMaterial
            color={ringColor}
            transparent
            opacity={isDragging ? 0.85 : 0.55}
            side={THREE.DoubleSide}
          />
        </mesh>
      )}
    </group>
  );
};

interface ClearanceOverlayProps {
  x: number;
  z: number;
  hx: number;
  hz: number;
  clearances: ClearanceResult;
  collided: boolean;
}

const ClearanceOverlay: React.FC<ClearanceOverlayProps> = ({
  x,
  z,
  hx,
  hz,
  clearances,
  collided,
}) => {
  const y = 0.05;
  const lineColor = collided ? '#f59e0b' : '#34d399';

  const segments: {
    key: string;
    start: [number, number, number];
    end: [number, number, number];
    mid: [number, number, number];
    cm: number;
  }[] = [
    {
      key: 'left',
      start: [x - hx, y, z],
      end: [clearances.leftTarget[0], y, z],
      mid: [(x - hx + clearances.leftTarget[0]) * 0.5, y + 0.06, z],
      cm: clearances.leftCm,
    },
    {
      key: 'right',
      start: [x + hx, y, z],
      end: [clearances.rightTarget[0], y, z],
      mid: [(x + hx + clearances.rightTarget[0]) * 0.5, y + 0.06, z],
      cm: clearances.rightCm,
    },
    {
      key: 'back',
      start: [x, y, z - hz],
      end: [x, y, clearances.backTarget[1]],
      mid: [x, y + 0.06, (z - hz + clearances.backTarget[1]) * 0.5],
      cm: clearances.backCm,
    },
    {
      key: 'front',
      start: [x, y, z + hz],
      end: [x, y, clearances.frontTarget[1]],
      mid: [x, y + 0.06, (z + hz + clearances.frontTarget[1]) * 0.5],
      cm: clearances.frontCm,
    },
  ];

  return (
    <group>
      {segments
        .filter((seg) => seg.cm >= 3 && seg.cm <= 350)
        .map((seg) => (
          <group key={seg.key}>
            <Line
              points={[seg.start, seg.end]}
              color={lineColor}
              lineWidth={1.6}
              dashed
              dashSize={0.08}
              gapSize={0.05}
            />
            <Html position={seg.mid} center zIndexRange={[20, 0]} style={{ pointerEvents: 'none' }}>
              <div
                className={`px-1.5 py-0.5 rounded font-mono text-[10px] font-semibold shadow-md border whitespace-nowrap ${
                  seg.cm < 45
                    ? 'bg-amber-950/90 border-amber-400/60 text-amber-200'
                    : 'bg-zinc-950/90 border-emerald-400/50 text-emerald-200'
                }`}
              >
                {seg.cm} cm
              </div>
            </Html>
          </group>
        ))}
    </group>
  );
};

export const FurnitureLayer: React.FC = () => {
  const toggles = useStudioStore((s) => s.toggles);
  const cabinetColor = useStudioStore((s) => s.cabinetColor);
  const sofaColor = useStudioStore((s) => s.sofaColor);
  const diningLayout = useStudioStore((s) => s.diningLayout);
  const kidsLayout = useStudioStore((s) => s.kidsLayout);
  const moveMode = useStudioStore((s) => s.moveMode);
  const snapEnabled = useStudioStore((s) => s.snapEnabled);
  const selectedMovableId = useStudioStore((s) => s.selectedMovableId);
  const draggingId = useStudioStore((s) => s.draggingId);
  const movables = useStudioStore((s) => s.movables);

  const setSelectedMovableId = useStudioStore((s) => s.setSelectedMovableId);
  const setDraggingId = useStudioStore((s) => s.setDraggingId);
  const updateMovable = useStudioStore((s) => s.updateMovable);

  const [collided, setCollided] = useState(false);
  const [liveClearances, setLiveClearances] = useState<ClearanceResult | null>(null);
  const dragOffsetRef = useRef<{ dx: number; dz: number }>({ dx: 0, dz: 0 });

  const fabricNormal = useMemo(() => getFabricNormalMap(), []);
  const woodPBR = useMemo(() => getWoodPBR(), []);

  if (!toggles.furniture) {
    return null;
  }

  const handleStartDrag = (id: string, e: ThreeEvent<PointerEvent>) => {
    const t = movables[id];
    if (!t) return;
    setSelectedMovableId(id);
    setDraggingId(id);
    setCollided(false);
    dragOffsetRef.current = {
      dx: t.x - e.point.x,
      dz: t.z - e.point.z,
    };
    document.body.style.cursor = 'grabbing';

    const spec = MOVABLE_FURNITURE.find((m) => m.id === id);
    if (spec) {
      const [hx, hz] = getOrientedHalfExtents(spec.width, spec.depth, t.rot);
      setLiveClearances(computeClearances(t.x, t.z, hx, hz, WALL_COLLIDERS));
    }
  };

  const handlePlaneMove = (e: ThreeEvent<PointerEvent>) => {
    if (!draggingId) return;
    e.stopPropagation();
    const curr = movables[draggingId];
    if (!curr) return;

    const targetX = e.point.x + dragOffsetRef.current.dx;
    const targetZ = e.point.z + dragOffsetRef.current.dz;

    const res = resolveFurniturePosition(
      draggingId,
      targetX,
      targetZ,
      curr.rot,
      curr.x,
      curr.z,
      movables,
      snapEnabled
    );

    setCollided(res.collided);
    setLiveClearances(res.clearances);
    updateMovable(draggingId, res.x, res.z);
  };

  const handlePlaneUp = () => {
    if (!draggingId) return;
    setDraggingId(null);
    setCollided(false);
    document.body.style.cursor = 'auto';
  };

  const getSpec = (id: string) => MOVABLE_FURNITURE.find((m) => m.id === id)!;
  const activeId = draggingId ?? selectedMovableId;
  const activeSpec = activeId ? MOVABLE_FURNITURE.find((m) => m.id === activeId) : null;
  const activeTransform = activeId ? movables[activeId] : null;

  const computedClearances =
    liveClearances ??
    (activeSpec && activeTransform
      ? (() => {
          const [hx, hz] = getOrientedHalfExtents(
            activeSpec.width,
            activeSpec.depth,
            activeTransform.rot
          );
          return computeClearances(
            activeTransform.x,
            activeTransform.z,
            hx,
            hz,
            WALL_COLLIDERS
          );
        })()
      : null);

  return (
    <group>
      {/* Full-floor invisible drag receiver plane (active only while dragging) */}
      {draggingId && (
        <mesh
          position={[0, 0.02, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          onPointerMove={handlePlaneMove}
          onPointerUp={handlePlaneUp}
          onPointerLeave={handlePlaneUp}
        >
          <planeGeometry args={[28, 28]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
      )}

      {/* ==================== 1. SOFÁ RETRÁTIL 3 LUGARES ==================== */}
      <MovableWrapper
        spec={getSpec('sofa')}
        isSelected={selectedMovableId === 'sofa'}
        isDragging={draggingId === 'sofa'}
        moveMode={moveMode}
        collided={draggingId === 'sofa' && collided}
        x={movables['sofa'].x}
        z={movables['sofa'].z}
        rot={movables['sofa'].rot}
        onStartDrag={handleStartDrag}
      >
        {/* Base plinth */}
        <mesh position={[0, 0.14, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.84, 0.22, 0.86]} />
          <meshPhysicalMaterial
            color={sofaColor}
            normalMap={fabricNormal}
            roughness={0.88}
            sheen={0.65}
            sheenRoughness={0.75}
            sheenColor="#ffffff"
          />
        </mesh>
        {/* 3 Plump Seat Cushions */}
        {[-0.58, 0, 0.58].map((cx, i) => (
          <mesh key={`seat-${i}`} position={[cx, 0.32, 0.04]} castShadow receiveShadow>
            <boxGeometry args={[0.56, 0.16, 0.74]} />
            <meshPhysicalMaterial
              color={sofaColor}
              normalMap={fabricNormal}
              roughness={0.85}
              sheen={0.75}
              sheenRoughness={0.7}
              sheenColor="#fff8ef"
            />
          </mesh>
        ))}
        {/* Backrest + Pillows */}
        <mesh position={[0, 0.56, -0.34]} castShadow receiveShadow>
          <boxGeometry args={[1.84, 0.46, 0.18]} />
          <meshPhysicalMaterial
            color={sofaColor}
            normalMap={fabricNormal}
            roughness={0.86}
            sheen={0.7}
            sheenRoughness={0.72}
          />
        </mesh>
        {/* Armrests */}
        {[-0.86, 0.86].map((ax, i) => (
          <mesh key={`arm-${i}`} position={[ax, 0.39, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.14, 0.36, 0.86]} />
            <meshPhysicalMaterial
              color={sofaColor}
              normalMap={fabricNormal}
              roughness={0.86}
              sheen={0.65}
            />
          </mesh>
        ))}
        {/* Accent Throw Pillows */}
        <mesh position={[-0.64, 0.52, -0.18]} rotation={[0.2, 0.25, 0.08]} castShadow>
          <boxGeometry args={[0.34, 0.32, 0.11]} />
          <meshPhysicalMaterial color={cabinetColor} normalMap={fabricNormal} roughness={0.82} sheen={0.8} />
        </mesh>
        <mesh position={[0.64, 0.52, -0.18]} rotation={[0.2, -0.25, -0.08]} castShadow>
          <boxGeometry args={[0.34, 0.32, 0.11]} />
          <meshPhysicalMaterial color="#c9a66b" normalMap={fabricNormal} roughness={0.82} sheen={0.8} />
        </mesh>
      </MovableWrapper>

      {/* ==================== 2. MESA DE CENTRO ORGÂNICA ==================== */}
      <MovableWrapper
        spec={getSpec('coffee-table')}
        isSelected={selectedMovableId === 'coffee-table'}
        isDragging={draggingId === 'coffee-table'}
        moveMode={moveMode}
        collided={draggingId === 'coffee-table' && collided}
        x={movables['coffee-table'].x}
        z={movables['coffee-table'].z}
        rot={movables['coffee-table'].rot}
        onStartDrag={handleStartDrag}
      >
        {/* Area Rug under living */}
        <mesh position={[0, 0.008, -0.25]} receiveShadow>
          <boxGeometry args={[2.0, 0.014, 1.55]} />
          <meshPhysicalMaterial
            color="#e7e2d8"
            normalMap={fabricNormal}
            roughness={0.95}
            sheen={0.45}
          />
        </mesh>
        {/* Sculpted Oak Coffee Table */}
        <mesh position={[0, 0.33, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.42, 0.42, 0.04, 32]} />
          <meshPhysicalMaterial
            map={woodPBR.map}
            normalMap={woodPBR.normalMap}
            roughness={0.35}
            clearcoat={0.22}
          />
        </mesh>
        <mesh position={[0, 0.16, 0]} castShadow>
          <cylinderGeometry args={[0.14, 0.18, 0.32, 20]} />
          <meshStandardMaterial map={woodPBR.map} roughness={0.45} />
        </mesh>
      </MovableWrapper>

      {/* ==================== 3. CONJUNTO DE JANTAR (CANTO ALEMÃO / MESA 4) ==================== */}
      {diningLayout !== 'vazio' && (
        <MovableWrapper
          spec={getSpec('dining-set')}
          isSelected={selectedMovableId === 'dining-set'}
          isDragging={draggingId === 'dining-set'}
          moveMode={moveMode}
          collided={draggingId === 'dining-set' && collided}
          x={movables['dining-set'].x}
          z={movables['dining-set'].z}
          rot={movables['dining-set'].rot}
          onStartDrag={handleStartDrag}
        >
          {/* Dining Tabletop */}
          <mesh position={[0, 0.75, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.38, 0.045, 0.82]} />
            <meshPhysicalMaterial
              map={woodPBR.map}
              normalMap={woodPBR.normalMap}
              roughness={0.3}
              clearcoat={0.32}
            />
          </mesh>
          {/* Sleek Table Legs */}
          {[
            [-0.56, -0.3],
            [0.56, -0.3],
            [-0.56, 0.3],
            [0.56, 0.3],
          ].map(([lx, lz], i) => (
            <mesh key={`tleg-${i}`} position={[lx, 0.37, lz]} castShadow>
              <cylinderGeometry args={[0.024, 0.018, 0.74, 12]} />
              <meshStandardMaterial color="#2a2d34" metalness={0.5} roughness={0.35} />
            </mesh>
          ))}

          {diningLayout === 'canto-alemao' ? (
            <>
              {/* Upholstered Canto Alemão Booth Bench */}
              <mesh position={[0, 0.24, 0.56]} castShadow receiveShadow>
                <boxGeometry args={[1.45, 0.44, 0.44]} />
                <meshPhysicalMaterial
                  color={cabinetColor}
                  roughness={0.42}
                  clearcoat={0.18}
                />
              </mesh>
              <mesh position={[0, 0.68, 0.72]} castShadow receiveShadow>
                <boxGeometry args={[1.45, 0.54, 0.14]} />
                <meshPhysicalMaterial
                  color={sofaColor}
                  normalMap={fabricNormal}
                  roughness={0.86}
                  sheen={0.65}
                />
              </mesh>
              {/* 2 Opposite Chairs */}
              {[-0.36, 0.36].map((cx, i) => (
                <group key={`cchair-${i}`} position={[cx, 0, -0.52]}>
                  <mesh position={[0, 0.44, 0]} castShadow>
                    <boxGeometry args={[0.42, 0.05, 0.42]} />
                    <meshPhysicalMaterial color={sofaColor} normalMap={fabricNormal} roughness={0.85} />
                  </mesh>
                  <mesh position={[0, 0.68, -0.18]} castShadow>
                    <boxGeometry args={[0.42, 0.44, 0.05]} />
                    <meshStandardMaterial map={woodPBR.map} roughness={0.45} />
                  </mesh>
                </group>
              ))}
            </>
          ) : (
            /* 4 Standard Dining Chairs */
            [
              [-0.36, -0.52, 0],
              [0.36, -0.52, 0],
              [-0.36, 0.52, Math.PI],
              [0.36, 0.52, Math.PI],
            ].map(([cx, cz, cr], i) => (
              <group key={`dchair-${i}`} position={[cx, 0, cz]} rotation={[0, cr, 0]}>
                <mesh position={[0, 0.44, 0]} castShadow>
                  <boxGeometry args={[0.42, 0.05, 0.42]} />
                  <meshPhysicalMaterial color={sofaColor} normalMap={fabricNormal} roughness={0.85} />
                </mesh>
                <mesh position={[0, 0.68, -0.18]} castShadow>
                  <boxGeometry args={[0.42, 0.44, 0.05]} />
                  <meshStandardMaterial map={woodPBR.map} roughness={0.45} />
                </mesh>
              </group>
            ))
          )}
        </MovableWrapper>
      )}

      {/* ==================== 4. CAMA QUEEN CASAL ==================== */}
      <MovableWrapper
        spec={getSpec('master-bed')}
        isSelected={selectedMovableId === 'master-bed'}
        isDragging={draggingId === 'master-bed'}
        moveMode={moveMode}
        collided={draggingId === 'master-bed' && collided}
        x={movables['master-bed'].x}
        z={movables['master-bed'].z}
        rot={movables['master-bed'].rot}
        onStartDrag={handleStartDrag}
      >
        {/* Upholstered Bed Base */}
        <mesh position={[0, 0.2, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.64, 0.34, 2.02]} />
          <meshPhysicalMaterial color="#ded8ce" normalMap={fabricNormal} roughness={0.88} sheen={0.5} />
        </mesh>
        {/* Mattress & Crisp White Duvet */}
        <mesh position={[0, 0.46, 0.03]} castShadow receiveShadow>
          <boxGeometry args={[1.58, 0.24, 1.94]} />
          <meshPhysicalMaterial color="#f6f5f2" normalMap={fabricNormal} roughness={0.86} sheen={0.65} />
        </mesh>
        {/* Sage / Accent Folded Blanket Throw */}
        <mesh position={[0, 0.5, -0.54]} castShadow receiveShadow>
          <boxGeometry args={[1.62, 0.2, 0.72]} />
          <meshPhysicalMaterial color={cabinetColor} normalMap={fabricNormal} roughness={0.84} sheen={0.75} />
        </mesh>
        {/* Upholstered Tufted Headboard */}
        <mesh position={[0, 0.62, 0.98]} castShadow receiveShadow>
          <boxGeometry args={[1.74, 1.05, 0.1]} />
          <meshPhysicalMaterial color={sofaColor} normalMap={fabricNormal} roughness={0.84} sheen={0.7} />
        </mesh>
        {/* Pillows */}
        {[-0.38, 0.38].map((px, i) => (
          <mesh key={`mpillow-${i}`} position={[px, 0.65, 0.72]} rotation={[0.25, 0, 0]} castShadow>
            <boxGeometry args={[0.62, 0.16, 0.38]} />
            <meshPhysicalMaterial color="#ffffff" normalMap={fabricNormal} roughness={0.85} sheen={0.6} />
          </mesh>
        ))}
      </MovableWrapper>

      {/* ==================== 5. GUARDA-ROUPA CASAL ==================== */}
      <MovableWrapper
        spec={getSpec('master-wardrobe')}
        isSelected={selectedMovableId === 'master-wardrobe'}
        isDragging={draggingId === 'master-wardrobe'}
        moveMode={moveMode}
        collided={draggingId === 'master-wardrobe' && collided}
        x={movables['master-wardrobe'].x}
        z={movables['master-wardrobe'].z}
        rot={movables['master-wardrobe'].rot}
        onStartDrag={handleStartDrag}
      >
        <mesh position={[0, 1.15, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.56, 2.3, 2.02]} />
          <meshPhysicalMaterial
            color="#f0ede6"
            roughness={0.34}
            clearcoat={0.28}
            clearcoatRoughness={0.25}
          />
        </mesh>
        {/* Brass vertical door handles */}
        {[-0.32, 0.32].map((hz, i) => (
          <mesh key={`w-handle-${i}`} position={[0.29, 1.12, hz]}>
            <boxGeometry args={[0.02, 0.56, 0.02]} />
            <meshStandardMaterial color="#c9a66b" metalness={0.88} roughness={0.22} />
          </mesh>
        ))}
      </MovableWrapper>

      {/* ==================== 6. QUARTO DO ADAM (BELICHE + ESCADA OU CAMAS EM L) ==================== */}
      {kidsLayout !== 'vazio' && (
        <>
          <MovableWrapper
            spec={getSpec('kids-bed')}
            isSelected={selectedMovableId === 'kids-bed'}
            isDragging={draggingId === 'kids-bed'}
            moveMode={moveMode}
            collided={draggingId === 'kids-bed' && collided}
            x={movables['kids-bed'].x}
            z={movables['kids-bed'].z}
            rot={movables['kids-bed'].rot}
            onStartDrag={handleStartDrag}
          >
            {/* Lower Bed */}
            <mesh position={[0, 0.2, 0]} castShadow receiveShadow>
              <boxGeometry args={[1.94, 0.32, 0.92]} />
              <meshStandardMaterial map={woodPBR.map} roughness={0.45} />
            </mesh>
            <mesh position={[0, 0.42, 0]} castShadow receiveShadow>
              <boxGeometry args={[1.88, 0.16, 0.86]} />
              <meshPhysicalMaterial color="#eef2f6" normalMap={fabricNormal} roughness={0.86} sheen={0.6} />
            </mesh>
            <mesh position={[0.46, 0.44, 0]} castShadow>
              <boxGeometry args={[0.92, 0.17, 0.88]} />
              <meshPhysicalMaterial color="#587b9c" normalMap={fabricNormal} roughness={0.84} sheen={0.65} />
            </mesh>

            {kidsLayout === 'beliche-escrivaninha' && (
              <>
                {/* Upper Bunk Posts */}
                {[
                  [-0.94, -0.43],
                  [0.94, -0.43],
                  [-0.94, 0.43],
                  [0.94, 0.43],
                ].map(([px, pz], i) => (
                  <mesh key={`bpost-${i}`} position={[px, 0.88, pz]} castShadow>
                    <boxGeometry args={[0.06, 1.74, 0.06]} />
                    <meshStandardMaterial map={woodPBR.map} roughness={0.45} />
                  </mesh>
                ))}
                {/* Upper Bunk Deck + Mattress */}
                <mesh position={[0, 1.38, 0]} castShadow receiveShadow>
                  <boxGeometry args={[1.94, 0.12, 0.92]} />
                  <meshStandardMaterial map={woodPBR.map} roughness={0.45} />
                </mesh>
                <mesh position={[0, 1.5, 0]} castShadow receiveShadow>
                  <boxGeometry args={[1.86, 0.15, 0.85]} />
                  <meshPhysicalMaterial color="#f5f6f8" normalMap={fabricNormal} roughness={0.85} />
                </mesh>
                {/* Safety Guardrail */}
                <mesh position={[0.1, 1.68, 0.44]} castShadow>
                  <boxGeometry args={[1.45, 0.24, 0.04]} />
                  <meshStandardMaterial color={cabinetColor} roughness={0.38} />
                </mesh>
                {/* Drawer-Staircase on right side */}
                {[0, 1, 2, 3].map((step) => (
                  <mesh
                    key={`stair-${step}`}
                    position={[-0.78, 0.18 + step * 0.32, 0.48 - step * 0.12]}
                    castShadow
                  >
                    <boxGeometry args={[0.38, 0.28, 0.26]} />
                    <meshPhysicalMaterial color={cabinetColor} roughness={0.36} clearcoat={0.2} />
                  </mesh>
                ))}
              </>
            )}
          </MovableWrapper>

          {/* 7. Escrivaninha / Armário do Adam */}
          <MovableWrapper
            spec={getSpec('kids-desk')}
            isSelected={selectedMovableId === 'kids-desk'}
            isDragging={draggingId === 'kids-desk'}
            moveMode={moveMode}
            collided={draggingId === 'kids-desk' && collided}
            x={movables['kids-desk'].x}
            z={movables['kids-desk'].z}
            rot={movables['kids-desk'].rot}
            onStartDrag={handleStartDrag}
          >
            <mesh position={[0, 0.74, 0]} castShadow receiveShadow>
              <boxGeometry args={[1.14, 0.04, 0.5]} />
              <meshStandardMaterial map={woodPBR.map} roughness={0.42} />
            </mesh>
            <mesh position={[-0.46, 0.37, 0]} castShadow>
              <boxGeometry args={[0.18, 0.72, 0.46]} />
              <meshPhysicalMaterial color={cabinetColor} roughness={0.36} clearcoat={0.2} />
            </mesh>
            <mesh position={[0.52, 0.37, 0]} castShadow>
              <boxGeometry args={[0.04, 0.72, 0.46]} />
              <meshStandardMaterial map={woodPBR.map} roughness={0.45} />
            </mesh>
            {/* Study chair */}
            <mesh position={[0.05, 0.42, 0.44]} castShadow>
              <boxGeometry args={[0.38, 0.05, 0.38]} />
              <meshStandardMaterial color="#465869" roughness={0.6} />
            </mesh>
          </MovableWrapper>
        </>
      )}

      {/* ==================== 8. POLTRONA & MESA VARANDA ==================== */}
      <MovableWrapper
        spec={getSpec('balcony-chair')}
        isSelected={selectedMovableId === 'balcony-chair'}
        isDragging={draggingId === 'balcony-chair'}
        moveMode={moveMode}
        collided={draggingId === 'balcony-chair' && collided}
        x={movables['balcony-chair'].x}
        z={movables['balcony-chair'].z}
        rot={movables['balcony-chair'].rot}
        onStartDrag={handleStartDrag}
      >
        <mesh position={[0, 0.24, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.68, 0.36, 0.66]} />
          <meshPhysicalMaterial color={sofaColor} normalMap={fabricNormal} roughness={0.86} sheen={0.6} />
        </mesh>
        <mesh position={[0, 0.56, -0.26]} castShadow>
          <boxGeometry args={[0.68, 0.42, 0.14]} />
          <meshPhysicalMaterial color={sofaColor} normalMap={fabricNormal} roughness={0.86} sheen={0.6} />
        </mesh>
      </MovableWrapper>

      {/* ==================== OPTIONAL ARCHITECTURAL PLANTS ==================== */}
      {toggles.plants && (
        <group>
          {[
            [0.92, -2.55, 1.05],
            [2.48, -2.58, 0.82],
            [3.95, 2.42, 0.95],
          ].map(([px, pz, scale], i) => (
            <group key={`plant-${i}`} position={[px, 0, pz]} scale={scale}>
              <mesh position={[0, 0.19, 0]} castShadow>
                <cylinderGeometry args={[0.16, 0.12, 0.38, 16]} />
                <meshStandardMaterial color="#d8cfc3" roughness={0.78} />
              </mesh>
              <mesh position={[0, 0.58, 0]} castShadow>
                <dodecahedronGeometry args={[0.26, 1]} />
                <meshStandardMaterial color="#46684c" roughness={0.72} />
              </mesh>
              <mesh position={[0.1, 0.82, -0.05]} castShadow>
                <dodecahedronGeometry args={[0.18, 1]} />
                <meshStandardMaterial color="#587d5c" roughness={0.7} />
              </mesh>
            </group>
          ))}
        </group>
      )}

      {/* ==================== LIVE 3D METRIC CLEARANCE LINES (cm) ==================== */}
      {moveMode && activeSpec && activeTransform && computedClearances && (
        <ClearanceOverlay
          x={activeTransform.x}
          z={activeTransform.z}
          hx={getOrientedHalfExtents(activeSpec.width, activeSpec.depth, activeTransform.rot)[0]}
          hz={getOrientedHalfExtents(activeSpec.width, activeSpec.depth, activeTransform.rot)[1]}
          clearances={computedClearances}
          collided={collided}
        />
      )}
    </group>
  );
};
