'use strict';
/* ==================================================================
   맞대결の入口。左に、いま待っている人(開いている部屋)。右に、自分が待つ板(출격 대기。新しい部屋)。待合室から先は meet.js、一覧のやり取りは lobby.js
   画面の言葉では「部屋」と言わない。待つ(출격 대기)、挑む(도전)、2人で組む方は合流(합류)。コードと説明では部屋と呼ぶ
   ROOMS.open(say)  表紙の上に開く。say: 部屋に入れずに戻された時の一言    ROOMS.draw()  書き直す。閉じている間は何もしない
   いちばん下の行は、いつもある가상 적기(컴퓨터)。自分の部屋を一覧に載せたまま練習を始め、人が入れば待合室へ戻る(친구만にしてあれば、載せない)。だれもいない時間でも、押せば遊べる
   見た目は index.html の #rooms。ほかの画面から呼ぶ時は ROOMS.open() だけでよい
   ================================================================== */
const ROOMS = (() => {
const box = $('rooms'), list = $('rmList'), rows = new Map(), S = { stop: null, pub: 1, out: 0, order: [] }, make = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; };
/* 種類ごとの名前とひと言。DUEL.MODES に足したら、ひと言もここへ足す(無ければ名前だけを出す) */
const nameOf = m => m < 0 ? $t('meet_85') : $t(DUEL.MODES[m].name), SAY = [$t('html_129'), $t('rooms_6')], sayOf = m => m < 0 ? $t('html_131') : SAY[m] || '';

/* ---------- 一覧 ---------- */
/* 1行。photo 맵の絵の番号  year 絵の上の年  head 名前の所  m 種類  tx 下の段(いくつでも)  act 右端の字  f 押した時(無ければ押せない) */
function row({ photo, year, head, m, tag, tx, act, f }) {
  const li = make('li'), b = make('button'), ph = make('i', 'ph'), at = make('span', 'at', act), nm = make('span', 'nm'); b.type = 'button'; b.disabled = !f; b.onclick = f || null; ph.style.backgroundPosition = PICKUI.photo(photo); if (year) ph.append(make('u', '', year));
  nm.append(...head.map(s => Array.isArray(s) ? make('i', 'wl', s.join(' : ')) : make('b', '', s)), make('em', '', nameOf(m))); if (tag) nm.append(make('em', 'pc', tag)); if (f) at.insertAdjacentHTML('beforeend', pic('go')); const sm = make('small'); sm.append(...tx.flatMap(s => [make('span', '', s), ' '])); b.append(ph, nm, sm, at); li.append(b); return li;
}
function rowOf(q) {
  const E = TABLE.HALLS[q.e], duo = q.m < 0, map = duo ? '' : `${$t('pick_m' + q.p)}, ${$t('pick_h' + q.p)}`, arms = duo || !E.arms ? '' : `${$t('pick_16')} ${q.a ? $t('pick_17') : $t('pick_18')}`;
  return row({ photo: duo ? ERA_MAP[q.e] : q.p, year: String(E.y), head: q.g ? q.w ? [q.n, q.w, q.g] : [q.n, q.g] : [q.n], m: q.m, tx: [map, arms].filter(Boolean), act: q.s ? q.s === 1 ? $t('pick_6') : $t('meet_107') : duo ? $t('rooms_27') : $t('rooms_17'), f: q.s ? null : () => go(() => MEET.room(q.m, 0, q.c)) });
}
/* 押そうとした行が指の下で入れ替わらないように、並びは開いた時のまま。後から開いた部屋は、入れない部屋の手前に足す */
function draw() {
  if (box.hidden) return; const L = LOBBY.list(), now = new Map(L.map(q => [q.c, q])); S.order = S.order.filter(c => now.has(c)); for (const c of rows.keys()) if (!now.has(c)) rows.delete(c);
  for (const q of L) { if (!S.order.includes(q.c)) { const i = q.s ? -1 : S.order.findIndex(c => now.get(c).s); S.order.splice(i < 0 ? S.order.length : i, 0, q.c); } const was = rows.get(q.c); if (was?.key !== q.key) { const li = rowOf(q), on = was?.li.contains(document.activeElement); was?.li.replaceWith(li); rows.set(q.c, { key: q.key, li }); if (on) li.firstChild.focus({ preventScroll: true }); } }
  const want = [...S.order.map(c => rows.get(c).li), bot]; for (const li of [...list.children]) if (!want.includes(li)) li.remove(); want.forEach((li, i) => { if (list.children[i] !== li) list.insertBefore(li, list.children[i] || null); });
  const st = LOBBY.state, none = $('rmNone'); none.hidden = L.length > 0; none.classList.toggle('wait', st === 'find'); $('rmHead').textContent = st === 'on' ? $t('rooms_18') : st === 'down' ? $t('rooms_21') : $t('rooms_20'); $('rmText').textContent = st === 'on' ? $t('rooms_19') : st === 'down' ? $t('rooms_22') : ''; $('rmAgain').hidden = st !== 'down' || !LOBBY.on; $('rmName').querySelector('b').textContent = MEET.own.name;
}
let bot = null; const sparRow = () => { const o = MEET.own; return row({ photo: o.map, head: [$t('rooms_23')], m: o.mode, tag: $t('rooms_24'), tx: S.pub ? [$t('rooms_25')] : [], act: $t('rooms_26'), f: () => go(async () => { await MEET.room(o.mode, S.pub); MEET.spar(); }) }); };

/* ---------- 새 방 ---------- */
$('rmWho').append(...[[1, $t('rooms_4')], [0, $t('rooms_5')]].map(([v, s]) => { const b = make('button', '', s); b.type = 'button'; b.dataset.v = v; b.onclick = () => { S.pub = v; face(); bot = sparRow(); draw(); }; return b; }));
$('rmModes').append(...[...DUEL.MODES.keys(), -1].map(m => { const b = make('button'); b.type = 'button'; b.dataset.v = m; b.append(make('b', '', nameOf(m)), make('small', '', sayOf(m))); b.insertAdjacentHTML('beforeend', pic('go')); b.onclick = () => go(() => MEET.room(m, S.pub)); return b; }));
function face() { for (const b of $('rmWho').children) b.setAttribute('aria-pressed', +b.dataset.v === S.pub); $('rmSay').hidden = !S.pub; }

/* ---------- 開く、出る ---------- */
/* 暗く落ちてから待合室へ。続けて2度押しても、入るのは1度だけ */
function go(f) { const t = performance.now(); if (t - S.out < 1500) return; S.out = t; wake(); swipe(() => { shut(); f(); }); }
function open(say) {
  wake(); rows.clear(); S.order = []; S.out = 0; bot = sparRow(); list.replaceChildren(); box.hidden = false; face(); S.stop?.(); S.stop = LOBBY.watch(draw); draw(); box.querySelector('.bd').scrollTop = 0; if (say) UI.notice(say); if (!touch) ($('rmList').querySelector('button:enabled') || $('rmBack')).focus({ preventScroll: true });
}
function shut() { box.hidden = true; S.stop?.(); S.stop = null; }
$('cvMulti').addEventListener('pointerenter', () => LOBBY.warm()); $('cvMulti').onclick = () => open(); $('rmBack').onclick = () => { shut(); if (!touch) $('cvMulti').focus({ preventScroll: true }); }; $('rmName').onclick = () => PICKUI.call(true); $('rmAgain').onclick = () => LOBBY.again();
return { open, shut, draw };
})();
