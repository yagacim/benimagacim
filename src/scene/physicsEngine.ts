import * as THREE from 'three';

/**
 * Realistic Biomechanical 60 FPS Physics Engine for BenimAğacım
 * - Euler-Bernoulli Cantilever Beam + GPU Gems 3 Length-Preserving Branch Deflection (zero rubber/jelly wobble!)
 * - High-stiffness, near-critically damped woody evergreen spring-damper solver (stiffness=128, damping=15.8, ζ≈0.70)
 * - Energy-driven Crysis-style high-frequency pine needle micro-flutter only when a branch is actively disturbed
 * - Coherent winter wind field, damped spherical pendulum ODE for ornaments/letters, and gift wobble/drop-bounce
 */

export const FOLIAGE_POKE_SLOTS = 6;

export interface FoliagePokeUniforms {
  uTreeTime: { value: number };
  uPokePos: { value: THREE.Vector3[] };
  uPokeDisp: { value: THREE.Vector3[] };
  uPokeRadius: { value: number[] };
  uPokeSpeed: { value: number[] };
}

interface PokeNode {
  pos: THREE.Vector3;
  disp: THREE.Vector3;
  vel: THREE.Vector3;
  radius: number;
  energy: number;
}

export class FoliagePokeField {
  private nodes: PokeNode[] = [];
  public readonly uniforms: FoliagePokeUniforms;

  constructor() {
    const posArr: THREE.Vector3[] = [];
    const dispArr: THREE.Vector3[] = [];
    const radArr: number[] = [];
    const speedArr: number[] = [];

    for (let i = 0; i < FOLIAGE_POKE_SLOTS; i++) {
      const pos = new THREE.Vector3(0, -10, 0);
      const disp = new THREE.Vector3(0, 0, 0);
      this.nodes.push({
        pos,
        disp,
        vel: new THREE.Vector3(0, 0, 0),
        radius: 0.48,
        energy: 0,
      });
      posArr.push(pos);
      dispArr.push(disp);
      radArr.push(0.48);
      speedArr.push(0);
    }

    this.uniforms = {
      uTreeTime: { value: 0 },
      uPokePos: { value: posArr },
      uPokeDisp: { value: dispArr },
      uPokeRadius: { value: radArr },
      uPokeSpeed: { value: speedArr },
    };
  }

  /**
   * Applies a crisp, localized woody cantilever impulse around `worldPoint`.
   * Tight influence radius (0.45–0.56m) guarantees only the touched boughs react while the rest of the fir stays solid.
   */
  public poke(worldPoint: THREE.Vector3, impulse: THREE.Vector3, radius = 0.48) {
    let targetIdx = -1;
    let closestDist = 0.36;
    for (let i = 0; i < this.nodes.length; i++) {
      const n = this.nodes[i];
      if (n.energy > 0.0005) {
        const d = n.pos.distanceTo(worldPoint);
        if (d < closestDist) {
          closestDist = d;
          targetIdx = i;
        }
      }
    }

    if (targetIdx === -1) {
      let minEnergy = Infinity;
      for (let i = 0; i < this.nodes.length; i++) {
        if (this.nodes[i].energy < minEnergy) {
          minEnergy = this.nodes[i].energy;
          targetIdx = i;
        }
      }
      const chosen = this.nodes[targetIdx];
      chosen.pos.copy(worldPoint);
      chosen.disp.set(0, 0, 0);
      chosen.vel.set(0, 0, 0);
    } else {
      this.nodes[targetIdx].pos.lerp(worldPoint, 0.42);
    }

    const node = this.nodes[targetIdx];
    node.radius = radius;
    this.uniforms.uPokeRadius.value[targetIdx] = radius;
    node.vel.add(impulse);

    // Real woody Nordmann fir branches resist sudden velocity spikes
    if (node.vel.length() > 1.45) {
      node.vel.setLength(1.45);
    }
    node.energy = node.vel.lengthSq() + node.disp.lengthSq();
  }

