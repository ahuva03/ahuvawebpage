# Case study page: proposed design

Status: **for review**, branch `feat/project-dets`. Prototype done (v10); no page code changed yet. Open questions below to settle in review.

## Intent

Hiring panels and clients open a project from the globe and see the **work done at the site**: a sequence of images, GIFs and
videos (3–15 per project) with the project's text alongside, which they scroll through at their own pace.

Build rule: reuse what `index.html` already has (`fly()`, `study`, `go()`, the card) and lean on the browser (CSS transitions,
native scrolling) over new JS.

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
2. **Open ("View case study"): one transition, nothing moves afterwards.** All three start together: the zoom runs **1.5 s**
   (existing `fly()` and its easing); the card fill and image fade-in run **1.0 s** (CSS transition), so the card and image land
   first, the camera 0.5 s later.
   - The camera **zooms into the location as today** (300x, pitch 75), the site centred in the map area left of the card.
   - The card **fills the full page height** in the **same position**: no sideways move, no width change. Its
     content (year, title, place, text) becomes the **first text block**.
   - The **first GIF/image** sits directly on the card's right edge (a ≈115 px strip of it shows until the visitor scrolls).
     It fades in over the same 1.0 s. No black fill.
3. **Strip.** The page is one horizontal strip:
   `[card text block] [first GIF/image] [image] [text block?] [video] … [end: next project]`. The map stays behind as the
   backdrop on the left and is covered as the strip scrolls over it.
   Media is full page height at natural proportions. Extra text blocks are full-height solid black panels, used only when
   there's text for them.
4. **Scroll by hand.** No auto-scroll. The strip is a **native horizontal scroller**: trackpad, swipe, arrow keys and smooth
   scrolling come from the browser; a vertical mouse wheel is turned sideways by one line. One thin **progress line** shows
   where you are (no counter).
5. **End.** The last panel offers **"Next project →"**: it exits the case and steps the timeline to the next stop (`go(i + 1)`);
   the visitor clicks "View case study" there to open it.
6. **Exit.** "← Atlas" / Esc: the card shrinks back to its small box and the strip fades (1.0 s) while the camera flies back
   out (1.5 s). No rewind of the strip first: it fades out, so its scroll position never shows.

## States

Today's `study` flag plus one `busy` flag. No other states.

```
globe ──cta──▶ busy (1.5 s) ──▶ open (study = true) ──"← Atlas" / Esc / Next──▶ busy (1.5 s) ──▶ globe
```

| State | Wheel / trackpad | Arrow keys |
|---|---|---|
| `globe` | next/previous stop (today) | next/previous stop |
| `busy` | ignored | ignored |
| `open` | scrolls the strip (native) | scroll the strip (native, strip has focus); Esc exits |

## Components modified (`index.html`)

| Area | Today | Change |
|---|---|---|
| `.card` CSS (`:67-73`) | `right: calc(24px + …)`, 300 px box | `right: calc(39px + 2cm + …)`; one `.card.case` class (snippet B) |
| card markup (`:114-121`) | year, title, place, coords, text, CTA | stays the first text block; CTA hidden in case mode |
| `study` flag (`:184`) | `true` while in the close-up | unchanged meaning; add `busy` next to it |
| CTA handler (`:501`) | `fly(…300x, pitch 75)` | same `fly()`, 1.5 s, after `map.setPadding()` (snippet A); adds `.case` to the card, fades the strip in |
| `fly()` (`:383`) | centres the target on screen | **unchanged**: the offset comes from map padding |
| `open()` (`:475`) | flies to a stop | also resets `map.setPadding({ right: 0 })` |
| `wheel` handler (`:487`) | always steps the timeline | returns early when `study` or `busy` (the strip scrolls itself) |
| `keydown` handler (`:494`) | arrows step the timeline, Esc hides card | arrows ignored when `study` or `busy`; Esc exits the case |
| `resize` handler (`:398`) | skips re-fit while `study` | unchanged: native scrolling re-measures itself |
| `toProject()` (`:151`) | reads `text` | also reads the new text-blocks column |
| **new** case section | – | strip `div` (native scroll), progress line, end panel |

