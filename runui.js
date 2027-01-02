'use strict';
/* ==================================================================
   連続出撃の画面。始まりの幕、敵の現れる知らせ、点の表示、エースの名札、強化を選ぶ札、終わりの結果
   決まりごとと数値は run.js
   ================================================================== */
const RU = { R: null, busy: false, pick: null, wait: 0, pops: [], big: null, sense: 0, at: 0, yaw: 0, shown: 0 }, RUNLOG = { best: 0, no: 0, era: 0, kills: 0, runs: 0, aces: [], rides: {}, moves: 0, learn: {}, book: {} };
try { const d = JSON.parse(localStorage.getItem('dogfight-run') || '{}'); for (const k in RUNLOG) if (typeof d[k] === typeof RUNLOG[k] && Array.isArray(d[k]) === Array.isArray(RUNLOG[k])) RUNLOG[k] = d[k]; } catch {}
/* 途中の記録。組が始まるたびに残し、落とされたら消す。画面を閉じたり読み直したりしても、その組の頭から続けられる */
const SPOT_ = { run: 'dogfight-run-spot', daily: 'dogfight-daily-spot' }, SPOT_KEYS = ['seed', 'daily', 'twist', 'great_', 'from', 'era', 'wave', 'no', 'score', 'kills', 'team', 'aces', 'cards', 'order', 'mates', 'time', 'best', 'ride', 'foe', 'foe2', 'drawn', 'by', 'legs', 'legS'];
const keepSpot = w => { if (w.run.duo || w.run.guest) return; try { const R = w.run, d = { v: 1, hp: Math.round(w.me.hp) }; for (const k of SPOT_KEYS) d[k] = R[k]; localStorage.setItem(SPOT_[R.daily ? 'daily' : 'run'], JSON.stringify(d)); } catch {} }, dropSpot = (k = 'run') => { try { localStorage.removeItem(SPOT_[k]); } catch {} };
const readSpot = (k = 'run') => { try { const d = JSON.parse(localStorage.getItem(SPOT_[k]) || 'null'); return d && d.v === 1 && (k !== 'daily' || d.daily === DAILY.today()) && d.no > 0 && d.wave >= 0 && d.wave < 4 && d.era >= 0 && d.cards && Array.isArray(d.order) && d.order.every(id => CARDS[id]) ? d : null; } catch { return null; } };
const saveRun = () => { try { localStorage.setItem('dogfight-run', JSON.stringify(RUNLOG)); } catch {} };
const AI_ = '#ffc61a', PALE = '#e8eeff', num = v => Math.round(v).toLocaleString('en-US'), radioVoice = (who, id) => { if (typeof voice === 'function') voice(who, id); };

/* 札の名前、効き目、絵 */
const CARD_TEXT = {
  fix: [$t('runui_1'), $t('runui_2'), 'M15 5a4.5 4.5 0 0 0-5.9 5.6L4 15.700l4.300 4.300 5.100-5.100A4.500 4.500 0 0 0 19 9l-2.700 2.700-3-.7-.7-3z'],
  mate: [$t('runui_3'), $t('runui_4'), 'M8 3v11M3 11l5-3 5 3M6 15l2-1 2 1M17 9v10M13 16l4-2.500 4 2.500M15.500 20l1.500-.8 1.500.8'],
  armor: [$t('runui_5'), $t('runui_6'), 'M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z'],
  ap: [$t('runui_7'), $t('runui_8'), 'M9 21v-9c0-4 1.500-7 3-9 1.500 2 3 5 3 9v9zM9 15h6'],
  rate: [$t('runui_9'), $t('runui_10'), 'M5 7h8M5 12h14M5 17h8M17 9l3 3-3 3'],
  engine: [$t('runui_11'), $t('runui_12'), 'M12 21c-4 0-6-2.500-6-6 0-4 4-5 4-11 4 2 5 5 4.500 8 1-.5 1.500-1.500 1.500-2.500 2 2 2.500 3.500 2.500 5.500 0 3.500-2.500 6-6.500 6z'],
  light: [$t('runui_13'), $t('runui_14'), 'M5 19c2-9 7-14 14-15-1 7-5 12-12 12M5 19l6-7'],
  suit: [$t('runui_15'), $t('runui_16'), 'M4 16a8 8 0 1 1 16 0M12 16l4-5M12 16h.010'],
  sight: [$t('runui_17'), $t('runui_18'), 'M12 5a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM12 2v5M12 17v5M2 12h5M17 12h5'],
  msl: [$t('runui_19'), $t('runui_20'), 'M20 4l-9 9M20 4l-1 5-9 9-4-4 9-9zM6 14l-3 1 3 6 1-3'],
  flare: [$t('runui_21'), $t('runui_22'), 'M12 8v8M8 12h8M5 5l2 2M19 5l-2 2M5 19l2-2M19 19l-2-2'],
  sense: [$t('runui_23'), $t('runui_24'), 'M2 12c3-5 6-7 10-7s7 2 10 7c-3 5-6 7-10 7s-7-2-10-7zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z'],
  rally: [$t('runui_25'), $t('runui_26'), 'M12 20C6 16 4 13 4 9.500A4 4 0 0 1 12 8a4 4 0 0 1 8 1.500C20 13 18 16 12 20z'],
  hawk: [$t('runui_27'), $t('runui_28'), 'M12 20V9M8 12l4-4 4 4M4 6h16'],
  low: [$t('runui_29'), $t('runui_30'), 'M2 19c2.500-2 4-2 6.500 0s4 2 6.500 0 4-2 7 0M5 12l14-3-5 5z'],
  chain: [$t('runui_31'), $t('runui_32'), 'M12 2l2 6 6-2-3 5 5 3-6 1 1 6-5-4-5 4 1-6-6-1 5-3-3-5 6 2z'],
  head: [$t('runui_33'), $t('runui_34'), 'M2 12h7M6 9l3 3-3 3M22 12h-7M18 9l-3 3 3 3'],
  stab: [$t('runui_35'), $t('runui_36'), 'M12 3v5M9 6l3-3 3 3M12 11l7 5v2l-7-2-7 2v-2zM10 21h4'],
  deep: [$t('runui_37'), $t('runui_38'), 'M12 3v11M8 10l4 4 4-4M4 16c4 5 12 5 16 0'],
  tail: [$t('runui_39'), $t('runui_40'), 'M3 17c4 0 5-3 8-3s4 2 6 0M14 8l5 3-5 3M5 8h9M8 21h8'],
  flow: [$t('runui_41'), $t('runui_42'), 'M12 21a9 9 0 1 1 9-9M12 17a5 5 0 1 1 5-5M12 13a1 1 0 1 1 1-1M17 12l2.500 3 2.500-3'],
  fury: [$t('runui_43'), $t('runui_44'), 'M13 2L5 13h6l-1 9 9-12h-6z'],
  mirror: [$t('runui_45'), $t('runui_46'), 'M20 7H8.500a4.500 4.500 0 0 0 0 9H18M14 12l4 4-4 4'],
  eye: [$t('runui_47'), $t('runui_48'), 'M2 12c3-5 6-7 10-7s7 2 10 7c-3 5-6 7-10 7s-7-2-10-7zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z'],
  breath: [$t('runui_49'), $t('runui_50'), 'M3 8h10a2.500 2.500 0 1 0-2.500-2.500M3 12h15a2.500 2.500 0 1 1-2.500 2.500M3 16h8a2 2 0 1 1-2 2'],
  spare: [$t('runui_51'), $t('runui_52'), 'M4 20l9-9M13 11l4-7 3 3-7 4M4 20l1-4M4 20l4-1M17 15v6M14 18h6']
};
/* 札の絵。金属の板 cards.webp(tools/mint/cards.py)に CARD_TEXT と同じ順で、横に7つずつ並んでいる */
const CARD_ORDER = Object.keys(CARD_TEXT), picture = id => { const i = CARD_ORDER.indexOf(id); return `<i class="cdp" aria-hidden="true" style="background-position:${(i % 7 / 6 * 100).toFixed(3)}% ${(i / 7 | 0) / 3 * 100}%"></i>`; };
/* エースの無線。[原語, 訳] の時は両方出す。honcho は、国連軍の操縦士が腕の立つミグ乗りに付けた呼び名(班長から)。ソ連の操縦士は無線でロシア語を禁じられていたが、とっさにはロシア語が出た */
const ACE = {
  fox: { about: $t('runui_53'), intro: $t('runui_54'), trick: $t('runui_55'), tail: $t('runui_56'), hit: $t('runui_57'), gothim: $t('runui_58'), down: $t('runui_59') },
  honcho: { about: $t('runui_60'), trick: ['Сверху.', $t('runui_61')], intro: ['Вижу «Сейбр». Атакую.', $t('runui_62')], tail: ['Он мой.', $t('runui_63')], hit: ['Чёрт, зацепил!', $t('runui_64')], gothim: ['Горит! Горит!', $t('runui_65')], down: ['Прыгаю!', $t('runui_66')] },
  twinA: { about: $t('runui_67'), trick: $t('runui_68'), pair: $t('runui_69'), intro: $t('runui_70'), tail: $t('runui_71'), hit: $t('runui_72'), down: $t('runui_73'), lone: $t('runui_74'), v: 'A' },
  twinB: { about: $t('runui_67'), trick: $t('runui_75'), pair: $t('runui_69'), intro: $t('runui_76'), tail: $t('runui_77'), hit: $t('runui_78'), down: $t('runui_79'), lone: $t('runui_80'), v: 'B' },
  shade: { about: $t('runui_81'), trick: $t('runui_82'), intro: $t('runui_83'), tail: $t('runui_84'), hit: $t('runui_85'), gothim: $t('runui_86'), down: $t('runui_87') },
  tutor: { about: $t('runui_88'), trick: $t('runui_89'), intro: $t('runui_90'), tail: $t('runui_91'), hit: $t('runui_92'), gothim: $t('runui_93'), down: $t('runui_94') }
};
for (const k in ACE) ACE[k].name = ACES[k].name;
const COME = { front: $t('runui_95'), side: $t('runui_96'), high: $t('runui_97'), low: $t('runui_98'), under: $t('runui_99'), behind: $t('runui_100'), split: $t('runui_101'), far: v => $t('runui_212', v) };

