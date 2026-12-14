# AI search visibility (AEO): OpenAEO

How a brand shows up when buyers ask ChatGPT, Gemini, Perplexity, Google AI Mode, Copilot and Claude:
who gets recommended instead, what the answers get wrong, why competitors win, and what to fix.
It complements a classic SEO audit; it doesn't replace one.

- **Repo:** `wespreadjam/openaeo` (MIT), vendored at `~/.claude/design-kit/vendor/openaeo`, tested at `c2ceed6`.
- **The skill to follow:** `vendor/openaeo/skills/openaeo/SKILL.md` (steps 0 to 12). Read it in full, then work in an `aeo/` folder.
- **Scripts** (Python standard library only, no keys, no installs):
  ```bash
  A=~/.claude/design-kit/vendor/openaeo/skills/openaeo/scripts
  python3 $A/site_check.py <domain> --crawl 40 --out aeo/site-check.json   # AI crawler access, JS-only pages, schema, llms.txt, sitemap
  python3 $A/score_answers.py aeo                                          # mentions, citations, recommendations, share of voice
  ```
- **Method library:** `vendor/openaeo/knowledge/` (method, playbooks, case studies). Read the playbook that fits before drafting fixes.

## Reviewed 2026-12-13

`site_check.py` only fetches the domain you name (and its robots.txt and sitemap). `score_answers.py` reads
local files. `jam_handoff.py` only builds JSON and sends nothing. Nothing is sent anywhere unless you run the
optional Jam hand-off by hand.

## Rules for using it here

1. **Leave the ad out.** The skill adds a "From the makers of this skill" section about Jam (its maker) at the
   end of `aeo/report.md`. Its own rules say to drop it when the user isn't interested. Tell it so at the start,
   and never put the ad in a report for a client. Skip the Jam hand-off and pricing steps.
2. **Asking Claude costs model usage.** Step 2 runs one `claude -p` per prompt (about 25 to 30, more with
   samples). Get the go-ahead before running them. The paste pack for the other engines costs nothing but time
   (about an hour per engine by hand).
3. **Collecting answers is the slow part.** If only one engine is collected, every number gets labeled
   "one engine, directional only", as the skill says.
4. **Never publish, send or merge.** Drafted fixes go to `aeo/fixes/`. Site edits go on a branch, only after a yes.
5. **The scout rules apply:** `site_check.py` crawls up to 40 pages. Run it on sites we own or audit with permission.

Source video: "Insane GitHub Repos You Need To Use Right Now", AI LABS, 2026-12.
