import * as THREE from 'three';
import { sampleWinterWind } from './physicsEngine';

/**
 * High-Craftsmanship Biomechanical Winter Street Life for BenimAğacım:
 *  - 5 Completely Unique Winter Pedestrians (distinct heights, builds, outfits, hats, hair & props):
 *      1. Navy Wool Overcoat Gentleman with Fedora Hat, Mustache, Wrought-Iron Lantern & Leashed Golden Retriever
 *      2. Emerald Quilted Fur-Hood Parka Woman with Pom-Pom Beanie, Long Hair, Steaming Coffee Cup & Ribbon Gift Box
 *      3. Crimson Puffer Coat Child with Yellow Knit Hat, Blue Backpack & Energetic Small-Stride Walk
 *      4. Camel Trench Coat Elder with Tweed Flat Cap, Silver Beard & Ground-Planting Wooden Walking Cane
 *      5. Burgundy-Gold Plaid Poncho Youth with Fluffy Earmuffs, Leather Crossbody Bag & Mini Pine Bouquet
 *  - Authentic Human Bipedal Gait Cycle:
 *      Hip flexion/extension, swing-only realistic knee bend, ankle push-off pitch, torso counter-rotation,
 *      natural weight-shift hip sway, vertical CoM bob, curious head glance & wind-driven 2-segment scarf physics!
 *  - 3 Detailed Animals:
 *      1. Articulated Golden Retriever with diagonal trot gait, holiday bandana, feathered wagging tail & floppy ears
 *      2. Ginger Tabby Cat perched on snowy park bench with whiskers, curious head tracking & 3-segment S-wave tail
 *      3. Walking Black-and-White Tuxedo Cat strolling along the curb with 4-beat feline lateral-sequence gait!
 */

export interface StreetLifeHandle {
  group: THREE.Group;
  update: (elapsed: number) => void;
}

type PedestrianArchetype =
  | 'gentleman'
  | 'parka_woman'
  | 'child'
  | 'elder_cane'
  | 'poncho_youth';

interface WalkerRig {
  root: THREE.Group;
  thighL: THREE.Object3D;
  shinL: THREE.Object3D;
  footL: THREE.Object3D;
  thighR: THREE.Object3D;
  shinR: THREE.Object3D;
  footR: THREE.Object3D;
  armL: THREE.Object3D;
  forearmL: THREE.Object3D;
  armR: THREE.Object3D;
  forearmR: THREE.Object3D;
  torso: THREE.Object3D;
  head: THREE.Object3D;
  scarfTail1: THREE.Object3D;
  scarfTail2: THREE.Object3D;
  lanternPivot?: THREE.Object3D;
  hasCane?: boolean;
  holdsCup?: boolean;
  archetype: PedestrianArchetype;
  strideFreq: number;
  x: number;
  baseY: number;
  dir: 1 | -1;
  speed: number;
  zMin: number;
  zMax: number;
  startZ: number;
  dog?: {
    root: THREE.Group;
    body: THREE.Object3D;
    legs: Array<{ upper: THREE.Object3D; lower: THREE.Object3D }>;
    tail: THREE.Object3D;
    head: THREE.Object3D;
  };
}

interface WalkingCatRig {
  root: THREE.Group;
  body: THREE.Object3D;
  head: THREE.Object3D;
  legs: Array<{ upper: THREE.Object3D; lower: THREE.Object3D }>;
  tail1: THREE.Object3D;
  tail2: THREE.Object3D;
  x: number;
  baseY: number;
  dir: 1 | -1;
  speed: number;
  zMin: number;
  zMax: number;
  startZ: number;
}

