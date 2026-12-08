import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { DIM, PALETTE, clamp, lerp, mulberry32, smoothstep, springSettle } from "./constants.js";

/**
 * Create a real curved closed rectangular stirrup (sengkang) with authentic 135° inward hooks
 * using TubeGeometry along a CatmullRomCurve3.
 */
function createStirrup135Geometry(size = 0.125, barR = 0.0075) {
  const h = size * 0.5;
  const pts = [
    // First 135° inward hook tail anchored inside the concrete core
    new THREE.Vector3(h - 0.042, 0.004, h - 0.042),
    new THREE.Vector3(h - 0.012, 0.002, h - 0.010),
    // Outer closed loop around 4 longitudinal bars
    new THREE.Vector3(h, 0.001, h),
    new THREE.Vector3(-h, 0.0, h),
    new THREE.Vector3(-h, 0.0, -h),
    new THREE.Vector3(h, 0.0, -h),
    new THREE.Vector3(h, -0.002, h),
    // Second 135° inward hook tail
    new THREE.Vector3(h - 0.010, -0.003, h - 0.014),
    new THREE.Vector3(h - 0.044, -0.005, h - 0.036),
  ];
  const curve = new THREE.CatmullRomCurve3(pts, false, "catmullrom", 0.14);
  return new THREE.TubeGeometry(curve, 36, barR, 8, false);
}

/**
 * Hero Subject Asset: Earthquake-Resistant Ductile House (Rumah Tahan Gempa Standar SNI).
 * Supports:
 * - Progressive step-by-step vertical assembly (S3->S7): gravel -> footings -> sloof -> rebar ->
 *   dense end stirrups -> concrete columns -> ring balk -> anchored brick courses -> steel roof truss.
 * - 90° Architectural Corner Cutaway exposing front-right column & beam-column joint rebar cage.
 * - Swappable heavy clay roof vs lightweight galvanized steel truss (S7).
 * - Cohesive Box-Behavior shear sway (S-curve column drift) + real-time stress tinting
 *   (cobalt blue steel tension + vermilion confined concrete compression).
 * - Inertial proof interior props: brass plumb-bob + ceramic water bowl.
 */
