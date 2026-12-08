import * as THREE from "three";
import { mulberry32 } from "./constants.js";

function makeCanvas(w, h) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return { canvas: c, ctx: c.getContext("2d") };
}

function finalizeTex(canvas, { repeatX = 1, repeatY = 1, srgb = true } = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 4;
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Cast architectural concrete with formwork tie-holes, subtle mineral pores & aggregate variation. */
function makeConcreteMaps() {
  const S = 512;
  const rng = mulberry32(101);
  const col = makeCanvas(S, S);
  const rgh = makeCanvas(S, S);
  const bmp = makeCanvas(S, S);

  col.ctx.fillStyle = "#CFCBC2";
  col.ctx.fillRect(0, 0, S, S);
  rgh.ctx.fillStyle = "#D4D4D4";
  rgh.ctx.fillRect(0, 0, S, S);
  bmp.ctx.fillStyle = "#808080";
  bmp.ctx.fillRect(0, 0, S, S);

  // Broad mineral blotches
  for (let i = 0; i < 420; i++) {
    const x = rng() * S;
    const y = rng() * S;
    const r = 10 + rng() * 38;
    const d = (rng() - 0.5) * 18;
    const base = 204 + d;
    col.ctx.fillStyle = `rgba(${base}, ${base - 4}, ${base - 12}, 0.14)`;
    col.ctx.beginPath();
    col.ctx.arc(x, y, r, 0, Math.PI * 2);
    col.ctx.fill();

    const rv = Math.round(205 + d * 1.4);
    rgh.ctx.fillStyle = `rgba(${rv}, ${rv}, ${rv}, 0.18)`;
    rgh.ctx.beginPath();
    rgh.ctx.arc(x, y, r, 0, Math.PI * 2);
    rgh.ctx.fill();
  }

  // Fine aggregate speckles & air pinholes
  for (let i = 0; i < 4800; i++) {
    const x = rng() * S;
    const y = rng() * S;
    const s = 0.8 + rng() * 2.2;
    const dark = rng() < 0.55;
    col.ctx.fillStyle = dark ? "rgba(115, 110, 102, 0.20)" : "rgba(236, 232, 224, 0.22)";
    col.ctx.fillRect(x, y, s, s);
    bmp.ctx.fillStyle = dark ? "rgba(55, 55, 55, 0.35)" : "rgba(195, 195, 195, 0.25)";
    bmp.ctx.fillRect(x, y, s, s);
  }

  // Architectural formwork panel joint lines & subtle tie-cone dimples
  col.ctx.strokeStyle = "rgba(130, 124, 114, 0.24)";
  col.ctx.lineWidth = 1.5;
  bmp.ctx.strokeStyle = "rgba(60, 60, 60, 0.45)";
  bmp.ctx.lineWidth = 2;
  for (const y of [S * 0.5, S - 1]) {
    col.ctx.beginPath(); col.ctx.moveTo(0, y); col.ctx.lineTo(S, y); col.ctx.stroke();
    bmp.ctx.beginPath(); bmp.ctx.moveTo(0, y); bmp.ctx.lineTo(S, y); bmp.ctx.stroke();
  }
  for (const [tx, ty] of [[128, 128], [384, 128], [128, 384], [384, 384]]) {
    col.ctx.fillStyle = "rgba(120, 115, 106, 0.25)";
    col.ctx.beginPath(); col.ctx.arc(tx, ty, 5.5, 0, Math.PI * 2); col.ctx.fill();
    bmp.ctx.fillStyle = "rgba(35, 35, 35, 0.55)";
    bmp.ctx.beginPath(); bmp.ctx.arc(tx, ty, 5.5, 0, Math.PI * 2); bmp.ctx.fill();
  }

  return {
    map: finalizeTex(col.canvas, { repeatX: 2, repeatY: 2, srgb: true }),
    roughnessMap: finalizeTex(rgh.canvas, { repeatX: 2, repeatY: 2, srgb: false }),
    bumpMap: finalizeTex(bmp.canvas, { repeatX: 2, repeatY: 2, srgb: false }),
  };
}

/** Terracotta running-bond masonry wall texture with recessed lime mortar joints & kiln variation. */
function makeBrickWallMaps() {
  const S = 512;
  const rng = mulberry32(202);
  const col = makeCanvas(S, S);
  const rgh = makeCanvas(S, S);
  const bmp = makeCanvas(S, S);

  // Recessed pale lime mortar base
  col.ctx.fillStyle = "#D8D2C6";
  col.ctx.fillRect(0, 0, S, S);
  rgh.ctx.fillStyle = "#E8E8E8";
  rgh.ctx.fillRect(0, 0, S, S);
  bmp.ctx.fillStyle = "#363636";
  bmp.ctx.fillRect(0, 0, S, S);

  const rows = 8;
  const cols = 4;
  const rowH = S / rows;
  const colW = S / cols;
  const gap = 5;

  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (colW * 0.5);
    for (let c = -1; c <= cols; c++) {
      const bx = c * colW + offset + gap * 0.5;
      const by = r * rowH + gap * 0.5;
      const bw = colW - gap;
      const bh = rowH - gap;

      // Kiln terracotta tone variation
      const tone = (rng() - 0.5) * 28;
      const cr = Math.round(182 + tone);
      const cg = Math.round(92 + tone * 0.55);
      const cb = Math.round(67 + tone * 0.40);
      col.ctx.fillStyle = `rgb(${cr}, ${cg}, ${cb})`;
      col.ctx.fillRect(bx, by, bw, bh);

      // Slightly darker bevel shadow around each brick edge
      col.ctx.strokeStyle = "rgba(92, 42, 28, 0.28)";
      col.ctx.lineWidth = 2;
      col.ctx.strokeRect(bx + 1, by + 1, bw - 2, bh - 2);

      const rv = Math.round(212 + (rng() - 0.5) * 24);
      rgh.ctx.fillStyle = `rgb(${rv}, ${rv}, ${rv})`;
      rgh.ctx.fillRect(bx, by, bw, bh);

      bmp.ctx.fillStyle = "#CCCCCC";
      bmp.ctx.fillRect(bx, by, bw, bh);

      // Clay grain inside brick
      for (let g = 0; g < 38; g++) {
        const gx = bx + rng() * bw;
        const gy = by + rng() * bh;
        col.ctx.fillStyle = rng() < 0.5 ? "rgba(75,32,20,0.16)" : "rgba(235,175,145,0.12)";
        col.ctx.fillRect(gx, gy, 2.5, 2.0);
        bmp.ctx.fillStyle = rng() < 0.5 ? "rgba(155,155,155,0.45)" : "rgba(235,235,235,0.4)";
        bmp.ctx.fillRect(gx, gy, 2.2, 1.8);
      }
    }
  }

  return {
    map: finalizeTex(col.canvas, { repeatX: 2.2, repeatY: 1.8, srgb: true }),
    roughnessMap: finalizeTex(rgh.canvas, { repeatX: 2.2, repeatY: 1.8, srgb: false }),
    bumpMap: finalizeTex(bmp.canvas, { repeatX: 2.2, repeatY: 1.8, srgb: false }),
  };
}

