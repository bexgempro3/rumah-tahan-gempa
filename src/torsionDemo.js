import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { PALETTE, clamp } from "./constants.js";

/**
 * Sub-Beat Hero Stage (S6b): Symmetric Square Plan vs L-Shaped Asymmetric Torsion Comparison.
 * Stacked vertically (front/back stepped in 9:16 portrait angled top-down view) on a
 * brushed steel test plate:
 * - Upper/Back: L-Shaped asymmetric plan twists violently (±16° yaw) with vermilion stress
 *   concentrated at the re-entrant inside corner!
 * - Lower/Front: Symmetric square plan translates smoothly in straight line with 0° twist!
 */
export function createTorsionDemo(mats) {
  const root = new THREE.Group();
  root.name = "torsionDemo";

  // Compact vertical-proportioned steel test base plate
  const plate = new THREE.Mesh(
    new RoundedBoxGeometry(2.70, 0.16, 4.30, 3, 0.02),
    mats.brushedSteel
  );
  plate.position.y = -0.08;
  plate.receiveShadow = true;
  plate.castShadow = true;
  root.add(plate);

  // Subtle brass divider line across center of plate
  const divider = new THREE.Mesh(
    new THREE.BoxGeometry(2.40, 0.015, 0.025),
    mats.brass
  );
  divider.position.y = 0.008;
  root.add(divider);

  // 1. TOP / BACK MODEL: L-Shaped Asymmetric Plan (prone to severe torsional twisting!)
  const lAnchor = new THREE.Group();
  lAnchor.position.set(0, 0, -1.08);
  root.add(lAnchor);

  // Eccentric center-of-rigidity pivot offset toward inside corner
  const lPivot = new THREE.Group();
  lPivot.position.set(-0.22, 0, -0.18);
  lAnchor.add(lPivot);

  const lWingA = new THREE.Mesh(new RoundedBoxGeometry(1.56, 0.68, 0.54, 2, 0.016), mats.concrete);
  lWingA.position.set(0.24, 0.34, -0.18);
  lWingA.castShadow = true;
  lWingA.receiveShadow = true;
  lPivot.add(lWingA);

  const lWingB = new THREE.Mesh(new RoundedBoxGeometry(0.54, 0.68, 1.38, 2, 0.016), mats.concrete);
  lWingB.position.set(-0.27, 0.34, 0.24);
  lWingB.castShadow = true;
  lWingB.receiveShadow = true;
  lPivot.add(lWingB);

  // Terracotta top slab accents
  const lRoofA = new THREE.Mesh(new RoundedBoxGeometry(1.48, 0.05, 0.46, 2, 0.01), mats.brickWall);
  lRoofA.position.set(0.24, 0.70, -0.18);
  lPivot.add(lRoofA);
  const lRoofB = new THREE.Mesh(new RoundedBoxGeometry(0.46, 0.05, 1.30, 2, 0.01), mats.brickWall);
  lRoofB.position.set(-0.27, 0.70, 0.24);
  lPivot.add(lRoofB);

  // Re-entrant inside corner stress beacon (vermilion pillar flashing when twisted!)
  const cornerStressMat = mats.stressRed.clone();
  const innerCorner = new THREE.Mesh(
    new RoundedBoxGeometry(0.18, 0.76, 0.18, 2, 0.015),
    cornerStressMat
  );
  innerCorner.position.set(0.03, 0.38, 0.12);
  lPivot.add(innerCorner);

  // 2. BOTTOM / FRONT MODEL: Symmetric Square Plan (balanced stiffness, ZERO torsion!)
  const sqAnchor = new THREE.Group();
  sqAnchor.position.set(0, 0, 1.08);
  root.add(sqAnchor);

  const sqPivot = new THREE.Group();
  sqAnchor.add(sqPivot);

  const sqBody = new THREE.Mesh(new RoundedBoxGeometry(1.32, 0.68, 1.32, 3, 0.018), mats.concrete);
  sqBody.position.y = 0.34;
  sqBody.castShadow = true;
  sqBody.receiveShadow = true;
  sqPivot.add(sqBody);

  const sqRoof = new THREE.Mesh(new RoundedBoxGeometry(1.22, 0.05, 1.22, 2, 0.01), mats.roofMetal);
  sqRoof.position.y = 0.70;
  sqPivot.add(sqRoof);

  // 4 Balanced sage-teal corner structural columns showing symmetric confinement
  const symColGeo = new RoundedBoxGeometry(0.15, 0.74, 0.15, 2, 0.012);
  for (const sx of [-0.60, 0.60]) {
    for (const sz of [-0.60, 0.60]) {
      const sc = new THREE.Mesh(symColGeo, mats.stressTeal);
      sc.position.set(sx, 0.37, sz);
      sqPivot.add(sc);
    }
  }

  /**
   * Update twin torsion test plate deterministically.
   * @param {number} waveX - lateral ground displacement (-0.25..0.25)
   */
  function update(waveX = 0) {
    const x = clamp(waveX, -0.28, 0.28);
    plate.position.x = x;

    // L-shaped asymmetric building violently twists in yaw because center of mass != center of rigidity!
    lAnchor.position.x = x;
    lPivot.rotation.y = -x * 1.45; // up to ±0.35 rad (~20°) unmistakable torsional twist!
    const stressAmt = clamp(Math.abs(x) * 4.5, 0, 1);
    innerCorner.scale.set(1 + stressAmt * 0.18, 1 + stressAmt * 0.08, 1 + stressAmt * 0.18);

    // Symmetric square glides purely linearly with ZERO twist!
    sqAnchor.position.x = x;
    sqPivot.rotation.y = 0;
    sqPivot.position.x = -x * 0.12; // tiny elastic sway only
  }

  return {
    root,
    update,
  };
}
