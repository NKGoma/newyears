// Game rules. No DOM and no real clock: `now` and `rng` are passed in, so everything here is testable.
import { QUESTIONS, ROOMS, LOCKS, ORDERS, CIPHER_WORDS, GLYPHS, HUNTS, FOODS, MEMORY } from './content.js';

export const POINTS = { own: 2, steal: 1, lock: 3, vault: 6 };
export const FIFTIES = 3;
export const PAIRS = { short: 1, normal: 2, long: 3 };   // question pairs per room
const SEC = 1000;
const TIME = { question: 40, little: 60, steal: 20, lock: 180, vault: 240, song: 32, memory: 12, freeze: 10 };

export const other = t => 1 - t;
const pick = (a, rng) => a[Math.floor(rng() * a.length)];
export function shuffle(a, rng) {
  const r = [...a];
  for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; }
  return r;
}

/** The vault code is New Year's Eve as DDMMYY. After midnight it is still last night's date. */
export function vaultCode(date) {
  const y = date.getMonth() < 6 ? date.getFullYear() - 1 : date.getFullYear();
  return '3112' + String(y % 100).padStart(2, '0');
}

export function newGame({ players, teamNames, length = 'normal', seen = [], songs = [], date = new Date() }, now, rng = Math.random) {
  const old = new Set(seen);
  const deck = {};
  for (const p of Object.keys(QUESTIONS)) {
    const idx = shuffle(QUESTIONS[p].map((_, i) => i), rng);
    // popped from the end: unseen questions come first
    deck[p] = [...idx.filter(i => old.has(`${p}${i}`)), ...idx.filter(i => !old.has(`${p}${i}`))];
  }
  const code = vaultCode(date);
  let digits = shuffle(code.split(''), rng);
  while (digits.join('') === code) digits = shuffle(code.split(''), rng);
  return {
    phase: 'room', players, length, code, digits, deck, songs, seen: [...seen],
    teams: teamNames.map(name => ({ name, score: 0, fifty: FIFTIES })),
    room: 0, asked: 0, turn: [0, 0], stats: players.map(() => ({ right: 0, asked: 0 })),
    q: null, lock: null, deadline: null, pausedAt: null, last: null,
  };
}

export const perRoom = s => PAIRS[s.length] * 2;
/** Teams alternate, and the team that starts swaps every room. */
export const activeTeam = s => (s.room + s.asked) % 2;
export function activePlayer(s) {
  const t = activeTeam(s);
  const mates = s.players.map((p, i) => ({ ...p, i })).filter(p => p.team === t);
  return mates[s.turn[t] % mates.length];
}

function drawQuestion(s, rng) {
  const p = activePlayer(s);
  const pile = s.deck[p.pack];
  const i = pile.pop();
  pile.unshift(i);
  const id = `${p.pack}${i}`;
  s.seen = [...s.seen.filter(x => x !== id), id];
  const [text, ...opts] = QUESTIONS[p.pack][i];
  const options = shuffle(opts, rng);
  return { text, options, correct: options.indexOf(opts[0]), out: [], player: p.i, pack: p.pack, team: p.team, wrong: null, fiftyUsed: false };
}

