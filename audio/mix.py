#!/usr/bin/env python3
"""
Hybrid 3-stem stereo sound design & mix for 'Anatomi Rumah Tahan Gempa' (9:16).
Blends real CC0 recordings (assets/sfx/*.wav) with custom physical-modeling DSP (tools/dsp.py),
synced 100% to audio/events.json exported from window.EV, over a living ducked architectural
studio ambience bed with an intentional quiet breath before the closing line.
"""

import json
import os
import sys
import numpy as np

sys.path.insert(0, os.path.abspath("tools"))
from dsp import (
    SR,
    add,
    bp,
    brown,
    bus,
    compress,
    duck,
    env_ar,
    env_exp,
    fade,
    hp,
    limit,
    load_wav,
    lp,
    make_rng,
    modal,
    noise,
    norm,
    pink,
    room,
    saturate,
    save_wav,
    stereo_wide,
    sweep,
    swept_bp,
    time_axis,
)

LEAD_IN = 0.35  # Must match --offset-sec passed to vtt.mjs


def maybe_load_cc0(rel_path: str, pitch: float = 1.0, max_sec: float | None = None):
    if not os.path.exists(rel_path):
        return None
    try:
        sig = load_wav(rel_path, target_sr=SR, mono=True, pitch=pitch)
        if sig.size < 480:
            return None
        if max_sec is not None:
            sig = sig[: int(round(max_sec * SR))]
        return fade(hp(sig, 55.0), 0.01, 0.04)
    except Exception:
        return None


def synth_rumble(dur: float, f0: float, f1: float, rng, cc0_path="assets/sfx/rumble.wav"):
    t = time_axis(dur)
    sub = sweep(np.linspace(f0, f1, len(t))) * 0.55
    sub2 = sweep(np.linspace(f0 * 1.48, f1 * 1.35, len(t)), phase0=0.9) * 0.30
    br = lp(brown(dur, rng), 145.0) * 0.90
    mid = bp(pink(dur, rng), 90.0, 380.0) * 0.32
    env = env_ar(dur, attack=0.12, release=min(1.4, dur * 0.45))
    sig = saturate((sub + sub2 + br + mid) * env, drive=1.5)
    cc0 = maybe_load_cc0(cc0_path, pitch=rng.uniform(0.90, 1.08), max_sec=dur)
    if cc0 is not None:
        pad = np.zeros(len(sig))
        n = min(len(sig), len(cc0))
        pad[:n] = norm(cc0[:n]) * 0.48
        sig = sig * 0.72 + pad * env
    return fade(norm(sig), 0.02, 0.08)


def synth_rebar_clink(rng, pitch_scale=1.0):
    dur = 0.42
    exc = hp(noise(0.012, rng), 900.0) * env_exp(0.012, 0.0022)
    p = pitch_scale * rng.uniform(0.92, 1.09)
    modes = [
        (510 * p, 0.24, 0.80),
        (1340 * p, 0.19, 1.00),
        (2690 * p, 0.12, 0.72),
        (4280 * p, 0.07, 0.42),
    ]
    res = modal(exc, modes, tail_sec=dur)[: int(dur * SR)]
    click = bp(noise(0.025, rng), 1800, 6200) * env_exp(0.025, 0.003)
    res[: len(click)] += click * 0.45
    return fade(norm(res), 0.002, 0.03)


def synth_brick_snap(rng, count=1):
    total_dur = 0.32 + count * 0.14
    out = np.zeros(int(total_dur * SR))
    cc0 = maybe_load_cc0("assets/sfx/stone_hit.wav", pitch=rng.uniform(0.92, 1.12), max_sec=0.4)
    for k in range(count):
        at = int((k * rng.uniform(0.09, 0.14)) * SR)
        exc = bp(noise(0.014, rng), 350, 3200) * env_exp(0.014, 0.003)
        p = rng.uniform(0.88, 1.16)
        hit = modal(exc, [(340 * p, 0.07, 0.9), (790 * p, 0.05, 0.75), (1620 * p, 0.03, 0.5)], tail_sec=0.22)
        hit = norm(hit) * rng.uniform(0.75, 1.0)
        if cc0 is not None and k % 2 == 0:
            n = min(len(hit), len(cc0))
            hit[:n] = hit[:n] * 0.65 + norm(cc0[:n]) * 0.45
        end = min(len(out), at + len(hit))
        out[at:end] += hit[: end - at]
    return fade(norm(out), 0.003, 0.04)


