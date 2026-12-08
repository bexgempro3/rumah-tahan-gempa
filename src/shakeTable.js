import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { DIM, PALETTE, clamp } from "./constants.js";

/**
 * Hero Stage Asset: Hydraulic Seismic Shake Table + 4-Layer Sliced Geological Soil Block.
 * - Fixed gunmetal base frame with machined linear guide rails on STUDIO_FLOOR_Y.
 * - Dual articulated horizontal hydraulic actuators (left & right) with telescoping chrome rods
 *   and an analog pressure dial gauge whose needle reacts to seismic acceleration.
 * - Moving steel deck carrying a 4-layer geological cross-section split into 8 horizontal slices
 *   so P-waves & S-waves visibly propagate upward from bedrock to surface.
 */
export function createShakeTable(mats) {
  const root = new THREE.Group();
  root.name = "shakeTable";

  // 1. Fixed Machine Base & Linear Guide Rails (anchored at STUDIO_FLOOR_Y = -1.48)
  const baseGroup = new THREE.Group();
  root.add(baseGroup);

  const railH = 0.14;
  const railY = DIM.STUDIO_FLOOR_Y + railH * 0.5;
  const railGeo = new RoundedBoxGeometry(DIM.DECK_W + 1.1, railH, 0.24, 3, 0.015);
  for (const rz of [-1.15, 1.15]) {
    const rail = new THREE.Mesh(railGeo, mats.brushedSteel);
    rail.position.set(0, railY, rz);
    rail.castShadow = true;
    rail.receiveShadow = true;
    baseGroup.add(rail);

    // Chrome linear bearing bar atop each rail
    const bar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.028, 0.028, DIM.DECK_W + 0.95, 16),
      mats.chrome
    );
    bar.rotation.z = Math.PI / 2;
    bar.position.set(0, railY + railH * 0.5 + 0.024, rz);
    baseGroup.add(bar);
  }

  // Cross-tie structural sleeper beams
  const tieGeo = new RoundedBoxGeometry(0.24, 0.10, 2.55, 2, 0.012);
  for (const tx of [-1.85, 0, 1.85]) {
    const tie = new THREE.Mesh(tieGeo, mats.hydraulicAccent);
    tie.position.set(tx, DIM.STUDIO_FLOOR_Y + 0.05, 0);
    tie.receiveShadow = true;
    baseGroup.add(tie);
  }

  // 2. Dual Horizontal Hydraulic Actuator Cylinders (Left & Right anchors)
  const deckMidY = DIM.DECK_TOP_Y - DIM.DECK_H * 0.5;
  const pistons = [];

  for (const side of [-1, 1]) {
    const actGroup = new THREE.Group();
    baseGroup.add(actGroup);

    const anchorX = side * (DIM.DECK_W * 0.5 + 0.68);
    // Heavy steel mounting pedestal bolted to studio floor
    const pedH = (deckMidY - DIM.STUDIO_FLOOR_Y) + 0.18;
    const ped = new THREE.Mesh(
      new RoundedBoxGeometry(0.34, pedH, 0.56, 3, 0.02),
      mats.brushedSteel
    );
    ped.position.set(anchorX + side * 0.22, DIM.STUDIO_FLOOR_Y + pedH * 0.5, 0);
    ped.castShadow = true;
    ped.receiveShadow = true;
    actGroup.add(ped);

    // Cylindrical hydraulic barrel
    const barrelLen = 0.62;
    const barrel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.115, 0.115, barrelLen, 24),
      mats.hydraulicAccent
    );
    barrel.rotation.z = Math.PI / 2;
    barrel.position.set(anchorX - side * 0.16, deckMidY, 0);
    barrel.castShadow = true;
    actGroup.add(barrel);

    // End collar brass flange ring
    const flange = new THREE.Mesh(
      new THREE.CylinderGeometry(0.145, 0.145, 0.06, 24),
      mats.brass
    );
    flange.rotation.z = Math.PI / 2;
    flange.position.set(anchorX - side * (0.16 + barrelLen * 0.5), deckMidY, 0);
    actGroup.add(flange);

    // Telescoping chrome piston rod (scales/slides smoothly to meet deck clevis)
    const rod = new THREE.Mesh(
      new THREE.CylinderGeometry(0.048, 0.048, 0.72, 20),
      mats.chrome
    );
    rod.rotation.z = Math.PI / 2;
    rod.position.set(anchorX - side * 0.68, deckMidY, 0);
    rod.castShadow = true;
    actGroup.add(rod);

    pistons.push({ side, rod, baseX: anchorX - side * 0.68 });
  }

  // Analog Hydraulic Pressure Gauge on front-left actuator
  const gaugeGroup = new THREE.Group();
  gaugeGroup.position.set(-(DIM.DECK_W * 0.5 + 0.52), deckMidY + 0.22, 0.24);
  baseGroup.add(gaugeGroup);

  const gaugeRim = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.125, 0.055, 24), mats.brass);
  gaugeRim.rotation.x = Math.PI / 2;
  gaugeGroup.add(gaugeRim);

  const gaugeDial = new THREE.Mesh(new THREE.CircleGeometry(0.105, 24), mats.gaugeFace);
  gaugeDial.position.z = 0.029;
  gaugeGroup.add(gaugeDial);

  // Red danger arc tick on dial
  const dangerTick = new THREE.Mesh(new THREE.RingGeometry(0.072, 0.095, 12, 1, -0.35, 0.95), mats.stressRed);
  dangerTick.position.z = 0.031;
  gaugeGroup.add(dangerTick);

  const needlePivot = new THREE.Group();
  needlePivot.position.z = 0.034;
  const needle = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.088, 0.004), mats.stressRed);
  needle.position.y = 0.032;
  needlePivot.add(needle);
  const needleCap = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.01, 12), mats.brushedSteel);
  needleCap.rotation.x = Math.PI / 2;
  needlePivot.add(needleCap);
  gaugeGroup.add(needlePivot);

  // 3. Moving Steel Shake-Table Deck (Houses & Soil attach here)
  const deckGroup = new THREE.Group();
  root.add(deckGroup);

  const deckMesh = new THREE.Mesh(
    new RoundedBoxGeometry(DIM.DECK_W, DIM.DECK_H, DIM.DECK_D, 4, 0.022),
    mats.brushedSteel
  );
  deckMesh.position.y = deckMidY;
  deckMesh.castShadow = true;
  deckMesh.receiveShadow = true;
  deckGroup.add(deckMesh);

  // Machined brass trim strip around top rim of deck
  const trimStrip = new THREE.Mesh(
    new RoundedBoxGeometry(DIM.DECK_W + 0.02, 0.028, DIM.DECK_D + 0.02, 2, 0.008),
    mats.brass
  );
  trimStrip.position.y = DIM.DECK_TOP_Y - 0.025;
  deckGroup.add(trimStrip);

  // 4 linear bearing pillow blocks under the moving deck riding the rails
  const blockGeo = new RoundedBoxGeometry(0.36, 0.14, 0.28, 2, 0.015);
  for (const bx of [-1.45, 1.45]) {
    for (const bz of [-1.15, 1.15]) {
      const blk = new THREE.Mesh(blockGeo, mats.hydraulicAccent);
      blk.position.set(bx, DIM.DECK_TOP_Y - DIM.DECK_H - 0.06, bz);
      deckGroup.add(blk);
    }
  }

  // 16 Brass Hex Anchor Bolts around the perimeter of the deck (InstancedMesh)
  const boltGeo = new THREE.CylinderGeometry(0.038, 0.038, 0.036, 6);
  const boltCoords = [];
  for (let i = 0; i < 5; i++) {
    const x = -1.85 + (i / 4) * 3.70;
    boltCoords.push([x, -1.48], [x, 1.48]);
  }
  for (let j = 1; j < 4; j++) {
    const z = -1.48 + (j / 4) * 2.96;
    boltCoords.push([-1.85, z], [1.85, z]);
  }
  const bolts = new THREE.InstancedMesh(boltGeo, mats.brass, boltCoords.length);
  const dummy = new THREE.Object3D();
  boltCoords.forEach(([x, z], i) => {
    dummy.position.set(x, DIM.DECK_TOP_Y + 0.015, z);
    dummy.rotation.set(0, (i % 3) * 0.4, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    bolts.setMatrixAt(i, dummy.matrix);
  });
  bolts.instanceMatrix.needsUpdate = true;
  deckGroup.add(bolts);

  // 4. 4-Layer Geological Cross-Section Soil Block (8 horizontal slices for traveling seismic waves)
  const soilGroup = new THREE.Group();
  deckGroup.add(soilGroup);

  const SLICE_COUNT = 8;
  const sliceH = DIM.SOIL_H / SLICE_COUNT;
  const soilSlices = [];

  for (let i = 0; i < SLICE_COUNT; i++) {
    const v0 = i / SLICE_COUNT;
    const v1 = (i + 1) / SLICE_COUNT;
    const geo = new THREE.BoxGeometry(DIM.SOIL_W, sliceH + 0.003, DIM.SOIL_D);
    // Adjust side UVs so the 4-layer geological texture spans cleanly bottom->top across all 8 slices
    const uv = geo.attributes.uv;
    const norm = geo.attributes.normal;
    for (let k = 0; k < uv.count; k++) {
      const ny = Math.abs(norm.getY(k));
      if (ny < 0.5) {
        const localV = uv.getY(k);
        uv.setY(k, v0 + localV * (v1 - v0));
      }
    }
    uv.needsUpdate = true;

    const sliceMats = [
      mats.soilSide,
      mats.soilSide,
      i === SLICE_COUNT - 1 ? mats.soilTop : mats.soilSide,
      mats.soilSide,
      mats.soilSide,
      mats.soilSide,
    ];
    const slice = new THREE.Mesh(geo, sliceMats);
    const baseY = DIM.DECK_TOP_Y + sliceH * (i + 0.5);
    slice.position.y = baseY;
    slice.castShadow = true;
    slice.receiveShadow = true;
    soilGroup.add(slice);
    soilSlices.push({ mesh: slice, baseY, normH: (i + 0.5) / SLICE_COUNT });
  }

  // Subtle trench dark shadow plane on soil top surface (visible during S3 excavation beat)
  const trenchRecess = new THREE.Mesh(
    new THREE.PlaneGeometry(DIM.HOUSE_W + 0.32, DIM.HOUSE_D + 0.32),
    new THREE.MeshStandardMaterial({ color: 0x3F3329, roughness: 0.96, polygonOffset: true, polygonOffsetFactor: -1 })
  );
  trenchRecess.rotation.x = -Math.PI / 2;
  trenchRecess.position.y = DIM.SOIL_TOP_Y + 0.005;
  trenchRecess.visible = false;
  soilGroup.add(trenchRecess);

  // Mount group riding directly on top of the top soil slice (y = 0.00 at rest)
  const surfaceMount = new THREE.Group();
  surfaceMount.position.set(0, 0, 0);
  deckGroup.add(surfaceMount);

  function update({
    dx = 0,
    dy = 0,
    dz = 0,
    wavePhase = 0,
    pEnv = 0,
    sEnv = 0,
    accelG = 0,
    trenchOpen = 0,
  } = {}) {
    // Move steel deck smoothly with hydraulic stroke
    deckGroup.position.set(dx, dy * 0.45, dz);

    // Telescope hydraulic rods to stay mechanically coupled to deck side edges
    for (const p of pistons) {
      // Rod tip tracks deckX while cylinder stays anchored on fixed pedestal
      p.rod.position.x = p.baseX + dx * 0.55;
    }

    // Rotate analog pressure gauge needle smoothly from resting left (+1.9 rad) to peak right (-1.7 rad)
    const pressureNorm = clamp(accelG * 2.1 + (sEnv * 0.25) + (pEnv * 0.15), 0, 1);
    needlePivot.rotation.z = 1.95 - pressureNorm * 3.55;

    // Traveling seismic waves propagating upward through the 8 geological strata slices
    let topSliceDx = 0;
    let topSliceDy = 0;
    for (let i = 0; i < soilSlices.length; i++) {
      const s = soilSlices[i];
      const h = s.normH; // 0 at bedrock -> 1 at surface
      const sLag = Math.sin(wavePhase - h * 2.4) * sEnv * 0.065 * h;
      const pComp = Math.sin(wavePhase * 2.3 - h * 3.2) * pEnv * 0.030 * h;
      s.mesh.position.x = sLag;
      s.mesh.position.y = s.baseY + pComp;
      if (i === soilSlices.length - 1) {
        topSliceDx = sLag;
        topSliceDy = pComp;
      }
    }

    // Keep house surface mount locked to exact top surface of top soil slice (zero floating/clipping)
    surfaceMount.position.set(topSliceDx, topSliceDy, 0);

    trenchRecess.visible = trenchOpen > 0.02;
    if (trenchRecess.visible) {
      const sc = clamp(trenchOpen, 0.01, 1);
      trenchRecess.scale.set(sc, sc, 1);
    }
  }

  return {
    root,
    deckGroup,
    surfaceMount,
    update,
  };
}
