"""Tiny local web page: paste a link, watch progress, download clips. Run: python -m clipfinder.web"""
import threading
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


@app.before_request
def guard():
    # Through a tunnel (public address) only the login callbacks are reachable,
    # so nobody else can use your linked accounts or see your clips.
    if request.host.split(":")[0] not in LOCAL_HOSTS:
        if not (request.path.startswith("/auth/") and request.path.endswith("/callback")):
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
    url = "http://127.0.0.1:5055"
    print("Clip finder running at", url)
    threading.Timer(1.0, lambda: webbrowser.open(url)).start()
    app.run(host="127.0.0.1", port=5055)


if __name__ == "__main__":
    main()
