// CASE: "View case study" → one transition into a horizontal strip of the project's media.
// Zoom 1.5 s (here); card fill + strip fade 1.0 s (src/ui/style.css); all three start together.
// Strip: [map + card gap] [media in file-name order, sheet text blocks spread evenly] [Next project →]
import { fly, land, baseZoom } from '../camera/camera.js';
import { setStates } from '../globe/globe.js';
import { $, shown } from '../ui/ui.js';
import { weave } from './weave.js';

const T = 1500;
const strip = $('strip'), bar = $('bar'), card = $('card');
// Site centred in the map area left of the card: after each flight frame, move the centre dx px right so the site
// sits dx px left of screen centre. (map.setPadding breaks on the globe projection in MapLibre 5.6.)
const shift = dx => { if (!dx) return; const c = map.project(map.getCenter()); map.jumpTo({ center: map.unproject([c.x + dx, c.y]) }); };
// { "<folder>": ["01-arrival.gif", "02-site.png", …] }, written by tools/media.mjs (GitHub Action on push)
const MEDIA = fetch('projects/media.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : {}).catch(() => ({}));
let map, on, dx = 0, mode = 'globe';   // globe | busy | open; dx: the camera shift while open
export const caseMode = () => mode;

export function initCase(m, handlers) {
  map = m; on = handlers;
  // vertical mouse wheel → sideways; trackpad, swipe, arrows and horizontal scroll are native
  strip.addEventListener('wheel', e => {
    if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
    e.preventDefault();
    strip.scrollBy({ left: e.deltaY, behavior: Math.abs(e.deltaY) >= 50 ? 'smooth' : 'auto' });
  }, { passive: false });
  strip.addEventListener('scroll', () => {
    card.style.transform = `translateX(${-strip.scrollLeft}px)`;   // the card rides along as the strip's first panel
    const max = strip.scrollWidth - strip.clientWidth;
    bar.style.width = `${max ? strip.scrollLeft / max * 100 : 0}%`;
  });
  $('back').onclick = () => exitCase(on.exit);
}

const el = (tag, cls, text) => Object.assign(document.createElement(tag), cls ? { className: cls } : {}, text ? { textContent: text } : {});
const VIDEO = /\.(mp4|webm)$/i;

// ponytail: placeholder photos (picsum) until a project's folder has media; drop once every project has its own
const placeholders = p => [[1200, 900], [900, 1200], [1600, 900], [1000, 1000], [1400, 900], [900, 1200]]
  .map(([w, h], k) => `https://picsum.photos/seed/${p.folder}-${k}/${w}/${h}`);

function media(src) {
  const m = VIDEO.test(src) ? Object.assign(el('video'), { muted: true, loop: true, autoplay: true, playsInline: true }) : Object.assign(el('img'), { alt: '' });
  m.src = src;
  return m;
}

async function build(p, r) {
  const files = (await MEDIA)[p.folder];
  const items = files?.length ? files.map(f => media(`projects/${p.folder}/${f}`)) : placeholders(p).map(media);
  const blocks = p.blocks.map(b => { const t = el('div', 'txt'); t.append(el('h3', '', b.heading), el('p', '', b.text)); return t; });
  weave(items, blocks);   // text blocks spread evenly between the media
  const gap = el('div', 'gap'); gap.style.width = `${r.right}px`;   // map + card: the first media starts at the card's right edge
  const more = on.hasNext(), end = el('div', 'end'), next = el('button', 'cta', more ? 'Next project →' : '← Back to Atlas');
  next.type = 'button';
  next.onclick = () => exitCase(more ? on.next : on.exit);
  end.append(next);
  strip.replaceChildren(gap, ...items, end);
}

export async function openCase() {
  if (mode !== 'globe') return;
  const p = shown, r = card.getBoundingClientRect();
  dx = (innerWidth - r.left) / 2;
  mode = 'busy'; land(); setStates([]);
  await build(p, r);
  strip.scrollLeft = 0; card.style.transform = ''; bar.style.width = '0';
  document.body.classList.add('incase'); card.classList.add('case'); strip.classList.add('on');
  fly({ lat: p.lat, lng: p.lng, zoom: baseZoom(p.lat) + Math.log2(300), pitch: 75 }, T,
    () => { mode = 'open'; strip.focus({ preventScroll: true }); },
    e => shift(dx * e));
}

export function exitCase(after) {
  if (mode !== 'open') return;
  const p = shown;
  mode = 'busy';
  card.classList.add('leaving'); card.style.transform = '';   // card glides back if the strip was scrolled
  document.body.classList.remove('incase'); card.classList.remove('case'); strip.classList.remove('on');
  strip.querySelectorAll('video').forEach(v => v.pause());
  map.jumpTo({ center: [p.lng, p.lat] });   // fly from the site itself; this frame's shift() keeps the view still
  fly({ lat: p.lat, lng: p.lng, zoom: baseZoom(p.lat) }, T, () => {
    mode = 'globe'; card.classList.remove('leaving'); strip.replaceChildren(); after();
  }, e => shift(dx * (1 - e)));
}
