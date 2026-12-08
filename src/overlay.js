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

  function drawSplitChrome(W, H, accelG, t) {
    const midY = H * 0.5;
    ctx.save();

    // Crisp horizontal machined steel hairline separating Top vs Bottom viewports
    ctx.fillStyle = "#1E232A";
    ctx.fillRect(0, midY - 1.5, W, 3);

    // Compact editorial viewport legends inside TikTok/Reels safe zones (no web cards!)
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";

    // Top viewport label (y = 178, safely below top 12% bar)
    ctx.fillStyle = PALETTE.accentRed;
    ctx.beginPath();
    ctx.arc(44, 178, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = '500 14px "IBM Plex Mono", monospace';
    ctx.fillStyle = PALETTE.inkDark;
    ctx.fillText("ATAS · RUMAH KONVENSIONAL", 58, 178);

    // Bottom viewport label (y = midY + 26 = 666)
    ctx.fillStyle = PALETTE.accentTeal;
    ctx.beginPath();
    ctx.arc(44, midY + 26, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.inkDark;
    ctx.fillText("BAWAH · RUMAH TAHAN GEMPA", 58, midY + 26);

    // Live architectural seismograph waveform embedded cleanly on right half of center divider
    const traceX0 = W - 260;
    const traceW = 190;
    const traceY = midY;

    // Subtle light backing strip strictly behind the needle trace
    ctx.fillStyle = "rgba(234, 228, 217, 0.88)";
    ctx.fillRect(traceX0 - 8, traceY - 22, traceW + 16, 44);
    ctx.strokeStyle = "rgba(30, 35, 42, 0.25)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(traceX0, traceY);
    ctx.lineTo(traceX0 + traceW, traceY);
    ctx.stroke();

    // Deterministic seismic waveform trace scrolling left-to-right
    ctx.strokeStyle = accelG > 0.22 ? PALETTE.accentRed : "#1E232A";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    const amp = clamp(accelG * 34, 1.2, 18);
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

    // Numeric G-force readout
    ctx.font = '500 12px "IBM Plex Mono", monospace';
    ctx.fillStyle = PALETTE.inkDark;
    ctx.textAlign = "right";
    ctx.fillText(`${accelG.toFixed(2)}g`, traceX0 - 16, traceY + 1);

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

      // Vertical accent tick mark (pure architectural notation — no rounded box!)
      ctx.fillStyle = c.color || PALETTE.inkDark;
      ctx.fillRect(x, y - 10, 3.5, 36);

      ctx.textAlign = "left";
      ctx.textBaseline = "alphabetic";
      ctx.font = '500 15px "IBM Plex Mono", monospace';
      ctx.fillStyle = PALETTE.inkDark;
      // Soft halo for readability across sunlit concrete/terracotta
      ctx.lineWidth = 4;
      ctx.strokeStyle = "rgba(234, 228, 217, 0.85)";
      ctx.strokeText(c.text, x + 12, y + 4);
      ctx.fillText(c.text, x + 12, y + 4);

      if (c.sub) {
        ctx.font = '400 13.5px "Plus Jakarta Sans", sans-serif';
        ctx.fillStyle = "#3A4048";
        ctx.strokeText(c.sub, x + 12, y + 23);
        ctx.fillText(c.sub, x + 12, y + 23);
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
      drawSplitChrome(W, H, ovState.seismographG || 0, ovState.seismographT || 0);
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
