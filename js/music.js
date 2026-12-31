// Song previews from Apple's free iTunes search (no login). If it fails, the game swaps the Music Lock for another lock.
import { SONGS } from './content.js';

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

export async function loadSongs() {
  const found = await Promise.all(SONGS.map(async s => {
    try {
      const term = encodeURIComponent(`${s.t} ${s.by}`);
      const hit = match(s, (await jsonp(`https://itunes.apple.com/search?media=music&entity=song&limit=25&term=${term}`)).results);
      return hit && { t: s.t, by: s.by, ar: !!s.ar, url: hit.previewUrl };
    } catch { return null; }
  }));
  return found.filter(Boolean);
}

const audio = new Audio();
let current = '';
export function play(url) {
  if (current !== url) { current = url; audio.src = url; }
  return audio.play();
}
export function pauseMusic() { audio.pause(); }
export function stop() { audio.pause(); current = ''; }
