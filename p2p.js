'use strict';
/* ==================================================================
   リンクで会う部屋。wire.js の line と同じ形を返す。2人から8人まで
   URL の # の後ろの6文字が部屋の番号。同じ番号を持つ人を、2つの道で同時に探し、先に通じた方で始める
     直接  PeerJS の仲介サーバーが引き合わせ、その後は端末どうしが直接やり取りする(WebRTC)。速い。だれもが、ほかの全員と1本ずつつながる
           部屋の番号がそのまま名前になった戸(DOOR)を、だれか1人が持つ。来た人はまず戸を取ってみて、もう取られていれば叩く。開けた人が、ほかにだれがいるかを教える。持っている人が抜けたら、いちばん先に座った人が取り直すので、同じリンクでまた入れる
     中継  公開の伝言板を通す(relay.js)。携帯の回線どうしなど、直接つなげない相手が1人でもいる間だけ、全員へ1度に流す。何人いても、1人が送る数は同じ。直接の道が通れば黙り、切れればまた引き受ける
   送る物
     { u 自分, n 通し番号, p 状態のすべて, k { 知っている人: 2 いま直接聞こえる  1 いま聞こえる  0 知っているだけ }, d 戸を持っている }   変わった時と WHOLE ごと。k に自分が載っていなければ、まだ迎えられていない
     { u, n, f, F, c }   その間は、飛んでいる姿(LIVE)と、その時刻だけ
     { u, bye } 抜ける   { full } 席が無い
   P2P.state: find 探している / wait 待っている / on つながった(via: 全員と直接なら direct、1人でも中継なら relay) / full 席が無い / down どちらの道も使えない / stuck 相手はいるのにつながらない
   P2P.at: いまの state になった時刻  invited: リンクで来た人(自分で作った部屋を開き直した時は false)  again(): 初めからつなぎ直す  heir(): 入った部屋を、自分の部屋として受け継ぐ(先の人が抜けた時)
   line.bye(番号) 黙って途切れたのではなく、自分で出て行った人か
   line.room(何人まで, 自分がいちばん先に座った人か)  決めるまでは2人。席が無い時に断るのは、先に座った人と、戸を開けた人
   ================================================================== */
