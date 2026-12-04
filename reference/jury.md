# /jury on this machine

The jury skill is linked as `/jury` (`~/.claude/skills/jury` → vendored `awwwards-jury/jury`). Its
`SKILL.md` is the workflow; this page is just the local wiring.

- **Playwright** resolves from the working directory, so run the scripts from `~/.cache/design-kit`
  (its `node_modules/playwright` links to gstack's copy, whose Chromium is downloaded).
- **No sandbox:** `browser.mjs` in the vendored repo is patched (`--no-sandbox`, `chromiumSandbox: false`;
  `git -C ~/.claude/design-kit/vendor/awwwards-jury diff` shows it). A `getdesign.mjs update` that conflicts: re-apply it with `./install.sh --patch` (the script explains what the patch does).
  The Bash call needs `dangerouslyDisableSandbox: true`.
- **axe-core** comes from a pinned CDN copy checked against its sha384 (no install needed).
- **Evidence** goes to `~/design-library/_jury/<host>/` (shots/, audit.txt, scorecard.md), not into a repo.

```bash
cd ~/.cache/design-kit
J=~/.claude/design-kit/vendor/awwwards-jury/jury/scripts; H=~/design-library/_jury/<host>
node $J/shoot.mjs <url> --crawl --nav --out $H/shots       # one page: drop --crawl
node $J/audit.mjs <url> > $H/audit.txt                     # exit 1 = it found a FAIL, not a crash
```
Local builds: serve the **production** output (`node $J/serve.mjs <dist> --port 4400`), never a dev server.

**Scoring:** spawn a fresh subagent with only the "Critic brief" from
`vendor/awwwards-jury/jury/references/quality-bar.md` and the three paths (rubric, shots dir, audit.txt).
Never `calibration.md`, never the code or DESIGN.md. Jury estimate = critic overall + 1.1 (two-site calibration).
Bands: under 6.5 below Honorable Mention; 6.5–7.1 HM; 7.2+ Site of the Day range.

Re-score after fixes with a **new** critic that never sees the old card.
