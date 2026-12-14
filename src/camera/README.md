# CAMERA — Page Chief Tech Layer 2 - (pending)

Framing and great-circle maths (pure), plus the flight loop that drives the map. Reduce Motion timings live here.

## States
Used in: FLYING, CASE. This node's own state machine is drawn when it opens at layer 2.

## Children
| Node | Path | SubFunctions | Type | Status |
|---|---|---|---|---|
| CAMERA | `./camera.js` | baseZoom, slerp, ease, fly, land | leaf (for now) | built |

Layer 1 moved the code here as is. Layer 2 breaks it into smaller children and applies the merges listed in the parent.

## Merges
Pending layer 2. Candidates: see the parent's Merges list.

## Parent
[ATLAS](../../docs/architecture/ATLAS%20-%20CTL.md)
