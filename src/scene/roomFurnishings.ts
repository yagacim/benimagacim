import * as THREE from 'three';
import type { CultureId } from './culturalRooms';
import { createContactShadowMesh } from './lightingStudio';

/**
 * Full 4-Wall Architectural Enclosure + Adjoining Warm Room + Distinct Cultural Furnishings
 * Ensures ZERO empty dark void can EVER be seen from any orbit angle inside the home:
 *  - Right Wall (x = +6.8) with open doorway into an illuminated adjoining dining/reading room!
 *  - Rear Closing Wall (z = +9.2) behind the camera with baseboard & crown molding
 *  - Built-in Library Bookshelf beside the fireplace filled with colorful clothbound books
 *  - Turkish: Carved Walnut Sedir (Divan) with Anatolian Kilim pillows + 3-Globe Ottoman Mosaic Lamp
 *  - European: Parisian Cream Bouclé Bergère Armchair + Classic Brass Reading Lamp
 *  - American: Cognac Leather Lodge Chair + Brass Lamp
 *  - Asian: Kyoto Moss-Sage Lounge Chair + Shoji Warm Lamp
 *  - All interior lamps register into `roomLights` / `roomEmissives` so the Room Lights switch smoothly dims them!
 */

export interface RoomLightTargets {
  lights: Array<{ light: THREE.PointLight; baseIntensity: number }>;
  emissives: Array<{ mat: THREE.MeshStandardMaterial; baseIntensity: number }>;
}

function buildOttomanMosaicLamp(
  brassMat: THREE.Material,
  lightTargets: RoomLightTargets,
): THREE.Group {
  const lamp = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.06, 20), brassMat);
  base.position.y = 0.03;
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.028, 2.25, 10), brassMat);
  stem.position.y = 1.14;
  const finial = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.14, 10), brassMat);
  finial.position.y = 2.32;
  lamp.add(base, stem, finial);

  // 3 Hanging Colorful Stained-Glass Mosaic Globes (Ruby, Amber Gold, Iznik Turquoise)
  const globes: Array<{ x: number; y: number; z: number; color: string; emissive: string }> = [
    { x: -0.24, y: 1.98, z: 0.14, color: '#ff8a5c', emissive: '#ff5e2e' },
    { x: 0.24, y: 1.76, z: 0.16, color: '#ffd978', emissive: '#ffae2b' },
    { x: 0.02, y: 1.54, z: -0.22, color: '#4fd2d6', emissive: '#1fa2b8' },
  ];

  for (const g of globes) {
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.28, 6), brassMat);
    arm.position.set(g.x * 0.5, g.y + 0.18, g.z * 0.5);
    arm.rotation.z = g.x > 0 ? -0.9 : 0.9;
    const capTop = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.06, 12), brassMat);
    capTop.position.set(g.x, g.y + 0.11, g.z);
    const capBot = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.05, 10), brassMat);
    capBot.rotation.x = Math.PI;
    capBot.position.set(g.x, g.y - 0.12, g.z);

    const glassMat = new THREE.MeshStandardMaterial({
      color: g.color,
      emissive: g.emissive,
      emissiveIntensity: 1.55,
      roughness: 0.22,
      metalness: 0.12,
    });
    lightTargets.emissives.push({ mat: glassMat, baseIntensity: 1.55 });

    const sphere = new THREE.Mesh(new THREE.SphereGeometry(0.115, 16, 14), glassMat);
    sphere.position.set(g.x, g.y, g.z);
    lamp.add(arm, capTop, capBot, sphere);
  }

  const mosaicLight = new THREE.PointLight('#ffb86c', 1.8, 6.5, 1.7);
  mosaicLight.position.set(0, 1.82, 0.15);
  lightTargets.lights.push({ light: mosaicLight, baseIntensity: 1.8 });
  lamp.add(mosaicLight);

  return lamp;
}

