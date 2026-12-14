"""Tiny local web page: paste a link, watch progress, download clips. Run: python -m clipfinder.web"""
import io
import secrets
import socket
import threading
import time
import uuid
import webbrowser
from pathlib import Path

from flask import Flask, abort, jsonify, redirect, render_template, request, send_from_directory

from . import social
from .pipeline import recut, run

OUT = Path("output").resolve()
app = Flask(__name__)
jobs: dict[str, dict] = {}


def _work(job_id: str, form: dict):
    job = jobs[job_id]
    try:
        job["result"] = run(
            form["url"], OUT, int(form.get("count", 5)), int(form.get("min", 20)), int(form.get("max", 60)),
            form.get("layout", "blur"), form.get("captions", True), form.get("model", "base"),
            progress=lambda m: job["log"].append(m),
        )
        job["status"] = "done"
    except Exception as e:  # show the error on the page instead of hanging
        job["log"].append(f"Error: {e}")
        job["status"] = "error"


LOCAL_HOSTS = ("127.0.0.1", "localhost")
LOOPBACK = ("127.0.0.1", "::1", "::ffff:127.0.0.1")
PORT = 5055


@app.before_request
def guard():
    # Phones on your Wi-Fi can only open the secret, time-limited clip links from "Send to phone".
    if request.path.startswith("/phone/"):
        return
    from_this_computer = request.remote_addr in LOOPBACK
    # Through a tunnel (public address) only the login callbacks are reachable,
    # so nobody else can use your linked accounts or see your clips.
    is_callback = request.path.startswith("/auth/") and request.path.endswith("/callback")
    if not from_this_computer or (request.host.split(":")[0] not in LOCAL_HOSTS and not is_callback):
        abort(403)
    # Other websites can't send JSON to this page, so they can't start uploads.
    if request.method == "POST" and not request.is_json:
        abort(415)


@app.get("/")
def index():
    return render_template("index.html")


@app.post("/api/jobs")
def start():
    form = request.get_json(force=True)
    if not form.get("url"):
        abort(400, "url required")
    job_id = uuid.uuid4().hex[:8]
    jobs[job_id] = {"status": "running", "log": [], "result": None}
    threading.Thread(target=_work, args=(job_id, form), daemon=True).start()
    return jsonify(id=job_id)


@app.get("/api/jobs/<job_id>")
def status(job_id):
    if job_id not in jobs:
        abort(404)
    return jsonify(jobs[job_id])


@app.get("/clips/<path:name>")
def clip(name):
    return send_from_directory(OUT, name, max_age=0)


def _clip_folder(name: str) -> Path:
    folder = (OUT / name).resolve()
    if folder.parent != OUT or not (folder / "clips.json").exists():
        abort(404)
    return folder


def _background(fn, *args) -> str:
    """Run a slow task (re-cut, upload) in a thread; the page polls /api/jobs/<id>."""
    job_id = uuid.uuid4().hex[:8]
    job = jobs[job_id] = {"status": "running", "log": [], "result": None}

    def work():
        try:
            job["result"] = fn(*args, job["log"].append)
            job["status"] = "done"
        except Exception as e:
            job["log"].append(f"Error: {e}")
            job["status"] = "error"
    threading.Thread(target=work, daemon=True).start()
    return job_id


@app.post("/api/recut")
def api_recut():
    d = request.get_json(force=True)
    folder = _clip_folder(d["folder"])
    start, end = float(d["start"]), float(d["end"])
    if end - start < 1:
        abort(400, "A clip has to be at least 1 second long.")
    return jsonify(id=_background(lambda log: recut(folder, d["file"], start, end)))


# ---------- send to phone ----------

phone_links: dict[str, dict] = {}
PHONE_LINK_HOURS = 24


def lan_ip() -> str | None:
    """This computer's address on the local Wi-Fi (no data is sent anywhere)."""
    try:
        with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as sock:
            sock.connect(("10.255.255.255", 1))
            ip = sock.getsockname()[0]
        return None if ip.startswith("127.") else ip
    except OSError:
        return None


def _qr_svg(text: str) -> str:
    import qrcode
    import qrcode.image.svg
    buf = io.BytesIO()
    qrcode.make(text, image_factory=qrcode.image.svg.SvgPathFillImage, border=2).save(buf)
    return buf.getvalue().decode()