/* 人の名前の後ろの助詞。a は子音で終わる時 */


/* ---------- 始める、続ける ---------- */
const eraName = E => $t('runui_102', E.year, E.season);
/* 時代の幕。空、年、2機を別々の絵で重ね、少しずつずらして動かす(絵は tools/title.py)。V: [自分の型, 相手の型]。右を向く機体を左に、左を向く機体を右に置き、向き合わせる
   hour は、これから戦う空の時刻。絵が届いていない間は、字だけを出しておく */
const ERA_PIC = {}, eraPic = f => ERA_PIC[f] || (ERA_PIC[f] = (() => { const m = new Image(); m.src = at(f); m.decode?.().catch(() => {}); return m; })());
/* 斜め前から見た機体。to: 'r' 右向き 'l' 左向き(tools/title.py planes) */
const sideArt = (id, to) => at(`side/${id}${(AIRCRAFT[id].side === 'rok') === (to === 'r') ? '' : `-${to}`}.webp`);
const eraArt = (E, V = []) => [`era/${E.hour || 'noon'}.webp`, `era/${E.year}-${E.hour || 'noon'}.webp`, ...V.map(id => `side/${id}.webp`)], warmEra = (E, V) => { if (!SLIM) for (const f of eraArt(E, V)) eraPic(f); };
function curtain(on, E, sub, V) {
  const c = $('curtain'), was = c.classList.contains('on'); if (E && !SLIM) {
    const [sky, yr] = eraArt(E), put = (id, f) => { const m = $(id), ok = () => m.dataset.f === f && m.classList.add('in'); m.className = ''; m.dataset.f = f; eraPic(f); m.onload = ok; m.src = at(f); if (m.complete && m.naturalWidth) ok(); };
    put('ctSky', sky); put('ctYear', yr); c.dataset.hour = E.hour || 'noon'; $('ctWhen').innerHTML = `<b>${E.year}</b><span>${E.season}</span>`; $('ctWhat').textContent = sub;
    const east = id => AIRCRAFT[id].side === 'rok', flip = V && !east(V[0]) && east(V[1]), L = V ? flip ? [V[1], V[0]] : V : []; for (const k of [0, 1]) { const id = L[k], foe = !!V && id === V[1] && (V[0] !== V[1] || k === 1), e = $(k ? 'ctR' : 'ctL'); e.hidden = !id; if (!id) continue; const f = `side/${id}.webp`, q = e.firstElementChild; put(k ? 'ctRp' : 'ctLp', f); q.classList.toggle('turn', east(id) === !!k); q.style.setProperty('--pic', `url(${at(f)})`); const b = k ? e.lastElementChild : $('ctMe'); b.textContent = wa(AIRCRAFT[id].name); b.className = foe ? 'foe' : ''; } if (!V) $('ctMe').textContent = '';
    if (!was) { c.classList.remove('on', 'off'); void c.offsetWidth; }
  }
  c.classList.toggle('on', on); c.classList.toggle('off', !on && was); c.setAttribute('aria-hidden', !on);
}
const nap = ms => new Promise(r => setTimeout(r, ms)), NO_KIT = $t('runui_106');
async function boardEra(R) { const E = eraOf(R), foe = foeOf(R); lend({ me: E.me, foe, skill: 'rookie', start: 'front', alt: E.alt, arms: E.arms, hour: hourOf(R) }); await Promise.all([board('me', E.me), board('foe', foe), R.foe2 && needKit(R.foe2)]); for (const q of Object.values(RAIDS)) if (q.eras.includes(R.era) && !heavies[q.type]) heavies[q.type] = heavyKit(q.type); }
/* 次の組と次の時代に出る形を、間を空けて1つずつ読んでおく */
let aheadOf = 0;
async function fetchAhead(R) { const me = ++aheadOf, E = eraOf(R), nx = ERAS[R.era + 1]; if (nx && R.wave > 1) warmEra(nx, [nx.me, ...nx.or, ...(nx.mix[0] || [nx.foe])]); const L = [...(E.mix[R.wave + 1] || [E.foe]), ...(R.wave > 1 && nx ? [nx.me, ...nx.or, ...(nx.mix[0] || [nx.foe])] : []), ...(!SLIM && !nx && R.wave > 1 ? PARADE.rides(R) : [])]; for (const id of new Set(L)) { if (!kits[id]) await nap(1400); if (me !== aheadOf || !fight?.run) return; await needKit(id).then(k => { WRECK.prep(k); WRECK.send(k); }).catch(() => {}); } }
/* era から始める。後の時代から始める時は、飛ばした分の札を2枚ずつ持って出る */
async function startRun(era = 0, spot = null, plan = null) {
  if (RU.busy && !RU.drop) return; RU.busy = true; if (spot) era = Math.min(spot.era, ERAS.length - 1); const R = RU.R = newRun(plan ? plan.seed : (Math.random() * 2 ** 31) | 0, era); if (plan) Object.assign(R, { daily: plan.d, twist: plan.twist, ride: plan.ride, mates: plan.twist === 'wing' ? 1 : 0 }); if (spot) { for (const k of SPOT_KEYS) if (spot[k] !== undefined) R[k] = spot[k]; if (!AIRCRAFT[R.foe]) R.foe = ''; if (!AIRCRAFT[R.foe2]) R.foe2 = ''; } RU.drop?.(); redraw(R, 4); RU.pick = RU.big = null; RU.pops = []; RU.shown = 0; $('cards').hidden = true; document.body.classList.remove('picking');
  if (!RUNLOG.runs && !era && !spot && !plan) Object.assign(R, { foe: ERAS[0].mix[0][0], foe2: '', drawn: R.no });      // 初めての人の最初の相手は、いつも同じ型
  RU.shown = R.score; if (era && !spot) { const L = Object.keys(CARDS).filter(k => !['fix', 'mate'].includes(k)); for (let i = 0; i < era * 2; i++) { const id = L.splice(Math.floor(R.rnd() * L.length), 1)[0]; R.cards[id] = 1; R.order.push(id); } R.no = era * 4; }
  if (!spot && !plan) { R.ride = await askRide(R, true); if (RU.R !== R) { if (!RU.R || RU.R === fight?.run) RU.busy = false; return; } } SNAP.reset(); if (!spot) dropSpot(plan ? 'daily' : 'run'); const E = eraOf(R);      // 途中の記録は、機体を選び終えて本当に出る時に消す
  curtain(true, { ...E, season: seasonOf(R), hour: hourOf(R) }, plan ? $t('runui_103', DAILY.TWISTS[plan.twist][1]) : R.era ? $t('runui_104') : $t('runui_105'), [E.me, foeOf(R)]); wake(); stingReady(); eraPic('cards.webp');
  try { await Promise.all([boardEra(R), nap(1100)]); if (RU.flown) await PORT.rest(); if (RU.R !== R) return; RU.flown = true; begin(nextWave(R, null, PLACES[E.at])); if (spot) fight.me.hp = fight.rt.hp = clamp(spot.hp || 100, 30, 100); hail(fight); keepSpot(fight); } catch (e) { console.error(e); if (RU.R === R) { if (mode === 'menu') handBack(); UI.notice(NO_KIT); } } finally { if (RU.R === R) { RU.busy = false; setTimeout(() => curtain(false), 60); } }
}
/* 画面と操縦はそのまま、戦いの中身だけを次の組に替える */
function joinWave(w) {
  STAT(`wave-${w.run.no - w.run.from * 4 + 1}`); if (!w.run.wave) STAT(`era-${eraOf(w.run).year}`);
  CLIP.keep(fight); REEL.keep(fight); WRECK.carry(w);
  RUSH.begin(w);
  fight = w; know = w.know; overT = hitMark = downT = newT = markT = 0; for (const o of w.all) o.p.sight.gate = 1.3; fleet([w.us.length, w.them.length]); convoy(w.wards); GROUND.begin(w); for (const s of ['foe', 'f2', 'f3', 'f4']) { trails[s] = []; soot[s] = []; } fitWas = { ...w.me.fit }; ammoShown = -1; armShown = ''; duo = duoWas = ''; duoT = 1; showDuo(); cue = { ok: 0, why: '', t: 0 };
  hint = { id: '', kase: '', t: 0, since: 0, jobs: null }; showHint(); Object.assign(once, { msl: 0, flare: 0 }); for (const o of w.all) { shelve(o); showPlane(o.slot, o, 0, true); } showOrder(); tuneSound(prefs.me, prefs.foe); if (!w.net) hail(w); keepSpot(w); fetchAhead(w.run);
}
/* 동반 출격 と、そこでひとりになった後の出直し(run.js の trips)。同じ時代のままなので、替えるのは次の相手の形と、空の時刻だけ。幕を下ろして、その間に読む
   w: いま終わった出撃。敵を残して戻ったなら、残った中の先頭の型を foe の席に置く  ok(): まだ続けてよいか。読み終えて、続けてよければ true */
