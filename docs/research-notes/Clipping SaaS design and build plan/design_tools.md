# Design and Build Tools for a Solo-Founder SaaS (React + Vite + Supabase video clipping app), Dec 2026

Research date: 2026-12-14. Method note: direct fetches of vendor pricing pages (figma.com, v0.app, lovable.dev, framer.com, bolt.new) failed because those hosts are blocked in this research session's network settings. Every price below comes from 2026 web search results, mostly third-party pricing write-ups that cite the vendor pages. Check each price on the vendor page before quoting it as final. All prices are USD.

## Design tools: Figma (incl. Make/AI), Framer, Penpot, Canva. Which for UI design vs. the marketing site, and current pricing

### Takeaway
Use Figma Professional (one Full seat) for product UI design and design-to-code through its MCP server. Use Framer for the marketing site only if you want a no-code site that is separate from the app; otherwise build the marketing site in code with the same shadcn/Tailwind stack. Penpot is the free, open-source fallback. Canva is for social and marketing assets, not UI.

### Cited Findings
**Figma**
- Professional plan, billed annually: Full seat $16/mo, Dev seat $12/mo, Collab seat $3/mo. Organization: Full $55, Dev $25, Collab $5. Enterprise: Full $90, Dev $35, Collab $5 — [uxmagic](https://uxmagic.ai/blog/figma-pricing)
- Monthly billing raises the Professional Full seat to $20 and the Dev seat to $15 — [techpresso review](https://techpresso.co/reviews/figma-review)
- Starter (free) gets 150 AI credits/day, up to 500/month — [better-design](https://better-design.com/blog/figma-ai)
- AI credits per month: Full seats get 3,000 (Pro), 3,500 (Org) and 4,250 (Enterprise). Dev and Collab seats get 500. Figma Make draws on the same credits — [techpresso pricing](https://techpresso.co/blog/figma-pricing)
- Credits reset monthly and do not roll over. Purchased add-on credits form a shared pool — [PageDog](https://www.pagedog.app/blog/figma-pricing)
- The sources' "as of" dates run from Sept to Dec 2026. One source alone says the Figma agent uses no credits during its beta — [awesomic](https://www.awesomic.com/blog/figma-pricing)
- Figma Make generates React code that can be exported to GitHub or a dev environment — [Figma: AI React generator](https://www.figma.com/solutions/ai-react-generator/)
- Make earlier exported only to a brand-new repo and could not sync with an existing codebase. A newer two-way GitHub integration sends changes back as pull requests (exact release date not confirmed) — [VentureBeat](https://venturebeat.com/ai/are-designers-the-new-swes-figma-makes-new-two-way-github-integration-turns-designs-into-live-production-code-with-built-in-governance/)
- Figma Sites manages code as code layers / .tsx components, and you can bring your own React code into Make and Sites — [Figma blog: code layers](https://www.figma.com/blog/building-figmas-code-layers/); [Figma dev docs](https://developers.figma.com/docs/code/working-with-react)
- Community complaints: Make inside Sites "understands nothing about the Figma Sites framework", and Make cannot convert to other frameworks such as Vue — [Figma forum](https://forum.figma.com/share-your-feedback-26/why-is-figma-make-within-figma-sites-different-than-figma-make-app-59198); [Figma forum](https://forum.figma.com/ask-the-community-7/export-figma-make-files-to-vue-js-46223)

**Framer**
- Per-site pricing: Basic $10/mo, Pro $30/mo billed yearly ($15 / $45 billed monthly). Enterprise is a custom quote — [dupple](https://dupple.com/learn/framer-pricing)
- Basic allows 30 pages and 50 GB bandwidth. Pro allows 150 pages (then $20 per 100 extra, up to 700) and 100 GB. Basic includes 1,000 AI credits/mo and Pro 3,000 — [allaboutcookies](https://allaboutcookies.org/framer-pricing); [siter.io](https://siter.io/framer-pricing)
- Framer announced "simplified pricing" with three plans. Older sources (e.g. G2) still list a $100 Scale plan. One source says Scale was removed and editor seats were cut from $40 to $20 in a June 2026 update — [Framer blog](https://www.framer.com/blog/pricing-update/); [G2](https://www.g2.com/products/framer/pricing). The sources conflict, so verify.

**Penpot**
- Open source. Free plan covers up to 8 members. Unlimited plan is $7/user/mo, capped at $175/mo per organization. Enterprise is $25/member (checked 2026-10-12) — [frontdeskreview](https://frontdeskreview.com/software/design-tools/penpot/)

**Canva**
- Pro is $12/mo billed yearly ($144/yr) or $18/mo billed monthly, single seat. Business is about $250/person/yr — [felloai](https://felloai.com/canva-pricing/); [superdupr](https://superdupr.com/blog/canva-pricing)

### Inferences
- For a solo founder, one Figma Professional Full seat (~$16–20/mo) covers UI design, 3,000 AI credits, Make, and the Dev Mode / desktop MCP server. A separate Dev seat is not needed.
- Figma Make is good for clickable prototypes and quick React explorations. It is not a good fit for a Vite + Supabase codebase you already have: framework lock-in and weak sync were reported, though two-way sync is improving. Treat it as a prototyping tool.
- Framer gives the fastest polished marketing site with no code, but it splits the brand system across two tools and adds $10–30/mo per site. Since the founder already codes React and uses Claude Code, a code-built landing page on shadcn plus Magic UI/Aceternity is equally viable and keeps one design system.
- Canva fits OG images, social posts, YouTube thumbnails, and pitch or launch graphics.

### Gaps
- Could not open figma.com/pricing or framer.com/pricing directly (host blocked). The prices come from consistent third-party sources dated Sept–Dec 2026.
- Credit cost per Figma Make prompt not found.
- Could not confirm the current status of Figma Sites pricing or whether it is GA.

## AI design-to-code and app builders: v0, Lovable, Bolt, Google Stitch, Uizard, Relume, Builder.io

### Takeaway
None of these should own the production codebase. The best uses are Google Stitch (free) or v0 for UI exploration, Relume for the marketing-site sitemap and wireframe, and Lovable for a throwaway prototype at most. Lovable is the most Supabase-native, but its export drops the backend. New Lovable apps (from May 13, 2026) use TanStack Start rather than Vite, which conflicts with this founder's stack.

### Cited Findings
**v0 (Vercel)**
- Per a Nov 2026 source, v0's $20 Premium plan is being phased out for new users. New paid users start at Plus $30/user/mo or Business $100/user/mo. v0 connects to Supabase through integrations rather than a native backend, and it is the strongest fit for Vercel/Next.js users — [superframeworks](https://superframeworks.com/compare/lovable-vs-bolt-vs-v0); [particula](https://particula.tech/blog/lovable-vs-bolt-vs-v0-ai-app-builders). Prices conflict across sources.

**Lovable**
- Pro $25/mo ($21 billed annually) for 100 monthly credits. Business from $50/mo. The free plan is the most restrictive (about 5 credits/day). It has the deepest Supabase integration — [hostadvice](https://hostadvice.com/ai-app-builders/lovable-vs-bolt-vs-vervel-v0/); [rework](https://resources.rework.com/tools/ai-coding/lovable-vs-bolt-new-vs-v0)
- Git sync with GitHub/GitLab is continuous but carries only the frontend. The Supabase/Lovable Cloud layer does not follow through Git: tables must be exported separately, and user passwords cannot be exported — [Superblocks migration guide](https://www.superblocks.com/blog/lovable-migration); [Cloudways](https://www.cloudways.com/blog/migrate-lovable-supabase/)
- New apps created from May 13, 2026 use TanStack Start (server code). Older apps are React + Vite static builds — [Superblocks](https://www.superblocks.com/blog/lovable-migration)
- Code quality reports are mixed. Critics report "heavy prop drilling, nested useEffect calls, fetches scattered without a dedicated service layer", and one 2026 review lists "not production-ready" — [dev.to](https://dev.to/jovan_chan_9500711396d4e6/lovable-review-2026-full-stack-react-apps-the-20-plan-and-why-credits-go-faster-than-you-think-2dcm); [nxcode](https://www.nxcode.io/resources/blog/lovable-review-2026)
- Migration guides from Lovable to Claude Code and Codex for production exist, which signals a common "prototype in Lovable, harden in Claude Code" path — [pillitteri](https://pasqualepillitteri.it/en/news/2394/lovable-to-claude-code-codex-migration)

**Bolt.new**
- Pro is commonly listed at $25/mo with 10M tokens (some sources say $20). It has the most generous free tier (~150K–300K tokens/day). The backend is often Supabase but can be Bolt Database — [hostadvice](https://hostadvice.com/ai-app-builders/lovable-vs-bolt-vs-vervel-v0/); [techloghub](https://techloghub.com/compare/lovable-vs-bolt-vs-v0)

**Google Stitch**
- Free, with a daily credit limit that resets at midnight UTC. There is no paid plan. One July 2026 review cites 400 design and 15 redesign credits/day, but Google does not publish the numbers — [uxmagic](https://uxmagic.ai/blog/google-stitch-pricing); [prompttoprod](https://prompttoprod.app/pricing/google-stitch/)

**Relume**
- Free tier covers roughly one full AI website/month. Free hosting is on a Relume subdomain with 1,500 page views and a badge. Paid entry is quoted as $14/mo by one source and $26/mo by another (conflict) — [exploreai](https://www.exploreai.directory/compare/google-stitch/vs/relume); [kite.new](https://kite.new/alternatives/design-tools)

**Builder.io (Fusion)**
- Free: about 60 agent credits/mo (some sources say 15/day), GitHub connections, Figma plugin, VS Code extension. Pro $30/user/mo or $24 annual. Team $50 or $40 annual (up to 20 users). Extra credits $25 per 500. Fusion and Publish (CMS) are billed separately. An older June 2026 guide says Pro was $19 — [inite.ai (checked Dec 2026)](https://inite.ai/en/atlas/builder.io); [vibecoding.app](https://vibecoding.app/blog/builder-io-review)
- Builder.io reports a case study (Frete) that cut frontend build time by 70% with the Figma remote MCP. This is a vendor claim — [Builder.io blog](https://builder.io/blog/figma-remote-mcp)

### Inferences
- Opinionated ranking for this founder:
  1. Claude Code itself with shadcn and the frontend-design skill: it works directly in the existing Vite + Supabase repo.
  2. Google Stitch: free and fast for UI exploration and screen ideas.
  3. v0: best component-level generator. It outputs shadcn/Tailwind, which pastes into Vite, but it is Next.js-oriented and pricier now ($30 entry).
  4. Relume: only for the marketing-site sitemap and wireframe and copy structure.
  5. Lovable or Bolt: prototypes only. Lovable's switch to TanStack Start and its backend lock-in make it poor for an existing Vite + Supabase app.
  6. Builder.io: overkill solo unless the founder designs heavily in Figma.
  7. Uizard: no current data, likely superseded by Stitch and Figma Make.
- A video clipping app has heavy custom UI (timeline, waveform, clip trimmer, preview player) that general app builders handle poorly. Hand-built components with Claude Code are the realistic path.

### Gaps
- No 2026 data found on Uizard pricing or status, or on Galileo AI (Galileo was reportedly acquired by Google and became Stitch in 2025; this is from prior knowledge, unverified in this session).
- Vendor pricing pages for v0, Lovable, and Bolt were not reachable. The v0 tiers in particular conflict across sources.

## UI component libraries and design systems for React: which is the SaaS default

### Takeaway
shadcn/ui on Tailwind CSS v4 is the default for new React SaaS in 2026. It is copy-in source code, AI tools generate it natively, and since about July 2026 it uses Base UI (Radix still supported) by default. Add Magic UI or Aceternity for marketing effects. Tailwind Plus no longer accepts new customers. Mantine and Chakra are viable but off the AI-tooling mainstream.

### Cited Findings
- Multiple sources say shadcn/ui made Base UI the default primitive layer for new projects in July 2026 (one source says July 3, 2026), with Radix still available and no migration needed for existing projects. Base UI reached v1.0 in Dec 2025 — [pkgpulse](https://www.pkgpulse.com/guides/best-tailwind-v4-component-libraries-2026); [stacknotice](https://stacknotice.com/blog/best-tailwind-ui-libraries-2026). These are third-party sources; the official changelog was not verified.
- The shadcn CLI now scaffolds Tailwind v4 and React 19, components carry data-slot attributes, and colours use OKLCH — [designrevision](https://designrevision.com/blog/best-tailwind-component-libraries)
- shadcn/ui is a CLI that copies component source into your project — [uxmagic](https://uxmagic.ai/blog/best-react-ui-component-libraries)
- One source says Base UI development has slowed since a WorkOS acquisition (single source, unverified) — [hireskillr](https://hireskillr.com/blog/best-tailwind-ui-libraries)
- Tailwind Plus (formerly Tailwind UI) stopped taking new customers on 9 Sept 2026, when Tailwind Labs announced it was joining Shopify. Existing customers keep access. The last price was $299 personal / $979 team, including the Catalyst kit — [thanor.ai](https://thanor.ai/blog/tailwind-ui-alternatives); [dev.to Dec 2026](https://dev.to/frankspin89/shadcn-block-libraries-you-pay-for-once-11-compared-december-2026-108d)
- Magic UI Pro is $199 lifetime (templates $49 each). Aceternity UI Pro has a free tier, $169 for 1 year, $199 lifetime, and $1,590 team. Some sources quote lower prices (Magic UI ~$99) — [componentblocks](https://www.componentblocks.com/blog/magic-ui-pro-vs-aceternity-pro-vs-motion-blocks); [thanor.ai](https://thanor.ai/blog/aceternity-ui-vs-magic-ui)
- DaisyUI v5 is a rewrite for Tailwind v4 with zero JS dependencies — [designrevision](https://designrevision.com/blog/best-tailwind-component-libraries)
- Alternative shadcn-compatible block libraries include Tailark (Tailwind v4 + Base UI) and ReUI (Radix + Base UI) — [shadcnstudio](https://shadcnstudio.com/blog/shadcn-react-component-libraries/)

### Inferences
- Default for ClipForge: Tailwind v4 + shadcn/ui (accept the Base UI default for a new project, or keep Radix if already initialised) + Magic UI free components for landing-page motion. Buy Aceternity or Magic UI Pro ($199) only if you need ready-made hero sections.
- Mantine is the alternative if you want batteries-included hooks and complex inputs without Tailwind, but most AI generators (v0, Lovable, Claude) default to shadcn, so shadcn yields the best AI output.
- Tailwind Plus should no longer be in a new founder's plan unless they already own it.

### Gaps
- State of JS/React 2025 survey figures not retrieved.
- No current 2026 data gathered on Mantine v8/v9 or Chakra v3 adoption.

## Claude-specific: skills, plugins, and connectors for frontend design

### Takeaway
Install Anthropic's official `frontend-design` plugin (it improves aesthetics, not correctness) and the Figma plugin/remote MCP server in Claude Code. Use Claude artifacts for quick visual exploration. A Canva connector exists in the Claude connector ecosystem, but its details were not verified here.

### Cited Findings
- `frontend-design` is an official Anthropic Claude Code plugin. It guides Claude toward distinctive, production-grade UIs and away from generic "AI slop". It ships a single model-invoked skill and no slash command. Install with `/plugin install frontend-design@claude-plugins-official`. Source is in anthropics/claude-code; authors are Prithvi Rajasekaran and Alexander Bricken — [Claude marketplace](https://claude.com/marketplace/plugins/frontend-design); [DeepWiki](https://deepwiki.com/anthropics/claude-code/4.6-frontend-design-plugin); [claudelog](https://claudelog.com/faqs/what-is-frontend-design-skill-in-claude-code/)
- An independent tester found it lifted aesthetic distinctiveness and typography but did not change whether the code worked — [dev.to](https://dev.to/nishilbhave/how-to-use-claude-codes-frontend-design-plugin-511i)
- It is also distributed via the anthropics/skills marketplace (example-skills) — [skills.sh](https://www.skills.sh/anthropics/claude-plugins-official/frontend-design)
- Figma remote MCP setup: `claude mcp add --transport http figma https://mcp.figma.com/mcp`, then authenticate via `/mcp`. Figma recommends the remote server — [Figma help](https://help.figma.com/hc/en-us/articles/35281350665623-Figma-MCP-collection-How-to-set-up-the-Figma-remote-MCP-server); [Figma dev docs](https://developers.figma.com/docs/figma-mcp-server/remote-server-installation)
- Figma's recommended Claude Code path is the Figma plugin, which bundles MCP settings and Agent Skills — [Figma help](https://help.figma.com/hc/en-us/articles/35281350665623)
- The desktop MCP server (`http://127.0.0.1:3845/mcp`) needs the Figma desktop app and a Dev or Full seat on a paid plan — [Figma help](https://help.figma.com/hc/en-us/articles/35281350665623)
- An Aug 2026 forum report says `get_design_context` errored and asked for the desktop server even with the remote server connected (unresolved) — [Figma forum](https://forum.figma.com/ask-the-community-7/using-mcp-server-with-claude-code-and-figma-desktop-app-49215)
- A Figma connector is listed in Claude's connector directory — [claude.com/connectors](https://claude.com/connectors/figma-8ef5e4)
- Mobbin Pro reportedly includes an MCP server so an AI assistant can query its UI library — [better-design](https://better-design.com/blog/mobbin)

### Inferences
- Effective Claude workflow for UI:
  1. Write a short design brief (brand, type, colour tokens, reference screenshots from Mobbin or Godly).
  2. Let the frontend-design skill produce bold variants, either as artifacts or as routes in the repo.
  3. Lock tokens into Tailwind v4 `@theme` and shadcn CSS variables.
  4. When a Figma frame exists, pull it via the Figma MCP for exact spacing.
  5. Iterate with screenshots (Playwright) in the loop.
- This environment shows Canva and Figma MCP servers configured in the marketing plugin (they failed to connect here because of network policy), which suggests both are available as Claude connectors. Official Canva connector docs were not verified.

### Gaps
- Canva connector capabilities and pricing requirements were not confirmed from an official source.
- No official Anthropic blog post retrieved. Plugin facts come from the marketplace listing and mirrors.

## Supporting tools: icons, fonts, illustration and mockups, inspiration galleries

### Takeaway
Use Lucide (the shadcn default) for icons, Geist or Inter for type, Mobbin (about $10/mo annual) for app-flow reference, and free galleries (SaaS Landing Page, Land-book, Godly) for marketing-site reference.

### Cited Findings
- Mobbin: limited free plan (partial library, no flows or search, 3 collections). Pro about $10/mo billed yearly ($120/yr) or $15/mo quarterly. One outlier source lists $40/seat/mo. A 50% student discount is mentioned. Pro includes an MCP server — [better-design](https://better-design.com/blog/mobbin); [makerstack](https://makerstack.co/reviews/mobbin-review/); [vendr](https://www.vendr.com/marketplace/mobbin)

### Inferences
- From prior knowledge, not verified in this session: Lucide is shadcn/ui's default icon set (ISC licence, free). Geist (Vercel) and Inter are free, open-licensed fonts (SIL OFL). Godly, Land-book and SaaS Landing Page are free galleries. Device mockups can be made in Figma community files or Shots.so.

### Gaps
- No sources retrieved this session for Lucide, Geist, Inter, Godly, Land-book, SaaS Landing Page, or mockup tools (search budget exhausted). The report writer should present those as standard defaults, not cited facts.

## Recommended stack for this founder (synthesis)

### Takeaway
Use Figma Pro (1 Full seat) + Claude Code (frontend-design plugin + Figma MCP) + Tailwind v4 + shadcn/ui + Magic UI/Aceternity free (Pro optional) + Lucide + Geist/Inter. Build the marketing site in the same codebase, or in Framer Basic if no-code edits matter. Use Stitch and Mobbin for ideation and Canva Pro for social assets. Estimated tool cost is about $16–20 (Figma) + $10 (Mobbin) + $12 (Canva) + optional $10–30 (Framer), roughly $40–75/mo, plus one-time $0–199 for a Pro motion library.

### Cited Findings
- Figma Pro Full seat $16/mo annual — [uxmagic](https://uxmagic.ai/blog/figma-pricing); Framer Basic $10 / Pro $30 per site — [dupple](https://dupple.com/learn/framer-pricing); Canva Pro $12/mo annual — [felloai](https://felloai.com/canva-pricing/); Mobbin Pro ~$10/mo annual — [makerstack](https://makerstack.co/reviews/mobbin-review/); Magic UI / Aceternity Pro $199 lifetime — [componentblocks](https://www.componentblocks.com/blog/magic-ui-pro-vs-aceternity-pro-vs-motion-blocks)

### Inferences
- Workflow:
  1. Relume or Stitch for the sitemap and screen ideas (free tiers).
  2. Mobbin and Godly references.
  3. Figma to lock tokens and key screens (timeline editor, clip library, pricing).
  4. Claude Code with the frontend-design skill and Figma MCP implements them in the Vite + Supabase repo using shadcn.
  5. The landing page in the same repo (or Framer), with Magic UI effects and Canva for OG and social images.
- Skip Lovable, Bolt, and Builder.io for the production app. Use v0 only for one-off component ideas.

### Gaps
- Claude subscription cost is not covered here (out of scope / covered elsewhere).
