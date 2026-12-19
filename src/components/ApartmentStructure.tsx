import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { FLOOR_MATERIALS, ROOM_LABELS } from '../data/catalog';
import { useStudioStore } from '../store/useStudioStore';
import { getFloorPBR, getPlasterNormalMap, getWoodPBR } from '../utils/pbrTextures';

interface FloorSlabProps {
  pos: [number, number, number];
  size: [number, number];
  floorId: string;
}

const FloorSlab: React.FC<FloorSlabProps> = ({ pos, size, floorId }) => {
  const pbr = useMemo(() => getFloorPBR(floorId), [floorId]);
  const spec = useMemo(
    () => FLOOR_MATERIALS.find((f) => f.id === floorId) ?? FLOOR_MATERIALS[0],
    [floorId]
  );

  return (
    <mesh position={pos} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={size} />
      <meshPhysicalMaterial
        map={pbr.map}
        normalMap={pbr.normalMap}
        normalScale={new THREE.Vector2(spec.normalStrength, spec.normalStrength)}
        roughnessMap={pbr.roughnessMap}
        roughness={spec.roughness}
        metalness={0.02}
        clearcoat={spec.clearcoat}
        clearcoatRoughness={spec.clearcoatRoughness}
      />
    </mesh>
  );
};

interface WallSegmentProps {
  x: number;
  z: number;
  w: number;
  d: number;
  height: number;
  color: string;
  normalMap: THREE.DataTexture;
  baseboard?: boolean;
}

const WallSegment: React.FC<WallSegmentProps> = ({
  x,
  z,
  w,
  d,
  height,
  color,
  normalMap,
  baseboard = true,
}) => {
  const h = Math.max(0.15, height);
  return (
    <group position={[x, 0, z]}>
      {/* Main plaster drywall */}
      <mesh position={[0, h * 0.5, 0]} castShadow receiveShadow>
        <boxGeometry args={[w, h, d]} />
        <meshStandardMaterial
          color={color}
          normalMap={normalMap}
          normalScale={new THREE.Vector2(0.16, 0.16)}
          roughness={0.86}
          metalness={0.0}
        />
      </mesh>
      {/* Crisp architectural cutaway cap */}
      <mesh position={[0, h + 0.008, 0]} receiveShadow>
        <boxGeometry args={[w + 0.004, 0.016, d + 0.004]} />
        <meshStandardMaterial color="#e8e6e1" roughness={0.7} />
      </mesh>
      {/* White baseboard (rodapé 8cm) */}
      {baseboard && h > 0.25 && (
        <mesh position={[0, 0.04, 0]} receiveShadow>
          <boxGeometry args={[w + 0.014, 0.08, d + 0.014]} />
          <meshStandardMaterial color="#f5f4f0" roughness={0.4} />
        </mesh>
      )}
    </group>
  );
};

