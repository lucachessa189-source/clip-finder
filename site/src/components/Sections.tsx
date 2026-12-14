import { FEATURES, STEPS, FAQ } from '../content';
import { FOUNDING } from '../config';

export function Problem() {
  return (
    <section className="section">
      <div className="container narrow center">
        <h2>Clipping pays per view. That makes it a volume game.</h2>
        <p className="lead">
          Clipping campaigns pay around a dollar per 1,000 views, so earnings come from posting many clips across
          many campaigns. Most tools are built for creators making a few clips of their own videos, not for clippers
          shipping dozens a day and tracking what each campaign pays.
        </p>
      </div>
    </section>
  );
}

export function Features() {
  return (
    <section className="section" id="features">
      <div className="container">
        <div className="section-head">
          <h2>Everything a clipping workflow needs, in one place</h2>
          <p className="muted">Some of it works today. The rest is being built with our first users.</p>
        </div>
        <div className="feature-grid">
          {FEATURES.map((f) => (
            <article key={f.title} className="feature">
              <span className={`status ${f.status}`}>{f.status === 'live' ? 'Working today' : 'Building now'}</span>
              <h3>{f.title}</h3>
              <p className="muted">{f.body}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

export function HowItWorks() {
  return (
    <section className="section" id="how">
      <div className="container">
        <div className="section-head">
          <h2>From campaign brief to posted clips in three steps</h2>
        </div>
        <ol className="steps">
          {STEPS.map((s, i) => (
            <li key={s.title} className="step">
              <span className="step-num" aria-hidden="true">{i + 1}</span>
              <h3>{s.title}</h3>
              <p className="muted">{s.body}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

export function Pricing() {
  return (
    <section className="section" id="pricing">
      <div className="container">
        <div className="section-head center-head">
          <h2>Founding member pricing</h2>
          <p className="muted">The first {FOUNDING.spots} members lock in this price for as long as they stay subscribed.</p>
        </div>
        <div className="price-card">
          <div className="price-tag">
            <span className="price">${FOUNDING.price}</span>
            <span className="muted">/ month</span>
            <span className="was muted">${FOUNDING.laterPrice} after launch</span>
          </div>
          <ul className="checks">
            <li>{FOUNDING.clipsPerMonth} exported clips a month</li>
            <li>Credits never expire</li>
            <li>Bulk clipping and the campaign tracker as they ship</li>
            <li>No watermark, 1080p exports</li>
            <li>Direct line to the founder to shape the roadmap</li>
            <li>Cancel in one click</li>
          </ul>
          <a href="#waitlist" className="btn btn-primary wide">Reserve a founding spot</a>
          <p className="muted small center">Nothing is charged when you join. We will email you before founding billing opens.</p>
        </div>
      </div>
    </section>
  );
}

export function Faq() {
  return (
    <section className="section" id="faq">
      <div className="container narrow">
        <div className="section-head">
          <h2>Questions</h2>
        </div>
        <div className="faq">
          {FAQ.map((item) => (
            <details key={item.q}>
              <summary>{item.q}</summary>
              <p className="muted">{item.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