def synth_crack(rng, heavy=False):
    dur = 0.95 if heavy else 0.55
    t = time_axis(dur)
    # Sharp brittle snap transients + staggered secondary fractures
    out = np.zeros(len(t))
    snaps = [0.0, 0.055, 0.14, 0.27] if heavy else [0.0, 0.07, 0.16]
    for s in snaps:
        idx = int(s * SR)
        imp = hp(noise(0.03, rng), 600.0) * env_exp(0.03, 0.0045)
        p = rng.uniform(0.85, 1.20)
        body = modal(imp, [(260 * p, 0.09, 0.9), (680 * p, 0.06, 0.7), (1950 * p, 0.035, 0.55)], tail_sec=0.28)
        end = min(len(out), idx + len(body))
        out[idx:end] += norm(body[: end - idx]) * rng.uniform(0.65, 1.0)
    # Low masonry crunch weight
    crunch = bp(brown(dur, rng), 80, 720) * env_exp(dur, 0.24 if heavy else 0.14)
    out = saturate(out + crunch * 0.55, drive=1.7)
    cc0 = maybe_load_cc0("assets/sfx/debris.wav", pitch=rng.uniform(0.9, 1.1), max_sec=dur)
    if cc0 is not None:
        n = min(len(out), len(cc0))
        out[:n] = out[:n] * 0.62 + norm(cc0[:n]) * 0.52 * env_exp(n, 0.35 if heavy else 0.2)
    return fade(norm(out), 0.002, 0.05)


def synth_collapse(rng):
    dur = 2.6
    t = time_axis(dur)
    # Deep roof impact thud + cascading masonry fracture + debris scatter
    thud = sweep(np.linspace(115.0, 32.0, int(0.45 * SR))) * env_exp(0.45, 0.14)
    out = np.zeros(len(t))
    out[: len(thud)] += thud * 0.95
    crack_layer = synth_crack(rng, heavy=True)
    out[: len(crack_layer)] += crack_layer * 0.85
    # Tumbling brick scatter tail
    for _ in range(14):
        at = int(rng.uniform(0.18, 2.05) * SR)
        exc = bp(noise(0.015, rng), 400, 3800) * env_exp(0.015, 0.003)
        p = rng.uniform(0.78, 1.32)
        b = modal(exc, [(310 * p, 0.06, 0.8), (820 * p, 0.04, 0.65)], tail_sec=0.16)
        end = min(len(out), at + len(b))
        out[at:end] += norm(b[: end - at]) * rng.uniform(0.18, 0.45)
    dust_air = lp(pink(dur, rng), 520.0) * env_ar(dur, 0.12, 1.4) * 0.35
    out += dust_air
    cc0 = maybe_load_cc0("assets/sfx/debris.wav", pitch=rng.uniform(0.88, 1.05), max_sec=dur)
    if cc0 is not None:
        n = min(len(out), len(cc0))
        out[:n] = out[:n] * 0.65 + norm(cc0[:n]) * 0.55 * env_ar(n, 0.02, 0.9)
    return fade(norm(saturate(out, 1.5)), 0.004, 0.15)


