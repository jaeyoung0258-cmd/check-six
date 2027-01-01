'use strict';
/* ==================================================================
   혼자 기체를 고르는 화면。자유 대전 と、연속 출격 で乗り換える時に使う。見せ方は멀티플레이の기종 화면と同じ
   空(3D)は pick.js、機体の列と札は pickui.js
     SOLO.free(q)   자유 대전。いまの設定を画面に写す(free.js の showFree から)
     SOLO.ride(q)   연속 출격 の乗り換え。q = { L 選べる型, cur 初めに出す型, foe 相手の主力, arms, era 時代の番号(空もその時刻になる), when 年と季節, cards 持っている強化, may やめてもよいか, duo 함께 출격か, tip { 型: 数字に出ない持ち味 } }
                      選んだ型を返す約束。やめた時は null。戦いの途中や結果の画面の上に、空ごと重ねて出す
     SOLO.off()     片付ける(戦いが始まる時、画面を離れる時)
   자유 대전 では、右上の2つの札が、どちらの機体を選ぶかの切り替えになる。押した方が手前へ出る
   맵の釦を押すと、下の列が機体から맵に替わる(S.where)。選べば、機体はそのままで後ろの空が替わる
   ================================================================== */
const SOLO = (() => {
const root = $('hang'), S = { side: 'me', flag: '', where: false, q: null, run: null, busy: false }, land_ = () => prefs.goal !== 'air';
const line = PICKUI.strip($('hgBay').lastElementChild, id => S.run ? S.run.show(id) : FREE.choose(S.side, id));
const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; }, set = (e, s) => { if (e.textContent !== s) e.textContent = s; };
/* 右上の札。f があれば、押して切り替えられる */
function seat(cls, small, name, on, f) { const li = el('li', cls + (on ? ' on' : '')); li.append(el('small', '', small)); if (typeof name === 'string') li.append(el('b', '', name)); else li.append(name); if (f) { li.tabIndex = 0; li.setAttribute('role', 'button'); li.setAttribute('aria-pressed', on); li.onclick = f; li.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); f(); } }; } return li; }
let seatKey = ''; const seats = (key, make) => { if (key === seatKey) return; seatKey = key; const had = document.activeElement?.closest?.('#hgWho li')?.className.split(' ')[0]; $('hgWho').replaceChildren(...make()); if (had) $('hgWho').querySelector('.' + had)?.focus({ preventScroll: true }); };

