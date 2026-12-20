---
name: design-kit
description: "Make it look like a known brand (Stripe, Linear); DESIGN.md or design system for an app or admin; site and flow capture, like Mobbin; landing page as images first or with a 3D hero; photo split into parallax layers (Nano Banana); scroll-driven video; videos, films, ads or promos in code (Remotion, Blender); ready-made React/shadcn components; showing up in ChatGPT or AI search (AEO/GEO); Taste Skill, Hallmark, Stitch, 'design repos'."
---

# design-kit

Routes a design request to the right tool. Paths used below and in `reference/`:
- `$KIT` = `${CLAUDE_SKILL_DIR}` and `$K` = `${CLAUDE_SKILL_DIR}/scripts`
- `$V` = `~/.claude/design-kit/vendor` (or `$DESIGN_KIT`), where the outside tools live
- `~/design-library/` = captures and scores. Never put it in a repo: those are other people's screens.

## First

1. **Private profile.** If `$KIT/local/README.md` or `~/.claude/design-kit/local/README.md` exists, read it. Its rules win over this page.
2. **Is the tool here?** Not every tool is installed. `node $K/doctor.mjs` shows what is ready, what needs setup and what costs money. To add one, say its size, get a yes, then run `$KIT/install.sh --only <name>` (`--playwright` for the browser).
3. **Who is asking?** Someone new to AI: plain words, no jargon, one recommendation, one step at a time. Some experience: two or three options with the reason for each. A professional: design terms, full control, every tool.
4. **Browser tools** (Scout, jury, clone) start Chromium without its sandbox. If Claude Code's own command sandbox is on, the Bash call needs `dangerouslyDisableSandbox: true`. Only open sites the person trusts.

## Pick the tool, then read its page

| The ask | Use | Page |
|---|---|---|
| Look like Stripe, Linear, Notion | `getdesign.mjs` → the project's own DESIGN.md → Impeccable | [design-md](reference/design-md.md) |
| A design system for an app or admin | Scout it → DESIGN.draft.md → DESIGN.md → audit | [our-apps](reference/our-apps.md) |
| Inspiration, competitor screens and flows | `scout.mjs` | [scout](reference/scout.md) |
| Improve a site that exists | Impeccable | [builders](reference/builders.md) |
| New site, photo-led | Taste Skill | [builders](reference/builders.md) |
| New site from 50 themes | Hallmark | [builders](reference/builders.md) |
| New site, one look carried through | Gemini Frontend Design | [google](reference/google.md) |
| Landing page as pictures first | image-first method | [image-first](reference/image-first.md) |
| One photo split into scroll layers | `unstack.mjs` (paid image calls) | [layered-scroll](reference/layered-scroll.md) |
| Award-level showpiece | awwwards builder, then the jury | [builders](reference/builders.md) |
| Score or roast a site | `/jury`, by a fresh critic | [jury](reference/jury.md) |
| Speed, accessibility, errors | Chrome DevTools | [google](reference/google.md) |
| The modern way to build a pattern | modern-web-guidance | [google](reference/google.md) |
| DESIGN.md from code, or lint one | Stitch extract, design.md lint | [google](reference/google.md) |
| "I love this site, make it ours" | `/clone-site` → `/remix-site` | [clone](reference/clone.md) |
| Show up in ChatGPT and AI search | OpenAEO | [aeo](reference/aeo.md) |
| Scroll-driven video, micro-components, 3D | Oil Motion, React Bits and others | [motion](reference/motion.md) |
| React components to borrow | eight libraries, free tier first | [components](reference/components.md) |
| Film, ad, promo or explainer in code | a router for eight film repos | [video](reference/video.md) |

Every outside repo, its licence and its source: [repos](reference/repos.md).

## Rules

1. **Borrow the system, never the brand.** No logo, name, copy, photo or signature effect from a reference. Client sites use the client's real assets.
2. **Measured beats guessed.** Take values from computed styles and mark anything inferred.
3. **No invented facts** on a page: testimonials, numbers, logos and prices must be real.
4. **Scout politely.** Respect robots.txt (`--no-robots` only on sites the person owns), at most 40 pages. On other people's sites never submit a form, make an account or send a message. Logged-in capture only on their own apps.
5. **Blind means blind.** If you built the page here, a fresh subagent scores it, or call it a self-score.
6. **Reduced motion, focus states and a phone layout are the floor.**
7. **Ask before spending** money or a lot of model allowance, with the amount.
