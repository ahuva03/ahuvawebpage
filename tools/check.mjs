// node tools/check.mjs: checks the small pure helpers (no browser needed).
import assert from 'node:assert/strict';
import { slug, toProject } from '../src/data/data.js';
import { weave } from '../src/case/weave.js';

assert.equal(slug('Shunya Farms'), 'shunya-farms');
assert.equal(slug('  Café — Nord! '), 'cafe-nord');
const p = toProject({ year: '2024', month: '3', title: 'Shunya Farms', lat: '12', lng: '77', blocks: 'Site | Dry land\nno pipe\nBuild | Walls | stone' });
assert.deepEqual(p.blocks, [{ heading: 'Site', text: 'Dry land' }, { heading: 'Build', text: 'Walls | stone' }]);
assert.equal(p.folder, 'shunya-farms');
assert.deepEqual(weave([1, 2, 3, 4, 5, 6], ['a', 'b']), [1, 2, 'a', 3, 4, 'b', 5, 6]);
assert.deepEqual(weave([1, 2, 3], ['a']), [1, 2, 'a', 3]);
assert.deepEqual(weave([1, 2], []), [1, 2]);
console.log('ok');
