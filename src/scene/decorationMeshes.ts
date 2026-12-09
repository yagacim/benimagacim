import * as THREE from 'three';
import { COLOR_PRESETS } from '../../shared/catalog';
import type { DecorationPublic } from '../../shared/types';
import { createContactShadowMesh } from './lightingStudio';

let sharedGlowTexture: THREE.CanvasTexture | null = null;
const candyTextureCache = new Map<string, THREE.CanvasTexture>();
let postcardTexture: THREE.CanvasTexture | null = null;

export function getGlowTexture(): THREE.CanvasTexture {
  if (sharedGlowTexture) return sharedGlowTexture;
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2);
    grad.addColorStop(0, 'rgba(255, 250, 235, 1)');
    grad.addColorStop(0.28, 'rgba(255, 226, 160, 0.72)');
    grad.addColorStop(0.62, 'rgba(255, 194, 110, 0.16)');
    grad.addColorStop(1, 'rgba(255, 180, 90, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  sharedGlowTexture = new THREE.CanvasTexture(canvas);
  sharedGlowTexture.needsUpdate = true;
  return sharedGlowTexture;
}

function getCandyStripeTexture(primaryHex: string, accentHex: string): THREE.CanvasTexture {
  const key = `${primaryHex}_${accentHex}`;
  const cached = candyTextureCache.get(key);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = accentHex;
    ctx.fillRect(0, 0, 128, 128);
    ctx.fillStyle = primaryHex;
    for (let i = -128; i < 256; i += 32) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + 15, 0);
      ctx.lineTo(i + 143, 128);
      ctx.lineTo(i + 128, 128);
      ctx.closePath();
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  candyTextureCache.set(key, tex);
  return tex;
}

function getPostcardTexture(): THREE.CanvasTexture {
  if (postcardTexture) return postcardTexture;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 180;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#faf3e5';
  ctx.fillRect(0, 0, 256, 180);
  // Vintage airmail border stripes
  ctx.strokeStyle = '#8f1f2b';
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, 240, 164);
  // Divider & lines
  ctx.strokeStyle = '#c4b196';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(128, 24);
  ctx.lineTo(128, 156);
  ctx.stroke();
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(142, 76 + i * 20);
    ctx.lineTo(234, 76 + i * 20);
    ctx.stroke();
  }
  // Postage stamp
  ctx.fillStyle = '#1f4f35';
  ctx.fillRect(194, 22, 38, 42);
  ctx.fillStyle = '#e5be63';
  ctx.beginPath();
  ctx.arc(213, 43, 9, 0, Math.PI * 2);
  ctx.fill();
  // Evergreen motif on left
  ctx.fillStyle = '#1e4b32';
  ctx.beginPath();
  ctx.moveTo(68, 38);
  ctx.lineTo(36, 128);
  ctx.lineTo(100, 128);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#6b4226';
  ctx.fillRect(62, 128, 12, 18);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  postcardTexture = tex;
  return tex;
}

function createStarShape(outerRadius: number, innerRadius: number, points = 5): THREE.Shape {
  const shape = new THREE.Shape();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerRadius : innerRadius;
    const angle = (i * Math.PI) / points - Math.PI / 2;
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  return shape;
}

function createHeartShape(scale = 1): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(0, 0.25 * scale);
  s.bezierCurveTo(0, 0.25 * scale, -0.05 * scale, 0.55 * scale, -0.35 * scale, 0.55 * scale);
  s.bezierCurveTo(-0.75 * scale, 0.55 * scale, -0.75 * scale, 0.05 * scale, -0.75 * scale, 0.05 * scale);
  s.bezierCurveTo(-0.75 * scale, -0.3 * scale, -0.35 * scale, -0.62 * scale, 0, -0.82 * scale);
  s.bezierCurveTo(0.35 * scale, -0.62 * scale, 0.75 * scale, -0.3 * scale, 0.75 * scale, 0.05 * scale);
  s.bezierCurveTo(0.75 * scale, 0.05 * scale, 0.75 * scale, 0.55 * scale, 0.35 * scale, 0.55 * scale);
  s.bezierCurveTo(0.1 * scale, 0.55 * scale, 0, 0.25 * scale, 0, 0.25 * scale);
  return s;
}

function createRibbonBow(colorHex: string, scale = 1): THREE.Group {
  const bow = new THREE.Group();
  const mat = new THREE.MeshPhysicalMaterial({
    color: colorHex,
    roughness: 0.42,
    metalness: 0.14,
    sheen: 0.65,
    sheenRoughness: 0.45,
  });

  const loopGeo = new THREE.TorusGeometry(0.095 * scale, 0.03 * scale, 10, 18);
  const left = new THREE.Mesh(loopGeo, mat);
  left.position.set(-0.082 * scale, 0.03 * scale, 0);
  left.rotation.set(0.25, 0.35, 0.52);
  left.scale.set(1.25, 0.85, 0.65);

  const right = new THREE.Mesh(loopGeo, mat);
  right.position.set(0.082 * scale, 0.03 * scale, 0);
  right.rotation.set(0.25, -0.35, -0.52);
  right.scale.set(1.25, 0.85, 0.65);

  const knot = new THREE.Mesh(new THREE.SphereGeometry(0.042 * scale, 12, 12), mat);
  bow.add(left, right, knot);
  return bow;
}

function addOrnamentCap(group: THREE.Group, topY: number) {
  const brassMat = new THREE.MeshStandardMaterial({
    color: '#d9ae54',
    metalness: 0.88,
    roughness: 0.2,
  });
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.052, 0.05, 14), brassMat);
  cap.position.y = topY;
  group.add(cap);

  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.009, 8, 16), brassMat);
  ring.position.y = topY + 0.044;
  group.add(ring);

  // Fine hanging gold cord
  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.09, 6), brassMat);
  cord.position.y = topY + 0.095;
  group.add(cord);
}

