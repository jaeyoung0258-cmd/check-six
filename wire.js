'use strict';
/* ==================================================================
   人と人をつなぐ線。どのつなぎ方でも、同じ部屋にいる人の「今の状態」だけをやり取りする。最新の1つがそのまま全体なので、途中が抜けても困らない
   line  つなぎ方ごとの共通の形 { peers(): [{ peer, sameTab, presence }], presence(足す分), leave(), up() }
     hub   同じページの中(연습 상대と、道具での確かめ)
     P2P   링크で会う(p2p.js)
   desk  line に、相手の時計とのずれの見積もりを足した物。送る物すべてに自分の時計を付け、相手がそれをいつ受けたかを送り返してもらって、往復の時間から求める
   ================================================================== */
const WIRE = (() => {
const now = () => typeof window !== 'undefined' && window.__clock ? window.__clock() : performance.now(), r = v => Math.round(v * 10) / 10;

/* ---------- 机。1つの部屋に座った状態 ---------- */
function desk(line) {
  const C = {}, D = { line, id: '', list: [], put, hear, off: id => C[id]?.off || 0, rtt: id => C[id]?.rtt ?? 0, sure: id => (C[id]?.s.length || 0) >= 3, quiet: id => now() - (C[id]?.got || 0), bye: id => line.bye?.(id) ?? true, up: () => line.up(), leave: () => line.leave() };      // bye: 自分で出て行った人か(false なら、線が切れただけかもしれない)
  /* 届いている状態を読み直す。毎フレーム呼んでよい */
  function hear() {
    const L = line.peers(), t = now(); D.list = []; for (const p of L) {
      if (p.sameTab) { D.id = p.peer; continue; } if (p.kind === 'agent') continue; const P = p.presence || {}, q = P.q, c = C[p.peer] || (C[p.peer] = { s: [], sent: -1, got: t, off: 0, rtt: 0 }); D.list.push({ id: p.peer, p: P });
      if (Array.isArray(q) && q[0] !== c.sent) { c.sent = q[0]; c.got = t; const e = q[1] && q[1][D.id]; if (Array.isArray(e)) { const rtt = t - e[0] - e[1]; if (rtt >= 0 && rtt < 4000) { c.s.push([rtt, q[0] + rtt / 2 - t]); if (c.s.length > 48) c.s.shift(); const B = [...c.s].sort((a, b) => a[0] - b[0]).slice(0, 6); c.rtt = B[0][0]; c.off = B.reduce((s, b) => s + b[1], 0) / B.length; } } }
    }
    for (const k in C) if (!L.some(p => p.peer === k)) delete C[k]; return D.list;
  }
  function put(patch) { const t = now(), E = {}; for (const k in C) if (C[k].sent >= 0) E[k] = [C[k].sent, r(t - C[k].got)]; try { const p = line.presence({ ...patch, q: [r(t), E] }); p?.catch?.(() => {}); } catch {} }
  return D;
}

/* ---------- 同じページの中の部屋 ---------- */
/* delay: 届くまでの ms */
function hub(delay = 45) {
  const L = []; let no = 0; return { join() {
    const me = { peer: 'h' + ++no, own: {}, past: [[-1e9, {}]], gone: false }; L.push(me);
    return { up: () => true, leave() { me.gone = true; const i = L.indexOf(me); if (i >= 0) L.splice(i, 1); }, presence(q) { me.own = { ...me.own, ...q }; for (const k in me.own) if (me.own[k] === null) delete me.own[k]; me.past.push([now(), me.own]); if (me.past.length > 80) me.past.splice(0, 40); },
      peers: () => L.map(o => { let P = o.own; if (o !== me) { const t = now() - delay; P = {}; for (let i = o.past.length - 1; i >= 0; i--) if (o.past[i][0] <= t) { P = o.past[i][1]; break; } } return { peer: o.peer, sameTab: o === me, presence: P }; }) };
  } };
}

/* ---------- このページを開いている人どうし ---------- */
let room = null, asked = null;
/* つなげる時は true。ログインしていない時や、つなげない見方の時は false */
function open() {
  if (P2P.on) return P2P.open(); if (asked) return asked; const wait = new Promise(ok => setTimeout(() => ok(null), 15000)), get = async () => { try { return null; } catch { return null; } };
  return asked = Promise.race([get(), wait]).then(q => { room = q; if (!q) asked = null; return !!q; });
}
/* 名前の付いた部屋に入る。使えない時は、全員がいる部屋をそのまま使う */
async function enter(name) {
  if (P2P.on) return P2P.enter();
  let q = null; try { q = await room.join(name); } catch (e) { if (e && /revoked|not_granted|capability/.test(e.code || '')) throw e; } const R = q || room; let dead = false; const stop = R.onPeers(() => {}, () => { dead = true; });
  return { up: () => !dead && room.connected() !== false, peers: () => R.peers(), presence: p => R.presence(p), leave() { try { stop(); } catch {} if (q) q.leave().catch(() => {}); else R.presence({ a: null, f: null, M: null, o: null, r: null, l: null, q: null }).catch(() => {}); } };
}
return { now, desk, hub, open, enter, get room() { return room; } };
})();
