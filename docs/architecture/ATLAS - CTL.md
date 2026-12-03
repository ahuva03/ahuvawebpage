# ATLAS — Page Chief Tech Layer 1 - Atlas

Globe portfolio: projects from a Google Sheet, flown to one stop at a time along a timeline, each opening a project card.

Scope (`refactor/packages`): from one `index.html` (the whole codebase) → a clean split into `src/<node>/`, structured for further work, with a README per node.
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
| GLOBE | `src/globe/` | createMap, graticule, arcLayer, arcVerts, pulse | parent | planned |
| UI | `src/ui/` | show, fillNow, buildRail, bindTip, fail | parent | planned |
| CTRL | `src/ctrl/` | boot, render, go, open, onInput | parent | planned |
| CAMERA | `src/camera/` | baseZoom, slerp, ease, fly, land | parent | planned |
| DATA | `src/data/` | loadProjects, parseCSV, toProject, dates | parent | planned |
| CASE | `src/case/` | openCase, buildStrip, exitCase | parent | planned (template, no code) |

Shared files stay at the root: `index.html` (markup shell, loads `src/ctrl/main.js`) and `states.json` (the map style loads it by relative URL).
Until the split lands, all code is still in `index.html`.

## Merges
1. **Element builder**: STOP, FLYING DOM repeats
2. **Flight wrapper**: FLYING, STOP, CASE
3. **Date filter**: FLYING, STOP lookups
4. **Theme tokens**: every state, CSS↔map
5. **Label paint**: STOP, CASE labels
6. **Error message**: BOOT, MAP LOAD failures

## Parent
None (root).