/** Deformed steel rebar (besi ulir) diagonal transverse ribs for macro authenticity. */
function makeRebarMaps() {
  const S = 256;
  const rng = mulberry32(303);
  const col = makeCanvas(S, S);
  const rgh = makeCanvas(S, S);
  const bmp = makeCanvas(S, S);

  col.ctx.fillStyle = "#3E444D";
  col.ctx.fillRect(0, 0, S, S);
  rgh.ctx.fillStyle = "#707070";
  rgh.ctx.fillRect(0, 0, S, S);
  bmp.ctx.fillStyle = "#525252";
  bmp.ctx.fillRect(0, 0, S, S);

  // Transverse diagonal ribs
  const step = 16;
  for (let y = -S; y < S * 2; y += step) {
    col.ctx.strokeStyle = "rgba(105, 114, 126, 0.45)";
    col.ctx.lineWidth = 4.5;
    col.ctx.beginPath();
    col.ctx.moveTo(0, y);
    col.ctx.lineTo(S, y + 36);
    col.ctx.stroke();

    bmp.ctx.strokeStyle = "#EFEFEF";
    bmp.ctx.lineWidth = 5.5;
    bmp.ctx.beginPath();
    bmp.ctx.moveTo(0, y);
    bmp.ctx.lineTo(S, y + 36);
    bmp.ctx.stroke();

    rgh.ctx.strokeStyle = "#484848";
    rgh.ctx.lineWidth = 4;
    rgh.ctx.beginPath();
    rgh.ctx.moveTo(0, y);
    rgh.ctx.lineTo(S, y + 36);
    rgh.ctx.stroke();
  }

  // Subtle rolled-mill scale oxidation
  for (let i = 0; i < 650; i++) {
    const x = rng() * S;
    const y = rng() * S;
    col.ctx.fillStyle = rng() < 0.35 ? "rgba(110, 74, 52, 0.16)" : "rgba(25, 28, 34, 0.18)";
    col.ctx.fillRect(x, y, 3, 2);
  }

  return {
    map: finalizeTex(col.canvas, { repeatX: 1, repeatY: 14, srgb: true }),
    roughnessMap: finalizeTex(rgh.canvas, { repeatX: 1, repeatY: 14, srgb: false }),
    bumpMap: finalizeTex(bmp.canvas, { repeatX: 1, repeatY: 14, srgb: false }),
  };
}

