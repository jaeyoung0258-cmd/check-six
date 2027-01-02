'use strict';
/* ==================================================================
   맞대결の入口。左に、いま待っている人。右に、自分が待つ時の板。待合室から先は meet.js、一覧のやり取りは lobby.js
   画面の言葉は「출격 대기」(部屋を作る)と「도전」「합류」(1대1 と、そのほかの部屋に入る)。「방」とは書かない。この説明と変数の名前では、部屋と呼ぶ
   ROOMS.open(say)  表紙の上に開く。say: 部屋に入れずに戻された時の一言    ROOMS.draw()  書き直す。閉じている間は何もしない
   種類 k は 0 1대1、1 편대전、-1 동반 출격。部屋の中では、人数(MEET.own.size)と 手だけで飛ぶか(MEET.own.mode)と 동반 출격 か(-1)に分けて持つ
   いちばん下の行は、いつもある가상 적기(컴퓨터)。自分の部屋を一覧に載せたまま始める(친구만 にしてあれば、載せない)。1대1 と 동반 출격 の練習は、人が入れば待合室へ戻り、편대전 は次の判から加わる。だれもいない時間でも、押せば遊べる
   見た目は index.html の #rooms。ほかの画面から呼ぶ時は ROOMS.open() だけでよい
   ================================================================== */
