# CTRL — Page Chief Tech Layer 2 - (pending)

Entry point. Owns the state machine and every input (wheel, keys, rail, pins, list, CTA).

## States
Used in: BOOT, MAP LOAD, FLYING, STOP, CASE, ERROR. This node's own state machine is drawn when it opens at layer 2.

## Children
| Node | Path | SubFunctions | Type | Status |
|---|---|---|---|---|
| MAIN | `./main.js` | render, open, go, (boot + inputs at top level) | leaf (for now) | built |

Layer 1 moved the code here as is. Layer 2 breaks it into smaller children and applies the merges listed in the parent.

## Merges
Pending layer 2. Candidates: see the parent's Merges list.

## Parent
[ATLAS](../../docs/architecture/ATLAS%20-%20CTL.md)
