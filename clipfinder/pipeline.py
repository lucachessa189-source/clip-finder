"""End-to-end: YouTube link (or local file) -> ranked vertical clips."""
import json
import re
import subprocess
import threading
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
    (work / "transcript.json").write_text(json.dumps(segments))
    speech = analyze.speech_curve(segments, n) if segments else None

    score = analyze.combine(n, replay, audio, speech)
    clips = analyze.pick_clips(score, segments, count, min_len, max_len)

    results = []
    for i, c in enumerate(clips, 1):
        progress(f"Rendering clip {i} of {len(clips)}…")
        path = render.render_clip(video, c["start"], c["end"], work / f"clip_{i:02d}.mp4",
                                  segments if captions else None, layout)
        text = _clip_text(segments, c["start"], c["end"])
        results.append({**c, "rank": i, "file": path.name, "preview": text[:200]})

    summary = {"title": title, "duration": n, "used_replay_data": replay is not None,
               "folder": str(work), "source": str(Path(video).resolve()), "layout": layout, "captions": captions, "clips": results}
    (work / "clips.json").write_text(json.dumps(summary, indent=2))
    progress("Done.")
    return summary


def _clip_text(segments: list, start: float, end: float) -> str:
    return " ".join(s["text"] for s in segments if s["end"] > start and s["start"] < end)


_summary_lock = threading.Lock()


def recut(folder: Path, file: str, start: float, end: float) -> dict:
    """Change one clip's start/end (and so its duration) and render it again."""
    folder = Path(folder)
    summary = json.loads((folder / "clips.json").read_text())
    clip = next((c for c in summary["clips"] if c["file"] == file), None)
    if clip is None:
        raise ValueError(f"No clip called {file}")
    video = Path(summary.get("source") or folder / "source.mp4")
    if not video.exists():
        raise FileNotFoundError(f"The original video is gone ({video}), so this clip can't be re-cut.")
    total = summary.get("duration") or _duration(video)
    start = max(0.0, min(float(start), total - 1))
    end = max(start + 1, min(float(end), total))
    t = folder / "transcript.json"
    segments = json.loads(t.read_text()) if t.exists() else []
    tmp = folder / f"{Path(file).stem}.recut.mp4"
    render.render_clip(video, start, end, tmp,
                       segments if summary.get("captions", True) else None, summary.get("layout", "blur"))
    tmp.replace(folder / file)  # swap in only once the new cut is complete
    with _summary_lock:  # re-read so two re-cuts at once don't overwrite each other
        summary = json.loads((folder / "clips.json").read_text())
        clip = next(c for c in summary["clips"] if c["file"] == file)
        clip.update(start=round(start, 2), end=round(end, 2), preview=_clip_text(segments, start, end)[:200])
        (folder / "clips.json").write_text(json.dumps(summary, indent=2))
    return clip
