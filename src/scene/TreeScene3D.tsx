import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { DECORATION_CATALOG, LIGHTS_OPTIONS } from '../../shared/catalog';
import type {
  BackdropStyle,
  DecorationCategory,
  DecorationPublic,
  Lang,
  LightsStyle,
  TopperType,
  TreeTheme,
} from '../../shared/types';
import { buildCulturalRoom, type CulturalRoomHandle } from './culturalRooms';
import { buildDecorationMesh, getGlowTexture } from './decorationMeshes';
import {
  buildSalonPMREMEnvironment,
  createStudioLightingRig,
  SafeGTAOPass,
  type QualityPreset,
} from './lightingStudio';
import { ScenePhysicsWorld } from './physicsEngine';
import { buildRealisticChristmasTree } from './realisticTree';

export interface TreeSceneHandle {
  focusOnDecoration: (item: DecorationPublic) => void;
  resetCamera: () => void;
  triggerBurstAt: (x: number, y: number, z: number) => void;
  captureSnapshot: () => string | null;
}

interface TreeScene3DProps {
  theme: TreeTheme;
  topper: TopperType;
  lights: LightsStyle;
  backdrop: BackdropStyle;
  decorations: DecorationPublic[];
  isOwner: boolean;
  lang: Lang;
  autoRotate: boolean;
  quality: QualityPreset;
  roomLightsOn?: boolean;
  treeLightsOn?: boolean;
  placementCategory: DecorationCategory | null;
  pickedSpot: { posX: number; posY: number; posZ: number; rotationY: number } | null;
  onPickSpot?: (spot: { posX: number; posY: number; posZ: number; rotationY: number }) => void;
  onSelectDecoration?: (item: DecorationPublic) => void;
}

interface TooltipState {
  x: number;
  y: number;
  item: DecorationPublic;
}

interface SparkleBurst {
  points: THREE.Points;
  velocities: Float32Array;
  age: number;
  maxAge: number;
}

const DEFAULT_CAM_POS = new THREE.Vector3(4.35, 2.85, 4.75);
const DEFAULT_CAM_TARGET = new THREE.Vector3(0.12, 2.38, -0.2);

function createStarExtrude(outerR: number, innerR: number, depth: number): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = (i * Math.PI) / 5 - Math.PI / 2;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.035,
    bevelSize: 0.025,
    bevelSegments: 3,
  });
  geo.center();
  return geo;
}

function buildTopperGroup(topper: TopperType): THREE.Group {
  const group = new THREE.Group();
  const brassMat = new THREE.MeshStandardMaterial({
    color: '#ebd083',
    emissive: '#f5b841',
    emissiveIntensity: 1.15,
    metalness: 0.88,
    roughness: 0.16,
  });

  if (topper === 'star') {
    group.add(new THREE.Mesh(createStarExtrude(0.38, 0.15, 0.075), brassMat));
  } else if (topper === 'snowflake') {
    const crystalMat = new THREE.MeshStandardMaterial({
      color: '#f2f9ff',
      emissive: '#bde3ff',
      emissiveIntensity: 1.25,
      metalness: 0.65,
      roughness: 0.12,
    });
    for (let i = 0; i < 3; i++) {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.052, 0.036), crystalMat);
      arm.rotation.z = (i * Math.PI) / 3;
      group.add(arm);
    }
    group.add(new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), crystalMat));
  } else if (topper === 'crown') {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.19, 0.21, 18, 1, true), brassMat);
    base.material.side = THREE.DoubleSide;
    group.add(base);
    const jewelMat = new THREE.MeshStandardMaterial({
      color: '#9c1c2a',
      emissive: '#590d16',
      emissiveIntensity: 0.5,
      roughness: 0.15,
    });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.14, 6), brassMat);
      spike.position.set(Math.cos(a) * 0.21, 0.15, Math.sin(a) * 0.21);
      const pearl = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 10), jewelMat);
      pearl.position.set(Math.cos(a) * 0.21, 0.22, Math.sin(a) * 0.21);
      group.add(spike, pearl);
    }
  } else {
    const bowMat = new THREE.MeshPhysicalMaterial({
      color: '#7c1c28',
      roughness: 0.45,
      sheen: 0.8,
      sheenRoughness: 0.4,
    });
    const loopGeo = new THREE.TorusGeometry(0.22, 0.072, 12, 22);
    const l = new THREE.Mesh(loopGeo, bowMat);
    l.position.set(-0.2, 0.03, 0);
    l.rotation.set(0.15, 0.28, 0.42);
    l.scale.set(1.2, 0.85, 0.62);
    const r = new THREE.Mesh(loopGeo, bowMat);
    r.position.set(0.2, 0.03, 0);
    r.rotation.set(0.15, -0.28, -0.42);
    r.scale.set(1.2, 0.85, 0.62);
    const knot = new THREE.Mesh(new THREE.SphereGeometry(0.095, 14, 14), brassMat);
    const tailL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.38, 0.025), bowMat);
    tailL.position.set(-0.13, -0.22, 0.03);
    tailL.rotation.z = -0.25;
    const tailR = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.38, 0.025), bowMat);
    tailR.position.set(0.13, -0.22, 0.03);
    tailR.rotation.z = 0.25;
    group.add(l, r, knot, tailL, tailR);
  }

  const topperLight = new THREE.PointLight(
    topper === 'snowflake' ? '#d8eeff' : '#ffd584',
    1.9,
    7.5,
    1.5,
  );
  topperLight.name = 'topper_point_light';
  group.add(topperLight);

  // Subtle star halo that blossoms in dark room mode
  const topperHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: getGlowTexture(),
      color: topper === 'snowflake' ? '#cce8ff' : '#ffdb8a',
      transparent: true,
      opacity: 0.35,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  topperHalo.name = 'topper_halo';
  topperHalo.scale.set(0.95, 0.95, 1);
  topperHalo.userData.excludeFromAO = true;
  group.add(topperHalo);

  group.position.set(0, 5.62, 0);
  return group;
}

