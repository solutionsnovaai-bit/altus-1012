import { Box2D, FLOOR_ZONES, MOVABLE_FURNITURE, WALL_COLLIDERS } from '../data/catalog';
import { MovableTransform } from '../store/useStudioStore';

export interface ClearanceResult {
  leftCm: number;
  rightCm: number;
  frontCm: number; // +Z
  backCm: number; // -Z
  leftTarget: [number, number];
  rightTarget: [number, number];
  frontTarget: [number, number];
  backTarget: [number, number];
}

export interface PhysicsResolveResult {
  x: number;
  z: number;
  collided: boolean;
  clearances: ClearanceResult;
}

export function getOrientedHalfExtents(width: number, depth: number, rot: number): [number, number] {
  const c = Math.abs(Math.cos(rot));
  const s = Math.abs(Math.sin(rot));
  const hx = (width * c + depth * s) * 0.5;
  const hz = (width * s + depth * c) * 0.5;
  return [hx, hz];
}

function boxesOverlap(a: Box2D, b: Box2D, pad = 0.01): boolean {
  return (
    a.minX < b.maxX - pad &&
    a.maxX > b.minX + pad &&
    a.minZ < b.maxZ - pad &&
    a.maxZ > b.minZ + pad
  );
}

function isPointInsideApartment(x: number, z: number): boolean {
  for (const zone of FLOOR_ZONES) {
    if (x >= zone.minX && x <= zone.maxX && z >= zone.minZ && z <= zone.maxZ) {
      return true;
    }
  }
  return false;
}

function buildOtherFurnitureColliders(
  activeId: string,
  movables: Record<string, MovableTransform>
): Box2D[] {
  const result: Box2D[] = [];
  for (const spec of MOVABLE_FURNITURE) {
    if (spec.id === activeId) continue;
    const t = movables[spec.id];
    if (!t) continue;
    const [hx, hz] = getOrientedHalfExtents(spec.width, spec.depth, t.rot);
    result.push({
      id: `furn-${spec.id}`,
      minX: t.x - hx,
      maxX: t.x + hx,
      minZ: t.z - hz,
      maxZ: t.z + hz,
    });
  }
  return result;
}

/**
 * Resolves AABB collisions against ALL perimeter walls, internal partition walls,
 * exterior void notch, and other movable furniture, plus optional 10 cm grid snap.
 */
export function resolveFurniturePosition(
  id: string,
  desiredX: number,
  desiredZ: number,
  rot: number,
  prevX: number,
  prevZ: number,
  movables: Record<string, MovableTransform>,
  snapEnabled: boolean
): PhysicsResolveResult {
  const spec = MOVABLE_FURNITURE.find((m) => m.id === id);
  if (!spec) {
    return {
      x: desiredX,
      z: desiredZ,
      collided: false,
      clearances: computeClearances(desiredX, desiredZ, 0.5, 0.5, []),
    };
  }

  const [hx, hz] = getOrientedHalfExtents(spec.width, spec.depth, rot);
  let x = desiredX;
  let z = desiredZ;

  if (snapEnabled) {
    x = Math.round(x * 10) / 10;
    z = Math.round(z * 10) / 10;
  }

  // Clamp outer bounding envelope first
  x = Math.max(-4.42 + hx, Math.min(4.32 - hx, x));
  z = Math.max(-2.82 + hz, Math.min(2.72 - hz, z));

  const otherColliders = buildOtherFurnitureColliders(id, movables);
  const allObstacles: Box2D[] = [...WALL_COLLIDERS, ...otherColliders];

  let collided = false;

  // Iterative Minimum Translation Vector (MTV) resolution
  for (let iter = 0; iter < 4; iter++) {
    const itemBox: Box2D = {
      id,
      minX: x - hx,
      maxX: x + hx,
      minZ: z - hz,
      maxZ: z + hz,
    };

    let pushed = false;
    for (const obs of allObstacles) {
      if (!boxesOverlap(itemBox, obs, 0.004)) continue;
      collided = true;
      pushed = true;

      const overlapLeft = itemBox.maxX - obs.minX;
      const overlapRight = obs.maxX - itemBox.minX;
      const overlapTop = itemBox.maxZ - obs.minZ;
      const overlapBottom = obs.maxZ - itemBox.minZ;

      const minOverlap = Math.min(overlapLeft, overlapRight, overlapTop, overlapBottom);
      const eps = 0.008;

      if (minOverlap === overlapLeft) {
        x -= overlapLeft + eps;
      } else if (minOverlap === overlapRight) {
        x += overlapRight + eps;
      } else if (minOverlap === overlapTop) {
        z -= overlapTop + eps;
      } else {
        z += overlapBottom + eps;
      }

      itemBox.minX = x - hx;
      itemBox.maxX = x + hx;
      itemBox.minZ = z - hz;
      itemBox.maxZ = z + hz;
    }

    // Prevent entering the exterior northwest notch (X < -2.32 && Z < 0.08)
    if (x - hx < -2.32 && z - hz < 0.08) {
      collided = true;
      const pushRight = -2.32 - (x - hx);
      const pushDown = 0.08 - (z - hz);
      if (pushRight < pushDown) {
        x += pushRight + 0.01;
      } else {
        z += pushDown + 0.01;
      }
    }

    if (!pushed) break;
  }

  // Final safety check: if center somehow ended outside valid floor zones, revert to previous safe pos
  if (!isPointInsideApartment(x, z)) {
    x = prevX;
    z = prevZ;
    collided = true;
  }

  const clearances = computeClearances(x, z, hx, hz, allObstacles);

  return { x, z, collided, clearances };
}

/**
 * Raycasts orthogonally along -X, +X, -Z, +Z from the furniture's edges to find exact
 * metric clearances (in cm) to the nearest wall or adjacent piece of furniture.
 */
export function computeClearances(
  x: number,
  z: number,
  hx: number,
  hz: number,
  obstacles: Box2D[]
): ClearanceResult {
  const minX = x - hx;
  const maxX = x + hx;
  const minZ = z - hz;
  const maxZ = z + hz;

  let leftDist = 4.0;
  let rightDist = 4.0;
  let backDist = 4.0;
  let frontDist = 4.0;

  for (const obs of obstacles) {
    // Horizontal band overlap for -X / +X rays
    const zOverlap = maxZ > obs.minZ + 0.04 && minZ < obs.maxZ - 0.04;
    if (zOverlap) {
      if (obs.maxX <= minX + 0.02) {
        const d = Math.max(0, minX - obs.maxX);
        if (d < leftDist) leftDist = d;
      }
      if (obs.minX >= maxX - 0.02) {
        const d = Math.max(0, obs.minX - maxX);
        if (d < rightDist) rightDist = d;
      }
    }

    // Vertical band overlap for -Z / +Z rays
    const xOverlap = maxX > obs.minX + 0.04 && minX < obs.maxX - 0.04;
    if (xOverlap) {
      if (obs.maxZ <= minZ + 0.02) {
        const d = Math.max(0, minZ - obs.maxZ);
        if (d < backDist) backDist = d;
      }
      if (obs.minZ >= maxZ - 0.02) {
        const d = Math.max(0, obs.minZ - maxZ);
        if (d < frontDist) frontDist = d;
      }
    }
  }

  return {
    leftCm: Math.round(leftDist * 100),
    rightCm: Math.round(rightDist * 100),
    backCm: Math.round(backDist * 100),
    frontCm: Math.round(frontDist * 100),
    leftTarget: [minX - leftDist, z],
    rightTarget: [maxX + rightDist, z],
    backTarget: [x, minZ - backDist],
    frontTarget: [x, maxZ + frontDist],
  };
}
