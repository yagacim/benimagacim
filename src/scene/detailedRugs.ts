import * as THREE from 'three';
import type { CultureId } from './culturalRooms';

/**
 * Museum-Grade Procedural Woven Carpets & Rugs
 * Inspired by Three.js textile/carpet rendering techniques:
 * - 1024x1024 detailed ornamental patterns (Hereke Anatolian, Parisian Aubusson, Scottish Twill Tartan, Kyoto Igusa Tatami)
 * - Matching interlaced warp/weft woven fiber bumpMap (NoColorSpace)
 * - MeshPhysicalMaterial with subtle wool/velvet sheen
 * - Real 3D instanced cotton/wool fringe tassels along both opposing ends
 */

const rugCache = new Map<string, THREE.CanvasTexture>();

function cachedRugTex(key: string, build: () => THREE.CanvasTexture): THREE.CanvasTexture {
  const hit = rugCache.get(key);
  if (hit) return hit;
  const t = build();
  rugCache.set(key, t);
  return t;
}

function getWovenFiberBump(density = 18): THREE.CanvasTexture {
  return cachedRugTex(`woven_bump_${density}`, () => {
    const size = 256;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, size, size);

    const step = 8;
    for (let y = 0; y < size; y += step) {
      for (let x = 0; x < size; x += step) {
        const odd = ((x / step) + (y / step)) % 2 === 0;
        // Warp thread highlight
        ctx.fillStyle = odd ? '#d8d8d8' : '#585858';
        ctx.fillRect(x + 1, y + 1, step - 2, step / 2 - 1);
        // Weft thread
        ctx.fillStyle = odd ? '#626262' : '#cfcfcf';
        ctx.fillRect(x + 1, y + step / 2, step - 2, step / 2 - 1);
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(density, density);
    tex.colorSpace = THREE.NoColorSpace;
    return tex;
  });
}

function addWoolNoise(ctx: CanvasRenderingContext2D, size: number) {
  // Subtle micro-knotted wool pile variation so rug looks genuinely hand-woven
  for (let y = 0; y < size; y += 3) {
    ctx.fillStyle = y % 6 === 0 ? 'rgba(255,250,240,0.045)' : 'rgba(20,12,8,0.05)';
    ctx.fillRect(0, y, size, 1.5);
  }
  for (let x = 0; x < size; x += 4) {
    ctx.fillStyle = x % 8 === 0 ? 'rgba(255,250,240,0.025)' : 'rgba(18,10,6,0.03)';
    ctx.fillRect(x, 0, 1.5, size);
  }
}

function getTurkishHerekeTexture(): THREE.CanvasTexture {
  return cachedRugTex('turkish_hereke_1024', () => {
    const s = 1024;
    const c = document.createElement('canvas');
    c.width = s;
    c.height = s;
    const ctx = c.getContext('2d')!;

    // Deep Anatolian Madder Crimson field
    ctx.fillStyle = '#751a22';
    ctx.fillRect(0, 0, s, s);

    // 1. Outer Guard Stripe (Deep Indigo)
    ctx.strokeStyle = '#182b42';
    ctx.lineWidth = 34;
    ctx.strokeRect(24, 24, s - 48, s - 48);

    // 2. Wide Cream Main Floral Border
    ctx.strokeStyle = '#efe3cc';
    ctx.lineWidth = 74;
    ctx.strokeRect(78, 78, s - 156, s - 156);

    // Fine gold guard hairlines framing the main border
    ctx.strokeStyle = '#c99742';
    ctx.lineWidth = 5;
    ctx.strokeRect(42, 42, s - 84, s - 84);
    ctx.strokeRect(114, 114, s - 228, s - 228);

    // Inner Saffron & Navy border stripe
    ctx.strokeStyle = '#182b42';
    ctx.lineWidth = 22;
    ctx.strokeRect(130, 130, s - 260, s - 260);
    ctx.strokeStyle = '#d4a34c';
    ctx.lineWidth = 6;
    ctx.strokeRect(148, 148, s - 296, s - 296);

    // Repeating Ottoman Palmette & Rosette motifs along all 4 sides of the cream border
    const drawRosette = (cx: number, cy: number, r: number) => {
      ctx.fillStyle = '#751a22';
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#182b42';
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(cx + Math.cos(a) * r * 0.72, cy + Math.sin(a) * r * 0.72, r * 0.34, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#d9aa4e';
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.36, 0, Math.PI * 2);
      ctx.fill();
    };

    const step = 68;
    for (let pos = 112; pos <= s - 112; pos += step) {
      drawRosette(pos, 78, 20);
      drawRosette(pos, s - 78, 20);
      drawRosette(78, pos, 20);
      drawRosette(s - 78, pos, 20);
    }

    // 3. Corner Spandrels (Köşebent) inside main crimson field
    const drawCorner = (x: number, y: number, sx: number, sy: number) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(sx, sy);
      ctx.fillStyle = '#182b42';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(155, 0);
      ctx.quadraticCurveTo(95, 95, 0, 155);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#d9aa4e';
      ctx.lineWidth = 5;
      ctx.stroke();

      ctx.fillStyle = '#efe3cc';
      ctx.beginPath();
      ctx.moveTo(14, 14);
      ctx.lineTo(95, 14);
      ctx.quadraticCurveTo(60, 60, 14, 95);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };
    drawCorner(156, 156, 1, 1);
    drawCorner(s - 156, 156, -1, 1);
    drawCorner(156, s - 156, 1, -1);
    drawCorner(s - 156, s - 156, -1, -1);

    // 4. Ornate Central Anatolian Medallion + 8-Pointed Seljuk Star (Göbek)
    const cx = s / 2;
    const cy = s / 2;

    // Outer scalloped navy medallion
    ctx.fillStyle = '#182b42';
    ctx.beginPath();
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const rx = (i % 2 === 0 ? 235 : 190);
      const ry = (i % 2 === 0 ? 295 : 230);
      if (i === 0) ctx.moveTo(cx + Math.cos(a) * rx, cy + Math.sin(a) * ry);
      else ctx.lineTo(cx + Math.cos(a) * rx, cy + Math.sin(a) * ry);
    }
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#d9aa4e';
    ctx.lineWidth = 6;
    ctx.stroke();

    // Cream inner medallion
    ctx.fillStyle = '#efe3cc';
    ctx.beginPath();
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const rx = (i % 2 === 0 ? 158 : 124);
      const ry = (i % 2 === 0 ? 198 : 154);
      if (i === 0) ctx.moveTo(cx + Math.cos(a) * rx, cy + Math.sin(a) * ry);
      else ctx.lineTo(cx + Math.cos(a) * rx, cy + Math.sin(a) * ry);
    }
    ctx.closePath();
    ctx.fill();

    // Central 8-pointed Seljuk Star
    ctx.fillStyle = '#751a22';
    ctx.beginPath();
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const r = i % 2 === 0 ? 96 : 52;
      if (i === 0) ctx.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
      else ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#d9aa4e';
    ctx.beginPath();
    ctx.arc(cx, cy, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#182b42';
    ctx.beginPath();
    ctx.arc(cx, cy, 16, 0, Math.PI * 2);
    ctx.fill();

    // Delicate scattered floral stars in crimson field
    for (const [fx, fy] of [
      [270, 290], [s - 270, 290], [270, s - 290], [s - 270, s - 290],
      [230, cy], [s - 230, cy], [cx, 210], [cx, s - 210],
    ]) {
      drawRosette(fx, fy, 17);
    }

    addWoolNoise(ctx, s);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return tex;
  });
}

