---
name: design-kit
description: "A design toolbox built from the 'design god' repos (Chase AI, Nov 2026): getdesign.md brand DESIGN.md library (84 brands: Stripe, Linear, Notion, Airbnb…), a Mobbin-style capture library of real sites and flows (screens, pattern tags, measured tokens, DESIGN.md drafts, local gallery), a blind Awwwards-style jury score, site clone/remix, Oil Motion scroll-video, code-made animation, films and videos made in code (cinecode, every-frame-is-code, video-shotcraft, Remotion skills, Blender films), a pictures-first landing page workflow (Meng To: concepts as images, one hero object, one-line notes, generated media), layered photo scroll (Nano Banana 3), and a router to the right anti-slop builder (Impeccable, Taste Skill, Hallmark). Use when asked to: make it look like <brand>, write or extract a DESIGN.md, give an app/backend/admin a design system, scrape or capture a site's design or flows, build a design inspiration library, 'like Mobbin', score or roast a site, clone a site as a template, scroll-driven video, design a page as images first / image to code, a 3D hero landing page, split a photo into layers / layered or parallax scroll / Nano Banana, or 'use the goodies / design repos', test a site's speed or Lighthouse with Chrome DevTools, Google's design skills (Gemini Frontend Design, Stitch, design.md lint), shadcn component libraries (affectUI, Evil Charts, Bencho, Transitions.dev, Kobra, BoardUI, Arc UI, beUI), animated charts, dashboard components, agent UI, how a brand shows up in ChatGPT or AI search (AEO/GEO audit, OpenAEO), make a short film / ad film / product promo / explainer / music video in code without video credits, Remotion, three.js or Blender film, 'video looks cheap'."
---

# design-kit

One entry point for the design goodies. Most of the heavy tools are vendored, not installed, so
they don't fight over triggers. This file says which one fits the job, and how to run it on this machine.

> **Local profile first.** If a `local/` folder exists next to this file, read `local/README.md` before
> anything else: it adds this team's apps, clients and voice rules on top of the generic kit, and its
> rules win where they are more specific. Manage it with `node $K/profile.mjs status` (also `export`,
> `import`, `check`, `hooks`). `local/` is git-ignored and never published.

- **Kit (vendored repos):** `~/.claude/design-kit/vendor/<repo>`, cloned by `./install.sh`. Update all of them with `node $K/getdesign.mjs update` (then `./install.sh --patch` to re-apply the no-sandbox patch).
- **Scripts:** `$K` = `~/.claude/skills/design-kit/scripts`
- **Library (captures, jury evidence):** `~/design-library/` (override with `DESIGN_LIBRARY`). Never in a repo: third-party screens are reference, not for publishing.
- **Browser:** every tool launches Chromium with the sandbox off, so the Bash call needs `dangerouslyDisableSandbox: true`.

## Pick the tool (30 seconds)

