# DATA — Page Chief Tech Layer 2 - (pending)

Published Google Sheet (CSV) to project objects. Pure: no DOM, no map.

## States
Used in: BOOT. This node's own state machine is drawn when it opens at layer 2.

## Children
| Node | Path | SubFunctions | Type | Status |
|---|---|---|---|---|
| DATA | `./data.js` | loadProjects, parseCSV, toProject, datesOf, slug, category (+ `brief`, `text 1–3`, `categories` columns) | leaf (for now) | built |

Layer 1 moved the code here as is. Layer 2 breaks it into smaller children and applies the merges listed in the parent.

## Merges
Pending layer 2. Candidates: see the parent's Merges list.

## Parent
[ATLAS](../../docs/architecture/ATLAS%20-%20CTL.md)
