'use strict';
/* ==================================================================
   온라인 방の一覧をやり取りする所。画面は rooms.js、部屋の中は meet.js と p2p.js
   自前のサーバーも名簿も無い。中継(relay.js)と同じ公開の伝言板に、みんなが知っている部屋を1つ置き、そこで声を掛け合う
     見る人    入った時と、ASK ごとに「どこにありますか」(ask)と全員へ聞く。GONE のあいだ返事の無い部屋は、消えた物として外す
     開いた人  来たばかりの人(f)には、すぐその人へ札(ad)を返す。見続けている人の分は、EACH に1度、全員へ1枚だけ。見る人が増えても、送る数は増えない。様子が変われば、聞かれなくても全員へ送る。だれも見ていなければ、何も流れない
   札 = { c 部屋の番号, m 맞대결の種類(versus.js の MODES、함께 출격 は -1), e 時代, p 맵, a 1つの隊の人数, k いる人の数(1대1 は 2、편대전 は a の倍、동반 출격 は TABLE.CREW まで), s 0 待っている / 1 選んでいる / 2 戦っている, n 開いた人の名前, g 1대1 の相手の名前, w [勝ち数, 勝ち数] }
   だれでも読める場所なので、画面に出す物のほかは載せない。届いた札は、よその人が書いた物として、形を確かめてから使う(read)
   LOBBY.watch(f)  見始める。一覧か state が変わるたびに f()。返り値を呼ぶと、見るのをやめる
   LOBBY.post(札)   自分の部屋を載せる。null なら下ろす。同じ物なら何もしないので、何度呼んでもよい
   LOBBY.list()     いま見えている部屋。入れる部屋が先
   LOBBY.free(札)   いま入れるか。1대1 は、相手を待っている間だけ。편대전 と 동반 출격 は、戦っている途中でも、人の席が空いていれば入れる。동반 출격 で、ほかの人が抜けてひとりで飛んでいる間(k が 1)は入れない
   LOBBY.warm()     もうすぐ見そうな時に、線だけ先につないでおく。見なければ15秒で切れる
   LOBBY.state      '' 使っていない / find つないでいる / on / down つながらない
   版(TABLE.V)ごとに場所を分けてあるので、いっしょに遊べない版の部屋は見えない。試験は window.__p2p.hall で別の場所を使い、本物の一覧に紛れ込まない
   ================================================================== */
