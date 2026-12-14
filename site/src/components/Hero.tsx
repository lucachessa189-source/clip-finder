export default function Hero() {
  return (
    <section className="hero">
      <div className="container hero-inner">
        <div className="hero-copy">
          <h1>Clip more campaigns. Know what every clip earns.</h1>
          <p className="lead">
            Gen Studio turns long campaign videos into vertical clips in bulk, then tracks the views and payouts of
            every campaign you clip for. Built for clippers and clipping agencies.
          </p>
          <div className="hero-actions">
            <a href="#waitlist" className="btn btn-ink">Join the waitlist</a>
            <a href="#how" className="text-link">See how it works</a>
          </div>
          <p className="small">Private beta. Free to join, no card needed.</p>
        </div>
        <Editor />
      </div>
    </section>
  );
}

/**
 * The hero picture: one long podcast episode on a timeline, three moments marked, and the
 * three vertical clips that come out of it (real stills from the demo's sample episode).
 */
function Editor() {
  const clips = [
    { src: 'hero/clip-1.jpg', label: '0:41 · 9:16 crop' },
    { src: 'hero/clip-2.jpg', label: '0:22 · 9:16 crop' },
    { src: 'hero/clip-3.jpg', label: '1:00 · blur fill' },
  ];
  return (
    <figure className="editor" aria-label="A podcast episode on a timeline with three moments marked, and the three vertical clips made from them">
      <div className="editor-frame">
        <img src="hero/source.jpg" alt="" width="960" height="540" />
        <div className="editor-track">
          <span className="mark m0" />
          <span className="mark m1" />
          <span className="mark m2" />
          <span className="playhead" />
        </div>
        <div className="editor-labels">
          <span>Podcast X, episode 118</span>
          <span>1:42:10</span>
        </div>
      </div>
      <div className="editor-clips">
        {clips.map((c, i) => (
          <div key={c.src} className={`clip c${i}`}>
            <img src={c.src} alt="" width="360" height="640" loading="eager" />
            <span>{c.label}</span>
          </div>
        ))}
      </div>
    </figure>
  );
}