function createUniquePedestrian(archetype: PedestrianArchetype) {
  const root = new THREE.Group();

  const configs: Record<
    PedestrianArchetype,
    {
      scale: number;
      coat: string;
      scarf: string;
      trouser: string;
      boot: string;
      hair: string;
      skin: string;
      accent: string;
    }
  > = {
    gentleman: {
      scale: 1.04,
      coat: '#1a2b42', // classic midnight navy wool overcoat
      scarf: '#8e222f',
      trouser: '#20242c',
      boot: '#2c1c14',
      hair: '#2b2019',
      skin: '#efc8ab',
      accent: '#d4a64a',
    },
    parka_woman: {
      scale: 0.95,
      coat: '#1d4d3c', // emerald quilted winter parka
      scarf: '#f2e6d0',
      trouser: '#1f232b',
      boot: '#4a2e1d',
      hair: '#5c3822',
      skin: '#f3d1b7',
      accent: '#a82332',
    },
    child: {
      scale: 0.67,
      coat: '#b82530', // bright festive crimson snow jacket
      scarf: '#265c96',
      trouser: '#1d2b40',
      boot: '#382518',
      hair: '#4a311f',
      skin: '#f5d5bc',
      accent: '#f0c441',
    },
    elder_cane: {
      scale: 0.98,
      coat: '#9c7850', // warm camel trench coat
      scarf: '#6e1d28',
      trouser: '#2d2926',
      boot: '#241812',
      hair: '#cfd3d8',
      skin: '#ebc4a6',
      accent: '#614228',
    },
    poncho_youth: {
      scale: 0.93,
      coat: '#7a2232', // rich burgundy winter cape/poncho
      scarf: '#d8a64e',
      trouser: '#252932',
      boot: '#3b2419',
      hair: '#1c1817',
      skin: '#e6be9e',
      accent: '#f2eadc',
    },
  };

  const cfg = configs[archetype];
  root.scale.setScalar(cfg.scale);

  const coatMat = new THREE.MeshStandardMaterial({ color: cfg.coat, roughness: 0.85 });
  const scarfMat = new THREE.MeshStandardMaterial({ color: cfg.scarf, roughness: 0.92 });
  const trouserMat = new THREE.MeshStandardMaterial({ color: cfg.trouser, roughness: 0.84 });
  const bootMat = new THREE.MeshStandardMaterial({ color: cfg.boot, roughness: 0.44 });
  const skinMat = new THREE.MeshStandardMaterial({ color: cfg.skin, roughness: 0.62 });
  const hairMat = new THREE.MeshStandardMaterial({ color: cfg.hair, roughness: 0.78 });
  const accentMat = new THREE.MeshStandardMaterial({ color: cfg.accent, roughness: 0.65 });
  const brassMat = new THREE.MeshStandardMaterial({ color: '#d4a64a', metalness: 0.82, roughness: 0.25 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: '#171514', roughness: 0.2 });

  // ---- ARTICULATED 3-PART LEGS (THIGH -> KNEE/SHIN -> ANKLE/BOOT) ----
  const buildLeg = (xOff: number) => {
    const thigh = new THREE.Group();
    thigh.position.set(xOff, 0.72, 0);
    const thighMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.056, 0.24, 6, 10), trouserMat);
    thighMesh.position.y = -0.15;
    thigh.add(thighMesh);

    const shin = new THREE.Group();
    shin.position.set(0, -0.34, 0);
    const shinMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.22, 6, 10), trouserMat);
    shinMesh.position.y = -0.13;
    const bootShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.047, 0.15, 10), bootMat);
    bootShaft.position.y = -0.25;
    shin.add(shinMesh, bootShaft);

    const foot = new THREE.Group();
    foot.position.set(0, -0.33, 0);
    const bootFoot = new THREE.Mesh(new THREE.BoxGeometry(0.092, 0.068, 0.195), bootMat);
    bootFoot.position.set(0, -0.015, 0.048);
    const sole = new THREE.Mesh(
      new THREE.BoxGeometry(0.098, 0.02, 0.205),
      new THREE.MeshStandardMaterial({ color: '#161414', roughness: 0.9 }),
    );
    sole.position.set(0, -0.052, 0.048);
    foot.add(bootFoot, sole);

    // Fur boot cuff for parka_woman & child
    if (archetype === 'parka_woman' || archetype === 'child') {
      const cuff = new THREE.Mesh(
        new THREE.TorusGeometry(0.052, 0.018, 8, 14),
        new THREE.MeshStandardMaterial({ color: '#f3ede2', roughness: 0.94 }),
      );
      cuff.rotation.x = Math.PI / 2;
      cuff.position.y = -0.18;
      shin.add(cuff);
    }

    shin.add(foot);
    thigh.add(shin);
    return { thigh, shin, foot };
  };

  const leftLeg = buildLeg(-0.088);
  const rightLeg = buildLeg(0.088);
  root.add(leftLeg.thigh, rightLeg.thigh);

  // ---- ARCHETYPE-SPECIFIC OUTERWEAR TORSO ----
  const torso = new THREE.Group();
  torso.position.y = 0.72;

  if (archetype === 'poncho_youth') {
    // Flowing A-line winter poncho cape with cream geometric trim
    const poncho = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.66, 18, 1, false), coatMat);
    poncho.position.y = 0.34;
    const trimBand = new THREE.Mesh(new THREE.TorusGeometry(0.295, 0.02, 8, 22), scarfMat);
    trimBand.rotation.x = Math.PI / 2;
    trimBand.position.y = 0.05;
    const midBand = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.014, 8, 20), accentMat);
    midBand.rotation.x = Math.PI / 2;
    midBand.position.y = 0.16;
    // Leather crossbody satchel
    const satchel = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.17, 0.065), bootMat);
    satchel.position.set(-0.22, 0.02, 0.04);
    satchel.rotation.z = 0.15;
    torso.add(poncho, trimBand, midBand, satchel);
  } else if (archetype === 'parka_woman' || archetype === 'child') {
    // Quilted segmented puffer winter jacket + fluffy fur-trimmed hood
    for (let q = 0; q < 4; q++) {
      const rTop = 0.15 + (q === 0 ? 0.035 : 0);
      const rBot = 0.165 + (q === 0 ? 0.04 : 0);
      const puff = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, 0.145, 14), coatMat);
      puff.scale.set(1.12, 1, 0.84);
      puff.position.y = 0.12 + q * 0.145;
      torso.add(puff);
    }
    const furHood = new THREE.Mesh(
      new THREE.TorusGeometry(0.145, 0.042, 10, 18),
      new THREE.MeshStandardMaterial({ color: '#f3ece0', roughness: 0.95 }),
    );
    furHood.rotation.x = Math.PI / 2 + 0.25;
    furHood.position.set(0, 0.68, -0.04);
    torso.add(furHood);

    // Cute winter backpack for child
    if (archetype === 'child') {
      const pack = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.28, 0.13), scarfMat);
      pack.position.set(0, 0.38, -0.17);
      const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.12, 0.05), accentMat);
      pocket.position.set(0, 0.31, -0.24);
      torso.add(pack, pocket);
    }
  } else {
    // Tailored wool overcoat / camel trench coat with lapels, belt & brass buttons
    const skirtLen = archetype === 'elder_cane' ? 0.52 : 0.44;
    const coatSkirt = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.24, skirtLen, 14), coatMat);
    coatSkirt.position.y = 0.04;
    const coatChest = new THREE.Mesh(new THREE.CylinderGeometry(0.172, 0.14, 0.44, 14), coatMat);
    coatChest.scale.set(1.14, 1, 0.78);
    coatChest.position.y = 0.45;
    const shoulders = new THREE.Mesh(new THREE.CapsuleGeometry(0.088, 0.23, 6, 10), coatMat);
    shoulders.rotation.z = Math.PI / 2;
    shoulders.position.y = 0.61;

    // Tailored lapels + waist belt + double-breasted buttons
    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.152, 0.046, 14), bootMat);
    belt.position.y = 0.27;
    const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.052, 0.025), brassMat);
    buckle.position.set(0, 0.27, 0.148);
    torso.add(coatSkirt, coatChest, shoulders, belt, buckle);

    for (const by of [0.37, 0.47, 0.56]) {
      for (const bx of [-0.048, 0.048]) {
        const btn = new THREE.Mesh(new THREE.SphereGeometry(0.013, 8, 8), brassMat);
        btn.position.set(bx, by, 0.134);
        torso.add(btn);
      }
    }
  }

  // ---- KNIT SCARF + PHYSICS-FLUTTERING 2-SEGMENT SCARF TAIL ----
  const scarfCollar = new THREE.Mesh(new THREE.TorusGeometry(0.116, 0.04, 10, 18), scarfMat);
  scarfCollar.rotation.x = Math.PI / 2;
  scarfCollar.position.y = 0.69;

  const scarfTail1 = new THREE.Group();
  scarfTail1.position.set(0.06, 0.67, -0.09);
  const st1Mesh = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.22, 0.024), scarfMat);
  st1Mesh.position.y = -0.11;
  scarfTail1.add(st1Mesh);

  const scarfTail2 = new THREE.Group();
  scarfTail2.position.set(0, -0.22, 0);
  const st2Mesh = new THREE.Mesh(new THREE.BoxGeometry(0.078, 0.17, 0.02), scarfMat);
  st2Mesh.position.y = -0.085;
  scarfTail2.add(st2Mesh);
  scarfTail1.add(scarfTail2);

  // ---- SCULPTED HEAD, FACIAL FEATURES & DISTINCTIVE HEADWEAR ----
  const head = new THREE.Group();
  head.position.set(0, 0.84, 0);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.118, 16, 16), skinMat);
  skull.scale.set(0.94, 1.06, 0.98);
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.038, 6), skinMat);
  nose.rotation.x = Math.PI / 2;
  nose.position.set(0, -0.005, 0.118);
  head.add(skull, nose);

  for (const ex of [-0.038, 0.038]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.013, 8, 8), eyeMat);
    eye.position.set(ex, 0.02, 0.105);
    head.add(eye);
  }

  const hairBack = new THREE.Mesh(new THREE.SphereGeometry(0.122, 12, 12), hairMat);
  hairBack.position.set(0, 0.012, -0.026);
  head.add(hairBack);

  if (archetype === 'gentleman') {
    // Classic Fedora Hat + Distinguished Mustache
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.185, 0.19, 0.018, 20), trouserMat);
    brim.position.y = 0.075;
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.128, 0.11, 18), trouserMat);
    crown.position.y = 0.13;
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.127, 0.129, 0.024, 18), scarfMat);
    band.position.y = 0.095;
    const mustache = new THREE.Mesh(new THREE.CapsuleGeometry(0.014, 0.048, 6, 8), hairMat);
    mustache.rotation.z = Math.PI / 2;
    mustache.position.set(0, -0.036, 0.112);
    head.add(brim, crown, band, mustache);
  } else if (archetype === 'elder_cane') {
    // Classic Tweed Flat Cap + Silver Beard
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.128, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.45), accentMat);
    cap.scale.set(1, 0.65, 1.15);
    cap.position.set(0, 0.068, 0.01);
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.018, 0.1), accentMat);
    visor.position.set(0, 0.064, 0.105);
    const beard = new THREE.Mesh(new THREE.SphereGeometry(0.088, 12, 10), hairMat);
    beard.scale.set(0.95, 0.85, 0.72);
    beard.position.set(0, -0.065, 0.06);
    head.add(cap, visor, beard);
  } else if (archetype === 'poncho_youth') {
    // Flowing dark hair + Fluffy Winter Earmuffs!
    const longHair = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.135, 0.2, 12), hairMat);
    longHair.position.set(0, -0.06, -0.065);
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.125, 0.012, 8, 20, Math.PI), bootMat);
    band.position.y = 0.02;
    for (const ex of [-0.125, 0.125]) {
      const muff = new THREE.Mesh(new THREE.SphereGeometry(0.046, 10, 10), accentMat);
      muff.position.set(ex, 0.01, 0);
      head.add(muff);
    }
    head.add(longHair, band);
  } else {
    // Cozy Knit Pom-Pom Beanie (for parka_woman & child)
    const hatMat = archetype === 'child' ? accentMat : new THREE.MeshStandardMaterial({ color: '#9c2230', roughness: 0.9 });
    const beanie = new THREE.Mesh(
      new THREE.SphereGeometry(0.128, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.56),
      hatMat,
    );
    beanie.position.y = 0.03;
    const beanieCuff = new THREE.Mesh(new THREE.TorusGeometry(0.122, 0.025, 8, 18), hatMat);
    beanieCuff.rotation.x = Math.PI / 2;
    beanieCuff.position.y = 0.04;
    const pom = new THREE.Mesh(
      new THREE.SphereGeometry(0.042, 10, 10),
      new THREE.MeshStandardMaterial({ color: '#f6f0e4', roughness: 0.92 }),
    );
    pom.position.y = 0.175;
    if (archetype === 'parka_woman') {
      const longHair = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.13, 0.22, 12), hairMat);
      longHair.position.set(0, -0.07, -0.06);
      head.add(longHair);
    }
    head.add(beanie, beanieCuff, pom);
  }

  // ---- ARTICULATED 2-JOINT ARMS + GLOVES + UNIQUE PROPS ----
  const buildArm = (xOff: number) => {
    const upper = new THREE.Group();
    upper.position.set(xOff, 0.59, 0);
    const uMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.044, 0.19, 6, 8), coatMat);
    uMesh.position.y = -0.12;
    upper.add(uMesh);

    const forearm = new THREE.Group();
    forearm.position.set(0, -0.26, 0);
    const fMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.038, 0.17, 6, 8), coatMat);
    fMesh.position.y = -0.1;
    const glove = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), bootMat);
    glove.position.y = -0.22;
    forearm.add(fMesh, glove);
    upper.add(forearm);
    return { upper, forearm };
  };

  const leftArm = buildArm(-0.2);
  const rightArm = buildArm(0.2);

  let lanternPivot: THREE.Object3D | undefined;
  let hasCane = false;
  let holdsCup = false;

  if (archetype === 'gentleman') {
    rightArm.forearm.rotation.x = -0.68;
    lanternPivot = new THREE.Group();
    lanternPivot.position.set(0, -0.24, 0.03);
    const iron = new THREE.MeshStandardMaterial({ color: '#1b1e24', metalness: 0.75, roughness: 0.35 });
    const lCap = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.06, 6), iron);
    lCap.position.y = -0.06;
    const lGlass = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.045, 0.14, 6),
      new THREE.MeshBasicMaterial({ color: '#ffe194' }),
    );
    lGlass.position.y = -0.15;
    const lBase = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.065, 0.025, 6), iron);
    lBase.position.y = -0.23;
    lanternPivot.add(lCap, lGlass, lBase);
    rightArm.forearm.add(lanternPivot);
  } else if (archetype === 'parka_woman') {
    // Ribboned holiday gift box in left hand + steaming hot coffee cup in right hand!
    const giftBox = new THREE.Mesh(
      new THREE.BoxGeometry(0.19, 0.17, 0.16),
      new THREE.MeshStandardMaterial({ color: '#9c1f2e', roughness: 0.65 }),
    );
    giftBox.position.set(0, -0.31, 0.02);
    const ribbon = new THREE.Mesh(new THREE.BoxGeometry(0.198, 0.035, 0.168), brassMat);
    ribbon.position.set(0, -0.31, 0.02);
    leftArm.forearm.add(giftBox, ribbon);

    holdsCup = true;
    rightArm.forearm.rotation.x = -0.95;
    const cup = new THREE.Mesh(
      new THREE.CylinderGeometry(0.038, 0.028, 0.11, 12),
      new THREE.MeshStandardMaterial({ color: '#f5efe4', roughness: 0.6 }),
    );
    cup.position.set(0, -0.23, 0.045);
    cup.rotation.x = 0.95;
    const sleeve = new THREE.Mesh(
      new THREE.CylinderGeometry(0.036, 0.032, 0.045, 12),
      new THREE.MeshStandardMaterial({ color: '#7a4d2c', roughness: 0.85 }),
    );
    sleeve.position.copy(cup.position);
    sleeve.rotation.x = 0.95;
    rightArm.forearm.add(cup, sleeve);
  } else if (archetype === 'elder_cane') {
    // Polished wooden walking cane planted realistically in sync with gait!
    hasCane = true;
    const caneWood = new THREE.MeshStandardMaterial({ color: '#472a17', roughness: 0.48 });
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.012, 0.84, 8), caneWood);
    shaft.position.set(0, -0.62, 0.04);
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.014, 8, 12, Math.PI), brassMat);
    handle.position.set(0, -0.2, 0.04);
    handle.rotation.y = Math.PI / 2;
    rightArm.forearm.add(shaft, handle);
  } else if (archetype === 'poncho_youth') {
    // Carrying a festive miniature pine & holly bouquet wrapped in kraft paper
    const cone = new THREE.Mesh(
      new THREE.ConeGeometry(0.07, 0.22, 8),
      new THREE.MeshStandardMaterial({ color: '#1b4f32', roughness: 0.85 }),
    );
    cone.position.set(0, -0.24, 0.08);
    cone.rotation.x = 0.65;
    rightArm.forearm.add(cone);
  }

  torso.add(scarfCollar, scarfTail1, head, leftArm.upper, rightArm.upper);
  root.add(torso);

  return {
    root,
    thighL: leftLeg.thigh,
    shinL: leftLeg.shin,
    footL: leftLeg.foot,
    thighR: rightLeg.thigh,
    shinR: rightLeg.shin,
    footR: rightLeg.foot,
    armL: leftArm.upper,
    forearmL: leftArm.forearm,
    armR: rightArm.upper,
    forearmR: rightArm.forearm,
    torso,
    head,
    scarfTail1,
    scarfTail2,
    lanternPivot,
    hasCane,
    holdsCup,
    archetype,
  };
}

