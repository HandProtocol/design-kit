# DESIGN.md: the format and how to use getdesign.md

DESIGN.md is Google Stitch's plain-markdown design system: the file a design agent reads, the way
AGENTS.md/CLAUDE.md is the file a coding agent reads. getdesign.md (VoltAgent/awesome-design-md)
is a library of 84 of them, measured from real brands' sites. Impeccable reads a project's DESIGN.md
as context (`/impeccable document` writes one from code), so a good DESIGN.md makes every later
design pass on-brand.

## The shape (Stitch, `version: alpha`)

```yaml
---
version: alpha
name: <project>-design-system
description: one paragraph: the look, the mood, the one recognisable thing
colors:        # role names, not hue names: canvas, surface, ink, ink-muted, primary, on-primary, accent, hairline, semantic-*
typography:    # display, heading-1..3, body, body-lg, caption, button: fontFamily/fontSize/fontWeight/lineHeight/letterSpacing
rounded:       # xs sm md lg xl pill
spacing:       # xxs … huge (one scale)
components:    # button-primary, button-secondary, text-input, card, badge…; values reference tokens: "{colors.primary}"
---
```
Then prose sections in this order: **Overview · Colors · Typography · Layout · Elevation & Depth ·
Shapes · Components · Do's and Don'ts · Responsive Behavior · Iteration Guide** (getdesign files add
Known Gaps). The prose matters more than the YAML: it says what each token is *for* and what it is never for.

Read one finished file before writing one: `notion/` (warm, illustrated), `stripe/` (editorial
fintech), `linear.app/` (dense dark product), `airbnb/` (photo-led consumer), `claude/` (warm editorial).

## Picking references

`node $K/getdesign.mjs list <word>` filters by name, category and blurb. Useful pairings (a local profile maps them to your own surfaces in `local/surfaces.md`):

| Surface | Start from | Why |
|---|---|---|
| Admin consoles, operator tools, dispatch | `linear.app`, `cal`, `supabase`, `sentry` | dense, calm, keyboard-first, status colour with meaning |
| Booking and scheduling (customer booking pages, practitioners) | `cal`, `airbnb`, `notion` | clear slots, warm neutrals, one action per screen |
| Money and plans (billing, invoicing) | `stripe`, `mercury`, `wise` | tabular numerals, trust, restraint |
| Mobility and transport | `uber`, `tesla`, `airbnb` | map-first, big tap targets, bold black/white with one accent |
| Warm community and land | `notion`, `airbnb`, `clay`, `starbucks` | warmth, photography, soft surfaces |
| Dev and AI tools | `vercel`, `raycast`, `resend`, `claude` | precision, mono accents |

Blend, don't copy. Take the **structure** from one (type scale, spacing, component grammar) and the
**mood** from the client (their colours, their photographs, their words). Never two references' accents at once.

## Writing ours

1. `node $K/getdesign.mjs use <ref>` → `design/reference/<ref>.DESIGN.md` (reference only, never served).
2. If the app or site exists: `scout.mjs capture` it (our own apps: see our-apps.md) → `DESIGN.draft.md` with measured values.
3. Write `DESIGN.md` at the project root: measured values for what we keep, reference values for what we
   adopt, and the prose in our voice. Every colour has a role and a "never". Every component the app actually uses has an entry.
4. Hand it to `/impeccable` (`audit`, `polish`, `craft`) so the next pass builds against it.
5. If the project already has a DESIGN.md in another shape (prose-only, no front matter), **extend it**: add the
   Stitch front matter above the existing prose. Never rewrite the owner's prose.
