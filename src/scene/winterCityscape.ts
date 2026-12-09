import * as THREE from 'three';
import type { CultureId } from './culturalRooms';
import { getGlowTexture } from './decorationMeshes';
import { sampleWinterWind } from './physicsEngine';
import { createSnowflakePointsMaterial } from './shaders';
import { buildWinterStreetLife } from './streetLife';

/**
 * Multi-Depth Photorealistic 3D Winter Cityscape Outside the Window
 * Inspired by Three.js interior-mapping & snow-globe techniques:
 * - Painted cozy lit apartment interior window textures (curtains, chandeliers, tiny glowing Christmas trees!)
 * - Cobblestone snow street, curb, snowdrifts, vintage streetlamps with volumetric light cones & golden street puddles
 * - Culture-specific 3D architecture:
 *    1. Turkish: Historic Cumbalı Istanbul townhouses, wrought-iron balconies, shimmering Bosphorus strait & illuminated Bosphorus Bridge!
 *    2. European: Haussmann stone facades, Mansard slate roofs with dormers, glowing Parisian Café awning, snowy park bench & cathedral spires!
 *    3. American: Gabled colonial homes with porches, multi-color roofline Christmas lights, white picket fence, lit yard pines & carrot-nosed snowman!
 *    4. Asian: Curved kawara-tile Kyoto machiya facades, glowing red Chōchin lanterns, luminous vermilion Torii gate, 3-tier pagoda & snow-dusted bamboo!
 * - Animated rising chimney smoke wisps & GPU 6-pointed crystalline falling snow!
 */

let windowInteriorTex: THREE.CanvasTexture | null = null;
let streetCobbleTex: THREE.CanvasTexture | null = null;
const facadeTexCache = new Map<string, THREE.CanvasTexture>();

function getArchitecturalFacadeTexture(culture: CultureId, baseHex: string): THREE.CanvasTexture {
  const key = `${culture}_${baseHex}`;
  const hit = facadeTexCache.get(key);
  if (hit) return hit;

  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 512);

  if (culture === 'european') {
    // Cut Parisian limestone ashlar masonry blocks
    ctx.strokeStyle = 'rgba(20, 18, 16, 0.24)';
    ctx.lineWidth = 2;
    for (let y = 0; y < 512; y += 32) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(256, y);
      ctx.stroke();
      const off = ((y / 32) % 2) * 32;
      for (let x = off; x < 256; x += 64) {
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y + 32);
        ctx.stroke();
      }
    }
  } else if (culture === 'turkish') {
    // Stone base + painted Ottoman timber siding planks
    ctx.fillStyle = 'rgba(40, 34, 30, 0.22)';
    ctx.fillRect(0, 340, 256, 172);
    ctx.strokeStyle = 'rgba(22, 16, 12, 0.26)';
    ctx.lineWidth = 2;
    for (let y = 0; y < 340; y += 14) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(256, y);
      ctx.stroke();
    }
  } else if (culture === 'american') {
    // Crisp horizontal colonial clapboard wood siding
    for (let y = 0; y < 512; y += 16) {
      ctx.fillStyle = 'rgba(255,255,255,0.05)';
      ctx.fillRect(0, y, 256, 3);
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.fillRect(0, y + 13, 256, 3);
    }
  } else {
    // Japanese dark cedar vertical machiya slats + plaster upper story
    ctx.fillStyle = 'rgba(232, 224, 210, 0.14)';
    ctx.fillRect(0, 0, 256, 220);
    ctx.strokeStyle = 'rgba(10, 8, 6, 0.36)';
    ctx.lineWidth = 3;
    for (let x = 0; x < 256; x += 12) {
      ctx.beginPath();
      ctx.moveTo(x, 220);
      ctx.lineTo(x, 512);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  facadeTexCache.set(key, tex);
  return tex;
}

function getInteriorWindowTexture(): THREE.CanvasTexture {
  if (windowInteriorTex) return windowInteriorTex;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 320;
  const ctx = c.getContext('2d')!;

  // Warm illuminated room wall gradient
  const grad = ctx.createLinearGradient(0, 0, 0, 320);
  grad.addColorStop(0, '#ffe8b8');
  grad.addColorStop(0.55, '#f2b866');
  grad.addColorStop(1, '#9c5a28');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 320);

  // Subtle chandelier glow near ceiling
  const chGrad = ctx.createRadialGradient(128, 65, 6, 128, 65, 80);
  chGrad.addColorStop(0, 'rgba(255,252,235,0.95)');
  chGrad.addColorStop(1, 'rgba(255,220,140,0)');
  ctx.fillStyle = chGrad;
  ctx.fillRect(0, 0, 256, 160);

  // Cozy miniature glowing Christmas tree silhouette inside neighbor's room!
  ctx.fillStyle = '#1f422b';
  ctx.beginPath();
  ctx.moveTo(155, 118);
  ctx.lineTo(116, 280);
  ctx.lineTo(194, 280);
  ctx.closePath();
  ctx.fill();
  // Tiny warm tree lights inside neighbor's window
  ctx.fillStyle = '#fff3b8';
  for (const [lx, ly] of [
    [155, 122], [142, 165], [166, 178], [136, 212], [160, 224], [174, 248], [132, 255],
  ]) {
    ctx.beginPath();
    ctx.arc(lx, ly, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Draped side curtains framing the window
  ctx.fillStyle = 'rgba(62, 34, 24, 0.62)';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(52, 0);
  ctx.quadraticCurveTo(32, 160, 62, 320);
  ctx.lineTo(0, 320);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(256, 0);
  ctx.lineTo(204, 0);
  ctx.quadraticCurveTo(224, 160, 194, 320);
  ctx.lineTo(256, 320);
  ctx.closePath();
  ctx.fill();

  // Crisp window pane mullions
  ctx.strokeStyle = '#241a15';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, 246, 310);
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(128, 0);
  ctx.lineTo(128, 320);
  ctx.moveTo(0, 156);
  ctx.lineTo(256, 156);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  windowInteriorTex = tex;
  return tex;
}

function getSnowyCobblestoneTexture(): THREE.CanvasTexture {
  if (streetCobbleTex) return streetCobbleTex;
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  // Cool moonlit snow-dusted cobblestone street
  ctx.fillStyle = '#a4b6cc';
  ctx.fillRect(0, 0, 512, 512);

  for (let y = 0; y < 512; y += 22) {
    const off = ((y / 22) % 2) * 16;
    for (let x = -18; x < 530; x += 32) {
      const h = (x * 13 + y * 29) % 13;
      ctx.fillStyle = h > 6 ? '#dbe7f3' : h > 3 ? '#728094' : '#586475';
      ctx.fillRect(x + off + 2, y + 2, 28, 18);
    }
  }
  // Subtle darker wet-cobble tire tracks down the center lanes
  ctx.fillStyle = 'rgba(34, 42, 56, 0.28)';
  ctx.fillRect(156, 0, 34, 512);
  ctx.fillRect(320, 0, 34, 512);

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2.5, 6);
  tex.colorSpace = THREE.SRGBColorSpace;
  streetCobbleTex = tex;
  return tex;
}

