import * as THREE from 'three';
import { TREE_THEMES } from '../../shared/catalog';
import type { TreeTheme } from '../../shared/types';
import { createContactShadowMesh, type QualityPreset } from './lightingStudio';
import { FOLIAGE_POKE_SLOTS, type FoliagePokeUniforms } from './physicsEngine';

/**
 * Injects Pivot-Based Euler-Bernoulli Cantilever Beam + GPU Gems 3 Length-Preserving Branch Physics
 * into MeshStandardMaterial:
 * - For InstancedMesh pine fronds & woody limbs (stem at local z=0 -> tip at z=1):
 *   Pivot is locked at the branch root (z=0), deflection follows cantilever curve z^2*(1.5 - 0.5*z),
 *   and vertex distance from branch pivot is strictly preserved (eliminates rubber/jelly stretching!).
 * - High-frequency Crysis detail needle flutter activates ONLY on disturbed bough edges.
 */
function applyFoliagePhysicsToMaterial(
  mat: THREE.MeshStandardMaterial,
  pokeUniforms?: FoliagePokeUniforms,
  cacheTag = 'default',
  isBranchInstance = false,
) {
  if (!pokeUniforms) return;
  mat.customProgramCacheKey = () => `cantilever_foliage_${cacheTag}`;
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTreeTime = pokeUniforms.uTreeTime;
    shader.uniforms.uPokePos = pokeUniforms.uPokePos;
    shader.uniforms.uPokeDisp = pokeUniforms.uPokeDisp;
    shader.uniforms.uPokeRadius = pokeUniforms.uPokeRadius;
    shader.uniforms.uPokeSpeed = pokeUniforms.uPokeSpeed;

    shader.vertexShader = shader.vertexShader.replace(
      '#include <common>',
      `#include <common>
      uniform float uTreeTime;
      uniform vec3 uPokePos[${FOLIAGE_POKE_SLOTS}];
      uniform vec3 uPokeDisp[${FOLIAGE_POKE_SLOTS}];
      uniform float uPokeRadius[${FOLIAGE_POKE_SLOTS}];
      uniform float uPokeSpeed[${FOLIAGE_POKE_SLOTS}];`,
    );

    const branchLogic = isBranchInstance
      ? `
      vec4 pokeLocalPos = vec4( transformed, 1.0 );
      vec4 pivotLocal = vec4( 0.0, 0.0, 0.0, 1.0 );
      #ifdef USE_INSTANCING
        pokeLocalPos = instanceMatrix * pokeLocalPos;
        pivotLocal = instanceMatrix * pivotLocal;
      #endif
      vec4 pokeWorldPos = modelMatrix * pokeLocalPos;
      vec3 pivotWorld = (modelMatrix * pivotLocal).xyz;

      // Euler-Bernoulli cantilever beam curve along branch length (stem z=0 is rigidly anchored!)
      float branchT = clamp(transformed.z, 0.0, 1.0);
      float cantilever = branchT * branchT * (1.5 - 0.5 * branchT);

      vec3 totalBend = vec3(0.0);
      float localAgitation = 0.0;
      for (int i = 0; i < ${FOLIAGE_POKE_SLOTS}; i++) {
        vec3 dVec = pokeWorldPos.xyz - uPokePos[i];
        float r = max(uPokeRadius[i], 0.12);
        float falloff = exp(-dot(dVec, dVec) / (r * r));
        totalBend += uPokeDisp[i] * falloff;
        localAgitation += uPokeSpeed[i] * falloff;
      }

      // GPU Gems 3 Length-Preserving Spherical Constraint around branch root pivot (ZERO jelly stretch!)
      vec3 fromPivot = pokeWorldPos.xyz - pivotWorld;
      float origLen = length(fromPivot);
      if (origLen > 0.002 && cantilever > 0.0001) {
        vec3 bentVec = fromPivot + totalBend * cantilever;
        pokeWorldPos.xyz = pivotWorld + normalize(bentVec) * origLen;
      }

      // Subtle Crysis-style high-frequency needle tip rustle ONLY while disturbed
      float edgeMask = clamp(abs(transformed.x) * 2.4, 0.0, 1.0) * branchT;
      if (localAgitation > 0.01) {
        float flutter = sin(uTreeTime * 22.0 + pokeWorldPos.y * 14.0 + pokeWorldPos.x * 11.0) * 0.0065 * min(1.0, localAgitation) * edgeMask;
        pokeWorldPos.y += flutter;
        pokeWorldPos.x += flutter * 0.45;
      }

      vec4 mvPosition = viewMatrix * pokeWorldPos;
      gl_Position = projectionMatrix * mvPosition;`
      : `
      vec4 pokeLocalPos = vec4( transformed, 1.0 );
      vec4 pokeWorldPos = modelMatrix * pokeLocalPos;
      float radial = length(pokeWorldPos.xz);
      float tFlex = clamp((radial - 0.14) / 1.15, 0.0, 1.0);
      float cantilever = tFlex * tFlex * (1.5 - 0.5 * tFlex);

      vec3 totalBend = vec3(0.0);
      for (int i = 0; i < ${FOLIAGE_POKE_SLOTS}; i++) {
        vec3 dVec = pokeWorldPos.xyz - uPokePos[i];
        float r = max(uPokeRadius[i], 0.12);
        float falloff = exp(-dot(dVec, dVec) / (r * r));
        totalBend += uPokeDisp[i] * falloff;
      }

      // Preserve distance from central trunk axis so garland & pinecones stay anchored to boughs
      vec3 displaced = pokeWorldPos.xyz + totalBend * cantilever;
      float newRadial = length(displaced.xz);
      if (radial > 0.05 && newRadial > 0.001) {
        displaced.xz *= (radial / newRadial);
      }
      pokeWorldPos.xyz = displaced;

      vec4 mvPosition = viewMatrix * pokeWorldPos;
      gl_Position = projectionMatrix * mvPosition;`;

    shader.vertexShader = shader.vertexShader.replace('#include <project_vertex>', branchLogic);
  };
}

