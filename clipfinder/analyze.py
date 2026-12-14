"""Score every second of a video and pick the best non-overlapping clip windows.

Signals (all free, all local):
  - replay:  YouTube "Most Replayed" heatmap (real viewer data) when available
  - audio:   loudness spikes (laughter, shouting, applause, excitement)
  - speech:  how densely people talk, plus simple "hook" phrases in the transcript
"""
import re
import subprocess
from pathlib import Path

import numpy as np

HOOK_PATTERNS = [
    r"\?", r"!", r"\bsecret\b", r"\bnever\b", r"\bnobody\b", r"\bcrazy\b", r"\binsane\b",
    r"\bthe truth\b", r"\bhere'?s (why|how|what)\b", r"\bthe (biggest|worst|best)\b",
    r"\bi (can'?t|couldn'?t) believe\b", r"\bwhat if\b", r"\bmistake\b", r"\bstop\b",
    r"\bno way\b", r"\bwait\b", r"\bactually\b", r"\bmoney\b", r"\b\d+ (dollars|million|k)\b",
]
HOOK_RE = re.compile("|".join(HOOK_PATTERNS), re.IGNORECASE)


def _norm(x: np.ndarray) -> np.ndarray:
    x = np.asarray(x, dtype=float)
    lo, hi = np.percentile(x, 5), np.percentile(x, 99)
    if hi - lo < 1e-9:
        return np.zeros_like(x)
    return np.clip((x - lo) / (hi - lo), 0, 1)


def replay_curve(heatmap: list, n: int) -> np.ndarray | None:
    if not heatmap:
        return None
    curve = np.zeros(n)
    for seg in heatmap:
        a, b = int(seg["start_time"]), max(int(seg["start_time"]) + 1, int(np.ceil(seg["end_time"])))
        curve[a:min(b, n)] = seg["value"]
    return _norm(curve)


def audio_curve(video: Path, n: int) -> np.ndarray:
    """Loudness per second, relative to the video's own typical level."""
    sr = 8000
    raw = subprocess.run(
        ["ffmpeg", "-v", "error", "-i", str(video), "-ac", "1", "-ar", str(sr), "-f", "s16le", "-"],
        capture_output=True, check=True,
    ).stdout
    samples = np.frombuffer(raw, dtype=np.int16).astype(np.float32)
    rms = np.zeros(n)
    for i in range(n):
        chunk = samples[i * sr:(i + 1) * sr]
        if chunk.size:
            rms[i] = np.sqrt(np.mean(chunk ** 2))
    db = 20 * np.log10(rms + 1.0)
    # Compare each second with the surrounding ~2 minutes so a loud video isn't all "peak".
    k = 121
    pad = np.pad(db, k // 2, mode="edge")
    baseline = np.convolve(pad, np.ones(k) / k, mode="valid")[:n]
    return _norm(db - baseline)


def speech_curve(segments: list, n: int) -> np.ndarray:
    """Words per second plus a bonus for hook phrases."""
    curve = np.zeros(n)
    for s in segments:
        a, b = int(s["start"]), max(int(s["start"]) + 1, int(np.ceil(s["end"])))
        words = len(s["text"].split())
        hooks = len(HOOK_RE.findall(s["text"]))
        dur = max(b - a, 1)
        curve[a:min(b, n)] += words / dur + 3.0 * hooks / dur
    return _norm(curve)


def combine(n: int, replay=None, audio=None, speech=None) -> np.ndarray:
    parts, weights = [], []
    for curve, w in ((replay, 0.6), (audio, 0.2), (speech, 0.2)):
        if curve is not None:
            parts.append(curve)
            weights.append(w)
    if not parts:
        return np.zeros(n)
    w = np.array(weights) / sum(weights)
    return sum(c * wi for c, wi in zip(parts, w))


def _snap(t: float, bounds: list[float], limit: float) -> float:
    if not bounds:
        return t
    best = min(bounds, key=lambda b: abs(b - t))
    return best if abs(best - t) <= limit else t


def pick_clips(score: np.ndarray, segments: list, count: int = 5,
               min_len: int = 20, max_len: int = 60) -> list[dict]:
    """Choose the highest-scoring non-overlapping windows, snapped to sentence edges."""
    n = len(score)
    if n == 0:
        return []
    max_len = min(max_len, n)
    min_len = min(min_len, max_len)
    csum = np.concatenate([[0], np.cumsum(score)])
    cands = []
    for length in sorted({min_len, (min_len + max_len) // 2, max_len}):
        for start in range(0, n - length + 1, 2):
            mean = (csum[start + length] - csum[start]) / length
            # Slight preference for shorter clips at equal intensity (shorts retain better).
            cands.append((mean * (1 - 0.1 * (length - min_len) / max(max_len, 1)), start, length, mean))
    cands.sort(reverse=True)

    starts = [s["start"] for s in segments]
    ends = [s["end"] for s in segments]
    chosen = []
    for _, start, length, mean in cands:
        a = _snap(start, starts, 3.0)
        b = _snap(start + length, ends, 4.0)
        if b - a < min_len * 0.75:
            continue
        if any(a < c["end"] and b > c["start"] for c in chosen):
            continue
        chosen.append({"start": round(float(a), 2), "end": round(float(b), 2), "score": round(float(mean), 3)})
        if len(chosen) >= count:
            break
    return chosen
