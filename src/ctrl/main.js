// CTRL: entry point. Owns the state machine (BOOT → MAP LOAD → FLYING ⇄ STOP → CASE, ERROR) and every input.
import { loadProjects, PROJECTS_URL, datesOf } from '../data/data.js';
import { reduce, baseZoom, angle, legLine, fly, land, flying, useMap } from '../camera/camera.js';
import { createMap, ready, setArc, pinFeatures, tripFeatures, setStates } from '../globe/globe.js';
import { $, show, fail, fillNow, buildRail, buildCats, bindTip } from '../ui/ui.js';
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

// Trip path: only the leg being flown (3D arc + ground shadow). It grows with the flight; at FADE_FROM of the flight
// time it starts fading, start point first, sweeping to the end, and is gone at FADE_TO (past landing). No past or future legs.
const FADE_FROM = 0.25, FADE_TO = 1.4;
let trip = null, grown = 0, faded = 0, fadeRaf = 0;
function drawPath() {
  setArc(trip, grown, faded);
  const line = trip && legLine(...trip);
  map.getSource('trips').setData(tripFeatures(line && line.slice(0, Math.max(2, Math.ceil(grown * (line.length - 1)) + 1))));
}
function fadeOut(ms) {   // runs on the flight's clock (ms = flight time), so it carries on after landing
  const t0 = performance.now() + FADE_FROM * ms, len = (FADE_TO - FADE_FROM) * ms;
  const step = now => {
    faded = Math.min(1, Math.max(0, (now - t0) / len));
    if (faded < 1) fadeRaf = requestAnimationFrame(step); else trip = null;
    drawPath();
  };
  fadeRaf = requestAnimationFrame(step);
}

// FLYING → STOP: go to stop i, draw the leg from where we were, fly there
function render(pick) {
  const was = P.find(p => p.d === cur);
  cur = dates[i];
  const now = P.filter(p => p.d === cur);
  cancelAnimationFrame(fadeRaf); faded = 0; grown = 0;   // a new flight clears whatever was still on screen
  trip = was.d !== cur ? [was, now[0]] : null;

  fillNow({ now, cur, i, total: dates.length, rail });
  show(pick || now[0]);   // card opens on every stop: the clicked pin, else the stop's first project

  const lat = now.reduce((a, p) => a + p.lat, 0) / now.length, lng = now.reduce((a, p) => a + p.lng, 0) / now.length;
  const c = map.getCenter(), to = { lat, lng, zoom: baseZoom(lat) };
  const ms = (reduce ? 1400 : 2000) + angle({ lat: c.lat, lng: c.lng }, to) * (reduce ? 400 : 800);
  map.getSource('pins').setData(pinFeatures(P, cur));   // every pin always shown; the current stop's are highlighted
  drawPath();
  if (trip) fadeOut(ms);
  fly(to, ms, () => {
    setStates(now);   // highlight on landing; the previous state stays lit while flying away
    if (trip) { grown = 1; drawPath(); }
  }, e => { if (trip) { grown = e; drawPath(); } });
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
// CASE → next CASE: the timeline moves on quietly (no flight, no arc); the card shows the new stop's first project
function step() {
  i += 1; cur = dates[i];
  const now = P.filter(p => p.d === cur);
  fillNow({ now, cur, i, total: dates.length, rail });
  map.getSource('pins').setData(pinFeatures(P, cur));
  show(now[0]);
  return now[0];
}
initCase(map, { exit: relight, step, hasNext: () => i < dates.length - 1 });
$('cta').onclick = openCase;

const rail = buildRail(P, dates, go);
buildCats(P, rail);   // category list under the year: picks light up rail dots
bindTip(map, P, p => go(dates.indexOf(p.d), p));   // jump the timeline to this pin's stop
ready(() => render());
