# CASE — Page Chief Tech Layer 2 - (pending)

The case-study page opened by "View case study": one transition into a horizontal strip of the project's images, GIFs and videos.

Design: [`docs/case-study/README.md`](../../docs/case-study/README.md). Media rules: [`projects/README.md`](../../projects/README.md).

## States
```
STOP ──cta──▶ busy (1.5 s) ──▶ open (study = true) ──"← Atlas" / Esc / Next──▶ busy (1.5 s) ──▶ STOP
```
`caseMode()` = `globe | busy | open`. CTRL ignores wheel and arrows unless `globe`; while `open` the strip scrolls natively.

## Children
| Node | Path | SubFunctions | Type | Status |
|---|---|---|---|---|
| CASE | `./case.js` | initCase, openCase, exitCase, caseMode, build | leaf (for now) | built |
| WEAVE | `./weave.js` | weave | leaf | built |

How it works:
- **Open:** zoom via `fly()` 1.5 s; each frame `shift()` moves the centre so the site sits mid map-area (not `map.setPadding`: it throws on the globe in MapLibre 5.6). `.card.case` (1.0 s) + strip fade (1.0 s) in `src/ui/style.css`.
- **Strip:** `[gap = map + card] [media] [text blocks woven in] [Next project →]`; the card rides along via `translateX(-scrollLeft)`.
- **Media:** `projects/media.json` → `projects/<folder>/<file>`; no folder yet → placeholder photos (`ponytail:` marked, delete when every project has media).
- **Exit / Next:** strip fades, card glides back, camera flies out; Next = exit + `go(i + 1)`.

## Merges
1. **Flight wrapper**: STOP, CASE share `fly`

## Parent
[ATLAS](../../docs/architecture/ATLAS%20-%20CTL.md)