| The ask | Use | Where |
|---|---|---|
| "Make it look like Stripe / Linear / Notion…" or "give it a real design language" | **getdesign.md** → a DESIGN.md in the project, then build with Impeccable | `getdesign.mjs`, [reference/design-md.md](reference/design-md.md) |
| A design system for **your own apps and backends** (product app, admin console, operator dashboard, client CMS) | **Scout your app** → DESIGN.draft.md → our DESIGN.md → Impeccable `audit`/`polish` against it | [reference/our-apps.md](reference/our-apps.md) |
| "Scrape sites like Mobbin", inspiration, competitor flows | **Scout** (capture + flows + gallery) | `scout.mjs`, [reference/scout.md](reference/scout.md) |
| Improve a site that **exists** (pick an element, see versions A/B/C) | **Impeccable** (installed skill; `live` mode is the browser editor) | `/impeccable` |
| A **new** site, photo-led, furthest from average | **Taste Skill** rules (place / product / service / software kinds) | [reference/builders.md](reference/builders.md) |
| A **new** site with one look carried through, self-checked on laptop and phone | **Gemini Frontend Design** (vendored) | [reference/google.md](reference/google.md) |
| A new site from a **catalog of 50 themes**, or `redesign`/`audit` by name | **Hallmark** | [reference/builders.md](reference/builders.md) |
| A **new** landing page where the look is everything: design it **as pictures first**, pick, then build to match (3D hero, one-line notes, generated media) | **Pictures first** (Meng To) + `MengTo/Skills` (`image-to-code`, effect skills) | [reference/image-first.md](reference/image-first.md) |
| A **layered scroll** hero: split one real photo (a person, a product, a place) into depth layers, title tucked behind the subject; or a whole invented layered world | **unstack.mjs** (split, check, preview) + Google's **nano-banana-parallax** (vendored) | [reference/layered-scroll.md](reference/layered-scroll.md) |
| Award-level showpiece (portfolio, launch) | **/awwwards** build, then **/jury** must pass | [reference/builders.md](reference/builders.md) |
| "Score / roast / is this good?" for any URL or build | **/jury** (blind critic, evidence-only) | [reference/jury.md](reference/jury.md) |
| **Test a site**: speed on a slow phone (LCP, CLS), Lighthouse, console errors, network | **Chrome DevTools** CLI `chrome-devtools` / MCP `chrome-devtools` (Google) | [reference/google.md](reference/google.md) |
| "How do we show up in ChatGPT / AI search?", why AI recommends competitors, AEO or GEO audit, AI crawler access, llms.txt | **OpenAEO** (vendored): buyer prompts, answers from the engines, scoring, wrong facts, site checks, ranked fixes | [reference/aeo.md](reference/aeo.md) |
| How to build a UI pattern the modern way (dialog, form, dark mode, view transition) | **modern-web-guidance** skill (Chrome team, installed) | [reference/google.md](reference/google.md) |
| A DESIGN.md from a **codebase**, or lint one (contrast, missing colours) | **extract-design-md** (Stitch) + `npx @google/design.md lint` | [reference/google.md](reference/google.md) |
| "I love this site, make it ours" | **/clone-site** → **/remix-site** | [reference/clone.md](reference/clone.md) |
| Scroll-scrubbed video, cursor-following subject, product explode | **Oil Motion** | [reference/motion.md](reference/motion.md) |
| An explainer/promo video made entirely in code | **Animate** (or HyperFrames, installed) | [reference/motion.md](reference/motion.md) |
| A **short film, ad, product promo, explainer or music video** made in code (no video credits): Canvas/three.js, Remotion, or Blender | **cinecode**, **every-frame-is-code**, **video-shotcraft**, **cinematic-video**, **video-motion-craft**, **escapement** (router inside) | [reference/video.md](reference/video.md) |
| "The video looks cheap / AI-made", cutting to music, editing real footage | **video-motion-craft** (case law + FFmpeg) | [reference/video.md](reference/video.md) |
| Premium micro-components (buttons, nav, text effects, backgrounds) | **React Bits** (shadcn registry) or **cinematicux** (installed, GSAP, no build) | [reference/motion.md](reference/motion.md) |
| React components to borrow: agent UI, charts, dashboards, transitions, micro-interactions, React Native | **affectUI, Evil Charts, BoardUI, Transitions.dev, Bencho, Arc UI, beUI, Kobra** (open core: free tier first) | [reference/components.md](reference/components.md) |
| 3D: a working machine, a house from a sketch, a Blender model on the web | **AnyMachine / Blueprint / Blender-to-Web** + `threejs-3d` | [reference/motion.md](reference/motion.md) |

## The fast paths

**Borrow a brand's design language**
```bash
node $K/getdesign.mjs list fintech          # or: list, list dark, list warm
node $K/getdesign.mjs show stripe           # palette swatches, fonts, radii, file path
node $K/getdesign.mjs use stripe            # → design/reference/stripe.DESIGN.md (never clobbers DESIGN.md)
```
Then write the project's **own** DESIGN.md from it (blend two references, swap in the brand's
colours and type), and build with `/impeccable`, which reads DESIGN.md as its context.

**Capture a site (Mobbin-style)**
```bash
node $K/scout.mjs capture https://example.com --pages 8 --tags booking,wellness
node $K/scout.mjs flow my-flow.json          # scripted journey, one screen per step
node $K/scout.mjs list                        # what the library holds
xdg-open ~/design-library/index.html          # the gallery: grid, flows, pattern chips, swatches
```
Every capture writes `tokens-<w>.json` plus a `DESIGN.draft.md` (Stitch format, measured values, prose TODOs).

**Score a site blind**
```bash
cd ~/.cache/design-kit   # Playwright resolves from here
J=~/.claude/design-kit/vendor/awwwards-jury/jury/scripts
node $J/shoot.mjs <url> --crawl --nav --out ~/design-library/_jury/<host>/shots
node $J/audit.mjs <url> > ~/design-library/_jury/<host>/audit.txt
```
Then a **fresh subagent** scores from the evidence alone (brief in [reference/jury.md](reference/jury.md)).

## Rules

1. **Borrow the system, never the brand.** A reference DESIGN.md lends colour logic, type scale, spacing
   and component grammar. Never a logo, name, copy, photograph or signature effect. Client sites use the client's real assets.
2. **Measured beats guessed.** Values come from computed styles (scout, clone-site probes), not from
   reading CSS or eyeballing screenshots. Mark anything inferred.
3. **No invented facts** on any page: no testimonials, metrics, logos or prices that aren't real (Hallmark floor 8, Taste house rules).
4. **Scout politely.** robots.txt is honoured (`--no-robots` only on sites we own), one page type at a time
   with a delay, at most 40 pages. **Flows on third-party sites never submit a form, create an account or
   send a message.** Stop at the screen before the submit. Fill with `*@example.com`. Logged-in capture
   (`--storage`) only on our own apps.
