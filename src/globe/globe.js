// GLOBE: everything MapLibre draws: style + layers, the 3D trip arc (custom WebGL layer), the pin pulse.
import { VIEW, baseZoom, angle, slerp, reduce } from '../camera/camera.js';

// Close-up detail (roads, rivers, forests, peaks, villages) only exists past zoom 9, far above the base view (~4):
// it fades in over zoom 9 → 10.5, so it only shows during a case-study zoom-in.
const fade = to => ['interpolate', ['linear'], ['zoom'], 9, 0, 10.5, to];
const NAME = ['coalesce', ['get', 'name:en'], ['get', 'name']];
const DEM = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png';   // Tilezen/AWS open terrain tiles

let map;
// 3D trip arc. MapLibre lines are flat, so the current leg is drawn by a small custom WebGL layer: a ~2px ribbon that
// leaves the start pin, rises on a gentle convex sin(πt) curve to a peak mid-way and lands on the next pin. MapLibre's own globe shader
// (projectTileFor3D) lifts each point straight up from the surface and depth-tests it, so the arc hides behind the horizon.
// The flat ground track stays underneath as its shadow.
const RISE = 0.25, RISE_MAX = 2000e3, ARC_PX = 2.2;   // peak = 25% of trip length (max 2000 km); ribbon width on screen
const TILT = 30 * Math.PI / 180;   // arc plane leans this far to the left of travel, so the curve reads from above too
const arcLayer = {
  id: 'arc', type: 'custom', renderingMode: '3d', count: 0, fade: 0,
  onAdd(map, gl) { this.gl = gl; this.buf = gl.createBuffer(); },
  set(verts) {
    const gl = this.gl;
    this.count = gl && verts ? verts.length / 4 : 0;
    if (!this.count) return;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buf);
    gl.bufferData(gl.ARRAY_BUFFER, verts, gl.DYNAMIC_DRAW);
  },
  prog(gl, sd) {   // one program per projection variant: the globe hands over to flat mercator past ~zoom 12 (case-study zoom)
    if (this.p?.[sd.variantName]) return this.p[sd.variantName];
    const sh = (type, src) => { const o = gl.createShader(type); gl.shaderSource(o, src); gl.compileShader(o); return o; };
    const p = gl.createProgram();
    gl.attachShader(p, sh(gl.VERTEX_SHADER, `#version 300 es
${sd.vertexShaderPrelude}
${sd.define}
in vec3 a_pos;
in float a_t;   // 0 at the start pin, 1 at the end pin
out float v_t;
void main() { v_t = a_t; gl_Position = projectTileFor3D(a_pos.xy, a_pos.z); }`));
    gl.attachShader(p, sh(gl.FRAGMENT_SHADER, `#version 300 es
precision highp float;
uniform vec4 u_color;
uniform float u_fade;   // 0 → 1: transparency sweeps from the start pin (0.5 = start gone, end solid) to the end
in float v_t;
out vec4 fragColor;
void main() { fragColor = u_color * clamp(v_t + 1.0 - 2.0 * u_fade, 0.0, 1.0); }`));
    gl.linkProgram(p);
    const u = n => gl.getUniformLocation(p, n);
    return (this.p ??= {})[sd.variantName] = { p, a: gl.getAttribLocation(p, 'a_pos'), at: gl.getAttribLocation(p, 'a_t'), u: {
      m: u('u_projection_matrix'), tile: u('u_projection_tile_mercator_coords'), tr: u('u_projection_transition'),
      fb: u('u_projection_fallback_matrix'), color: u('u_color'), fade: u('u_fade') } };
  },
  render(gl, args) {
    if (!this.count) return;
    const { p, a, at, u } = this.prog(gl, args.shaderData), d = args.defaultProjectionData;
    gl.useProgram(p);
    gl.uniformMatrix4fv(u.m, false, new Float32Array(d.mainMatrix));
    gl.uniform4f(u.tile, ...d.tileMercatorCoords);
    gl.uniform1f(u.tr, d.projectionTransition);
    gl.uniformMatrix4fv(u.fb, false, new Float32Array(d.fallbackMatrix));   // flat matrix the globe blends into near zoom 11-12
    gl.uniform4f(u.color, 0.92, 0.91, 0.89, 0.95);   // #F7F5F0, premultiplied alpha 0.95
    gl.uniform1f(u.fade, this.fade);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buf);
    gl.enableVertexAttribArray(a); gl.enableVertexAttribArray(at);
    gl.vertexAttribPointer(a, 3, gl.FLOAT, false, 16, 0);   // [x, y, z, t] per vertex
    gl.vertexAttribPointer(at, 1, gl.FLOAT, false, 16, 12);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, this.count);
  },
};
// Ribbon vertices for leg a→b drawn up to progress `upto`: [mercX, mercY, metres up, t] × 2 per sample (left/right edge).
// Ends sit on the 3D terrain so they meet the pins in the mountains too.
function arcVerts(a, b, upto = 1, n = 128) {
  const peak = Math.min(RISE * angle(a, b) * 6371e3, RISE_MAX);
  if (peak < 1e3 || upto <= 0) return null;
  const m = Math.max(1, Math.round(n * upto));
  const ea = map.queryTerrainElevation([a.lng, a.lat]) || 0, eb = map.queryTerrainElevation([b.lng, b.lat]) || 0;
  const half = ARC_PX / 2 / (512 * 2 ** map.getZoom());   // screen px → mercator units (same at every latitude)
  const pts = [];
  for (let j = 0; j <= m; j++) {
    const t = j / n, g = slerp(a, b, t), c = maplibregl.MercatorCoordinate.fromLngLat([g.lng, g.lat]);
    const g2 = slerp(a, b, t + 1e-3), c2 = maplibregl.MercatorCoordinate.fromLngLat([g2.lng, g2.lat]);
    let dx = c2.x - c.x; const dy = c2.y - c.y; if (Math.abs(dx) > 0.5) dx -= Math.sign(dx);   // across the antimeridian
    const d = Math.hypot(dx, dy) || 1, h = peak * Math.sin(Math.PI * t);   // gentle convex bow: height is above the ground, so it rides the earth's curve
    const side = h * Math.sin(TILT) * c.meterInMercatorCoordinateUnits() / d;   // left of travel = (dy, -dx) in mercator (y points south)
    pts.push([c.x + dy * side, c.y - dx * side, h * Math.cos(TILT) + ea + (eb - ea) * t, t]);
  }
  const out = new Float32Array(pts.length * 8);
  pts.forEach((q, j) => {
    const r = pts[Math.min(j + 1, pts.length - 1)], l = pts[Math.max(j - 1, 0)];
    const dx = r[0] - l[0], dy = r[1] - l[1], len = Math.hypot(dx, dy) || 1, nx = -dy / len * half, ny = dx / len * half;
    out.set([q[0] + nx, q[1] + ny, q[2], q[3], q[0] - nx, q[1] - ny, q[2], q[3]], j * 8);
  });
  return out;
}
let arcArgs = [];
// fade: 0 solid … 1 gone, sweeping from the start pin; the ground shadow fades as a whole alongside
export const setArc = (leg, upto, fade = 0) => {
  arcArgs = [leg, upto, fade]; arcLayer.fade = fade; arcLayer.set(leg ? arcVerts(...leg, upto) : null);
  map.setPaintProperty('trips', 'line-opacity', 1 - fade); map.triggerRepaint();
};
const fc = features => ({ type: 'FeatureCollection', features });