/** Machined brushed gunmetal steel for hydraulic shake table. */
function makeBrushedSteelMaps() {
  const S = 512;
  const rng = mulberry32(404);
  const col = makeCanvas(S, S);
  const rgh = makeCanvas(S, S);
  const bmp = makeCanvas(S, S);

  col.ctx.fillStyle = "#292F37";
  col.ctx.fillRect(0, 0, S, S);
  rgh.ctx.fillStyle = "#686868";
  rgh.ctx.fillRect(0, 0, S, S);
  bmp.ctx.fillStyle = "#808080";
  bmp.ctx.fillRect(0, 0, S, S);

  for (let y = 0; y < S; y++) {
    const d = (rng() - 0.5) * 16;
    const c = Math.round(41 + d);
    col.ctx.fillStyle = `rgba(${c}, ${c + 5}, ${c + 12}, 0.55)`;
    col.ctx.fillRect(0, y, S, 1);
    const rv = Math.round(98 + d * 2.2);
    rgh.ctx.fillStyle = `rgb(${rv}, ${rv}, ${rv})`;
    rgh.ctx.fillRect(0, y, S, 1);
    const bv = Math.round(128 + d * 2.5);
    bmp.ctx.fillStyle = `rgb(${bv}, ${bv}, ${bv})`;
    bmp.ctx.fillRect(0, y, S, 1);
  }

  // Subtle machined T-slot grooves
  for (let i = 1; i < 4; i++) {
    const gy = Math.round((S / 4) * i);
    col.ctx.fillStyle = "rgba(12, 15, 19, 0.55)";
    col.ctx.fillRect(0, gy - 2, S, 4);
    bmp.ctx.fillStyle = "#202020";
    bmp.ctx.fillRect(0, gy - 2, S, 4);
  }

  return {
    map: finalizeTex(col.canvas, { repeatX: 2, repeatY: 2, srgb: true }),
    roughnessMap: finalizeTex(rgh.canvas, { repeatX: 2, repeatY: 2, srgb: false }),
    bumpMap: finalizeTex(bmp.canvas, { repeatX: 2, repeatY: 2, srgb: false }),
  };
}

