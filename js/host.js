// The projector: owns the game, draws it, and answers the phones.
import * as E from './engine.js';
import { PACKS, ROOMS, LOCKS, FAMILY } from './content.js';
import { FAMILY_PROMPTS } from './egypt.js';
import { HostNet } from './net.js';
import { sfx } from './sfx.js';
import { loadSongs, play, pauseMusic, stop } from './music.js';
import { fireworks } from './fireworks.js';

const $ = q => document.querySelector(q);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const load = (k, d) => { try { return JSON.parse(localStorage.getItem('mil.' + k)) ?? d; } catch { return d; } };
const save = (k, v) => { try { localStorage.setItem('mil.' + k, JSON.stringify(v)); } catch { /* private mode */ } };

let setup = load('setup', { players: FAMILY, teams: ['Team Tuki', 'Team Shido'], length: 'normal' });
setup.family ??= FAMILY_PROMPTS.map(q => ({ q, who: '' }));
let familyOpen = false;
let showWord = false;        // the artist's team has no phone: show the secret on the big screen
let game = null;
let songs = null;             // null while loading
let testing = false;
let undo = [];
let menu = false;
let quitArmed = false;
let entry = { team: null, v: '' };   // typing on the laptop for a team (when a phone is missing)

// ---------------------------------------------------------------- phones
const net = new HostNet({
  onAction: (msg, team) => { if (msg.t === 'begin') { if (!game) begin(); } else dispatch(msg, team); },
  onStatus: () => { if (netReady) { draw(); } },
  onController: conn => net._send(conn, E.phoneView(game, conn.team, Date.now())),
});
let netReady = false;
const room = load('room', null);
const fresh = room && Date.now() - room.at < 12 * 3600e3;
net.start(fresh ? room.code : undefined, { resume: !!fresh });
netReady = true;

const phoneUrl = t => {
  const u = new URL('phone.html', location.href);
  u.search = '';
  u.searchParams.set('room', net.code);
  u.searchParams.set('team', t + 1);
  const peer = new URLSearchParams(location.search).get('peer');
  if (peer) u.searchParams.set('peer', peer);
  return u.href;
};
function qr(text) {
  try { const q = window.qrcode(0, 'M'); q.addData(text); q.make(); return q.createSvgTag({ cellSize: 4, margin: 2, scalable: true }); } catch { return ''; }
}

// ---------------------------------------------------------------- actions
function dispatch(a, team = null) {
  if (!game) return;
  const now = Date.now();
  const before = JSON.stringify({ ...game, pausedAt: game.pausedAt ?? now });
  if (!E.act(game, a, team, now)) return;
  if (a.t !== 'pause') { undo.push(before); undo = undo.slice(-30); }
  changed();
}

let lastAt = 0;
let lastPhase = '';
function changed() {
  const l = game.last;
  if (l && l.at !== lastAt) {
    lastAt = l.at;
    if (l.type === 'right') sfx.success();
    if (l.type === 'wrong') sfx.fail();
    if (l.type === 'nobody') sfx.buzzer();
    if (l.type === 'lock') { sfx.fanfare(); fireworks(game.phase === 'end' ? 9000 : 1500); }
  }
  if (game.phase !== lastPhase) {
    lastPhase = game.phase;
    entry = { team: null, v: '' };
    showWord = false;
    if (game.phase === 'question' && game.q.little) speak(game.q);
    else hush();
  }
  save('seen', game.seen);
  persist();
  music();
  draw();
  net.broadcast(t => E.phoneView(game, t, Date.now()));
}
function persist() { if (game) save('game2', { s: game, at: Date.now() }); }

function begin() {
  setup.players = setup.players.filter(p => p.name.trim());
  if (![0, 1].every(t => setup.players.some(p => p.team === t))) { alert('Each team needs at least one player.'); return; }
  save('setup', setup);
  testing = false;
  familyOpen = false;
  stop();
  sfx.unlock();
  game = E.newGame({ players: setup.players, teamNames: setup.teams, length: setup.length, seen: load('seen', []), songs: songs || [], family: setup.family }, Date.now());
  undo = [];
  changed();
}
function stepBack() {
  if (!undo.length) return;
  game = JSON.parse(undo.pop());
  if (game.pausedAt != null) E.resume(game, Date.now());
  lastAt = game.last ? game.last.at : 0;
  changed();
}
function quit() {
  game = null; undo = []; menu = false; lastPhase = '';
  try { localStorage.removeItem('mil.game2'); } catch { /* ignore */ }
  stop(); hush(); draw();
  net.broadcast(t => E.phoneView(null, t, 0));
}

