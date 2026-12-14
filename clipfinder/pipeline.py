"""End-to-end: YouTube link (or local file) -> ranked vertical clips."""
import json
import re
import subprocess
from pathlib import Path
from typing import Callable

from . import analyze, render


def _duration(video: Path) -> float:
    out = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of",
                          "default=nw=1:nk=1", str(video)], capture_output=True, text=True, check=True)
    return float(out.stdout.strip())


def _slug(text: str) -> str:
    return re.sub(r"[^a-zA-Z0-9]+", "-", text).strip("-").lower()[:50] or "video"


def run(source: str, out_dir: Path, count: int = 5, min_len: int = 20, max_len: int = 60,
        layout: str = "blur", captions: bool = True, whisper_model: str = "base",
        progress: Callable[[str], None] = print) -> dict:
    out_dir = Path(out_dir)
    if Path(source).exists():
        video, title, heatmap = Path(source), Path(source).stem, []
        work = out_dir / _slug(title)
    else:
        from .download import fetch
        progress("Downloading video and replay data…")
        tmp = out_dir / "_download"
        info = fetch(source, tmp)
        title, heatmap = info["title"], info["heatmap"]
        work = out_dir / _slug(title)
        work.mkdir(parents=True, exist_ok=True)
        video = work / "source.mp4"
        info["path"].replace(video)
    work.mkdir(parents=True, exist_ok=True)

    n = int(_duration(video))
    replay = analyze.replay_curve(heatmap, n)
    progress("Found YouTube 'Most Replayed' data." if replay is not None
             else "No 'Most Replayed' data for this video, using audio and speech only.")

    progress("Measuring audio energy…")
    audio = analyze.audio_curve(video, n)

    segments = []
    if captions:
        progress(f"Transcribing speech locally (Whisper '{whisper_model}')… this is the slow step.")
        from .transcribe import transcribe
        segments = transcribe(video, whisper_model)
    speech = analyze.speech_curve(segments, n) if segments else None

    score = analyze.combine(n, replay, audio, speech)
    clips = analyze.pick_clips(score, segments, count, min_len, max_len)

    results = []
    for i, c in enumerate(clips, 1):
        progress(f"Rendering clip {i} of {len(clips)}…")
        path = render.render_clip(video, c["start"], c["end"], work / f"clip_{i:02d}.mp4",
                                  segments if captions else None, layout)
        text = " ".join(s["text"] for s in segments if s["end"] > c["start"] and s["start"] < c["end"])
        results.append({**c, "rank": i, "file": path.name, "preview": text[:200]})

    summary = {"title": title, "duration": n, "used_replay_data": replay is not None,
               "folder": str(work), "clips": results}
    (work / "clips.json").write_text(json.dumps(summary, indent=2))
    progress("Done.")
    return summary
