'use strict';
/* ==================================================================
   링크로 만나는 방。wire.js の line と同じ形を返す
   URL の # の後ろの6文字が部屋の番号。同じ番号を持つ2人を PeerJS の仲介サーバーが引き合わせ、その後は端末どうしが直接やり取りする(WebRTC)
   先に来た人(host)が番号を自分の呼び名として取り、後の人はそこへつなぐ。先の人が抜けたら、残った人が番号を取り直して待つので、同じ링크でまた会える
   P2P.state: find 相手か空きを探す / wait 番号を取って待つ / on つながった / full もう2人いる / down 仲介サーバーに届かない / stuck 相手はいるのにつながらない
   ================================================================== */
const P2P = (() => {
const W_ = typeof window === 'undefined' ? null : window, on = !!W_ && /^https?:$/.test(location.protocol), HEAD = 'check-six-1-', ABC = '23456789abcdefghjkmnpqrstuvwxyz', now = () => performance.now();
const pick = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), v => ABC[v % ABC.length]).join(''), S = { on, state: '', code: on && (/^#([2-9a-hjkmnp-z]{6})$/.exec(location.hash) || [])[1] || '', invited: false, tell: null, open, enter, link: () => `${location.origin}${location.pathname}#${S.code}` }; S.invited = !!S.code;
let lib = null; const load = () => lib || (lib = new Promise((ok, no) => { const s = document.createElement('script'); s.src = at('peerjs.min.js'); s.onload = () => W_.Peer ? ok(W_.Peer) : no(); s.onerror = () => { lib = null; no(new Error('peerjs')); }; document.head.append(s); }));
async function open() { try { await load(); return true; } catch { return false; } }
async function enter() {
  const Peer = await load(), uid = 'p' + pick(8), OPT = { debug: 0, ...(W_.__p2p || {}) }; if (!S.code) { S.code = pick(6); history.replaceState(null, '', '#' + S.code); }
  let peer = null, link = null, own = {}, got = null, sent = 0, dead = false, host = false, tries = 0, timer = 0; const say = s => { if (S.state !== s && !dead) { S.state = s; S.tell?.(s); } }, later = (f, ms) => { clearTimeout(timer); timer = setTimeout(() => { if (!dead) f(); }, ms); };
  const drop = () => { const p = peer; peer = null; link = null; got = null; try { p?.destroy(); } catch {} }, again = (ms = 400 + Math.random() * 700) => { drop(); later(claim, ms); };
  /* 番号を取りに行く。取れれば待つ側、もう取られていれば訪ねる側 */
  function claim() {
    drop(); host = true; if (S.state !== 'stuck' && S.state !== 'full') say('find'); const p = peer = new Peer(HEAD + S.code, OPT); p.on('open', () => { if (p === peer) { tries = 0; say('wait'); } });
    p.on('connection', c => { if (p !== peer) return; if (link && link.open && now() - (got?.at || 0) < 3000) { c.on('open', () => { try { c.send({ full: 1 }); } catch {} setTimeout(() => { try { c.close(); } catch {} }, 600); }); return; } meet(c); });
    p.on('disconnected', () => { if (p === peer && !p.destroyed) later(() => { try { p.reconnect(); } catch {} }, 1500); }); p.on('error', e => { if (p !== peer) return; if (e.type === 'unavailable-id') return visit(); if (link && link.open) return; if (/network|server|socket|ssl/.test(e.type)) { say('down'); again(Math.min(20000, 2500 * ++tries)); } });
  }
  function visit() {
    drop(); host = false; const p = peer = new Peer(OPT); p.on('open', () => { if (p !== peer) return; meet(p.connect(HEAD + S.code, { reliable: false, serialization: 'json' })); later(() => { if (link && link.open) return; if (++tries > 1) say('stuck'); again(1500); }, 14000); });
    p.on('disconnected', () => { if (p === peer && !p.destroyed && link?.open) later(() => { try { p.reconnect(); } catch {} }, 4000); }); p.on('error', e => { if (p !== peer || link?.open) return; if (e.type === 'peer-unavailable') return again(); if (/network|server|socket|ssl/.test(e.type)) { say('down'); again(Math.min(20000, 2500 * ++tries)); } });
  }
  function meet(c) {
    link = c; got = null; c.on('open', () => { if (c !== link) return; if (!host) clearTimeout(timer); tries = 0; say('on'); send(); }); c.on('data', d => { if (c !== link || !d || typeof d !== 'object') return; if (d.full) { say('full'); return again(4000); } if (d.bye) return lost(c); if (typeof d.u !== 'string' || !d.p || typeof d.p !== 'object' || got && d.u === got.u && d.n <= got.n) return; got = { u: d.u.slice(0, 16), n: +d.n || 0, p: d.p, at: now() }; });
    c.on('close', () => lost(c)); c.on('error', () => lost(c));
  }
  function lost(c) { if (c !== link) return; link = null; got = null; if (host && peer && !peer.destroyed) { say('wait'); if (peer.disconnected) try { peer.reconnect(); } catch {} } else again(); }
  function send() { if (!link || !link.open) return; const q = link.dataChannel; if (q && q.bufferedAmount > 60000) return; try { link.send({ u: uid, n: ++sent, p: own }); } catch {} }
  const bye = () => { try { if (link?.open) link.send({ bye: 1 }); } catch {} }; addEventListener('pagehide', bye); claim();
  return { up: () => !dead && S.state !== 'down', peers: () => [{ peer: uid, sameTab: true, presence: own }, ...(link && link.open && got ? [{ peer: got.u, sameTab: false, presence: got.p }] : [])], presence(q) { own = { ...own, ...q }; for (const k in own) if (own[k] === null) delete own[k]; send(); }, leave() { bye(); dead = true; clearTimeout(timer); removeEventListener('pagehide', bye); setTimeout(drop, 200); S.state = ''; } };
}
return S;
})();
