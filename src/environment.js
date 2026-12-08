import * as THREE from "three";
import { DIM, PALETTE, mulberry32 } from "./constants.js";

/**
 * Sunlit Architectural Maquette Studio environment:
 * - Procedural Studio PMREM IBL (warm overhead softbox + cool daylight window + limestone bounce)
 * - Smooth cyclorama gradient dome (warm alabaster -> limestone horizon)
 * - Limestone studio drafting floor receiving crisp PCFSoft shadows
 * - Floating sunlit studio dust motes (InstancedMesh, purely deterministic from t)
 */
export function createEnvironment(renderer, scene, mats) {
  // 1. Procedural Studio IBL via PMREMGenerator
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0xE8E2D6);

  // Warm overhead softbox panel
  const topBox = new THREE.Mesh(
    new THREE.PlaneGeometry(14, 14),
    new THREE.MeshBasicMaterial({ color: 0xFFF7E8, side: THREE.DoubleSide })
  );
  topBox.position.set(0, 8, 0);
  topBox.rotation.x = Math.PI / 2;
  envScene.add(topBox);

  // Cool studio north-window fill panel
  const sideBox = new THREE.Mesh(
    new THREE.PlaneGeometry(12, 8),
    new THREE.MeshBasicMaterial({ color: 0xDCEAF8, side: THREE.DoubleSide })
  );
  sideBox.position.set(-9, 3, 4);
  sideBox.lookAt(0, 1, 0);
  envScene.add(sideBox);

  // Warm accent bounce card on key side
  const keyCard = new THREE.Mesh(
    new THREE.PlaneGeometry(10, 7),
    new THREE.MeshBasicMaterial({ color: 0xFFEAD0, side: THREE.DoubleSide })
  );
  keyCard.position.set(9, 4, 6);
  keyCard.lookAt(0, 1, 0);
  envScene.add(keyCard);

  // Limestone floor bounce
  const floorBounce = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 24),
    new THREE.MeshBasicMaterial({ color: 0xCFC6B6, side: THREE.DoubleSide })
  );
  floorBounce.position.set(0, -5, 0);
  floorBounce.rotation.x = -Math.PI / 2;
  envScene.add(floorBounce);

  const envRT = pmrem.fromScene(envScene, 0.04);
  scene.environment = envRT.texture;
  scene.environmentIntensity = 0.85;
  pmrem.dispose();

  // 2. Cyclorama Gradient Dome
  const skyGeo = new THREE.SphereGeometry(38, 32, 24);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTop: { value: new THREE.Color(PALETTE.bgTop) },
      uMid: { value: new THREE.Color(PALETTE.bgMid) },
      uBot: { value: new THREE.Color(PALETTE.bgFloor) },
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 uTop;
      uniform vec3 uMid;
      uniform vec3 uBot;
      varying vec3 vWorldPos;
      void main() {
        float h = normalize(vWorldPos).y;
        vec3 col = mix(uBot, uMid, smoothstep(-0.22, 0.12, h));
        col = mix(col, uTop, smoothstep(0.12, 0.65, h));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  scene.add(skyDome);

  scene.fog = new THREE.FogExp2(0xE6DFD2, 0.018);

  // 3. Studio Limestone Floor
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(42, 42), mats.studioFloor);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = DIM.STUDIO_FLOOR_Y;
  floor.receiveShadow = true;
  scene.add(floor);

  // 4. Three-Point Studio Daylight Rig
  const hemi = new THREE.HemisphereLight(0xF0F5FA, 0xC6BBA5, 0.80);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight(0xFFF4E0, 2.55);
  keyLight.position.set(6.5, 9.8, 7.2);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.near = 1.0;
  keyLight.shadow.camera.far = 26.0;
  const sBound = 5.4;
  keyLight.shadow.camera.left = -sBound;
  keyLight.shadow.camera.right = sBound;
  keyLight.shadow.camera.top = sBound;
  keyLight.shadow.camera.bottom = -sBound;
  keyLight.shadow.bias = -0.0004;
  keyLight.shadow.normalBias = 0.025;
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0xD8E8FA, 0.68);
  rimLight.position.set(-7.5, 5.2, -6.0);
  scene.add(rimLight);

  // Soft warm fill from front-left to keep cutaway rebar interiors readable
  const fillLight = new THREE.DirectionalLight(0xFFEEDB, 0.42);
  fillLight.position.set(-5.0, 2.8, 6.5);
  scene.add(fillLight);

  // 5. Drifting Sunlit Studio Dust Motes (kept tiny & outside macro close-up corridors!)
  const MOTE_COUNT = 64;
  const rng = mulberry32(909);
  const moteData = Array.from({ length: MOTE_COUNT }, () => {
    // Keep motes in outer architectural atmosphere ring (r = 2.0..5.2m) so none photobomb macro close-ups
    const ang = rng() * Math.PI * 2;
    const rad = 2.1 + rng() * 3.2;
    return {
      x0: Math.cos(ang) * rad,
      y0: -0.6 + rng() * 4.8,
      z0: Math.sin(ang) * rad,
      ampX: 0.06 + rng() * 0.12,
      ampY: 0.05 + rng() * 0.10,
      freq: 0.16 + rng() * 0.28,
      phase: rng() * Math.PI * 2,
      scale: 0.0032 + rng() * 0.0042,
    };
  });

  const moteGeo = new THREE.SphereGeometry(1, 6, 6);
  const moteMat = new THREE.MeshBasicMaterial({
    color: 0xFFF8E8,
    transparent: true,
    opacity: 0.26,
    depthWrite: false,
  });
  const motes = new THREE.InstancedMesh(moteGeo, moteMat, MOTE_COUNT);
  motes.frustumCulled = false;
  scene.add(motes);

  const dummy = new THREE.Object3D();

  function update(t) {
    // Subtle organic key-light drift simulating sunlit studio window over time
    const sunDrift = Math.sin(t * 0.07) * 0.45;
    keyLight.position.set(6.5 + sunDrift, 9.8, 7.2 - sunDrift * 0.4);

    for (let i = 0; i < MOTE_COUNT; i++) {
      const m = moteData[i];
      dummy.position.set(
        m.x0 + Math.sin(t * m.freq + m.phase) * m.ampX,
        m.y0 + Math.cos(t * m.freq * 0.72 + m.phase) * m.ampY + ((t * 0.015 + m.phase) % 0.6) - 0.3,
        m.z0 + Math.cos(t * m.freq * 0.85 + m.phase * 1.3) * m.ampX * 0.7
      );
      dummy.scale.setScalar(m.scale);
      dummy.updateMatrix();
      motes.setMatrixAt(i, dummy.matrix);
    }
    motes.instanceMatrix.needsUpdate = true;
  }

  return {
    keyLight,
    rimLight,
    hemi,
    floor,
    motes,
    update,
  };
}
