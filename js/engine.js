// Game rules. No DOM and no real clock: `now` and `rng` are passed in, so everything here is testable.
import { QUESTIONS, ROOMS, LOCKS, ORDERS, CIPHER_WORDS, GLYPHS, HUNTS, FOODS, MEMORY, EGYPT_FOR } from './content.js';
import { DRAW_EASY, DRAW_HARD } from './egypt.js';

export const POINTS = { own: 2, steal: 1, lock: 3, vault: 6, draw: 2, bet: 2 };
export const FIFTIES = 3;
export const PAIRS = { short: 1, normal: 2, long: 3 };   // question pairs per room
export const DRAW_ROOMS = { short: [3], normal: [1, 3, 5], long: [1, 3, 5] };   // rooms with a drawing round
const SEC = 1000;
const TIME = { question: 40, little: 60, steal: 20, lock: 180, vault: 240, song: 32, memory: 12, freeze: 10, draw: 75 };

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

export function newGame({ players, teamNames, length = 'normal', seen = [], songs = [], family = [], date = new Date() }, now, rng = Math.random) {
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
    teams: teamNames.map(name => ({ name, score: 0, fifty: FIFTIES, bet: true })),
    room: 0, asked: 0, turn: [0, 0], stats: players.map(() => ({ right: 0, asked: 0 })),
    asks: players.map(() => 0), total: 0, bet: false,
    family: shuffle(family.filter(f => f.q.trim() && players.some(p => p.name === f.who)), rng),
    easy: shuffle(DRAW_EASY, rng), hard: shuffle(DRAW_HARD, rng), artists: [0, 0], draw: null, drawn: 0,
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
  const base = { out: [], player: p.i, little: p.pack === 'little', team: p.team, wrong: null, fiftyUsed: false, bet: s.bet };
  s.bet = false;
  s.total++;
  // Every third question is about the family, as long as the family wrote enough of them.
  if (s.total % 3 === 0 && s.family.length) {
    const f = s.family.pop();
    const names = [...new Set(s.players.map(x => x.name))].filter(n => n !== f.who);
    const options = shuffle([f.who, ...shuffle(names, rng).slice(0, 3)], rng);
    return { ...base, text: f.q, options, correct: options.indexOf(f.who), pack: 'family' };
  }
  const pack = s.asks[p.i]++ % 2 ? (EGYPT_FOR[p.pack] || 'egypt') : p.pack;
  const pile = s.deck[pack];
  const i = pile.pop();
  pile.unshift(i);
  const id = `${pack}${i}`;
  s.seen = [...s.seen.filter(x => x !== id), id];
  const [text, ...opts] = QUESTIONS[pack][i];
  const options = shuffle(opts, rng);
  return { ...base, text, options, correct: options.indexOf(opts[0]), pack };
}

// ---------------------------------------------------------------- draw it / build it
function newDrawing(s, rng) {
  const team = (s.room + s.drawn) % 2;
  const mates = s.players.map((p, i) => ({ ...p, i })).filter(p => p.team === team);
  const artist = mates[s.artists[team]++ % mates.length];
  const pile = artist.pack === 'little' ? s.easy : s.hard;
  const set = pile.pop();
  pile.unshift(set);
  const options = shuffle(set, rng);
  s.draw = { team, artist: artist.i, options, correct: Math.floor(rng() * options.length), dough: Math.floor(s.room / 2) % 2 === 1, result: null };
  s.phase = 'drawintro';
}
function guess(s, i, now) {
  const d = s.draw;
  if (i != null && !d.options[i]) return false;
  const ok = i === d.correct;
  if (ok) s.teams[d.team].score += POINTS.draw;
  d.result = { ok, i };
  s.last = { type: ok ? 'right' : 'wrong', team: d.team, at: now };
  s.phase = 'drawdone';
  s.deadline = null;
  return true;
}

// ---------------------------------------------------------------- the kids' hint tasks
/** Each team's youngest helper: a little kid if there is one, then a kid, then anybody. */
export function helper(s, t) {
  const mates = s.players.filter(p => p.team === t);
  return mates.find(p => p.pack === 'little') || mates.find(p => p.pack === 'kid') || mates[0];
}
function newTask(s, t, rng) {
  let answer, text;
  if (helper(s, t).pack === 'little') {
    answer = 4 + Math.floor(rng() * 6);
    const [a, b] = shuffle(MEMORY, rng);
    const others = 2 + Math.floor(rng() * 4);
    text = { q: `How many ${a} can you count?`, pics: shuffle([...Array(answer).fill(a), ...Array(others).fill(b)], rng).join(' ') };
  } else {
    const x = 6 + Math.floor(rng() * 4), y = 6 + Math.floor(rng() * 7);
    answer = x * y;
    text = { q: `What is ${x} × ${y}?`, pics: '' };
  }
  const near = shuffle([-2, -1, 1, 2], rng).slice(0, 3).map(d => answer + d);
  const options = [answer, ...near].sort((a, b) => a - b).map(String);
  return { ...text, options, answer: options.indexOf(String(answer)) };
}
const canHelp = l => l.input === 'number' || l.input === 'text';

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