def synth_hydraulic(rng, dur=1.25, stop=False):
    t = time_axis(dur)
    # Pressurized pneumatic/hydraulic air hiss via swept bandpass + mechanical solenoid clunk
    f_curve = np.linspace(2600.0, 580.0, len(t)) if stop else np.linspace(650.0, 2100.0, len(t))
    hiss = swept_bp(pink(dur, rng), f_curve, bw_ratio=0.40) * env_ar(dur, 0.06, dur * 0.65)
    clunk_exc = lp(noise(0.02, rng), 1400.0) * env_exp(0.02, 0.004)
    clunk = modal(clunk_exc, [(165, 0.09, 1.0), (490, 0.06, 0.6), (1120, 0.03, 0.35)], tail_sec=0.22)
    out = hiss * 0.72
    out[: len(clunk)] += norm(clunk) * (0.75 if not stop else 0.55)
    cc0 = maybe_load_cc0("assets/sfx/hydraulic.wav", pitch=rng.uniform(0.95, 1.06), max_sec=dur)
    if cc0 is not None:
        n = min(len(out), len(cc0))
        out[:n] = out[:n] * 0.62 + norm(cc0[:n]) * 0.45 * env_ar(n, 0.03, 0.35)
    return fade(norm(out), 0.005, 0.12)


def synth_whoosh(rng, dur=0.75, low=240.0, high=1150.0):
    t = time_axis(dur)
    f_curve = low + (high - low) * np.sin(np.linspace(0, np.pi, len(t)))
    sig = swept_bp(pink(dur, rng), f_curve, bw_ratio=0.45) * env_ar(dur, dur * 0.32, dur * 0.48)
    return fade(norm(sig), 0.015, 0.06)


def synth_granular(rng, dur=1.6, bright=True):
    src = pink(dur, rng) if bright else brown(dur, rng)
    filt = bp(src, 320.0, 2600.0) if bright else bp(src, 110.0, 820.0)
    # Modulate with coarse granular texture
    grain_mod = 0.55 + 0.45 * np.abs(lp(noise(dur, rng), 18.0))
    sig = filt * grain_mod * env_ar(dur, 0.12, 0.55)
    cc0 = maybe_load_cc0("assets/sfx/gravel.wav", pitch=rng.uniform(0.92, 1.08), max_sec=dur)
    if cc0 is not None:
        n = min(len(sig), len(cc0))
        sig[:n] = sig[:n] * 0.55 + norm(cc0[:n]) * 0.55 * env_ar(n, 0.08, 0.35)
    return fade(norm(sig), 0.02, 0.08)


def synth_isolator_shear(rng, dur=2.2):
    t = time_axis(dur)
    # Deep vulcanized rubber elastic shear groan + subtle damped steel friction
    f_mod = 72.0 + 26.0 * np.sin(2 * np.pi * 0.85 * t)
    groan = sweep(f_mod) * 0.42 + sweep(f_mod * 1.98, phase0=0.4) * 0.22
    rub = swept_bp(brown(dur, rng), 140.0 + 180.0 * np.abs(np.sin(2 * np.pi * 0.85 * t)), bw_ratio=0.45) * 0.65
    sig = saturate((groan + rub) * env_ar(dur, 0.18, 0.65), drive=1.4)
    return fade(norm(lp(sig, 680.0)), 0.03, 0.12)


def synth_strain_hum(rng, dur=2.4):
    t = time_axis(dur)
    f = 92.0 + 14.0 * np.sin(2 * np.pi * 0.55 * t)
    body = sweep(f) * 0.45 + sweep(f * 1.5, phase0=0.7) * 0.25 + bp(brown(dur, rng), 60, 260) * 0.35
    return fade(norm(body * env_ar(dur, 0.25, 0.75)), 0.04, 0.15)


def synth_creak(rng, dur=0.95):
    t = time_axis(dur)
    # Metal-under-stress micro-creak
    f = np.linspace(380.0, 210.0, len(t)) + 45.0 * np.sin(2 * np.pi * 14.0 * t)
    exc = bp(noise(dur, rng), 250, 1800) * (0.4 + 0.6 * np.maximum(0, np.sin(2 * np.pi * 11.0 * t)))
    res = modal(exc * env_ar(dur, 0.08, 0.35), [(320, 0.06, 0.8), (740, 0.04, 0.65), (1480, 0.025, 0.4)], tail_sec=0.25)[: len(t)]
    sig = norm(res) * 0.7 + sweep(f) * env_ar(dur, 0.1, 0.4) * 0.35
    return fade(norm(sig), 0.01, 0.08)