  public step(dt: number, elapsed: number) {
    const safeDt = Math.min(dt, 0.033);
    this.uniforms.uTreeTime.value = elapsed;

    // Realistic woody fir branch biomechanics: high stiffness + near-critical damping (ζ ≈ 0.70)
    // Deflects crisply on touch, rebounds once subtly, and settles cleanly with ZERO jelly oscillation!
    const stiffness = 128.0;
    const damping = 15.8;

    for (let i = 0; i < this.nodes.length; i++) {
      const n = this.nodes[i];
      if (n.energy < 0.00001 && n.vel.lengthSq() < 0.00001) {
        n.disp.set(0, 0, 0);
        n.vel.set(0, 0, 0);
        n.energy = 0;
        this.uniforms.uPokeSpeed.value[i] = 0;
        continue;
      }

      const ax = -stiffness * n.disp.x - damping * n.vel.x;
      const ay = -stiffness * n.disp.y - damping * n.vel.y;
      const az = -stiffness * n.disp.z - damping * n.vel.z;

      n.vel.x += ax * safeDt;
      n.vel.y += ay * safeDt;
      n.vel.z += az * safeDt;

      n.disp.x += n.vel.x * safeDt;
      n.disp.y += n.vel.y * safeDt;
      n.disp.z += n.vel.z * safeDt;

      // Physically realistic max bough tip deflection (~9.5 cm)
      const len = n.disp.length();
      if (len > 0.095) {
        n.disp.multiplyScalar(0.095 / len);
      }

      n.energy = n.vel.lengthSq() + n.disp.lengthSq();
      this.uniforms.uPokeSpeed.value[i] = Math.min(1, n.vel.length() * 1.15);
    }
  }

  /**
   * Evaluates matching length-preserving cantilever displacement on CPU so micro-LED fairy lights
   * stay locked onto their pine bough tips without stretching or drifting.
   */
  public evaluateAt(basePos: THREE.Vector3, out: THREE.Vector3): THREE.Vector3 {
    const radial = Math.hypot(basePos.x, basePos.z);
    if (radial < 0.05) {
      out.copy(basePos);
      return out;
    }

    const tFlex = Math.max(0, Math.min(1, (radial - 0.14) / 1.15));
    const cantilever = tFlex * tFlex * (1.5 - 0.5 * tFlex);

    let bx = 0;
    let by = 0;
    let bz = 0;

    for (let i = 0; i < this.nodes.length; i++) {
      const n = this.nodes[i];
      if (n.energy <= 0.00001) continue;
      const dx = basePos.x - n.pos.x;
      const dy = basePos.y - n.pos.y;
      const dz = basePos.z - n.pos.z;
      const rSq = Math.max(0.04, n.radius * n.radius);
      const distSq = dx * dx + dy * dy + dz * dz;
      if (distSq > rSq * 4.5) continue;
      const falloff = Math.exp(-distSq / rSq) * cantilever;
      bx += n.disp.x * falloff;
      by += n.disp.y * falloff;
      bz += n.disp.z * falloff;
    }

    // Preserve horizontal pivot radius from trunk axis (no rubbery stretching)
    const nx = basePos.x + bx;
    const ny = basePos.y + by;
    const nz = basePos.z + bz;
    const newRadial = Math.hypot(nx, nz);
    const scale = newRadial > 0.001 ? radial / newRadial : 1;

    out.set(nx * scale, ny, nz * scale);
    return out;
  }
}

export function sampleWinterWind(x: number, z: number, elapsed: number): { wx: number; wz: number; gust: number } {
  const wave1 = Math.sin(elapsed * 0.72 + z * 0.25 + x * 0.15);
  const wave2 = Math.sin(elapsed * 1.85 + z * 0.42) * 0.45;
  const gust = Math.max(0, Math.sin(elapsed * 0.31 + z * 0.08)) * 0.9;
  const strength = (wave1 + wave2) * (0.45 + gust);
  return {
    wx: strength * 0.35,
    wz: strength * 0.85,
    gust,
  };
}

export interface PendulumState {
  object: THREE.Object3D;
  angleX: number;
  angleZ: number;
  velX: number;
  velZ: number;
  stiffness: number;
  damping: number;
  windSensitivity: number;
  baseRotX: number;
  baseRotZ: number;
}

