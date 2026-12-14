"""Link YouTube, TikTok and Instagram accounts and upload clips to them.

Each platform needs a free developer app of your own (see README, "Posting to your accounts").
App keys and login tokens are kept only on this computer, in accounts.json (never committed).
"""
import json
import secrets
import threading
import time
import urllib.parse
from pathlib import Path

import requests

STORE = Path("accounts.json").resolve()
_lock = threading.Lock()

PLATFORMS = {
    "youtube": {
        "name": "YouTube",
        "auth_url": "https://accounts.google.com/o/oauth2/v2/auth",
        "token_url": "https://oauth2.googleapis.com/token",
        "scope": "https://www.googleapis.com/auth/youtube.upload https://www.googleapis.com/auth/youtube.readonly",
        "console": "https://console.cloud.google.com/apis/credentials",
    },
    "tiktok": {
        "name": "TikTok",
        "auth_url": "https://www.tiktok.com/v2/auth/authorize/",
        "token_url": "https://open.tiktokapis.com/v2/oauth/token/",
        "scope": "user.info.basic,video.publish,video.upload",
        "console": "https://developers.tiktok.com/apps",
    },
    "instagram": {
        "name": "Instagram",
        "auth_url": "https://www.instagram.com/oauth/authorize",
        "token_url": "https://api.instagram.com/oauth/access_token",
        "scope": "instagram_business_basic,instagram_business_content_publish",
        "console": "https://developers.facebook.com/apps",
    },
}
IG_GRAPH = "https://graph.instagram.com/v21.0"
TT_API = "https://open.tiktokapis.com/v2"
_pending_states: dict[str, str] = {}


# ---------- storage ----------

def _load() -> dict:
    if STORE.exists():
        return json.loads(STORE.read_text())
    return {}


def _save(data: dict):
    STORE.write_text(json.dumps(data, indent=2))
    try:
        STORE.chmod(0o600)
    except OSError:
        pass


def _get(platform: str) -> dict:
    with _lock:
        return _load().get(platform, {})


def _update(platform: str, **fields):
    with _lock:
        data = _load()
        entry = data.setdefault(platform, {})
        for k, v in fields.items():
            if v is None:
                entry.pop(k, None)
            else:
                entry[k] = v
        _save(data)


def public_base(default: str) -> str:
    """Address the platforms send you back to after login. TikTok and Instagram need https,
    so set this to a tunnel address (e.g. from cloudflared) when using them."""
    return (_load().get("settings", {}).get("public_url") or default).rstrip("/")


def set_public_url(url: str):
    with _lock:
        data = _load()
        data.setdefault("settings", {})["public_url"] = url.strip().rstrip("/")
        _save(data)


def redirect_uri(platform: str, base: str) -> str:
    # Google accepts this computer's own address; TikTok and Instagram want a public https one.
    root = base.rstrip("/") if platform == "youtube" else public_base(base)
    return f"{root}/auth/{platform}/callback"


def status(base: str) -> dict:
    data = _load()
    out = {"public_url": public_base(base), "platforms": {}}
    for key, p in PLATFORMS.items():
        e = data.get(key, {})
        out["platforms"][key] = {
            "name": p["name"],
            "configured": bool(e.get("client_id") and e.get("client_secret")),
            "connected": bool(e.get("access_token")),
            "account": e.get("account_name"),
            "redirect_uri": redirect_uri(key, base),
            "console": p["console"],
            "client_id": e.get("client_id", ""),
        }
    return out


def save_keys(platform: str, client_id: str, client_secret: str):
    if platform not in PLATFORMS:
        raise ValueError("Unknown platform")
    fields = {"client_id": client_id.strip()}
    if client_secret.strip():  # blank secret keeps the saved one
        fields["client_secret"] = client_secret.strip()
    _update(platform, **fields)


def disconnect(platform: str):
    _update(platform, access_token=None, refresh_token=None, expires_at=None,
            account_name=None, user_id=None)


# ---------- login (OAuth) ----------

