// CAMERA: framing + great-circle maths (pure) and the flight loop that drives the map.
// Framing: pitched camera puts the location mid-screen, 1.5x closer than the full-northern-globe view.
// MapLibre's globe grows by 1/cos(lat) at a fixed zoom, so zoom is corrected per latitude to keep its size constant.
// zoom0 = 3.84 (whole northern globe, top edge 14px at 1440x900) + log2(1.5) -> default view 1.5x closer.
// MapLibre zoom is in pixels, so scale it by the window vs the 1440x900 reference; the larger ratio keeps the screen covered.
export const VIEW = { zoom0: 3.84 + Math.log2(1.5), pitch: 22, ref: [1440, 900] };
const fit = () => Math.log2(Math.max(innerWidth / VIEW.ref[0], innerHeight / VIEW.ref[1]));
export const baseZoom = lat => VIEW.zoom0 + fit() + Math.log2(Math.cos(lat * Math.PI / 180));
export const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;   // Reduce Motion timings live here

// --- Great-circle maths ---
export const R = Math.PI / 180;
export const vec = p => [Math.cos(p.lat * R) * Math.cos(p.lng * R), Math.cos(p.lat * R) * Math.sin(p.lng * R), Math.sin(p.lat * R)];
export const angle = (a, b) => { const u = vec(a), v = vec(b); return Math.acos(Math.min(1, Math.max(-1, u[0] * v[0] + u[1] * v[1] + u[2] * v[2]))); };
// Flight easing: smootherstep, still at take-off and landing.
export const ease = t => t * t * t * (t * (6 * t - 15) + 10);
export function slerp(a, b, e) {
  const u = vec(a), v = vec(b), ang = angle(a, b), s = Math.sin(ang);
  const k1 = s > 1e-3 ? Math.sin((1 - e) * ang) / s : 1 - e, k2 = s > 1e-3 ? Math.sin(e * ang) / s : e;
  const x = k1 * u[0] + k2 * v[0], y = k1 * u[1] + k2 * v[1], z = k1 * u[2] + k2 * v[2];
  return { lat: Math.atan2(z, Math.hypot(x, y)) / R, lng: Math.atan2(y, x) / R };
}
export const legLine = (a, b, n = 96) => Array.from({ length: n + 1 }, (_, j) => { const p = slerp(a, b, j / n); return [p.lng, p.lat]; });

let map, raf = 0, landing = null;   // landing: the running flight's finish callback
export const useMap = m => { map = m; };
export const flying = () => landing !== null;

// --- Camera flight: glides along the great circle at a fixed zoom, the 3D arc grows with the same progress ---
export function fly(to, ms, onDone, onFrame = () => {}) {
  cancelAnimationFrame(raf);
  const c = map.getCenter(), from = { lat: c.lat, lng: c.lng, zoom: map.getZoom(), pitch: map.getPitch() }, pitch = to.pitch ?? VIEW.pitch;
  landing = onDone;
  const t0 = performance.now();
  (function step(now) {
    const t = Math.min(1, (now - t0) / ms), e = ease(t), p = slerp(from, to, e);
    map.jumpTo({ center: [p.lng, p.lat], zoom: from.zoom + (to.zoom - from.zoom) * e, pitch: from.pitch + (pitch - from.pitch) * e });
    onFrame(e);
    if (t < 1) raf = requestAnimationFrame(step);
    else { landing = null; onDone(); }
  })(t0);
}
// Finish a flight now: stop the camera and run its landing (full trip lines, arc, state highlight).
// Called when the map is grabbed, and before open/case-study start a new flight, so a cut-off flight never leaves a half-drawn trip.
export const land = () => { if (!landing) return; cancelAnimationFrame(raf); const done = landing; landing = null; done(); };
