// One team's phone: shows only what that team may do right now.
import { PhoneNet, normaliseCode } from './net.js';

const app = document.getElementById('app');
const top = document.getElementById('top');
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const P = new URLSearchParams(location.search);
let code = normaliseCode(P.get('room'));
let team = P.get('team') === '2' ? 1 : P.get('team') === '1' ? 0 : null;
let net = null, status = 'idle', s = null, entry = '', entryId = '', frozenUntil = 0, sig = '', helping = false, helpUntil = 0;

const btn = (act, label, cls = '', data = '') => `<button class="${cls}" data-act="${act}" ${data}>${label}</button>`;
const wait = (big, small = '') => `<div class="wait"><h1>${big}</h1><p>${small}</p></div>`;

function connect() {
  net = new PhoneNet({
    code, team,
    onStatus: x => { status = x; render(); },
    onMessage: m => {
      if (m.t !== 'state') return;
      frozenUntil = m.frozenMs ? Date.now() + m.frozenMs : 0;
      if (m.id !== entryId) { entryId = m.id; entry = ''; helping = false; }
      if (s && s.hints && m.hints && m.hints.length > s.hints.length) { helping = false; navigator.vibrate?.(80); }
      helpUntil = m.helpMs ? Date.now() + m.helpMs : 0;
      if (frozenUntil && !(s && s.frozenMs)) { entry = ''; navigator.vibrate?.(200); }
      s = m;
      render();
    },
  });
  net.connect();
  navigator.wakeLock?.request('screen').catch(() => {});
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && net) navigator.wakeLock?.request('screen').catch(() => {}); });

const opts = (list, act, dead = []) => `<div class="opts">${list.map((o, i) => btn(act, `<kbd>${'ABCD'[i]}</kbd><span>${esc(o)}</span>`, dead.includes(i) ? 'out' : '', `data-i="${i}" ${dead.includes(i) ? 'disabled' : ''}`)).join('')}</div>`;

function body() {
  if (!net) {
    return `<div class="wait"><h1>Join a team</h1><p>Type the 4-letter room code from the big screen.</p>
      <input id="code" maxlength="4" autocapitalize="characters" autocomplete="off" value="${esc(code)}" aria-label="Room code" placeholder="ABCD">
      <div class="two">${btn('join', 'Left team', 'c0', 'data-team="0"')}${btn('join', 'Right team', 'c1', 'data-team="1"')}</div></div>`;
  }
  if (status === 'offline') return wait('No connection', 'Check the internet, then reload this page.');
  if (!s) return wait('Connecting…', `Room ${code}. Keep the big screen open.`);
  if (s.paused) return wait('Paused', 'Look at the big screen.');
  switch (s.phase) {
    case 'setup': return `${wait("You're in!", 'Wait until the other team is in too. Then start here or on the laptop.')}${btn('begin', 'Start the game', 'big')}`;
    case 'room': return `${wait('New room', 'Look at the big screen.')}${btn('next', 'Enter the room', 'big')}`;
    case 'ready': return s.mine ? `${wait(esc(s.player), 'Give this phone to them. They answer alone.')}${s.canBet ? btn('bet', s.bet ? '✓ Double is on: +4 or −2' : 'Double it! (once per game)', s.bet ? 'ok' : 'ghost') : ''}${btn('next', "I'm ready", 'big')}` : wait(`${esc(s.player)}'s turn`, 'Listen well. If they are wrong, you can steal.');
    case 'question': case 'steal':
      if (!s.mine) return s.phase === 'steal' ? wait('Oh no!', `${esc(s.rival)} can steal it now.`) : wait(`${esc(s.player)} is thinking…`, `Get ready to steal.`);
      return `<div class="q"><p class="who">${s.phase === 'steal' ? 'Steal it! Talk together. 1 point' : `${esc(s.player)}, ${s.bet ? 'DOUBLE: +4 or −2' : '2 points'}`}</p><h2>${esc(s.text)}</h2>${opts(s.options, 'answer', s.out)}${s.fifty ? btn('fifty', `50:50 (${s.fifty} left)`, 'ghost') : ''}</div>`;
    case 'answer': {
      const r = s.result;
      return `${wait(r.ok ? (r.team === s.team ? (r.steal ? 'Stolen!' : 'Correct!') : `${esc(s.rival)} got it`) : 'Nobody got it', `Answer: <b>${esc(s.options[s.correct])}</b>`)}${btn('next', 'Next', 'big')}`;
    }
    case 'drawintro': return s.mine ? `${wait(esc(s.player), `Take this phone. You ${s.dough ? 'build with play dough' : 'draw on the whiteboard'}. Hide the screen from your team!`)}${btn('next', 'Show me the word', 'big')}` : wait(`${esc(s.rival)} plays`, `${esc(s.player)} is the artist. No helping!`);
    case 'drawpeek': return s.mine ? `${wait(esc(s.secret), 'Remember it. Tap start, then give the phone to your team.')}${btn('next', 'Start the clock', 'big')}` : wait('Shhh…', `${esc(s.player)} is looking at the word.`);
    case 'draw': return s.mine ? `<div class="q"><p class="who">Artist, give the phone away! Only one guess.</p><h2>What is ${esc(s.player)} making?</h2>${opts(s.options, 'guess')}</div>` : wait('No helping!', `${esc(s.rival)} is guessing.`);
    case 'drawdone': return `${wait(s.ok ? (s.mine ? 'You got it! +2' : `${esc(s.rival)} got it`) : 'Not this time', `It was <b>${esc(s.secret)}</b>`)}${btn('next', 'Next', 'big')}`;
    case 'lockintro': case 'vaultintro': return `${wait(s.phase === 'vaultintro' ? 'The Vault' : esc(s.lock), 'Everybody together. Read the big screen first.')}${btn('next', 'Go!', 'big')}`;
    case 'lock': case 'vault': return lock();
    case 'opened': return `${wait(s.winner === s.team ? 'You opened it! +3' : s.winner == null ? 'Time is up' : `${esc(s.rival)} opened it`, `The digit is <b>${s.digit}</b>`)}${btn('next', 'Continue', 'big')}`;
    case 'end': return wait(s.winner == null ? "It's a draw!" : s.winner === s.team ? 'You win! 🎉' : 'Good game!', `${s.score} points`);
  }
  return wait('…');
}

