// CASE: "View case study" → one transition into the project's card + media album.
// Zoom 3.5 s (here); card fill 3 s (src/ui/style.css); both start together.
// The card is the whole case page: one white block that fills on open (style.css) with the text on the left (.text,
// --cw wide) and the album on the right (.album). The strip holds only spacers, [card's right edge][album width], so its
// scroll range = the card's left offset once open, and the card (riding along) stops flush left.
// "Next project →" (#next, bottom left) shows once scrolled to the end and swipes straight into the next case (swap).
import { fly, land, baseZoom, reduce } from '../camera/camera.js';
import { setStates } from '../globe/globe.js';
import { $, shown, settle, retype } from '../ui/ui.js';

const T = 3500, SWIPE = reduce ? 0 : 900;
const strip = $('strip'), bar = $('bar'), card = $('card'), side = $('c-side'), next = $('next');
// Site centred in the map area left of the card: after each flight frame, move the centre dx px right so the site
// sits dx px left of screen centre. (map.setPadding breaks on the globe projection in MapLibre 5.6.)
const shift = dx => { if (!dx) return; const c = map.project(map.getCenter()); map.jumpTo({ center: map.unproject([c.x + dx, c.y]) }); };
const near = p => ({ lat: p.lat, lng: p.lng, zoom: baseZoom(p.lat) + Math.log2(300), pitch: 75 });   // the case-study close-up
// { "<folder>": ["01-arrival.gif", "02-site.png", …] }, written by tools/media.mjs (GitHub Action on push)
const MEDIA = fetch('projects/media.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : {}).catch(() => ({}));
let map, on, dx = 0, right = 0, mode = 'globe', timer;   // globe | busy | open; dx: camera shift while open; right: card's right edge
export const caseMode = () => mode;
const atEnd = () => strip.scrollLeft >= strip.scrollWidth - strip.clientWidth - 1;
const mark = () => document.body.classList.toggle('atend', mode === 'open' && atEnd());   // shows #next

export function initCase(m, handlers) {
  map = m; on = handlers;
  const sideways = (e, d) => { e.preventDefault(); if (mode === 'open') strip.scrollBy({ left: d, behavior: Math.abs(d) >= 50 ? 'smooth' : 'auto' }); };
  // vertical mouse wheel → sideways; trackpad, swipe, arrows and horizontal scroll are native
  strip.addEventListener('wheel', e => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX) || mode !== 'open') sideways(e, e.deltaY); }, { passive: false });
  // the card is a fixed layer above the strip, so its wheel never reaches the strip: pass it on, except once the card
  // is frozen at the left edge, where a vertical wheel reads its text column (and scrolls back once it's at the top)
  card.addEventListener('wheel', e => {
    if (mode !== 'open') return;
    const flat = Math.abs(e.deltaX) >= Math.abs(e.deltaY);
    if (!flat && atEnd() && (e.deltaY > 0 || side.scrollTop > 0)) return;
    sideways(e, flat ? e.deltaX : e.deltaY);
  }, { passive: false });
  strip.addEventListener('scroll', () => {
    card.style.transform = `translateX(${-strip.scrollLeft}px)`;   // the card rides along as the strip's first panel
    const max = strip.scrollWidth - strip.clientWidth;
    bar.style.width = `${max ? strip.scrollLeft / max * 100 : 0}%`;
    mark();
  });
  $('back').onclick = () => exitCase(on.exit);
  next.onclick = () => on.hasNext() ? swap() : exitCase(on.exit);
}

const el = (tag, cls, text) => Object.assign(document.createElement(tag), cls ? { className: cls } : {}, text ? { textContent: text } : {});
const VIDEO = /\.(mp4|webm)$/i;

function media(src) {
  const m = VIDEO.test(src) ? Object.assign(el('video'), { muted: true, loop: true, autoplay: true, playsInline: true }) : Object.assign(el('img'), { alt: '' });
  m.src = src;
  return m;
}

// Album = the card's right half (.album) holding the carousel (.reel): one media at a time, crossfading every 4 s (loops);
// ‹ › and one dot per media jump and restart the 4 s. The reel shows once the sheet gets .ready (style.css).
function album(els) {
  const box = el('div', 'album'), reel = el('div', 'reel'), dots = el('div', 'dots');
  box.append(reel);
  reel.append(...els);
  let i = 0;
  const show = j => {
    els[i].classList.remove('on'); dots.children[i]?.classList.remove('on');
    i = (j + els.length) % els.length;
    els[i].classList.add('on'); dots.children[i]?.classList.add('on');
  };
  const go = j => { show(j); clearInterval(timer); timer = setInterval(() => show(i + 1), 4000); };
  if (els.length > 1) {
    const button = (cls, label, aria, j) => Object.assign(el('button', cls, label), { type: 'button', ariaLabel: aria, onclick: () => go(j()) });
    dots.append(...els.map((_, j) => button('', '', `Image ${j + 1}`, () => j)));
    reel.append(button('prev', '‹', 'Previous image', () => i - 1), button('next', '›', 'Next image', () => i + 1), dots);
    go(0);
  } else if (els.length) show(0);   // no media yet → an empty paper page
  return box;
}