export const TreeScene3D = forwardRef<TreeSceneHandle, TreeScene3DProps>(function TreeScene3D(
  {
    theme,
    topper,
    lights,
    backdrop,
    decorations,
    isOwner,
    lang,
    autoRotate,
    quality,
    roomLightsOn = true,
    treeLightsOn = true,
    placementCategory,
    pickedSpot,
    onPickSpot,
    onSelectDecoration,
  },
  ref,
) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [tooltip, setTooltip] = useState<TooltipState | null>(null);

  const decorationsRef = useRef<DecorationPublic[]>(decorations);
  const placementCatRef = useRef<DecorationCategory | null>(placementCategory);
  const onPickSpotRef = useRef(onPickSpot);
  const onSelectRef = useRef(onSelectDecoration);
  const autoRotateRef = useRef(autoRotate);
  const roomLightsOnRef = useRef(roomLightsOn);
  const treeLightsOnRef = useRef(treeLightsOn);
  const lightsStyleRef = useRef<LightsStyle>(lights);

  decorationsRef.current = decorations;
  placementCatRef.current = placementCategory;
  onPickSpotRef.current = onPickSpot;
  onSelectRef.current = onSelectDecoration;
  autoRotateRef.current = autoRotate;
  roomLightsOnRef.current = roomLightsOn;
  treeLightsOnRef.current = treeLightsOn;
  lightsStyleRef.current = lights;

  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const composerRef = useRef<EffectComposer | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const roomHolderRef = useRef<THREE.Group | null>(null);
  const roomHandleRef = useRef<CulturalRoomHandle | null>(null);
  const foliageGroupRef = useRef<THREE.Group | null>(null);
  const treeRaycastTargetRef = useRef<THREE.Mesh | null>(null);
  const topperHolderRef = useRef<THREE.Group | null>(null);
  const lightsGroupRef = useRef<THREE.Group | null>(null);
  const decorationsGroupRef = useRef<THREE.Group | null>(null);
  const beaconRef = useRef<THREE.Group | null>(null);
  const bulbDataRef = useRef<
    Array<{
      mesh: THREE.Mesh;
      halo?: THREE.Sprite;
      basePos: THREE.Vector3;
      phase: number;
    }>
  >([]);
  const burstsRef = useRef<SparkleBurst[]>([]);
  const physicsRef = useRef<ScenePhysicsWorld>(new ScenePhysicsWorld());
  const prevDecoIdsRef = useRef<Set<string>>(new Set());
  const userInteractedRef = useRef(false);
  const cameraGoalRef = useRef<{
    pos: THREE.Vector3;
    target: THREE.Vector3;
    active: boolean;
  }>({
    pos: DEFAULT_CAM_POS.clone(),
    target: DEFAULT_CAM_TARGET.clone(),
    active: false,
  });

  const spawnSparkleBurst = (x: number, y: number, z: number) => {
    const scene = sceneRef.current;
    if (!scene) return;
    const count = 36;
    const positions = new Float32Array(count * 3);
    const velocities = new Float32Array(count * 3);

    for (let i = 0; i < count; i++) {
      positions[i * 3] = x;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = z;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI;
      const speed = 0.65 + Math.random() * 1.45;
      velocities[i * 3] = Math.sin(phi) * Math.cos(theta) * speed;
      velocities[i * 3 + 1] = Math.cos(phi) * speed * 0.8 + 0.7;
      velocities[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * speed;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      size: 0.18,
      map: getGlowTexture(),
      color: '#ffe49e',
      transparent: true,
      opacity: 1,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const points = new THREE.Points(geo, mat);
    scene.add(points);
    burstsRef.current.push({ points, velocities, age: 0, maxAge: 1.05 });
  };

  useImperativeHandle(ref, () => ({
    focusOnDecoration(item: DecorationPublic) {
      const radial = new THREE.Vector3(Math.max(0.25, item.posX), 0, Math.max(0.25, item.posZ));
      radial.normalize();
      const targetY = item.category === 'gift' ? 0.35 : item.posY;
      const dist = item.category === 'gift' ? 3.5 : 3.2;
      cameraGoalRef.current = {
        pos: new THREE.Vector3(
          Math.max(-1.8, item.posX + radial.x * dist),
          Math.max(1.15, targetY + 0.62),
          Math.max(-1.8, item.posZ + radial.z * dist),
        ),
        target: new THREE.Vector3(item.posX, targetY, item.posZ),
        active: true,
      };
      userInteractedRef.current = true;
      spawnSparkleBurst(item.posX, targetY, item.posZ);
    },
    resetCamera() {
      cameraGoalRef.current = {
        pos: DEFAULT_CAM_POS.clone(),
        target: DEFAULT_CAM_TARGET.clone(),
        active: true,
      };
    },
    triggerBurstAt(x: number, y: number, z: number) {
      spawnSparkleBurst(x, y, z);
    },
    captureSnapshot() {
      const composer = composerRef.current;
      const renderer = rendererRef.current;
      const scene = sceneRef.current;
      const camera = cameraRef.current;
      if (!renderer || !scene || !camera) return null;
      if (composer) composer.render();
      else renderer.render(scene, camera);
      return renderer.domElement.toDataURL('image/png');
    },
  }));

  // 1. Initialize Renderer, PMREM IBL, PBR Lighting & Quality-Scaled Post-Processing Pipeline
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#181310');
    scene.fog = new THREE.FogExp2('#1f1914', 0.018);
    sceneRef.current = scene;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    const isNarrowViewport = width < 640;
    const isPerf = quality === 'performance';
    const isUltra = quality === 'ultra';

    const camera = new THREE.PerspectiveCamera(isNarrowViewport ? 54 : 42, width / height, 0.1, 60);
    camera.position.copy(DEFAULT_CAM_POS);
    if (isNarrowViewport) {
      camera.position.set(5.1, 3.0, 5.55);
    }
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({
      antialias: !isPerf,
      alpha: false,
      preserveDrawingBuffer: false,
      powerPreference: 'high-performance',
    });
    const maxDpr = isPerf ? 1.0 : isUltra ? 2.0 : 1.35;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, maxDpr));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isPerf;
    renderer.shadowMap.type = isUltra ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    // Blender 4.0+ default cinematic AgX filmic tone mapping (preserves rich candle/fire gold & crimson velvet)
    renderer.toneMapping = THREE.AgXToneMapping;
    renderer.toneMappingExposure = 1.08;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // Custom Two-Tone Twilight Window + Warm Fireplace HDR PMREM Environment
    const envBundle = buildSalonPMREMEnvironment(renderer);
    scene.environment = envBundle.texture;
    scene.environmentIntensity = 0.62;

    // Post-Processing Pipeline scaled by Quality Preset:
    // - Performance: Direct single-pass hardware render (fastest possible 60 FPS on any phone/GPU!)
    // - Balanced: Direct render on phones, subtle Bloom on larger screens (zero heavy GTAO)
    // - Ultra: Full cinematic SafeGTAOPass + UnrealBloomPass + OutputPass
    let composer: EffectComposer | null = null;
    let bloomPass: UnrealBloomPass | null = null;
    if (isUltra || (quality === 'balanced' && !isNarrowViewport)) {
      composer = new EffectComposer(renderer);
      composer.addPass(new RenderPass(scene, camera));

      if (isUltra) {
        const gtaoPass = new SafeGTAOPass(scene, camera, width, height);
        gtaoPass.output = GTAOPass.OUTPUT.Default;
        gtaoPass.updateGtaoMaterial({
          radius: 0.36,
          distanceExponent: 1.8,
          thickness: 0.85,
          scale: 1.0,
          samples: 12,
          distanceFallOff: 1.0,
        });
        gtaoPass.blendIntensity = 0.52;
        composer.addPass(gtaoPass);
      }

      bloomPass = new UnrealBloomPass(new THREE.Vector2(width, height), 0.22, 0.46, 0.9);
      composer.addPass(bloomPass);
      composer.addPass(new OutputPass());
    }
    composerRef.current = composer;

    // Gently constrained architectural camera so users easily decorate without clipping walls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.065;
    controls.target.copy(DEFAULT_CAM_TARGET);
    controls.minDistance = 2.85;
    controls.maxDistance = isNarrowViewport ? 6.9 : 6.35;
    controls.minPolarAngle = 0.72;
    controls.maxPolarAngle = 1.49;
    controls.minAzimuthAngle = 0.04;
    controls.maxAzimuthAngle = 1.52;
    controls.enablePan = false;
    controlsRef.current = controls;

    const stopGlide = () => {
      cameraGoalRef.current.active = false;
      userInteractedRef.current = true;
    };
    controls.addEventListener('start', stopGlide);

    // ---- STUDIO ARCHVIZ LIGHTING RIG (scaled cleanly by Performance / Balanced / Ultra) ----
    const studioLights = createStudioLightingRig(quality);
    scene.add(studioLights.group);

    // Holders
    const roomHolder = new THREE.Group();
    scene.add(roomHolder);
    roomHolderRef.current = roomHolder;

    const foliageGroup = new THREE.Group();
    scene.add(foliageGroup);
    foliageGroupRef.current = foliageGroup;

    const topperHolder = new THREE.Group();
    scene.add(topperHolder);
    topperHolderRef.current = topperHolder;

    const lightsGroup = new THREE.Group();
    scene.add(lightsGroup);
    lightsGroupRef.current = lightsGroup;

    const decorationsGroup = new THREE.Group();
    scene.add(decorationsGroup);
    decorationsGroupRef.current = decorationsGroup;

    // Placement Target Beacon
    const beacon = new THREE.Group();
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.22, 0.022, 10, 28),
      new THREE.MeshBasicMaterial({ color: '#f4c85a' }),
    );
    const orb = new THREE.Mesh(
      new THREE.SphereGeometry(0.09, 14, 14),
      new THREE.MeshBasicMaterial({ color: '#fff0b3', transparent: true, opacity: 0.9 }),
    );
    beacon.add(ring, orb);
    beacon.visible = false;
    scene.add(beacon);
    beaconRef.current = beacon;

    // Cozy drifting indoor golden dust motes
    const dustCount = 55;
    const dustPos = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i++) {
      dustPos[i * 3] = -2.2 + Math.random() * 6.5;
      dustPos[i * 3 + 1] = 0.6 + Math.random() * 5.2;
      dustPos[i * 3 + 2] = -2.2 + Math.random() * 6.5;
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
    const dustPoints = new THREE.Points(
      dustGeo,
      new THREE.PointsMaterial({
        size: 0.075,
        map: getGlowTexture(),
        color: '#ffdfab',
        transparent: true,
        opacity: 0.42,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    scene.add(dustPoints);

    // ---- POINTER RAYCASTING + REAL-TIME MOUSE & TOUCH FOLIAGE/ORNAMENT PHYSICS ----
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let pointerDownPos = { x: 0, y: 0 };
    let hoveredGroup: THREE.Object3D | null = null;
    let lastTreeHitPoint: THREE.Vector3 | null = null;
    let lastFoliagePokeMs = 0;

    const getPointerNdc = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      return rect;
    };

    const pokeTreeAtHit = (
      hitPoint: THREE.Vector3,
      impulseDir: THREE.Vector3,
      radius = 0.48,
      rippleStrength = 0.75,
    ) => {
      physicsRef.current.foliage.poke(hitPoint, impulseDir, radius);
      physicsRef.current.impulseNearbyPendulums(hitPoint, radius + 0.25, rippleStrength, impulseDir);
    };

    const handlePointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
      getPointerNdc(e);
      raycaster.setFromCamera(pointer, camera);

      // Tactile crisp response on desktop click & mobile touch
      const decoHits = raycaster.intersectObjects(decorationsGroup.children, true);
      if (decoHits.length > 0) {
        const hitId = decoHits[0].object.userData.decorationId as string | undefined;
        if (hitId) {
          physicsRef.current.applyPendulumImpulse(`deco:${hitId}`, 1.75, 1.15);
          const hp = decoHits[0].point;
          const pushIn = new THREE.Vector3(-hp.x, -0.25, -hp.z).normalize().multiplyScalar(0.68);
          pokeTreeAtHit(hp, pushIn, 0.46, 0.85);
        }
        return;
      }

      if (treeRaycastTargetRef.current) {
        const treeHits = raycaster.intersectObject(treeRaycastTargetRef.current);
        if (treeHits.length > 0) {
          const hp = treeHits[0].point;
          lastTreeHitPoint = hp.clone();
          const inward = new THREE.Vector3()
            .subVectors(hp, camera.position)
            .normalize()
            .multiplyScalar(0.92);
          inward.y -= 0.32;
          pokeTreeAtHit(hp, inward, 0.54, 1.05);
        }
      }
    };

    const handlePointerMove = (e: PointerEvent) => {
      const rect = getPointerNdc(e);
      raycaster.setFromCamera(pointer, camera);

      const placingCat = placementCatRef.current;
      if (placingCat) {
        setTooltip(null);
        renderer.domElement.style.cursor = 'crosshair';
        if (placingCat === 'gift' && roomHandleRef.current) {
          const hits = raycaster.intersectObject(roomHandleRef.current.groundMesh);
          if (hits.length > 0) {
            const p = hits[0].point;
            const d = Math.hypot(p.x, p.z);
            if (d >= 0.95 && d <= 2.9 && p.x > -2.4 && p.z > -2.4) {
              beacon.position.set(p.x, 0.24, p.z);
              beacon.visible = true;
            }
          }
        } else if (treeRaycastTargetRef.current) {
          const hits = raycaster.intersectObject(treeRaycastTargetRef.current);
          if (hits.length > 0) {
            const hit = hits[0];
            if (hit.point.y >= 1.0 && hit.point.y <= 5.2) {
              const outDir = new THREE.Vector3(hit.point.x, 0, hit.point.z).normalize();
              beacon.position.set(
                hit.point.x + outDir.x * 0.1,
                hit.point.y,
                hit.point.z + outDir.z * 0.1,
              );
              beacon.visible = true;
            }
          }
        }
        return;
      }

      // 1. Subtle, realistic woody branch brushing on mouse hover / touch drag (only disturbed boughs respond!)
      const nowMs = performance.now();
      const pokeInterval = e.pointerType === 'touch' ? 68 : 42;
      if (treeRaycastTargetRef.current && nowMs - lastFoliagePokeMs > pokeInterval) {
        const treeHits = raycaster.intersectObject(treeRaycastTargetRef.current);
        if (treeHits.length > 0) {
          const hp = treeHits[0].point;
          if (lastTreeHitPoint) {
            const delta = new THREE.Vector3().subVectors(hp, lastTreeHitPoint);
            const dist = delta.length();
            if (dist > 0.035 && dist < 1.6) {
              const strength = Math.min(0.72, 0.2 + dist * 1.45);
              delta.normalize().multiplyScalar(strength);
              delta.y -= 0.12 * Math.min(1, dist * 2.0);
              pokeTreeAtHit(hp, delta, 0.45, 0.52);
              lastFoliagePokeMs = nowMs;
            }
          } else {
            const gentleIn = new THREE.Vector3(-hp.x, -0.1, -hp.z).normalize().multiplyScalar(0.32);
            pokeTreeAtHit(hp, gentleIn, 0.42, 0.35);
            lastFoliagePokeMs = nowMs;
          }
          lastTreeHitPoint = hp.clone();
        } else {
          lastTreeHitPoint = null;
        }
      }

      // Skip expensive recursive decoration hover raycast on touch devices during orbit drag (big mobile FPS boost!)
      if (e.pointerType === 'touch') return;

      // 2. Ornament / Gift / Letter hover & tactile pendulum/wobble nudge (desktop mouse)
      const hits = raycaster.intersectObjects(decorationsGroup.children, true);
      if (hits.length > 0) {
        const hitId = hits[0].object.userData.decorationId as string | undefined;
        const foundObj =
          decorationsGroup.children.find((c) => c.userData.decorationId === hitId) ?? null;
        if (hoveredGroup && hoveredGroup !== foundObj) hoveredGroup.scale.setScalar(1);
        if (foundObj && foundObj !== hoveredGroup && hitId) {
          // Physically nudge hanging ornament/letter OR wobble gift box on touch/hover!
          physicsRef.current.applyPendulumImpulse(`deco:${hitId}`, 1.35, 0.9);
        }
        hoveredGroup = foundObj;
        if (hoveredGroup) hoveredGroup.scale.setScalar(1.14);
        renderer.domElement.style.cursor = 'pointer';
        const item = decorationsRef.current.find((d) => d.id === hitId);
        if (item) {
          setTooltip({ x: e.clientX - rect.left, y: e.clientY - rect.top, item });
        }
      } else {
        if (hoveredGroup) {
          hoveredGroup.scale.setScalar(1);
          hoveredGroup = null;
        }
        renderer.domElement.style.cursor = 'grab';
        setTooltip(null);
      }
    };

    const handlePointerUp = (e: PointerEvent) => {
      lastTreeHitPoint = null;
      const moved = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      if (moved > 7) return;

      getPointerNdc(e);
      raycaster.setFromCamera(pointer, camera);

      const placingCat = placementCatRef.current;
      if (placingCat && onPickSpotRef.current) {
        if (placingCat === 'gift' && roomHandleRef.current) {
          const hits = raycaster.intersectObject(roomHandleRef.current.groundMesh);
          if (hits.length > 0) {
            const p = hits[0].point;
            const dist = Math.hypot(p.x, p.z);
            const clampedR = Math.max(1.05, Math.min(2.75, dist));
            const angle = Math.atan2(p.z, p.x);
            const x = Math.max(-2.2, Math.cos(angle) * clampedR);
            const z = Math.max(-2.2, Math.sin(angle) * clampedR);
            spawnSparkleBurst(x, 0.28, z);
            onPickSpotRef.current({
              posX: Number(x.toFixed(3)),
              posY: 0,
              posZ: Number(z.toFixed(3)),
              rotationY: Number(Math.atan2(x, z).toFixed(3)),
            });
          }
        } else if (treeRaycastTargetRef.current) {
          const hits = raycaster.intersectObject(treeRaycastTargetRef.current);
          if (hits.length > 0) {
            const p = hits[0].point;
            if (p.y >= 1.0 && p.y <= 5.2) {
              const outDir = new THREE.Vector3(p.x, 0, p.z).normalize();
              const x = p.x + outDir.x * 0.1;
              const z = p.z + outDir.z * 0.1;
              spawnSparkleBurst(x, p.y, z);
              pokeTreeAtHit(p, outDir.clone().multiplyScalar(-0.95), 0.56, 1.15);
              onPickSpotRef.current({
                posX: Number(x.toFixed(3)),
                posY: Number(p.y.toFixed(3)),
                posZ: Number(z.toFixed(3)),
                rotationY: Number(Math.atan2(x, z).toFixed(3)),
              });
            }
          }
        }
        return;
      }

      const hits = raycaster.intersectObjects(decorationsGroup.children, true);
      if (hits.length > 0) {
        const hitId = hits[0].object.userData.decorationId as string | undefined;
        const item = decorationsRef.current.find((d) => d.id === hitId);
        if (item && onSelectRef.current) {
          const yBurst = item.category === 'gift' ? 0.4 : item.posY;
          spawnSparkleBurst(item.posX, yBurst, item.posZ);
          physicsRef.current.applyPendulumImpulse(`deco:${item.id}`, 2.2, 1.45);
          const origin = new THREE.Vector3(item.posX, yBurst, item.posZ);
          physicsRef.current.impulseNearbyPendulums(origin, 0.85, 0.95);
          if (item.category !== 'gift') {
            pokeTreeAtHit(
              origin,
              new THREE.Vector3(-item.posX, -0.25, -item.posZ).normalize().multiplyScalar(0.95),
              0.52,
              0.85,
            );
          }
          onSelectRef.current(item);
        }
      }
    };

    renderer.domElement.addEventListener('pointerdown', handlePointerDown);
    renderer.domElement.addEventListener('pointermove', handlePointerMove);
    renderer.domElement.addEventListener('pointerup', handlePointerUp);

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.fov = w < 640 ? 54 : 42;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      composer?.setSize(w, h);
    };
    const resizeObs = new ResizeObserver(handleResize);
    resizeObs.observe(container);

    let rafId = 0;
    const clock = new THREE.Clock();
    let roomLightFactor = roomLightsOnRef.current ? 1 : 0;
    let treeLightFactor = treeLightsOnRef.current ? 1 : 0;

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();

      // Smooth cinematic light transitions when toggling room lights / tree lights
      const targetRoom = roomLightsOnRef.current ? 1 : 0;
      const targetTree = treeLightsOnRef.current ? 1 : 0;
      roomLightFactor += (targetRoom - roomLightFactor) * Math.min(1, dt * 4.2);
      treeLightFactor += (targetTree - treeLightFactor) * Math.min(1, dt * 5.2);
      const darkDrama = (1 - roomLightFactor) * treeLightFactor;

      // Realistic dim, peaceful night lighting (soft optical bloom, never blown-out glare!)
      scene.environmentIntensity = 0.14 + roomLightFactor * 0.48 + darkDrama * 0.06;
      renderer.toneMappingExposure = 1.06 - (1 - roomLightFactor) * 0.05;
      if (bloomPass) {
        bloomPass.strength = 0.22 + darkDrama * 0.15;
        bloomPass.threshold = 0.9 - darkDrama * 0.12;
        bloomPass.radius = 0.46 + darkDrama * 0.14;
      }

      if (
        autoRotateRef.current &&
        !userInteractedRef.current &&
        !placementCatRef.current &&
        !cameraGoalRef.current.active
      ) {
        const baseAzimuth = Math.atan2(DEFAULT_CAM_POS.x, DEFAULT_CAM_POS.z);
        const radius = Math.hypot(DEFAULT_CAM_POS.x, DEFAULT_CAM_POS.z);
        const az = baseAzimuth + Math.sin(elapsed * 0.2) * 0.28;
        camera.position.x = Math.sin(az) * radius;
        camera.position.z = Math.cos(az) * radius;
        camera.position.y = DEFAULT_CAM_POS.y + Math.sin(elapsed * 0.32) * 0.07;
      }

      if (cameraGoalRef.current.active) {
        camera.position.lerp(cameraGoalRef.current.pos, Math.min(1, dt * 4.5));
        controls.target.lerp(cameraGoalRef.current.target, Math.min(1, dt * 4.5));
        if (
          camera.position.distanceTo(cameraGoalRef.current.pos) < 0.05 &&
          controls.target.distanceTo(cameraGoalRef.current.target) < 0.05
        ) {
          cameraGoalRef.current.active = false;
        }
      }
      controls.update();

      // Step Real-Time Physics (Foliage spring-damper pokes, ornament pendulums, gift wobble & drop-bounce)
      physicsRef.current.step(dt, elapsed);
      roomHandleRef.current?.update(elapsed, roomLightFactor);

      const lightDef = LIGHTS_OPTIONS.find((l) => l.id === lightsStyleRef.current) ?? LIGHTS_OPTIONS[0];
      studioLights.update(elapsed, roomLightFactor, treeLightFactor, [
        lightDef.colors[0],
        lightDef.colors[1] ?? lightDef.colors[0],
      ]);

      dustPoints.position.y = Math.sin(elapsed * 0.35) * 0.12;
      (dustPoints.material as THREE.PointsMaterial).opacity = 0.36 + darkDrama * 0.38;

      if (topperHolderRef.current) {
        topperHolderRef.current.rotation.y = Math.sin(elapsed * 0.45) * 0.18 + Math.PI / 4;
        const tLight = topperHolderRef.current.getObjectByName('topper_point_light') as
          | THREE.PointLight
          | undefined;
        if (tLight) {
          tLight.intensity = (1.45 + darkDrama * 0.65) * treeLightFactor;
        }
        const tHalo = topperHolderRef.current.getObjectByName('topper_halo') as
          | THREE.Sprite
          | undefined;
        if (tHalo) {
          (tHalo.material as THREE.SpriteMaterial).opacity =
            (0.18 + darkDrama * 0.2) * treeLightFactor;
          const hs = 0.72 + darkDrama * 0.22 + Math.sin(elapsed * 2.2) * 0.04;
          tHalo.scale.set(hs, hs, 1);
        }
        topperHolderRef.current.traverse((obj) => {
          if (obj instanceof THREE.Mesh) {
            const m = obj.material as THREE.MeshStandardMaterial;
            if (m && m.emissive && m.emissive.getHex() !== 0) {
              m.emissiveIntensity = (0.95 + darkDrama * 0.45) * treeLightFactor;
            }
          }
        });
      }

      // Sync micro-LED fairy lights with branch cantilever physics & soft realistic low-glare glow!
      for (const b of bulbDataRef.current) {
        physicsRef.current.foliage.evaluateAt(b.basePos, b.mesh.position);
        const pulse = 0.72 + 0.28 * Math.sin(elapsed * 2.2 + b.phase);
        const mat = b.mesh.material as THREE.MeshStandardMaterial;
        mat.emissiveIntensity = (1.15 + pulse * 0.85 + darkDrama * (0.45 + pulse * 0.35)) * treeLightFactor;
        if (b.halo) {
          b.halo.position.copy(b.mesh.position);
          const hMat = b.halo.material as THREE.SpriteMaterial;
          hMat.opacity = (0.08 + darkDrama * 0.16) * pulse * treeLightFactor;
          const hs = 0.17 + darkDrama * 0.08 * pulse;
          b.halo.scale.set(hs, hs, 1);
        }
      }

      for (const child of decorationsGroup.children) {
        const halo = child.getObjectByName('unread_halo') as THREE.Sprite | undefined;
        if (halo) {
          const s = 0.65 + Math.sin(elapsed * 3.0 + child.position.x) * 0.1;
          halo.scale.set(s, s, 1);
        }
      }

      if (beacon.visible) {
        beacon.rotation.y = elapsed * 2.2;
        beacon.scale.setScalar(1 + Math.sin(elapsed * 5.5) * 0.1);
      }

      for (let i = burstsRef.current.length - 1; i >= 0; i--) {
        const b = burstsRef.current[i];
        b.age += dt;
        if (b.age >= b.maxAge) {
          scene.remove(b.points);
          b.points.geometry.dispose();
          (b.points.material as THREE.Material).dispose();
          burstsRef.current.splice(i, 1);
          continue;
        }
        const arr = b.points.geometry.attributes.position.array as Float32Array;
        for (let p = 0; p < arr.length / 3; p++) {
          b.velocities[p * 3 + 1] -= 2.2 * dt;
          arr[p * 3] += b.velocities[p * 3] * dt;
          arr[p * 3 + 1] += b.velocities[p * 3 + 1] * dt;
          arr[p * 3 + 2] += b.velocities[p * 3 + 2] * dt;
        }
        b.points.geometry.attributes.position.needsUpdate = true;
        (b.points.material as THREE.PointsMaterial).opacity = 1 - b.age / b.maxAge;
      }

      if (composer) composer.render();
      else renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(rafId);
      resizeObs.disconnect();
      controls.removeEventListener('start', stopGlide);
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      renderer.domElement.removeEventListener('pointermove', handlePointerMove);
      renderer.domElement.removeEventListener('pointerup', handlePointerUp);
      roomHandleRef.current?.dispose();
      envBundle.dispose();
      controls.dispose();
      composer?.dispose();
      renderer.dispose();
    };
  }, [quality]);

  useEffect(() => {
    if (autoRotate) userInteractedRef.current = false;
  }, [autoRotate]);

  // 2. Rebuild Cultural Room Scene whenever `backdrop` or `quality` changes
  useEffect(() => {
    const holder = roomHolderRef.current;
    if (!holder) return;
    if (roomHandleRef.current) {
      holder.remove(roomHandleRef.current.group);
      roomHandleRef.current.dispose();
      roomHandleRef.current = null;
    }
    const nextRoom = buildCulturalRoom(backdrop);
    holder.add(nextRoom.group);
    roomHandleRef.current = nextRoom;
  }, [backdrop, quality]);

  // 3. Rebuild Botanical Instanced Pine Tree whenever `theme` or `quality` changes
  useEffect(() => {
    const group = foliageGroupRef.current;
    if (!group) return;
    while (group.children.length > 0) {
      const child = group.children.pop()!;
      child.traverse((o) => {
        if (o instanceof THREE.Mesh) {
          o.geometry.dispose();
          if (Array.isArray(o.material)) o.material.forEach((m) => m.dispose());
          else o.material.dispose();
        }
      });
    }
    const built = buildRealisticChristmasTree(theme, physicsRef.current.foliage.uniforms, quality);
    group.add(built.group);
    treeRaycastTargetRef.current = built.raycastTarget;
  }, [theme, quality]);

  // 4. Rebuild Topper
  useEffect(() => {
    const holder = topperHolderRef.current;
    if (!holder) return;
    while (holder.children.length > 0) holder.remove(holder.children[0]);
    holder.add(buildTopperGroup(topper));
  }, [topper, quality]);

  // 5. Rebuild Micro-LED Fairy Lights + Dark-Room Bokeh Glow Halos scaled by quality
  useEffect(() => {
    const group = lightsGroupRef.current;
    if (!group) return;
    while (group.children.length > 0) group.remove(group.children[0]);
    bulbDataRef.current = [];

    const lightDef = LIGHTS_OPTIONS.find((l) => l.id === lights) ?? LIGHTS_OPTIONS[0];
    const isPerf = quality === 'performance';
    const isUltra = quality === 'ultra';
    const bulbGeo = new THREE.SphereGeometry(0.028, isPerf ? 5 : 8, isPerf ? 5 : 8);
    const glowTex = getGlowTexture();

    const totalBulbs = isPerf ? 68 : isUltra ? 138 : 104;
    const haloStep = isPerf ? 4 : isUltra ? 2 : 3;
    for (let i = 0; i < totalBulbs; i++) {
      const u = i / totalBulbs;
      const y = 0.92 + u * 4.35;
      const r = (1 - (y - 0.78) / 4.67) * 1.98 + 0.1 + ((i % 3) - 1) * 0.04;
      const angle = u * Math.PI * 2 * 7.8 + 0.4;
      const hex = lightDef.colors[i % lightDef.colors.length];

      const mat = new THREE.MeshStandardMaterial({
        color: hex,
        emissive: hex,
        emissiveIntensity: 2.2,
        roughness: 0.15,
      });
      const basePos = new THREE.Vector3(Math.cos(angle) * r, y, Math.sin(angle) * r);
      const bulb = new THREE.Mesh(bulbGeo, mat);
      bulb.position.copy(basePos);
      group.add(bulb);

      let halo: THREE.Sprite | undefined;
      if (i % haloStep === 0) {
        halo = new THREE.Sprite(
          new THREE.SpriteMaterial({
            map: glowTex,
            color: hex,
            transparent: true,
            opacity: 0.16,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          }),
        );
        halo.position.copy(basePos);
        halo.scale.set(0.24, 0.24, 1);
        halo.userData.excludeFromAO = true;
        group.add(halo);
      }

      bulbDataRef.current.push({ mesh: bulb, halo, basePos, phase: i * 0.79 });
    }
  }, [lights, quality]);

  // 6. Sync Decorations onto 3D Tree + Register Pendulum & Gift Wobble/Drop-Bounce Physics!
  useEffect(() => {
    const group = decorationsGroupRef.current;
    if (!group) return;
    const physics = physicsRef.current;
    physics.clearDecorationsByPrefix('deco:');

    while (group.children.length > 0) group.remove(group.children[0]);

    const prevIds = prevDecoIdsRef.current;
    const nextIds = new Set<string>();

    for (const item of decorations) {
      nextIds.add(item.id);
      const isNewlyAdded = prevIds.size > 0 && !prevIds.has(item.id);
      const showUnread = isOwner && !item.isOpened;
      const meshGroup = buildDecorationMesh(item, showUnread);
      group.add(meshGroup);

      if (item.category === 'gift') {
        physics.registerGiftWobble(`deco:${item.id}`, meshGroup);
        if (isNewlyAdded) {
          physics.spawnGiftDrop(meshGroup, 1.25);
        }
      } else {
        // Hanging ornaments & letters act as damped physical pendulums!
        physics.registerPendulum(`deco:${item.id}`, meshGroup, {
          stiffness: item.category === 'letter' ? 14 : 20,
          damping: 2.2,
          windSensitivity: 0.08,
          initialKick: isNewlyAdded ? 3.2 : 0.25,
        });
      }
    }

    prevDecoIdsRef.current = nextIds;
  }, [decorations, isOwner, quality]);

  // 7. Show picked spot beacon
  useEffect(() => {
    const beacon = beaconRef.current;
    if (!beacon) return;
    if (pickedSpot) {
      beacon.position.set(
        pickedSpot.posX,
        pickedSpot.posY === 0 ? 0.24 : pickedSpot.posY,
        pickedSpot.posZ,
      );
      beacon.visible = true;
    } else if (!placementCategory) {
      beacon.visible = false;
    }
  }, [pickedSpot, placementCategory]);

  const catalogItem = tooltip
    ? DECORATION_CATALOG.find((c) => c.kind === tooltip.item.kind)
    : null;

  return (
    <div className="relative h-full w-full touch-none select-none overflow-hidden">
      <div ref={containerRef} className="h-full w-full touch-none" />

      {tooltip && !placementCategory && (
        <div
          className="pointer-events-none absolute z-30 -translate-x-1/2 -translate-y-full pb-3 transition-opacity duration-150"
          style={{ left: tooltip.x, top: tooltip.y }}
        >
          <div className="atelier-card flex items-center gap-2.5 rounded-2xl px-3.5 py-2 text-xs shadow-2xl">
            <span className="text-base">{tooltip.item.moodEmoji || catalogItem?.emoji || '🎄'}</span>
            <div>
              <div className="font-display text-sm font-bold text-[#2b211a]">
                {tooltip.item.isAnonymous
                  ? lang === 'tr'
                    ? 'Gizli Arkadaş'
                    : 'Secret Friend'
                  : tooltip.item.senderName}
              </div>
              <div className="text-[11px] text-[#6d5a47]">
                {catalogItem ? (lang === 'tr' ? catalogItem.tr : catalogItem.en) : tooltip.item.kind}
                {tooltip.item.ownerLiked ? ' • ♥' : ''}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
});
