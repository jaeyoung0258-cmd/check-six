'use strict';
/* ==================================================================
   リンクで会う部屋。wire.js の line と同じ形を返す
   URL の # の後ろの6文字が部屋の番号。同じ番号を持つ2人を、2つの道で同時に探し、先に通じた方で始める
     直接  PeerJS の仲介サーバーが引き合わせ、その後は端末どうしが直接やり取りする(WebRTC)。速い
           先に来た人(host)が番号を自分の呼び名として取り、後の人はそこへつなぐ。先の人が抜けたら、残った人が番号を取り直して待つので、同じリンクでまた会える
     中継  公開の伝言板を通す(relay.js)。携帯の回線どうしなど、直接つなげない時の道。直接の道が通れば黙り、切れればまた引き受ける
   P2P.state: find 探している / wait 待っている / on つながった(via: direct か relay) / full もう2人いる / down どちらの道も使えない / stuck 相手はいるのにつながらない
   P2P.at: いまの state になった時刻  invited: リンクで来た人(自分で作った部屋を開き直した時は false)  again(): 初めからつなぎ直す  heir(): 入った部屋を、自分の部屋として受け継ぐ(先の人が抜けた時)
   ================================================================== */
const P2P = (() => {
/* 相手から見える自分の番地を調べる所と、直接つなげない時に間に立つ所(TURN)。PeerJS に付いてくる TURN は、もう無い(2026-12-29)。借りた物があれば TURN に { urls, username, credential } を足す */
const STUN = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }], TURN = [];
const W_ = typeof window === 'undefined' ? null : window, on = !!W_ && /^https?:$/.test(location.protocol), HEAD = 'check-six-1-', ABC = '23456789abcdefghjkmnpqrstuvwxyz', MINE = 'dogfight-room', KEEP = 7000, now = () => performance.now(), codeIn = h => (/^#([2-9a-hjkmnp-z]{6})$/.exec(h) || [])[1] || '';
const pick = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), v => ABC[v % ABC.length]).join(''), made = () => { try { return sessionStorage.getItem(MINE) || ''; } catch { return ''; } };
const S = { on, state: '', via: '', at: 0, code: on ? codeIn(location.hash) : '', invited: false, tell: null, again: () => {}, open, enter, link: () => `${location.origin}${location.pathname}#${S.code}`, heir() { S.invited = false; try { sessionStorage.setItem(MINE, S.code); } catch {} } }; S.invited = !!S.code && S.code !== made();
if (on) addEventListener('hashchange', () => { const c = codeIn(location.hash); if (c && c !== S.code || /^#(save|log)=/.test(location.hash)) location.reload(); });      // もう開いている頁に、別のリンクを開いた時
let lib = null; const load = () => lib || (lib = new Promise((ok, no) => { const s = document.createElement('script'), bad = () => { lib = null; no(new Error('peerjs')); }; s.src = at('peerjs.min.js'); s.onload = () => W_.Peer ? ok(W_.Peer) : bad(); s.onerror = bad; document.head.append(s); }));
/* 使えるか。中継があれば、PeerJS のファイルは待たない */
async function open() { if (RELAY.on) { load().catch(() => {}); return true; } try { await load(); return true; } catch { return false; } }
const mine = new Set();      // この頁で使った自分の番号。出てすぐ入り直した時に、片付く前の自分を相手だと思わないように
async function enter() {
  if (!S.code) { S.code = pick(6); S.invited = false; try { sessionStorage.setItem(MINE, S.code); } catch {} } history.replaceState(null, '', '#' + S.code);
  const uid = 'p' + pick(8); mine.add(uid); const OPT = { debug: 0, token: pick(16), config: { iceServers: [...STUN, ...TURN] }, ...(W_.__p2p || {}) };      // token: 同じ番号を取り直した時に、サーバーが前の自分だと分かるように
  let Peer = null, peer = null, link = null, own = {}, got = null, mate = '', sent = 0, hi = -1e9, deaf = -1e9, poked = -1e9, left = { u: '', at: -1e9 }, dead = false, host = false, up = false, tries = 0, timer = 0, full = 0, met = 0, t0 = now();
  const direct = () => !!(link && link.open), here = () => !!got && now() - got.at < KEEP, quick = () => direct() && !!got && now() - got.near < 1000, later = (f, ms) => { clearTimeout(timer); timer = setTimeout(() => { if (!dead) f(); }, ms); };
  /* 席が空くのを待つ間は4秒ごとに確かめ直す。返事が来るまでは full のまま見せる(表示がちらつかない) */
  function look() {
    if (dead) return; const s = here() ? 'on' : now() < full + (S.state === 'full' ? 5000 : 0) ? 'full' : !up && !R.up() ? now() - t0 < 8000 ? 'find' : 'down' : met && now() - met > 9000 && !R.up() ? 'stuck' : 'wait', via = s !== 'on' ? '' : quick() ? 'direct' : 'relay'; if (S.state === s && S.via === via) return; if (S.state !== s) S.at = now(); S.state = s; S.via = via; S.tell?.(s);
  }
  /* 相手の状態が届いた。どちらの道でも同じ物。席にほかの人がいれば false */
  function take(d, near) {
    const u = String(d.u).slice(0, 16); if (mine.has(u)) return true; if (d.bye) { left = { u, at: now() }; if (got?.u === u || mate === u) { got = null; mate = ''; look(); } return true; } if (left.u === u && now() - left.at < 3000) return true;      // もう1つの道に残っていた、出て行く前の便り
    if (!d.p || typeof d.p !== 'object') return true; if (here() && got.u !== u) return false; if (!near && !d.q) deaf = now();
    const n = +d.n || 0, was = got?.u === u ? got : null; if (was && n <= was.n) { if (near) was.near = now(); return true; } got = { u, n, p: d.p, at: now(), near: near ? now() : was?.near || -1e9 }; mate = u; full = met = 0; look(); return true;
  }
  /* ---------- 中継 ---------- */
  const R = RELAY.on ? RELAY.enter(S.code, uid, d => {
    const u = String(d.u).slice(0, 16); if (d.full) { if (!here()) { full = now() + 4000; mate = ''; look(); } return; } if (!d.hi) { if (!take(d)) R.to(u, { u: uid, full: 1 }); return; }
    if (here() && got.u !== u) return R.to(u, { u: uid, full: 1 }); if (now() < full) return; mate = u;
  }) : { up: () => false, all() {}, to() {}, feed() {}, poke() {}, kick() {}, leave() {}, info: () => [] };
  const beat = setInterval(() => {
    const t = now(); if (dead) return; if (t - hi > (here() ? 4000 : 1200) && t > full && R.up()) { hi = t; R.all({ hi: 1 }); }
    if (mate && (!quick() || t - deaf < 1500)) R.feed(mate, sent, { u: uid, n: sent, p: own, q: quick() ? 1 : 0 }); if (here() && t - got.at > 2500 && t - poked > 5000) { poked = t; R.poke(); } look();      // q: こちらには直接の道で聞こえている。聞こえていない相手には、こちらも中継で送る(deaf)
  }, 40);
  /* ---------- 直接 ---------- */
  const drop = () => { const p = peer; peer = null; link = null; up = false; try { p?.destroy(); } catch {} }, again = (ms = 400 + Math.random() * 700) => { drop(); later(claim, ms); }, rest = () => Math.min(here() && tries > 3 ? 60000 : 20000, 2500 * ++tries);      // rest: 中継で遊べている間は、直接の道を試し直すのは1分に1度でよい
  const serverBad = e => /network|server|socket|ssl/.test(e.type);
  /* 番号を取りに行く。取れれば待つ側、もう取られていれば訪ねる側 */
  function claim() {
    drop(); if (!Peer) return; host = true; const p = peer = new Peer(HEAD + S.code, OPT); p.on('open', () => { if (p === peer) { up = true; tries = 0; look(); } });
    p.on('connection', c => { if (p !== peer || dead) return; if (direct() && quick()) { c.on('open', () => { try { c.send({ full: 1 }); } catch {} setTimeout(() => { try { c.close(); } catch {} }, 600); }); return; } meet(c); });
    p.on('disconnected', () => { if (p !== peer || p.destroyed) return; up = false; later(() => { try { p.reconnect(); } catch {} }, 1500); }); p.on('error', e => { if (p !== peer) return; if (e.type === 'unavailable-id') return visit(); if (direct()) return; if (serverBad(e)) again(rest()); });
  }
  function visit() {
    drop(); host = false; const p = peer = new Peer(`${HEAD}${S.code}-${uid}${pick(3)}`, OPT); p.on('open', () => { if (p !== peer) return; up = true; meet(p.connect(HEAD + S.code, { reliable: false, serialization: 'json' })); later(() => { if (!direct()) again(rest()); }, 14000); });
    p.on('disconnected', () => { if (p !== peer || p.destroyed) return; up = false; if (direct()) later(() => { try { p.reconnect(); } catch {} }, 4000); }); p.on('error', e => { if (p !== peer || direct()) return; if (e.type === 'peer-unavailable') { met = 0; return again(); } if (serverBad(e)) again(rest()); });
  }
  function meet(c) {
    link = c; met = met || now(); c.on('open', () => { if (c !== link) return; if (!host) clearTimeout(timer); tries = 0; met = 0; send(); }); c.on('data', d => { if (c !== link || !d || typeof d !== 'object') return; if (d.full) { if (!here()) full = now() + 4000; look(); return again(4000); } if (typeof d.u === 'string' || d.bye) take({ u: got?.u, ...d }, true); });
    c.on('close', () => lost(c)); c.on('error', () => lost(c));
  }
  function lost(c) { if (c !== link) return; link = null; look(); if (host && peer && !peer.destroyed) { if (peer.disconnected) try { peer.reconnect(); } catch {} } else again(); }
  /* ---------- 送る ---------- */
  function send() { sent++; if (dead || !direct()) return; const q = link.dataChannel; if (q && q.bufferedAmount > 60000) return; try { link.send({ u: uid, n: sent, p: own }); } catch {} }
  const bye = () => { try { if (direct()) link.send({ u: uid, bye: 1 }); } catch {} if (mate) R.to(mate, { u: uid, bye: 1 }); };
  /* リンクを送りに別のアプリへ行くと、その間に線が切れていることがある。戻ったら、すぐつなぎ直す */
  const back = () => { if (document.hidden || dead) return; R.kick(); if (!quick()) { tries = 0; hi = -1e9; later(() => { if (!direct() || !quick()) claim(); }, 300); } };
  const get = () => load().then(P => { Peer = P; if (!dead) claim(); }, () => { if (!dead) later(get, 5000); });
  S.again = () => { if (dead) return; tries = full = met = 0; t0 = now(); hi = -1e9; S.state = ''; S.via = ''; R.kick(); Peer ? claim() : get(); look(); };
  addEventListener('pagehide', bye); document.addEventListener('visibilitychange', back); addEventListener('online', back); get(); look();
  return { up: () => !dead && S.state !== 'down', via: () => S.via, info: () => ({ state: S.state, via: S.via, direct: direct(), up, relay: R.info() }), peers: () => [{ peer: uid, sameTab: true, presence: own }, ...(here() ? [{ peer: got.u, sameTab: false, presence: got.p }] : [])], presence(q) { own = { ...own, ...q }; for (const k in own) if (own[k] === null) delete own[k]; send(); }, leave() { bye(); dead = true; clearInterval(beat); clearTimeout(timer); removeEventListener('pagehide', bye); document.removeEventListener('visibilitychange', back); removeEventListener('online', back); setTimeout(() => { drop(); R.leave(); }, 250); S.state = S.via = ''; S.again = () => {}; try { if (codeIn(location.hash) === S.code) history.replaceState(null, '', location.pathname + location.search); } catch {} } };
}
return S;
})();
