import { PALETTE, SAFE_ZONES, clamp } from "./constants.js";

/**
 * Parse WebVTT timestamps ("hh:mm:ss.mmm") into seconds.
 */
function parseVttTime(str) {
  const m = String(str).trim().match(/(\d+):(\d+):(\d+(?:\.\d+)?)/);
  if (!m) return 0;
  return Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]);
}

function parseVtt(raw) {
  const cues = [];
  const blocks = raw.replace(/\r/g, "").split(/\n\n+/);
  for (const b of blocks) {
    const lines = b.trim().split("\n");
    const timeLineIdx = lines.findIndex((l) => l.includes("-->"));
    if (timeLineIdx < 0) continue;
    const [a, c] = lines[timeLineIdx].split("-->");
    const text = lines.slice(timeLineIdx + 1).join(" ").trim();
    if (!text) continue;
    cues.push({ start: parseVttTime(a), end: parseVttTime(c), text });
  }
  return cues;
}

function wrapLines(ctx, text, maxW) {
  const words = text.split(/\s+/);
  const lines = [];
  let cur = "";
  for (const w of words) {
    const test = cur ? `${cur} ${w}` : w;
    if (ctx.measureText(test).width > maxW && cur) {
      lines.push(cur);
      cur = w;
    } else {
      cur = test;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}

/**
 * Crisp 2D Transparent Editorial Overlay tuned natively for Portrait 9:16 (720x1280)
 * TikTok / YouTube Shorts / Instagram Reels safe zones:
 * - Zero bulky web-dashboard cards or rounded UI pills.
 * - Unboxed architectural editorial titles, hairline ink technical callouts,
 *   live mechanical seismograph trace during dual-viewport duel, and feathered-scrim subtitles
 *   inside the lower-middle safe band (y ~ 945px, cleanly above the bottom 20% platform bar).
 */
export function createOverlay(canvas) {
  const ctx = canvas.getContext("2d");
  let cues = [];

  async function loadSubtitles(url = "/audio/subtitles.vtt") {
    try {
      const res = await fetch(url);
      if (res.ok) {
        cues = parseVtt(await res.text());
      }
    } catch {
      cues = [];
    }
  }

  function resize(w, h) {
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
  }

  function findActiveCue(t) {
    for (let i = 0; i < cues.length; i++) {
      if (t >= cues[i].start && t <= cues[i].end) return cues[i];
    }
    return null;
  }

  function drawTitle(W, alpha) {
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha = alpha;

    // Subtle feathered top-center backdrop gradient for razor clarity over studio cyclorama
    const grad = ctx.createLinearGradient(0, 140, 0, 340);
    grad.addColorStop(0, "rgba(234, 228, 217, 0.0)");
    grad.addColorStop(0.25, "rgba(234, 228, 217, 0.78)");
    grad.addColorStop(0.75, "rgba(234, 228, 217, 0.78)");
    grad.addColorStop(1, "rgba(234, 228, 217, 0.0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 140, W, 200);

    const cx = W * 0.5;
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";

    // Monospaced editorial kicker
    ctx.font = '500 13px "IBM Plex Mono", monospace';
    ctx.fillStyle = PALETTE.accentBrass;
    ctx.fillText("ARSITEKTUR & FISIKA SEISMIK", cx, 198);

    // Hairline architectural rule
    ctx.strokeStyle = "rgba(28, 32, 38, 0.35)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(cx - 110, 212);
    ctx.lineTo(cx + 110, 212);
    ctx.stroke();

    // Main title lockup
    ctx.font = '800 38px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = PALETTE.inkDark;
    ctx.fillText("ANATOMI RUMAH", cx, 256);
    ctx.fillText("TAHAN GEMPA", cx, 298);

    ctx.restore();
  }

  function drawClosing(W, alpha) {
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha = alpha;

    const grad = ctx.createLinearGradient(0, 150, 0, 325);
    grad.addColorStop(0, "rgba(234, 228, 217, 0.0)");
    grad.addColorStop(0.3, "rgba(234, 228, 217, 0.76)");
    grad.addColorStop(0.75, "rgba(234, 228, 217, 0.76)");
    grad.addColorStop(1, "rgba(234, 228, 217, 0.0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 150, W, 175);

    const cx = W * 0.5;
    ctx.textAlign = "center";
    ctx.font = '500 13px "IBM Plex Mono", monospace';
    ctx.fillStyle = PALETTE.accentTeal;
    ctx.fillText("SATU RANGKA · LENTUR · TERKUNCI", cx, 204);

    ctx.strokeStyle = "rgba(28, 32, 38, 0.30)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(cx - 95, 218);
    ctx.lineTo(cx + 95, 218);
    ctx.stroke();

    ctx.font = '800 32px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = PALETTE.inkDark;
    ctx.fillText("ANATOMI RUMAH TAHAN GEMPA", cx, 260);

    ctx.restore();
  }

  function drawSplitChrome(W, H, accelG, t, titleAlpha = 0) {
    const midY = H * 0.5;
    ctx.save();

    // Crisp horizontal machined steel hairline separating Top vs Bottom viewports
    ctx.fillStyle = "#1E232A";
    ctx.fillRect(0, midY - 1.5, W, 3);

    // Compact editorial viewport legends inside TikTok/Reels safe zones (fade top label clear of opening title!)
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";

    const topLabelAlpha = clamp(1 - titleAlpha * 2.2, 0, 1);
    if (topLabelAlpha > 0.02) {
      ctx.save();
      ctx.globalAlpha = topLabelAlpha;
      // Subtle feathered alabaster wash behind label so it stays sharp over bright/dark sky & bricks
      const tg = ctx.createLinearGradient(28, 178, 320, 178);
      tg.addColorStop(0.0, "rgba(234, 228, 217, 0.85)");
      tg.addColorStop(0.78, "rgba(234, 228, 217, 0.72)");
      tg.addColorStop(1.0, "rgba(234, 228, 217, 0.0)");
      ctx.fillStyle = tg;
      ctx.fillRect(28, 164, 292, 28);

      ctx.fillStyle = PALETTE.accentRed;
      ctx.beginPath();
      ctx.arc(44, 178, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = '500 14px "IBM Plex Mono", monospace';
      ctx.fillStyle = PALETTE.inkDark;
      ctx.fillText("ATAS · RUMAH KONVENSIONAL", 58, 178);
      ctx.restore();
    }

    // Bottom viewport label (y = midY + 26 = 666)
    const bg = ctx.createLinearGradient(28, midY + 26, 330, midY + 26);
    bg.addColorStop(0.0, "rgba(234, 228, 217, 0.85)");
    bg.addColorStop(0.78, "rgba(234, 228, 217, 0.72)");
    bg.addColorStop(1.0, "rgba(234, 228, 217, 0.0)");
    ctx.fillStyle = bg;
    ctx.fillRect(28, midY + 12, 302, 28);

    ctx.fillStyle = PALETTE.accentTeal;
    ctx.beginPath();
    ctx.arc(44, midY + 26, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = '500 14px "IBM Plex Mono", monospace';
    ctx.fillStyle = PALETTE.inkDark;
    ctx.fillText("BAWAH · RUMAH TAHAN GEMPA", 58, midY + 26);

    // Live architectural seismograph waveform embedded cleanly on right half of center divider
    const boxX = W - 266;
    const boxW = 228;
    const traceX0 = boxX + 54;
    const traceW = boxW - 64;
    const traceY = midY;

    // Clean alabaster telemetry strip housing BOTH G-readout and waveform trace (never collides with 3D!)
    ctx.fillStyle = "rgba(234, 228, 217, 0.92)";
    ctx.fillRect(boxX, traceY - 21, boxW, 42);
    ctx.strokeStyle = "rgba(30, 35, 42, 0.30)";
    ctx.lineWidth = 1;
    ctx.strokeRect(boxX + 0.5, traceY - 20.5, boxW - 1, 41);

    // Numeric G-force readout tucked neatly inside left of strip
    ctx.font = '500 12.5px "IBM Plex Mono", monospace';
    ctx.fillStyle = accelG > 0.22 ? PALETTE.accentRed : PALETTE.inkDark;
    ctx.textAlign = "left";
    ctx.fillText(`${accelG.toFixed(2)}g`, boxX + 9, traceY + 0.5);

    ctx.strokeStyle = "rgba(30, 35, 42, 0.22)";
    ctx.beginPath();
    ctx.moveTo(traceX0, traceY);
    ctx.lineTo(traceX0 + traceW, traceY);
    ctx.stroke();

    // Deterministic seismic waveform trace scrolling left-to-right
    ctx.strokeStyle = accelG > 0.22 ? PALETTE.accentRed : "#1E232A";
    ctx.lineWidth = 1.85;
    ctx.beginPath();
    const amp = clamp(accelG * 34, 1.2, 16.5);
    for (let i = 0; i <= 48; i++) {
      const frac = i / 48;
      const px = traceX0 + frac * traceW;
      const sampleT = t - (1 - frac) * 1.4;
      const env = Math.sin(frac * Math.PI);
      const val = (
        Math.sin(sampleT * 19.0) * 0.6 +
        Math.sin(sampleT * 31.0 + 1.1) * 0.4
      ) * amp * env;
      const py = traceY + val;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();

    ctx.restore();
  }

  function drawCallouts(callouts) {
    if (!callouts || !callouts.length) return;
    for (const c of callouts) {
      if (c.alpha <= 0.01) continue;
      ctx.save();
      ctx.globalAlpha = c.alpha;

      const x = clamp(c.x, SAFE_ZONES.LEFT_X, SAFE_ZONES.RIGHT_X - 240);
      const y = clamp(c.y, SAFE_ZONES.TOP_Y + 10, SAFE_ZONES.SUBTITLE_Y - 120);

      // Subtle hairline leader connecting label origin to subject focal point
      if (Number.isFinite(c.anchorX) && Number.isFinite(c.anchorY)) {
        ctx.strokeStyle = "rgba(28, 32, 38, 0.50)";
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.moveTo(x + 6, y + 32);
        ctx.lineTo(x + 6, y + 48);
        ctx.lineTo(c.anchorX, c.anchorY);
        ctx.stroke();

        // Precision target dot
        ctx.fillStyle = c.color || PALETTE.inkDark;
        ctx.beginPath();
        ctx.arc(c.anchorX, c.anchorY, 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#F7F4EE";
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }

      // Soft-feathered editorial alabaster wash strictly behind the 2 label lines (unboxed!)
      ctx.font = '500 16px "IBM Plex Mono", monospace';
      const wMain = ctx.measureText(c.text).width;
      ctx.font = '400 14px "Plus Jakarta Sans", sans-serif';
      const wSub = c.sub ? ctx.measureText(c.sub).width : 0;
      const washW = Math.min(540, Math.max(wMain, wSub) + 46);
      const wg = ctx.createLinearGradient(x - 6, y, x + washW, y);
      wg.addColorStop(0.0, "rgba(234, 228, 217, 0.88)");
      wg.addColorStop(0.82, "rgba(234, 228, 217, 0.78)");
      wg.addColorStop(1.0, "rgba(234, 228, 217, 0.0)");
      ctx.fillStyle = wg;
      ctx.fillRect(x - 6, y - 16, washW, 48);

      // Vertical accent tick mark (pure architectural notation — no rounded box!)
      ctx.fillStyle = c.color || PALETTE.inkDark;
      ctx.fillRect(x, y - 11, 3.5, 38);

      ctx.textAlign = "left";
      ctx.textBaseline = "alphabetic";
      ctx.font = '500 16px "IBM Plex Mono", monospace';
      ctx.fillStyle = PALETTE.inkDark;
      ctx.fillText(c.text, x + 12, y + 4);

      if (c.sub) {
        ctx.font = '400 14px "Plus Jakarta Sans", sans-serif';
        ctx.fillStyle = "#2F353D";
        ctx.fillText(c.sub, x + 12, y + 24);
      }

      ctx.restore();
    }
  }

  function drawSubtitle(W, t) {
    const cue = findActiveCue(t);
    if (!cue) return;

    ctx.save();
    ctx.font = '600 25px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    // Stay clear of right-edge TikTok/Reels action buttons (x > 610) & bottom 20% caption bar (y > 1020)
    const maxW = 540;
    const lines = wrapLines(ctx, cue.text, maxW).slice(0, 3);
    const lineH = 34;
    const totalH = lines.length * lineH;
    const centerX = 344; // subtly left-balanced for mobile right-edge icons
    const centerY = SAFE_ZONES.SUBTITLE_Y;

    // Subtle feathered horizontal cinema scrim (NOT a hard bordered box!)
    const scrimTop = centerY - totalH * 0.5 - 22;
    const scrimH = totalH + 44;
    const grad = ctx.createLinearGradient(0, scrimTop, 0, scrimTop + scrimH);
    grad.addColorStop(0.0, "rgba(22, 26, 32, 0.0)");
    grad.addColorStop(0.22, "rgba(22, 26, 32, 0.66)");
    grad.addColorStop(0.78, "rgba(22, 26, 32, 0.66)");
    grad.addColorStop(1.0, "rgba(22, 26, 32, 0.0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, scrimTop, W, scrimH);

    // Crisp alabaster ink with ultra-clean dark micro-outline
    ctx.lineJoin = "round";
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = "rgba(18, 22, 28, 0.72)";
    ctx.fillStyle = PALETTE.inkLight;

    lines.forEach((line, idx) => {
      const ly = centerY - ((lines.length - 1) * lineH) * 0.5 + idx * lineH;
      ctx.strokeText(line, centerX, ly);
      ctx.fillText(line, centerX, ly);
    });

    ctx.restore();
  }

  function render(ovState, { hideSubtitles = false } = {}) {
    const W = canvas.width;
    const H = canvas.height;
    ctx.clearRect(0, 0, W, H);
    if (!ovState) return;

    if (ovState.splitActive) {
      drawSplitChrome(W, H, ovState.seismographG || 0, ovState.seismographT || 0, ovState.titleAlpha || 0);
    }
    drawCallouts(ovState.callouts);
    drawTitle(W, ovState.titleAlpha || 0);
    drawClosing(W, ovState.closingAlpha || 0);
    if (!hideSubtitles) {
      drawSubtitle(W, ovState.seismographT || 0);
    }
  }

  return {
    loadSubtitles,
    resize,
    render,
  };
}
