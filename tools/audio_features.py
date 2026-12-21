#!/usr/bin/env python3
"""Optional helper: compute 19 acoustic features for local audio files.

Usage:
    python audio_features.py --audio <folder> --out features.json [--ffmpeg <ffmpeg.exe>]

Dependencies: numpy, ffmpeg (or set FFMPEG_PATH / put ffmpeg on PATH).
Output is a JSON object keyed by file stem (use song ids as file names to match
your liked_songs.json).
"""
import argparse
import glob
import json
import os
import shutil
import subprocess
import sys
import wave

import numpy as np

SR = 22050
N_FFT = 2048
HOP = 512

FFMPEG = "ffmpeg"


def decode(src, wav):
    subprocess.run([FFMPEG, "-hide_banner", "-loglevel", "error", "-y", "-i", src,
                    "-ac", "1", "-ar", str(SR), "-f", "wav", wav], check=True)


def load(wav):
    with wave.open(wav, "rb") as w:
        sr = w.getframerate()
        n = w.getnframes()
        ch = w.getnchannels()
        raw = w.readframes(n)
    x = np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768.0
    if ch > 1:
        x = x.reshape(-1, ch).mean(axis=1)
    return x, sr


def features(x, sr):
    dur = len(x) / sr
    win = np.hanning(N_FFT).astype(np.float32)
    n_frames = 1 + (len(x) - N_FFT) // HOP
    idx = np.arange(N_FFT)[None, :] + HOP * np.arange(n_frames)[:, None]
    frames = x[idx] * win
    S = np.abs(np.fft.rfft(frames, axis=1)).astype(np.float32)
    freqs = np.fft.rfftfreq(N_FFT, 1 / sr)

    rms = np.sqrt((frames ** 2).mean(axis=1) + 1e-12)
    rms_db = 20 * np.log10(rms + 1e-9)
    eps = 1e-10
    mag_sum = S.sum(axis=1) + eps
    centroid = (S * freqs).sum(axis=1) / mag_sum
    cum = np.cumsum(S, axis=1)
    rolloff = freqs[(cum < 0.85 * cum[:, -1:]).sum(axis=1).clip(0, S.shape[1] - 1)]
    flat = np.exp(np.log(S + eps).mean(axis=1)) / (S.mean(axis=1) + eps)
    flux = np.maximum(0, np.diff(S, axis=0)).sum(axis=1) / S.shape[1]
    zcr = (np.abs(np.diff(np.sign(x))) > 0).sum() / max(len(x), 1)
    total = (S ** 2).sum() + eps

    def band(lo, hi):
        m = (freqs >= lo) & (freqs < hi)
        return (S[:, m] ** 2).sum()
    low = band(20, 250) / total
    mid = band(250, 2000) / total
    high = band(2000, 8000) / total

    env = np.maximum(0, np.diff(S, axis=0)).sum(axis=1)
    env = env - env.mean()
    if len(env) > 100:
        ac = np.correlate(env, env, mode="full")[len(env) - 1:]
        fps = sr / HOP
        lo_lag = int(fps * 60 / 220)
        hi_lag = int(fps * 60 / 50)
        seg = ac[lo_lag:hi_lag]
        if seg.size and seg.max() > 0:
            lag = lo_lag + int(seg.argmax())
            tempo = 60 * fps / lag
            pulse = float(seg.max() / (ac[0] + 1e-9))
        else:
            tempo = pulse = 0.0
        onsets = ((env[1:-1] > env[:-2]) & (env[1:-1] > env[2:]) & (env[1:-1] > 0)).sum()
        onset_rate = onsets / dur
    else:
        tempo = pulse = onset_rate = 0.0

    pitch_class = np.mod(np.round(12 * np.log2((freqs[1:] + 1e-9) / 440.0) + 69).astype(int), 12)
    valid = (freqs[1:] >= 65) & (freqs[1:] <= 2000)
    chroma = np.zeros(12, dtype=np.float64)
    for i, pc in enumerate(pitch_class):
        if valid[i]:
            chroma[pc] += S[:, i + 1].sum()
    chroma = chroma / (chroma.sum() + 1e-9)
    major = np.array([6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88])
    minor = np.array([6.33, 2.68, 3.52, 5.38, 2.60, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17])

    def corr(a, b):
        a = a - a.mean()
        b = b - b.mean()
        return float((a * b).sum() / (np.sqrt((a ** 2).sum() * (b ** 2).sum()) + 1e-9))

    keys = []
    for k in range(12):
        keys.append((corr(np.roll(chroma, -k), major), "major", k))
        keys.append((corr(np.roll(chroma, -k), minor), "minor", k))
    best = max(keys, key=lambda t: t[0])
    note_names = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"]
    chroma_ent = float(-(chroma * np.log(chroma + 1e-9)).sum() / np.log(12))

    return {
        "duration_sec": round(dur, 1),
        "rms_mean_db": round(float(rms_db.mean()), 1),
        "rms_std_db": round(float(rms_db.std()), 1),
        "dynamic_range_db": round(float(np.percentile(rms_db, 95) - np.percentile(rms_db, 5)), 1),
        "spectral_centroid_hz": round(float(centroid.mean()), 1),
        "spectral_centroid_std": round(float(centroid.std()), 1),
        "spectral_rolloff85_hz": round(float(rolloff.mean()), 1),
        "spectral_flatness": round(float(flat.mean()), 4),
        "spectral_flux": round(float(flux.mean()), 3),
        "zcr": round(float(zcr), 4),
        "low_ratio": round(float(low), 3),
        "mid_ratio": round(float(mid), 3),
        "high_ratio": round(float(high), 3),
        "tempo_bpm": round(float(tempo), 1),
        "pulse_clarity": round(float(pulse), 3),
        "onset_rate_per_sec": round(float(onset_rate), 1),
        "key": note_names[best[2]],
        "mode": best[1],
        "chroma_entropy": round(chroma_ent, 3),
    }


def main():
    global FFMPEG
    ap = argparse.ArgumentParser()
    ap.add_argument("--audio", required=True)
    ap.add_argument("--out", default="features.json")
    ap.add_argument("--ffmpeg", default=os.environ.get("FFMPEG_PATH") or shutil.which("ffmpeg") or "ffmpeg")
    args = ap.parse_args()
    FFMPEG = args.ffmpeg

    files = []
    for ext in ("mp3", "m4a", "flac", "ogg", "wav"):
        files += glob.glob(os.path.join(args.audio, "*." + ext))
    result = {}
    tmp = os.path.join(args.audio, "_tmp.wav")
    for f in sorted(files):
        tid = os.path.splitext(os.path.basename(f))[0]
        try:
            decode(f, tmp)
            x, sr = load(tmp)
            result[tid] = features(x, sr)
            print("ok", tid)
        except Exception as e:
            print("fail", tid, e)
    with open(args.out, "w", encoding="utf-8") as fh:
        json.dump(result, fh, ensure_ascii=False, indent=1)
    try:
        os.remove(tmp)
    except OSError:
        pass
    print("wrote", args.out, len(result), "songs")


if __name__ == "__main__":
    main()