function createVintageStreetlamp(height = 3.1, color = '#ffe091', withRealLight = true): THREE.Group {
  const g = new THREE.Group();
  const iron = new THREE.MeshStandardMaterial({ color: '#1a1e24', metalness: 0.72, roughness: 0.38 });

  const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.11, 0.65, 8), iron);
  pedestal.position.y = 0.32;
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.052, height, 8), iron);
  pole.position.y = height / 2 + 0.3;
  const neck = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.015, 6, 12), iron);
  neck.rotation.x = Math.PI / 2;
  neck.position.y = height + 0.28;

  const glass = new THREE.Mesh(
    new THREE.CylinderGeometry(0.13, 0.085, 0.3, 6),
    new THREE.MeshBasicMaterial({ color }),
  );
  glass.position.y = height + 0.44;
  const hat = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.16, 6), iron);
  hat.position.y = height + 0.65;

  // Real warm PointLight casting golden street illumination onto NPCs, snow, cat, dog & facades!
  if (withRealLight) {
    const streetPt = new THREE.PointLight(color, 5.2, 11.5, 1.5);
    streetPt.position.y = height + 0.35;
    g.add(streetPt);
  }

  // Mini evergreen wreath hanging on the streetlamp post
  const wreath = new THREE.Mesh(
    new THREE.TorusGeometry(0.14, 0.04, 6, 14),
    new THREE.MeshStandardMaterial({ color: '#1d4a31', roughness: 0.85 }),
  );
  wreath.rotation.y = Math.PI / 2;
  wreath.position.set(0.12, height - 0.15, 0);
  const bow = new THREE.Mesh(
    new THREE.SphereGeometry(0.045, 8, 8),
    new THREE.MeshStandardMaterial({ color: '#a81e2c', roughness: 0.6 }),
  );
  bow.position.set(0.13, height - 0.28, 0);
  g.add(wreath, bow);

  const halo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: getGlowTexture(),
      color,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  halo.scale.set(1.55, 1.55, 1);
  halo.position.y = height + 0.44;

  // Volumetric downward warm streetlamp light cone!
  const cone = new THREE.Mesh(
    new THREE.ConeGeometry(1.15, height + 0.2, 16, 1, true),
    new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.085,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  cone.position.y = (height + 0.2) / 2 + 0.2;

  // Golden warm puddle reflected on the snowy street beneath the lamp
  const puddle = new THREE.Mesh(
    new THREE.CircleGeometry(1.15, 24),
    new THREE.MeshBasicMaterial({
      map: getGlowTexture(),
      color,
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  puddle.rotation.x = -Math.PI / 2;
  puddle.position.y = 0.03;

  g.add(pedestal, pole, neck, glass, hat, halo, cone, puddle);
  return g;
}

function createSnowyEvergreen(height: number): THREE.Group {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.1, height * 0.24, 6),
    new THREE.MeshStandardMaterial({ color: '#3b2416', roughness: 0.95 }),
  );
  trunk.position.y = height * 0.12;
  g.add(trunk);

  const pine = new THREE.MeshStandardMaterial({ color: '#1b3a2e', roughness: 0.88 });
  const snow = new THREE.MeshStandardMaterial({ color: '#e4eef8', roughness: 0.8 });
  for (let i = 0; i < 4; i++) {
    const r = (1 - i * 0.2) * (height * 0.34);
    const h = height * 0.34;
    const y = height * 0.28 + i * (height * 0.2);
    const tier = new THREE.Mesh(new THREE.ConeGeometry(r, h, 8), pine);
    tier.position.y = y;
    const cap = new THREE.Mesh(new THREE.ConeGeometry(r * 0.84, h * 0.42, 8), snow);
    cap.position.y = y + h * 0.28;
    g.add(tier, cap);
  }
  return g;
}

/** Wide-canopy Alpine Snowy Cedar (distinct silhouette from spruce!) */
function createSnowyCedar(height: number): THREE.Group {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.07, 0.12, height * 0.36, 8),
    new THREE.MeshStandardMaterial({ color: '#462c1c', roughness: 0.94 }),
  );
  trunk.position.y = height * 0.18;
  g.add(trunk);

  const cedarMat = new THREE.MeshStandardMaterial({ color: '#21453a', roughness: 0.86 });
  const snowMat = new THREE.MeshStandardMaterial({ color: '#e6eff9', roughness: 0.8 });
  for (let i = 0; i < 5; i++) {
    const r = (1 - i * 0.16) * (height * 0.42);
    const y = height * 0.34 + i * (height * 0.14);
    const bough = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.42, r, height * 0.16, 10), cedarMat);
    bough.position.y = y;
    const snowPad = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.4, r * 0.86, height * 0.055, 10), snowMat);
    snowPad.position.y = y + height * 0.07;
    g.add(bough, snowPad);
  }
  return g;
}

/** Bare Winter White-Bark Birch Tree with Snow-Dusted Branches & Warm Fairy Lights */
function createWinterBirchTree(height: number): THREE.Group {
  const g = new THREE.Group();
  const barkMat = new THREE.MeshStandardMaterial({ color: '#d8d5ce', roughness: 0.88 });
  const twigMat = new THREE.MeshStandardMaterial({ color: '#61564b', roughness: 0.9 });
  const lightMat = new THREE.MeshBasicMaterial({ color: '#ffe194' });

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.085, height * 0.65, 8), barkMat);
  trunk.position.y = height * 0.32;
  g.add(trunk);

  const branches = [
    { y: 0.42, rx: 0.55, rz: 0.48, len: 0.85 },
    { y: 0.5, rx: -0.45, rz: -0.52, len: 0.8 },
    { y: 0.58, rx: 0.48, rz: -0.42, len: 0.72 },
    { y: 0.66, rx: -0.52, rz: 0.44, len: 0.65 },
    { y: 0.74, rx: 0.3, rz: 0.28, len: 0.55 },
  ];
  branches.forEach((b, idx) => {
    const br = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.032, b.len, 6), twigMat);
    br.position.set(Math.sin(b.rz) * b.len * 0.35, height * b.y, Math.sin(b.rx) * b.len * 0.35);
    br.rotation.set(b.rx, idx * 0.9, b.rz);
    g.add(br);

    // Warm golden winter twinkle LEDs wrapped around bare birch twigs
    const led = new THREE.Mesh(new THREE.SphereGeometry(0.028, 6, 6), lightMat);
    led.position.set(Math.sin(b.rz) * b.len * 0.65, height * b.y + b.len * 0.32, Math.sin(b.rx) * b.len * 0.65);
    g.add(led);
  });
  return g;
}

