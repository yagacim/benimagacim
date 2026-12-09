import * as THREE from 'three';
import { RectAreaLightUniformsLib } from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';

/**
 * SafeGTAOPass: Prevents Three.js GTAOPass normal/depth overrideMaterial from treating
 * transparent shaders (candle flames, volumetric fire, window light shafts, glass panes,
 * contact shadow decals, alpha-tested pine cards, sprites & particle snow) as opaque solid boxes!
 */
export class SafeGTAOPass extends GTAOPass {
  override render(
    renderer: THREE.WebGLRenderer,
    writeBuffer: THREE.WebGLRenderTarget,
    readBuffer: THREE.WebGLRenderTarget,
    deltaTime: number,
    maskActive: boolean,
  ): void {
    const hidden: THREE.Object3D[] = [];
    this.scene.traverse((obj) => {
      if (!obj.visible) return;
      if (
        obj.userData?.excludeFromAO ||
        obj instanceof THREE.Sprite ||
        obj instanceof THREE.Points
      ) {
        obj.visible = false;
        hidden.push(obj);
        return;
      }
      if (obj instanceof THREE.Mesh) {
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        const isNonSolid = mats.some(
          (m) =>
            m &&
            (m.transparent ||
              m.depthWrite === false ||
              m.alphaTest > 0 ||
              m instanceof THREE.ShaderMaterial),
        );
        if (isNonSolid) {
          obj.visible = false;
          hidden.push(obj);
        }
      }
    });

    try {
      super.render(renderer, writeBuffer, readBuffer, deltaTime, maskActive);
    } finally {
      for (const obj of hidden) {
        obj.visible = true;
      }
    }
  }
}

/**
 * Architectural Interior Lighting & Shadow Studio
 * - Custom two-tone HDR-style PMREM Environment Map (Cool Winter Window on -X, Warm Hearth Fire on +X/-Z,
 *   Soft Cream Chandelier Ceiling Bounce on +Y, Warm Oak Floor Bounce on -Y)
 * - Physically accurate RectAreaLight panels for the tall window and fireplace opening
 * - Tight-frustum 2048px PCFSoftShadowMap key lights with normalBias for crisp artifact-free shadows
 * - Soft radial Contact Shadow (AO) decals so gifts, tree collar, and furniture sit physically grounded
 */

let contactShadowTex: THREE.CanvasTexture | null = null;

export function getContactShadowTexture(): THREE.CanvasTexture {
  if (contactShadowTex) return contactShadowTex;
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(14, 9, 5, 0.68)');
  grad.addColorStop(0.42, 'rgba(18, 12, 7, 0.36)');
  grad.addColorStop(0.75, 'rgba(20, 14, 9, 0.1)');
  grad.addColorStop(1, 'rgba(20, 14, 9, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  contactShadowTex = tex;
  return tex;
}

export function createContactShadowMesh(
  radiusX: number,
  radiusZ = radiusX,
  opacity = 0.65,
): THREE.Mesh {
  const mat = new THREE.MeshBasicMaterial({
    map: getContactShadowTexture(),
    transparent: true,
    opacity,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(radiusX * 2, radiusZ * 2), mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.044; // cleanly above every rug & tatami without z-fighting
  mesh.renderOrder = 2;
  mesh.userData.excludeFromAO = true;
  return mesh;
}

/**
 * Generates a custom two-tone holiday salon HDR environment texture baked via PMREMGenerator.
 * Gives metallic ornaments, blown-glass baubles, brass sconces, and oak parquet realistic
 * cool-blue winter twilight reflections on the window side and warm amber hearth reflections on the fireplace side!
 */
export function buildSalonPMREMEnvironment(renderer: THREE.WebGLRenderer): {
  texture: THREE.Texture;
  dispose: () => void;
} {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color('#211a14');

  // Soft enclosed warm interior room shell
  const roomBox = new THREE.Mesh(
    new THREE.BoxGeometry(20, 14, 20),
    new THREE.MeshBasicMaterial({ color: '#2b221a', side: THREE.BackSide }),
  );
  envScene.add(roomBox);

  // 1) Cool Snowy Winter Window Softbox on Left (-X)
  const winPanel = new THREE.Mesh(
    new THREE.PlaneGeometry(7.5, 8.5),
    new THREE.MeshBasicMaterial({ color: new THREE.Color('#8ec2ff').multiplyScalar(2.6) }),
  );
  winPanel.position.set(-9.6, 1.4, 1.5);
  winPanel.rotation.y = Math.PI / 2;
  envScene.add(winPanel);

  // 2) Warm Fireplace Hearth Softbox on Back-Right (+X, -Z)
  const firePanel = new THREE.Mesh(
    new THREE.PlaneGeometry(5.5, 4.2),
    new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff9638').multiplyScalar(4.2) }),
  );
  firePanel.position.set(3.5, -1.8, -9.6);
  envScene.add(firePanel);

  // 3) Warm Cream Salon Chandelier Overhead Softbox (+Y)
  const ceilingPanel = new THREE.Mesh(
    new THREE.PlaneGeometry(8.5, 8.5),
    new THREE.MeshBasicMaterial({ color: new THREE.Color('#fff0d4').multiplyScalar(1.9) }),
  );
  ceilingPanel.position.set(2.5, 6.7, 2.5);
  ceilingPanel.rotation.x = Math.PI / 2;
  envScene.add(ceilingPanel);

  // 4) Warm Oak Floor Bounce (-Y)
  const floorPanel = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 18),
    new THREE.MeshBasicMaterial({ color: new THREE.Color('#7a5b3e').multiplyScalar(0.95) }),
  );
  floorPanel.position.set(0, -6.7, 0);
  floorPanel.rotation.x = -Math.PI / 2;
  envScene.add(floorPanel);

  // 5) Subtle warm fairy-light specular sparkles in environment
  const sparkleMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#ffe094').multiplyScalar(3.4),
  });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.35, 8, 8), sparkleMat);
    dot.position.set(Math.cos(a) * 8.5, -1.5 + (i % 3) * 2.2, Math.sin(a) * 8.5);
    envScene.add(dot);
  }

  const rt = pmrem.fromScene(envScene, 0.045);

  // Clean up temporary environment scene geometries
  envScene.traverse((o) => {
    if (o instanceof THREE.Mesh) {
      o.geometry.dispose();
      (o.material as THREE.Material).dispose();
    }
  });
  pmrem.dispose();

  return {
    texture: rt.texture,
    dispose: () => rt.dispose(),
  };
}

