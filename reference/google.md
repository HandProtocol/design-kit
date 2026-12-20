# Google's design and testing tools

Added 2026-12-08 from "Google's New Way Of Designing Using Claude Code Is Actually Insane" (AI LABS, 2026-12-08).
All five are Apache-2.0 at the versions in `catalog.json` (Chrome DevTools moved to BSD-3-Clause in later releases).
`install.sh --only gemini-design` or `--only codebase-design` fetches the vendored ones into `~/.claude/design-kit/vendor/`.

| Tool | What it is for | Installed how |
|---|---|---|
| **Chrome DevTools MCP + CLI** | Test a site in real Chrome: speed (LCP, CLS, INP) on a throttled phone, Lighthouse (accessibility, best practices, SEO), console errors, network, screenshots, clicks | `npm i -g chrome-devtools-mcp` (CLI `chrome-devtools`); MCP `chrome-devtools` at user scope with `--no-usage-statistics`; skills `chrome-devtools-cli`, `debug-optimize-lcp`, `a11y-debugging` in `~/.claude/skills/` |
| **Modern Web Guidance** | 200+ current guides from the Chrome team (with Edge and Firefox): dialogs, forms, dark mode, view transitions, Core Web Vitals, accessibility. Look a pattern up before writing it from memory | `npx modern-web-guidance@latest install` (Node 22+); then it runs `npx -y modern-web-guidance@latest search "<query>"` |
| **Gemini Frontend Design** | Picks one look from what the site is about and carries it through type, colour, pictures and motion; bans the usual AI tells; screenshots its own work on a laptop and a phone | vendored only: `vendor/gemini-demolab/skills/gemini-frontend-design/SKILL.md`. Read it and follow it for a new site. Every test site came out with the same huge headline and font, so steer it with the brand |
| **extract-design-md** (Stitch) | Writes a DESIGN.md from a codebase or a live URL; marks what it cannot see as unknown | vendored only: `vendor/stitch-skills/plugins/stitch-design/skills/extract-design-md/SKILL.md`. Our `scout.mjs` already measures live sites; use this for a codebase |
| **design.md lint** | Checks a DESIGN.md: contrast of text on its background, a missing main colour, broken references | `npx -y @google/design.md lint DESIGN.md`; `diff A.md B.md` compares two |

## Test a site (the fast path)

The browser needs `dangerouslyDisableSandbox: true` on the Bash call. Set `CHROME_DEVTOOLS_MCP_NO_USAGE_STATISTICS=1` so nothing reports usage to Google. Page ids are positional (`1`), options are `--flags`.

```bash
export CHROME_DEVTOOLS_MCP_NO_USAGE_STATISTICS=1
OUT=/path/to/scratch
chrome-devtools start --headless=true --isolated=true
chrome-devtools navigate_page 1 --url "https://example.com/"
chrome-devtools lighthouse_audit 1 --device mobile --outputDirPath $OUT/lh-mobile   # a11y, best practices, SEO (no speed)
chrome-devtools emulate 1 --networkConditions "Slow 4G" --cpuThrottlingRate 4 --viewport "390x844x3,mobile,touch"
chrome-devtools performance_start_trace 1 --reload true --ignoreCache true --filePath $OUT/trace.json.gz   # LCP, CLS, insights
chrome-devtools performance_analyze_insight 1 NAVIGATION_0 LCPBreakdown   # or LCPDiscovery, RenderBlocking, ModernHTTP, CLSCulprits
chrome-devtools list_console_messages 1 --types error
chrome-devtools take_screenshot 1 --fullPage true --filePath $OUT/phone.png
chrome-devtools stop
```

Targets: LCP under 2.5 s on the throttled phone, CLS under 0.1, no console errors, Lighthouse accessibility 100.

**Privacy.** The performance trace asks Google's CrUX API for real-user data about the URL. That is fine for public sites. For a local or private URL, start with `chrome-devtools start --no-performance-crux`. Signed-in pages: use a separate `--sessionId` and our own apps only (rule 4).

**In a session with the MCP connected** the same tools are `mcp__chrome-devtools__*`. The MCP only appears after Claude Code restarts.

## Where it fits with the rest of the kit

- **/jury** scores the look blind; DevTools measures speed and correctness. Run both before calling a page done.
- **Before writing UI**, the `modern-web-guidance` skill looks the pattern up. Once installed, it triggers on its own. In a project's CLAUDE.md, the video's two lines make it a habit: "Before writing HTML, CSS or client-side JS, search modern-web-guidance for the pattern. Follow its guide over training memory."
- **Gemini Frontend Design** sits beside Taste Skill and Hallmark as a third builder for new sites. It is not installed, so it does not fight `/impeccable` over triggers.
