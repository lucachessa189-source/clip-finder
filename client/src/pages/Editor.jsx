import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { supabase } from '../lib/supabase.js';
import { createClip, useClips } from '../lib/useClips.js';
import { FORMATS, formatLabel, formatTime, parseTime } from '../lib/format.js';
import { useWorkspace } from '../lib/workspace.jsx';
import { useCampaigns } from '../lib/campaigns.js';
import { store } from '../lib/store.js';
import Timeline, { MIN_CLIP } from '../components/Timeline.jsx';
import ClipCard from '../components/ClipCard.jsx';

const MAX_CLIP = 600;
const clamp = (n, a, b) => Math.min(b, Math.max(a, n));

/** Text box for a time value that accepts "1:23.4" or "83.4". */
function TimeField({ label, value, onCommit }) {
  const [text, setText] = useState(formatTime(value));
  const [focused, setFocused] = useState(false);
  useEffect(() => { if (!focused) setText(formatTime(value)); }, [value, focused]);
  const commit = () => {
    const t = parseTime(text);
    if (Number.isFinite(t)) onCommit(t);
    else setText(formatTime(value));
  };
  return (
    <label className="time-field">
      <span>{label}</span>
      <input value={text} onChange={(e) => setText(e.target.value)}
        onFocus={() => setFocused(true)}
        onBlur={() => { setFocused(false); commit(); }}
        onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} />
    </label>
  );
}

