export default function Hero() {
  return (
    <section className="hero">
      <div className="container hero-inner">
        <div className="hero-copy">
          <span className="eyebrow">Private beta · Founding spots open</span>
          <h1>
            Clip more campaigns.<br />
            <span className="accent-text">Know what every clip earns.</span>
          </h1>
          <p className="lead">
            Gen Studio turns long campaign videos into vertical clips in bulk, then tracks views and earnings per
            campaign. Built for clippers and clipping agencies.
          </p>
          <div className="hero-actions">
            <a href="#waitlist" className="btn btn-primary">Join the waitlist</a>
            <a href="#how" className="btn btn-ghost">See how it works</a>
          </div>
          <p className="muted small">Free to join. No card needed.</p>
        </div>
        <Demo />
      </div>
    </section>
  );
}

/** A looping illustration: one long timeline, highlighted moments, vertical clips coming out. */
function Demo() {
  return (
    <div className="demo" role="img" aria-label="A long video timeline with three highlighted moments, each becoming a vertical clip">
      <div className="demo-clips">
        {[0, 1, 2].map((i) => (
          <div key={i} className={`demo-phone demo-phone-${i}`}>
            <div className="demo-screen">
              <span className="demo-play" />
            </div>
            <div className="demo-meta">
              <span className="demo-bar" />
              <span className="demo-bar short" />
            </div>
          </div>
        ))}
      </div>
      <div className="demo-timeline">
        <div className="demo-track">
          <span className="demo-pick pick-0" />
          <span className="demo-pick pick-1" />
          <span className="demo-pick pick-2" />
          <span className="demo-playhead" />
        </div>
        <div className="demo-labels small muted">
          <span>0:00</span><span>Campaign source · 1:42:10</span><span>1:42:10</span>
        </div>
      </div>
    </div>
  );
}