export function buildDecorationMesh(
  item: DecorationPublic,
  showUnreadGlow: boolean,
): THREE.Group {
  const root = new THREE.Group();
  const primary = COLOR_PRESETS[item.color] ?? COLOR_PRESETS.burgundy;
  const accent = COLOR_PRESETS[item.accentColor] ?? COLOR_PRESETS.gold;

  const mainMat = new THREE.MeshPhysicalMaterial({
    color: primary.hex,
    emissive: primary.emissive,
    emissiveIntensity: 0.16,
    roughness: 0.24,
    metalness: 0.32,
    clearcoat: 0.72,
    clearcoatRoughness: 0.14,
  });

  const mattePaperMat = new THREE.MeshStandardMaterial({
    color: primary.hex,
    roughness: 0.76,
    metalness: 0.04,
  });

  const accentMat = new THREE.MeshPhysicalMaterial({
    color: accent.hex,
    emissive: accent.emissive,
    emissiveIntensity: 0.14,
    roughness: 0.28,
    metalness: 0.48,
    clearcoat: 0.5,
  });

  const brassMat = new THREE.MeshStandardMaterial({
    color: '#d9ae54',
    emissive: '#382506',
    emissiveIntensity: 0.18,
    metalness: 0.88,
    roughness: 0.2,
  });

  const porcelainMat = new THREE.MeshPhysicalMaterial({
    color: '#f8f4ec',
    roughness: 0.22,
    metalness: 0.04,
    clearcoat: 0.85,
  });

  switch (item.kind) {
    // ================= 13 ORNAMENTS =================
    case 'bauble': {
      const glassMat = new THREE.MeshPhysicalMaterial({
        color: primary.hex,
        emissive: primary.emissive,
        emissiveIntensity: 0.22,
        roughness: 0.1,
        metalness: 0.48,
        clearcoat: 1.0,
        clearcoatRoughness: 0.06,
      });
      const sphere = new THREE.Mesh(new THREE.SphereGeometry(0.165, 24, 24), glassMat);
      root.add(sphere);

      // Filigree equator band & beaded trim
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.167, 0.012, 8, 30), accentMat);
      band.rotation.x = Math.PI / 2;
      root.add(band);

      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const bead = new THREE.Mesh(new THREE.SphereGeometry(0.016, 8, 8), brassMat);
        bead.position.set(Math.cos(a) * 0.168, 0, Math.sin(a) * 0.168);
        root.add(bead);
      }

      addOrnamentCap(root, 0.172);
      break;
    }

    case 'finial': {
      // Vintage European heirloom teardrop finial ornament
      const pts = [
        new THREE.Vector2(0.002, -0.28),
        new THREE.Vector2(0.022, -0.18),
        new THREE.Vector2(0.075, -0.09),
        new THREE.Vector2(0.135, -0.01),
        new THREE.Vector2(0.115, 0.07),
        new THREE.Vector2(0.058, 0.12),
        new THREE.Vector2(0.072, 0.16),
        new THREE.Vector2(0.035, 0.21),
      ];
      const finialGeo = new THREE.LatheGeometry(pts, 24);
      const finial = new THREE.Mesh(finialGeo, mainMat);
      root.add(finial);

      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.132, 0.014, 8, 24), accentMat);
      collar.rotation.x = Math.PI / 2;
      collar.position.y = -0.01;
      root.add(collar);

      addOrnamentCap(root, 0.215);
      break;
    }

    case 'nutcracker': {
      // Classic European Wooden Nutcracker Soldier
      const bootMat = new THREE.MeshStandardMaterial({ color: '#1b1a1d', roughness: 0.45 });
      const skinMat = new THREE.MeshStandardMaterial({ color: '#f3d5bc', roughness: 0.6 });
      const whiteMat = new THREE.MeshStandardMaterial({ color: '#f7f3eb', roughness: 0.65 });

      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 0.03, 14), brassMat);
      base.position.y = -0.22;
      const legL = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.024, 0.13, 10), bootMat);
      legL.position.set(-0.03, -0.14, 0);
      const legR = legL.clone();
      legR.position.x = 0.03;

      const tunic = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.07, 0.17, 14), mainMat);
      tunic.position.y = -0.01;

      const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.024, 14), bootMat);
      belt.position.y = -0.04;
      const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.03, 0.02), brassMat);
      buckle.position.set(0, -0.04, 0.064);

      const armL = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.02, 0.14, 8), mainMat);
      armL.position.set(-0.08, -0.01, 0);
      const armR = armL.clone();
      armR.position.x = 0.08;

      // Gold epaulets
      const epL = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 10), accentMat);
      epL.position.set(-0.078, 0.065, 0);
      const epR = epL.clone();
      epR.position.x = 0.078;

      const head = new THREE.Mesh(new THREE.SphereGeometry(0.06, 14, 14), skinMat);
      head.position.y = 0.12;
      const beard = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.08, 10), whiteMat);
      beard.rotation.x = Math.PI;
      beard.position.set(0, 0.08, 0.045);

      const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.056, 0.12, 14), bootMat);
      hat.position.y = 0.21;
      const hatBand = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.022, 14), brassMat);
      hatBand.position.y = 0.165;

      root.add(base, legL, legR, tunic, belt, buckle, armL, armR, epL, epR, head, beard, hat, hatBand);
      addOrnamentCap(root, 0.275);
      break;
    }

    case 'pinecone': {
      // Layered gilded glass pinecone
      const layers = 6;
      for (let l = 0; l < layers; l++) {
        const u = l / (layers - 1);
        const y = -0.15 + u * 0.28;
        const ringR = Math.sin(u * Math.PI * 0.85 + 0.25) * 0.095;
        const count = Math.max(5, Math.round(7 + Math.sin(u * Math.PI) * 4));
        for (let i = 0; i < count; i++) {
          const a = (i / count) * Math.PI * 2 + l * 0.5;
          const scale = new THREE.Mesh(
            new THREE.ConeGeometry(0.042, 0.085, 6),
            l % 2 === 0 ? mainMat : accentMat,
          );
          scale.position.set(Math.cos(a) * ringR, y, Math.sin(a) * ringR);
          scale.rotation.z = -Math.cos(a) * 0.6;
          scale.rotation.x = Math.sin(a) * 0.6;
          root.add(scale);
        }
      }
      addOrnamentCap(root, 0.18);
      break;
    }

    case 'angel': {
      // Porcelain & Brass European Angel
      const gown = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.26, 18), porcelainMat);
      gown.position.y = -0.06;
      const sash = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.012, 8, 18), accentMat);
      sash.rotation.x = Math.PI / 2;
      sash.position.y = 0.01;
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.056, 16, 16), porcelainMat);
      head.position.y = 0.11;
      const halo = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.01, 8, 20), brassMat);
      halo.rotation.x = Math.PI / 2 - 0.18;
      halo.position.set(0, 0.185, -0.01);

      // Sculpted brass wings
      const wingGeo = new THREE.BoxGeometry(0.14, 0.18, 0.018);
      const wingL = new THREE.Mesh(wingGeo, brassMat);
      wingL.position.set(-0.095, 0.03, -0.045);
      wingL.rotation.set(0.15, -0.45, 0.35);
      const wingR = new THREE.Mesh(wingGeo, brassMat);
      wingR.position.set(0.095, 0.03, -0.045);
      wingR.rotation.set(0.15, 0.45, -0.35);

      root.add(gown, sash, head, halo, wingL, wingR);
      addOrnamentCap(root, 0.2);
      break;
    }

    case 'reindeer': {
      // Nordic Brass Reindeer Medallion
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.016, 10, 32), brassMat);
      const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.09, 6, 10), mainMat);
      body.rotation.z = Math.PI / 2;
      body.position.set(0, -0.03, 0);
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.028, 0.09, 8), mainMat);
      neck.position.set(0.055, 0.03, 0);
      neck.rotation.z = -0.35;
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.034, 10, 10), mainMat);
      head.scale.set(1.3, 0.9, 0.85);
      head.position.set(0.085, 0.07, 0);
      const antL = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.008, 0.09, 6), brassMat);
      antL.position.set(0.065, 0.12, 0.018);
      antL.rotation.z = 0.4;
      const antR = antL.clone();
      antR.position.z = -0.018;
      const bow = createRibbonBow(accent.hex, 0.65);
      bow.position.set(0, 0.165, 0.015);
      root.add(ring, body, neck, head, antL, antR, bow);
      break;
    }

    case 'candycane': {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, -0.21, 0),
        new THREE.Vector3(0, 0.08, 0),
        new THREE.Vector3(0.03, 0.17, 0),
        new THREE.Vector3(0.1, 0.18, 0),
        new THREE.Vector3(0.14, 0.11, 0),
      ]);
      const tex = getCandyStripeTexture(primary.hex, accent.hex);
      const caneMat = new THREE.MeshPhysicalMaterial({
        map: tex,
        roughness: 0.18,
        clearcoat: 0.9,
      });
      const cane = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.038, 12, false), caneMat);
      cane.position.x = -0.05;
      const bow = createRibbonBow(primary.hex, 0.65);
      bow.position.set(-0.04, 0.05, 0.042);
      root.add(cane, bow);
      break;
    }

    case 'snowman': {
      const bottom = new THREE.Mesh(new THREE.SphereGeometry(0.13, 18, 18), porcelainMat);
      bottom.position.y = -0.085;
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.092, 18, 18), porcelainMat);
      head.position.y = 0.085;
      const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.084, 0.022, 8, 18), accentMat);
      scarf.position.y = 0.01;
      scarf.rotation.x = Math.PI / 2;
      const nose = new THREE.Mesh(
        new THREE.ConeGeometry(0.018, 0.08, 8),
        new THREE.MeshStandardMaterial({ color: '#d96b27', roughness: 0.4 }),
      );
      nose.position.set(0, 0.085, 0.1);
      nose.rotation.x = Math.PI / 2;
      const coalMat = new THREE.MeshStandardMaterial({ color: '#1c1917', roughness: 0.5 });
      const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 8), coalMat);
      eyeL.position.set(-0.032, 0.118, 0.082);
      const eyeR = eyeL.clone();
      eyeR.position.x = 0.032;
      const hatBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.088, 0.016, 14), coalMat);
      hatBrim.position.y = 0.165;
      const hatTop = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.06, 0.085, 14), coalMat);
      hatTop.position.y = 0.21;
      root.add(bottom, head, scarf, nose, eyeL, eyeR, hatBrim, hatTop);
      break;
    }

    case 'bell': {
      const points = [
        new THREE.Vector2(0.02, 0.15),
        new THREE.Vector2(0.075, 0.11),
        new THREE.Vector2(0.1, -0.02),
        new THREE.Vector2(0.155, -0.13),
        new THREE.Vector2(0.17, -0.15),
      ];
      const bell = new THREE.Mesh(new THREE.LatheGeometry(points, 24), brassMat);
      bell.material.side = THREE.DoubleSide;
      const clapper = new THREE.Mesh(new THREE.SphereGeometry(0.042, 12, 12), brassMat);
      clapper.position.y = -0.15;
      const bow = createRibbonBow(accent.hex, 0.85);
      bow.position.set(0, 0.15, 0.035);
      root.add(bell, clapper, bow);
      break;
    }

    case 'heart': {
      const geo = new THREE.ExtrudeGeometry(createHeartShape(0.26), {
        depth: 0.07,
        bevelEnabled: true,
        bevelThickness: 0.032,
        bevelSize: 0.026,
        bevelSegments: 4,
      });
      geo.center();
      root.add(new THREE.Mesh(geo, mainMat));
      addOrnamentCap(root, 0.165);
      break;
    }

    case 'snowflake': {
      const flakeMat = new THREE.MeshPhysicalMaterial({
        color: primary.hex,
        emissive: accent.emissive,
        emissiveIntensity: 0.35,
        roughness: 0.12,
        metalness: 0.65,
        clearcoat: 1.0,
      });
      for (let i = 0; i < 3; i++) {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.028, 0.022), flakeMat);
        bar.rotation.z = (i * Math.PI) / 3;
        root.add(bar);
      }
      root.add(new THREE.Mesh(new THREE.OctahedronGeometry(0.065, 0), brassMat));
      addOrnamentCap(root, 0.17);
      break;
    }

    case 'gingerbread': {
      const cookieMat = new THREE.MeshStandardMaterial({ color: '#a85f2e', roughness: 0.8 });
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.08, 14, 14), cookieMat);
      head.scale.set(1, 1, 0.42);
      head.position.y = 0.11;
      const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.084, 0.15, 12), cookieMat);
      torso.scale.set(1, 1, 0.42);
      torso.position.y = -0.02;
      const arms = new THREE.Mesh(new THREE.CapsuleGeometry(0.028, 0.18, 6, 10), cookieMat);
      arms.rotation.z = Math.PI / 2;
      arms.position.y = 0.02;
      const legL = new THREE.Mesh(new THREE.CapsuleGeometry(0.03, 0.085, 6, 10), cookieMat);
      legL.position.set(-0.044, -0.13, 0);
      legL.rotation.z = 0.16;
      const legR = legL.clone();
      legR.position.x = 0.044;
      legR.rotation.z = -0.16;
      root.add(head, torso, arms, legL, legR);

      for (const y of [0.02, -0.04]) {
        const btn = new THREE.Mesh(new THREE.SphereGeometry(0.016, 8, 8), porcelainMat);
        btn.position.set(0, y, 0.04);
        root.add(btn);
      }
      break;
    }

    case 'stocking': {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.062, 0.21, 14), mattePaperMat);
      leg.position.y = 0.03;
      const foot = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.1, 8, 12), mattePaperMat);
      foot.rotation.z = Math.PI / 2;
      foot.position.set(0.06, -0.09, 0);
      const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.032, 10, 18), porcelainMat);
      cuff.rotation.x = Math.PI / 2;
      cuff.position.y = 0.138;
      root.add(leg, foot, cuff);
      break;
    }

    // ================= 8 WRAPPED GIFTS (on floor y = 0) =================
    case 'classic_box': {
      const w = 0.5;
      const h = 0.4;
      const d = 0.5;
      const box = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mattePaperMat);
      box.position.y = h / 2;
      box.castShadow = true;
      box.receiveShadow = true;
      const lid = new THREE.Mesh(new THREE.BoxGeometry(w + 0.04, 0.08, d + 0.04), mattePaperMat);
      lid.position.y = h + 0.02;
      lid.castShadow = true;
      const rib1 = new THREE.Mesh(new THREE.BoxGeometry(w + 0.055, h + 0.07, 0.075), accentMat);
      rib1.position.y = h / 2 + 0.02;
      const rib2 = new THREE.Mesh(new THREE.BoxGeometry(0.075, h + 0.07, d + 0.055), accentMat);
      rib2.position.y = h / 2 + 0.02;
      const bow = createRibbonBow(accent.hex, 1.35);
      bow.position.y = h + 0.085;
      root.add(box, lid, rib1, rib2, bow);
      break;
    }

    case 'tall_box': {
      const w = 0.4;
      const h = 0.64;
      const d = 0.4;
      const box = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mattePaperMat);
      box.position.y = h / 2;
      box.castShadow = true;
      const rib1 = new THREE.Mesh(new THREE.BoxGeometry(w + 0.028, h + 0.028, 0.068), accentMat);
      rib1.position.y = h / 2;
      const rib2 = new THREE.Mesh(new THREE.BoxGeometry(0.068, h + 0.028, d + 0.028), accentMat);
      rib2.position.y = h / 2;
      const bow = createRibbonBow(accent.hex, 1.2);
      bow.position.y = h + 0.045;
      root.add(box, rib1, rib2, bow);
      break;
    }

    case 'round_hatbox': {
      const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.34, 28), mattePaperMat);
      cyl.position.y = 0.17;
      cyl.castShadow = true;
      const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.285, 0.285, 0.075, 28), accentMat);
      lid.position.y = 0.35;
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.265, 0.265, 0.065, 28), accentMat);
      band.position.y = 0.17;
      const bow = createRibbonBow(primary.hex, 1.2);
      bow.position.y = 0.42;
      root.add(cyl, lid, band, bow);
      break;
    }

    case 'stacked_duo': {
      // Bottom larger box + slightly rotated smaller box on top
      const b1 = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.32, 0.56), mattePaperMat);
      b1.position.y = 0.16;
      b1.castShadow = true;
      const r1a = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.33, 0.07), accentMat);
      r1a.position.y = 0.16;
      const r1b = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.33, 0.58), accentMat);
      r1b.position.y = 0.16;

      const topGroup = new THREE.Group();
      topGroup.position.y = 0.32;
      topGroup.rotation.y = 0.42;
      const b2 = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.26, 0.36), accentMat);
      b2.position.y = 0.13;
      b2.castShadow = true;
      const r2a = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.27, 0.055), mattePaperMat);
      r2a.position.y = 0.13;
      const r2b = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.27, 0.38), mattePaperMat);
      r2b.position.y = 0.13;
      const bow = createRibbonBow(primary.hex, 1.1);
      bow.position.y = 0.29;
      topGroup.add(b2, r2a, r2b, bow);
      root.add(b1, r1a, r1b, topGroup);
      break;
    }

    case 'star_parcel': {
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.34, 0.42), mattePaperMat);
      box.position.y = 0.17;
      box.castShadow = true;
      const rib1 = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.36, 0.07), accentMat);
      rib1.position.y = 0.17;
      const rib2 = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.36, 0.44), accentMat);
      rib2.position.y = 0.17;
      const starGeo = new THREE.ExtrudeGeometry(createStarShape(0.13, 0.055, 5), {
        depth: 0.025,
        bevelEnabled: true,
        bevelThickness: 0.01,
        bevelSize: 0.01,
      });
      starGeo.center();
      const star = new THREE.Mesh(starGeo, brassMat);
      star.position.y = 0.42;
      root.add(box, rib1, rib2, star);
      break;
    }

    case 'gift_bag': {
      // European Holiday Boutique Bag with tissue puffs & gold cord handles
      const bag = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.48, 0.22), mattePaperMat);
      bag.position.y = 0.24;
      bag.castShadow = true;
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.43, 0.08, 0.23), accentMat);
      stripe.position.y = 0.44;
      const tissueL = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.2, 6), porcelainMat);
      tissueL.position.set(-0.08, 0.54, 0);
      tissueL.rotation.z = 0.28;
      const tissueR = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.22, 6), porcelainMat);
      tissueR.position.set(0.08, 0.55, 0);
      tissueR.rotation.z = -0.22;

      const handleGeo = new THREE.TorusGeometry(0.09, 0.012, 8, 16, Math.PI);
      const hFront = new THREE.Mesh(handleGeo, brassMat);
      hFront.position.set(0, 0.48, 0.095);
      const hBack = hFront.clone();
      hBack.position.z = -0.095;
      root.add(bag, stripe, tissueL, tissueR, hFront, hBack);
      break;
    }

    case 'champagne_box': {
      // Wooden Holiday Celebration Crate with crimson ribbon
      const woodMat = new THREE.MeshStandardMaterial({ color: '#b99368', roughness: 0.75 });
      const crate = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.62, 0.28), woodMat);
      crate.position.y = 0.31;
      crate.castShadow = true;
      const band = new THREE.Mesh(new THREE.BoxGeometry(0.295, 0.07, 0.295), accentMat);
      band.position.y = 0.46;
      const bow = createRibbonBow(accent.hex, 0.95);
      bow.position.set(0, 0.46, 0.155);
      root.add(crate, band, bow);
      break;
    }

    case 'plush_bear': {
      // Cozy Seated Holiday Teddy Bear
      const furMat = new THREE.MeshStandardMaterial({
        color: primary.hex === '#f4efe6' ? '#e5d4be' : '#9c6842',
        roughness: 0.94,
      });
      const snoutMat = new THREE.MeshStandardMaterial({ color: '#d8ba96', roughness: 0.88 });
      const eyeMat = new THREE.MeshStandardMaterial({ color: '#171412', roughness: 0.2 });

      const torso = new THREE.Mesh(new THREE.SphereGeometry(0.17, 16, 16), furMat);
      torso.scale.set(1, 1.12, 0.92);
      torso.position.y = 0.2;
      torso.castShadow = true;
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 16, 16), furMat);
      head.position.set(0, 0.43, 0.02);
      head.castShadow = true;
      const earL = new THREE.Mesh(new THREE.SphereGeometry(0.048, 12, 12), furMat);
      earL.position.set(-0.095, 0.54, 0.01);
      const earR = earL.clone();
      earR.position.x = 0.095;
      const snout = new THREE.Mesh(new THREE.SphereGeometry(0.052, 12, 12), snoutMat);
      snout.scale.set(1.15, 0.85, 0.9);
      snout.position.set(0, 0.41, 0.125);
      const nose = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 8), eyeMat);
      nose.position.set(0, 0.425, 0.172);
      const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.015, 8, 8), eyeMat);
      eyeL.position.set(-0.045, 0.46, 0.128);
      const eyeR = eyeL.clone();
      eyeR.position.x = 0.045;
      const legL = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.11, 8, 10), furMat);
      legL.rotation.x = Math.PI / 2;
      legL.position.set(-0.1, 0.075, 0.13);
      const legR = legL.clone();
      legR.position.x = 0.1;
      const armL = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.1, 8, 10), furMat);
      armL.rotation.z = 0.45;
      armL.position.set(-0.16, 0.25, 0.04);
      const armR = armL.clone();
      armR.position.x = 0.16;
      armR.rotation.z = -0.45;
      const bow = createRibbonBow(accent.hex, 0.78);
      bow.position.set(0, 0.31, 0.13);

      root.add(torso, head, earL, earR, snout, nose, eyeL, eyeR, legL, legR, armL, armR, bow);
      break;
    }

    // ================= 6 LETTERS & WISH NOTES =================
    case 'wax_envelope': {
      const paperMat = new THREE.MeshStandardMaterial({
        color: primary.hex === '#f4efe6' ? '#fbf5e8' : primary.hex,
        roughness: 0.68,
      });
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.2, 0.028), paperMat);
      const flap = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.1, 3), accentMat);
      flap.scale.set(1, 1, 0.12);
      flap.rotation.z = Math.PI;
      flap.position.set(0, 0.05, 0.018);
      const seal = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.046, 0.02, 16), accentMat);
      seal.rotation.x = Math.PI / 2;
      seal.position.set(0, 0, 0.022);
      root.add(body, flap, seal);
      addOrnamentCap(root, 0.11);
      break;
    }

    case 'gold_scroll': {
      const scrollMat = new THREE.MeshStandardMaterial({ color: '#f5e4be', roughness: 0.62 });
      const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.3, 16), scrollMat);
      roll.rotation.z = Math.PI / 2.6;
      const tie = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.015, 8, 16), accentMat);
      tie.rotation.y = Math.PI / 2;
      tie.rotation.x = 0.35;
      const capL = new THREE.Mesh(new THREE.SphereGeometry(0.038, 10, 10), brassMat);
      capL.position.set(-0.14, -0.055, 0);
      const capR = capL.clone();
      capR.position.set(0.14, 0.055, 0);
      root.add(roll, tie, capL, capR);
      break;
    }

    case 'star_card': {
      const card = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.32, 0.026), mattePaperMat);
      card.rotation.z = 0.06;
      const starGeo = new THREE.ExtrudeGeometry(createStarShape(0.08, 0.034, 5), {
        depth: 0.014,
        bevelEnabled: false,
      });
      starGeo.center();
      const emblem = new THREE.Mesh(starGeo, brassMat);
      emblem.position.set(0, 0.02, 0.022);
      root.add(card, emblem);
      addOrnamentCap(root, 0.17);
      break;
    }

    case 'post_card': {
      const pcMat = new THREE.MeshStandardMaterial({
        map: getPostcardTexture(),
        roughness: 0.72,
      });
      const card = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.22, 0.018), pcMat);
      card.rotation.z = -0.08;
      root.add(card);
      addOrnamentCap(root, 0.12);
      break;
    }

    case 'locket_note': {
      // Antique Hinged Brass Wish Locket
      const caseMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.045, 24), brassMat);
      caseMesh.rotation.x = Math.PI / 2;
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.046, 0), accentMat);
      gem.position.z = 0.032;
      const innerRing = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.01, 8, 24), accentMat);
      innerRing.position.z = 0.024;
      root.add(caseMesh, innerRing, gem);
      addOrnamentCap(root, 0.135);
      break;
    }

    case 'ribbon_tag': {
      // Cream Gift Tag with evergreen sprig & brass eyelet
      const tag = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.3, 0.02), porcelainMat);
      const trim = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.27, 0.024), accentMat);
      const inner = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.25, 0.026), porcelainMat);
      const sprig = new THREE.Mesh(
        new THREE.ConeGeometry(0.035, 0.11, 5),
        new THREE.MeshStandardMaterial({ color: '#1f5236', roughness: 0.8 }),
      );
      sprig.position.set(0.04, 0.07, 0.025);
      sprig.rotation.z = -0.5;
      const berry = new THREE.Mesh(
        new THREE.SphereGeometry(0.02, 8, 8),
        new THREE.MeshStandardMaterial({ color: '#a81d2b', roughness: 0.25 }),
      );
      berry.position.set(0.01, 0.1, 0.03);
      root.add(tag, trim, inner, sprig, berry);
      addOrnamentCap(root, 0.155);
      break;
    }

    // ================= 15 NEW BESPOKE ORNAMENTS, GIFTS & LETTERS =================
    case 'snow_globe': {
      // Crystal Glass Snow Globe with miniature snowy evergreen inside & turned brass/wood pedestal
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.08, 20), brassMat);
      base.position.y = -0.14;
      const snowFloor = new THREE.Mesh(
        new THREE.SphereGeometry(0.135, 16, 10, 0, Math.PI * 2, Math.PI * 0.56, Math.PI * 0.44),
        porcelainMat,
      );
      snowFloor.position.y = 0.01;
      const miniPineMat = new THREE.MeshStandardMaterial({ color: '#1b5436', roughness: 0.8 });
      const t1 = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.11, 8), miniPineMat);
      t1.position.y = -0.02;
      const t2 = new THREE.Mesh(new THREE.ConeGeometry(0.052, 0.095, 8), miniPineMat);
      t2.position.y = 0.04;
      const miniStar = new THREE.Mesh(new THREE.OctahedronGeometry(0.018, 0), brassMat);
      miniStar.position.y = 0.095;
      // Floating snow specks inside globe
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const speck = new THREE.Mesh(new THREE.SphereGeometry(0.01, 6, 6), porcelainMat);
        speck.position.set(Math.cos(a) * 0.085, -0.02 + (i % 4) * 0.038, Math.sin(a) * 0.085);
        root.add(speck);
      }
      const glassDome = new THREE.Mesh(
        new THREE.SphereGeometry(0.155, 22, 22),
        new THREE.MeshPhysicalMaterial({
          color: '#eaf4ff',
          transparent: true,
          opacity: 0.34,
          roughness: 0.05,
          clearcoat: 1,
          depthWrite: false,
        }),
      );
      glassDome.position.y = 0.01;
      root.add(base, snowFloor, t1, t2, miniStar, glassDome);
      addOrnamentCap(root, 0.17);
      break;
    }

    case 'evil_eye': {
      // Handcrafted Turkish Nazar Boncuğu Glass Amulet with Brass Rim & Silk Tassel
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.148, 0.016, 10, 28), brassMat);
      const outerBlue = new THREE.Mesh(
        new THREE.CylinderGeometry(0.145, 0.145, 0.036, 26),
        new THREE.MeshPhysicalMaterial({ color: '#0f3d9e', roughness: 0.08, clearcoat: 1 }),
      );
      outerBlue.rotation.x = Math.PI / 2;
      const whiteRing = new THREE.Mesh(
        new THREE.CylinderGeometry(0.094, 0.094, 0.04, 22),
        porcelainMat,
      );
      whiteRing.rotation.x = Math.PI / 2;
      const cyanRing = new THREE.Mesh(
        new THREE.CylinderGeometry(0.062, 0.062, 0.044, 20),
        new THREE.MeshPhysicalMaterial({ color: '#38aee8', roughness: 0.1, clearcoat: 1 }),
      );
      cyanRing.rotation.x = Math.PI / 2;
      const pupil = new THREE.Mesh(
        new THREE.CylinderGeometry(0.032, 0.032, 0.048, 16),
        new THREE.MeshStandardMaterial({ color: '#0c101c', roughness: 0.1 }),
      );
      pupil.rotation.x = Math.PI / 2;
      const tasselCap = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.04, 10), brassMat);
      tasselCap.position.y = -0.17;
      const tassel = new THREE.Mesh(
        new THREE.CylinderGeometry(0.014, 0.034, 0.11, 10),
        accentMat,
      );
      tassel.position.y = -0.24;
      root.add(rim, outerBlue, whiteRing, cyanRing, pupil, tasselCap, tassel);
      addOrnamentCap(root, 0.158);
      break;
    }

    case 'mini_lantern': {
      // Miniature Glowing Cabin Lantern with Brass Frame & Warm Candle Core
      const frameMat = new THREE.MeshStandardMaterial({ color: '#262320', metalness: 0.78, roughness: 0.32 });
      const bot = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.12, 0.035, 6), frameMat);
      bot.position.y = -0.14;
      const top = new THREE.Mesh(new THREE.ConeGeometry(0.115, 0.085, 6), frameMat);
      top.position.y = 0.14;
      const warmGlass = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.08, 0.22, 6),
        new THREE.MeshStandardMaterial({
          color: '#ffebc2',
          emissive: '#ffba52',
          emissiveIntensity: 1.55,
          roughness: 0.22,
        }),
      );
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.24, 6), brassMat);
        bar.position.set(Math.cos(a) * 0.092, 0, Math.sin(a) * 0.092);
        root.add(bar);
      }
      root.add(bot, top, warmGlass);
      addOrnamentCap(root, 0.185);
      break;
    }

    case 'cocoa_mug': {
      // Cozy Holiday Hot Cocoa Mug with Marshmallows & Cinnamon Stick
      const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.1, 0.19, 20), mainMat);
      const handle = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.017, 10, 18, Math.PI), mainMat);
      handle.rotation.z = -Math.PI / 2;
      handle.position.set(0.105, 0, 0);
      const cocoa = new THREE.Mesh(
        new THREE.CylinderGeometry(0.104, 0.104, 0.016, 18),
        new THREE.MeshStandardMaterial({ color: '#452212', roughness: 0.2 }),
      );
      cocoa.position.y = 0.084;
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.111, 0.01, 8, 22), accentMat);
      band.rotation.x = Math.PI / 2;
      band.position.y = -0.02;
      for (const [mx, mz] of [[-0.036, 0.02], [0.032, 0.03], [0, -0.035]]) {
        const marsh = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.032, 10), porcelainMat);
        marsh.position.set(mx, 0.102, mz);
        marsh.rotation.z = (mx > 0 ? 1 : -1) * 0.25;
        root.add(marsh);
      }
      const cinnamon = new THREE.Mesh(
        new THREE.CylinderGeometry(0.012, 0.014, 0.13, 8),
        new THREE.MeshStandardMaterial({ color: '#6b381a', roughness: 0.85 }),
      );
      cinnamon.position.set(0.04, 0.125, -0.02);
      cinnamon.rotation.z = -0.35;
      root.add(mug, handle, cocoa, band, cinnamon);
      addOrnamentCap(root, 0.155);
      break;
    }

    case 'wooden_sled': {
      // Nostalgic Alpine Wooden Sled with Curved Brass Runners
      const woodMat = new THREE.MeshStandardMaterial({ color: primary.hex, roughness: 0.65 });
      const sled = new THREE.Group();
      sled.rotation.set(0.2, 0, -0.35);
      for (const sz of [-0.075, 0.075]) {
        const runner = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.018, 0.016), brassMat);
        runner.position.set(0, -0.055, sz);
        const curl = new THREE.Mesh(new THREE.TorusGeometry(0.034, 0.009, 8, 12, Math.PI), brassMat);
        curl.rotation.z = -Math.PI / 2;
        curl.position.set(0.16, -0.022, sz);
        sled.add(runner, curl);
      }
      for (let i = 0; i < 4; i++) {
        const slat = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.014, 0.036), woodMat);
        slat.position.set(-0.01, 0, -0.066 + i * 0.044);
        sled.add(slat);
      }
      const bow = createRibbonBow(accent.hex, 0.52);
      bow.position.set(0.08, 0.035, 0);
      sled.add(bow);
      root.add(sled);
      addOrnamentCap(root, 0.14);
      break;
    }

    case 'violin': {
      // Polished Concert Violin Ornament with Neck, Scroll, Bridge & Gold Strings
      const woodMat = new THREE.MeshPhysicalMaterial({
        color: primary.hex,
        roughness: 0.22,
        clearcoat: 0.9,
      });
      const ebony = new THREE.MeshStandardMaterial({ color: '#1a1817', roughness: 0.45 });
      const lowerBout = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.042, 18), woodMat);
      lowerBout.rotation.x = Math.PI / 2;
      lowerBout.position.y = -0.1;
      const upperBout = new THREE.Mesh(new THREE.CylinderGeometry(0.076, 0.076, 0.042, 18), woodMat);
      upperBout.rotation.x = Math.PI / 2;
      upperBout.position.y = 0.01;
      const waist = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.1, 0.042), woodMat);
      waist.position.y = -0.045;
      const neck = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.16, 0.024), ebony);
      neck.position.set(0, 0.14, 0.008);
      const scroll = new THREE.Mesh(new THREE.TorusGeometry(0.02, 0.009, 8, 12), woodMat);
      scroll.position.set(0, 0.23, 0.005);
      const tailpiece = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.075, 0.014), ebony);
      tailpiece.position.set(0, -0.14, 0.024);
      const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.012, 0.016), brassMat);
      bridge.position.set(0, -0.075, 0.026);
      const bowStick = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.34, 6), brassMat);
      bowStick.rotation.z = -0.28;
      bowStick.position.set(0.055, 0.01, 0.032);
      root.add(lowerBout, upperBout, waist, neck, scroll, tailpiece, bridge, bowStick);
      addOrnamentCap(root, 0.255);
      break;
    }

    case 'woodland_mushroom': {
      // Enchanted Forest Toadstool Mushroom Ornament with Porcelain Spots
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.068, 0.19, 16), porcelainMat);
      stem.position.y = -0.07;
      const gills = new THREE.Mesh(
        new THREE.CylinderGeometry(0.145, 0.055, 0.024, 18),
        new THREE.MeshStandardMaterial({ color: '#e6d8c0', roughness: 0.85 }),
      );
      gills.position.y = 0.022;
      const cap = new THREE.Mesh(
        new THREE.SphereGeometry(0.152, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.56),
        mainMat,
      );
      cap.scale.set(1, 0.85, 1);
      cap.position.y = 0.022;
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const elev = 0.4 + (i % 2) * 0.45;
        const r = Math.cos(elev) * 0.146;
        const spot = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 8), porcelainMat);
        spot.position.set(Math.cos(a) * r, 0.022 + Math.sin(elev) * 0.125, Math.sin(a) * r);
        root.add(spot);
      }
      root.add(stem, gills, cap);
      addOrnamentCap(root, 0.155);
      break;
    }

    case 'winter_bird': {
      // Blown-Glass Winter Cardinal Bird perched with Wing, Tail & Crest
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.105, 16, 14), mainMat);
      body.scale.set(0.88, 0.92, 1.38);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.066, 14, 14), mainMat);
      head.position.set(0, 0.085, 0.11);
      const crest = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.075, 6), mainMat);
      crest.position.set(0, 0.155, 0.09);
      crest.rotation.x = -0.45;
      const beak = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.055, 6), brassMat);
      beak.rotation.x = Math.PI / 2;
      beak.position.set(0, 0.078, 0.195);
      const tail = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.018, 0.18), accentMat);
      tail.position.set(0, 0.02, -0.19);
      tail.rotation.x = 0.25;
      for (const sx of [-1, 1]) {
        const wing = new THREE.Mesh(new THREE.SphereGeometry(0.078, 12, 10), accentMat);
        wing.scale.set(0.35, 0.72, 1.35);
        wing.position.set(sx * 0.082, 0.01, -0.02);
        root.add(wing);
      }
      root.add(body, head, crest, beak, tail);
      addOrnamentCap(root, 0.165);
      break;
    }

    case 'ice_skate': {
      // Vintage Winter Figure Ice Skate with Fur Cuff & Chrome Blade
      const chromeMat = new THREE.MeshStandardMaterial({ color: '#e6eef7', metalness: 0.94, roughness: 0.1 });
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.052, 0.16, 14), porcelainMat);
      shaft.position.set(-0.02, 0.04, 0);
      const foot = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.13, 8, 12), porcelainMat);
      foot.rotation.z = Math.PI / 2;
      foot.position.set(0.035, -0.045, 0);
      const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.056, 0.022, 10, 16), accentMat);
      cuff.rotation.x = Math.PI / 2;
      cuff.position.set(-0.02, 0.115, 0);
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.014, 0.012), chromeMat);
      blade.position.set(0.03, -0.125, 0);
      const post1 = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.05, 0.016), chromeMat);
      post1.position.set(-0.03, -0.1, 0);
      const post2 = post1.clone();
      post2.position.x = 0.09;
      root.add(shaft, foot, cuff, blade, post1, post2);
      addOrnamentCap(root, 0.14);
      break;
    }

    case 'velvet_bow': {
      // Oversized Heirloom Velvet Tree Bow with Long Flowing Tails
      const velvetMat = new THREE.MeshPhysicalMaterial({
        color: primary.hex,
        roughness: 0.62,
        sheen: 0.9,
        sheenRoughness: 0.45,
      });
      const bow = createRibbonBow(primary.hex, 1.45);
      const tailL = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.28, 0.016), velvetMat);
      tailL.position.set(-0.075, -0.15, 0.015);
      tailL.rotation.z = -0.22;
      const tailR = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.28, 0.016), velvetMat);
      tailR.position.set(0.075, -0.15, 0.015);
      tailR.rotation.z = 0.22;
      const knotJewel = new THREE.Mesh(new THREE.SphereGeometry(0.032, 12, 12), brassMat);
      knotJewel.position.z = 0.04;
      root.add(bow, tailL, tailR, knotJewel);
      addOrnamentCap(root, 0.16);
      break;
    }

    case 'toy_train': {
      // Nostalgic Holiday Toy Steam Locomotive Gift placed under the Tree!
      const darkIron = new THREE.MeshStandardMaterial({ color: '#1e1f22', metalness: 0.65, roughness: 0.35 });
      const boiler = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.44, 18), mainMat);
      boiler.rotation.z = Math.PI / 2;
      boiler.position.set(0.08, 0.24, 0);
      const cab = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.34, 0.3), mainMat);
      cab.position.set(-0.18, 0.31, 0);
      const cabRoof = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.04, 0.34), accentMat);
      cabRoof.position.set(-0.18, 0.5, 0);
      const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.036, 0.16, 12), darkIron);
      stack.position.set(0.22, 0.43, 0);
      const cowcatcher = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.14, 4), brassMat);
      cowcatcher.rotation.z = -Math.PI / 2;
      cowcatcher.position.set(0.35, 0.15, 0);
      const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.07, 0.26), darkIron);
      chassis.position.set(0.02, 0.11, 0);
      for (const wx of [-0.2, 0.02, 0.22]) {
        for (const wz of [-0.14, 0.14]) {
          const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.035, 16), brassMat);
          wheel.rotation.x = Math.PI / 2;
          wheel.position.set(wx, 0.08, wz);
          root.add(wheel);
        }
      }
      root.add(boiler, cab, cabRoof, stack, cowcatcher, chassis);
      break;
    }

    case 'gift_hamper': {
      // Woven Holiday Wicker Gift Hamper packed with Mini Presents, Jar & Ribbon
      const basketMat = new THREE.MeshStandardMaterial({ color: '#9c7146', roughness: 0.88 });
      const basket = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.22, 0.28, 22), basketMat);
      basket.position.y = 0.14;
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.026, 8, 26), basketMat);
      rim.rotation.x = Math.PI / 2;
      rim.position.y = 0.28;
      const handle = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.018, 8, 22, Math.PI), basketMat);
      handle.position.y = 0.28;
      const box1 = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.18, 0.14), mainMat);
      box1.position.set(-0.08, 0.34, 0.02);
      box1.rotation.z = 0.12;
      const bottle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.042, 0.055, 0.28, 14),
        new THREE.MeshPhysicalMaterial({ color: '#1b472b', roughness: 0.12, clearcoat: 1 }),
      );
      bottle.position.set(0.09, 0.38, -0.04);
      const foil = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.042, 0.08, 12), brassMat);
      foil.position.set(0.09, 0.52, -0.04);
      const bow = createRibbonBow(accent.hex, 0.95);
      bow.position.set(0, 0.26, 0.3);
      root.add(basket, rim, handle, box1, bottle, foil, bow);
      break;
    }

    case 'music_box': {
      // Heirloom Open-Lid Music Box with Velvet Cushion & Rotating Golden Star Emblem
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.22, 0.34), mainMat);
      box.position.y = 0.11;
      const lid = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.04, 0.34), mainMat);
      lid.position.set(0, 0.36, -0.14);
      lid.rotation.x = -1.18;
      const velvet = new THREE.Mesh(
        new THREE.BoxGeometry(0.36, 0.03, 0.28),
        new THREE.MeshStandardMaterial({ color: accent.hex, roughness: 0.85 }),
      );
      velvet.position.y = 0.225;
      const starGeo = new THREE.ExtrudeGeometry(createStarShape(0.09, 0.038, 5), {
        depth: 0.018,
        bevelEnabled: false,
      });
      starGeo.center();
      const figurine = new THREE.Mesh(starGeo, brassMat);
      figurine.position.set(0, 0.34, 0.02);
      const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.018, 0.1, 8), brassMat);
      pin.position.set(0, 0.27, 0.02);
      const clasp = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.045, 0.02), brassMat);
      clasp.position.set(0, 0.18, 0.175);
      root.add(box, lid, velvet, pin, figurine, clasp);
      break;
    }

    case 'wish_bottle': {
      // Corked Glass Wish Bottle with Rolled Parchment Message & Gold Twine
      const bottle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.062, 0.078, 0.24, 18),
        new THREE.MeshPhysicalMaterial({
          color: '#eef6ff',
          transparent: true,
          opacity: 0.38,
          roughness: 0.06,
          clearcoat: 1,
          depthWrite: false,
        }),
      );
      const neck = new THREE.Mesh(
        new THREE.CylinderGeometry(0.034, 0.056, 0.06, 14),
        bottle.material,
      );
      neck.position.y = 0.145;
      const cork = new THREE.Mesh(
        new THREE.CylinderGeometry(0.032, 0.028, 0.055, 12),
        new THREE.MeshStandardMaterial({ color: '#9c7148', roughness: 0.92 }),
      );
      cork.position.y = 0.19;
      const scroll = new THREE.Mesh(
        new THREE.CylinderGeometry(0.024, 0.024, 0.16, 12),
        new THREE.MeshStandardMaterial({ color: '#f6ebd2', roughness: 0.78 }),
      );
      scroll.rotation.z = 0.22;
      const twine = new THREE.Mesh(new THREE.TorusGeometry(0.038, 0.008, 8, 16), brassMat);
      twine.rotation.x = Math.PI / 2;
      twine.position.y = 0.15;
      root.add(bottle, neck, cork, scroll, twine);
      addOrnamentCap(root, 0.22);
      break;
    }

    case 'wax_booklet': {
      // Miniature Hardcover Keepsake Holiday Note Booklet with Gold Corners & Ribbon Bookmark
      const cover = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.28, 0.048), mainMat);
      const pages = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.26, 0.038), porcelainMat);
      pages.position.x = 0.012;
      const spine = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.28, 12), accentMat);
      spine.position.x = -0.105;
      const clasp = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.045, 0.054), brassMat);
      clasp.position.set(0.095, 0, 0);
      const ribbon = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.12, 0.008), accentMat);
      ribbon.position.set(0.03, -0.18, 0);
      root.add(cover, pages, spine, clasp, ribbon);
      addOrnamentCap(root, 0.15);
      break;
    }
  }

  // Grounded soft ambient occlusion shadow under every floor gift box & plush bear
  if (item.category === 'gift') {
    const giftShadow = createContactShadowMesh(0.46, 0.46, 0.65);
    root.add(giftShadow);
  }

  // Subtle warm unread indicator halo for owner
  if (showUnreadGlow) {
    const spriteMat = new THREE.SpriteMaterial({
      map: getGlowTexture(),
      color: '#ffdf8c',
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const halo = new THREE.Sprite(spriteMat);
    const scale = item.category === 'gift' ? 1.0 : 0.62;
    halo.scale.set(scale, scale, 1);
    halo.position.y = item.category === 'gift' ? 0.3 : 0;
    halo.name = 'unread_halo';
    root.add(halo);
  }

  // Tag every child mesh with decorationId for accurate raycasting
  root.userData.decorationId = item.id;
  root.traverse((obj) => {
    obj.userData.decorationId = item.id;
    if (obj instanceof THREE.Mesh) {
      obj.castShadow = true;
    }
  });

  root.position.set(item.posX, item.posY, item.posZ);
  root.rotation.y = item.rotationY;
  return root;
}
