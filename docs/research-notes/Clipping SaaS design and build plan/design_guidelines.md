# UI/UX Design Guidelines for a Video Clipping SaaS (as of Dec 2026)

Research note: this session could only use web search summaries; direct page fetches to linear.app, help.opus.pro and web.dev were blocked by the sandbox network policy. Findings below are therefore based on search-result extracts of the cited pages (primary sources where possible). Claims marked "secondary" come from third-party summaries. Anything not sourced is in Inferences or Gaps.

## Foundations: tokens, type, spacing, color, contrast, icons, motion, "premium" look

### Takeaway
Premium SaaS UIs (Linear, Vercel) win through restraint: a small token set generated from a few inputs (base neutral, one accent, contrast level) in a perceptual color space, one high-quality sans + mono pairing, a hand-picked spacing scale, and hierarchy created by color/size rather than heavy weights or decoration. For a media tool, default to a dark, low-chroma neutral UI so footage is the most colorful thing on screen, and meet WCAG 2.2 AA (4.5:1 text, 3:1 UI components, 24x24px targets, unobscured focus).

### Cited Findings
**Color systems and theming**
- Linear rebuilt its theme system from HSL to LCH because LCH is perceptually uniform (equal lightness values look equally light), and uses it to generate surface elevations (background, panels, dialogs, modals) for both light and dark themes — [Linear: How we redesigned the Linear UI](https://linear.app/now/how-we-redesigned-the-linear-ui); [Linear changelog 2024-03-20](https://linear.app/changelog/2024-03-20-new-linear-ui)
- Linear's theme system includes a "contrast" variable that can automatically generate high-contrast themes for accessibility; their internal editor exposes hue/chroma/lightness per token — [Linear blog](https://linear.app/now/how-we-redesigned-the-linear-ui)
- Secondary (unverified against Linear's own post): theme definitions reduced from 98 variables to 3 inputs — base color, accent color, contrast — [sspai write-up](https://sspai.com/post/104449)
- Secondary: Linear uses Inter Display for headings and Inter for body text — [search excerpt citing Linear redesign](https://linear.app/now/how-we-redesigned-the-linear-ui)
- Vercel's Geist design system describes its color foundation as "a high contrast, accessible color system" and uses Geist Sans + Geist Mono for typography; Vercel publishes a machine-readable design spec at /design.md — [Vercel Geist](https://vercel.com/geist); [Geist colors](https://vercel.com/design/color)
- Secondary/unofficial Geist values: primary text gray #171717, secondary text #4d4d4d, accent blue #0070f3, body 16px / button 14px / mono 13px, tight negative tracking at display sizes — [third-party Vercel design.md](https://cdn.jsdelivr.net/npm/oh-my-opencode@4.18.2/dist/skills/frontend/references/design/vercel.md) (verify against official site)
- Material 2's dark theme used #121212 as the base surface and lightened surfaces as elevation rises; Material 3 replaced opacity overlays with tone-based surface roles (Surface Container Low / Container / High) — [M2 dark theme](https://m2.material.io/design/color/dark-theme); [Material blog: tone-based surface color in M3](https://material.io/blog/tone-based-surface-color-m3)

**Spacing, hierarchy, type (Refactoring UI, secondary summaries)**
- Use a hand-crafted spacing/sizing scale with no arbitrary values (a modular ratio works for articles, but UI benefits from directly chosen values) — [Refactoring UI summary](https://rjseymour66.github.io/webdev/refactoring-ui/)
- Define 8–10 shades of grey; start from a very dark grey rather than pure black — [Refactoring UI notes](https://cdn.jsdelivr.net/npm/claude-code-skills@0.5.0/data/skills/ux-ui-design-system/references/refactoring-ui.md)
- De-emphasize with lighter color or smaller size, not lighter weight; body weights 400–500, emphasis 600–700; emphasize by de-emphasizing neighbors; in label/value pairs, de-emphasize the label — [Refactoring UI notes](https://cdn.jsdelivr.net/npm/claude-code-skills@0.5.0/data/skills/ux-ui-design-system/references/refactoring-ui.md); [Medium: 7 practical tips for cheating at design](https://medium.com/refactoring-ui/7-practical-tips-for-cheating-at-design-40c736799886)
- On colored backgrounds, don't use grey text; use a tint of the background hue instead. Design in grayscale first, add color later — [TalTech course slides on Refactoring UI](https://courses.cs.taltech.ee/w/images/f/ff/ITI0209_25_09_Design_Systems_03.pdf)

**Contrast and WCAG 2.2 AA**
- WCAG 2.2 (W3C Recommendation, Oct 2023) added 9 success criteria — [W3C: What's New in WCAG 2.2](https://w3.org/WAI/standards-guidelines/wcag/new-in-22/)
- 2.5.8 Target Size (Minimum, AA): pointer targets at least 24x24 CSS px (with exceptions); AAA (2.5.5) is 44x44 — [W3C What's New](https://w3.org/WAI/standards-guidelines/wcag/new-in-22/); [WebAIM WCAG 2.2](https://webaim.org/standards/wcag/wcag22)
- 2.4.11 Focus Not Obscured (Minimum, AA): a focused element must not be entirely hidden by author content (e.g., sticky bars, overlays) — [W3C What's New](https://w3.org/WAI/standards-guidelines/wcag/new-in-22/)
- Baseline AA contrast: 1.4.3 text 4.5:1 (3:1 for large text); 1.4.11 non-text UI components and graphical objects 3:1 — [WCAG 2.2 spec](https://www.w3.org/TR/WCAG22/); Video.js advises testing custom player controls against 1.4.3 and 1.4.11 and 24x24px targets — [Video.js accessibility docs](https://videojs.org/docs/framework/html/concepts/accessibility)

**Motion**
- Common design-system defaults: ~200ms for hover/color/small toggles, ~300ms dropdowns/accordions, ~400ms modals; micro-interactions 100–500ms; complex motion max ~800ms — [Colorado Digital Guidelines: Motion](https://dcs.colorado.gov/ids/digital-guidelines/design-tokens/motion-interaction)
- Ease-out as the default for UI; avoid linear easing for movement; exits shorter than entrances (~75%) — [Motion design reference](https://cdn.jsdelivr.net/npm/@nqlib/nqui@0.6.3/docs/nqui-skills/impeccable/reference/motion-design.md)
- Respect `prefers-reduced-motion` (check via `window.matchMedia('(prefers-reduced-motion: reduce)')` for JS motion); motion longer than 5 seconds must be pausable — [GitHub Primer: Motion and animation](https://primer.style/accessibility/design-guidance/motion-and-animation); [web.dev Learn Accessibility: motion](https://web.dev/learn/accessibility/motion)
- Firefox Acorn notes animations under ~200ms can read as a flash — [Firefox Acorn motion](https://acorn.firefox.com/latest/foundations/styles/motion-YsUZhS6a)

### Inferences
- Recommended token set for a solo founder: neutral scale of 10–12 steps generated in OKLCH/LCH (low chroma, slightly cool or warm hue), one accent (e.g. brand violet/blue) with 3–4 steps, plus semantic success/warning/danger; surfaces expressed as roles (bg, surface-1/2/3, overlay) rather than hex values, mirroring Linear's LCH elevations and M3's container roles.
- Spacing: 4px base, hand-picked scale 4, 8, 12, 16, 24, 32, 48, 64. Type: one sans (Inter, Geist) at ~12/13/14/16/20/24/32 with a mono for timecodes (tabular numerals prevent jitter in playheads/timers). App UIs like Linear/Vercel run dense (13–14px body); that is a deliberate "pro tool" signal.
- Dark mode default for the editor surface (footage reads truer, matches every leading editor); avoid pure black (#000) and pure white text — use ~#0E0F11–#18181B backgrounds and ~92–95% lightness text, consistent with Refactoring UI's "very dark grey, not black."
- Common amateur mistakes (synthesized from the above): too many accent colors/gradients, grey text on colored buttons, inconsistent radii/spacing, bold everywhere instead of de-emphasis, low-contrast placeholder text failing 4.5:1, icon-only buttons with no tooltip/label, generic spinners for every wait, motion that is slow (>400ms) or bouncy in a productivity tool.
- Iconography: pick one icon set and stroke weight (Lucide, Phosphor, or Geist icons — Vercel publishes its icon set at vercel.com/geist/icons) and keep sizes at 16/20px aligned to the grid.

### Gaps
- Could not fetch Linear's posts directly to verify the "98 to 3 variables" claim, exact typeface usage, or Linear's 2025 "Liquid Glass"/design refresh details.
- No official full Geist color scale or type scale table retrieved; third-party values are unverified.
- No authoritative source found for Raycast or Stripe design-system specifics in this session.
- Apple HIG specifics (e.g. 44pt touch targets, SF type ramp) were not re-verified in this session.

## Video editor UI patterns (timeline, trim, waveform, filmstrip, playhead, zoom, shortcuts, reframing, export, undo) and how leading tools lay out editors

### Takeaway
The de-facto editor layout is: left tool/asset rail, center preview canvas, right (or contextual) properties panel, and a horizontal timeline below; Descript inverts this with a script-first editor where the timeline is secondary and hidden by default. Professional keyboard conventions (J/K/L shuttle, I/O marks) are long-established and should be adopted verbatim. Timeline filmstrips are expensive; waveforms are cheap and often more useful, so generate thumbnails off the main thread and prioritize playback.

### Cited Findings
**Layouts of leading tools**
- Descript's editor has a Script editor (text-based editing of transcript/audio/video), a Scene editor (visual layers/preview), a Timeline (timing, trimming, fine-tuning), and sidebar panels; the timeline is hidden by default when a project opens and its expanded view offers Blade, Slip, Hand and Range tools — [Descript Help: The editor interface](https://help.descript.com/hc/en-us/articles/37585546799757-The-editor-interface); [Descript Help: Timeline overview](https://help.descript.com/timeline/timeline-overview)
- Descript offers Timeline view and Storyboard view (grid of scenes, replacing the older Scene Rail); the View menu toggles script visibility and scene layout (Full-screen video, Stacked, Side-by-side — side-by-side disabled when window too narrow); panel borders are draggable and layout prefs saved per project — [Descript Help: View menu](https://help.descript.com/hc/en-us/articles/37508206076429-Manage-the-editor-layout-with-the-View-menu)
- User feedback on Descript requests that panel sizes, timeline height and zoom persist across sessions/tasks — [Descript feedback board](https://feedback.descript.com/feature-requests/p/persistent-workspace-state-remember-panel-sizes-and-timeline-height)
- Clipchamp: tools line the left side, viewer in the center, timeline below; trim by dragging clip handles left/right — [TechRadar Clipchamp review](https://www.techradar.com/reviews/clipchamp-review). Reviewers praise its readable multi-layer timeline and contextual controls near the selection — [Veed: Clipchamp vs CapCut](https://www.veed.io/learn/clipchamp-vs-capcut) (competitor-authored)
- CapCut's web editor reportedly shows tools "more openly" than desktop; CapCut Desktop has many panels/AI entry points (vendor-authored comparison) — [Filmora: Clipchamp vs CapCut](https://filmora.wondershare.com/video-editor-review/clipchamp-vs-capcut.html); [CapCut: Clipchamp review](https://www.capcut.com/resource/reviews-of-clipchamp)

**Keyboard conventions**
- J/K/L shuttle: L plays forward (repeat to speed up), K stops, J plays reverse; Shift+J/Shift+L slow shuttle — [Adobe: J-K-L dynamic trimming](https://helpx.adobe.com/sg/premiere/desktop/edit-projects/trim-clips/perform-j-k-l-dynamic-trimming-in-trim-mode.html); [No Film School](https://nofilmschool.com/2018/10/how-use-j-k-and-l-keys-premiere-pro-speed-your-workflow)
- I = Mark In, O = Mark Out, Shift+I/Shift+O go to In/Out, Opt+I/Opt+O (Mac) clear In/Out — [Adobe default keyboard shortcuts](https://helpx.adobe.com/au/premiere-pro/using/default-keyboard-shortcuts.chromeless.html)

**Timeline rendering and performance**
- Kapwing engineers found thumbnail generation more resource-intensive than waveform generation; waveforms help navigation in some clips, thumbnails in others; they moved to WebCodecs, usable in Web Workers, to draw thumbnails for many layers without blocking the main thread — [web.dev Kapwing case study](https://web.dev/case-studies/kapwing)
- An open-source browser editor (Timeline Studio) found playback/seeking competed with background thumbnail work and fixed it by prioritizing playback; it keeps React on UI/project state, not decoded frames — [DEV: local-first AI video editor with WebCodecs/WebGPU/WASM](https://dev.to/martindelophy/how-i-built-a-local-first-ai-video-editor-with-webcodecs-webgpu-and-wasm-4lkn); [HackerNoon: optimizing export pipelines](https://hackernoon.com/how-to-optimize-video-export-pipelines-in-browser-based-editors)
- Chrome docs position WebCodecs for apps needing full control of media processing such as video editors — [Chrome: Video processing with WebCodecs](https://developer.chrome.com/docs/web-platform/best-practices/webcodecs); ffmpeg.wasm reported as impractically slow for this — [WebAV post](https://hughfenghen.github.io/posts/2024/10/28/webav-video-editor-en)
- HEVC has significant browser-support gaps outside Apple platforms — [MDN WebCodecs API](https://developer.mozilla.org/Web/API/WebCodecs_API)

**Aspect ratio / reframing**
- Vertical-video safe zones: Shorts/Reels/TikTok overlay controls, captions, account info over the frame (not in the export); there is no single universal pixel box — one source cites a 900x1400 center area in 1080x1920, another 895x1194 for TikTok; platform-published safe zones are mostly for ads — [reap.video: short-form safe zones](https://reap.video/blog/short-form-video-safe-zones); [Kapwing TikTok safe zone](https://www.kapwing.com/video-editor/tiktok/safe-zone); [Tella: social safe zones](https://www.tella.com/docs/help/editing/social-safe-zones)
- Descript users have requested a safe-area overlay for social content, indicating it is a valued feature — [Descript feedback](https://feedback.descript.com/feature-requests/p/safe-area-when-creating-social-content)

### Inferences
- Recommended clipping-editor layout: top bar (project name, undo/redo, aspect ratio switcher, Export primary button); left rail (Clips list / Captions / Brand kit / Media); center preview with aspect-ratio frame + toggleable platform safe-zone overlay; right contextual properties panel; bottom timeline (filmstrip + waveform + caption track + playhead + zoom slider). Offer a transcript panel as an alternative primary editing surface (Descript model) since clipping is mostly about choosing spans of speech.
- Trim handles: wide hit area (>=24px per WCAG 2.5.8, even if the visible handle is thin), snap to word boundaries/playhead/markers, show live timecode tooltip while dragging, ripple-free by default for single-clip trims.
- Zoom: Cmd/Ctrl + scroll or +/- keys, "fit to clip" shortcut, preserve zoom per project (address the Descript complaint).
- Shortcuts to ship: Space play/pause, J/K/L, I/O, Left/Right frame step (Shift = 1s/10 frames), S or Cmd+B split, Delete/Backspace remove, Cmd+Z / Cmd+Shift+Z, ? to open a shortcut cheat sheet. Never hijack shortcuts while a text input has focus.
- Undo: keep an unlimited command-pattern history per project, show undo toast for destructive actions (delete clip) rather than confirm dialogs.
- Export dialog: presets by destination (TikTok/Reels/Shorts 9:16 1080x1920, YouTube 16:9, Square 1:1), resolution, caption burn-in toggle, filename; then hand off to a background render queue (see feedback section).
- Filmstrip: render low-res thumbnails in a Worker at sparse intervals and progressively densify on zoom; draw waveform first because it is cheaper.

### Gaps
- No primary, panel-by-panel documentation of CapCut web, Kapwing, Veed or Opus Clip editor layouts was retrieved; Mobbin was not reachable/searched. Layout descriptions for Clipchamp/CapCut rely on reviews (some competitor-authored).
- No sources found on standard render-queue UI patterns in these specific tools.

## AI-clipping UX: clip suggestions with virality scores, captions styling, transcript-based editing

### Takeaway
The market-standard pattern (Opus Clip) is a results grid of AI-generated clips, each card with a 0–99 virality score badge, sorted by score, with quick actions (schedule, download, edit). Scores are a vendor black box and reviewers find them inconsistent, so present them as guidance with explanations, and make transcript-based editing and caption correction the main post-generation workflow.

### Cited Findings
- Opus Clip Virality Score: 0–99 scale, shown next to each clip in results, clips sorted high-to-low by default; available on Starter/Pro, hidden on Free — [OpusClip Help: Virality Score](https://help.opus.pro/docs/article/virality-score)
- The score appears as a (green) badge on each clip's results card alongside calendar (schedule), download and scissors (edit) icons — [OpusClip blog: AI tools to predict virality](https://www.opus.pro/blog/best-ai-tools-to-predict-video-virality)
- OpusClip has a separate editor for trimming clips and correcting captions; users can switch between generated clips to compare scores — [Filmora OpusClip review](https://filmora.wondershare.com/video-editor-review/opusclip-ai.html); [AOL: AI clip editing](https://www.aol.com/ai-edit-videos-short-clips-120011417.html)
- Opus says scores derive from AI analysis of many viral videos but doesn't publish the formula; a third-party review reports scores can be inconsistent; no tool can guarantee virality — [opus.pro](https://opus.pro/home-page); [Filmora review](https://filmora.wondershare.com/video-editor-review/opusclip-ai.html)
- Descript's script-first model: editing the transcript text edits the underlying audio/video — [Descript Help: editor interface](https://help.descript.com/hc/en-us/articles/37585546799757-The-editor-interface)
- Captions must sit within platform safe zones; platform UI covers bottom/right areas — [reap.video safe zones](https://reap.video/blog/short-form-video-safe-zones)

### Inferences
- Clip card anatomy: 9:16 poster thumbnail with hover-scrub preview, duration, AI-generated title/hook line, score badge (number + color band + tooltip "why": e.g. hook strength, pacing, topic), and actions (Edit, Download, Schedule/Publish, Discard). Allow sort by score/time/duration and filter by length.
- Treat score as relative ranking within a source video, not an absolute prediction; avoid over-claiming in copy (reduces trust damage when a "95" flops).
- Caption styling: offer 6–10 curated presets (word-by-word highlight "karaoke", bold outlined, minimal) instead of a full typography panel; position default in the lower-middle safe area above platform UI; editable text inline on the transcript and on the canvas; brand kit (font, colors) applied globally.
- Transcript editing: word-level selection maps to timeline ranges; deleting words cuts the clip; filler-word/silence removal as one-click suggestions with preview.

### Gaps
- Could not access Opus Clip's help page directly to confirm sub-score breakdown (e.g. hook/flow/value/trend) — not verified.
- No primary sources found on Veed, Kapwing or Clipchamp caption-styling UIs in this session.

## Feedback states: loading, empty, error, long-running jobs, notifications

### Takeaway
Use NN/g's 0.1s / 1s / 10s response limits to pick feedback: nothing under ~1s, skeleton or spinner for 1–10s, and an explicit progress/percent or stage indicator with a way to leave/cancel beyond 10s. AI clipping and rendering are minutes-long jobs, so treat them as background jobs with stage-based progress and notifications, not blocking modals.

### Cited Findings
- Response time limits: 0.1s feels instantaneous (direct manipulation), 1s keeps flow of thought, 10s is the limit of attention; unchanged since 1993 — [NN/g: Response Times](https://www.nngroup.com/articles/website-response-times/); [NN/g video: 3 response time limits](https://www.nngroup.com/videos/3-response-time-limits-interaction-design/)
- For long operations use a percent-done indicator; for >10s provide a clearly signposted way to interrupt — [NN/g response time topic](https://www.nngroup.com/topic/response-time/); [Innovaccer design system](https://design.innovaccer.com/foundations/response-time)
- NN/g: under 1s no indicator needed; under 10s skeletons or spinners both work; over 10s needs an explicit duration estimate; skeletons are inappropriate when a process like upload/convert is running — [NN/g: Skeleton screens](https://nngroup.com/articles/skeleton-screens/)
- File conversions/uploads/imports should use progress bars or text stages; users associate video buffering with spinners rather than skeletons — [LogRocket: skeleton loading design](https://blog.logrocket.com/ux-design/skeleton-loading-screen-design)
- Doherty Threshold: aim for system feedback within 400ms to keep users engaged — [Laws of UX: Doherty Threshold](https://lawsofux.com/doherty-threshold/)
- SAP Fiori uses different bands (100ms fast, 1–3s slow, >3s very slow) — [SAP Fiori timing](https://www.sap.com/design-system/fiori-design-web/v1-154/foundations/interaction/timing) (conflicts in detail with NN/g's bands)

### Inferences
- Upload: real byte-progress bar + speed/ETA; let the user leave the page/start configuring options while uploading (resumable/chunked upload).
- AI processing: named stages (Uploading -> Transcribing -> Finding highlights -> Rendering previews) with per-stage progress and an ETA range; show clips progressively as they're ready; email/in-app/browser notification on completion so users can close the tab.
- Render queue: a persistent "Exports" drawer/tray listing jobs with status, progress, retry, download; toast on completion.
- Empty states: first-run project list should be a single strong CTA (paste YouTube link / upload) plus a sample project; errors should say what happened, why, and what to do next, with retry and preserved user input.

### Gaps
- NN/g empty-state and error-message articles were not retrieved in this session (well known but unverified here).
- No source found on notification best practices specific to long-running media jobs.

## Accessibility for media apps (captions, keyboard operation, focus management)

### Takeaway
Build the player and timeline on WAI-ARIA patterns (seek slider with human-readable aria-valuetext), make every action keyboard-operable, meet 24x24px targets and 3:1 control contrast, ensure focus is never hidden by sticky timelines/panels, and treat captions as both an accessibility requirement and a core product feature.

### Cited Findings
- WAI-ARIA APG Media Seek Slider: arrow keys move by one step; uses aria-valuetext to announce time as minutes and seconds rather than raw seconds; W3C warns to test sliders with AT on touch devices — [W3C APG: Media Seek Slider](https://www.w3.org/WAI/ARIA/apg/patterns/slider/examples/slider-seek/); [APG Slider pattern](https://www.w3.org/WAI/ARIA/apg/patterns/slider/)
- Custom media controls should be at least 24x24 CSS px (WCAG 2.5.8) and tested for 1.4.3 / 1.4.11 contrast; WCAG 2.2 expects captions and audio description or text alternative for prerecorded video — [Video.js accessibility](https://videojs.org/docs/framework/html/concepts/accessibility)
- WCAG 2.2 SC 2.4.11 Focus Not Obscured (Minimum) — focused items must not be fully hidden by author-created content — [W3C What's New in WCAG 2.2](https://w3.org/WAI/standards-guidelines/wcag/new-in-22/)
- WCAG 2.2 also includes 2.1.1 Keyboard, 1.2.2 Captions (Prerecorded), 2.2.2 Pause/Stop/Hide — [WCAG 2.2](https://www.w3.org/TR/WCAG22/)
- Motion >5s should be pausable; honor prefers-reduced-motion — [Primer: Motion and animation](https://primer.style/accessibility/design-guidance/motion-and-animation)

### Inferences
- Timeline accessibility: make clips focusable (roving tabindex), arrow keys move playhead/selection, Shift+arrows adjust trim, Enter opens properties; expose trim handles as sliders with aria-valuetext timecodes.
- Focus management: return focus to the triggering element after closing dialogs (export, share); trap focus in modals; visible 2px accent focus ring with 3:1 contrast against dark surfaces.
- Single-key shortcuts (J/K/L, I/O) should only fire when the editor region has focus or be remappable (WCAG 2.1.4 Character Key Shortcuts).
- Don't rely on color alone for virality score bands — always show the number.

### Gaps
- Did not retrieve the full text of WCAG 2.1.4 or 1.2.x success criteria in this session.

## Performance UX: perceived speed, optimistic UI, Core Web Vitals

### Takeaway
Core Web Vitals thresholds remain LCP <=2.5s, INP <=200ms, CLS <=0.1 at the 75th percentile; for an editor, INP and main-thread freedom matter most, so move decoding/thumbnailing into Workers via WebCodecs, prioritize playback over background work, and use optimistic UI for edits.

### Cited Findings
- INP good <=200ms, poor >500ms, measured at p75 of real-user data; no official threshold change found for 2026; a claim of "<150ms from Jan 2026" contradicts web.dev and is unreliable — [web.dev: Defining Core Web Vitals thresholds](https://web.dev/articles/defining-core-web-vitals-thresholds); conflicting [wsc.us.org technical update](https://wsc.us.org/article/3)
- Vercel guide on improving Core Web Vitals — [Vercel KB](https://vercel.com/kb/guide/how-to-improve-core-web-vitals)
- WebCodecs in Workers keeps thumbnail drawing off the main thread (Kapwing) — [web.dev Kapwing](https://web.dev/case-studies/kapwing)
- Prioritize playback/seek over background thumbnail generation; keep React out of the per-frame path — [DEV: WebCodecs editor](https://dev.to/martindelophy/how-i-built-a-local-first-ai-video-editor-with-webcodecs-webgpu-and-wasm-4lkn)
- Doherty threshold 400ms for feedback — [Laws of UX](https://lawsofux.com/doherty-threshold/)

### Inferences
- LCP/CLS mostly matter for marketing pages and dashboard; reserve thumbnail dimensions (aspect-ratio boxes) to keep CLS ~0.
- Optimistic UI: apply trims/caption edits locally immediately, persist in background with debounced autosave and a "Saved" indicator; reconcile on failure with an undo-able error toast.
- Use proxy/low-res preview streams for scrubbing; precompute waveform JSON and sprite-sheet thumbnails server-side during the AI clipping job so the editor opens instantly.

### Gaps
- No verified official details on the reported 2026 INP sampling change.
- No published benchmarks for browser thumbnail/waveform generation found.

## Mobile/responsive considerations for editors

### Takeaway
Evidence is thin; leading tools treat full timeline editing as a desktop activity (Descript disables side-by-side layout in narrow windows). For a clipping SaaS, mobile should prioritize reviewing AI clips, light caption fixes, approving and publishing, with 44px+ touch targets, rather than full multitrack editing.

### Cited Findings
- Descript disables side-by-side layout when the window is too narrow — [Descript Help: View menu](https://help.descript.com/hc/en-us/articles/37508206076429-Manage-the-editor-layout-with-the-View-menu)
- WCAG AAA target size 44x44px; AA minimum 24x24px — [W3C What's New in WCAG 2.2](https://w3.org/WAI/standards-guidelines/wcag/new-in-22/)
- Fitts's Law: acquisition time depends on target size and distance — larger/closer targets are faster — [Laws of UX](https://lawsofux.com/index.md)
- W3C warns slider widgets need testing on touch-primary devices — [W3C APG seek slider](https://www.w3.org/WAI/ARIA/apg/patterns/slider/examples/slider-seek/)

### Inferences
- Breakpoints: >=1280px full editor; 768–1279 collapse left rail to icons and properties into a drawer; <768 "review mode" — vertical clip feed (mirrors the final 9:16 format), swipe to approve/discard, bottom sheet for caption edits, trim via large handles on a single-track strip.
- Ensure hover-only affordances (hover-scrub previews, tooltips) have tap equivalents.

### Gaps
- No primary sources retrieved on CapCut/Opus mobile app or mobile-web editor patterns.

## Authoritative guideline sources

### Takeaway
Core references to bookmark: W3C WCAG 2.2 + ARIA APG (accessibility), NN/g (response time, loading indicators, heuristics), Material 3 (tonal color/elevation roles), Laws of UX (Fitts, Hick, Doherty), Refactoring UI (tactical visual hierarchy), and Linear/Vercel Geist as visual benchmarks.

### Cited Findings
- WCAG 2.2 — [W3C](https://www.w3.org/TR/WCAG22/); What's new — [W3C](https://w3.org/WAI/standards-guidelines/wcag/new-in-22/)
- WAI-ARIA Authoring Practices — [W3C APG](https://www.w3.org/WAI/ARIA/apg/patterns/slider/)
- NN/g response times and skeleton screens — [NN/g](https://www.nngroup.com/articles/website-response-times/); [NN/g](https://nngroup.com/articles/skeleton-screens/)
- Material 3 tone-based surfaces — [Material blog](https://material.io/blog/tone-based-surface-color-m3)
- Laws of UX (Hick's Law: decision time grows with number/complexity of choices; Fitts; Doherty) — [lawsofux.com](https://lawsofux.com/index.md)
- Refactoring UI (Wathan & Schoger) — [summary](https://rjseymour66.github.io/webdev/refactoring-ui/)
- Vercel Geist — [vercel.com/geist](https://vercel.com/geist); Linear redesign — [Linear blog](https://linear.app/now/how-we-redesigned-the-linear-ui)
- Primer motion accessibility — [Primer](https://primer.style/accessibility/design-guidance/motion-and-animation)

### Inferences
- Hick's Law argues for a minimal default editor (few visible tools, progressive disclosure) — aligned with Descript hiding the timeline by default.

### Gaps
- Apple HIG and NN/g's 10 usability heuristics not re-fetched this session; Mobbin screenshots not accessed.
