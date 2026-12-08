import * as THREE from "three";
import { PALETTE } from "./constants.js";

/**
 * Shared PBR materials library built once at init.
 * Supports smooth physical strain-field color tinting (compression / tension / safe lock)
 * directly on structural concrete and steel without neon glow artifacts.
 */
export function createMaterials(tex) {
  const concrete = new THREE.MeshPhysicalMaterial({
    color: 0xFFFFFF,
    map: tex.concrete.map,
    roughnessMap: tex.concrete.roughnessMap,
    bumpMap: tex.concrete.bumpMap,
    bumpScale: 0.014,
    roughness: 0.88,
    metalness: 0.0,
  });

  // Dedicated concrete clone whose tint modulates during ductile compression beats
  const concreteStrain = concrete.clone();
  concreteStrain.color = new THREE.Color(0xFFFFFF);

  const concreteDark = new THREE.MeshStandardMaterial({
    color: 0xBDB8AE,
    map: tex.concrete.map,
    roughnessMap: tex.concrete.roughnessMap,
    bumpMap: tex.concrete.bumpMap,
    bumpScale: 0.018,
    roughness: 0.92,
    metalness: 0.0,
  });

  const concreteTranslucent = new THREE.MeshPhysicalMaterial({
    color: 0xD8D3C9,
    roughness: 0.65,
    metalness: 0.0,
    transparent: true,
    opacity: 0.26,
    depthWrite: false,
  });

  const brickWall = new THREE.MeshStandardMaterial({
    color: 0xFFFFFF,
    map: tex.brickWall.map,
    roughnessMap: tex.brickWall.roughnessMap,
    bumpMap: tex.brickWall.bumpMap,
    bumpScale: 0.022,
    roughness: 0.88,
    metalness: 0.0,
  });

  // Per-instance tinted single brick (for InstancedMesh assembly & collapse debris)
  const brickSingle = new THREE.MeshStandardMaterial({
    color: 0xFFFFFF,
    roughness: 0.86,
    metalness: 0.0,
    bumpMap: tex.concrete.bumpMap,
    bumpScale: 0.008,
  });

  const mortar = new THREE.MeshStandardMaterial({
    color: PALETTE.mortar,
    roughness: 0.94,
    metalness: 0.0,
  });

  const rebar = new THREE.MeshPhysicalMaterial({
    color: 0xFFFFFF,
    map: tex.rebar.map,
    roughnessMap: tex.rebar.roughnessMap,
    bumpMap: tex.rebar.bumpMap,
    bumpScale: 0.016,
    metalness: 0.84,
    roughness: 0.36,
  });

  // Dedicated rebar clone for tension highlight (cobalt blue load path)
  const rebarTension = rebar.clone();
  rebarTension.color = new THREE.Color(0xFFFFFF);

  // Stirrup clone for safe/fail color transition (90° vermilion vs 135° teal)
  const stirrupHero = rebar.clone();
  stirrupHero.color = new THREE.Color(0xFFFFFF);

  const brass = new THREE.MeshPhysicalMaterial({
    color: PALETTE.brass,
    metalness: 0.88,
    roughness: 0.28,
    clearcoat: 0.15,
  });

  const galvanized = new THREE.MeshStandardMaterial({
    color: PALETTE.galvanized,
    metalness: 0.86,
    roughness: 0.30,
  });

  const brushedSteel = new THREE.MeshPhysicalMaterial({
    color: 0xFFFFFF,
    map: tex.brushedSteel.map,
    roughnessMap: tex.brushedSteel.roughnessMap,
    bumpMap: tex.brushedSteel.bumpMap,
    bumpScale: 0.008,
    metalness: 0.82,
    roughness: 0.42,
  });

  const chrome = new THREE.MeshPhysicalMaterial({
    color: PALETTE.chrome,
    metalness: 0.96,
    roughness: 0.14,
    clearcoat: 0.3,
  });

  const hydraulicAccent = new THREE.MeshStandardMaterial({
    color: 0x3D4652,
    metalness: 0.72,
    roughness: 0.40,
  });

  const soilSide = new THREE.MeshStandardMaterial({
    color: 0xFFFFFF,
    map: tex.soilStrata.map,
    bumpMap: tex.soilStrata.bumpMap,
    bumpScale: 0.025,
    roughness: 0.95,
    metalness: 0.0,
  });

  const soilTop = new THREE.MeshStandardMaterial({
    color: 0x6A5847,
    bumpMap: tex.concrete.bumpMap,
    bumpScale: 0.015,
    roughness: 0.95,
    metalness: 0.0,
  });

  const gravel = new THREE.MeshStandardMaterial({
    color: 0xB8A488,
    bumpMap: tex.soilStrata.bumpMap,
    bumpScale: 0.028,
    roughness: 0.94,
    metalness: 0.0,
  });

  const stoneFooting = new THREE.MeshStandardMaterial({
    color: 0x7A7872,
    map: tex.concrete.map,
    bumpMap: tex.soilStrata.bumpMap,
    bumpScale: 0.024,
    roughness: 0.92,
    metalness: 0.0,
  });

  const roofClay = new THREE.MeshStandardMaterial({
    color: 0xFFFFFF,
    map: tex.roof.clayMap,
    bumpMap: tex.roof.clayBump,
    bumpScale: 0.032,
    roughness: 0.82,
    metalness: 0.0,
  });

  const roofMetal = new THREE.MeshPhysicalMaterial({
    color: 0xFFFFFF,
    map: tex.roof.metalMap,
    bumpMap: tex.roof.metalBump,
    bumpScale: 0.018,
    metalness: 0.68,
    roughness: 0.34,
  });

  const woodFloor = new THREE.MeshStandardMaterial({
    color: 0xFFFFFF,
    map: tex.woodFloor,
    roughness: 0.62,
    metalness: 0.0,
  });

  const windowGlass = new THREE.MeshPhysicalMaterial({
    color: 0xDCE8EE,
    roughness: 0.08,
    metalness: 0.05,
    transmission: 0.55,
    transparent: true,
    opacity: 0.72,
    ior: 1.48,
  });

  const windowFrame = new THREE.MeshStandardMaterial({
    color: 0x4A443D,
    roughness: 0.52,
    metalness: 0.25,
  });

  const rubber = new THREE.MeshPhysicalMaterial({
    color: PALETTE.rubber,
    roughness: 0.68,
    metalness: 0.04,
    bumpMap: tex.concrete.bumpMap,
    bumpScale: 0.004,
  });

  const steelShim = new THREE.MeshPhysicalMaterial({
    color: PALETTE.steelShim,
    metalness: 0.88,
    roughness: 0.26,
  });

  const leadCore = new THREE.MeshStandardMaterial({
    color: PALETTE.leadCore,
    metalness: 0.60,
    roughness: 0.48,
  });

  const ceramic = new THREE.MeshPhysicalMaterial({
    color: PALETTE.ceramic,
    roughness: 0.22,
    metalness: 0.0,
    clearcoat: 0.75,
    clearcoatRoughness: 0.12,
  });

  const water = new THREE.MeshPhysicalMaterial({
    color: PALETTE.water,
    roughness: 0.06,
    metalness: 0.02,
    transparent: true,
    opacity: 0.78,
    clearcoat: 1.0,
  });

  const dust = new THREE.MeshStandardMaterial({
    color: 0xDDD6C8,
    roughness: 1.0,
    metalness: 0.0,
    transparent: true,
    opacity: 0.58,
    depthWrite: false,
  });

  const crackDark = new THREE.MeshBasicMaterial({
    color: 0x261B16,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });

  const stressRed = new THREE.MeshStandardMaterial({
    color: PALETTE.stressCompress,
    roughness: 0.48,
    metalness: 0.1,
  });

  const stressTeal = new THREE.MeshStandardMaterial({
    color: PALETTE.stressSafe,
    roughness: 0.48,
    metalness: 0.1,
  });

  const studioFloor = new THREE.MeshStandardMaterial({
    color: 0xFFFFFF,
    map: tex.studioFloor,
    roughness: 0.88,
    metalness: 0.0,
  });

  const gaugeFace = new THREE.MeshStandardMaterial({
    color: 0xF5F2EA,
    roughness: 0.45,
    metalness: 0.0,
  });

  return {
    concrete,
    concreteStrain,
    concreteDark,
    concreteTranslucent,
    brickWall,
    brickSingle,
    mortar,
    rebar,
    rebarTension,
    stirrupHero,
    brass,
    galvanized,
    brushedSteel,
    chrome,
    hydraulicAccent,
    soilSide,
    soilTop,
    gravel,
    stoneFooting,
    roofClay,
    roofMetal,
    woodFloor,
    windowGlass,
    windowFrame,
    rubber,
    steelShim,
    leadCore,
    ceramic,
    water,
    dust,
    crackDark,
    stressRed,
    stressTeal,
    studioFloor,
    gaugeFace,
  };
}