const ROOMS = (() => {
const box = $('rooms'), list = $('rmList'), rows = new Map(), S = { stop: null, pub: 1, tab: null, out: 0, order: [], big: [2, 2] }, make = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; };      // pub 누구나か  tab 見ている種類(null は全部)  big 편대전 で前に選んだ人数
const nameOf = k => $t(k < 0 ? 'meet_85' : k ? 'lobby_2' : 'meet_139', 1), kindOf = q => q.m < 0 ? -1 : q.a > 1 ? 1 : 0;
/* 選ぶ列を1つ作る。L は [値, 名前]、on(値) の後で板を書き直す */
const pick = (id, L, on) => $(id).append(...L.map(([v, s]) => { const b = make('button', '', s); b.type = 'button'; b.dataset.v = v; b.onclick = () => { on(v); face(); bot = sparRow(); draw(); }; return b; })), mark = (id, v) => { for (const b of $(id).children) b.setAttribute('aria-pressed', b.dataset.v === String(v)); };

/* ---------- 一覧 ---------- */
/* 1行。photo 맵の絵の番号  year 絵の上の年  head 名前の所  k 種類  a 1つの隊の人数  hand 手だけで飛ぶか  n [いる人, 入れる人]  tag 컴퓨터の印  tx 下の段(いくつでも)  act 右端の字  f 押した時(無ければ押せない) */
function row({ photo, year, head, k, a, hand, n, tag, tx, act, f }) {
  const li = make('li'), b = make('button'), ph = make('i', 'ph'), at = make('span', 'at', act), nm = make('span', 'nm'), em = make('em'), sm = make('small'); b.type = 'button'; b.disabled = !f; b.onclick = f || null; ph.style.backgroundPosition = PICKUI.photo(photo); if (year) ph.append(make('u', '', year));
  em.append(...(k > 0 ? [make('i', '', nameOf(k) + ' '), $t('meet_139', a)] : [nameOf(k)]), ...(hand ? [`, ${$t(DUEL.MODES[1].name)}`] : [])); nm.append(...head.map(s => Array.isArray(s) ? make('i', 'wl', s.join(' : ')) : make('b', '', s)), em); if (tag) nm.append(make('em', 'pc', tag)); if (n) nm.append(make('i', 'n', n.join(' / ')));
  if (f) at.insertAdjacentHTML('beforeend', pic('go')); sm.append(...tx.flatMap(s => [make('span', '', s), ' '])); b.append(ph, nm, sm, at); li.append(b); return li;
}
function rowOf(q) {
  const k = kindOf(q), duo = k < 0, E = TABLE.HALLS[q.e], free = LOBBY.free(q), now = $t(q.s === 2 ? 'meet_107' : 'pick_6');      // now: 入れない部屋では右端に、戦いの途中から入れる部屋では下の段に出す
  return row({ photo: duo ? ERA_MAP[q.e] : q.p, year: String(duo ? ERAS[q.e].year : E.y), head: q.g ? q.w ? [q.n, q.w, q.g] : [q.n, q.g] : [q.n], k, a: q.a, hand: q.m > 0, n: k ? [q.k, LOBBY.room(q)] : null, tx: [...(duo ? [] : [`${$t('pick_m' + q.p)}, ${$t('pick_h' + q.p)}`, E.sub && $t(E.sub)]), free && q.s === 2 && now].filter(Boolean), act: free ? $t(k ? 'rooms_27' : 'rooms_17') : now, f: free ? () => go(() => MEET.room(q.m, 0, q.c)) : null });
}
/* 押そうとした行が指の下で入れ替わらないように、並びは開いた時のまま。後から開いた部屋は、入れない部屋の手前に足す */
function draw() {
  if (box.hidden) return; const L = LOBBY.list(), now = new Map(L.map(q => [q.c, q])); S.order = S.order.filter(c => now.has(c)); for (const c of rows.keys()) if (!now.has(c)) rows.delete(c);
  for (const q of L) { if (!S.order.includes(q.c)) { const i = LOBBY.free(q) ? S.order.findIndex(c => !LOBBY.free(now.get(c))) : -1; S.order.splice(i < 0 ? S.order.length : i, 0, q.c); } const was = rows.get(q.c); if (was?.key !== q.key) { const li = rowOf(q), on = was?.li.contains(document.activeElement); was?.li.replaceWith(li); rows.set(q.c, { key: q.key, li }); if (on) li.firstChild.focus({ preventScroll: true }); } }
  const seen = S.order.filter(c => S.tab === null || kindOf(now.get(c)) === S.tab), want = [...seen.map(c => rows.get(c).li), bot]; for (const li of [...list.children]) if (!want.includes(li)) li.remove(); want.forEach((li, i) => { if (list.children[i] !== li) list.insertBefore(li, list.children[i] || null); });
  const st = LOBBY.state, none = $('rmNone'); $('rmTop').hidden = !seen.length; none.hidden = seen.length > 0; none.classList.toggle('wait', st === 'find'); $('rmHead').textContent = st === 'on' ? $t('rooms_18') : st === 'down' ? $t('rooms_21') : $t('rooms_20'); $('rmText').textContent = st === 'on' ? $t('rooms_19') : st === 'down' ? $t('rooms_22') : ''; $('rmAgain').hidden = st !== 'down' || !LOBBY.on; $('rmName').querySelector('b').textContent = MEET.own.name;
}
/* いつもある行。見ている種類に合わせる */
let bot = null; const sparRow = () => { const o = MEET.own, k = S.tab || 0, e = TABLE.hallOf(o.era); return row({ photo: k < 0 ? ERA_MAP[e] : o.map, head: [$t(k < 0 ? 'meet_15' : 'rooms_23')], k, a: k ? size() : 1, hand: k >= 0 && o.mode > 0, tag: $t('rooms_24'), tx: S.pub ? [$t(k > 0 ? 'lobby_14' : 'rooms_25')] : [], act: $t(k < 0 ? 'lobby_13' : 'rooms_26'), f: () => go(async () => { await enter(k); MEET.spar(); }) }); };

/* ---------- 출격 대기 ---------- */
const size = () => Math.min(MEET.MOST[S.pub], S.big[S.pub]), enter = k => { if (k >= 0) MEET.own.size[S.pub] = k ? size() : 1; return MEET.room(k < 0 ? -1 : MEET.own.mode, S.pub); };
pick('rmTab', [['', $t('lobby_3')], ...[0, 1, -1].map(k => [k, nameOf(k)])], v => { S.tab = v === '' ? null : v; });
pick('rmWho', [[1, $t('rooms_4')], [0, $t('rooms_5')]], v => { S.pub = v; });
pick('rmEra', TABLE.AGES.map((A, i) => [i, $t(A.name)]), v => { if (ageOf(TABLE.hallOf(MEET.own.era)) !== v) MEET.own.era = TABLE.AGES[v].in[0]; });
pick('rmHand', DUEL.MODES.map((_, m) => [m, $t(m ? 'lobby_11' : 'lobby_10')]), v => { MEET.own.mode = v; });
$('rmModes').append(...[0, 1, -1].map(k => { const b = make('button'); b.type = 'button'; b.dataset.v = k; b.append(make('b', '', nameOf(k)), make('small')); b.insertAdjacentHTML('beforeend', pic('go')); b.onclick = () => go(() => enter(k)); return b; }));
function face() {
  const o = MEET.own, e = TABLE.hallOf(o.era), say = [$t(TABLE.winsOf({ mode: o.mode, e }) < 3 ? 'pick_47' : 'pick_37'), S.pub ? $t('lobby_12') : $t('meet_139', 2), $t('html_131')]; mark('rmTab', S.tab ?? ''); mark('rmWho', S.pub); mark('rmEra', ageOf(e)); mark('rmHand', o.mode);
  [...$('rmModes').children].forEach((b, i) => { b.children[1].textContent = say[i]; }); $('rmHow').textContent = $t(S.pub ? 'lobby_5' : 'lobby_6'); $('rmSay').hidden = !S.pub;
}

/* ---------- 開く、出る ---------- */
/* 暗く落ちてから待合室へ。続けて2度押しても、入るのは1度だけ */
function go(f) { const t = performance.now(); if (t - S.out < 1500) return; S.out = t; wake(); swipe(() => { shut(); f(); }); }
function open(say) {
  wake(); rows.clear(); S.order = []; S.out = 0; S.big = S.big.map((n, i) => MEET.own.size[i] > 1 ? MEET.own.size[i] : n); bot = sparRow(); list.replaceChildren(); box.hidden = false; face(); S.stop?.(); S.stop = LOBBY.watch(draw); draw(); box.querySelector('.bd').scrollTop = 0; if (say) UI.notice(say); if (!MEET.own.pick && !SIGNUI.once.name) return SIGNUI.open(); if (!touch) ($('rmList').querySelector('button:enabled') || $('rmBack')).focus({ preventScroll: true });
}
function shut() { box.hidden = true; S.stop?.(); S.stop = null; }
$('cvMulti').addEventListener('pointerenter', () => LOBBY.warm()); $('cvMulti').onclick = () => open(); $('rmBack').onclick = () => { shut(); if (!touch) $('cvMulti').focus({ preventScroll: true }); }; $('rmName').onclick = () => PICKUI.call(true); $('rmAgain').onclick = () => LOBBY.again();
return { open, shut, draw };
})();