@app.post("/api/phone-link")
def phone_link():
    d = request.get_json(force=True)
    folder = _clip_folder(d["folder"])
    name = Path(d["file"]).name
    if not (folder / name).exists():
        abort(404)
    ip = lan_ip()
    if not ip:
        abort(409, "This computer isn't on a Wi-Fi or network your phone can reach.")
    now = time.time()
    for k in [k for k, v in phone_links.items() if v["expires"] < now]:
        del phone_links[k]
    token = secrets.token_urlsafe(12)
    phone_links[token] = {"folder": folder, "file": name, "expires": now + PHONE_LINK_HOURS * 3600,
                          "caption": (d.get("title", "") + "\n\n" + d.get("description", "")).strip()}
    url = f"http://{ip}:{PORT}/phone/{token}"
    return jsonify(url=url, svg=_qr_svg(url), hours=PHONE_LINK_HOURS)


def _phone(token: str) -> dict:
    link = phone_links.get(token)
    if not link or link["expires"] < time.time():
        abort(404, "This link has expired. Press Send to phone again on your computer.")
    return link


@app.get("/phone/<token>")
def phone_page(token):
    link = _phone(token)
    return render_template("phone.html", token=token, file=link["file"], caption=link["caption"],
                           title=link["folder"].name)


@app.get("/phone/<token>/file")
def phone_file(token):
    link = _phone(token)
    return send_from_directory(link["folder"], link["file"], max_age=0,
                               as_attachment=bool(request.args.get("dl")),
                               download_name=f"{link['folder'].name}-{link['file']}")


# ---------- linked accounts ----------

def _base() -> str:
    return request.host_url.rstrip("/")


@app.get("/api/accounts")
def accounts():
    return jsonify(social.status(_base()))


@app.post("/api/accounts/settings")
def account_settings():
    d = request.get_json(force=True)
    if "public_url" in d:
        social.set_public_url(d["public_url"])
    if d.get("platform"):
        social.save_keys(d["platform"], d.get("client_id", ""), d.get("client_secret", ""))
    return jsonify(social.status(_base()))


@app.post("/api/accounts/<platform>/disconnect")
def account_disconnect(platform):
    social.disconnect(platform)
    return jsonify(social.status(_base()))


@app.get("/auth/<platform>")
def auth_start(platform):
    if platform not in social.PLATFORMS:
        abort(404)
    try:
        return redirect(social.login_url(platform, _base()))
    except ValueError as e:
        return render_template("auth_done.html", ok=False, message=str(e))


@app.get("/auth/<platform>/callback")
def auth_callback(platform):
    if platform not in social.PLATFORMS:
        abort(404)
    name = social.PLATFORMS[platform]["name"]
    if request.args.get("error"):
        msg = request.args.get("error_description") or request.args["error"]
        return render_template("auth_done.html", ok=False, message=f"{name} login was cancelled: {msg}")
    try:
        social.finish_login(platform, request.args.get("code", ""), request.args.get("state", ""), _base())
    except Exception as e:
        return render_template("auth_done.html", ok=False, message=f"{name} login failed: {e}")
    return render_template("auth_done.html", ok=True, message=f"{name} account connected.")


@app.post("/api/upload")
def api_upload():
    d = request.get_json(force=True)
    folder = _clip_folder(d["folder"])
    video = folder / Path(d["file"]).name
    if not video.exists():
        abort(404)
    platforms = [p for p in d.get("platforms", []) if p in social.PLATFORMS]
    if not platforms:
        abort(400, "Pick at least one account.")

    def work(log):
        results = {}
        for p in platforms:
            name = social.PLATFORMS[p]["name"]
            log(f"{name}: starting upload…")
            try:
                results[p] = {"ok": True, "message": social.upload(
                    p, video, d.get("title", ""), d.get("description", ""), d.get("privacy", "private"), log)}
                log(f"{name}: done. {results[p]['message']}")
            except Exception as e:
                results[p] = {"ok": False, "message": str(e)}
                log(f"{name}: failed. {e}")
        return results
    return jsonify(id=_background(work))


def main():
    import argparse
    p = argparse.ArgumentParser(description="Clip Finder in your browser.")
    p.add_argument("--no-phone", action="store_true",
                   help="only listen on this computer (turns off Send to phone)")
    a = p.parse_args()
    url = f"http://127.0.0.1:{PORT}"
    print("Clip finder running at", url)
    if not a.no_phone and lan_ip():
        print(f"Send to phone works for phones on the same Wi-Fi (this computer is {lan_ip()}).")
    threading.Timer(1.0, lambda: webbrowser.open(url)).start()
    # Listening on the network is only so your phone can fetch clips; see guard() for what it can reach.
    app.run(host="127.0.0.1" if a.no_phone else "0.0.0.0", port=PORT, threaded=True)


if __name__ == "__main__":
    main()
