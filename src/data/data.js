// DATA: published Google Sheet (CSV) → project objects. Pure: no DOM, no map.
// One row per project, so adding/removing work needs no code change.
// Sheet edits show up here ~5 min later (Google's publish cache).
// Columns: year, month (blank = sits on the year dot), title, city, region, state (name in states.json, blank = region),
//          lat, lng, brief (card copy, blank = placeholder), hidden (TRUE = left out),
//          text 1, text 2, text 3 (case-study text blocks, blank = left out), categories (codes, comma-separated).
//          Other columns are ignored.
// year/month are separate numbers because Sheets turns '2019.10' into 2019.1.
export const PROJECTS_URL = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vQ-RJ48y5UhICs6JECsHHdEhFKTPQITwVAswjTrZKPRMpanq1QJAcLA0z_le1_clwGMNZLdQ2X94pgR/pub?output=csv';

export function parseCSV(s) {   // RFC 4180: quoted fields may hold commas, newlines and "" escapes
  const rows = [[]]; let f = '', q = false;
  for (let k = 0; k < s.length; k++) {
    const c = s[k];
    if (q) { if (c !== '"') f += c; else if (s[k + 1] === '"') { f += '"'; k++; } else q = false; }
    else if (c === '"') q = true;
    else if (c === ',') { rows.at(-1).push(f); f = ''; }
    else if (c === '\n') { rows.at(-1).push(f); f = ''; rows.push([]); }
    else if (c !== '\r') f += c;
  }
  rows.at(-1).push(f);
  const [head, ...body] = rows.filter(r => r.some(v => v.trim()));
  return body.map(r => Object.fromEntries(head.map((h, j) => [h.trim().toLowerCase(), (r[j] ?? '').trim()])));
}

// Sheet rows are edited by hand: a bad row is skipped with a console warning instead of breaking the page.
export function toProject(r) {
  if (/^true$/i.test(r.hidden)) return null;
  const y = +r.year, m = r.month ? +r.month : 0, lat = parseFloat(r.lat), lng = parseFloat(r.lng);
  const ok = Number.isInteger(y) && y > 1900 && Number.isInteger(m) && m >= 0 && m <= 12 && r.title
    && Math.abs(lat) <= 90 && Math.abs(lng) <= 180;
  if (!ok) { console.warn('projects.csv: skipped row', r); return null; }
  return { d: m ? `${y}.${String(m).padStart(2, '0')}` : `${y}`, title: r.title, city: r.city || r.title, region: r.region,
    state: r.state || undefined, lat, lng, text: r.brief, folder: slug(r.title),
    texts: [r['text 1'], r['text 2'], r['text 3']], tags: (r.categories || '').split(',').map(c => c.trim()).filter(Boolean) };
}

// Category code (sheet) → name on the card. A code not listed here shows title-cased, so a new one never disappears.
const CATEGORIES = { SELF: 'Personal', LEARNING: 'Learning', DESIGN: 'Design', RESEARCH: 'Research', ARCH: 'Architecture', LANDSCAPES: 'Landscapes', COMMUNITY: 'Community' };
export const category = c => CATEGORIES[c.toUpperCase()] ?? c[0].toUpperCase() + c.slice(1).toLowerCase();

// Case-study media folder: projects/<folder>/, named from the title ('Shunya Farms' → 'shunya-farms').
export const slug = s => s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export const loadProjects = () => fetch(PROJECTS_URL, { cache: 'no-cache' }).then(r => r.ok ? r.text() : '').catch(() => '')
  .then(t => t ? parseCSV(t).map(toProject).filter(Boolean) : []);

// one scroll stop per date, newest first: '2027' … '2019.10', '2019.03', '2019' … '1996'
export const datesOf = P => [...new Set(P.map(p => p.d))].sort().reverse();
