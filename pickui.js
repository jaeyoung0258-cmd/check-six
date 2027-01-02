'use strict';
/* ==================================================================
   고르는 화면の文字と釦。空(3D)は pick.js、部屋の進み方は meet.js
   PICKUI.draw(q)   いまの様子を画面に出す。何度呼んでもよい
     q = { step 'where' | 'ride', duo, mode 맞대결の種類(versus.js の MODES), on 席に着いたか, era, map 自分が選んでいる物, set [決まった時代, 決まった맵], me, foe 先に座っているほかの人(いなければ null), others 時代と맵をいっしょに選ぶ、ほかの人全員(host が決める部屋では空), say, bad, lock 시대와 맵は決まっていて選べない, tied 種類も変えられない, mark 比べる相手の型,
           size 1つの隊の人数, sizes { most, least } 選べる人数(null なら選べない), cols 편대전 の席 [隊0, 隊1](空きは null。컴퓨터が座る)、동반 출격 の席 [みんな](空きは空いたまま), side 自分の隊, spare 人の入れる席が残っているか, full 동반 출격 には多すぎる人がいる, open 방 목록に載せるか(null なら切り替えを出さない), ... }
     時代は halls.js の番号。釦は年代(AGES)で並べ、1つの年代に2つある時は、右の列の切り替え(mtArms)で選ぶ
     席 = { name, plane, vote [時代, 맵], ok 決めたか, busy }
   PICKUI.deal(くじ, 時代, 맵, 次)   食い違った2つを行き来させて、決まった方で止める
   PICKUI.wardrobe(開くか)   기종 を選ぶ間、機体の列と塗装の列を入れ替える。塗装は paintui.js の DYES と同じ決まりで、開いていない物は開け方だけを見せる
   釦を押した時は on に入れた関数を呼ぶ(meet.js が入れる)
   次の2つは、혼자 고르는 화면(solo.js)でも使う
     PICKUI.strip(入れ物, 押した時)   機体を横に並べた列。.show(出す型, 選んだ型, 相手の型, ミサイル, { note 名前の下に出す物(型), hall その時代(halls.js) })
     PICKUI.card(入れ物, 型, 比べる型, ミサイル, { tx 説明の前に置く1行, load 地上攻撃で積む物, hall その時代 })
     ミサイルは、無しなら false、いつもの積み方なら true、맞대결なら時代ごとの積み方(halls.js の load)
   ================================================================== */