function createDetailedGoldenRetriever() {
  const root = new THREE.Group();
  const fur = new THREE.MeshStandardMaterial({ color: '#cc944c', roughness: 0.88 });
  const creamFur = new THREE.MeshStandardMaterial({ color: '#e8c48a', roughness: 0.9 });
  const dark = new THREE.MeshStandardMaterial({ color: '#191412', roughness: 0.3 });
  const bandanaMat = new THREE.MeshStandardMaterial({ color: '#a81e2c', roughness: 0.85 });

  const body = new THREE.Group();
  body.position.y = 0.33;

  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.118, 0.35, 10, 14), fur);
  torso.rotation.x = Math.PI / 2;
  const chestFluff = new THREE.Mesh(new THREE.SphereGeometry(0.125, 12, 12), creamFur);
  chestFluff.position.set(0, -0.02, 0.16);
  const bandana = new THREE.Mesh(new THREE.ConeGeometry(0.125, 0.16, 8), bandanaMat);
  bandana.rotation.x = Math.PI + 0.32;
  bandana.position.set(0, -0.04, 0.21);
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.018, 8, 16), bandanaMat);
  collar.position.set(0, 0.05, 0.19);

  const head = new THREE.Group();
  head.position.set(0, 0.15, 0.25);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.104, 14, 14), fur);
  const muzzle = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.08, 6, 10), creamFur);
  muzzle.rotation.x = Math.PI / 2;
  muzzle.position.set(0, -0.025, 0.098);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.023, 8, 8), dark);
  nose.position.set(0, -0.008, 0.15);
  const tongue = new THREE.Mesh(
    new THREE.BoxGeometry(0.028, 0.012, 0.04),
    new THREE.MeshStandardMaterial({ color: '#d96b78', roughness: 0.4 }),
  );
  tongue.position.set(0, -0.052, 0.12);
  tongue.rotation.x = 0.4;
  for (const ex of [-0.045, 0.045]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.016, 8, 8), dark);
    eye.position.set(ex, 0.032, 0.084);
    const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.03, 0.085, 6, 8), fur);
    ear.position.set(ex * 2.05, -0.018, -0.012);
    ear.rotation.z = ex > 0 ? -0.25 : 0.25;
    head.add(eye, ear);
  }
  head.add(skull, muzzle, nose, tongue);

  // Feathered wagging golden tail
  const tail = new THREE.Group();
  tail.position.set(0, 0.06, -0.22);
  const tMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.028, 0.24, 6, 8), creamFur);
  tMesh.position.set(0, 0.095, -0.085);
  tMesh.rotation.x = -0.62;
  tail.add(tMesh);

  // 4 Articulated 2-joint legs with paws
  const legs: Array<{ upper: THREE.Object3D; lower: THREE.Object3D }> = [];
  for (const [lx, lz] of [[-0.075, 0.16], [0.075, 0.16], [-0.075, -0.16], [0.075, -0.16]]) {
    const upper = new THREE.Group();
    upper.position.set(lx, -0.05, lz);
    const uMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.031, 0.12, 6, 8), fur);
    uMesh.position.y = -0.06;
    const lower = new THREE.Group();
    lower.position.set(0, -0.13, 0);
    const lMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.025, 0.11, 6, 8), creamFur);
    lMesh.position.y = -0.06;
    const paw = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), creamFur);
    paw.scale.set(1, 0.65, 1.35);
    paw.position.set(0, -0.13, 0.016);
    lower.add(lMesh, paw);
    upper.add(uMesh, lower);
    body.add(upper);
    legs.push({ upper, lower });
  }

  body.add(torso, chestFluff, bandana, collar, head, tail);
  root.add(body);
  return { root, body, legs, tail, head };
}

