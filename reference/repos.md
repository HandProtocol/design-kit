# The outside repos

`install.sh` fetches these at the exact versions in [catalog.json](../catalog.json), which also lists sizes. They are
not copied into this repo, and each keeps its own licence. The README has the same list as credits.

MIT, except Impeccable and the Google repos (Apache-2.0).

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
| ChromeDevTools/chrome-devtools-mcp | `chrome-devtools-mcp` | DevTools for agents: the CLI, MCP and their skills (Apache-2.0 at our version; newer releases are BSD-3-Clause) |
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

Not vendored (large; clone on demand): React Bits (`DavidHDev/react-bits`, MIT + Commons Clause: use it inside a site, never resell or bundle the components), AnyMachine (`apekshik/anymachine`),
Blender to Web (`cth9191/blender-to-web`), Blueprint (`Nyxera0x/blueprint`), video-shotcraft (`Vincentwei1021/video-shotcraft`, 208 MB, Apache-2.0),
motion-lab (`berlinify/motion-lab`, no licence: read only), Meng To's skills (`MengTo/Skills`, MIT,
134 MB: sparse-clone only the folders you need, see image-first.md).

## Where the ideas came from

- Source video: "Seriously, Watch This Before You Design Anything With Claude Again", Chase AI, 2026-11-29.
- Source video (pictures-first workflow): "How I Design Landing Pages With AI Now: Pictures First, Then Code", DesignCode (Meng To), 2026-12-03.
- Source video (Google tools): "Google's New Way Of Designing Using Claude Code Is Actually Insane", AI LABS, 2026-12-08.
- Source video (layered scroll): "Nano Banana 3 Just Changed Claude Web Design Forever", Nate Herk, 2026-12-09.
- Source video (AI search audit): "Insane GitHub Repos You Need To Use Right Now", AI LABS, 2026-12.
- Source post (films in code): @dyfwsammy on X, "8 GitHub repos" for cinematic video with Claude/Codex, 2026-12.
