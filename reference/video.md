# Films and videos made in code

Eight repos that turn a coding agent into a film studio: no video-generation credits, every frame drawn by
code (Canvas, WebGL, three.js, Remotion, Blender Python) and rendered to MP4 locally.
From @dyfwsammy's list on X (2026-12). They are experimental add-ons: `node $K/doctor.mjs` shows
what each needs, `$KIT/install.sh --only cinecode` fetches one into `~/.claude/design-kit/vendor/`. Read a repo's
SKILL.md before running anything.

They don't all work the same way. Most draw everything in code. **marketing-videos** uses code to cut and
assemble AI-generated footage, and that footage costs money (ask first).

## Which one

| You want | Use | Engine | Folder |
|---|---|---|---|
| A short film, ad or music video from one idea, with a guided Q&A, look board, drafts and a mastered MP4 | **cinecode** | one `film.html` (Canvas/three.js + Web Audio), or three.js per shot | `cinecode` |
| Motion graphics, kinetic type, a 1–3 min explainer with a story, pixel/retro + chiptune, demoscene FX, or a breakdown of a reference video | **every-frame-is-code** (skill name `motion-kit`) | `draw(ctx, t)`, headless Chrome → MP4 | `every-frame-is-code` |
| A product promo built from a site's **real pages**: 124 shot recipe cards, beat sync, SFX | **video-shotcraft** | Remotion | `video-shotcraft` (on demand, 208 MB) |
| A launch film: motion derived from a reference film, a real 3D device, AI B-roll | **marketing-videos** | Remotion (+ Higgsfield footage, paid) | `marketing-videos` |
| A fact-checked brand/history film that escalates, with an **original synthesized score** and a layout QA gate | **cinematic-video** | Remotion + numpy score | `cinematic-video-skill` |
| "The video looks cheap / AI-made", cutting to music, editing **real footage** (trim, jump-cut, captions) | **video-motion-craft** | Remotion + FFmpeg/Whisper | `video-motion-craft` |
| Remotion, Motion Canvas and Satori side by side, plus footage skills (analyze, transcribe, highlights) | **motion-lab** (no licence: read, don't copy) | Remotion / Motion Canvas | `motion-lab` (on demand) |
| A **3D cinematic film in Blender** driven from Python: models, materials, light, camera, edit, grade, mix | **escapement** (one film, a reference not a tool) | Blender headless + numpy/ffmpeg | `escapement` |

For short brand pieces start smaller: **Animate** ([motion.md](motion.md)), or **HyperFrames** if its
`/hyperframes` skills are already installed (not part of the kit).

## Notes per repo

- **cinecode** (MIT). Two modes: Quick (one HTML file, up to ~3 min, about 3 approvals) and Film (six gated
  steps: style frame, animatic, three.js, layered sound). Masters to −14 LUFS. **Its SKILL.md registers
  hooks** (UserPromptSubmit, PreToolUse, Stop) that run `scripts/guard.py`, a stage gate, while the skill is
  loaded. It writes a cache to `~/.cinecode/`. Read `scripts/hook.cjs` and `guard.py` before linking it into
  `~/.claude/skills`. A narrator is optional and uses your own TTS key.
- **every-frame-is-code** (MIT). The best set of rules here: numbered docs `00-agent-brief.md` →
  `17-demoscene.md` (easing, transitions, montage, kinetic type, audio sync, three.js, render QA, long form).
  `node render/analyze.mjs ref.mp4 out/` writes a shot/pace/cut report with contact sheets. Needs Node, Chrome, ffmpeg.
- **video-shotcraft** (Apache-2.0). Gallery of all shots: vincentwei1021.github.io/video-shotcraft. Sister
  repos from the same author: `video-talkcraft` (voiceover-synced explainers) and `anything2explainer`
  (topic → narrated explainer). Clone with `--filter=blob:limit=512k` to skip the demo videos.
- **marketing-videos** (MIT). Case studies in `docs/case-studies/`. Five skills in `.claude/skills/`
  (`motion-from-reference`, `device-3d-stage`, `ai-cinematic-broll`, `video-audio-stack`,
  `remotion-marketing-video`). The 3D-device and motion-from-reference methods work without paid footage.
- **cinematic-video** (MIT). `template/` builds a film with one command (`tools/build.sh`); `timeline.json`
  drives both picture and score. Text fully revealed by 40–60 % of a scene, then a 3–5 s hold.
- **video-motion-craft** (MIT). Case law from real redos: `references/motion-laws.md`,
  `shot-vocabulary.md` (157 named techniques), `beat-sync.md` (≤3 frame error), `review-checklist.md`.
  Worth reading before **any** video build, whichever engine.
- **motion-lab** (no licence file, so all rights reserved by default). Learn from it; don't copy its code into our work.
- **escapement** (MIT code; audio keeps Mixkit/Freesound licences and isn't in the repo). One agent per act,
  a director agent critiques, `tools/gpu_guard.py` allows one render at a time, `tools/exposure_check.py`
  scores stills. Paths assume Windows; adjust for Linux.

## Shared rules

1. **Plan before frames.** Beats and timing as data first, then two stills for approval, then the build.
2. **Check the frames, not the code.** Render contact sheets / extracted frames and look at them. Most
   "cheap AI video" faults (linear easing, everything entering at once, opacity-only fades, silence) only
   show up there.
3. **Music:** code-made (cinecode Web Audio, cinematic-video numpy, motion-kit chiptune) or a track you
   hold a licence for. Never a stock track we can't name the licence of.
4. **Remotion licence:** free for individuals and small teams; larger companies need a company licence.
   Check before client work at scale.
5. **Paid steps ask first:** AI footage (Higgsfield etc.), cloud TTS, GPU rental.
6. A video on a web page still needs a reduced-motion still and captions for any speech.
