# ATLAS — Page Chief Tech Layer 1 - Atlas

Globe portfolio: projects from a Google Sheet, flown to one stop at a time along a timeline, each opening a project card.

Scope (`refactor/packages`): from one `index.html` (the whole codebase) → a clean split into `src/<node>/`, structured for further work, with a README per node. **Layer 1 split: built.**
Later: build the case-study page (design: [`docs/case-study/README.md`](../case-study/README.md)).

## States
```
[BOOT] ──CSV ok──▶ [MAP LOAD] ──load──▶ [FLYING] ──land──▶ [STOP] ──cta──▶ [CASE]
   │                  │                   ▲                  │               │
   └──fail──▶ [ERROR] ◀┘fail               └──scroll / rail / pin / list──────┘
                                                                  ┊
                                                         (planned) [STRIP]  ← case study template
```
- ERROR: sheet fetch fails or the map/WebGL can't start.
- Flags, not states: card hidden (× / Esc), tooltip shown, bad sheet rows (console warning).
- Mobile layout (≤760 px) lives in UI CSS; Reduce Motion timings live in CAMERA.

## Children
| Node | Path | SubFunctions | Type | Status |
|---|---|---|---|---|
| GLOBE | `src/globe/` | createMap, ready, setArc, pinFeatures, setStates | parent | built |
| UI | `src/ui/` | show, fillNow, buildRail, bindTip, fail | parent | built |
| CTRL | `src/ctrl/` | render, open, go (+ boot, inputs) | parent | built |
| CAMERA | `src/camera/` | baseZoom, slerp, ease, fly, land | parent | built |
| DATA | `src/data/` | loadProjects, parseCSV, toProject, datesOf, slug | parent | built |
| CASE | `src/case/` | initCase, openCase, exitCase, caseMode, weave | parent | built |

Outside `src/`: `projects/` (case-study media + `media.json`), `tools/` (`media.mjs` list generator, `check.mjs` helper checks), `.github/workflows/media.yml` (rebuilds `media.json` on push to main).
Shared files stay at the root: `index.html` (markup shell, loads `src/ctrl/main.js`) and `states.json` (the map style loads it by relative URL).
Each folder has its own node README. Entry: `src/ctrl/main.js` (ES modules, no build step; works on GitHub Pages).

## Merges
1. **Element builder**: STOP, FLYING DOM repeats
2. **Flight wrapper**: FLYING, STOP, CASE
3. **Date filter**: FLYING, STOP lookups
4. **Theme tokens**: every state, CSS↔map
5. **Label paint**: STOP, CASE labels
6. **Error message**: BOOT, MAP LOAD failures

## Parent
None (root).
