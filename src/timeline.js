import {
  clamp,
  easeInOutCubic,
  easeOutCubic,
  invLerp,
  lerp,
  seismicWave,
  smoothstep,
} from "./constants.js";

export const DUR = 169.5;

/**
 * Exact VTT-locked shot boundaries matching audio/subtitles.vtt (total DUR = 169.5s).
 */
export const SHOTS = {
  S1: { start: 0.0, end: 11.4 },    // Cold-open dual-split hook & title
  S2: { start: 11.4, end: 27.6 },   // P-wave, S-wave, roof inertia, X-crack & collapse
  S3: { start: 27.6, end: 42.1 },   // Build #1: trench, gravel, footing, continuous sloof
  S4: { start: 42.1, end: 58.2 },   // Build #2: deformed column rebar & dense end stirrups
  S5: { start: 58.2, end: 75.3 },   // Build #3: macro 90° vs 135° stirrup hook & ring balk
  S6: { start: 75.3, end: 90.9 },   // Build #4: anchored bricks (75.3-85.2) & torsion plan (85.2-90.9)
  S7: { start: 90.9, end: 104.8 },  // Build #5: heavy roof weight -> lightweight steel truss
  S8: { start: 104.8, end: 120.8 }, // Signature Shot: Top-vs-Bottom synchronized shake-table duel
  S9: { start: 120.8, end: 137.6 }, // How it works #2: ductility & tension/compression plastic hinge
  S10: { start: 137.6, end: 155.2 },// Advanced tech: Lead-Rubber Base Isolator cutaway
  S11: { start: 155.2, end: 169.5 },// Settling stop, quiet breath & hero sunlit closing
};

/**
 * Deterministic timeline of every physical action & scene transition for audio/mix.py.
 * Every single EV type here is handled in audio/mix.py for 100% event coverage.
 */