// ---------------------------------------------------------------- locks
export function makeLock(kind, s, rng) {
  if (kind === 'song' && s.songs.length < 4) kind = 'order2';
  if (kind === 'sum') {
    const [a, b, c] = shuffle(FOODS, rng);
    const [x, y, z] = shuffle([2, 3, 4, 5, 6, 7, 8, 9], rng);
    return {
      kind, input: 'number', answer: String(x + y * z),
      lines: [`${a} + ${a} = ${2 * x}`, `${a} + ${b} = ${x + y}`, `${b} + ${c} = ${y + z}`, `${a} + ${b} × ${c} = ?`],
      hints: [`${a} is worth ${x}.`, `In the last line, multiply first: ${b} × ${c}. Then add ${a}.`],
    };
  }
  if (kind === 'order' || kind === 'order2') {
    // The spare order lock (used when there is no music) never repeats the first one.
    const pool = ORDERS.filter(o => o.q !== s.usedOrder);
    const o = pick(pool, rng);
    s.usedOrder = o.q;
    let items = shuffle(o.items, rng);
    while (items.every((v, i) => v === o.items[i])) items = shuffle(o.items, rng);
    const answer = o.items.map(v => items.indexOf(v) + 1).join('');
    return { kind: 'order', input: 'number', answer, title: o.q, items, hints: [`The first one is ${o.items[0]}.`, `The last one is ${o.items[3]}.`] };
  }
  if (kind === 'cipher') {
    const word = pick(CIPHER_WORDS, rng);
    const letters = [...new Set(word)];
    const extra = shuffle([...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].filter(c => !letters.includes(c)), rng).slice(0, 12 - letters.length);
    const glyphs = shuffle(GLYPHS, rng);
    const key = [...letters, ...extra].sort().map((c, i) => [glyphs[i], c]);
    const map = Object.fromEntries(key.map(([g, c]) => [c, g]));
    return { kind, input: 'text', answer: word, symbols: [...word].map(c => map[c]), key, hints: [`It starts with ${word.slice(0, 2)}.`, `It ends with ${word.slice(-3)}.`] };
  }
  if (kind === 'memory') {
    const all = shuffle(MEMORY, rng).slice(0, 12);
    const gone = all[0];
    const options = shuffle([gone, ...shuffle(MEMORY.filter(m => !all.includes(m)), rng).slice(0, 3)], rng);
    return { kind, input: 'choice', answer: String(options.indexOf(gone)), options, stage: 'show', grid: shuffle(all, rng), after: shuffle(all.slice(1), rng), hints: [] };
  }
  if (kind === 'hunt') return { kind, input: 'hunt', items: pick(HUNTS, rng), claim: null, hints: [] };
  if (kind === 'song') {
    const list = shuffle(s.songs, rng).slice(0, 7);
    const titles = s.songs.map(x => x.t);
    const songs = list.map(x => {
      const same = shuffle(s.songs.filter(y => y.t !== x.t && !!y.ar === !!x.ar).map(y => y.t), rng);
      const rest = shuffle(titles.filter(t => t !== x.t && !same.includes(t)), rng);
      const options = shuffle([x.t, ...[...same, ...rest].slice(0, 3)], rng);
      return { ...x, options, answer: String(options.indexOf(x.t)) };
    });
    return { kind, input: 'choice', songs, at: 0, wins: [0, 0], tried: [false, false], hints: [] };
  }
  throw new Error('unknown lock ' + kind);
}

function startLock(s, now) {
  const l = s.lock;
  l.frozen = [0, 0];
  l.start = now;
  s.phase = l.vault ? 'vault' : 'lock';
  if (l.kind === 'memory') s.deadline = now + TIME.memory * SEC;
  else if (l.kind === 'song') s.deadline = now + TIME.song * SEC;
  else s.deadline = now + (l.vault ? TIME.vault : TIME.lock) * SEC;
}

function openLock(s, winner, now) {
  const vault = s.lock.vault;
  if (winner != null) s.teams[winner].score += vault ? POINTS.vault : POINTS.lock;
  s.lock.winner = winner;
  s.deadline = null;
  s.phase = vault ? 'end' : 'opened';
  s.last = { type: winner == null ? 'nobody' : 'lock', team: winner, at: now };
}

function nextSong(s, now) {
  const l = s.lock;
  const done = l.wins.findIndex(w => w >= 2);
  if (done >= 0) return openLock(s, done, now);
  if (l.at + 1 >= l.songs.length) return openLock(s, l.wins[0] === l.wins[1] ? null : (l.wins[0] > l.wins[1] ? 0 : 1), now);
  l.at++;
  l.tried = [false, false];
  l.reveal = null;
  s.deadline = now + TIME.song * SEC;
}

function revealSong(s, team, now) {
  const l = s.lock;
  l.reveal = { team };
  if (team != null) l.wins[team]++;
  s.deadline = now + 5 * SEC;
}

const norm = v => String(v ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 20);

function submit(s, team, value, now) {
  const l = s.lock;
  if (l.kind === 'hunt') return false;
  if (l.kind === 'song') {
    if (l.reveal || l.tried[team]) return false;
    l.tried[team] = true;
    if (norm(value) === l.songs[l.at].answer) { s.last = { type: 'right', team, at: now }; revealSong(s, team, now); }
    else { s.last = { type: 'wrong', team, at: now }; if (l.tried[other(team)]) revealSong(s, null, now); }
    return true;
  }
  if (l.stage === 'show' || now < l.frozen[team] || !norm(value)) return false;
  if (norm(value) === l.answer) { openLock(s, team, now); return true; }
  l.frozen[team] = now + TIME.freeze * SEC;
  s.last = { type: 'wrong', team, at: now };
  return true;
}

