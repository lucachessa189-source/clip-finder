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

## Changing a clip's length

Pick a **Clip length** before you start (Very short 10–20s up to Extra long 1–3 min, or Custom to type your own min and max).

After the clips are made, every clip card has a **Length** box: type a new start and end, nudge them by 5 seconds, or press 15s / 30s / 45s / 60s / 90s to set the length from the current start. Press **Apply new length** and that clip is cut again from the original video, captions included.

## Posting your clips

Every clip card has a **Post** box with a title and description, and three ways to get the clip out:

**Download and post it yourself (works for YouTube, TikTok and Instagram)**
- **Download clip** saves the video file. **Copy caption** copies your title and description.
- The **YouTube Studio**, **TikTok** and **Instagram** buttons open each site's upload page: drag the file in and paste the caption. Vertical clips under 3 minutes become YouTube Shorts automatically.

**Send to phone**
- Press **Send to phone** and scan the QR code with your phone's camera. Your phone must be on the same Wi-Fi as your computer.
- The page that opens lets you download the clip, copy the caption, and has steps for posting from the YouTube, TikTok or Instagram app.
- The first time, your computer may ask whether to let Python accept network connections: allow it on your home/private network.
- Phones (and anything else on your Wi-Fi) can only open those secret clip links, which stop working after 24 hours. Everything else in Clip Finder stays reachable only from your computer. Run `python -m clipfinder.web --no-phone` to turn this off completely.

**Post automatically to TikTok or Instagram (optional)**

Press **Accounts** at the top of the page to link TikTok or Instagram, then tick them in a clip's Post box, choose who can see it and press **Upload**. Each platform only lets apps post if you register a free developer app of your own and paste its keys into the Accounts panel. Your keys and logins are saved only in `accounts.json` on your computer (it is never uploaded to GitHub).

**TikTok and Instagram** only send you back to an `https://` address, so you need a free tunnel while you log in (you only need it when pressing Connect):

```bash
cloudflared tunnel --url http://127.0.0.1:5055
```

Paste the `https://….trycloudflare.com` address it prints into **Public https address** in the Accounts panel. Through the tunnel, only the login pages can be reached: your clips and accounts stay private. If the tunnel address changes later, update it there and in your developer app.

**TikTok**
1. At https://developers.tiktok.com create an app, add **Login Kit** and **Content Posting API** (turn on Direct Post).
2. Add the redirect URI shown in the Accounts panel, then paste the Client key and secret and press **Connect**.
3. Until TikTok audits your app, posts can only be private ("only me"). Choose **TikTok draft** to send the clip to your TikTok inbox instead and post it from your phone.

**Instagram** (needs a Business or Creator account)
1. At https://developers.facebook.com create an app and add the **Instagram** product, using *API setup with Instagram login*.
2. Add the redirect URI shown in the Accounts panel and add your Instagram account as a tester.
3. Paste the Instagram app ID and secret and press **Connect**. Clips are posted as Reels.

## Ideas for later

- Optional AI scoring of the transcript (a few cents per video) for smarter picks
- Face tracking so `crop` follows the speaker
- Word-by-word highlighted captions and custom fonts