const upLine = (R, w) => w.back ? $t('runui_209', w.them.filter(o => o.alive).length) : R.wave === 3 ? $t('runui_138').trim() : !R.wave && R.era >= ERAS.length ? $t('runui_146') : $t('runui_210', R.leg + 1);
async function turnround(R, w, ok) {
  const E = eraOf(R), g = foeOf(R), f = w.back && w.them.find(o => o.alive)?.type || g, hour = hourOf(R); curtain(true, { ...E, season: seasonOf(R), hour }, upLine(R, w), [E.me, f]); await nap(420); if (!ok()) return false; if (!SLIM) PARADE.off();
  await Promise.all([needKit(f), R.foe2 && needKit(R.foe2), nap(1100)]); if (!ok()) return false; prefs.foe = f; await board('foe', f); if (hour !== prefs.hour) setHour(prefs.hour = hour); return ok();
}
/* 敵を残して、みなが戻った。札は無しで、同じ組へもう1度出る */
function goAgain(R, w) { RU.wait = 0; relaunch(R, w); return R.duo ? MEET.picked(R, false) : nextUp(R, w, false); }
/* 敵が現れたことを知らせる */
function hail(w) {
  const S = w.spec, me = w.me, d = norm(sub(w.them[0].pos, me.pos)), c = clockOf(me, d), n = w.them.length, L = w.them.filter(o => o.ace), A = L.length && ACE[L[0].ace], where = S.in === 'split' ? COME.split : S.in === 'front' ? COME.front : S.in === 'far' ? COME.far(U.dist(w.bvr).replace(/\.0(?=\D)/, '')) : S.in === 'side' ? $t('runui_107', c) : S.in === 'behind' ? COME.behind : $t('runui_108', c, COME[S.in]);
  RU.big = w.rt.hush ? { a: $t('run_30'), b: $t('runui_109'), t: 14, c: GOLD, hush: 1 } : A ? { a: L.length > 1 && A.pair || A.name, b: $t('runui_110', wa(L[0].p.name)), d: A.about, t: 5, c: '#ff8a96', ace: 1 } : { a: wa(rollOf(w.them)), b: where, t: 2.6, c: INK }; if (S.raid) RU.big = S.raid.flee ? { a: $t('runui_111', wa(AIRCRAFT[S.raid.type].name)), b: $t('runui_112'), t: 3.8, c: GOLD } : S.raid.hug ? { a: $t('runui_113', S.raid.n), b: $t('runui_114'), t: 3.8, c: GOLD } : { a: $t('runui_115', S.raid.n), b: $t('runui_116', n), t: 3.4, c: GOLD }; feed = []; shot(1300, .10, .5);
  if (w.again) w.rt.hello = w.rt.hello2 = 1; if (A && !w.again && ACEIN.begin(w)) { RU.big = null; view.open = 0; } else if (A) radioVoice('ctl', 'ace'); else if (S.raid) radioVoice('ctl', ['more', 'low']); else if (typeof waveCall === 'function') radioVoice('ctl', waveCall(w, n, c)); if (RU.big && (encore(w) || w.bvr)) RU.big.t += Math.max(0, view.open - .5);      // 隊形を見せている間は計器を出さないので、その分だけ長く
}