// ---------------------------------------------------------------- questions
function answer(s, idx, now) {
  const q = s.q;
  const steal = s.phase === 'steal';
  const team = steal ? other(q.team) : q.team;
  if (idx != null && (q.out.includes(idx) || !q.options[idx])) return false;
  const ok = idx === q.correct;
  if (!steal) s.stats[q.player].asked++;
  if (ok) {
    s.teams[team].score += steal ? POINTS.steal : POINTS.own;
    if (!steal) s.stats[q.player].right++;
  } else if (!steal) {
    q.wrong = idx;
    if (idx != null) q.out.push(idx);
    s.phase = 'steal';
    s.deadline = now + TIME.steal * SEC;
    s.last = { type: 'wrong', team, at: now };
    return true;
  }
  q.result = { ok, steal, team };
  s.last = { type: ok ? 'right' : 'wrong', team, at: now };
  s.phase = 'answer';
  s.deadline = null;
  return true;
}

function advance(s, now, rng) {
  if (s.phase === 'room') { s.phase = 'ready'; return true; }
  if (s.phase === 'answer') {
    s.turn[s.q.team]++;
    s.asked++;
    s.q = null;
    if (s.asked < perRoom(s)) { s.phase = 'ready'; return true; }
    s.lock = makeLock(ROOMS[s.room].lock, s, rng);
    s.phase = 'lockintro';
    return true;
  }
  if (s.phase === 'lockintro' || s.phase === 'vaultintro') { startLock(s, now); return true; }
  if (s.phase === 'opened') {
    s.asked = 0;
    s.room++;
    if (s.room < ROOMS.length) { s.phase = 'room'; s.lock = null; } else enterVault(s);
    return true;
  }
  return false;
}

function enterVault(s) {
  s.room = ROOMS.length;
  s.q = null;
  s.deadline = null;
  s.lock = { kind: 'vault', vault: true, input: 'number', answer: s.code, hints: ['The six digits make a date.', 'Day, then month, then year. Two digits each.', 'It is the last day of the year.'] };
  s.phase = 'vaultintro';
}

/**
 * Apply an action. Returns true if something changed.
 * team is 0 or 1 when it comes from a phone, null when it comes from the laptop (which may do everything).
 */
export function act(s, a, team, now, rng = Math.random) {
  if (s.pausedAt != null) { if (a.t === 'pause') { resume(s, now); return true; } return false; }
  const may = t => team == null || team === t;
  switch (a.t) {
    case 'pause': s.pausedAt = now; return true;
    case 'next':
      // A phone names the phase it saw, so a double tap or both teams tapping never skips a screen.
      if (team != null && a.from !== s.phase) return false;
      if (s.phase === 'ready') {
        if (!may(activeTeam(s))) return false;
        s.q = drawQuestion(s, rng);
        s.phase = 'question';
        s.deadline = now + (s.q.pack === 'little' ? TIME.little : TIME.question) * SEC;
        return true;
      }
      return advance(s, now, rng);
    case 'answer':
      if (s.phase === 'question' && may(s.q.team)) return answer(s, a.i, now);
      if (s.phase === 'steal' && may(other(s.q.team))) return answer(s, a.i, now);
      return false;
    case 'fifty': {
      if (s.phase !== 'question' || !may(s.q.team) || s.q.fiftyUsed || !s.teams[s.q.team].fifty) return false;
      s.teams[s.q.team].fifty--;
      s.q.fiftyUsed = true;
      s.q.out = shuffle([0, 1, 2, 3].filter(i => i !== s.q.correct), rng).slice(0, 2);
      return true;
    }
    case 'submit': {
      if (s.phase !== 'lock' && s.phase !== 'vault') return false;
      const t = team ?? a.team;
      return t === 0 || t === 1 ? submit(s, t, a.v, now) : false;
    }
    case 'claim': {
      const t = team ?? a.team;
      if (s.phase !== 'lock' || s.lock.kind !== 'hunt' || s.lock.claim != null || now < s.lock.frozen[t]) return false;
      s.lock.claim = t;
      s.lock.left = s.deadline - now;     // the clock stops while the other team checks
      s.deadline = null;
      return true;
    }
    case 'verdict': {
      if (s.phase !== 'lock' || s.lock.kind !== 'hunt' || s.lock.claim == null || !may(other(s.lock.claim))) return false;
      const t = s.lock.claim;
      s.lock.claim = null;
      if (a.ok) { openLock(s, t, now); return true; }
      s.deadline = now + s.lock.left;
      s.lock.frozen[t] = now + TIME.freeze * SEC;
      s.last = { type: 'wrong', team: t, at: now };
      return true;
    }
    // laptop only
    case 'giveup':
      if (team != null || (s.phase !== 'lock' && s.phase !== 'vault')) return false;
      openLock(s, null, now);
      return true;
    case 'score':
      if (team != null) return false;
      s.teams[a.team].score = Math.max(0, s.teams[a.team].score + a.by);
      return true;
    case 'vault':
      if (team != null || s.room >= ROOMS.length || s.phase === 'end') return false;
      enterVault(s);
      return true;
    default: return false;
  }
}