export const ApartmentStructure: React.FC = () => {
  const wallHeight = useStudioStore((s) => s.wallHeight);
  const walls = useStudioStore((s) => s.walls);
  const floors = useStudioStore((s) => s.floors);
  const cabinetColor = useStudioStore((s) => s.cabinetColor);
  const toggles = useStudioStore((s) => s.toggles);

  const plasterNormal = useMemo(() => getPlasterNormalMap(), []);
  const woodPBR = useMemo(() => getWoodPBR(), []);
  const azulejinhoPBR = useMemo(() => getFloorPBR('azulejinho-servico'), []);
  const calacattaPBR = useMemo(() => getFloorPBR('porcelanato-calacatta'), []);

  // Animated pivot for the Kitchen <-> Balcony hinged glass door
  const kitchenDoorPivotRef = useRef<THREE.Group | null>(null);

  useFrame((_, delta) => {
    if (kitchenDoorPivotRef.current) {
      const targetAngle = toggles.kitchenDoorOpen ? -Math.PI * 0.48 : 0;
      kitchenDoorPivotRef.current.rotation.y = THREE.MathUtils.lerp(
        kitchenDoorPivotRef.current.rotation.y,
        targetAngle,
        Math.min(1, delta * 7)
      );
    }
  });

  const H = wallHeight;
  const doorH = Math.min(2.12, H);
  const glassH = Math.min(2.15, H);
  const railH = Math.min(1.05, H);

  // HDR emissive color for Selective Bloom
  const ledColor = useMemo(() => new THREE.Color(2.7, 2.05, 1.28), []);

  return (
    <group>
      {/* Architectural dark slate pedestal plinth */}
      <mesh position={[-0.05, -0.09, -0.05]} receiveShadow>
        <boxGeometry args={[9.4, 0.16, 6.2]} />
        <meshStandardMaterial color="#181b22" roughness={0.78} metalness={0.12} />
      </mesh>
      {/* Concrete structural sub-slab */}
      <mesh position={[-0.05, -0.015, -0.05]} receiveShadow>
        <boxGeometry args={[9.06, 0.03, 5.86]} />
        <meshStandardMaterial color="#2a2e38" roughness={0.85} />
      </mesh>

      {/* ==================== FLOOR SLABS (EXACT 45 m² FINAL 12) ==================== */}
      {/* Quarto Casal: X [-4.5, -1.4], Z [0.0, 2.8] */}
      <FloorSlab pos={[-2.95, 0.004, 1.4]} size={[3.1, 2.8]} floorId={floors.master} />

      {/* Banheiro: X [-1.4, 0.8], Z [0.7, 2.8] */}
      <FloorSlab pos={[-0.3, 0.005, 1.75]} size={[2.2, 2.1]} floorId={floors.bath} />

      {/* Hall de Circulação: X [-1.4, 0.8], Z [-0.35, 0.7] */}
      <FloorSlab pos={[-0.3, 0.004, 0.175]} size={[2.2, 1.05]} floorId={floors.living} />

      {/* Quarto Filho (Adam): X [-2.4, 0.6], Z [-2.9, -0.35] */}
      <FloorSlab pos={[-0.9, 0.004, -1.625]} size={[3.0, 2.55]} floorId={floors.kids} />

      {/* Sala & Jantar (Norte + Sul): X [0.6, 2.8] Z [-1.6, 0.8] + X [0.8, 4.4] Z [0.8, 2.8] */}
      <FloorSlab pos={[1.7, 0.004, -0.4]} size={[2.2, 2.4]} floorId={floors.living} />
      <FloorSlab pos={[2.6, 0.004, 1.8]} size={[3.6, 2.0]} floorId={floors.living} />

      {/* Cozinha: X [2.8, 4.4], Z [-1.6, 0.8] (ends cleanly at Z = -1.6!) */}
      <FloorSlab pos={[3.6, 0.005, -0.4]} size={[1.6, 2.4]} floorId={floors.kitchen} />

      {/* Varanda (Living side): X [0.6, 2.8], Z [-2.9, -1.6] */}
      <FloorSlab pos={[1.7, 0.003, -2.25]} size={[2.2, 1.3]} floorId={floors.balcony} />

      {/* Área de Serviço (Right end of balcony with signature azulejinhos quadradinhos): X [2.8, 4.4], Z [-2.9, -1.6] */}
      <FloorSlab pos={[3.6, 0.003, -2.25]} size={[1.6, 1.3]} floorId="azulejinho-servico" />

      {/* ==================== EXTERIOR & INTERIOR WALLS ==================== */}
      {/* West wall Master (X = -4.5, Z [0.0, 2.8]) */}
      <WallSegment x={-4.5} z={1.4} w={0.14} d={2.94} height={H} color={walls.master} normalMap={plasterNormal} />

      {/* North wall Master (Z = 0.0, X [-4.5, -2.4]) */}
      <WallSegment x={-3.45} z={0.0} w={2.24} d={0.14} height={H} color={walls.master} normalMap={plasterNormal} />

      {/* West wall Kids (X = -2.4, Z [-2.9, 0.0]) */}
      <WallSegment x={-2.4} z={-1.45} w={0.14} d={3.04} height={H} color={walls.kids} normalMap={plasterNormal} />

      {/* North wall Kids (Z = -2.9, X [-2.4, 0.6]) with window cutout */}
      <WallSegment x={-1.95} z={-2.9} w={0.95} d={0.14} height={H} color={walls.kids} normalMap={plasterNormal} />
      <WallSegment x={0.15} z={-2.9} w={0.95} d={0.14} height={H} color={walls.kids} normalMap={plasterNormal} />
      <WallSegment x={-0.9} z={-2.9} w={1.16} d={0.14} height={Math.min(0.95, H)} color={walls.kids} normalMap={plasterNormal} />
      {/* Kids window glass */}
      {H > 1.0 && (
        <mesh position={[-0.9, Math.min(1.55, H - 0.1), -2.9]}>
          <boxGeometry args={[1.14, Math.min(1.15, H - 0.96), 0.03]} />
          <meshPhysicalMaterial
            color="#d8ecff"
            transmission={0.86}
            opacity={1}
            transparent
            roughness={0.06}
            ior={1.5}
            thickness={0.04}
          />
        </mesh>
      )}

      {/* South wall full span (Z = 2.8, X [-4.5, 4.4]) split by room color + Master window + Entry door */}
      {/* Master south wall with window */}
      <WallSegment x={-4.05} z={2.8} w={0.95} d={0.14} height={H} color={walls.master} normalMap={plasterNormal} />
      <WallSegment x={-1.9} z={2.8} w={1.05} d={0.14} height={H} color={walls.master} normalMap={plasterNormal} />
      <WallSegment x={-2.98} z={2.8} w={1.2} d={0.14} height={Math.min(0.95, H)} color={walls.master} normalMap={plasterNormal} />
      {H > 1.0 && (
        <mesh position={[-2.98, Math.min(1.55, H - 0.1), 2.8]}>
          <boxGeometry args={[1.18, Math.min(1.15, H - 0.96), 0.03]} />
          <meshPhysicalMaterial
            color="#d8ecff"
            transmission={0.86}
            transparent
            roughness={0.06}
            ior={1.5}
            thickness={0.04}
          />
        </mesh>
      )}

      {/* Bath south wall */}
      <WallSegment x={-0.3} z={2.8} w={2.2} d={0.14} height={H} color={walls.bath} normalMap={plasterNormal} />

      {/* Living south wall with Main Entry Door gap at X [1.0, 1.86] */}
      <WallSegment x={0.9} z={2.8} w={0.22} d={0.14} height={H} color={walls.living} normalMap={plasterNormal} />
      <WallSegment x={3.14} z={2.8} w={2.62} d={0.14} height={H} color={walls.living} normalMap={plasterNormal} />
      {/* Main Entry Wood Door */}
      <group position={[1.43, doorH * 0.5, 2.79]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[0.84, doorH, 0.05]} />
          <meshStandardMaterial map={woodPBR.map} normalMap={woodPBR.normalMap} roughness={0.48} />
        </mesh>
        {/* Brushed stainless handle */}
        <mesh position={[0.32, -0.05, -0.05]}>
          <boxGeometry args={[0.11, 0.025, 0.05]} />
          <meshStandardMaterial color="#d4d7dc" metalness={0.85} roughness={0.22} />
        </mesh>
      </group>

      {/* East wall (X = 4.4, Z [-2.9, 2.8]) split into Service/Balcony, Kitchen, Living */}
      <WallSegment x={4.4} z={1.8} w={0.14} d={2.12} height={H} color={walls.living} normalMap={plasterNormal} />
      <WallSegment x={4.4} z={-0.4} w={0.14} d={2.42} height={H} color={walls.kitchen} normalMap={plasterNormal} />
      <WallSegment x={4.4} z={-2.25} w={0.14} d={1.42} height={H} color="#eceeed" normalMap={plasterNormal} baseboard={false} />

      {/* Signature Azulejinho Quadradinho wet wall tile cladding in Área de Serviço */}
      {H > 0.35 && (
        <mesh position={[4.32, Math.min(H, 2.25) * 0.5, -2.25]} rotation={[0, -Math.PI / 2, 0]} receiveShadow>
          <planeGeometry args={[1.28, Math.min(H, 2.25)]} />
          <meshPhysicalMaterial
            map={azulejinhoPBR.map}
            normalMap={azulejinhoPBR.normalMap}
            roughness={0.22}
            clearcoat={0.6}
            clearcoatRoughness={0.15}
          />
        </mesh>
      )}

      {/* ==================== INTERNAL DRYWALL PARTITIONS ==================== */}
      {/* Master <-> Bath (X = -1.4, Z [0.7, 2.8]) */}
      <WallSegment x={-1.4} z={1.75} w={0.11} d={2.15} height={H} color={walls.master} normalMap={plasterNormal} />

      {/* Bath <-> Living (X = 0.8, Z [0.7, 2.8]) */}
      <WallSegment x={0.8} z={1.75} w={0.11} d={2.15} height={H} color={walls.living} normalMap={plasterNormal} />

      {/* Bath <-> Hall (Z = 0.7, doorway X [-1.25, -0.52]) */}
      <WallSegment x={0.14} z={0.7} w={1.34} d={0.11} height={H} color={walls.bath} normalMap={plasterNormal} />

      {/* Kids <-> Hall (Z = -0.35, doorway X [-0.65, 0.08]) */}
      <WallSegment x={-1.52} z={-0.35} w={1.76} d={0.11} height={H} color={walls.kids} normalMap={plasterNormal} />
      <WallSegment x={0.34} z={-0.35} w={0.54} d={0.11} height={H} color={walls.kids} normalMap={plasterNormal} />

      {/* Kids <-> Living/Balcony (X = 0.6, Z [-2.9, -0.35]) */}
      <WallSegment x={0.6} z={-1.625} w={0.12} d={2.58} height={H} color={walls.living} normalMap={plasterNormal} />

      {/* ==================== VARANDA & COZINHA GLASS BOUNDARY (Z = -1.6) ==================== */}
      {/* Living Room Sliding Glass Wall (X [0.6, 2.84], Z = -1.6) */}
      <group position={[1.72, 0, -1.6]}>
        {/* Dark anodized aluminum outer frame */}
        <mesh position={[0, 0.025, 0]}>
          <boxGeometry args={[2.22, 0.05, 0.08]} />
          <meshStandardMaterial color="#272a30" metalness={0.72} roughness={0.32} />
        </mesh>
        {H > 0.3 && (
          <>
            <mesh position={[-1.09, glassH * 0.5, 0]}>
              <boxGeometry args={[0.045, glassH, 0.075]} />
              <meshStandardMaterial color="#272a30" metalness={0.72} roughness={0.32} />
            </mesh>
            <mesh position={[0, glassH * 0.5, 0]}>
              <boxGeometry args={[0.038, glassH, 0.065]} />
              <meshStandardMaterial color="#272a30" metalness={0.72} roughness={0.32} />
            </mesh>
            <mesh position={[1.09, glassH * 0.5, 0]}>
              <boxGeometry args={[0.045, glassH, 0.075]} />
              <meshStandardMaterial color="#272a30" metalness={0.72} roughness={0.32} />
            </mesh>
            <mesh position={[0, glassH, 0]}>
              <boxGeometry args={[2.22, 0.05, 0.08]} />
              <meshStandardMaterial color="#272a30" metalness={0.72} roughness={0.32} />
            </mesh>
            {/* Physical Glass Panes */}
            <mesh position={[-0.54, glassH * 0.5, -0.01]}>
              <boxGeometry args={[1.05, glassH - 0.06, 0.016]} />
              <meshPhysicalMaterial
                color="#e4f3ff"
                transmission={0.88}
                transparent
                roughness={0.05}
                ior={1.5}
                thickness={0.03}
              />
            </mesh>
            <mesh position={[0.54, glassH * 0.5, 0.012]}>
              <boxGeometry args={[1.05, glassH - 0.06, 0.016]} />
              <meshPhysicalMaterial
                color="#e4f3ff"
                transmission={0.88}
                transparent
                roughness={0.05}
                ior={1.5}
                thickness={0.03}
              />
            </mesh>
          </>
        )}
      </group>

      {/* Kitchen <-> Balcony Hinged Glass Door (X [2.85, 3.69], Z = -1.6) — Pivots smoothly! */}
      <group ref={kitchenDoorPivotRef} position={[2.86, 0, -1.6]}>
        {H > 0.3 && (
          <group position={[0.41, 0, 0]}>
            {/* Aluminum perimeter */}
            <mesh position={[0, 0.03, 0]}>
              <boxGeometry args={[0.82, 0.06, 0.05]} />
              <meshStandardMaterial color="#2c3037" metalness={0.75} roughness={0.3} />
            </mesh>
            <mesh position={[0, glassH, 0]}>
              <boxGeometry args={[0.82, 0.05, 0.05]} />
              <meshStandardMaterial color="#2c3037" metalness={0.75} roughness={0.3} />
            </mesh>
            <mesh position={[-0.39, glassH * 0.5, 0]}>
              <boxGeometry args={[0.045, glassH, 0.05]} />
              <meshStandardMaterial color="#2c3037" metalness={0.75} roughness={0.3} />
            </mesh>
            <mesh position={[0.39, glassH * 0.5, 0]}>
              <boxGeometry args={[0.045, glassH, 0.05]} />
              <meshStandardMaterial color="#2c3037" metalness={0.75} roughness={0.3} />
            </mesh>
            {/* Glass leaf */}
            <mesh position={[0, glassH * 0.5, 0]}>
              <boxGeometry args={[0.74, glassH - 0.08, 0.015]} />
              <meshPhysicalMaterial
                color="#dff0ff"
                transmission={0.86}
                transparent
                roughness={0.06}
                ior={1.5}
                thickness={0.03}
              />
            </mesh>
            {/* Stainless pull handle */}
            <mesh position={[0.31, Math.min(1.02, glassH * 0.5), 0.04]}>
              <boxGeometry args={[0.025, 0.24, 0.04]} />
              <meshStandardMaterial color="#e0e3e8" metalness={0.9} roughness={0.18} />
            </mesh>
          </group>
        )}
      </group>

      {/* Small structural nib wall next to Kitchen door (X [3.69, 4.4], Z = -1.6) */}
      <WallSegment x={4.04} z={-1.6} w={0.72} d={0.12} height={H} color={walls.kitchen} normalMap={plasterNormal} />

      {/* ==================== BALCONY GUARDRAIL & ENVIDRAÇAMENTO (Z = -2.9) ==================== */}
      <group position={[2.5, 0, -2.89]}>
        {/* Bottom parapet curb */}
        <mesh position={[0, 0.12, 0]} castShadow receiveShadow>
          <boxGeometry args={[3.8, 0.24, 0.12]} />
          <meshStandardMaterial color="#d9d7d1" roughness={0.75} />
        </mesh>
        {/* Top aluminum handrail */}
        <mesh position={[0, railH, 0]}>
          <boxGeometry args={[3.8, 0.045, 0.06]} />
          <meshStandardMaterial color="#262930" metalness={0.75} roughness={0.28} />
        </mesh>
        {/* Glass balustrade */}
        <mesh position={[0, (railH + 0.24) * 0.5, 0]}>
          <boxGeometry args={[3.76, Math.max(0.1, railH - 0.24), 0.018]} />
          <meshPhysicalMaterial
            color="#d8ecff"
            transmission={0.85}
            transparent
            roughness={0.05}
            ior={1.5}
            thickness={0.03}
          />
        </mesh>
        {/* Optional Full Balcony Glazing (Envidraçamento de Sacada) */}
        {toggles.balconyGlass && H > 1.2 && (
          <mesh position={[0, (H + railH) * 0.5, 0]}>
            <boxGeometry args={[3.76, Math.max(0.1, H - railH - 0.04), 0.015]} />
            <meshPhysicalMaterial
              color="#e4f2ff"
              transmission={0.9}
              transparent
              roughness={0.04}
              ior={1.5}
              thickness={0.02}
            />
          </mesh>
        )}
      </group>

      {/* ==================== BOISERIE MOLDINGS (LIVING & MASTER) ==================== */}
      {toggles.boiserie && H > 1.4 && (
        <group>
          {/* Living Dining Accent Wall Boiserie (East wall X = 4.32, Z [0.95, 2.65]) */}
          {[1.32, 2.22].map((zPos, i) => (
            <group key={`boiserie-living-${i}`} position={[4.315, 1.32, zPos]}>
              <mesh>
                <boxGeometry args={[0.025, 1.25, 0.72]} />
                <meshStandardMaterial color={walls.living} roughness={0.7} />
              </mesh>
              <mesh position={[-0.008, 0.62, 0]}>
                <boxGeometry args={[0.02, 0.035, 0.75]} />
                <meshStandardMaterial color="#f8f7f3" roughness={0.45} />
              </mesh>
              <mesh position={[-0.008, -0.62, 0]}>
                <boxGeometry args={[0.02, 0.035, 0.75]} />
                <meshStandardMaterial color="#f8f7f3" roughness={0.45} />
              </mesh>
            </group>
          ))}
          {/* Master Headboard Boiserie (South wall Z = 2.71, X [-3.9, -2.0]) */}
          {[-3.6, -2.95, -2.3].map((xPos, i) => (
            <group key={`boiserie-master-${i}`} position={[xPos, 1.48, 2.715]}>
              <mesh position={[0, 0.45, 0]}>
                <boxGeometry args={[0.56, 0.03, 0.025]} />
                <meshStandardMaterial color="#f8f7f3" roughness={0.45} />
              </mesh>
              <mesh position={[0, -0.45, 0]}>
                <boxGeometry args={[0.56, 0.03, 0.025]} />
                <meshStandardMaterial color="#f8f7f3" roughness={0.45} />
              </mesh>
            </group>
          ))}
        </group>
      )}

      {/* ==================== TV RIPADO PANEL & HDR LED STRIP (LIVING) ==================== */}
      {toggles.furniture && H > 1.1 && (
        <group position={[0.72, 0, -0.42]}>
          {/* Floating Shaker TV Credenza */}
          <mesh position={[0.16, 0.34, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.34, 0.32, 1.85]} />
            <meshPhysicalMaterial
              color={cabinetColor}
              roughness={0.35}
              clearcoat={0.22}
              clearcoatRoughness={0.3}
            />
          </mesh>
          {/* Oak Ripado Slats */}
          {Array.from({ length: 14 }).map((_, idx) => (
            <mesh
              key={`slat-${idx}`}
              position={[0.02, Math.min(H - 0.15, 1.32), -0.82 + idx * 0.125]}
              castShadow
              receiveShadow
            >
              <boxGeometry args={[0.035, Math.min(H - 0.65, 1.55), 0.06]} />
              <meshStandardMaterial map={woodPBR.map} normalMap={woodPBR.normalMap} roughness={0.5} />
            </mesh>
          ))}
          {/* 55" OLED Flat TV */}
          <mesh position={[0.075, 1.24, 0]} castShadow>
            <boxGeometry args={[0.035, 0.72, 1.26]} />
            <meshPhysicalMaterial
              color="#0c0f14"
              roughness={0.08}
              metalness={0.2}
              clearcoat={0.9}
              clearcoatRoughness={0.06}
            />
          </mesh>
          {/* HDR Glowing LED 3000K Strip (triggers Selective Bloom!) */}
          {toggles.led && (
            <>
              <mesh position={[0.02, 0.51, 0]}>
                <boxGeometry args={[0.02, 0.018, 1.82]} />
                <meshBasicMaterial color={ledColor} toneMapped={false} />
              </mesh>
              <mesh position={[0.03, Math.min(H - 0.12, 2.08), 0]}>
                <boxGeometry args={[0.02, 0.018, 1.82]} />
                <meshBasicMaterial color={ledColor} toneMapped={false} />
              </mesh>
            </>
          )}
        </group>
      )}

      {/* ==================== KITCHEN BUILT-IN MILLWORK & APPLIANCES ==================== */}
      {toggles.furniture && (
        <group>
          {/* Main Kitchen Base Cabinets along East Wall (X = 4.02, Z [-1.42, 0.68]) */}
          <mesh position={[4.02, 0.43, -0.37]} castShadow receiveShadow>
            <boxGeometry args={[0.58, 0.86, 2.08]} />
            <meshPhysicalMaterial
              color={cabinetColor}
              roughness={0.34}
              clearcoat={0.28}
              clearcoatRoughness={0.25}
            />
          </mesh>
          {/* Quartz Stone Countertop */}
          <mesh position={[4.02, 0.88, -0.37]} castShadow receiveShadow>
            <boxGeometry args={[0.62, 0.045, 2.12]} />
            <meshPhysicalMaterial
              map={calacattaPBR.map}
              roughness={0.14}
              clearcoat={0.85}
              clearcoatRoughness={0.08}
            />
          </mesh>
          {/* Stainless Undermount Sink */}
          <mesh position={[4.0, 0.895, -0.82]}>
            <boxGeometry args={[0.42, 0.025, 0.56]} />
            <meshStandardMaterial color="#cfd5dc" metalness={0.88} roughness={0.22} />
          </mesh>
          {/* 4-Burner Glass Cooktop */}
          <mesh position={[4.0, 0.908, 0.16]}>
            <boxGeometry args={[0.46, 0.018, 0.58]} />
            <meshPhysicalMaterial color="#121418" roughness={0.08} clearcoat={0.95} />
          </mesh>
          {/* Upper Cabinets + Under-Cabinet HDR LED */}
          {H > 1.7 && (
            <>
              <mesh position={[4.12, Math.min(H - 0.32, 1.86), -0.37]} castShadow receiveShadow>
                <boxGeometry args={[0.36, 0.62, 2.06]} />
                <meshPhysicalMaterial
                  color={cabinetColor}
                  roughness={0.34}
                  clearcoat={0.25}
                  clearcoatRoughness={0.28}
                />
              </mesh>
              {toggles.led && (
                <mesh position={[4.02, Math.min(H - 0.64, 1.54), -0.37]}>
                  <boxGeometry args={[0.02, 0.016, 2.0]} />
                  <meshBasicMaterial color={ledColor} toneMapped={false} />
                </mesh>
              )}
            </>
          )}
          {/* Brushed Inox Refrigerator (X = 3.22, Z = 0.42) */}
          <mesh position={[3.22, 0.92, 0.42]} castShadow receiveShadow>
            <boxGeometry args={[0.68, 1.84, 0.68]} />
            <meshStandardMaterial color="#b9c0c8" metalness={0.68} roughness={0.28} />
          </mesh>

          {/* Área de Serviço: Tanque + Lava e Seca (X = 3.98, Z = -2.25) */}
          <mesh position={[3.98, 0.44, -2.42]} castShadow receiveShadow>
            <boxGeometry args={[0.62, 0.86, 0.62]} />
            <meshStandardMaterial color="#eef0f2" roughness={0.32} metalness={0.12} />
          </mesh>
          {/* Washer porthole glass */}
          <mesh position={[3.66, 0.48, -2.42]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.19, 0.19, 0.03, 24]} />
            <meshStandardMaterial color="#1d222b" metalness={0.5} roughness={0.2} />
          </mesh>
          {/* Laundry basin */}
          <mesh position={[3.98, 0.44, -1.88]} castShadow receiveShadow>
            <boxGeometry args={[0.56, 0.86, 0.42]} />
            <meshStandardMaterial color="#f2f3f5" roughness={0.25} />
          </mesh>
        </group>
      )}

      {/* ==================== BATHROOM (1.40m SCULPTED MARBLE VANITY + BLINDEX) ==================== */}
      <group>
        {/* 1.40 m Sculpted Marble Vanity along South Wall (Z = 2.48, X [-0.62, 0.68]) */}
        <mesh position={[0.02, 0.52, 2.48]} castShadow receiveShadow>
          <boxGeometry args={[1.38, 0.44, 0.48]} />
          <meshPhysicalMaterial
            color={cabinetColor}
            roughness={0.35}
            clearcoat={0.22}
          />
        </mesh>
        <mesh position={[0.02, 0.81, 2.48]} castShadow receiveShadow>
          <boxGeometry args={[1.4, 0.14, 0.5]} />
          <meshPhysicalMaterial
            map={calacattaPBR.map}
            roughness={0.12}
            clearcoat={0.9}
            clearcoatRoughness={0.06}
          />
        </mesh>
        {/* Round LED Backlit Mirror */}
        {H > 1.45 && (
          <group position={[0.02, 1.46, 2.71]}>
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.38, 0.38, 0.025, 32]} />
              <meshPhysicalMaterial color="#dbe6f0" metalness={0.92} roughness={0.05} />
            </mesh>
            {toggles.led && (
              <mesh position={[0, 0, 0.015]} rotation={[0, 0, 0]}>
                <torusGeometry args={[0.395, 0.012, 12, 48]} />
                <meshBasicMaterial color={ledColor} toneMapped={false} />
              </mesh>
            )}
          </group>
        )}
        {/* Toilet */}
        <group position={[-0.98, 0, 2.38]}>
          <mesh position={[0, 0.22, 0]} castShadow>
            <cylinderGeometry args={[0.17, 0.14, 0.44, 20]} />
            <meshPhysicalMaterial color="#f7f7f5" roughness={0.14} clearcoat={0.75} />
          </mesh>
          <mesh position={[0, 0.52, 0.16]} castShadow>
            <boxGeometry args={[0.36, 0.36, 0.16]} />
            <meshPhysicalMaterial color="#f7f7f5" roughness={0.14} clearcoat={0.75} />
          </mesh>
        </group>
        {/* Shower Glass Enclosure (Box Blindex) */}
        {H > 0.6 && (
          <mesh position={[-0.3, Math.min(H - 0.1, 1.98) * 0.5, 1.42]}>
            <boxGeometry args={[2.08, Math.min(H - 0.1, 1.98), 0.018]} />
            <meshPhysicalMaterial
              color="#dff1ff"
              transmission={0.88}
              transparent
              roughness={0.04}
              ior={1.5}
              thickness={0.02}
            />
          </mesh>
        )}
      </group>

      {/* ==================== OPTIONAL FLOATING ROOM LABELS ==================== */}
      {toggles.showLabels &&
        ROOM_LABELS.map((r) => (
          <Html
            key={r.id}
            position={r.pos}
            center
            distanceFactor={11}
            zIndexRange={[10, 0]}
            style={{ pointerEvents: 'none' }}
          >
            <div className="px-2 py-0.5 rounded-full bg-zinc-950/75 backdrop-blur-md border border-white/15 text-[10px] font-medium text-zinc-100 whitespace-nowrap shadow-lg">
              <span>{r.name}</span>
              <span className="ml-1.5 text-emerald-300/90 font-mono">{r.area}</span>
            </div>
          </Html>
        ))}
    </group>
  );
};