def build_event_sound(e, rng):
    tp = e["type"]
    if tp == "hydraulic_engage":
        return synth_hydraulic(rng, dur=1.2, stop=False)
    if tp == "table_stop_hiss":
        return synth_hydraulic(rng, dur=1.1, stop=True)
    if tp == "hook_jolt":
        return synth_rumble(2.4, 58.0, 28.0, rng)
    if tp == "p_wave_pulse":
        return synth_rumble(1.9, 68.0, 38.0, rng)
    if tp == "s_wave_surge":
        return synth_rumble(4.6, 52.0, 24.0, rng)
    if tp == "quake_s_peak":
        return synth_rumble(5.2, 48.0, 22.0, rng)
    if tp == "brick_crack_light":
        return synth_crack(rng, heavy=False)
    if tp == "brick_crack_x":
        return synth_crack(rng, heavy=True)
    if tp == "wall_collapse":
        return synth_collapse(rng)
    if tp == "debris_tumble":
        return synth_brick_snap(rng, count=7)
    if tp in ("roof_shift", "heavy_thud", "concrete_thud"):
        dur = 0.72
        thud = sweep(np.linspace(110.0, 34.0, int(dur * SR))) * env_exp(dur, 0.13)
        grit = lp(brown(dur, rng), 340.0) * env_exp(dur, 0.16) * 0.5
        return fade(norm(saturate(thud + grit, 1.5)), 0.003, 0.08)
    if tp in ("scene_whoosh", "cutaway_peel", "roof_lift_whoosh"):
        return synth_whoosh(rng, dur=0.78 if tp != "cutaway_peel" else 0.95, low=210, high=1280)
    if tp == "soil_cut":
        return synth_granular(rng, dur=1.35, bright=False)
    if tp == "gravel_pour":
        return synth_granular(rng, dur=1.75, bright=True)
    if tp == "concrete_pour":
        return synth_granular(rng, dur=1.85, bright=False)
    if tp == "rebar_clink":
        return synth_rebar_clink(rng, pitch_scale=1.0)
    if tp == "stirrup_snap":
        return synth_rebar_clink(rng, pitch_scale=1.42)
    if tp == "hook_lock_135":
        # Two tight metallic lock snaps + satisfying resonant chime
        s1 = synth_rebar_clink(rng, pitch_scale=1.18)
        s2 = synth_rebar_clink(rng, pitch_scale=1.52)
        out = np.zeros(len(s1) + int(0.14 * SR))
        out[: len(s1)] += s1
        out[int(0.11 * SR) : int(0.11 * SR) + len(s2)] += s2 * 0.9
        return fade(norm(out), 0.002, 0.05)
    if tp == "ring_balk_lock":
        thud = sweep(np.linspace(125.0, 42.0, int(0.45 * SR))) * env_exp(0.45, 0.11)
        cl = synth_rebar_clink(rng, pitch_scale=0.92)
        out = np.zeros(max(len(thud), len(cl)))
        out[: len(thud)] += thud * 0.85
        out[: len(cl)] += cl * 0.55
        return fade(norm(out), 0.003, 0.06)
    if tp == "brick_cascade":
        return synth_brick_snap(rng, count=5)
    if tp in ("anchor_pin", "truss_snap"):
        return synth_rebar_clink(rng, pitch_scale=1.68)
    if tp == "torsion_pulse":
        return synth_rumble(2.1, 62.0, 32.0, rng)
    if tp in ("hook_fail_creak", "rebar_tension_creak"):
        return synth_creak(rng, dur=0.95)
    if tp == "ductile_strain_hum":
        return synth_strain_hum(rng, dur=2.6)
    if tp == "isolator_shear":
        return synth_isolator_shear(rng, dur=2.5)
    if tp == "water_micro_ripple":
        dur = 1.2
        t = time_axis(dur)
        # Delicate resonant ceramic-water harmonic ripple
        rip = (
            sweep(np.linspace(540.0, 760.0, len(t))) * 0.35
            + bp(pink(dur, rng), 450, 1400) * 0.45
        ) * env_ar(dur, 0.12, 0.65)
        return fade(norm(rip), 0.02, 0.1)
    if tp == "closing_settle":
        dur = 2.8
        t = time_axis(dur)
        # Warm architectural studio harmonic chord settling cleanly
        ch = (
            sweep(146.83, dur) * 0.40
            + sweep(220.00, dur, phase0=0.4) * 0.30
            + sweep(293.66, dur, phase0=1.1) * 0.22
        ) * env_ar(dur, 0.35, 1.8)
        return fade(norm(lp(ch, 950.0)), 0.05, 0.35)
    return None


