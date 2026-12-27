// Plays random duels with the damage rule from index.html. Run: node tests/duel.js
const assert = require('assert');
const src = require('fs').readFileSync(__dirname + '/../index.html', 'utf8');
const { duelDamage, duelStats, duelBotMove, ARENA } = new Function('const DUEL_MAX_ENERGY = 5;'
  + ['duelDamage', 'duelStats', 'duelBotMove'].map(f => src.match(new RegExp(`^function ${f}\\([\\s\\S]*?^}`, 'm'))[0]).join('\n')
  + src.match(/^const duelStrong = .*$/m)[0] + src.match(/^const ARENA = \[[\s\S]*?^\];/m)[0] + '; return { duelDamage, duelStats, duelBotMove, ARENA }')();

// Random real cards from eight sets (1999 to 2025): [HP, type, weakness, [damage, cost], ...]
const card = ([hp, type, weak, ...attacks]) => duelStats({ hp, types: [type], weaknesses: [{ type: weak }], attacks: attacks.map(([damage, cost]) => ({ name: 'x', damage, cost: Array(cost).fill('Colorless') })) });
const small = [
  [50, "Grass", "Fire", [20, 2]], [60, "Lightning", "Fighting", [30, 3], [80, 4]], [60, "Grass", "Fire", [10, 2]], [40, "Grass", "Fire", [10, 1]], [60, "Grass", "Fire", [10, 1]],
  [40, "Darkness", "Lightning", [10, 1]], [80, "Fighting", "Grass", [20, 2], [60, 3]], [40, "Darkness", "Fighting", [10, 1]], [80, "Metal", "Fire", [60, 3]], [80, "Grass", "Fire", [10, 1]],
  [60, "Lightning", "Fighting", [10, 1], [60, 2]], [40, "Colorless", "Fighting"], [40, "Colorless", "Lightning", [10, 2]], [60, "Darkness", "Fighting", [20, 2]], [80, "Water", "Lightning", [50, 3], [30, 4]],
  [70, "Grass", "Fire", [10, 1]], [60, "Colorless", "Fighting"], [80, "Grass", "Fire", [90, 2]], [80, "Grass", "Fire", [30, 2]], [70, "Psychic", "Darkness", [10, 2], ["30×", 2]],
  [50, "Darkness", "Fighting", [10, 1]], [60, "Grass", "Fire", [10, 1], [20, 2]], [80, "Psychic", "Psychic", [30, 3]], [60, "Colorless", "Lightning", [20, 1]], [70, "Lightning", "Fighting", [20, 1]],
  [40, "Grass", "Fire", [10, 1]], [80, "Colorless", "Lightning", [20, 1]], [60, "Darkness", "Fighting", [20, 2]], [70, "Lightning", "Fighting", ["30+", 2], [20, 2]], [50, "Lightning", "Fighting"],
].map(card);
const big = [
  [210, "Grass", "Fire", ["30+", 1], [100, 3], [150, 3]], [170, "Fighting", "Grass", [50, 1], [180, 2]], [200, "Metal", "Fire", ["40+", 2], [140, 4]], [220, "Lightning", "Fighting", ["120+", 4]], [170, "Grass", "Fire", [10, 1], ["60+", 2]],
  [220, "Colorless", "Lightning", [160, 4]], [180, "Psychic", "Darkness"], [340, "Fighting", "Psychic", [130, 1], [270, 2]], [220, "Metal", "Fire", [160, 4]], [170, "Grass", "Fire", [140, 4]],
  [190, "Fire", "Lightning", [180, 4]], [330, "Water", "Lightning", ["140×", 2]], [170, "Dragon", "Fairy", [100, 4]], [330, "Fighting", "Grass", [50, 1], [180, 3]], [200, "Fire", "Water", ["50×", 2], [110, 2]],
  [310, "Psychic", "Darkness", ["90+", 2], [120, 2]], [180, "Dragon", "", [180, 2]], [310, "Psychic", "Darkness", ["90+", 2], [120, 2]], [230, "Fighting", "Grass", [80, 3], [210, 4]], [300, "Water", "Lightning", [100, 3], ["180+", 5]],
  [180, "Psychic", "Darkness"], [180, "Water", "Metal", [130, 4]], [160, "Fighting", "Grass", [100, 3]], [330, "Lightning", "Fighting", ["50×", 1], [220, 2]], [270, "Darkness", "Fighting", [70, 2], [150, 3]],
  [180, "Psychic", "Darkness", ["30×", 2]], [210, "Fire", "Water", [20, 1], ["100+", 3]], [220, "Lightning", "Fighting", [220, 3]], [160, "Water", "Lightning", ["50×", 2], [120, 4]], [240, "Darkness", "Fighting", ["110+", 4]],
].map(card);
const trio = l => [...l].sort(() => Math.random() - 0.5).slice(0, 3).map(s => ({ s, hp: s.hp }));