/* ---------- 자유 대전 ---------- */
$('hgFlag').append(...[['rok', $t('pick_35')], ['red', $t('pick_36')]].map(([v, s]) => { const b = el('button', '', s); b.type = 'button'; b.dataset.v = v; b.onclick = () => { S.flag = v; S.where = false; free(S.q); }; return b; }));
$('hgMaps').append(...MAPS.map((M, i) => PICKUI.mapCard(i, FREE.place))); $('hgMap').onclick = () => { if (S.busy) return; S.where = !S.where; shot(1500, .04, .3); free(S.q); if (!touch) $('hgMaps').querySelector('[aria-pressed=true]')?.focus({ preventScroll: true }); };
function row() { const id = prefs[S.side], far = land_() ? '' : prefs[S.side === 'me' ? 'foe' : 'me'], L = BAY.filter(k => AIRCRAFT[k].side === S.flag); for (const b of $('hgFlag').children) b.setAttribute('aria-pressed', !S.where && b.dataset.v === S.flag); const load = S.q.load; line.show(L, id, far, S.q.arms, true, load && (k => load(k).slice(0, 1).map(PICKUI.loadTick).join(''))); }
function turn(side) { if (S.busy || land_() || S.side === side && !S.where) return; if (S.side !== side) S.flag = ''; S.side = side; S.where = false; shot(1500, .04, .3); free(S.q); }
/* いまの맵。釦の小さな絵と名前、맵を選んでいる間は、下の列と、その場所の一言 */
let place_ = ''; function spot_(q) {
  const i = prefs.map, on = S.where, t = $('hgTell'); $('hgMap').setAttribute('aria-expanded', on); $('hgMap').firstElementChild.style.backgroundPosition = PICKUI.photo(i); set($('hgMap').querySelector('b'), $t('pick_m' + i)); for (const b of $('hgMaps').children) b.setAttribute('aria-pressed', +b.dataset.v === i);
  if (!on) { place_ = ''; return q.land ? t.replaceChildren(el('b', '', SORTIES[prefs.goal]), el('em', '', q.how)) : set(t, q.how); } if (place_ !== 'm' + i) { const L = $('hgMaps'), b = L.children[i]; L.scrollTo({ left: b.offsetLeft - (L.clientWidth - b.offsetWidth) / 2, behavior: place_ && !calm.matches ? 'smooth' : 'instant' }); place_ = 'm' + i; }
  /* 時刻や高度を替えて、その場所の一言が合わなくなった時は出さない。雲のある맵は、雲の上か下かを書く */
  const own = prefs.hour === MAPS[i].hour, over = overDeck(i, prefs.alt), same = over === overDeck(i, MAP_ALT[i]); t.replaceChildren(el('b', '', $t('pick_m' + i)), el('span', '', !own ? HOURS[prefs.hour][2] : deckOf(i) ? $t(over ? 'pick_h3' : 'pick_h5') : $t('pick_h' + i)), el('em', '', own && same ? $t('pick_l' + i) : ''));
}
function free(q) {
  S.q = q; if (page !== 'free' || S.run) return; if (q.land || !S.in) { S.side = 'me'; S.where = false; } S.in = true; const mine = S.side === 'me', id = prefs[S.side], far = prefs[mine ? 'foe' : 'me']; root.className = `pg free${q.land ? ' land' : mine ? '' : ' flip'}${S.where ? ' where' : ''}`; if (S.last !== id) { S.last = id; S.flag = ''; } S.flag ||= AIRCRAFT[id].side;
  if (q.land) { PICK.leave(); sameHour(); } else { const m = skyOf(prefs.map, prefs.hour); if (!PICK.S.on) PICK.enter('hgStage', true); if (PICK.S.map < 0) PICK.world(m); else if (PICK.S.map !== m) PICK.through(() => PICK.world(skyOf(prefs.map, prefs.hour))); PICK.ride(id, far, false, q.arms, S.side); }
  set($('hgTitle'), $t('html_43')); $('hgHome').disabled = false; set($('hgSet'), ''); spot_(q); set($('hgSay'), q.rules); $('hgCount').hidden = true; row();
  seats(['free', S.side, prefs.me, prefs.foe, prefs.goal].join(), () => [seat('me', $t('pick_5'), wa(AIRCRAFT[prefs.me].name), mine && !q.land, q.land ? null : () => turn('me')), q.land ? seat('foe', $t('solo_2'), SORTIES[prefs.goal]) : seat('foe', $t('html_60'), wa(AIRCRAFT[prefs.foe].name), !mine, () => turn('foe'))]);
  PICKUI.card($('hgCard'), id, q.land ? '' : far, q.arms, true, { load: q.load?.(id) }); ready();
}
/* 後燃器を入れて、白く抜けてから飛び始める */
async function launch() { if (S.busy) return; wake(); sameHour(); if (land_() || calm.matches || !PICK.S.on) return start(); S.busy = true; PICK.hot(true); root.classList.add('dash'); shot(700, .10, .5); await nap(640); if (page !== 'free' || mode !== 'menu') return; PICK.through(() => { start(); if (mode === 'menu') { S.busy = false; root.classList.remove('dash'); PICK.hot(false); } }); }
$('hgGo').onclick = () => S.run ? S.run.done() : launch(); $('hgHome').onclick = () => { if (S.run) return S.run.quit?.(); if (!S.busy) swipe(() => goPage('cover')); };
const rules = v => { const b = $('hgRules'), was = !b.hidden; b.hidden = !v; if (touch) return; if (v) [...$('rules').querySelectorAll('[aria-pressed=true]')].find(e => e.offsetWidth)?.focus({ preventScroll: true }); else if (was) $('hgRule').focus({ preventScroll: true }); }; $('hgRule').onclick = () => rules(true); $('hgRulesX').onclick = () => rules(false); $('hgRules').onclick = e => { if (e.target === $('hgRules')) rules(false); };

