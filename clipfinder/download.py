"""Download a YouTube video and read its "Most Replayed" heatmap with yt-dlp."""
from pathlib import Path

import yt_dlp


def fetch(url: str, workdir: Path, max_height: int = 1080) -> dict:
    """Download the video into workdir. Returns path, title, duration and heatmap.

    heatmap is a list of {"start_time", "end_time", "value"} (value 0..1), or [] when
    YouTube has no Most Replayed data for the video (new or low-view videos).
    """
    workdir.mkdir(parents=True, exist_ok=True)
    opts = {
        "format": f"bv*[height<={max_height}][ext=mp4]+ba[ext=m4a]/b[height<={max_height}]/b",
        "merge_output_format": "mp4",
        "outtmpl": str(workdir / "source.%(ext)s"),
        "quiet": True,
        "noprogress": True,
        "noplaylist": True,
    }
    with yt_dlp.YoutubeDL(opts) as ydl:
        info = ydl.extract_info(url, download=True)
        path = Path(ydl.prepare_filename(info)).with_suffix(".mp4")
    return {
        "path": path,
        "title": info.get("title") or "video",
        "duration": float(info.get("duration") or 0),
        "heatmap": info.get("heatmap") or [],
    }