// ---------------------------------------------------------------- sound
let blocked = false;
function music() {
  const l = game && game.lock;
  if (!game || game.phase !== 'lock' || l.kind !== 'song') { if (!testing) stop(); return; }
  if (game.pausedAt != null) { pauseMusic(); return; }
  play(l.songs[l.at].url).then(() => { if (blocked) { blocked = false; draw(); } })
    .catch(e => { if (e.name === 'NotAllowedError' && !blocked) { blocked = true; draw(); } });
}
function hush() { try { speechSynthesis.cancel(); } catch { /* unsupported */ } }
function speak(q) {
  hush();
  if (sfx.isMuted()) return;
  try {
    const clean = t => t.replace(/\p{Extended_Pictographic}|\uFE0F/gu, '');
    const u = new SpeechSynthesisUtterance(clean(q.text) + ' … ' + q.options.map(clean).join(', '));
    u.lang = 'en-GB'; u.rate = 0.9;
    speechSynthesis.speak(u);
  } catch { /* unsupported */ }
}

// ---------------------------------------------------------------- screens
const btn = (act, label, cls = '', data = '') => `<button class="${cls}" data-act="${act}" ${data}>${label}</button>`;
const team = t => `<b class="t${t}">${esc(game.teams[t].name)}</b>`;
const LEN = { short: ['Short', '12 questions, about 45 min'], normal: ['Normal', '24 questions, about 1¼ hours'], long: ['Long', '36 questions, about 1¾ hours'] };