/* ---------- 戦闘中 ---------- */
/* 時間の進み。札を選ぶ間はほとんど止め、육감が効いた時はゆっくりにする */
function runPace(dt) { if (RU.pick) return .035; if (ACEIN.on) return .16; if (RU.sense > 0) { RU.sense -= dt; return calm.matches ? 1 : .30; } return 1; }
function runFrame(dt) {
  const w = fight, R = w.run; RU.shown += (R.score - RU.shown) * (1 - Math.exp(-dt * 7)); if (Math.abs(R.score - RU.shown) < 1) RU.shown = R.score; if (RU.big && (RU.big.t -= dt) <= 0) RU.big = null;
  if (w.back && !w.over && !RU.busy) { if ((RU.wait += dt) > 2.1) goAgain(R, w); } else if (w.cleared && !w.over && !RU.pick && !RU.busy) { RU.wait += dt; if (RU.wait > (w.spec.ace ? 3.4 : 1.9) && (w.me.alive || R.duo)) { if (!SLIM && !R.duo && R.wave === 3 && R.era === ERAS.length - 1) PARADE.show(w, openCards); else openCards(); } } else if (!RU.pick) RU.wait = 0;
}
function runEvent(e) {
  const w = fight, R = w.run;
  if (e.what === 'score') { if (RU.big?.hush) RU.big = null; const [a, ...more] = e.L; if (e.mine) { SNAP.want(e.L.reduce((s, q) => s + q[1], 0)); STAT('kill'); } pop(e.mine && !e.o.ward && !e.o.ace ? [$t('runui_117'), a[1], 'kill'] : e.o.ace ? [a[0], a[1], 'ace'] : a, e.mine ? 1 : 0, 0, e.mine ? e.link : 0); if (e.mine) e.o.ward ? award('first') : medalKill(w, e.o, e.how, e.r); more.filter(q => q[2] !== 'link').forEach((q, i) => pop(q, 0, .16 + .1 * (i + 1))); if (e.mine && e.link > 1) { shot(1500 + 220 * e.link, .16, .5); radioVoice('ctl', e.link > 5 ? 'kill9' : 'kill' + e.link); } if (e.o.ace) { RU.big = { a: $t('runui_118', ACE[e.o.ace].name), b: w.them.some(o => o.alive) ? $t('runui_119') : '', t: 3, c: GOLD }; } else if (w.them.filter(o => o.alive).length === 1 && w.them.length > 2) tellFeed($t('runui_120'), PALE, 4); return; }
  if (e.what === 'awake') { if (RU.big?.hush) RU.big = null; if (e.n) say(e.n > 1 ? $t('runui_121') : $t('runui_122'), GOLD, 2.2); return; }
  if (e.what === 'clear') setTimeout(dyeCheck, 900);      // 組が片付いた所で、新しく開いた塗装を知らせる
  if (e.what === 'saved') { shot(1700, .07, .5); return say($t('runui_125', e.by.nick), SKY, 2); }      // 人と組んでいる時(duo.js)
  if (e.what === 'rescue') { pop([$t('runui_126'), 120], 0); shot(1700, .07, .5); return; }
  if (e.what === 'clear') { const won = e.L.length > 0; if (w.me.alive) medalEnd(w, won); if (e.n) say($t('runui_127', e.n), PINK, 3); e.L.forEach((q, i) => pop(q, i === 0 ? 1 : 0, .35 + .14 * i)); if (won) radioVoice('ctl', w.spec.ace ? 'acedown' : 'clear'); return; }      // 爆撃機を残してみなが戻った時(run.js の allOut)は、点も掛け声も無い
  if (e.what === 'home') { if (e.o !== w.me) return tellFeed($t('runui_206', e.o.nick), SKY, 5); radioVoice('ctl', 'home'); if (!e.last) downT = 3.2; return; }      // 먼저 돌아감。残った仲間の画面へ、すぐに移る(meet.js の cam_)
  if (e.what === 'back') { RU.big = { a: $t('runui_208'), b: $t('runui_209', e.n), t: 2.6, c: GOLD }; return; }
  if (e.what === 'talk') { const A = ACE[e.who], L = A[e.id]; if (!L) return; if (e.id === 'intro' && RU.big?.ace) { RU.big.b = Array.isArray(L) ? `“${L[0]}”` : `“${L}”`; RU.big.d = Array.isArray(L) ? L[1] : A.about; RU.big.t = Math.max(RU.big.t, 3.4); } else tellFeed(`${A.name}: ${Array.isArray(L) ? `${L[0]} (${L[1]})` : L}`, '#ff8a96', 6); return radioVoice(e.who, `${e.id}${A.v && e.id !== 'lone' ? A.v : ''}`); }
  if (e.what === 'sense') { RU.sense = 1.15; shot(240, .5, .7, 'lowpass'); return say($t('runui_128'), GOLD, 1.6); }
}
const agePops = dt => { for (const p of RU.pops) p.t += dt; RU.pops = RU.pops.filter(p => p.t < p.life); };
const POP = 1.25;                              // 大きな字を見せる秒数
const pop = ([s, v, kind], big, wait = 0, n = 0) => { if (big) { const q = RU.pops.filter(p => p.big).pop(); if (q) wait = Math.max(wait, .85 - q.t); } const same = !big && RU.pops.find(p => p.s === s && p.t < 1); if (same) { same.v += v; return; } if (big) setTimeout(() => { if (mode === 'fight') stinger(kind === 'kill' ? n > 2 ? 'kill3' : n > 1 ? 'kill2' : 'kill1' : kind === 'ace' ? 'kill3' : 'clear'); }, Math.max(0, wait) * 1000); RU.pops.push({ s, v, big, n, t: -wait, life: big ? POP : 2.3 }); const small = RU.pops.filter(p => !p.big); if (small.length > 5) RU.pops.splice(RU.pops.indexOf(small[0]), 1); };
/* 落とした時の大きな字。叩きつけるように縮んで止まり、傾いた向きへ抜けていく。その下に、点の内訳を並べる */
const popY = () => { const y = CY - Math.max(H < 480 ? 92 : 128, gaugeR() * (slimW() ? 1.42 : .86)); return slimW() ? Math.max(y, 104) : y; };
/* 点の内訳は、広い画面では左上の点の脇に積む。真ん中に積むと、次の敵を隠すため */
const popSide = () => !slimW() && !fight.net && W >= (H < 480 ? 760 : 1000), popX = () => flat_() ? hurtSpot()[0] + (fight.me.hp < 99.5 ? 36 : -16) : SL + 236;
function drawPops() {
  const slim = slimW(), low = H < 480, z = slim ? 48 : low ? 42 : 72; let y = popY();
  const top = RU.pops.filter(p => p.big && p.t >= 0).pop(); for (const p of RU.pops) if (p === top) {
    const u = p.t, out = clamp((u - POP + .2) / .2, 0, 1), k = calm.matches ? 1 : 1 + .35 * (1 - smooth(u / .11)); g.globalAlpha = 1 - out; const q = big(p.s, CX, y, z * k, { w: (W - 34) * k, d: p.c || BLU }); if (u > .10) { const t = [p.n > 1 ? `×${p.n}` : '', p.v ? `+${p.v}` : ''].filter(Boolean).join('  '); text(t, CX, y + q * .5 + (slim ? 15 : 20), slim ? 19 : 26, { c: GOLD, b: 1 }); } g.globalAlpha = 1;
  }
  const side = popSide(), sx = side ? popX() : 0; if (side) y = low ? 21 : 34; else { if (!top && H < 360 && fight.run && RU.big) return; y += z * .31 + (slim ? 38 : 50); } for (const p of RU.pops) if (!p.big && p.t >= 0) { const u = p.t, a = clamp(Math.min(u / .08, (p.life - u) / .4), 0, 1), dx = calm.matches ? 0 : -(1 - smooth(u / .14)) * 24; g.globalAlpha = a; if (side) { const z2 = low ? 13 : 15, t = `+${p.v}`; text(t, sx + dx, y, z2 + 1, { a: 'left', b: 1, c: GOLD }); const w_ = g.measureText(t).width; text(p.s, sx + dx + w_ + 7, y, z2, { a: 'left', f: KR }); } else text(`${p.s} +${p.v}`, CX + dx, y, slim ? 13 : 15, { f: KR }); g.globalAlpha = 1; y += slim || side && low ? 17 : 21; }
}
/* 左上:点、時代と組の進み、残っている機体。中央の上:エースの体力 */
const bestOf = R => R.daily ? DAILY.LOG.d === R.daily ? DAILY.LOG.best : 0 : RUNLOG.best;
function drawRun() {
  const w = fight, R = w.run, E = eraOf(R), slim = slimW(), low = H < 480, x = SL + (slim ? 14 : 26), past = R.era >= ERAS.length, z = slim || low ? 21 : 28, y = slim || low ? 27 : 36; text(num(RU.shown), x, y, z, { a: 'left', b: 1, c: R.score > bestOf(R) && bestOf(R) ? GOLD : INK });
  const y2 = y + z * .5 + (slim || low ? 11 : 15), s2 = slim || low ? 14.5 : 18, yr = past ? $t('runui_129') : String(E.year); text(yr, x, y2, past ? 13 : s2, { a: 'left', f: past ? KR : NUM }); let px = x + g.measureText(yr).width + 10;
  for (let i = 0; i < 4; i++) { const on = i < R.wave || i === R.wave && w.cleared, now = i === R.wave && !w.cleared, bw = i === 3 ? 20 : 13, bh = 3; board_(px - 1, px + bw + 1, y2, bh + 2, DIM); board_(px, px + bw, y2, bh, i === 3 ? on || now ? RED : 'rgba(255,90,105,.5)' : on ? INK : now ? GOLD : 'rgba(242,255,244,.34)'); px += bw + 4; }
  const A = w.them.filter(o => o.ace); if (A.length && !w.cleared && !(RU.big && RU.big.t > 1.2) && !RU.pops.some(p => p.big && p.t >= 0)) aceBars(w, A, slim, low);
  drawPops(); if (RU.big && !RU.pops.some(p => p.big && p.t > 0)) {
    const B = RU.big, T = B.T || (B.T = B.t), u = T - B.t, a = clamp(B.t / .3, 0, 1), q = calm.matches ? 1 : smooth(u / .16), by = bigY(), z = slim || low ? 36 : 52, dx = 0; g.globalAlpha = Math.min(q, a); big(B.a, W / 2 + dx, by, z, { c: B.c === INK || B.ace ? '#fff' : B.c, d: B.ace ? REDD : BLU, w: W - 34 });
    if (u > .12 && B.t > .25) { let y3 = by + (slim ? 31 : low ? 30 : 42); if (B.b) y3 += lines2(B.b, W / 2, y3, slim ? 15 : low ? 14.5 : 17, { c: '#fff' }) || (slim ? 52 : 60); if (B.d) text(B.d, W / 2, y3 + 2, slim ? 13.5 : 15.5, { f: KR, c: PALE }); } g.globalAlpha = 1;
  }
}
/* エースの名前と体力。いつもは真ん中の上。동반 출격 では、そこに仲間の名前と体力が並ぶので、その下へ。横にした電話では高さが無いので、名前と体力を1行に */
function aceBars(w, A, slim, low) {
  const duo = !!w.net?.duo, n = A.length, tone = o => o.alive ? '#ff9aa2' : '#aebbe0', life = (o, x, y, bw) => { const v = o.alive ? clamp(o.hp / 100, 0, 1) : 0; board_(x - 1, x + bw + 1, y, 5, DIM); if (v > 0) board_(x, x + bw * v, y, 3, RED); };
  if (duo && flat_()) {
    const z = 13.5, y = 63, gap = 20, L = SL + 194, R = W - SR - 74; g.font = `700 ${z}px ${KR}`; const N = A.map(o => g.measureText(ACE[o.ace].name).width + 9), rest = N.reduce((s, v) => s + v, 0) + gap * (n - 1), bw = clamp((Math.min(R - L, 330) - rest) / n, 40, 190), all = rest + bw * n; let x = clamp(W / 2 - all / 2, L, Math.max(L, R - all));
    A.forEach((o, i) => { text(ACE[o.ace].name, x, y, z, { a: 'left', f: KR, w: 700, c: tone(o) }); life(o, x + N[i], y + 1, bw); x += N[i] + bw + gap; }); return;
  }
  const bw = slim || low ? n > 1 ? low ? 120 : 150 : 240 : n > 1 ? 200 : 340, by = slim ? 112 + (duo ? 22 + MEET.rowsH() : 0) : 46; A.forEach((o, i) => { const bx = W / 2 + (i - (n - 1) / 2) * (bw + 22); text(ACE[o.ace].name, bx, by - 11, slim ? 13.5 : 16, { f: KR, w: 700, c: tone(o) }); life(o, bx - bw / 2, by + 3, bw); });
}
const bigY = () => slimW() ? clamp(thumbY() - 116, 104, 164) : H < 480 ? 84 : Math.max(H * .21, 150);
/* 大きな見出しが出ている間、相手の札を重ねない場所 [中心x, 中心y, 半幅, 高さ] */
const titleBox = () => { if (!fight?.run || !RU.big || RU.big.t < .25) return null; const slim = slimW(), by = bigY(); return [W / 2, by + (slim ? 24 : 30), slim ? W / 2 : 330, slim ? 116 : 150]; }, underTitle = (x, y) => { const T = titleBox(); return !!T && Math.abs(x - T[0]) < T[2] + 40 && Math.abs(y - T[1]) < T[3] / 2 + 16; };
/* 撃墜の大きな字と点の内訳が出ている所。相手の札はそこへ重ねない */
const underPop = (x, y) => { const b = RU.pops.some(p => p.big && p.t >= 0), n = popSide() ? 0 : RU.pops.filter(p => !p.big && p.t >= 0).length; if (!b && !n) return false; const y0 = popY(); return Math.abs(x - CX) < 130 && y > y0 + (b ? -50 : 28) && y < y0 + (n ? (H < 480 ? 74 : 88) + n * 21 : 76); };
const runTop = () => { const w = fight; return w.them.some(o => o.ace) && !w.cleared ? slimW() ? 32 : 30 : 0; };       // エースの体力の分だけ、下の知らせを下げる
/* 出撃の見出し。隊形を見せている間だけ。年は機体の後ろの空に立っている(letters.js) */
function openingWords(name, sub) {
  const slim = slimW(), low = H < 480, x = SL + (slim || low ? 18 : 44), u = OPEN - view.open, a = clamp((view.open - .5) / .3, 0, 1), dx = 0, z = slim ? 44 : low ? 38 : 66, y = slim ? H - 246 : H - (low ? 62 : 118);
  g.globalAlpha = Math.min(a, smooth((u - .15) / .25)); big(name, x + dx, y, z, { a: 'left', w: W - 2 * x }); if (sub && u > .3) plate(sub, x - 2 + dx, y + z * .31 + (slim || low ? 20 : 27), slim || low ? 15 : 18, { a: 'left' }); g.globalAlpha = 1;
}
const runOpening = () => { const R = fight.run, f = rollOf(fight.them); openingWords(fight.me.p.name, encore(fight) ? $t('runui_211', R.leg + 1, f) : $t('runui_130', eraOf(R).year, seasonOf(R), f)); };