/** 4-Layer Geological Cross-Section Soil (humus -> clay -> sand/gravel -> fractured bedrock). */
function makeSoilStrataMaps() {
  const W = 512;
  const H = 512;
  const rng = mulberry32(505);
  const col = makeCanvas(W, H);
  const bmp = makeCanvas(W, H);

  const bands = [
    { y0: 0.00, y1: 0.16, hex: "#5C4A3A", pebbles: 140, grain: 0.22 },
    { y0: 0.16, y1: 0.44, hex: "#8B694D", pebbles: 220, grain: 0.18 },
    { y0: 0.44, y1: 0.72, hex: "#B09A7C", pebbles: 580, grain: 0.25 },
    { y0: 0.72, y1: 1.00, hex: "#4D5259", pebbles: 260, grain: 0.28 },
  ];

  bmp.ctx.fillStyle = "#808080";
  bmp.ctx.fillRect(0, 0, W, H);

  for (const b of bands) {
    const yStart = b.y0 * H;
    const yEnd = b.y1 * H;
    col.ctx.fillStyle = b.hex;
    col.ctx.fillRect(0, yStart, W, yEnd - yStart + 2);

    // Organic undulating sediment striations
    for (let s = 0; s < 14; s++) {
      const sy = yStart + rng() * (yEnd - yStart);
      col.ctx.strokeStyle = rng() < 0.5 ? "rgba(32, 24, 18, 0.16)" : "rgba(230, 215, 195, 0.13)";
      col.ctx.lineWidth = 2 + rng() * 5;
      col.ctx.beginPath();
      for (let x = 0; x <= W; x += 32) {
        const wy = sy + Math.sin(x * 0.025 + s) * 3.5;
        if (x === 0) col.ctx.moveTo(x, wy);
        else col.ctx.lineTo(x, wy);
      }
      col.ctx.stroke();
    }

    // Pebbles & granular grit
    for (let p = 0; p < b.pebbles; p++) {
      const px = rng() * W;
      const py = yStart + 3 + rng() * Math.max(4, yEnd - yStart - 6);
      const rx = 1.5 + rng() * 5.0;
      const ry = rx * (0.55 + rng() * 0.45);
      const bright = rng() < 0.5;
      col.ctx.fillStyle = bright ? "rgba(222, 210, 192, 0.34)" : "rgba(38, 34, 30, 0.34)";
      col.ctx.beginPath();
      col.ctx.ellipse(px, py, rx, ry, rng() * Math.PI, 0, Math.PI * 2);
      col.ctx.fill();

      bmp.ctx.fillStyle = bright ? "rgba(210,210,210,0.45)" : "rgba(50,50,50,0.45)";
      bmp.ctx.beginPath();
      bmp.ctx.ellipse(px, py, rx, ry, rng() * Math.PI, 0, Math.PI * 2);
      bmp.ctx.fill();
    }
  }

  // Soft geological horizon transitions
  for (const boundary of [0.16, 0.44, 0.72]) {
    const by = boundary * H;
    col.ctx.strokeStyle = "rgba(32, 26, 20, 0.32)";
    col.ctx.lineWidth = 3;
    col.ctx.beginPath();
    for (let x = 0; x <= W; x += 24) {
      const wy = by + Math.sin(x * 0.03 + boundary * 10) * 4;
      if (x === 0) col.ctx.moveTo(x, wy);
      else col.ctx.lineTo(x, wy);
    }
    col.ctx.stroke();
  }

  return {
    map: finalizeTex(col.canvas, { repeatX: 1, repeatY: 1, srgb: true }),
    bumpMap: finalizeTex(bmp.canvas, { repeatX: 1, repeatY: 1, srgb: false }),
  };
}

/** Ribbed heavy clay roof tiles (conventional house) vs corrugated lightweight metal roof. */
function makeRoofMaps() {
  const S = 512;
  const rng = mulberry32(606);

  // Heavy terracotta roof tiles
  const clayC = makeCanvas(S, S);
  const clayB = makeCanvas(S, S);
  clayC.ctx.fillStyle = "#91412D";
  clayC.ctx.fillRect(0, 0, S, S);
  clayB.ctx.fillStyle = "#707070";
  clayB.ctx.fillRect(0, 0, S, S);

  const cols = 10;
  const rows = 8;
  const cw = S / cols;
  const rh = S / rows;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = c * cw;
      const y = r * rh;
      const grad = clayC.ctx.createLinearGradient(x, y, x + cw, y);
      const shift = (rng() - 0.5) * 16;
      grad.addColorStop(0.0, `rgb(${128 + shift}, ${56 + shift * 0.5}, ${38 + shift * 0.4})`);
      grad.addColorStop(0.45, `rgb(${172 + shift}, ${82 + shift * 0.5}, ${56 + shift * 0.4})`);
      grad.addColorStop(1.0, `rgb(${112 + shift}, ${46 + shift * 0.5}, ${30 + shift * 0.4})`);
      clayC.ctx.fillStyle = grad;
      clayC.ctx.fillRect(x, y, cw, rh - 3);
      clayC.ctx.fillStyle = "rgba(42, 16, 10, 0.55)";
      clayC.ctx.fillRect(x, y + rh - 3, cw, 3);

      const bGrad = clayB.ctx.createLinearGradient(x, y, x + cw, y);
      bGrad.addColorStop(0.0, "#404040");
      bGrad.addColorStop(0.5, "#EAEAEA");
      bGrad.addColorStop(1.0, "#404040");
      clayB.ctx.fillStyle = bGrad;
      clayB.ctx.fillRect(x, y, cw, rh - 3);
      clayB.ctx.fillStyle = "#181818";
      clayB.ctx.fillRect(x, y + rh - 3, cw, 3);
    }
  }

  // Lightweight standing-seam galvanized steel sheet
  const metC = makeCanvas(S, S);
  const metB = makeCanvas(S, S);
  metC.ctx.fillStyle = "#6F7B86";
  metC.ctx.fillRect(0, 0, S, S);
  metB.ctx.fillStyle = "#787878";
  metB.ctx.fillRect(0, 0, S, S);
  const ribs = 16;
  const rw = S / ribs;
  for (let i = 0; i < ribs; i++) {
    const rx = i * rw;
    metC.ctx.fillStyle = "#8C98A4";
    metC.ctx.fillRect(rx, 0, 5, S);
    metC.ctx.fillStyle = "#4F5A64";
    metC.ctx.fillRect(rx + 5, 0, 3, S);
    metB.ctx.fillStyle = "#F0F0F0";
    metB.ctx.fillRect(rx, 0, 5, S);
    metB.ctx.fillStyle = "#353535";
    metB.ctx.fillRect(rx + 5, 0, 3, S);
  }

  return {
    clayMap: finalizeTex(clayC.canvas, { repeatX: 2, repeatY: 1.5, srgb: true }),
    clayBump: finalizeTex(clayB.canvas, { repeatX: 2, repeatY: 1.5, srgb: false }),
    metalMap: finalizeTex(metC.canvas, { repeatX: 2, repeatY: 1, srgb: true }),
    metalBump: finalizeTex(metB.canvas, { repeatX: 2, repeatY: 1, srgb: false }),
  };
}