def login_url(platform: str, base: str) -> str:
    e, p = _get(platform), PLATFORMS[platform]
    if not (e.get("client_id") and e.get("client_secret")):
        raise ValueError(f"Add your {p['name']} app keys first.")
    state = secrets.token_urlsafe(16)
    _pending_states[state] = platform
    params = {"redirect_uri": redirect_uri(platform, base), "response_type": "code",
              "scope": p["scope"], "state": state}
    if platform == "tiktok":
        params["client_key"] = e["client_id"]
    else:
        params["client_id"] = e["client_id"]
    if platform == "youtube":
        params.update(access_type="offline", prompt="consent", include_granted_scopes="true")
    return p["auth_url"] + "?" + urllib.parse.urlencode(params)


def _check(r: requests.Response) -> dict:
    try:
        body = r.json()
    except ValueError:
        body = {"raw": r.text[:500]}
    if r.status_code >= 400:
        raise RuntimeError(f"{r.status_code}: {body}")
    return body


def finish_login(platform: str, code: str, state: str, base: str):
    if _pending_states.pop(state, None) != platform:
        raise RuntimeError("Login link expired or didn't match. Please press Connect again.")
    e = _get(platform)
    ruri = redirect_uri(platform, base)
    if platform == "youtube":
        t = _check(requests.post(PLATFORMS[platform]["token_url"], data={
            "code": code, "client_id": e["client_id"], "client_secret": e["client_secret"],
            "redirect_uri": ruri, "grant_type": "authorization_code"}, timeout=30))
        _update(platform, access_token=t["access_token"], refresh_token=t.get("refresh_token") or e.get("refresh_token"),
                expires_at=time.time() + t.get("expires_in", 3600))
        ch = _check(requests.get("https://www.googleapis.com/youtube/v3/channels",
                                 params={"part": "snippet", "mine": "true"},
                                 headers=_bearer(t["access_token"]), timeout=30))
        items = ch.get("items") or []
        _update(platform, account_name=items[0]["snippet"]["title"] if items else "YouTube account")
    elif platform == "tiktok":
        t = _check(requests.post(PLATFORMS[platform]["token_url"], data={
            "client_key": e["client_id"], "client_secret": e["client_secret"], "code": code,
            "grant_type": "authorization_code", "redirect_uri": ruri}, timeout=30))
        if "access_token" not in t:
            raise RuntimeError(f"TikTok login failed: {t}")
        _update(platform, access_token=t["access_token"], refresh_token=t.get("refresh_token"),
                expires_at=time.time() + t.get("expires_in", 86400), user_id=t.get("open_id"))
        u = _check(requests.get(f"{TT_API}/user/info/", params={"fields": "display_name"},
                                headers=_bearer(t["access_token"]), timeout=30))
        _update(platform, account_name=u.get("data", {}).get("user", {}).get("display_name") or "TikTok account")
    elif platform == "instagram":
        t = _check(requests.post(PLATFORMS[platform]["token_url"], data={
            "client_id": e["client_id"], "client_secret": e["client_secret"], "code": code,
            "grant_type": "authorization_code", "redirect_uri": ruri}, timeout=30))
        short = t["access_token"]
        long_lived = _check(requests.get("https://graph.instagram.com/access_token", params={
            "grant_type": "ig_exchange_token", "client_secret": e["client_secret"], "access_token": short},
            timeout=30))
        token = long_lived["access_token"]
        me = _check(requests.get(f"{IG_GRAPH}/me", params={"fields": "user_id,username", "access_token": token},
                                 timeout=30))
        _update(platform, access_token=token, expires_at=time.time() + long_lived.get("expires_in", 5184000),
                user_id=str(me.get("user_id") or t.get("user_id")), account_name="@" + me.get("username", "instagram"))


def _bearer(token: str) -> dict:
    return {"Authorization": f"Bearer {token}"}


