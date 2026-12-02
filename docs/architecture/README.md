# Architecture: 1:n layer tree

How `index.html` breaks down: the whole page at the root (1), its smallest reusable components at the leaves (n), one layer at a time.
This is the analysis behind the `refactor/packages` split. No code has moved yet.

Line refs point to `index.html` at `53e0413`.

---

# Page Chief Tech Layer 1 - **Atlas**
*(title proposed)*

### State Machine
```
[boot] ──CSV ok──▶ [flying] ──land──▶ [stop] ──cta──▶ [case]
   │                  ▲                  │               │
   └─fail─▶ [no data] └──go / open───────┴───────────────┘
```

### Tree
```
              ┌───────┐
              │ ATLAS │
              └───┬───┘
 ┌──────┬────────┼───────┬──────┐
GLOBE   UI     CTRL   CAMERA  DATA
```

### Node Description
| Decision | Node | Filename | SubFunctions | Consideration |
|---|---|---|---|---|
| Keep | GLOBE | `js/globe.js` | `createMap`, `graticule`, `arcLayer`, `arcVerts`, `pulse` | biggest, mostly config |
| Keep | UI | `style.css`, `js/ui.js` | `show`, `fillNow`, `buildRail`, `bindTip`, `coord` | DOM only, no maths |
| Keep | CTRL | `js/main.js` | `render`, `go`, `open`, `onInput`, `boot` | owns state machine |
| Keep | CAMERA | `js/camera.js` | `baseZoom`, `slerp`, `ease`, `fly`, `land` | pure maths, 3 callers |
| Keep | DATA | `js/data.js` | `loadProjects`, `parseCSV`, `toProject`, `dates` | pure, runs once |
| NVM | REGIONS | – | – | cuts `render` in four |
| NVM | STATES | – | – | copies shared code |
| NVM | ARC | – | – | too small, under GLOBE |
| NVM | GLOBE+CAMERA | – | – | kills pure maths |
| NVM | THEME | – | – | defer to layer 2 |
| NVM | UTILS | – | – | junk drawer |
| NVM | MONOLITH | – | – | defeats 1:n goal |

### File Split
```
index.html     markup (:96-123) + 2 tags
style.css      :13-91
js/data.js     DATA    :127-166, :181
js/camera.js   CAMERA  :168-198, :383-402
js/globe.js    GLOBE   :200-380, :544-549
js/ui.js       UI      :461-473, :506-540
js/main.js     CTRL    :184, :411-501, :551-556  (entry)
```
Lighter option: `style.css` + `app.js`, which needs no module plumbing.

### Merges Spotted for Layer 2
1. **Element builder**: 4× DOM repeats (:417, :424, :512, :530)
2. **Flight wrapper**: 3× fly calls (:449, :477, :501)
3. **Label paint**: 5× symbol layers (:344-363)
4. **Date filter**: 3× project lookups (:413, :477, :518)
5. **Theme tokens**: colours duplicated twice (CSS `:root` ↔ map style)
6. **Card hide**: 2× hide calls (:497, :499)

---

Layer 2: pending. Pick a node to open (GLOBE / UI / CTRL / CAMERA / DATA).