function startLock(s, now, rng) {
  const l = s.lock;
  l.frozen = [0, 0];
  l.start = now;
  if (canHelp(l)) { l.help = [0, 1].map(t => newTask(s, t, rng)); l.got = [0, 0]; l.helpWait = [0, 0]; }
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
    s.teams[team].score += steal ? POINTS.steal : POINTS.own + (q.bet ? POINTS.bet : 0);
    if (!steal) s.stats[q.player].right++;
  } else if (!steal) {
    q.wrong = idx;
    if (q.bet) s.teams[team].score = Math.max(0, s.teams[team].score - POINTS.bet);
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
    s.drawn = 0;
    if (DRAW_ROOMS[s.length].includes(s.room)) newDrawing(s, rng); else toLock(s, rng);
    return true;
  }
  if (s.phase === 'drawintro') { s.phase = 'drawpeek'; return true; }
  if (s.phase === 'drawpeek') { s.phase = 'draw'; s.deadline = now + TIME.draw * SEC; return true; }
  if (s.phase === 'drawdone') {
    s.drawn++;
    if (s.drawn < 2) newDrawing(s, rng); else { s.draw = null; toLock(s, rng); }
    return true;
  }
  if (s.phase === 'lockintro' || s.phase === 'vaultintro') { startLock(s, now, rng); return true; }
  if (s.phase === 'opened') {
    s.asked = 0;
    s.room++;
    if (s.room < ROOMS.length) { s.phase = 'room'; s.lock = null; } else enterVault(s);
    return true;
  }
  return false;
}

function toLock(s, rng) {
  s.lock = makeLock(ROOMS[s.room].lock, s, rng);
  s.phase = 'lockintro';
}

function enterVault(s) {
  s.draw = null;
  s.bet = false;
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
        s.deadline = now + (s.q.little ? TIME.little : TIME.question) * SEC;
        return true;
      }
      if (team != null && (s.phase === 'drawintro' || s.phase === 'drawpeek') && team !== s.draw.team) return false;
      return advance(s, now, rng);
    case 'bet': {
      const t = activeTeam(s);
      if (s.phase !== 'ready' || !may(t) || (!s.bet && !s.teams[t].bet)) return false;
      s.bet = !s.bet;                       // a second tap takes it back
      s.teams[t].bet = !s.bet;
      return true;
    }
    case 'guess':
      return s.phase === 'draw' && may(s.draw.team) ? guess(s, a.i, now) : false;
    case 'help': {
      const l = s.lock;
      if ((s.phase !== 'lock' && s.phase !== 'vault') || team == null || !l.help || l.got[team] >= l.hints.length || l.got[team] >= 2 || now < l.helpWait[team]) return false;
      if (a.i === l.help[team].answer) l.got[team]++; else l.helpWait[team] = now + 4 * SEC;
      l.help[team] = newTask(s, team, rng);
      return true;
    }
    case 'answer':
      if (s.phase === 'question' && may(s.q.team)) return answer(s, a.i, now);
      if (s.phase === 'steal' && may(other(s.q.team))) return answer(s, a.i, now);
      return false;
    case 'fifty': {
      if (s.phase !== 'question' || !may(s.q.team) || s.q.fiftyUsed || !s.teams[s.q.team].fifty) return false;
      s.teams[s.q.team].fifty--;
      s.q.fiftyUsed = true;
      s.q.out = shuffle(s.q.options.map((_, i) => i).filter(i => i !== s.q.correct), rng).slice(0, 2);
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
  if (s.phase === 'draw') return guess(s, null, now);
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
  if (s.lock && s.lock.start) { s.lock.start += d; s.lock.frozen = s.lock.frozen.map(f => f + d); if (s.lock.helpWait) s.lock.helpWait = s.lock.helpWait.map(f => f + d); }
}

/** What a team's phone may see. Never contains a correct answer that is not already public. */
export function phoneView(s, team, now) {
  const base = { t: 'state', phase: s ? s.phase : 'setup', team };
  if (!s) return base;
  const v = { ...base, name: s.teams[team].name, rival: s.teams[other(team)].name, score: s.teams[team].score, paused: s.pausedAt != null };
  if (s.phase === 'ready') { v.mine = activeTeam(s) === team; v.player = activePlayer(s).name; v.bet = s.bet; v.canBet = s.bet || s.teams[team].bet; }
  if (['question', 'steal', 'answer'].includes(s.phase)) {
    const q = s.q;
    v.mine = s.phase === 'steal' ? q.team !== team : q.team === team;
    v.player = s.players[q.player].name;
    v.text = q.text;
    v.options = q.options;
    v.out = q.out;
    v.bet = q.bet;
    v.fifty = s.phase === 'question' && !q.fiftyUsed ? s.teams[team].fifty : 0;
    if (s.phase === 'answer') { v.correct = q.correct; v.result = q.result; }
  }
  if (s.phase.startsWith('draw')) {
    const d = s.draw;
    v.mine = d.team === team;
    v.player = s.players[d.artist].name;
    v.dough = d.dough;
    if (s.phase === 'drawpeek' && v.mine) v.secret = d.options[d.correct];
    if (s.phase === 'draw' && v.mine) v.options = d.options;
    if (s.phase === 'drawdone') { v.secret = d.options[d.correct]; v.ok = d.result.ok; }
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
    if (l.help) {
      const { q, pics, options } = l.help[team];
      v.hints = l.hints.slice(0, l.got[team]);
      v.helper = helper(s, team).name;
      v.help = l.got[team] < Math.min(2, l.hints.length) ? { q, pics, options } : null;
      v.helpMs = Math.max(0, l.helpWait[team] - (s.pausedAt ?? now));
    }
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
