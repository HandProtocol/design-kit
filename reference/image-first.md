# Pictures first: design the page as images, then build it

From Meng To's "How I Design Landing Pages With AI Now: Pictures First, Then Code" (DesignCode, 2026-12-03).
His Saltmere page (one HTML file with three.js, 7 MB) took 4 days, about 250 prompts and about 20 agent-hours.
The method is four steps. Most of it works with any builder. Steps 1 and 4 need an image or video model, and
those cost money.

## When it fits
A new landing page where the look matters most: a launch, a showpiece, a 3D or atmospheric hero. **Scale it
to the brief.** A cafe, a clinic or a land project gets photographs and type, not a 3D hero (Taste Skill's
"the kind decides" rule). For those, use step 1 to choose the layout and skip the 3D.

## 1. Concepts: the page as pictures before any code
- Ask for **one image per section** (hero, features, pricing, footer), with a few versions of each. The hero gets the most attempts.
  Use large, readable section images, not one board holding the whole page.
- Prompt shape: *"Design a finished website section as a 16:9 artboard. This is the next section for <site>.
  Treat the reference as the source for art direction only."* Then one paragraph on what the section holds,
  with the **exact headline words**, so the copy comes back already typeset.
- For a new section on an existing page, **use a screenshot of the page as the reference**, so the concepts
  share its background, type and accent.
- **Pick before you build.** A concept costs a few credits, and building six sections to throw five away costs far more.
- Then hand over the picked images in one line: *"Build this page to match these images, single HTML with
  three.js. Verify against the images until it matches."* Pair it with a check: `/cook` or the jury.
- **Logos:** don't keep a mark the agent draws in code. Generate a few marks as transparent PNGs, pick one,
  trace it to SVG (potrace or vtracer), and check the SVG by eye.
- Where the ideas come from: Mobbin (real product screens; it has a Claude connector, paid), Awwwards and
  recent.design (whole pages), Dribbble and Collect UI (layouts and details), Mesh 3D gallery (3D sites).
  Collect as you browse, so at build time you're choosing, not searching. `scout.mjs` captures pages and
  flows into the local library for free ([scout.md](scout.md)).

## 2. The hero: one object done properly
- The page depends on its first object. Spend most of the prompts on it, as short notes in plain words: *"more
  branches", "the wave should not have hair", "why does it look like a mushroom?"* If you don't know the
  technical term, describe a picture the agent already knows (*"scan in 3D with dots"*).
- Objects built in code (points, triangles, a material) can be lit, turned and broken into particles, which
  downloaded models and pictures can't do.
- **Set a budget early:** *"keep the page under 10 MB"*, *"smooth, 60 fps"*.

## 3. Layers: one short note at a time
- Look at the page, find one thing that's off, and say it in one line: *"minimum font size 11px", "more
  space between sections", "no clipping", "the buttons should be blue, not cyan"*. A number is the fastest way
  to say what you want. He wrote over 100 one-line prompts in one day.
- A screenshot plus five words beats a paragraph (*"bento layout, like hero"*).
- Refine one element at a time: *"only this card should be liquid glass"*. When it's right, do the next one.
- **Score loops:** *"continue until 9.5/10, work for 3 more hours"*, with a second agent as the judge. A
  self-score isn't blind (Rule 5). Use `/cook` for long loops and `/jury` for the final score.
- **His type and colour recipe** (a starting point to write into DESIGN.md):
  - One font family, two weights, plus its mono for small labels. Try something other than Inter first.
  - Thin headings (weight about 400) with tight tracking ("tight, not tightest"). Nothing smaller than 11px.
  - One near-black background, one near-white text colour. One accent for details and a second for actions.
  - His small labels are mono, uppercase and tracked out. Hallmark's Floor bans tracked-caps labels, so pick one rule per project and write it into DESIGN.md.
- When a look works, write it down: **DESIGN.md is the recipe, skills are the ingredients, and the HTML is the
  result.** Hand the agent all three and the next page comes out in the same style.

## 4. Media: the agent makes its own images and video
- With an image or video model connected (he uses the Higgsfield MCP: Seedream, GPT Image, Seedance), one
  prompt can produce a section: *"make three stills in this page's look, pick the best, make a 5-second loop
  from it, **check the price before each run**"*. The files land in the project and the agent builds the
  section around them. His section cost about 37 credits.
- **Use video to design motion:** generate a short clip of the animation you want (a card opening, a logo
  coming together), then ask for *"build this in HTML"*, so the agent copies real frames instead of guessing.
  If the clip should play on the page instead, use Oil Motion ([motion.md](motion.md)).
- **Big files:** *"don't read it whole; find the section and edit around it."*
- Paid generation needs the owner's OK and an account. Ask before spending.

## Keep what works
When an effect works, say *"turn this into a skill"*. His rule is at least three skills per project. The agent
read 23 skills while building Saltmere, which is why one-line prompts were enough. Put generic skills somewhere
shared and client-specific ones in the local profile.

## His skills: MengTo/Skills (MIT, not vendored)
About 260 Markdown skill folders, many with a runnable `demo/`. The full repo is 134 MB (demo videos), so
clone only the folders you need:
```bash
git clone --depth 1 --filter=blob:none --sparse https://github.com/MengTo/Skills ~/.claude/design-kit/vendor/mengto-skills
git -C ~/.claude/design-kit/vendor/mengto-skills sparse-checkout set agent-skills/web-design/image-to-code agent-skills/3d/hover-particle-dissolve
```
Don't install them as skills (there are too many triggers). Read the one you need and follow it, as with Taste Skill. Worth knowing:
- `web-design/image-to-code`: step 1 as a full skill (a strict image-first order, section packs, anti-drift rules). Written for Codex's image tool; use whichever image model you have.
- `ui/no-ai-design-slop`: a light, passive quality gate (a removal test, compact gates). It overlaps with Impeccable, Taste Skill and Hallmark, so use it as a checklist, not another builder.
- From Saltmere: `3d/hover-particle-dissolve`, `3d/3d-feature-objects`, `3d/interactive-topography`, `web-design/gradient-border-flashlight`.
- The ones he says to install first: `3d/3d-ultra-realistic-water`, `3d/3d-paper-material`, `3d/3d-sky-rays`,
  `web-design/animation-on-scroll`, `web-design/gradient-border-flashlight`. Also `ui/refract-liquid-glass`,
  `3d/model-threejs-control-icons`.
- These are Markdown only. The few folders with `scripts/` (for example the water skill's `check-creek.mjs`, and
  `codex/browser-video-recording`, which is macOS and Codex only) need reading before anything runs.
