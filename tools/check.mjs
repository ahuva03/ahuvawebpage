// node tools/check.mjs: checks the small pure helpers (no browser needed).
import assert from 'node:assert/strict';
import { slug, toProject, category } from '../src/data/data.js';

assert.equal(slug('Shunya Farms'), 'shunya-farms');
assert.equal(slug('  Café — Nord! '), 'cafe-nord');
const p = toProject({ year: '2024', month: '3', title: 'Shunya Farms', lat: '12', lng: '77', brief: 'Intro', 'text 1': 'A', 'text 3': 'C' });
assert.equal(p.text, 'Intro');
assert.equal(p.folder, 'shunya-farms');
assert.deepEqual(p.texts, ['A', undefined, 'C']);
assert.deepEqual(p.tags, []);   // no categories column → none
assert.deepEqual(toProject({ year: '2026', title: 'F', lat: '1', lng: '1', categories: 'LANDSCAPES, COMMUNITY,ARCH ,' }).tags, ['LANDSCAPES', 'COMMUNITY', 'ARCH']);
assert.deepEqual(['ARCH', 'self', 'COMM'].map(category), ['Architecture', 'Personal', 'Comm']);   // unknown code: title-cased, never dropped
console.log('ok');
