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
let i = 0, cur = dates[0], lock = false;

// MAP LOAD
let map;
try { map = createMap(P.find(p => p.d === dates[0])); }
catch (err) { fail('Couldn’t start the map.'); throw err; }
useMap(map);

// Window resized (or moved to another monitor): re-fit the globe. A flight lands on its own target; a case study keeps its close-up.
addEventListener('resize', () => { if (!flying() && caseMode() === 'globe') map.setZoom(baseZoom(map.getCenter().lat)); });
// Grabbing the map finishes a flight now, so a cut-off flight never leaves a half-drawn trip.
map.getCanvas().addEventListener('pointerdown', land);

// Trip path: only the leg being flown is drawn (3D arc + ground shadow), growing with the flight;
// after landing it wipes away from the start point over WIPE ms. No past or future legs.
const WIPE = 900;
let wipe = 0;
function path(leg, upto = 1, from = 0) {
  setArc(leg, upto, from);
  const line = leg && legLine(...leg), n = line ? line.length - 1 : 0;
  map.getSource('trips').setData(tripFeatures(line && line.slice(Math.floor(from * n), Math.max(Math.floor(from * n) + 2, Math.ceil(upto * n) + 1))));
}
function clear(leg) {
  const t0 = performance.now();
  const step = now => {
    const k = Math.min(1, (now - t0) / WIPE);
    if (k < 1) { path(leg, 1, k * k * (3 - 2 * k)); wipe = requestAnimationFrame(step); } else path(null);
  };
  wipe = requestAnimationFrame(step);
}

// FLYING → STOP: go to stop i, draw the leg from where we were, fly there
function render(pick) {
  const was = P.find(p => p.d === cur);
  cur = dates[i];
  const now = P.filter(p => p.d === cur);
  const leg = was.d !== cur ? [was, now[0]] : null;

  fillNow({ now, cur, i, total: dates.length, rail });
  show(pick || now[0]);   // card opens on every stop: the clicked pin, else the stop's first project

  const lat = now.reduce((a, p) => a + p.lat, 0) / now.length, lng = now.reduce((a, p) => a + p.lng, 0) / now.length;
  const c = map.getCenter(), to = { lat, lng, zoom: baseZoom(lat) };
  const ms = (reduce ? 1400 : 2000) + angle({ lat: c.lat, lng: c.lng }, to) * (reduce ? 400 : 800);
  map.getSource('pins').setData(pinFeatures(P, cur));   // every pin always shown; the current stop's are highlighted
  cancelAnimationFrame(wipe); path(null);   // a new flight clears whatever was still on screen
  fly(to, ms, () => {
    setStates(now);   // highlight on landing; the previous state stays lit while flying away
    if (leg) clear(leg);
  }, e => leg && path(leg, e));
}

// short hop to one project inside the current stop
function open(p) {
  land(); show(p);
  fly({ lat: p.lat, lng: p.lng, zoom: baseZoom(p.lat) }, reduce ? 600 : 900, relight);
}

function go(k, pick) {
  const n = Math.max(0, Math.min(dates.length - 1, k));
  if (n === i) { if (pick) open(pick); return; }
  i = n; render(pick);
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
  if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') go(i + 1);   // older = left on the rail, down like the wheel
  else if (e.key === 'ArrowRight' || e.key === 'ArrowUp') go(i - 1);
  else if (e.key === 'Escape') $('card').hidden = true;
});
$('close').onclick = () => $('card').hidden = true;
// CASE: "View case study" opens the strip (src/case/); leaving relights the stop's states
const relight = () => setStates(P.filter(p => p.d === cur));
initCase(map, { exit: relight, next: () => { relight(); go(i + 1); }, hasNext: () => i < dates.length - 1 });
$('cta').onclick = openCase;

const rail = buildRail(P, dates, go);
bindTip(map, P, p => go(dates.indexOf(p.d), p));   // jump the timeline to this pin's stop
ready(() => render());
