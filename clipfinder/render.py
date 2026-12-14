"""Cut a clip, reframe it to vertical 9:16 and burn in bold captions with ffmpeg."""
import subprocess
from pathlib import Path

W, H = 1080, 1920


def _ts(t: float) -> str:
    t = max(t, 0)
    h, rem = divmod(t, 3600)
    m, s = divmod(rem, 60)
    return f"{int(h)}:{int(m):02d}:{s:05.2f}"


def _esc(text: str) -> str:
    return text.replace("\\", "").replace("{", "(").replace("}", ")").replace("\n", " ")


def write_captions(segments: list, start: float, end: float, path: Path, words_per_line: int = 3) -> bool:
    """Short punchy caption chunks (a few words at a time), centred in the lower third."""
    words = [w for s in segments for w in s.get("words", []) if w["end"] > start and w["start"] < end]
    if not words:  # fall back to whole segments if word timings are missing
        words = [{"start": s["start"], "end": s["end"], "word": s["text"]}
                 for s in segments if s["end"] > start and s["start"] < end]
    if not words:
        return False
    lines = [
        "[Script Info]", "ScriptType: v4.00+", f"PlayResX: {W}", f"PlayResY: {H}", "",
        "[V4+ Styles]",
        "Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, "
        "Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, "
        "Alignment, MarginL, MarginR, MarginV, Encoding",
        "Style: Cap,Arial,82,&H00FFFFFF,&H0000FFFF,&H00000000,&H64000000,-1,0,0,0,100,100,0,0,1,6,2,2,60,60,520,1",
        "", "[Events]", "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text",
    ]
    for i in range(0, len(words), words_per_line):
        chunk = words[i:i + words_per_line]
        a = max(chunk[0]["start"], start) - start
        b = min(chunk[-1]["end"], end) - start
        if i + words_per_line < len(words):  # hold until the next chunk starts, no flicker
            b = max(b, min(words[i + words_per_line]["start"], end) - start)
        text = " ".join(_esc(w["word"]) for w in chunk).upper()
        lines.append(f"Dialogue: 0,{_ts(a)},{_ts(b)},Cap,,0,0,0,,{{\\fad(40,0)}}{text}")
    path.write_text("\n".join(lines) + "\n", encoding="utf-8")
    return True


def render_clip(video: Path, start: float, end: float, out: Path, segments: list | None = None,
                layout: str = "blur") -> Path:
    """layout "crop": fill the frame by cropping the centre (best for one speaker).
    layout "blur": whole frame in the middle over a blurred copy (best for 2+ people / screens)."""
    out.parent.mkdir(parents=True, exist_ok=True)
    if layout == "crop":
        vf = f"scale={W}:{H}:force_original_aspect_ratio=increase,crop={W}:{H},setsar=1"
    else:
        vf = (f"split[a][b];[a]scale={W}:{H}:force_original_aspect_ratio=increase,crop={W}:{H},"
              f"boxblur=24:2,eq=brightness=-0.08[bg];[b]scale={W}:-2[fg];"
              f"[bg][fg]overlay=(W-w)/2:(H-h)/2,setsar=1")
    subs = out.with_suffix(".ass")
    if segments and write_captions(segments, start, end, subs):
        sub_path = str(subs).replace("\\", "/").replace(":", "\\:").replace("'", "\\'")
        vf += f",subtitles='{sub_path}'"
    cmd = [
        "ffmpeg", "-y", "-v", "error", "-ss", f"{start:.2f}", "-i", str(video), "-t", f"{end - start:.2f}",
        "-filter_complex", vf, "-c:v", "libx264", "-preset", "veryfast", "-crf", "21",
        "-c:a", "aac", "-b:a", "160k", "-movflags", "+faststart", str(out),
    ]
    subprocess.run(cmd, check=True)
    subs.unlink(missing_ok=True)
    return out
