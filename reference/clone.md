# Clone and remix (cth9191/site-clone)

Set up with `$KIT/install.sh --only clone --link-skills --playwright`. That links `/clone-site`, `/remix-site`
(+ internal `dom-clone`, `shader-extract`), from
`~/.claude/design-kit/vendor/site-clone/skills/`.

`/clone-site <url>` measures the live page in a real browser (surface-map, motion-probe, tokens-probe),
writes `TEARDOWN.md` with every effect's exact runtime parameters tagged CONFIRMED / OBSERVED / INFERRED,
rebuilds it, and proves the rebuild with a pixel diff at 1440/768/390. `--analyze-only` stops after the
teardown: a few minutes for "how did they build this?". Then `/remix-site <clone-dir>`: tokenize →
re-skin with our brand → three directions (subtle/medium/big) → tweak panel.

**How we use it**
- Teardowns freely: `--analyze-only` is the best "how is this effect done" tool we have (it reads
  `ScrollTrigger.getAll()`, WAAPI keyframes, Lenis options; no guessing from minified bundles).
- Full clones only as a **private template** for a remix, kept outside the repo (`~/design-library/clones/`).
  What ships is the remix: our structure choices, the client's copy, photos and colours. Never the original's
  copy, images, logo or signature effect (same rule as Taste Skill's "Never" list).
- The probes need a browser tool; use Playwright with `--no-sandbox` (see `scripts/lib/browser.mjs`).
