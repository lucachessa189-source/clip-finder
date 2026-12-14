# Solo-founder build process for a video clipping SaaS (idea to launch to early growth), 2026

Research date: 2026-12-14. Method note: direct page fetches were blocked in this session (supabase.com, developers.cloudflare.com, deepgram.com, assemblyai.com, modal.com and fly.io all failed DNS resolution under the session's network allowlist), so every figure below comes from web search result summaries of those pages or of third-party pages. Prices should be re-checked on the live vendor pricing pages before budgeting. Several marketing and process sources are vendor or self-promotional blogs; this is flagged where relevant.

## 1. Phases and order: what the playbook should look like, and what a solo founder can compress with AI

### Takeaway
Sources agree on the order (validate and capture emails, then scope a one-sentence MVP, then build, then a warm-audience launch, then iterate on distribution), but there is no rigorous data on timelines. Anecdotes range from about a 6-week MVP target to 9 months with several rewrites. Because the clipping prototype already exists, the riskiest remaining phases are validation and positioning, distribution and unit economics, not the build.

### Cited Findings
- Common mistake: building before confirming demand. One founder recommends collecting emails on a simple landing page before committing to development. — [Indie Hackers: what I wish I knew before launching my first SaaS](https://www.indiehackers.com/post/what-i-wish-i-knew-before-launching-my-first-saas-that-would-ve-saved-me-months-3ce485b387)
- Failure pattern: "The scope is too big to describe in one sentence." Pre-launch teams try to build every feature before launch. — [Indie Hackers: micro SaaS checklist](https://www.indiehackers.com/post/the-micro-saas-checklist-i-wish-i-had-before-my-first-launch-free-webinar-c463faa39c)
- Post-launch is underestimated. Integrations and edge cases "can consume 50% of development time", and the move into "everything else mode" (support, marketing, iteration) is hard. — [Indie Hackers: why most SaaS MVPs stall after launch](https://www.indiehackers.com/post/why-most-saas-mvps-stall-after-launch-and-what-founders-underestimate-3f14f328e3)
- Timeline anecdote: "it took me 9 months and at least 3 stack rewrites to ship my SaaS". — [Indie Hackers](https://www.indiehackers.com/post/im-a-solo-founder-it-took-me-9-months-and-at-least-3-stack-rewrites-to-ship-my-saas-a66b5fbe33)
- Opinion: a "6-week rule" for building the MVP, and "organic growth > paid growth when you're still validating". The same playbook cites a 54% burnout figure without naming its source, so that figure is unverified. — [DEV: The Solo Founder Playbook](https://dev.to/truongpx396/the-solo-founder-playbook-zero-hero-3j7d)
- "The hard part is finding someone, anyone, who will physically hand you money for a promise." Founders also overestimate which features customers care about. — [DEV: why most micro-SaaS founders fail](https://dev.to/behindthedev/why-most-micro-saas-founders-fail-and-how-to-actually-launch-3amc); [Indie Hackers](https://www.indiehackers.com/post/the-biggest-mistake-i-made-while-building-my-first-saas-b732e294d6)
- Example of a fast path: a product built in 20 hours that grew to 5-figure ARR. This is a single case. — [Indie Hackers](https://www.indiehackers.com/post/p1fyDKtYj5HMItJxV87H)

### Inferences
Proposed ordered playbook for this product. Time estimates are my judgement, built from the anecdotes above, and are not sourced figures.

| # | Phase | Deliverables | Time (solo + AI) | Exit criteria |
|---|---|---|---|---|
| 0 | Competitor teardown | Feature and pricing grid of OpusClip, Vizard, Klap, Submagic and similar tools; screenshots of onboarding; list of 1-star review complaints | 2-3 days (AI can summarize reviews and pricing pages) | 2-3 named gaps or wedges, such as a niche like podcasters or streamers, price, speed, caption quality or a specific language |
| 1 | Customer interviews and waitlist | 10-20 interviews with target clippers and creators (Whop clippers, podcasters, streamers); a one-page landing page with a waitlist; one channel test | 1-2 weeks, run in parallel with phase 0 | At least 100-300 waitlist signups or at least 5 people willing to pre-pay or join a paid beta. The thresholds are a heuristic, not sourced. |
| 2 | Positioning and pricing hypothesis | One-sentence positioning; ICP; 2-3 pricing tiers metered on processed minutes or credits, mirroring competitors | 2-3 days | Price covers about 3-5x the variable cost per processed minute (see section 3) |
| 3 | Information architecture and sitemap | Split marketing site (pricing, features, use-case and SEO pages, blog) from app routes (upload/import, projects, editor, exports, billing, settings) | 1 day | Every MVP user story maps to a screen |
| 4 | Wireframes | Low-fidelity flows: import, processing state, clip review and edit, export | 2-4 days. AI UI generators and the existing prototype compress this phase. | 5 target users can complete the core flow on a clickable prototype |
| 5 | Design system | Tokens (colour, type, spacing), component library (for example shadcn/ui or Tailwind), video-specific components (timeline, caption styler, progress states) | 2-4 days | Every wireframe screen buildable from the components |
| 6 | High-fidelity design | Key screens plus empty, loading and error states, marketing landing page | 3-7 days. This phase can be merged with phase 5 for a solo founder. | Visual sign-off; landing page live |
| 7 | Build (production-harden the prototype) | Job queue, storage migration, billing, auth, quotas, observability (see sections 3 and 5) | 3-6 weeks | Core flow reliable on 50+ real videos; costs metered per user |
| 8 | Private beta | 20-50 users from the waitlist; feedback loop; fix the top issues | 2-4 weeks | Week-2 retention signal and the first paying users |
| 9 | Public launch | Product Hunt, communities, launch video | Prep 4-6 weeks (in parallel with phases 7-8); launch day 1 | Planned traffic and conversion targets met |
| 10 | Iterate and grow | SEO pages, affiliate program, weekly shipping, pricing tests | Ongoing | MRR and retention trend upward |

- Steps a solo founder can compress with AI: the competitor teardown (AI review summarization), wireframes plus high-fidelity design (merge them by designing in code, starting from the existing prototype), the design system (adopt an off-the-shelf component kit), copywriting and programmatic SEO page drafts. Customer interviews and the payment test should not be compressed.
- A realistic MVP-to-launch time with the prototype already built is about 8-14 weeks. This is an inference from the anecdotal range above.

### Gaps
- I found no rigorous survey data on typical MVP-to-launch duration for solo SaaS founders. All figures are anecdotes.
- Y Combinator Startup School and Lenny's Newsletter material could not be fetched (fetch tool blocked), so canonical YC "talk to users / launch early" guidance is not directly cited here.

## 2. Validation and launch tactics for creator tools

### Takeaway
Product Hunt amplifies an audience you already have rather than creating one. Prepare 4-6 weeks ahead, launch Tuesday to Thursday, and post a short maker comment. Two channels are unusually strong for clipping tools. Whop's Content Rewards clipping marketplace is a dense pool of clippers who are paid per view and need fast clip tools. Affiliate programs are also standard: OpusClip pays 25% recurring for 12 months and has reported more than $100K in affiliate sales.

### Cited Findings
- Product Hunt prep: start about 6 weeks ahead because PH "amplifies existing momentum; it doesn't create it from scratch". Another guide says 4 weeks. — [DEV: Product Hunt launch 2026 playbook](https://dev.to/iris1031/product-hunt-launch-the-2026-playbook-for-winning-1-5a23); [Gingiris PH checklist 2026](https://gingiris.github.io/growth-tools/blog/2026/05/07/product-hunt-launch-checklist-2026/). Caveat: these come from a single, self-promotional author with self-reported results.
- Launch Tuesday to Thursday and avoid Monday as the most competitive day. Keep the pinned maker comment under 200 words, framed around the problem, and ask for feedback rather than votes. Votes from established accounts weigh more, and vote buying is a risk. — [DEV PH guides (iris1031)](https://dev.to/iris1031/product-hunt-launch-checklist-9-plays-for-2026-4a1i); [DEV: first-time founders guide](https://dev.to/sclaydon/how-to-launch-on-product-hunt-first-time-founders-guide-ll)
- Solo founders without a network are disadvantaged against teams that can "quietly gather 200 initial votes". Suggested warm sources are existing users, newsletter subscribers, r/SideProject and founder Slack groups. — [DEV: PH guide that doesn't assume a huge network](https://dev.to/ahmet_saridag_9232a4f1a24/a-product-hunt-launch-guide-that-doesnt-assume-your-network-is-already-huge-3h8o); [Indie Hackers thread](https://www.indiehackers.com/post/whats-the-one-product-hunt-launch-tip-you-d-give-your-past-self-cab7af4c67)
- Product Hunt is "still relevant in 2026, just not as you thought": treat it as one channel. Follow up with a retrospective, comparison pages and email capture. — [DEV](https://dev.to/john_musk/product-hunt-is-still-relevant-in-2026-just-not-as-you-thought-5g36); [Innmind blog](https://blog.innmind.com/how-to-launch-on-product-hunt-in-2026/)
- Whop and Content Rewards:
  - Clipping campaigns now run on Content Rewards (its own app at contentrewards.com since August 2026), with Whop handling payouts.
  - Pay models are CPM, flat per post, retainer or prize pool. CPM rates are commonly about $0.50-$5 per 1,000 views, and sources disagree on the range.
  - There is a 10% creator fee. There were 740 campaigns listed on 2026-11-18. A competitor-run guide cites a Forbes report (April 2026) of more than $40K per day paid out.
  - Sources: [OpusClip blog: Whop Content Rewards](https://www.opus.pro/blog/whop-content-rewards); [Content Rewards FAQ](https://contentrewards.com/faq); [OpenClip Whop clipping guide](https://openclip.app/guides/whop-clipping-guide); [Reap blog](https://reap.video/blog/whop-clipping). Caveat: most of these are clipping-tool vendor blogs.
- Competitors are already content-marketing to Whop clippers. OpusClip, Reap and OpenClip all publish Whop clipping guides (same sources as above). This signals that the channel is contested but valuable for SEO and community.
- OpusClip affiliate program:
  - 25% recurring commission for the first 12 months of each referred subscriber.
  - Tracked with Rewardful, with PayPal payouts. All paid advertising by affiliates is prohibited.
  - The cookie is reportedly 60 days (aggregator figure).
  - Sources: [OpusClip affiliate page](https://www.opus.pro/es-es/affiliate); [OpusClip affiliate terms](https://www.opus.pro/affiliate-terms); [Affililist](https://www.affililist.com/affiliate/opus-clip)
- OpusClip reached more than $100K in affiliate sales using Rewardful. — [Case study: Rewardful / OpusClip](https://www.casestudies.com/company/rewardful/case-study/how-opusclip-went-from-zero-to-six-figures-in-affiliate-revenue)

### Inferences
- Validation for a clipping tool should run where clippers already are. That means Whop and Content Rewards Discord communities, r/SideProject and r/NewTubers-type subreddits, and X/TikTok build-in-public posts that show before/after clips. The product's own output is the marketing asset: post clips it made.
- Programmatic SEO: competitors publish "best YouTube clip makers" listicles and "X vs Y" pages ([OpusClip blog](https://www.opus.pro/blog/best-youtube-clip-makers), [OpusClip: Vyro vs Whop](https://www.opus.pro/blog/vyro-vs-whop)). A new entrant should target long-tail templates such as "[niche] clip maker", "[competitor] alternative", "how to clip [platform] streams" and "Whop clipping [campaign type]". Head terms like "clip maker" are likely dominated by incumbents. This is an inference: I had no keyword volume data.
- Launch an affiliate program early, since creators and clippers are natural affiliates. Mirror the market norm of 20-30% recurring for 12 months, tracked with Rewardful or a similar tool.

### Gaps
- No keyword volume or difficulty data for "clip maker" terms; the Ahrefs and Similarweb connectors failed to connect.
- No verified data on Product Hunt conversion rates for creator tools.
- I found no sources specific to building in public on YouTube or TikTok for dev tools.

## 3. Production engineering for video SaaS: storage, egress, rendering, transcription, YouTube import, cost per minute

### Takeaway
For a clipping app, egress (users downloading and previewing clips) is the cost to design around. Cloudflare R2 has $0 egress and $0.015/GB-month storage. Supabase Storage charges $0.09/GB uncached egress beyond 250 GB on Pro, and AWS S3 charges $0.09/GB beyond 100 GB free. The recommended setup is to move media to R2, keep Supabase for auth, database and job state, and run ffmpeg on CPU workers. Transcription is cheap at about $0.0035-0.006 per minute, and CPU rendering is about $0.002-0.005 per output minute. YouTube-link import is the largest legal and operational risk.

### Cited Findings
**Storage and egress**
- Cloudflare R2:
  - $0.015 per GB-month Standard storage after 10 GB free.
  - Class A operations $4.50 per million (1M free); Class B $0.36 per million (10M free).
  - No egress charges for any storage class.
  - Infrequent Access has a $0.01/GB retrieval fee and a 30-day minimum.
  - Source: [Cloudflare R2 pricing docs](https://developers.cloudflare.com/r2/pricing/)
- Supabase Pro:
  - $25/month, including 250 GB egress and 100 GB file storage.
  - Overage: $0.09/GB uncached egress, $0.03/GB cached egress, about $0.021/GB-month storage.
  - The spend cap is on by default.
  - Database disk overage is $0.125/GB. A third-party blog confused this with storage overage.
  - Sources: [Supabase pricing](https://supabase.com/pricing); [Supabase billing docs](https://supabase.com/docs/guides/platform/billing-on-supabase); [Supabase egress docs](https://supabase.com/docs/guides/platform/manage-your-usage/egress); third-party check dated 2026-09-30: [Activepieces](https://www.activepieces.com/blog/supabase-pricing-free-tier-limits-pro-costs-egress)
- AWS S3 data transfer out: $0.09/GB for the first 10 TB per month after 100 GB per month free (aggregated across AWS), then lower tiers (about $0.085, $0.07, $0.05). — [Upstash: S3 pricing explained 2026](https://upstash.com/blog/aws-s3-pricing-explained-2026); [egresscost.com (verified 2026-06)](https://egresscost.com/aws/s3-egress-pricing)
- Fly.io outbound transfer: $0.02/GB from North America and Europe, $0.04/GB in most other regions, and $0.12/GB in India. — [Fly.io pricing docs](https://fly.io/docs/about/pricing/)
- Modal egress: $0.04/GiB. — [Modal pricing](https://modal.com/pricing) (via search summary)

**Compute and rendering**
- Modal:
  - CPU $0.0000131 per physical core per second (1 core = 2 vCPU, about $0.047 per core-hour); memory $0.00000222 per GiB-second.
  - GPUs: L4 $0.000222/s (about $0.80/hour), A10 $0.000306/s (about $1.10/hour).
  - Sandboxes cost 3x the Function rates.
  - Sources: [Modal pricing](https://modal.com/pricing); [Spheron: Modal GPU pricing 2026](https://www.spheron.network/blog/modal-gpu-pricing-2026-per-second-billing/)
- Fly.io:
  - performance-1x with 2 GB costs $0.0458/hour ($33/month).
  - Larger performance sizes: about $132/month (8 GB), $264/month (16 GB) and $528/month (32 GB).
  - A "2026 Pricing Update" page lists extra RAM at $6/GB/month effective 2026-10-01, which conflicts with the older figure of about $5 per 30 days.
  - Sources: [Fly.io pricing](https://fly.io/docs/about/pricing/); [Fly.io 2026 pricing update](https://fly.io/pricing-update/)
- AWS Elemental MediaConvert: Basic tier rates vary by resolution, codec and frame rate ("normalized minutes"), with monthly volume discounts. One AWS page cites $0.0075/min SD and $0.015/min HD in us-east-1 for Basic. — [AWS MediaConvert pricing](https://aws.amazon.com/mediaconvert/pricing); [AWS 2018 Basic tier announcement](https://aws.amazon.com/about-aws/whats-new/2018/03/aws-elemental-mediaconvert-introduces-basic-pricing-tier). MediaConvert can transcode but cannot do the creative compositing a clipper needs, such as burned-in animated captions and face-tracked reframing.
- Mux:
  - Pricing is per minute encoded, stored and delivered. Basic-quality encoding is free.
  - Storage is from about $0.0024 per minute-month at 720p, with an approximately 23% storage cut in July 2025.
  - The first 100K delivery minutes per month are free.
  - Resolution multipliers: 1080p 1.25x, 2K 2x, 4K 4x.
  - Sources: [Mux pricing](https://www.mux.com/pricing); [Mux July 2025 pricing changelog](https://www.mux.com/docs/changelog/july-2025-pricing-improvements)
- Cloudflare Stream: $5 per 1,000 minutes stored and $1 per 1,000 minutes delivered, with no encoding or bandwidth charges. — [Cloudflare Stream pricing docs](https://developers.cloudflare.com/stream/pricing)
- ffmpeg throughput anecdote: about 85 seconds to process a 60-second 1080p clip cropped to 1080x1920 on a 2-core server; the author targets under 55 seconds with tuned settings. — [DEV: optimizing FFmpeg for production (ClipSpeedAI)](https://dev.to/kyle_clipspeedai/optimizing-ffmpeg-for-production-settings-that-cut-processing-time-by-40-4fhe)
- Encoding guidance: faster x264 presets trade compression efficiency for speed. Scale throughput by adding instances rather than one large instance, and Graviton/ARM was the most cost-effective in one AWS comparison. — [FFmpeg H.264 wiki](https://fftrac-bg.ffmpeg.org/wiki/Encode/H.264); [Streaming Learning Center: best AWS CPU for FFmpeg](https://streaminglearningcenter.com/codecs/best-aws-cpu-for-ffmpeg.html)

**Transcription**
- Deepgram Nova-3: $0.0043/min batch pay-as-you-go (about $0.26/hour), multilingual $0.0052/min, about $0.0036/min on the Growth plan. Diarization is included. — [Deepgram pricing](https://deepgram.com/pricing); [convertaudiototext summary](https://convertaudiototext.com/blog/deepgram-nova-3-explained)
- AssemblyAI:
  - AssemblyAI-STT-3.7 costs $0.21/hour (about $0.0035/min), the same rate in the US and EU. Universal-2 costs $0.15/hour.
  - Diarization adds $0.02/hour.
  - Universal-3.5 Pro (pre-recorded) was reportedly deprecated on 2026-11-17.
  - Sources: [AssemblyAI pricing blog](https://assemblyai.com/blog/speech-to-text-api-pricing); [AssemblyAI vs Deepgram](https://assemblyai.com/blog/assemblyai-vs-deepgram)
- OpenAI:
  - gpt-4o-transcribe is token-priced (audio input $6 per 1M tokens), roughly $0.006/min. A "gpt-transcribe" model page lists $0.0045/min.
  - One listing marks gpt-4o-transcribe as deprecated, so check its status.
  - Sources: [OpenAI gpt-4o-transcribe](https://developers.openai.com/api/docs/models/gpt-4o-transcribe); [OpenAI gpt-transcribe](https://developers.openai.com/api/docs/models/gpt-transcribe)
- Self-hosted Whisper: no reliable 2026 cost figure was found. It could be run on a Modal L4 at about $0.80/hour (inference below).

**YouTube-link import (legal and ToS)**
- YouTube's terms historically said "You shall not download any Content unless you see a 'download' or similar link displayed by YouTube". The current terms still restrict downloading. YouTube API developer policies forbid downloading content. — [Archived YouTube ToS (2017)](https://web-wp.archive.org/web/20170811164130/https:/www.youtube.com/t/terms); [YouTube API Services developer policies](https://developers.google.com/youtube/terms/developer-policies); [YouTube Terms](https://www.youtube.com/terms)
- OpusClip's help centre says users "faced challenges uploading videos from YouTube links due to YouTube's download policy updates", which "temporarily increased failure rates". This shows the operational risk (blocking and throttling) even for the market leader. — [OpusClip help: resolving YouTube upload issues](https://help.opus.pro/docs/article/resolving-youtube-upload-issues)
- ToS breach is a contract matter with Google, and its remedies are mainly platform-side (throttling, IP blocks, account action). Copyright infringement is a separate exposure to content owners. Downloading your own content or Creative Commons content is low-risk. These sources are blogs, mostly from downloader vendors, and are not legal authority. — [tbd.yt](https://www.tbd.yt/blog/is-it-legal-to-download-youtube-videos/); [audioutils](https://audioutils.com/blog/is-yt-dlp-legal); [TechSmith](https://www.techsmith.com/?p=283875)

### Inferences
- **Recommended architecture:**
  - Store media in Cloudflare R2, using presigned direct uploads from the browser.
  - Keep Supabase Postgres for auth, project and job metadata and row-level security.
  - Run a queue (a Postgres-based queue such as pgmq or Graphile Worker, or a hosted queue) feeding stateless ffmpeg CPU workers on Fly.io Machines or Modal, scaled per job.
  - Transcribe with Deepgram or AssemblyAI via API.
  - Use GPU only if adding ML steps such as face tracking, active speaker detection or LLM highlight scoring. LLM costs are not researched here.
- **Why R2:** a 60-second 1080p clip at about 8 Mbps is about 60 MB. 10,000 clip downloads/previews per month is therefore about 600 GB of egress. That costs about $31 on Supabase ((600-250) x $0.09), about $45 on S3 after the free 100 GB, and $0 on R2. Egress grows linearly with users, so R2 is the clear default. These are my calculations from the cited rates.
- **Cost per processed minute (rough, my calculation):**
  - Transcription: about $0.0035-0.0045 per source minute (AssemblyAI or Deepgram).
  - CPU render: about 85 seconds per output minute on 2 vCPU = 1 Modal physical core, which is about $0.0011 CPU plus about $0.0008 for 4 GiB RAM. That is about $0.002 per rendered output minute. Fly performance machines are similar or cheaper if kept busy, but idle time costs money.
  - Storage: a 1-hour 1080p source is about 2-4 GB, roughly $0.03-0.06/month on R2. Auto-delete sources after 7-30 days.
  - Total: roughly $0.01-0.02 per source minute, including transcription, analysis renders and storage. LLM highlight detection is excluded and should be budgeted separately. This supports credit pricing at well under $0.10 per source minute with healthy margin.
- Mux and Cloudflare Stream are useful for in-app preview playback (HLS) but not for rendering. Use the R2 MP4 directly with range requests for previews to keep things simple at MVP stage.
- **YouTube import:** treat it as a convenience feature with a fallback. Primary paths are direct upload and import from the user's own channel via OAuth or Google Takeout-style flows. Add a ToS clause making users warrant they own or have rights to the content. Expect yt-dlp breakage, and get a lawyer's review before marketing "paste any YouTube link".

### Gaps
- Live vendor pricing pages could not be fetched; all prices come from search summaries. Railway and Render pricing was not retrieved.
- There is no rigorous benchmark of ffmpeg seconds per vCPU for caption burn-in plus reframe. Benchmark on real footage.
- No authoritative legal source (case law or counsel opinion) on SaaS YouTube-link import was found.
- LLM costs for highlight detection were not researched in this scope.

## 4. Next.js migration vs staying on Vite SPA; splitting marketing site from app

### Takeaway
Don't migrate the app. The consensus pattern is a static-first marketing site (Astro or Next.js) on the root domain plus the existing Vite SPA at app.domain. A Vite SPA serves an essentially empty HTML shell, which is weak for SEO. Pre-rendering is a workable but extra-effort alternative.

### Cited Findings
- One developer migrated from Vite to Next.js after finding the SPA "essentially invisible to search crawlers". — [DEV: why I migrated my SaaS from Vite to Next.js](https://dev.to/digitaldev/why-i-migrated-my-saas-from-vite-to-nextjs-and-what-it-meant-for-my-users-413o)
- Another team kept Vite and added pre-rendering for SEO instead of switching to Next.js. — [Hashnode: Vite pre-rendering over Next.js](https://hashnode.com/posts/seo-for-spas-without-abandoning-your-stack-how-we-chose-vite-pre-rendering-over-nextjs-1/693486e9a52a5786ec83f64f)
- A common split is a Next.js marketing site at yourproduct.com and a Vite SPA at app.yourproduct.com; both approaches work. — [FocusReactive: Vite vs Next.js](https://focusreactive.com/blog/vite-vs-nextjs-when-to-use-which-an-honest-comparison/)
- Astro ships zero JS by default and is recommended for content-led marketing sites. Choose Next.js when the marketing site needs logins, personalization or shared code with the product. A vendor claims 72% vs 37% Core Web Vitals pass rates (Astro vs Next.js), which is biased and unverified. — [Flow Ninja: Astro vs Next.js](https://www.flowninja.com/blog/astro-vs-nextjs); [Lucky Media](https://www.luckymedia.dev/blog/astro-vs-nextjs-for-marketing-sites); [Vercel: Astro vs Next.js](https://vercel.com/i/astro-vs-next-js)

### Inferences
- For a solo founder: keep the React + Vite app at app.domain and build the marketing, blog and programmatic SEO pages in Astro (or Next.js static export) at the root domain. Share Tailwind tokens and design-system components via a small shared package or a copied stylesheet. Deploy each independently, for example Cloudflare Pages or Vercel for marketing and the existing host for the app.
- Programmatic SEO pages (templates times keywords) are much easier in a static-site generator with content collections than in an SPA.

### Gaps
- No hard data comparing SEO outcomes of a Vite SPA with pre-rendering against SSR frameworks.

## 5. Testing, monitoring, CI/CD and backups for a small team

### Takeaway
Very little high-quality, source-backed material was found within the tool budget, so most of this section is inference. The one cited data point is that Supabase Pro includes managed backups, with point-in-time recovery as a paid add-on per the pricing page summary.

### Cited Findings
- Supabase Pro is $25/month with daily backups. PITR is an add-on; specific PITR prices were not retrieved. — [Supabase pricing](https://supabase.com/pricing)
- Video pipeline tuning (presets, threads) can cut processing time about 40%. This argues for per-job timing metrics. — [DEV: optimizing FFmpeg for production](https://dev.to/kyle_clipspeedai/optimizing-ffmpeg-for-production-settings-that-cut-processing-time-by-40-4fhe)

### Inferences (not sourced; standard practice)
- **CI/CD:**
  - GitHub Actions running lint, typecheck, unit tests (Vitest) and a Playwright smoke test of upload, process and export on every PR.
  - Preview deploys for the frontend.
  - Supabase migrations in the repo, applied via the CLI.
  - Worker images built and deployed on main.
- **Testing:**
  - A "golden video" fixture suite of 5-10 short clips (portrait, landscape, silent, multi-speaker, long) run through the worker in CI, asserting output duration, resolution and that captions exist.
- **Monitoring:**
  - Sentry for frontend and worker errors.
  - Uptime checks.
  - Per-job metrics (queue wait, processing time per minute, failure rate, cost per job) in a Postgres table plus a dashboard.
  - Alerts for queue backlog and stuck jobs. Jobs should be idempotent with retries and visibility timeouts.
- **Backups:**
  - Supabase daily backups, plus PITR once paying customers exist.
  - R2 lifecycle rules: delete sources after N days and keep exports per plan.
  - Periodic pg_dump to a separate R2 bucket.
- **Abuse and cost controls:**
  - Per-user minute quotas enforced server-side.
  - Maximum upload length and size.
  - Spend caps on transcription APIs.

### Gaps
- Could not retrieve authoritative sources for small-team CI/CD and monitoring best practices or for Supabase PITR pricing within the tool budget.

## 6. Common mistakes and how long MVP to launch typically takes

### Takeaway
The recurring mistakes are building before validating, scope too big to state in one sentence, neglecting distribution, and underestimating post-launch edge cases and support. Timelines in the anecdotes span about 6 weeks (target) to 9 months (with rewrites), and no rigorous survey exists.

### Cited Findings
- Skipping validation; collect emails on a landing page first. — [Indie Hackers](https://www.indiehackers.com/post/what-i-wish-i-knew-before-launching-my-first-saas-that-would-ve-saved-me-months-3ce485b387)
- Scope creep: the "one sentence" test. — [Indie Hackers](https://www.indiehackers.com/post/the-micro-saas-checklist-i-wish-i-had-before-my-first-launch-free-webinar-c463faa39c)
- Edge cases can take 50% of dev time; post-launch "everything else mode" is underestimated. — [Indie Hackers](https://www.indiehackers.com/post/why-most-saas-mvps-stall-after-launch-and-what-founders-underestimate-3f14f328e3)
- Stack rewrites delay shipping (9 months, 3 rewrites). — [Indie Hackers](https://www.indiehackers.com/post/im-a-solo-founder-it-took-me-9-months-and-at-least-3-stack-rewrites-to-ship-my-saas-a66b5fbe33)
- Launching on Product Hunt without a warm audience is a frequent failure mode. — [DEV PH guide](https://dev.to/ahmet_saridag_9232a4f1a24/a-product-hunt-launch-guide-that-doesnt-assume-your-network-is-already-huge-3h8o)

### Inferences
- Mistakes specific to this project:
  - A full Next.js rewrite before launch, which is the same pattern as the stack-rewrite anecdote.
  - Serving video from Supabase Storage at scale, which creates egress cost.
  - Unmetered free tiers on an expensive pipeline.
  - Relying on YouTube-link import as the core flow.
  - Competing on head-term SEO against OpusClip instead of choosing a niche.

### Gaps
- No statistically sound dataset on solo SaaS MVP-to-launch duration or failure causes was found.