export interface BounceState {
  object: THREE.Object3D;
  targetY: number;
  y: number;
  vy: number;
  restitution: number;
  settled: boolean;
}

export interface GiftWobbleState {
  object: THREE.Object3D;
  baseRotX: number;
  baseRotZ: number;
  baseY: number;
  tiltX: number;
  tiltZ: number;
  velX: number;
  velZ: number;
  hopY: number;
  hopVy: number;
}

export class ScenePhysicsWorld {
  public readonly foliage = new FoliagePokeField();
  private pendulums = new Map<string, PendulumState>();
  private gifts = new Map<string, GiftWobbleState>();
  private bounces: BounceState[] = [];

  public registerPendulum(
    id: string,
    object: THREE.Object3D,
    options?: {
      stiffness?: number;
      damping?: number;
      windSensitivity?: number;
      initialKick?: number;
    },
  ) {
    this.pendulums.set(id, {
      object,
      angleX: 0,
      angleZ: 0,
      velX: options?.initialKick ?? 0,
      velZ: (options?.initialKick ?? 0) * 0.65,
      stiffness: options?.stiffness ?? 26,
      damping: options?.damping ?? 3.8,
      windSensitivity: options?.windSensitivity ?? 0,
      baseRotX: object.rotation.x,
      baseRotZ: object.rotation.z,
    });
  }

  public registerGiftWobble(id: string, object: THREE.Object3D) {
    this.gifts.set(id, {
      object,
      baseRotX: object.rotation.x,
      baseRotZ: object.rotation.z,
      baseY: object.position.y,
      tiltX: 0,
      tiltZ: 0,
      velX: 0,
      velZ: 0,
      hopY: 0,
      hopVy: 0,
    });
  }

  public nudgeGift(id: string, strength = 1.1) {
    const g = this.gifts.get(id);
    if (!g) return;
    g.velX += (Math.random() > 0.5 ? 1 : -1) * strength;
    g.velZ += (Math.random() - 0.5) * strength * 0.9;
    g.hopVy = Math.max(g.hopVy, 0.48 * Math.min(1.2, strength * 0.55));
  }

  public clearDecorationsByPrefix(prefix: string) {
    for (const key of Array.from(this.pendulums.keys())) {
      if (key.startsWith(prefix)) this.pendulums.delete(key);
    }
    for (const key of Array.from(this.gifts.keys())) {
      if (key.startsWith(prefix)) this.gifts.delete(key);
    }
  }

  public clearPendulumsByPrefix(prefix: string) {
    this.clearDecorationsByPrefix(prefix);
  }

  public applyPendulumImpulse(id: string, impulseX: number, impulseZ = impulseX * 0.7) {
    const p = this.pendulums.get(id);
    if (p) {
      p.velX = Math.max(-3.2, Math.min(3.2, p.velX + impulseX));
      p.velZ = Math.max(-3.2, Math.min(3.2, p.velZ + impulseZ));
      return;
    }
    if (this.gifts.has(id)) {
      this.nudgeGift(id, Math.hypot(impulseX, impulseZ) * 0.5);
    }
  }

  public impulseNearbyPendulums(
    origin: THREE.Vector3,
    radius: number,
    strength: number,
    dirHint?: THREE.Vector3,
  ) {
    const rSq = radius * radius;
    const wp = new THREE.Vector3();
    for (const p of this.pendulums.values()) {
      p.object.getWorldPosition(wp);
      const dSq = wp.distanceToSquared(origin);
      if (dSq < rSq) {
        const falloff = 1 - Math.sqrt(dSq) / radius;
        if (dirHint) {
          p.velX += (dirHint.z * 0.7 + (Math.random() - 0.5) * 0.25) * strength * falloff;
          p.velZ += (-dirHint.x * 0.7 + (Math.random() - 0.5) * 0.25) * strength * falloff;
        } else {
          p.velX += (Math.random() - 0.5) * strength * falloff;
          p.velZ += (Math.random() - 0.5) * strength * falloff;
        }
        p.velX = Math.max(-3.0, Math.min(3.0, p.velX));
        p.velZ = Math.max(-3.0, Math.min(3.0, p.velZ));
      }
    }
  }