const freeOpening = () => openingWords(fight.me.p.name, $t('runui_203', $t('pick_m' + Math.max(0, fight.map)), rollOf(fight.them)));

/* ---------- 強化の札 ---------- */
function openCards() {
  const w = fight, R = w.run, next = R.wave === 3 ? ERAS[R.era + 1] : null; RU.pick = deal(R, w.me); RU.at = clock; view.f0 = view.f; RU.yaw = sunSide(w.me.f); held.clear(); release(); letGo({ pointerId: stick.id }); openMoves(false); $('pad').hidden = true; document.body.classList.add('picking');
  $('cdHead').textContent = next ? $t('runui_131') : R.wave === 3 && R.era === ERAS.length - 1 && !(!SLIM && PARADE.S.on) ? $t('runui_132', ERAS[R.era].year) : $t('runui_133'); const hp = Math.round(w.me.hp), n = w.us.filter(o => o !== w.me && o.alive).length;
  $('cdSub').textContent = `${next ? next.or.length ? `${$t('runui_134', eraName(next))} ` : `${$t('runui_135', eraName(next), wa(AIRCRAFT[next.me].name))} ` : R.wave === 3 ? $t('runui_136') : ''}${next ? $t('runui_137') : `${R.wave === 2 ? $t('runui_138') : ''}${plain(R) ? $t(w.me.alive || w.me.home ? 'runui_204' : 'runui_205') : $t('runui_142', hp, n ? $t('runui_141', n) : '')}`}`;
  $('cdList').innerHTML = RU.pick.map((id, i) => `<button type="button" data-id="${id}">${picture(id)}<span><b>${CARD_TEXT[id][0]}${has(R, id) ? ` <i>${$t('runui_143', has(R, id) + 1)}</i>` : ''}</b><em>${CARD_TEXT[id][1]}</em></span><kbd>${i + 1}</kbd></button>`).join('');
  $('cdHave').innerHTML = R.order.filter(id => id !== 'fix' && id !== 'mate').map(id => `<span title="${CARD_TEXT[id][0]}">${picture(id)}</span>`).join(''); for (const b of all('#cdList button')) b.onclick = () => takeCard(b.dataset.id, b); $('cards').classList.remove('took'); $('cards').hidden = false; if (!touch) $('cdList').querySelector('button')?.focus({ preventScroll: true }); shot(900, .2, .4);
}
/* 選んだ札だけを灯して、すぐに引っこめる。その間も戦いは動き出している */
function shutCards(id, b) { const c = $('cards'), L = [...all('#cdList button')]; b ||= L.find(q => q.dataset.id === id); if (calm.matches || !b) { c.hidden = true; return; } for (const q of L) q.classList.toggle('got', q === b); c.classList.add('took'); UI.tap('go'); snd('tink2', { v: .5, rate: .72 }); setTimeout(() => { if (c.classList.contains('took')) { c.hidden = true; c.classList.remove('took'); } }, 500); }
/* 指を離し損ねた連打で選んでしまわないよう、出てから少しの間は受け付けない */
async function takeCard(id, from) {
  if (!RU.pick || clock - RU.at < .45 || RU.busy) return; const w = fight, R = w.run, prev = w; RU.busy = true; R.great_ = (R.great_ || 0) + (w.rush?.n.slip || 0); RU.pick = null; shutCards(id, from); document.body.classList.remove('picking'); if (touch) $('pad').hidden = false; shot(700, .10, .5); shot(1400, .16, .4); const change = choose_(R, id, w); if (id === 'mate') { tellFeed($t('runui_144'), SKY, 4); radioVoice('w2', 'join'); }
  if (R.duo) return MEET.picked(R, change);      // 相手も選び終えたら、いっしょに次の組へ
  return nextUp(R, prev, change);
}
/* 選び終えた後、次の組の世界を作って続ける。seat: 時代が替わり、機体はもう選んである */
async function nextUp(R, prev, change, seat) {
  RU.busy = true; try {
    if (change) { if (!seat) R.ride = R.daily ? DAILY.plan(R.daily).rides[Math.min(R.era, ERAS.length - 1)] : await askRide(R); if (fight !== prev || RU.R !== R) return; const E = eraOf(R); curtain(true, { ...E, season: seasonOf(R), hour: hourOf(R) }, $t('runui_145', wa(AIRCRAFT[E.me].name)), [E.me, foeOf(R)]); radioVoice('ctl', ERAS[R.era]?.or.length ? 'ride' : 'change'); await nap(420); await Promise.all([boardEra(R), nap(1300)]); if (fight !== prev || RU.R !== R) return; begin(nextWave(R, null, PLACES[E.at])); hail(fight); keepSpot(fight); setTimeout(() => curtain(false), 60); }
    else if (plain(R)) { if (!await turnround(R, prev, () => fight === prev && RU.R === R)) return; begin(nextWave(R, prev, PLACES[eraOf(R).at], prev.back ? prev.left || leftOf(prev) : null), true); fetchAhead(R); hail(fight); setTimeout(() => curtain(false), 60); }
    else { const f = foeOf(R), hour = hourOf(R), turn = R.wave === 0 && (hour !== prefs.hour || !SLIM && PARADE.S.on); if (turn) { curtain(true, { ...eraOf(R), season: seasonOf(R), hour }, $t('runui_146')); await nap(420); if (!SLIM) PARADE.off(); } await Promise.all([needKit(f), R.foe2 && needKit(R.foe2)]); if (fight !== prev || RU.R !== R) return; prefs.foe = f; await board('foe', f); if (turn) { setHour(prefs.hour = hour); setTimeout(() => curtain(false), 200); } joinWave(nextWave(R, prev)); if (R.wave === 0) RU.big = { a: $t('runui_129'), b: $t('runui_147'), t: 3.4, c: GOLD }; }
  } catch (e) { console.error(e); if (RU.R !== R) return; toMenu(); UI.notice(NO_KIT); curtain(false); } finally { if (RU.R === R) RU.busy = false; }
  view.shake = 0; cv.focus({ preventScroll: true });
}
function cardKey(e) { if (!SLIM && PARADE.key(e)) return true; const n = /^(Digit|Numpad)([1-4])$/.exec(e.code); if (n && RU.pick?.[n[2] - 1]) (RU.ride || takeCard)(RU.pick[n[2] - 1]); else if (RU.ride && /^Arrow(Left|Right|Up|Down)$/.test(e.code)) RU.turn(/Left|Up/.test(e.code) ? -1 : 1); else if (e.code === 'ArrowLeft' || e.code === 'ArrowUp' || e.code === 'ArrowRight' || e.code === 'ArrowDown') { const L = [...all('#cdList button')], i = L.indexOf(document.activeElement), d = /Left|Up/.test(e.code) ? -1 : 1; L[(i + d + L.length) % L.length].focus(); } else return false; e.preventDefault(); return true; }
/* 乗る機体を選ぶ。候補が1つなら聞かない。表紙や結果の画面から後の時代へ出る時も、ここを通る。前に選んだ機体を初めに出す。画面は solo.js
   may: やめて、元の画面へ戻ってもよい時 */