export interface StudioLightRig {
  group: THREE.Group;
  fireAreaLight: THREE.RectAreaLight;
  update: (
    elapsed: number,
    roomFactor?: number,
    treeFactor?: number,
    lightPaletteHex?: [string, string],
  ) => void;
}

export type QualityPreset = 'performance' | 'balanced' | 'ultra';

export function detectDefaultQuality(): QualityPreset {
  if (typeof window === 'undefined') return 'balanced';
  try {
    const saved = localStorage.getItem('benimagacim_quality');
    if (saved === 'performance' || saved === 'balanced' || saved === 'ultra') {
      return saved;
    }
  } catch {
    // ignore
  }
  const isTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  const isMobile = window.innerWidth < 768 || (isTouch && window.innerWidth < 1024);
  if (isMobile) return 'performance';
  const cores = navigator.hardwareConcurrency || 4;
  return cores >= 6 ? 'ultra' : 'balanced';
}

export function createStudioLightingRig(quality: QualityPreset): StudioLightRig {
  const isPerf = quality === 'performance';
  const isUltra = quality === 'ultra';

  if (isUltra) {
    RectAreaLightUniformsLib.init();
  }
  const group = new THREE.Group();

  // 1. Subtle natural interior bounce hemisphere light (warm ceiling -> earthy floor; turns deep midnight blue when room lights are off)
  const dayHemiSky = new THREE.Color('#f5e7d2');
  const nightHemiSky = new THREE.Color('#223352');
  const dayHemiGround = new THREE.Color('#473425');
  const nightHemiGround = new THREE.Color('#140d08');
  const hemi = new THREE.HemisphereLight('#f5e7d2', '#473425', isUltra ? 0.62 : 0.85);
  group.add(hemi);

  // 2. Window Area Light (Ultra uses RectAreaLight for realistic soft specular reflections)
  const windowArea = new THREE.RectAreaLight('#bad8ff', isUltra ? 2.8 : 0, 2.8, 4.5);
  windowArea.position.set(-3.05, 3.35, 1.5);
  windowArea.lookAt(0.8, 1.5, 0.6);
  if (isUltra) group.add(windowArea);

  // 3. Fireplace Hearth Area Light (Ultra uses RectAreaLight)
  const fireAreaLight = new THREE.RectAreaLight('#ff8f32', isUltra ? 4.4 : 0, 1.5, 1.35);
  fireAreaLight.position.set(2.45, 0.85, -2.72);
  fireAreaLight.lookAt(0.6, 0.7, 1.2);
  if (isUltra) group.add(fireAreaLight);

  // 4. Crisp Window Moonlight Key Shadow Caster (Disabled in Performance mode for maximum mobile FPS!)
  const windowKey = new THREE.DirectionalLight('#c4dcff', isUltra ? 1.35 : 1.55);
  windowKey.position.set(-4.8, 5.1, 2.4);
  windowKey.target.position.set(0.4, 1.3, 0.1);
  windowKey.castShadow = !isPerf;
  if (!isPerf) {
    const shadowRes = isUltra ? 2048 : 1024;
    windowKey.shadow.mapSize.set(shadowRes, shadowRes);
    windowKey.shadow.camera.near = 1.2;
    windowKey.shadow.camera.far = 15.5;
    windowKey.shadow.camera.left = -4.2;
    windowKey.shadow.camera.right = 4.2;
    windowKey.shadow.camera.top = 5.4;
    windowKey.shadow.camera.bottom = -1.6;
    windowKey.shadow.bias = -0.0003;
    windowKey.shadow.normalBias = 0.028;
    windowKey.shadow.radius = isUltra ? 3.2 : 2.2;
  }
  group.add(windowKey, windowKey.target);

  // 5. Warm Salon Chandelier SpotLight (Shadow casting enabled only in Ultra mode)
  const salonSpot = new THREE.SpotLight('#ffe4bc', 18.0, 15, Math.PI / 3.1, 0.78, 1.5);
  salonSpot.position.set(3.2, 6.2, 3.6);
  salonSpot.target.position.set(0.2, 1.6, -0.1);
  salonSpot.castShadow = isUltra;
  if (isUltra) {
    salonSpot.shadow.mapSize.set(1024, 1024);
    salonSpot.shadow.bias = -0.0003;
    salonSpot.shadow.normalBias = 0.022;
    salonSpot.shadow.radius = 3.5;
  }
  group.add(salonSpot, salonSpot.target);

  // 6. Multi-Layer Evergreen Fairy-Light Illumination (Perf: 2 lights, Balanced: 3 lights, Ultra: 4 lights)
  const treeInnerLower = new THREE.PointLight('#ffc870', 1.75, 5.8, 1.85);
  treeInnerLower.position.set(0.72, 1.72, 0.72);
  const treeInnerMid = new THREE.PointLight('#ffd896', 1.45, 5.4, 1.85);
  treeInnerMid.position.set(-0.32, 3.4, 0.62);
  const treeInnerSide = new THREE.PointLight('#ffbe66', 0.85, 6.2, 1.85);
  treeInnerSide.position.set(0.9, 2.8, -0.52);
  const treeFloorAura = new THREE.PointLight('#ffd082', 0.6, 6.8, 1.8);
  treeFloorAura.position.set(0.28, 1.0, 1.3);
  group.add(treeInnerLower, treeInnerMid);
  if (!isPerf) group.add(treeInnerSide);
  if (isUltra) group.add(treeFloorAura);

  const tmpColorA = new THREE.Color();
  const tmpColorB = new THREE.Color();

  const update = (
    elapsed: number,
    roomFactor = 1,
    treeFactor = 1,
    lightPaletteHex?: [string, string],
  ) => {
    const flicker =
      1.0 +
      Math.sin(elapsed * 7.2) * 0.1 +
      Math.sin(elapsed * 13.8) * 0.05 +
      Math.cos(elapsed * 20.4) * 0.035;

    // Realistic dim winter night atmosphere when room lights are off
    hemi.color.copy(nightHemiSky).lerp(dayHemiSky, roomFactor);
    hemi.groundColor.copy(nightHemiGround).lerp(dayHemiGround, roomFactor);
    hemi.intensity = 0.11 + 0.51 * roomFactor;

    salonSpot.intensity = 18.0 * roomFactor;
    windowArea.intensity = 0.88 + 1.92 * roomFactor;
    windowKey.intensity = 0.42 + 0.93 * roomFactor;

    // Soft cozy hearth ember glow in dark room
    fireAreaLight.intensity = (1.35 + 2.95 * roomFactor) * flicker;

    // Gentle, realistic dark-room candlelit fairy-light atmosphere (subtle & cinematic, never overblown!)
    const darkDrama = (1 - roomFactor) * treeFactor;
    const shimmerA = 0.95 + 0.05 * Math.sin(elapsed * 2.2);
    const shimmerB = 0.95 + 0.05 * Math.cos(elapsed * 2.7 + 1.2);

    if (lightPaletteHex) {
      tmpColorA.set(lightPaletteHex[0]);
      tmpColorB.set(lightPaletteHex[1]);
      treeInnerLower.color.copy(tmpColorA);
      treeInnerMid.color.copy(tmpColorB);
      treeInnerSide.color.copy(tmpColorA).lerp(tmpColorB, 0.5);
      treeFloorAura.color.copy(tmpColorA);
    }

    treeInnerLower.intensity = (1.7 + darkDrama * 1.15) * treeFactor * shimmerA;
    treeInnerLower.distance = 5.6 + darkDrama * 2.4;

    treeInnerMid.intensity = (1.4 + darkDrama * 0.95) * treeFactor * shimmerB;
    treeInnerMid.distance = 5.2 + darkDrama * 2.2;

    treeInnerSide.intensity = (0.8 + darkDrama * 0.75) * treeFactor * shimmerA;
    treeInnerSide.distance = 5.6 + darkDrama * 2.0;

    treeFloorAura.intensity = (0.55 + darkDrama * 0.72) * treeFactor * shimmerB;
    treeFloorAura.distance = 6.2 + darkDrama * 2.2;
  };

  return { group, fireAreaLight, update };
}