// Texts 1–3 into the text column + the album into the card, for p; sets #next's label.
async function page(p) {
  const files = (await MEDIA)[p.folder] || [];
  card.querySelectorAll('.more, .album').forEach(x => x.remove());
  const more = el('div', 'more'), lines = [];
  more.append(...p.texts.filter(Boolean).map(t => { const d = el('div'); d.append(...t.split(/\n+/).map(l => { const q = el('p'); lines.push([q, l]); return q; })); return d; }));
  side.append(more); side.scrollTop = 0;
  retype(lines);   // texts 1–3 type in, like the card's own fields
  next.textContent = on.hasNext() ? 'Next project →' : '← Back to Atlas';
  const box = album(files.map(f => media(`projects/${p.folder}/${f}`)));
  card.append(box);
  return box;
}

// Strip spacers: [map + card, up to the card's right edge][album width] → scroll range = the card's left offset.
const spacers = () => { const a = el('div', 'gap'), b = el('div', 'gap'); a.style.width = `${right}px`; b.style.width = 'calc(100vw - var(--cw))'; return [a, b]; };

// Still copy of the card as a strip panel (the real card is one fixed layer, so it can't be on screen twice).
const ghost = () => {
  const g = card.cloneNode(true);
  g.removeAttribute('id'); g.querySelectorAll('[id]').forEach(x => x.removeAttribute('id'));
  g.style.cssText = '';   // drop the real card's ride-along transform and hidden state
  g.classList.add('ghost');
  return g;
};

// Strip scroll over ms, ease in-out (scrollBy's smooth has no set duration).
const slide = (to, ms) => new Promise(done => {
  const from = strip.scrollLeft, t0 = performance.now();
  const step = now => {
    const t = ms ? Math.min(1, (now - t0) / ms) : 1, e = t < .5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2;
    strip.scrollLeft = from + (to - from) * e;
    if (t < 1) requestAnimationFrame(step); else done();
  };
  requestAnimationFrame(step);
});

// CASE → next CASE without the globe: the strip becomes [gap to the card's left edge][old page copy][new page copy],
// slides one screen left, then goes back to its spacers at their end with the real card (now the new project) frozen left.
async function swap() {
  if (mode !== 'open') return;
  mode = 'busy'; mark();
  const [gap, room] = strip.children;
  gap.style.width = `${right - (card.offsetWidth - room.offsetWidth)}px`;   // card width − album width = text column
  room.remove();
  strip.append(ghost());   // same spot on screen as the real card
  card.style.visibility = 'hidden';
  card.querySelectorAll('video').forEach(v => v.pause());
  const p = on.step(); settle();   // timeline moves on quietly; the card shows the next project at once (no retype)
  (await page(p)).classList.add('ready');   // already in place: no fade during the swipe
  settle();   // texts 1–3 complete too: the page copy below is a still
  strip.append(ghost());
  await slide(strip.scrollWidth - strip.clientWidth, SWIPE);
  strip.replaceChildren(...spacers());
  strip.scrollLeft = strip.scrollWidth - strip.clientWidth;
  card.style.transform = `translateX(${-strip.scrollLeft}px)`;   // real card flush left before it shows (the scroll event comes later)
  card.style.visibility = '';
  map.jumpTo(near(p)); shift(dx);   // camera behind the panels moves to the new site, ready for ← Atlas
  mode = 'open'; mark();
}

export async function openCase() {
  if (mode !== 'globe') return;
  settle();   // finish any running title/brief retype before the card becomes the case-study panel
  const p = shown, r = card.getBoundingClientRect();
  dx = (innerWidth - r.left) / 2; right = r.right;
  mode = 'busy'; land(); setStates([]);
  const box = await page(p);
  strip.replaceChildren(...spacers());
  strip.scrollLeft = 0; card.style.transform = ''; bar.style.width = '0';
  document.body.classList.add('incase'); card.classList.add('case'); strip.classList.add('on');   // the card fills (1 s)
  void box.offsetWidth;   // commit the hidden carousel so .ready fades it in
  box.classList.add('ready');   // the carousel lands on the white after a beat (transition delay, style.css)
  fly(near(p), T,
    () => { mode = 'open'; mark(); strip.focus({ preventScroll: true }); },
    e => shift(dx * e));
}

export function exitCase(after) {
  if (mode !== 'open') return;
  const p = shown;
  mode = 'busy'; mark();
  clearInterval(timer); card.querySelector('.more')?.remove(); card.querySelector('.album')?.classList.remove('ready');
  card.classList.add('leaving'); card.style.transform = '';   // card glides back if the strip was scrolled
  document.body.classList.remove('incase'); card.classList.remove('case'); strip.classList.remove('on');
  card.querySelectorAll('video').forEach(v => v.pause());
  map.jumpTo({ center: [p.lng, p.lat] });   // fly from the site itself; this frame's shift() keeps the view still
  fly({ lat: p.lat, lng: p.lng, zoom: baseZoom(p.lat) }, T, () => {
    mode = 'globe'; card.classList.remove('leaving'); card.querySelector('.album')?.remove(); strip.replaceChildren(); after();
  }, e => shift(dx * (1 - e)));
}