function askRide(R, may) {
  const e = Math.min(R.era, ERAS.length - 1), E = ERAS[e], L = [E.me, ...E.or]; if (L.length < 2) return Promise.resolve(E.me); const cur = L.includes(RUNLOG.rides[e]) ? RUNLOG.rides[e] : L[0];
  return SOLO.ride({ L, cur, foe: E.foe, arms: E.arms, era: e, when: `${E.year}  ${seasonOf(R)}`, cards: R.order.filter(id => id !== 'fix' && id !== 'mate'), may, duo: !!R.duo, tip: { f15k: $t('solo_5'), f35a: $t('solo_6'), fa50: $t('solo_7') } }).then(id => { if (id) { RUNLOG.rides[e] = id; saveRun(); } return id; });
}
/* 札を選ぶ間は、自分の機体のまわりをゆっくり回る */
function runCam(dt) {
  if (!RU.pick) return false; const me = fight.me.alive || !fight.net ? fight.me : fight.net.mate, v = vis(me), T = clock - RU.at, tall = H > W, e = smooth(T / 1.1), L = me.p.len, a = (2.35 - .11 * T * (calm.matches ? 0 : 1)) * RU.yaw, f = horiz(v.n), r = cross(f, UP), D = L * (tall ? 2.1 : 1.32), out = norm(add(add(mul(f, -Math.cos(a)), mul(r, Math.sin(a))), [0, .16, 0])), at = v.pos;
  const back = mad(mad(at, view.f0, -view.d), UP, view.h), goal = add(at, mul(out, D)); CX = W / 2; CY = H * (tall ? .40 - .15 * e : .46 - .10 * e); let p = add(mul(back, 1 - e), mul(goal, e)); const floor = groundAt(p[0], p[2]) + 3; if (p[1] < floor) p[1] = floor; view.shake = 0; const F = norm(sub(at, p)); aimCamera(p, F, UP, lerp(view.fov, wideFov(40), e), true); partClouds(at, e); return true;
}

