import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { DIM, PALETTE, clamp, mulberry32, smoothstep } from "./constants.js";

/**
 * Helper to create a clean beveled extruded wall polygon with world-space UVs
 * so pre-fractured X-shear wall pieces read seamlessly as one intact terracotta brick wall
 * until seismic shear pulls them apart.
 */
function makeWallPolygon(points2D, thickness, mat) {
  const shape = new THREE.Shape();
  points2D.forEach(([x, y], idx) => {
    if (idx === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  });
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: 0.006,
    bevelSize: 0.006,
    bevelSegments: 1,
  });
  geo.translate(0, 0, -thickness * 0.5);

  // Normalize world UVs so brick mortar courses align continuously across fracture seams
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    uv.setXY(i, pos.getX(i) * 0.42 + 0.5, pos.getY(i) * 0.48);
  }
  uv.needsUpdate = true;

  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/**
 * Hero Comparison Asset: Conventional Unreinforced Masonry House.
 * - Shallow disconnected stone footings (NO continuous sloof, NO tied columns, NO ring balk).
 * - Front & right walls pre-split along diagonal X-shear planes that open under seismic shear.
 * - Heavy clay tile gable roof exhibiting clear inertial lag and inward collapse.
 * - 110 instanced loose bricks + 30 expanding limestone dust puffs driven deterministically.
 */