/**
 * Botanical High-Detail Procedural 3D Christmas Tree
 * Inspired by open-source Three.js foliage pipelines (@dgreenheck/ez-tree & SeedThree):
 * - High-resolution procedural alpha-tested pine-needle branch sprig textures (albedo + bump)
 * - 3D skeletal wooden branches radiating from a tapered bark trunk
 * - ~1,300+ instanced crossed botanical needle frond cards with organic needle tufts & frost tips
 * - Natural pinecones, winter holly berries, draped champagne-brass bead garland, & woven tree collar
 */

const sprigTexCache = new Map<
  TreeTheme,
  { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture }
>();

function getBotanicalSprigTextures(theme: TreeTheme) {
  const cached = sprigTexCache.get(theme);
  if (cached) return cached;

  const def = TREE_THEMES[theme] ?? TREE_THEMES.emerald;
  const baseC = new THREE.Color(def.foliageBase);
  const tipC = new THREE.Color(def.foliageTip);
  const snowC = new THREE.Color('#f4f8fc');

  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;
  bCtx.fillStyle = '#000000';
  bCtx.fillRect(0, 0, size, size);

  ctx.clearRect(0, 0, size, size);

  let seed = 9001 + theme.charCodeAt(0) * 17;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  // Helper to paint a single needle shoot (stem + dozens of fine radiating needles)
  const paintShoot = (
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    needleLen: number,
    needleCount: number,
  ) => {
    const dx = x1 - x0;
    const dy = y1 - y0;
    const shootAngle = Math.atan2(dy, dx);

    // Draw individual fine pine needles fanning out from both sides of the woody twig
    for (let i = 0; i < needleCount; i++) {
      const t = i / (needleCount - 1);
      const sx = x0 + dx * t;
      const sy = y0 + dy * t;

      for (const side of [-1, 1]) {
        const fan = (0.48 + rand() * 0.42) * side;
        const nAngle = shootAngle + fan;
        const len = needleLen * (0.45 + Math.sin(t * Math.PI * 0.92 + 0.15) * 0.65) * (0.82 + rand() * 0.36);

        const ex = sx + Math.cos(nAngle) * len;
        const ey = sy + Math.sin(nAngle) * len;

        // Rich botanical needle color gradient from deep base to lighter tip (+ alpine snow dusting)
        const c = baseC.clone().lerp(tipC, Math.min(1, t * 0.72 + rand() * 0.35));
        const snowProb = def.snowAmount * (0.28 + t * 0.85);
        if (rand() < snowProb) {
          c.lerp(snowC, 0.52 + rand() * 0.42);
        }

        const r = Math.round(c.r * 255);
        const g = Math.round(c.g * 255);
        const b = Math.round(c.b * 255);

        ctx.strokeStyle = `rgb(${r},${g},${b})`;
        ctx.lineWidth = 3.6 + rand() * 2.4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(ex, ey);
        ctx.stroke();

        // Matching bump highlight for crisp light scattering on needles
        const bv = Math.floor(145 + t * 95);
        bCtx.strokeStyle = `rgb(${bv},${bv},${bv})`;
        bCtx.lineWidth = 3.2;
        bCtx.lineCap = 'round';
        bCtx.beginPath();
        bCtx.moveTo(sx, sy);
        bCtx.lineTo(ex, ey);
        bCtx.stroke();
      }
    }

    // Subtle central woody twig spine
    ctx.strokeStyle = '#4e331f';
    ctx.lineWidth = 6.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
  };

  // Paint lush multi-forked European fir branch frond (bottom stem y=488 -> apex y=24)
  paintShoot(256, 488, 256, 30, 86, 54);
  paintShoot(256, 410, 118, 250, 68, 34);
  paintShoot(256, 410, 394, 250, 68, 34);
  paintShoot(256, 300, 134, 152, 60, 28);
  paintShoot(256, 300, 378, 152, 60, 28);
  paintShoot(256, 190, 168, 86, 46, 22);
  paintShoot(256, 190, 344, 86, 46, 22);

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.anisotropy = 4;

  const bundle = { map, bumpMap };
  sprigTexCache.set(theme, bundle);
  return bundle;
}

