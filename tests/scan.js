// Which cards does the app suggest for what the photo says? Run: node tests/scan.js
const assert = require('assert');
const src = require('fs').readFileSync(__dirname + '/../index.html', 'utf8');
const body = f => src.match(new RegExp(`^function ${f}\\(.*}$`, 'm'))?.[0] || src.match(new RegExp(`^function ${f}\\([\\s\\S]*?^}`, 'm'))[0];
const rankCards = new Function(['normNum', 'normName', 'rankCards'].map(body).join('\n') + '; return rankCards')();
const totals = { ecard1: 165, 'sv03.5': 165, base3: 62, neo2: 75, xy1: 146 };
const cards = (name, ...ids) => ids.map(id => ({ id, name, localId: id.split('-').pop() }));
const top = (list, name, no) => { const { ranked, certain } = rankCards(list, name, no, totals); return [ranked[0].id, certain.length]; };

const venusaur = [...cards('Venusaur ex', 'sv03.5-003', 'sv03.5-182'), ...cards('Venusaur', 'xy1-17', 'ecard1-30', 'ecard1-67', 'ecard1-13')];
assert.deepEqual(top(venusaur, 'Venusaur', '67/165'), ['ecard1-67', 1]);
assert.deepEqual(top(venusaur, 'Venusaur', '17/165'), ['ecard1-67', 0], 'misread digit: never certain, right card first');
assert.deepEqual(top(cards('Blastoise', 'ecard1-4', 'ecard1-36', 'xy1-6'), 'Blastoise', '06/165'), ['ecard1-36', 0], 'lost digit');
assert.deepEqual(top(cards('Kingler', 'xy1-36', 'base3-38'), 'Kingler', '36/62'), ['base3-38', 0], 'set size beats a number from another set');
assert.deepEqual(top([...cards('Icognito', 'xy1-30'), ...cards('Icognito A', 'neo2-14')], 'Icognito [A]', '14/75'), ['neo2-14', 1]);
assert.equal(rankCards(venusaur, 'Venusaur', '67/165', {}).certain.length, 0, 'set sizes unknown: ask');
assert.equal(rankCards(venusaur, 'Venusaur', '', {}).ranked[0].name, 'Venusaur');
console.log('scan ok');