function play(teams, w) {
  const energy = [0, 0];
  for (let turns = 1; turns < 500; turns++, w = 1 - w) {
    const me = teams[w].find(x => x.hp > 0), foe = teams[1 - w].find(x => x.hp > 0);
    energy[w] = Math.min(5, energy[w] + 1);
    const hits = me.s.atks.filter(a => a.cost <= energy[w]).map(a => ({ a, ...duelDamage(me.s, foe.s, a) }));
    const best = hits.sort((x, y) => y.dmg - x.dmg)[0];
    if (!best || (hits.length < me.s.atks.length && best.dmg < foe.hp && Math.random() < 0.5)) { energy[w] = Math.min(5, energy[w] + 1); continue; }
    energy[w] -= best.a.cost;
    foe.hp -= best.dmg;
    if (teams[1 - w].every(x => x.hp <= 0)) return { winner: w, turns };
  }
  assert.fail('duel never ends');
}
let wins = 0, turns = 0;
const N = 5000;
for (let i = 0; i < N; i++) { const r = play([trio(small), trio(big)], i % 2); wins += r.winner === 0; turns += r.turns; }
console.log(`small teams win ${Math.round(wins / N * 100)} %, ${Math.round(turns / N)} turns on average`);
assert(wins / N > 0.25 && wins / N < 0.75, 'small cards need a fair chance');
assert.equal(duelStats({ category: 'Trainer' }).hp, 0);
assert.equal(duelStats({ hp: 60 }).atks.length, 1);   // no damaging attack: still able to fight
for (const a of [...small, ...big]) for (const d of [...small, ...big]) for (const k of a.atks) assert(duelDamage(a, d, k).dmg < d.hp, 'nobody goes down in one hit');

// Arena: a player who thinks (skill 1) with random cards against each trainer
function playArena(cards, foe) {
  const side = team => ({ team: team.map(s => ({ c: { duel: s }, hp: s.hp })), at: 0, energy: 0 });
  const p = [side(cards), side(foe.cards.map(([, , , hp, type, weak, ...atks]) => ({ hp, types: [type], weak: [weak], atks: atks.map(([, , dmg, cost]) => ({ dmg, cost })) })))];
  for (let n = 0, w = Math.random() < 0.5 ? 0 : 1; n < 500; n++, w = 1 - w) {
    const me = p[w], it = p[1 - w];
    me.energy = Math.min(5, me.energy + 1);
    let m;
    while ((m = duelBotMove(me, it, w ? foe.skill : 1)).swap != null) { assert(me.team[m.swap].hp > 0 && me.energy > 0); me.at = m.swap; me.energy--; }
    if (m.charge) { me.energy = Math.min(5, me.energy + 1); continue; }
    const a = me.team[me.at].c.duel.atks[m.atk], t = it.team[it.at];
    assert(a.cost <= me.energy, 'bot pays for its attacks');
    me.energy -= a.cost;
    t.hp = Math.max(0, t.hp - duelDamage(me.team[me.at].c.duel, t.c.duel, a).dmg);
    if (!t.hp && (it.at = it.team.findIndex(x => x.hp)) < 0) return w === 0;
  }
  assert.fail('arena duel never ends');
}
const pool = [...small, ...big];
const rates = ARENA.map(foe => { let won = 0; for (let i = 0; i < 1500; i++) won += playArena(trio(pool).map(x => x.s), foe); return Math.round(won / 15); });
console.log('arena, wins in %:', ARENA.map((a, i) => a.name + ' ' + rates[i]).join(', '));
assert(rates[0] > 70 && rates.at(-1) > 15 && rates.at(-1) < 50, 'easy start, hard but beatable end');
