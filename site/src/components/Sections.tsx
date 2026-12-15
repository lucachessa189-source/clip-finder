import { FEATURES, STEPS, FAQ } from '../content';
import { FOUNDING, SITE } from '../config';

const status = (title: string) => FEATURES.find((f) => f.title === title)?.status ?? 'live';
const Status = ({ s }: { s: string }) => (
  <span className={`status ${s}`}>{s === 'live' ? 'Working today' : 'Building now'}</span>
);

export function Problem() {
  return (
    <section className="section">
      <div className="container">
        <div className="problem reveal">
          <h2>Clipping pays per view. So it is a volume game.</h2>
          <p className="lead">
            Campaigns pay around a dollar per 1,000 views, so earnings come from posting many clips across many
            campaigns, every week. Most clip tools are built for creators cutting a few clips of their own videos,
            not for clippers shipping dozens a day and keeping track of what each campaign pays.
          </p>
        </div>
        <div className="numbers reveal">
          <div><strong>≈ $1</strong><span>per 1,000 views on a typical clipping campaign</span></div>
          <div><strong>1 click</strong><span>renders a whole batch of marked clips</span></div>
          <div><strong>4 formats</strong><span>9:16 crop, 9:16 blur fill, 1:1 and original</span></div>
          <div><strong>0</strong><span>watermarks on exported clips</span></div>
        </div>
      </div>
    </section>
  );
}

// React does not write `muted` into static HTML, and only muted video autoplays.
const loops = [0, 1, 2]
  .map((n) => `<div class="phone"><video src="hero/loop-${n}.mp4" poster="hero/loop-${n}.jpg" autoplay muted loop playsinline preload="none" aria-hidden="true"></video></div>`)
  .join('');

export function TryIt() {
  return (
    <section className="section tint" id="try">
      <div className="container">
        <div className="section-head reveal">
          <h2>Try the clipper right here</h2>
          <p className="lead">
            This is the working app with sample data. Open the episode, press B a few times to mark clips, then
            render them and tag them to a campaign. Nothing you do here is saved.
          </p>
        </div>
        <div className="app-embed reveal">
          <div className="window-bar" aria-hidden="true">
            <i /><i /><i />
            <span className="mono">app.gen-studio.app · demo</span>
          </div>
          <iframe src={SITE.demoUrl} title="Gen Studio app demo" loading="lazy" allow="autoplay; fullscreen" />
        </div>
        <p className="small muted embed-note">
          Small screen? <a href={SITE.demoUrl} className="text-link" target="_blank" rel="noopener">Open the app full screen</a>.
        </p>
      </div>
    </section>
  );
}

