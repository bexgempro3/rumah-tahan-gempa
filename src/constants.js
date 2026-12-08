/**
 * Shared architectural constants, palette tokens, mobile 9:16 safe zones,
 * seeded PRNG, easing functions, and deterministic seismic waveform physics.
 */

export const PALETTE = {
  bgTop: 0xEDE7DC,
  bgMid: 0xE5DEC9,
  bgFloor: 0xD7CFC1,
  gunmetal: 0x242930,
  steelDark: 0x333A42,
  chrome: 0xDDE4EC,
  brass: 0xC88A3B,
  concrete: 0xCFCBC2,
  concreteDark: 0xB3AEA4,
  terracotta: 0xB85D43,
  terracottaDark: 0x8F412C,
  mortar: 0xDCD6CA,
  rebar: 0x3A4048,
  galvanized: 0xB4BDC6,
  roofMetal: 0x6F7A84,
  rubber: 0x1E2126,
  steelShim: 0xA6B0BA,
  leadCore: 0x5B626B,
  woodFloor: 0xC39B72,
  ceramic: 0xF2EDE4,
  water: 0x6AA3B8,
  soilHumus: 0x5C4A3A,
  soilClay: 0x8E6C4F,
  soilGravel: 0xB59F82,
  soilBedrock: 0x4A4E54,
  stressCompress: 0xD9532F,
  stressTension: 0x2B6CB0,
  stressSafe: 0x2F857A,
  inkDark: "#1C2026",
  inkLight: "#F7F4EE",
  accentRed: "#D9532F",
  accentBlue: "#2B6CB0",
  accentTeal: "#2F857A",
  accentBrass: "#B5792E",
};

// Metric architectural dimensions (1 unit = 1 meter)
export const DIM = {
  STUDIO_FLOOR_Y: -1.48,
  DECK_H: 0.26,
  DECK_W: 4.10,
  DECK_D: 3.30,
  DECK_TOP_Y: -1.06,
  SOIL_W: 3.56,
  SOIL_D: 2.94,
  SOIL_H: 1.06,
  SOIL_TOP_Y: 0.0,
  HOUSE_W: 2.56,
  HOUSE_D: 2.24,
  FOOTING_DEPTH: 0.44,
  SLOOF_H: 0.20,
  SLOOF_W: 0.18,
  SLAB_TOP_Y: 0.20,
  COL_W: 0.18,
  COL_H: 2.12,
  RING_BALK_H: 0.18,
  RING_BALK_Y: 2.32,       // bottom of ring balk
  RING_BALK_TOP_Y: 2.50,   // top of ring balk
  ROOF_H: 0.90,
  ROOF_RIDGE_Y: 3.40,
};

// TikTok / YT Shorts / Reels 720x1280 UI Safe Zones
export const SAFE_ZONES = {
  W: 720,
  H: 1280,
  TOP_Y: 160,
  BOTTOM_Y: 1020,
  LEFT_X: 38,
  RIGHT_X: 605,
  SUBTITLE_Y: 948,
};

/** Shared terrain surface height so nothing floats or sinks unintentionally. */
export function groundY(/* x, z */) {
  return DIM.SOIL_TOP_Y;
}

/** Deterministic PRNG (Mulberry32). Never use Math.random(). */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function invLerp(a, b, v) {
  if (Math.abs(b - a) < 1e-6) return 0;
  return clamp((v - a) / (b - a), 0, 1);
}

export function smoothstep(edge0, edge1, x) {
  const t = invLerp(edge0, edge1, x);
  return t * t * (3 - 2 * t);
}

export function smootherstep(edge0, edge1, x) {
  const t = invLerp(edge0, edge1, x);
  return t * t * t * (t * (t * 6 - 15) + 10);
}

export function easeOutCubic(t) {
  const u = 1 - clamp(t, 0, 1);
  return 1 - u * u * u;
}

export function easeInOutCubic(t) {
  const u = clamp(t, 0, 1);
  return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
}

export function easeOutBack(t, c1 = 1.45) {
  const u = clamp(t, 0, 1);
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2);
}

/**
 * Critically / lightly damped spring settlement for physical drop/snap beats.
 * Returns 0 at t<=0, overshoots subtly, and settles cleanly to 1.
 */
export function springSettle(t, omega = 13.0, zeta = 0.62) {
  if (t <= 0) return 0;
  if (t > 2.5) return 1;
  const wd = omega * Math.sqrt(Math.max(0.01, 1 - zeta * zeta));
  const env = Math.exp(-zeta * omega * t);
  return 1 - env * (Math.cos(wd * t) + (zeta * omega / wd) * Math.sin(wd * t));
}

/**
 * Deterministic synthetic earthquake waveform combining P-wave vertical onset
 * and multi-harmonic S-wave lateral shear.
 *
 * @param {number} localT - Seconds since wave onset
 * @param {object} opts - { pAmp, sAmp, sDelay, duration, freqScale }
 * @returns {{ dx: number, dy: number, dz: number, accelG: number, pEnv: number, sEnv: number }}
 */
export function seismicWave(localT, opts = {}) {
  const {
    pAmp = 0.055,
    sAmp = 0.24,
    sDelay = 1.6,
    duration = 16.0,
    freqScale = 1.0,
  } = opts;

  if (localT <= 0) {
    return { dx: 0, dy: 0, dz: 0, accelG: 0, pEnv: 0, sEnv: 0 };
  }

  const tailFade = 1 - smoothstep(duration - 1.8, duration, localT);
  // P-wave arrives first: rapid vertical compression pulses
  const pEnv = smoothstep(0.0, 0.35, localT) * (1 - 0.55 * smoothstep(sDelay + 0.5, sDelay + 3.0, localT)) * tailFade;
  const dy = pAmp * pEnv * (
    0.62 * Math.sin(localT * 21.0 * freqScale) +
    0.38 * Math.sin(localT * 33.4 * freqScale + 0.9)
  );

  // S-wave arrives slightly later: larger horizontal shear oscillations
  const sLocal = Math.max(0, localT - sDelay);
  const sEnv = smoothstep(0.0, 0.95, sLocal) * tailFade;
  const dx = sAmp * sEnv * (
    0.58 * Math.sin(sLocal * 8.4 * freqScale) +
    0.29 * Math.sin(sLocal * 13.7 * freqScale + 1.3) +
    0.13 * Math.cos(sLocal * 5.1 * freqScale + 0.4)
  );
  const dz = sAmp * 0.14 * sEnv * Math.sin(sLocal * 10.9 * freqScale + 2.1);

  // Normalized effective ground acceleration (0..0.55g) for telemetry & gauges
  const rawG = (Math.abs(dx) / Math.max(0.001, sAmp)) * 0.46 * sEnv +
               (Math.abs(dy) / Math.max(0.001, pAmp)) * 0.14 * pEnv;

  return { dx, dy, dz, accelG: clamp(rawG, 0, 0.55), pEnv, sEnv };
}