const PICKUI = (() => {
const on = {}, make = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; }, press = (b, v) => { const s = String(!!v); if (b.getAttribute('aria-pressed') !== s) b.setAttribute('aria-pressed', s); };

/* ---------- 武装の絵。ミサイルは arms.js の形から、砲弾は実寸から、どちらも同じ縮尺で描く ---------- */
const PAINT_ = { olive: '#8d9a62', skin: '#f2fff4', grey: '#d3dde2', nose: '#8d9db1', dark: '#74869d', glass: '#46586f', yellow: '#ffc83a', brown: '#c0813f', burnt: '#5d6d84' };
const missileArt = kind => dartArt(MISSILES[kind], SHAPE[kind]);
function dartArt(K, D) {
  const L = K.len * 100, r = K.dia * 50, s = K.span * 50, m = s + 1, X = f => (L * (1 - f)).toFixed(1), Y = v => v.toFixed(1), poly = (P, c) => `<path fill="${PAINT_[c] || PAINT_.skin}" d="M${P.map(([x, y]) => `${X(x)} ${Y(y)}`).join('L')}Z"/>`; let o = '';
  for (const [a, b, c, d, w, col] of D.fins) for (const q of [-1, 1]) o += poly([[a, m + q * r * .7], [c, m + q * s * w], [d, m + q * s * w], [b, m + q * r * .7]], col);
  for (let i = 1; i < D.body.length; i++) { const [a, k0, c0] = D.body[i - 1], [b, k1, c1] = D.body[i]; if (b - a < .002) continue; o += poly([[a, m - r * k0], [b, m - r * k1], [b, m + r * k1], [a, m + r * k0]], c0 === c1 ? c0 : c1); }
  for (const [a, b, c, d, w, col] of D.fins) o += `<path stroke="#0b1830" stroke-opacity=".5" stroke-width="1.6" d="M${X(a)} ${Y(m)}H${X(b)}"/>`; return `<svg class="ms" viewBox="0 0 ${L.toFixed(0)} ${(m * 2).toFixed(0)}" style="--w:${L.toFixed(0)}" aria-hidden="true">${o}</svg>`;
}
/* ロケットと爆弾(ground.js の ORDS)。どれも同じ形を、実寸の長さと太さで描く */
const DART = { body: [[0, .10, 'dark'], [.05, .62, 'dark'], [.13, 1, 'dark'], [.16, 1, 'dark'], [.161, 1, 'skin'], [.97, 1, 'skin'], [1, .62, 'burnt']], fins: [[.84, .985, .905, .985, 1, 'skin']] }, BOMB = { body: [[0, .16, 'olive'], [.05, .52, 'olive'], [.14, .84, 'olive'], [.26, 1, 'olive'], [.50, 1, 'olive'], [.70, .80, 'olive'], [.88, .42, 'olive'], [1, .26, 'burnt']], fins: [[.74, .985, .84, .985, 1, 'dark']] };
const ordArt = K => dartArt({ len: K.len, dia: K.dia, span: K.dia * (K.bomb ? 1.55 : 2.7) }, K.bomb ? BOMB : DART);
/* [弾の直径, 薬莢の直径, 薬莢の長さ, 全体の長さ, 口径の言い方] mm */
const ROUND = { m2: [13, 20.4, 99, 138, '12.7'], m3: [13, 20.4, 99, 138, '12.7'], b20: [20, 25, 99, 147, '20'], nr23: [23, 27, 115, 199, '23'], gsh23: [23, 27, 115, 199, '23'], nr30: [30, 40, 155, 267, '30'], gsh30: [30, 40, 165, 284, '30'], n37: [37, 45, 155, 218, '37'], m39: [20, 29.5, 102, 168, '20'], m61: [20, 29.5, 102, 168, '20'], gau22: [25, 38, 137, 223, '25'], mini: [7.8, 12, 51, 71, '7.62'] };
function roundArt(kind) {
  const [c, b, l, t] = ROUND[kind], m = b / 2 + 1, n = c / 2, B = b / 2, neck = l * .80, p = (x, y) => `${x.toFixed(1)} ${y.toFixed(1)}`, tip = l + (t - l) * .34;
  return `<svg class="rd" viewBox="0 0 ${t + 1} ${m * 2}" style="--w:${t}" aria-hidden="true"><path fill="#c79a4b" d="M${p(0, m - B)}L${p(l * .035, m - B)}L${p(l * .035, m - B * .86)}L${p(l * .07, m - B * .86)}L${p(l * .09, m - B * .98)}L${p(neck, m - B * .92)}L${p(l * .90, m - n * 1.05)}L${p(l, m - n * 1.05)}L${p(l, m + n * 1.05)}L${p(l * .90, m + n * 1.05)}L${p(neck, m + B * .92)}L${p(l * .09, m + B * .98)}L${p(l * .07, m + B * .86)}L${p(l * .035, m + B * .86)}L${p(l * .035, m + B)}L${p(0, m + B)}Z"/><path fill="#e6eef0" d="M${p(l, m - n)}L${p(tip, m - n)}Q${p(l + (t - l) * .78, m - n * .82)} ${p(t, m)}Q${p(l + (t - l) * .78, m + n * .82)} ${p(tip, m + n)}L${p(l, m + n)}Z"/><path fill="#ffc83a" d="M${p(l + (t - l) * .10, m - n)}H${(l + (t - l) * .18).toFixed(1)}V${(m + n).toFixed(1)}H${(l + (t - l) * .10).toFixed(1)}Z"/></svg>`;
}
/* 札の下に付ける小さな印。ミサイルの数だけ細い矢じり(レーダーミサイルは青くて長い)、無ければ口径 */
const TICK = '<svg viewBox="0 0 6 13" aria-hidden="true"><path d="M3 0l1 2.200v6.300l1.600 2.300V13L3 12 .4 13v-2.200L2 8.500V2.200z"/></svg>', LONG = TICK.replace('<svg ', '<svg class="lg" '), LOAD_ = ['<svg viewBox="0 0 6 13" aria-hidden="true"><path d="M3 0l.9 1.800v7.700l1.300 1.500v2H.8v-2l1.300-1.500V1.800z"/></svg>', '<svg viewBox="0 0 6 13" aria-hidden="true"><path d="M3 0c1.700 1.400 2.300 3 2.300 5 0 1.900-.7 3.300-1.400 4.300L5 11v2H1v-2l1.100-1.700C1.400 8.300.7 6.900.7 5 .7 3 1.300 1.400 3 0z"/></svg>'], loadTick = ([k, n]) => `${LOAD_[ORDS[k].bomb ? 1 : 0]}×${n}`, borOf = id => Math.max(...AIRCRAFT[id].guns.map(q => +ROUND[q.kind][4]));

/* その型の時代(halls.js)。積む物は、どのモードでもこの時代の物なので、説明も合わせる。H は맞대결で選んだ時代。newer 説明が違う機体なら、その時代。時代の名前を出さない所では、年の代わりの言葉(up)がある物だけ
   型の下に添える年は、개량형 と書くか、何も書かない事もある */
const newer = (id, H) => { const E = hallBy(id); return E?.own?.includes(id) && (E.up || H) ? E : null; }, born = (id, H) => { const E = newer(id, H); return E?.up ? $t(E.up) : H?.plain ? '' : AIRCRAFT[id].year; };

/* ---------- 選ぶ列 ---------- */
function strip(box, pick) {
  const slide = () => { const b = box.querySelector('[aria-pressed=true]:not([hidden])') || box.querySelector('.fo:not([hidden])'); if (b && box.scrollWidth > box.clientWidth + 4) box.scrollTo({ left: b.offsetLeft - (box.clientWidth - b.offsetWidth) / 2, behavior: calm.matches ? 'instant' : 'smooth' }); }; let key = '';      // 選んだ機体の札を、横に流れる列の見える所へ
  box.append(...BAY.map(id => { const b = make('button'); b.type = 'button'; b.dataset.id = id; b.innerHTML = `<i style="${thumbAt(id)}"></i><b>${AIRCRAFT[id].name.replace('-', '&#8209;')}</b><small></small><u>${AIRCRAFT[id].year}</u>`; b.onclick = () => pick(id); return b; }));
  box.addEventListener('wheel', e => { if (box.scrollWidth <= box.clientWidth || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return; e.preventDefault(); box.scrollLeft += e.deltaY; }, { passive: false }); new ResizeObserver(slide).observe(box); box.addEventListener('scroll', () => box.classList.toggle('past', box.scrollLeft > 6), { passive: true });
  return { show(L, id, far, arms, { note, hall } = {}) {
    let side = ''; box.classList.toggle('many', L.length > 7); for (const b of box.children) { const q = b.dataset.id, no = !L.includes(q), s = AIRCRAFT[q].side; b.hidden = no; if (no) continue; press(b, q === id); b.classList.toggle('fo', q === far); b.classList.toggle('gap', !!side && side !== s); side = s; const t = note?.(q) || racksOf(arms, q).map(R => (MISSILES[R.kind].radar ? LONG : TICK).repeat(R.n)).join('') || `${borOf(q)}mm`, m = b.querySelector('small'); if (m.dataset.t !== t) { m.dataset.t = t; m.innerHTML = t; } b.lastElementChild.textContent = born(q, hall); }
    const now = id + L.join(); if (now !== key) { key = now; BOOK.show(); requestAnimationFrame(slide); }
  }, reset() { key = ''; } };
}
const eras = $('mtEra'), maps = $('mtMap');
const ages = TABLE.AGES, last = ages.map(A => A.in[0]);      // last: その年代の中で、前に選んだ方
eras.append(...ages.map((A, i) => { const b = make('button'); b.type = 'button'; b.dataset.v = i; b.append(make('b'), make('u', 'mi'), make('u', 'fo')); b.onclick = () => on.vote?.(last[i], null); return b; }));
const eraName = (e, duo) => duo ? String(ERAS[e].year) : $t(TABLE.HALLS[e].name);
/* 맵の札。絵は maps.webp に横一列で並んでいる。자유 대전(solo.js)でも使う */
const photo = i => `${i * 100 / (MAPS.length - 1)}% 0`, mapCard = (i, f) => { const b = make('button'), p = make('i'); b.type = 'button'; b.dataset.v = i; p.style.backgroundPosition = photo(i); b.append(p, make('b', '', $t('pick_m' + i)), make('small', '', $t('pick_h' + i))); b.onclick = () => f(i); return b; };
maps.append(...MAPS.map((M, i) => { const b = mapCard(i, k => on.vote?.(null, k)); b.append(make('u', 'mi', $t('pick_5')), make('u', 'fo')); return b; }));
const bay = strip($('mtBay').lastElementChild, id => on.ride?.(id));

/* ---------- 塗装の列 ---------- */
/* see: 押したけれど、まだ開いていない塗装 */
const coat_ = { on: false, see: '', id: '' }, coats = make('div'), slide_ = () => { const b = coats.querySelector('.see') || coats.querySelector('[aria-pressed=true]'); if (b && coats.scrollWidth > coats.clientWidth + 4) coats.scrollTo({ left: b.offsetLeft - (coats.clientWidth - b.offsetWidth) / 2, behavior: calm.matches ? 'instant' : 'smooth' }); };
$('mtCoats').append(coats); coats.addEventListener('wheel', e => { if (coats.scrollWidth <= coats.clientWidth || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return; e.preventDefault(); coats.scrollLeft += e.deltaY; }, { passive: false });
coats.append(...LIVERY.map((q, i) => { const b = make('button'); b.type = 'button'; b.dataset.id = q.id; b.innerHTML = `${i ? dyePic(i - 1) : '<i class="own"></i>'}<b>${q.name}</b><small></small>${LOCK_ART}`; b.onclick = () => { coat_.see = hasPaint(q.id) ? '' : q.id; on.coat?.(q.id); dressing(); slide_(); }; return b; }));
function wardrobe(v = !coat_.on) { if (coat_.on === v) return; coat_.on = v; coat_.see = ''; dressing(); if (v) { slide_(); if (!touch) coats.querySelector('[aria-pressed=true]')?.focus({ preventScroll: true }); } }
/* id: いま選んでいる型。원래 도색 の札には、その型の絵を出す */
function dressing(id = coat_.id) {
  coat_.id = id; const v = coat_.on, b = $('mtPaint'), now = paintNo(prefs.paint), L = LIVERY[coat_.see ? paintNo(coat_.see) : now], r = dyeRec(), step = k => { const [a, z] = DYES[k][1](r); return z > 1 ? `${Math.min(a, z)}/${z}` : ''; }; $('meet').classList.toggle('coat', v); b.setAttribute('aria-expanded', v); b.querySelector('b').textContent = LIVERY[now].name; b.classList.toggle('new', !v && dyesNew() > 0); if (!v) return;
  $('mtCoatSay').innerHTML = coat_.see ? `${LOCK_ART}<b>${L.name}</b>${DYES[L.id][0]}` : `<b>${L.name}</b>${L.say}`; coats.firstElementChild.firstElementChild.style.cssText = id ? thumbAt(id) : '';
  for (const e of coats.children) { const k = e.dataset.id, has = hasPaint(k); e.hidden = !inSight(k); press(e, paintNo(k) === now); e.classList.toggle('shut', !has); e.classList.toggle('see', k === coat_.see); e.classList.toggle('new', has && k !== 'stock' && !DYED.seen[k]); e.querySelector('small').textContent = has ? '' : step(k); e.setAttribute('aria-label', LIVERY[paintNo(k)].name + (has ? '' : $t('paintui_12', DYES[k][0]))); }
}
$('mtPaint').onclick = () => { wake(); shot(1500, .04, .3); wardrobe(); };
$('mtMode').append(...[...DUEL.MODES.map((R, m) => [0, m, $t(m ? R.name : 'lobby_17')]), [1, -1, $t('meet_85')]].map(([v, m, s]) => { const b = make('button', '', s); b.type = 'button'; b.dataset.v = m; b.onclick = () => on.mode?.(v, m); return b; }));      // data-v: 맞대결の種類。함께 출격 は -1
/* 部屋の決まり。1つの隊の人数と、だれが入れるか(1 누구나、0 링크로만) */
$('mtSize').append(...Array.from({ length: TABLE.SIDE }, (_, i) => { const b = make('button', '', $t('meet_139', i + 1)); b.type = 'button'; b.dataset.v = i + 1; b.onclick = () => on.size?.(i + 1); return b; }));
$('mtOpen').append(...[[1, $t('rooms_4')], [0, $t('rooms_5')]].map(([v, s]) => { const b = make('button', '', s); b.type = 'button'; b.dataset.v = v; b.onclick = () => on.open?.(v); return b; }));
function desk(q) {
  const ride = q.step === 'ride', Z = ride ? null : q.sizes, O = ride ? null : q.open; $('mtRoom').hidden = !Z && O === null; $('mtSize').hidden = !Z; $('mtOpen').hidden = O === null;
  if (Z) for (const b of $('mtSize').children) { const v = +b.dataset.v; b.hidden = v > Z.most; b.disabled = v < Z.least; press(b, v === q.size); } if (O !== null) for (const b of $('mtOpen').children) press(b, +b.dataset.v === O);
}
const kinds = $('mtArms'); kinds.append(...TABLE.HALLS.flatMap((E, i) => { if (!E.sub) return []; const b = make('button', '', $t(E.sub)); b.type = 'button'; b.dataset.v = i; b.append(make('u', 'fo')); b.onclick = () => on.vote?.(i, null); return [b]; }));

/* ---------- 機体の札 ---------- */
const N = (v, d = 0) => v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d }), dash_ = s => s.replace(/-/g, '\u2011'), kt = () => prefs.unit === 'kt';
const ROWS = [[$t('pick_19'), q => q.top * (kt() ? .539957 : 1), 0, () => kt() ? 'kt' : 'km/h', q => q.top / 1540], [$t('pick_20'), q => q.best.w, 1, () => '°/s', q => (q.best.w - 6) / 12], [$t('pick_21'), q => q.roc, 0, () => 'm/s', q => Math.sqrt(q.roc / 345)], [$t('pick_22'), q => q.roll, 0, () => '°/s', q => (q.roll - 40) / 255], [$t('pick_23'), q => q.kg, 1, () => 'kg', q => Math.sqrt(q.kg / 19.5)]];
const trim = box => { const h = box.firstElementChild, m = h?.querySelector('.more'); if (!m) return; h.classList.remove('long'); const g = document.createRange(); g.selectNodeContents(h.querySelector('h2')); const a = PAGE.box(g), b = PAGE.box(m); h.classList.toggle('long', b.width > 0 && (b.left < a.right + 6 || b.right > PAGE.box(h).right + 9)); };      // 通り名が長くて、横に入らない時は、「상세 비교」を印だけにする
function card(box, id, foe, arms, q = {}) {
  const R = racksOf(arms, id), key = [id, foe, !!arms, ...R.map(L => L.kind), prefs.unit, q.tx, q.load, q.hall?.name].join(); if (box.key_ === key) return; const fresh = !box.key_?.startsWith(id + ','); box.key_ = key; const p = AIRCRAFT[id], own = !!newer(id, q.hall), A = SPEC.polar(id), B = foe ? SPEC.polar(foe) : null;
  const kinds = [...new Set(p.guns.map(q => q.kind))], arm = R.map(L => { const M = MISSILES[L.kind]; return `<li>${missileArt(L.kind)}<p><b>${dash_(M.name)}</b><span>${$t(M.radar ? 'pick_45' : M.front ? 'pick_14' : 'pick_13')}</span></p><em>×${L.n}</em></li>`; }).join('') + (q.load || []).map(([o, n]) => `<li>${ordArt(ORDS[o])}<p><b>${dash_(ORDS[o].name)}</b><span>${ORDS[o].word}</span></p><em>×${n}</em></li>`).join('') + `<li><span class="rds">${kinds.map(roundArt).join('')}</span><p><b>${dash_(GRIP.gunOf(id))}</b><span>${$t('pick_15', kinds.map(q => ROUND[q][4]).join('·'), N(p.ammo))}</span></p>${arms && !R.length ? `<em class="no">${$t('pick_27')}</em>` : ''}</li>`;
  const rows = ROWS.map(([name, f, d, u, g]) => { const a = f(A), b = B ? f(B) : 0, w = !B || Math.abs(a / b - 1) < .02 ? '' : a > b ? ' up' : ' down'; return `<div class="ro${w}"><span>${name}</span><u style="--a:${clamp(g(A), .03, 1).toFixed(3)}${B ? `;--b:${clamp(g(B), .03, 1).toFixed(3)}` : ''}"${B ? ' class="vs"' : ''}></u><b>${N(a, d)}<small>${u()}</small></b>${B ? `<em>${N(b, d)}</em>` : ''}</div>`; }).join('');
  box.innerHTML = `<div class="hd"><p class="ty"><b>${dash_(p.name)}</b><span>${born(id, q.hall)}</span></p><h2>${$t('pick_n_' + id)}</h2><button type="button" class="more" aria-label="${B ? $t('polar_62') : $t('polar_63')}"><span>${B ? $t('polar_62') : $t('polar_63')}</span>${pic('go')}</button></div>${q.tx ? `<p class="tx tip">${q.tx}</p>` : ''}<p class="tx">${own ? $t('pick_u_' + id) : $t('pick_t_' + id)}</p><ul class="arm" style="--aw:${Math.max(312, ...R.map(L => MISSILES[L.kind].len * 100 + 4)).toFixed(0)}px">${arm}</ul><div class="ros">${rows}</div>`; box.querySelector('.more').onclick = () => SPEC.open(id, foe || '', arms); trim(box); if (!box.eye_) (box.eye_ = new ResizeObserver(() => trim(box))).observe(box);
  if (fresh && !calm.matches) { box.classList.remove('in'); void box.offsetWidth; box.classList.add('in'); } box.scrollTop = 0;
}

/* ---------- その時代に選べる機体 ---------- */
/* 時代を選ぶ時の手がかり。국군と북한を1行ずつ、横顔だけ並べる */
let lineKey = '';
function lineup(era, duo) {
  const key = era + '/' + duo; if (key === lineKey) return; lineKey = key; const L = duo ? TABLE.rides(era) : TABLE.HALLS[era].L, box = $('mtLine2'), n = Math.max(...['rok', 'red'].map(s => L.filter(id => AIRCRAFT[id].side === s).length), 4);
  const y = make('p', 'ey'); y.append(make('b', '', eraName(era, duo)), duo ? $t('pick_e' + era) : $t('pick_a' + era)); box.replaceChildren(y, ...['rok', 'red'].map(side => { const Q = L.filter(id => AIRCRAFT[id].side === side); if (!Q.length) return null; const p = make('p', side); p.style.setProperty('--n', n); p.append(make('span', '', side === 'rok' ? $t('pick_35') : $t('pick_36')), ...Q.map(id => { const e = make('u'), i = make('i'); i.style.cssText = thumbAt(id); e.append(i, make('small', '', wa(AIRCRAFT[id].name))); return e; })); return p; }).filter(Boolean));
  if (!calm.matches) { box.classList.remove('in'); void box.offsetWidth; box.classList.add('in'); }
}

/* ---------- 席 ---------- */
function seat(q, mine, step, duo) {
  const li = make('li', q ? (mine ? 'me' : duo ? 'pal' : 'foe') + (q.ok ? ' ok' : '') : 'empty'); if (!q) { li.append(make('b', '', $t('pick_8'))); return li; }
  const b = make('b', '', q.name), s = make('span', '', q.ok ? step === 'ride' ? $t('meet_106') : $t('pick_7') : q.away ? $t('pick_33') : q.off ? $t('lobby_15') : q.busy ? $t('meet_107') : step === 'ride' ? mine ? '' : wa(AIRCRAFT[q.plane].name) : $t('pick_6')); li.append(b, s); if (mine) { li.tabIndex = 0; li.setAttribute('role', 'button'); li.setAttribute('aria-label', `${q.name}, ${$t('pick_24')}`); li.insertAdjacentHTML('beforeend', '<svg class="pen" viewBox="0 0 16 16" aria-hidden="true"><path d="M2.500 13.500l.8-3.200 7.600-7.600 2.400 2.400-7.600 7.600zM9.300 4.300l2.400 2.400"/></svg>'); li.onclick = () => call(true); li.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); call(true); } }; } return li;
}
/* 편대전 の席は左右に1列ずつ。向かいの列に空きがあれば、列を押して移る。동반 출격 の席は、2つずつ並べる */
const OKAY = '<svg class="ok_" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8.500l3.400 3.400L13 4.800"/></svg>', PEN = '<svg class="pen" viewBox="0 0 16 16" aria-hidden="true"><path d="M2.500 13.500l.8-3.200 7.600-7.600 2.400 2.400-7.600 7.600zM9.300 4.300l2.400 2.400"/></svg>';
function cell(q, ride, go, n, duo) {
  const li = make('li', q ? [q.me && 'me', q.ok && 'ok', (q.off || q.busy) && 'off'].filter(Boolean).join(' ') : 'bot'); if (!q) { li.append(make('b', '', $t(duo ? 'pick_8' : 'rooms_24') + (n > 1 && !duo ? ` ×${n}` : ''))); if (go) { const b = make('button', '', $t('lobby_19')); b.type = 'button'; b.onclick = e => { e.stopPropagation(); go(); }; li.append(b); } return li; }
  li.append(make('b', '', q.name), make('span', '', q.off ? $t('lobby_15') : q.busy ? $t('meet_107') : ride ? wa(AIRCRAFT[q.plane].name) : '')); if (q.ok) li.insertAdjacentHTML('beforeend', OKAY); li.setAttribute('aria-label', `${q.name}, ${$t(q.ok ? ride ? 'meet_106' : 'pick_7' : 'pick_6')}`); if (q.me) { if (!q.ok) li.insertAdjacentHTML('beforeend', PEN); li.onclick = e => { e.stopPropagation(); call(true); }; } return li;
}
const teams = q => q.cols.map((Q, s) => {
  const mine = s === q.side, go = !mine && Q.includes(null) ? () => on.side?.(s) : null, ride = q.step === 'ride', bots = Q.filter(p => !p).length, free = Q.indexOf(null), ul = make('ul', (mine ? 'us' : 'foe') + (go ? ' go' : '')); ul.append(...(ride && bots ? Q.slice(0, free + 1) : Q).map((p, i) => cell(p, ride, i === free && go, ride ? bots : 1, q.duo))); ul.setAttribute('aria-label', $t(q.duo ? 'meet_85' : mine ? 'meet_149' : 'meet_150')); ul.onclick = go; return ul;
});
let whoKey = '';

