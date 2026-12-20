# scout: the Mobbin-style library

Mobbin is a paid library of screenshots of real apps, organised by screen pattern and by flow.
scout builds our own version from the web: any site, any flow, kept on this machine and browsable in one gallery.

## Commands

`$K` is the kit's `scripts` folder (SKILL.md gives the path). First time: `$KIT/install.sh --playwright`.
Open the gallery, `~/design-library/index.html`, with `open` on a Mac, `xdg-open` on Linux or `start` on Windows.

```bash
node $K/scout.mjs capture <url> [--pages 8] [--widths 1440,390] [--tags a,b] [--name "label"]
                                [--flow f.json] [--storage state.json] [--delay 1200] [--full-max 9000]
                                [--no-crawl] [--no-tokens] [--no-robots] [--out ~/design-library]
node $K/scout.mjs flow <f.json> [--storage state.json] [--tags …]
node $K/scout.mjs list
node $K/scout.mjs index          # rebuild the gallery after moving or deleting captures
node $K/design-md.mjs <capture-dir> [--out DESIGN.md]   # regenerate the draft
```

**A capture** crawls the same origin for one page of each type (`/`, `/pricing`, `/blog/*`), at
most `--pages` (hard cap 40), with a delay between pages and robots.txt honoured. For each page and
width it saves the first screen and the full page (cut at `--full-max` px), tagged with patterns. On the
home page it measures tokens (`tokens-<w>.json`: frequency-ranked colours, type scale, spacing, radii,
shadows, fonts and @font-face, breakpoints, `:root` props, plus area-weighted colour roles and the
visual CTAs) and writes `DESIGN.draft.md`.

**Pattern tags** (heuristic, from the DOM): login, signup, newsletter, form, search, pricing, commerce,
booking, calendar, dashboard, faq, modal, gallery, video-hero, map, carousel, canvas, gsap,
smooth-scroll, testimonials, content, 404. Add your own with `--tags`.

## Flows

A flow is a journey, one screen per step, read left to right in the gallery's Flows view:
```json
{
  "name": "book a visit",
  "start": "https://example.com/",
  "widths": [390, 1440],
  "steps": [
    { "click": "text=Book", "label": "booking opens" },
    { "click": "[data-day='2026-12-12']", "label": "pick a day", "optional": true },
    { "scroll": 600, "label": "times" },
    { "fill": { "input[type=email]": "scout@example.com" }, "label": "details", "shot": true },
    { "goto": "/pricing", "label": "pricing" }
  ]
}
```
Step keys: `goto` (relative ok), `click`, `hover`, `fill` {selector: value}, `select`, `press`
(e.g. "Enter"), `scroll` (px), `wait` (ms), `waitFor` (selector), `full` (full-page shot),
`shot: false` (no screenshot), `optional` (keep going if it fails; otherwise the flow stops there and
says so), `label`, `settle` (ms before the shot), `saveStorage` (path; writes the logged-in session).
Selectors are Playwright's: `text=Sign up`, `role=button[name="Next"]`, CSS.
A `fill` value of `"$NAME"` reads the environment variable, so passwords never sit in a flow file.

**Third-party sites:** stop before any submit. No accounts, no messages, no bookings, no purchases.
**Our own apps:** a login flow ending in `{"saveStorage": "~/design-library/_state/<app>.json"}`
(0600, outside every repo), then `capture … --storage` that file.

## The library

`~/design-library/<host>/<date>/`: `capture.json`, `shots/`, `flow/`, `tokens-*.json`,
`DESIGN.draft.md`. `index.html` + `library.json` at the root. The gallery has a grid (desktop/mobile),
a Flows view, pattern chips, search across names/tags/fonts/titles, and a detail view with full-page
zoom. It's plain files, so `xdg-open ~/design-library/index.html` works with no server.

## Using captures well

- Collect by **pattern**, not by site: capture five booking flows, then compare them in the Flows view before designing ours.
- A capture is evidence for a decision. Write the decision (and its source capture) into the project's DESIGN.md or plan, not just the screenshot.
- Recapture our own surfaces after a redesign and keep both dates. That's the before/after.