export function buildEvents() {
  return [
    // S1: Cold-open seismic hook
    { t: 0.15, type: "hydraulic_engage", v: 0.85, pan: 0.0 },
    { t: 2.95, type: "hook_jolt", v: 1.0, pan: 0.0 },
    { t: 4.85, type: "brick_crack_light", v: 0.90, pan: -0.15 },
    { t: 6.10, type: "wall_collapse", v: 0.80, pan: -0.12 },
    { t: 9.65, type: "cutaway_peel", v: 0.50, pan: 0.0 },

    // S2: Earthquake physics (P-wave -> S-wave -> X-crack -> roof collapse)
    { t: 11.45, type: "scene_whoosh", v: 0.55, pan: 0.0 },
    { t: 14.80, type: "p_wave_pulse", v: 0.92, pan: 0.0 },
    { t: 16.85, type: "s_wave_surge", v: 1.0, pan: 0.0 },
    { t: 19.30, type: "roof_shift", v: 0.78, pan: 0.12 },
    { t: 22.30, type: "brick_crack_x", v: 0.95, pan: -0.10 },
    { t: 24.20, type: "brick_crack_light", v: 0.85, pan: 0.18 },
    { t: 25.65, type: "wall_collapse", v: 1.0, pan: 0.0 },
    { t: 26.25, type: "debris_tumble", v: 0.85, pan: 0.08 },

    // S3: Foundation & Sloof build
    { t: 27.65, type: "scene_whoosh", v: 0.55, pan: 0.0 },
    { t: 28.40, type: "soil_cut", v: 0.75, pan: 0.0 },
    { t: 31.35, type: "gravel_pour", v: 0.80, pan: -0.12 },
    { t: 33.40, type: "concrete_thud", v: 0.85, pan: 0.10 },
    { t: 35.60, type: "rebar_clink", v: 0.80, pan: -0.18 },
    { t: 36.40, type: "rebar_clink", v: 0.75, pan: 0.15 },
    { t: 37.90, type: "concrete_pour", v: 0.85, pan: 0.0 },

    // S4: Columns, deformed rebar & dense stirrups
    { t: 42.30, type: "rebar_clink", v: 0.85, pan: -0.15 },
    { t: 43.20, type: "rebar_clink", v: 0.78, pan: 0.18 },
    { t: 44.30, type: "rebar_clink", v: 0.80, pan: 0.0 },
    { t: 48.95, type: "stirrup_snap", v: 0.78, pan: -0.14 },
    { t: 49.55, type: "stirrup_snap", v: 0.74, pan: 0.14 },
    { t: 50.15, type: "stirrup_snap", v: 0.78, pan: -0.08 },
    { t: 51.40, type: "stirrup_snap", v: 0.85, pan: 0.10 },
    { t: 52.10, type: "stirrup_snap", v: 0.82, pan: -0.10 },
    { t: 53.60, type: "concrete_pour", v: 0.82, pan: 0.0 },
    { t: 56.10, type: "cutaway_peel", v: 0.70, pan: 0.12 },

    // S5: Macro 90° vs 135° hook & Ring Balk
    { t: 58.25, type: "scene_whoosh", v: 0.58, pan: 0.0 },
    { t: 62.60, type: "hook_fail_creak", v: 0.90, pan: 0.10 },
    { t: 65.20, type: "brick_crack_light", v: 0.65, pan: -0.12 },
    { t: 68.15, type: "hook_lock_135", v: 0.95, pan: 0.0 },
    { t: 69.25, type: "rebar_clink", v: 0.75, pan: 0.16 },
    { t: 72.85, type: "ring_balk_lock", v: 0.92, pan: 0.0 },

    // S6: Anchored bricks & symmetric torsion plan
    { t: 75.35, type: "scene_whoosh", v: 0.55, pan: 0.0 },
    { t: 76.20, type: "brick_cascade", v: 0.78, pan: -0.15 },
    { t: 77.60, type: "brick_cascade", v: 0.76, pan: 0.14 },
    { t: 79.10, type: "anchor_pin", v: 0.82, pan: 0.18 },
    { t: 80.50, type: "brick_cascade", v: 0.78, pan: -0.10 },
    { t: 81.60, type: "anchor_pin", v: 0.82, pan: -0.16 },
    { t: 83.20, type: "anchor_pin", v: 0.80, pan: 0.12 },
    { t: 85.25, type: "scene_whoosh", v: 0.58, pan: 0.0 },
    { t: 86.40, type: "torsion_pulse", v: 0.88, pan: 0.0 },
    { t: 88.60, type: "hook_fail_creak", v: 0.72, pan: -0.15 },

    // S7: Heavy roof vs lightweight steel truss
    { t: 90.95, type: "scene_whoosh", v: 0.55, pan: 0.0 },
    { t: 92.10, type: "heavy_thud", v: 0.95, pan: 0.0 },
    { t: 95.30, type: "roof_shift", v: 0.75, pan: -0.10 },
    { t: 98.15, type: "roof_lift_whoosh", v: 0.78, pan: 0.0 },
    { t: 99.60, type: "truss_snap", v: 0.86, pan: -0.18 },
    { t: 100.35, type: "truss_snap", v: 0.84, pan: 0.18 },
    { t: 101.20, type: "truss_snap", v: 0.86, pan: 0.0 },
    { t: 102.60, type: "ring_balk_lock", v: 0.78, pan: 0.08 },

    // S8: Signature Shot — Top-vs-Bottom Shake-Table Duel
    { t: 104.85, type: "hydraulic_engage", v: 1.0, pan: 0.0 },
    { t: 106.10, type: "p_wave_pulse", v: 0.90, pan: 0.0 },
    { t: 108.40, type: "quake_s_peak", v: 1.0, pan: 0.0 },
    { t: 110.20, type: "brick_crack_x", v: 0.98, pan: -0.14 },
    { t: 112.40, type: "wall_collapse", v: 1.0, pan: 0.05 },
    { t: 113.30, type: "debris_tumble", v: 0.95, pan: -0.08 },
    { t: 116.10, type: "ductile_strain_hum", v: 0.76, pan: 0.0 },

    // S9: Ductility & plastic hinge close-up
    { t: 120.85, type: "cutaway_peel", v: 0.68, pan: 0.10 },
    { t: 122.40, type: "ductile_strain_hum", v: 0.82, pan: 0.0 },
    { t: 126.60, type: "rebar_tension_creak", v: 0.82, pan: -0.16 },
    { t: 130.40, type: "rebar_tension_creak", v: 0.84, pan: 0.16 },
    { t: 134.10, type: "ductile_strain_hum", v: 0.74, pan: 0.0 },

    // S10: Lead-Rubber Base Isolator cutaway
    { t: 137.65, type: "scene_whoosh", v: 0.62, pan: 0.0 },
    { t: 139.20, type: "hydraulic_engage", v: 0.82, pan: -0.12 },
    { t: 142.80, type: "isolator_shear", v: 0.90, pan: 0.0 },
    { t: 146.40, type: "isolator_shear", v: 0.92, pan: 0.10 },
    { t: 150.20, type: "quake_s_peak", v: 0.88, pan: -0.08 },
    { t: 151.90, type: "water_micro_ripple", v: 0.60, pan: 0.0 },

    // S11: Deceleration, intentional quiet breath, warm closing hold
    { t: 155.15, type: "table_stop_hiss", v: 0.88, pan: 0.0 },
    { t: 159.90, type: "closing_settle", v: 0.65, pan: 0.0 },
  ];
}

/**
 * Evaluate exact deterministic visual & camera state at time t (seconds).
 * Pure function of t: zero mutable frame state!
 */