export function buildDetailedWinterCityscape(
  culture: CultureId,
  wallX: number,
  winCenterZ: number,
  snowMats: THREE.ShaderMaterial[],
): { group: THREE.Group; updateSmoke: (elapsed: number) => void } {
  const street = new THREE.Group();
  const baseY = 0.62;
  const smokePuffs: Array<{ mesh: THREE.Mesh; baseX: number; baseY: number; baseZ: number; phase: number }> = [];

  // 1. MOONLIT STARRY WINTER NIGHT SKY + SOFT CLOUDS
  const skyPalettes: Record<CultureId, [string, string]> = {
    turkish: ['#071226', '#1b3459'],
    european: ['#081326', '#1e3558'],
    american: ['#081429', '#213a5e'],
    asian: ['#091122', '#1e2c48'],
  };
  const skyMat = new THREE.ShaderMaterial({
    uniforms: {
      topColor: { value: new THREE.Color(skyPalettes[culture][0]) },
      bottomColor: { value: new THREE.Color(skyPalettes[culture][1]) },
    },
    vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
    fragmentShader: `uniform vec3 topColor; uniform vec3 bottomColor; varying vec2 vUv; void main(){ gl_FragColor=vec4(mix(bottomColor, topColor, pow(vUv.y, 0.72)), 1.0); }`,
  });
  // Wide 3-sided enclosed winter night sky so NO diagonal angle through the window EVER reveals void!
  const skyPlane = new THREE.Mesh(new THREE.PlaneGeometry(46, 20), skyMat);
  skyPlane.rotation.y = Math.PI / 2;
  skyPlane.position.set(wallX - 11.8, 5.5, winCenterZ);
  const skyWingLeft = new THREE.Mesh(new THREE.PlaneGeometry(16, 20), skyMat);
  skyWingLeft.position.set(wallX - 6.0, 5.5, winCenterZ - 14.0);
  const skyWingRight = new THREE.Mesh(new THREE.PlaneGeometry(16, 20), skyMat);
  skyWingRight.rotation.y = Math.PI;
  skyWingRight.position.set(wallX - 6.0, 5.5, winCenterZ + 14.0);
  const skyRoof = new THREE.Mesh(
    new THREE.PlaneGeometry(16, 30),
    new THREE.MeshBasicMaterial({ color: skyPalettes[culture][0], side: THREE.DoubleSide }),
  );
  skyRoof.rotation.x = Math.PI / 2;
  skyRoof.position.set(wallX - 6.0, 12.2, winCenterZ);
  street.add(skyPlane, skyWingLeft, skyWingRight, skyRoof);

  // Glowing Winter Moon & Halo
  const moon = new THREE.Mesh(
    new THREE.CircleGeometry(0.46, 24),
    new THREE.MeshBasicMaterial({ color: '#fff8e2' }),
  );
  moon.rotation.y = Math.PI / 2;
  moon.position.set(wallX - 11.4, 5.8, winCenterZ - 1.2);
  const moonHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: getGlowTexture(),
      color: '#dceaff',
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  moonHalo.scale.set(3.4, 3.4, 1);
  moonHalo.position.copy(moon.position);
  street.add(moon, moonHalo);

  // Twinkling Sky Stars
  const starPos = new Float32Array(120 * 3);
  for (let i = 0; i < 120; i++) {
    starPos[i * 3] = wallX - 11.2;
    starPos[i * 3 + 1] = 3.2 + ((i * 37) % 100) * 0.055;
    starPos[i * 3 + 2] = winCenterZ - 8 + ((i * 73) % 160) * 0.1;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  street.add(
    new THREE.Points(
      starGeo,
      new THREE.PointsMaterial({
        size: 0.16,
        map: getGlowTexture(),
        color: '#fff9e6',
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
      }),
    ),
  );

  // 2. SNOWY COBBLESTONE STREET, SIDEWALK CURB & SCULPTED SNOWDRIFTS (Extended full horizon Z!)
  const road = new THREE.Mesh(
    new THREE.PlaneGeometry(6.9, 32),
    new THREE.MeshStandardMaterial({ map: getSnowyCobblestoneTexture(), roughness: 0.78 }),
  );
  road.rotation.x = -Math.PI / 2;
  road.position.set(wallX - 3.6, baseY, winCenterZ);
  street.add(road);

  const snowMat = new THREE.MeshStandardMaterial({ color: '#e5eef8', roughness: 0.84 });
  // Wide snowy ground extension behind the buildings so far corners never show void
  const farSnowGround = new THREE.Mesh(new THREE.PlaneGeometry(8.5, 32), snowMat);
  farSnowGround.rotation.x = -Math.PI / 2;
  farSnowGround.position.set(wallX - 10.2, baseY - 0.08, winCenterZ);
  street.add(farSnowGround);

  // Elevated snowy sidewalks on both edges of the street
  const nearWalk = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.14, 30), snowMat);
  nearWalk.position.set(wallX - 1.1, baseY + 0.07, winCenterZ);
  const farWalk = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.14, 30), snowMat);
  farWalk.position.set(wallX - 4.7, baseY + 0.07, winCenterZ);
  street.add(nearWalk, farWalk);

  // Sculpted snowdrift mounds along curb
  for (let i = 0; i < 7; i++) {
    const mound = new THREE.Mesh(new THREE.SphereGeometry(0.45 + (i % 3) * 0.14, 10, 8), snowMat);
    mound.scale.set(1.2, 0.34, 1.8);
    mound.position.set(wallX - 1.85, baseY + 0.08, winCenterZ - 3.6 + i * 1.35);
    street.add(mound);
  }

  // Two Glowing Vintage Streetlamps (Mobile uses 1 real PointLight + bright halos/cones to keep fragment lights fast!)
  const isMobileStreet =
    typeof window !== 'undefined' &&
    (window.innerWidth < 768 || ('ontouchstart' in window && window.innerWidth < 1024));
  const lamp1 = createVintageStreetlamp(3.05, culture === 'asian' ? '#ff9f66' : '#ffe091', true);
  lamp1.position.set(wallX - 2.05, baseY + 0.12, winCenterZ + 1.05);
  const lamp2 = createVintageStreetlamp(
    2.9,
    culture === 'asian' ? '#ff9f66' : '#ffe091',
    !isMobileStreet,
  );
  lamp2.position.set(wallX - 4.15, baseY + 0.12, winCenterZ - 1.85);
  const outdoorMoonFill = new THREE.PointLight('#9ec4f8', isMobileStreet ? 4.2 : 3.4, 18, 1.4);
  outdoorMoonFill.position.set(wallX - 4.5, 6.4, winCenterZ);
  street.add(lamp1, lamp2, outdoorMoonFill);

  // Helper to add a detailed glowing parallax-style neighbor window
  const litWinMat = new THREE.MeshBasicMaterial({ map: getInteriorWindowTexture() });
  const darkWinMat = new THREE.MeshStandardMaterial({ color: '#1b2636', roughness: 0.25, metalness: 0.4 });
  const trimWhite = new THREE.MeshStandardMaterial({ color: '#dcd5c8', roughness: 0.7 });
  const ironMat = new THREE.MeshStandardMaterial({ color: '#1a1e24', metalness: 0.75, roughness: 0.35 });

  const addNeighborWindow = (
    parent: THREE.Group,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    lit: boolean,
    withBalcony = false,
  ) => {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.08, h + 0.08, w + 0.08), trimWhite);
    frame.position.set(x, y, z);
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(w, h), lit ? litWinMat : darkWinMat);
    pane.rotation.y = Math.PI / 2;
    pane.position.set(x + 0.045, y, z);
    parent.add(frame, pane);

    if (withBalcony) {
      // Fine wrought-iron Juliette balcony with individual vertical balusters & snow-topped handrail
      const baseDeck = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.045, w + 0.26), ironMat);
      baseDeck.position.set(x + 0.16, y - h / 2, z);
      const topRail = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.03, w + 0.26), ironMat);
      topRail.position.set(x + 0.16, y - h / 2 + 0.26, z);
      const railSnow = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.035, w + 0.24), snowMat);
      railSnow.position.set(x + 0.26, y - h / 2 + 0.29, z);
      parent.add(baseDeck, topRail, railSnow);
      const bars = 6;
      for (let b = 0; b <= bars; b++) {
        const bz = z - (w + 0.2) / 2 + (b / bars) * (w + 0.2);
        const baluster = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.26, 6), ironMat);
        baluster.position.set(x + 0.28, y - h / 2 + 0.13, bz);
        parent.add(baluster);
      }
    }
  };

  // Helper to add a crafted wooden front door with mini holiday wreath
  const addFrontDoor = (parent: THREE.Group, x: number, z: number) => {
    const door = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 1.15, 0.54),
      new THREE.MeshStandardMaterial({ color: '#45281a', roughness: 0.72 }),
    );
    door.position.set(x, baseY + 0.62, z);
    const wreath = new THREE.Mesh(
      new THREE.TorusGeometry(0.11, 0.032, 6, 14),
      new THREE.MeshStandardMaterial({ color: '#1b472f', roughness: 0.85 }),
    );
    wreath.rotation.y = Math.PI / 2;
    wreath.position.set(x + 0.06, baseY + 0.78, z);
    parent.add(door, wreath);
  };

  const swayingOutdoorObjects: Array<{ obj: THREE.Object3D; phase: number; amp: number }> = [];

  // Helper to add a smoking brick chimney
  const addSmokingChimney = (x: number, y: number, z: number) => {
    const chim = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.65, 0.32),
      new THREE.MeshStandardMaterial({ color: '#54382c', roughness: 0.9 }),
    );
    chim.position.set(x, y + 0.32, z);
    street.add(chim);

    const smokeMat = new THREE.MeshBasicMaterial({
      color: '#cfdbe8',
      transparent: true,
      opacity: 0.26,
      depthWrite: false,
    });
    for (let s = 0; s < 5; s++) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.14 + s * 0.04, 8, 8), smokeMat);
      puff.position.set(x, y + 0.7 + s * 0.3, z);
      street.add(puff);
      smokePuffs.push({ mesh: puff, baseX: x, baseY: y + 0.68, baseZ: z, phase: s * 0.2 });
    }
  };

  // 3. CULTURE-SPECIFIC UNIQUE 3D BUILDINGS & ICONIC WINTER LANDMARKS
  const bx = wallX - 5.95;

  // Street Furniture: Cast-Iron Sidewalk Bollards & Vintage Winter Postbox for rich realism!
  for (let i = 0; i < 6; i++) {
    const bollard = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.055, 0.56, 8), ironMat);
    bollard.position.set(wallX - 1.98, baseY + 0.38, winCenterZ - 3.4 + i * 1.45);
    const bCap = new THREE.Mesh(new THREE.SphereGeometry(0.046, 8, 8), ironMat);
    bCap.position.set(wallX - 1.98, baseY + 0.67, winCenterZ - 3.4 + i * 1.45);
    street.add(bollard, bCap);
  }
  const postbox = new THREE.Group();
  postbox.position.set(wallX - 4.02, baseY + 0.14, winCenterZ + 1.55);
  const pbMat = new THREE.MeshStandardMaterial({
    color: culture === 'turkish' ? '#d9a426' : '#a81e2c',
    roughness: 0.45,
    metalness: 0.25,
  });
  const pbBody = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.15, 0.86, 14), pbMat);
  pbBody.position.y = 0.43;
  const pbCap = new THREE.Mesh(new THREE.SphereGeometry(0.15, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), pbMat);
  pbCap.position.y = 0.85;
  const pbSnow = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.42), snowMat);
  pbSnow.position.y = 0.89;
  postbox.add(pbBody, pbCap, pbSnow);
  street.add(postbox);

  if (culture === 'turkish') {
    // ---- ISTANBUL DISTINCT NEIGHBORHOOD BUILDINGS (EACH UNIQUE IN COLOR, ROOF & STYLE!) + BOSPHORUS & GALATA ----
    const houses: Array<{
      z: number;
      w: number;
      h: number;
      col: string;
      style: 'cumba_bakery' | 'stone_parapet' | 'turquoise_yali' | 'brick_turret';
    }> = [
      { z: winCenterZ - 3.0, w: 1.95, h: 4.15, col: '#b88d4b', style: 'cumba_bakery' }, // Mustard-ochre Ottoman timber house + green bakery awning!
      { z: winCenterZ - 0.8, w: 2.1, h: 4.85, col: '#d4c7b4', style: 'stone_parapet' }, // Cream Beyoğlu stone apartment with arched parapet & balconies
      { z: winCenterZ + 1.45, w: 1.9, h: 3.75, col: '#4a7a82', style: 'turquoise_yali' }, // Bosphorus turquoise wooden house with gable pediment
      { z: winCenterZ + 3.6, w: 2.0, h: 4.55, col: '#7d3e34', style: 'brick_turret' }, // Red-brick historic corner apartment with domed cupola
    ];

    houses.forEach((h) => {
      const hg = new THREE.Group();
      const mat = new THREE.MeshStandardMaterial({
        map: getArchitecturalFacadeTexture(h.style === 'stone_parapet' ? 'european' : 'turkish', h.col),
        roughness: 0.84,
      });
      const body = new THREE.Mesh(new THREE.BoxGeometry(1.65, h.h, h.w), mat);
      body.position.set(bx, baseY + h.h / 2, h.z);
      hg.add(body);

      if (h.style === 'cumba_bakery') {
        // Protruding Ottoman wooden Cumba + glowing neighborhood Patisserie/Bakery below!
        const cumba = new THREE.Mesh(
          new THREE.BoxGeometry(0.45, h.h * 0.44, h.w * 0.68),
          new THREE.MeshStandardMaterial({ color: '#9c733a', roughness: 0.8 }),
        );
        cumba.position.set(bx + 0.98, baseY + h.h * 0.65, h.z);
        const roof = new THREE.Mesh(new THREE.ConeGeometry(h.w * 0.78, 0.88, 4), snowMat);
        roof.rotation.y = Math.PI / 4;
        roof.position.set(bx, baseY + h.h + 0.44, h.z);
        const awning = new THREE.Mesh(
          new THREE.BoxGeometry(0.55, 0.08, h.w * 0.84),
          new THREE.MeshStandardMaterial({ color: '#1b5438', roughness: 0.72 }),
        );
        awning.rotation.z = -0.32;
        awning.position.set(bx + 1.05, baseY + 1.58, h.z);
        const shopWin = new THREE.Mesh(new THREE.PlaneGeometry(h.w * 0.72, 1.15), litWinMat);
        shopWin.rotation.y = Math.PI / 2;
        shopWin.position.set(bx + 0.84, baseY + 0.88, h.z);
        addNeighborWindow(hg, bx + 1.22, baseY + h.h * 0.66, h.z, 0.62, 0.76, true, false);
        hg.add(cumba, roof, awning, shopWin);
      } else if (h.style === 'stone_parapet') {
        // Beyoğlu Stone Apartment with flat snow-capped cornice, wrought-iron balconies & smoking chimney
        addFrontDoor(hg, bx + 0.84, h.z);
        const cornice = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.16, h.w + 0.14), trimWhite);
        cornice.position.set(bx + 0.05, baseY + h.h, h.z);
        const snowTop = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.14, h.w), snowMat);
        snowTop.position.set(bx, baseY + h.h + 0.12, h.z);
        for (const wy of [2.35, 3.85]) {
          addNeighborWindow(hg, bx + 0.84, baseY + wy, h.z - 0.48, 0.44, 0.78, true, true);
          addNeighborWindow(hg, bx + 0.84, baseY + wy, h.z + 0.48, 0.44, 0.78, wy > 3, true);
        }
        addSmokingChimney(bx + 0.1, baseY + h.h + 0.18, h.z - 0.35);
        hg.add(cornice, snowTop);
      } else if (h.style === 'turquoise_yali') {
        // Charming 2-story turquoise Bosphorus timber house with pitched white-trimmed gable roof
        addFrontDoor(hg, bx + 0.84, h.z + 0.42);
        const gable = new THREE.Mesh(new THREE.ConeGeometry(h.w * 0.74, 1.15, 4), snowMat);
        gable.rotation.y = Math.PI / 4;
        gable.position.set(bx, baseY + h.h + 0.56, h.z);
        addNeighborWindow(hg, bx + 0.84, baseY + 1.15, h.z - 0.38, 0.54, 0.68, true, false);
        addNeighborWindow(hg, bx + 0.84, baseY + 2.65, h.z - 0.42, 0.46, 0.68, true, true);
        addNeighborWindow(hg, bx + 0.84, baseY + 2.65, h.z + 0.42, 0.46, 0.68, true, true);
        hg.add(gable);
      } else {
        // Red-Brick Corner Building crowned with an architectural copper dome turret!
        addFrontDoor(hg, bx + 0.84, h.z);
        const turret = new THREE.Mesh(
          new THREE.CylinderGeometry(0.46, 0.48, 1.05, 14),
          new THREE.MeshStandardMaterial({ color: '#6b362d', roughness: 0.82 }),
        );
        turret.position.set(bx + 0.35, baseY + h.h + 0.5, h.z - 0.5);
        const dome = new THREE.Mesh(
          new THREE.SphereGeometry(0.48, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
          new THREE.MeshStandardMaterial({ color: '#39615a', metalness: 0.5, roughness: 0.42 }),
        );
        dome.position.set(bx + 0.35, baseY + h.h + 1.0, h.z - 0.5);
        const roofSnow = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.14, h.w), snowMat);
        roofSnow.position.set(bx, baseY + h.h + 0.08, h.z);
        addNeighborWindow(hg, bx + 0.84, baseY + 2.3, h.z - 0.45, 0.46, 0.72, true, true);
        addNeighborWindow(hg, bx + 0.84, baseY + 2.3, h.z + 0.45, 0.46, 0.72, false, true);
        addNeighborWindow(hg, bx + 0.84, baseY + 3.65, h.z, 0.64, 0.72, true, true);
        hg.add(turret, dome, roofSnow);
      }

      street.add(hg);
    });

    // Bosphorus Strait Water Strip, Illuminated Bosphorus Bridge & Galata Tower Silhouette!
    const bosphorus = new THREE.Mesh(
      new THREE.PlaneGeometry(4.2, 22),
      new THREE.MeshStandardMaterial({ color: '#0c1f3a', roughness: 0.18, metalness: 0.65 }),
    );
    bosphorus.rotation.x = -Math.PI / 2;
    bosphorus.position.set(wallX - 9.2, baseY - 0.05, winCenterZ);
    street.add(bosphorus);

    // Iconic Galata Tower silhouette rising above the Bosphorus skyline!
    const galata = new THREE.Group();
    galata.position.set(wallX - 9.5, baseY + 1.2, winCenterZ - 3.6);
    const gBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.36, 3.1, 14),
      new THREE.MeshStandardMaterial({ color: '#363b47', roughness: 0.85 }),
    );
    gBody.position.y = 1.55;
    const gRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.36, 0.035, 8, 16),
      new THREE.MeshBasicMaterial({ color: '#ffd88a' }),
    );
    gRing.rotation.x = Math.PI / 2;
    gRing.position.y = 2.9;
    const gCone = new THREE.Mesh(
      new THREE.ConeGeometry(0.38, 1.05, 14),
      new THREE.MeshStandardMaterial({ color: '#242b38', roughness: 0.75 }),
    );
    gCone.position.y = 3.6;
    galata.add(gBody, gRing, gCone);
    street.add(galata);

    const bridgeX = wallX - 9.8;
    const towerMat = new THREE.MeshStandardMaterial({
      color: '#4e5d73',
      emissive: '#f5b856',
      emissiveIntensity: 0.55,
    });
    for (const tz of [winCenterZ - 2.4, winCenterZ + 2.8]) {
      const tL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 3.6, 0.16), towerMat);
      tL.position.set(bridgeX, baseY + 2.2, tz);
      street.add(tL);
    }
    const deck = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.12, 11.5),
      new THREE.MeshBasicMaterial({ color: '#ffd98a' }),
    );
    deck.position.set(bridgeX, baseY + 1.75, winCenterZ);
    street.add(deck);

    for (let i = 0; i <= 26; i++) {
      const u = i / 26;
      const z = winCenterZ - 2.4 + u * 5.2;
      const sag = Math.pow((u - 0.5) * 2, 2) * 1.65;
      const bulb = new THREE.Mesh(
        new THREE.SphereGeometry(0.048, 6, 6),
        new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? '#ffe19c' : '#ff9f66' }),
      );
      bulb.position.set(bridgeX, baseY + 2.15 + sag, z);
      street.add(bulb);
    }
  } else if (culture === 'european') {
    // ---- PARIS / VIENNA DISTINCT BUILDINGS (EACH UNIQUE COLOR, ROOF & STOREFRONT!) ----
    const buildings: Array<{
      z: number;
      w: number;
      h: number;
      col: string;
      style: 'haussmann' | 'terracotta_cafe' | 'gothic_bookshop' | 'sage_cupola';
    }> = [
      { z: winCenterZ - 2.9, w: 2.1, h: 4.55, col: '#cfc5b4', style: 'haussmann' }, // Classic warm ivory limestone + slate mansard
      { z: winCenterZ - 0.55, w: 2.25, h: 4.95, col: '#9e6656', style: 'terracotta_cafe' }, // Dusty terracotta Viennese Café + burgundy awning
      { z: winCenterZ + 1.8, w: 1.9, h: 4.15, col: '#69727c', style: 'gothic_bookshop' }, // Narrow stepped-gable bookshop + emerald awning
      { z: winCenterZ + 3.95, w: 2.1, h: 4.7, col: '#627368', style: 'sage_cupola' }, // Sage baroque apartment with copper roof dome
    ];
    const slateMat = new THREE.MeshStandardMaterial({ color: '#242c38', roughness: 0.72 });

    buildings.forEach((b) => {
      const bg = new THREE.Group();
      const stone = new THREE.MeshStandardMaterial({
        map: getArchitecturalFacadeTexture('european', b.col),
        roughness: 0.84,
      });
      const body = new THREE.Mesh(new THREE.BoxGeometry(1.7, b.h, b.w), stone);
      body.position.set(bx, baseY + b.h / 2, b.z);
      bg.add(body);

      for (const cy of [1.9, 3.3, b.h]) {
        const cornice = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.09, b.w + 0.12), trimWhite);
        cornice.position.set(bx + 0.04, baseY + cy, b.z);
        bg.add(cornice);
      }

      if (b.style === 'haussmann') {
        addFrontDoor(bg, bx + 0.86, b.z);
        const mansard = new THREE.Mesh(new THREE.CylinderGeometry(b.w * 0.52, b.w * 0.68, 1.08, 4), slateMat);
        mansard.rotation.y = Math.PI / 4;
        mansard.position.set(bx, baseY + b.h + 0.54, b.z);
        const snowCap = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.12, b.w * 0.82), snowMat);
        snowCap.position.set(bx, baseY + b.h + 1.1, b.z);
        for (const wy of [2.5, 3.85]) {
          addNeighborWindow(bg, bx + 0.86, baseY + wy, b.z - 0.48, 0.44, 0.78, true, true);
          addNeighborWindow(bg, bx + 0.86, baseY + wy, b.z + 0.48, 0.44, 0.78, wy > 3, true);
        }
        bg.add(mansard, snowCap);
      } else if (b.style === 'terracotta_cafe') {
        const mansard = new THREE.Mesh(new THREE.CylinderGeometry(b.w * 0.54, b.w * 0.68, 1.0, 4), slateMat);
        mansard.rotation.y = Math.PI / 4;
        mansard.position.set(bx, baseY + b.h + 0.5, b.z);
        const awning = new THREE.Mesh(
          new THREE.BoxGeometry(0.58, 0.08, b.w * 0.88),
          new THREE.MeshStandardMaterial({ color: '#7c1c28', roughness: 0.7 }),
        );
        awning.rotation.z = -0.32;
        awning.position.set(bx + 1.06, baseY + 1.68, b.z);
        const shopWin = new THREE.Mesh(new THREE.PlaneGeometry(b.w * 0.78, 1.25), litWinMat);
        shopWin.rotation.y = Math.PI / 2;
        shopWin.position.set(bx + 0.87, baseY + 0.92, b.z);
        for (const wy of [2.55, 3.95]) {
          addNeighborWindow(bg, bx + 0.86, baseY + wy, b.z - 0.5, 0.46, 0.8, true, true);
          addNeighborWindow(bg, bx + 0.86, baseY + wy, b.z + 0.5, 0.46, 0.8, true, true);
        }
        addSmokingChimney(bx - 0.1, baseY + b.h + 0.9, b.z + 0.3);
        bg.add(mansard, awning, shopWin);
      } else if (b.style === 'gothic_bookshop') {
        // Stepped Dutch/Prague triangular gable roof + Emerald Bookshop Awning!
        for (let step = 0; step < 3; step++) {
          const sw = b.w * (0.85 - step * 0.24);
          const gableTier = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.36, sw), stone);
          gableTier.position.set(bx, baseY + b.h + 0.18 + step * 0.34, b.z);
          bg.add(gableTier);
        }
        const awning = new THREE.Mesh(
          new THREE.BoxGeometry(0.52, 0.08, b.w * 0.84),
          new THREE.MeshStandardMaterial({ color: '#1b4f36', roughness: 0.72 }),
        );
        awning.rotation.z = -0.3;
        awning.position.set(bx + 1.03, baseY + 1.64, b.z);
        const shopWin = new THREE.Mesh(new THREE.PlaneGeometry(b.w * 0.72, 1.2), litWinMat);
        shopWin.rotation.y = Math.PI / 2;
        shopWin.position.set(bx + 0.87, baseY + 0.9, b.z);
        addNeighborWindow(bg, bx + 0.86, baseY + 2.6, b.z, 0.72, 0.82, true, true);
        addNeighborWindow(bg, bx + 0.86, baseY + 3.7, b.z, 0.56, 0.68, true, false);
        bg.add(awning, shopWin);
      } else {
        addFrontDoor(bg, bx + 0.86, b.z);
        const dome = new THREE.Mesh(
          new THREE.SphereGeometry(0.65, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55),
          new THREE.MeshStandardMaterial({ color: '#3b645c', metalness: 0.45, roughness: 0.42 }),
        );
        dome.position.set(bx + 0.1, baseY + b.h, b.z);
        const snowTop = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.12, b.w), snowMat);
        snowTop.position.set(bx, baseY + b.h + 0.06, b.z);
        for (const wy of [2.5, 3.8]) {
          addNeighborWindow(bg, bx + 0.86, baseY + wy, b.z - 0.48, 0.44, 0.76, true, true);
          addNeighborWindow(bg, bx + 0.86, baseY + wy, b.z + 0.48, 0.44, 0.76, wy < 3, true);
        }
        bg.add(dome, snowTop);
      }

      street.add(bg);
    });

    // Distant Gothic Cathedral Spires on the winter horizon
    const spireMat = new THREE.MeshStandardMaterial({ color: '#1b2638', roughness: 0.9 });
    for (const sz of [winCenterZ - 1.1, winCenterZ - 0.5]) {
      const spire = new THREE.Mesh(new THREE.ConeGeometry(0.22, 2.2, 6), spireMat);
      spire.position.set(wallX - 9.8, baseY + 4.4, sz);
      street.add(spire);
    }
  } else if (culture === 'american') {
    // ---- AMERICAN SNOWY SUBURBAN STREET: GABLED HOMES, CHRISTMAS LIGHTS, PICKET FENCE & SNOWMAN ----
    const homes = [
      { z: winCenterZ - 2.3, w: 2.35, h: 3.15, col: '#4a322a' },
      { z: winCenterZ + 0.65, w: 2.55, h: 3.45, col: '#2a3d35' },
      { z: winCenterZ + 3.45, w: 2.3, h: 3.2, col: '#3d342c' },
    ];
    const lightPalette = ['#ff4d5a', '#ffd24c', '#3ae374', '#4bcffa'];

    homes.forEach((h, idx) => {
      const hg = new THREE.Group();
      const wallM = new THREE.MeshStandardMaterial({
        map: getArchitecturalFacadeTexture('american', h.col),
        roughness: 0.86,
      });
      const body = new THREE.Mesh(new THREE.BoxGeometry(1.9, h.h, h.w), wallM);
      body.position.set(bx, baseY + h.h / 2, h.z);
      hg.add(body);
      addFrontDoor(hg, bx + 0.96, h.z - 0.55);

      // Snow-covered pitched triangular gable roof
      const roof = new THREE.Mesh(new THREE.ConeGeometry(h.w * 0.8, 1.35, 4), snowMat);
      roof.rotation.y = Math.PI / 4;
      roof.position.set(bx, baseY + h.h + 0.66, h.z);
      hg.add(roof);

      // Front Porch roof + white columns
      const porchRoof = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.14, h.w * 0.92), snowMat);
      porchRoof.position.set(bx + 1.25, baseY + 1.65, h.z);
      hg.add(porchRoof);
      for (const cz of [-h.w * 0.4, h.w * 0.4]) {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.6, 8), trimWhite);
        col.position.set(bx + 1.52, baseY + 0.82, h.z + cz);
        hg.add(col);
      }

      // Festive colorful roofline & porch Christmas lights!
      for (let i = 0; i < 10; i++) {
        const u = i / 9;
        const z = h.z - h.w * 0.46 + u * h.w * 0.92;
        const bulb = new THREE.Mesh(
          new THREE.SphereGeometry(0.046, 6, 6),
          new THREE.MeshBasicMaterial({ color: lightPalette[(i + idx) % lightPalette.length] }),
        );
        bulb.position.set(bx + 1.64, baseY + 1.58, z);
        const topBulb = bulb.clone();
        topBulb.position.set(bx + 0.98, baseY + h.h - 0.02, z);
        hg.add(bulb, topBulb);
      }

      // Cozy glowing windows
      addNeighborWindow(hg, bx + 0.96, baseY + 2.35, h.z - 0.55, 0.48, 0.66, true);
      addNeighborWindow(hg, bx + 0.96, baseY + 2.35, h.z + 0.55, 0.48, 0.66, true);
      addNeighborWindow(hg, bx + 0.96, baseY + 0.95, h.z, 0.72, 0.78, true);

      if (idx === 1) addSmokingChimney(bx - 0.2, baseY + h.h + 0.7, h.z + 0.5);
      street.add(hg);
    });

    // White snowy picket fence along the sidewalk
    for (let i = 0; i < 24; i++) {
      const picket = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.55, 0.07), trimWhite);
      picket.position.set(wallX - 4.05, baseY + 0.34, winCenterZ - 3.6 + i * 0.32);
      street.add(picket);
    }

    // Adorable Front-Yard Snowman with carrot nose, scarf & top hat!
    const sm = new THREE.Group();
    sm.position.set(wallX - 3.55, baseY + 0.12, winCenterZ + 0.2);
    const b1 = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 14), snowMat);
    b1.position.y = 0.28;
    const b2 = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 14), snowMat);
    b2.position.y = 0.72;
    const b3 = new THREE.Mesh(new THREE.SphereGeometry(0.17, 14, 14), snowMat);
    b3.position.y = 1.06;
    const scarf = new THREE.Mesh(
      new THREE.TorusGeometry(0.17, 0.045, 8, 16),
      new THREE.MeshStandardMaterial({ color: '#b82534', roughness: 0.8 }),
    );
    scarf.rotation.x = Math.PI / 2;
    scarf.position.y = 0.92;
    const nose = new THREE.Mesh(
      new THREE.ConeGeometry(0.035, 0.18, 8),
      new THREE.MeshStandardMaterial({ color: '#f26a1b' }),
    );
    nose.rotation.z = -Math.PI / 2;
    nose.position.set(0.2, 1.06, 0);
    const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.13, 0.2, 12), ironMat);
    hat.position.y = 1.28;
    sm.add(b1, b2, b3, scarf, nose, hat);
    street.add(sm);
  } else {
    // ---- ASIAN KYOTO WINTER LANE: MACHIYA HOUSES, CHŌCHIN LANTERNS, TORII GATE & PAGODA ----
    const machiyas = [
      { z: winCenterZ - 2.6, w: 2.1, h: 3.4 },
      { z: winCenterZ - 0.3, w: 2.2, h: 3.7 },
      { z: winCenterZ + 2.0, w: 2.1, h: 3.35 },
      { z: winCenterZ + 4.1, w: 1.9, h: 3.6 },
    ];
    const woodDark = new THREE.MeshStandardMaterial({
      map: getArchitecturalFacadeTexture('asian', '#382a20'),
      roughness: 0.85,
    });
    const tileMat = new THREE.MeshStandardMaterial({ color: '#222830', roughness: 0.72 });

    machiyas.forEach((m, idx) => {
      const mg = new THREE.Group();
      const body = new THREE.Mesh(new THREE.BoxGeometry(1.65, m.h, m.w), woodDark);
      body.position.set(bx, baseY + m.h / 2, m.z);
      mg.add(body);

      // Curved tiered kawara tile roofs blanketed in snow
      const lowerEave = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.12, m.w + 0.18), tileMat);
      lowerEave.rotation.z = -0.25;
      lowerEave.position.set(bx + 1.05, baseY + 1.75, m.z);
      const lowerSnow = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.08, m.w + 0.16), snowMat);
      lowerSnow.rotation.z = -0.25;
      lowerSnow.position.set(bx + 1.05, baseY + 1.83, m.z);

      const upperRoof = new THREE.Mesh(new THREE.ConeGeometry(m.w * 0.76, 0.95, 4), snowMat);
      upperRoof.rotation.y = Math.PI / 4;
      upperRoof.position.set(bx, baseY + m.h + 0.45, m.z);
      mg.add(lowerEave, lowerSnow, upperRoof);

      // Warm Glowing Shoji Windows
      addNeighborWindow(mg, bx + 0.84, baseY + 1.02, m.z, 1.15, 0.92, true);
      addNeighborWindow(mg, bx + 0.84, baseY + 2.55, m.z, 0.95, 0.7, idx % 2 === 0);

      // Glowing Crimson Paper Chōchin Lantern swinging physically in winter wind beneath the snowy eave!
      const lanternPivot = new THREE.Group();
      lanternPivot.position.set(bx + 1.24, baseY + 1.72, m.z + (idx % 2 === 0 ? 0.52 : -0.52));
      const lantern = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.11, 0.18, 8, 12),
        new THREE.MeshBasicMaterial({ color: '#ff4f38' }),
      );
      lantern.position.y = -0.24;
      const lGlow = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: getGlowTexture(),
          color: '#ff6442',
          transparent: true,
          opacity: 0.82,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      );
      lGlow.scale.set(1.05, 1.05, 1);
      lGlow.position.y = -0.24;
      lanternPivot.add(lantern, lGlow);
      swayingOutdoorObjects.push({ obj: lanternPivot, phase: idx * 1.4, amp: 0.24 });
      mg.add(lanternPivot);

      street.add(mg);
    });

    // Illuminated Vermilion Torii Gate & 3-Tier Pagoda Silhouette down the Snowy Lane!
    const vermilion = new THREE.MeshStandardMaterial({
      color: '#b5241e',
      emissive: '#3d0907',
      emissiveIntensity: 0.4,
      roughness: 0.55,
    });
    const torii = new THREE.Group();
    torii.position.set(wallX - 8.6, baseY, winCenterZ + 0.6);
    torii.rotation.y = Math.PI / 2;
    const colL = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 2.7, 10), vermilion);
    colL.position.set(-0.9, 1.35, 0);
    const colR = colL.clone();
    colR.position.x = 0.9;
    const kasagi = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.2, 0.24), vermilion);
    kasagi.position.set(0, 2.68, 0);
    const nuki = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.14, 0.16), vermilion);
    nuki.position.set(0, 2.2, 0);
    torii.add(colL, colR, kasagi, nuki);
    street.add(torii);

    // Snow-dusted Bamboo Stalks beside the street
    const bambooMat = new THREE.MeshStandardMaterial({ color: '#395c3c', roughness: 0.65 });
    for (let i = 0; i < 6; i++) {
      const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.04, 3.4, 6), bambooMat);
      stalk.position.set(wallX - 2.65 - (i % 2) * 0.2, baseY + 1.7, winCenterZ - 1.9 + i * 0.22);
      stalk.rotation.z = (i % 2 === 0 ? 0.06 : -0.05);
      street.add(stalk);
    }
  }

  // Flanking distant buildings at street ends so extreme diagonal views stay 100% continuous
  for (const fz of [winCenterZ - 6.2, winCenterZ - 9.0, winCenterZ + 6.4, winCenterZ + 9.2]) {
    const flank = new THREE.Mesh(
      new THREE.BoxGeometry(2.2, 4.4, 2.6),
      new THREE.MeshStandardMaterial({ color: '#2b323d', roughness: 0.9 }),
    );
    flank.position.set(bx, baseY + 2.2, fz);
    const fSnow = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.2, 2.75), snowMat);
    fSnow.position.set(bx, baseY + 4.48, fz);
    street.add(flank, fSnow);
  }

  // Diverse Winter Trees (Spruce, Wide-Canopy Snowy Cedar & Twinkle-Lit White Birch) swaying gently in the wind!
  const treePlacements: Array<{ x: number; z: number; h: number; kind: 'pine' | 'cedar' | 'birch' }> = [
    { x: wallX - 3.25, z: winCenterZ - 2.6, h: 2.45, kind: 'birch' },
    { x: wallX - 3.55, z: winCenterZ + 2.55, h: 2.55, kind: 'cedar' },
    { x: wallX - 3.3, z: winCenterZ - 5.8, h: 2.8, kind: 'pine' },
    { x: wallX - 3.45, z: winCenterZ + 5.7, h: 2.6, kind: 'birch' },
    { x: wallX - 8.2, z: winCenterZ - 2.2, h: 3.2, kind: 'cedar' },
  ];
  treePlacements.forEach((tp) => {
    const tree =
      tp.kind === 'birch'
        ? createWinterBirchTree(tp.h)
        : tp.kind === 'cedar'
          ? createSnowyCedar(tp.h)
          : createSnowyEvergreen(tp.h);
    tree.position.set(tp.x, baseY + 0.08, tp.z);
    swayingOutdoorObjects.push({ obj: tree, phase: tp.z, amp: tp.kind === 'birch' ? 0.022 : 0.032 });
    street.add(tree);
  });

  // Living Winter Street NPCs: Walking Pedestrians, Playful Dog & Cozy Ginger Cat!
  const streetLife = buildWinterStreetLife(wallX, baseY, winCenterZ);
  street.add(streetLife.group);

  // 4. GPU-ANIMATED 6-POINTED CRYSTALLINE FALLING SNOWFLAKES (Multi-depth layers, mobile-tuned count!)
  const snowCount = isMobileStreet ? 185 : 460;
  const positions = new Float32Array(snowCount * 3);
  const speeds = new Float32Array(snowCount);
  const sizes = new Float32Array(snowCount);
  const phases = new Float32Array(snowCount);

  for (let i = 0; i < snowCount; i++) {
    positions[i * 3] = wallX - 0.45 - Math.random() * 8.2;
    positions[i * 3 + 1] = 0.7 + Math.random() * 6.5;
    positions[i * 3 + 2] = winCenterZ - 4.8 + Math.random() * 9.6;
    speeds[i] = 0.42 + Math.random() * 0.72;
    sizes[i] = 0.55 + Math.random() * 1.1;
    phases[i] = Math.random() * Math.PI * 2;
  }
  const snowGeo = new THREE.BufferGeometry();
  snowGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  snowGeo.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 1));
  snowGeo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  snowGeo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));

  const snowMatShader = createSnowflakePointsMaterial(6.5, 0.7);
  snowMats.push(snowMatShader);
  street.add(new THREE.Points(snowGeo, snowMatShader));

  const updateSmoke = (elapsed: number) => {
    streetLife.update(elapsed);
    for (const s of swayingOutdoorObjects) {
      const w = sampleWinterWind(s.obj.position.x, s.obj.position.z, elapsed);
      s.obj.rotation.x = w.wz * s.amp + Math.sin(elapsed * 1.9 + s.phase) * (s.amp * 0.25);
      s.obj.rotation.z = -w.wx * s.amp;
    }
    for (const p of smokePuffs) {
      const cycle = (elapsed * 0.28 + p.phase) % 1;
      p.mesh.position.y = p.baseY + cycle * 1.85;
      p.mesh.position.z = p.baseZ + Math.sin(elapsed * 0.9 + p.phase * 6) * 0.25 * cycle;
      const sc = 0.7 + cycle * 1.45;
      p.mesh.scale.setScalar(sc);
    }
  };

  return { group: street, updateSmoke };
}
