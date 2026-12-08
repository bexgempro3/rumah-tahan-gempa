import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { GTAOPass } from "three/addons/postprocessing/GTAOPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";

import { PALETTE } from "./constants.js";
import { createTextures } from "./textures.js";
import { createMaterials } from "./materials.js";
import { createEnvironment } from "./environment.js";
import { createShakeTable } from "./shakeTable.js";
import { createConventionalHouse } from "./houseConventional.js";
import { createSeismicHouse } from "./houseSeismic.js";
import { createRebarJointHero } from "./rebarJointHero.js";
import { createBaseIsolator } from "./baseIsolator.js";
import { createTorsionDemo } from "./torsionDemo.js";
import { DUR, buildEvents, evaluateTimeline } from "./timeline.js";
import { createOverlay } from "./overlay.js";

async function boot() {
  await document.fonts.ready;

  const glCanvas = document.getElementById("gl");
  const ovCanvas = document.getElementById("overlay");

  const width = window.innerWidth || 720;
  const height = window.innerHeight || 1280;

  // 1. WebGL2 Renderer (ACES Filmic + sRGB + 2048px PCFSoft shadows)
  const renderer = new THREE.WebGLRenderer({
    canvas: glCanvas,
    antialias: true,
    powerPreference: "high-performance",
    preserveDrawingBuffer: true,
  });
  renderer.setPixelRatio(1);
  renderer.setSize(width, height, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.04;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(PALETTE.bgMid);

  const camera = new THREE.PerspectiveCamera(46, width / height, 0.1, 60.0);
  const camTop = new THREE.PerspectiveCamera(44, width / (height * 0.5), 0.1, 60.0);
  const camBot = new THREE.PerspectiveCamera(44, width / (height * 0.5), 0.1, 60.0);

  // 2. HDR MSAA Post-Processing Pipeline (RenderPass -> GTAOPass -> OutputPass)
  const rt = new THREE.WebGLRenderTarget(width, height, {
    type: THREE.HalfFloatType,
    samples: 4,
  });
  const composer = new EffectComposer(renderer, rt);
  const renderPass = new RenderPass(scene, camera);
  composer.addPass(renderPass);

  const gtaoPass = new GTAOPass(scene, camera, width, height);
  gtaoPass.output = GTAOPass.OUTPUT.Default;
  gtaoPass.updateGtaoMaterial({
    radius: 0.32,
    distanceExponent: 1.6,
    thickness: 0.9,
    scale: 1.15,
    samples: 8,
    distanceFallOff: 0.85,
  });
  gtaoPass.updatePdMaterial({
    lumaPhi: 10,
    depthPhi: 2,
    normalPhi: 3,
    radius: 3,
    radiusExponent: 1.5,
    rings: 2,
    samples: 8,
  });
  composer.addPass(gtaoPass);
  composer.addPass(new OutputPass());

  // 3. Textures, Materials & Sunlit Maquette Studio Environment
  const textures = createTextures();
  const mats = createMaterials(textures);
  const env = createEnvironment(renderer, scene, mats);

  // 4. Modular Stages & Hero Assets (toggled via group.visible for lean draw calls)
  const mainStage = new THREE.Group();
  const shakeTable = createShakeTable(mats);
  const houseConv = createConventionalHouse(mats);
  const houseSeis = createSeismicHouse(mats);
  shakeTable.surfaceMount.add(houseConv.root);
  shakeTable.surfaceMount.add(houseSeis.root);
  mainStage.add(shakeTable.root);
  scene.add(mainStage);

  const rebarStage = new THREE.Group();
  const rebarHero = createRebarJointHero(mats);
  rebarStage.add(rebarHero.root);
  rebarStage.visible = false;
  scene.add(rebarStage);

  const torsionStage = new THREE.Group();
  const torsionDemo = createTorsionDemo(mats);
  torsionStage.add(torsionDemo.root);
  torsionStage.visible = false;
  scene.add(torsionStage);

  const isolatorStage = new THREE.Group();
  const baseIsolator = createBaseIsolator(mats);
  isolatorStage.add(baseIsolator.root);
  isolatorStage.visible = false;
  scene.add(isolatorStage);

  // 5. Crisp 2D Editorial Overlay + WebVTT Subtitles
  const overlay = createOverlay(ovCanvas);
  overlay.resize(width, height);
  await overlay.loadSubtitles("/audio/subtitles.vtt");

  function setStageVisibility(stage) {
    mainStage.visible = stage === "main";
    rebarStage.visible = stage === "rebar";
    torsionStage.visible = stage === "torsion";
    isolatorStage.visible = stage === "isolator";
  }

  function applyCam(c, spec, aspect) {
    c.fov = spec.fov;
    c.aspect = aspect;
    c.position.set(spec.pos[0], spec.pos[1], spec.pos[2]);
    c.lookAt(spec.target[0], spec.target[1], spec.target[2]);
    c.updateProjectionMatrix();
  }

  // 6. Pure Deterministic Film Renderer: window.render(t)
  function renderFilm(t) {
    const st = evaluateTimeline(t);
    env.update(st.t);
    setStageVisibility(st.stage);

    if (st.stage === "main") {
      shakeTable.update(st.table);
      houseConv.update(st.conv);
      houseSeis.update(st.seis);
    } else if (st.stage === "rebar") {
      rebarHero.update(st.rebarHero);
    } else if (st.stage === "torsion") {
      torsionDemo.update(st.torsionX);
    } else if (st.stage === "isolator") {
      baseIsolator.update(st.isolator);
    }

    if (st.mode === "split") {
      // Top-vs-Bottom synchronized dual-viewport WebGL render
      const halfH = Math.floor(height * 0.5);
      renderer.setRenderTarget(null);
      renderer.autoClear = false;
      renderer.setScissorTest(false);
      renderer.clear(true, true, true);
      renderer.setScissorTest(true);

      // TOP HALF (screen top = WebGL y: halfH..height): Conventional Unreinforced House
      houseConv.root.visible = true;
      houseSeis.root.visible = false;
      applyCam(camTop, st.camTop, width / (height - halfH));
      renderer.setViewport(0, halfH, width, height - halfH);
      renderer.setScissor(0, halfH, width, height - halfH);
      renderer.render(scene, camTop);

      // BOTTOM HALF (screen bottom = WebGL y: 0..halfH): Earthquake-Resistant Ductile House
      houseConv.root.visible = false;
      houseSeis.root.visible = true;
      applyCam(camBot, st.camBot, width / halfH);
      renderer.setViewport(0, 0, width, halfH);
      renderer.setScissor(0, 0, width, halfH);
      renderer.render(scene, camBot);

      renderer.setScissorTest(false);
      renderer.setViewport(0, 0, width, height);
      renderer.autoClear = true;
    } else {
      houseConv.root.visible = st.showConv;
      houseSeis.root.visible = st.showSeis;
      applyCam(camera, st.cam, width / height);
      composer.render();
    }

    overlay.render(st.overlay);
  }

  // 7. Neutral-Light Studio Asset QA Viewer: window.renderAsset(asset, view)
  function renderAsset(asset, view = "three-quarter") {
    env.update(0);
    overlay.render(null);

    const viewPresets = {
      houseSeismic: {
        stage: "main",
        setup: () => {
          shakeTable.update({ dx: 0, dy: 0, dz: 0, wavePhase: 0, pEnv: 0, sEnv: 0, accelG: 0, trenchOpen: 0 });
          houseConv.root.visible = false;
          houseSeis.root.visible = true;
          houseSeis.update({ cutaway: 0.92, denseHighlight: 0.45, tensionAmt: 0.25, compressAmt: 0.15 });
        },
        cams: {
          front: { pos: [0.0, 1.55, 6.2], target: [0, 1.15, 0], fov: 44 },
          "three-quarter": { pos: [4.2, 2.35, 5.1], target: [0, 1.1, 0], fov: 44 },
          side: { pos: [6.0, 1.55, 0.2], target: [0, 1.15, 0], fov: 44 },
          detail: { pos: [2.5, 1.75, 2.45], target: [0.85, 1.35, 0.72], fov: 36 },
        },
      },
      rebarJoint: {
        stage: "rebar",
        setup: () => {
          rebarHero.update({
            hookMode: view === "front" ? 0 : 1,
            pryOpen: view === "front" ? 0.85 : 0.0,
            ringBalkDrop: 1.0,
          });
        },
        cams: {
          front: { pos: [1.55, 0.72, 1.65], target: [0.06, 0.05, 0.06], fov: 38 },
          "three-quarter": { pos: [1.75, 0.92, 1.85], target: [0.0, 0.08, 0.0], fov: 38 },
          side: { pos: [2.15, 0.55, 0.25], target: [0.0, 0.05, 0.0], fov: 38 },
          detail: { pos: [1.15, 0.78, 1.18], target: [0.12, 0.02, 0.12], fov: 34 },
        },
      },
      baseIsolator: {
        stage: "isolator",
        setup: () => {
          baseIsolator.update({ groundX: view === "side" ? 0.24 : 0.18, dampingRatio: 0.11, phase: 1.4 });
        },
        cams: {
          front: { pos: [0.1, 0.35, 2.85], target: [0, 0.05, 0], fov: 40 },
          "three-quarter": { pos: [1.85, 0.65, 2.15], target: [0, 0.08, 0], fov: 40 },
          side: { pos: [2.75, 0.25, 0.25], target: [0, 0.0, 0], fov: 40 },
          detail: { pos: [1.22, 0.18, 1.28], target: [0.0, -0.02, 0.0], fov: 34 },
        },
      },
      shakeTable: {
        stage: "main",
        setup: () => {
          shakeTable.update({ dx: 0.20, dy: 0.02, dz: 0, wavePhase: 1.2, pEnv: 0.4, sEnv: 0.85, accelG: 0.42, trenchOpen: 0 });
          houseConv.root.visible = true;
          houseSeis.root.visible = false;
          houseConv.update({ roofLagX: -0.18, crackAmount: 0.72, crackHighlight: 0.65, collapse: 0.12, debrisTime: 0.25 });
        },
        cams: {
          front: { pos: [0.0, 1.2, 6.6], target: [0, 0.8, 0], fov: 46 },
          "three-quarter": { pos: [4.2, 1.9, 5.2], target: [0, 0.85, 0], fov: 46 },
          side: { pos: [-5.8, 0.9, 2.2], target: [-0.8, -0.45, 0], fov: 44 },
          detail: { pos: [-1.8, -0.15, 2.9], target: [-1.95, -0.82, 0.1], fov: 38 },
        },
      },
    };

    const preset = viewPresets[asset] || viewPresets.houseSeismic;
    setStageVisibility(preset.stage);
    preset.setup();
    const camSpec = preset.cams[view] || preset.cams["three-quarter"];
    applyCam(camera, camSpec, width / height);
    composer.render();
  }

  window.DUR = DUR;
  window.EV = buildEvents();
  window.render = renderFilm;
  window.renderAsset = renderAsset;

  // Initial preview frame
  renderFilm(0);
  window.READY = true;
}

boot().catch((err) => {
  console.error("Boot failed:", err);
  throw err;
});
