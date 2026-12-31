import assert from 'node:assert/strict';
import * as E from '../js/engine.js';
import { QUESTIONS, ROOMS, ORDERS, FAMILY, SONGS } from '../js/content.js';
import { readFileSync } from 'node:fs';

let seed = 1;
const rng = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const songs = SONGS.map(s => ({ t: s.t, by: s.by, ar: !!s.ar, url: 'x' }));
const date = new Date(2026, 11, 31, 22);
const family = Array.from({ length: 5 }, (_, i) => ({ q: `Who ${i}?`, who: FAMILY[i].name })).concat({ q: 'Skipped?', who: '' }, { q: 'Gone?', who: 'Nobody' });
const make = (o = {}) => E.newGame({ players: FAMILY, teamNames: ['A', 'B'], songs, date, family, ...o }, 0, rng);

// content
for (const [p, list] of Object.entries(QUESTIONS)) {
  assert.ok(list.length >= (p.startsWith('egypt') ? 6 : 18), p);
  assert.equal(new Set(list.map(q => q[0])).size, list.length);
  for (const q of list) { assert.equal(q.length, 5, q[0]); assert.equal(new Set(q).size, 5, q[0]); }
}
for (const o of ORDERS) assert.equal(o.items.length, 4);

// vault code
assert.equal(E.vaultCode(date), '311226');
assert.equal(E.vaultCode(new Date(2027, 0, 1, 0, 30)), '311226');

// question, steal and points
{
  const s = make(); let now = 1000;
  assert.equal(s.family.length, 5, 'only answered family questions count');
  E.act(s, { t: 'next' }, null, now, rng);
  assert.equal(E.activePlayer(s).name, 'Tuki');
  assert.equal(E.act(s, { t: 'next', from: 'ready' }, 1, now, rng), false, 'other team cannot start it');
  E.act(s, { t: 'next', from: 'ready' }, 0, now, rng);
  assert.ok(!('correct' in E.phoneView(s, 0, now)), 'answer is not sent to phones');
  const wrong = [0, 1, 2, 3].find(i => i !== s.q.correct);
  assert.equal(E.act(s, { t: 'answer', i: s.q.correct }, 1, now), false, 'rival cannot answer');
  E.act(s, { t: 'answer', i: wrong }, 0, now);
  assert.equal(s.phase, 'steal');
  assert.equal(E.act(s, { t: 'answer', i: wrong }, 1, now), false, 'used option is dead');
  E.act(s, { t: 'answer', i: s.q.correct }, 1, now);
  assert.deepEqual(s.teams.map(t => t.score), [0, 1]);
  E.act(s, { t: 'next', from: 'answer' }, 0, now, rng);
  assert.equal(E.act(s, { t: 'next', from: 'answer' }, 1, now, rng), false, 'double tap is ignored');
  assert.equal(E.activePlayer(s).name, 'Shido');
  // timeouts and pause
  E.act(s, { t: 'next' }, null, now, rng);
  E.act(s, { t: 'fifty' }, 1, now, rng);
  assert.equal(s.q.out.length, 2); assert.ok(!s.q.out.includes(s.q.correct)); assert.equal(s.teams[1].fifty, 2);
  E.act(s, { t: 'pause' }, null, now + 10000);
  assert.equal(E.tick(s, now + 1e6), false);
  E.act(s, { t: 'pause' }, null, now + 1e6);
  assert.equal(s.deadline - (now + 1e6), 30000);
  assert.ok(E.tick(s, s.deadline)); assert.equal(s.phase, 'steal');
  assert.ok(E.tick(s, s.deadline)); assert.equal(s.phase, 'answer');
}

