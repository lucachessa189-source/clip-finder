/** localStorage that never throws (private windows and sandboxed frames can block it). */
export const store = {
  get(key) {
    try { return localStorage.getItem(key); } catch { return null; }
  },
  set(key, value) {
    try { localStorage.setItem(key, value); } catch { /* preference only; fine to lose */ }
  },
};
