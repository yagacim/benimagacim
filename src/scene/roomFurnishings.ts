import * as THREE from 'three';
import type { CultureId } from './culturalRooms';
import { createContactShadowMesh } from './lightingStudio';

/**
 * 100% Culture-Specific Full 4-Wall Interiors, Adjoining Rooms & Bespoke Furnishings:
 * ZERO shared generic bookshelf or generic console across homes! Every culture has its own world:
 *  - Turkish:  Walnut Gümüşlük Display Cabinet (copper ewers & Iznik plates), Burgundy Velvet Sedir + 3-Globe Ottoman Mosaic Lamp,
 *              Mother-of-Pearl Brass Çeyiz Chest on left wall, Round Turkish Feast Table in adjoining room.
 *  - European: Parisian White-Lacquer Arched Library Bookshelf, Cream Bouclé Bergère + Brass Floor Lamp,
 *              Glossy Black Upright Salon Piano & Stool on left wall, White-Linen European Dining Hall.
 *  - American: Rustic Timber Hot Cocoa & Cookie Bar + Stacked Firewood Rack, Cognac Leather Lodge Armchair with Plaid Throw,
 *              Vintage Vinyl Record Turntable Console & LP Crate on left wall, Farmhouse Timber Table & Iron Chandelier.
 *  - Asian:    Asymmetrical Kyoto Chigaidana Shelving with Miniature Bonsai & Red Lacquer Jūbako Box,
 *              Heated Quilted Kotatsu Table with Zabuton Floor Cushions, 4-Panel Gold-Leaf Byōbu Folding Screen on left wall,
 *              Serene Tatami Tea Room with Paper Chōchin Pendant.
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
    turkish: '#4a2c17',
    european: '#b89b74',
    american: '#57361f',
    asian: '#8a6845',
  };
  const woodMat = new THREE.MeshStandardMaterial({ color: woodColor[culture], roughness: 0.58 });
  const copperMat = new THREE.MeshStandardMaterial({ color: '#b86238', metalness: 0.82, roughness: 0.28 });
  const ironMat = new THREE.MeshStandardMaterial({ color: '#1e2024', metalness: 0.7, roughness: 0.38 });

  // =========================================================================
  // 1. RIGHT WALL (x = +6.8) WITH DOORWAY INTO CULTURE-SPECIFIC ADJOINING ROOM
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

  // ---- ADJOINING ROOM TAILORED TO EACH CULTURE ----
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

  const pendantMat = new THREE.MeshStandardMaterial({
    color: culture === 'asian' ? '#fff0d2' : '#fff4da',
    emissive: culture === 'turkish' ? '#ffb862' : '#ffd280',
    emissiveIntensity: 1.45,
    roughness: 0.35,
  });
  lightTargets.emissives.push({ mat: pendantMat, baseIntensity: 1.45 });
  const pendantCord = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 2.8, 6), brassMat);
  pendantCord.position.set(rightX + 2.45, 5.9, 1.5);

  if (culture === 'turkish') {
    // Round Turkish New Year Feast Table with burgundy tablecloth & hammered brass platter
    const roundTop = new THREE.Mesh(
      new THREE.CylinderGeometry(0.95, 1.05, 0.78, 28),
      new THREE.MeshStandardMaterial({ color: '#7a1c28', roughness: 0.86 }),
    );
    roundTop.position.set(rightX + 2.45, 0.39, 1.5);
    const tray = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.34, 0.025, 22), brassMat);
    tray.position.set(rightX + 2.45, 0.8, 1.5);
    const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.26, 16, 14), pendantMat);
    lantern.scale.set(1, 1.25, 1);
    lantern.position.set(rightX + 2.45, 4.45, 1.5);
    nextRoom.add(roundTop, tray, lantern);
  } else if (culture === 'asian') {
    // Low Japanese Chashitsu Tea Room Table + Glowing Paper Chōchin Lantern
    const lowTable = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.06, 1.8), woodMat);
    lowTable.position.set(rightX + 2.45, 0.36, 1.5);
    const paperLantern = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.34, 10, 16), pendantMat);
    paperLantern.position.set(rightX + 2.45, 4.4, 1.5);
    nextRoom.add(lowTable, paperLantern);
  } else {
    // European White-Linen Dining Table vs American Heavy Farmhouse Timber Table
    const tableColor = culture === 'european' ? '#f4efe6' : woodColor.american;
    const diningTop = new THREE.Mesh(
      new THREE.BoxGeometry(1.4, culture === 'european' ? 0.42 : 0.1, 2.3),
      new THREE.MeshStandardMaterial({ color: tableColor, roughness: 0.78 }),
    );
    diningTop.position.set(rightX + 2.45, culture === 'european' ? 0.68 : 0.86, 1.5);
    for (const [lx, lz] of [[-0.55, -0.95], [0.55, -0.95], [-0.55, 0.95], [0.55, 0.95]]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.028, 0.86, 8), woodMat);
      leg.position.set(rightX + 2.45 + lx, 0.43, 1.5 + lz);
      nextRoom.add(leg);
    }
    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 16), pendantMat);
    globe.position.set(rightX + 2.45, 4.45, 1.5);
    nextRoom.add(diningTop, globe);
  }

  const nextRoomLight = new THREE.PointLight('#ffd89a', 3.2, 9.5, 1.6);
  nextRoomLight.position.set(rightX + 2.45, 4.1, 1.5);
  lightTargets.lights.push({ light: nextRoomLight, baseIntensity: 3.2 });
  nextRoom.add(pendantCord, nextRoomLight);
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
  // 3. BACK-RIGHT CORNER SIGNATURE FURNITURE (x = 5.25, z = -2.92)
  //    NO generic bookshelf! Every culture gets its own iconic focal piece!
  // =========================================================================
  const cornerGroup = new THREE.Group();
  cornerGroup.position.set(5.25, 0, backZ + 0.28);

  if (culture === 'turkish') {
    // ---- TURKISH WALNUT GÜMÜŞLÜK (SILVER & IZNIK PORCELAIN DISPLAY CABINET) ----
    const lowerCredenza = new THREE.Mesh(new THREE.BoxGeometry(1.62, 1.05, 0.52), woodMat);
    lowerCredenza.position.set(0, 0.525, 0);
    lowerCredenza.castShadow = true;
    const upperBack = new THREE.Mesh(
      new THREE.BoxGeometry(1.52, 2.9, 0.06),
      new THREE.MeshStandardMaterial({ color: '#6b1c26', roughness: 0.9 }), // deep velvet backing
    );
    upperBack.position.set(0, 2.5, -0.2);
    const sideL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.95, 0.44), woodMat);
    sideL.position.set(-0.76, 2.5, 0);
    const sideR = sideL.clone();
    sideR.position.x = 0.76;
    const crown = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.16, 0.54), woodMat);
    crown.position.set(0, 4.02, 0.02);
    cornerGroup.add(lowerCredenza, upperBack, sideL, sideR, crown);

    // Brass handles on lower walnut doors
    for (const hx of [-0.14, 0.14]) {
      const pull = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 10), brassMat);
      pull.position.set(hx, 0.72, 0.27);
      cornerGroup.add(pull);
    }

    // 3 Glass Display Shelves holding Copper Ewers, Turquoise Iznik Plates & Brass Tea Trays!
    const iznikMat = new THREE.MeshPhysicalMaterial({ color: '#17838e', roughness: 0.14, clearcoat: 0.9 });
    const crystalMat = new THREE.MeshPhysicalMaterial({ color: '#eef6ff', roughness: 0.1, clearcoat: 1 });
    for (let s = 0; s < 3; s++) {
      const sy = 1.68 + s * 0.74;
      const shelf = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.04, 0.4), woodMat);
      shelf.position.set(0, sy, 0);
      cornerGroup.add(shelf);

      // Displayed Iznik ceramic plate standing upright in back
      const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.16, 0.025, 22), iznikMat);
      plate.rotation.x = Math.PI / 2 - 0.15;
      plate.position.set(s === 1 ? -0.35 : 0.35, sy + 0.22, -0.06);
      // Hammered copper ewer / brass pitcher
      const pitcher = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.11, 0.34, 14), s % 2 === 0 ? copperMat : brassMat);
      pitcher.position.set(s === 1 ? 0.32 : -0.32, sy + 0.19, 0.04);
      // Crystal sugar bowl
      const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.085, 14, 12), crystalMat);
      bowl.position.set(0, sy + 0.1, 0.06);
      cornerGroup.add(plate, pitcher, bowl);
    }
  } else if (culture === 'european') {
    // ---- EUROPEAN PARISIAN WHITE-LACQUER ARCHED LIBRARY BOOKSHELF (Exclusive to Europe!) ----
    const shelfBack = new THREE.Mesh(new THREE.BoxGeometry(1.65, 4.2, 0.06), trimMat);
    shelfBack.position.set(0, 2.1, -0.22);
    const sideL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 4.2, 0.48), trimMat);
    sideL.position.set(-0.8, 2.1, 0);
    const sideR = sideL.clone();
    sideR.position.x = 0.8;
    const archTop = new THREE.Mesh(new THREE.TorusGeometry(0.78, 0.06, 10, 24, Math.PI), trimMat);
    archTop.position.set(0, 3.85, 0.22);
    cornerGroup.add(shelfBack, sideL, sideR, archTop);

    const bookColors = ['#7c1c28', '#1d4b35', '#223854', '#b5883b', '#523426', '#dfd5c3'];
    for (let s = 0; s < 6; s++) {
      const sy = 0.22 + s * 0.68;
      const plank = new THREE.Mesh(new THREE.BoxGeometry(1.64, 0.06, 0.48), trimMat);
      plank.position.set(0, sy, 0);
      cornerGroup.add(plank);
      if (s >= 1 && s <= 4) {
        let bx = -0.66;
        for (let b = 0; b < 9 && bx < 0.62; b++) {
          const bw = 0.08 + ((b + s) % 3) * 0.024;
          const bh = 0.34 + ((b * 3 + s) % 4) * 0.042;
          const book = new THREE.Mesh(
            new THREE.BoxGeometry(bw, bh, 0.3),
            new THREE.MeshStandardMaterial({ color: bookColors[(b + s * 2) % bookColors.length], roughness: 0.75 }),
          );
          book.position.set(bx + bw / 2, sy + 0.03 + bh / 2, 0.02);
          cornerGroup.add(book);
          bx += bw + 0.018;
        }
      }
    }
    const shelfCrown = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.14, 0.56), trimMat);
    shelfCrown.position.set(0, 4.22, 0.02);
    cornerGroup.add(shelfCrown);
  } else if (culture === 'american') {
    // ---- AMERICAN RUSTIC HOT COCOA & COOKIE BAR + STACKED FIREWOOD RACK! ----
    const counter = new THREE.Mesh(new THREE.BoxGeometry(1.72, 1.02, 0.62), woodMat);
    counter.position.set(0, 0.51, 0.06);
    counter.castShadow = true;
    const butcherTop = new THREE.Mesh(
      new THREE.BoxGeometry(1.8, 0.08, 0.68),
      new THREE.MeshStandardMaterial({ color: '#7a4f2d', roughness: 0.55 }),
    );
    butcherTop.position.set(0, 1.05, 0.06);
    // Tartan plaid table runner draped over counter
    const runner = new THREE.Mesh(
      new THREE.BoxGeometry(0.56, 0.015, 0.72),
      new THREE.MeshStandardMaterial({ color: '#9c1e2a', roughness: 0.88 }),
    );
    runner.position.set(0, 1.095, 0.06);
    cornerGroup.add(counter, butcherTop, runner);

    // Hot Cocoa Dispenser, Candy Cane Jar, Holiday Mugs & Floating Upper Timber Shelves
    const jarGlass = new THREE.MeshPhysicalMaterial({ color: '#f2f7ff', transparent: true, opacity: 0.45, roughness: 0.08 });
    const dispenser = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.38, 16), jarGlass);
    dispenser.position.set(-0.48, 1.29, 0.08);
    const cocoaFill = new THREE.Mesh(
      new THREE.CylinderGeometry(0.125, 0.125, 0.26, 14),
      new THREE.MeshStandardMaterial({ color: '#452212', roughness: 0.25 }),
    );
    cocoaFill.position.set(-0.48, 1.24, 0.08);
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.145, 0.04, 16), copperMat);
    lid.position.set(-0.48, 1.5, 0.08);
    cornerGroup.add(dispenser, cocoaFill, lid);

    // 4 Festive Red/Green/Cream Mugs on counter & floating shelves
    const mugColors = ['#a81e2c', '#1d5438', '#f4efe6', '#a81e2c'];
    mugColors.forEach((col, i) => {
      const mug = new THREE.Mesh(
        new THREE.CylinderGeometry(0.055, 0.048, 0.11, 12),
        new THREE.MeshStandardMaterial({ color: col, roughness: 0.28 }),
      );
      mug.position.set(-0.1 + i * 0.22, 1.15, 0.14);
      cornerGroup.add(mug);
    });

    for (const sy of [1.95, 2.65]) {
      const plank = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.07, 0.32), woodMat);
      plank.position.set(0, sy, -0.08);
      cornerGroup.add(plank);
      for (let j = 0; j < 3; j++) {
        const canister = new THREE.Mesh(
          new THREE.CylinderGeometry(0.085, 0.085, 0.24, 14),
          new THREE.MeshStandardMaterial({ color: j === 1 ? '#a81e2c' : '#ede4d5', roughness: 0.35 }),
        );
        canister.position.set(-0.46 + j * 0.46, sy + 0.155, -0.06);
        cornerGroup.add(canister);
      }
    }

    // Stacked Birch Firewood Rack beside the cocoa bar!
    const rack = new THREE.Group();
    rack.position.set(-1.12, 0, 0.18);
    for (const rx of [-0.22, 0.22]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.85, 0.36), ironMat);
      post.position.set(rx, 0.425, 0);
      rack.add(post);
    }
    const logMat = new THREE.MeshStandardMaterial({ color: '#6b472b', roughness: 0.92 });
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 3; col++) {
        const log = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.068, 0.42, 8), logMat);
        log.rotation.x = Math.PI / 2;
        log.position.set(-0.12 + col * 0.12, 0.12 + row * 0.14, 0);
        rack.add(log);
      }
    }
    cornerGroup.add(rack);
  } else {
    // ---- ASIAN KYOTO CHIGAIDANA ASYMMETRICAL SHELVING, MINIATURE BONSAI & RED LACQUER JŪBAKO! ----
    const postL = new THREE.Mesh(new THREE.BoxGeometry(0.07, 3.6, 0.42), woodMat);
    postL.position.set(-0.82, 1.8, 0);
    const postR = postL.clone();
    postR.position.x = 0.82;
    const basePlinth = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.36, 0.52), woodMat);
    basePlinth.position.set(0, 0.18, 0.04);
    // Iconic staggered asymmetrical Chigaidana shelves
    const s1 = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.045, 0.38), woodMat);
    s1.position.set(-0.34, 1.25, 0);
    const s2 = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.045, 0.38), woodMat);
    s2.position.set(0.34, 1.85, 0);
    const s3 = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.045, 0.38), woodMat);
    s3.position.set(-0.28, 2.55, 0);
    const strut = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.62, 0.04), woodMat);
    strut.position.set(0.08, 1.55, 0);
    cornerGroup.add(postL, postR, basePlinth, s1, s2, s3, strut);

    // Sculpted Miniature Pine Bonsai Tree in Glazed Ceramic Pot on shelf 1!
    const pot = new THREE.Mesh(
      new THREE.BoxGeometry(0.34, 0.11, 0.24),
      new THREE.MeshStandardMaterial({ color: '#273847', roughness: 0.35 }),
    );
    pot.position.set(-0.36, 1.33, 0.02);
    const bTrunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.024, 0.042, 0.36, 8),
      new THREE.MeshStandardMaterial({ color: '#472f1d', roughness: 0.9 }),
    );
    bTrunk.position.set(-0.38, 1.54, 0.02);
    bTrunk.rotation.z = -0.32;
    const bonsaiMat = new THREE.MeshStandardMaterial({ color: '#244d31', roughness: 0.86 });
    for (const [bx, by, br] of [[-0.24, 1.72, 0.16], [-0.46, 1.66, 0.13], [-0.32, 1.84, 0.12]]) {
      const pad = new THREE.Mesh(new THREE.SphereGeometry(br, 10, 8), bonsaiMat);
      pad.scale.set(1.35, 0.55, 1.1);
      pad.position.set(bx, by, 0.02);
      cornerGroup.add(pad);
    }
    cornerGroup.add(pot, bTrunk);

    // Traditional Vermilion Red Lacquer New Year Bento Box (Osechi Jūbako) on shelf 2!
    const lacquerMat = new THREE.MeshPhysicalMaterial({ color: '#a81c1c', roughness: 0.14, clearcoat: 1 });
    const jubako = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.26, 0.28), lacquerMat);
    jubako.position.set(0.36, 2.0, 0.02);
    const goldBand = new THREE.Mesh(new THREE.BoxGeometry(0.29, 0.025, 0.29), brassMat);
    goldBand.position.set(0.36, 2.02, 0.02);
    // Ceramic matcha tea jar on shelf 3
    const teaJar = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 14, 14),
      new THREE.MeshStandardMaterial({ color: '#d8ceb8', roughness: 0.4 }),
    );
    teaJar.position.set(-0.28, 2.71, 0);
    cornerGroup.add(jubako, goldBand, teaJar);
  }
  group.add(cornerGroup);

  // =========================================================================
  // 4. CULTURAL SEATING & FLOOR LAMP (x = 5.05, z = -0.55)
  // =========================================================================
  if (culture === 'turkish') {
    const sedir = new THREE.Group();
    sedir.position.set(5.15, 0, -0.52);
    sedir.rotation.y = -Math.PI * 0.65;
    const velvetMat = new THREE.MeshStandardMaterial({ color: '#7a1c28', roughness: 0.84 });

    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.28, 0.96), woodMat);
    frame.position.y = 0.22;
    frame.castShadow = true;
    const cushion = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.2, 0.88), velvetMat);
    cushion.position.y = 0.44;
    const backWood = new THREE.Mesh(new THREE.BoxGeometry(1.64, 0.72, 0.1), woodMat);
    backWood.position.set(0, 0.7, -0.44);
    const armL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.56, 0.94), woodMat);
    armL.position.set(-0.78, 0.54, 0);
    const armR = armL.clone();
    armR.position.x = 0.78;
    sedir.add(frame, cushion, backWood, armL, armR, createContactShadowMesh(1.02, 0.78, 0.54));

    ['#186d78', '#c79a42', '#8f2030'].forEach((col, i) => {
      const p = new THREE.Mesh(
        new THREE.BoxGeometry(0.44, 0.38, 0.16),
        new THREE.MeshStandardMaterial({ color: col, roughness: 0.88 }),
      );
      p.position.set(-0.46 + i * 0.46, 0.72, -0.26);
      p.rotation.set(-0.18, (i - 1) * 0.14, (i - 1) * 0.05);
      sedir.add(p);
    });
    const bolster = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.11, 0.68, 14),
      new THREE.MeshStandardMaterial({ color: '#c89b44', roughness: 0.82 }),
    );
    bolster.rotation.x = Math.PI / 2;
    bolster.position.set(0.62, 0.64, 0.02);
    sedir.add(bolster);
    group.add(sedir);

    const mosaicLamp = buildOttomanMosaicLamp(brassMat, lightTargets);
    mosaicLamp.position.set(5.95, 0, -1.48);
    group.add(mosaicLamp);
  } else if (culture === 'asian') {
    // ---- JAPANESE HEATED KOTATSU WINTER TABLE + QUILTED FUTON + 2 ZABUTON FLOOR CUSHIONS! ----
    const kotatsu = new THREE.Group();
    kotatsu.position.set(4.95, 0, -0.52);

    const futon = new THREE.Mesh(
      new THREE.CylinderGeometry(0.74, 1.02, 0.42, 4),
      new THREE.MeshStandardMaterial({ color: '#8f242c', roughness: 0.9 }),
    );
    futon.rotation.y = Math.PI / 4;
    futon.position.y = 0.21;
    const tableTop = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.055, 1.16), woodMat);
    tableTop.position.y = 0.45;
    tableTop.castShadow = true;
    kotatsu.add(futon, tableTop, createContactShadowMesh(1.1, 1.1, 0.5));

    // Tangerine bowl & matcha cups resting on Kotatsu!
    const kBowl = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.09, 0.06, 16),
      new THREE.MeshStandardMaterial({ color: '#24201e', roughness: 0.35 }),
    );
    kBowl.position.set(0, 0.505, 0);
    const mMat = new THREE.MeshStandardMaterial({ color: '#e87817', roughness: 0.48 });
    for (const [mx, mz] of [[-0.04, 0.02], [0.05, -0.02], [0.01, 0.05]]) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 10), mMat);
      m.position.set(mx, 0.54, mz);
      kotatsu.add(m);
    }
    kotatsu.add(kBowl);

    // 2 Traditional Zabuton Floor Cushions beside Kotatsu
    const zabutonMat = new THREE.MeshStandardMaterial({ color: '#4c6352', roughness: 0.9 });
    for (const [zx, zz] of [[-0.92, 0.12], [0.05, 0.92]]) {
      const zCush = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.09, 0.56), zabutonMat);
      zCush.position.set(zx, 0.045, zz);
      kotatsu.add(zCush);
    }
    group.add(kotatsu);
  } else {
    // European Cream Bouclé Bergère vs American Cognac Leather Lodge Chair with Plaid Blanket!
    const chair = new THREE.Group();
    chair.position.set(5.05, 0, -0.55);
    chair.rotation.y = -Math.PI * 0.68;

    const chairMat = new THREE.MeshStandardMaterial({
      color: culture === 'european' ? '#efe9de' : '#6b3a22',
      roughness: culture === 'european' ? 0.88 : 0.48,
    });
    const seat = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.28, 0.96), chairMat);
    seat.position.y = 0.44;
    seat.castShadow = true;
    const backrest = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.96, 0.24), chairMat);
    backrest.position.set(0, 0.96, -0.36);
    backrest.rotation.x = -0.1;
    const armL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.42, 0.92), chairMat);
    armL.position.set(-0.48, 0.64, 0);
    const armR = armL.clone();
    armR.position.x = 0.48;

    for (const [lx, lz] of [[-0.42, -0.36], [0.42, -0.36], [-0.42, 0.36], [0.42, 0.36]]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.022, 0.32, 8), woodMat);
      leg.position.set(lx, 0.16, lz);
      chair.add(leg);
    }

    if (culture === 'american') {
      // Draped festive red plaid throw blanket over armrest!
      const throwBlanket = new THREE.Mesh(
        new THREE.BoxGeometry(0.24, 0.48, 0.62),
        new THREE.MeshStandardMaterial({ color: '#9c1e2a', roughness: 0.92 }),
      );
      throwBlanket.position.set(0.51, 0.64, 0.08);
      chair.add(throwBlanket);
    }

    const pillow = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.42, 0.14),
      new THREE.MeshStandardMaterial({
        color: culture === 'european' ? '#495f53' : '#1d5438',
        roughness: 0.9,
      }),
    );
    pillow.position.set(0.08, 0.78, -0.18);
    pillow.rotation.set(-0.22, -0.15, 0.08);
    chair.add(seat, backrest, armL, armR, pillow, createContactShadowMesh(0.78, 0.78, 0.52));
    group.add(chair);

    const lamp = new THREE.Group();
    lamp.position.set(5.9, 0, -1.4);
    const lampMetal = culture === 'american' ? copperMat : brassMat;
    const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.04, 20), lampMetal);
    lampBase.position.y = 0.02;
    const lampStem = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 2.05, 10), lampMetal);
    lampStem.position.y = 1.04;
    const lampShadeMat = new THREE.MeshStandardMaterial({
      color: '#fbf2df',
      emissive: '#ffcf80',
      emissiveIntensity: 0.95,
      side: THREE.DoubleSide,
      roughness: 0.7,
    });
    lightTargets.emissives.push({ mat: lampShadeMat, baseIntensity: 0.95 });
    const lampShade = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.3, 0.36, 20, 1, true), lampShadeMat);
    lampShade.position.y = 2.02;
    const floorLight = new THREE.PointLight('#ffdca0', 1.15, 5.5, 1.8);
    floorLight.position.y = 1.95;
    lightTargets.lights.push({ light: floorLight, baseIntensity: 1.15 });
    lamp.add(lampBase, lampStem, lampShade, floorLight);
    group.add(lamp);
  }

  // =========================================================================
  // 5. LEFT FRONT WALL FEATURE (x = -3.2, z = 4.65) — 100% UNIQUE PER CULTURE!
  // =========================================================================
  const leftFeature = new THREE.Group();
  leftFeature.position.set(leftX + 0.38, 0, 4.65);

  if (culture === 'european') {
    // ---- PARISIAN / VIENNESE GLOSSY BLACK UPRIGHT SALON PIANO & STOOL! ----
    const pianoBlack = new THREE.MeshPhysicalMaterial({ color: '#141417', roughness: 0.1, clearcoat: 1 });
    const pBody = new THREE.Mesh(new THREE.BoxGeometry(0.62, 1.32, 1.68), pianoBlack);
    pBody.position.y = 0.66;
    const keybed = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 1.56), pianoBlack);
    keybed.position.set(0.36, 0.74, 0);
    const whiteKeys = new THREE.Mesh(
      new THREE.BoxGeometry(0.2, 0.035, 1.44),
      new THREE.MeshStandardMaterial({ color: '#faf6ee', roughness: 0.25 }),
    );
    whiteKeys.position.set(0.39, 0.82, 0);
    const blackKeys = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.045, 1.38), pianoBlack);
    blackKeys.position.set(0.34, 0.84, 0);
    const sheetMusic = new THREE.Mesh(
      new THREE.BoxGeometry(0.02, 0.26, 0.42),
      new THREE.MeshStandardMaterial({ color: '#f7f1e3', roughness: 0.8 }),
    );
    sheetMusic.position.set(0.32, 1.06, 0);
    sheetMusic.rotation.z = 0.18;
    // Piano Bench
    const bench = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.48, 0.76), pianoBlack);
    bench.position.set(0.88, 0.24, 0);
    leftFeature.add(pBody, keybed, whiteKeys, blackKeys, sheetMusic, bench, createContactShadowMesh(0.75, 1.1, 0.5));
  } else if (culture === 'turkish') {
    // ---- OTTOMAN BRASS-INLAID WALNUT ÇEYİZ CHEST + TURQUOISE LAMP + BOSPHORUS ARTWORK ----
    const chest = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.62, 1.36), woodMat);
    chest.position.y = 0.37;
    const lid = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.08, 1.4), woodMat);
    lid.position.y = 0.72;
    const lockPlate = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.16, 0.16), brassMat);
    lockPlate.position.set(0.3, 0.58, 0);
    const laceCloth = new THREE.Mesh(
      new THREE.BoxGeometry(0.52, 0.014, 0.88),
      new THREE.MeshStandardMaterial({ color: '#faf4e8', roughness: 0.9 }),
    );
    laceCloth.position.y = 0.768;
    const tray = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.22, 0.02, 20), copperMat);
    tray.position.set(0, 0.785, 0.22);
    const tLampBase = new THREE.Mesh(
      new THREE.SphereGeometry(0.13, 14, 14),
      new THREE.MeshStandardMaterial({ color: '#17838e', roughness: 0.22 }),
    );
    tLampBase.position.set(0, 0.9, -0.38);
    const tShadeMat = new THREE.MeshStandardMaterial({
      color: '#fff4de',
      emissive: '#ffd38a',
      emissiveIntensity: 0.95,
      side: THREE.DoubleSide,
    });
    lightTargets.emissives.push({ mat: tShadeMat, baseIntensity: 0.95 });
    const tShade = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.19, 0.24, 16, 1, true), tShadeMat);
    tShade.position.set(0, 1.12, -0.38);
    leftFeature.add(chest, lid, lockPlate, laceCloth, tray, tLampBase, tShade, createContactShadowMesh(0.55, 0.95, 0.48));
  } else if (culture === 'american') {
    // ---- RETRO AMERICAN VINYL RECORD TURNTABLE CONSOLE + CRATE OF LP RECORDS! ----
    const cabinet = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.52, 1.56), woodMat);
    cabinet.position.y = 0.68;
    for (const [lx, lz] of [[-0.22, -0.68], [0.22, -0.68], [-0.22, 0.68], [0.22, 0.68]]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.015, 0.44, 8), woodMat);
      leg.position.set(lx, 0.22, lz);
      leftFeature.add(leg);
    }
    const turntable = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 0.48), ironMat);
    turntable.position.set(0, 0.98, -0.32);
    const vinyl = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.16, 0.014, 24),
      new THREE.MeshStandardMaterial({ color: '#111114', roughness: 0.2 }),
    );
    vinyl.position.set(0, 1.028, -0.32);
    const label = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.055, 0.018, 16),
      new THREE.MeshStandardMaterial({ color: '#b82534', roughness: 0.5 }),
    );
    label.position.set(0, 1.03, -0.32);
    // Wooden crate filled with colorful LP album sleeves!
    const crate = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.3, 0.42), woodMat);
    crate.position.set(0, 1.09, 0.36);
    for (let r = 0; r < 6; r++) {
      const lp = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, 0.34, 0.018),
        new THREE.MeshStandardMaterial({ color: r % 2 === 0 ? '#a81e2c' : '#1d5438', roughness: 0.7 }),
      );
      lp.position.set(0, 1.14, 0.22 + r * 0.05);
      leftFeature.add(lp);
    }
    leftFeature.add(cabinet, turntable, vinyl, label, crate, createContactShadowMesh(0.55, 1.0, 0.45));
  } else {
    // ---- ASIAN 4-PANEL GOLD-LEAF BYŌBU FOLDING SCREEN + CERAMIC FLOOR VASE! ----
    const goldLeaf = new THREE.MeshStandardMaterial({
      color: '#dec27a',
      metalness: 0.45,
      roughness: 0.42,
    });
    for (let p = 0; p < 4; p++) {
      const panel = new THREE.Group();
      panel.position.set(p % 2 === 0 ? -0.08 : 0.08, 1.15, -0.96 + p * 0.62);
      panel.rotation.y = p % 2 === 0 ? 0.22 : -0.22;
      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.04, 2.25, 0.62), woodMat);
      const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.046, 2.1, 0.54), goldLeaf);
      panel.add(frame, leaf);
      leftFeature.add(panel);
    }
    // Tall dark stoneware floor vase with winter branch
    const floorVase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.12, 0.16, 0.64, 18),
      new THREE.MeshStandardMaterial({ color: '#2b2826', roughness: 0.38 }),
    );
    floorVase.position.set(0.32, 0.32, 0.55);
    const twig = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.02, 1.15, 6), woodMat);
    twig.position.set(0.32, 0.92, 0.55);
    twig.rotation.z = -0.18;
    leftFeature.add(floorVase, twig);
  }

  group.add(leftFeature);

  return group;
}
