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

Needs git, Node 18+ (22+ for Taste Skill) and, for the browser tools, Playwright's Chromium.

```bash
git clone https://github.com/HandProtocol/design-kit ~/design-kit
cd ~/design-kit
./install.sh --link-skills          # clones the repos below, patches one file, links the skills
./install.sh --playwright           # optional: Playwright + Chromium in ~/.cache/design-kit for /jury
./install.sh --nano-banana          # optional: the Nano Banana layer pipeline's packages, for unstack.mjs
node scripts/profile.mjs hooks      # if you will commit to this repo: the leak guard runs on every commit and push
```

`install.sh` clones each upstream repo (shallow; `--pinned` checks out the commits this kit was tested with)
into `~/.claude/design-kit/vendor/<folder>` (override with `DESIGN_KIT`), the path the scripts expect.
`--link-skills` symlinks this kit as `~/.claude/skills/design-kit`, and site-clone's and the jury's skills
next to it, skipping any name that already exists.

**The no-sandbox patch.** awwwards-jury's `browser.mjs` starts Chromium with its process sandbox, which can't
start on many Linux setups, in containers or inside Claude Code's own command sandbox. `install.sh` adds
`--no-sandbox` and `chromiumSandbox: false` to its launch calls, so the browser runs without that sandbox.
Only point these tools at sites you'd load in an unsandboxed browser. The edit stays in the vendored copy:
`git -C ~/.claude/design-kit/vendor/awwwards-jury diff` shows it, `./install.sh --patch` re-applies it after
an update, and `git -C … checkout -- .` removes it.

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

## Your local profile

The public kit is generic. Your team's specifics (your apps and where they live, which reference fits which
client, voice rules, banned words, worked examples) go in `local/`, which is git-ignored. When `local/`
exists, `SKILL.md` tells Claude to read `local/README.md` first.

```bash
node scripts/profile.mjs status                 # what the profile holds, git-ignore and hook state
node scripts/profile.mjs export                 # → ~/design-kit-profile-YYYYMMDD.json (mode 600)
node scripts/profile.mjs export team.json.gz    # gzipped, wherever you like (refuses un-ignored paths in the repo)
node scripts/profile.mjs import team.json.gz    # → local/; stops if a file would change
node scripts/profile.mjs import team.json.gz --force   # overwrite, after backing local/ up to local-backups/<time>/
node scripts/profile.mjs check                  # the leak guard (exit 1 on any hit)
node scripts/profile.mjs hooks                  # pre-commit runs `check --staged`, pre-push runs `check`
```

An export contains client details: send it to a teammate privately and delete it after they import it.

`check` scans every file git would publish (tracked and untracked-but-not-ignored), every blob in the
history, the commit authors and messages, and your git identity, for the terms in `local/denylist.txt`
(plain words match case-insensitively as whole words; `re:` lines are regexes) and built-in patterns: home
directory paths, personal folders, email addresses (except `example.com` and GitHub noreply), API keys and
tokens (Anthropic/OpenAI, GitHub, AWS, Slack, Google, JWTs, private keys, `secret = "…"` assignments),
internal hostnames and private IP addresses. It also fails if `local/` is not ignored or is tracked.

Start a profile by hand: create `local/README.md` (an index of what's there), plus whichever of
`apps.md`, `surfaces.md`, `rules.md`, `examples.md` and `denylist.txt` you need.

## Tests

```bash
node --test tests/profile.test.mjs
```

The self-test builds a throwaway git repo, plants a denylist term, a home path, an email and a fake key, and
checks that `check` fails on each and passes once they're gone; it also round-trips export and import, checks
that import refuses to overwrite without `--force` and backs up with it, rejects path traversal, and confirms
the pre-commit hook blocks a leaking commit.

## Credits and licences

The idea and the repo list come from the video **"Seriously, Watch This Before You Design Anything With Claude
Again"** by Chase AI (2026-11-29). The repos below are cloned by `install.sh`, not redistributed here; each
keeps its own licence.

| Repo | Folder | Licence | What it gives |
|---|---|---|---|
| [VoltAgent/awesome-design-md](https://github.com/VoltAgent/awesome-design-md) (getdesign.md) | `awesome-design-md` | MIT | 84 brand DESIGN.md files, Stitch format |
| [cth9191/site-clone](https://github.com/cth9191/site-clone) | `site-clone` | MIT | clone-site, dom-clone, shader-extract, remix-site; the probes Scout uses |
| [juliobsz/skills](https://github.com/juliobsz/skills) | `awwwards-jury` | MIT | /awwwards builder and /jury critic (patched: no sandbox) |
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

Mentioned, not cloned (large; clone on demand): [React Bits](https://github.com/DavidHDev/react-bits),
[AnyMachine](https://github.com/apekshik/anymachine), [Blender to Web](https://github.com/cth9191/blender-to-web),
[Blueprint](https://github.com/Nyxera0x/blueprint), [video-shotcraft](https://github.com/Vincentwei1021/video-shotcraft) (Apache-2.0, 208 MB),
[motion-lab](https://github.com/berlinify/motion-lab) (no licence: read, don't copy), [MengTo/Skills](https://github.com/MengTo/Skills) (MIT; sparse-clone
the folders you need, see [image-first.md](reference/image-first.md)).

The pictures-first workflow in [image-first.md](reference/image-first.md) comes from the video **"How I Design
Landing Pages With AI Now: Pictures First, Then Code"** by Meng To (DesignCode, 2026-12-03).

The films-in-code repos in [video.md](reference/video.md) come from a post by @dyfwsammy on X (2026-12).

`scripts/lib/tokens-probe.js` is copied from cth9191/site-clone (MIT License, Copyright (c) 2026 Chase
Hannegan; notice kept in the file). Everything else in this repo is MIT, © 2026 HAND Protocol: see [LICENSE](LICENSE).
