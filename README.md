# design-kit

A design toolbox for [Claude Code](https://claude.com/claude-code), packaged as one skill. It ties together
the best open "anti-slop" design repos of late 2026 and adds the tools they were missing:

- **getdesign.md, searchable:** 84 brand DESIGN.md files (Stripe, Linear, Notion, Airbnb…) you can list,
  preview and drop into a project as a reference (`scripts/getdesign.mjs`).
- **Scout, a Mobbin-style capture library:** screens and scripted flows of real sites, pattern tags, measured
  design tokens, a `DESIGN.draft.md` per capture and a local gallery (`scripts/scout.mjs`). Captures stay on
  your machine, outside every repo.
- **A blind Awwwards-style jury**, site clone and remix, scroll-driven video, code-made animation and 3D.
- **A router** that picks the right builder for the job (Impeccable, Taste Skill, Hallmark, /awwwards).
- **A local profile** for your team's apps, clients and voice rules that never leaves your machine unless you
  export it, with a leak guard that keeps it out of git (`scripts/profile.mjs`).

`SKILL.md` is the entry point Claude reads; `reference/` holds one page per tool.

## Install

Needs [Claude Code](https://claude.com/claude-code), git and [Node](https://nodejs.org) 18 or newer. Built and tested
on Linux. A Mac should work but is untested; on Windows use WSL.

**The short way.** In Claude Code (2.1.275 or newer), type:

```
/plugin install design-kit --marketplace HandProtocol/design-kit
```

Then ask: "What can the design kit do? Set up the basics for me." To get new versions by themselves, open `/plugin`,
then Marketplaces, and turn on auto-update for this one. It is off until you do.

**Or from a clone,** if you want to change the kit. Use one way or the other, or it loads twice.

```bash
git clone https://github.com/HandProtocol/design-kit ~/design-kit
cd ~/design-kit
./install.sh --link-skills --playwright    # the core tools (about 5 MB) and a browser (about 350 MB)
node scripts/doctor.mjs                    # what is ready, what needs setup, what costs money
```

Then open Claude Code in any folder and ask in plain words: "score my site", "make it feel like Linear", "show me how
other cafes do their menu page".

**Pick your level.** `node scripts/doctor.mjs --level new` shows only the tools that suit someone new to AI. `maker` adds
the ones for people with some experience, and `pro` shows everything.

**Add more when you need it.** The kit says the size before it downloads anything.

```bash
./install.sh --only taste       # one tool; doctor.mjs shows the names in its setup lines
./install.sh --all --dry-run    # everything: see the size first
./install.sh --update           # after updating the kit: move your tools to its tested versions
./install.sh --help
```

Tools go into `~/.claude/design-kit/vendor` (change it with `DESIGN_KIT`), at the exact versions in
[catalog.json](catalog.json). `--latest` takes the newest instead. These are other people's scripts and instructions
that Claude will follow, so prefer the tested ones.

**The no-sandbox patch.** awwwards-jury's `browser.mjs` starts Chromium with its process sandbox, which can't
start on many Linux setups, in containers or inside Claude Code's own command sandbox. `install.sh` adds
`--no-sandbox` and `chromiumSandbox: false` to its launch calls, so the browser runs without that sandbox.
Only point these tools at sites you'd load in an unsandboxed browser. The edit stays in the vendored copy:
`git -C ~/.claude/design-kit/vendor/awwwards-jury diff` shows it, `./install.sh --patch` re-applies it, and
`git -C … checkout -- .` removes it.

## Pick the tool

| The ask | Use | Read |
|---|---|---|
| "Make it look like Stripe / Linear / Notion…" | getdesign.md → a DESIGN.md, then Impeccable | [design-md.md](reference/design-md.md) |
| A design system for your own apps and backends | Scout your app → DESIGN.draft.md → DESIGN.md → Impeccable audit | [our-apps.md](reference/our-apps.md) |
| "Scrape sites like Mobbin", inspiration, competitor flows | Scout (capture + flows + gallery) | [scout.md](reference/scout.md) |
| Improve a site that exists | Impeccable (`live` mode: variants A/B/C in the browser) | [builders.md](reference/builders.md) |
| A new site, photo-led, furthest from average | Taste Skill | [builders.md](reference/builders.md) |
| A new site from a catalog of 50 themes | Hallmark | [builders.md](reference/builders.md) |
| A new landing page designed as pictures first, then built to match | Pictures first (Meng To) + MengTo/Skills | [image-first.md](reference/image-first.md) |
| A layered scroll hero from one real photo split into depth layers (Nano Banana 3) | `scripts/unstack.mjs` + Google's nano-banana-parallax | [layered-scroll.md](reference/layered-scroll.md) |
| An award-level showpiece | /awwwards, then /jury must pass | [builders.md](reference/builders.md) |
| "Score / roast this site" | /jury (blind critic, evidence only) | [jury.md](reference/jury.md) |
| "I love this site, make it ours" | /clone-site → /remix-site | [clone.md](reference/clone.md) |
| Scroll-scrubbed video, explainer in code, micro-components, 3D | Oil Motion, Animate, React Bits, AnyMachine / Blueprint / Blender to Web | [motion.md](reference/motion.md) |
| React components to borrow (agent UI, charts, dashboards, transitions, React Native) | affectUI, Evil Charts, BoardUI, Transitions.dev, Bencho, Arc UI, beUI, Kobra | [components.md](reference/components.md) |
| A short film, ad, product promo or explainer made in code, no video credits | cinecode, every-frame-is-code, video-shotcraft, cinematic-video, video-motion-craft, escapement | [video.md](reference/video.md) |
| How a brand shows up in ChatGPT and AI search, and what to fix | OpenAEO | [aeo.md](reference/aeo.md) |

## Your private profile

Your apps, clients, voice rules and banned words go in `local/`, which git ignores. Claude reads it first. A leak guard
checks that none of it, and no keys or email addresses, reach a commit. See [profile.md](reference/profile.md).

```bash
node scripts/profile.mjs status
node scripts/profile.mjs hooks     # if you will commit to this repo: run the leak guard on every commit and push
```

## Tests

```bash
node --test                 # offline, a few seconds
bash tests/first-run.sh     # a real first run in an empty home folder; downloads about 350 MB
```

## Credits and licences

The idea and the repo list come from the video **"Seriously, Watch This Before You Design Anything With Claude
Again"** by Chase AI (2026-11-29). The repos below are cloned by `install.sh`, not redistributed here; each
keeps its own licence.

| Repo | Folder | Licence | What it gives |
|---|---|---|---|
| [VoltAgent/awesome-design-md](https://github.com/VoltAgent/awesome-design-md) (getdesign.md) | `awesome-design-md` | MIT | 84 brand DESIGN.md files, Stitch format |
| [cth9191/site-clone](https://github.com/cth9191/site-clone) | `site-clone` | MIT | clone-site, dom-clone, shader-extract, remix-site; the probes Scout uses |
| [juliobsz/skills](https://github.com/juliobsz/skills) | `awwwards-jury` | MIT | /awwwards builder and /jury critic (patched: no sandbox) |
| [ChromeDevTools/chrome-devtools-mcp](https://github.com/ChromeDevTools/chrome-devtools-mcp) | `chrome-devtools-mcp` | Apache-2.0 at our version, BSD-3-Clause in newer releases | speed, accessibility and error tests in real Chrome |
| [GoogleChrome/modern-web-guidance](https://github.com/GoogleChrome/modern-web-guidance) | `modern-web-guidance` | Apache-2.0 | the Chrome team's current web guides |
| [google-gemini/demolab](https://github.com/google-gemini/demolab) | `gemini-demolab` | Apache-2.0 | Gemini Frontend Design, the Nano Banana parallax pipeline |
| [google-labs-code/stitch-skills](https://github.com/google-labs-code/stitch-skills) | `stitch-skills` | Apache-2.0 | DESIGN.md from a codebase |
| [google-labs-code/design.md](https://github.com/google-labs-code/design.md) | `design-md-spec` | Apache-2.0 | the DESIGN.md spec and its lint |
| [Leonxlnx/taste-skill](https://github.com/Leonxlnx/taste-skill) | `taste-skill` | MIT | Taste Skill rules, dealers, gate, photo library |
| [Nutlope/hallmark](https://github.com/Nutlope/hallmark) | `hallmark` | MIT | 50 themes, the Floor, sloplint, redesign/audit |
| [oil-oil/oil-motion](https://github.com/oil-oil/oil-motion) | `oil-motion` | MIT | video or frames → scroll/pointer-driven web animation |
| [cth9191/animate](https://github.com/cth9191/animate) | `animate` | MIT | procedural canvas animation → MP4 |
| [pbakaus/impeccable](https://github.com/pbakaus/impeccable) | `impeccable` | Apache-2.0 | audit, polish, live variants; reads DESIGN.md |
| [sarpstar/cinecode](https://github.com/sarpstar/cinecode) | `cinecode` | MIT | idea → short film, ad or music video in code |
| [kiselas/every-frame-is-code](https://github.com/kiselas/every-frame-is-code) | `every-frame-is-code` | MIT | motion graphics, three.js, pixel films rendered frame by frame |
| [sub-level/marketing-videos](https://github.com/sub-level/marketing-videos) | `marketing-videos` | MIT | Remotion launch films + AI footage pipeline |
| [mylxsw/cinematic-video-skill](https://github.com/mylxsw/cinematic-video-skill) | `cinematic-video-skill` | MIT | fact-checked cinematic film with a code-made score |
| [vibegameengine/video-motion-craft](https://github.com/vibegameengine/video-motion-craft) | `video-motion-craft` | MIT | motion case law, beat sync, FFmpeg editing |
| [Leonxlnx/escapement](https://github.com/Leonxlnx/escapement) | `escapement` | MIT | a Blender-from-Python short film, as a reference workflow |
| [wespreadjam/openaeo](https://github.com/wespreadjam/openaeo) | `openaeo` | MIT | an AI search (AEO) audit with scoring and site-check scripts |

Mentioned, not cloned (large; clone on demand): [React Bits](https://github.com/DavidHDev/react-bits) (MIT + Commons Clause: don't resell or bundle the components),
[AnyMachine](https://github.com/apekshik/anymachine), [Blender to Web](https://github.com/cth9191/blender-to-web),
[Blueprint](https://github.com/Nyxera0x/blueprint), [video-shotcraft](https://github.com/Vincentwei1021/video-shotcraft) (Apache-2.0, 208 MB),
[motion-lab](https://github.com/berlinify/motion-lab) (no licence: read, don't copy), [MengTo/Skills](https://github.com/MengTo/Skills) (MIT; sparse-clone
the folders you need, see [image-first.md](reference/image-first.md)).

The pictures-first workflow in [image-first.md](reference/image-first.md) comes from the video **"How I Design
Landing Pages With AI Now: Pictures First, Then Code"** by Meng To (DesignCode, 2026-12-03).

The films-in-code repos in [video.md](reference/video.md) come from a post by @dyfwsammy on X (2026-12).

`scripts/lib/tokens-probe.js` is copied from cth9191/site-clone (MIT License, Copyright (c) 2026 Chase
Hannegan; notice kept in the file). Everything else in this repo is MIT, © 2026 HAND Protocol: see [LICENSE](LICENSE).