/* ---------- 연속 출격 ---------- */
function ride(q) {
  const at = performance.now(), was = { me: craft.me?.id, foe: craft.foe?.id, hour: prefs.hour }, mist = $('mist'); let cur = q.cur, open = false;
  return new Promise(ok => {
    const show = id => {
      cur = id; if (open) PICK.ride(id, q.foe, false, q.arms); line.show(q.L, id, '', q.arms, true); PICKUI.card($('hgCard'), id, q.foe, q.arms, true, { tx: q.tip[id] }); set($('hgGo'), $t('runui_159', wa(AIRCRAFT[id].name))); };
    const leave = () => { S.run = RU.ride = RU.pick = RU.quit = RU.drop = RU.sure = null; document.body.classList.remove('picking', 'riding'); };
    const done = async () => { if (!open || S.busy || performance.now() - at < 450) return; S.busy = true; PICK.hot(true); root.classList.add('dash'); shot(700, .10, .5); shot(1400, .16, .4); await nap(calm.matches ? 0 : 640); if (!S.run) return; leave(); ok(cur); };
    const quit = () => { if (!open || S.busy) return; leave(); swipe(() => undo(was)); RU.R = fight?.run || null; ok(null); };
    S.run = { show: id => { if (S.busy) return; if (id !== cur) shot(1500, .04, .3); show(id); }, done, quit: q.may ? quit : null }; S.busy = false; view.f0 = view.f; RU.at = clock; RU.yaw = fight ? sunSide(fight.me.f) : 1; RU.pick = q.L; RU.ride = id => id === cur ? done() : S.run.show(id); RU.sure = done; RU.turn = d => S.run.show(q.L[(q.L.indexOf(cur) + d + q.L.length) % q.L.length]); RU.quit = S.run.quit; RU.drop = () => { leave(); off(); ok(null); }; document.body.classList.add('picking'); $('pad').hidden = true;
    /* いまの空を白く隠し、その間に次の時代の空へ替える。落とされた後なら、壊れた形も直しておく */
    const go = () => {
      mist.style.transition = ''; if (!S.run) { mist.style.opacity = 0; return; } FINALE.drop(); WRECK.reset(); PICK.leave(); PICK.enter('hgStage'); PICK.S.over = true; PICK.world(ERA_MAP[q.era]); open = true; root.className = 'pg run'; root.hidden = false; $('hgGo').disabled = false; $('hgGo').classList.remove('wait'); document.body.classList.add('riding'); set($('hgTitle'), q.may ? $t('html_74') : q.duo ? $t('meet_85') : $t('html_37')); $('hgHome').disabled = !q.may; set($('hgSet'), q.when); set($('hgTell'), ''); $('hgCount').hidden = true;
      seatKey = ''; seats('run', () => [q.cards.length ? seat('me', $t('solo_3'), (e => { e.innerHTML = [...new Set(q.cards)].slice(-6).map(picture).join(''); return e; })(el('span', 'cds'))) : null, seat('foe', $t('solo_4'), wa(AIRCRAFT[q.foe].name))].filter(Boolean)); $('hgWho').classList.toggle('one', !q.cards.length); show(cur); PICK.dawn(); if (!touch) $('hgGo').focus({ preventScroll: true });
    };
    if (calm.matches || document.hidden) go(); else { mist.style.background = '#e9eff0'; mist.style.transition = 'opacity .24s'; mist.style.opacity = 1; setTimeout(go, 260); }
  });
}
/* やめて元の画面へ。空と機体を、重ねる前に戻す */
async function undo(was) { const w = fight; off(true); if (mode === 'menu') return page === 'free' ? goPage('free') : handBack(); if (prefs.hour !== was.hour) setHour(prefs.hour = was.hour); dirty = true; try { await Promise.all([was.me && board('me', was.me), was.foe && board('foe', was.foe)]); } catch (e) { console.error(e); } if (!w || fight !== w) return; fleet([w.us.length, w.them.length]); for (const o of w.all) { stores(o.slot, o.msl ? o.msl.n : -1); showPlane(o.slot, o, 0, true); } dirty = true; }
/* 함께 출격 で相手を待たせている時の、残りの秒数 */
const count = n => { $('hgCount').hidden = n > 10; set($('hgCount'), String(n)); };

/* ---------- 片付け ---------- */
/* plain: 白く抜けずに、そのまま消す  stay: 天気は残す(PICK.leave) */
function off(plain, stay) { rules(false); S.in = S.where = false; if (root.hidden && !PICK.S.over) return; const on = PICK.S.on && (PICK.S.over || page === 'free'), m = $('mist'); root.hidden = true; root.classList.remove('dash'); S.busy = false; if (!on) return; PICK.leave(stay); if (plain || calm.matches) return; m.style.background = '#e9eff0'; m.style.opacity = 1; setTimeout(() => { m.style.transition = 'opacity .5s'; m.style.opacity = 0; setTimeout(() => { m.style.transition = ''; }, 560); }, 50); }
PICK.grip($('hgStage'));
return { S, free, ride, off, count, launch };
})();
