# The builders: Impeccable, Taste Skill, Hallmark, /awwwards

All four fight "AI slop" (in 2026 that means the *average* output, not the 2024 purple gradient).
The video's advice, which holds up after reading them:

| Situation | Pick | Why |
|---|---|---|
| The site **exists** and you want it better | **Impeccable** | `live` mode: pick an element in the browser and cycle through variants A/B/C against the original. `audit`, `polish`, `critique`, `bolder`, `quieter`… Reads PRODUCT.md + DESIGN.md. |
| **New** site, artistic, photo-led, far from average | **Taste Skill** | Strong opinions by *kind* of business (place / product / service / software), real photographs, one hero entrance, one or two dealt moments, a browser gate. |
| **New** site, you'd rather pick from a catalog | **Hallmark** | 50 themes (almanac, atelier, dusk, hedgerow, newsprint…) dealt three at a time; `redesign <path>` and `audit <path>` by name; the Floor + `sloplint`. |
| A showpiece that must impress | **/awwwards** then **/jury** | Concept → art direction → motion → QA, scored by a blind critic; below 8/10 it goes back. |

## Impeccable (installed: `/impeccable`)
Installed version is older than the vendored upstream 4.13 (adds native iOS/Android references, the
reviewer and documenter agents, component review). **Upgrade only with the owner's OK** (other pipelines
may run on it): back up `~/.claude/skills/impeccable`, then `npx impeccable install` (or build
from `~/.claude/design-kit/vendor/impeccable`), then smoke-test one `audit`.

## Taste Skill (vendored: `~/.claude/design-kit/vendor/taste-skill/skills/taste-skill`)
Not installed on purpose: its Stop hook runs a gate on every finish, and its triggers overlap
Impeccable's. To use it on a build, read its `SKILL.md` and follow it with `<skill>` = that folder (Node 22+,
Chrome). Worth stealing even when not running it:
- **The kind decides everything.** A cafe, a land project, a clinic gets photographs, flat colour and
  type: never shader effects or scenes (those are for tech/gaming/hardware only).
- One section per screen; equal left/right edges; every visual renders at 1440/1024/768/390.
- Hover micro-motion everywhere (2px lift, 1.02 photo zoom, drawn underlines); **no** fade-in-on-scroll per section, no tilt, no parallax on text, no carousels.
- No caption under any image; credits in one footer line. No invented reviews or numbers.
- References worth reading: `references/moments.md` (award-site moments that fit non-tech pages),
  `references/copy.md` + `copy-voice.md` (plain copy with a voice), `references/layout-v4.md`.

## Hallmark (vendored: `~/.claude/design-kit/vendor/hallmark/skills/hallmark`)
Not installed (triggers on any "build something new"). Use it by reading its `SKILL.md` with that
folder as `<skill-dir>`. Steal regardless: **The Floor** (16 rules, e.g. tokens for every colour/font, never
`transition: all`, `overflow-x: clip` not `hidden`, `minmax(0,1fr)` image tracks, instant `:focus-visible`,
reduced-motion fallbacks, no eyebrows or tracked-caps labels, ~80 words a screen, hero visible at 1280×800)
and `scripts/sloplint.mjs <file> --render` as a lint on anything we build. Theme previews:
`references/themes/<name>.jpg` + `.md`.

## /awwwards (vendored: `~/.claude/design-kit/vendor/awwwards-jury/awwwards`)
Creative-director workflow: Phase 0 brief → 1 concept (the step that decides the score) → 2 art
direction → 3 build (Next.js default, Astro for animation-heavy static) → 4 QA loop, two passes minimum →
5 ship. Core beliefs: one idea that couldn't move to another brand; every frame a poster; **one** signature
moment; continuous motion between states; usability is 30%; real content. **Scale the theatre to the
brief**: a local business gets the craft, not the loader and WebGL. References: `concepts.md`,
`art-direction.md`, `motion.md`, `typography.md`, `webgl.md`, `quality-bar.md`.