def _token(platform: str) -> str:
    """A valid access token, refreshed when it's about to expire."""
    e = _get(platform)
    if not e.get("access_token"):
        raise RuntimeError(f"{PLATFORMS[platform]['name']} isn't connected.")
    if time.time() < e.get("expires_at", 0) - 300:
        return e["access_token"]
    if platform == "youtube" and e.get("refresh_token"):
        t = _check(requests.post(PLATFORMS[platform]["token_url"], data={
            "client_id": e["client_id"], "client_secret": e["client_secret"],
            "refresh_token": e["refresh_token"], "grant_type": "refresh_token"}, timeout=30))
        _update(platform, access_token=t["access_token"], expires_at=time.time() + t.get("expires_in", 3600))
        return t["access_token"]
    if platform == "tiktok" and e.get("refresh_token"):
        t = _check(requests.post(PLATFORMS[platform]["token_url"], data={
            "client_key": e["client_id"], "client_secret": e["client_secret"],
            "refresh_token": e["refresh_token"], "grant_type": "refresh_token"}, timeout=30))
        _update(platform, access_token=t["access_token"], refresh_token=t.get("refresh_token", e["refresh_token"]),
                expires_at=time.time() + t.get("expires_in", 86400))
        return t["access_token"]
    if platform == "instagram":
        t = _check(requests.get("https://graph.instagram.com/refresh_access_token", params={
            "grant_type": "ig_refresh_token", "access_token": e["access_token"]}, timeout=30))
        _update(platform, access_token=t["access_token"], expires_at=time.time() + t.get("expires_in", 5184000))
        return t["access_token"]
    raise RuntimeError(f"{PLATFORMS[platform]['name']} login expired. Please connect again.")


# ---------- uploads ----------

def upload(platform: str, video: Path, title: str, description: str, privacy: str,
           log=print) -> str:
    """Upload one clip. Returns a link (or a note) about where it went."""
    video = Path(video)
    if platform == "youtube":
        return _youtube(video, title, description, privacy, log)
    if platform == "tiktok":
        return _tiktok(video, title, description, privacy, log)
    if platform == "instagram":
        return _instagram(video, title, description, log)
    raise ValueError("Unknown platform")


def _youtube(video: Path, title: str, description: str, privacy: str, log) -> str:
    token = _token("youtube")
    if "#shorts" not in (title + description).lower():
        description = (description + "\n\n#Shorts").strip()
    meta = {"snippet": {"title": title[:100] or video.stem, "description": description[:5000], "categoryId": "22"},
            "status": {"privacyStatus": privacy if privacy in ("public", "unlisted", "private") else "private",
                       "selfDeclaredMadeForKids": False}}
    size = video.stat().st_size
    r = requests.post("https://www.googleapis.com/upload/youtube/v3/videos",
                      params={"uploadType": "resumable", "part": "snippet,status"},
                      headers={**_bearer(token), "Content-Type": "application/json; charset=UTF-8",
                               "X-Upload-Content-Type": "video/mp4", "X-Upload-Content-Length": str(size)},
                      data=json.dumps(meta), timeout=60)
    if r.status_code >= 400:
        _check(r)
    log("YouTube: sending video…")
    with open(video, "rb") as fh:
        body = _check(requests.put(r.headers["Location"], data=fh,
                                   headers={"Content-Type": "video/mp4", "Content-Length": str(size)}, timeout=3600))
    return f"https://youtube.com/shorts/{body['id']}"


