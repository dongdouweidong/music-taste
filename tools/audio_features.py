#!/usr/bin/env python3
"""Optional helper: compute available acoustic features for local audio files.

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
import stat
import tempfile
import wave
from pathlib import Path

import numpy as np

SR = 22050
N_FFT = 2048
HOP = 512

FFMPEG = "ffmpeg"


def local_path(value):
    """Validate before any path probe. On Windows accept only local disk paths.
    Reject reparse points in every existing ancestor before descending through it.
    Paths must be ordinary local files/directories, not UNC, devices or ADS.
    """
    raw = Path(value)
    if ".." in raw.parts:
        raise ValueError("Parent-traversal paths are not supported.")
    if os.name == "nt":
        import ctypes
        text = str(raw)
        if text.startswith(("\\\\", "//")) or (raw.drive and not raw.is_absolute()):
            raise ValueError("UNC/device or drive-relative paths are not supported.")
        if any(":" in part for part in raw.parts[1:] if part != raw.anchor):
            raise ValueError("Alternate data streams are not supported.")
    absolute = raw.absolute()
    if os.name == "nt":
        drive = absolute.drive
        if len(drive) != 2 or drive[1] != ":" or not drive[0].isalpha():
            raise ValueError("Only ordinary Windows drive-letter paths are supported.")
        if any(":" in part or Path(part).is_reserved() or part.endswith((".", " ")) for part in absolute.parts[1:]):
            raise ValueError("Device names, alternate streams or trailing dots/spaces are not supported.")
        # DRIVE_REMOVABLE=2, DRIVE_FIXED=3. Reject remote/unknown/CD/RAM mappings.
        if ctypes.windll.kernel32.GetDriveTypeW(absolute.anchor) not in (2, 3):
            raise ValueError("Selected path is not on a local fixed/removable disk.")
    for part in [*reversed(absolute.parents), absolute]:
        try:
            info = os.lstat(part)
        except FileNotFoundError:
            continue
        if stat.S_ISLNK(info.st_mode) or getattr(info, "st_file_attributes", 0) & 0x400:
            raise ValueError("Symbolic-link/junction/reparse paths are not supported.")
    resolved = absolute.resolve(strict=False)
    if resolved != absolute:
        raise ValueError("Path resolution changed the selected location.")
    return resolved


def local_temp_root():
    # Avoid auto-probing a redirected Windows TEMP/TMP directory.
    candidate = Path(os.environ["LOCALAPPDATA"]) / "Temp" if os.name == "nt" else Path(tempfile.gettempdir())
    return local_path(candidate)


def find_ffmpeg(requested):
    if requested:
        candidate = local_path(requested)
        if not candidate.is_file() or (os.name == "nt" and candidate.suffix.lower() != ".exe"):
            raise ValueError("Provide the path to an installed local FFmpeg executable.")
        return str(candidate)
    names = ["ffmpeg.exe"] if os.name == "nt" else ["ffmpeg"]
    for entry in os.environ.get("PATH", "").split(os.pathsep):
        if not entry:
            continue
        for name in names:
            try:
                candidate = local_path(Path(entry.strip('"')) / name)
                if candidate.is_file():
                    return str(candidate)
            except (OSError, ValueError):
                continue
    raise ValueError("FFmpeg was not found on an ordinary local PATH; specify --ffmpeg with its installed path.")


def decode(src, wav):
    ext = Path(src).suffix.lower()
    demuxer = {".mp3": "mp3", ".m4a": "mov", ".flac": "flac", ".ogg": "ogg", ".wav": "wav"}.get(ext)
    if not demuxer:
        raise ValueError("Unsupported local audio extension")
    # Restrict format and protocols before -i; never resolve network/playlist inputs.
    cmd = [FFMPEG, "-hide_banner", "-loglevel", "error", "-nostdin",
           "-protocol_whitelist", "file,pipe", "-f", demuxer]
    if demuxer == "mov":
        cmd += ["-enable_drefs", "0"]
    cmd += ["-i", str(src), "-ac", "1", "-ar", str(SR), "-f", "wav", "-y", str(wav)]
    subprocess.run(cmd, check=True)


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


RHYTHM_METHOD = "spectral-change-events-v1"


def rhythm_features(S, freqs, win, sr, dur):
    """Heuristic recurrence of bounded spectral-change excursions, not beat tracking."""
    n = S.shape[0] - 1
    out = {
        "rhythm_method": RHYTHM_METHOD,
        "rhythm_analysis_frames": n,
        "rhythm_analysis_duration_sec": round(float(n * HOP / sr), 3),
    }
    if n <= 100:
        return {**out, "rhythm_status": "insufficient_duration"}
    # Conservative PCM16 quantization-error bound on the magnitude difference
    # of two windows (triangle inequality + Parseval). This does NOT bound
    # compression/resampling artefacts, environmental noise or vibrato.
    pcm_floor = np.sqrt(N_FFT) * float(np.linalg.norm(win)) / 32768.0
    peak = float(np.linalg.norm(S, axis=1).max())
    if peak <= pcm_floor:
        return {**out, "rhythm_status": "below_pcm_floor"}
    # Use changes above 40 Hz to reduce low-frequency Hann-window phase
    # leakage; normalize against the maximum full-spectrum frame L2 norm.
    # The 2% sensitivity is an engineering threshold, not a musical norm.
    changes = np.linalg.norm(np.maximum(0, np.diff(S[:, freqs >= 40], axis=0)), axis=1)
    threshold = max(0.02 * peak, pcm_floor)
    active = np.flatnonzero(changes >= threshold)
    groups = np.split(active, np.flatnonzero(np.diff(active) > 1) + 1) if active.size else []
    # Only fully observed excursions; a clipped/noisy continuous run gives
    # no evidence of an isolated event, not evidence of a zero event rate.
    peaks = np.array([g[np.argmax(changes[g])] for g in groups
                      if g[0] > 0 and g[-1] < len(changes) - 1], dtype=int)
    if active.size and not peaks.size:
        return {**out, "rhythm_status": "no_closed_excursion"}
    out["spectral_event_count"] = int(peaks.size)
    out["spectral_event_rate_per_sec"] = round(float(peaks.size / dur), 3)
    if not peaks.size:
        return {**out, "rhythm_status": "no_detected_events"}
    span = float((peaks[-1] - peaks[0]) / (n - 1))
    out["rhythm_span_fraction"] = round(span, 4)
    # At least four observations and a span covering half the analysis are
    # deliberately conservative support rules, not calibrated thresholds.
    if peaks.size < 4:
        return {**out, "rhythm_status": "insufficient_events"}
    if span < 0.5:
        return {**out, "rhythm_status": "localized_events"}
    impulses = np.zeros(n, dtype=np.float64)
    impulses[peaks] = 1.0
    envelope = np.convolve(impulses, [1.0, 2.0, 1.0], mode="same")
    fps = sr / HOP
    lo = max(1, int(np.ceil(fps * 60 / 220)))
    hi = min(n - 2, int(np.floor(fps * 60 / 50)))
    correlations = []
    # Lag-specific Pearson normalization avoids the raw autocorrelation
    # overlap penalty. One hop of smoothing tolerates frame quantization.
    for lag in range(lo, hi + 1):
        a, b = envelope[:-lag], envelope[lag:]
        a, b = a - a.mean(), b - b.mean()
        den = np.linalg.norm(a) * np.linalg.norm(b)
        if den > 0:
            correlations.append(float(np.dot(a, b) / den))
    if not correlations:
        return {**out, "rhythm_status": "no_supported_lag"}
    out["pulse_clarity"] = round(float(np.clip(max(correlations), 0.0, 1.0)), 3)
    # Never use a largest autocorrelation lag as musical tempo: harmonics
    # can dominate. Only offer a descriptive repetition rate for regularly
    # spaced detected events, without assuming any metrical interpretation.
    intervals = np.diff(peaks)
    mean_interval = float(intervals.mean())
    repetition = 60 * fps / mean_interval
    if 50 <= repetition <= 220 and np.max(np.abs(intervals - mean_interval)) <= 2:
        out["spectral_event_repetition_per_min"] = round(float(repetition), 1)
    return {**out, "rhythm_status": "measured"}


def features(x, sr):
    # Spectral flux needs at least two complete overlapping frames.
    if len(x) < N_FFT + HOP:
        raise ValueError('Audio too short for two analysis windows')
    if not np.isfinite(x).all() or not np.any(x):
        raise ValueError('No finite nonzero decoded signal; features unavailable')
    dur = len(x) / sr
    win = np.hanning(N_FFT).astype(np.float32)
    n_frames = 1 + (len(x) - N_FFT) // HOP
    idx = np.arange(N_FFT)[None, :] + HOP * np.arange(n_frames)[:, None]
    frames = x[idx] * win
    # A nonzero sample may fall entirely in the omitted tail or a zero-valued
    # Hann boundary. It cannot substantiate any measured spectrum.
    if not np.isfinite(frames).all() or not np.any(frames):
        raise ValueError('No finite nonzero signal in analyzed windows; features unavailable')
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

    rhythm = rhythm_features(S, freqs, win, sr, dur)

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

    result = {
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
        **rhythm,
        "key": note_names[best[2]],
        "mode": best[1],
        "chroma_entropy": round(chroma_ent, 3),
    }
    # Declare the fixed-rate common acoustic extractor protocol.
    if sr == SR:
        result["acoustic_method"] = "neko-spectrum-rms-pcm16-v1"
        result["acoustic_sample_rate_hz"] = SR
    # The browser imports strict JSON. Reject any unsupported numerical result
    # from this track instead of serializing NaN/Infinity.
    json.dumps(result, allow_nan=False)
    return result


def main():
    global FFMPEG
    ap = argparse.ArgumentParser()
    ap.add_argument("--audio", required=True)
    ap.add_argument("--out", default="features.json")
    ap.add_argument('--overwrite', action='store_true', help='Explicitly replace an existing output')
    ap.add_argument("--ffmpeg", default=os.environ.get("FFMPEG_PATH"))
    args = ap.parse_args()
    try:
        audio_path, output_path = local_path(args.audio), local_path(args.out)
    except (OSError, ValueError) as exc:
        sys.exit(str(exc))
    if output_path.exists() and output_path.stat().st_nlink != 1:
        sys.exit('Hard-linked output is not supported.')
    if output_path.exists() and not args.overwrite:
        sys.exit('Output already exists; choose another path or pass --overwrite.')
    if not audio_path.is_dir():
        sys.exit('Audio folder not found.')
    root, target = audio_path.resolve(strict=True), output_path.resolve()
    files = []
    for item in root.iterdir():
        if item.suffix.lower() in {'.mp3','.m4a','.flac','.ogg','.wav'}:
            try:
                item = local_path(item)
            except (OSError, ValueError) as exc:
                sys.exit(str(exc))
            if not item.is_file() or item.stat().st_nlink != 1:
                sys.exit('Symbolic-linked, hard-linked or non-regular audio input is not supported.')
            if item.resolve(strict=True).parent != root:
                sys.exit('Audio input must remain in the selected folder.')
            files.append(str(item))
    if any(Path(f).resolve() == target for f in files):
        sys.exit('Output cannot replace source audio.')
    if len({Path(f).stem for f in files}) != len(files):
        sys.exit('Ambiguous repeated file stems; choose one format per song id.')
    try:
        FFMPEG = find_ffmpeg(args.ffmpeg)
        temp_root = local_temp_root()
    except (OSError, ValueError) as exc:
        sys.exit(str(exc))
    result = {}
    # Never use or remove a fixed file in the user's audio folder.
    # Decode only explicitly selected existing local audio, using a unique temp directory.
    with tempfile.TemporaryDirectory(prefix="music-features-", dir=temp_root) as directory:
        tmp = os.path.join(directory, "analysis.wav")
        for f in sorted(files):
            tid = os.path.splitext(os.path.basename(f))[0]
            try:
                decode(f, tmp)
                x, sr = load(tmp)
                measured = features(x, sr)
                # Validate separately here before adding the track to the output,
                # so a malformed observation cannot poison other valid tracks.
                json.dumps(measured, allow_nan=False)
                result[tid] = measured
                print("ok", tid)
            except Exception as e:
                print("fail", tid, e)
    # Complete strict serialization before opening/replacing an authorized file.
    payload = json.dumps(result, ensure_ascii=False, indent=1, allow_nan=False)
    with target.open("w" if args.overwrite else "x", encoding="utf-8") as fh:
        fh.write(payload)
    print("wrote", args.out, len(result), "songs")


if __name__ == "__main__":
    main()