  public spawnGiftDrop(object: THREE.Object3D, dropHeight = 1.15) {
    const targetY = object.position.y;
    object.position.y = targetY + dropHeight;
    this.bounces.push({
      object,
      targetY,
      y: targetY + dropHeight,
      vy: 0,
      restitution: 0.34,
      settled: false,
    });
  }

  public step(dt: number, elapsed: number) {
    const safeDt = Math.min(dt, 0.033);

    // 0. Step interactive woody cantilever foliage physics
    this.foliage.step(safeDt, elapsed);

    // 1. Integrate Damped Spherical Pendulums (Ornaments, Letters, Hanging Lanterns)
    for (const p of this.pendulums.values()) {
      let torqueX = 0;
      let torqueZ = 0;
      if (p.windSensitivity > 0) {
        const w = sampleWinterWind(p.object.position.x, p.object.position.z, elapsed);
        torqueX = w.wz * p.windSensitivity;
        torqueZ = -w.wx * p.windSensitivity;
      }

      const accX = -p.stiffness * p.angleX - p.damping * p.velX + torqueX;
      const accZ = -p.stiffness * p.angleZ - p.damping * p.velZ + torqueZ;

      p.velX += accX * safeDt;
      p.velZ += accZ * safeDt;
      p.angleX = Math.max(-0.42, Math.min(0.42, p.angleX + p.velX * safeDt));
      p.angleZ = Math.max(-0.42, Math.min(0.42, p.angleZ + p.velZ * safeDt));

      p.object.rotation.x = p.baseRotX + p.angleX;
      p.object.rotation.z = p.baseRotZ + p.angleZ;
    }

    // 2. Integrate Tactile Gift Wobble & Micro-Hop (heavier, realistic cardboard/wrapped box feel)
    for (const g of this.gifts.values()) {
      const isDropping = this.bounces.some((b) => b.object === g.object);
      if (isDropping) continue;

      if (
        Math.abs(g.tiltX) > 0.0005 ||
        Math.abs(g.tiltZ) > 0.0005 ||
        Math.abs(g.velX) > 0.0005 ||
        Math.abs(g.velZ) > 0.0005
      ) {
        const ax = -64 * g.tiltX - 9.2 * g.velX;
        const az = -64 * g.tiltZ - 9.2 * g.velZ;
        g.velX += ax * safeDt;
        g.velZ += az * safeDt;
        g.tiltX = Math.max(-0.14, Math.min(0.14, g.tiltX + g.velX * safeDt));
        g.tiltZ = Math.max(-0.14, Math.min(0.14, g.tiltZ + g.velZ * safeDt));
        g.object.rotation.x = g.baseRotX + g.tiltX;
        g.object.rotation.z = g.baseRotZ + g.tiltZ;
      }

      if (g.hopY > 0 || g.hopVy > 0) {
        g.hopVy -= 11.5 * safeDt;
        g.hopY += g.hopVy * safeDt;
        if (g.hopY <= 0) {
          g.hopY = 0;
          g.hopVy = Math.abs(g.hopVy) > 0.18 ? -g.hopVy * 0.22 : 0;
        }
        g.object.position.y = g.baseY + g.hopY;
      }
    }

    // 3. Integrate Gravity + Soft Elastic Bounce for Dropped Gifts
    for (let i = this.bounces.length - 1; i >= 0; i--) {
      const b = this.bounces[i];
      b.vy -= 11.5 * safeDt;
      b.y += b.vy * safeDt;
      if (b.y <= b.targetY) {
        b.y = b.targetY;
        if (Math.abs(b.vy) < 0.35) {
          b.object.position.y = b.targetY;
          this.bounces.splice(i, 1);
          continue;
        }
        b.vy = -b.vy * b.restitution;
      }
      b.object.position.y = b.y;
    }
  }

  public clear() {
    this.pendulums.clear();
    this.gifts.clear();
    this.bounces.length = 0;
  }
}
