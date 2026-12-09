import * as THREE from 'three';
import { BACKDROP_OPTIONS } from '../../shared/catalog';
import type { BackdropStyle } from '../../shared/types';
import { getGlowTexture } from './decorationMeshes';
import { buildDetailedCulturalRug } from './detailedRugs';
import { createContactShadowMesh } from './lightingStudio';
import { buildEnclosedRoomAndFurnishings, type RoomLightTargets } from './roomFurnishings';
import {
  createCandleFlameMaterial,
  createVolumetricFireMaterial,
  createVolumetricLightShaftMaterial,
} from './shaders';
import { buildDetailedWinterCityscape } from './winterCityscape';

export type CultureId = 'turkish' | 'european' | 'american' | 'asian';

export interface CulturalRoomHandle {
  group: THREE.Group;
  groundMesh: THREE.Mesh;
  update: (elapsed: number, roomLightFactor?: number) => void;
  dispose: () => void;
}

// ================= PROCEDURAL PBR TEXTURES =================

const texCache = new Map<string, THREE.CanvasTexture>();

function cachedTexture(key: string, builder: () => THREE.CanvasTexture): THREE.CanvasTexture {
  const hit = texCache.get(key);
  if (hit) return hit;
  const t = builder();
  texCache.set(key, t);
  return t;
}

function createParquetTextures(
  tone: 'cream_oak' | 'honey_oak' | 'walnut_plank' | 'hinoki_wood',
) {
  const map = cachedTexture(`floor_diff_${tone}`, () => {
    const size = 512;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d')!;

    const configs = {
      cream_oak: { base: [222, 204, 178], grain: [188, 165, 136], seam: 'rgba(130,108,82,0.42)', herringbone: true },
      honey_oak: { base: [192, 152, 108], grain: [148, 108, 68], seam: 'rgba(85,56,30,0.48)', herringbone: true },
      walnut_plank: { base: [122, 86, 58], grain: [84, 56, 36], seam: 'rgba(42,26,15,0.58)', herringbone: false },
      hinoki_wood: { base: [216, 192, 154], grain: [184, 156, 118], seam: 'rgba(130,104,72,0.34)', herringbone: false },
    }[tone];

    ctx.fillStyle = `rgb(${configs.base.join(',')})`;
    ctx.fillRect(0, 0, size, size);

    let seed = 77;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };

    const drawPlank = (x: number, y: number, w: number, h: number, horiz: boolean) => {
      const d = (rand() - 0.5) * 20;
      ctx.fillStyle = `rgb(${(configs.base[0] + d) | 0},${(configs.base[1] + d * 0.9) | 0},${(configs.base[2] + d * 0.8) | 0})`;
      ctx.fillRect(x, y, w, h);

      ctx.strokeStyle = `rgba(${configs.grain.join(',')},0.22)`;
      ctx.lineWidth = 1;
      for (let i = 0; i < 9; i++) {
        ctx.beginPath();
        if (horiz) {
          const gy = y + (i + 0.5) * (h / 9);
          ctx.moveTo(x, gy);
          ctx.bezierCurveTo(x + w * 0.3, gy + (rand() - 0.5) * 3, x + w * 0.7, gy + (rand() - 0.5) * 3, x + w, gy);
        } else {
          const gx = x + (i + 0.5) * (w / 9);
          ctx.moveTo(gx, y);
          ctx.bezierCurveTo(gx + (rand() - 0.5) * 3, y + h * 0.3, gx + (rand() - 0.5) * 3, y + h * 0.7, gx, y + h);
        }
        ctx.stroke();
      }
      ctx.strokeStyle = configs.seam;
      ctx.lineWidth = 1.4;
      ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
    };

    if (configs.herringbone) {
      const pw = 32;
      const pl = 128;
      for (let r = -4; r < 20; r++) {
        for (let col = -4; col < 20; col++) {
          const ox = col * pw * 2 + (r % 2) * pw;
          const oy = r * pw;
          if ((r + col) % 2 === 0) drawPlank(ox, oy, pl, pw, true);
          else drawPlank(ox, oy, pw, pl, false);
        }
      }
    } else {
      // Wide architectural floorboards
      const rows = 8;
      const rh = size / rows;
      for (let r = 0; r < rows; r++) {
        const split = ((r * 137) % 300) + 90;
        drawPlank(0, r * rh, split, rh, true);
        drawPlank(split, r * rh, size - split, rh, true);
      }
    }

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(5, 5);
    tex.anisotropy = 8;
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  });

  const bumpMap = cachedTexture(`floor_bump_${tone}`, () => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#d4d4d4';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = '#484848';
    ctx.lineWidth = 2;
    for (let y = 0; y < 256; y += 32) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(256, y);
      ctx.stroke();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(5, 5);
    return tex;
  });

  return { map, bumpMap };
}

function getPlasterBump(): THREE.CanvasTexture {
  return cachedTexture('plaster_bump', () => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 6500; i++) {
      const v = 110 + ((i * 37) % 36);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect((i * 73) % 256, (i * 139) % 256, 2, 2);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(4, 4);
    return tex;
  });
}

