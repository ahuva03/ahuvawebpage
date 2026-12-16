# Journey through Landscapes

A portfolio for landscape architect **Sneha Kakkadan**, told as a journey on a 3D terrain globe.

Her projects sit as pins on the globe, ordered newest first on a timeline. Scroll, use the rail, click a pin or pick from the list, and the camera flies to the next site. Each stop opens a card with the project's brief. The card leads into a case study, a horizontal strip of site images, GIFs and videos woven with text blocks, scrolled at the viewer's own pace.

The project list and all text live in a Google Sheet, so adding or editing a project needs no code change.

## Setup

Plain HTML and ES modules. No build step, no `npm install`.

```sh
git clone https://github.com/ahuva03/ahuvawebpage.git
cd ahuvawebpage
python3 -m http.server 8000     # any static server works; file:// will not (ES modules)
open http://localhost:8000
node tools/check.mjs            # optional: checks the pure helpers (Node 20+)
```

### Adding a project

1. Add a row to the Google Sheet: `title`, `year`, `month`, `lat`, `lng`, `brief`, `text 1`, `text 2`, `text 3`, `categories` (codes, comma-separated: SELF, LEARNING, DESIGN, RESEARCH, ARCH, LANDSCAPES, COMMUNITY).
2. Put its media in `projects/<title-lowercase-dashed>/` as `<folder>_<n>.<ext>` ([rules](projects/README.md)).
3. Push to `main`. A GitHub Action rebuilds `projects/media.json`.

## Hosting

Static site on **GitHub Pages**, served straight from the repo root of `main`. There is no deploy pipeline: pushing to `main` publishes.

| Piece | Where it runs |
|---|---|
| Page (`index.html`, `src/`, `projects/`) | GitHub Pages |
| Project data | Google Sheets, published as CSV, fetched in the browser |
| Map library, fonts | jsDelivr and Google Fonts CDNs |
| Map tiles and terrain | OpenFreeMap vector tiles, Terrarium elevation tiles on AWS |
| `media.json` upkeep | GitHub Actions (`.github/workflows/media.yml`) |

## Layout

| Path | What |
|---|---|
| `index.html` | markup shell, loads `src/ctrl/main.js` |
| `states.json` | map style, loaded by relative URL |
| `src/` | the page, one folder per node (GLOBE, UI, CTRL, CAMERA, DATA, CASE), each with its own README |
| `projects/` | case-study media per project plus `media.json` |
| `tools/` | `media.mjs` builds `media.json`, `check.mjs` helper checks |
| `docs/` | [architecture](docs/architecture/ATLAS%20-%20CTL.md), [case-study design](docs/case-study/README.md) |

## Built with

<p>
  <img alt="HTML5" src="https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white">
  <img alt="CSS3" src="https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white">
  <img alt="JavaScript" src="https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black">
  <img alt="MapLibre GL JS" src="https://img.shields.io/badge/MapLibre_GL_JS-396CB2?style=for-the-badge&logo=maplibre&logoColor=white">
  <img alt="OpenStreetMap" src="https://img.shields.io/badge/OpenStreetMap-7EBC6F?style=for-the-badge&logo=openstreetmap&logoColor=white">
  <img alt="Google Sheets" src="https://img.shields.io/badge/Google_Sheets-34A853?style=for-the-badge&logo=googlesheets&logoColor=white">
  <img alt="Google Fonts" src="https://img.shields.io/badge/Google_Fonts-4285F4?style=for-the-badge&logo=googlefonts&logoColor=white">
  <img alt="jsDelivr" src="https://img.shields.io/badge/jsDelivr-E84D3D?style=for-the-badge&logo=jsdelivr&logoColor=white">
  <img alt="Node.js" src="https://img.shields.io/badge/Node.js-5FA04E?style=for-the-badge&logo=nodedotjs&logoColor=white">
  <img alt="GitHub Actions" src="https://img.shields.io/badge/GitHub_Actions-2088FF?style=for-the-badge&logo=githubactions&logoColor=white">
  <img alt="GitHub Pages" src="https://img.shields.io/badge/GitHub_Pages-222222?style=for-the-badge&logo=githubpages&logoColor=white">
</p>

## Nodes

See [ATLAS](docs/architecture/ATLAS%20-%20CTL.md): GLOBE, UI, CTRL, CAMERA, DATA, CASE under `src/`.

---

Developed by [karthikiyer](https://karthikiyer.info)