def build_living_ambience(dur: float, rng):
    # Warm architectural workshop room tone + subtle lab airflow + occasional hydraulic hum
    air = lp(pink(dur, rng), 420.0) * 0.42 + lp(brown(dur, rng), 115.0) * 0.65
    t = time_axis(dur)
    # Slow breathing air modulation
    mod = 0.85 + 0.15 * np.sin(2 * np.pi * 0.08 * t)
    bed = stereo_wide(norm(air) * mod, delay_ms=14.0)

    # Layer subtle CC0 studio room ambience if fetched
    cc0_amb = maybe_load_cc0("assets/sfx/room_amb.wav", pitch=1.0)
    if cc0_amb is not None and len(cc0_amb) > SR:
        reps = int(np.ceil(len(bed) / len(cc0_amb))) + 1
        tiled = np.tile(cc0_amb, reps)[: len(bed)]
        bed = bed * 0.62 + stereo_wide(norm(lp(tiled, 900.0)), delay_ms=11.0) * 0.38

    # Intentional 0.7s breathing silence right after hydraulic shake table halts (156.1s - 156.85s)
    s0 = int(156.05 * SR)
    s1 = int(156.90 * SR)
    if s1 < len(bed):
        n = s1 - s0
        dip = np.ones(n)
        fi = min(n // 4, int(0.18 * SR))
        dip[:fi] = np.linspace(1.0, 0.08, fi)
        dip[fi : n - fi] = 0.08
        dip[n - fi :] = np.linspace(0.08, 1.0, fi)
        bed[s0:s1] *= dip[:, None]

    return fade(bed, 0.25, 1.2)


def main():
    ev_data = json.load(open("audio/events.json", encoding="utf-8"))
    dur = float(ev_data["dur"])
    events = ev_data["ev"]
    rng = make_rng(2026)

    vo = bus(dur)
    fx = bus(dur)

    # 1. Narration Stem
    narr = compress(load_wav("audio/narration.wav", target_sr=SR, mono=True), threshold=0.28, ratio=3.0)
    add(vo, narr, at_sec=LEAD_IN, gain=0.96, pan=0.0)

    # 2. Event-Synced Hybrid Foley Stem
    matched = 0
    unmatched = []
    for e in events:
        sig = build_event_sound(e, rng)
        if sig is not None:
            matched += 1
            gain = float(e.get("v", 1.0)) * 0.44
            pan = float(e.get("pan", rng.uniform(-0.22, 0.22)))
            add(fx, sig, at_sec=float(e["t"]), gain=gain, pan=pan)
        else:
            unmatched.append(e["type"])

    fx = room(fx, size=0.34, mix=0.18, damp=0.58)
    # Duck heavy foley gently beneath active narration so every Indonesian word stays crystal clear
    fx = duck(fx, vo, amount=0.34, threshold=0.025, hold=0.16, smooth=0.12)

    # 3. Living Stereo Ambience Stem, smoothly ducked under narration
    amb_bed = build_living_ambience(dur, rng)
    amb = duck(amb_bed * 0.19, vo, amount=0.52, threshold=0.02, hold=0.22, smooth=0.18)

    mix = limit(vo + fx + amb, ceiling=0.94)
    save_wav("audio/mix.wav", mix, SR)

    db = lambda b: 20.0 * np.log10(np.sqrt(np.mean(b ** 2)) + 1e-9)
    print(f"events {matched}/{len(events)} | vo {db(vo):.1f}dB | fx {db(fx):.1f}dB | amb {db(amb):.1f}dB")
    if unmatched:
        print(f"WARNING unmatched EV types: {sorted(set(unmatched))}", file=sys.stderr)
        sys.exit(1)


if __name__ == "__main__":
    main()
