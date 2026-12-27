// Plays random duels with the rules from index.html. Run: node tests/duel.js
const assert = require('assert');
const src = require('fs').readFileSync(__dirname + '/../index.html', 'utf8');
const names = ['duelDamage', 'duelUpkeep', 'duelHit', 'duelFx', 'duelStats', 'duelBotMove', 'shuffle', 'arenaCard', 'starChecks', 'towerPower', 'towerFoe', 'guestCode', 'readGuestCode', 'friendPoints', 'friendHearts', 'readFig', 'seededRandom', 'packLine', 'unpackLine', 'readLiveCode'];
const rules = new Function(src.match(/^const (DUEL_MAX_ENERGY|DUEL_DATA|DUEL_SKIP|duelStrong|STAR_SMALL|towerBoss|towerHeal|FRIEND_STEPS|FIG_KEYS|FIG_SIZE) = .*$/mg).join('\n')
  + src.match(/^const ARENA = \[[\s\S]*?^\];/m)[0]
  + names.map(f => src.match(new RegExp(`^function ${f}\\([\\s\\S]*?^}`, 'm'))[0]).join('\n')
  + `; return { ${names}, FIG_SIZE, ARENA, STAR_SMALL, towerBoss, towerHeal }`)();
const { duelDamage, duelUpkeep, duelHit, duelFx, duelStats, duelBotMove, shuffle, arenaCard, starChecks, towerPower, towerFoe, guestCode, readGuestCode, friendHearts, readFig, FIG_SIZE, seededRandom, packLine, unpackLine, readLiveCode, ARENA, STAR_SMALL, towerBoss, towerHeal } = rules;

// Random real cards from eight sets (1999 to 2025): [HP, type, weakness, [damage, cost, special effect], ...]
const card = ([hp, type, weak, ...attacks]) => duelStats({ hp, types: [type], weaknesses: [{ type: weak }], attacks: attacks.map(([damage, cost, effect]) => ({ name: 'x', damage, effect, cost: Array(cost).fill('Colorless') })) });
const small = [
  [50, "Grass", "Fire", [20, 2]],
  [60, "Lightning", "Fighting", [30, 3, "Flip a coin. If heads, the Defending Pokémon is now Paralyzed."], [80, 4]],
  [60, "Grass", "Fire", [10, 2]],
  [40, "Grass", "Fire", [10, 1, "Flip a coin. If heads, Defending Pokémon is now Poisoned."]],
  [60, "Grass", "Fire", [10, 1, "Flip a coin. If heads, prevent all effects of attacks, including damage, done to this Pokémon during your opponent’s next turn."]],
  [40, "Darkness", "Lightning", [10, 1]],
  [80, "Fighting", "Grass", [20, 2], [60, 3]],
  [40, "Darkness", "Fighting", [10, 1]],
  [80, "Metal", "Fire", [60, 3]],
  [80, "Grass", "Fire", [10, 1]],
  [60, "Lightning", "Fighting", [10, 1], [60, 2]],
  [40, "Colorless", "Fighting"],
  [40, "Colorless", "Lightning", [10, 2]],
  [60, "Darkness", "Fighting", [0, 1, "Flip a coin. If heads, your opponent’s Active Pokémon is now Paralyzed."], [20, 2]],
  [80, "Water", "Lightning", [50, 3], [30, 4, "Flip a coin. If heads, the Defending Pokémon is now Paralyzed."]],
  [70, "Grass", "Fire", [10, 1]],
  [60, "Colorless", "Fighting"],
  [80, "Grass", "Fire", [90, 2]],
  [80, "Grass", "Fire", [0, 1, "Your opponent’s Active Pokémon is now Confused."], [30, 2]],
  [70, "Psychic", "Darkness", [10, 2], ["30×", 2]],
  [50, "Darkness", "Fighting", [10, 1]],
  [60, "Grass", "Fire", [10, 1], [20, 2]],
  [80, "Psychic", "Psychic", [30, 3, "Flip a coin. If heads, the Defending Pokémon is now Confused."]],
  [60, "Colorless", "Lightning", [20, 1]],
  [70, "Lightning", "Fighting", [20, 1], [0, 2, "Flip 3 coins. For each heads, choose a random card from your opponent's hand. Your opponent reveals that card and shuffles it into his or her deck."]],
  [40, "Grass", "Fire", [10, 1]],
  [80, "Colorless", "Lightning", [20, 1]],
  [60, "Darkness", "Fighting", [20, 2, "Your opponent's Active Pokémon is now Confused."]],
  [70, "Lightning", "Fighting", ["30+", 2, "Flip a coin. If heads, this attack does 30 damage plus 10 more damage. If tails, Electabuzz does 10 damage to itself."], [20, 2, "Flip a coin. If heads, the Defending Pokémon is now Paralyzed. If Electabuzz is evolved from Elekid, this attack does 20 damage to 1 of your opponent's Benched Pokémon. (Don't apply Weakness and Resistance for Benched Pokémon.)"]],
  [50, "Lightning", "Fighting", [0, 1, "Flip a coin. If heads, your opponent's Active Pokémon is now Paralyzed."]],
].map(card);
const big = [
  [210, "Grass", "Fire", ["30+", 1], [100, 3], [150, 3]],
  [170, "Fighting", "Grass", [50, 1, "Flip a coin until you get tails. For each heads, discard an Energy from your opponent's Active Pokémon."], [180, 2]],
  [200, "Metal", "Fire", ["40+", 2], [140, 4]],
  [220, "Lightning", "Fighting", ["120+", 4]],
  [170, "Grass", "Fire", [10, 1, "Flip a coin. If heads, your opponent's Active Pokémon is now Asleep and Poisoned."], ["60+", 2]],
  [220, "Colorless", "Lightning", [160, 4]],
  [180, "Psychic", "Darkness"],
  [340, "Fighting", "Psychic", [130, 1], [270, 2]],
  [220, "Metal", "Fire", [160, 4]],
  [170, "Grass", "Fire", [140, 4]],
  [190, "Fire", "Lightning", [180, 4]],
  [330, "Water", "Lightning", ["140×", 2]],
  [170, "Dragon", "Fairy", [100, 4]],
  [330, "Fighting", "Grass", [50, 1], [180, 3]],
  [200, "Fire", "Water", ["50×", 2], [110, 2]],
  [310, "Psychic", "Darkness", ["90+", 2], [120, 2]],
  [180, "Dragon", "", [180, 2]],
  [310, "Psychic", "Darkness", ["90+", 2], [120, 2]],
  [230, "Fighting", "Grass", [80, 3], [210, 4]],
  [300, "Water", "Lightning", [100, 3], ["180+", 5]],
  [180, "Psychic", "Darkness"],
  [180, "Water", "Metal", [130, 4]],
  [160, "Fighting", "Grass", [100, 3, "Heal 30 damage from this Pokémon."]],
  [330, "Lightning", "Fighting", ["50×", 1], [220, 2]],
  [270, "Darkness", "Fighting", [70, 2], [150, 3]],
  [180, "Psychic", "Darkness", ["30×", 2]],
  [210, "Fire", "Water", [20, 1, "Your opponent's Active Pokémon is now Burned."], ["100+", 3]],
  [220, "Lightning", "Fighting", [220, 3]],
  [160, "Water", "Lightning", ["50×", 2], [120, 4]],
  [240, "Darkness", "Fighting", ["110+", 4]],
].map(card);
const pool = [...small, ...big];
const trio = l => [...l].sort(() => Math.random() - 0.5).slice(0, 3);

