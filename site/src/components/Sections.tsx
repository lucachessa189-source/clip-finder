import { FEATURES, STEPS, FAQ } from '../content';
import { FOUNDING } from '../config';

export function Problem() {
  return (
    <section className="section">
      <div className="container problem">
        <h2>Clipping pays per view, so it is a volume game.</h2>
        <div className="problem-body">
          <p className="lead">
            Campaigns pay around a dollar per 1,000 views. Earnings come from posting many clips across many
            campaigns, every week. Most clip tools are built for creators cutting a few clips of their own videos,
            not for clippers shipping dozens a day and keeping track of what each campaign pays.
          </p>
          <div className="rate" aria-label="Typical rate: about one dollar per 1,000 views">
            <strong>≈ $1</strong>
            <span>per 1,000 views on a typical clipping campaign</span>
          </div>
        </div>
      </div>
    </section>
  );
}

export function Features() {
  return (
    <section className="section" id="features">
      <div className="container">
        <h2 className="section-title">What is in the studio</h2>
        <ul className="features">
          {FEATURES.map((f) => (
            <li key={f.title}>
              <h3>{f.title}</h3>
              <p>{f.body}</p>
              <span className={`status ${f.status}`}>{f.status === 'live' ? 'Working today' : 'Building now'}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

// Where each step sits on the illustrated timeline (percent of its width).
const STEP_SPANS = [[0, 30], [34, 66], [70, 100]];

export function HowItWorks() {
  return (
    <section className="section ink" id="how">
      <div className="container">
        <h2 className="section-title">From campaign brief to posted clips</h2>
        <div className="how-track" aria-hidden="true">
          {STEP_SPANS.map(([a, b]) => <span key={a} style={{ left: `${a}%`, width: `${b - a}%` }} />)}
        </div>
        <ol className="how">
          {STEPS.map((s) => (
            <li key={s.title}>
              <h3>{s.title}</h3>
              <p>{s.body}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

export function Pricing() {
  return (
    <section className="section green" id="pricing">
      <div className="container pricing">
        <div>
          <h2>Founding member pricing</h2>
          <p className="lead">
            The first {FOUNDING.spots} members lock in this price for as long as they stay subscribed. Nothing is
            charged when you join the waitlist; we will email you before founding billing opens.
          </p>
        </div>
        <div className="price-card">
          <p className="price"><strong>${FOUNDING.price}</strong> a month</p>
          <p className="small">${FOUNDING.laterPrice} a month after launch</p>
          <ul className="checks">
            <li>{FOUNDING.clipsPerMonth} exported clips a month</li>
            <li>Credits never expire</li>
            <li>Bulk clipping, campaign tracker and team workspaces</li>
            <li>No watermark, 1080p exports</li>
            <li>A direct line to the founder to shape the roadmap</li>
            <li>Cancel in one click</li>
          </ul>
          <a href="#waitlist" className="btn btn-ink wide">Reserve a founding spot</a>
        </div>
      </div>
    </section>
  );
}

export function Faq() {
  return (
    <section className="section" id="faq">
      <div className="container faq-wrap">
        <h2 className="section-title">Questions</h2>
        <div className="faq">
          {FAQ.map((item) => (
            <details key={item.q}>
              <summary>{item.q}</summary>
              <p>{item.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
