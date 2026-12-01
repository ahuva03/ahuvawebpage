# Case study page: proposed design

Status: **for review**, branch `feat/project-dets`. Prototype done (v10); no page code changed yet. Open questions below to settle in review.

## Intent

Hiring panels and clients open a project from the globe and see the **work done at the site**: a sequence of images, GIFs and
videos (3–15 per project) with the project's text alongside, which they scroll through at their own pace.

## The experience

```
1. Globe stop                  2. Click: one transition                       3. Scroll by hand (→)
┌────────────────────────┐     ┌─────────────────────────────────┬──────┬─┐   ┌──────┬────────┬──────┬────────┐
│              ┌──────┐  │     │                                 │      │f│   │ TEXT │  img   │ TEXT │  img   │
│      ●       │ card │  │ ──▶ │  camera zooms into the location │ TEXT │i│──▶│      │        │ block│        │
│              └──────┘  │     │  (as today), site centred in    │ (the │r│   │      │        │      │        │
│ ═════ timeline ═════   │     │  the map area left of the card  │ card)│s│   └──────┴────────┴──────┴────────┘
└────────────────────────┘     └─────────────────────────────────┴──────┴─┘
 card 39 px + 2 cm from right   card fills the height in place;   first image starts at the card's right edge
```

1. **Globe stop.** The card rests **39 px + 2 cm** (CSS `calc(39px + 2cm)`, ≈115 px) from the right edge (live page today: 24 px).
2. **Open ("View case study"): one transition, nothing moves afterwards.** The zoom runs **1.5 s**; card fill and image fade-in run **1.0 s**, all
   starting together on the **same easing curve** (`cubic-bezier(.25,.1,.25,1)`), so the card and image land first, the camera 0.5 s later.
   - The camera **zooms into the location as today** (300x, pitch 75), the site centred in the map area left of the card.
   - The card **fills the full page height** in the **same position**: no sideways move, no width change. Its
     content (year, title, place, text) becomes the **first text block**.
   - The **first GIF/image** sits directly on the card's right edge (a ≈115 px strip of it shows until the visitor scrolls).
     It fades in over the same duration. No black fill.
3. **Strip.** The page is one horizontal strip:
   `[card text block] [first GIF/image] [image] [text block?] [video] … [end: next project]`. The map stays behind as the
   backdrop on the left and is covered as the strip scrolls over it.
   Media is full page height at natural proportions. Extra text blocks are full-height solid black panels, used only when
   there's text for them.
4. **Scroll by hand.** No auto-scroll. Wheel/trackpad (vertical or horizontal), arrow keys and swipe move the strip, eased so it
   glides. A counter (`03 / 10`) and a thin progress line show where you are.
5. **End.** The last panel offers **"Next project →"**.
6. **Exit.** "← Atlas" / Esc glides back to the start, the card shrinks back to its small box, the strip fades and the camera
   flies back out, all over the same duration, to the base view.

## States

```
globe ──cta──▶ opening ──(1.5 s)──▶ open (hand scroll only) ──"← Atlas" / Esc──▶ rewinding ──▶ closing ──▶ globe
```

| State | Wheel / trackpad | Arrow keys |
|---|---|---|
| `globe` | next/previous stop (today) | next/previous stop |
| `opening` / `rewinding` / `closing` | ignored | ignored |
| `open` | moves the strip | move the strip; Esc exits |

## Components modified (`index.html`)

| Area | Today | Change |
|---|---|---|
| `.card` CSS (`:67-73`) | `right: calc(24px + …)`, 300 px box | `right: calc(39px + 2cm + …)`; adds a full-height "case" variant; the height change runs for the zoom's duration and easing, same edges |
| card markup (`:114-121`) | year, title, place, coords, text, CTA | stays the source of the first text block; CTA hidden in case mode |
| `study` flag (`:184`) | `true` while in the close-up | becomes the state above |
| CTA handler (`:501`) | `fly(…300x, pitch 75)` | same flight, centring the site in the map area left of the card; fills the card's height in place and fades the strip in, all on one duration + easing |
| `fly()` (`:383`) | centres the target on screen | needs an offset so the site lands in the middle of the left map area |
| `wheel` handler (`:487`) | always steps the timeline | steps the timeline only in `globe`; moves the strip in `open` |
| `keydown` handler (`:494`) | arrows step the timeline, Esc hides card | arrows move the strip in `open`; Esc exits the case |
| `resize` handler (`:398`) | skips re-fit while `study` | also re-measures the strip |
| `toProject()` (`:151`) | reads `text` | also reads the new text-blocks column |
| **new** case section | – | first-media panel, track of panels, counter, progress line, end panel, glide loop |

```js
// index.html:501: today
$('cta').onclick = () => (land(), study = true, setStates([]), fly({ lat: shown.lat, lng: shown.lng,
  zoom: baseZoom(shown.lat) + Math.log2(300), pitch: 75 }, reduce ? 1800 : 2600, () => {}));
// proposed shape (names to be confirmed before implementation)
$('cta').onclick = () => openCase(shown);   // one transition: fly in (as today) + card fills height in place + strip on its right
```

## Data

**Media (PNG, GIF, MP4) lives in the repo**, one folder per project; it is **not** listed in the sheet.
**Text blocks live in the sheet**, in the project's existing row.

| source | what | example |
|---|---|---|
| repo `projects/<folder>/` | images, GIFs, MP4s for that project, in file-name order; the first file sits right of the card | `projects/shunya-farms/01-arrival.gif`, `02-site.png`, `03-build.mp4` |
| sheet `text` (existing) | first text block (the card) | |
| sheet, new column | extra black text blocks | one per line: `Heading \| paragraph` |

## Calls made in this proposal (correct any)

- Open/close: zoom 1.5 s, card fill + image fade 1.0 s, Reduce Motion included; scroll glide unchanged.
- "Next project →" closes this case and opens the next stop's case directly.
- MP4s play muted, looping, inline (like GIFs).
- Mobile (≤760 px): out of scope for the first version.

## Open questions

- **Q5. How does the page find a project's files?** GitHub Pages can't list a folder, so the page needs a list from somewhere:
  (a) ask GitHub's public API for the folder's contents when the case opens (no upkeep; limited to 60 requests/hour per
  visitor), (b) a small GitHub Action that writes `projects/media.json` on every push (no upkeep, adds a CI step), or
  (c) a hand-edited list (upkeep: that's back to touching code).
- **Q6. Where do sheet text blocks sit between images?** Spread evenly, or pinned to a position (e.g. `after 3 | Heading |
  paragraph`)?
- **Q7. Folder name per project:** derived from the title (`Shunya Farms` → `shunya-farms`), or a new `folder` column?
- **Q9. First-image strip:** with the card 39 px + 2 cm from the right, ≈115 px of the first image shows until the visitor
  scrolls. Keep, or rest the card further left so more of it shows?

Resolved: media files in the repo, text blocks in the sheet · end of strip = "Next project →" · card fills the height in place,
39 px + 2 cm from the right, same spot when it fills the height · one transition, no settle glide · no auto-scroll · zoom into the location stays · first GIF/image fills the right of the card.

## Prototype

Template prototype (throwaway, placeholder photos): `case-study-v10.html`, served locally by the brainstorm preview server (not in
the repo).