export function Features() {
  return (
    <section className="section" id="features">
      <div className="container">
        <div className="section-head reveal">
          <h2>Built for clipping at volume</h2>
          <p className="lead">Everything below is the real app, not a mock-up. You can use it yourself in the section above.</p>
        </div>

        <div className="show">
          <div className="show-row reveal">
            <div className="show-text">
              <Status s={status('Bulk clipping')} />
              <h3>Mark a dozen clips, render them in one go</h3>
              <p>
                Drop in a campaign’s source videos, press B to add each moment to the batch, and render the lot in one
                click. Renders run in the background while you keep cutting.
              </p>
              <ul className="ticks">
                <li>Upload several long videos at once, resumable if your connection drops</li>
                <li>Set a clip length (15, 30, 60s or your own) and split a whole video in one click</li>
                <li>Zoomable timeline with drag handles, I and O, and frame steps</li>
                <li>The same range is never queued twice</li>
              </ul>
            </div>
            <div className="shot">
              <img src="hero/app-editor.webp" width={1600} height={1000} alt="The editor timeline with three clips marked in green" loading="lazy"
                style={{ transform: 'scale(1.75)', transformOrigin: '30% 96%' }} />
            </div>
          </div>

          <div className="show-row flip reveal">
            <div className="show-text">
              <Status s={status('9:16 reframing that keeps the action')} />
              <h3>9:16 that keeps the speaker in frame</h3>
              <p>
                Crop to vertical and drag the frame to whoever is talking, or fit the whole shot over a blurred
                background. Square for feed posts, or keep the original.
              </p>
              <ul className="ticks">
                <li>Live crop preview right on the player</li>
                <li>1080p exports with no watermark</li>
              </ul>
            </div>
            <div className="shot loops-shot">
              <div className="phones static" dangerouslySetInnerHTML={{ __html: loops }} />
            </div>
          </div>

          <div className="show-row reveal">
            <div className="show-text">
              <Status s={status('Campaign tracker')} />
              <h3>See what every campaign actually paid</h3>
              <p>
                Tag each clip to the campaign it is for, log where it was posted, and watch views, earnings and
                views × CPM add up per campaign.
              </p>
              <ul className="ticks">
                <li>Rate per 1,000 views, platform and brief link on each campaign</li>
                <li>Link TikTok and Instagram, pick the accounts, and clips post themselves once rendered</li>
                <li>Or download the MP4, scan a QR to get it on your phone, and post it yourself</li>
                <li>Log each post with its platform, account, views and earnings</li>
              </ul>
            </div>
            <div className="shot">
              <img src="hero/app-campaign.webp" width={1600} height={1000} alt="A campaign page showing 4 clips, 269.2K views and $354.45 earned" loading="lazy" />
            </div>
          </div>

          <div className="show-row flip reveal">
            <div className="show-text">
              <Status s={status('Agency workspaces')} />
              <h3>One workspace for the whole agency</h3>
              <p>
                Invite your clippers by email and share source videos, clips and campaigns. Admins manage the team;
                members just clip.
              </p>
              <ul className="ticks">
                <li>Owner, admin and member roles</li>
                <li>Switch between your own and your agency’s workspace</li>
              </ul>
            </div>
            <div className="shot">
              <img src="hero/app-team.webp" width={1600} height={1000} alt="The team page with members, roles and a pending invite" loading="lazy"
                style={{ transform: 'scale(1.5)', transformOrigin: '2% 3%' }} />
            </div>
          </div>
        </div>

        <ul className="more reveal">
          {FEATURES.filter((f) => f.title === 'Frame-accurate trimming' || f.status !== 'live').map((f) => (
            <li key={f.title}>
              <Status s={f.status} />
              <h3>{f.title}</h3>
              <p>{f.body}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

// Where each step sits on the timeline (percent of its width), and its timecode.
const STEP_SPANS = [[2, 30], [36, 64], [70, 98]];
const STEP_CODES = ['00:00 · Import', '00:30 · Cut', '01:00 · Post'];

export function HowItWorks() {
  return (
    <section className="section tint" id="how">
      <div className="container">
        <div className="section-head reveal">
          <h2>From campaign brief to posted clips</h2>
          <p className="lead">Three steps, one tab. No exporting to another editor and back.</p>
        </div>
        <div className="how-track reveal" aria-hidden="true">
          {STEP_SPANS.map(([a, b]) => <span key={a} style={{ left: `${a}%`, width: `${b - a}%` }} />)}
          <b />
        </div>
        <ol className="how reveal">
          {STEPS.map((s, i) => (
            <li key={s.title}>
              <span className="mono">{STEP_CODES[i]}</span>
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
    <section className="section" id="pricing">
      <div className="container pricing reveal">
        <div>
          <h2>Founding member pricing</h2>
          <p className="lead">
            The first {FOUNDING.spots} members lock in this price for as long as they stay subscribed. Nothing is
            charged when you join the waitlist; we will email you before founding billing opens.
          </p>
        </div>
        <div className="price-card">
          <p className="mono"><span className="rec" aria-hidden="true" /> Founding member · {FOUNDING.spots} spots</p>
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
      <div className="container faq-wrap reveal">
        <h2>Questions</h2>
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
