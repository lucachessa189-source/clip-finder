"""Tiny local web page: paste a link, watch progress, download clips. Run: python -m clipfinder.web"""
import threading
import uuid
import webbrowser
from pathlib import Path

from flask import Flask, abort, jsonify, render_template, request, send_from_directory

from .pipeline import run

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
    return send_from_directory(OUT, name)


def main():
    url = "http://127.0.0.1:5055"
    print("Clip finder running at", url)
    threading.Timer(1.0, lambda: webbrowser.open(url)).start()
    app.run(host="127.0.0.1", port=5055)


if __name__ == "__main__":
    main()