/**
 * Creates a crossed 3D botanical frond cluster geometry (2 intersecting gently-curved quads)
 * so every instanced bough looks volumetric and full from every angle.
 */
function createCrossedFrondGeometry(): THREE.BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  // Build 2 crossed curved cards radiating from z=0 (stem) to z=1 (tip)
  const addCurvedCard = (rollAngle: number, baseIdx: number) => {
    const segsZ = 3;
    const width = 0.72;
    const cosR = Math.cos(rollAngle);
    const sinR = Math.sin(rollAngle);

    for (let iz = 0; iz <= segsZ; iz++) {
      const v = iz / segsZ; // 0 stem .. 1 tip
      const z = v;
      // Natural gentle upward arch at branch tip
      const droop = Math.sin(v * Math.PI) * 0.08 - v * v * 0.05;
      const halfW = width * 0.5 * (1 - v * 0.22);

      for (let ix = 0; ix <= 1; ix++) {
        const u = ix;
        const lx = (ix === 0 ? -halfW : halfW);
        const ly = droop;

        const rx = lx * cosR - ly * sinR;
        const ry = lx * sinR + ly * cosR;

        positions.push(rx, ry, z);
        normals.push(-sinR * 0.3, cosR, 0.25);
        uvs.push(u, 1 - v); // UV top (v=0 in canvas) is tip
      }
    }

    for (let iz = 0; iz < segsZ; iz++) {
      const row0 = baseIdx + iz * 2;
      const row1 = row0 + 2;
      indices.push(row0, row0 + 1, row1);
      indices.push(row0 + 1, row1 + 1, row1);
    }
  };

  addCurvedCard(0.28, 0);
  addCurvedCard(-0.28, 8);
  addCurvedCard(Math.PI * 0.48, 16);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export function buildRealisticChristmasTree(
  theme: TreeTheme,
  pokeUniforms?: FoliagePokeUniforms,
  quality: QualityPreset = 'balanced',
): {
  group: THREE.Group;
  raycastTarget: THREE.Mesh;
} {
  const group = new THREE.Group();
  const themeDef = TREE_THEMES[theme] ?? TREE_THEMES.emerald;
  const baseCol = new THREE.Color(themeDef.foliageBase);

  // 1. Hand-Woven European Rattan / Wicker Tree Collar
  const wickerMat = new THREE.MeshStandardMaterial({
    color: '#9c7853',
    roughness: 0.88,
    metalness: 0.02,
  });
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.7, 0.44, 28), wickerMat);
  collar.position.y = 0.22;
  collar.castShadow = true;
  collar.receiveShadow = true;
  group.add(collar);

  // Soft lush ambient occlusion contact shadow grounding the tree & lower boughs onto the rug
  const treeBaseShadow = createContactShadowMesh(1.95, 1.95, 0.72);
  group.add(treeBaseShadow);

  for (let r = 0; r < 5; r++) {
    const y = 0.07 + r * 0.082;
    const rad = 0.68 - r * 0.032;
    const band = new THREE.Mesh(
      new THREE.TorusGeometry(rad, 0.025, 8, 36),
      new THREE.MeshStandardMaterial({
        color: r % 2 === 0 ? '#ab865e' : '#805e3d',
        roughness: 0.9,
      }),
    );
    band.rotation.x = Math.PI / 2;
    band.position.y = y;
    group.add(band);
  }

  // 2. Real Tapered Bark Trunk (Rigid) & Flexible Woody Skeletal Limbs (Pivot-Anchored)
  const barkMat = new THREE.MeshStandardMaterial({ color: '#452b1a', roughness: 0.96 });
  const limbBarkMat = new THREE.MeshStandardMaterial({ color: '#452b1a', roughness: 0.96 });
  applyFoliagePhysicsToMaterial(limbBarkMat, pokeUniforms, 'limb', true);
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.23, 4.95, 14), barkMat);
  trunk.position.y = 2.68;
  trunk.castShadow = true;
  group.add(trunk);

  // 3. Rigid Inner Foliage Core (keeps tree silhouette solid and prevents jelly wobble!)
  const coreMat = new THREE.MeshStandardMaterial({
    color: baseCol.clone().multiplyScalar(0.45),
    roughness: 0.96,
  });
  const core = new THREE.Mesh(new THREE.ConeGeometry(1.18, 4.35, 16), coreMat);
  core.position.y = 3.05;
  core.castShadow = true;
  core.receiveShadow = true;
  group.add(core);

  // 4. Botanical Instanced Crossed Pine Needle Fronds (~460 crossed triple-card sprays = 1,380+ needle faces!)
  const { map, bumpMap } = getBotanicalSprigTextures(theme);
  const frondGeo = createCrossedFrondGeometry();
  const frondMat = new THREE.MeshStandardMaterial({
    map,
    bumpMap,
    bumpScale: 0.025,
    alphaTest: 0.36,
    side: THREE.DoubleSide,
    roughness: 0.78,
    metalness: 0.02,
  });
  applyFoliagePhysicsToMaterial(frondMat, pokeUniforms, 'frond', true);

  // Also add woody skeletal branches under lower/mid whorls
  const limbGeo = new THREE.CylinderGeometry(0.012, 0.034, 1.0, 6);
  limbGeo.translate(0, 0.5, 0);
  limbGeo.rotateX(Math.PI / 2);

  let seed = 2027;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  interface InstanceData {
    pos: THREE.Vector3;
    rot: THREE.Euler;
    scale: THREE.Vector3;
    shade: number;
  }

  const frondInstances: InstanceData[] = [];
  const limbInstances: InstanceData[] = [];

  const isPerf = quality === 'performance';
  const isUltra = quality === 'ultra';
  const layers = isPerf ? 14 : isUltra ? 21 : 17;
  const scaleBoost = isPerf ? 1.22 : isUltra ? 1.0 : 1.1;
  const baseCount = isPerf ? 15 : isUltra ? 28 : 21;
  const topDrop = isPerf ? 11 : isUltra ? 21 : 15;

  for (let layer = 0; layer < layers; layer++) {
    const u = layer / (layers - 1); // 0 bottom .. 1 spire
    const y = 0.72 + u * 4.62;
    const tierRadius = (1 - u) * 1.98 + 0.16;
    const count = Math.max(4, Math.round(baseCount - u * topDrop));
    const spiralOffset = layer * 2.39996;

    for (let i = 0; i < count; i++) {
      const a = spiralOffset + (i / count) * Math.PI * 2 + (rand() - 0.5) * 0.18;
      const len = tierRadius * (0.85 + rand() * 0.28);
      const startR = tierRadius * 0.1;

      const pitch = 0.24 - u * 0.58 + (rand() - 0.5) * 0.14;
      const yaw = Math.atan2(Math.cos(a), Math.sin(a));

      const px = Math.cos(a) * startR;
      const py = y + (rand() - 0.5) * 0.08;
      const pz = Math.sin(a) * startR;

      frondInstances.push({
        pos: new THREE.Vector3(px, py, pz),
        rot: new THREE.Euler(pitch, yaw, (rand() - 0.5) * 0.35, 'YXZ'),
        scale: new THREE.Vector3(
          (0.76 + (1 - u) * 0.52) * scaleBoost,
          (0.72 + (1 - u) * 0.42) * scaleBoost,
          len,
        ),
        shade: 0.8 + rand() * 0.34,
      });

      // Outer feathery tip spray (full density in Ultra, 1/3 in Balanced, skipped in Performance for ultra-low overdraw)
      if ((isUltra && layer < layers - 3 && i % 2 === 0) || (!isPerf && !isUltra && layer < layers - 4 && i % 3 === 0)) {
        const midR = len * 0.48;
        frondInstances.push({
          pos: new THREE.Vector3(
            Math.cos(a) * midR,
            py - Math.sin(pitch) * midR * 0.4 + 0.04,
            Math.sin(a) * midR,
          ),
          rot: new THREE.Euler(pitch - 0.12, yaw + (rand() - 0.5) * 0.45, (rand() - 0.5) * 0.4, 'YXZ'),
          scale: new THREE.Vector3(0.58 + (1 - u) * 0.36, 0.55 + (1 - u) * 0.32, len * 0.58),
          shade: 0.92 + rand() * 0.24,
        });
      }

      // Woody branch beneath main boughs
      if (i % 3 === 0 && layer < layers - 4) {
        limbInstances.push({
          pos: new THREE.Vector3(0, py, 0),
          rot: new THREE.Euler(pitch + 0.06, yaw, 0, 'YXZ'),
          scale: new THREE.Vector3(1 - u * 0.6, 1 - u * 0.6, len * 0.78),
          shade: 1,
        });
      }
    }
  }

  // Apex vertical needle leader crown
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    frondInstances.push({
      pos: new THREE.Vector3(0, 5.26, 0),
      rot: new THREE.Euler(-0.92, a, 0, 'YXZ'),
      scale: new THREE.Vector3(0.45, 0.45, 0.48),
      shade: 1.05,
    });
  }

  const instFronds = new THREE.InstancedMesh(frondGeo, frondMat, frondInstances.length);
  instFronds.castShadow = isUltra;
  instFronds.receiveShadow = true;

  const dummy = new THREE.Object3D();
  const cTmp = new THREE.Color();
  frondInstances.forEach((tr, idx) => {
    dummy.position.copy(tr.pos);
    dummy.rotation.copy(tr.rot);
    dummy.scale.copy(tr.scale);
    dummy.updateMatrix();
    instFronds.setMatrixAt(idx, dummy.matrix);
    cTmp.setRGB(tr.shade, tr.shade, tr.shade);
    instFronds.setColorAt(idx, cTmp);
  });
  instFronds.instanceMatrix.needsUpdate = true;
  if (instFronds.instanceColor) instFronds.instanceColor.needsUpdate = true;
  group.add(instFronds);

  if (limbInstances.length > 0) {
    const instLimbs = new THREE.InstancedMesh(limbGeo, limbBarkMat, limbInstances.length);
    limbInstances.forEach((tr, idx) => {
      dummy.position.copy(tr.pos);
      dummy.rotation.copy(tr.rot);
      dummy.scale.copy(tr.scale);
      dummy.updateMatrix();
      instLimbs.setMatrixAt(idx, dummy.matrix);
    });
    instLimbs.instanceMatrix.needsUpdate = true;
    group.add(instLimbs);
  }

  // 5. Natural Pinecones & Frosted Holly Berries nestled among the needles
  const coneMat = new THREE.MeshStandardMaterial({ color: '#6b4528', roughness: 0.85 });
  applyFoliagePhysicsToMaterial(coneMat, pokeUniforms, 'cone');
  const berryMat = new THREE.MeshStandardMaterial({
    color: '#9e1c28',
    roughness: 0.24,
    metalness: 0.1,
  });
  applyFoliagePhysicsToMaterial(berryMat, pokeUniforms, 'berry');

  for (let i = 0; i < 28; i++) {
    const u = 0.08 + (i / 28) * 0.78;
    const y = 0.95 + u * 4.15;
    const r = (1 - u) * 1.9 + 0.16;
    const a = i * 2.39996;
    const px = Math.cos(a) * r;
    const pz = Math.sin(a) * r;

    if (i % 2 === 0) {
      const pinecone = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.13, 7), coneMat);
      pinecone.position.set(px, y, pz);
      pinecone.rotation.x = Math.PI;
      group.add(pinecone);
    } else {
      for (let b = 0; b < 3; b++) {
        const berry = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 8), berryMat);
        berry.position.set(px + (b - 1) * 0.028, y + (b % 2) * 0.024, pz + 0.02);
        group.add(berry);
      }
    }
  }

  // 6. Artisanal Champagne-Brass Bead Garland draped gracefully around tiers
  const garlandPts: THREE.Vector3[] = [];
  const turns = 5.4;
  const steps = 150;
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const y = 0.98 + u * 4.22;
    const r = (1 - (y - 0.78) / 4.67) * 1.98 + 0.17;
    const angle = u * Math.PI * 2 * turns;
    const swag = Math.sin(u * Math.PI * 28) * 0.052;
    garlandPts.push(new THREE.Vector3(Math.cos(angle) * r, y + swag, Math.sin(angle) * r));
  }
  const garlandMat = new THREE.MeshStandardMaterial({
    color: theme === 'nordic' ? '#e6e1d6' : '#d6ae58',
    metalness: 0.86,
    roughness: 0.24,
  });
  applyFoliagePhysicsToMaterial(garlandMat, pokeUniforms, 'garland');
  const garlandMesh = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(garlandPts), 150, 0.015, 6, false),
    garlandMat,
  );
  group.add(garlandMesh);

  // 7. Invisible smooth raycast target for crisp ornament placement
  const raycastTarget = new THREE.Mesh(
    new THREE.ConeGeometry(2.04, 4.7, 28, 12),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  raycastTarget.position.y = 3.12;
  group.add(raycastTarget);

  return { group, raycastTarget };
}
