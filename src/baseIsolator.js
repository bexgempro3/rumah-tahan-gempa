import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { DIM, clamp, lerp, smoothstep } from "./constants.js";

/**
 * Create a clean 270° cutaway cylindrical disk (with flat interior cutaway walls!)
 * so the 90° front-right quadrant is open to expose the internal Lead Core and
 * alternating Vulcanized Rubber + Satin Steel Shim laminations cleanly with zero holes.
 */
function makeCutawayRing(innerR, outerR, height, mat) {
  const shape = new THREE.Shape();
  // 270-degree arc from PI/2 (back/top in 2D) around to 2*PI (leaving quadrant 0..PI/2 cut open!)
  const startA = Math.PI * 0.5;
  const endA = Math.PI * 2.0;
  shape.absarc(0, 0, outerR, startA, endA, false);
  if (innerR > 0.001) {
    shape.lineTo(innerR, 0);
    shape.absarc(0, 0, innerR, endA, startA, true);
    shape.lineTo(0, outerR);
  } else {
    shape.lineTo(0, 0);
    shape.closePath();
  }

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: height,
    bevelEnabled: true,
    bevelThickness: 0.003,
    bevelSize: 0.003,
    bevelSegments: 1,
    curveSegments: 32,
  });
  // Orient extrusion along +Y axis, centered at y=0; rotate so missing 90° quadrant faces front-right (+X, +Z)!
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, -height * 0.5, 0);
  // After rotateX(-PI/2), 2D (x, y) -> 3D (x, 0, -y), so 0..PI/2 gap sits in (+X, -Z).
  // Rotate around Y by -PI/2 so the open 90° cutaway window faces squarely toward (+X, +Z) camera!
  geo.rotateY(-Math.PI / 2);

  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/**
 * Hero Macro Asset (S10 & Asset QA): Lead-Rubber Seismic Base Isolator Cutaway Chamber.
 * - Lower oscillating bedrock & steel anchor plate thrashing aggressively with ground S-waves.
 * - 11 laminated alternating layers (6 black vulcanized rubber + 5 satin steel shims) +
 *   central matte lead core sliced open 90° to show authentic physical lateral shear deformation.
 * - Upper isolated superstructure floor slab + ceramic bowl with translucent water & brass plumb-bob
 *   remaining remarkably calm above violent ground motion!
 */