const LOBBY = (() => {
const ASK = 5000, EACH = 3500, GONE = 11500, LATE = 9000, REST = 15000, MAX = 60, now = () => performance.now(), int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
const S = { on: RELAY.on, state: '', watch, post, list, free, room: q => room(q), again, warm: () => { enter(); idle = 0; } }, rooms = new Map(), eyes = new Set(), pend = new Set(), heeded = new Map();
let uid = '', R = null, mine = null, said = '', t0 = 0, ups = 0, first = 0, asked = 0, count = 0, sent = -1e9, idle = 0, beat = 0, telling = 0, replying = 0, calling = 0;

/* ---------- 届いた物 ---------- */
const room = q => q.m < 0 ? TABLE.CREW : 2 * q.a;
function read(q) {
  if (!q || typeof q !== 'object' || typeof q.c !== 'string' || !/^[2-9a-hjkmnp-z]{6}$/.test(q.c) || !int(q.m, -1, DUEL.MODES.length - 1) || !int(q.e, 0, (q.m < 0 ? ERAS : TABLE.HALLS).length - 1) || !int(q.p, 0, MAPS.length - 1) || !int(q.a, 1, q.m < 0 ? 1 : TABLE.SIDE) || !int(q.k, 1, room(q)) || !int(q.s, 0, 2)) return null;
  return { c: q.c, m: q.m, e: q.e, p: q.p, a: q.a, k: q.k, s: q.s, n: SIGN.show(q.n, $t('table_1')), g: q.g ? SIGN.show(q.g, $t('table_1')) : '', w: Array.isArray(q.w) && q.w.length === 2 && q.w.every(v => int(v, 0, 99)) ? [q.w[0], q.w[1]] : null };
}
/* 伝言板は2つあるので、同じ物が2度届く。ask は番号で、札は中身で見分ける */
function heard(d) {
  const u = d.u; if (d.ask) { if (!mine || heeded.get(u) === d.ask) return; if (heeded.size > 300) heeded.clear(); heeded.set(u, d.ask); if (!d.f) { if (now() - sent > EACH) tell(); return; } pend.add(u); if (document.hidden) reply(); else replying = replying || setTimeout(reply, 60 + Math.random() * 240); return; }      // 一斉に返さないよう、少しずらす。裏のタブでは時計が遅いので、すぐ返す
  if (!eyes.size) return; if (d.x) { if (rooms.get(d.x)?.u === u) { rooms.delete(d.x); changed(); } return; }
  const q = read(d.ad), was = q && rooms.get(q.c); if (!q || was && was.u !== u && now() - was.at < GONE * .7 || !was && rooms.size >= MAX) return;      // 人の部屋の札を、ほかの人が書き替えることはできない。部屋を受け継いだ人の分は、前の人の札が下りてから
  const key = JSON.stringify(q); if (was?.key !== key) changed(); rooms.set(q.c, { ...q, u, key, at: now() });
}
/* 変わった事を、まとめて1度で知らせる */
function changed() { calling = calling || setTimeout(() => { calling = 0; for (const f of eyes) f(); }, 50); }

/* ---------- 送る物 ---------- */
function ask(f) { asked = now(); R.all(f ? { ask: ++count, f: 1 } : { ask: ++count }); }      // f: いま見始めた(つなぎ直した)ので、すぐに返してほしい
/* 聞いた人がひとりならその人へ、重なっていれば全員へ1度で */
function reply() { clearTimeout(replying); replying = 0; const n = pend.size, u = [...pend][0]; pend.clear(); if (n > 1) send(); else if (n && R && mine) R.to(u, { u: uid, ad: mine }); }
function send() { clearTimeout(telling); telling = 0; sent = now(); if (R && mine) R.all({ ad: mine }); }
function tell() { if (document.hidden) send(); else telling = telling || setTimeout(send, Math.max(0, 600 - (now() - sent))); }
function post(q) {
  const s = q ? JSON.stringify(q) : ''; if (s === said) return; const was = mine; mine = q; said = s; if (was && was.c !== q?.c) R?.all({ x: was.c }); if (q) { enter(); tell(); }
}

/* ---------- つなぐ、離れる ---------- */
function enter() {
  if (R || !S.on) return; uid = 'l' + Array.from(crypto.getRandomValues(new Uint8Array(9)), v => (v % 36).toString(36)).join(''); t0 = now(); ups = first = idle = 0; S.state = 'find'; R = RELAY.enter(`lobby ${TABLE.V}${window.__p2p?.hall || ''}`, uid, heard); beat = setInterval(tick, 400);
}
function leave() { clearInterval(beat); R.leave(); R = null; rooms.clear(); pend.clear(); heeded.clear(); S.state = ''; }
function tick() {
  const t = now(), n = R.info().filter(q => q.up).length; if (n > ups) { if (!ups) first = t; if (eyes.size) ask(1); if (mine) tell(); } else if (!n && ups) t0 = t; ups = n;      // 2つ目の伝言板が遅れてつながった時も、聞き直して、知らせ直す
  for (const [c, q] of rooms) if (t - q.at > GONE) { rooms.delete(c); changed(); } if (eyes.size && n && t - asked > ASK) ask();
  const s = !n ? t - t0 < LATE ? 'find' : 'down' : rooms.size || !eyes.size || t - first > 1100 ? 'on' : 'find'; if (s !== S.state) { S.state = s; changed(); }      // つながってすぐは、返事を待っている所。「部屋が無い」とは、まだ言わない
  if (eyes.size || mine) idle = 0; else { idle = idle || t; if (t - idle > REST) leave(); }
}
function watch(f) { if (!eyes.size) rooms.clear(); eyes.add(f); enter(); if (!R) S.state = 'down'; else if (ups) { S.state = 'find'; first = now(); ask(1); } changed(); return () => { eyes.delete(f); }; }
function free(q) { return q.k < room(q) && (q.a > 1 || (q.m < 0 ? q.s < 2 || q.k > 1 : !q.s)); }
function list() { const L = [...rooms.values()].filter(q => q.c !== mine?.c); return [...L.filter(free), ...L.filter(q => !free(q))]; }
function again() { if (!R) return enter(); t0 = now(); if (!ups) S.state = 'find'; R.kick(); changed(); }
/* ほかのアプリから戻った時は、線が切れていることがある */
if (S.on) { document.addEventListener('visibilitychange', () => { if (document.hidden || !R) return; R.kick(); if (eyes.size) ask(1); if (mine) tell(); }); addEventListener('pagehide', () => { if (mine) R?.all({ x: mine.c }); }); }
return S;
})();