function getEuropeanAubussonTexture(): THREE.CanvasTexture {
  return cachedRugTex('european_aubusson_1024', () => {
    const s = 1024;
    const c = document.createElement('canvas');
    c.width = s;
    c.height = s;
    const ctx = c.getContext('2d')!;

    // Warm Parisian Oatmeal / Alabaster Wool Ground
    ctx.fillStyle = '#e7dfd1';
    ctx.fillRect(0, 0, s, s);

    // Subtle woven herringbone bouclé ribs
    ctx.strokeStyle = 'rgba(176, 158, 134, 0.22)';
    ctx.lineWidth = 2;
    for (let y = 0; y < s; y += 10) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(s, y);
      ctx.stroke();
    }

    const cx = s / 2;
    const cy = s / 2;

    // Concentric European Classic Circular Medallion & Laurel Ring Borders
    ctx.strokeStyle = '#c8b89d';
    ctx.lineWidth = 28;
    ctx.beginPath();
    ctx.arc(cx, cy, 466, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#9c7c46';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(cx, cy, 438, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#1e4231';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(cx, cy, 412, 0, Math.PI * 2);
    ctx.stroke();

    // Delicate classical laurel leaves around perimeter
    ctx.fillStyle = '#b89452';
    for (let i = 0; i < 48; i++) {
      const a = (i / 48) * Math.PI * 2;
      ctx.save();
      ctx.translate(cx + Math.cos(a) * 380, cy + Math.sin(a) * 380);
      ctx.rotate(a + Math.PI / 2);
      ctx.beginPath();
      ctx.ellipse(0, 0, 14, 5, 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Inner champagne ring
    ctx.strokeStyle = 'rgba(156, 124, 70, 0.55)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy, 344, 0, Math.PI * 2);
    ctx.stroke();

    addWoolNoise(ctx, s);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return tex;
  });
}

function getAmericanTartanTexture(): THREE.CanvasTexture {
  return cachedRugTex('american_tartan_1024', () => {
    const s = 1024;
    const c = document.createElement('canvas');
    c.width = s;
    c.height = s;
    const ctx = c.getContext('2d')!;

    ctx.fillStyle = '#7e1a24';
    ctx.fillRect(0, 0, s, s);

    const drawBand = (pos: number, width: number, color: string) => {
      ctx.fillStyle = color;
      ctx.fillRect(pos, 0, width, s);
      ctx.fillRect(0, pos, s, width);
    };

    for (let base = 0; base < s; base += 256) {
      drawBand(base + 18, 76, 'rgba(19, 68, 42, 0.72)');
      drawBand(base + 114, 30, 'rgba(18, 30, 54, 0.62)');
      drawBand(base + 52, 8, 'rgba(232, 192, 92, 0.9)');
      drawBand(base + 190, 10, 'rgba(245, 236, 218, 0.78)');
      drawBand(base + 216, 6, 'rgba(232, 192, 92, 0.72)');
    }

    // Authentic 45-degree diagonal twill wool weave threads
    ctx.strokeStyle = 'rgba(255, 248, 235, 0.06)';
    ctx.lineWidth = 2;
    for (let i = -s; i < s * 2; i += 8) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + s, s);
      ctx.stroke();
    }

    // Braided dark pine border
    ctx.strokeStyle = '#153b27';
    ctx.lineWidth = 34;
    ctx.strokeRect(17, 17, s - 34, s - 34);
    ctx.strokeStyle = '#d4a64a';
    ctx.lineWidth = 4;
    ctx.strokeRect(36, 36, s - 72, s - 72);

    addWoolNoise(ctx, s);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return tex;
  });
}