function getBrickTexture(): THREE.CanvasTexture {
  return cachedTexture('american_brick', () => {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#c8bfb2'; // mortar
    ctx.fillRect(0, 0, 512, 512);
    const brickH = 32;
    const brickW = 84;
    let seed = 19;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };
    for (let row = 0; row < 16; row++) {
      const offset = (row % 2) * (brickW / 2);
      for (let col = -1; col < 8; col++) {
        const r = Math.floor(132 + (rand() - 0.5) * 34);
        const g = Math.floor(62 + (rand() - 0.5) * 20);
        const b = Math.floor(46 + (rand() - 0.5) * 16);
        ctx.fillStyle = `rgb(${r},${g},${b})`;
        ctx.fillRect(col * brickW + offset + 3, row * brickH + 3, brickW - 6, brickH - 6);
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(1.6, 2.4);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  });
}

/** Authentic Hand-Painted Ottoman Iznik Ceramic Tile Pattern (Turquoise, Cobalt Blue & Coral Tulip Motifs) */
function getIznikTileTexture(repX = 10, repY = 1): THREE.CanvasTexture {
  const base = cachedTexture('iznik_tile_base', () => {
    const size = 256;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d')!;

    // Glazed ivory ceramic background
    ctx.fillStyle = '#f7f2e7';
    ctx.fillRect(0, 0, size, size);

    // Fine ceramic grout border
    ctx.strokeStyle = '#d6ccbc';
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, size - 4, size - 4);

    // Deep cobalt ornamental inner border
    ctx.strokeStyle = '#183f78';
    ctx.lineWidth = 6;
    ctx.strokeRect(12, 12, size - 24, size - 24);

    // Turquoise corner rosettes
    for (const [cx, cy] of [[18, 18], [size - 18, 18], [18, size - 18], [size - 18, size - 18]]) {
      ctx.fillStyle = '#188a94';
      ctx.beginPath();
      ctx.arc(cx, cy, 18, 0, Math.PI * 2);
      ctx.fill();
    }

    // Central 8-point Seljuk/Ottoman star medallion
    ctx.save();
    ctx.translate(size / 2, size / 2);
    ctx.fillStyle = '#188a94';
    for (let i = 0; i < 8; i++) {
      ctx.rotate(Math.PI / 4);
      ctx.beginPath();
      ctx.moveTo(0, -86);
      ctx.quadraticCurveTo(22, -46, 0, -18);
      ctx.quadraticCurveTo(-22, -46, 0, -86);
      ctx.fill();
    }

    // Cobalt arabesque petals
    ctx.strokeStyle = '#153a72';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(0, 0, 56, 0, Math.PI * 2);
    ctx.stroke();

    // Coral-red Iznik tulips at cardinal points
    ctx.fillStyle = '#b92d2c';
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2);
      ctx.beginPath();
      ctx.ellipse(0, -48, 10, 22, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Gold-accented center blossom
    ctx.fillStyle = '#f7f2e7';
    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#153a72';
    ctx.beginPath();
    ctx.arc(0, 0, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return tex;
  });

  const cloned = base.clone();
  cloned.needsUpdate = true;
  cloned.repeat.set(repX, repY);
  return cloned;
}

/** Veined White Italian Carrara Marble Texture for European Parisian Fireplace */
function getCarraraMarbleTexture(): THREE.CanvasTexture {
  return cachedTexture('carrara_marble', () => {
    const size = 512;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#f5f3ef';
    ctx.fillRect(0, 0, size, size);

    let seed = 412;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };

    // Soft cloudy mineral patches
    for (let i = 0; i < 24; i++) {
      const gx = rand() * size;
      const gy = rand() * size;
      const gr = 55 + rand() * 120;
      const grad = ctx.createRadialGradient(gx, gy, 5, gx, gy, gr);
      grad.addColorStop(0, 'rgba(195, 198, 204, 0.16)');
      grad.addColorStop(1, 'rgba(245, 243, 239, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, size, size);
    }

    // Crisp feathery diagonal grey veins
    for (let v = 0; v < 18; v++) {
      ctx.strokeStyle = `rgba(130, 136, 145, ${0.12 + rand() * 0.22})`;
      ctx.lineWidth = 1 + rand() * 3.2;
      ctx.beginPath();
      let x = rand() * size;
      let y = 0;
      ctx.moveTo(x, y);
      for (let s = 0; s < 8; s++) {
        x += (rand() - 0.35) * 95;
        y += size / 8;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  });
}

// ================= REUSABLE DETAILED PROPS =================

function createGLSLCandle(
  height: number,
  radius: number,
  phase: number,
  candleMats: THREE.ShaderMaterial[],
): THREE.Group {
  const g = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius * 1.04, height, 16),
    new THREE.MeshStandardMaterial({ color: '#fbf5e8', roughness: 0.52 }),
  );
  body.position.y = height / 2;
  body.castShadow = false;
  body.receiveShadow = true;
  g.add(body);

  const wick = new THREE.Mesh(
    new THREE.CylinderGeometry(0.004, 0.004, 0.026, 6),
    new THREE.MeshBasicMaterial({ color: '#1c1815' }),
  );
  wick.position.y = height + 0.013;
  wick.userData.excludeFromAO = true;
  g.add(wick);

  const flameMat = createCandleFlameMaterial(phase);
  candleMats.push(flameMat);

  // Two crossed vertical planes so the GLSL flame looks volumetric & glitch-free from every angle
  const flameGeo = new THREE.PlaneGeometry(radius * 2.0, 0.13);
  const f1 = new THREE.Mesh(flameGeo, flameMat);
  f1.position.y = height + 0.082;
  f1.castShadow = false;
  f1.receiveShadow = false;
  f1.renderOrder = 5;
  f1.userData.excludeFromAO = true;
  const f2 = f1.clone();
  f2.rotation.y = Math.PI / 2;
  f2.userData.excludeFromAO = true;
  g.add(f1, f2);

  const halo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: getGlowTexture(),
      color: '#ffbc57',
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  halo.scale.set(0.28, 0.28, 1);
  halo.position.y = height + 0.085;
  halo.userData.excludeFromAO = true;
  g.add(halo);

  return g;
}

function createVolumetricFireplaceLogsAndFire(
  fireMats: THREE.ShaderMaterial[],
): { group: THREE.Group; light: THREE.PointLight } {
  const g = new THREE.Group();

  // Charred Oak Logs with glowing ember cracks
  const logMat = new THREE.MeshStandardMaterial({
    color: '#2b1b13',
    emissive: '#7d2405',
    emissiveIntensity: 0.65,
    roughness: 0.92,
  });
  const log1 = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.088, 0.82, 10), logMat);
  log1.rotation.z = Math.PI / 2 + 0.1;
  log1.position.set(-0.08, 0.22, 0.2);
  const log2 = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.082, 0.76, 10), logMat);
  log2.rotation.z = Math.PI / 2 - 0.16;
  log2.rotation.y = 0.26;
  log2.position.set(0.08, 0.29, 0.23);
  const log3 = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.078, 0.66, 10), logMat);
  log3.rotation.z = Math.PI / 2 + 0.04;
  log3.rotation.y = -0.32;
  log3.position.set(0, 0.17, 0.29);
  g.add(log1, log2, log3);

  // Glowing coal bed
  const coals = new THREE.Mesh(
    new THREE.SphereGeometry(0.42, 14, 8),
    new THREE.MeshBasicMaterial({ color: '#ff5d14' }),
  );
  coals.scale.set(1.48, 0.18, 0.76);
  coals.position.set(0, 0.14, 0.22);
  g.add(coals);

  // 4 Crossed Volumetric GLSL FBM Fire Planes (real turbulent flames!)
  const configs = [
    { x: 0, z: 0.24, w: 0.92, h: 0.98, rotY: 0, seed: 0.0 },
    { x: 0, z: 0.24, w: 0.84, h: 0.92, rotY: Math.PI / 3, seed: 3.1 },
    { x: 0, z: 0.24, w: 0.84, h: 0.92, rotY: -Math.PI / 3, seed: 6.4 },
    { x: 0.12, z: 0.28, w: 0.58, h: 0.74, rotY: 0.22, seed: 9.7 },
  ];
  configs.forEach((cfg) => {
    const mat = createVolumetricFireMaterial(cfg.seed);
    fireMats.push(mat);
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(cfg.w, cfg.h, 6, 12), mat);
    mesh.position.set(cfg.x, 0.18 + cfg.h / 2, cfg.z);
    mesh.rotation.y = cfg.rotY;
    mesh.renderOrder = 4;
    mesh.userData.excludeFromAO = true;
    g.add(mesh);
  });

  // Soft warm flickering bounce light (shadow disabled to prevent 512px omnidirectional shadow acne on mantel/candles)
  const light = new THREE.PointLight('#ff9838', 4.0, 12, 1.5);
  light.position.set(0, 0.72, 0.78);
  light.castShadow = false;
  g.add(light);

  return { group: g, light };
}

function createWallFrameMoulding(
  width: number,
  height: number,
  mat: THREE.Material,
): THREE.Group {
  const g = new THREE.Group();
  const addRect = (w: number, h: number, t: number, d: number) => {
    const top = new THREE.Mesh(new THREE.BoxGeometry(w, t, d), mat);
    top.position.y = h / 2;
    const bot = new THREE.Mesh(new THREE.BoxGeometry(w, t, d), mat);
    bot.position.y = -h / 2;
    const left = new THREE.Mesh(new THREE.BoxGeometry(t, h, d), mat);
    left.position.x = -w / 2;
    const right = new THREE.Mesh(new THREE.BoxGeometry(t, h, d), mat);
    right.position.x = w / 2;
    g.add(top, bot, left, right);
  };
  addRect(width, height, 0.044, 0.038);
  addRect(width - 0.14, height - 0.14, 0.018, 0.022);
  return g;
}

function createChristmasWreath(accentColor = '#7c1c28'): THREE.Group {
  const g = new THREE.Group();
  const pineMat = new THREE.MeshStandardMaterial({ color: '#1a422b', roughness: 0.85 });
  const pineLight = new THREE.MeshStandardMaterial({ color: '#2b5d3d', roughness: 0.82 });
  const berryMat = new THREE.MeshStandardMaterial({ color: '#a81c2a', roughness: 0.25 });
  const ribbonMat = new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.6 });

  const radius = 0.54;
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * Math.PI * 2;
    const twig = new THREE.Mesh(new THREE.ConeGeometry(0.105, 0.32, 6), i % 2 === 0 ? pineMat : pineLight);
    twig.position.set(Math.cos(a) * radius, Math.sin(a) * radius, ((i % 3) - 1) * 0.02);
    twig.rotation.z = a + Math.PI / 2 + 0.35;
    g.add(twig);
    if (i % 4 === 0) {
      const berry = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 8), berryMat);
      berry.position.set(Math.cos(a) * (radius + 0.03), Math.sin(a) * (radius + 0.03), 0.09);
      g.add(berry);
    }
    if (i % 5 === 2) {
      const led = new THREE.Mesh(
        new THREE.SphereGeometry(0.02, 8, 8),
        new THREE.MeshStandardMaterial({
          color: '#ffe8b0',
          emissive: '#ffd275',
          emissiveIntensity: 2.0,
        }),
      );
      led.position.set(Math.cos(a) * radius, Math.sin(a) * radius, 0.1);
      g.add(led);
    }
  }
  const bowL = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.038, 10, 18), ribbonMat);
  bowL.position.set(-0.1, -radius - 0.02, 0.1);
  bowL.rotation.z = 0.4;
  const bowR = bowL.clone();
  bowR.position.x = 0.1;
  bowR.rotation.z = -0.4;
  const tailL = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.3, 0.02), ribbonMat);
  tailL.position.set(-0.075, -radius - 0.19, 0.09);
  tailL.rotation.z = -0.18;
  const tailR = tailL.clone();
  tailR.position.x = 0.075;
  tailR.rotation.z = 0.18;
  g.add(bowL, bowR, tailL, tailR);
  return g;
}