export function evaluateTimeline(t) {
  const sec = clamp(t, 0, DUR);

  // Default state template
  const state = {
    t: sec,
    shotId: "S1",
    mode: "single",        // "single" | "split"
    stage: "main",         // "main" | "rebar" | "torsion" | "isolator"
    showConv: false,
    showSeis: true,
    cam: { pos: [4.2, 2.3, 6.2], target: [0, 1.0, 0], fov: 46 },
    camTop: { pos: [3.2, 2.1, 4.9], target: [0, 1.0, 0], fov: 44 },
    camBot: { pos: [3.2, 2.1, 4.9], target: [0, 1.0, 0], fov: 44 },
    table: { dx: 0, dy: 0, dz: 0, wavePhase: 0, pEnv: 0, sEnv: 0, accelG: 0, trenchOpen: 0 },
    conv: { roofLagX: 0, crackAmount: 0, crackHighlight: 0, collapse: 0, debrisTime: 0 },
    seis: {
      gravelBuild: 1, footingBuild: 1, sloofRebarBuild: 1, sloofConcreteBuild: 1,
      colRebarBuild: 1, stirrupBuild: 1, colConcreteBuild: 1, ringBalkBuild: 1,
      wallBuild: 1, anchorBuild: 1, roofBuild: 1,
      heavyRoofMix: 0, heavyRoofLift: 0, cutaway: 0.0,
      driftX: 0, tensionAmt: 0, compressAmt: 0, denseHighlight: 0,
      plumbAngle: 0, waterTilt: 0,
    },
    rebarHero: { hookMode: 0, pryOpen: 0, ringBalkDrop: 0 },
    isolator: { groundX: 0, dampingRatio: 0.12, phase: sec },
    torsionX: 0,
    overlay: {
      titleAlpha: 0,
      closingAlpha: 0,
      splitActive: false,
      seismographG: 0,
      seismographT: sec,
      callouts: [], // [{ text, sub, x, y, anchorX, anchorY, color, alpha }]
    },
  };

  // =========================================================================
  // S1 (0.00 – 11.40s): Cold-Open Dual-Split Hook & Title
  // =========================================================================
  if (sec < SHOTS.S1.end) {
    state.shotId = "S1";
    state.mode = "split";
    state.stage = "main";
    state.overlay.splitActive = true;

    const u = invLerp(0.0, 11.4, sec);
    const wave = seismicWave(sec - 2.4, { pAmp: 0.04, sAmp: 0.22, sDelay: 0.85, duration: 7.8 });
    state.table = { ...wave, wavePhase: sec * 9.5, trenchOpen: 0 };
    state.overlay.seismographG = wave.accelG;

    // Top house (conventional): cracks at 3.8s, partial collapse 5.2-8.2s
    const cAmt = smoothstep(3.6, 5.4, sec);
    const colAmt = smoothstep(5.2, 7.6, sec) * 0.88;
    state.conv = {
      roofLagX: -wave.dx * 0.65,
      crackAmount: cAmt,
      crackHighlight: 0,
      collapse: colAmt,
      debrisTime: Math.max(0, sec - 5.25),
    };

    // Bottom house (seismic): cohesive sway, cutaway slightly open to hint internal frame
    state.seis.cutaway = 0.85;
    state.seis.driftX = -wave.dx * 0.34;
    state.seis.tensionAmt = clamp(Math.abs(wave.dx) * 3.0, 0, 0.72);
    state.seis.compressAmt = clamp(Math.abs(wave.dx) * 2.4, 0, 0.55);
    state.seis.plumbAngle = wave.dx * 1.1;
    state.seis.waterTilt = wave.dx * 0.35;

    // Generous headroom inside each 720x640 split viewport so neither roof ridge clips!
    const dist = lerp(5.95, 6.45, easeOutCubic(u));
    const az = lerp(0.54, 0.62, u);
    state.camTop = {
      pos: [Math.sin(az) * dist, 2.25, Math.cos(az) * dist],
      target: [0, 1.32, 0],
      fov: 45,
    };
    state.camBot = {
      pos: [Math.sin(az) * dist, 2.25, Math.cos(az) * dist],
      target: [0, 1.32, 0],
      fov: 45,
    };

    // Opening title appears crisply over top-center safe zone during first 4.2s
    state.overlay.titleAlpha = smoothstep(0.15, 0.65, sec) * (1 - smoothstep(3.6, 4.4, sec));
    return state;
  }

  // =========================================================================
  // S2 (11.40 – 27.60s): Fisika Gempa (P-Wave, S-Wave, Inersia, X-Crack, Ambruk)
  // =========================================================================
  if (sec < SHOTS.S2.end) {
    state.shotId = "S2";
    state.mode = "single";
    state.stage = "main";
    state.showConv = true;
    state.showSeis = false;

    const u = invLerp(SHOTS.S2.start, SHOTS.S2.end, sec);
    // P-wave starts at 14.8s, S-wave surges at 16.9s
    const wave = seismicWave(sec - 14.5, { pAmp: 0.065, sAmp: 0.25, sDelay: 2.35, duration: 13.0 });
    state.table = { ...wave, wavePhase: (sec - 14.5) * 9.5, trenchOpen: 0 };
    state.overlay.seismographG = wave.accelG;

    const crackA = smoothstep(21.4, 24.0, sec);
    const crackHi = smoothstep(22.1, 23.0, sec) * (1 - smoothstep(25.0, 26.0, sec));
    const collapseA = smoothstep(24.4, 27.1, sec);
    state.conv = {
      roofLagX: -wave.dx * 0.92,
      crackAmount: crackA,
      crackHighlight: crackHi,
      collapse: collapseA,
      debrisTime: Math.max(0, sec - 24.5),
    };

    // Vertical stack framing: starts seeing geological soil + house, pushes slightly closer on X-crack
    const camZ = lerp(6.8, 5.7, smoothstep(0.15, 0.85, u));
    const camX = lerp(2.9, 1.8, smoothstep(0.25, 0.85, u));
    const camY = lerp(1.55, 1.75, u);
    state.cam = {
      pos: [camX, camY, camZ],
      target: [0, 0.85, 0],
      fov: 48,
    };

    // Clean synchronized technical callouts
    const pAlpha = smoothstep(14.9, 15.4, sec) * (1 - smoothstep(17.1, 17.6, sec));
    const sAlpha = smoothstep(17.0, 17.5, sec) * (1 - smoothstep(21.4, 21.9, sec));
    const xAlpha = smoothstep(22.2, 22.7, sec) * (1 - smoothstep(25.6, 26.1, sec));
    if (pAlpha > 0.02) {
      state.overlay.callouts.push({
        text: "GELOMBANG P", sub: "Hentakan vertikal dari dasar",
        x: 64, y: 745, anchorX: 340, anchorY: 790, color: "#B5792E", alpha: pAlpha,
      });
    }
    if (sAlpha > 0.02) {
      state.overlay.callouts.push({
        text: "GELOMBANG S + INERSIA", sub: "Tanah geser, atap berat tertinggal",
        x: 64, y: 235, anchorX: 350, anchorY: 390, color: "#D9532F", alpha: sAlpha,
      });
    }
    if (xAlpha > 0.02) {
      state.overlay.callouts.push({
        text: "RETAK GESER SILANG (X)", sub: "Dinding bata tanpa rangka pengikat",
        x: 64, y: 265, anchorX: 360, anchorY: 540, color: "#D9532F", alpha: xAlpha,
      });
    }
    return state;
  }

  // =========================================================================
  // S3 (27.60 – 42.10s): Cara Membuat #1 — Galian, Pasir-Kerikil, Pondasi & Sloof
  // =========================================================================
  if (sec < SHOTS.S3.end) {
    state.shotId = "S3";
    state.mode = "single";
    state.stage = "main";
    state.showConv = false;
    state.showSeis = true;

    const u = invLerp(SHOTS.S3.start, SHOTS.S3.end, sec);
    state.table.trenchOpen = smoothstep(28.0, 30.2, sec);

    // Progressive ground-up foundation build
    state.seis.gravelBuild = smoothstep(31.2, 33.2, sec);
    state.seis.footingBuild = smoothstep(32.6, 35.0, sec);
    state.seis.sloofRebarBuild = smoothstep(35.3, 37.6, sec);
    state.seis.sloofConcreteBuild = smoothstep(37.6, 40.8, sec);
    state.seis.colRebarBuild = 0;
    state.seis.stirrupBuild = 0;
    state.seis.colConcreteBuild = 0;
    state.seis.ringBalkBuild = 0;
    state.seis.wallBuild = 0;
    state.seis.anchorBuild = 0;
    state.seis.roofBuild = 0;

    // Low-angle vertical crane rising gently as footing -> sloof locks together
    const az = lerp(0.55, 0.78, easeInOutCubic(u));
    const dist = lerp(5.4, 4.9, u);
    state.cam = {
      pos: [Math.sin(az) * dist, lerp(1.15, 1.85, u), Math.cos(az) * dist],
      target: [0, lerp(-0.18, 0.14, u), 0],
      fov: 44,
    };

    const fAlpha = smoothstep(31.8, 32.4, sec) * (1 - smoothstep(35.2, 35.8, sec));
    const slAlpha = smoothstep(36.2, 36.8, sec) * (1 - smoothstep(41.4, 42.0, sec));
    if (fAlpha > 0.02) {
      state.overlay.callouts.push({
        text: "PONDASI + PASIR KERIKIL", sub: "Bertumpu di lapisan tanah keras",
        x: 54, y: 235, anchorX: 345, anchorY: 605, color: "#B5792E", alpha: fAlpha,
      });
    }
    if (slAlpha > 0.02) {
      state.overlay.callouts.push({
        text: "BALOK SLOOF PENGIKAT", sub: "Mengunci seluruh pondasi jadi satu",
        x: 54, y: 235, anchorX: 360, anchorY: 575, color: "#2F857A", alpha: slAlpha,
      });
    }
    return state;
  }

  // =========================================================================
  // S4 (42.10 – 58.20s): Cara Membuat #2 — Kolom Besi Ulir & Sengkang Rapat
  // =========================================================================
  if (sec < SHOTS.S4.end) {
    state.shotId = "S4";
    state.mode = "single";
    state.stage = "main";
    state.showConv = false;
    state.showSeis = true;

    const u = invLerp(SHOTS.S4.start, SHOTS.S4.end, sec);
    state.seis.colRebarBuild = smoothstep(42.2, 46.2, sec);
    state.seis.stirrupBuild = smoothstep(48.6, 53.5, sec);
    state.seis.colConcreteBuild = smoothstep(53.4, 56.0, sec);
    state.seis.cutaway = smoothstep(55.4, 57.6, sec);
    state.seis.denseHighlight = smoothstep(51.2, 52.8, sec);
    state.seis.ringBalkBuild = 0;
    state.seis.wallBuild = 0;
    state.seis.anchorBuild = 0;
    state.seis.roofBuild = 0;

    // Crane rises along front-right hero column (x=1.19, z=1.03) so rebar & dense end stirrups fill 9:16!
    const focusX = lerp(0.55, 1.15, smoothstep(0.0, 0.45, u));
    const focusY = lerp(0.85, 1.38, easeInOutCubic(u));
    const focusZ = lerp(0.45, 0.98, smoothstep(0.0, 0.45, u));
    state.cam = {
      pos: [focusX + lerp(2.6, 1.75, u), focusY + 0.35, focusZ + lerp(3.4, 2.25, u)],
      target: [focusX, focusY, focusZ],
      fov: 40,
    };

    const rbAlpha = smoothstep(43.5, 44.1, sec) * (1 - smoothstep(48.4, 49.0, sec));
    const stAlpha = smoothstep(51.4, 52.0, sec) * (1 - smoothstep(57.5, 58.1, sec));
    if (rbAlpha > 0.02) {
      state.overlay.callouts.push({
        text: "BESI ULIR (DEFORMED BAR)", sub: "Ulir mencengkeram beton tanpa selip",
        x: 52, y: 225, anchorX: 350, anchorY: 500, color: "#2B6CB0", alpha: rbAlpha,
      });
    }
    if (stAlpha > 0.02) {
      state.overlay.callouts.push({
        text: "SENGKANG RAPAT (7–10 cm)", sub: "Zona sendi plastis di ujung atas & bawah",
        x: 52, y: 225, anchorX: 365, anchorY: 430, color: "#2F857A", alpha: stAlpha,
      });
    }
    return state;
  }

  // =========================================================================
  // S5 (58.20 – 75.30s): Cara Membuat #3 — Macro Hero Kait 90° vs 135° & Ring Balk
  // =========================================================================
  if (sec < SHOTS.S5.end) {
    state.shotId = "S5";
    state.mode = "single";
    state.stage = "rebar";

    const u = invLerp(SHOTS.S5.start, SHOTS.S5.end, sec);
    // 58.2–67.8s: 90° hook forced open by simulated core compression!
    // 67.8–72.5s: Morphs decisively to 135° inward hook locking deep into concrete core!
    // 72.5–75.3s: Upper Ring Balk descends & locks column crown!
    const pry = smoothstep(62.2, 65.5, sec) * (1 - smoothstep(67.4, 68.4, sec));
    const hook135 = smoothstep(67.8, 69.8, sec);
    const rbDrop = smoothstep(72.5, 74.6, sec);

    state.rebarHero = {
      hookMode: hook135,
      pryOpen: pry,
      ringBalkDrop: rbDrop,
    };

    // Macro hero 3/4 view angled slightly downward (+26° elevation) so 90° vs 135° inward V-hooks
    // diving into the translucent concrete core are 100% geometrically unmistakable!
    const az = lerp(0.76, 0.84, smoothstep(0.0, 0.75, u));
    const dist = lerp(2.38, 2.75, smoothstep(0.72, 1.0, u));
    const camY = lerp(0.78, 1.12, smoothstep(0.68, 1.0, u));
    const tgtY = lerp(0.04, 0.34, smoothstep(0.68, 1.0, u));
    state.cam = {
      pos: [Math.sin(az) * dist, camY, Math.cos(az) * dist],
      target: [0.06, tgtY, 0.06],
      fov: 38,
    };

    const a90 = smoothstep(62.1, 62.7, sec) * (1 - smoothstep(67.4, 68.0, sec));
    const a135 = smoothstep(68.2, 68.8, sec) * (1 - smoothstep(72.4, 72.9, sec));
    const aRb = smoothstep(72.9, 73.4, sec) * (1 - smoothstep(74.9, 75.3, sec));
    if (a90 > 0.02) {
      state.overlay.callouts.push({
        text: "KAIT 90° · RAWAN TERBUKA", sub: "Tekanan beton gempa mendorong kait lepas",
        x: 52, y: 215, anchorX: 385, anchorY: 590, color: "#D9532F", alpha: a90,
      });
    }
    if (a135 > 0.02) {
      state.overlay.callouts.push({
        text: "KAIT 135° · TERKUNCI KE INTI", sub: "Mengikat tulangan erat menahan ledakan inti beton",
        x: 52, y: 215, anchorX: 385, anchorY: 590, color: "#2F857A", alpha: a135,
      });
    }
    if (aRb > 0.02) {
      state.overlay.callouts.push({
        text: "BALOK RING BALK", sub: "Mengunci seluruh puncak kolom jadi satu rangka",
        x: 52, y: 215, anchorX: 360, anchorY: 425, color: "#2B6CB0", alpha: aRb,
      });
    }
    return state;
  }

  // =========================================================================
  // S6 (75.30 – 90.90s): Cara Membuat #4 — Dinding Ber-Angkur & Denah Simetris
  // =========================================================================
  if (sec < SHOTS.S6.end) {
    state.shotId = "S6";
    state.mode = "single";

    // Sub-beat S6a (75.3–85.2s): Terracotta brick courses + galvanized wall anchors every 6 courses!
    if (sec < 85.2) {
      state.stage = "main";
      state.showConv = false;
      state.showSeis = true;
      const u = invLerp(75.3, 85.2, sec);
      state.seis.wallBuild = smoothstep(75.6, 84.0, sec);
      state.seis.anchorBuild = smoothstep(78.4, 83.6, sec);
      state.seis.roofBuild = 0;
      // Keep hero corner open during anchor reveal (78.5-85s) so galvanized steel wall anchors are unmistakable!
      state.seis.cutaway = smoothstep(78.2, 79.4, sec) * 0.85;

      const az = lerp(0.68, 0.52, easeInOutCubic(u));
      state.cam = {
        pos: [Math.sin(az) * 4.9, lerp(1.55, 1.95, u), Math.cos(az) * 4.9],
        target: [0.35, 1.25, 0.30],
        fov: 44,
      };

      const ancAlpha = smoothstep(79.0, 79.6, sec) * (1 - smoothstep(84.4, 85.0, sec));
      if (ancAlpha > 0.02) {
        state.overlay.callouts.push({
          text: "ANGKUR BESI (TIAP 6 LAPIS)", sub: "Mengikat dinding bata ke kolom agar tidak roboh keluar",
          x: 52, y: 225, anchorX: 465, anchorY: 585, color: "#2B6CB0", alpha: ancAlpha,
        });
      }
      return state;
    }

    // Sub-beat S6b (85.2–90.9s): Angled top-down Torsion Demo (L-Shape vs Symmetric Square!)
    state.stage = "torsion";
    const lt = sec - 85.2;
    const tEnv = smoothstep(0.3, 1.1, lt) * (1 - smoothstep(4.8, 5.6, lt));
    state.torsionX = Math.sin(lt * 6.8) * 0.24 * tEnv;

    state.cam = {
      pos: [1.45, 5.25, 2.65],
      target: [0, 0.18, 0.05],
      fov: 46,
    };

    const torAlpha = smoothstep(85.6, 86.2, sec) * (1 - smoothstep(90.2, 90.8, sec));
    if (torAlpha > 0.02) {
      state.overlay.callouts.push({
        text: "DENAH HURUF L · TERPUNTIR", sub: "Torsi terkonsentrasi di sudut dalam",
        x: 52, y: 225, anchorX: 335, anchorY: 430, color: "#D9532F", alpha: torAlpha,
      });
      state.overlay.callouts.push({
        text: "DENAH SIMETRIS · STABIL", sub: "Bergerak sejajar tanpa puntiran",
        x: 52, y: 765, anchorX: 350, anchorY: 700, color: "#2F857A", alpha: torAlpha,
      });
    }
    return state;
  }

  // =========================================================================
  // S7 (90.90 – 104.80s): Cara Membuat #5 — Mengurangi Beban Atas (Atap Baja Ringan)
  // =========================================================================
  if (sec < SHOTS.S7.end) {
    state.shotId = "S7";
    state.mode = "single";
    state.stage = "main";
    state.showConv = false;
    state.showSeis = true;

    const u = invLerp(SHOTS.S7.start, SHOTS.S7.end, sec);
    // 90.9–98.2s: Heavy clay roof demonstrates F = m * a weight burden
    // 98.2–104.8s: Heavy roof lifts off; crisp lightweight steel truss snaps down!
    const swapOut = smoothstep(97.9, 99.3, sec);
    state.seis.heavyRoofMix = 1 - smoothstep(98.9, 99.6, sec);
    state.seis.heavyRoofLift = swapOut;
    state.seis.roofBuild = smoothstep(99.1, 103.6, sec);
    state.seis.cutaway = 0.0;

    // Gentle test nudge while heavy roof is on (94.5–97.8s) to visualize top inertia!
    const nudgeEnv = smoothstep(94.5, 95.2, sec) * (1 - smoothstep(97.0, 97.9, sec));
    state.seis.driftX = Math.sin((sec - 94.5) * 7.5) * 0.14 * nudgeEnv;

    const az = lerp(0.56, 0.72, easeInOutCubic(u));
    state.cam = {
      pos: [Math.sin(az) * 5.2, lerp(2.85, 3.25, u), Math.cos(az) * 5.2],
      target: [0, 2.35, 0],
      fov: 44,
    };

    const hAlpha = smoothstep(92.0, 92.6, sec) * (1 - smoothstep(97.8, 98.3, sec));
    const lAlpha = smoothstep(99.4, 100.0, sec) * (1 - smoothstep(104.1, 104.7, sec));
    if (hAlpha > 0.02) {
      state.overlay.callouts.push({
        text: "ATAP BERAT · F = m × a", sub: "Massa puncak besar memperbesar gaya gempa",
        x: 52, y: 225, anchorX: 350, anchorY: 465, color: "#D9532F", alpha: hAlpha,
      });
    }
    if (lAlpha > 0.02) {
      state.overlay.callouts.push({
        text: "RANGKA BAJA RINGAN", sub: "Pangkas massa puncak, terikat ke Ring Balk",
        x: 52, y: 225, anchorX: 360, anchorY: 465, color: "#2F857A", alpha: lAlpha,
      });
    }
    return state;
  }

  // =========================================================================
  // S8 (104.80 – 120.80s): SIGNATURE SHOT — Duel Meja Getar Atas-Bawah
  // =========================================================================
  if (sec < SHOTS.S8.end) {
    state.shotId = "S8";
    state.mode = "split";
    state.stage = "main";
    state.overlay.splitActive = true;

    const lt = sec - 105.4;
    const wave = seismicWave(lt, { pAmp: 0.06, sAmp: 0.25, sDelay: 2.3, duration: 15.5 });
    state.table = { ...wave, wavePhase: lt * 9.8, trenchOpen: 0 };
    state.overlay.seismographG = wave.accelG;

    // TOP VIEWPORT (Rumah Konvensional): X-cracks at 109.5s, corner release 111.5s, full roof collapse 112.4s!
    const cAmt = smoothstep(109.2, 111.6, sec);
    const colAmt = smoothstep(111.8, 115.6, sec);
    state.conv = {
      roofLagX: -wave.dx * 0.90,
      crackAmount: cAmt,
      crackHighlight: smoothstep(109.8, 110.4, sec) * (1 - smoothstep(112.0, 113.0, sec)),
      collapse: colAmt,
      debrisTime: Math.max(0, sec - 112.0),
    };

    // BOTTOM VIEWPORT (Rumah Tahan Gempa): Cohesive box-behavior elastic sway, 0 damage!
    state.seis.cutaway = 0.85;
    state.seis.driftX = -wave.dx * 0.36;
    state.seis.tensionAmt = clamp(Math.abs(wave.dx) * 3.2, 0, 0.78);
    state.seis.compressAmt = clamp(Math.abs(wave.dx) * 2.5, 0, 0.58);
    state.seis.denseHighlight = 0.45;
    state.seis.plumbAngle = wave.dx * 1.15;
    state.seis.waterTilt = wave.dx * 0.35;

    // Locked tripod cameras on BOTH halves with generous roof headroom & soil base visibility!
    state.camTop = { pos: [3.65, 2.25, 5.45], target: [0, 1.28, 0], fov: 45 };
    state.camBot = { pos: [3.65, 2.25, 5.45], target: [0, 1.28, 0], fov: 45 };
    return state;
  }

  // =========================================================================
  // S9 (120.80 – 137.60s): Cara Kerja #2 — Daktilitas & Sendi Plastis (Macro Cutaway)
  // =========================================================================
  if (sec < SHOTS.S9.end) {
    state.shotId = "S9";
    state.mode = "single";
    state.stage = "main";
    state.showConv = false;
    state.showSeis = true;

    const u = invLerp(SHOTS.S9.start, SHOTS.S9.end, sec);
    // Slowed deliberate elastic sway so viewers clearly trace tension (cobalt) & compression (vermilion)!
    const slowPhase = (sec - 120.8) * 2.65;
    const sway = Math.sin(slowPhase) * 0.19;
    state.table = {
      dx: -sway * 0.45, dy: 0, dz: 0,
      wavePhase: slowPhase * 1.6, pEnv: 0.12, sEnv: 0.55,
      accelG: Math.abs(Math.sin(slowPhase)) * 0.34, trenchOpen: 0,
    };

    const tensionStage = smoothstep(126.2, 127.6, sec);
    const compressStage = smoothstep(129.8, 131.2, sec);
    state.seis.cutaway = 1.0;
    state.seis.driftX = sway;
    state.seis.tensionAmt = lerp(0.30, 0.98, tensionStage) * (0.55 + 0.45 * Math.abs(Math.sin(slowPhase)));
    state.seis.compressAmt = lerp(0.18, 0.92, compressStage) * (0.55 + 0.45 * Math.abs(Math.cos(slowPhase)));
    state.seis.denseHighlight = smoothstep(130.2, 131.8, sec) * 0.95;
    state.seis.plumbAngle = -sway * 1.2;
    state.seis.waterTilt = sway * 0.30;

    // Intimate macro cutaway orbit around front-right hero beam-column plastic hinge!
    const az = lerp(0.62, 0.82, easeInOutCubic(u));
    state.cam = {
      pos: [1.15 + Math.sin(az) * 2.25, lerp(1.55, 1.95, u), 1.0 + Math.cos(az) * 2.25],
      target: [0.88, 1.48, 0.78],
      fov: 38,
    };

    const tAlpha = smoothstep(126.6, 127.2, sec) * (1 - smoothstep(130.1, 130.6, sec));
    const cAlpha = smoothstep(130.3, 130.9, sec) * (1 - smoothstep(136.8, 137.4, sec));
    if (tAlpha > 0.02) {
      state.overlay.callouts.push({
        text: "GAYA TARIK · BESI ULIR", sub: "Baja tulangan melentur menahan tarikan",
        x: 52, y: 220, anchorX: 390, anchorY: 530, color: "#2B6CB0", alpha: tAlpha,
      });
    }
    if (cAlpha > 0.02) {
      state.overlay.callouts.push({
        text: "GAYA TEKAN · BETON TERKEKANG", sub: "Sengkang rapat 135° menjaga inti tidak pecah",
        x: 52, y: 220, anchorX: 390, anchorY: 470, color: "#D9532F", alpha: cAlpha,
      });
    }
    return state;
  }

  // =========================================================================
  // S10 (137.60 – 155.20s): Teknologi Lanjutan — Lead-Rubber Base Isolator
  // =========================================================================
  if (sec < SHOTS.S10.end) {
    state.shotId = "S10";
    state.mode = "single";
    state.stage = "isolator";

    const u = invLerp(SHOTS.S10.start, SHOTS.S10.end, sec);
    const lt = sec - 138.8;
    const driveEnv = smoothstep(0.0, 1.4, lt) * (1 - smoothstep(15.2, 16.4, lt));
    // Strong lateral ground oscillation from 142s onward, peaking hard at 150-154s!
    const peakBoost = 1.0 + smoothstep(149.8, 151.2, sec) * 0.42;
    const gx = Math.sin(lt * 4.8) * 0.21 * driveEnv * peakBoost;

    state.isolator = {
      groundX: gx,
      dampingRatio: 0.11, // 89% seismic motion decoupled!
      phase: sec,
    };
    state.overlay.seismographG = clamp(Math.abs(gx) * 2.1, 0, 0.50);

    // Camera starts framed cleanly on the cutaway rubber/steel/lead layers, then cranes gently up
    // to frame BOTH the thrashing bedrock below AND the calm ceramic water bowl above!
    const az = lerp(0.68, 0.56, easeInOutCubic(u));
    const dist = lerp(2.55, 3.05, smoothstep(0.55, 0.90, u));
    state.cam = {
      pos: [Math.sin(az) * dist, lerp(0.32, 0.72, smoothstep(0.45, 0.95, u)), Math.cos(az) * dist],
      target: [0, lerp(-0.02, 0.18, smoothstep(0.45, 0.95, u)), 0],
      fov: 40,
    };

    const isoA = smoothstep(143.6, 144.2, sec) * (1 - smoothstep(149.8, 150.4, sec));
    const calmA = smoothstep(150.7, 151.3, sec) * (1 - smoothstep(154.6, 155.1, sec));
    if (isoA > 0.02) {
      state.overlay.callouts.push({
        text: "BASE ISOLATOR (KARET + BAJA + TIMBAL)", sub: "Melentur geser menyerap energi horizontal",
        x: 46, y: 215, anchorX: 355, anchorY: 645, color: "#2F857A", alpha: isoA,
      });
    }
    if (calmA > 0.02) {
      state.overlay.callouts.push({
        text: "LANTAI ATAS NYARIS TENANG", sub: "Getaran tanah terputus hingga ~85%",
        x: 52, y: 215, anchorX: 360, anchorY: 465, color: "#2F857A", alpha: calmA,
      });
      state.overlay.callouts.push({
        text: "TANAH BERGUNCANG LIAR", sub: "Pergeseran tinggi di pondasi bawah",
        x: 52, y: 805, anchorX: 350, anchorY: 790, color: "#D9532F", alpha: calmA,
      });
    }
    return state;
  }

  // =========================================================================
  // S11 (155.20 – 169.50s): Penutup & Prinsip Inti
  // =========================================================================
  state.shotId = "S11";
  state.mode = "single";
  state.stage = "main";
  state.showConv = false;
  state.showSeis = true;

  const u = invLerp(SHOTS.S11.start, SHOTS.S11.end, sec);
  // Residual shake-table deceleration dies completely to 0 within first 1.2s
  const decel = 1 - smoothstep(155.2, 156.5, sec);
  const resX = Math.sin((sec - 155.2) * 8.0) * 0.08 * decel;
  state.table = { dx: resX, dy: 0, dz: 0, wavePhase: sec * 4, pEnv: 0, sEnv: decel * 0.25, accelG: decel * 0.12, trenchOpen: 0 };

  state.seis.cutaway = lerp(0.85, 0.38, smoothstep(159.5, 165.0, sec));
  state.seis.driftX = -resX * 0.25;
  state.seis.plumbAngle = resX * 0.7;
  state.seis.denseHighlight = 0.22 * (1 - smoothstep(163.0, 166.5, sec));

  // Serene dignified vertical crane pull-back to full hero establishing portrait
  const az = lerp(0.68, 0.52, easeOutCubic(u));
  const dist = lerp(5.4, 7.1, easeOutCubic(u));
  state.cam = {
    pos: [Math.sin(az) * dist, lerp(1.9, 2.55, easeOutCubic(u)), Math.cos(az) * dist],
    target: [0, 1.05, 0],
    fov: 46,
  };

  state.overlay.closingAlpha = smoothstep(165.4, 166.4, sec);
  return state;
}
