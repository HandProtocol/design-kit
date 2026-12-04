# Design systems for your own apps and backends

The goal: use getdesign.md to make **your own apps and their backends** better. The backends are
where design debt hides: admin consoles grow one screen at a time and drift. A DESIGN.md per app stops
the drift, because every later Impeccable pass reads it.

> **Local profile:** if `local/` exists in the kit, your team's real apps, paths and run commands are in
> `local/apps.md`. Read it instead of the placeholder table below.

## The apps (verify paths before using; they move)

Fill this in for your own team, in `local/apps.md` (git-ignored), not here:

| App | Where | DESIGN.md today | Run it locally |
|---|---|---|---|
| Product app (customer side) | `<path to repo>` (framework, domain) | none / at root / in `design/` | `npm run dev` → :3000, seed demo data; read its CLAUDE.md |
| Admin console | `<path to repo>` | covers which surfaces? | its README or handoff notes |
| Operator dashboard | `<path to repo>` | prose-only DESIGN.md (no Stitch front matter)? | its README |
| Client CMS admin (`/admin/`) | the shared template engine | none | the site template's own docs |

## The loop

1. **Capture what exists** (screens + measured tokens), logged in, on a local or staging build:
   ```bash
   # 1. a login flow saves the session (your app only; creds from env or a local file, never typed into chat or the repo)
   node $K/scout.mjs flow login.flow.json        # its last step can be {"saveStorage": "…"}: see scout.md
   # 2. capture the admin pages with that session
   node $K/scout.mjs capture http://localhost:3000/admin --storage ~/design-library/_state/<app>.json --no-robots --pages 15 --tags <app>,admin
   ```
2. **Read the screens** in the gallery. Note the drift: how many button styles, greys, radii, table looks.
   The `tokens-1440.json` frequency lists show it in numbers (e.g. 14 greys = drift).
3. **Pick a reference** (design-md.md table: `linear.app` or `cal` for consoles, `uber` for a mobility side, `stripe` for money screens).
4. **Write the app's DESIGN.md**: keep the brand (the app's colours, logo, type), adopt the reference's
   discipline (one grey ladder, one radius scale, one table style, status colours with a meaning each).
   Existing DESIGN.md: add front matter above it and extend, never rewrite.
5. **Audit against it**: `/impeccable audit <screen>` then `polish`, a screen family at a time
   (lists → detail → forms → settings). Recapture after, and compare in the gallery.
6. **Ship through each repo's own rules** (branch + PR, its deploy runbook; whoever owns the repo merges).

## Backend-specific rules

- Density is a feature in consoles: 13–14px body, 32–36px rows, tabular numerals for money and times.
- Every status colour means one thing across the app (and passes contrast as text, not only as a dot).
- Empty, loading and error states are screens: capture and design them too (a flow can reach them).
- Owners never type URLs or hunt for sections; the button is the step.
