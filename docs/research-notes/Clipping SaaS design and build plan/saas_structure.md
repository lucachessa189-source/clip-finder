# SaaS Structure for a Creator-Tool (Video Clipping) Web Product — Marketing Site, App IA, Business Plumbing (as of Dec 2026)

Research method note: Direct page fetches (stripe.com, paddle.com, polar.sh, lemonsqueezy.com) were blocked by this session's network allowlist, so all findings come from web search result summaries of the cited pages. Figures should be re-checked on the vendors' live pricing pages before launch. Fees are USD, as reported in search results seen on 2026-12-14.

## Marketing site: pages, landing-page section order, conversion practices

### Takeaway
Practitioner guidance agrees on this landing page order: hero with a clear value proposition, then a logo/social-proof strip, features, a product preview or "how it works" section, testimonials, pricing, FAQ, final CTA and footer. Social proof should sit both near the top and next to CTAs, and placement is worth A/B testing. The sources are vendor and practitioner guides, not controlled research.

### Cited Findings
- Widely shared SaaS landing template order: Navbar, Hero, Logo Cloud, Feature Section, Feature Highlight, Product Preview, How It Works, Testimonials, Pricing, FAQ, CTA, Footer — [DEV: perfect SaaS landing page structure](https://dev.to/vuleolabs/the-perfect-saas-landing-page-structure-that-converts-users-2g2o)
- "Three-second" rule: if the hero can't communicate relevance in about 3 seconds, visitors bounce. The value proposition belongs between headline and subheadline — [Toptal SaaS landing page best practices](https://www.toptal.com/designers/landing-page/saas-landing-page-best-practices); [Leadfeeder](https://www.leadfeeder.com/blog/saas-landing-pages-that-convert/)
- Customer-logo row commonly sits right under the hero. "Proximal" social proof next to the CTA reduces last-minute hesitation. Social-proof position (above fold / below hero / bottom) is a recommended A/B test — [Userpilot SaaS landing pages](https://userpilot.com/blog/saas-landing-pages/); [DEV: 5 elements to A/B test](https://dev.to/lemora_cloud/5-landing-page-elements-saas-founders-should-always-ab-test-4e8)
- Clear tiered pricing tables and an FAQ section act as objection handlers — [Lovable SaaS website best practices](https://lovable.dev/guides/saas-website-best-practices)
- Benchmark (Unbounce data cited by Lovable): median SaaS landing page conversion is 3.8% vs a 6.6% all-industry median — [Lovable guide](https://lovable.dev/guides/saas-website-best-practices)
- A DEV post claims 12–20% lift from social-proof placement but cites no source, so do not rely on it — [DEV: 10 sections](https://dev.to/vuleolabs/-10-sections-every-saas-landing-page-needs-34e5)
- Creator-tool example: OpusClip's public pricing page shows Free / Starter / Pro / Business tiers with a credit-based comparison, the norm for this category — [opus.pro/pricing](https://opus.pro/pricing?via=606ed5)

### Inferences
- Recommended page inventory for a clipping app (checklist):
  - **Home/landing:** hero with a looping demo video of long video becoming vertical clips, plus a "Start free" CTA (Google sign-in).
  - Logo/creator strip or usage stats.
  - "How it works" in 3 steps: upload, trim/reframe, export 9:16.
  - Feature blocks.
  - Testimonials.
  - Pricing teaser.
  - FAQ.
  - Final CTA.
  - Other pages: Features, Use cases (podcasters, streamers, educators, agencies), Pricing (full table plus FAQ about credits and watermark), Blog (SEO), Changelog (trust/activity signal), Help/Docs, About, Contact, and Legal (Terms, Privacy, Cookies, DMCA/Copyright, Acceptable Use, Refund policy).
- In a creator tool the demo is the product. An autoplaying muted before/after clip in the hero likely matters more than static screenshots.
- With React + Vite (SPA), marketing pages need pre-rendering or SSG for SEO, for example a separate Astro or Next site, or vite-plugin-ssr/prerender. This is an inference, not sourced here.

### Gaps
- No Baymard or NN/g primary study on SaaS landing-page section order was retrievable. The ordering is practitioner consensus.
- No verified quantitative lift data for specific section orders.

## App information architecture & navigation for a creator SaaS

### Takeaway
I found no authoritative sourced IA standard for this. The recommendation below is inferred from category conventions such as OpusClip's credit/project model and general SaaS patterns.

### Cited Findings
- OpusClip organizes the product around uploaded long videos ("projects") that generate clips. On the free plan, clips can't be exported after 3 days, which implies project/clip storage with retention policies tied to plan — [Castmagic OpusClip pricing 2026](https://www.castmagic.io/blog/opus-clip-pricing); [OpusClip help: plans and credits](https://help.opus.pro/docs/article/plans-and-credits)

### Inferences
- Suggested IA. Use a left sidebar on desktop and a collapsible drawer on mobile:
  - **Home/Dashboard:** recent projects, credits/minutes remaining, big "Upload video" CTA.
  - **Projects (Library):** grid of source videos with status (uploading / processing / ready). Each opens a project page that lists its clips.
  - **Editor:** full-screen route with timeline trim, 9:16 reframe, captions, and an export button. Hide the global navigation here for focus.
  - **Exports/Downloads:** render queue with status and download links, plus an expiry notice for free tier.
  - **Settings:** profile, connected accounts, notifications.
  - **Billing:** plan, usage meter, invoices, a "Manage subscription" link to the provider portal.
  - **Team/Workspaces:** defer to v2. Model a `workspace_id` on rows from day 1 so adding teams later doesn't need a migration.
- Put a persistent usage/credits indicator and an "Upgrade" button in the top bar. This is the main monetization surface in credit-based tools.

### Gaps
- No primary-source teardown of competitor app navigation (Descript, CapCut web, OpusClip) was retrieved.

## Onboarding: signup friction, first-run, time-to-value, empty states, activation

### Takeaway
Use one-click Google OAuth plus an email magic link, and no credit card. Drop users straight into an upload or sample-project flow. Design empty states that explain and point to the next action. Define activation as "first clip exported".

### Cited Findings
- Per NN/g (as quoted by secondary sources), empty states should communicate system status, teach features, and give a direct path to the next task. A blank area leaves users unsure whether the page is loading, broken or empty. Empty states are common during onboarding of apps that users haven't configured yet — [NN/g: Empty State Interface Design](https://nngroup.com/articles/empty-state-interface-design); [UI/UX Jobs Board glossary](https://uiuxjobsboard.com/terms/ui-design/empty-state)
- Other guidance: every empty state should say why it's empty and what to do next — [Mintlify UX writing: empty states](https://mintlify.com/content-designer/ux-writing-skill/guides/empty-states). You can fill empty states with onboarding hints or demo data — [Userpilot](https://userpilot.com/blog/freemium-saas/)
- CrazyEgg claims most free-to-paid decisions happen within 72 hours. This is a vendor claim and unverified — [CrazyEgg free-to-paid](https://www.crazyegg.com/blog/free-to-paid-conversion-rate/)
- Freemium produces roughly 2x signups per 1,000 visitors vs free trial (90 vs 45), per Kyle Poyar's 2026 funnel data as summarized by search results — [ChartMogul Conversion Report](https://chartmogul.com/reports/saas-conversion-report/) (secondary summary; Poyar's report not fetched directly)
- Supabase supports Google OAuth via PKCE flow. The Supabase callback URL must be registered in the Google Cloud OAuth app. Many "auth fails after clicking email link" issues are PKCE-related — [MakerKit: Configure Supabase Auth for production](https://makerkit.dev/docs/next-supabase-turbo/going-to-production/authentication)

### Inferences
- First-run flow for the clipping app:
  1. Sign in with Google.
  2. Ask 1 optional question (creator type), used for analytics segmentation.
  3. Show an empty Projects page with a drop zone and a "Try a sample video" button. The sample project is pre-processed so the editor opens instantly.
  4. Show an editor coachmark on trim and export.
  5. On the first export, celebrate and show a soft upsell about the watermark.
- Suggested activation metric: % of signups who export ≥1 clip within 24h (or 7 days). Leading indicators to track: upload started, upload completed, editor opened, export started, export completed.
- Video upload time is the main threat to time-to-value. Use resumable uploads (tus, which Supabase Storage supports; verify) and let users start editing on a proxy or low-res version while the full file processes.

### Gaps
- No B2C creator-tool-specific activation or time-to-value benchmarks were found.
- Sample-project impact on activation: no sourced data.

## Pricing & billing: model, credits/minutes, watermark, providers and fees, Supabase integration

### Takeaway
The category norm is freemium with monthly credits (1 credit ≈ 1 minute of uploaded source video) and a watermark on free exports. OpusClip, for example, is $0 / $15 / $29 per month. For billing, the choice is between Stripe (cheapest, but you handle global tax yourself unless you add Stripe Tax or Managed Payments) and a merchant of record (Paddle, Polar, Lemon Squeezy at roughly 4–5% + 40–50¢), which takes on VAT and sales tax. The Stripe + Supabase integration is the best-trodden path: Edge Function webhooks or the Stripe Sync Engine.

### Cited Findings
**Category pricing (OpusClip as reference, 2026)**
- Free: $0, 60 credits/month, no card required, watermark, up to 1080p, no editing, clips not exportable after 3 days. Starter: $15/mo, 150 credits, no watermark. Pro: $29/mo (or $174/yr = $14.50/mo), 300 credits. Business: custom. 1 credit = 1 minute of uploaded source video — [Castmagic OpusClip pricing 2026](https://www.castmagic.io/blog/opus-clip-pricing); [eesel OpusClip pricing](https://eesel.ai/blog/opusclip-pricing); [opus.pro/pricing](https://opus.pro/pricing?via=606ed5)
- Credit expiry is inconsistently reported. One source says monthly-plan credits expire after 60 days and annual-plan credits last 12 months; another says Pro credits roll over for 2 months — [Castmagic](https://www.castmagic.io/blog/opus-clip-pricing); contradicted/varied by [Quso OpusClip pricing](https://quso.ai/blog/opus-clip-pricing)

**Freemium vs trial benchmarks**
- ChartMogul: median free-to-paid conversion is about 8% overall. For freemium self-serve, 3–5% is "good" and 8–12% "great". Trials requiring a credit card convert at about 30%, more than 5x opt-in trials. The trial-vs-freemium conversion difference is "wiped out" once you account for signup rates — [ChartMogul Conversion Report](https://chartmogul.com/reports/saas-conversion-report/)
- CrazyEgg/FirstPageSage gives different ranges (freemium 8–12% good, 15–25% great) and an opt-out vs opt-in trial gap of 48.8% vs 18.2%. These conflict with ChartMogul's freemium ranges — [CrazyEgg](https://www.crazyegg.com/blog/free-to-paid-conversion-rate/)
- The main freemium risk is support and infra cost from non-payers, which is relevant for compute-heavy video — [Userpilot freemium SaaS](https://userpilot.com/blog/freemium-saas/)

**Billing providers and fees (as reported Dec 2026)**
- **Stripe Billing:** pay-as-you-go 0.7% of Billing volume (subscriptions, schedules, usage-based), on top of standard card processing. Annual-commitment monthly plans exist (e.g., reportedly $620/mo up to $100k volume; secondary source) — [Stripe support: July 2024 Billing changes](https://support.stripe.com/questions/july-2024-changes-to-stripe-billing); [Stripe Billing pricing](https://stripe.com/en-us/billing/pricing); [Orb: Stripe Billing pricing](https://www.withorb.com/blog/stripe-billing-pricing)
- Stripe's US card rate (commonly 2.9% + 30¢) could not be verified this session because stripe.com/pricing was blocked. See Gaps.
- **Stripe Managed Payments (Stripe as merchant of record):** Stripe acts as merchant of record and the customer sees "Sold through Link". It covers SaaS, software and digital content. It handles indirect tax in 80+ countries, fraud, disputes and transaction support. The fee is 3.5% per successful transaction on top of standard Stripe processing fees (shown on regional pages such as Ireland; the US figure wasn't confirmed). It doesn't support Connect. It works with Checkout and Payment Links and can be enabled per transaction or country — [Stripe Managed Payments docs](https://docs.stripe.com/payments/managed-payments); [Stripe Managed Payments pricing (IE)](https://stripe.com/ie/managed-payments/pricing); [Stripe Managed Payments](https://stripe.com/managed-payments)
- **Paddle (merchant of record):** 5% + 50¢ per checkout transaction, all-inclusive (payments, tax, subscriptions, fraud, buyer support), custom pricing at high volume. There are reports of different terms under $10 (10% per Paddle's Stripe comparison page vs "contact us" elsewhere), so this is unresolved. Chargeback fee $20 per a secondary source — [Paddle pricing](https://paddle.com/pricing); [Paddle vs Stripe](https://paddle.com/compare/stripe); [Checkoutpage: Paddle pricing 2026](https://checkoutpage.com/blog/paddle-pricing)
- **Polar (merchant of record, developer-focused):** historically 4% + 40¢, with +1.5% for international cards and +0.5% for subscriptions per Polar docs. A late-2026 comparison reports new tiered "Polar Plans": Starter free at 5% + 50¢, Pro $20/mo at 3.8% + 40¢, Growth $100/mo at 3.6% + 35¢, Scale $400/mo at 3.4% + 30¢. Sources conflict on whether Stripe processing is included. The v1.0 post says the fee includes Stripe fees — [Polar fees docs](https://docs.polar.sh/documentation/polar-as-merchant-of-record/fees); [Polar v1.0 lower fees](https://polar.sh/blog/polar-v1-0-lower-fees); [Introducing Polar Plans](https://polar.sh/blog/introducing-polar-plans); [Checkoutpage: Polar pricing 2026](https://checkoutpage.com/blog/polar-sh-pricing)
- **Lemon Squeezy (merchant of record, acquired by Stripe July 2024):** 5% + 50¢ per transaction (per a competitor's June 2026 page; unverified on LS's own page). US bank payouts are free and international payouts cost 1% post-acquisition. Its long-term roadmap is unclear, and Stripe's own Managed Payments now overlaps it. Seller complaints about support and payouts come from a competitor source — [Stripe acquires Lemon Squeezy (LS blog)](https://lemonsqueezy.com/blog/stripe-acquires-lemon-squeezy); [TechCrunch](https://techcrunch.com/2024/07/26/stripe-acquires-payment-processing-startup-lemon-squeezy/); [Payhip LS alternatives](https://payhip.com/blog/lemon-squeezy-alternatives/); [Indie Hackers](https://www.indiehackers.com/post/s5aeYKsIj9dWWq7TlaBb)

**Supabase integration patterns**
- Official pattern: an Edge Function receives signed Stripe webhooks and updates Postgres tables. It must be deployed with `--no-verify-jwt` because Stripe calls are unauthenticated, so verify the Stripe signature instead — [Supabase: Handling Stripe Webhooks](https://supabase.com/docs/guides/functions/examples/stripe-webhooks)
- Stripe Sync Engine: an open-source (Apache 2.0) webhook-to-Postgres sync of Stripe objects. It can run inside a Supabase Edge Function and is available in the Supabase dashboard Integrations. The repo moved to `stripe/sync-engine` — [Supabase blog: Sync Engine as library](https://supabase.com/blog/stripe-engine-as-sync-library); [Supabase blog: Sync Engine transfer](https://supabase.com/blog/stripe-sync-engine-transfer); [GitHub stripe/sync-engine](https://github.com/stripe/sync-engine)
- Stripe Foreign Data Wrapper lets you query Stripe live via SQL. A local sync gives lower latency — [Supabase blog](https://supabase.com/blog/stripe-engine-as-sync-library)
- Common community pattern: a `create-checkout` Edge Function, then a webhook function that updates a `subscriptions` table, with RLS letting users read only their own row — [DEV: Supabase x Stripe subscriptions](https://dev.to/kanta13jp1/supabase-x-stripe-implement-subscription-billing-with-edge-functions-hah)

### Inferences
- Recommended model for a clipping MVP:
  - **Free:** about 30–60 upload-minutes/month, 720p or 1080p, watermark, short retention.
  - **Creator:** about $12–19/mo, no watermark, about 150–300 min, 1080p.
  - **Pro:** about $29–39/mo, more minutes, 4K or priority rendering, brand kit.
  - Offer annual at about 2 months free.
  - Meter on source minutes uploaded/processed, because that drives compute cost, not on clips exported.
- Provider choice:
  - A solo or EU-based founder selling globally to consumers should prefer a merchant of record (Paddle, Polar, or Stripe Managed Payments), because B2C VAT/GST collection in many jurisdictions is otherwise your liability.
  - Stripe Managed Payments (about 3.5% + Stripe's processing fee) keeps you on Stripe APIs and Customer Portal and works with the Supabase Sync Engine. It is likely the lowest-switching-cost merchant-of-record option for a Supabase stack, but verify US availability and rate.
  - Plain Stripe + Stripe Tax is cheapest if you're willing to register for and remit taxes.
- Implementation: store `plan`, `credits_balance`, `credits_reset_at` and `stripe_customer_id` in a `profiles`/`billing` table. Grant credits on `invoice.paid`. Decrement atomically via a Postgres function (`SECURITY DEFINER`) when a job starts, and refund on failure. Use Stripe Customer Portal for plan changes, cancellation and invoices instead of building that UI.

### Gaps
- Could not fetch stripe.com/pricing, so the US standard card rate (2.9% + 30¢ historically), international/conversion surcharges, Stripe Tax fee, and the confirmed US Managed Payments rate are unverified for Dec 2026.
- Current Polar pricing model (flat 4% + 40¢ vs tiered Plans) is unresolved between sources.
- Lemon Squeezy's own current fee page was not verified.

## Auth: Supabase Auth features & security basics

### Takeaway
Supabase Auth covers Google/Apple/GitHub OAuth, magic links/OTP, MFA and CAPTCHA. For production you must configure custom SMTP, because the built-in sender is capped at 2 emails/hour and only sends to team members. Also enable CAPTCHA, enforce RLS on every table, and use the PKCE flow.

### Cited Findings
- Supabase's default email service is limited to 2 emails/hour and only delivers to project team members. Custom SMTP removes this. With custom SMTP the default is 30 new users/hour, configurable under Authentication > Rate Limits — [Supabase Auth SMTP](https://supabase.com/docs/guides/auth/auth-smtp); [Supabase rate limits](https://supabase.com/docs/guides/auth/rate-limits); [Supabase production checklist](https://supabase.com/docs/guides/deployment/going-into-prod)
- Supabase offers CAPTCHA on signup, sign-in and password-reset endpoints. It recommends MFA on the Supabase account and org-level MFA enforcement. The production security checklist targets settings that "leave data exposed or accounts open to takeover" — [Supabase production security checklist](https://supabase.com/docs/guides/security/production-checklist)
- Leaked-password protection (HaveIBeenPwned check) is listed as Pro plan+ per a third-party mirror. Not confirmed on the official page — [Mintlify mirror of Supabase security](https://mintlify.com/supabase/supabase/security/overview)
- Google sign-in uses PKCE. Register the Supabase callback URL in Google Cloud — [MakerKit](https://makerkit.dev/docs/next-supabase-turbo/going-to-production/authentication)

### Inferences
- Security checklist:
  - RLS on all tables, and Storage bucket policies scoping objects to `auth.uid()`.
  - Never expose the service-role key to the Vite client.
  - Signed URLs for private video downloads.
  - CAPTCHA (Turnstile or hCaptcha) on email signup.
  - Custom SMTP via Resend or Postmark.
  - Site URL and redirect allowlist set correctly.
  - Brand the Google OAuth consent screen and verify the domain.

### Gaps
- Official Supabase page text on leaked-password protection plan tier was not confirmed.

## Analytics, error monitoring & SaaS metrics

### Takeaway
Use PostHog for product analytics, funnels, session replay and feature flags (generous free tier). A cookieless tool like Plausible suits the marketing site and avoids consent banners. Use Sentry for errors. Track activation, retention cohorts, MRR, churn and credit utilization.

### Cited Findings
- PostHog free tier: 1M product analytics events/month and 5,000 session recordings/month (reduced from 15k per a 2026 teardown). 2,500 mobile recordings free. Resets monthly, with no rollover. Overage starts at about $0.00005/event (1–2M) and about $0.005/recording; overage rates vary between pages — [PostHog pricing](https://posthog.com/pricing); [PostHog FAQ](https://posthog.com/faq); [DEV PostHog pricing teardown 2026](https://dev.to/beton/posthog-pricing-teardown-2026-57oo)
- PostHog has an EU cloud option — [PostHog EU](https://posthog.com/eu)
- Plausible is cookieless, collects no personal data, and most sites using it do not need a cookie banner under common GDPR interpretations (do your own review). Cloud plans reportedly start at $9/mo for 10k pageviews. No free cloud plan, 30-day trial, self-hostable open source — [Capterra Plausible](https://www.capterra.com/p/187430/Plausible-Insights/); [Seline: Plausible pricing](https://seline.com/blog/plausible-analytics-pricing)

### Inferences
- Event taxonomy to implement in PostHog:
  - `signed_up`
  - `upload_started` / `upload_completed`
  - `project_processed`
  - `editor_opened`
  - `clip_trimmed`
  - `export_started` / `export_completed`
  - `paywall_viewed`
  - `checkout_started`
  - `subscription_started`
  - `subscription_canceled`
  - `credits_exhausted`
- Metrics dashboard:
  - Activation rate (first export within 24h or 7d).
  - Week-1 and week-4 retention cohorts.
  - Free-to-paid conversion (benchmark 3–5% good for freemium per ChartMogul).
  - MRR, logo and revenue churn, ARPU.
  - Cost per processed minute vs revenue per minute (gross margin is critical for video).
- MRR and churn can come from the billing provider's dashboard (Stripe/Paddle/Polar) or ChartMogul-style tools.
- If PostHog loads on the app and uses cookies, it needs consent handling for EU users. PostHog can run cookieless/in-memory persistence; verify.

### Gaps
- Sentry's current free/Developer plan limits were not retrieved (search returned no Sentry results). Commonly known as a free single-user tier with about 5k errors/month, but unverified for 2026.
- Google Analytics 4 consent-mode requirements not researched in this pass.

## Legal & compliance

### Takeaway
At minimum you need Terms of Service, a Privacy Policy, Cookie policy/consent (if any non-essential cookies are used), Acceptable Use, Refund policy, and a DMCA/Copyright policy. For a user-upload video product in the US, safe harbor requires registering a DMCA designated agent ($6, renew every 3 years) and adopting and reasonably implementing a repeat-infringer termination policy.

### Cited Findings
- The US Copyright Office DMCA designated-agent directory fee is $6 per designation, amendment or renewal (reduced from $105 in the 2016 rule). Registration must be renewed every 3 years and kept current, or safe harbor is lost — [Copyright Office DMCA directory FAQ](https://www.copyright.gov/dmca-directory/faq.html); [Federal Register 2016 rule](https://www.govinfo.gov/content/pkg/FR-2016-11-01/html/2016-26257.htm); [Kelley Drye advisory](https://www.kelleydrye.com/viewpoints/client-advisories/u-s-copyright-office-announces-important-changes-to-dmca-agent-designation.md)
- A provider must adopt and reasonably implement a policy for terminating repeat infringers' accounts — [Berkeley BCLT DMCA Safe Harbor 2025](https://www.law.berkeley.edu/wp-content/uploads/archive/2025/03/2025-BCLT-IPTechYIR-DMCASafeHarbor-PPS.pdf); [Finnegan: failure to register torpedoes safe harbor](https://www.finnegan.com/en/insights/blogs/incontestable/failure-to-register-a-dmca-designated-agent-torpedoes-safe-harbor-protection.html)
- Using a merchant of record shifts consumer-facing sales tax/VAT and payment terms to the provider. With Stripe Managed Payments, customers see "Sold through Link" — [Stripe Managed Payments docs](https://docs.stripe.com/payments/managed-payments)

### Inferences
- Legal page checklist for the clipping app:
  - **Terms:** user owns uploads; license to process; no infringing uploads; AI or processing disclaimers; termination.
  - **Privacy Policy:** lists sub-processors (Supabase, Stripe/MoR, PostHog, Resend, Sentry, render provider), retention periods for uploaded video, and GDPR rights and legal bases.
  - **Cookie Policy** and a consent banner only if non-essential cookies are used.
  - **DMCA/Copyright Policy** with the agent contact, notice and counter-notice procedure, and repeat-infringer clause.
  - **Acceptable Use Policy:** no CSAM, illegal content, or harassment, plus a reporting route.
  - **Refund policy**, often dictated by the MoR.
  - A DPA for business customers later.
- Generators like Termly or iubenda can bootstrap these documents. Have counsel review the DMCA and Terms if handling third-party content such as clipped streams or podcasts.
- EU users: GDPR applies. Consider PostHog EU cloud and a Supabase EU region, and publish a sub-processor list.

### Gaps
- Termly and iubenda current pricing and features were not returned by search. Unverified.
- EU DSA obligations for hosting user-uploaded content (notice-and-action, points of contact) not researched in this pass. Likely relevant if serving EU users.

## Transactional email & support

### Takeaway
Use Resend for developer-friendly transactional and auth email. It pairs naturally with Supabase SMTP, but the free tier caps at 100/day. Postmark is the deliverability-focused alternative from $15/mo for 10k emails. For support, start with a shared email inbox or a lightweight chat widget. Crisp and Intercom pricing was not verified.

### Cited Findings
- Resend free tier: 3,000 emails/month with a 100/day cap. The daily cap is the common pain point — [Resend new free tier](https://resend.com/blog/new-free-tier); [Resend pricing](https://www.resend.com/pricing); [Activepieces: Resend pricing 2026](https://www.activepieces.com/blog/resend-pricing-2026-free-tier-plans-and-limits)
- Postmark: free 100 emails/month. Basic $15/mo for 10k emails (overage $1.80 per 1k). Pro $16.50/mo for 10k ($1.30 per 1k overage). Platform $18/mo for 10k, with overage reported as $1.20 or $1.80 per 1k (sources conflict). Inbound, test and broadcast-stream messages count toward volume — [Postmark pricing](https://postmarkapp.com/pricing); [Sequenzy Postmark pricing](https://www.sequenzy.com/pricing/postmark); [SendX](https://www.sendx.io/blog/postmark-pricing); [G2](https://www.g2.com/products/postmark/pricing); [Postmark support: monthly pricing](https://postmarkapp.com/support/article/1107-how-does-monthly-pricing-work)
- Supabase can send auth email through any custom SMTP, and Resend provides a guide — [Supabase Auth SMTP](https://supabase.com/docs/guides/auth/auth-smtp); [DEV: Configure Supabase to send from your domain (Resend)](https://dev.to/zenorocha/how-to-configure-supabase-to-send-emails-from-your-domain-ci8)

### Inferences
- Transactional email list:
  - Auth: confirm email, magic link, password reset.
  - Welcome email with a link to the sample project.
  - "Your video finished processing".
  - "Export ready" with a download link and expiry date.
  - Credits low / credits exhausted.
  - Payment receipt (often sent by Stripe or the MoR).
  - Payment failed / dunning (Stripe Smart Retries or the MoR handles this).
  - Subscription canceled.
- Send app emails from a Supabase Edge Function (or DB webhook) to the Resend API, using React Email templates, which fits a React stack.
- Use separate sending subdomains for transactional vs marketing mail.

### Gaps
- Crisp (free plan) and Intercom pricing for 2026 were not returned by search. Unverified.
- No sourced data on support-channel effectiveness for B2C creator tools.