function createWalkingTuxedoCat() {
  const root = new THREE.Group();
  const black = new THREE.MeshStandardMaterial({ color: '#1b1d22', roughness: 0.82 });
  const white = new THREE.MeshStandardMaterial({ color: '#f5f2ec', roughness: 0.88 });
  const greenEye = new THREE.MeshBasicMaterial({ color: '#8ee682' });

  const body = new THREE.Group();
  body.position.y = 0.22;

  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.24, 8, 12), black);
  torso.rotation.x = Math.PI / 2;
  const chest = new THREE.Mesh(new THREE.SphereGeometry(0.064, 10, 10), white);
  chest.position.set(0, -0.015, 0.12);

  const head = new THREE.Group();
  head.position.set(0, 0.09, 0.18);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 12), black);
  skull.scale.set(1.04, 0.94, 0.98);
  const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 10), white);
  muzzle.position.set(0, -0.018, 0.052);
  for (const ex of [-0.028, 0.028]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 8), greenEye);
    eye.position.set(ex, 0.012, 0.062);
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.065, 4), black);
    ear.position.set(ex * 1.5, 0.068, -0.005);
    ear.rotation.z = ex > 0 ? -0.2 : 0.2;
    head.add(eye, ear);
  }
  head.add(skull, muzzle);

  // Upright graceful feline S-curve tail
  const tail1 = new THREE.Group();
  tail1.position.set(0, 0.04, -0.15);
  const t1 = new THREE.Mesh(new THREE.CapsuleGeometry(0.016, 0.14, 6, 8), black);
  t1.position.set(0, 0.07, -0.03);
  t1.rotation.x = -0.35;
  tail1.add(t1);
  const tail2 = new THREE.Group();
  tail2.position.set(0, 0.14, -0.06);
  const t2 = new THREE.Mesh(new THREE.CapsuleGeometry(0.013, 0.11, 6, 8), white);
  t2.position.set(0, 0.055, 0.01);
  t2.rotation.x = 0.25;
  tail2.add(t2);
  tail1.add(tail2);

  const legs: Array<{ upper: THREE.Object3D; lower: THREE.Object3D }> = [];
  for (const [lx, lz] of [[-0.042, 0.1], [0.042, 0.1], [-0.042, -0.11], [0.042, -0.11]]) {
    const upper = new THREE.Group();
    upper.position.set(lx, -0.03, lz);
    const uMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.019, 0.085, 6, 8), black);
    uMesh.position.y = -0.045;
    const lower = new THREE.Group();
    lower.position.set(0, -0.095, 0);
    const lMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.016, 0.075, 6, 8), white);
    lMesh.position.y = -0.04;
    const paw = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 8), white);
    paw.position.set(0, -0.085, 0.01);
    lower.add(lMesh, paw);
    upper.add(uMesh, lower);
    body.add(upper);
    legs.push({ upper, lower });
  }

  body.add(torso, chest, head, tail1);
  root.add(body);
  return { root, body, head, legs, tail1, tail2 };
}