// Lat/long grid every 15°, densified so lines follow the globe's curve
function graticule() {
  const lines = [];
  for (let lng = -180; lng < 180; lng += 15) lines.push(Array.from({ length: 81 }, (_, k) => [lng, -80 + k * 2]));
  for (let lat = -75; lat <= 75; lat += 15) lines.push(Array.from({ length: 181 }, (_, k) => [-180 + k * 2, lat]));
  return fc(lines.map(c => ({ type: 'Feature', geometry: { type: 'LineString', coordinates: c } })));
}

export function createMap(first) {   // throws when WebGL is unavailable: caller shows the ERROR state
  map = new maplibregl.Map({
    container: 'map',
    center: [first.lng, first.lat], zoom: baseZoom(first.lat), pitch: VIEW.pitch, maxPitch: 85,
    scrollZoom: false, keyboard: false,      // wheel = timeline, arrows = timeline
    doubleClickZoom: false, boxZoom: false, touchZoomRotate: false, touchPitch: false, dragRotate: false,  // fixed zoom: drag to turn only
    attributionControl: { compact: true,
      customAttribution: 'Built by karthikiyer365. For more works check out <a href="https://karthikiyer.info" target="_blank">karthikiyer.info</a>' },
    style: {
      version: 8,
      projection: { type: 'globe' },
      glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
      sky: { 'sky-color': '#0C0D09', 'horizon-color': '#0C0D09', 'fog-color': '#0C0D09', 'atmosphere-blend': 0 },
      sources: {
        omt: { type: 'vector', url: 'https://tiles.openfreemap.org/planet',
          attribution: '<a href="https://openfreemap.org" target="_blank">OpenFreeMap</a> © <a href="https://www.openmaptiles.org/" target="_blank">OpenMapTiles</a> © <a href="https://www.openstreetmap.org/copyright" target="_blank">OpenStreetMap</a>' },
        shade: { type: 'raster-dem', tiles: [DEM], encoding: 'terrarium', tileSize: 256, maxzoom: 15,
          attribution: 'Terrain: <a href="https://github.com/tilezen/joerd" target="_blank">Tilezen / AWS</a>' },
        relief: { type: 'raster-dem', tiles: [DEM], encoding: 'terrarium', tileSize: 256, maxzoom: 15 },
        grid: { type: 'geojson', data: graticule() },
        // Natural Earth 10m admin-1: every state of India and USA (simplified to 0.02°, sub-pixel at globe view).
        states: { type: 'geojson', data: 'states.json' },
        trips: { type: 'geojson', data: fc([]) },
        pins: { type: 'geojson', data: fc([]) },
      },
      layers: [
        { id: 'land', type: 'background', paint: { 'background-color': '#131B0E' } },
        { id: 'hillshade', type: 'hillshade', source: 'shade', paint: {
          'hillshade-shadow-color': '#030402', 'hillshade-highlight-color': '#A39577', 'hillshade-accent-color': '#1C2613',
          'hillshade-exaggeration': 0.55, 'hillshade-illumination-direction': 315, 'hillshade-illumination-anchor': 'map' } },
        { id: 'landcover', type: 'fill', source: 'omt', 'source-layer': 'landcover', minzoom: 9,
          filter: ['in', ['get', 'class'], ['literal', ['wood', 'farmland', 'grass', 'wetland', 'rock', 'ice']]],
          paint: { 'fill-color': ['match', ['get', 'class'], 'wood', '#0C1309', 'rock', '#302D25', 'ice', '#5E5849', 'wetland', '#0D130A', '#182110'],
            'fill-opacity': fade(0.55) } },
        // parks: national parks / reserves / protected areas, tinted with a dashed edge
        { id: 'park', type: 'fill', source: 'omt', 'source-layer': 'park', minzoom: 9,
          paint: { 'fill-color': '#1C2613', 'fill-opacity': fade(0.35) } },
        { id: 'park-line', type: 'line', source: 'omt', 'source-layer': 'park', minzoom: 9,
          paint: { 'line-color': '#A39577', 'line-width': 0.8, 'line-dasharray': [4, 3], 'line-opacity': fade(0.6) } },
        { id: 'water', type: 'fill', source: 'omt', 'source-layer': 'water', paint: { 'fill-color': '#000000' } },
        { id: 'waterway', type: 'line', source: 'omt', 'source-layer': 'waterway', minzoom: 9, layout: { 'line-cap': 'round' },
          paint: { 'line-color': '#000000', 'line-width': ['match', ['get', 'class'], 'river', 1.6, 0.6], 'line-opacity': fade(1) } },
        { id: 'state', type: 'fill', source: 'states', filter: ['in', ['get', 'name'], ['literal', []]],
          paint: { 'fill-color': '#55613A', 'fill-opacity': 0.35 } },
        { id: 'state-line', type: 'line', source: 'states', filter: ['in', ['get', 'name'], ['literal', []]],
          paint: { 'line-color': 'rgba(205,190,159,0.55)', 'line-width': 1 } },
        { id: 'grid', type: 'line', source: 'grid', paint: { 'line-color': 'rgba(205,190,159,0.10)', 'line-width': 0.5 } },
        { id: 'coast', type: 'line', source: 'omt', 'source-layer': 'water', paint: { 'line-color': 'rgba(163,149,119,0.45)', 'line-width': 0.5 } },
        { id: 'borders', type: 'line', source: 'omt', 'source-layer': 'boundary',
          filter: ['all', ['==', ['get', 'admin_level'], 2], ['!=', ['get', 'maritime'], 1]],
          paint: { 'line-color': 'rgba(163,149,119,0.4)', 'line-width': 0.5, 'line-dasharray': [3, 2] } },
        { id: 'roads', type: 'line', source: 'omt', 'source-layer': 'transportation', minzoom: 9,
          filter: ['in', ['get', 'class'], ['literal', ['motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'minor', 'service', 'track']]],
          layout: { 'line-cap': 'round', 'line-join': 'round' },
          paint: {
            'line-color': ['match', ['get', 'class'], ['motorway', 'trunk', 'primary'], '#CDBE9F', ['secondary', 'tertiary'], '#A39577', '#655C49'],
            'line-width': ['match', ['get', 'class'], ['motorway', 'trunk'], 1.6, 'primary', 1.3, ['secondary', 'tertiary'], 0.9, 0.5],
            'line-opacity': fade(0.7) } },
        { id: 'places', type: 'symbol', source: 'omt', 'source-layer': 'place', minzoom: 5,
          filter: ['in', ['get', 'class'], ['literal', ['city', 'town']]],
          layout: { 'text-field': NAME, 'text-font': ['Noto Sans Regular'], 'text-size': 10, 'text-letter-spacing': 0.06 },
          paint: { 'text-color': '#A39577', 'text-halo-color': '#0C0D09', 'text-halo-width': 1 } },
        { id: 'road-names', type: 'symbol', source: 'omt', 'source-layer': 'transportation_name', minzoom: 11,
          filter: ['in', ['get', 'class'], ['literal', ['motorway', 'trunk', 'primary', 'secondary']]],
          layout: { 'symbol-placement': 'line', 'text-field': ['coalesce', ['get', 'ref'], NAME], 'text-font': ['Noto Sans Regular'], 'text-size': 9 },
          paint: { 'text-color': '#A39577', 'text-halo-color': '#0C0D09', 'text-halo-width': 1 } },
        { id: 'villages', type: 'symbol', source: 'omt', 'source-layer': 'place', minzoom: 10,
          filter: ['in', ['get', 'class'], ['literal', ['village', 'hamlet']]],
          layout: { 'text-field': NAME, 'text-font': ['Noto Sans Regular'], 'text-size': 9 },
          paint: { 'text-color': '#A39577', 'text-halo-color': '#0C0D09', 'text-halo-width': 1, 'text-opacity': fade(0.85) } },
        { id: 'park-names', type: 'symbol', source: 'omt', 'source-layer': 'park', minzoom: 9,
          filter: ['==', ['geometry-type'], 'Point'],   // the park layer carries one label point per park
          layout: { 'text-field': NAME, 'text-font': ['Noto Sans Regular'], 'text-size': 10, 'text-letter-spacing': 0.08,
            'text-transform': 'uppercase', 'text-max-width': 10 },
          paint: { 'text-color': '#9AA67E', 'text-halo-color': '#0C0D09', 'text-halo-width': 1, 'text-opacity': fade(0.85) } },
        // peaks: name + height, the terrain read-out at close range
        { id: 'peaks', type: 'symbol', source: 'omt', 'source-layer': 'mountain_peak', minzoom: 9,
          filter: ['all', ['==', ['get', 'class'], 'peak'], ['has', 'ele']],
          layout: { 'text-field': ['format', NAME, {}, '\n', {}, ['concat', ['to-string', ['get', 'ele']], ' m'], { 'font-scale': 0.85 }],
            'text-font': ['Noto Sans Regular'], 'text-size': 9, 'text-letter-spacing': 0.04 },
          paint: { 'text-color': '#CDBE9F', 'text-halo-color': '#0C0D09', 'text-halo-width': 1, 'text-opacity': fade(0.9) } },
        { id: 'trips', type: 'line', source: 'trips', layout: { 'line-cap': 'round' },
          // the leg being flown: its ground shadow under the 3D arc
          paint: { 'line-color': 'rgba(205,190,159,0.22)', 'line-width': 1 } },
        // pulse ring under the current stop's pins; radius + opacity animated in pulse()
        { id: 'pulse', type: 'circle', source: 'pins', paint: {
          'circle-opacity': 0, 'circle-stroke-width': 1, 'circle-stroke-color': '#F7F5F0', 'circle-pitch-alignment': 'viewport' } },
        { id: 'pins', type: 'circle', source: 'pins', paint: {
          'circle-radius': ['case', ['get', 'current'], 4, 3],
          'circle-color': ['case', ['get', 'current'], '#F7F5F0', '#A39577'],
          'circle-stroke-width': ['case', ['get', 'current'], 5, 0],
          'circle-stroke-color': 'rgba(205,190,159,0.18)',
          'circle-pitch-alignment': 'viewport' } },
        // invisible hover/click target 3px wider than each pin, so the tooltip fires near the dot, not only on it
        { id: 'pins-hit', type: 'circle', source: 'pins', paint: { 'circle-radius': ['case', ['get', 'current'], 7, 6], 'circle-opacity': 0 } },
      ],
    },
  });
  // MapLibre opens the credits box on load; marking it compact ourselves keeps it shut until the (i) is clicked
  const credits = map.getContainer().querySelector('.maplibregl-ctrl-attrib');
  credits.classList.add('maplibregl-compact'); credits.classList.remove('maplibregl-compact-show'); credits.removeAttribute('open');
  map.on('zoom', () => setArc(...arcArgs));   // ribbon width is baked per zoom: rebuild so it stays ARC_PX thin when zooming in
  return map;
}

export const pinFeatures = (P, cur) => fc(P.map(p => ({ type: 'Feature', properties: { ...p, current: p.d === cur }, geometry: { type: 'Point', coordinates: [p.lng, p.lat] } })));
export const tripFeatures = coords => fc(coords ? [{ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: coords } }] : []);
export const setStates = list => {
  const f = ['in', ['get', 'name'], ['literal', [...new Set(list.map(p => p.state || p.region))]]];
  map.setFilter('state', f); map.setFilter('state-line', f);
};

// Pulse: every pin sends out a ring that grows and fades; the current stop's ring is bright, the rest faint.
// Reduce Motion: same ring, slower.
const PULSE = reduce ? 4000 : 2200;   // ms per ring
function pulse(now) {
  const k = now % PULSE / PULSE;
  map.setPaintProperty('pulse', 'circle-radius', 4.5 + k * 16);
  map.setPaintProperty('pulse', 'circle-stroke-opacity', ['case', ['get', 'current'], 0.75 * (1 - k), 0]);   // only the current stop pulses
  requestAnimationFrame(pulse);
}

// Map ready: terrain on, 3D arc under the pins, pulse running, then hand over.
export const ready = onReady => map.on('load', () => {
  map.setTerrain({ source: 'relief', exaggeration: 1.5 });
  map.addLayer(arcLayer, 'pulse');
  requestAnimationFrame(pulse);
  onReady();
});
