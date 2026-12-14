import { SITE } from '../config';

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="container footer-inner">
        <div>
          <a href="/" className="brand">
            <span className="brand-mark" aria-hidden="true" />
            {SITE.name}
          </a>
          <p className="muted small">{SITE.tagline}.</p>
        </div>
        <nav aria-label="Legal" className="footer-links">
          <a href="/terms">Terms and Conditions</a>
          <a href="/refund-policy">Refund policy</a>
          <a href="/privacy">Privacy policy</a>
          <a href={`mailto:${SITE.contactEmail}`}>Contact</a>
        </nav>
      </div>
      <div className="container muted small footer-bottom">
        © {new Date().getFullYear()} {SITE.legalEntity}. Gen Studio is independent and not affiliated with
        Whop, Content Rewards, TikTok, YouTube or Instagram.
      </div>
    </footer>
  );
}
