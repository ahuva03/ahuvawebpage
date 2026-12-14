# UI — Page Chief Tech Layer 2 - (pending)

Fills the static DOM shells in index.html: now panel, timeline rail, card, tooltip, error line. Holds all CSS.

## States
Used in: ERROR, FLYING, STOP. This node's own state machine is drawn when it opens at layer 2.

## Children
| Node | Path | SubFunctions | Type | Status |
|---|---|---|---|---|
| UI | `./ui.js` | show, fillNow, buildRail, bindTip, fail | leaf (for now) | built |
| STYLE | `./style.css` | all page styles, mobile ≤760 px, Reduce Motion | leaf (for now) | built |

Layer 1 moved the code here as is. Layer 2 breaks it into smaller children and applies the merges listed in the parent.

## Merges
Pending layer 2. Candidates: see the parent's Merges list.

## Parent
[ATLAS](../../docs/architecture/ATLAS%20-%20CTL.md)