export function createSeismicHouse(mats) {
  const root = new THREE.Group();
  root.name = "houseSeismic";

  const W = DIM.HOUSE_W;       // 2.56
  const D = DIM.HOUSE_D;       // 2.24
  const CW = DIM.COL_W;        // 0.18
  const CH = DIM.COL_H;        // 2.12
  const SH = DIM.SLOOF_H;      // 0.20
  const RBH = DIM.RING_BALK_H; // 0.18
  const hx = W * 0.5 - CW * 0.5; // 1.19
  const hz = D * 0.5 - CW * 0.5; // 1.03

  // 6 structural column positions: 4 corners + 2 mid-span side columns
  const colPositions = [
    [-hx, hz],  // 0: front-left
    [hx, hz],   // 1: front-right (HERO CUTAWAY CORNER!)
    [-hx, -hz], // 2: back-left
    [hx, -hz],  // 3: back-right
    [-hx, 0],   // 4: mid-left
    [hx, 0],    // 5: mid-right
  ];

  // =========================================================================
  // LAYER 1: Gravel Sub-Base & Footplates / Stone Footings (clearly visible atop trench in S3!)
  // =========================================================================
  const gravelGroup = new THREE.Group();
  root.add(gravelGroup);

  // Compacted sand & gravel bedding pad resting visibly inside excavation zone
  const gravelPad = new THREE.Mesh(
    new RoundedBoxGeometry(W + 0.34, 0.065, D + 0.34, 2, 0.012),
    mats.gravel
  );
  gravelPad.position.y = 0.028;
  gravelPad.receiveShadow = true;
  gravelGroup.add(gravelPad);

  const footingGroup = new THREE.Group();
  root.add(footingGroup);

  // 6 Reinforced concrete footplates (pondasi tapak) & perimeter stone foundation strips
  const footPlateGeo = new RoundedBoxGeometry(0.48, 0.11, 0.48, 2, 0.015);
  const pedestalGeo = new RoundedBoxGeometry(0.26, 0.14, 0.26, 2, 0.012);
  for (const [cx, cz] of colPositions) {
    const pad = new THREE.Mesh(footPlateGeo, mats.stoneFooting);
    pad.position.set(cx, 0.055, cz);
    pad.castShadow = true;
    pad.receiveShadow = true;
    footingGroup.add(pad);

    const ped = new THREE.Mesh(pedestalGeo, mats.concreteDark);
    ped.position.set(cx, 0.125, cz);
    ped.castShadow = true;
    ped.receiveShadow = true;
    footingGroup.add(ped);
  }

  // Stone perimeter foundation strips linking pads directly beneath sloof
  const stoneRunX = new THREE.Mesh(new RoundedBoxGeometry(W + 0.08, 0.10, 0.30, 2, 0.016), mats.stoneFooting);
  for (const sz of [-hz, hz]) {
    const s = stoneRunX.clone();
    s.position.set(0, 0.052, sz);
    s.castShadow = true;
    s.receiveShadow = true;
    footingGroup.add(s);
  }
  const stoneRunZ = new THREE.Mesh(new RoundedBoxGeometry(0.30, 0.10, D - 0.24, 2, 0.016), mats.stoneFooting);
  for (const sx of [-hx, hx]) {
    const s = stoneRunZ.clone();
    s.position.set(sx, 0.052, 0);
    s.castShadow = true;
    s.receiveShadow = true;
    footingGroup.add(s);
  }

  // =========================================================================
  // LAYER 2: Continuous Tied Sloof (Rebar Cage + Concrete Beam + Floor Slab)
  // =========================================================================
  const sloofRebarGroup = new THREE.Group();
  root.add(sloofRebarGroup);

  const barR = 0.010;
  // Horizontal longitudinal rebar along front, back, left, right sloof runs
  const hBarXGeo = new THREE.CylinderGeometry(barR, barR, W - 0.08, 10);
  hBarXGeo.rotateZ(Math.PI / 2);
  const hBarZGeo = new THREE.CylinderGeometry(barR, barR, D - 0.08, 10);
  hBarZGeo.rotateX(Math.PI / 2);

  for (const sz of [-hz, hz]) {
    for (const dy of [0.05, 0.15]) {
      for (const dz of [-0.045, 0.045]) {
        const b = new THREE.Mesh(hBarXGeo, mats.rebar);
        b.position.set(0, dy, sz + dz);
        sloofRebarGroup.add(b);
      }
    }
  }
  for (const sx of [-hx, hx]) {
    for (const dy of [0.05, 0.15]) {
      for (const dx of [-0.045, 0.045]) {
        const b = new THREE.Mesh(hBarZGeo, mats.rebar);
        b.position.set(sx + dx, dy, 0);
        sloofRebarGroup.add(b);
      }
    }
  }

  const sloofConcreteGroup = new THREE.Group();
  root.add(sloofConcreteGroup);

  // Split front & right sloof beams so front-right hero corner can peel open cleanly
  const sloofFrontFull = new THREE.Mesh(new RoundedBoxGeometry(W, SH, CW, 3, 0.014), mats.concrete);
  sloofFrontFull.position.set(0, SH * 0.5, hz);
  sloofFrontFull.castShadow = true;
  sloofFrontFull.receiveShadow = true;
  sloofConcreteGroup.add(sloofFrontFull);

  const sloofBack = new THREE.Mesh(new RoundedBoxGeometry(W, SH, CW, 3, 0.014), mats.concrete);
  sloofBack.position.set(0, SH * 0.5, -hz);
  sloofBack.castShadow = true;
  sloofBack.receiveShadow = true;
  sloofConcreteGroup.add(sloofBack);

  const sloofLeft = new THREE.Mesh(new RoundedBoxGeometry(CW, SH, D - CW * 2 + 0.02, 3, 0.014), mats.concrete);
  sloofLeft.position.set(-hx, SH * 0.5, 0);
  sloofLeft.castShadow = true;
  sloofLeft.receiveShadow = true;
  sloofConcreteGroup.add(sloofLeft);

  const sloofRight = new THREE.Mesh(new RoundedBoxGeometry(CW, SH, D - CW * 2 + 0.02, 3, 0.014), mats.concrete);
  sloofRight.position.set(hx, SH * 0.5, 0);
  sloofRight.castShadow = true;
  sloofRight.receiveShadow = true;
  sloofConcreteGroup.add(sloofRight);

  // Interior floor slab & warm oak wood floor
  const floorSlab = new THREE.Mesh(
    new RoundedBoxGeometry(W - CW * 1.6, 0.12, D - CW * 1.6, 2, 0.01),
    mats.concreteDark
  );
  floorSlab.position.y = 0.11;
  floorSlab.receiveShadow = true;
  sloofConcreteGroup.add(floorSlab);

  const woodFloor = new THREE.Mesh(
    new THREE.BoxGeometry(W - CW * 1.9, 0.022, D - CW * 1.9),
    mats.woodFloor
  );
  woodFloor.position.y = 0.184;
  woodFloor.receiveShadow = true;
  sloofConcreteGroup.add(woodFloor);

  // =========================================================================
  // LAYER 3: Ductile Superstructure Frame (Columns, Rebar, Dense Stirrups, Ring Balk)
  // Built in a sway container whose columns tilt cohesively while upper deck translates!
  // =========================================================================
  const frameGroup = new THREE.Group();
  frameGroup.position.y = SH; // sits cleanly on top of sloof (y = 0.20)
  root.add(frameGroup);

  const colAssemblies = [];
  const stirrupGeo = createStirrup135Geometry(0.122, 0.0072);
  // Terminate cleanly inside Ring Balk top (zero stray stubs poking above roof beam!)
  const vBarGeo = new THREE.CylinderGeometry(0.0105, 0.0105, CH + RBH - 0.04, 10);

  // Stirrup heights along column: DENSE at bottom plastic hinge (0.06..0.46),
  // WIDER at mid-height (0.64..1.48), DENSE at top plastic hinge (1.66..2.06)!
  const stirrupYs = [
    0.06, 0.135, 0.21, 0.285, 0.36, 0.435, // Bottom dense plastic hinge zone (6 rings)
    0.61, 0.79, 0.97, 1.15, 1.33, 1.51,    // Mid-height wider zone (6 rings)
    1.685, 1.76, 1.835, 1.91, 1.985, 2.06, // Top dense plastic hinge zone (6 rings)
  ];

  const rebarOffsets = [
    [-0.052, -0.052],
    [0.052, -0.052],
    [-0.052, 0.052],
    [0.052, 0.052],
  ];

  // Batch all stirrups across all 6 columns in per-column groups so they sway cleanly with columns
  colPositions.forEach(([cx, cz], colIdx) => {
    const isHeroCorner = colIdx === 1; // front-right corner
    const colPivot = new THREE.Group();
    colPivot.position.set(cx, 0, cz);
    frameGroup.add(colPivot);

    // 4 Longitudinal deformed rebar bars (uses rebarTension material!)
    const rebarCage = new THREE.Group();
    colPivot.add(rebarCage);
    for (const [ox, oz] of rebarOffsets) {
      const bar = new THREE.Mesh(vBarGeo, mats.rebarTension);
      bar.position.set(ox, (CH + RBH - 0.04) * 0.5, oz);
      bar.castShadow = true;
      rebarCage.add(bar);
    }

    // Stirrups (sengkang) with authentic 135° inward hooks
    const stirrupsGroup = new THREE.Group();
    colPivot.add(stirrupsGroup);
    const stirrupMeshes = [];
    for (let si = 0; si < stirrupYs.length; si++) {
      const isDenseZone = si < 6 || si >= 12;
      const stMat = (isHeroCorner && isDenseZone) ? mats.stirrupHero : mats.rebar;
      const st = new THREE.Mesh(stirrupGeo, stMat);
      st.position.y = stirrupYs[si];
      st.castShadow = true;
      stirrupsGroup.add(st);
      stirrupMeshes.push({ mesh: st, baseY: stirrupYs[si], isDenseZone });
    }

    // Cast concrete column cover
    // Hero front-right column splits into rear-inner half (always present) + front-outer peel cover
    const concreteGroup = new THREE.Group();
    colPivot.add(concreteGroup);
    let peelCover = null;
    if (isHeroCorner) {
      // Back-left inner core backing (stays cleanly behind rebar when cutaway opens)
      const coreBack = new THREE.Mesh(
        new RoundedBoxGeometry(CW * 0.56, CH, CW * 0.56, 2, 0.008),
        mats.concreteStrain
      );
      coreBack.position.set(-CW * 0.22, CH * 0.5, -CW * 0.22);
      coreBack.castShadow = true;
      coreBack.receiveShadow = true;
      concreteGroup.add(coreBack);

      // Full outer sleeve that retracts upward/fades cleanly during cutaway reveal
      peelCover = new THREE.Mesh(
        new RoundedBoxGeometry(CW, CH, CW, 3, 0.014),
        mats.concreteStrain
      );
      peelCover.position.y = CH * 0.5;
      peelCover.castShadow = true;
      peelCover.receiveShadow = true;
      concreteGroup.add(peelCover);
    } else {
      const fullCol = new THREE.Mesh(
        new RoundedBoxGeometry(CW, CH, CW, 3, 0.014),
        mats.concreteStrain
      );
      fullCol.position.y = CH * 0.5;
      fullCol.castShadow = true;
      fullCol.receiveShadow = true;
      concreteGroup.add(fullCol);
    }

    colAssemblies.push({
      colPivot,
      rebarCage,
      stirrupsGroup,
      stirrupMeshes,
      concreteGroup,
      peelCover,
      isHeroCorner,
    });
  });

  // =========================================================================
  // LAYER 4: Upper Rigid Diaphragm — Ring Balk + Roof Assembly (translates horizontally!)
  // =========================================================================
  const upperDeck = new THREE.Group();
  upperDeck.position.y = CH; // sits directly atop columns (world y = 2.32)
  frameGroup.add(upperDeck);

  // Ring Balk rebar cage
  const ringBalkRebar = new THREE.Group();
  upperDeck.add(ringBalkRebar);
  for (const sz of [-hz, hz]) {
    for (const dy of [0.045, 0.135]) {
      for (const dz of [-0.042, 0.042]) {
        const b = new THREE.Mesh(hBarXGeo, mats.rebarTension);
        b.position.set(0, dy, sz + dz);
        ringBalkRebar.add(b);
      }
    }
  }
  for (const sx of [-hx, hx]) {
    for (const dy of [0.045, 0.135]) {
      for (const dx of [-0.042, 0.042]) {
        const b = new THREE.Mesh(hBarZGeo, mats.rebarTension);
        b.position.set(sx + dx, dy, 0);
        ringBalkRebar.add(b);
      }
    }
  }

  // Ring Balk concrete beams (with cutaway split at front-right corner!)
  const ringBalkConcrete = new THREE.Group();
  upperDeck.add(ringBalkConcrete);

  const rbFrontMain = new THREE.Mesh(new RoundedBoxGeometry(W - 0.55, RBH, CW, 3, 0.014), mats.concreteStrain);
  rbFrontMain.position.set(-0.275, RBH * 0.5, hz);
  rbFrontMain.castShadow = true;
  rbFrontMain.receiveShadow = true;
  ringBalkConcrete.add(rbFrontMain);

  const rbFrontCutPiece = new THREE.Mesh(new RoundedBoxGeometry(0.57, RBH, CW, 3, 0.014), mats.concreteStrain);
  rbFrontCutPiece.position.set(W * 0.5 - 0.285, RBH * 0.5, hz);
  rbFrontCutPiece.castShadow = true;
  ringBalkConcrete.add(rbFrontCutPiece);

  const rbBack = new THREE.Mesh(new RoundedBoxGeometry(W, RBH, CW, 3, 0.014), mats.concreteStrain);
  rbBack.position.set(0, RBH * 0.5, -hz);
  rbBack.castShadow = true;
  rbBack.receiveShadow = true;
  ringBalkConcrete.add(rbBack);

  const rbLeft = new THREE.Mesh(new RoundedBoxGeometry(CW, RBH, D - CW * 2 + 0.02, 3, 0.014), mats.concreteStrain);
  rbLeft.position.set(-hx, RBH * 0.5, 0);
  rbLeft.castShadow = true;
  ringBalkConcrete.add(rbLeft);

  const rbRightMain = new THREE.Mesh(new RoundedBoxGeometry(CW, RBH, D - CW * 2 - 0.42, 3, 0.014), mats.concreteStrain);
  rbRightMain.position.set(hx, RBH * 0.5, -0.21);
  rbRightMain.castShadow = true;
  ringBalkConcrete.add(rbRightMain);

  const rbRightCutPiece = new THREE.Mesh(new RoundedBoxGeometry(CW, RBH, 0.44, 3, 0.014), mats.concreteStrain);
  rbRightCutPiece.position.set(hx, RBH * 0.5, hz - CW * 0.5 - 0.22);
  rbRightCutPiece.castShadow = true;
  ringBalkConcrete.add(rbRightCutPiece);

  // =========================================================================
  // LAYER 5: Anchored Terracotta Masonry Walls + Galvanized Steel Anchors (Angkur)
  // =========================================================================
  const wallsGroup = new THREE.Group();
  frameGroup.add(wallsGroup);

  const WT = 0.135;
  // Back wall & left wall: full solid brick walls neatly fitted inside column bays
  const wallBack = new THREE.Mesh(new RoundedBoxGeometry(W - CW * 2 - 0.01, CH - 0.01, WT, 2, 0.008), mats.brickWall);
  wallBack.position.set(0, CH * 0.5, -hz);
  wallBack.castShadow = true;
  wallBack.receiveShadow = true;
  wallsGroup.add(wallBack);

  const wallLeft = new THREE.Mesh(new RoundedBoxGeometry(WT, CH - 0.01, D - CW * 2 - 0.01, 2, 0.008), mats.brickWall);
  wallLeft.position.set(-hx, CH * 0.5, 0);
  wallLeft.castShadow = true;
  wallLeft.receiveShadow = true;
  wallsGroup.add(wallLeft);

  // Right rear bay wall (between back-right and mid-right columns — always visible)
  const bayDepth = hz - CW;
  const wallRightBack = new THREE.Mesh(new RoundedBoxGeometry(WT, CH - 0.01, bayDepth, 2, 0.008), mats.brickWall);
  wallRightBack.position.set(hx, CH * 0.5, -hz * 0.5);
  wallRightBack.castShadow = true;
  wallRightBack.receiveShadow = true;
  wallsGroup.add(wallRightBack);

  // Front & front-right cutaway courses built from individual instanced bricks so they stack course-by-course in S6!
  const courses = 18;
  const courseH = (CH - 0.02) / courses;
  const brickSpecs = [];
  const rng = mulberry32(7711);

  // Front wall runs from x = -hx + CW*0.5 to x = +hx - CW*0.5; doorway/window opening in left half;
  // right portion peels away when cutaway > 0!
  const frontStartX = -hx + CW * 0.5 + 0.01;
  const frontEndX = hx - CW * 0.5 - 0.01;
  const frontSpan = frontEndX - frontStartX;
  const colsFront = 9;
  const bLenF = frontSpan / colsFront;

  for (let r = 0; r < courses; r++) {
    const y = (r + 0.5) * courseH;
    const stag = (r % 2) * (bLenF * 0.25);
    for (let c = 0; c < colsFront; c++) {
      const x = frontStartX + (c + 0.5) * bLenF + (c > 0 && c < colsFront - 1 ? stag * 0.4 : 0);
      // Clean window opening on left-center (x: -0.78..-0.18, r: 6..13)
      if (x > -0.82 && x < -0.14 && r >= 6 && r <= 13) continue;
      const isCutawayZone = x > 0.22; // Front-right cutaway window
      brickSpecs.push({
        x, y, z: hz,
        sx: bLenF - 0.012, sy: courseH - 0.012, sz: WT,
        course: r,
        isCutawayZone,
        tone: (rng() - 0.5) * 0.14,
      });
    }
  }

  // Front-right side bay bricks (between mid-right and front-right columns — hides during cutaway)
  const rightStartZ = CW * 0.5 + 0.01;
  const rightEndZ = hz - CW * 0.5 - 0.01;
  const rightSpan = rightEndZ - rightStartZ;
  const colsRight = 4;
  const bLenR = rightSpan / colsRight;
  for (let r = 0; r < courses; r++) {
    const y = (r + 0.5) * courseH;
    for (let c = 0; c < colsRight; c++) {
      const z = rightStartZ + (c + 0.5) * bLenR;
      brickSpecs.push({
        x: hx, y, z,
        sx: WT, sy: courseH - 0.012, sz: bLenR - 0.012,
        course: r,
        isCutawayZone: true,
        tone: (rng() - 0.5) * 0.14,
      });
    }
  }

  const instBrickGeo = new RoundedBoxGeometry(1, 1, 1, 1, 0.06);
  const instBricks = new THREE.InstancedMesh(instBrickGeo, mats.brickSingle, brickSpecs.length);
  instBricks.castShadow = true;
  instBricks.receiveShadow = true;
  instBricks.frustumCulled = false;
  const tmpCol = new THREE.Color();
  brickSpecs.forEach((b, i) => {
    // True sRGB->linear terracotta matching brickWall PBR texture cleanly!
    tmpCol.setHex(PALETTE.terracotta);
    tmpCol.offsetHSL(b.tone * 0.14, b.tone * 0.35, b.tone * 0.48);
    instBricks.setColorAt(i, tmpCol);
  });
  instBricks.instanceColor.needsUpdate = true;
  wallsGroup.add(instBricks);

  // Thin recessed mortar core behind left solid portion of front brick courses (eliminates light slits!)
  // Kept open strictly at window cutout using two vertical + two horizontal mortar bands
  const mortarLeft = new THREE.Mesh(new THREE.BoxGeometry(0.28, CH - 0.05, WT - 0.028), mats.mortar);
  mortarLeft.position.set(-0.96, CH * 0.5, hz);
  const mortarRight = new THREE.Mesh(new THREE.BoxGeometry(0.32, CH - 0.05, WT - 0.028), mats.mortar);
  mortarRight.position.set(0.02, CH * 0.5, hz);
  const mortarBot = new THREE.Mesh(new THREE.BoxGeometry(0.72, 6 * courseH - 0.02, WT - 0.028), mats.mortar);
  mortarBot.position.set(-0.48, 3 * courseH, hz);
  const mortarTop = new THREE.Mesh(new THREE.BoxGeometry(0.72, 4 * courseH - 0.02, WT - 0.028), mats.mortar);
  mortarTop.position.set(-0.48, 16 * courseH, hz);
  const mortarGroup = new THREE.Group();
  mortarGroup.add(mortarLeft, mortarRight, mortarBot, mortarTop);
  wallsGroup.add(mortarGroup);

  // Front window frame & glass neatly seated inside window opening
  const winGroup = new THREE.Group();
  winGroup.position.set(-0.48, 10 * courseH, hz);
  const winFrameTop = new THREE.Mesh(new RoundedBoxGeometry(0.74, 0.055, WT + 0.03, 2, 0.008), mats.windowFrame);
  winFrameTop.position.y = 4 * courseH + 0.02;
  const winFrameBot = winFrameTop.clone();
  winFrameBot.position.y = -4 * courseH - 0.02;
  const winFrameL = new THREE.Mesh(new RoundedBoxGeometry(0.055, 8 * courseH + 0.05, WT + 0.03, 2, 0.008), mats.windowFrame);
  winFrameL.position.x = -0.35;
  const winFrameR = winFrameL.clone();
  winFrameR.position.x = 0.35;
  const winGlass = new THREE.Mesh(new THREE.BoxGeometry(0.64, 8 * courseH, 0.018), mats.windowGlass);
  winGroup.add(winFrameTop, winFrameBot, winFrameL, winFrameR, winGlass);
  wallsGroup.add(winGroup);

  // Galvanized Steel Wall Anchor Pins (Angkur besi every 6 brick courses sticking from columns into masonry!)
  const anchorGroup = new THREE.Group();
  wallsGroup.add(anchorGroup);
  const anchorGeo = new THREE.CylinderGeometry(0.015, 0.015, 0.52, 10);
  anchorGeo.rotateZ(Math.PI / 2);
  const anchorYs = [5 * courseH, 11 * courseH, 16 * courseH];
  const anchorMeshes = [];
  for (const ay of anchorYs) {
    // Anchor extending from front-right hero column left into front masonry
    const a1 = new THREE.Mesh(anchorGeo, mats.galvanized);
    a1.position.set(hx - 0.22, ay, hz);
    a1.castShadow = true;
    anchorGroup.add(a1);
    anchorMeshes.push({ mesh: a1, baseX: hx - 0.22, targetY: ay, axis: "x", dir: -1 });

    // Anchor extending from front-left column right into front masonry
    const a2 = new THREE.Mesh(anchorGeo, mats.galvanized);
    a2.position.set(-hx + 0.22, ay, hz);
    a2.castShadow = true;
    anchorGroup.add(a2);
    anchorMeshes.push({ mesh: a2, baseX: -hx + 0.22, targetY: ay, axis: "x", dir: 1 });

    // Anchor extending from front-right column back into right masonry
    const a3 = new THREE.Mesh(anchorGeo, mats.galvanized);
    a3.rotation.y = Math.PI / 2;
    a3.position.set(hx, ay, hz - 0.22);
    a3.castShadow = true;
    anchorGroup.add(a3);
    anchorMeshes.push({ mesh: a3, baseZ: hz - 0.22, targetY: ay, axis: "z", dir: -1 });
  }

  // =========================================================================
  // LAYER 6: Lightweight Galvanized Steel Roof Truss (Baja Ringan) + Swappable Heavy Roof (S7)
  // =========================================================================
  const lightRoofGroup = new THREE.Group();
  lightRoofGroup.position.y = RBH; // sits cleanly atop Ring Balk
  upperDeck.add(lightRoofGroup);

  const roofSpanX = W + 0.42;
  const roofHalfX = roofSpanX * 0.5;
  const ridgeH = DIM.ROOF_H;
  const chordLen = Math.hypot(roofHalfX, ridgeH);
  const chordAng = Math.atan2(ridgeH, roofHalfX);

  // 4 authentic triangulated steel roof trusses (kuda-kuda baja ringan)
  const trussZs = [-hz, -hz * 0.34, hz * 0.34, hz];
  const cThick = 0.042;
  const trussElements = [];

  for (const tz of trussZs) {
    const tr = new THREE.Group();
    tr.position.z = tz;
    lightRoofGroup.add(tr);

    // Bottom tie chord
    const bot = new THREE.Mesh(new THREE.BoxGeometry(W + 0.14, cThick, cThick), mats.galvanized);
    bot.position.y = cThick * 0.5;
    bot.castShadow = true;
    tr.add(bot);

    // Left & right top rafters
    const rL = new THREE.Mesh(new THREE.BoxGeometry(chordLen, cThick, cThick), mats.galvanized);
    rL.position.set(-roofHalfX * 0.5, ridgeH * 0.5 + 0.02, 0);
    rL.rotation.z = chordAng;
    rL.castShadow = true;
    tr.add(rL);

    const rR = new THREE.Mesh(new THREE.BoxGeometry(chordLen, cThick, cThick), mats.galvanized);
    rR.position.set(roofHalfX * 0.5, ridgeH * 0.5 + 0.02, 0);
    rR.rotation.z = -chordAng;
    rR.castShadow = true;
    tr.add(rR);

    // Central king post
    const king = new THREE.Mesh(new THREE.BoxGeometry(cThick * 0.85, ridgeH - 0.04, cThick * 0.85), mats.galvanized);
    king.position.set(0, ridgeH * 0.5, 0);
    tr.add(king);

    // Diagonal V-web braces (authentic triangulated truss!)
    const webLen = Math.hypot(roofHalfX * 0.46, ridgeH * 0.48);
    const webAng = Math.atan2(ridgeH * 0.48, roofHalfX * 0.46);
    for (const side of [-1, 1]) {
      const web = new THREE.Mesh(new THREE.BoxGeometry(webLen, cThick * 0.72, cThick * 0.72), mats.galvanized);
      web.position.set(side * roofHalfX * 0.26, ridgeH * 0.28, 0);
      web.rotation.z = -side * webAng;
      tr.add(web);
    }

    // Brass anchor L-brackets strapping truss firmly to Ring Balk
    for (const bx of [-hx, hx]) {
      const brk = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.07), mats.brass);
      brk.position.set(bx, 0.02, 0);
      tr.add(brk);
    }

    trussElements.push(tr);
  }

  // Longitudinal steel purlins (gording)
  const purlinLen = D + 0.34;
  for (const frac of [0.18, 0.52, 0.88]) {
    for (const side of [-1, 1]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.032, purlinLen), mats.galvanized);
      p.position.set(side * roofHalfX * frac, ridgeH * (1 - frac) + 0.045, 0);
      lightRoofGroup.add(p);
    }
  }

  // Sleek thin standing-seam light metal roof panels (partial cutaway on front-right to show steel truss!)
  const roofPanelL = new THREE.Mesh(
    new RoundedBoxGeometry(chordLen + 0.06, 0.035, purlinLen + 0.04, 1, 0.008),
    mats.roofMetal
  );
  roofPanelL.position.set(-roofHalfX * 0.5, ridgeH * 0.5 + 0.075, 0);
  roofPanelL.rotation.z = chordAng;
  roofPanelL.castShadow = true;
  roofPanelL.receiveShadow = true;
  lightRoofGroup.add(roofPanelL);

  const roofPanelRBack = new THREE.Mesh(
    new RoundedBoxGeometry(chordLen + 0.06, 0.035, purlinLen * 0.56, 1, 0.008),
    mats.roofMetal
  );
  roofPanelRBack.position.set(roofHalfX * 0.5, ridgeH * 0.5 + 0.075, -purlinLen * 0.22);
  roofPanelRBack.rotation.z = -chordAng;
  roofPanelRBack.castShadow = true;
  lightRoofGroup.add(roofPanelRBack);

  const roofPanelRFront = new THREE.Mesh(
    new RoundedBoxGeometry(chordLen + 0.06, 0.035, purlinLen * 0.46, 1, 0.008),
    mats.roofMetal
  );
  roofPanelRFront.position.set(roofHalfX * 0.5, ridgeH * 0.5 + 0.075, purlinLen * 0.27);
  roofPanelRFront.rotation.z = -chordAng;
  roofPanelRFront.castShadow = true;
  lightRoofGroup.add(roofPanelRFront);

  // Swappable Heavy Clay Roof (shown briefly in S7 to prove F = m * a weight swap!)
  const heavyRoofGroup = new THREE.Group();
  heavyRoofGroup.position.y = RBH;
  heavyRoofGroup.visible = false;
  upperDeck.add(heavyRoofGroup);

  const hSlopeL = new THREE.Mesh(
    new RoundedBoxGeometry(chordLen + 0.08, 0.18, purlinLen + 0.06, 2, 0.018),
    mats.roofClay
  );
  hSlopeL.position.set(-roofHalfX * 0.5, ridgeH * 0.5 + 0.06, 0);
  hSlopeL.rotation.z = chordAng;
  hSlopeL.castShadow = true;
  heavyRoofGroup.add(hSlopeL);

  const hSlopeR = new THREE.Mesh(
    new RoundedBoxGeometry(chordLen + 0.08, 0.18, purlinLen + 0.06, 2, 0.018),
    mats.roofClay
  );
  hSlopeR.position.set(roofHalfX * 0.5, ridgeH * 0.5 + 0.06, 0);
  hSlopeR.rotation.z = -chordAng;
  hSlopeR.castShadow = true;
  heavyRoofGroup.add(hSlopeR);

  const hRidge = new THREE.Mesh(
    new RoundedBoxGeometry(0.26, 0.16, purlinLen + 0.08, 2, 0.02),
    mats.roofClay
  );
  hRidge.position.set(0, ridgeH + 0.10, 0);
  heavyRoofGroup.add(hRidge);

  // =========================================================================
  // LAYER 7: Inertial Proof Interior Props (Brass Plumb-Bob & Ceramic Water Bowl)
  // =========================================================================
  const interiorGroup = new THREE.Group();
  root.add(interiorGroup);

  // Minimalist oak side table visible through front-right cutaway
  const tableTop = new THREE.Mesh(new RoundedBoxGeometry(0.56, 0.045, 0.44, 2, 0.01), mats.woodFloor);
  tableTop.position.set(0.32, 0.68, 0.24);
  tableTop.castShadow = true;
  tableTop.receiveShadow = true;
  interiorGroup.add(tableTop);
  const legGeo = new THREE.CylinderGeometry(0.016, 0.014, 0.48, 8);
  for (const lx of [0.10, 0.54]) {
    for (const lz of [0.08, 0.40]) {
      const leg = new THREE.Mesh(legGeo, mats.windowFrame);
      leg.position.set(lx, 0.43, lz);
      interiorGroup.add(leg);
    }
  }

  // Ceramic water bowl sitting on interior table
  const bowlPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.08, 0.0),
    new THREE.Vector2(0.13, 0.05),
    new THREE.Vector2(0.145, 0.115),
    new THREE.Vector2(0.132, 0.115),
    new THREE.Vector2(0.118, 0.055),
    new THREE.Vector2(0.065, 0.016),
    new THREE.Vector2(0.0, 0.016),
  ];
  const bowlMesh = new THREE.Mesh(new THREE.LatheGeometry(bowlPts, 28), mats.ceramic);
  bowlMesh.position.set(0.32, 0.703, 0.24);
  bowlMesh.castShadow = true;
  interiorGroup.add(bowlMesh);

  const waterSurface = new THREE.Mesh(new THREE.CircleGeometry(0.122, 24), mats.water);
  waterSurface.rotation.x = -Math.PI / 2;
  waterSurface.position.set(0.32, 0.79, 0.24);
  interiorGroup.add(waterSurface);

  // Brass plumb-bob hanging from upper Ring Balk inside cutaway corner
  const plumbPivot = new THREE.Group();
  plumbPivot.position.set(0.68, 0.0, 0.56);
  upperDeck.add(plumbPivot);
  const plumbCord = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.62, 6), mats.brass);
  plumbCord.position.y = -0.31;
  const plumbWeight = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.11, 16), mats.brass);
  plumbWeight.rotation.x = Math.PI;
  plumbWeight.position.y = -0.66;
  plumbPivot.add(plumbCord, plumbWeight);

  const dummy = new THREE.Object3D();
  const baseConcreteCol = new THREE.Color(0xFFFFFF);
  const compressCol = new THREE.Color(PALETTE.stressCompress);
  const baseRebarCol = new THREE.Color(0xFFFFFF);
  const tensionCol = new THREE.Color(PALETTE.stressTension);
  const safeCol = new THREE.Color(PALETTE.stressSafe);

  /**
   * Update complete house build state, cutaway openness, ductile shear drift,
   * and physical tension/compression color flow.
   */
  function update({
    gravelBuild = 1,
    footingBuild = 1,
    sloofRebarBuild = 1,
    sloofConcreteBuild = 1,
    colRebarBuild = 1,
    stirrupBuild = 1,
    colConcreteBuild = 1,
    ringBalkBuild = 1,
    wallBuild = 1,
    anchorBuild = 1,
    roofBuild = 1,
    heavyRoofMix = 0, // 0 = light steel truss, 1 = heavy clay roof (S7 comparison)
    heavyRoofLift = 0,
    cutaway = 0,      // 0 = closed intact house, 1 = 90° architectural corner cutaway open
    driftX = 0,       // horizontal top-of-column elastic sway in meters (-0.22..0.22)
    tensionAmt = 0,   // 0..1 cobalt blue tension flow on longitudinal rebar
    compressAmt = 0,  // 0..1 vermilion compression flow on confined concrete
    denseHighlight = 0, // 0..1 highlight dense plastic-hinge stirrups (S4/S9)
    plumbAngle = 0,
    waterTilt = 0,
  } = {}) {
    // 1. Subsurface & Sloof build transitions
    gravelGroup.visible = gravelBuild > 0.01;
    gravelGroup.position.y = (1 - springSettle(gravelBuild * 1.4)) * 0.45;
    gravelGroup.scale.setScalar(clamp(gravelBuild * 1.8, 0.01, 1));

    footingGroup.visible = footingBuild > 0.01;
    footingGroup.position.y = (1 - springSettle(footingBuild * 1.4)) * 0.85;

    sloofRebarGroup.visible = sloofRebarBuild > 0.01;
    sloofRebarGroup.position.y = (1 - springSettle(sloofRebarBuild * 1.4)) * 0.70;

    sloofConcreteGroup.visible = sloofConcreteBuild > 0.01;
    const scScaleY = clamp(sloofConcreteBuild, 0.01, 1);
    sloofConcreteGroup.scale.set(1, scScaleY, 1);

    // 2. Columns, Rebar, Dense Stirrups & Cutaway Peel
    const colTiltAngle = -Math.atan2(driftX, CH);
    const cut = clamp(cutaway, 0, 1);

    for (const c of colAssemblies) {
      c.colPivot.rotation.z = colTiltAngle;

      // Rebar vertical rise
      c.rebarCage.visible = colRebarBuild > 0.01;
      c.rebarCage.scale.set(1, clamp(colRebarBuild, 0.01, 1), 1);

      // Stirrups cascade sequentially from bottom -> mid -> top
      c.stirrupsGroup.visible = stirrupBuild > 0.01;
      if (c.stirrupsGroup.visible) {
        const count = c.stirrupMeshes.length;
        for (let i = 0; i < count; i++) {
          const sm = c.stirrupMeshes[i];
          const p = clamp((stirrupBuild * (count + 2) - i) / 2.2, 0, 1);
          sm.mesh.visible = p > 0.02;
          sm.mesh.position.y = sm.baseY + (1 - springSettle(p * 1.4)) * 0.32;
          sm.mesh.scale.setScalar(clamp(p * 1.6, 0.01, 1));
        }
      }

      // Concrete column cast + clean hero corner cutaway peel (zero dangling stub when cut >= 0.72!)
      c.concreteGroup.visible = colConcreteBuild > 0.01;
      c.concreteGroup.scale.set(1, clamp(colConcreteBuild, 0.01, 1), 1);
      if (c.peelCover) {
        const coverVis = clamp(1 - cut / 0.72, 0, 1);
        c.peelCover.visible = coverVis > 0.02;
        if (c.peelCover.visible) {
          c.peelCover.scale.set(1, coverVis, 1);
          c.peelCover.position.y = CH * (0.5 + (1 - coverVis) * 0.5);
        }
      }
    }

    // 3. Upper Rigid Diaphragm (Ring Balk + Roof translates cleanly by driftX — Box Behavior!)
    upperDeck.position.set(driftX, CH, 0);
    ringBalkRebar.visible = ringBalkBuild > 0.01;
    ringBalkRebar.position.y = (1 - springSettle(ringBalkBuild * 1.5)) * 0.55;

    ringBalkConcrete.visible = ringBalkBuild > 0.25;
    const rbConcP = smoothstep(0.25, 0.95, ringBalkBuild);
    ringBalkConcrete.scale.set(1, clamp(rbConcP, 0.01, 1), 1);

    // Cutaway pieces on front-right ring balk corner slide away cleanly
    rbFrontCutPiece.visible = cut < 0.85;
    rbFrontCutPiece.scale.set(Math.max(0.01, 1 - cut), 1, 1);
    rbRightCutPiece.visible = cut < 0.85;
    rbRightCutPiece.scale.set(1, 1, Math.max(0.01, 1 - cut));

    // 4. Walls & Anchored Brick Courses
    wallsGroup.visible = wallBuild > 0.01;
    // Shear walls stay bound inside frame by tilting subtly with column drift
    wallsGroup.rotation.z = colTiltAngle * 0.88;

    const backWallScaleY = clamp(wallBuild * 1.15, 0.01, 1);
    wallBack.scale.set(1, backWallScaleY, 1);
    wallBack.position.y = CH * 0.5 * backWallScaleY;
    wallLeft.scale.set(1, backWallScaleY, 1);
    wallLeft.position.y = CH * 0.5 * backWallScaleY;
    wallRightBack.scale.set(1, backWallScaleY, 1);
    wallRightBack.position.y = CH * 0.5 * backWallScaleY;

    // Instanced front/right brick courses stack course-by-course AND peel away on cutaway!
    const activeCourses = wallBuild * courses;
    for (let i = 0; i < brickSpecs.length; i++) {
      const b = brickSpecs[i];
      const courseP = clamp(activeCourses - b.course, 0, 1);
      const hideForCut = b.isCutawayZone && cut > 0.15;
      if (courseP <= 0.01 || hideForCut) {
        dummy.scale.setScalar(0.0001);
        dummy.position.set(0, -10, 0);
      } else {
        const drop = (1 - springSettle(courseP * 1.5)) * 0.16;
        dummy.position.set(b.x, b.y + drop, b.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(b.sx, b.sy, b.sz);
      }
      dummy.updateMatrix();
      instBricks.setMatrixAt(i, dummy.matrix);
    }
    instBricks.instanceMatrix.needsUpdate = true;

    winGroup.visible = wallBuild > 0.72;
    winGroup.scale.setScalar(smoothstep(0.72, 0.90, wallBuild));
    mortarGroup.visible = wallBuild > 0.12;
    mortarGroup.scale.set(1, clamp(wallBuild, 0.01, 1), 1);

    // Galvanized Wall Anchors (Angkur) slide into brick courses every 6 courses!
    anchorGroup.visible = anchorBuild > 0.01;
    if (anchorGroup.visible) {
      anchorMeshes.forEach((a, idx) => {
        const tier = Math.floor(idx / 3);
        const ap = clamp(anchorBuild * 3.2 - tier * 0.9, 0, 1);
        a.mesh.visible = ap > 0.02;
        const slide = (1 - springSettle(ap * 1.6)) * 0.34;
        if (a.axis === "x") {
          a.mesh.position.x = a.baseX - a.dir * slide;
        } else {
          a.mesh.position.z = a.baseZ - a.dir * slide;
        }
      });
    }

    // 5. Roof Systems (Lightweight Steel Truss vs Swappable Heavy Clay Roof)
    const showLightRoof = roofBuild > 0.01 && heavyRoofMix < 0.95;
    lightRoofGroup.visible = showLightRoof;
    if (showLightRoof) {
      const trussP = smoothstep(0.0, 0.65, roofBuild);
      trussElements.forEach((tr, i) => {
        const tp = clamp(trussP * 4.5 - i * 0.7, 0, 1);
        tr.visible = tp > 0.02;
        tr.position.y = (1 - springSettle(tp * 1.5)) * 0.75;
      });
      const panelP = smoothstep(0.58, 1.0, roofBuild);
      roofPanelL.visible = panelP > 0.02;
      roofPanelRBack.visible = panelP > 0.02;
      roofPanelRFront.visible = panelP > 0.02 && cut < 0.45;
      const pDrop = (1 - springSettle(panelP * 1.5)) * 0.65;
      roofPanelL.position.y = ridgeH * 0.5 + 0.075 + pDrop;
      roofPanelRBack.position.y = ridgeH * 0.5 + 0.075 + pDrop;
      roofPanelRFront.position.y = ridgeH * 0.5 + 0.075 + pDrop;
    }

    heavyRoofGroup.visible = heavyRoofMix > 0.02;
    if (heavyRoofGroup.visible) {
      heavyRoofGroup.position.y = RBH + heavyRoofLift * 1.85;
      // Subtle column weight-sag compression feedback when heavy clay roof rests on house
      const weightSag = (1 - heavyRoofLift) * heavyRoofMix * 0.035;
      heavyRoofGroup.position.y -= weightSag;
    }

    // 6. Inertial Proof Props
    interiorGroup.visible = sloofConcreteBuild > 0.85;
    plumbPivot.visible = ringBalkBuild > 0.85 && cut > 0.25;
    plumbPivot.rotation.z = plumbAngle;
    waterSurface.rotation.x = -Math.PI / 2 + waterTilt * 0.35;
    waterSurface.rotation.y = waterTilt;

    // 7. Physical In-Material Force Field Tinting (clear readability on mobile without neon bloom!)
    const comp = clamp(compressAmt, 0, 1);
    const tens = clamp(tensionAmt, 0, 1);
    const dh = clamp(denseHighlight, 0, 1);

    mats.concreteStrain.color.copy(baseConcreteCol).lerp(compressCol, comp * 0.85);
    mats.concreteStrain.emissive.copy(compressCol);
    mats.concreteStrain.emissiveIntensity = comp * 0.34;

    mats.rebarTension.color.copy(baseRebarCol).lerp(tensionCol, tens * 0.92);
    mats.rebarTension.emissive.copy(tensionCol);
    mats.rebarTension.emissiveIntensity = tens * 0.52;

    if (dh > 0.02) {
      mats.stirrupHero.color.copy(baseRebarCol).lerp(safeCol, dh * 0.92);
      mats.stirrupHero.emissive.copy(safeCol);
      mats.stirrupHero.emissiveIntensity = dh * 0.42;
    } else {
      mats.stirrupHero.color.copy(baseRebarCol).lerp(tensionCol, tens * 0.45);
      mats.stirrupHero.emissive.copy(tensionCol);
      mats.stirrupHero.emissiveIntensity = tens * 0.22;
    }
  }

  return {
    root,
    update,
  };
}