function setupHtml() {
  const col = t => `<section class="col team${t}">
    <input class="tname" data-tname="${t}" value="${esc(setup.teams[t])}" maxlength="18" aria-label="Team name">
    ${setup.players.map((p, i) => p.team !== t ? '' : `<div class="prow">
      <input data-pname="${i}" value="${esc(p.name)}" maxlength="14" aria-label="Player name">
      <select data-pack="${i}" aria-label="Question type">${Object.entries(PACKS).map(([k, v]) => `<option value="${k}" ${k === p.pack ? 'selected' : ''}>${v.icon} ${v.label}</option>`).join('')}</select>
      ${btn('swap', '⇄', 'mini', `data-i="${i}" title="Move to the other team" aria-label="Move to the other team"`)}${btn('del', '×', 'mini', `data-i="${i}" title="Remove" aria-label="Remove"`)}</div>`).join('')}
    ${setup.players.length < 10 ? btn('add', '+ Add player', 'ghost', `data-team="${t}"`) : ''}
    <div class="join ${net.teamOnline(t) ? 'on' : ''}">${net.code ? `<div class="qr">${qr(phoneUrl(t))}</div>` : ''}
      <p>${net.teamOnline(t) ? '<b>✓ Phone connected</b>' : `<b>Scan with this team's phone</b>${net.status === 'waiting' ? '' : '<br><small>Connecting to the internet…</small>'}`}</p></div>
  </section>`;
  const m = songs === null ? 'Loading songs…' : songs.length >= 4 ? `♪ ${songs.length} songs ready` : 'No songs found. The Music Lock becomes a puzzle.';
  return `<div class="setup"><div class="title"><h1>Midnight Is Locked</h1><p>Six rooms. Six locks. One code to let the new year in.</p></div>
    ${col(0)}
    <section class="mid">
      <ol class="rules">
        <li><b>Answer.</b> Players take turns. Right = <b>2 points</b>.</li>
        <li><b>Steal.</b> Wrong? The other team can take <b>1 point</b>.</li>
        <li><b>Open the lock.</b> Both teams race. First = <b>3 points</b>.</li>
        <li><b>Crack the vault.</b> Every lock hides a digit. The final code = <b>6 points</b>.</li>
      </ol>
      <div class="lens">${Object.entries(LEN).map(([k, v]) => btn('len', `<b>${v[0]}</b><small>${v[1]}</small>`, k === setup.length ? 'on' : '', `data-len="${k}"`)).join('')}</div>
      ${btn('family', `❤️ Family questions: <b>${familyCount()}</b> ready <small>write who did what</small>`, 'ghost fam')}
      <div class="music">${m} ${songs && songs.length >= 4 ? btn('test', testing ? 'Stop' : 'Test sound', 'ghost') : ''}</div>
      ${btn('begin', 'Start the game', 'big')}
    </section>
    ${col(1)}</div>`;
}

const familyCount = () => setup.family.filter(f => f.q.trim() && setup.players.some(p => p.name === f.who)).length;
function familyHtml() {
  return `<div class="card famcard"><h2>Family questions</h2><p>Pick the right person. Change the text or add your own. Everything stays on this laptop.</p>
    <div class="famlist">${setup.family.map((f, i) => `<div><input data-fq="${i}" value="${esc(f.q)}" maxlength="90" placeholder="Who…?" aria-label="Question">
      <select data-fw="${i}" aria-label="Right person"><option value="">Skip</option>${setup.players.map(p => `<option ${p.name === f.who ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select></div>`).join('')}</div>
    <div class="acts">${btn('fam-add', '+ Add a question', 'ghost')}${btn('family', 'Done', 'big')}</div></div>`;
}
const LABEL = { egypt: ['🇪🇬', 'Egypt'], egyptkid: ['🇪🇬', 'Egypt'], egyptlittle: ['🇪🇬', 'Egypt'], family: ['❤️', 'Our family'] };
const label = p => (LABEL[p] || [PACKS[p].icon, PACKS[p].label]);

function drawHtml() {
  const d = game.draw, a = esc(game.players[d.artist].name), tn = esc(game.teams[d.team].name);
  const how = d.dough ? 'Build it with play dough' : 'Draw it on the whiteboard';
  const icon = d.dough ? '🏺' : '🖍️';
  if (game.phase === 'drawintro') return `<div class="scene"><div class="door">${icon}</div><p class="kicker">${tn} · ${E.POINTS.draw} points</p><h1 class="t${d.team}">${a}</h1><p>${how}. Your team picks the right answer from four.</p><p class="muted">No talking, no letters, no numbers. The team has one guess.</p>${btn('next', 'Show the secret word', 'big')}</div>`;
  if (game.phase === 'drawpeek') return `<div class="scene"><div class="door">🤫</div><h1>Only ${a} looks!</h1><p>${showWord ? `The word is <b class="secret">${esc(d.options[d.correct])}</b>` : net.teamOnline(d.team) ? `The secret word is on the phone of ${tn}.` : 'Everybody else: close your eyes.'}</p>${showWord || net.teamOnline(d.team) ? '' : btn('word', 'Show the word here', 'ghost')}${btn('next', 'Start the clock', 'big')}</div>`;
  if (game.phase === 'draw') return `<div class="q"><div class="head"><span class="chip c${d.team}">${a} ${d.dough ? 'builds' : 'draws'}</span><span>${tn} guesses. Only one guess!</span></div><h2>What is it?</h2><div class="opts">${d.options.map((o, i) => btn('guess', `<kbd>${'ABCD'[i]}</kbd><span>${esc(o)}</span>`, '', `data-i="${i}"`)).join('')}</div></div>`;
  return `<div class="scene"><div class="door">${d.result.ok ? '🎉' : '🙈'}</div><p class="kicker">${d.result.ok ? `${tn} got it. +${E.POINTS.draw}` : 'No points this time'}</p><h1>${esc(d.options[d.correct])}</h1>${btn('next', 'Next', 'big')}</div>`;
}

function optionsHtml(q) {
  const done = game.phase === 'answer';
  return `<div class="opts">${q.options.map((o, i) => {
    const cls = done && i === q.correct ? 'right' : q.out.includes(i) || done ? 'out' : '';
    return btn('answer', `<kbd>${'ABCD'[i]}</kbd><span>${esc(o)}</span>`, cls, `data-i="${i}" ${cls ? 'disabled' : ''}`);
  }).join('')}</div>`;
}

function questionHtml() {
  const q = game.q, p = game.players[q.player];
  let head, foot = '';
  if (game.phase === 'question') {
    head = `<span class="chip c${q.team}">${esc(p.name)} answers</span><span>${label(q.pack).join(' ')} · ${q.bet ? `<b class="gold">DOUBLE: +${E.POINTS.own + E.POINTS.bet} or −${E.POINTS.bet}</b>` : `${E.POINTS.own} points`}</span>`;
    if (!q.fiftyUsed && game.teams[q.team].fifty) foot = btn('fifty', `50:50 <small>${game.teams[q.team].fifty} left</small>`, 'ghost');
    if (q.little) foot += btn('speak', '🔊 Read it again', 'ghost');
  } else if (game.phase === 'steal') {
    const o = E.other(q.team);
    head = `<span class="chip c${o}">Steal! ${esc(game.teams[o].name)}</span><span>Whole team may talk. ${E.POINTS.steal} point</span>`;
  } else {
    const r = q.result;
    head = r.ok ? `<span class="chip c${r.team}">${r.steal ? `Stolen by ${esc(game.teams[r.team].name)}` : `Correct, ${esc(p.name)}!`}</span><span>+${r.steal ? E.POINTS.steal : E.POINTS.own + (q.bet ? E.POINTS.bet : 0)}</span>`
      : '<span class="chip">Nobody got it</span>';
    foot = btn('next', 'Next', 'big');
  }
  return `<div class="q"><div class="head">${head}</div><h2 class="${q.text.length > 70 ? 'long' : ''}">${esc(q.text)}</h2>${optionsHtml(q)}<div class="acts">${foot}</div></div>`;
}

function typing(l) {
  // Backup for a missing phone: the laptop answers for a team.
  if (entry.team == null) return `<div class="acts small">${[0, 1].map(t => btn('buzz', `<kbd>${t + 1}</kbd> Answer for ${esc(game.teams[t].name)}`, 'ghost', `data-team="${t}"`)).join('')}</div>`;
  if (l.input === 'choice') return `<div class="acts small">Answering for ${team(entry.team)}: press A–D or click ${btn('buzz-off', 'Cancel', 'ghost')}</div>`;
  return `<div class="acts small">${team(entry.team)} <output class="typed">${esc(entry.v) || '…'}</output> ${btn('typed', 'Enter', '')}${btn('buzz-off', 'Cancel', 'ghost')}</div>`;
}

function lockHtml() {
  const l = game.lock;
  let body = '';
  if (l.kind === 'sum') body = `<div class="sum">${l.lines.map(x => `<div>${x}</div>`).join('')}</div>`;
  if (l.kind === 'order') body = `<h2>${esc(l.title)}</h2><div class="items">${l.items.map((x, i) => `<div><kbd>${i + 1}</kbd>${esc(x)}</div>`).join('')}</div>`;
  if (l.kind === 'cipher') body = `<div class="symbols">${l.symbols.map(x => `<span>${x}</span>`).join('')}</div><div class="key">${l.key.map(([g, c]) => `<div><span>${g}</span>${c}</div>`).join('')}</div>`;
  if (l.kind === 'memory') {
    body = l.stage === 'show' ? `<h2>Remember these!</h2><div class="grid">${l.grid.map(x => `<span>${x}</span>`).join('')}</div>`
      : `<h2>What is missing?</h2><div class="grid">${l.after.map(x => `<span>${x}</span>`).join('')}</div>${choice(l.options, true)}`;
  }
  if (l.kind === 'hunt') {
    body = `<div class="items hunt">${l.items.map(x => `<div>☐ ${esc(x)}</div>`).join('')}</div>`;
    body += l.claim == null ? `<div class="acts small">${[0, 1].map(t => btn('claim', `<kbd>${t + 1}</kbd> ${esc(game.teams[t].name)} has everything`, 'ghost', `data-team="${t}"`)).join('')}</div>`
      : `<div class="acts"><span>${team(E.other(l.claim))}, check it. Does ${team(l.claim)} have all four?</span>${btn('verdict', 'Yes, all four', 'ok', 'data-ok="1"')}${btn('verdict', 'No', 'no')}</div>`;
  }
  if (l.kind === 'song') {
    const s = l.songs[l.at];
    const r = l.reveal;
    body = `<div class="note ${r ? '' : 'spin'}">♫</div>
      ${r ? `<h2>${esc(s.t)}, ${esc(s.by)}</h2><p>${r.team == null ? 'Nobody got it.' : `${team(r.team)} got it!`}</p>` : `<h2>Which song is this?</h2>${choice(s.options)}`}
      <p class="wins">${team(0)} ${'●'.repeat(l.wins[0])}${'○'.repeat(Math.max(0, 2 - l.wins[0]))} &nbsp; ${'●'.repeat(l.wins[1])}${'○'.repeat(Math.max(0, 2 - l.wins[1]))} ${team(1)}</p>
      ${blocked ? btn('unblock', '▶ Click here to play the song', 'big') : ''}`;
  }
  if (l.kind === 'vault') body = `<div class="digits">${game.digits.map(d => `<span>${d}</span>`).join('')}</div><h2>These six digits are mixed up.<br>Put them in the right order.</h2><p>Together they make a moment the whole family is waiting for.</p>`;
  const hints = E.hintsShown(game, Date.now());
  const canType = l.kind !== 'hunt' && l.stage !== 'show' && !l.reveal;
  return `<div class="lock"><div class="head"><span class="chip">${l.vault ? 'The Vault' : LOCKS[l.kind].name}</span><span>${l.vault ? E.POINTS.vault : E.POINTS.lock} points. Both teams at once!</span></div>
    ${body}
    ${hints.length ? `<div class="hints">${hints.map(h => `<p>💡 ${esc(h)}</p>`).join('')}</div>` : ''}
    ${canType ? typing(l) : ''}</div>`;
}
const choice = (opts, pics) => `<div class="opts ${pics ? 'pics' : ''}">${opts.map((o, i) => btn('pick', `<kbd>${'ABCD'[i]}</kbd><span>${esc(o)}</span>`, '', `data-i="${i}"`)).join('')}</div>`;

function endHtml() {
  const w = E.winner(game);
  const l = game.lock;
  const best = game.players.map((p, i) => ({ ...p, ...game.stats[i] })).sort((a, b) => (b.right / (b.asked || 1)) - (a.right / (a.asked || 1)) || b.right - a.right);
  return `<div class="end"><p class="kicker">Midnight is open. The code was ${game.code.match(/../g).join(' · ')}</p>
    <h1>${w == null ? "It's a draw!" : `${esc(game.teams[w].name)} wins!`}</h1>
    <p class="final"><span class="t0">${game.teams[0].score}</span> : <span class="t1">${game.teams[1].score}</span></p>
    ${l.winner == null ? '' : `<p>${team(l.winner)} cracked the vault.</p>`}
    <div class="board">${best.map(p => `<div class="c${p.team}"><b>${esc(p.name)}</b><span>${p.right} of ${p.asked} right</span></div>`).join('')}</div>
    <div class="acts">${btn('begin', 'Play again', 'big')}${btn('quit', 'Change teams', 'ghost')}</div></div>`;
}

function screenHtml() {
  if (!game) return setupHtml();
  const r = ROOMS[game.room];
  switch (game.phase) {
    case 'room': return `<div class="scene"><div class="door">${r.icon}</div><p class="kicker">Room ${game.room + 1} of ${ROOMS.length}</p><h1>${esc(r.name)}</h1><p>${esc(r.line)}</p><p class="muted">${E.perRoom(game)} questions, then the lock.</p>${btn('next', 'Enter the room', 'big')}</div>`;
    case 'ready': {
      const p = E.activePlayer(game);
      return `<div class="scene"><p class="kicker">Question ${game.asked + 1} of ${E.perRoom(game)}</p><h1 class="t${p.team}">${esc(p.name)}</h1><p>${PACKS[p.pack].icon} ${PACKS[p.pack].label}</p><p class="muted">Take the phone of ${esc(game.teams[p.team].name)}. You answer alone.</p>${game.bet || game.teams[p.team].bet ? btn('bet', game.bet ? `✓ Double is on: +${E.POINTS.own + E.POINTS.bet} or −${E.POINTS.bet}` : 'Double it! <small>once per game</small>', game.bet ? 'ok' : 'ghost') : ''}${btn('next', "I'm ready", 'big')}</div>`;
    }
    case 'drawintro': case 'drawpeek': case 'draw': case 'drawdone': return drawHtml();
    case 'question': case 'steal': case 'answer': return questionHtml();
    case 'lockintro': { const l = LOCKS[game.lock.kind]; return `<div class="scene"><div class="door">🔒</div><p class="kicker">Both teams at once · ${E.POINTS.lock} points</p><h1>${l.name}</h1><p>${l.how}</p><p class="muted">Wrong answers freeze your team for 10 seconds.${kids()}</p>${btn('next', 'Go!', 'big')}</div>`; }
    case 'vaultintro': return `<div class="scene"><div class="door">🏦</div><p class="kicker">The last lock · ${E.POINTS.vault} points</p><h1>The Vault</h1><p>You have six digits. They are in the wrong order.</p><p class="muted">First team to type the right code opens midnight. A wrong code freezes you for 10 seconds.${kids()}</p>${btn('next', 'Go!', 'big')}</div>`;
    case 'lock': case 'vault': return lockHtml();
    case 'opened': { const w = game.lock.winner; const a = solution(game.lock); return `<div class="scene"><p class="kicker">${w == null ? 'Time is up. The door opens anyway.' : `${team(w)} opened the lock. +${E.POINTS.lock}`}</p><div class="digit">${game.digits[game.room]}</div><p>You found digit ${game.room + 1} of 6.</p>${a ? `<p class="muted">The answer was ${esc(a)}</p>` : ''}${btn('next', game.room === ROOMS.length - 1 ? 'To the vault' : 'Next room', 'big')}</div>`; }
    case 'end': return endHtml();
  }
  return '';
}
const kids = () => (['number', 'text'].includes(game.lock.input) ? `<br>🧸 ${esc(E.helper(game, 0).name)} and ${esc(E.helper(game, 1).name)} can win hints on the phone.` : '');
const solution = l => (l.kind === 'memory' ? l.options[l.answer] : l.answer);

function topHtml() {
  if (!game) return '';
  const s = t => `<div class="score s${t}"><b>${esc(game.teams[t].name)}</b><span>${game.teams[t].score}</span></div>`;
  const found = i => i < game.room || (i === game.room && game.phase === 'opened') || game.room >= ROOMS.length;
  return `${s(0)}<div class="doors">${ROOMS.map((r, i) => `<div class="${found(i) ? 'open' : i === game.room ? 'now' : ''}" title="${esc(r.name)}">${found(i) ? game.digits[i] : r.icon}</div>`).join('')}</div>${s(1)}`;
}
function footHtml() {
  const code = net.code ? `Room ${net.code}` : 'No internet';
  const dots = [0, 1].map(t => `<span class="dot ${net.teamOnline(t) ? 'on' : ''}">${esc((game ? game.teams[t].name : setup.teams[t]))} phone</span>`).join('');
  return `<span>${code}</span>${dots}<span id="clock"></span><span class="grow"></span>${game ? btn('pause', 'Pause (P)', 'mini') : ''}${btn('mute', sfx.isMuted() ? 'Sound off' : 'Sound on', 'mini')}${btn('full', 'Fullscreen (F)', 'mini')}${game ? btn('menu', 'Menu (M)', 'mini') : ''}`;
}
function overlayHtml() {
  if (!game) return familyOpen ? familyHtml() : '';
  if (menu) return `<div class="card"><h2>Menu</h2>
    ${[0, 1].map(t => `<div class="row">${team(t)}<span>${btn('score', '−1', 'mini', `data-team="${t}" data-by="-1"`)} ${game.teams[t].score} ${btn('score', '+1', 'mini', `data-team="${t}" data-by="1"`)}</span></div>`).join('')}
    <div class="qrs">${[0, 1].map(t => `<div><div class="qr">${qr(phoneUrl(t))}</div>${team(t)}</div>`).join('')}</div>
    <div class="stack">${btn('undo', 'Undo last step (U)', 'ghost')}
    ${['lock', 'vault'].includes(game.phase) ? btn('giveup', 'Nobody can solve this lock: open it', 'ghost') : ''}
    ${game.room < ROOMS.length ? btn('vault', 'Almost midnight: jump to the vault', 'ghost') : ''}
    ${btn('quit', quitArmed ? 'Sure? This ends the game' : 'End game', 'ghost')}
    ${btn('menu', 'Back to the game', 'big')}</div></div>`;
  if (game.pausedAt != null) return `<div class="card"><h2>Paused</h2><p>Nothing is lost. Get some snacks.</p>${btn('pause', 'Continue', 'big')}</div>`;
  return '';
}

function put(el, html) { if (el._h !== html) { el._h = html; el.innerHTML = html; return true; } return false; }
function draw() {
  document.body.className = game ? `playing p-${game.phase}` : 'p-setup';
  // Never redraw the setup screen under someone's cursor.
  const typingNow = !game && /INPUT|SELECT/.test(document.activeElement?.tagName || '');
  if (!typingNow) put($('#screen'), screenHtml());
  put($('#top'), topHtml());
  put($('#foot'), footHtml());
  const o = overlayHtml();
  if (!typingNow) put($('#pause'), o);
  $('#pause').hidden = !o;
  clock();
}

// ---------------------------------------------------------------- clocks
let lastSec = null;
let lastHints = 0;
let celebrated = false;
function clock() {
  const el = $('#clock');
  const d = new Date();
  const ny = new Date(d.getFullYear() + 1, 0, 1);
  const left = ny - d;
  if (el) el.textContent = left < 12 * 3600e3 ? `Midnight in ${Math.floor(left / 3600e3)}:${String(Math.floor(left / 60e3) % 60).padStart(2, '0')}:${String(Math.floor(left / 1e3) % 60).padStart(2, '0')}` : '';
  const box = $('#midnight');
  if (left <= 10000) {
    if (game && game.pausedAt == null && game.phase !== 'end') dispatch({ t: 'pause' });
    const n = Math.ceil(left / 1000);
    box.hidden = false;
    if (put(box, `<div class="count">${n}</div>`)) sfx.tick();
    celebrated = false;
    armed = true;
  } else if (armed && !celebrated) {
    celebrated = true; armed = false;
    put(box, `<div><h1>Happy New Year ${d.getFullYear()}!</h1><p lang="ar" dir="rtl">كل سنة وانتوا طيبين</p>${btn('hny', 'Continue', 'big')}</div>`);
    sfx.fanfare(); fireworks(25000);
  }
}
let armed = false;

setInterval(() => {
  clock();
  if (!game) return;
  const now = Date.now();
  if (E.tick(game, now)) { changed(); return; }
  const bar = $('#bar i');
  const at = game.pausedAt ?? now;
  if (game.deadline != null) {
    const left = Math.max(0, game.deadline - at);
    const key = game.phase + game.asked + game.room + (game.lock?.at ?? '') + (game.lock?.stage ?? '') + (game.lock?.reveal ? 'r' : '');
    if (bar._k !== key) { bar._k = key; bar._full = left; }
    bar.style.width = `${Math.min(100, 100 * left / (bar._full || 1))}%`;
    bar.className = left < 6000 ? 'low' : '';
    const sec = Math.ceil(left / 1000);
    if (sec !== lastSec && sec <= 5 && sec > 0 && game.pausedAt == null && !(game.lock && game.lock.kind === 'song')) sfx.tick();
    lastSec = sec;
  } else { bar.style.width = '0'; bar._k = null; }
  const h = E.hintsShown(game, now).length;
  if (h !== lastHints) { lastHints = h; draw(); }
}, 100);
setInterval(() => { if (game && game.pausedAt == null) persist(); }, 2000);

// ---------------------------------------------------------------- input
function submitTyped() { if (entry.team != null && entry.v) { const { team: t, v } = entry; entry = { team: null, v: '' }; dispatch({ t: 'submit', team: t, v }); draw(); } }
const ACTS = {
  begin, quit() { if (game.phase !== 'end' && !quitArmed) { quitArmed = true; draw(); return; } quitArmed = false; quit(); },
  next: () => dispatch({ t: 'next' }),
  answer: d => dispatch({ t: 'answer', i: +d.i }),
  bet: () => dispatch({ t: 'bet' }),
  guess: d => dispatch({ t: 'guess', i: +d.i }),
  word() { showWord = true; draw(); },
  family() { familyOpen = !familyOpen; draw(); },
  'fam-add'() { setup.family.push({ q: '', who: '' }); draw(); const all = document.querySelectorAll('[data-fq]'); all[all.length - 1].focus(); },
  fifty: () => dispatch({ t: 'fifty' }),
  speak: () => speak(game.q),
  buzz(d) { entry = { team: +d.team, v: '' }; draw(); },
  'buzz-off'() { entry = { team: null, v: '' }; draw(); },
  typed: submitTyped,
  pick(d) { if (entry.team == null) return; const t = entry.team; entry = { team: null, v: '' }; dispatch({ t: 'submit', team: t, v: d.i }); draw(); },
  claim: d => dispatch({ t: 'claim', team: +d.team }),
  verdict: d => dispatch({ t: 'verdict', ok: !!d.ok }),
  unblock: () => music(),
  pause() { dispatch({ t: 'pause' }); },
  menu() { menu = !menu; quitArmed = false; if (menu !== (game.pausedAt != null)) dispatch({ t: 'pause' }); draw(); },
  mute() { sfx.setMuted(!sfx.isMuted()); if (sfx.isMuted()) hush(); draw(); },
  full() { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen?.(); },
  undo() { menu = false; stepBack(); draw(); },
  giveup() { leaveMenu(); dispatch({ t: 'giveup' }); },
  vault() { leaveMenu(); dispatch({ t: 'vault' }); },
  score(d) { game.teams[+d.team].score = Math.max(0, game.teams[+d.team].score + +d.by); persist(); draw(); },
  hny() { $('#midnight').hidden = true; },
  len(d) { setup.length = d.len; save('setup', setup); draw(); },
  swap(d) { const p = setup.players[+d.i]; p.team = E.other(p.team); save('setup', setup); draw(); },
  del(d) { setup.players.splice(+d.i, 1); save('setup', setup); draw(); },
  add(d) { setup.players.push({ name: 'Player', team: +d.team, pack: 'life' }); save('setup', setup); draw(); },
  test() { testing = !testing; if (testing) play(songs[Math.floor(Math.random() * songs.length)].url).catch(() => { testing = false; draw(); }); else stop(); draw(); },
};
function leaveMenu() { menu = false; if (game.pausedAt != null) dispatch({ t: 'pause' }); }

document.addEventListener('click', e => {
  sfx.unlock();
  const b = e.target.closest('[data-act]');
  if (!b) return;
  b.blur();
  ACTS[b.dataset.act]?.(b.dataset);
});
document.addEventListener('input', e => {
  const d = e.target.dataset;
  if (d.tname != null) setup.teams[+d.tname] = e.target.value || `Team ${+d.tname + 1}`;
  if (d.pname != null) { const p = setup.players[+d.pname]; setup.family.forEach(f => { if (f.who && f.who === p.name) f.who = e.target.value; }); p.name = e.target.value; }
  if (d.fq != null) setup.family[+d.fq].q = e.target.value;
  if (d.fw != null) setup.family[+d.fw].who = e.target.value;
  if (d.pack != null) setup.players[+d.pack].pack = e.target.value;
  save('setup', setup);
});
document.addEventListener('focusout', () => setTimeout(() => { if (!game) draw(); }, 0));
document.addEventListener('keydown', e => {
  if (/INPUT|SELECT/.test(e.target.tagName) || e.ctrlKey || e.metaKey || e.altKey) return;
  const k = e.key;
  if (!game) { if (k === 'f' || k === 'F') ACTS.full(); return; }
  if (menu) { if (/^(m|escape)$/i.test(k)) ACTS.menu(); return; }
  // While a team's answer is being typed on the laptop, letters belong to the answer.
  if (entry.team != null) {
    const choiceLock = game.lock?.input === 'choice';
    if (k === 'Escape') ACTS['buzz-off']();
    else if (choiceLock) { const i = 'abcd'.indexOf(k.toLowerCase()); if (i >= 0 && k.length === 1) ACTS.pick({ i }); }
    else if (k === 'Enter') { e.preventDefault(); submitTyped(); }
    else if (k === 'Backspace') { entry.v = entry.v.slice(0, -1); draw(); }
    else if (/^[a-z0-9]$/i.test(k)) { entry.v = (entry.v + k.toUpperCase()).slice(0, 12); draw(); }
    return;
  }
  if (/^p$/i.test(k)) return ACTS.pause();
  if (/^f$/i.test(k)) return ACTS.full();
  if (/^m$/i.test(k)) return ACTS.menu();
  if (/^u$/i.test(k)) return ACTS.undo();
  if (k === ' ' || k === 'Enter') { e.preventDefault(); if (e.repeat) return; return game.pausedAt != null ? ACTS.pause() : ACTS.next(); }
  const i = 'abcd'.indexOf(k.toLowerCase());
  if (k.length === 1 && i >= 0) return game.phase === 'draw' ? ACTS.guess({ i }) : ACTS.answer({ i });
  if ((k === '1' || k === '2') && (game.phase === 'lock' || game.phase === 'vault')) {
    const l = game.lock;
    if (l.kind === 'hunt') ACTS.claim({ team: +k - 1 });
    else if (l.stage !== 'show' && !l.reveal) ACTS.buzz({ team: +k - 1 });
  }
});

// ---------------------------------------------------------------- start
const old = load('game2', null);
if (old && old.s && Date.now() - old.at < 12 * 3600e3) {
  game = old.s;
  if (game.pausedAt == null && game.phase !== 'end') game.pausedAt = old.at;   // continue where the page was closed
  lastPhase = game.phase;
  lastAt = game.last ? game.last.at : 0;
}
draw();
setInterval(() => { if (net.code) { const r = load('room', null); if (!r || r.code !== net.code || Date.now() - r.at > 60e3) { save('room', { code: net.code, at: Date.now() }); draw(); } } }, 1000);
loadSongs(s => { if (s.length >= 4) { songs = s; draw(); } }).then(s => { songs = s; draw(); });