/* ---------- 終わり ---------- */
/* 連続出撃の結果の頭。点を数え上げ、時代の並びのどこまで進んだかを見せる。赤は落とされた組 */
function runCard(R, sum, fresh, mark) {
  $('end').classList.add('score'); $('verdict').dataset.sum = Math.round(sum); tickUp($('verdict'), sum); $('enMark').hidden = !mark; $('enMark').textContent = mark; const past = R.era >= ERAS.length; $('enRoad').hidden = false;
  $('enRoad').innerHTML = ERAS.map((E, i) => `<span class="${i < R.from ? '' : i < R.era ? 'was' : i === R.era ? 'now' : ''}"><i>${[0, 1, 2, 3].map(k => `<u class="${i >= R.from && (i < R.era || i === R.era && k < R.wave) ? 'ok' : i === R.era && k === R.wave ? 'at' : ''}"></u>`).join('')}</i>${E.year}</span>`).join(''); $('enRoad').setAttribute('aria-label', past ? $t('runui_160') : $t('runui_161', ERAS[R.era].year));
}
let counting = 0; function tickUp(e, n) { const id = ++counting, t0 = performance.now(), T = calm.matches || n < 1 ? 0 : 900, put = v => { e.innerHTML = `${num(v)}<small>${$t('runui_162')}</small>`; }, step = () => { if (id !== counting || !e.isConnected) return; const u = T ? clamp((performance.now() - t0) / T, 0, 1) : 1; put(n * (1 - (1 - u) ** 3)); if (u < 1) requestAnimationFrame(step); }; step(); }
const plainCard = () => { counting++; $('end').classList.remove('score'); $('enMark').hidden = $('enRoad').hidden = true; };
/* 結果の右に、戦いぶりの等級を押す。D C B A S。等級のない戦い(訓練など)では出さない */
function stampGrade(G) { const e = $('grade'); e.hidden = !G; e.className = ''; if (!G) return; e.textContent = G; e.setAttribute('aria-label', $t('runui_163', G)); if (calm.matches) { e.className = G === 'S' ? 'top best' : G === 'A' ? 'top' : ''; return; } e.style.visibility = 'hidden'; setTimeout(() => { e.style.visibility = ''; e.className = `in${G === 'S' ? ' top best' : G === 'A' ? ' top' : ''}`; if (mode === 'end') stinger('rank', .8); }, 420); }
function runEnd() {
  const w = fight, R = w.run; R.time += w.t; R.great_ = (R.great_ || 0) + (w.rush?.n.slip || 0); const E = eraOf(R), was = bestOf(R), fresh = !R.guest && R.score > was, done = R.no - (R.came ?? R.from * 4); mode = 'end'; if (fresh && was) PORT.cheer(); document.body.classList.remove('cine', 'picking'); $('cards').hidden = true; openMoves(false); hint.id = ''; showHint(); if (R.daily) DAILY.finish(R); else if (!R.guest) { RUNLOG.best = Math.max(was, R.score); RUNLOG.no = Math.max(RUNLOG.no, R.no); } if (!R.daily) RUNLOG.era = Math.max(RUNLOG.era, Math.min(R.era, ERAS.length - 1)); RUNLOG.kills += R.kills; BOOK.run(R); RUNLOG.runs++; for (const a of R.aces) if (!RUNLOG.aces.includes(a)) RUNLOG.aces.push(a); saveRun(); if (!R.guest) dropSpot(R.daily ? 'daily' : 'run'); coverRun();
  const k = w.kills.filter(k => !k.of.team).pop(), by = k?.by, who = by?.ace ? $t('runui_164', ACE[by.ace].name) : k?.how === 'crash' ? $t('runui_165') : k?.how === 'ground' ? $t('runui_166') : by ? $t('runui_167', by.p.name) : '', m = k?.how === 'msl' ? $t('runui_168') : '';
  stampGrade(w.rush?.grade); runCard(R, R.score, fresh, R.daily ? fresh ? was ? $t('runui_169', num(R.score - was)) : $t('runui_171', DAILY.LOG.streak > 1 ? $t('runui_170', DAILY.LOG.streak) : '') : was ? $t('runui_172', num(was)) : '' : fresh ? was ? $t('runui_173', num(R.score - was)) : $t('runui_174') : R.guest || !was ? '' : $t('runui_175', num(was))); $('why').textContent = wa($t('runui_182', R.era >= ERAS.length ? $t('runui_176', (R.era - ERAS.length) * 4 + R.wave + 1) : $t('runui_102', E.year, [$t('runui_177'), $t('runui_178'), $t('runui_179'), $t('runui_180')][R.wave]), who ? `${who} ${m}` : '', R.guest ? $t('runui_181') : ''));
  const row = (a, b) => `<span>${a} <b>${b}</b></span>`; $('tally').innerHTML = row($t('runui_183'), $t('runui_184', done)) + row($t('runui_185'), $t('runui_186', R.kills)) + (R.team ? row($t('runui_187'), $t('runui_186', R.team)) : '') + (R.best > 1 ? row($t('runui_188'), $t('runui_186', R.best)) : '') + (R.aces.length ? row($t('runui_189'), [...new Set(R.aces.map(a => ACE[a].pair || ACE[a].name))].join(', ')) : '') + row($t('runui_190'), lasted(R.time));
  const have = {}; for (const id of R.order) if (id !== 'fix' && id !== 'mate') have[id] = (have[id] || 0) + 1; $('extras').innerHTML = Object.entries(have).map(([id, n]) => `<li class="card">${picture(id)}${CARD_TEXT[id][0]}${n > 1 ? ` ${$t('runui_191', n)}` : ''}</li>`).join(''); $('extras').hidden = !R.order.length; $('again').textContent = $t('runui_192'); label($('back'), $t('runui_193'), 'home');
  const top = Math.min(ERAS.length - 1, RUNLOG.era), from = R.from === top ? 0 : top; $('next').hidden = !top || !!R.daily;      // 同じ時代からもう1度か、いちばん遠くまで進んだ時代(そこから出ていたなら初めの時代)から
  if (!SLIM) $('share').hidden = false; SNAP.ready(); KEEPER.tips(); STAT(`end-${done + 1}`); if (RUNLOG.runs > 1) STAT('again'); $('next').textContent = $t('runui_194', ERAS[from].year); $('next').onclick = () => startRun(from); $('end').classList.toggle('fresh', fresh); $('end').classList.remove('lost'); $('end').hidden = false; $('pad').hidden = $('hold').hidden = $('eye').hidden = true; drawTrack(); mixSound(); $('again').focus({ preventScroll: true }); radioVoice('ctl', fresh && was ? 'record' : 'home');
  CLIP.offer(); REEL.offer(); dyeCheck();      // 新しく開いた塗装
}
function coverRun() { const s = readSpot(); $('cvRunName').textContent = s ? $t('runui_195') : $t('runui_196'); $('cvAnew').hidden = !s || !RUN_OPEN; $('cvRunSay').innerHTML = s ? `${s.era >= ERAS.length ? $t('runui_176', (s.era - ERAS.length) * 4 + s.wave + 1) : $t('runui_102', ERAS[s.era].year, s.wave === 3 ? $t('runui_197') : $t('runui_198', s.wave + 1))}<br>${$t('runui_199', num(s.score))}` : RUNLOG.best ? $t('runui_200', num(RUNLOG.best), ERAS[RUNLOG.era].year) : $t('runui_201', ERAS[ERAS.length - 1].year); }
/* 秒を「1분 20초」の形に */
const lasted = t => { t = Math.round(t); return `${t >= 60 ? $t('duty_17', t / 60 | 0) : ''}${t % 60 || !t ? $t('duty_18', t >= 60 ? ' ' : '', t % 60) : ''}`; };
const leaveRun = () => { if (!RU.R) return; RU.R = RU.pick = RU.big = null; RU.drop?.(); RU.busy = false; RU.pops = []; $('cards').hidden = true; $('end').classList.remove('fresh'); document.body.classList.remove('picking'); curtain(false); coverRun(); DAILY.face(); };
$('cvRun').onclick = () => { wake(); startRun(0, readSpot()); }; UI.sure($('cvAnew'), $t('runui_202'), () => startRun(0)); coverRun();