function createMantelGarland(length: number): THREE.Group {
  const g = new THREE.Group();
  const pineMat = new THREE.MeshStandardMaterial({ color: '#1b442d', roughness: 0.85 });
  const eucMat = new THREE.MeshStandardMaterial({ color: '#53725d', roughness: 0.78 });
  const berryMat = new THREE.MeshStandardMaterial({ color: '#a81d2b', roughness: 0.28 });

  const count = 36;
  for (let i = 0; i < count; i++) {
    const u = i / (count - 1);
    const x = (u - 0.5) * length;
    const twig = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.26, 6), i % 3 === 0 ? eucMat : pineMat);
    twig.position.set(x, -Math.sin(u * Math.PI) * 0.035, ((i % 3) - 1) * 0.03);
    twig.rotation.set(0.45, 0, Math.PI / 2 + (i % 2 ? 0.4 : -0.4));
    g.add(twig);
    if (i % 4 === 1) {
      const berry = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 8), berryMat);
      berry.position.set(x, 0.04, 0.1);
      g.add(berry);
    }
    if (i % 5 === 2) {
      const led = new THREE.Mesh(
        new THREE.SphereGeometry(0.02, 8, 8),
        new THREE.MeshStandardMaterial({ color: '#ffebba', emissive: '#ffc966', emissiveIntensity: 2.1 }),
      );
      led.position.set(x, 0.03, 0.11);
      g.add(led);
    }
  }
  return g;
}

function createStocking(colorHex: string): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.88 });
  const cuffMat = new THREE.MeshStandardMaterial({ color: '#f4efe6', roughness: 0.92 });
  const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.072, 0.34, 14), mat);
  leg.position.y = -0.18;
  leg.scale.set(1, 1, 0.55);
  const foot = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.14, 8, 12), mat);
  foot.rotation.z = Math.PI / 2;
  foot.scale.set(1, 1, 0.58);
  foot.position.set(0.08, -0.35, 0);
  const cuff = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.095, 0.11), cuffMat);
  cuff.position.y = -0.02;
  g.add(leg, foot, cuff);
  return g;
}

// ================= MAIN CULTURAL ROOM FACTORY =================

