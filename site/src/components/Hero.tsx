/**
 * Hero: the headline, then the real Gen Studio editor with three vertical clips it made playing
 * on top of it. The clips are 6-second muted loops cut from the demo's sample episode.
 */
const LOOPS = [
  { n: 0, tag: '9:16 · 0:41' },
  { n: 1, tag: '9:16 · 0:22' },
  { n: 2, tag: '9:16 · 1:00' },
];

// React does not write the `muted` attribute into static HTML, and browsers only autoplay video
// that is muted from the start, so the <video> tags are written as plain HTML.
const phone = (l: (typeof LOOPS)[number]) =>
  `<video src="hero/loop-${l.n}.mp4" poster="hero/loop-${l.n}.jpg" autoplay muted loop playsinline preload="metadata" aria-hidden="true"></video>` +
  `<span class="phone-tag">${l.tag}</span>`;

export default function Hero() {
  return (
    <section className="hero">
      <div className="container">
        <div className="hero-copy">
          <div>
            <p className="eyebrow mono"><span className="rec" aria-hidden="true" /> Private beta · for clippers and agencies</p>
            <h1>Clip more campaigns. Know what every clip earns.</h1>
          </div>
          <div className="hero-side">
            <p className="lead">
              Gen Studio turns long campaign videos into vertical clips in bulk, then tracks the views and payouts of
              every campaign you clip for.
            </p>
            <div className="hero-actions">
              <a href="#waitlist" className="btn btn-ink">Join the waitlist</a>
              <a href="#try" className="text-link">Try the app</a>
            </div>
            <p className="small muted">Free to join. No card needed.</p>
          </div>
        </div>

        <figure className="stage" aria-label="The Gen Studio editor with clips marked on the timeline, and the vertical clips it made">
          <div className="window">
            <div className="window-bar" aria-hidden="true">
              <i /><i /><i />
              <span className="mono">app.gen-studio.app</span>
            </div>
            <img src="hero/app-editor.webp" width={1600} height={1000} alt="" fetchPriority="high" />
          </div>
          <div className="phones">
            {LOOPS.map((l) => (
              <div key={l.n} className="phone" dangerouslySetInnerHTML={{ __html: phone(l) }} />
            ))}
          </div>
          <p className="timecode mono" aria-hidden="true">
            <span className="rec" /> 3 clips queued · rendering in the background
          </p>
        </figure>
      </div>
    </section>
  );
}
