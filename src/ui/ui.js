// UI: fills the static DOM shells in index.html (now panel, timeline rail, card, tooltip, error line). No maths, no camera.
import { category } from '../data/data.js';

export const $ = id => document.getElementById(id);
const LOREM = 'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation.';

const coord = p => `${Math.abs(p.lat).toFixed(2)}° ${p.lat >= 0 ? 'N' : 'S'}, ${Math.abs(p.lng).toFixed(2)}° ${p.lng >= 0 ? 'E' : 'W'}`;

// ERROR state: one line where the count sits
export const fail = msg => { $('count').textContent = msg; };

// Card retype on each new project, one field after another, over TYPE ms while the camera flies.
// Backspace (first 40 %): description → categories → coordinates → place → title. Type (last 60 %): the other way round.
// One cursor runs through the fields in order, so backspacing empties the last field first and typing fills the first.
const TYPE = 1800;
let typing, pending = [];   // rAF id; [node, final text] pairs of the running retype
export const settle = () => { cancelAnimationFrame(typing); pending.forEach(([n, to]) => n.textContent = to); pending = []; };
const fill = (nodes, texts, n) => nodes.forEach((node, j) => {   // first n characters across the fields, in order
  node.textContent = texts[j].slice(0, Math.max(0, n));
  n -= texts[j].length;
});
const len = texts => texts.reduce((a, t) => a + t.length, 0);
export function retype(pairs) {   // also types in the case page's texts 1–3 (case.js page)
  cancelAnimationFrame(typing);
  pending = pairs;
  const nodes = pairs.map(([n]) => n), from = nodes.map(n => n.textContent), to = pairs.map(([, t]) => t), t0 = performance.now();
  const step = now => {
    const k = Math.min(1, (now - t0) / TYPE);
    if (k < 0.4) fill(nodes, from, Math.round(len(from) * (1 - k / 0.4)));
    else fill(nodes, to, Math.round(len(to) * (k - 0.4) / 0.6));
    if (k < 1) typing = requestAnimationFrame(step); else pending = [];
  };
  typing = requestAnimationFrame(step);
}

// Credits: (i) lifts the page by the strip's height (it may wrap on phones) to show it.
const info = $('info'), box = $('credits');
info.onclick = () => {
  const open = info.getAttribute('aria-expanded') !== 'true';
  info.setAttribute('aria-expanded', open); box.inert = !open;
  document.body.style.transform = open ? `translateY(-${box.offsetHeight}px)` : '';
};

export let shown;   // project on the card (the case study opens this one)
export function show(p) {
  if (p === shown && !$('card').hidden) return;   // same project again: nothing to retype
  shown = p;
  $('c-year').textContent = p.d;
  $('c-tags').hidden = !p.tags.length;   // no categories → no empty line
  retype([[$('c-title'), p.title], [$('c-place'), `${p.city}, ${p.region}`], [$('c-coord'), coord(p)],
    [$('c-tags'), p.tags.map(category).join(' · ')], [$('c-text'), p.text || LOREM]]);
  $('card').hidden = false;
}

// Now panel + rail for the current stop: year, count, rail dots and fill.
export function fillNow({ now, cur, i, total, rail }) {
  $('year').textContent = cur.slice(0, 4);   // month stays on the card and the rail, not the big title
  $('count').textContent = `${now.length} project${now.length > 1 ? 's' : ''} · ${i + 1} of ${total}`;
  rail.forEach(r => {
    r.li.classList.toggle('past', r.stop < i);
    if (r.stop === i && !r.li.classList.contains('mark')) r.li.setAttribute('aria-current', 'step'); else r.li.removeAttribute('aria-current');
  });
  $('fill').style.width = `calc((100% - 6px) * ${1 - rail.find(r => r.date === cur).pos})`;   // from the newest (right) back to here
}

// Category list under the big year: every category in the sheet, several can be picked; the rail dots of stops with a
// project in any picked category turn magenta (.hit).
export function buildCats(P, rail) {
  const up = c => c.toUpperCase(), on = new Set();
  const codes = [...new Set(P.flatMap(p => p.tags.map(up)))].sort((a, b) => category(a).localeCompare(category(b)));
  const paint = () => rail.forEach(r => r.li.classList.toggle('hit', P.some(p => p.d === r.date && p.tags.some(c => on.has(up(c))))));
  $('cats').replaceChildren(...codes.map(c => {
    const li = document.createElement('li'), b = Object.assign(document.createElement('button'), { type: 'button', textContent: category(c) });
    b.setAttribute('aria-pressed', 'false');
    b.onclick = () => { on.has(c) ? on.delete(c) : on.add(c); b.setAttribute('aria-pressed', on.has(c)); paint(); };
    li.append(b);
    return li;
  }));
}

// Timeline rail, oldest on the left (scroll still starts at the newest, on the right, and walks left): every year with work
// gets a big dot, spaced equally; that year's month projects split the gap between the year itself and the year after it.
// Every project dot is a scroll stop.
// A year with no year-only project is a marker: clicking it goes to that year's earliest project, the dot just before it.
export function buildRail(P, dates, go) {
  const yrs = [...new Set(dates.map(d => d.slice(0, 4)))];
  return yrs.flatMap((y, k) => {
    const months = dates.filter(d => d.length > 4 && d.startsWith(y));
    const at = (j) => 1 - (k - 1 + j / (months.length + 1)) / Math.max(1, yrs.length - 1);   // 1 - … mirrors it: newest at the right
    return [...months.map((d, j) => ({ date: d, pos: at(j + 1) })), { date: y, year: y, pos: at(months.length + 1) }];
  }).map(r => {
    const stop = dates.indexOf(r.date), li = document.createElement('li'), b = document.createElement('button');
    r.stop = stop < 0 ? dates.findLastIndex(d => d.startsWith(r.year)) : stop;
    li.className = (r.year ? '' : 'mo') + (stop < 0 ? ' mark' : '');
    li.style.left = `calc(3px + (100% - 6px) * ${r.pos})`;
    b.type = 'button';
    b.innerHTML = `<span class="dot"></span>${r.year || ''}`;
    b.setAttribute('aria-label', P.filter(p => p.d === r.date).map(p => `${r.date} ${p.title}`).join(', ') || `${r.year}`);
    b.title = b.getAttribute('aria-label');
    b.onclick = () => go(r.stop);
    li.append(b); $('rail').append(li);
    return { ...r, li };
  });
}

// Pins: hover tooltip + click to pick
export function bindTip(map, P, onPick) {
  const tip = $('tip');
  map.on('mousemove', 'pins-hit', e => {
    const p = e.features[0].properties;
    tip.replaceChildren(p.title, document.createElement('br'), Object.assign(document.createElement('span'), { textContent: `${p.city} · ${p.d}` }));
    tip.style.left = `${e.originalEvent.clientX}px`; tip.style.top = `${e.originalEvent.clientY}px`;
    tip.hidden = false;
    map.getCanvas().style.cursor = 'pointer';
  });
  map.on('mouseleave', 'pins-hit', () => { tip.hidden = true; map.getCanvas().style.cursor = ''; });
  map.on('movestart', () => { tip.hidden = true; });   // map moving under a still mouse: tooltip would point at the wrong pin
  map.on('click', 'pins-hit', e => {
    const p = P.find(q => q.title === e.features[0].properties.title && q.d === e.features[0].properties.d);
    if (p) onPick(p);
  });
}
