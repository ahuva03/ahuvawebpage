// node tools/check.mjs: checks the small pure helpers (no browser needed).
import assert from 'node:assert/strict';
import { slug, toProject } from '../src/data/data.js';
import { weave } from '../src/case/weave.js';

assert.equal(slug('Shunya Farms'), 'shunya-farms');
assert.equal(slug('  Café — Nord! '), 'cafe-nord');
const p = toProject({ year: '2024', month: '3', title: 'Shunya Farms', lat: '12', lng: '77', brief: 'Intro', 'text 1': 'A', 'text 3': 'C' });
assert.equal(p.text, 'Intro');
assert.equal(p.folder, 'shunya-farms');
assert.deepEqual(p.texts, ['A', undefined, 'C']);
assert.deepEqual(weave([1, 2, 3, 4, 5, 6], ['a', 'b', 'c']), [1, 'a', 2, 3, 'b', 4, 5, 6, 'c']);
assert.deepEqual(weave([1, 2, 3, 4], ['a', '', 'c']), [1, 'a', 2, 3, 4, 'c']);   // empty text 2 skipped
assert.deepEqual(weave([1], ['a', 'b', 'c']), [1, 'a', 'b', 'c']);
assert.deepEqual(weave([], ['', 'b', '']), ['b']);   // no media → text only
console.log('ok');
