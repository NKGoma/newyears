// The laptop must give every phone a screen, whatever order the browser delivers events in.
import assert from 'node:assert/strict';
import { HostNet } from '../js/net.js';

function fakeConn() {
  const h = {};
  return { open: false, sent: [], on(e, f) { h[e] = f; }, emit(e, d) { h[e]?.(d); }, send(m) { this.sent.push(JSON.parse(m)); }, opens() { this.open = true; h.open(); } };
}
const host = () => {
  const net = new HostNet({ onAction() {}, onStatus() {}, onController: c => net._send(c, { t: 'state', team: c.team }) });
  return net;
};
const states = c => c.sent.filter(m => m.t === 'state');

{ // normal order
  const n = host(), c = fakeConn(); n._accept(c);
  c.opens(); c.emit('data', '{"t":"hello","team":1}');
  assert.equal(states(c).at(-1).team, 1);
}
{ // the phone's hello arrives before "open"
  const n = host(), c = fakeConn(); n._accept(c);
  c.emit('data', '{"t":"hello","team":1}'); c.opens();
  assert.equal(states(c).at(-1)?.team, 1, 'phone got no screen');
  assert.ok(n.teamOnline(1));
}
{ // hello is lost completely: the next ping repairs it
  const n = host(), c = fakeConn(); n._accept(c);
  c.opens(); c.emit('data', '{"t":"ping","team":0}');
  assert.equal(states(c).at(-1)?.team, 0, 'ping does not repair');
}
console.log('All connection tests passed');
