"""Free local speech-to-text with faster-whisper (word timestamps for captions)."""
from pathlib import Path

_model = None


def transcribe(video: Path, model_size: str = "base") -> list[dict]:
    """Returns [{"start","end","text","words":[{"start","end","word"}]}]."""
    global _model
    from faster_whisper import WhisperModel

    if _model is None:
        _model = WhisperModel(model_size, device="auto", compute_type="int8")
    segments, _ = _model.transcribe(str(video), word_timestamps=True, vad_filter=True)
    out = []
    for s in segments:
        out.append({
            "start": s.start, "end": s.end, "text": s.text.strip(),
            "words": [{"start": w.start, "end": w.end, "word": w.word.strip()} for w in (s.words or [])],
        })
    return out