/** Time passing. Returns true if something changed. */
export function tick(s, now) {
  if (s.pausedAt != null || s.deadline == null || now < s.deadline) return false;
  if (s.phase === 'question' || s.phase === 'steal') return answer(s, null, now);
  if (s.phase !== 'lock' && s.phase !== 'vault') return false;
  const l = s.lock;
  if (l.kind === 'memory' && l.stage === 'show') { l.stage = 'solve'; s.deadline = now + TIME.lock * SEC; return true; }
  if (l.kind === 'song') { if (l.reveal) nextSong(s, now); else revealSong(s, null, now); return true; }
  openLock(s, null, now);
  return true;
}

/** Hints appear by themselves: one every 40 seconds. */
export function hintsShown(s, now) {
  const l = s.lock;
  if (!l || (s.phase !== 'lock' && s.phase !== 'vault')) return [];
  return l.hints.slice(0, Math.floor(((s.pausedAt ?? now) - l.start) / (40 * SEC)));
}

/** Pause, reload and undo all use this: move every clock forward by the time that was lost. */
export function resume(s, now) {
  const d = now - s.pausedAt;
  s.pausedAt = null;
  if (s.deadline != null) s.deadline += d;
  if (s.lock && s.lock.start) { s.lock.start += d; s.lock.frozen = s.lock.frozen.map(f => f + d); }
}

/** What a team's phone may see. Never contains a correct answer that is not already public. */
export function phoneView(s, team, now) {
  const base = { t: 'state', phase: s ? s.phase : 'setup', team };
  if (!s) return base;
  const v = { ...base, name: s.teams[team].name, rival: s.teams[other(team)].name, score: s.teams[team].score, paused: s.pausedAt != null };
  if (s.phase === 'ready') { v.mine = activeTeam(s) === team; v.player = activePlayer(s).name; }
  if (['question', 'steal', 'answer'].includes(s.phase)) {
    const q = s.q;
    v.mine = s.phase === 'steal' ? q.team !== team : q.team === team;
    v.player = s.players[q.player].name;
    v.text = q.text;
    v.options = q.options;
    v.out = q.out;
    v.fifty = s.phase === 'question' && !q.fiftyUsed ? s.teams[team].fifty : 0;
    if (s.phase === 'answer') { v.correct = q.correct; v.result = q.result; }
  }
  if (s.phase === 'lockintro') v.lock = LOCKS[s.lock.kind].name;
  if (s.phase === 'lock' || s.phase === 'vault') {
    const l = s.lock;
    v.kind = l.kind;
    v.input = l.input;
    v.id = `${s.room}-${l.kind}-${l.at ?? 0}`;
    v.frozenMs = Math.max(0, l.frozen[team] - (s.pausedAt ?? now));
    v.wait = l.stage === 'show' || !!l.reveal;
    v.max = l.kind === 'vault' ? 6 : l.kind === 'order' ? 4 : 3;
    if (l.kind === 'memory' && l.stage !== 'show') v.options = l.options;
    if (l.kind === 'song') { v.options = l.songs[l.at].options; v.tried = l.tried[team]; }
    if (l.kind === 'hunt') { v.items = l.items; v.claim = l.claim; }
  }
  if (s.phase === 'opened') { v.winner = s.lock.winner; v.digit = s.digits[s.room]; }
  if (s.phase === 'end') v.winner = winner(s);
  return v;
}

/** 0, 1, or null for a draw. */
export const winner = s => (s.teams[0].score === s.teams[1].score ? null : s.teams[0].score > s.teams[1].score ? 0 : 1);
