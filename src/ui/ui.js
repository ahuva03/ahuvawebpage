// UI: fills the static DOM shells in index.html (now panel, timeline rail, card, tooltip, error line). No maths, no camera.
import { angle } from '../camera/camera.js';

export const $ = id => document.getElementById(id);
const LOREM = 'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation.';

const coord = p => `${Math.abs(p.lat).toFixed(2)}° ${p.lat >= 0 ? 'N' : 'S'}, ${Math.abs(p.lng).toFixed(2)}° ${p.lng >= 0 ? 'E' : 'W'}`;

// ERROR state: one line where the trip text sits
export const fail = msg => { $('trip').textContent = msg; };

export let shown;   // project on the card (the case study opens this one)
export function show(p) {
  shown = p;
  $('c-year').textContent = p.d;
  $('c-title').textContent = p.title;
  $('c-place').textContent = `${p.city}, ${p.region}`;
  $('c-coord').textContent = coord(p);
  $('c-text').textContent = p.text || LOREM;
  $('card').hidden = false;
}

// Now panel + rail for the current stop: trip line, year, count, project list, rail dots and fill.
export function fillNow({ now, leg, cur, i, total, rail, onPick }) {
  const b = t => Object.assign(document.createElement('b'), { textContent: t });   // city names come from the sheet: text only, never HTML
  $('trip').replaceChildren(...(leg
    ? [b(leg[0].city), ' → ', b(leg[1].city), ` · ${Math.round(angle(leg[0], leg[1]) * 6371).toLocaleString()} km`]
    : ['Starting point']));
  $('year').textContent = cur.slice(0, 4);   // month stays on the card and the rail, not the big title
  $('count').textContent = `${now.length} project${now.length > 1 ? 's' : ''} · ${i + 1} of ${total}`;
  $('list').replaceChildren(...now.map(p => {
    const li = document.createElement('li'), b = document.createElement('button');
    b.type = 'button';
    b.innerHTML = '<span></span><span></span>';
    b.children[0].textContent = p.title;
    b.children[1].textContent = p.city;
    b.onclick = () => onPick(p);
    li.append(b);
    return li;
  }));
  rail.forEach(r => {
    r.li.classList.toggle('past', r.stop < i);
    if (r.stop === i && !r.li.classList.contains('mark')) r.li.setAttribute('aria-current', 'step'); else r.li.removeAttribute('aria-current');
  });
  $('fill').style.width = `calc((100% - 6px) * ${1 - rail.find(r => r.date === cur).pos})`;   // from the newest (right) back to here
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