**A: offset without touching `fly()`** (`fly()` moves the camera with `jumpTo`, which honours map padding)
```js
// cta
map.setPadding({ right: innerWidth - $('card').getBoundingClientRect().left });   // site centred left of the card
fly({ lat: shown.lat, lng: shown.lng, zoom: baseZoom(shown.lat) + Math.log2(300), pitch: 75 }, 1500, () => {});
// open() and exit
map.setPadding({ right: 0 });
```

**B: card fill as one class** (right edge and width never change, so nothing is measured or stored)
```css
.card { transition: top 1s, min-height 1s; }
.card.case { top: 0; min-height: 100vh; max-height: none; }
```

**C: native strip scrolling**
```css
#strip { display: flex; overflow-x: auto; scroll-behavior: smooth; }
```
```js
strip.onwheel = e => { strip.scrollLeft += e.deltaY; e.preventDefault(); };
```
When the transition ends, the card node moves into the strip as its first panel (after a transparent spacer as wide as the
map area), so it scrolls with the media. Exit moves it back.

```js
// index.html:501: today
$('cta').onclick = () => (land(), study = true, setStates([]), fly({ lat: shown.lat, lng: shown.lng,
  zoom: baseZoom(shown.lat) + Math.log2(300), pitch: 75 }, reduce ? 1800 : 2600, () => {}));
// proposed shape (names to be confirmed before implementation)
$('cta').onclick = () => openCase(shown);   // setPadding + fly (1.5 s) · card.case (1.0 s) · strip fades in (1.0 s)
```

## Data

**Media (PNG, GIF, MP4) lives in the repo**, one folder per project; it is **not** listed in the sheet.
**Text blocks live in the sheet**, in the project's existing row.

| source | what | example |
|---|---|---|
| repo `projects/<folder>/` | images, GIFs, MP4s for that project, in file-name order; the first file sits right of the card | `projects/shunya-farms/01-arrival.gif`, `02-site.png`, `03-build.mp4` |
| folder name | made from the title: lowercase, spaces → `-` | `Shunya Farms` → `shunya-farms` (rename the folder if the title changes) |
| sheet `text` (existing) | first text block (the card) | |
| sheet, new column | extra black text blocks, **spread evenly** between the media | one per line: `Heading \| paragraph` |

MP4s render as `<video autoplay muted loop playsinline>`, like GIFs.

## Calls made in this proposal (correct any)

- Timings: zoom 1.5 s, card fill + image fade 1.0 s, Reduce Motion included.
- Card and camera keep their own easings (CSS vs `fly()`'s `ease`); they no longer finish together, so no shared curve.
- Mobile (≤760 px): out of scope for the first version.

## Open questions

- **Q5. How does the page find a project's files?** GitHub Pages can't list a folder, so the page needs a list from somewhere:
  (a) ask GitHub's public API for the folder's contents when the case opens (no upkeep; limited to 60 requests/hour per
  visitor), (b) a small GitHub Action that writes `projects/media.json` on every push (no upkeep, adds a CI step;
  **recommended**), or (c) a hand-edited list (upkeep: that's back to touching code).
- **Q9. First-image strip:** with the card 39 px + 2 cm from the right, ≈115 px of the first image shows until the visitor
  scrolls. Keep, or rest the card further left so more of it shows?

## Resolved

- Media files in the repo, text blocks in the sheet.
- Card fills the height in place, 39 px + 2 cm from the right; one transition, no settle glide; zoom into the location stays;
  first GIF/image fills the right of the card.
- No auto-scroll; native scrolling, no custom glide loop.
- One progress line, no counter.
- Two states (`study`, `busy`), no rewind step on exit.
- `fly()` unchanged; offset via `map.setPadding()`; no extra easing maths.
- "Next project →" = exit + `go(i + 1)`.
- Text blocks spread evenly (no position syntax); folder name from the title (no `folder` column).

## Prototype

Template prototype (throwaway, placeholder photos): `case-study-v10.html`, served locally (not in the repo). It predates
the simplifications above (custom glide loop, counter, matched easing), so treat it as a picture of the look, not the code.