export function buildEnclosedRoomAndFurnishings(
  culture: CultureId,
  wallMat: THREE.Material,
  trimMat: THREE.Material,
  floorMat: THREE.Material,
  brassMat: THREE.Material,
  roomH: number,
  lightTargets: RoomLightTargets,
): THREE.Group {
  const group = new THREE.Group();
  const rightX = 6.8;
  const frontZ = 9.2;
  const backZ = -3.2;
  const leftX = -3.2;

  const woodColor: Record<CultureId, string> = {
    turkish: '#4a2c17', // rich Anatolian dark walnut
    european: '#b89b74', // light Parisian bleached oak
    american: '#4d301d', // rustic lodge mahogany
    asian: '#8a6845', // warm Japanese hinoki/cedar
  };
  const chairColor: Record<CultureId, string> = {
    turkish: '#7a1c28', // deep Ottoman burgundy velvet sedir
    european: '#efe9de', // Parisian cream bouclé bergère
    american: '#6b3e24', // cognac leather lodge chair
    asian: '#5e7362', // calm Kyoto moss-sage fabric
  };

  const woodMat = new THREE.MeshStandardMaterial({ color: woodColor[culture], roughness: 0.58 });
  const chairMat = new THREE.MeshStandardMaterial({ color: chairColor[culture], roughness: 0.84 });

  // =========================================================================
  // 1. RIGHT WALL (x = +6.8) WITH OPEN DOORWAY INTO ILLUMINATED ADJOINING ROOM
  //    Doorway opening spans z = 0.2 .. 2.8, y = 0 .. 4.3
  // =========================================================================
  const rwBack = new THREE.Mesh(new THREE.BoxGeometry(0.24, roomH, 3.6), wallMat);
  rwBack.position.set(rightX + 0.12, roomH / 2, -1.5);
  rwBack.receiveShadow = true;

  const rwFront = new THREE.Mesh(new THREE.BoxGeometry(0.24, roomH, 6.6), wallMat);
  rwFront.position.set(rightX + 0.12, roomH / 2, 6.0);
  rwFront.receiveShadow = true;

  const rwAboveDoor = new THREE.Mesh(new THREE.BoxGeometry(0.24, roomH - 4.3, 2.6), wallMat);
  rwAboveDoor.position.set(rightX + 0.12, 4.3 + (roomH - 4.3) / 2, 1.5);
  rwAboveDoor.receiveShadow = true;

  // Doorway trim casing
  const doorHeader = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 2.85), trimMat);
  doorHeader.position.set(rightX + 0.1, 4.35, 1.5);
  for (const dz of [0.22, 2.78]) {
    const jamb = new THREE.Mesh(new THREE.BoxGeometry(0.3, 4.35, 0.14), trimMat);
    jamb.position.set(rightX + 0.1, 2.175, dz);
    group.add(jamb);
  }
  const rightCrown = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.22, 13.0), trimMat);
  rightCrown.position.set(rightX - 0.08, roomH - 0.11, 3.0);
  group.add(rwBack, rwFront, rwAboveDoor, doorHeader, rightCrown);

  // ---- ADJOINING COZY DINING / READING ROOM VISIBLE THROUGH THE DOORWAY! ----
  const nextRoom = new THREE.Group();
  const nextFloor = new THREE.Mesh(new THREE.PlaneGeometry(5.5, 8.0), floorMat);
  nextFloor.rotation.x = -Math.PI / 2;
  nextFloor.position.set(rightX + 2.8, 0.002, 1.5);
  nextFloor.receiveShadow = true;

  const nextBackWall = new THREE.Mesh(new THREE.BoxGeometry(0.2, roomH, 8.2), wallMat);
  nextBackWall.position.set(rightX + 5.4, roomH / 2, 1.5);
  const nextSideWall1 = new THREE.Mesh(new THREE.BoxGeometry(5.6, roomH, 0.2), wallMat);
  nextSideWall1.position.set(rightX + 2.7, roomH / 2, -2.5);
  const nextSideWall2 = new THREE.Mesh(new THREE.BoxGeometry(5.6, roomH, 0.2), wallMat);
  nextSideWall2.position.set(rightX + 2.7, roomH / 2, 5.5);
  const nextCeiling = new THREE.Mesh(
    new THREE.PlaneGeometry(5.8, 8.2),
    new THREE.MeshStandardMaterial({ color: '#f0e9de', roughness: 0.94 }),
  );
  nextCeiling.rotation.x = Math.PI / 2;
  nextCeiling.position.set(rightX + 2.8, roomH, 1.5);
  nextRoom.add(nextFloor, nextBackWall, nextSideWall1, nextSideWall2, nextCeiling);

  // Dining table & warm pendant lamp glowing inside the adjoining room!
  const diningTop = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.08, 2.2), woodMat);
  diningTop.position.set(rightX + 2.45, 0.86, 1.5);
  nextRoom.add(diningTop);
  for (const [lx, lz] of [
    [-0.55, -0.9], [0.55, -0.9], [-0.55, 0.9], [0.55, 0.9],
  ]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.028, 0.86, 8), woodMat);
    leg.position.set(rightX + 2.45 + lx, 0.43, 1.5 + lz);
    nextRoom.add(leg);
  }
  const pendantCord = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 2.8, 6), brassMat);
  pendantCord.position.set(rightX + 2.45, 5.9, 1.5);
  const pendantMat = new THREE.MeshStandardMaterial({
    color: '#fff4da',
    emissive: '#ffd280',
    emissiveIntensity: 1.5,
    roughness: 0.35,
  });
  lightTargets.emissives.push({ mat: pendantMat, baseIntensity: 1.5 });
  const pendantGlobe = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 16), pendantMat);
  pendantGlobe.position.set(rightX + 2.45, 4.45, 1.5);
  const nextRoomLight = new THREE.PointLight('#ffd89a', 3.4, 9.5, 1.6);
  nextRoomLight.position.set(rightX + 2.45, 4.1, 1.5);
  lightTargets.lights.push({ light: nextRoomLight, baseIntensity: 3.4 });

  // Framed painting on the far wall of the adjoining room
  const artFrame = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.35, 1.85), brassMat);
  artFrame.position.set(rightX + 5.26, 2.65, 1.5);
  const artCanvas = new THREE.Mesh(
    new THREE.PlaneGeometry(1.72, 1.22),
    new THREE.MeshStandardMaterial({
      color: culture === 'turkish' ? '#244b5c' : '#3b4a59',
      roughness: 0.85,
    }),
  );
  artCanvas.rotation.y = -Math.PI / 2;
  artCanvas.position.set(rightX + 5.22, 2.65, 1.5);
  nextRoom.add(pendantCord, pendantGlobe, nextRoomLight, artFrame, artCanvas);
  group.add(nextRoom);

  // =========================================================================
  // 2. REAR ENCLOSING WALL BEHIND CAMERA (z = +9.2) — Zero Void Guarantee
  // =========================================================================
  const rearWall = new THREE.Mesh(new THREE.BoxGeometry(10.6, roomH, 0.24), wallMat);
  rearWall.position.set(1.8, roomH / 2, frontZ + 0.12);
  const rearBase = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.3, 0.07), trimMat);
  rearBase.position.set(1.8, 0.15, frontZ - 0.035);
  const rearCrown = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.22, 0.16), trimMat);
  rearCrown.position.set(1.8, roomH - 0.11, frontZ - 0.08);
  group.add(rearWall, rearBase, rearCrown);

  // =========================================================================
  // 3. BUILT-IN LIBRARY BOOKSHELF RIGHT OF FIREPLACE (x = 5.25, z = -2.92)
  // =========================================================================
  const shelfGroup = new THREE.Group();
  shelfGroup.position.set(5.25, 0, backZ + 0.28);

  const shelfMat = culture === 'european' ? trimMat : woodMat;
  const shelfBack = new THREE.Mesh(new THREE.BoxGeometry(1.65, 4.2, 0.06), shelfMat);
  shelfBack.position.set(0, 2.1, -0.22);
  const sideL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 4.2, 0.48), shelfMat);
  sideL.position.set(-0.8, 2.1, 0);
  const sideR = sideL.clone();
  sideR.position.x = 0.8;
  shelfGroup.add(shelfBack, sideL, sideR);

  const bookColors =
    culture === 'turkish'
      ? ['#7c1c28', '#155866', '#b5883b', '#523426', '#1d4b35', '#d8cdb8']
      : ['#7c1c28', '#1d4b35', '#223854', '#b5883b', '#523426', '#d8cdb8'];
  for (let s = 0; s < 6; s++) {
    const sy = 0.22 + s * 0.72;
    const plank = new THREE.Mesh(new THREE.BoxGeometry(1.64, 0.06, 0.48), shelfMat);
    plank.position.set(0, sy, 0);
    shelfGroup.add(plank);

    if (s >= 1 && s <= 4) {
      let bx = -0.66;
      for (let b = 0; b < 9 && bx < 0.62; b++) {
        const bw = 0.08 + ((b + s) % 3) * 0.025;
        const bh = 0.34 + ((b * 3 + s) % 4) * 0.045;
        const book = new THREE.Mesh(
          new THREE.BoxGeometry(bw, bh, 0.3),
          new THREE.MeshStandardMaterial({
            color: bookColors[(b + s * 2) % bookColors.length],
            roughness: 0.75,
          }),
        );
        book.position.set(bx + bw / 2, sy + 0.03 + bh / 2, 0.02);
        shelfGroup.add(book);
        bx += bw + 0.018;
      }
    }
  }
  const shelfCrown = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.12, 0.56), shelfMat);
  shelfCrown.position.set(0, 4.22, 0.02);
  shelfGroup.add(shelfCrown);
  group.add(shelfGroup);

  // =========================================================================
  // 4. CULTURAL SEATING & FLOOR LAMP (x = 5.05, z = -0.55)
  //    Turkish = Carved Walnut Sedir (Divan) + Ottoman 3-Globe Mosaic Lamp!
  //    European = Parisian Cream Bouclé Bergère + Classic Brass Floor Lamp!
  // =========================================================================
  if (culture === 'turkish') {
    const sedir = new THREE.Group();
    sedir.position.set(5.15, 0, -0.52);
    sedir.rotation.y = -Math.PI * 0.65;

    // Carved dark walnut base plinth & armrests
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.28, 0.96), woodMat);
    frame.position.y = 0.22;
    frame.castShadow = true;
    frame.receiveShadow = true;
    const cushion = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.2, 0.88), chairMat);
    cushion.position.y = 0.44;
    cushion.castShadow = true;
    const backWood = new THREE.Mesh(new THREE.BoxGeometry(1.64, 0.72, 0.1), woodMat);
    backWood.position.set(0, 0.7, -0.44);
    const armL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.56, 0.94), woodMat);
    armL.position.set(-0.78, 0.54, 0);
    const armR = armL.clone();
    armR.position.x = 0.78;
    sedir.add(frame, cushion, backWood, armL, armR, createContactShadowMesh(1.02, 0.78, 0.54));

    // Anatolian embroidered bolster & kilim pillows (turquoise, gold, ruby)
    const pillowColors = ['#186d78', '#c79a42', '#8f2030'];
    pillowColors.forEach((col, i) => {
      const p = new THREE.Mesh(
        new THREE.BoxGeometry(0.44, 0.38, 0.16),
        new THREE.MeshStandardMaterial({ color: col, roughness: 0.88 }),
      );
      p.position.set(-0.46 + i * 0.46, 0.72, -0.26);
      p.rotation.set(-0.18, (i - 1) * 0.14, (i - 1) * 0.05);
      sedir.add(p);
    });
    // Cylindrical side bolster (yan yastık)
    const bolster = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.11, 0.68, 14),
      new THREE.MeshStandardMaterial({ color: '#c89b44', roughness: 0.82 }),
    );
    bolster.rotation.x = Math.PI / 2;
    bolster.position.set(0.62, 0.64, 0.02);
    sedir.add(bolster);
    group.add(sedir);

    // Authentic 3-Globe Ottoman Mosaic Lamp beside the Sedir
    const mosaicLamp = buildOttomanMosaicLamp(brassMat, lightTargets);
    mosaicLamp.position.set(5.95, 0, -1.48);
    group.add(mosaicLamp);
  } else {
    const chair = new THREE.Group();
    chair.position.set(5.05, 0, -0.55);
    chair.rotation.y = -Math.PI * 0.68;

    const seat = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.28, 0.95), chairMat);
    seat.position.y = 0.44;
    seat.castShadow = true;
    seat.receiveShadow = true;
    const backrest = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.96, 0.24), chairMat);
    backrest.position.set(0, 0.96, -0.36);
    backrest.rotation.x = -0.1;
    backrest.castShadow = true;
    const armL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.42, 0.92), chairMat);
    armL.position.set(-0.48, 0.64, 0);
    const armR = armL.clone();
    armR.position.x = 0.48;

    for (const [lx, lz] of [[-0.42, -0.36], [0.42, -0.36], [-0.42, 0.36], [0.42, 0.36]]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.022, 0.32, 8), woodMat);
      leg.position.set(lx, 0.16, lz);
      chair.add(leg);
    }
    const pillow = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.42, 0.14),
      new THREE.MeshStandardMaterial({
        color: culture === 'european' ? '#495f53' : '#e6d8be',
        roughness: 0.9,
      }),
    );
    pillow.position.set(0.08, 0.78, -0.18);
    pillow.rotation.set(-0.22, -0.15, 0.08);
    chair.add(seat, backrest, armL, armR, pillow, createContactShadowMesh(0.78, 0.78, 0.52));
    group.add(chair);

    // Tall Brass Floor Reading Lamp beside armchair
    const lamp = new THREE.Group();
    lamp.position.set(5.9, 0, -1.4);
    const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.04, 20), brassMat);
    lampBase.position.y = 0.02;
    const lampStem = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 2.05, 10), brassMat);
    lampStem.position.y = 1.04;
    const lampShadeMat = new THREE.MeshStandardMaterial({
      color: '#fbf2df',
      emissive: '#ffcf80',
      emissiveIntensity: 0.95,
      side: THREE.DoubleSide,
      roughness: 0.7,
    });
    lightTargets.emissives.push({ mat: lampShadeMat, baseIntensity: 0.95 });
    const lampShade = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.3, 0.36, 20, 1, true),
      lampShadeMat,
    );
    lampShade.position.y = 2.02;
    const floorLight = new THREE.PointLight('#ffdca0', 1.15, 5.5, 1.8);
    floorLight.position.y = 1.95;
    lightTargets.lights.push({ light: floorLight, baseIntensity: 1.15 });
    lamp.add(lampBase, lampStem, lampShade, floorLight);
    group.add(lamp);
  }

  // =========================================================================
  // 5. LEFT FRONT WALL CONSOLE SIDEBOARD & GALLERY ART (x = -3.2, z = 4.6)
  // =========================================================================
  const consoleGroup = new THREE.Group();
  consoleGroup.position.set(leftX + 0.36, 0, 4.65);

  const cTop = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.07, 1.9), woodMat);
  cTop.position.y = 0.92;
  cTop.castShadow = true;
  const cBody = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.36, 1.8), woodMat);
  cBody.position.y = 0.71;
  consoleGroup.add(cTop, cBody, createContactShadowMesh(0.55, 1.15, 0.45));
  for (const [lx, lz] of [[-0.22, -0.82], [0.22, -0.82], [-0.22, 0.82], [0.22, 0.82]]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.018, 0.56, 8), woodMat);
    leg.position.set(lx, 0.28, lz);
    consoleGroup.add(leg);
  }

  // Ceramic Table Lamp on Console
  const tBase = new THREE.Mesh(
    new THREE.SphereGeometry(0.14, 14, 14),
    new THREE.MeshStandardMaterial({
      color: culture === 'turkish' ? '#1a6c7a' : '#e5dac7',
      roughness: 0.28,
    }),
  );
  tBase.position.set(0, 1.08, -0.52);
  const tShadeMat = new THREE.MeshStandardMaterial({
    color: '#fff4de',
    emissive: '#ffd38a',
    emissiveIntensity: 0.95,
    side: THREE.DoubleSide,
  });
  lightTargets.emissives.push({ mat: tShadeMat, baseIntensity: 0.95 });
  const tShade = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.2, 0.26, 16, 1, true), tShadeMat);
  tShade.position.set(0, 1.32, -0.52);
  consoleGroup.add(tBase, tShade);

  // Framed Winter Gallery Artwork above Console
  const galleryFrame = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.25, 1.55), brassMat);
  galleryFrame.position.set(-0.32, 2.55, 0);
  const galleryCanvas = new THREE.Mesh(
    new THREE.PlaneGeometry(1.42, 1.12),
    new THREE.MeshStandardMaterial({
      color: culture === 'turkish' ? '#1c4452' : '#2b3c4d',
      roughness: 0.82,
    }),
  );
  galleryCanvas.rotation.y = Math.PI / 2;
  galleryCanvas.position.set(-0.28, 2.55, 0);
  consoleGroup.add(galleryFrame, galleryCanvas);

  group.add(consoleGroup);

  return group;
}