/* ---------- 全体 ---------- */
let busy_ = false, hand_ = false, hall_ = null, team_ = false;      // hand_: 選んでいる種類が、手だけで飛ぶ 맞대결か  hall_: 選んでいる時代(함께 출격は null)  team_: 隊の戦いか。どれも rule が使う
function draw(q) {
  const root = $('meet'), ride = q.step === 'ride'; if (busy_) return; root.classList.toggle('ride', ride); root.classList.toggle('duo', !!q.duo); root.classList.toggle('alone', !q.foe); root.classList.toggle('bad', !!q.bad); $('mtHow').textContent = $t(q.duo ? 'html_51' : 'html_54'); $('mtTitle').textContent = ride && !q.tied ? $t(q.duo ? 'html_7' : 'pick_1') : $t('html_39'); for (const b of $('mtMode').children) press(b, +b.dataset.v === (q.duo ? -1 : q.mode)); hand_ = !q.duo && !!DUEL.MODES[q.mode]?.hand; hall_ = q.duo ? null : TABLE.HALLS[ride ? q.set[0] : q.era]; team_ = !!q.cols && !q.duo;
  { const key = JSON.stringify([q.me, q.foe, q.step, q.duo, q.cols, q.side]); root.classList.toggle('team', !!q.cols); root.classList.toggle('crowd', q.size > 2); root.classList.toggle('spare', !!q.spare); if (key !== whoKey) { whoKey = key; $('mtWho').hidden = !!q.cols; $('mtTeam').hidden = !q.cols; $('mtTeam').classList.toggle('one', q.cols?.length === 1); if (q.cols) $('mtTeam').replaceChildren(...teams(q)); else $('mtWho').replaceChildren(seat(q.me, true, q.step, q.duo), seat(q.foe, false, q.step, q.duo)); } } desk(q); for (const b of $('mtMode').children) b.disabled = !!q.tied || !!q.full && +b.dataset.v < 0;
  lineup(q.era, !!q.duo); const age = ageOf(q.era), V = q.others || [], by = (i, v) => V.filter(p => p.vote[i] === v); last[age] = q.era; twin(ride ? -1 : q.era); for (const b of kinds.children) { const v = +b.dataset.v; b.disabled = !!q.lock; b.classList.toggle('fo', by(0, v).length > 0); }
  if (!ride) {
    wardrobe(false); for (const b of eras.children) { const v = +b.dataset.v, s = $t(q.duo && ages[v].duo || ages[v].name); if (b.firstChild.textContent !== s) b.firstChild.textContent = s; press(b, v === age); b.disabled = !!q.lock; { const P = V.filter(p => ageOf(p.vote[0]) === v); b.classList.toggle('fo', P.length > 0); b.classList.toggle('fok', P.some(p => p.ok)); } } for (const b of maps.children) { const v = +b.dataset.v, P = by(1, v); press(b, v === q.map); b.disabled = !!q.lock; b.classList.toggle('fo', P.length > 0); b.lastElementChild.textContent = P.length ? P.length > 1 ? `${P[0].name} +${P.length - 1}` : P[0].name : ''; }
    $('mtLand').textContent = q.duo ? '' : $t('pick_m' + q.map); $('mtHour').textContent = q.duo ? '' : $t('pick_h' + q.map); $('mtLine').textContent = q.duo ? $t('pick_e' + q.era) : $t('pick_l' + q.map);
  } else {
    const L = q.duo ? TABLE.rides(q.set[0]) : TABLE.HALLS[q.set[0]].L, H = q.duo ? ERAS[q.set[0]] : TABLE.HALLS[q.set[0]], arms = q.duo ? H.arms : H.load || false; bay.show(L, q.me.plane, q.duo || q.cols ? '' : q.foe?.plane, arms, { hall: q.duo ? null : H });
    card($('mtCard'), q.me.plane, q.duo ? H.foe : q.mark || '', arms, { hall: q.duo ? null : H }); $('mtWhere').hidden = false;
    $('mtSet').textContent = eraName(q.set[0], q.duo) + (q.duo ? '' : `  ${$t('pick_m' + q.set[1])}`); dressing(q.me.plane);
  }
  const say = $('mtSay'); say.textContent = q.say; say.hidden = !q.say; say.classList.toggle('bad', !!q.bad); $('mtNew').hidden = !q.fresh; const go = $('mtGo'); const solo = !q.foe, begin = solo && !!q.cols && !q.duo && ride; go.disabled = !q.on || q.busy || solo && !begin || !ride && !!q.lock; go.textContent = q.go; go.classList.toggle('sub', !!q.me.ok); go.classList.toggle('wait', !!q.wait); go.hidden = solo && !begin && !q.off; $('mtAsk').classList.toggle('sub', !go.hidden && !q.off); $('mtSpar').hidden = !solo || begin; $('mtSpar').textContent = $t(q.duo ? 'meet_116' : q.cols ? 'meet_141' : 'meet_117');
}
/* 年代の中の2つ(プロペラ機とジェット機)の切り替え。e がそういう年代の時だけ出す */
function twin(e) { const A = ages[ageOf(e)], two = A?.in.length > 1; $('mtArm').hidden = !two; if (two) for (const b of kinds.children) press(b, +b.dataset.v === e); }
/* ---------- くじ ---------- */
/* L の2つを行き来して、だんだん遅くなり、end で止まる */
async function spinner(row, a, b, end) {
  const B = [...row.children], beat = [80, 80, 90, 100, 120, 150, 190, 250, 330]; let n = beat.length, at = (n % 2 ? end === a ? b : a : end); for (const ms of beat) { at = at === a ? b : a; B.forEach((e, i) => e.classList.toggle('hit', i === at)); shot(1500, .03, .16); try { navigator.vibrate?.(6); } catch {} await nap(ms); } B.forEach((e, i) => { e.classList.toggle('hit', i === end); e.classList.toggle('won', i === end); }); shot(420, .16, .7, 'lowpass'); shot(2300, .05, .22);
}
async function deal(D, era, map, duo, then) {
  busy_ = true; const root = $('meet'); root.classList.add('deal'); $('mtSay').hidden = !D; $('mtSay').classList.remove('bad'); if (D) $('mtSay').textContent = $t('pick_29');
  try {
    const one = (row, a, b, end) => D && a !== b ? spinner(row, a, b, end) : (row.children[end].classList.add('hit', 'won'), null), age = ageOf(era), A = ages[age].in, pair = D && D[0] !== D[1] && ageOf(D[0]) === ageOf(D[1]);      // pair: 年代は同じで、その中の2つだけが食い違った
    if (!calm.matches) { if (pair) { twin(era); $('mtArm').classList.add('spin'); } await Promise.all([pair ? (eras.children[age].classList.add('hit'), one(kinds, A.indexOf(D[0]), A.indexOf(D[1]), A.indexOf(era))) : one(eras, D && ageOf(D[0]), D && ageOf(D[1]), age), duo ? null : one(maps, D?.[2], D?.[3], map)]); if (D) await nap(320); } twin(era);
    if (page !== 'meet' || mode !== 'menu') return; PICK.where(era, map, duo); if (!calm.matches) { shot(260, .30, .8, 'lowpass'); await nap(D ? 1450 : 620); } if (page !== 'meet' || mode !== 'menu') return; root.classList.add('dash'); await new Promise(r => { const t = setTimeout(r, 1200); PICK.dash(() => { clearTimeout(t); r(); }); });
  } finally { busy_ = false; for (const e of [...eras.children, ...kinds.children, ...maps.children]) e.classList.remove('hit', 'won'); $('mtArm').classList.remove('spin'); root.classList.remove('deal'); then(); requestAnimationFrame(() => root.classList.remove('dash')); }
}