export function createConventionalHouse(mats) {
  const root = new THREE.Group();
  root.name = "houseConventional";

  const W = DIM.HOUSE_W;
  const D = DIM.HOUSE_D;
  const H = DIM.COL_H + 0.18; // wall height = 2.30m
  const WT = 0.16;            // unreinforced brick wall thickness
  const slabH = 0.14;

  // 1. Disconnected shallow stone corner blocks (no continuous sloof!)
  const footGeo = new RoundedBoxGeometry(0.42, 0.16, 0.42, 2, 0.02);
  for (const fx of [-W * 0.46, W * 0.46]) {
    for (const fz of [-D * 0.46, D * 0.46]) {
      const ft = new THREE.Mesh(footGeo, mats.stoneFooting);
      ft.position.set(fx, -0.04, fz);
      ft.receiveShadow = true;
      root.add(ft);
    }
  }

  // Simple thin floor slab
  const slab = new THREE.Mesh(
    new RoundedBoxGeometry(W + 0.06, slabH, D + 0.06, 2, 0.012),
    mats.concreteDark
  );
  slab.position.y = slabH * 0.5;
  slab.receiveShadow = true;
  slab.castShadow = true;
  root.add(slab);

  const floorWood = new THREE.Mesh(new THREE.BoxGeometry(W - 0.24, 0.02, D - 0.24), mats.woodFloor);
  floorWood.position.y = slabH + 0.012;
  floorWood.receiveShadow = true;
  root.add(floorWood);

  // 2. Front Wall (split into 4 diagonal X-shear wedges + recessed doorway/window accent)
  const frontGroup = new THREE.Group();
  frontGroup.position.set(0, slabH, D * 0.5 - WT * 0.5);
  root.add(frontGroup);

  const hw = W * 0.5;
  const hh = H * 0.5;
  const frontWedges = [
    // Bottom triangle wedge (stays more anchored)
    { mesh: makeWallPolygon([[-hw, 0], [hw, 0], [0, hh]], WT, mats.brickWall), dir: [0, 0, 0.08], rot: [0.06, 0, 0] },
    // Left wedge (splits left & out)
    { mesh: makeWallPolygon([[-hw, 0], [0, hh], [-hw, H]], WT, mats.brickWall), dir: [-0.26, -0.05, 0.22], rot: [0.16, -0.14, 0.22] },
    // Right wedge (splits right & out)
    { mesh: makeWallPolygon([[hw, 0], [hw, H], [0, hh]], WT, mats.brickWall), dir: [0.30, -0.06, 0.26], rot: [0.18, 0.16, -0.24] },
    // Top wedge (drops inward under roof weight)
    { mesh: makeWallPolygon([[-hw, H], [0, hh], [hw, H]], WT, mats.brickWall), dir: [0.04, -0.34, 0.14], rot: [0.34, 0.05, -0.08] },
  ];
  frontWedges.forEach((w) => frontGroup.add(w.mesh));

  // Crisp dark X-shear crack ribbons along front wall diagonals (scale/opacity reveal)
  const crackGroup = new THREE.Group();
  crackGroup.position.set(0, slabH + hh, D * 0.5 + 0.008);
  root.add(crackGroup);

  const diagLen = Math.hypot(W * 0.88, H * 0.88);
  const diagAngle = Math.atan2(H, W);
  const crackBars = [];
  for (const sign of [-1, 1]) {
    // Jagged stepped crack strip made from 5 micro segments
    const sub = new THREE.Group();
    sub.rotation.z = sign * diagAngle;
    for (let s = -2; s <= 2; s++) {
      const seg = new THREE.Mesh(
        new THREE.PlaneGeometry(diagLen * 0.21, 0.036),
        mats.crackDark
      );
      seg.position.set(s * diagLen * 0.195, ((s % 2) === 0 ? 0.022 : -0.022) * sign, 0);
      seg.rotation.z = ((s % 2) === 0 ? 0.14 : -0.14);
      sub.add(seg);
    }
    crackGroup.add(sub);
    crackBars.push(sub);
  }

  // Highlighted red stress outline along X-crack during diagnostic beat (S2)
  const crackGlowGroup = new THREE.Group();
  crackGlowGroup.position.set(0, slabH + hh, D * 0.5 + 0.012);
  root.add(crackGlowGroup);
  for (const sign of [-1, 1]) {
    const line = new THREE.Mesh(
      new THREE.PlaneGeometry(diagLen * 0.86, 0.026),
      mats.stressRed
    );
    line.rotation.z = sign * diagAngle;
    crackGlowGroup.add(line);
  }
  crackGlowGroup.visible = false;

  // Front framed window (attached to left wedge so it tilts naturally during failure)
  const winFrame = new THREE.Group();
  winFrame.position.set(-0.62, 1.15, WT * 0.5 + 0.006);
  const wfOut = new THREE.Mesh(new RoundedBoxGeometry(0.56, 0.68, 0.04, 2, 0.008), mats.windowFrame);
  const wfGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.58), mats.windowGlass);
  wfGlass.position.z = 0.022;
  winFrame.add(wfOut, wfGlass);
  frontWedges[1].mesh.add(winFrame);

  // 3. Right Side Wall (also split along X-shear so 3/4 angles show dramatic corner detachment!)
  const rightGroup = new THREE.Group();
  rightGroup.position.set(W * 0.5 - WT * 0.5, slabH, 0);
  rightGroup.rotation.y = Math.PI / 2;
  root.add(rightGroup);

  const hd = D * 0.5 - WT;
  const rightWedges = [
    { mesh: makeWallPolygon([[-hd, 0], [hd, 0], [0, hh]], WT, mats.brickWall), dir: [0, 0, 0.06], rot: [0.05, 0, 0] },
    { mesh: makeWallPolygon([[-hd, 0], [0, hh], [-hd, H]], WT, mats.brickWall), dir: [-0.22, -0.06, 0.28], rot: [0.22, -0.10, 0.16] },
    { mesh: makeWallPolygon([[hd, 0], [hd, H], [0, hh]], WT, mats.brickWall), dir: [0.22, -0.05, 0.22], rot: [0.18, 0.12, -0.16] },
    { mesh: makeWallPolygon([[-hd, H], [0, hh], [hd, H]], WT, mats.brickWall), dir: [0, -0.32, 0.15], rot: [0.30, 0, 0.06] },
  ];
  rightWedges.forEach((w) => rightGroup.add(w.mesh));

  // Right-wall dark X-crack
  const rightCrack = new THREE.Group();
  rightCrack.position.set(W * 0.5 + 0.008, slabH + hh, 0);
  rightCrack.rotation.y = Math.PI / 2;
  root.add(rightCrack);
  const rDiagLen = Math.hypot(D * 0.80, H * 0.84);
  const rDiagAng = Math.atan2(H, D);
  for (const sign of [-1, 1]) {
    const bar = new THREE.Mesh(new THREE.PlaneGeometry(rDiagLen, 0.032), mats.crackDark);
    bar.rotation.z = sign * rDiagAng;
    rightCrack.add(bar);
  }

  // 4. Left & Back Walls (hinged at bottom so they splay outward cleanly during collapse)
  const leftWallPivot = new THREE.Group();
  leftWallPivot.position.set(-W * 0.5 + WT * 0.5, slabH, 0);
  const leftWallMesh = new THREE.Mesh(new RoundedBoxGeometry(WT, H, D - WT * 2, 2, 0.01), mats.brickWall);
  leftWallMesh.position.y = H * 0.5;
  leftWallMesh.castShadow = true;
  leftWallMesh.receiveShadow = true;
  leftWallPivot.add(leftWallMesh);
  root.add(leftWallPivot);

  const backWallPivot = new THREE.Group();
  backWallPivot.position.set(0, slabH, -D * 0.5 + WT * 0.5);
  const backWallMesh = new THREE.Mesh(new RoundedBoxGeometry(W, H, WT, 2, 0.01), mats.brickWall);
  backWallMesh.position.y = H * 0.5;
  backWallMesh.castShadow = true;
  backWallMesh.receiveShadow = true;
  backWallPivot.add(backWallMesh);
  root.add(backWallPivot);

  // 5. Heavy Terracotta Clay Tile Gable Roof (massive top load -> drives fatal inertia!)
  const roofPivot = new THREE.Group();
  roofPivot.position.set(0, slabH + H, 0);
  root.add(roofPivot);

  const roofOverhangX = W * 0.5 + 0.24;
  const roofOverhangZ = D + 0.34;
  const ridgeH = DIM.ROOF_H + 0.06;
  const slopeLen = Math.hypot(roofOverhangX, ridgeH);
  const slopeAngle = Math.atan2(ridgeH, roofOverhangX);
  const slabThick = 0.16; // Deliberately thick & heavy clay/mortar roof

  const leftSlope = new THREE.Mesh(
    new RoundedBoxGeometry(slopeLen, slabThick, roofOverhangZ, 2, 0.015),
    mats.roofClay
  );
  leftSlope.position.set(-roofOverhangX * 0.5, ridgeH * 0.5, 0);
  leftSlope.rotation.z = slopeAngle;
  leftSlope.castShadow = true;
  leftSlope.receiveShadow = true;
  roofPivot.add(leftSlope);

  const rightSlope = new THREE.Mesh(
    new RoundedBoxGeometry(slopeLen, slabThick, roofOverhangZ, 2, 0.015),
    mats.roofClay
  );
  rightSlope.position.set(roofOverhangX * 0.5, ridgeH * 0.5, 0);
  rightSlope.rotation.z = -slopeAngle;
  rightSlope.castShadow = true;
  rightSlope.receiveShadow = true;
  roofPivot.add(rightSlope);

  // Heavy clay ridge cap beam
  const ridgeCap = new THREE.Mesh(
    new RoundedBoxGeometry(0.24, 0.16, roofOverhangZ + 0.04, 2, 0.025),
    mats.roofClay
  );
  ridgeCap.position.set(0, ridgeH + 0.04, 0);
  ridgeCap.castShadow = true;
  roofPivot.add(ridgeCap);

  // Brick gable end triangles (gunungan bata berat!)
  const gableFront = makeWallPolygon(
    [[-W * 0.49, 0], [W * 0.49, 0], [0, ridgeH - 0.04]],
    WT,
    mats.brickWall
  );
  gableFront.position.z = D * 0.5 - WT * 0.5;
  roofPivot.add(gableFront);

  const gableBack = makeWallPolygon(
    [[-W * 0.49, 0], [W * 0.49, 0], [0, ridgeH - 0.04]],
    WT,
    mats.brickWall
  );
  gableBack.position.z = -D * 0.5 + WT * 0.5;
  roofPivot.add(gableBack);

  // 6. Deterministic Tumbling Loose Bricks (110 InstancedMesh bricks)
  const DEBRIS_COUNT = 110;
  const rng = mulberry32(4141);
  const brickGeo = new RoundedBoxGeometry(0.19, 0.075, 0.095, 1, 0.008);
  const debrisMesh = new THREE.InstancedMesh(brickGeo, mats.brickSingle, DEBRIS_COUNT);
  debrisMesh.castShadow = true;
  debrisMesh.receiveShadow = true;
  debrisMesh.frustumCulled = false;

  const debrisSeeds = [];
  const tmpCol = new THREE.Color();
  for (let i = 0; i < DEBRIS_COUNT; i++) {
    const face = i % 3; // 0: front X-crack, 1: right corner, 2: roof eave scatter
    let x0, y0, z0, vx, vy, vz;
    if (face === 0) {
      x0 = (rng() - 0.5) * W * 0.85;
      y0 = 0.55 + rng() * 1.85;
      z0 = D * 0.5 + 0.04;
      vx = (rng() - 0.5) * 1.4 + Math.sign(x0) * 0.5;
      vy = 0.4 + rng() * 1.1;
      vz = 0.75 + rng() * 1.35;
    } else if (face === 1) {
      x0 = W * 0.5 + 0.04;
      y0 = 0.65 + rng() * 1.75;
      z0 = (rng() - 0.5) * D * 0.85;
      vx = 0.75 + rng() * 1.4;
      vy = 0.35 + rng() * 1.0;
      vz = (rng() - 0.5) * 1.2;
    } else {
      x0 = (rng() - 0.5) * W * 1.05;
      y0 = slabH + H + rng() * 0.6;
      z0 = (rng() - 0.5) * D * 1.05;
      vx = (rng() - 0.5) * 2.0;
      vy = 0.2 + rng() * 0.9;
      vz = (rng() - 0.5) * 1.8 + 0.4;
    }

    debrisSeeds.push({
      x0, y0, z0, vx, vy, vz,
      rx: (rng() - 0.5) * 9,
      ry: (rng() - 0.5) * 9,
      rz: (rng() - 0.5) * 9,
      delay: rng() * 0.45,
      scale: 0.75 + rng() * 0.45,
    });

    // Proper sRGB -> linear terracotta color matching brickWall texture!
    tmpCol.setHex(PALETTE.terracotta);
    tmpCol.offsetHSL((rng() - 0.5) * 0.02, (rng() - 0.5) * 0.08, (rng() - 0.5) * 0.08);
    debrisMesh.setColorAt(i, tmpCol);
  }
  debrisMesh.instanceColor.needsUpdate = true;
  root.add(debrisMesh);

  // 7. Fine Limestone Mortar & Plaster Crumble Chips (110 InstancedMesh 3D grains — 100% GTAOPass-safe!)
  const CRUMB_COUNT = 110;
  const crumbGeo = new THREE.DodecahedronGeometry(0.036, 0);
  const crumbMat = new THREE.MeshStandardMaterial({ color: 0xDDD6C8, roughness: 0.96, metalness: 0.0 });
  const crumbMesh = new THREE.InstancedMesh(crumbGeo, crumbMat, CRUMB_COUNT);
  crumbMesh.castShadow = false;
  crumbMesh.receiveShadow = true;
  crumbMesh.frustumCulled = false;

  const crumbSeeds = Array.from({ length: CRUMB_COUNT }, (_, i) => {
    const a = (i / CRUMB_COUNT) * Math.PI * 2 + rng() * 0.4;
    const rad = 0.35 + rng() * 1.15;
    return {
      x0: Math.cos(a) * rad,
      y0: 0.45 + rng() * 1.95,
      z0: Math.sin(a) * rad + 0.30,
      vx: Math.cos(a) * (0.65 + rng() * 1.25),
      vy: 0.35 + rng() * 1.15,
      vz: Math.sin(a) * (0.65 + rng() * 1.25),
      rx: (rng() - 0.5) * 12,
      ry: (rng() - 0.5) * 12,
      delay: rng() * 0.42,
      scale: 0.55 + rng() * 1.15,
    };
  });
  root.add(crumbMesh);

  const dummy = new THREE.Object3D();

  /**
   * Update conventional house damage state deterministically.
   * @param {object} state
   *   - roofLagX: inertial lateral lag of heavy roof relative to shifting ground (-0.35..0.35)
   *   - crackAmount: 0..1 diagonal X-shear crack severity
   *   - crackHighlight: 0..1 red diagnostic emphasis on X-crack (S2)
   *   - collapse: 0..1 progressive structural collapse & debris ejection
   *   - debrisTime: seconds elapsed since collapse onset (for parabolic gravity flight)
   */
  function update({
    roofLagX = 0,
    crackAmount = 0,
    crackHighlight = 0,
    collapse = 0,
    debrisTime = 0,
  } = {}) {
    const c = clamp(crackAmount, 0, 1);
    const col = clamp(collapse, 0, 1);

    // X-crack wedges separate progressively as shear & collapse grow
    const spread = c * 0.14 + col * 1.15;
    for (const w of frontWedges) {
      w.mesh.position.set(
        w.dir[0] * spread + roofLagX * 0.18,
        w.dir[1] * spread,
        w.dir[2] * spread
      );
      w.mesh.rotation.set(w.rot[0] * col * 1.35, w.rot[1] * spread, w.rot[2] * spread);
    }
    for (const w of rightWedges) {
      w.mesh.position.set(
        w.dir[0] * spread,
        w.dir[1] * spread,
        w.dir[2] * spread
      );
      w.mesh.rotation.set(w.rot[0] * col * 1.35, w.rot[1] * spread, w.rot[2] * spread);
    }

    // Side & back walls splay outward as corners detach
    leftWallPivot.rotation.z = col * 0.38 + c * 0.04;
    backWallPivot.rotation.x = -col * 0.28 - c * 0.03;

    // Dark X-crack fissures grow cleanly from center outward
    crackGroup.visible = c > 0.02 && col < 0.72;
    if (crackGroup.visible) {
      const cs = clamp(c * 1.2, 0.05, 1.0);
      crackGroup.scale.set(cs, cs, 1);
      crackGroup.position.x = roofLagX * 0.22;
    }
    rightCrack.visible = c > 0.06 && col < 0.72;
    if (rightCrack.visible) {
      const rcs = clamp((c - 0.05) * 1.25, 0.05, 1.0);
      rightCrack.scale.set(rcs, rcs, 1);
    }
    crackGlowGroup.visible = crackHighlight > 0.04 && col < 0.5;
    if (crackGlowGroup.visible) {
      crackGlowGroup.scale.setScalar(clamp(crackHighlight, 0.1, 1.0));
      crackGlowGroup.position.x = roofLagX * 0.22;
    }

    // Heavy Roof: shows dramatic inertial lag first, then caves down & pitches sideways on collapse!
    const roofDrop = smoothstep(0.08, 0.95, col) * 1.38;
    roofPivot.position.set(
      roofLagX + col * 0.18,
      slabH + H - roofDrop,
      col * 0.14
    );
    roofPivot.rotation.set(
      col * 0.26,
      col * 0.08,
      -roofLagX * 0.22 - col * 0.30
    );

    // Split roof slabs slightly at ridge when caving in
    leftSlope.position.x = -roofOverhangX * 0.5 - col * 0.14;
    rightSlope.position.x = roofOverhangX * 0.5 + col * 0.12;
    leftSlope.rotation.z = slopeAngle - col * 0.24;
    rightSlope.rotation.z = -slopeAngle + col * 0.18;

    // Deterministic gravity-driven tumbling brick debris
    const showDebris = col > 0.02 || debrisTime > 0.01;
    debrisMesh.visible = showDebris;
    if (showDebris) {
      const g = 7.4;
      for (let i = 0; i < DEBRIS_COUNT; i++) {
        const d = debrisSeeds[i];
        const lt = Math.max(0, debrisTime - d.delay);
        if (lt <= 0.001) {
          dummy.scale.setScalar(0.0001);
          dummy.position.set(0, -10, 0);
        } else {
          let x = d.x0 + d.vx * lt;
          let y = d.y0 + d.vy * lt - 0.5 * g * lt * lt;
          let z = d.z0 + d.vz * lt;
          // Ground floor collision bounce at y = 0.045 (on top of soil/slab)
          if (y < 0.045) {
            y = 0.045;
            // Freeze horizontal slide shortly after impact
            const tHit = (d.vy + Math.sqrt(Math.max(0.01, d.vy * d.vy + 2 * g * Math.max(0, d.y0 - 0.045)))) / g;
            const slide = Math.min(lt - tHit, 0.35);
            x = d.x0 + d.vx * (tHit + slide * 0.35);
            z = d.z0 + d.vz * (tHit + slide * 0.35);
          }
          dummy.position.set(x, y, z);
          const spinT = Math.min(lt, 1.15);
          dummy.rotation.set(d.rx * spinT, d.ry * spinT, d.rz * spinT);
          dummy.scale.setScalar(d.scale);
        }
        dummy.updateMatrix();
        debrisMesh.setMatrixAt(i, dummy.matrix);
      }
      debrisMesh.instanceMatrix.needsUpdate = true;
    }

    // Fine limestone mortar & plaster crumb shower (pure 3D Mesh -> 100% immune to GTAOPass artifacts!)
    const showCrumbs = col > 0.04 && debrisTime > 0.01;
    crumbMesh.visible = showCrumbs;
    if (showCrumbs) {
      const g = 6.2;
      for (let i = 0; i < CRUMB_COUNT; i++) {
        const p = crumbSeeds[i];
        const lt = Math.max(0, debrisTime - p.delay);
        if (lt <= 0.001) {
          dummy.scale.setScalar(0.0001);
          dummy.position.set(0, -10, 0);
        } else {
          let x = p.x0 + p.vx * lt;
          let y = p.y0 + p.vy * lt - 0.5 * g * lt * lt;
          let z = p.z0 + p.vz * lt;
          if (y < 0.025) y = 0.025;
          dummy.position.set(x, y, z);
          dummy.rotation.set(p.rx * lt, p.ry * lt, i);
          dummy.scale.setScalar(p.scale);
        }
        dummy.updateMatrix();
        crumbMesh.setMatrixAt(i, dummy.matrix);
      }
      crumbMesh.instanceMatrix.needsUpdate = true;
    }
  }

  return {
    root,
    update,
  };
}
