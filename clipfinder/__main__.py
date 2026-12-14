"""Command line: python -m clipfinder <youtube-url-or-file> [options]"""
import argparse
from pathlib import Path

from .pipeline import run


def main():
    p = argparse.ArgumentParser(description="Cut the most-watched moments of a long video into vertical shorts.")
    p.add_argument("source", help="YouTube link or path to a video file")
    p.add_argument("-n", "--count", type=int, default=5, help="number of clips (default 5)")
    p.add_argument("--min", type=int, default=20, help="shortest clip in seconds (default 20)")
    p.add_argument("--max", type=int, default=60, help="longest clip in seconds (default 60)")
    p.add_argument("--layout", choices=["blur", "crop"], default="blur")
    p.add_argument("--no-captions", action="store_true", help="skip transcription and captions (faster)")
    p.add_argument("--model", default="base", help="Whisper size: tiny, base, small, medium (default base)")
    p.add_argument("-o", "--out", default="output", help="output folder (default ./output)")
    a = p.parse_args()
    s = run(a.source, Path(a.out), a.count, a.min, a.max, a.layout, not a.no_captions, a.model)
    for c in s["clips"]:
        print(f"#{c['rank']}  {c['start']:.0f}s-{c['end']:.0f}s  score {c['score']}  -> {c['file']}")
    print("Saved in", s["folder"])


if __name__ == "__main__":
    main()