function createParkBenchAndTabbyCat() {
  const group = new THREE.Group();

  const woodMat = new THREE.MeshStandardMaterial({ color: '#4d3221', roughness: 0.78 });
  const ironMat = new THREE.MeshStandardMaterial({ color: '#1b1f25', metalness: 0.75, roughness: 0.35 });
  const snowMat = new THREE.MeshStandardMaterial({ color: '#e6eff8', roughness: 0.82 });

  for (const bz of [-0.62, 0.62]) {
    const legF = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.44, 0.06), ironMat);
    legF.position.set(0.22, 0.22, bz);
    const legB = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.92, 0.06), ironMat);
    legB.position.set(-0.22, 0.46, bz);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.05, 0.05), ironMat);
    arm.position.set(0, 0.62, bz);
    group.add(legF, legB, arm);
  }
  for (const sx of [-0.16, 0, 0.16]) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.035, 1.48), woodMat);
    slat.position.set(sx, 0.44, 0);
    group.add(slat);
  }
  for (const sy of [0.64, 0.8]) {
    const backSlat = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.12, 1.48), woodMat);
    backSlat.position.set(-0.23, sy, 0);
    backSlat.rotation.z = 0.12;
    group.add(backSlat);
  }
  const snowTop = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.055, 1.46), snowMat);
  snowTop.position.set(-0.23, 0.89, 0);
  const snowSeat = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), snowMat);
  snowSeat.scale.set(0.95, 0.22, 1.4);
  snowSeat.position.set(0.04, 0.47, -0.35);
  group.add(snowTop, snowSeat);

  // Detailed Ginger Tabby Cat with Whiskers, Curious Gaze & 3-Segment S-Wave Tail
  const cat = new THREE.Group();
  cat.position.set(0.02, 0.46, 0.28);
  cat.rotation.y = Math.PI * 0.45;

  const ginger = new THREE.MeshStandardMaterial({ color: '#d47c37', roughness: 0.86 });
  const stripe = new THREE.MeshStandardMaterial({ color: '#9e4c19', roughness: 0.88 });
  const cream = new THREE.MeshStandardMaterial({ color: '#f7ead6', roughness: 0.9 });
  const amberEye = new THREE.MeshBasicMaterial({ color: '#ffd15c' });

  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.105, 0.14, 10, 14), ginger);
  body.scale.set(0.92, 1.05, 1.08);
  body.position.y = 0.14;
  const chest = new THREE.Mesh(new THREE.SphereGeometry(0.078, 10, 10), cream);
  chest.position.set(0, 0.14, 0.075);

  for (const px of [-0.048, 0.048]) {
    const paw = new THREE.Mesh(new THREE.CapsuleGeometry(0.026, 0.06, 6, 8), cream);
    paw.rotation.x = Math.PI / 2;
    paw.position.set(px, 0.028, 0.095);
    cat.add(paw);
  }

  const head = new THREE.Group();
  head.position.set(0, 0.29, 0.055);
  const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.084, 14, 14), ginger);
  headMesh.scale.set(1.06, 0.94, 0.96);
  const foreheadMark = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.02), stripe);
  foreheadMark.position.set(0, 0.045, 0.072);
  const nose = new THREE.Mesh(
    new THREE.SphereGeometry(0.014, 8, 8),
    new THREE.MeshStandardMaterial({ color: '#e88b8b' }),
  );
  nose.position.set(0, -0.008, 0.084);
  for (const ex of [-0.036, 0.036]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.015, 8, 8), amberEye);
    eye.position.set(ex, 0.018, 0.074);
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.034, 0.08, 4), ginger);
    ear.position.set(ex * 1.45, 0.082, -0.005);
    ear.rotation.z = ex > 0 ? -0.22 : 0.22;
    // Delicate whiskers
    for (const wy of [-0.008, -0.018]) {
      const whisker = new THREE.Mesh(new THREE.CylinderGeometry(0.002, 0.002, 0.07, 4), cream);
      whisker.rotation.z = Math.PI / 2 + (ex > 0 ? -0.1 : 0.1);
      whisker.position.set(ex * 1.7, wy, 0.072);
      head.add(whisker);
    }
    head.add(eye, ear);
  }
  head.add(headMesh, foreheadMark, nose);

  const tail1 = new THREE.Group();
  tail1.position.set(0, 0.07, -0.1);
  const t1m = new THREE.Mesh(new THREE.CapsuleGeometry(0.02, 0.11, 6, 8), ginger);
  t1m.position.set(0, 0.05, -0.04);
  t1m.rotation.x = -0.6;
  tail1.add(t1m);

  const tail2 = new THREE.Group();
  tail2.position.set(0, 0.1, -0.08);
  const t2m = new THREE.Mesh(new THREE.CapsuleGeometry(0.018, 0.11, 6, 8), stripe);
  t2m.position.set(0, 0.06, -0.02);
  t2m.rotation.x = -0.3;
  tail2.add(t2m);
  tail1.add(tail2);

  const tail3 = new THREE.Group();
  tail3.position.set(0, 0.12, -0.04);
  const t3m = new THREE.Mesh(new THREE.CapsuleGeometry(0.015, 0.09, 6, 8), cream);
  t3m.position.y = 0.045;
  tail3.add(t3m);
  tail2.add(tail3);

  cat.add(body, chest, head, tail1);
  group.add(cat);

  return { group, head, tail1, tail2, tail3 };
}