// whole games, many times, in every length, with and without music
for (let run = 0; run < 300; run++) {
  const length = ['short', 'normal', 'long'][run % 3];
  const s = make({ length, songs: run % 2 ? songs : [] });
  let now = 1000, asked = 0, steps = 0, drawings = 0; const texts = new Set(); const kinds = [];
  while (s.phase !== 'end') {
    assert.ok(++steps < 1000, 'stuck in ' + s.phase);
    now += 500;
    if (s.phase === 'question') { asked++; assert.ok(!texts.has(s.q.text), 'repeat'); texts.add(s.q.text); E.act(s, { t: 'answer', i: Math.floor(rng() * 4) }, null, now); if (s.phase === 'question') throw 1; }
    else if (s.phase === 'draw') {
      drawings++;
      const d = s.draw;
      assert.ok(!JSON.stringify(E.phoneView(s, 1 - d.team, now)).includes(d.options[d.correct]), 'rival sees nothing');
      assert.ok(!('secret' in E.phoneView(s, d.team, now)), 'secret is gone while guessing');
      assert.equal(E.act(s, { t: 'guess', i: 0 }, 1 - d.team, now), false);
      const was = s.teams[d.team].score, i = Math.floor(rng() * 4);
      E.act(s, { t: 'guess', i }, d.team, now);
      assert.equal(s.teams[d.team].score - was, i === d.correct ? 2 : 0);
    }
    else if (s.phase === 'steal') { const ok = E.act(s, { t: 'answer', i: Math.floor(rng() * 4) }, null, now); if (!ok) E.tick(s, s.deadline); }
    else if (s.phase === 'lock' || s.phase === 'vault') {
      const l = s.lock; const t = run % 2;
      for (const x of [0, 1]) { const v = JSON.stringify(E.phoneView(s, x, now)); assert.ok(!v.includes('"answer"')); }
      if (!kinds.includes(l.kind)) kinds.push(l.kind);
      if (run % 7 === 0) { now = s.deadline; E.tick(s, now); }
      else if (l.kind === 'hunt') { E.act(s, { t: 'claim' }, t, now); assert.equal(E.act(s, { t: 'verdict', ok: true }, t, now), false); E.act(s, { t: 'verdict', ok: true }, 1 - t, now); }
      else if (l.kind === 'song') { if (l.reveal) { now = s.deadline; E.tick(s, now); } else E.act(s, { t: 'submit', v: l.songs[l.at].answer }, t, now); }
      else if (l.stage === 'show') { now = s.deadline; E.tick(s, now); }
      else {
        E.act(s, { t: 'submit', v: 'ZZZ' }, t, now);
        assert.equal(E.act(s, { t: 'submit', v: l.answer }, t, now + 1), false, 'frozen');
        now += 11000; E.act(s, { t: 'submit', v: l.answer.toLowerCase() }, t, now);
        assert.equal(l.winner, t);
      }
    } else E.act(s, { t: 'next' }, null, now, rng);
  }
  assert.equal(drawings, E.DRAW_ROOMS[length].length * 2);
  assert.equal(asked, ROOMS.length * E.PAIRS[length] * 2);
  assert.ok(s.stats.every(x => x.asked === E.PAIRS[length] * 2), 'everybody gets the same number of questions');
  assert.equal([...s.digits].sort().join(''), [...s.code].sort().join(''));
}

// double or nothing
for (const right of [true, false]) {
  const s = make(); s.teams[0].score = 5;
  E.act(s, { t: 'next' }, null, 1, rng);
  assert.equal(E.act(s, { t: 'bet' }, 1, 1), false);
  E.act(s, { t: 'bet' }, 0, 1); E.act(s, { t: 'bet' }, 0, 1); assert.equal(s.teams[0].bet, true, 'can be taken back');
  E.act(s, { t: 'bet' }, 0, 1); E.act(s, { t: 'next', from: 'ready' }, 0, 1, rng);
  E.act(s, { t: 'answer', i: right ? s.q.correct : (s.q.correct + 1) % 4 }, 0, 2);
  assert.equal(s.teams[0].score, right ? 9 : 3); assert.equal(s.teams[0].bet, false);
}
// kids win hints for their own team only
{
  const s = make(); s.lock = E.makeLock('sum', s, rng); s.phase = 'lockintro';
  E.act(s, { t: 'next' }, null, 1000, rng);
  assert.equal(E.helper(s, 0).name, 'Tuki'); assert.equal(E.helper(s, 1).name, 'Shido');
  for (const t of [0, 1]) { const h = s.lock.help[t]; assert.equal(new Set(h.options).size, 4); assert.ok(!('answer' in E.phoneView(s, t, 1000).help)); }
  E.act(s, { t: 'help', i: (s.lock.help[0].answer + 1) % 4 }, 0, 1000, rng);
  assert.equal(E.act(s, { t: 'help', i: s.lock.help[0].answer }, 0, 1500, rng), false, 'short wait after a wrong answer');
  E.act(s, { t: 'help', i: s.lock.help[0].answer }, 0, 6000, rng);
  assert.equal(E.phoneView(s, 0, 6000).hints.length, 1); assert.equal(E.phoneView(s, 1, 6000).hints.length, 0);
}

// the sum lock is always solvable from its lines
for (let i = 0; i < 200; i++) {
  const l = E.makeLock('sum', make(), rng);
  const n = l.lines.map(x => Number(x.split('= ')[1]));
  const a = n[0] / 2, b = n[1] - a, c = n[2] - b;
  assert.equal(String(a + b * c), l.answer);
}
// both order locks in one game differ
{ const s = make({ songs: [] }); const a = E.makeLock('order', s, rng), b = E.makeLock('song', s, rng); assert.notEqual(a.title, b.title); assert.equal(b.kind, 'order'); }
// the engine never needs the DOM
assert.ok(!/document|window/.test(readFileSync(new URL('../js/engine.js', import.meta.url), 'utf8')));
console.log('All engine tests passed');