const P2P = (() => {
/* 相手から見える自分の番地を調べる所と、直接つなげない時に間に立つ所(TURN)。PeerJS に付いてくる TURN は、もう無い(2026-12-29)。借りた物があれば TURN に { urls, username, credential } を足す */
const STUN = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }], TURN = [];
const W_ = typeof window === 'undefined' ? null : window, on = !!W_ && /^https?:$/.test(location.protocol), HEAD = 'check-six-1-', ABC = '23456789abcdefghjkmnpqrstuvwxyz', MINE = 'dogfight-room', KEEP = 7000, WHOLE = 250, TRY = 14000, LIVE = ['f', 'F'], HOW = { reliable: false, serialization: 'json' }, NAME = /^\w{1,16}$/, now = () => performance.now(), codeIn = h => (/^#([2-9a-hjkmnp-z]{6})$/.exec(h) || [])[1] || '';
const pick = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), v => ABC[v % ABC.length]).join(''), made = () => { try { return sessionStorage.getItem(MINE) || ''; } catch { return ''; } };
const S = { on, state: '', via: '', at: 0, code: on ? codeIn(location.hash) : '', invited: false, tell: null, again: () => {}, open, enter, link: () => `${location.origin}${location.pathname}#${S.code}`, heir() { S.invited = false; try { sessionStorage.setItem(MINE, S.code); } catch {} } }; S.invited = !!S.code && S.code !== made();
if (on) addEventListener('hashchange', () => { const c = codeIn(location.hash); if (c && c !== S.code || /^#(save|log)=/.test(location.hash)) location.reload(); });      // もう開いている頁に、別のリンクを開いた時
let lib = null; const load = () => lib || (lib = new Promise((ok, no) => { const s = document.createElement('script'), bad = () => { lib = null; no(new Error('peerjs')); }; s.src = at('peerjs.min.js'); s.onload = () => W_.Peer ? ok(W_.Peer) : bad(); s.onerror = bad; document.head.append(s); }));
/* 使えるか。中継があれば、PeerJS のファイルは待たない */
async function open() { if (RELAY.on) { load().catch(() => {}); return true; } try { await load(); return true; } catch { return false; } }
const mine = new Set();      // この頁で使った自分の番号。出てすぐ入り直した時に、片付く前の自分を相手だと思わないように
async function enter() {
  if (!S.code) { S.code = pick(6); S.invited = false; try { sessionStorage.setItem(MINE, S.code); } catch {} } history.replaceState(null, '', '#' + S.code);
  const uid = 'p' + pick(8), DOOR = HEAD + S.code, M = new Map(), gone = new Map(), links = new Set(), old = []; mine.add(uid); const OPT = { debug: 0, token: pick(16), config: { iceServers: [...STUN, ...TURN] }, ...(W_.__p2p || {}) };      // token: 同じ番号を取り直した時に、サーバーが前の自分だと分かるように  old: 戸を取られた後も、そこを通った線のために残しておく物
  let Peer = null, me = null, gate = null, knock = null, own = {}, sent = 0, ver = 0, told = -1, whole = -1e9, hi = -1e9, poked = -1e9, dead = false, full = 0, met = 0, tried = 0, t0 = now(), cap = 2, lead = true, taken = -1e9, dueMe = 0, dueGate = 0, badMe = 0, badGate = 0;      // ver: 全部を送り直すたびに上がる番号  taken: 戸を取ろうとして、もう取られていた時刻
  /* ---------- 相手ごとの記録 ---------- */
  /* n 届いた番号  p 状態  ok こちらを迎えているか  at 届いた時刻  near そのうち直接の線で  deaf 「直接は聞こえていない」と言ってきた時刻  hi 声を聞いた時刻  said いるとほかの人から聞いた時刻  dial つなぎかけの線  next 次につなぐ時刻 */
  const line = q => { for (const c of links) if (c.u_ === q.u && c.open) return c; return null; }, here = q => !!q.p && q.ok && now() - q.at < KEEP, quick = q => here(q) && now() - q.near < 1000 && !!line(q), alive = q => { if (here(q) || now() - Math.max(q.hi, q.said) < KEEP) return true; for (const c of links) if (c.u_ === q.u && !c.open) return true; return false; }, mates = () => [...M.values()].filter(here), left = u => now() - (gone.get(u) ?? -1e9) < 3000;
  function know(u) { let q = M.get(u); if (q) return q; let n = 1; for (const p of M.values()) if (alive(p)) n++; if (n >= cap) return null; M.set(u, q = { u, n: 0, p: null, ok: false, at: -1e9, near: -1e9, deaf: -1e9, hi: -1e9, said: -1e9, dial: null, tries: 0, next: now() + 1500 }); ver++; return q; }
  function forget(u) { M.delete(u); for (const c of [...links]) if (c.u_ === u) shut(c); ver++; }
  /* 席が空くのを待つ間は4秒ごとに確かめ直す。返事が来るまでは full のまま見せる(表示がちらつかない) */
  function look() {
    if (dead) return; const t = now(); if (met && !links.size && t - tried > 20000) met = 0; const H = mates(), up = !!(me?.open || gate?.open), s = H.length ? 'on' : t < full + (S.state === 'full' ? 5000 : 0) ? 'full' : !up && !R.up() ? t - t0 < 8000 ? 'find' : 'down' : met && t - met > 9000 && !R.up() ? 'stuck' : 'wait', via = s !== 'on' ? '' : H.every(quick) ? 'direct' : 'relay'; if (S.state === s && S.via === via) return; if (S.state !== s) S.at = t; S.state = s; S.via = via; S.tell?.(s);
  }
  /* 席が無いと言われた。だれかと席に着いている間は、取り合わない */
  function turned() { if (mates().length) return; full = now() + 4000; for (const u of [...M.keys()]) forget(u); for (const c of [...links]) shut(c); dueGate = full; look(); }
  function refuse(u, c) { if (!c) return R.to(u, { u: uid, full: 1 }); const no = () => { try { c.send({ full: 1 }); } catch {} setTimeout(() => { try { c.close(); } catch {} }, 600); }; c.open ? no() : c.on('open', no); }
  /* 相手の便りが届いた。どちらの道でも同じ物。c は、直接の線で届いた時の線 */
  function take(d, c) {
    const u = c?.u_ || String(d.u), t = now(); if (!NAME.test(u) || mine.has(u)) return; if (d.bye) { if (M.get(u)?.d) dueGate = Math.max(dueGate, t + 700); gone.set(u, t); forget(u); return look(); } if (left(u) || t < full) return;      // left: もう1つの道に残っていた、出て行く前の便り
    const q = know(u), k = d.k && typeof d.k === 'object' ? d.k : null; if (!q) { if (lead || c?.door) refuse(u, c); return; } q.hi = t; if (c) q.near = t; else if (k ? k[uid] !== 2 : d.p && !d.q) q.deaf = t;      // d.q と、k の無い便りは、前の版の人の物
    const n = +d.n || 0; if (n <= q.n) return; if (d.p && typeof d.p === 'object') { q.p = d.p; const ok = !k || Object.hasOwn(k, uid); if (ok !== q.ok) { q.ok = ok; ver++; } q.d = !!d.d; } else if (q.p) { q.p = { ...q.p, q: [+d.c || 0] }; for (const f of LIVE) q.p[f] = d[f]; } else return; q.n = n; q.at = t;
    if (q.ok) { full = met = 0; if (k) for (const v of Object.keys(k).slice(0, 12)) if (k[v] && NAME.test(v) && !mine.has(v) && !left(v)) { const z = know(v); if (z) z.said = t; } } look();
  }
  /* ---------- 中継 ---------- */
  const R = RELAY.on ? RELAY.enter(S.code, uid, d => {
    if (d.full) return turned(); if (!d.hi) return take(d); const u = d.u, t = now(); if (mine.has(u) || t < full || left(u)) return; const q = know(u); if (q) q.hi = t; else if (lead) refuse(u);
  }) : { up: () => false, all() {}, to() {}, feed() {}, poke() {}, kick() {}, leave() {}, info: () => [] };
  /* ---------- 送る ---------- */
  const names = () => { const k = {}, t = now(); for (const q of M.values()) if (alive(q)) k[q.u] = line(q) && t - q.near < 1000 ? 2 : here(q) && t - q.at < 2500 ? 1 : 0; return k; }, pack = big => big ? { u: uid, n: sent, p: own, k: names(), d: gate?.held ? 1 : 0 } : { u: uid, n: sent, f: own.f, F: own.F, c: own.q?.[0] };
  function send(big) {
    if (dead) return; sent++; const t = now(), L = [...links].filter(c => c.open); if (!L.length) return; if (big || ver !== told || t - whole > WHOLE) { big = true; whole = t; told = ver; } const d = pack(big); for (const c of L) { const q = c.dataChannel; if (q && q.bufferedAmount > 60000) continue; try { c.send(d); } catch {} }
  }
  const bye = () => { for (const c of links) if (c.open) try { c.send({ u: uid, bye: 1 }); } catch {} R.all({ bye: 1 }); };
  const beat = setInterval(() => {
    if (dead) return; const t = now(); for (const q of [...M.values()]) if (!alive(q)) forget(q.u); const H = mates(), Q = [...M.values()]; if (t - hi > (H.length ? 4000 : 1200) && t > full && R.up()) { hi = t; R.all({ hi: 1 }); }
    if (Q.some(q => !quick(q) || t - q.deaf < 1500)) R.feed('all', sent, ver, pack); if (ver !== told && Q.length) send(true); if (t - poked > 5000 && H.some(q => t - q.at > 2500)) { poked = t; R.poke(); } if (Peer) { if (!me && t > dueMe) born(); dial(t); door(t); } look();
  }, 40);
  /* ---------- 直接 ---------- */
  const end = p => { try { p?.destroy(); } catch {} }, rest = n => Math.min(mates().length && n > 3 ? 60000 : 20000, 2500 * n), serverBad = e => /network|server|socket|ssl/.test(e.type);      // rest: 中継で遊べている間は、直接の道を試し直すのは1分に1度でよい
  /* 切れた線をつなぎ直す。同じ名前を、同じ token で取り直す */
  const mend = (p, n = 0) => setTimeout(() => { if (dead || p.destroyed || !p.disconnected) return; try { p.reconnect(); } catch {} }, Math.min(15000, 1500 * (1 + n)));
  /* 自分の番号。ほかの人は、ここへつないでくる */
  function born() {
    const p = me = new Peer(`${DOOR}-${uid}`, OPT); let n = 0; p.on('open', () => { badMe = n = 0; p.held = 1; look(); }); p.on('connection', c => visit(c)); p.on('disconnected', () => { if (p === me) mend(p, n++); });
    p.on('error', e => { if (p !== me) return; if (e.type === 'peer-unavailable') { const id = /(\S+)$/.exec(e.message)?.[1] || ''; if (id === DOOR) { met = 0; taken = -1e9; shut(knock); dueGate = now() + 100 + Math.random() * 500; } else { const q = M.get(id.slice(DOOR.length + 1)); if (q) shut(q.dial); } } else if (serverBad(e) && !p.held) { me = null; end(p); dueMe = now() + rest(++badMe); } });
  }
  /* 戸。持つ人がいなければ取り、いれば叩く。仲間がいる間は、先に座った人だけが気に掛ける */
  function door(t) {
    if (gate || knock || t < dueGate || t < full) return; const H = mates(); if (H.length && (!lead || H.some(q => q.d))) return;
    if (t - taken < 2500) { if (!me?.open) return; const c = knock = me.connect(DOOR, HOW); if (!c) return; join(c, '', false, H.length ? 7000 : TRY); return; }
    const p = gate = new Peer(DOOR, OPT); let n = 0; p.on('open', () => { if (p !== gate) return; badGate = n = 0; p.held = 1; ver++; look(); }); p.on('connection', c => visit(c, true)); p.on('disconnected', () => { if (p === gate) mend(p, n++); });
    p.on('error', e => { if (p !== gate) return; if (e.type === 'unavailable-id') { gate = null; taken = now(); p.held ? old.push(p) : end(p); ver++; } else if (serverBad(e) && !p.held) { gate = null; end(p); dueGate = now() + rest(++badGate); } });
  }
  /* 訪ねて来た線。前の版の人は、番号の後ろに3文字多い */
  function visit(c, door) { const u = c.peer.startsWith(DOOR + '-') ? c.peer.slice(DOOR.length + 1, DOOR.length + 10) : ''; if (dead || !NAME.test(u) || mine.has(u)) return c.close(); const q = know(u); if (!q) return refuse(u, c); q.hi = now(); join(c, u, door); }
  /* 知っている人どうしは、番号の大きい方からつなぐ。開いているのに6秒も黙っている線は、切れた物としてつなぎ直す */
  function dial(t) {
    if (!me?.open) return; for (const q of M.values()) { const c = line(q); if (c && here(q) && t - Math.max(q.near, c.at_) > 6000) shut(c); if (c || uid < q.u || q.dial || t < q.next) continue; const a = q.dial = me.connect(`${DOOR}-${q.u}`, HOW); if (!a) return; q.tries++; join(a, q.u); }
  }
  function join(c, u, door, wait = TRY) {      // wait: これだけ待っても通じなければあきらめる
    c.u_ = u; c.door = door; links.add(c); if (!mates().length) met = met || now(); tried = now(); setTimeout(() => { if (c.open || !links.has(c)) return; if (c === knock) dueGate = now() + rest(++badGate); shut(c); }, wait);
    c.on('open', () => { if (dead || !links.has(c)) return; met = 0; c.at_ = now(); const q = M.get(c.u_); if (q) { q.tries = 0; if (q.dial === c) q.dial = null; } if (c === knock) { badGate = 0; taken = -1e9; } send(true); });
    c.on('data', d => { if (dead || !links.has(c) || !d || typeof d !== 'object') return; if (d.full) { shut(c); return turned(); } if (!c.u_ && typeof d.u === 'string' && NAME.test(d.u)) { c.u_ = d.u; if (c === knock) knock = null; } if (c.u_) take(d, c); }); c.on('close', () => shut(c)); c.on('error', () => shut(c));
  }
  function shut(c) { if (!c || !links.delete(c)) return; const t = now(), q = M.get(c.u_); if (q) { if (q.dial === c) q.dial = null; q.next = t + 300 + rest(q.tries); } if (c === knock) { knock = null; dueGate = Math.max(dueGate, t + 400 + Math.random() * 700); } tried = t; try { c.close(); } catch {} look(); }
  /* リンクを送りに別のアプリへ行くと、その間に線が切れていることがある。戻ったら、すぐつなぎ直す。1人でも直接聞こえていれば、聞こえない人の線だけを替える */
  const drop = () => { for (const p of [me, gate, ...old.splice(0)]) end(p); me = gate = knock = null; links.clear(); for (const q of M.values()) { q.dial = null; q.tries = q.next = 0; } taken = -1e9; dueMe = dueGate = badMe = badGate = 0; };
  const back = () => { if (document.hidden || dead) return; R.kick(); hi = -1e9; setTimeout(() => { const H = mates(); if (dead || H.length && H.every(quick)) return; if (!H.some(quick)) return drop(); for (const q of H) if (!quick(q)) { q.tries = 0; const c = line(q); if (c) shut(c); q.next = 0; } }, 400); };
  const get = () => load().then(P => { Peer = P; }, () => { if (!dead) setTimeout(get, 5000); });
  S.again = () => { if (dead) return; full = met = 0; t0 = now(); hi = -1e9; S.state = ''; S.via = ''; R.kick(); Peer ? drop() : get(); look(); };
  addEventListener('pagehide', bye); document.addEventListener('visibilitychange', back); addEventListener('online', back); get(); look();
  return { up: () => !dead && S.state !== 'down', bye: u => gone.has(u), via: () => S.via, info: () => ({ state: S.state, via: S.via, direct: mates().length > 0 && mates().every(q => !!line(q)), up: !!(me?.open || gate?.open), door: !!gate?.held, mates: [...M.values()].map(q => ({ u: q.u, here: here(q), quick: quick(q) })), relay: R.info() }), room(n, first) { cap = n; lead = !!first; }, peers: () => [{ peer: uid, sameTab: true, presence: own }, ...mates().map(q => ({ peer: q.u, sameTab: false, presence: q.p }))],
    presence(q) { own = { ...own, ...q }; for (const k in q) if (q[k] === null || k !== 'q' && !LIVE.includes(k)) { ver++; break; } for (const k in own) if (own[k] === null) delete own[k]; send(); },
    leave() { bye(); dead = true; clearInterval(beat); removeEventListener('pagehide', bye); document.removeEventListener('visibilitychange', back); removeEventListener('online', back); setTimeout(() => { drop(); R.leave(); }, 250); S.state = S.via = ''; S.again = () => {}; try { if (codeIn(location.hash) === S.code) history.replaceState(null, '', location.pathname + location.search); } catch {} } };
}
return S;
})();
