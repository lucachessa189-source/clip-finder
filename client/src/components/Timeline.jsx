import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { formatTime } from '../lib/format.js';

export const MIN_CLIP = 0.5;
const TICK_STEPS = [0.5, 1, 2, 5, 10, 15, 30, 60, 120, 300, 600, 900, 1800, 3600];
const ZOOMS = [1, 2, 4, 8, 16, 32, 64];
const clamp = (n, a, b) => Math.min(b, Math.max(a, n));

/**
 * Zoomable timeline. Drag the handles to set start and end, drag the
 * highlighted range to move it, and click or drag anywhere else to seek.
 */
/** marks: other ranges to show on the track (the bulk clipping batch), as { key, start, end, label }. */
export default function Timeline({ duration, start, end, current, playing, onChange, onSeek, marks = [] }) {
  const scrollRef = useRef(null);
  const innerRef = useRef(null);
  const drag = useRef(null);
  const [width, setWidth] = useState(800);
  const [zoomIndex, setZoomIndex] = useState(0);
  const zoom = ZOOMS[zoomIndex];
  const innerWidth = width * zoom;

  useLayoutEffect(() => {
    const el = scrollRef.current;
    const ro = new ResizeObserver(() => setWidth(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Keep the playhead in view after zooming.
  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollLeft = (current / duration) * innerWidth - width / 2;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [zoom]);

  // Follow the playhead while playing when zoomed in.
  useEffect(() => {
    const el = scrollRef.current;
    if (!el || zoom === 1 || !playing) return;
    const x = (current / duration) * innerWidth;
    if (x < el.scrollLeft || x > el.scrollLeft + width - 40) el.scrollLeft = x - 40;
  }, [current, playing, zoom, duration, innerWidth, width]);

  const timeAt = (clientX) => {
    const rect = innerRef.current.getBoundingClientRect();
    return clamp(((clientX - rect.left) / rect.width) * duration, 0, duration);
  };

  const onPointerDown = (e) => {
    if (e.button !== 0) return;
    const kind = e.target.dataset.kind || 'seek';
    const t = timeAt(e.clientX);
    drag.current = { kind, grab: t - start, len: end - start };
    innerRef.current.setPointerCapture(e.pointerId);
    if (kind === 'seek') onSeek(t);
    e.preventDefault();
  };

  const onPointerMove = (e) => {
    const d = drag.current;
    if (!d) return;
    const t = timeAt(e.clientX);
    if (d.kind === 'start') onChange(clamp(t, 0, end - MIN_CLIP), end);
    else if (d.kind === 'end') onChange(start, clamp(t, start + MIN_CLIP, duration));
    else if (d.kind === 'range') {
      const s = clamp(t - d.grab, 0, duration - d.len);
      onChange(s, s + d.len);
    } else onSeek(t);
  };

  const onPointerUp = () => { drag.current = null; };

  const pxPerSec = innerWidth / duration;
  const step = TICK_STEPS.find((s) => s * pxPerSec >= 70) ?? 7200;
  const ticks = [];
  for (let t = 0; t <= duration + 1e-6; t += step) ticks.push(t);

  const pct = (t) => `${(t / duration) * 100}%`;

  return (
    <div className="timeline">
      <div className="timeline-scroll" ref={scrollRef}>
        <div
          className="timeline-inner"
          ref={innerRef}
          style={{ width: innerWidth }}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
        >
          <div className="ruler">
            {ticks.map((t) => (
              <span key={t} className="tick" style={{ left: pct(t) }}>
                {formatTime(t, step < 1 ? 1 : 0)}
              </span>
            ))}
          </div>
          <div className="track">
            {marks.map((m) => (
              <div key={m.key} className="mark" title={m.label}
                style={{ left: pct(m.start), width: pct(m.end - m.start) }} />
            ))}
            <div className="selection" data-kind="range"
              style={{ left: pct(start), width: pct(end - start) }}>
              <div className="handle start" data-kind="start" title="Drag to set the start" />
              <div className="handle end" data-kind="end" title="Drag to set the end" />
            </div>
          </div>
          <div className="playhead" style={{ left: pct(current) }} />
        </div>
      </div>
      <div className="timeline-tools">
        <span className="muted small">Drag the edges to trim, drag the middle to move</span>
        <div className="zoom">
          <button className="btn ghost small" disabled={zoomIndex === 0}
            onClick={() => setZoomIndex((z) => Math.max(0, z - 1))} aria-label="Zoom out">−</button>
          <span className="small">{zoom}×</span>
          <button className="btn ghost small" disabled={zoomIndex === ZOOMS.length - 1}
            onClick={() => setZoomIndex((z) => Math.min(ZOOMS.length - 1, z + 1))} aria-label="Zoom in">+</button>
        </div>
      </div>
    </div>
  );
}
