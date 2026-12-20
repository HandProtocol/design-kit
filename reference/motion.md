# Motion, components and 3D

## Oil Motion: video or frames → interaction (`~/.claude/design-kit/vendor/oil-motion`)
Docs are Chinese (`README.en.md` is English). For **existing footage** no API key or generation is needed:
the local path is analyse → cut a stable timeline → encode for seeking → bind to an input (scroll, pointer,
drag, touch, tilt). Key ideas: `scrub` (input = timeline position) vs `segment-play` (input picks the next
state, the clip plays) vs `autonomous`; the background belongs to the video when camera/light continuity
matters; reduced motion = a still per state. Read `references/runtime.md`, `optimization.md`,
`baked-video.md`, `qa.md`; `scripts/compile_scroll_video.py` (Pillow + ffmpeg) prepares the media.
New footage (AI-generated keyframes and clips) costs money with whichever generation provider you use: ask before spending.

**Worked pattern (land flythroughs scrubbed by scroll):** a hand-rolled rAF scrubber. Encodes: keyframe every
5–6 frames (all-intra was ~8 MB a clip), 1280×720 for desktop and a 480×720 centre crop for phones (6.8 MB /
3.0 MB total for three clips). iOS is primed with play/pause on first touch. Chapter text is real page text
over a fixed stage. Keep a `REPORT.md` next to the page with the encode settings. A local profile can point
to your own worked examples (`local/examples.md`).

## Animate: animation made entirely in code (`~/.claude/design-kit/vendor/animate`)
One `<canvas>`, deterministic frame by frame, rendered to MP4 with headless Chrome + ffmpeg. Styles: cut
paper, crosshatch, riso, sketchbook, math (manim-like), pixel, isometric, or one matched to references.
Gated workflow: intake → story beats → look frames → storyboard → build → measured delivery checks. Its
output can feed Oil Motion (render in code, then scrub it on a page). For brand promos, HyperFrames
(not part of the kit) works too, and any code-made music tool can provide a score.

## Films, ads and promos made in code
For anything longer or more cinematic than a loop (short films, launch films, product promos, explainers,
music videos, Blender films), see [video.md](video.md): eight repos with a router.

## Timing defaults (Meng To, Saltmere)
- Headings come in word by word: fade, a short rise and a blur-in, about 0.5 s a word, the next word **40 to 90 ms** later.
  The stagger is what the eye follows; when everything arrives at once it reads as a slideshow. No bounce.
- **One big moment** per page (his is the 3D scan intro). Everything after it stays quiet: lines that draw on
  scroll, dots between sections, a glint on a border. Every section gets one thing that moves, and it moves for a reason.
- Reduced motion shows every state still. More in [image-first.md](image-first.md); his effect skills (particle
  hover, flashlight borders, topography, water, paper, light rays) are listed there.

## Components
- **React Bits** (`DavidHDev/react-bits`, 200+ animated components, MIT + Commons Clause: fine inside a client's site, never resell or bundle the components): via the shadcn registry,
  e.g. `npx shadcn@latest add https://reactbits.dev/r/<Component>-TS-TW` in a React + Tailwind project (check
  the exact URL on reactbits.dev first). Tune speed, intensity and colour to the DESIGN.md tokens so it reads native.
- **cinematicux** (`robonuggets/cinematic-site-components`, MIT, not part of the kit): 30 single-file GSAP + ScrollTrigger modules, no build step. The plain-HTML option.
- Eight more shadcn-style libraries (affectUI, Evil Charts, Bencho, Transitions.dev, Kobra, BoardUI, Arc UI, beUI),
  with licences and which to pick: [components.md](components.md).

## 3D
- **AnyMachine** (`apekshik/anymachine`): prompt or reference image → a working Blender machine (hinges, legs, hydraulics), via Blender MCP or headless Python.
- **Blueprint** (`Nyxera0x/blueprint`): a floor plan or sketch → a walkable Blender house. Fits land and building projects (model in Blender first).
- **Blender to Web** (`cth9191/blender-to-web`): a Blender asset → Three.js on the page, interactive. Pair with a three.js skill if you have one.
Clone on demand with `git clone --depth 1` into `~/.claude/design-kit/vendor/` (they're large); read the SKILL.md before running anything.
- **Rendering Blender on a rented GPU:** Meng To rendered eight clips on RunPod in about 70 minutes for about $1. It's paid and needs an account, so ask first.
