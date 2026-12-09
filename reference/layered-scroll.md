# Layered scroll: split one photo into depth layers (Nano Banana 3)

Added 2026-12-09 from "Nano Banana 3 Just Changed Claude Web Design Forever" (Nate Herk, 2026-12-09).

A flat photo reads flat. Split the same photo into layers (sky, skyline, the subject, a prop in front),
move each layer at its own speed as the page scrolls, and slide the headline in between them, so the
subject stands in front of the words. That depth is what makes these pages feel made, not templated.

## What the video shows

- **Unstack:** Google's image model Nano Banana 3 turns one photo into separate transparent PNG layers
  that line up to the pixel. It runs in Google AI Studio, or from Claude Code with an AI Studio API key.
- **Change one layer only:** a golden-hour or aurora sky, a different dress colour, lights on in a house, with
  nothing else touched.
- **Consistency:** a product (or a face) stays the same across new angles and colourways made from a few
  phone photos. His rule: base it on the real product, and don't fake it.
- His claims, not checked here: output up to 8K; "not the cheapest model, not expensive either".
- His **Scrollcraft** skill bakes in the motion (layers at different speeds, text behind the subject, text
  that fades in, small hover touches). It is free behind a Skool community sign-up, so it is **not vendored**.
  This kit covers the same ground with the pieces below.

## The pieces

| Need | Use |
|---|---|
| Split a **real** photo (a person, a product, the client's own place) into layers | `scripts/unstack.mjs` (this kit): `split`, `check`, `preview` |
| Invent a **whole new** layered world (scenes that don't exist), 5 or 6 scroll chapters | Google's `nano-banana-parallax` skill, vendored: `vendor/gemini-demolab/skills/nano-banana-parallax/SKILL.md`. Read it and follow it |
| The scroll stage, contrast QA on text over photos | the same Google skill: its section 4 (stage) and `qa_capture.mjs` (contrast) |
| Scroll-driven animation done the current way | `modern-web-guidance` (search "scroll-driven animations"), `cinematicux` for ready GSAP effects |
| Speed and the final score | Chrome DevTools (LCP on a throttled phone, [google.md](google.md)), then `/jury` |

Install once: `./install.sh --nano-banana` (the pipeline's `sharp` and `@google/genai`).

## When it fits

A photo-led site where **one strong photo carries the brand**: a person, a product, a place. Give it **one
layered hero**, and at most one more layered moment further down. The rest of the page is ordinary sections.
The full six-chapter scroll story is for showpieces only. Taste Skill's rule still holds: the kind of site
decides how much effect it gets.

## The method

**0. Key and cost.** AI Studio, key button, create an API key, add billing for the paid model. Put
`GEMINI_API_KEY=` in a `.env` **outside the repo** and run with `node --env-file=<that .env>`. Never put the key
in a page, a commit or chat. Each layer is one paid image call. `split` without `--confirm-spend` only prints the
plan, the prompts and the number of calls. **Ask the owner before spending.**

**1. Plan the layers before any call,** back to front:

| Layer | Holds | Moves |
|---|---|---|
| plate (opaque) | the far scene with everything in front removed and the gap filled | slowest |
| mid (transparent) | the middle distance: a skyline, trees, a wall | slow |
| *title* | the headline, in HTML, not in the picture | between mid and subject |
| subject (transparent) | the person or product | faster |
| near (transparent) | a prop close to the lens: a sign, a microphone, leaves | fastest |

Mark the **open copy pocket**, a calm area big enough for the headline and its last line. **Plan the phone
too.** A 16:9 split rarely survives a 9:16 crop. Either set `object-position` per layer at each breakpoint,
or split a second, portrait photo for phones.

**2. Split.**
```bash
node $K/unstack.mjs split photo.jpg --out design/layers/hero \
  --layer "plate|opaque|the sky, hills and city, with the person and everything in front removed" \
  --layer "skyline|transparent|the city skyline and palm trees only" \
  --layer "person|transparent|the woman, her wings and her clothes" \
  --layer "sign|transparent|the hand-lettered sign she holds" \
  --keep-original person,sign          # dry run first; add --confirm-spend once the owner says yes
```
The photo is centre-cropped to the nearest supported ratio (`--ratio` to choose). Layers come out as
`00-plate.png`, `01-skyline.png` and so on, plus `manifest.json`. Made a layer by hand in AI Studio or Photoshop?
Pass `--raw person=file.png` and that layer costs nothing.

**3. Check, offline.** `node $K/unstack.mjs check design/layers/hero` (exits 1 on any failure) measures:
- **Drift:** do a layer's solid pixels match the photo? A model that redrew or nudged the subject fails here. Re-roll it, or use `--keep-original`.
- **Ghost:** does the plate still show what was cut out? If it does, parallax reveals a double. Re-roll the plate.
- **Recomposed:** the stack put back together against the photo. It also writes `work-recomposed.png` to look at.

**4. Preview.** `node $K/unstack.mjs preview design/layers/hero` writes `preview.html`, with a toggle and a
depth slider per layer, a scroll slider and pointer parallax. Hover a layer's name to see it alone (look at hair
and wing edges there). Note the depths that feel right; they go into the build.

**5. Build the stage.** Follow section 4 of Google's skill: a fixed stage, a shared overscan box (6-10%) so
edges never show, every transform a pure function of scroll progress, pointer parallax off on
`pointer: coarse` and under `prefers-reduced-motion`. Reduced motion gets the still, stacked photo, which
already looks finished. Put the headline in HTML at a z-index between two layers, and keep it readable.

**6. Weight.** Full-size PNG layers are megabytes each. Export WebP or AVIF at 1280, 1920 and 2560 wide with
`srcset`, and trim transparent layers that cover little. The plate is usually the LCP image: preload it with
`fetchpriority="high"`. Targets: hero layers about 1.5 MB on a phone, LCP under 2.5 s on throttled 4G.

**7. QA.** Google's `qa_capture.mjs` for text contrast over the photo (`--cover-allow-busy-bg` for the tucked-in
cover title only), Chrome DevTools for speed, `/jury` for a blind score.

## Rules for real people and real products

1. **The person agreed** to have their photos split, recoloured and animated on this site.
2. **Faces and bodies come from the photo.** Use `--keep-original` on every person layer. The model only
   draws the outline (alpha), never the face. Never ask for new angles, poses or outfits of a real person
   without asking them.
3. **No made-up scenes passed off as real.** A painted sky or glitter reads as art direction. Putting someone at a place, an
   event or beside a person they weren't with reads as a record. Don't.
4. **Products:** only colourways and angles that exist. Upscaling and relighting are fine if the product
   still looks like itself (his words: "it's going to be based off your real product").
5. The kit's Rules 1-3 still apply. **The owner's photos, the owner's words.**