// Both sides are played by the computer, with the given skill
// hp and energy: what the first player brings along in the tower
function play(teams, skills, start = 0, hp = teams[0].map(s => s.hp), energy = 0) {
  const p = teams.map((team, i) => ({ team: team.map(s => ({ c: { duel: s }, hp: s.hp })), at: 0, energy: i ? start : energy }));
  p[0].team.forEach((x, k) => { x.hp = hp[k]; });
  p[0].at = hp.findIndex(x => x > 0);
  for (let n = 1, w = Math.random() < 0.5 ? 0 : 1; n < 500; n++, w = 1 - w) {
    const me = p[w], it = p[1 - w], next = x => (x.at = x.team.findIndex(c => c.hp > 0)) < 0;
    const up = duelUpkeep(me);
    if (up.skip) continue;
    if (!me.team[me.at].hp && next(me)) return { winner: 1 - w, turns: n, team: p[0].team };
    let m;
    while ((m = duelBotMove(me, it, skills[w])).swap != null) {
      assert(me.team[m.swap].hp > 0 && me.energy > 0);
      me.team[me.at].st = null; me.at = m.swap; me.energy--;
    }
    const x = me.team[me.at], t = it.team[it.at];
    if (m.charge) { x.rested = false; me.energy = Math.min(5, me.energy + 1); continue; }
    const a = x.c.duel.atks[m.atk];
    assert(a.cost <= me.energy, 'attacks are paid for');
    me.energy -= a.cost;
    if (x.st === 'confuse') { x.st = null; if (Math.random() < 0.5) continue; }
    duelHit(x, t, a);
    assert(x.hp > 0 && x.hp <= x.c.duel.hp && t.hp >= 0);
    if (!t.hp && next(it)) return { winner: w, turns: n, team: p[0].team };
  }
  assert.fail('duel never ends');
}
const N = 3000, rate = (a, b, skills, start) => {
  let won = 0, turns = 0;
  for (let i = 0; i < N; i++) { const r = play([a(), b()], skills, start); won += r.winner === 0; turns += r.turns; }
  return { won: Math.round(won / N * 100), turns: Math.round(turns / N) };
};