/** Warm minimalist oak wood floorboards for cutaway interior. */
function makeWoodFloorMap() {
  const S = 512;
  const rng = mulberry32(707);
  const col = makeCanvas(S, S);
  const planks = 8;
  const pw = S / planks;
  for (let i = 0; i < planks; i++) {
    const d = (rng() - 0.5) * 18;
    col.ctx.fillStyle = `rgb(${194 + d}, ${156 + d * 0.8}, ${114 + d * 0.6})`;
    col.ctx.fillRect(i * pw, 0, pw - 2, S);
    col.ctx.fillStyle = "rgba(90, 62, 38, 0.45)";
    col.ctx.fillRect((i + 1) * pw - 2, 0, 2, S);
    for (let g = 0; g < 18; g++) {
      col.ctx.fillStyle = "rgba(125, 88, 52, 0.10)";
      col.ctx.fillRect(i * pw + rng() * pw, 0, 2, S);
    }
  }
  return finalizeTex(col.canvas, { repeatX: 2, repeatY: 2, srgb: true });
}

/** Architectural studio floor limestone with subtle hairline drafting grid. */
function makeStudioFloorMap() {
  const S = 512;
  const rng = mulberry32(808);
  const col = makeCanvas(S, S);
  col.ctx.fillStyle = "#DDD5C8";
  col.ctx.fillRect(0, 0, S, S);
  for (let i = 0; i < 1800; i++) {
    const x = rng() * S;
    const y = rng() * S;
    col.ctx.fillStyle = rng() < 0.5 ? "rgba(170,160,145,0.12)" : "rgba(248,244,236,0.14)";
    col.ctx.fillRect(x, y, 2, 2);
  }
  col.ctx.strokeStyle = "rgba(130, 122, 110, 0.22)";
  col.ctx.lineWidth = 1.5;
  col.ctx.strokeRect(0.5, 0.5, S - 1, S - 1);
  return finalizeTex(col.canvas, { repeatX: 16, repeatY: 16, srgb: true });
}

/** Soft radial-feathered limestone dust puff texture (zero hard polygon edges!). */
function makeDustPuffMap() {
  const S = 256;
  const rng = mulberry32(858);
  const c = makeCanvas(S, S);
  const cx = S * 0.5;
  const cy = S * 0.5;

  // Multi-lobe organic cloud silhouette inside soft radial falloff
  for (let i = 0; i < 9; i++) {
    const ox = cx + (rng() - 0.5) * 44;
    const oy = cy + (rng() - 0.5) * 44;
    const rad = 52 + rng() * 44;
    const g = c.ctx.createRadialGradient(ox, oy, rad * 0.08, ox, oy, rad);
    g.addColorStop(0.0, "rgba(224, 216, 202, 0.30)");
    g.addColorStop(0.55, "rgba(218, 208, 192, 0.16)");
    g.addColorStop(1.0, "rgba(214, 204, 188, 0.0)");
    c.ctx.fillStyle = g;
    c.ctx.beginPath();
    c.ctx.arc(ox, oy, rad, 0, Math.PI * 2);
    c.ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c.canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createTextures() {
  return {
    concrete: makeConcreteMaps(),
    brickWall: makeBrickWallMaps(),
    rebar: makeRebarMaps(),
    brushedSteel: makeBrushedSteelMaps(),
    soilStrata: makeSoilStrataMaps(),
    roof: makeRoofMaps(),
    woodFloor: makeWoodFloorMap(),
    studioFloor: makeStudioFloorMap(),
    dustPuff: makeDustPuffMap(),
  };
}