function getAsianTatamiTexture(): THREE.CanvasTexture {
  return cachedRugTex('asian_tatami_1024', () => {
    const s = 1024;
    const c = document.createElement('canvas');
    c.width = s;
    c.height = s;
    const ctx = c.getContext('2d')!;

    // Soft natural Igusa woven rush-grass ground
    ctx.fillStyle = '#cfc7a0';
    ctx.fillRect(0, 0, s, s);

    // Fine rush straw horizontal reeds on left mat, vertical on right mat (authentic Kyoto layout)
    for (let y = 0; y < s; y += 3) {
      ctx.fillStyle = y % 6 === 0 ? 'rgba(148,138,96,0.28)' : 'rgba(244,239,214,0.26)';
      ctx.fillRect(0, y, s / 2, 1.5);
    }
    for (let x = s / 2; x < s; x += 3) {
      ctx.fillStyle = x % 6 === 0 ? 'rgba(148,138,96,0.26)' : 'rgba(244,239,214,0.24)';
      ctx.fillRect(x, 0, 1.5, s);
    }

    // Ornate Dark Indigo & Gold Brocade Heri Borders around both stitched tatami panels
    const drawHeriBorder = (x: number, y: number, w: number, h: number) => {
      ctx.strokeStyle = '#1f2b38';
      ctx.lineWidth = 28;
      ctx.strokeRect(x + 14, y + 14, w - 28, h - 28);

      // Gold diamond brocade weave along the dark brocade strip
      ctx.strokeStyle = '#cfa24d';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(x + 28, y + 28, w - 56, h - 56);
    };

    drawHeriBorder(0, 0, s / 2, s);
    drawHeriBorder(s / 2, 0, s / 2, s);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return tex;
  });
}