const fair = rate(() => trio(small), () => trio(big), [1, 1]);
console.log(`small teams win ${fair.won} %, ${fair.turns} turns on average`);
assert(fair.won > 25 && fair.won < 75, 'small cards need a fair chance');
assert.equal(duelStats({ category: 'Trainer' }).hp, 0);
assert.equal(duelStats({ hp: 60 }).atks.length, 1);   // no useful attack: still able to fight
for (const a of pool) for (const d of pool) for (const k of a.atks) for (const luck of [0, 1, 2]) assert(duelDamage(a, d, k, luck).dmg < d.hp, 'nobody goes down in one hit');

// Special effects
assert.deepEqual(duelFx('Flip a coin. If heads, the Defending Pokémon is now Paralyzed.'), { st: 'stun', coin: [1, 'st'] });
assert.deepEqual(duelFx('Flip a coin. If tails, Pikachu does 10 damage to itself.'), { coin: [1, 'recoil'] });
assert.deepEqual(duelFx('Flip 2 coins. This attack does 30 damage for each heads.'), { coin: [2, 'each'] });
assert.deepEqual(duelFx('This Pokémon is now Asleep.'), {});
const sleeper = { team: [{ c: { duel: small[0] }, hp: small[0].hp, st: 'sleep' }], at: 0, energy: 0 };
assert.equal(duelUpkeep(sleeper).skip, 'sleep');
duelHit({ c: { duel: big[0] }, hp: 100 }, sleeper.team[0], { dmg: 0, cost: 1, st: 'sleep' });
assert(!sleeper.team[0].st, 'nobody sleeps twice in a row');

// Arena: a player who always thinks, with random cards, against each trainer
const team = foe => foe.cards.map(([, , , hp, type, weak, ...atks]) => ({ hp, types: [type], weak: [weak], atks: atks.map(([, , dmg, cost, fx]) => ({ dmg, cost, ...fx })) }));
const rates = ARENA.map(foe => rate(() => trio(pool), () => team(foe), [1, foe.skill], foe.energy).won);
console.log('arena, wins in %:', ARENA.map((a, i) => a.name + ' ' + rates[i]).join(', '));
const open = rates.filter((r, i) => !ARENA[i].secret);
assert(open[0] > 70 && open.at(-1) > 15 && open.at(-1) < 50, 'easy start, hard but beatable end');
assert(ARENA.findIndex(a => a.secret) === ARENA.length - 1 && rates.at(-1) > 3 && rates.at(-1) < open.at(-1), 'the secret one is last and the hardest');

// Stars: chance of a thinking player per attempt, with a team picked for the star
const stars = ARENA.map((foe, f) => ['small', 'type', 'safe'].map((id, k) => {
  let won = 0;
  for (let i = 0; i < 1000; i++) {
    const type = shuffle(['Grass', 'Psychic', 'Darkness', 'Water', 'Fighting'])[0];
    const mine = trio(id === 'small' ? pool.filter(c => c.hp <= STAR_SMALL) : id === 'type' ? pool.filter(c => c.types[0] === type) : pool);
    const r = play([mine, team(foe)], [1, foe.skill], foe.energy);
    won += r.winner === 0 && starChecks(r.team)[k];
  }
  return won / 10;
}));
console.log('stars, chance in %:', ARENA.map((a, i) => `${a.name} ${stars[i].map(Math.round).join('/')}`).join(', '));
assert(stars.every(([small, type]) => small && type), 'random teams of that kind can win; the third star needs a well chosen team');