function lock() {
  const cold = Math.ceil((frozenUntil - Date.now()) / 1000);
  if (cold > 0) return `<div class="wait ice"><h1>❄️ ${cold}</h1><p>Wrong. Frozen for a moment.</p></div>`;
  if (s.kind === 'hunt') {
    if (s.claim == null) return `<div class="q"><h2>Bring all four</h2><ul>${s.items.map(i => `<li>${esc(i)}</li>`).join('')}</ul>${btn('claim', 'We have everything!', 'big')}</div>`;
    if (s.claim === s.team) return wait('Hold them up!', `${esc(s.rival)} is checking.`);
    return `<div class="q"><h2>Check ${esc(s.rival)}. Do they have all four?</h2><ul>${s.items.map(i => `<li>${esc(i)}</li>`).join('')}</ul>${btn('verdict', 'Yes, all four', 'ok big', 'data-ok="1"')}${btn('verdict', 'No, keep looking', 'no big')}</div>`;
  }
  if (s.wait) return wait('Eyes on the big screen');
  if (s.tried) return wait('Not that one', 'Wait for the next song.');
  if (s.input === 'choice') return `<div class="q"><h2>${s.kind === 'song' ? 'Which song is it?' : 'What is missing?'}</h2>${opts(s.options, 'pick')}</div>`;
  if (helping && s.help) {
    const w = Math.ceil((helpUntil - Date.now()) / 1000);
    return `<div class="q"><p class="who">${esc(s.helper)}, win a hint for your team!</p>${w > 0 ? `<h2>Not quite. New one in ${w}…</h2>` : `<h2>${esc(s.help.q)}</h2><div class="pics">${s.help.pics}</div>${opts(s.help.options, 'help')}`}${btn('unhelp', 'Back to the lock', 'ghost')}</div>`;
  }
  const extra = `${(s.hints || []).map(h => `<p class="hint">💡 ${esc(h)}</p>`).join('')}${s.help ? btn('helper', `🧸 ${esc(s.helper)}: win a hint`, 'ghost') : ''}`;
  const rows = s.input === 'number' ? ['123', '456', '789', '<0>'] : ['QWERTYUIOP', 'ASDFGHJKL', '<ZXCVBNM>'];
  return `${extra}<div class="pad ${s.input}"><output>${esc(entry) || '<i>Type the answer</i>'}</output>${rows.map(r => `<div>${[...r].map(c => c === '<' ? btn('del', '⌫', 'fn', 'aria-label="Delete"') : c === '>' ? btn('enter', 'OK', 'fn ok') : btn('key', c, '', `data-c="${c}"`)).join('')}</div>`).join('')}</div>`;
}

function render() {
  const online = status === 'connected';
  document.body.className = `t${s ? s.team : team}`;
  const t = net ? `<b>${esc(s?.name || '')}</b><span class="${online ? 'on' : ''}">${online ? (s?.score != null ? `${s.score} points` : 'Connected') : 'Reconnecting…'}</span>` : '';
  if (top.innerHTML !== t) top.innerHTML = t;
  const b = body();
  if (b !== sig) { sig = b; app.innerHTML = b; }
}

document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]');
  if (!b) return;
  const d = b.dataset;
  const send = m => net.send(m);
  switch (d.act) {
    case 'join':
      code = normaliseCode(document.getElementById('code').value);
      if (code.length !== 4) return document.getElementById('code').focus();
      team = +d.team;
      history.replaceState(null, '', `?${new URLSearchParams({ ...Object.fromEntries(P), room: code, team: team + 1 })}`);
      connect(); render(); break;
    case 'begin': send({ t: 'begin' }); break;
    case 'next': send({ t: 'next', from: s.phase }); break;
    case 'answer': send({ t: 'answer', i: +d.i }); break;
    case 'bet': send({ t: 'bet' }); break;
    case 'guess': send({ t: 'guess', i: +d.i }); break;
    case 'helper': helping = true; render(); break;
    case 'unhelp': helping = false; render(); break;
    case 'help': send({ t: 'help', i: +d.i }); break;
    case 'fifty': send({ t: 'fifty' }); break;
    case 'pick': send({ t: 'submit', v: d.i }); break;
    case 'claim': send({ t: 'claim' }); break;
    case 'verdict': send({ t: 'verdict', ok: !!d.ok }); break;
    case 'key': if (entry.length < (s.input === 'number' ? s.max : 12)) { entry += d.c; render(); } break;
    case 'del': entry = entry.slice(0, -1); render(); break;
    case 'enter': if (entry) send({ t: 'submit', v: entry }); break;
  }
});
setInterval(() => { if (helping) render(); if (frozenUntil) { render(); if (Date.now() > frozenUntil) { frozenUntil = 0; render(); } } }, 200);

addEventListener('error', e => { app.textContent = `Something broke: ${e.message}. Please reload this page.`; });
if (code.length === 4 && team != null) connect();
render();