export function createBaseIsolator(mats) {
  const root = new THREE.Group();
  root.name = "baseIsolator";

  // Fixed studio machine base rails beneath the moving lower plinth
  const railGeo = new RoundedBoxGeometry(2.6, 0.10, 0.22, 2, 0.014);
  for (const rz of [-0.62, 0.62]) {
    const r = new THREE.Mesh(railGeo, mats.brushedSteel);
    r.position.set(0, -0.78, rz);
    r.receiveShadow = true;
    root.add(r);
  }

  // 1. Lower Oscillating Ground & Hydraulic Plinth
  const lowerGroup = new THREE.Group();
  root.add(lowerGroup);

  const bedrockMats = [
    mats.soilSide,
    mats.soilSide,
    mats.soilTop,
    mats.soilSide,
    mats.soilSide,
    mats.soilSide,
  ];
  const bedrockBlock = new THREE.Mesh(
    new THREE.BoxGeometry(1.75, 0.34, 1.55),
    bedrockMats
  );
  bedrockBlock.position.y = -0.56;
  bedrockBlock.castShadow = true;
  bedrockBlock.receiveShadow = true;
  lowerGroup.add(bedrockBlock);

  const lowerPlate = new THREE.Mesh(
    new THREE.CylinderGeometry(0.54, 0.56, 0.075, 32),
    mats.brushedSteel
  );
  lowerPlate.position.y = -0.35;
  lowerPlate.castShadow = true;
  lowerPlate.receiveShadow = true;
  lowerGroup.add(lowerPlate);

  // 8 Brass anchor bolts around lower flange perimeter
  const boltGeo = new THREE.CylinderGeometry(0.026, 0.026, 0.045, 6);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.2;
    const b = new THREE.Mesh(boltGeo, mats.brass);
    b.position.set(Math.cos(a) * 0.47, -0.305, Math.sin(a) * 0.47);
    lowerGroup.add(b);
  }

  // Horizontal hydraulic driver bar bolted to left edge of lower plinth
  const driverRod = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.65, 16), mats.chrome);
  driverRod.rotation.z = Math.PI / 2;
  driverRod.position.set(-1.12, -0.56, 0);
  lowerGroup.add(driverRod);

  // 2. Laminated Lead-Rubber Bearing (6 Rubber layers + 5 Steel shims + 11 Central Lead Core segments)
  const bearingGroup = new THREE.Group();
  root.add(bearingGroup);

  const bearingBottomY = -0.312;
  const bearingH = 0.56;
  const LAYER_COUNT = 11; // 0,2,4,6,8,10 = rubber; 1,3,5,7,9 = satin steel shims
  const rubberH = 0.068;
  const shimH = 0.028;
  const totalStack = 6 * rubberH + 5 * shimH; // 0.548m
  const layers = [];

  let curY = bearingBottomY;
  for (let i = 0; i < LAYER_COUNT; i++) {
    const isRubber = (i % 2) === 0;
    const h = isRubber ? rubberH : shimH;
    const centerY = curY + h * 0.5;
    const frac = (centerY - bearingBottomY) / totalStack;

    const layerPivot = new THREE.Group();
    layerPivot.position.y = centerY;
    bearingGroup.add(layerPivot);

    // Outer 270° laminated ring (rubber outer radius slightly proud of steel shims!)
    const ringOuter = isRubber ? 0.415 : 0.402;
    const ringMesh = makeCutawayRing(0.135, ringOuter, h - 0.004, isRubber ? mats.rubber : mats.steelShim);
    layerPivot.add(ringMesh);

    // Inner central solid Lead Core segment (also 270° cutaway + exposed bright matte lead core face!)
    const coreMesh = makeCutawayRing(0, 0.130, h - 0.002, mats.leadCore);
    layerPivot.add(coreMesh);

    layers.push({ pivot: layerPivot, baseY: centerY, frac, isRubber });
    curY += h;
  }

  const bearingTopY = curY; // ~0.236

  // 3. Upper Isolated Superstructure Slab + Inertial Proof Ceramic Water Bowl & Brass Plumb-Bob
  const upperGroup = new THREE.Group();
  root.add(upperGroup);

  const upperPlate = new THREE.Mesh(
    new THREE.CylinderGeometry(0.54, 0.54, 0.075, 32),
    mats.brushedSteel
  );
  upperPlate.position.y = bearingTopY + 0.038;
  upperPlate.castShadow = true;
  upperPlate.receiveShadow = true;
  upperGroup.add(upperPlate);

  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.2;
    const b = new THREE.Mesh(boltGeo, mats.brass);
    b.position.set(Math.cos(a) * 0.47, bearingTopY + 0.082, Math.sin(a) * 0.47);
    upperGroup.add(b);
  }

  // Concrete building foundation slab & oak interior floor slice riding on upper flange
  const upperSlab = new THREE.Mesh(
    new RoundedBoxGeometry(1.62, 0.20, 1.44, 3, 0.02),
    mats.concrete
  );
  upperSlab.position.y = bearingTopY + 0.18;
  upperSlab.castShadow = true;
  upperSlab.receiveShadow = true;
  upperGroup.add(upperSlab);

  const woodSlice = new THREE.Mesh(
    new RoundedBoxGeometry(1.48, 0.035, 1.30, 2, 0.008),
    mats.woodFloor
  );
  woodSlice.position.y = bearingTopY + 0.296;
  woodSlice.receiveShadow = true;
  upperGroup.add(woodSlice);

  // Corner architectural stub walls framing the calm upper room
  const stubWallBack = new THREE.Mesh(new RoundedBoxGeometry(1.48, 0.56, 0.12, 2, 0.012), mats.brickWall);
  stubWallBack.position.set(0, bearingTopY + 0.59, -0.59);
  stubWallBack.castShadow = true;
  stubWallBack.receiveShadow = true;
  upperGroup.add(stubWallBack);

  const stubCol = new THREE.Mesh(new RoundedBoxGeometry(0.18, 0.62, 0.18, 2, 0.014), mats.concrete);
  stubCol.position.set(-0.65, bearingTopY + 0.62, -0.56);
  stubCol.castShadow = true;
  upperGroup.add(stubCol);

  // Hero Ceramic Water Bowl right in front-center of upper isolated floor!
  const bowlPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.13, 0.0),
    new THREE.Vector2(0.21, 0.075),
    new THREE.Vector2(0.235, 0.175),
    new THREE.Vector2(0.212, 0.175),
    new THREE.Vector2(0.19, 0.082),
    new THREE.Vector2(0.11, 0.024),
    new THREE.Vector2(0.0, 0.024),
  ];
  const bowl = new THREE.Mesh(new THREE.LatheGeometry(bowlPts, 32), mats.ceramic);
  bowl.position.set(0.04, bearingTopY + 0.314, 0.06);
  bowl.castShadow = true;
  bowl.receiveShadow = true;
  upperGroup.add(bowl);

  const waterDisk = new THREE.Mesh(new THREE.CircleGeometry(0.196, 28), mats.water);
  waterDisk.rotation.x = -Math.PI / 2;
  waterDisk.position.set(0.04, bearingTopY + 0.445, 0.06);
  upperGroup.add(waterDisk);

  // Subtle concentric ripple ring on water surface
  const rippleRing = new THREE.Mesh(
    new THREE.RingGeometry(0.06, 0.075, 28),
    new THREE.MeshBasicMaterial({ color: 0xD8EEF6, transparent: true, opacity: 0.45, side: THREE.DoubleSide })
  );
  rippleRing.rotation.x = -Math.PI / 2;
  rippleRing.position.set(0.04, bearingTopY + 0.448, 0.06);
  upperGroup.add(rippleRing);

  /**
   * Update Base Isolator shear physics deterministically.
   * @param {object} state
   *   - groundX: violent lateral shift of lower bedrock plinth (-0.28..0.28m)
   *   - dampingRatio: fraction of motion transmitted to upper slab (default 0.12 = 88% isolated!)
   *   - phase: continuous time phase for subtle water micro-ripple
   */
  function update({
    groundX = 0,
    dampingRatio = 0.12,
    phase = 0,
  } = {}) {
    const gx = clamp(groundX, -0.32, 0.32);
    const topX = gx * dampingRatio;

    lowerGroup.position.x = gx;
    upperGroup.position.x = topX;

    // Slight vertical height drop under large horizontal shear (authentic rubber shear kinematics)
    const shearDisp = gx - topX;
    const shearDrop = Math.min(0.025, shearDisp * shearDisp * 0.22);
    upperGroup.position.y = -shearDrop;

    // Smooth S-curve lateral shear across all 11 rubber/steel/lead laminations
    for (let i = 0; i < layers.length; i++) {
      const ly = layers[i];
      const s = smoothstep(0, 1, ly.frac);
      ly.pivot.position.x = lerp(gx, topX, s);
      ly.pivot.position.y = ly.baseY - shearDrop * ly.frac;
      // Subtle local shear tilt on rubber layers only (steel shims stay near horizontal!)
      ly.pivot.rotation.z = ly.isRubber ? shearDisp * 0.18 : shearDisp * 0.04;
    }

    // Gentle micro-ripple in water bowl proving calm isolated upper floor!
    const calmTilt = topX * 0.22;
    waterDisk.rotation.x = -Math.PI / 2 + Math.sin(phase * 4.5) * Math.abs(topX) * 0.18;
    waterDisk.rotation.y = calmTilt;
    const ripScale = 0.55 + ((phase * 0.65) % 1.0) * 1.45;
    rippleRing.scale.setScalar(ripScale);
    rippleRing.material.opacity = clamp((1 - ((phase * 0.65) % 1.0)) * (0.18 + Math.abs(topX) * 4.0), 0.04, 0.42);
  }

  return {
    root,
    update,
  };
}