function createFringeTassels(
  width: number,
  depth: number,
  colorHex = '#ebe2d0',
): THREE.InstancedMesh {
  const countPerSide = 68;
  const total = countPerSide * 2;
  const geo = new THREE.CylinderGeometry(0.008, 0.006, 0.22, 4);
  geo.rotateX(Math.PI / 2);
  const mat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.94 });
  const mesh = new THREE.InstancedMesh(geo, mat, total);

  const dummy = new THREE.Object3D();
  let idx = 0;
  for (const side of [-1, 1]) {
    for (let i = 0; i < countPerSide; i++) {
      const u = i / (countPerSide - 1);
      const x = (u - 0.5) * (width - 0.14);
      const jitter = ((i * 37) % 11 - 5) * 0.004;
      dummy.position.set(x + jitter, 0.01, side * (depth / 2 + 0.1));
      dummy.rotation.set(0, ((i * 19) % 9 - 4) * 0.035, 0);
      dummy.updateMatrix();
      mesh.setMatrixAt(idx++, dummy.matrix);
    }
  }
  mesh.instanceMatrix.needsUpdate = true;
  return mesh;
}

export function buildDetailedCulturalRug(culture: CultureId): THREE.Group {
  const group = new THREE.Group();
  const bump = getWovenFiberBump(culture === 'asian' ? 28 : 22);

  if (culture === 'european') {
    // Round Parisian Aubusson / Hand-Tufted Bouclé Wool Rug
    const mat = new THREE.MeshPhysicalMaterial({
      map: getEuropeanAubussonTexture(),
      bumpMap: bump,
      bumpScale: 0.022,
      roughness: 0.92,
      metalness: 0.0,
      sheen: 0.45,
      sheenColor: new THREE.Color('#fff7eb'),
      sheenRoughness: 0.78,
    });
    const rug = new THREE.Mesh(new THREE.CylinderGeometry(2.85, 2.9, 0.028, 72), mat);
    rug.position.set(0.3, 0.014, 0.3);
    rug.receiveShadow = true;

    const braidedEdge = new THREE.Mesh(
      new THREE.TorusGeometry(2.87, 0.018, 10, 72),
      new THREE.MeshStandardMaterial({ color: '#c4b195', roughness: 0.94 }),
    );
    braidedEdge.rotation.x = Math.PI / 2;
    braidedEdge.position.set(0.3, 0.018, 0.3);

    group.add(rug, braidedEdge);
    return group;
  }

  if (culture === 'turkish') {
    const w = 4.9;
    const d = 4.9;
    const mat = new THREE.MeshPhysicalMaterial({
      map: getTurkishHerekeTexture(),
      bumpMap: bump,
      bumpScale: 0.026,
      roughness: 0.9,
      sheen: 0.55,
      sheenColor: new THREE.Color('#f7d8b5'),
      sheenRoughness: 0.7,
    });
    const rug = new THREE.Mesh(new THREE.BoxGeometry(w, 0.028, d), mat);
    rug.position.set(0.35, 0.014, 0.35);
    rug.receiveShadow = true;
    const fringes = createFringeTassels(w, d, '#efe5d1');
    fringes.position.set(0.35, 0, 0.35);
    group.add(rug, fringes);
    return group;
  }

  if (culture === 'american') {
    const w = 5.1;
    const d = 5.1;
    const mat = new THREE.MeshPhysicalMaterial({
      map: getAmericanTartanTexture(),
      bumpMap: bump,
      bumpScale: 0.026,
      roughness: 0.92,
      sheen: 0.4,
      sheenColor: new THREE.Color('#f5dfd0'),
      sheenRoughness: 0.8,
    });
    const rug = new THREE.Mesh(new THREE.BoxGeometry(w, 0.03, d), mat);
    rug.position.set(0.4, 0.015, 0.4);
    rug.receiveShadow = true;
    const fringes = createFringeTassels(w, d, '#dfd4be');
    fringes.position.set(0.4, 0, 0.4);
    group.add(rug, fringes);
    return group;
  }

  // Asian Kyoto Dual-Mat Tatami
  const mat = new THREE.MeshStandardMaterial({
    map: getAsianTatamiTexture(),
    bumpMap: bump,
    bumpScale: 0.028,
    roughness: 0.86,
  });
  const tatami = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.04, 5.0), mat);
  tatami.position.set(0.35, 0.02, 0.35);
  tatami.receiveShadow = true;
  group.add(tatami);
  return group;
}