/* ---------- 호출부호 ---------- */
function call(v) { const b = $('mtCall'); b.hidden = !v; if (!v) return; const L = $('mtCalls'); if (!L.children.length) L.append(...on.calls().map((s, i) => { const e = make('button', '', s); e.type = 'button'; e.onclick = () => { on.name?.(s, i); call(false); }; return e; })); for (const e of L.children) press(e, e.textContent === on.mine()); $('mtName').value = on.mine(); if (!touch) L.querySelector('[aria-pressed=true]')?.focus({ preventScroll: true }); }
$('mtCallX').onclick = () => call(false); $('mtCall').onclick = e => { if (e.target === $('mtCall')) call(false); };
$('mtName').onchange = () => { on.name?.($('mtName').value, -1); $('mtName').value = on.mine(); }; $('mtName').onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') { $('mtName').blur(); call(false); } };
/* 싸우는 법。함께 출격か、手だけで飛ぶ 맞대결か、どの時代かで中身が違う。[絵, 文] */
function howTo() {
  if (!hall_) return [['mate', 'html_1'], ['armor', 'html_52'], ['rally', 'html_53']]; const R = hall_.rule || {}, gun = hand_ ? [['sight', 'meet_132'], ['mirror', 'meet_134'], ['rate', 'meet_133']] : [['tail', 'html_2'], ['mirror', 'html_3'], ['deep', 'meet_128']];
  const first = team_ ? [['mate', 'lobby_22']] : []; return R.gap ? [...first, ['rally', 'pick_49'], ['msl', 'pick_51'], ['flow', 'pick_52'], ...gun] : [...first, ['rally', hand_ ? 'meet_131' : 'meet_100'], ...(hall_.load ? [['msl', 'pick_50']] : []), ...gun, ['head', hand_ ? 'meet_135' : 'html_55']];
}
function rule(v) { const b = $('mtRule'); b.hidden = !v; if (!v) return; $('mtRuleHead').textContent = $t(hall_ ? 'html_54' : 'html_51'); $('mtRuleTx').innerHTML = howTo().map(([k, s]) => `<div>${picture(k)}<p>${$t(s)}</p></div>`).join(''); b.firstElementChild.scrollTop = 0; if (!touch) $('mtRuleX').focus({ preventScroll: true }); }
$('mtHow').onclick = () => rule(true); $('mtRuleX').onclick = () => rule(false); $('mtRule').onclick = e => { if (e.target === $('mtRule')) rule(false); };
/* 横へ払うと、隣の年代へ */
{ const v = $('mtStage'); let at = null; v.addEventListener('pointerdown', e => { at = $('meet').classList.contains('ride') || at && !e.isPrimary ? null : { id: e.pointerId, x: PAGE.x(e), y: PAGE.y(e) }; }); v.addEventListener('pointerup', e => { if (at?.id !== e.pointerId) return; const d = PAGE.x(e) - at.x, h = PAGE.y(e) - at.y; at = null; if (Math.abs(d) > 46 && Math.abs(d) > Math.abs(h) * 1.4) { const b = eras.querySelector('[aria-pressed=true]:enabled'); if (b) on.vote?.(last[clamp(+b.dataset.v + (d < 0 ? 1 : -1), 0, ages.length - 1)], null); } }); v.addEventListener('pointercancel', () => { at = null; }); }
return { on, draw, deal, call, wardrobe, strip, card, mapCard, photo, loadTick, get busy() { return busy_; }, reset() { whoKey = lineKey = ''; $('mtCard').key_ = ''; bay.reset(); wardrobe(false); } };
})();
