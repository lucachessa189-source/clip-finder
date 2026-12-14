/** 75.4 -> "1:15.4", 3725 -> "1:02:05.0" */
export function formatTime(sec, decimals = 1) {
  if (!Number.isFinite(sec) || sec < 0) sec = 0;
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = (sec % 60).toFixed(decimals).padStart(decimals ? 3 + decimals : 2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`;
}

/** "1:15.4", "75.4" or "1:02:05" -> seconds, or NaN */
export function parseTime(text) {
  const parts = String(text).trim().split(':');
  if (parts.length > 3 || parts.some((p) => p === '' || Number.isNaN(Number(p)))) return NaN;
  return parts.reduce((acc, p) => acc * 60 + Number(p), 0);
}

export function formatBytes(n) {
  if (!n) return '';
  const units = ['B', 'KB', 'MB', 'GB'];
  let i = 0;
  while (n >= 1024 && i < units.length - 1) { n /= 1024; i++; }
  return `${n.toFixed(i ? 1 : 0)} ${units[i]}`;
}

export function timeAgo(iso) {
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return new Date(iso).toLocaleDateString();
}

export const FORMATS = [
  { id: 'original', label: 'Original', hint: 'Keep the source framing', ratio: null },
  { id: 'vertical', label: '9:16 crop', hint: 'Shorts, TikTok, Reels', ratio: 9 / 16 },
  { id: 'vertical_blur', label: '9:16 blur fill', hint: 'Whole frame on a blurred background', ratio: 9 / 16 },
  { id: 'square', label: '1:1 square', hint: 'Feed posts', ratio: 1 },
];

export const formatLabel = (id) => FORMATS.find((f) => f.id === id)?.label ?? id;