// Tower: how high does a player get with `size` cards in the collection? A clever one tries out in the
// head which help and which fresh card suits the next opponent best, the other one takes what comes.
function climb(size, clever) {
  let cards = shuffle(pool).slice(0, size), foe = towerFoe(1, ARENA.length), power = towerPower(1);
  const theirs = () => foe.cards.map(([f, k]) => arenaCard(ARENA[f].cards[k]).duel);
  const fight = me => play([me.team, theirs()], [clever ? 1 : 0.6, power.skill], power.energy, me.hp, me.energy);
  const chance = me => { let n = 0; for (let i = 0; i < 12; i++) { const r = fight(me); n += r.winner ? 0 : 1 + r.team.reduce((a, x) => a + x.hp / x.c.duel.hp, 0) / 3; } return n; };
  let me = { team: cards.splice(0, 3), energy: 0 };
  me.hp = me.team.map(c => c.hp);
  for (let floor = 1; floor < 500; floor++) {
    assert.equal(foe.cards.length, power.size);
    const r = fight(me);
    if (r.winner) return floor - 1;
    const { team } = me, hp = team.map((c, k) => towerBoss(floor) ? c.hp : r.team[k].hp);
    foe = towerFoe(floor + 1, ARENA.length); power = towerPower(floor + 1);
    const share = hp.map((x, k) => x / team[k].hp), low = share.indexOf(Math.min(...share));
    const fresh = cards.map(c => ({ team: team.with(low, c), hp: hp.with(low, c.hp), energy: 0, c }));
    const heal = { team, hp: hp.map((x, k) => towerHeal(x, team[k].hp)), energy: 0 };
    if (clever) me = [heal, { team, hp, energy: 3 }, ...fresh].map(m => [chance(m), m]).sort((a, b) => b[0] - a[0])[0][1];
    else me = !hp[low] && fresh.length ? fresh[0] : heal;
    if (me.c) cards = cards.filter(c => c !== me.c);
  }
  assert.fail('the tower has to end at some point');
}
const climbs = (size, clever) => Array.from({ length: 200 }, () => climb(size, clever)).sort((a, b) => a - b);
const show = l => `half ${l[100]}, one in ten ${l[180]}, best ${l[199]}`;
const [few, many, kid] = [climbs(6, true), climbs(40, true), climbs(40, false)];
console.log(`tower, floors reached: clever, 6 cards: ${show(few)}; clever, 40 cards: ${show(many)}; less clever, 40 cards: ${show(kid)}`);
assert(kid[100] >= 4 && many[100] > kid[100] && many[100] > few[100] && many[180] < 60, 'a first climb is fun, skill and more cards take you higher');

// Guest trainer codes survive a chat message and strange names; anything broken is refused
const ids = ['base1-58', 'sv03.5-007', 'swsh12.5gg-GG70'];
const code = guestCode({ fig: 9, name: ' Sö|nke <b>\n', say: 'Los, zeig’s mir!', ids });
assert.deepEqual(readGuestCode('Hallo! Füge das ein:\n\n' + code + '\nGesendet von unterwegs'), { fig: 9, name: 'Sö nke <b>', say: 'Los, zeig’s mir!', ids });
for (const bad of ['', undefined, 'PV1|99|x|a,b,c||', 'PV1|1|x|a,b||', 'PV1|1|x|a,,c||', code.slice(0, -3)]) assert.equal(readGuestCode(bad), null);

// Own figure: travels in the code, a broken one falls back to the arena figure, values out of range stay drawable
const own = '10210000052', withOwn = guestCode({ fig: 1, name: 'x', say: '', ids, own });
assert.equal(readGuestCode('a ' + withOwn + ' b').own, own);
assert(!('own' in readGuestCode(withOwn.replace(own, own.slice(1)))));
assert.deepEqual(Object.values(readFig('zzzzzzzzzzz')), FIG_SIZE.map(n => n - 1));

// Friendship: first win gives a heart, five hearts take a while
assert.deepEqual([undefined, { n: 1, w: 0 }, { n: 1, w: 1 }, { n: 30, w: 30 }].map(friend => friendHearts({ friend })), [0, 0, 1, 5]);
// Live duel: the same seed gives both phones the same coins, and a code survives the trip
const [coinsA, coinsB, coinsC] = [7, 7, 8].map(seed => Array.from({ length: 2000 }, seededRandom(seed)));
assert.deepEqual(coinsA, coinsB);
assert.notDeepEqual(coinsA, coinsC);
assert(Math.abs(coinsA.filter(x => x < 0.5).length - 1000) < 120, 'fair coins');
const id = 'pv' + 'a1'.repeat(10), print = Array(32).fill('AB').join(':');
const line = packLine(`a=ice-ufrag:ab+/\r\na=ice-pwd:${'x'.repeat(24)}\r\na=fingerprint:sha-256 ${print}\r\na=candidate:1 1 udp 2113937151 3f2a-11.local 50123 typ host\r\na=candidate:2 1 tcp 1 10.0.0.2 9 typ host\r\n`);
const read = readLiveCode(`Hallo PL2|${id}|${line}| Tschüss`);
assert(read.kind === 2 && read.id === id && packLine(read.line('actpass')) === line);
assert(!line.includes('10.0.0.2'), 'only udp');
assert.equal(readLiveCode(`PL1|${id}|`).kind, 1);
for (const bad of ['', 'PL2|' + id + '|', `PL3|${id}|a,b,c|`, `PL2|${id}|${line.replace('ab+/', 'a\r\na=x')}|`, `PL2|${id}|${line},x_y|`, 'PL1|kurz|']) assert.equal(readLiveCode(bad), null);
