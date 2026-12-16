# CASE — Page Chief Tech Layer 2 - (pending)

The case-study page opened by "View case study": one transition into the project's card + an album of its images, GIFs and videos.

Design: [`docs/case-study/README.md`](../../docs/case-study/README.md). Media rules: [`projects/README.md`](../../projects/README.md).

## States
```
STOP ──cta──▶ busy (3.5 s) ──▶ open ──"← Atlas" / Esc──▶ busy (3.5 s) ──▶ STOP
```
`caseMode()` = `globe | busy | open`. CTRL ignores wheel and arrows unless `globe`; while `open` the strip scrolls natively.

## Children
| Node | Path | SubFunctions | Type | Status |
|---|---|---|---|---|
| CASE | `./case.js` | initCase, openCase, exitCase, caseMode, page, album, spacers, swap | leaf | built |

How it works:
- **Open:** zoom via `fly()` 3.5 s; each frame `shift()` moves the centre so the site sits mid map-area (not `map.setPadding`: it throws on the globe in MapLibre 5.6). `.card.case` fill (3 s) in `src/ui/style.css`.
- **Page = the card:** in case mode `.card` is one white block a screen wide: `.text` (title, meta, description, texts 1–3) on the left, `--cw` wide, scrolls on its own; `.album` absolutely placed on the right (`left: var(--cw); right: 0`). On open the card grows up, down, left (text column) and right (album) in one 3 s fill (`right`, `width`, `padding-right` transitions); the carousel (`.reel`) fades in on the white 1.5 s in (1 s fade).
- **Strip:** only spacers `[card's right edge][100vw − --cw]` for the scroll range; the card rides along via `translateX(-scrollLeft)` and stops flush left.
- **Album:** `.album` = the card's right half; `.reel` inside = the carousel: one media at a time, whole (contain), crossfade 0.8 s every 4 s, loops; ‹ › and dots jump and restart the timer.
- **Card (case):** texts 1–3 appended to `.text` and typed in with the card's retype (complete at once on a Next swipe); removed on exit. Wheel over the card is passed to the strip (the card is a fixed layer above it) until the card is frozen left; then a vertical wheel reads the text column.
- **Next project →:** `#next`, fixed bottom left in magenta, shown only once scrolled to the end (`body.atend`). With a next stop it swipes straight into that case (`swap`): `[gap][page copy][next page copy]` slides one screen left (0.9 s), then the strip returns to its spacers at their end with the real card frozen left; the timeline moves on quietly via `on.step` (no flight). On the last stop it reads "← Back to Atlas".
- **Dots:** title magenta (`--accent`).
- **Media:** `projects/media.json` → `projects/<folder>/<file>`; no folder yet → an empty album (white).
- **Exit:** strip fades, card glides back, camera flies out (from the current project, also after a swipe).

## Merges
1. **Flight wrapper**: STOP, CASE share `fly`

## Parent
[ATLAS](../../docs/architecture/ATLAS%20-%20CTL.md)
