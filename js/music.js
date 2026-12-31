// 30-second song previews from Apple (no login). If it fails, the game swaps the Music Lock for another lock.
import { SONGS } from './content.js';
import { PREVIEWS } from './previews.js';

let n = 0;
function jsonp(url, ms = 8000) {
  return new Promise((ok, fail) => {
    const cb = `__song${n++}`;
    const el = document.createElement('script');
    const end = () => { clearTimeout(timer); el.remove(); window[cb] = () => {}; };
    const timer = setTimeout(() => { end(); fail(new Error('timeout')); }, ms);
    window[cb] = d => { end(); ok(d); };
    el.onerror = () => { end(); fail(new Error('blocked')); };
    el.src = `${url}&callback=${cb}`;
    document.head.append(el);
  });
}

export function match(song, results) {
  return (results || []).find(r => r.previewUrl && song.a.test(r.artistName || '') && song.m.test(r.trackName || '')
    && !/karaoke|tribute|cover|instrumental|made famous/i.test(`${r.trackName} ${r.artistName} ${r.collectionName}`));
}

/** Can this laptop really load the clip? */
function plays(url, ms = 10000) {
  return new Promise(done => {
    const a = new Audio();
    const end = ok => { clearTimeout(timer); a.oncanplay = a.onerror = null; a.removeAttribute('src'); done(ok); };
    const timer = setTimeout(() => end(false), ms);
    a.oncanplay = () => end(true);
    a.onerror = () => end(false);
    a.preload = 'auto';
    a.src = url;
  });
}

/** Saved links first. Only a dead link is searched again, one at a time, because Apple blocks bursts of searches. */
export async function loadSongs(onFound = () => {}) {
  const out = [];
  const add = (s, url) => { out.push({ t: s.t, by: s.by, ar: !!s.ar, url }); onFound([...out]); };
  const dead = [];
  await Promise.all(SONGS.map(async s => { if (PREVIEWS[s.t] && await plays(PREVIEWS[s.t])) add(s, PREVIEWS[s.t]); else dead.push(s); }));
  for (const s of dead) {
    if (out.length >= 10) break;
    try {
      const term = encodeURIComponent(`${s.t} ${s.by}`);
      const hit = match(s, (await jsonp(`https://itunes.apple.com/search?media=music&entity=song&limit=25&term=${term}`)).results);
      if (hit && await plays(hit.previewUrl)) add(s, hit.previewUrl);
    } catch { /* try the next one */ }
  }
  return out;
}

const audio = new Audio();
let current = '';
export function play(url) {
  if (current !== url) { current = url; audio.src = url; }
  return audio.play();
}
export function pauseMusic() { audio.pause(); }
export function stop() { audio.pause(); current = ''; }