5. **Blind means blind.** A critic that saw the code, the DESIGN.md or the pitch scores the intent. If you built
   the page in this conversation, the score goes to a fresh subagent or it's labelled a self-score.
6. **Reduced motion, focus states and a phone layout are the floor**, never polish for later.
7. **The team's voice rules still apply to any copy** (brand framing, banned words per client). They live in the local profile (`local/rules.md`), not in this public kit.

## Vendored repos (MIT, except Impeccable and the Google repos: Apache-2.0)

| Repo | Folder | What it gives |
|---|---|---|
| VoltAgent/awesome-design-md (getdesign.md) | `awesome-design-md` | 84 brand DESIGN.md files, Stitch format |
| cth9191/site-clone | `site-clone` | clone-site, dom-clone, shader-extract, remix-site; the probes scout uses |
| juliobsz/skills | `awwwards-jury` | /awwwards builder + /jury critic (browser.mjs patched: no sandbox) |
| Leonxlnx/taste-skill | `taste-skill` | Taste Skill 2.5 rules, dealers, gate, photo library |
| Nutlope/hallmark | `hallmark` | 50 themes, the Floor, sloplint, redesign/audit |
| oil-oil/oil-motion | `oil-motion` | video/frames → scroll/pointer-driven web animation |
| cth9191/animate | `animate` | procedural canvas animation → MP4 |
| pbakaus/impeccable | `impeccable` | upstream 4.13 (an installed `/impeccable` may be older; see builders.md to upgrade) |
| ChromeDevTools/chrome-devtools-mcp | `chrome-devtools-mcp` | DevTools for agents: the CLI, MCP and their skills (Apache-2.0) |
| GoogleChrome/modern-web-guidance | `modern-web-guidance` | Chrome team's current web guides as a skill (Apache-2.0) |
| google-gemini/demolab | `gemini-demolab` | Gemini Frontend Design, Deep Research, Nano Banana parallax (Apache-2.0; `./install.sh --nano-banana` installs its pipeline) |
| google-labs-code/stitch-skills | `stitch-skills` | extract-design-md, design-md, taste-design, Stitch loop (Apache-2.0) |
| google-labs-code/design.md | `design-md-spec` | The DESIGN.md spec, examples, and the lint/diff CLI (Apache-2.0) |
| sarpstar/cinecode | `cinecode` | idea → short film/ad/music video in code, guided, −14 LUFS MP4 (registers hooks: read first) |
| kiselas/every-frame-is-code | `every-frame-is-code` | `motion-kit`: frame = f(t) rules, three.js, pixel/chiptune, reference-video analysis → MP4 |
| sub-level/marketing-videos | `marketing-videos` | Remotion launch films: motion from a reference, 3D device, AI B-roll (paid) |
| mylxsw/cinematic-video-skill | `cinematic-video-skill` | fact-checked cinematic film + numpy score + layout QA (Remotion) |
| vibegameengine/video-motion-craft | `video-motion-craft` | motion case law, 157 shot techniques, beat sync, FFmpeg editing |
| Leonxlnx/escapement | `escapement` | a 36 s Blender-from-Python film: reference workflow (one agent per act, GPU lock) |
| wespreadjam/openaeo | `openaeo` | AI search (AEO) audit: prompt set, scoring, site checks, fix playbooks (leave out its Jam ad: see aeo.md) |

Not vendored (large; clone on demand): React Bits (`DavidHDev/react-bits`), AnyMachine (`apekshik/anymachine`),
Blender to Web (`cth9191/blender-to-web`), Blueprint (`Nyxera0x/blueprint`), video-shotcraft (`Vincentwei1021/video-shotcraft`, 208 MB, Apache-2.0),
motion-lab (`berlinify/motion-lab`, no licence: read only), Meng To's skills (`MengTo/Skills`, MIT,
134 MB: sparse-clone only the folders you need, see image-first.md).
Source video: "Seriously, Watch This Before You Design Anything With Claude Again", Chase AI, 2026-11-29.
Source video (pictures-first workflow): "How I Design Landing Pages With AI Now: Pictures First, Then Code", DesignCode (Meng To), 2026-12-03.
Source video (Google tools): "Google's New Way Of Designing Using Claude Code Is Actually Insane", AI LABS, 2026-12-08.
Source video (layered scroll): "Nano Banana 3 Just Changed Claude Web Design Forever", Nate Herk, 2026-12-09.
Source video (AI search audit): "Insane GitHub Repos You Need To Use Right Now", AI LABS, 2026-12.
Source post (films in code): @dyfwsammy on X, "8 GitHub repos" for cinematic video with Claude/Codex, 2026-12.
