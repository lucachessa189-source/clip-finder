# Clip Finder

Paste a long YouTube video link and get vertical (9:16) short clips of its most watched moments, with bold captions, ready for TikTok, Reels and Shorts. Everything runs free on your own computer: no API keys, no paid services.

## How it picks the moments

| Signal | Where it comes from | Weight |
|---|---|---|
| **Most Replayed** | YouTube's replay heatmap (real viewer data), read with yt-dlp | 60% |
| **Audio energy** | Loudness spikes compared with the rest of the video (laughs, shouting, applause) | 20% |
| **Speech** | How fast people talk plus "hook" phrases (questions, "nobody tells you", "the truth"…) from a local Whisper transcript | 20% |

If a video has no Most Replayed data (new or small videos), it ranks by audio and speech only. The best non-overlapping 20 to 60 second windows are picked and their edges are nudged to sentence boundaries so clips don't start mid-word.

## Setup (once)

You need **Python 3.10+** and **ffmpeg**.

- **Mac:** `brew install python ffmpeg`
- **Windows:** install Python from python.org (tick "Add to PATH"), then `winget install ffmpeg`
- **Linux:** `sudo apt install python3 python3-venv ffmpeg`

Then in this folder:

```bash
python3 -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate
pip install -r requirements.txt
```

## Use it

**In your browser:**

```bash
python -m clipfinder.web
```

A page opens at http://127.0.0.1:5055. Paste a link, press **Find clips**, then preview and download.

**From the command line:**

```bash
python -m clipfinder "https://www.youtube.com/watch?v=..." -n 5
python -m clipfinder my_podcast.mp4 --layout crop --max 45
```

Clips are saved in `output/<video-name>/` along with `clips.json` (timestamps and scores).

## Options

- **Layout:** `blur` keeps the whole frame over a blurred background (good for two people or screen shares); `crop` fills the screen by cropping the centre (good for one speaker).
- **Caption accuracy:** Whisper model `tiny`, `base` (default) or `small`. The first run downloads the model (about 150 MB for `base`). Transcription is the slow part: roughly a few minutes per hour of video on a modern laptop.
- **No captions:** `--no-captions` skips transcription for a much faster run.

## Ideas for later

- Optional AI scoring of the transcript (a few cents per video) for smarter picks
- Face tracking so `crop` follows the speaker
- Word-by-word highlighted captions and custom fonts