/** Darkens everything outside the crop window; drag the window to reframe. */
function CropOverlay({ ratio, videoAspect, cropX, onChange }) {
  const ref = useRef(null);
  const drag = useRef(null);
  const fw = Math.min(1, ratio / videoAspect);
  const fh = Math.min(1, videoAspect / ratio);
  const movable = fw < 0.999;

  const onPointerDown = (e) => {
    if (!movable) return;
    drag.current = { x: e.clientX, cropX };
    e.currentTarget.setPointerCapture(e.pointerId);
    e.stopPropagation();
  };
  const onPointerMove = (e) => {
    if (!drag.current) return;
    const stage = ref.current.parentElement.getBoundingClientRect();
    const free = stage.width * (1 - fw);
    onChange(clamp(drag.current.cropX + (e.clientX - drag.current.x) / free, 0, 1));
  };

  return (
    <div
      ref={ref}
      className={`crop-window ${movable ? 'movable' : ''}`}
      style={{
        width: `${fw * 100}%`, height: `${fh * 100}%`,
        left: `${(1 - fw) * cropX * 100}%`, top: `${((1 - fh) / 2) * 100}%`,
      }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={() => { drag.current = null; }}
    >
      {movable && <span className="crop-hint">Drag to reframe</span>}
    </div>
  );
}

export default function Editor() {
  const { id } = useParams();
  const { current: workspace, setCurrent: switchWorkspace } = useWorkspace();
  const { campaigns } = useCampaigns(workspace.id);
  const videoRef = useRef(null);
  const previewEnd = useRef(null);
  const [video, setVideo] = useState(null);
  const [src, setSrc] = useState('');
  const [loadError, setLoadError] = useState('');

  const [current, setCurrent] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [range, setRange] = useState({ start: 0, end: 0 });
  const [title, setTitle] = useState('');
  const [format, setFormat] = useState('vertical');
  const [cropX, setCropX] = useState(0.5);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  // Bulk clipping: ranges collected here are queued together with one click.
  const [batch, setBatch] = useState([]);
  const [campaignId, setCampaignId] = useState(() => store.get(`gs.campaign.${workspace.id}`) || '');
  const pickCampaign = (cid) => {
    setCampaignId(cid);
    store.set(`gs.campaign.${workspace.id}`, cid);
  };
  // Forget a remembered campaign that was deleted or ended.
  const activeCampaigns = campaigns.filter((c) => c.status === 'active' || c.id === campaignId);
  const campaignValid = !campaignId || campaigns.some((c) => c.id === campaignId);

  const { clips, setClips } = useClips(id);

  useEffect(() => {
    (async () => {
      const { data, error } = await supabase.from('videos').select('*').eq('id', id).maybeSingle();
      if (error || !data) { setLoadError(error?.message || 'Video not found.'); return; }
      // A link to a video in another of the user's workspaces switches to that workspace.
      if (data.workspace_id !== workspace.id) { switchWorkspace(data.workspace_id); return; }
      setVideo(data);
      setRange({ start: 0, end: Math.min(30, data.duration) });
      const { data: signed, error: sErr } = await supabase.storage
        .from('videos').createSignedUrl(data.storage_path, 4 * 3600);
      if (sErr) setLoadError(sErr.message);
      else setSrc(signed.signedUrl);
    })();
  }, [id]);

  const duration = video?.duration ?? 0;

  const seek = useCallback((t) => {
    const v = videoRef.current;
    if (!v) return;
    previewEnd.current = null;
    v.currentTime = clamp(t, 0, duration);
    setCurrent(v.currentTime);
  }, [duration]);

  const togglePlay = useCallback(() => {
    const v = videoRef.current;
    if (!v) return;
    previewEnd.current = null;
    if (v.paused) v.play(); else v.pause();
  }, []);

  const playSelection = () => {
    const v = videoRef.current;
    if (!v) return;
    v.currentTime = range.start;
    previewEnd.current = range.end;
    v.play();
  };

  const setStart = useCallback((t) => {
    setRange((r) => {
      const start = clamp(t, 0, duration - MIN_CLIP);
      return { start, end: clamp(r.end, start + MIN_CLIP, duration) };
    });
  }, [duration]);

  const setEnd = useCallback((t) => {
    setRange((r) => {
      const end = clamp(t, MIN_CLIP, duration);
      return { start: clamp(r.start, 0, end - MIN_CLIP), end };
    });
  }, [duration]);

  // Smooth playhead while playing, and stop at the end of a selection preview.
  useEffect(() => {
    if (!playing) return undefined;
    let raf;
    const tick = () => {
      const v = videoRef.current;
      if (v) {
        if (previewEnd.current != null && v.currentTime >= previewEnd.current) {
          v.pause();
          v.currentTime = previewEnd.current;
          previewEnd.current = null;
        }
        setCurrent(v.currentTime);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing]);

  // Keyboard shortcuts (ignored while typing in a field).
  useEffect(() => {
    const onKey = (e) => {
      if (e.target.closest('input, textarea, select, [contenteditable]') || e.metaKey || e.ctrlKey) return;
      const v = videoRef.current;
      if (!v) return;
      const k = e.key.toLowerCase();
      if (k === ' ' || k === 'k') { e.preventDefault(); togglePlay(); }
      else if (k === 'i') setStart(v.currentTime);
      else if (k === 'o') setEnd(v.currentTime);
      else if (k === 'arrowleft') { e.preventDefault(); seek(v.currentTime - (e.shiftKey ? 5 : 1 / 30)); }
      else if (k === 'arrowright') { e.preventDefault(); seek(v.currentTime + (e.shiftKey ? 5 : 1 / 30)); }
      else if (k === 'j') seek(v.currentTime - 5);
      else if (k === 'l') seek(v.currentTime + 5);
      else if (k === 'p') playSelection();
      else if (k === 'b') addToBatch();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const length = range.end - range.start;
  const tooLong = length > MAX_CLIP;

  const currentItem = () => ({
    key: crypto.randomUUID(),
    title: title.trim() || `${video.title} – ${formatTime(range.start, 0)}`,
    start: range.start, end: range.end, format, cropX,
  });

  const toRow = (item) => ({
    workspace_id: video.workspace_id,
    video_id: id,
    campaign_id: campaignValid && campaignId ? campaignId : null,
    title: item.title.slice(0, 200),
    start_sec: Number(item.start.toFixed(3)),
    end_sec: Number(item.end.toFixed(3)),
    format: item.format,
    crop_x: item.cropX,
  });

  const queue = async (items) => {
    setSaving(true);
    setFormError('');
    try {
      const made = await createClip(items.map(toRow));
      setClips((list) => [...made.filter((m) => !list.some((c) => c.id === m.id)), ...list]);
      return true;
    } catch (err) {
      setFormError(err.message);
      return false;
    } finally {
      setSaving(false);
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    if (tooLong) return;
    if (await queue([currentItem()])) setTitle('');
  };

  // Adds the selection to the batch, then moves the selection on to the next stretch of
  // the same length, so a long video can be worked through clip after clip.
  function addToBatch() {
    if (!video || tooLong) return;
    if (batch.length >= 50) { setFormError('A batch can hold up to 50 clips. Render these first.'); return; }
    const same = (x) => Math.abs(x.start - range.start) < 0.05 && Math.abs(x.end - range.end) < 0.05 && x.format === format;
    if (batch.some(same)) { setFormError('That selection is already in the batch. Move it or change the format.'); return; }
    setFormError('');
    setBatch((list) => [...list, currentItem()]);
    setTitle('');
    const len = range.end - range.start;
    if (range.end + MIN_CLIP <= duration) {
      setRange({ start: range.end, end: Math.min(duration, range.end + len) });
      seek(range.end);
    }
  }

  const renderBatch = async () => {
    if (await queue(batch)) setBatch([]);
  };

  if (loadError) {
    return <div className="card narrow"><p className="error">{loadError}</p><Link to="/">Back to videos</Link></div>;
  }
  if (!video) return <div className="spinner" />;

  const videoAspect = (video.width && video.height) ? video.width / video.height : 16 / 9;
  const ratio = FORMATS.find((f) => f.id === format)?.ratio;
  const showCrop = format === 'vertical' || format === 'square';

  return (
    <>
      <div className="page-head">
        <div>
          <Link to="/" className="muted small">← All videos</Link>
          <h1 className="truncate">{video.title}</h1>
        </div>
      </div>

      <div className="editor">
        <section className="editor-main">
          <div className="stage-wrap">
            <div className="stage" style={{
              aspectRatio: `${videoAspect}`,
              width: `min(100%, calc(62vh * ${videoAspect}))`,
            }}>
              {src && (
                <video
                  ref={videoRef}
                  src={src}
                  muted={muted}
                  playsInline
                  preload="auto"
                  onClick={togglePlay}
                  onPlay={() => setPlaying(true)}
                  onPause={() => setPlaying(false)}
                  onSeeked={(e) => setCurrent(e.currentTarget.currentTime)}
                  onTimeUpdate={(e) => !playing && setCurrent(e.currentTarget.currentTime)}
                />
              )}
              {showCrop && (
                <CropOverlay ratio={ratio} videoAspect={videoAspect} cropX={cropX} onChange={setCropX} />
              )}
            </div>
          </div>

          <div className="transport">
            <button className="btn ghost icon" onClick={() => seek(current - 5)} title="Back 5s (J)" aria-label="Back 5 seconds">−5s</button>
            <button className="btn primary icon" onClick={togglePlay} title="Play / pause (Space)">
              {playing ? '❚❚' : '\u25B6\uFE0E'}
            </button>
            <button className="btn ghost icon" onClick={() => seek(current + 5)} title="Forward 5s (L)" aria-label="Forward 5 seconds">+5s</button>
            <span className="timecode">{formatTime(current, 2)} <span className="muted">/ {formatTime(duration, 0)}</span></span>
            <div className="spacer" />
            <button className="btn ghost small" onClick={() => setMuted((m) => !m)}>{muted ? 'Unmute' : 'Mute'}</button>
            <button className="btn small" onClick={playSelection} title="Play the selection (P)">Play selection</button>
          </div>

          <Timeline
            duration={duration}
            start={range.start}
            end={range.end}
            current={current}
            playing={playing}
            onChange={(start, end) => setRange({ start, end })}
            onSeek={seek}
            marks={batch.map((b) => ({ key: b.key, start: b.start, end: b.end, label: b.title }))}
          />

          <p className="shortcuts muted small">
            <kbd>Space</kbd> play · <kbd>I</kbd> set start · <kbd>O</kbd> set end · <kbd>P</kbd> play selection · <kbd>B</kbd> add to batch ·
            <kbd>←</kbd><kbd>→</kbd> one frame · <kbd>Shift</kbd>+arrows 5s
          </p>
        </section>

        <aside className="editor-side">
          <form className="card" onSubmit={submit}>
            <h2>New clip</h2>
            <label>
              Title
              <input placeholder={`${video.title} – ${formatTime(range.start, 0)}`} value={title}
                maxLength={200} onChange={(e) => setTitle(e.target.value)} />
            </label>

            <div className="range-row">
              <TimeField label="Start" value={range.start} onCommit={setStart} />
              <button type="button" className="btn ghost small" onClick={() => setStart(current)} title="Set start to the playhead (I)">⇤ Playhead</button>
            </div>
            <div className="range-row">
              <TimeField label="End" value={range.end} onCommit={setEnd} />
              <button type="button" className="btn ghost small" onClick={() => setEnd(current)} title="Set end to the playhead (O)">Playhead ⇥</button>
            </div>
            <div className={`clip-length ${tooLong ? 'error' : ''}`}>
              Length <strong>{formatTime(length)}</strong>
              {tooLong && <span> · clips can be at most 10 minutes</span>}
            </div>

            <fieldset className="formats">
              <legend>Format</legend>
              {FORMATS.map((f) => (
                <label key={f.id} className={`format-option ${format === f.id ? 'active' : ''}`}>
                  <input type="radio" name="format" value={f.id} checked={format === f.id}
                    onChange={() => setFormat(f.id)} />
                  <span className={`format-shape ${f.id}`} aria-hidden />
                  <span>
                    <strong>{f.label}</strong>
                    <span className="muted small">{f.hint}</span>
                  </span>
                </label>
              ))}
            </fieldset>

            {showCrop && (
              <label>
                Framing
                <input type="range" min="0" max="1" step="0.01" value={cropX}
                  onChange={(e) => setCropX(Number(e.target.value))} />
                <span className="range-labels muted small"><span>Left</span><span>Center</span><span>Right</span></span>
              </label>
            )}

            <label>
              Campaign
              <select value={campaignValid ? campaignId : ''} onChange={(e) => pickCampaign(e.target.value)}>
                <option value="">No campaign</option>
                {activeCampaigns.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
              {campaigns.length === 0 && (
                <span className="muted small"><Link to="/campaigns">Add a campaign</Link> to track this clip's views and earnings.</span>
              )}
            </label>

            {formError && <p className="error">{formError}</p>}
            <div className="button-row">
              <button type="button" className="btn wide" disabled={saving || tooLong} onClick={addToBatch}
                title="Add this selection to the batch and move on (B)">
                + Add to batch
              </button>
              <button className="btn primary wide" disabled={saving || tooLong}>
                {saving ? 'Queuing…' : 'Create clip now'}
              </button>
            </div>
          </form>

          {batch.length > 0 && (
            <div className="card batch">
              <div className="batch-head">
                <h2>Batch <span className="count">{batch.length}</span></h2>
                <button className="link small" onClick={() => setBatch([])}>Clear</button>
              </div>
              <ol className="batch-list">
                {batch.map((b, i) => (
                  <li key={b.key}>
                    <button className="batch-item" onClick={() => { setRange({ start: b.start, end: b.end }); seek(b.start); }}
                      title="Show this range on the timeline">
                      <span className="batch-n">{i + 1}</span>
                      <span className="truncate">{b.title}</span>
                      <span className="muted small">{formatTime(b.start, 0)}–{formatTime(b.end, 0)} · {formatLabel(b.format)}</span>
                    </button>
                    <button className="btn ghost small" aria-label={`Remove clip ${i + 1}`}
                      onClick={() => setBatch((list) => list.filter((x) => x.key !== b.key))}>✕</button>
                  </li>
                ))}
              </ol>
              <button className="btn primary wide" disabled={saving} onClick={renderBatch}>
                {saving ? 'Queuing…' : `Render all ${batch.length} clip${batch.length === 1 ? '' : 's'}`}
              </button>
            </div>
          )}

          <div className="side-clips">
            <h2>Clips from this video <span className="count">{clips.length}</span></h2>
            {clips.length === 0 && <p className="muted small">Clips you create appear here while they render.</p>}
            {clips.map((c) => (
              <ClipCard key={c.id} clip={c}
                onRemoved={(cid) => setClips((list) => list.filter((x) => x.id !== cid))} />
            ))}
          </div>
        </aside>
      </div>
    </>
  );
}
