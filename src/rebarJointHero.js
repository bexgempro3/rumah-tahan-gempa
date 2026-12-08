import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { PALETTE, clamp, lerp, springSettle } from "./constants.js";

/**
 * Hero Macro Asset (S5 & Asset QA): Magnified Reinforced Concrete Beam-Column Joint
 * demonstrating the life-or-death difference between:
 *  - 90° stirrup hooks (forced open by concrete core compression during an earthquake)
 *  - 135° inward seismic hooks (anchored deep inside the confined concrete core)
 *  - Upper Ring Balk locking the column crown into a unified rigid cage.
 */
export function createRebarJointHero(mats) {
  const root = new THREE.Group();
  root.name = "rebarJoint";

  // Dedicated studio display pedestal beneath macro assembly
  const basePlate = new THREE.Mesh(
    new RoundedBoxGeometry(1.55, 0.14, 1.55, 3, 0.018),
    mats.brushedSteel
  );
  basePlate.position.y = -0.82;
  basePlate.receiveShadow = true;
  basePlate.castShadow = true;
  root.add(basePlate);

  // Brass corner mounting bolts on base plate
  const boltGeo = new THREE.CylinderGeometry(0.032, 0.032, 0.035, 6);
  for (const bx of [-0.62, 0.62]) {
    for (const bz of [-0.62, 0.62]) {
      const b = new THREE.Mesh(boltGeo, mats.brass);
      b.position.set(bx, -0.735, bz);
      root.add(b);
    }
  }

  // Dedicated dynamic materials for macro hero storytelling (zero interference with main house)
  // Translucent cutaway concrete core so 135° inward hooks plunging into the core are 100% VISIBLE!
  const coreMat = new THREE.MeshPhysicalMaterial({
    color: 0xDDD8CE,
    roughness: 0.55,
    metalness: 0.0,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
  });
  const hookMat = mats.rebar.clone();
  const ringMat = mats.concrete.clone();

  // 1. Confined Inner Concrete Core (translucent cutaway so 135° inward hook tails read unmistakably!)
  const coreMesh = new THREE.Mesh(
    new RoundedBoxGeometry(0.46, 1.46, 0.46, 3, 0.03),
    coreMat
  );
  coreMesh.position.set(0, -0.02, 0);
  coreMesh.renderOrder = 2;
  root.add(coreMesh);

  // Solid inner core rear-left wedge so concrete mass still feels substantial behind the hooks
  const coreRearSolid = new THREE.Mesh(
    new RoundedBoxGeometry(0.32, 1.44, 0.32, 2, 0.02),
    mats.concrete
  );
  coreRearSolid.position.set(-0.08, -0.02, -0.08);
  coreRearSolid.castShadow = true;
  coreRearSolid.receiveShadow = true;
  root.add(coreRearSolid);

  // Outer Concrete Cover Cutaway Backing (rear-left L-shell grounding the rebar in real concrete)
  const coverBack = new THREE.Mesh(
    new RoundedBoxGeometry(0.70, 1.48, 0.16, 2, 0.018),
    mats.concreteDark
  );
  coverBack.position.set(0, -0.02, -0.28);
  coverBack.castShadow = true;
  coverBack.receiveShadow = true;
  root.add(coverBack);

  const coverLeft = new THREE.Mesh(
    new RoundedBoxGeometry(0.16, 1.48, 0.56, 2, 0.018),
    mats.concreteDark
  );
  coverLeft.position.set(-0.28, -0.02, 0.06);
  coverLeft.castShadow = true;
  coverLeft.receiveShadow = true;
  root.add(coverLeft);

  // 2. Four Heavy Longitudinal Deformed Rebar Bars (Besi Ulir Ø16mm magnified)
  const barOffset = 0.255;
  const barR = 0.034;
  const vBarGeo = new THREE.CylinderGeometry(barR, barR, 1.62, 16);
  const corners = [
    [-barOffset, -barOffset],
    [barOffset, -barOffset],
    [-barOffset, barOffset],
    [barOffset, barOffset], // Front-right corner = HERO HOOK CORNER!
  ];
  for (const [bx, bz] of corners) {
    const bar = new THREE.Mesh(vBarGeo, mats.rebar);
    bar.position.set(bx, 0.04, bz);
    bar.castShadow = true;
    root.add(bar);
  }

  // 3. Five Detailed Stirrups (Sengkang) with Animated Pivoting Hook Tails at the Hero Corner!
  // Each stirrup wraps snugly around the 4 longitudinal bars (half-size = barOffset + barR + 0.018)
  const sH = barOffset + barR + 0.016; // 0.305
  const sR = 0.018;
  const stirrupYs = [-0.52, -0.26, 0.0, 0.26, 0.52];
  const stirrupEntries = [];

  // Pre-build open 4-sided U-loop TubeGeometry leaving the front-right (+sH, +sH) corner open for pivoting hook tails
  const loopPts = [
    new THREE.Vector3(sH - 0.02, 0, sH),
    new THREE.Vector3(-sH, 0, sH),
    new THREE.Vector3(-sH, 0, -sH),
    new THREE.Vector3(sH, 0, -sH),
    new THREE.Vector3(sH, 0, sH - 0.02),
  ];
  const loopCurve = new THREE.CatmullRomCurve3(loopPts, false, "catmullrom", 0.08);
  const loopGeo = new THREE.TubeGeometry(loopCurve, 44, sR, 10, false);

  // Hook tail geometry extending along +X from pivot (0,0,0), rotated around Y by hook angle!
  const tailLen = 0.25;
  const tailGeo = new THREE.CylinderGeometry(sR * 1.08, sR * 1.08, tailLen, 12);
  tailGeo.rotateZ(-Math.PI / 2);
  tailGeo.translate(tailLen * 0.5, 0, 0);

  const bendCornerGeo = new THREE.SphereGeometry(sR * 1.12, 10, 10);
  const tieWireGeo = new THREE.TorusGeometry(barR * 1.38, 0.006, 8, 16);

  for (let i = 0; i < stirrupYs.length; i++) {
    const sy = stirrupYs[i];
    const sg = new THREE.Group();
    sg.position.y = sy;
    root.add(sg);

    const loopMesh = new THREE.Mesh(loopGeo, hookMat);
    loopMesh.castShadow = true;
    sg.add(loopMesh);

    // Corner bend sphere + annealed brass tie wire binding corner
    const cornerCap = new THREE.Mesh(bendCornerGeo, hookMat);
    cornerCap.position.set(sH, 0, sH);
    sg.add(cornerCap);

    const tie = new THREE.Mesh(tieWireGeo, mats.brass);
    tie.position.set(barOffset, 0, barOffset);
    tie.rotation.set(Math.PI * 0.28, Math.PI * 0.25, 0);
    sg.add(tie);

    // Upper hook tail pivoted at front-right corner (+sH, +0.015, +sH)
    // At rotation.y = PI: points along -X (90° along front face)
    // At rotation.y = PI * 0.75 (135°): bends inward diagonally (-X, -Z) into concrete core!
    // When pried open under failure: rotates past PI toward PI * 1.25 (splaying outward +Z!)
    const tailUpper = new THREE.Group();
    tailUpper.position.set(sH, 0.016, sH);
    const tuMesh = new THREE.Mesh(tailGeo, hookMat);
    tuMesh.castShadow = true;
    tailUpper.add(tuMesh);
    sg.add(tailUpper);

    // Lower hook tail pivoted at (+sH, -0.015, +sH)
    // At rotation.y = PI * 0.5: points along -Z (90° along right face)
    // At rotation.y = PI * 0.75 (135°): bends inward diagonally (-X, -Z) into concrete core!
    // When pried open under failure: rotates toward PI * 0.22 (splaying outward +X!)
    const tailLower = new THREE.Group();
    tailLower.position.set(sH, -0.016, sH);
    const tlMesh = new THREE.Mesh(tailGeo, hookMat);
    tlMesh.castShadow = true;
    tailLower.add(tlMesh);
    sg.add(tailLower);

    stirrupEntries.push({ sg, tailUpper, tailLower, baseY: sy });
  }

  // 4. Upper Ring Balk Assembly (horizontal rebar + concrete crown locking top of column)
  const ringBalkGroup = new THREE.Group();
  ringBalkGroup.position.y = 0.74;
  root.add(ringBalkGroup);

  const hBarGeo = new THREE.CylinderGeometry(0.028, 0.028, 1.38, 12);
  hBarGeo.rotateZ(Math.PI / 2);
  for (const dy of [-0.09, 0.09]) {
    for (const dz of [-0.15, 0.15]) {
      const hb = new THREE.Mesh(hBarGeo, mats.rebar);
      hb.position.set(-0.22, dy, dz);
      hb.castShadow = true;
      ringBalkGroup.add(hb);
    }
  }
  // Cross beam bars along Z
  const hBarZGeo = new THREE.CylinderGeometry(0.028, 0.028, 1.15, 12);
  hBarZGeo.rotateX(Math.PI / 2);
  for (const dy of [-0.09, 0.09]) {
    for (const dx of [-0.15, 0.15]) {
      const hb = new THREE.Mesh(hBarZGeo, mats.rebar);
      hb.position.set(dx, dy, -0.18);
      ringBalkGroup.add(hb);
    }
  }

  // Concrete Ring Balk crown blocks (with clean front-right cutaway notch so top rebar remains visible!)
  const rbConcrete = new THREE.Group();
  ringBalkGroup.add(rbConcrete);
  const rbBeamX = new THREE.Mesh(new RoundedBoxGeometry(1.18, 0.34, 0.48, 3, 0.02), ringMat);
  rbBeamX.position.set(-0.34, 0.02, -0.04);
  rbBeamX.castShadow = true;
  rbBeamX.receiveShadow = true;
  rbConcrete.add(rbBeamX);

  const rbBeamZ = new THREE.Mesh(new RoundedBoxGeometry(0.48, 0.34, 0.92, 3, 0.02), ringMat);
  rbBeamZ.position.set(-0.04, 0.02, -0.34);
  rbBeamZ.castShadow = true;
  rbConcrete.add(rbBeamZ);

  const baseRebarCol = new THREE.Color(0xFFFFFF);
  const failRed = new THREE.Color(PALETTE.stressCompress);
  const safeTeal = new THREE.Color(PALETTE.stressSafe);
  const baseConcCol = new THREE.Color(0xDDD8CE);

  /**
   * @param {object} state
   *   - hookMode: 0 = 90° hook, 1 = 135° locked inward hook
   *   - pryOpen: 0..1 simulated earthquake core pressure prying open the 90° hook
   *   - ringBalkDrop: 0..1 upper Ring Balk descending & locking column top
   */
  function update({
    hookMode = 1,
    pryOpen = 0,
    ringBalkDrop = 1,
  } = {}) {
    const hm = clamp(hookMode, 0, 1);
    const pry = clamp(pryOpen, 0, 1);

    // Concrete core visibly swells slightly outward when 90° hook fails to confine it
    const bulge = 1.0 + pry * 0.14 * (1 - hm);
    coreMesh.scale.set(bulge, 1, bulge);
    coreMat.color.copy(baseConcCol).lerp(failRed, pry * 0.62 * (1 - hm));
    coreMat.opacity = lerp(0.32, 0.16, hm);

    // Stirrup hook angles in Three.js Y-up (right-handed, rotation.y rotates +X -> -Z):
    //   rotation.y = PI       -> points along (-X,  0) = 90° along front face
    //   rotation.y = PI*0.5   -> points along ( 0, -Z) = 90° along right face
    //   rotation.y = PI*0.75  -> points along (-X, -Z) = TRUE 135° inward diagonal into core!
    //   When 90° pries open: upper rotates toward +Z (PI*1.32), lower rotates toward +X (PI*0.18)
    const upperAngle90 = Math.PI + pry * 0.98;
    const lowerAngle90 = Math.PI * 0.5 - pry * 0.98;
    const upperAngle135 = Math.PI * 0.80;
    const lowerAngle135 = Math.PI * 0.70;

    const uAng = lerp(upperAngle90, upperAngle135, hm);
    const lAng = lerp(lowerAngle90, lowerAngle135, hm);

    for (const s of stirrupEntries) {
      s.tailUpper.rotation.y = uAng;
      s.tailLower.rotation.y = lAng;
      // Subtle radial opening on whole stirrup when 90° fails
      const radExpand = 1.0 + pry * 0.055 * (1 - hm);
      s.sg.scale.set(radExpand, 1, radExpand);
    }

    // Color feedback: vermilion warning when 90° pries open -> vivid sage-teal lock when 135° engages
    if (hm < 0.5) {
      const fAmt = clamp(pry * 1.15, 0.18, 0.92);
      hookMat.color.copy(baseRebarCol).lerp(failRed, fAmt);
      hookMat.emissive.copy(failRed);
      hookMat.emissiveIntensity = fAmt * 0.36;
    } else {
      const lockStrength = clamp((hm - 0.5) * 2, 0, 1);
      hookMat.color.copy(baseRebarCol).lerp(safeTeal, lockStrength * 0.92);
      hookMat.emissive.copy(safeTeal);
      hookMat.emissiveIntensity = lockStrength * 0.42;
    }

    // Ring Balk descends cleanly onto top of column
    ringBalkGroup.visible = ringBalkDrop > 0.01;
    const rbP = springSettle(ringBalkDrop * 1.5);
    ringBalkGroup.position.y = 0.74 + (1 - rbP) * 1.15;
    rbConcrete.visible = ringBalkDrop > 0.35;
    rbConcrete.scale.setScalar(clamp((ringBalkDrop - 0.35) / 0.55, 0.01, 1));
  }

  return {
    root,
    update,
  };
}
