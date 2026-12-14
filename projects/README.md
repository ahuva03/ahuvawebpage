# projects/ — case-study media

One folder per project, holding the images, GIFs and videos shown in its case study.

| Rule | Example |
|---|---|
| Folder name = the sheet `title`, lowercase, spaces → `-` | `Shunya Farms` → `projects/shunya-farms/` |
| Files named `<folder>_<n>.<ext>`, shown in **number order**; `_1` sits right of the card | `shunya-farms_1.gif`, `shunya-farms_2.png`, `shunya-farms_3.mp4` |
| Formats | `png jpg jpeg gif webp avif mp4 webm` (videos play muted, looping) |
| Size | shown at full screen height, width keeps the file's own ratio; keep images ≤ ~1600 px tall, GIFs/MP4s short |

Text is **not** here, it lives in the sheet: `brief` = the card's intro, `text 1–3` = black text blocks.
Strip order: `_1` · text 1 · `_2` `_3` · text 2 · `_4` … last · text 3. An empty text cell is skipped.

`media.json` lists these folders for the page (GitHub Pages can't list folders). It is rebuilt on push to `main`
by `.github/workflows/media.yml`; locally run `node tools/media.mjs`.
A project without a folder shows its text blocks only.