def _tiktok(video: Path, title: str, description: str, privacy: str, log) -> str:
    token = _token("tiktok")
    h = {**_bearer(token), "Content-Type": "application/json; charset=UTF-8"}
    size = video.stat().st_size
    # TikTok wants 5–64 MB chunks; the last one can be bigger and takes the remainder.
    chunk = size if size <= 64 * 1024 * 1024 else 10 * 1024 * 1024
    count = max(1, size // chunk)
    source = {"source": "FILE_UPLOAD", "video_size": size, "chunk_size": chunk, "total_chunk_count": count}
    if privacy == "draft":
        # Goes to the TikTok app's inbox; finish and post it from your phone.
        init = _check(requests.post(f"{TT_API}/post/publish/inbox/video/init/", headers=h,
                                    json={"source_info": source}, timeout=60))
    else:
        info = _check(requests.post(f"{TT_API}/post/publish/creator_info/query/", headers=h, json={}, timeout=30))
        allowed = info.get("data", {}).get("privacy_level_options") or ["SELF_ONLY"]
        wanted = {"public": "PUBLIC_TO_EVERYONE", "private": "SELF_ONLY", "unlisted": "MUTUAL_FOLLOW_FRIENDS"}
        level = wanted.get(privacy, "SELF_ONLY")
        if level not in allowed:
            log(f"TikTok: '{level}' isn't allowed for this app yet, posting as {allowed[-1]}.")
            level = allowed[-1]
        caption = (title + ("\n" + description if description else "")).strip()[:2200]
        init = _check(requests.post(f"{TT_API}/post/publish/video/init/", headers=h, json={
            "post_info": {"title": caption, "privacy_level": level},
            "source_info": source}, timeout=60))
    data = init["data"]
    log("TikTok: sending video…")
    with open(video, "rb") as fh:
        for i in range(count):
            a = i * chunk
            b = size - 1 if i == count - 1 else a + chunk - 1
            fh.seek(a)
            part = fh.read(b - a + 1)
            r = requests.put(data["upload_url"], data=part, timeout=600, headers={
                "Content-Type": "video/mp4", "Content-Length": str(len(part)),
                "Content-Range": f"bytes {a}-{b}/{size}"})
            if r.status_code >= 400:
                raise RuntimeError(f"TikTok upload failed: {r.status_code} {r.text[:300]}")
    for _ in range(60):
        s = _check(requests.post(f"{TT_API}/post/publish/status/fetch/", headers=h,
                                 json={"publish_id": data["publish_id"]}, timeout=30)).get("data", {})
        st = s.get("status")
        if st in ("PUBLISH_COMPLETE", "SEND_TO_USER_INBOX"):
            return ("Sent to your TikTok inbox: open TikTok to finish posting." if st == "SEND_TO_USER_INBOX"
                    else "Posted to TikTok.")
        if st == "FAILED":
            raise RuntimeError(f"TikTok rejected it: {s.get('fail_reason')}")
        time.sleep(5)
    return "Uploaded to TikTok; it's still processing."


def _instagram(video: Path, title: str, description: str, log) -> str:
    token = _token("instagram")
    uid = _get("instagram")["user_id"]
    caption = (title + ("\n\n" + description if description else "")).strip()[:2200]
    c = _check(requests.post(f"{IG_GRAPH}/{uid}/media", params={"access_token": token}, data={
        "media_type": "REELS", "upload_type": "resumable", "caption": caption}, timeout=60))
    size = video.stat().st_size
    log("Instagram: sending video…")
    with open(video, "rb") as fh:
        _check(requests.post(c["uri"], data=fh, timeout=3600, headers={
            "Authorization": f"OAuth {token}", "offset": "0", "file_size": str(size)}))
    log("Instagram: processing reel…")
    for _ in range(120):
        s = _check(requests.get(f"{IG_GRAPH}/{c['id']}", params={
            "fields": "status_code,status", "access_token": token}, timeout=30))
        if s.get("status_code") == "FINISHED":
            break
        if s.get("status_code") in ("ERROR", "EXPIRED"):
            raise RuntimeError(f"Instagram couldn't process the video: {s.get('status')}")
        time.sleep(5)
    else:
        raise RuntimeError("Instagram is taking too long to process the video. Try again later.")
    m = _check(requests.post(f"{IG_GRAPH}/{uid}/media_publish", params={"access_token": token},
                             data={"creation_id": c["id"]}, timeout=60))
    link = _check(requests.get(f"{IG_GRAPH}/{m['id']}", params={"fields": "permalink", "access_token": token},
                               timeout=30)).get("permalink")
    return link or "Posted to Instagram."
