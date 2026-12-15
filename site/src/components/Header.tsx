import { SITE } from '../config';

export default function Header() {
  return (
    <header className="site-header">
      <div className="container header-inner">
        <a href="/" className="brand" aria-label={`${SITE.name} home`}>
          <span className="brand-mark" aria-hidden="true" />
          {SITE.name}
        </a>
        <nav aria-label="Main">
          <a href="/#try">Try the app</a>
          <a href="/#features">Features</a>
          <a href="/#how">How it works</a>
          <a href="/#pricing">Pricing</a>
          <a href="/#faq">FAQ</a>
        </nav>
        <a href="/#waitlist" className="btn btn-ink btn-sm">Join the waitlist</a>
      </div>
    </header>
  );
}