export function buildWinterStreetLife(
  wallX: number,
  baseY: number,
  winCenterZ: number,
): StreetLifeHandle {
  const group = new THREE.Group();
  const walkers: WalkerRig[] = [];

  const specs: Array<{
    archetype: PedestrianArchetype;
    x: number;
    dir: 1 | -1;
    speed: number;
    strideFreq: number;
    startZ: number;
    withDog: boolean;
  }> = [
    {
      archetype: 'gentleman',
      x: wallX - 2.38,
      dir: 1,
      speed: 0.44,
      strideFreq: 4.5,
      startZ: winCenterZ - 3.4,
      withDog: true,
    },
    {
      archetype: 'parka_woman',
      x: wallX - 4.18,
      dir: -1,
      speed: 0.4,
      strideFreq: 4.9,
      startZ: winCenterZ + 2.8,
      withDog: false,
    },
    {
      archetype: 'child',
      x: wallX - 2.68,
      dir: 1,
      speed: 0.48,
      strideFreq: 6.4,
      startZ: winCenterZ - 7.8,
      withDog: false,
    },
    {
      archetype: 'elder_cane',
      x: wallX - 4.46,
      dir: 1,
      speed: 0.28,
      strideFreq: 3.4,
      startZ: winCenterZ - 6.2,
      withDog: false,
    },
    {
      archetype: 'poncho_youth',
      x: wallX - 2.52,
      dir: -1,
      speed: 0.39,
      strideFreq: 4.8,
      startZ: winCenterZ + 7.2,
      withDog: false,
    },
  ];

  const zMin = winCenterZ - 11.0;
  const zMax = winCenterZ + 11.0;

  specs.forEach((s) => {
    const ped = createUniquePedestrian(s.archetype);
    ped.root.position.set(s.x, baseY + 0.14, s.startZ);
    ped.root.rotation.y = s.dir === 1 ? 0 : Math.PI;
    group.add(ped.root);

    let dogRig: WalkerRig['dog'] | undefined;
    if (s.withDog) {
      const dog = createDetailedGoldenRetriever();
      dog.root.position.set(s.x - 0.44, baseY + 0.14, s.startZ + 0.72);
      dog.root.rotation.y = s.dir === 1 ? 0 : Math.PI;
      group.add(dog.root);
      dogRig = dog;
    }

    walkers.push({
      ...ped,
      strideFreq: s.strideFreq,
      x: s.x,
      baseY: baseY + 0.14,
      dir: s.dir,
      speed: s.speed,
      zMin,
      zMax,
      startZ: s.startZ,
      dog: dogRig,
    });
  });

  // Strolling Tuxedo Cat along the far snowy sidewalk curb!
  const tuxCat = createWalkingTuxedoCat();
  const catRig: WalkingCatRig = {
    ...tuxCat,
    x: wallX - 3.85,
    baseY: baseY + 0.14,
    dir: -1,
    speed: 0.29,
    zMin,
    zMax,
    startZ: winCenterZ + 4.4,
  };
  catRig.root.position.set(catRig.x, catRig.baseY, catRig.startZ);
  catRig.root.rotation.y = Math.PI;
  group.add(catRig.root);

  // Ornate Snowy Park Bench with Ginger Tabby Cat right outside the window!
  const benchCat = createParkBenchAndTabbyCat();
  benchCat.group.position.set(wallX - 1.72, baseY + 0.14, winCenterZ - 0.65);
  group.add(benchCat.group);

  const update = (elapsed: number) => {
    const span = zMax - zMin;

    walkers.forEach((w, idx) => {
      const rawOffset = (w.startZ - zMin + w.dir * elapsed * w.speed) % span;
      const wrapped = rawOffset < 0 ? rawOffset + span : rawOffset;
      const z = zMin + wrapped;
      w.root.position.z = z;

      // ---- REALISTIC BIOMECHANICAL BIPEDAL GAIT CYCLE ----
      const phase = elapsed * w.strideFreq + idx * 1.85;
      const hipL = Math.sin(phase);
      const hipR = -hipL;

      // Knee bends ONLY during swing phase (when foot lifts behind & advances forward), straightens at heel strike!
      const kneeSwingL = Math.pow(Math.max(0, -Math.cos(phase + 0.35)), 1.35);
      const kneeSwingR = Math.pow(Math.max(0, Math.cos(phase + 0.35)), 1.35);

      const strideAmp = w.archetype === 'elder_cane' ? 0.32 : w.archetype === 'child' ? 0.52 : 0.44;
      w.thighL.rotation.x = hipL * strideAmp;
      w.shinL.rotation.x = 0.05 + kneeSwingL * 0.72;
      w.footL.rotation.x = Math.sin(phase - 0.65) * 0.22;

      w.thighR.rotation.x = hipR * strideAmp;
      w.shinR.rotation.x = 0.05 + kneeSwingR * 0.72;
      w.footR.rotation.x = Math.sin(phase + Math.PI - 0.65) * 0.22;

      // Counter-phase arm swing with natural elbow flexion
      w.armL.rotation.x = -hipL * strideAmp * 0.78;
      w.forearmL.rotation.x = -0.14 - Math.max(0, -hipL) * 0.28;

      if (w.lanternPivot) {
        w.armR.rotation.x = -0.24 + hipL * 0.07;
        w.lanternPivot.rotation.x = 0.68 - hipL * 0.14;
      } else if (w.hasCane) {
        // Cane plants forward cleanly every stride
        w.armR.rotation.x = -0.18 + hipL * 0.26;
        w.forearmR.rotation.x = -0.22;
      } else if (w.holdsCup) {
        // Steady cup-holding arm with gentle walk bob
        w.armR.rotation.x = -0.12 + hipL * 0.06;
        w.forearmR.rotation.x = -0.95 + Math.sin(phase * 2) * 0.03;
      } else {
        w.armR.rotation.x = hipL * strideAmp * 0.78;
        w.forearmR.rotation.x = -0.14 - Math.max(0, hipL) * 0.28;
      }

      // Natural pelvis & shoulder counter-rotation, slight forward lean, weight shift & vertical CoM bob
      w.torso.rotation.x = w.archetype === 'elder_cane' ? 0.095 : 0.045;
      w.torso.rotation.y = hipL * 0.085;
      w.torso.rotation.z = Math.cos(phase) * 0.028;
      w.head.rotation.y = Math.sin(elapsed * 0.62 + idx * 2.1) * 0.22;
      w.head.rotation.x = -0.02 + Math.sin(elapsed * 0.9 + idx) * 0.04;
      w.root.position.y = w.baseY + Math.abs(Math.cos(phase)) * (w.archetype === 'child' ? 0.032 : 0.024);

      // Physics-driven winter wind scarf flutter
      const wind = sampleWinterWind(w.x, z, elapsed);
      w.scarfTail1.rotation.x = 0.22 + Math.abs(wind.wz) * 0.42 + Math.sin(elapsed * 5.0 + idx) * 0.09;
      w.scarfTail2.rotation.x = 0.18 + Math.abs(wind.wz) * 0.52 + Math.sin(elapsed * 7.4 + idx) * 0.12;
      w.scarfTail1.rotation.z = wind.wx * 0.32;

      // ---- REALISTIC DIAGONAL-TROT GOLDEN RETRIEVER GAIT ----
      if (w.dog) {
        w.dog.root.position.z = z + w.dir * 0.82;
        const dPhase = elapsed * 8.2;
        const dSin = Math.sin(dPhase);
        const dSwingA = Math.pow(Math.max(0, -Math.cos(dPhase + 0.3)), 1.3);
        const dSwingB = Math.pow(Math.max(0, Math.cos(dPhase + 0.3)), 1.3);
        w.dog.body.position.y = 0.33 + Math.abs(Math.cos(dPhase)) * 0.026;
        w.dog.body.rotation.x = Math.sin(dPhase * 2) * 0.025;
        // Diagonal pairs: Front-Left (0) & Back-Right (3) move together
        w.dog.legs[0].upper.rotation.x = dSin * 0.48;
        w.dog.legs[0].lower.rotation.x = dSwingA * 0.55;
        w.dog.legs[3].upper.rotation.x = dSin * 0.48;
        w.dog.legs[3].lower.rotation.x = dSwingA * 0.55;
        // Diagonal pair: Front-Right (1) & Back-Left (2)
        w.dog.legs[1].upper.rotation.x = -dSin * 0.48;
        w.dog.legs[1].lower.rotation.x = dSwingB * 0.55;
        w.dog.legs[2].upper.rotation.x = -dSin * 0.48;
        w.dog.legs[2].lower.rotation.x = dSwingB * 0.55;

        w.dog.tail.rotation.z = Math.sin(elapsed * 10.5) * 0.46;
        w.dog.head.rotation.y = Math.sin(elapsed * 1.3) * 0.2;
      }
    });

    // ---- 4-BEAT LATERAL-SEQUENCE FELINE GAIT FOR WALKING TUXEDO CAT ----
    const catRaw = (catRig.startZ - zMin + catRig.dir * elapsed * catRig.speed) % span;
    const catZ = zMin + (catRaw < 0 ? catRaw + span : catRaw);
    catRig.root.position.z = catZ;
    const cPhase = elapsed * 5.8;
    const catOffsets = [0, Math.PI, Math.PI * 1.45, Math.PI * 0.45]; // authentic 4-beat feline walk
    catRig.legs.forEach((leg, i) => {
      const p = cPhase + catOffsets[i];
      leg.upper.rotation.x = Math.sin(p) * 0.42;
      leg.lower.rotation.x = Math.max(0, -Math.cos(p + 0.3)) * 0.5;
    });
    catRig.body.position.y = 0.22 + Math.sin(cPhase * 2) * 0.012;
    catRig.tail1.rotation.z = Math.sin(elapsed * 2.6) * 0.22;
    catRig.tail2.rotation.z = Math.sin(elapsed * 2.6 - 0.8) * 0.3;
    catRig.head.rotation.y = Math.sin(elapsed * 0.9) * 0.24;

    // Bench Tabby Cat curious gaze + smooth S-wave tail
    benchCat.tail1.rotation.z = Math.sin(elapsed * 2.0) * 0.24;
    benchCat.tail2.rotation.z = Math.sin(elapsed * 2.0 - 0.7) * 0.32;
    benchCat.tail3.rotation.z = Math.sin(elapsed * 2.0 - 1.4) * 0.38;
    benchCat.head.rotation.y = Math.sin(elapsed * 0.55) * 0.38;
  };

  return { group, update };
}