export function buildCulturalRoom(backdrop: BackdropStyle): CulturalRoomHandle {
  const opt = BACKDROP_OPTIONS.find((b) => b.id === backdrop) ?? BACKDROP_OPTIONS[0];
  const culture: CultureId = opt.culture;

  const group = new THREE.Group();
  const wallX = -3.2;
  const wallZ = -3.2;
  const roomH = 7.4;

  const fireMats: THREE.ShaderMaterial[] = [];
  const candleMats: THREE.ShaderMaterial[] = [];
  const snowMats: THREE.ShaderMaterial[] = [];
  const shaftMats: THREE.ShaderMaterial[] = [];
  const lightTargets: RoomLightTargets = { lights: [], emissives: [] };
  let hearthLight: THREE.PointLight | null = null;

  const floorToneMap: Record<CultureId, 'cream_oak' | 'honey_oak' | 'walnut_plank' | 'hinoki_wood'> = {
    turkish: 'honey_oak',
    european: 'cream_oak',
    american: 'walnut_plank',
    asian: 'hinoki_wood',
  };

  // Distinct Architectural Wall & Trim Palettes so Turkish & European homes look worlds apart!
  const wallColorMap: Record<CultureId, { wall: string; trim: string; drape: string }> = {
    turkish: { wall: '#e7d5bc', trim: '#4b2d18', drape: '#7c1a28' }, // Warm Anatolian sand-plaster, dark walnut trim, Ottoman burgundy velvet
    european: { wall: '#465c50', trim: '#f6f2ea', drape: '#eee8dc' }, // Parisian Haussmann heritage sage-green walls, crisp ivory boiserie, cream linen
    american: { wall: '#e2d6c5', trim: '#63432b', drape: '#7d1e26' },
    asian: { wall: '#e8e0d2', trim: '#8a6845', drape: '#d8ccb8' },
  };
  const pal = wallColorMap[culture];

  const wallMat = new THREE.MeshStandardMaterial({
    color: pal.wall,
    roughness: 0.88,
    bumpMap: getPlasterBump(),
    bumpScale: 0.008,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: pal.trim,
    roughness: culture === 'turkish' ? 0.52 : 0.48,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: '#d4a64a',
    metalness: 0.86,
    roughness: 0.22,
  });
  const copperMat = new THREE.MeshStandardMaterial({
    color: '#b86238',
    metalness: 0.82,
    roughness: 0.28,
  });

  // 1. FLOOR & MUSEUM-GRADE WOVEN CULTURAL RUG / TATAMI WITH 3D FRINGES
  const parquet = createParquetTextures(floorToneMap[culture]);
  const floorMat = new THREE.MeshStandardMaterial({
    map: parquet.map,
    bumpMap: parquet.bumpMap,
    bumpScale: 0.014,
    roughness: culture === 'american' ? 0.62 : 0.46,
    metalness: 0.04,
  });
  const groundMesh = new THREE.Mesh(new THREE.PlaneGeometry(16, 16), floorMat);
  groundMesh.rotation.x = -Math.PI / 2;
  groundMesh.position.set(2.5, 0, 2.5);
  groundMesh.receiveShadow = true;
  groundMesh.name = 'room_floor';
  group.add(groundMesh);

  group.add(buildDetailedCulturalRug(culture));

  // Ceiling
  const ceiling = new THREE.Mesh(
    new THREE.PlaneGeometry(16, 16),
    new THREE.MeshStandardMaterial({ color: '#f3ede3', roughness: 0.94 }),
  );
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.set(2.5, roomH, 2.5);
  group.add(ceiling);

  // 2. BACK WALL (z = -3.2) & LEFT WALL WITH WINDOW OPENING (x = -3.2)
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(13.5, roomH, 0.22), wallMat);
  backWall.position.set(3.4, roomH / 2, wallZ - 0.11);
  backWall.receiveShadow = true;
  group.add(backWall);

  const backBase = new THREE.Mesh(new THREE.BoxGeometry(13.5, 0.3, 0.07), trimMat);
  backBase.position.set(3.4, 0.15, wallZ + 0.035);
  const backCrown = new THREE.Mesh(new THREE.BoxGeometry(13.5, 0.22, 0.16), trimMat);
  backCrown.position.set(3.4, roomH - 0.11, wallZ + 0.08);
  group.add(backBase, backCrown);

  // Left Wall around window opening (exact non-overlapping z bounds: p1 [-3.3..0.075], window [0.075..2.925], p2 [2.925..7.7])
  const winCenterZ = 1.5;
  const winW = 2.85;
  const winH = 4.65;
  const winBottomY = 1.08;

  const p1 = new THREE.Mesh(new THREE.BoxGeometry(0.24, roomH, 3.375), wallMat);
  p1.position.set(wallX - 0.12, roomH / 2, -1.6125);
  p1.receiveShadow = true;
  const p2 = new THREE.Mesh(new THREE.BoxGeometry(0.24, roomH, 6.45), wallMat);
  p2.position.set(wallX - 0.12, roomH / 2, 6.15);
  p2.receiveShadow = true;
  const pBelow = new THREE.Mesh(new THREE.BoxGeometry(0.24, winBottomY, winW), wallMat);
  pBelow.position.set(wallX - 0.12, winBottomY / 2, winCenterZ);
  pBelow.receiveShadow = true;
  const topSpan = roomH - (winBottomY + winH);
  const pAbove = new THREE.Mesh(new THREE.BoxGeometry(0.24, topSpan, winW), wallMat);
  pAbove.position.set(wallX - 0.12, winBottomY + winH + topSpan / 2, winCenterZ);
  pAbove.receiveShadow = true;
  group.add(p1, p2, pBelow, pAbove);

  const leftBase = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.3, 12.8), trimMat);
  leftBase.position.set(wallX + 0.035, 0.15, 3.0);
  const leftCrown = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.22, 12.8), trimMat);
  leftCrown.position.set(wallX + 0.08, roomH - 0.11, 3.0);
  group.add(leftBase, leftCrown);

  // Cultural Wall Detailing (Each culture has a totally unmistakable architectural language!)
  if (culture === 'european') {
    // Classic Parisian / Viennese White Haussmann Double-Border Boiserie on Heritage Sage Walls
    const f1 = createWallFrameMoulding(2.2, 4.3, trimMat);
    f1.position.set(-1.35, 3.85, wallZ + 0.02);
    const f2 = createWallFrameMoulding(2.2, 0.72, trimMat);
    f2.position.set(-1.35, 0.85, wallZ + 0.02);
    const f3 = createWallFrameMoulding(2.15, 4.3, trimMat);
    f3.rotation.y = Math.PI / 2;
    f3.position.set(wallX + 0.02, 3.85, -1.55);
    const f4 = createWallFrameMoulding(2.15, 0.72, trimMat);
    f4.rotation.y = Math.PI / 2;
    f4.position.set(wallX + 0.02, 0.85, -1.55);
    // Crisp white chair rail dividing upper/lower European boiserie
    const dadoBack = new THREE.Mesh(new THREE.BoxGeometry(13.5, 0.09, 0.055), trimMat);
    dadoBack.position.set(3.4, 1.38, wallZ + 0.03);
    const dadoLeft = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.09, 12.8), trimMat);
    dadoLeft.position.set(wallX + 0.03, 1.38, 3.0);
    // Ornamental white plaster ceiling rosette above the tree
    const rosette = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.045, 10, 36), trimMat);
    rosette.rotation.x = Math.PI / 2;
    rosette.position.set(0.2, roomH - 0.03, 0.2);
    group.add(f1, f2, f3, f4, dadoBack, dadoLeft, rosette);
  } else if (culture === 'turkish') {
    // Authentic Glazed Hand-Painted Iznik Ceramic Tile Dado Band + Dark Walnut Ottoman Woodwork!
    const iznikBackMat = new THREE.MeshPhysicalMaterial({
      map: getIznikTileTexture(18, 1),
      roughness: 0.16,
      metalness: 0.04,
      clearcoat: 0.88,
      clearcoatRoughness: 0.12,
    });
    const iznikLeftMat = new THREE.MeshPhysicalMaterial({
      map: getIznikTileTexture(12, 1),
      roughness: 0.16,
      metalness: 0.04,
      clearcoat: 0.88,
      clearcoatRoughness: 0.12,
    });
    const tileBandBack = new THREE.Mesh(new THREE.BoxGeometry(10.0, 0.38, 0.03), iznikBackMat);
    tileBandBack.position.set(1.8, 1.28, wallZ + 0.02);
    const railTopBack = new THREE.Mesh(new THREE.BoxGeometry(10.0, 0.075, 0.065), trimMat);
    railTopBack.position.set(1.8, 1.5, wallZ + 0.035);
    const railBotBack = new THREE.Mesh(new THREE.BoxGeometry(10.0, 0.06, 0.055), trimMat);
    railBotBack.position.set(1.8, 1.06, wallZ + 0.03);

    const tileBandLeft = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.38, 3.2), iznikLeftMat);
    tileBandLeft.position.set(wallX + 0.02, 1.28, -1.6);
    const railTopLeft = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.075, 3.2), trimMat);
    railTopLeft.position.set(wallX + 0.035, 1.5, -1.6);
    const railBotLeft = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.06, 3.2), trimMat);
    railBotLeft.position.set(wallX + 0.03, 1.06, -1.6);

    // Warm dark-walnut vertical architectural wall pilasters & recessed Ottoman arch niche on back-left
    const nicheArch = new THREE.Mesh(
      new THREE.TorusGeometry(0.72, 0.055, 10, 28, Math.PI),
      trimMat,
    );
    nicheArch.position.set(-1.35, 3.95, wallZ + 0.04);
    for (const dx of [-0.72, 0.72]) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.09, 2.45, 0.07), trimMat);
      col.position.set(-1.35 + dx, 2.72, wallZ + 0.04);
      group.add(col);
    }
    // Framed Iznik Ceramic Plate (Çini Tabak) displayed inside the arched niche!
    const iznikPlate = new THREE.Mesh(
      new THREE.CylinderGeometry(0.38, 0.32, 0.04, 28),
      new THREE.MeshPhysicalMaterial({
        map: getIznikTileTexture(1, 1),
        roughness: 0.14,
        clearcoat: 0.92,
      }),
    );
    iznikPlate.rotation.x = Math.PI / 2;
    iznikPlate.position.set(-1.35, 2.75, wallZ + 0.05);
    const plateRim = new THREE.Mesh(new THREE.TorusGeometry(0.39, 0.022, 10, 32), brassMat);
    plateRim.position.set(-1.35, 2.75, wallZ + 0.06);

    // Carved Walnut Ceiling Timber Coffer Strips (Traditional Ottoman/Bosphorus Yalı ceiling detail)
    for (const bz of [-1.2, 1.6, 4.4]) {
      const cBeam = new THREE.Mesh(new THREE.BoxGeometry(10.2, 0.16, 0.18), trimMat);
      cBeam.position.set(1.8, roomH - 0.08, bz);
      group.add(cBeam);
    }

    group.add(
      tileBandBack,
      railTopBack,
      railBotBack,
      tileBandLeft,
      railTopLeft,
      railBotLeft,
      nicheArch,
      iznikPlate,
      plateRim,
    );
  } else if (culture === 'american') {
    // Exposed warm rustic ceiling timber beams & timber wainscot chair rail
    const beamMat = new THREE.MeshStandardMaterial({ color: '#5c3c24', roughness: 0.85 });
    for (const bx of [-1.2, 1.8, 4.8]) {
      const beam = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.26, 10.5), beamMat);
      beam.position.set(bx, roomH - 0.16, 1.8);
      group.add(beam);
    }
    const rail = new THREE.Mesh(new THREE.BoxGeometry(13.5, 0.12, 0.08), beamMat);
    rail.position.set(3.4, 1.35, wallZ + 0.04);
    group.add(rail);
  } else {
    // Asian vertical Kumiko cedar slats in corner accent panels
    const cedarMat = new THREE.MeshStandardMaterial({ color: '#9c7751', roughness: 0.72 });
    for (let i = 0; i < 14; i++) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(0.045, 5.6, 0.045), cedarMat);
      slat.position.set(-2.6 + i * 0.18, 3.3, wallZ + 0.03);
      group.add(slat);
    }
    for (let i = 0; i < 12; i++) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(0.045, 5.6, 0.045), cedarMat);
      slat.position.set(wallX + 0.03, 3.3, -2.6 + i * 0.18);
      group.add(slat);
    }
  }

  // 3. WINDOW ARCHITECTURE, VOLUMETRIC LIGHT BEAM & 3D WINTER STREET
  const sill = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.09, winW + 0.36), trimMat);
  sill.position.set(wallX + 0.08, winBottomY, winCenterZ);
  sill.castShadow = true;
  sill.receiveShadow = true;
  group.add(sill);

  const winHeader = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, winW + 0.32), trimMat);
  winHeader.position.set(wallX + 0.04, winBottomY + winH + 0.05, winCenterZ);
  group.add(winHeader);

  if (culture === 'turkish') {
    // Traditional dark walnut Ottoman carved window arch trim & side casing
    const winArch = new THREE.Mesh(
      new THREE.TorusGeometry(winW * 0.48, 0.055, 10, 28, Math.PI),
      trimMat,
    );
    winArch.rotation.y = Math.PI / 2;
    winArch.scale.set(1, 0.42, 1);
    winArch.position.set(wallX + 0.05, winBottomY + winH + 0.08, winCenterZ);
    group.add(winArch);
  }

  // Mullions tailored by culture (Shoji fine lattice for Asian, French grid for Euro/Turkish/American)
  const vDivs = culture === 'asian' ? [-0.95, -0.32, 0.32, 0.95] : [-0.52, 0.52];
  const hDivs = culture === 'asian' ? [0.16, 0.33, 0.5, 0.67, 0.84] : [0.25, 0.5, 0.75];
  for (const dz of vDivs) {
    const m = new THREE.Mesh(
      new THREE.BoxGeometry(0.055, winH, culture === 'asian' ? 0.026 : 0.044),
      trimMat,
    );
    m.position.set(wallX - 0.05, winBottomY + winH / 2, winCenterZ + dz);
    group.add(m);
  }
  for (const f of hDivs) {
    const m = new THREE.Mesh(
      new THREE.BoxGeometry(0.055, culture === 'asian' ? 0.026 : 0.044, winW),
      trimMat,
    );
    m.position.set(wallX - 0.05, winBottomY + winH * f, winCenterZ);
    group.add(m);
  }

  // Subtle glass reflection (depthWrite: false so falling snow & streetlamp halos behind glass never clip)
  const glass = new THREE.Mesh(
    new THREE.PlaneGeometry(winW, winH),
    new THREE.MeshPhysicalMaterial({
      color: '#dceaff',
      transparent: true,
      opacity: 0.09,
      roughness: 0.06,
      reflectivity: 0.9,
      depthWrite: false,
    }),
  );
  glass.rotation.y = Math.PI / 2;
  glass.position.set(wallX - 0.07, winBottomY + winH / 2, winCenterZ);
  glass.renderOrder = 3;
  glass.userData.excludeFromAO = true;
  group.add(glass);

  // Volumetric Winter Moonlight Shaft streaming diagonally into the salon!
  const shaftMat = createVolumetricLightShaftMaterial('#b9d6ff');
  shaftMats.push(shaftMat);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.9, 6.2, 16, 1, true), shaftMat);
  shaft.position.set(wallX + 2.2, 2.75, winCenterZ - 0.15);
  shaft.rotation.z = Math.PI / 2.9;
  group.add(shaft);

  // Drapes & Brass Curtain Rod (for Turkish, European, American)
  if (culture !== 'asian') {
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, winW + 1.15, 12), brassMat);
    rod.rotation.x = Math.PI / 2;
    rod.position.set(wallX + 0.16, winBottomY + winH + 0.22, winCenterZ);
    group.add(rod);

    const drapeMat = new THREE.MeshStandardMaterial({
      color: pal.drape,
      roughness: 0.88,
      side: THREE.DoubleSide,
    });
    for (const side of [-1, 1]) {
      const drapeGeo = new THREE.PlaneGeometry(0.7, winBottomY + winH + 0.16, 12, 6);
      const dPos = drapeGeo.attributes.position;
      for (let i = 0; i < dPos.count; i++) {
        dPos.setZ(i, Math.sin(dPos.getX(i) * 24) * 0.055);
      }
      drapeGeo.computeVertexNormals();
      const drape = new THREE.Mesh(drapeGeo, drapeMat);
      drape.rotation.y = Math.PI / 2;
      drape.position.set(
        wallX + 0.18,
        (winBottomY + winH + 0.16) / 2,
        winCenterZ + side * (winW / 2 + 0.24),
      );
      drape.castShadow = true;
      group.add(drape);
    }
  }

  // GLSL Candles on Windowsill (positioned cleanly forward of window frame)
  [
    { z: winCenterZ - 0.86, h: 0.34, r: 0.052 },
    { z: winCenterZ - 0.68, h: 0.22, r: 0.044 },
    { z: winCenterZ + 0.84, h: 0.28, r: 0.048 },
  ].forEach((cfg, idx) => {
    const c = createGLSLCandle(cfg.h, cfg.r, idx * 2.1, candleMats);
    c.position.set(wallX + 0.16, winBottomY + 0.045, cfg.z);
    group.add(c);
  });

  // Attach Multi-Depth Photorealistic 3D Winter Cityscape outside the window!
  const cityscape = buildDetailedWinterCityscape(culture, wallX, winCenterZ, snowMats);
  group.add(cityscape.group);

  // 4. RIGHT / BACK WALL FOCAL FEATURE BY CULTURE
  const fpX = 2.45;
  const featureGroup = new THREE.Group();
  featureGroup.position.set(fpX, 0, wallZ);

  if (culture === 'asian') {
    // ---- ASIAN TOKONOMA ALCOVE, WASHI ANDON LAMP & TEA CEREMONY CORNER ----
    const woodDark = new THREE.MeshStandardMaterial({ color: '#4d3522', roughness: 0.72 });
    const platform = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.24, 0.85), woodDark);
    platform.position.set(0, 0.12, 0.42);
    platform.castShadow = true;
    platform.receiveShadow = true;
    featureGroup.add(platform);

    // Tall Washi Paper Lantern Floor Lamp (Andon) with open 4-post wooden frame so glow shines cleanly!
    const andonGroup = new THREE.Group();
    andonGroup.position.set(-0.95, 0.24, 0.46);
    const washiPaperMat = new THREE.MeshStandardMaterial({
      color: '#fff4d8',
      emissive: '#ffbe66',
      emissiveIntensity: 1.45,
      roughness: 0.7,
    });
    lightTargets.emissives.push({ mat: washiPaperMat, baseIntensity: 1.45 });
    const washiPaper = new THREE.Mesh(new THREE.BoxGeometry(0.36, 1.18, 0.36), washiPaperMat);
    washiPaper.position.y = 0.66;
    andonGroup.add(washiPaper);
    for (const px of [-0.19, 0.19]) {
      for (const pz of [-0.19, 0.19]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.032, 1.32, 0.032), woodDark);
        post.position.set(px, 0.66, pz);
        andonGroup.add(post);
      }
    }
    const capTop = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.04, 0.42), woodDark);
    capTop.position.y = 1.31;
    const capBot = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.05, 0.42), woodDark);
    capBot.position.y = 0.025;
    andonGroup.add(capTop, capBot);

    hearthLight = new THREE.PointLight('#ffb65c', 3.6, 10, 1.5);
    hearthLight.position.set(-0.95, 1.0, 0.68);
    featureGroup.add(andonGroup, hearthLight);

    // Cast-iron Tetsubin Teapot & Ceramic Cups on wooden tray
    const ironMat = new THREE.MeshStandardMaterial({ color: '#22201e', roughness: 0.55, metalness: 0.5 });
    const teapot = new THREE.Mesh(new THREE.SphereGeometry(0.14, 16, 14), ironMat);
    teapot.scale.set(1, 0.72, 1);
    teapot.position.set(0.15, 0.34, 0.45);
    const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.028, 0.12, 8), ironMat);
    spout.rotation.z = -0.9;
    spout.position.set(0.28, 0.37, 0.45);
    featureGroup.add(teapot, spout);

    for (const cx of [-0.14, 0.42]) {
      const cup = new THREE.Mesh(
        new THREE.CylinderGeometry(0.048, 0.036, 0.08, 14),
        new THREE.MeshStandardMaterial({ color: '#d8cfc0', roughness: 0.45 }),
      );
      cup.position.set(cx, 0.28, 0.52);
      featureGroup.add(cup);
    }

    // Minimalist Ceramic Ikebana Vase with Gold Winter Branches
    const vase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.09, 0.13, 0.44, 18),
      new THREE.MeshStandardMaterial({ color: '#ebe4d6', roughness: 0.35 }),
    );
    vase.position.set(0.92, 0.46, 0.42);
    featureGroup.add(vase);
    for (let b = 0; b < 4; b++) {
      const branch = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.014, 0.85, 6), brassMat);
      branch.position.set(0.92 + (b - 1.5) * 0.08, 0.92, 0.42);
      branch.rotation.z = (b - 1.5) * 0.26;
      featureGroup.add(branch);
    }

    // Hanging Silk Scroll + Crimson-Gold New Year Mizuhiki Wreath
    const scroll = new THREE.Mesh(
      new THREE.PlaneGeometry(1.15, 2.35),
      new THREE.MeshStandardMaterial({ color: '#f4ece0', roughness: 0.82 }),
    );
    scroll.position.set(0, 3.05, 0.04);
    const wreath = createChristmasWreath('#b82534');
    wreath.position.set(0, 3.15, 0.16);
    featureGroup.add(scroll, wreath);

    // GLSL Candles on Tokonoma
    const c1 = createGLSLCandle(0.24, 0.04, 4.2, candleMats);
    c1.position.set(-0.4, 0.24, 0.56);
    featureGroup.add(c1);
  } else {
    // ---- FIREPLACE / HEARTH ARCHITECTURE BY CULTURE ----
    // Turkish = Glazed Iznik Tile Columns + Hammered Copper Conical Ottoman Hearth Hood (Ocak)
    // European = Veined White Italian Carrara Marble Parisian Fireplace + Arched Baroque Gold Mirror
    // American = Rustic Red Brick Lodge Hearth + Heavy Timber Mantel
    if (culture === 'turkish') {
      // Sleek Contemporary Turkish Fireplace (Modern Bosphorus Yalı Style):
      // Warm honed travertine surround, delicate vertical Iznik ceramic inlay strips,
      // slim dark walnut mantel & clean modern plaster chimney breast with subtle recessed brass inlay!
      const travertineMat = new THREE.MeshStandardMaterial({
        color: '#e6d8c3',
        roughness: 0.58,
        bumpMap: getPlasterBump(),
        bumpScale: 0.01,
      });
      const iznikStripMat = new THREE.MeshPhysicalMaterial({
        map: getIznikTileTexture(0.5, 4),
        roughness: 0.14,
        clearcoat: 0.9,
      });

      const hearth = new THREE.Mesh(new THREE.BoxGeometry(2.76, 0.11, 0.78), travertineMat);
      hearth.position.set(0, 0.055, 0.39);
      hearth.receiveShadow = true;
      hearth.castShadow = true;
      featureGroup.add(hearth);

      // Clean Modern Travertine Legs with Slim Refined Iznik Ceramic Accent Strips
      const legL = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.54, 0.42), travertineMat);
      legL.position.set(-0.98, 0.87, 0.21);
      legL.castShadow = true;
      const legR = legL.clone();
      legR.position.x = 0.98;

      for (const sx of [-0.98, 0.98]) {
        const inlay = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.46, 0.025), iznikStripMat);
        inlay.position.set(sx, 0.87, 0.42);
        const rimL = new THREE.Mesh(new THREE.BoxGeometry(0.012, 1.48, 0.03), brassMat);
        rimL.position.set(sx - 0.075, 0.87, 0.42);
        const rimR = rimL.clone();
        rimR.position.x = sx + 0.075;
        featureGroup.add(inlay, rimL, rimR);
      }

      // Clean Travertine Lintel + Slim Modern Dark-Walnut Floating Mantel Shelf
      const lintel = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.28, 0.43), travertineMat);
      lintel.position.set(0, 1.72, 0.215);
      const shelf = new THREE.Mesh(new THREE.BoxGeometry(2.68, 0.09, 0.56), trimMat);
      shelf.position.set(0, 1.9, 0.28);
      shelf.castShadow = true;
      shelf.receiveShadow = true;
      const shelfBrassLip = new THREE.Mesh(new THREE.BoxGeometry(2.68, 0.014, 0.565), brassMat);
      shelfBrassLip.position.set(0, 1.855, 0.28);

      // Sleek, Minimalist Contemporary Chimney Breast (replaces bulky copper hood!)
      const chimneyH = roomH - 1.94;
      const chimney = new THREE.Mesh(
        new THREE.BoxGeometry(2.42, chimneyH, 0.34),
        travertineMat,
      );
      chimney.position.set(0, 1.94 + chimneyH / 2, 0.17);
      chimney.receiveShadow = true;

      // Subtle vertical architectural brass reveal strips framing the sleek chimney breast
      for (const bx of [-1.14, 1.14]) {
        const reveal = new THREE.Mesh(new THREE.BoxGeometry(0.016, chimneyH - 0.3, 0.018), brassMat);
        reveal.position.set(bx, 1.94 + chimneyH / 2, 0.342);
        featureGroup.add(reveal);
      }
      // Clean thin brass horizontal accent line above the wreath/mirror zone
      const topBrassLine = new THREE.Mesh(new THREE.BoxGeometry(2.28, 0.016, 0.018), brassMat);
      topBrassLine.position.set(0, 4.72, 0.342);

      featureGroup.add(legL, legR, lintel, shelf, shelfBrassLip, chimney, topBrassLine);

      const fireboxBack = new THREE.Mesh(
        new THREE.BoxGeometry(1.56, 1.52, 0.08),
        new THREE.MeshStandardMaterial({ color: '#171412', roughness: 0.94 }),
      );
      fireboxBack.position.set(0, 0.84, 0.11);
      featureGroup.add(fireboxBack);

      const fireObj = createVolumetricFireplaceLogsAndFire(fireMats);
      hearthLight = fireObj.light;
      featureGroup.add(fireObj.group);

      // Delicate Mantel Garland + Refined Turkish Objects (Turquoise Ceramic Vase, Minimal Brass Ewer & Candles)
      const garland = createMantelGarland(2.44);
      garland.position.set(0, 1.98, 0.45);
      featureGroup.add(garland);

      const vasePts = [
        new THREE.Vector2(0.052, 0),
        new THREE.Vector2(0.098, 0.14),
        new THREE.Vector2(0.082, 0.25),
        new THREE.Vector2(0.042, 0.34),
        new THREE.Vector2(0.056, 0.4),
      ];
      const iznikVase = new THREE.Mesh(
        new THREE.LatheGeometry(vasePts, 20),
        new THREE.MeshPhysicalMaterial({
          color: '#17838e',
          roughness: 0.14,
          clearcoat: 0.92,
        }),
      );
      iznikVase.position.set(-0.92, 1.945, 0.4);
      featureGroup.add(iznikVase);

      const copperEwer = new THREE.Mesh(new THREE.LatheGeometry(vasePts, 18), copperMat);
      copperEwer.scale.set(0.82, 0.84, 0.82);
      copperEwer.position.set(0.94, 1.945, 0.4);
      featureGroup.add(copperEwer);

      // Minimalist Brass Candlesticks with GLSL Teardrop Flames (cleanly clear of chimney face z = 0.34)
      [-0.6, 0.6].forEach((cx, i) => {
        const holder = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.05, 0.15, 14), brassMat);
        holder.position.set(cx, 2.02, 0.48);
        const candle = createGLSLCandle(0.24, 0.024, i * 2.1, candleMats);
        candle.position.set(cx, 2.095, 0.48);
        featureGroup.add(holder, candle);
      });

      // Refined Contemporary Circular Brass-Rimmed Mirror + Nazar Holiday Wreath mounted cleanly on flat chimney
      const modernMirror = new THREE.Mesh(
        new THREE.CircleGeometry(0.76, 48),
        new THREE.MeshPhysicalMaterial({ color: '#e8e0d2', metalness: 0.9, roughness: 0.08, clearcoat: 1 }),
      );
      modernMirror.position.set(0, 3.36, 0.365);
      const modernMirrorRing = new THREE.Mesh(new THREE.TorusGeometry(0.77, 0.022, 12, 48), brassMat);
      modernMirrorRing.position.set(0, 3.36, 0.372);

      const wreath = createChristmasWreath('#8c1a28');
      wreath.scale.setScalar(0.8);
      wreath.position.set(0, 3.36, 0.44);
      const nazarOuter = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11, 0.11, 0.026, 24),
        new THREE.MeshPhysicalMaterial({ color: '#103b96', roughness: 0.08, clearcoat: 1 }),
      );
      nazarOuter.rotation.x = Math.PI / 2;
      nazarOuter.position.set(0, 3.36, 0.485);
      const nazarWhite = new THREE.Mesh(
        new THREE.CylinderGeometry(0.068, 0.068, 0.03, 20),
        new THREE.MeshStandardMaterial({ color: '#f8f8f8', roughness: 0.15 }),
      );
      nazarWhite.rotation.x = Math.PI / 2;
      nazarWhite.position.set(0, 3.36, 0.489);
      const nazarLightBlue = new THREE.Mesh(
        new THREE.CylinderGeometry(0.044, 0.044, 0.033, 18),
        new THREE.MeshStandardMaterial({ color: '#38a7e8', roughness: 0.12 }),
      );
      nazarLightBlue.rotation.x = Math.PI / 2;
      nazarLightBlue.position.set(0, 3.36, 0.492);
      const nazarPupil = new THREE.Mesh(
        new THREE.CylinderGeometry(0.023, 0.023, 0.036, 16),
        new THREE.MeshStandardMaterial({ color: '#0c101c', roughness: 0.1 }),
      );
      nazarPupil.rotation.x = Math.PI / 2;
      nazarPupil.position.set(0, 3.36, 0.495);
      featureGroup.add(
        modernMirror,
        modernMirrorRing,
        wreath,
        nazarOuter,
        nazarWhite,
        nazarLightBlue,
        nazarPupil,
      );

      // Authentic Turkish Copper Tray Coffee Table (Bakır Sini Sehpa) with Double-Decker Çaydanlık, İnce Belli Tea, Baklava & Tangerines!
      const table = new THREE.Group();
      table.position.set(0.35, 0, 1.38);
      const walnut = new THREE.MeshStandardMaterial({ color: '#4b2d18', roughness: 0.56 });
      const top = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.042, 30), walnut);
      top.position.y = 0.45;
      top.castShadow = true;
      top.receiveShadow = true;
      const copperTray = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.43, 0.022, 30), brassMat);
      copperTray.position.y = 0.48;
      table.add(top, copperTray, createContactShadowMesh(0.62, 0.62, 0.56));

      for (let l = 0; l < 3; l++) {
        const a = (l / 3) * Math.PI * 2;
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.018, 0.45, 8), walnut);
        leg.position.set(Math.cos(a) * 0.3, 0.225, Math.sin(a) * 0.3);
        table.add(leg);
      }

      // Iconic Two-Tier Turkish Tea Kettle (Çift Katlı Bakır Çaydanlık!)
      const kettleBot = new THREE.Mesh(new THREE.SphereGeometry(0.11, 18, 14), copperMat);
      kettleBot.scale.set(1, 0.78, 1);
      kettleBot.position.set(-0.18, 0.565, -0.08);
      const kettleTop = new THREE.Mesh(new THREE.SphereGeometry(0.082, 16, 12), copperMat);
      kettleTop.scale.set(1, 0.76, 1);
      kettleTop.position.set(-0.18, 0.695, -0.08);
      const kettleLid = new THREE.Mesh(new THREE.SphereGeometry(0.02, 10, 10), brassMat);
      kettleLid.position.set(-0.18, 0.765, -0.08);
      const kettleSpout = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.018, 0.11, 8), copperMat);
      kettleSpout.rotation.z = -0.85;
      kettleSpout.position.set(-0.08, 0.71, -0.08);
      table.add(kettleBot, kettleTop, kettleLid, kettleSpout);

      // 2 Authentic Turkish Tulip Tea Glasses (İnce Belli) on Brass Saucers
      const glassMat = new THREE.MeshPhysicalMaterial({
        color: '#8f1a10',
        roughness: 0.1,
        metalness: 0.05,
        clearcoat: 1,
        transparent: true,
        opacity: 0.88,
      });
      const teaPts = [
        new THREE.Vector2(0.028, 0),
        new THREE.Vector2(0.036, 0.035),
        new THREE.Vector2(0.024, 0.075),
        new THREE.Vector2(0.035, 0.115),
      ];
      const teaGeo = new THREE.LatheGeometry(teaPts, 16);
      for (const [tx, tz] of [[-0.08, 0.16], [0.16, 0.14]]) {
        const saucer = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.044, 0.012, 18), brassMat);
        saucer.position.set(tx, 0.495, tz);
        const glassMesh = new THREE.Mesh(teaGeo, glassMat);
        glassMesh.position.set(tx, 0.502, tz);
        table.add(saucer, glassMesh);
      }

      // Plate of Golden Pistachio Baklava + Bowl of Winter Tangerines (Mandalina)
      const baklavaPlate = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11, 0.085, 0.012, 18),
        new THREE.MeshStandardMaterial({ color: '#f3ece0', roughness: 0.25 }),
      );
      baklavaPlate.position.set(0.22, 0.496, -0.14);
      table.add(baklavaPlate);
      const pastryMat = new THREE.MeshStandardMaterial({ color: '#c4832c', roughness: 0.52 });
      const pistachioMat = new THREE.MeshStandardMaterial({ color: '#588a2e', roughness: 0.78 });
      for (const [bx, bz] of [[0.18, -0.16], [0.25, -0.15], [0.21, -0.1]]) {
        const piece = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.028, 0.048), pastryMat);
        piece.rotation.y = Math.PI / 4;
        piece.position.set(bx, 0.516, bz);
        const dust = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.02, 0.006, 8), pistachioMat);
        dust.position.set(bx, 0.532, bz);
        table.add(piece, dust);
      }

      const mandMat = new THREE.MeshStandardMaterial({ color: '#e87817', roughness: 0.48 });
      for (const [mx, my, mz] of [
        [0.04, 0.525, -0.19],
        [0.11, 0.525, -0.22],
        [0.08, 0.585, -0.2],
      ]) {
        const m = new THREE.Mesh(new THREE.SphereGeometry(0.042, 12, 12), mandMat);
        m.scale.set(1.12, 0.86, 1.12);
        m.position.set(mx, my, mz);
        table.add(m);
      }

      featureGroup.add(table);
    } else {
      // ---- EUROPEAN CARRARA MARBLE PARISIAN FIREPLACE vs AMERICAN RED BRICK HEARTH ----
      const surroundMat =
        culture === 'american'
          ? new THREE.MeshStandardMaterial({ map: getBrickTexture(), roughness: 0.88 })
          : new THREE.MeshPhysicalMaterial({
              map: getCarraraMarbleTexture(),
              roughness: 0.24,
              clearcoat: 0.55,
              clearcoatRoughness: 0.25,
            });

      const mantelMat =
        culture === 'american'
          ? new THREE.MeshStandardMaterial({ color: '#593922', roughness: 0.82 })
          : surroundMat;

      const hearth = new THREE.Mesh(new THREE.BoxGeometry(2.78, 0.12, 0.8), surroundMat);
      hearth.position.set(0, 0.06, 0.4);
      hearth.receiveShadow = true;
      hearth.castShadow = true;
      featureGroup.add(hearth);

      const legL = new THREE.Mesh(new THREE.BoxGeometry(0.44, 1.56, 0.44), surroundMat);
      legL.position.set(-0.98, 0.88, 0.22);
      legL.castShadow = true;
      const legR = legL.clone();
      legR.position.x = 0.98;
      const lintel = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.32, 0.46), surroundMat);
      lintel.position.set(0, 1.72, 0.23);
      const shelf = new THREE.Mesh(new THREE.BoxGeometry(2.74, 0.14, 0.58), mantelMat);
      shelf.position.set(0, 1.94, 0.29);
      shelf.castShadow = true;
      shelf.receiveShadow = true;

      const chimney = new THREE.Mesh(
        new THREE.BoxGeometry(2.48, roomH - 1.98, 0.34),
        culture === 'american' ? surroundMat : wallMat,
      );
      chimney.position.set(0, 1.98 + (roomH - 1.98) / 2, 0.17);
      chimney.receiveShadow = true;
      featureGroup.add(legL, legR, lintel, shelf, chimney);

      // European Carved Corbel Brackets under marble mantel
      if (culture === 'european') {
        for (const cx of [-0.96, 0.96]) {
          const corbel = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.34, 0.16), surroundMat);
          corbel.position.set(cx, 1.66, 0.48);
          featureGroup.add(corbel);
        }
      }

      const fireboxBack = new THREE.Mesh(
        new THREE.BoxGeometry(1.56, 1.52, 0.08),
        new THREE.MeshStandardMaterial({ color: '#171412', roughness: 0.94 }),
      );
      fireboxBack.position.set(0, 0.84, 0.11);
      featureGroup.add(fireboxBack);

      const fireObj = createVolumetricFireplaceLogsAndFire(fireMats);
      hearthLight = fireObj.light;
      featureGroup.add(fireObj.group);

      // Mantelpiece Garland & Classic Christmas Stockings
      const garland = createMantelGarland(2.55);
      garland.position.set(0, 2.03, 0.44);
      featureGroup.add(garland);

      const stockingSet =
        culture === 'american'
          ? ['#a81e28', '#1d5438', '#a81e28']
          : ['#f5efe4', '#7c1c28', '#1e4d34'];
      stockingSet.forEach((col, i) => {
        const st = createStocking(col);
        st.position.set(-0.76 + i * 0.76, 1.9, 0.59);
        featureGroup.add(st);
      });

      // Brass Candlesticks with GLSL Teardrop Flames
      [-1.08, -0.86, 0.86, 1.08].forEach((cx, i) => {
        const holder = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.056, 0.16, 14), brassMat);
        holder.position.set(cx, 2.09, 0.48);
        const candle = createGLSLCandle(Math.abs(cx) > 0.95 ? 0.28 : 0.2, 0.025, i * 1.9, candleMats);
        candle.position.set(cx, 2.17, 0.48);
        featureGroup.add(holder, candle);
      });

      if (culture === 'european') {
        // Tall Arched Parisian Gilded Baroque Mirror + Wooden Nutcracker Soldier on Marble Mantel!
        const mirrorBg = new THREE.Mesh(
          new THREE.PlaneGeometry(1.56, 2.15),
          new THREE.MeshPhysicalMaterial({ color: '#e6e3dc', metalness: 0.92, roughness: 0.07, clearcoat: 1 }),
        );
        mirrorBg.position.set(0, 3.25, 0.37);
        const mirrorFrame = createWallFrameMoulding(1.66, 2.25, brassMat);
        mirrorFrame.position.set(0, 3.25, 0.38);
        const crownCrest = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.036, 10, 24, Math.PI), brassMat);
        crownCrest.position.set(0, 4.38, 0.39);
        const wreath = createChristmasWreath('#1f5236');
        wreath.position.set(0, 3.35, 0.49);
        featureGroup.add(mirrorBg, mirrorFrame, crownCrest, wreath);

        // Classic German/Viennese Wooden Nutcracker Figurine standing on right corner of mantel
        const nut = new THREE.Group();
        nut.position.set(0.62, 2.01, 0.46);
        const nutCoat = new THREE.Mesh(
          new THREE.CylinderGeometry(0.048, 0.055, 0.16, 10),
          new THREE.MeshStandardMaterial({ color: '#9c1c28', roughness: 0.45 }),
        );
        nutCoat.position.y = 0.16;
        const nutLegs = new THREE.Mesh(
          new THREE.CylinderGeometry(0.04, 0.042, 0.09, 10),
          new THREE.MeshStandardMaterial({ color: '#1a2740', roughness: 0.5 }),
        );
        nutLegs.position.y = 0.045;
        const nutHead = new THREE.Mesh(
          new THREE.SphereGeometry(0.046, 12, 12),
          new THREE.MeshStandardMaterial({ color: '#f0cbb0', roughness: 0.55 }),
        );
        nutHead.position.y = 0.28;
        const nutHat = new THREE.Mesh(
          new THREE.CylinderGeometry(0.05, 0.044, 0.1, 12),
          new THREE.MeshStandardMaterial({ color: '#1b1b1d', roughness: 0.4 }),
        );
        nutHat.position.y = 0.35;
        nut.add(nutLegs, nutCoat, nutHead, nutHat);
        featureGroup.add(nut);

        // Parisian Brass & Marble Bistro Side Table with Hot Cocoa & Gingerbread Cookies!
        const bistro = new THREE.Group();
        bistro.position.set(0.55, 0, 1.38);
        const marbleTop = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.035, 28), surroundMat);
        marbleTop.position.y = 0.56;
        marbleTop.castShadow = true;
        const bStem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.032, 0.54, 12), brassMat);
        bStem.position.y = 0.28;
        const bFoot = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.25, 0.03, 20), brassMat);
        bFoot.position.y = 0.015;
        bistro.add(marbleTop, bStem, bFoot, createContactShadowMesh(0.42, 0.42, 0.42));

        const mugMat = new THREE.MeshStandardMaterial({ color: '#faf6ee', roughness: 0.22 });
        const cocoaMat = new THREE.MeshStandardMaterial({ color: '#472515', roughness: 0.2 });
        for (const [mx, mz] of [[-0.12, 0.08], [0.1, 0.12]]) {
          const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.038, 0.095, 14), mugMat);
          mug.position.set(mx, 0.625, mz);
          const liquid = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.01, 12), cocoaMat);
          liquid.position.set(mx, 0.67, mz);
          bistro.add(mug, liquid);
        }
        const cookiePlate = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.09, 0.012, 18), mugMat);
        cookiePlate.position.set(0.04, 0.585, -0.14);
        const cookieMat = new THREE.MeshStandardMaterial({ color: '#8f5228', roughness: 0.78 });
        for (const [cx, cz] of [[0.01, -0.16], [0.07, -0.14], [0.04, -0.1]]) {
          const c = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.012, 10), cookieMat);
          c.position.set(cx, 0.598, cz);
          bistro.add(c);
        }
        bistro.add(cookiePlate);
        featureGroup.add(bistro);
      } else {
        // American Round Brass Mirror + Crimson Ribbon Wreath
        const mirrorGlass = new THREE.Mesh(
          new THREE.CircleGeometry(0.86, 48),
          new THREE.MeshPhysicalMaterial({ color: '#e6dfd2', metalness: 0.92, roughness: 0.08, clearcoat: 1 }),
        );
        mirrorGlass.position.set(0, 3.45, 0.38);
        const mirrorFrame = new THREE.Mesh(new THREE.TorusGeometry(0.88, 0.042, 12, 48), brassMat);
        mirrorFrame.position.set(0, 3.45, 0.395);
        const wreath = createChristmasWreath('#a81e28');
        wreath.position.set(0, 3.45, 0.49);
        featureGroup.add(mirrorFrame, mirrorGlass, wreath);
      }
    }
  }

  // Wall Sconce on left corner (Registered in lightTargets so Room Lights switch smoothly turns it off!)
  const sconce = new THREE.Group();
  sconce.position.set(-1.35, 3.8, wallZ + 0.06);
  const backplate = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.03, 18), brassMat);
  backplate.rotation.x = Math.PI / 2;
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.24, 8), brassMat);
  arm.rotation.x = Math.PI / 2;
  arm.position.z = 0.12;
  const sconceShadeMat = new THREE.MeshStandardMaterial({
    color: culture === 'turkish' ? '#ffd894' : '#fff6e0',
    emissive: culture === 'turkish' ? '#ff9d3b' : '#ffd584',
    emissiveIntensity: 1.25,
    roughness: 0.32,
  });
  lightTargets.emissives.push({ mat: sconceShadeMat, baseIntensity: 1.25 });
  const shade = new THREE.Mesh(new THREE.SphereGeometry(0.13, 16, 16), sconceShadeMat);
  shade.position.set(0, 0.1, 0.22);
  const sconceLight = new THREE.PointLight('#ffdca0', 1.45, 6.5, 1.8);
  sconceLight.position.set(0, 0.12, 0.35);
  lightTargets.lights.push({ light: sconceLight, baseIntensity: 1.45 });
  sconce.add(backplate, arm, shade, sconceLight);
  group.add(sconce);

  group.add(featureGroup);

  // Full 4-wall architectural enclosure + illuminated adjoining dining room + cultural furniture!
  group.add(
    buildEnclosedRoomAndFurnishings(culture, wallMat, trimMat, floorMat, brassMat, roomH, lightTargets),
  );

  const update = (elapsed: number, roomLightFactor = 1) => {
    for (const m of fireMats) m.uniforms.uTime.value = elapsed;
    for (const m of candleMats) m.uniforms.uTime.value = elapsed;
    for (const m of snowMats) m.uniforms.uTime.value = elapsed;
    for (const m of shaftMats) m.uniforms.uTime.value = elapsed;
    cityscape.updateSmoke(elapsed);

    // Smoothly dim/extinguish all interior room lamps (sconce, mosaic/floor lamp, console lamp, adjoining room pendant)
    for (const item of lightTargets.lights) {
      item.light.intensity = item.baseIntensity * roomLightFactor;
    }
    for (const item of lightTargets.emissives) {
      item.mat.emissiveIntensity = item.baseIntensity * roomLightFactor;
    }

    if (hearthLight) {
      const flicker =
        1.0 +
        Math.sin(elapsed * 7.4) * 0.1 +
        Math.sin(elapsed * 14.2) * 0.06 +
        Math.cos(elapsed * 21.5) * 0.04;
      const baseHearth = culture === 'asian' ? 3.5 : 4.4;
      hearthLight.intensity = baseHearth * (0.38 + 0.62 * roomLightFactor) * flicker;
    }
  };

  const dispose = () => {
    group.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.Points) {
        obj.geometry.dispose();
        if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
        else obj.material.dispose();
      }
    });
  };

  return { group, groundMesh, update, dispose };
}
