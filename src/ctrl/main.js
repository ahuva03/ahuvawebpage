// CTRL: entry point. Owns the state machine (BOOT → MAP LOAD → FLYING ⇄ STOP → CASE, ERROR) and every input.
import { loadProjects, PROJECTS_URL, datesOf } from '../data/data.js';
import { reduce, baseZoom, angle, legLine, fly, land, flying, useMap } from '../camera/camera.js';
import { createMap, ready, setArc, pinFeatures, tripFeatures, setStates } from '../globe/globe.js';
import { $, show, fail, fillNow, buildRail, bindTip } from '../ui/ui.js';
import { initCase, openCase, exitCase, caseMode } from '../case/case.js';

// BOOT
const P = await loadProjects();
if (!P.length) {
  fail('Couldn’t load projects.');
  throw new Error(`no projects loaded from ${PROJECTS_URL}`);
}
const dates = datesOf(P);
let i = 0, cur = dates[0], lock = false, study = false;   // study: camera is in a case-study close-up

// MAP LOAD
let map;
try { map = createMap(P.find(p => p.d === dates[0])); }
catch (err) { fail('Couldn’t start the map.'); throw err; }
useMap(map);

// Window resized (or moved to another monitor): re-fit the globe. A flight lands on its own target; a case study keeps its close-up.
addEventListener('resize', () => { if (!flying() && !study) map.setZoom(baseZoom(map.getCenter().lat)); });
// Grabbing the map finishes a flight now, so a cut-off flight never leaves a half-drawn trip.
map.getCanvas().addEventListener('pointerdown', land);

// FLYING → STOP: go to stop i, draw the trip so far, fly there
function render(dir = 0, pick) {
  cur = dates[i]; study = false;
  const now = P.filter(p => p.d === cur);
  const stops = dates.slice(0, i + 1).map(d => P.find(p => p.d === d));
  const leg = i > 0 ? [stops[i - 1], stops[i]] : null;

  fillNow({ now, leg, cur, i, total: dates.length, rail, onPick: open });
  show(pick || now[0]);   // card opens on every stop: the clicked pin, else the stop's first project (the list switches it)

  const lat = now.reduce((a, p) => a + p.lat, 0) / now.length, lng = now.reduce((a, p) => a + p.lng, 0) / now.length;
  const c = map.getCenter(), to = { lat, lng, zoom: baseZoom(lat) };
  const ms = (reduce ? 1400 : 2000) + angle({ lat: c.lat, lng: c.lng }, to) * (reduce ? 400 : 800);
  const legs = stops.slice(1).map((s, k) => ({ coords: legLine(stops[k], s), past: k < i - 1 }));
  const drawing = dir > 0, settled = drawing ? legs.slice(0, -1) : legs, full = drawing ? legs[legs.length - 1] : null;

  map.getSource('pins').setData(pinFeatures(P, cur));   // every pin always shown; the current stop's are highlighted
  map.getSource('trips').setData(tripFeatures(settled));
  setArc(leg && !full ? leg : null);   // the 3D arc is always the leg into the current stop
  fly(to, ms, () => {
    setStates(now);   // highlight on landing; the previous state stays lit while flying away
    map.getSource('trips').setData(tripFeatures(legs));
    setArc(leg);
  }, e => {
    if (!full) return;
    const n = Math.max(2, Math.ceil(e * (full.coords.length - 1)) + 1);
    map.getSource('trips').setData(tripFeatures([...settled, { coords: full.coords.slice(0, n), past: false }]));
    setArc(leg, e);
  });
}

// short hop to one project inside the current stop
function open(p) {
  land(); study = false; show(p);
  fly({ lat: p.lat, lng: p.lng, zoom: baseZoom(p.lat) }, reduce ? 600 : 900, () => setStates(P.filter(x => x.d === cur)));   // relight after a case-study zoom
}

function go(k, pick) {
  const n = Math.max(0, Math.min(dates.length - 1, k));
  if (n === i) { if (pick) open(pick); return; }
  const dir = Math.sign(n - i);
  i = n; render(dir, pick);
}

// Inputs
addEventListener('wheel', e => {
  if (caseMode() !== 'globe') return;   // the strip scrolls itself
  if (e.target.closest('.card, .rail')) return;
  if (lock || Math.abs(e.deltaY) < 4) return;
  lock = true; setTimeout(() => lock = false, 750);
  go(i + Math.sign(e.deltaY));
});
addEventListener('keydown', e => {
  if (caseMode() === 'open' && e.key === 'Escape') return exitCase(relight);
  if (caseMode() !== 'globe') return;   // arrows scroll the focused strip natively
  if (e.key === 'ArrowRight' || e.key === 'ArrowDown') go(i + 1);
  else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') go(i - 1);
  else if (e.key === 'Escape') $('card').hidden = true;
});
$('close').onclick = () => $('card').hidden = true;
// CASE: "View case study" opens the strip (src/case/); leaving relights the stop's states
const relight = () => { study = false; setStates(P.filter(p => p.d === cur)); };
initCase(map, { exit: relight, next: () => { relight(); go(i + 1); }, hasNext: () => i < dates.length - 1 });
$('cta').onclick = () => { study = true; openCase(); };

const rail = buildRail(P, dates, go);
bindTip(map, P, p => go(dates.indexOf(p.d), p));   // jump the timeline to this pin's stop
ready(() => render());
