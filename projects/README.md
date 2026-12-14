# projects/ — case-study media

One folder per project, holding the images, GIFs and videos shown in its case study.

| Rule | Example |
|---|---|
| Folder name = the sheet `title`, lowercase, spaces → `-` | `Shunya Farms` → `projects/shunya-farms/` |
| Files show in **file-name order**; the first sits right of the card | `01-arrival.gif`, `02-site.png`, `03-build.mp4` |
| Formats | `png jpg jpeg gif webp avif mp4 webm` (videos play muted, looping) |
| Size | keep images ≤ ~1600 px tall, GIFs/MP4s short; every file ships with the site |

Text blocks are **not** here: add them in the sheet's `blocks` column, one per line, `Heading | paragraph`.
They are spread evenly between the media.

`media.json` lists these folders for the page (GitHub Pages can't list folders). It is rebuilt on push to `main`
by `.github/workflows/media.yml`; locally run `node tools/media.mjs`.
A project without a folder shows placeholder photos.
