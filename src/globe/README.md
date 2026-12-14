# GLOBE — Page Chief Tech Layer 2 - (pending)

Everything MapLibre draws: style and layers, the 3D trip arc (custom WebGL layer), the pin pulse.

## States
Used in: MAP LOAD, FLYING, STOP, CASE. This node's own state machine is drawn when it opens at layer 2.

## Children
| Node | Path | SubFunctions | Type | Status |
|---|---|---|---|---|
| GLOBE | `./globe.js` | createMap, ready, setArc, pinFeatures, setStates | leaf (for now) | built |

Layer 1 moved the code here as is. Layer 2 breaks it into smaller children and applies the merges listed in the parent.

## Merges
Pending layer 2. Candidates: see the parent's Merges list.

## Parent
[ATLAS](../../docs/architecture/ATLAS%20-%20CTL.md)
