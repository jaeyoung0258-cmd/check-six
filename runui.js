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
  fix: ['응급 수리', '내구도를 45 회복하고 망가진 곳을 고칩니다.', 'M15 5a4.5 4.5 0 0 0-5.9 5.6L4 15.700l4.300 4.300 5.100-5.100A4.500 4.500 0 0 0 19 9l-2.700 2.700-3-.7-.7-3z'],
  mate: ['요기 합류', '베테랑 요기 한 대가 함께 싸웁니다. 내가 격추되면 그 기체로 이어서 싸웁니다.', 'M8 3v11M3 11l5-3 5 3M6 15l2-1 2 1M17 9v10M13 16l4-2.500 4 2.500M15.500 20l1.500-.8 1.500.8'],
  armor: ['방탄판', '받는 피해가 25% 줄어듭니다.', 'M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z'],
  ap: ['철갑소이탄', '기총 피해가 30% 늘어납니다.', 'M9 21v-9c0-4 1.500-7 3-9 1.500 2 3 5 3 9v9zM9 15h6'],
  rate: ['연사 개량', '기총이 20% 더 빨리 나갑니다.', 'M5 7h8M5 12h14M5 17h8M17 9l3 3-3 3'],
  engine: ['엔진 개량', '추력이 12% 늘어납니다.', 'M12 21c-4 0-6-2.500-6-6 0-4 4-5 4-11 4 2 5 5 4.500 8 1-.5 1.500-1.500 1.500-2.500 2 2 2.500 3.500 2.500 5.500 0 3.500-2.500 6-6.500 6z'],
  light: ['무게 덜기', '기체가 8% 가벼워집니다. 더 빨리 돌고 더 잘 오릅니다.', 'M5 19c2-9 7-14 14-15-1 7-5 12-12 12M5 19l6-7'],
  suit: ['내G 훈련', '0.7G를 더 견딥니다. 더 세게 꺾을 수 있습니다.', 'M4 16a8 8 0 1 1 16 0M12 16l4-5M12 16h.010'],
  sight: ['조준 연습', '조준 보조가 잡아 주는 범위가 넓어집니다.', 'M12 5a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM12 2v5M12 17v5M2 12h5M17 12h5'],
  msl: ['미사일 추가', '교전마다 미사일을 2발 더 싣습니다.', 'M20 4l-9 9M20 4l-1 5-9 9-4-4 9-9zM6 14l-3 1 3 6 1-3'],
  flare: ['플레어 추가', '플레어를 30발 더 싣습니다.', 'M12 8v8M8 12h8M5 5l2 2M19 5l-2 2M5 19l2-2M19 19l-2-2'],
  sense: ['육감', '적이 나를 정확히 겨누면 시간이 잠깐 느려집니다.', 'M2 12c3-5 6-7 10-7s7 2 10 7c-3 5-6 7-10 7s-7-2-10-7zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z'],
  rally: ['사기', '격추할 때마다 내구도를 8 회복합니다.', 'M12 20C6 16 4 13 4 9.500A4 4 0 0 1 12 8a4 4 0 0 1 8 1.500C20 13 18 16 12 20z'],
  hawk: ['매의 눈', '적보다 400m 넘게 높으면 기총 피해가 50% 늘어납니다.', 'M12 20V9M8 12l4-4 4 4M4 6h16'],
  low: ['저공 비행', '고도 500m 아래에서 추력이 22% 늘어납니다.', 'M2 19c2.500-2 4-2 6.500 0s4 2 6.500 0 4-2 7 0M5 12l14-3-5 5z'],
  chain: ['유폭', '적이 터지면 300m 안에 있는 다른 적도 다칩니다.', 'M12 2l2 6 6-2-3 5 5 3-6 1 1 6-5-4-5 4 1-6-6-1 5-3-3-5 6 2z'],
  head: ['정면 승부', '정면에서 마주 볼 때 피해를 두 배로 주고 절반만 받습니다.', 'M2 12h7M6 9l3 3-3 3M22 12h-7M18 9l-3 3 3 3'],
  stab: ['기습', '적의 바로 뒤에서 쏘면 피해가 40% 늘어납니다.', 'M12 3v5M9 6l3-3 3 3M12 11l7 5v2l-7-2-7 2v-2zM10 21h4'],
  deep: ['내리꽂기', '적보다 시속 100km 넘게 빠를 때 기총 피해가 40% 늘어납니다.', 'M12 3v11M8 10l4 4 4-4M4 16c4 5 12 5 16 0'],
  tail: ['끈질긴 추격', '한 적을 3초 넘게 뒤쫓으면 기총 피해가 35% 늘어납니다.', 'M3 17c4 0 5-3 8-3s4 2 6 0M14 8l5 3-5 3M5 8h9M8 21h8'],
  flow: ['에너지 보존', '세게 돌아도 속도를 16% 덜 잃습니다.', 'M12 21a9 9 0 1 1 9-9M12 17a5 5 0 1 1 5-5M12 13a1 1 0 1 1 1-1M17 12l2.500 3 2.500-3'],
  fury: ['되받아치기', '나를 쫓던 적을 12초 안에 쏘면 피해가 60% 늘어납니다.', 'M13 2L5 13h6l-1 9 9-12h-6z'],
  mirror: ['떨쳐내기', '기동으로 뒤의 적을 떨쳐내는 시간이 절반 가까이 줄어듭니다.', 'M20 7H8.500a4.500 4.500 0 0 0 0 9H18M14 12l4 4-4 4'],
  eye: ['뒤통수의 눈', '적이 나를 겨누는 시간이 0.35초 길어집니다.', 'M2 12c3-5 6-7 10-7s7 2 10 7c-3 5-6 7-10 7s-7-2-10-7zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z'],
  breath: ['숨 고르기', '총알을 빗나가게 할 때마다 내구도를 6 회복합니다.', 'M3 8h10a2.500 2.500 0 1 0-2.500-2.500M3 12h15a2.500 2.500 0 1 1-2.500 2.500M3 16h8a2 2 0 1 1-2 2'],
  spare: ['예비탄', '적을 격추할 때마다 미사일이 한 발 늘어납니다.', 'M4 20l9-9M13 11l4-7 3 3-7 4M4 20l1-4M4 20l4-1M17 15v6M14 18h6']
};
const picture = id => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${CARD_TEXT[id][2]}"/></svg>`;
/* エースの無線。[原語, 訳] の時は両方出す。honcho は、国連軍の操縦士が腕の立つミグ乗りに付けた呼び名(班長から)。ソ連の操縦士は無線でロシア語を禁じられていたが、とっさにはロシア語が出た */
const ACE = {
  fox: { about: '바짝 쫓으면 급제동해 뒤로 돌아갑니다', intro: '어린 녀석이 또 왔구나.', trick: '급하면 지나치지.', tail: '뒤를 봐라.', hit: '제법이다.', gothim: '땅이 가깝지?', down: '이제 이 하늘은 네 차례다.' },
  honcho: { about: '위에서 연달아 내리꽂습니다', trick: ['Сверху.', '위에서 간다.'], intro: ['Вижу «Сейбр». Атакую.', '세이버가 보인다. 공격한다.'], tail: ['Он мой.', '저놈은 내 거다.'], hit: ['Чёрт, зацепил!', '젠장, 맞았다!'], gothim: ['Горит! Горит!', '불붙었다! 불붙었어!'], down: ['Прыгаю!', '뛰어내린다!'] },
  twinA: { about: '하나를 피하면 바로 하나가 더 옵니다', trick: '나도 있어.', pair: '쌍둥이', intro: '형, 저기 있다.', tail: '잡았다.', hit: '맞았어!', down: '형, 미안.', lone: '형! 대답해!', v: 'A' },
  twinB: { about: '하나를 피하면 바로 하나가 더 옵니다', trick: '하나 더 있다.', pair: '쌍둥이', intro: '양쪽에서 들어간다.', tail: '이쪽은 안 보이지?', hit: '물러나 있어.', down: '여기까지인가.', lone: '감히 내 동생을.', v: 'B' },
  shade: { about: '미사일을 두 발 이어서 쏩니다', trick: '두 발이면 충분하다.', intro: '넌 나를 못 본다.', tail: '늦었다.', hit: '운이 좋군.', gothim: '끝났다.', down: '이번엔 네가 이겼다.' },
  tutor: { about: '오래 쏘면 읽고 피한 뒤 되받아칩니다', trick: '길면 읽힌다.', intro: '기본부터 보자.', tail: '뒤가 비었다.', hit: '나쁘지 않군.', gothim: '오답이다.', down: '합격이다.' }
};
for (const k in ACE) ACE[k].name = ACES[k].name;
const COME = { front: '정면에서 온다', side: '옆에서 온다', high: '위에서 내려온다', low: '아래쪽에 있다', under: '한참 아래에 있다', behind: '바로 뒤다', split: '양쪽에서 온다' };

/* 人の名前の後ろの助詞。a は子音で終わる時 */
const nj = (s, a, b) => s + ((s.charCodeAt(s.length - 1) - 0xac00) % 28 > 0 ? a : b);

/* ---------- 始める、続ける ---------- */
const eraName = E => `${E.year}년 ${E.season}`;
/* 時代の幕。V: [自分の型, 相手の型] を渡すと、2機の絵を並べる */
function curtain(on, E, sub, V) { const c = $('curtain'), was = c.classList.contains('on'); if (E) { $('ctWhen').innerHTML = `<b>${E.year}</b>${E.season}`; $('ctWhat').textContent = sub; $('ctVs').innerHTML = V ? V.map((id, i) => `${i ? '<hr>' : ''}<i style="${thumbAt(id)}"></i><b${i ? ' class="foe"' : ''}>${wa(AIRCRAFT[id].name)}</b>`).join('') : ''; } c.classList.toggle('on', on); c.classList.toggle('off', !on && was); c.setAttribute('aria-hidden', !on); }
const nap = ms => new Promise(r => setTimeout(r, ms)), NO_KIT = '기체를 불러오지 못했습니다. 연결을 확인하고 다시 눌러 주세요';
async function boardEra(R) { const E = eraOf(R), foe = foeOf(R); lend({ me: E.me, foe, skill: 'rookie', start: 'front', alt: E.alt, arms: E.arms, hour: hourOf(R) }); await Promise.all([board('me', E.me), board('foe', foe), R.foe2 && needKit(R.foe2)]); for (const q of Object.values(RAIDS)) if (q.eras.includes(R.era) && !heavies[q.type]) heavies[q.type] = heavyKit(q.type); }
/* 次の組と次の時代に出る形を、間を空けて1つずつ読んでおく */
let aheadOf = 0;
async function fetchAhead(R) { const me = ++aheadOf, E = eraOf(R), nx = ERAS[R.era + 1], L = [...(E.mix[R.wave + 1] || [E.foe]), ...(R.wave > 1 && nx ? [nx.me, ...nx.or, ...(nx.mix[0] || [nx.foe])] : [])]; for (const id of new Set(L)) { if (!kits[id]) await nap(1400); if (me !== aheadOf || !fight?.run) return; await needKit(id).then(k => { WRECK.prep(k); WRECK.send(k); }).catch(() => {}); } }
/* era から始める。後の時代から始める時は、飛ばした分の札を2枚ずつ持って出る */
async function startRun(era = 0, spot = null, plan = null) {
  if (RU.busy && !RU.drop) return; RU.busy = true; if (spot) era = Math.min(spot.era, ERAS.length - 1); const R = RU.R = newRun(plan ? plan.seed : (Math.random() * 2 ** 31) | 0, era); if (plan) Object.assign(R, { daily: plan.d, twist: plan.twist, ride: plan.ride, mates: plan.twist === 'wing' ? 1 : 0 }); if (spot) { for (const k of SPOT_KEYS) if (spot[k] !== undefined) R[k] = spot[k]; if (!AIRCRAFT[R.foe]) R.foe = ''; if (!AIRCRAFT[R.foe2]) R.foe2 = ''; } RU.drop?.(); redraw(R, 4); RU.pick = RU.big = null; RU.pops = []; RU.shown = 0; $('cards').hidden = true; document.body.classList.remove('picking');
  RU.shown = R.score; if (era && !spot) { const L = Object.keys(CARDS).filter(k => !['fix', 'mate'].includes(k)); for (let i = 0; i < era * 2; i++) { const id = L.splice(Math.floor(R.rnd() * L.length), 1)[0]; R.cards[id] = 1; R.order.push(id); } R.no = era * 4; }
  if (!spot && !plan) { R.ride = await askRide(R, true); if (RU.R !== R) { if (!RU.R || RU.R === fight?.run) RU.busy = false; return; } } SNAP.reset(); if (!spot) dropSpot(plan ? 'daily' : 'run'); const E = eraOf(R);      // 途中の記録は、機体を選び終えて本当に出る時に消す
  curtain(true, { ...E, season: seasonOf(R) }, plan ? `오늘의 출격. ${DAILY.TWISTS[plan.twist][1]}` : R.era ? '적을 모두 떨어뜨리면 강화를 하나 고릅니다' : '적을 모두 떨어뜨리면 강화를 하나 고르고 다음 교전으로 갑니다', [E.me, foeOf(R)]); wake(); stingReady();
  try { await Promise.all([boardEra(R), nap(1100)]); if (RU.R !== R) return; begin(nextWave(R, null, PLACES[E.at])); if (spot) fight.me.hp = fight.rt.hp = clamp(spot.hp || 100, 30, 100); hail(fight); keepSpot(fight); } catch (e) { console.error(e); if (RU.R === R) { if (mode === 'menu') handBack(); UI.notice(NO_KIT); } } finally { if (RU.R === R) { RU.busy = false; setTimeout(() => curtain(false), 60); } }
}
/* 画面と操縦はそのまま、戦いの中身だけを次の組に替える */
function joinWave(w) {
  STAT(`wave-${w.run.no - w.run.from * 4 + 1}`);
  CLIP.keep(fight); WRECK.carry(w);
  RUSH.begin(w);
  fight = w; know = w.know; overT = hitMark = downT = newT = markT = 0; for (const o of w.all) o.p.sight.gate = 1.3; fleet([w.us.length, w.them.length]); convoy(w.wards); GROUND.begin(w); for (const s of ['foe', 'f2', 'f3', 'f4']) { trails[s] = []; soot[s] = []; } fitWas = { ...w.me.fit }; ammoShown = -1; armShown = ''; duo = duoWas = ''; duoT = 1; showDuo(); cue = { ok: 0, why: '', t: 0 };
  hint = { id: '', kase: '', t: 0, since: 0, jobs: null }; showHint(); Object.assign(once, { msl: 0, flare: 0 }); for (const o of w.all) { stores(o.slot, o.msl ? o.msl.n : -1); showPlane(o.slot, o, 0, true); } showOrder(); tuneSound(prefs.me, prefs.foe); if (!w.net) hail(w); keepSpot(w); fetchAhead(w.run);
}
/* 敵が現れたことを知らせる */
function hail(w) {
  const S = w.spec, me = w.me, d = norm(sub(w.them[0].pos, me.pos)), c = clockOf(me, d), n = w.them.length, A = S.ace && ACE[S.ace[0]], where = S.in === 'split' ? COME.split : S.in === 'front' ? COME.front : S.in === 'side' ? `${c}시 방향` : S.in === 'behind' ? COME.behind : `${c}시 방향, ${COME[S.in]}`;
  RU.big = w.rt.hush ? { a: '기습', b: '아직 우리를 못 봤습니다. 먼저 쏘세요', t: 14, c: GOLD, hush: 1 } : A ? { a: A.pair || A.name, b: `${wa(w.foe.p.name)} 에이스`, d: A.about, t: 5, c: '#ff8a96', ace: 1 } : { a: wa(rollOf(w.them)), b: where, t: 2.6, c: INK }; if (S.raid) RU.big = S.raid.flee ? { a: `달아나는 ${wa(AIRCRAFT[S.raid.type].name)}`, b: '바다에 붙어 빠르게 빠져나갑니다. 놓치기 전에 잡으세요', t: 3.8, c: GOLD } : S.raid.hug ? { a: `저공 침투기 ${S.raid.n}대`, b: '느리고 낮게 나는 An-2입니다. 속도를 줄이고 뒤에 붙으세요', t: 3.8, c: GOLD } : { a: `폭격기 ${S.raid.n}대`, b: `호위기는 ${n}대뿐입니다. 놓치기 전에 떨어뜨리세요`, t: 3.4, c: GOLD }; feed = []; shot(1300, .10, .5);
  if (A && ACEIN.begin(w)) RU.big = null; else if (A) radioVoice('ctl', 'ace'); else if (S.raid) radioVoice('ctl', ['more', 'low']); else if (typeof waveCall === 'function') radioVoice('ctl', waveCall(w, n, c));
}

/* ---------- 戦闘中 ---------- */
/* 時間の進み。札を選ぶ間はほとんど止め、육감が効いた時はゆっくりにする */
function runPace(dt) { if (RU.pick) return .035; if (ACEIN.on) return .16; if (RU.sense > 0) { RU.sense -= dt; return calm.matches ? 1 : .30; } return 1; }
function runFrame(dt) {
  const w = fight, R = w.run; RU.shown += (R.score - RU.shown) * (1 - Math.exp(-dt * 7)); if (Math.abs(R.score - RU.shown) < 1) RU.shown = R.score; if (RU.big && (RU.big.t -= dt) <= 0) RU.big = null;
  if (w.cleared && !w.over && !RU.pick && !RU.busy) { RU.wait += dt; if (RU.wait > (w.spec.ace ? 3.4 : 1.9) && (w.me.alive || R.duo)) openCards(); } else if (!RU.pick) RU.wait = 0;
}
function runEvent(e) {
  const w = fight, R = w.run;
  if (e.what === 'score') { if (RU.big?.hush) RU.big = null; const [a, ...more] = e.L; if (e.mine) { SNAP.want(e.L.reduce((s, q) => s + q[1], 0)); STAT('kill'); } pop(e.mine && !e.o.ward && !e.o.ace ? ['격추', a[1]] : a, e.mine ? 1 : 0, 0, e.mine ? e.link : 0); if (e.mine) e.o.ward ? award('first') : medalKill(w, e.o, e.how, e.r); more.filter(q => !/연속 격추/.test(q[0])).forEach((q, i) => pop(q, 0, .16 + .1 * (i + 1))); if (e.mine && e.link > 1) { shot(1500 + 220 * e.link, .16, .5); radioVoice('ctl', e.link > 5 ? 'kill9' : 'kill' + e.link); } if (e.o.ace) { RU.big = { a: `${ACE[e.o.ace].name} 격추`, b: w.them.some(o => o.alive) ? '남은 적을 정리하세요' : '', t: 3, c: GOLD }; } else if (w.them.filter(o => o.alive).length === 1 && w.them.length > 2) tellFeed('관제: 한 대 남았다', PALE, 4); return; }
  if (e.what === 'awake') { if (RU.big?.hush) RU.big = null; if (e.n) say(e.n > 1 ? '들켰습니다. 흩어집니다' : '들켰습니다', GOLD, 2.2); return; }
  if (e.what === 'clear') setTimeout(dyeCheck, 900);      // 組が片付いた所で、新しく開いた塗装を知らせる
  if (e.what === 'saved') { shot(1700, .07, .5); return say(`${nj(e.by.nick, '이', '가')} 떼어 냈습니다`, SKY, 2); }      // 人と組んでいる時(duo.js)
  if (e.what === 'rescue') { pop(['동료 구하기', 120], 0); shot(1700, .07, .5); return; }
  if (e.what === 'clear') { if (w.me.alive) medalEnd(w, true); { const n = w.wards.filter(o => o.alive).length; if (n) say(`${n}대를 놓쳤습니다`, PINK, 3); } e.L.forEach((q, i) => pop(q, i === 0 ? 1 : 0, .35 + .14 * i)); radioVoice('ctl', w.spec.ace ? 'acedown' : 'clear'); return; }
  if (e.what === 'talk') { const A = ACE[e.who], L = A[e.id]; if (!L) return; if (e.id === 'intro' && RU.big?.ace) { RU.big.b = Array.isArray(L) ? `“${L[0]}”` : `“${L}”`; RU.big.d = Array.isArray(L) ? L[1] : A.about; RU.big.t = Math.max(RU.big.t, 3.4); } else tellFeed(`${A.name}: ${Array.isArray(L) ? `${L[0]} (${L[1]})` : L}`, '#ff8a96', 6); return radioVoice(e.who, `${e.id}${A.v && e.id !== 'lone' ? A.v : ''}`); }
  if (e.what === 'sense') { RU.sense = 1.15; shot(240, .5, .7, 'lowpass'); return say('누가 나를 겨누고 있습니다', GOLD, 1.6); }
}
const agePops = dt => { for (const p of RU.pops) p.t += dt; RU.pops = RU.pops.filter(p => p.t < p.life); };
const POP = 1.25;                              // 大きな字を見せる秒数
const pop = ([s, v], big, wait = 0, n = 0) => { if (big) { const q = RU.pops.filter(p => p.big).pop(); if (q) wait = Math.max(wait, .85 - q.t); } const same = !big && RU.pops.find(p => p.s === s && p.t < 1); if (same) { same.v += v; return; } if (big) setTimeout(() => { if (mode === 'fight') stinger(s === '격추' ? n > 2 ? 'kill3' : n > 1 ? 'kill2' : 'kill1' : /에이스/.test(s) ? 'kill3' : 'clear'); }, Math.max(0, wait) * 1000); RU.pops.push({ s, v, big, n, t: -wait, life: big ? POP : 2.3 }); const small = RU.pops.filter(p => !p.big); if (small.length > 5) RU.pops.splice(RU.pops.indexOf(small[0]), 1); };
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
  const y2 = y + z * .5 + (slim || low ? 11 : 15), s2 = slim || low ? 14.5 : 18, yr = past ? '기록 도전' : String(E.year); text(yr, x, y2, past ? 13 : s2, { a: 'left', f: past ? KR : NUM }); let px = x + g.measureText(yr).width + 10;
  for (let i = 0; i < 4; i++) { const on = i < R.wave || i === R.wave && w.cleared, now = i === R.wave && !w.cleared, bw = i === 3 ? 20 : 13, bh = 3; board_(px - 1, px + bw + 1, y2, bh + 2, DIM); board_(px, px + bw, y2, bh, i === 3 ? on || now ? RED : 'rgba(255,90,105,.5)' : on ? INK : now ? GOLD : 'rgba(242,255,244,.34)'); px += bw + 4; }
  const A = w.them.filter(o => o.ace); if (A.length && !w.cleared && !(RU.big && RU.big.t > 1.2) && !RU.pops.some(p => p.big && p.t >= 0)) { const bw = slim || low ? A.length > 1 ? low ? 120 : 150 : 240 : A.length > 1 ? 200 : 340, gap = 22, n = A.length, by = slim ? 112 : 46; A.forEach((o, i) => { const bx = W / 2 + (i - (n - 1) / 2) * (bw + gap), v = o.alive ? clamp(o.hp / 100, 0, 1) : 0; text(ACE[o.ace].name, bx, by - 11, slim ? 13.5 : 16, { f: KR, w: 700, c: o.alive ? '#ff9aa2' : '#aebbe0' }); board_(bx - bw / 2 - 1, bx + bw / 2 + 1, by + 3, 5, DIM); if (v > 0) board_(bx - bw / 2, bx - bw / 2 + bw * v, by + 3, 3, RED); }); }
  drawPops(); if (RU.big && !RU.pops.some(p => p.big && p.t > 0)) {
    const B = RU.big, T = B.T || (B.T = B.t), u = T - B.t, a = clamp(B.t / .3, 0, 1), q = calm.matches ? 1 : smooth(u / .16), by = bigY(), z = slim || low ? 36 : 52, dx = 0; g.globalAlpha = Math.min(q, a); big(B.a, W / 2 + dx, by, z, { c: B.c === INK || B.ace ? '#fff' : B.c, d: B.ace ? REDD : BLU, w: W - 34 });
    if (u > .12 && B.t > .25) { let y3 = by + (slim ? 31 : low ? 30 : 42); if (B.b) y3 += lines2(B.b, W / 2, y3, slim ? 15 : low ? 14.5 : 17, { c: '#fff' }) || (slim ? 52 : 60); if (B.d) text(B.d, W / 2, y3 + 2, slim ? 13.5 : 15.5, { f: KR, c: PALE }); } g.globalAlpha = 1;
  }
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
const runOpening = () => { const E = eraOf(fight.run); openingWords(fight.me.p.name, `${E.year}년 ${seasonOf(fight.run)}, 상대는 ${rollOf(fight.them)}`); };

/* ---------- 強化の札 ---------- */
function openCards() {
  const w = fight, R = w.run, next = R.wave === 3 ? ERAS[R.era + 1] : null; RU.pick = deal(R, w.me); RU.at = clock; view.f0 = view.f; RU.yaw = sunSide(w.me.f); held.clear(); release(); letGo({ pointerId: stick.id }); openMoves(false); $('pad').hidden = true; document.body.classList.add('picking');
  $('cdHead').textContent = next ? '에이스를 떨어뜨렸습니다' : R.wave === 3 && R.era === ERAS.length - 1 ? `${ERAS[R.era].year}년까지 모두 지났습니다` : '강화 하나를 고르세요'; const hp = Math.round(w.me.hp), n = w.us.filter(o => o !== w.me && o.alive).length;
  $('cdSub').textContent = `${next ? next.or.length ? `다음은 ${eraName(next)}입니다. 새로 탈 기체도 고릅니다. ` : `다음은 ${eraName(next)}, 새 기체 ${wa(AIRCRAFT[next.me].name)}입니다. ` : R.wave === 3 ? '여기부터는 기록 도전입니다. ' : ''}${next ? '강화는 그대로 이어집니다.' : `${R.wave === 2 ? '다음은 에이스전입니다. ' : ''}${R.duo ? w.me.alive ? `내구도 ${hp}%` : `다음 교전에서 ${w.net.mate.nick} 옆에 다시 뜹니다` : `내구도 ${hp}%${n ? `, 요기 ${n}대` : ''}`}`}`;
  $('cdList').innerHTML = RU.pick.map((id, i) => `<button type="button" data-id="${id}">${picture(id)}<span><b>${CARD_TEXT[id][0]}${has(R, id) ? ` <i>${has(R, id) + 1}번째</i>` : ''}</b><em>${CARD_TEXT[id][1]}</em></span><kbd>${i + 1}</kbd></button>`).join('');
  $('cdHave').innerHTML = R.order.filter(id => id !== 'fix' && id !== 'mate').map(id => `<span title="${CARD_TEXT[id][0]}">${picture(id)}</span>`).join(''); for (const b of all('#cdList button')) b.onclick = () => takeCard(b.dataset.id, b); $('cards').classList.remove('took'); $('cards').hidden = false; if (!touch) $('cdList').querySelector('button')?.focus({ preventScroll: true }); shot(900, .2, .4);
}
/* 選んだ札だけを灯して、すぐに引っこめる。その間も戦いは動き出している */
function shutCards(id, b) { const c = $('cards'), L = [...all('#cdList button')]; b ||= L.find(q => q.dataset.id === id); if (calm.matches || !b) { c.hidden = true; return; } for (const q of L) q.classList.toggle('got', q === b); c.classList.add('took'); UI.tap('go'); setTimeout(() => { if (c.classList.contains('took')) { c.hidden = true; c.classList.remove('took'); } }, 340); }
/* 指を離し損ねた連打で選んでしまわないよう、出てから少しの間は受け付けない */
async function takeCard(id, from) {
  if (!RU.pick || clock - RU.at < .45 || RU.busy) return; const w = fight, R = w.run, prev = w; RU.busy = true; R.great_ = (R.great_ || 0) + (w.rush?.n.slip || 0); RU.pick = null; shutCards(id, from); document.body.classList.remove('picking'); if (touch) $('pad').hidden = false; shot(700, .10, .5); shot(1400, .16, .4); const change = choose_(R, id, w); if (id === 'mate') { tellFeed('요기: 합류했습니다', SKY, 4); radioVoice('w2', 'join'); }
  if (R.duo) return MEET.picked(R, change);      // 相手も選び終えたら、いっしょに次の組へ
  return nextUp(R, prev, change);
}
/* 選び終えた後、次の組の世界を作って続ける。seat: 時代が替わり、機体はもう選んである */
async function nextUp(R, prev, change, seat) {
  RU.busy = true; try {
    if (change) { if (!seat) R.ride = R.daily ? DAILY.plan(R.daily).rides[Math.min(R.era, ERAS.length - 1)] : await askRide(R); if (fight !== prev || RU.R !== R) return; const E = eraOf(R); curtain(true, { ...E, season: seasonOf(R) }, `${wa(AIRCRAFT[E.me].name)}로 바꿔 탑니다. 고른 강화는 그대로 이어집니다`, [E.me, foeOf(R)]); radioVoice('ctl', ERAS[R.era]?.or.length ? 'ride' : 'change'); await nap(420); await Promise.all([boardEra(R), nap(1300)]); if (fight !== prev || RU.R !== R) return; begin(nextWave(R, null, PLACES[E.at])); hail(fight); keepSpot(fight); setTimeout(() => curtain(false), 60); }
    else { const f = foeOf(R), hour = hourOf(R), turn = R.wave === 0 && hour !== prefs.hour; if (turn) { curtain(true, { ...eraOf(R), season: seasonOf(R) }, '기록 도전. 적이 계속 강해집니다'); await nap(420); } await Promise.all([needKit(f), R.foe2 && needKit(R.foe2)]); if (fight !== prev || RU.R !== R) return; prefs.foe = f; await board('foe', f); if (turn) { setHour(prefs.hour = hour); setTimeout(() => curtain(false), 200); } joinWave(nextWave(R, prev)); if (R.wave === 0) RU.big = { a: '기록 도전', b: '이제 적이 계속 강해집니다', t: 3.4, c: GOLD }; }
  } catch (e) { console.error(e); if (RU.R !== R) return; toMenu(); UI.notice(NO_KIT); curtain(false); } finally { if (RU.R === R) RU.busy = false; }
  view.shake = 0; cv.focus({ preventScroll: true });
}
function cardKey(e) { const n = /^(Digit|Numpad)([1-3])$/.exec(e.code); if (n && RU.pick?.[n[2] - 1]) (RU.ride || takeCard)(RU.pick[n[2] - 1]); else if (RU.ride && /^Arrow(Left|Right|Up|Down)$/.test(e.code)) RU.turn(/Left|Up/.test(e.code) ? -1 : 1); else if (e.code === 'ArrowLeft' || e.code === 'ArrowUp' || e.code === 'ArrowRight' || e.code === 'ArrowDown') { const L = [...all('#cdList button')], i = L.indexOf(document.activeElement), d = /Left|Up/.test(e.code) ? -1 : 1; L[(i + d + L.length) % L.length].focus(); } else return false; e.preventDefault(); return true; }
/* 乗る機体を選ぶ。候補が1つなら聞かない。表紙や結果の画面から後の時代へ出る時も、ここを通る。相手の主力機と比べた性能を見て決める。前に選んだ機体を初めに出す */
const RIDE_SAY = { f5e: '1982년부터 대한항공이 조립한 제공호입니다. 작고 가벼워 눈에 잘 띄지 않습니다.', f4e: '엔진 두 개로 밀어붙입니다. 돌기보다 오르내리며 싸우는 기체입니다.', f16c: '셋 가운데 가장 오래, 가장 세게 돕니다.', f15k: '빠르고 힘이 셉니다. AIM-9X는 기수 옆에 있는 적도 잡습니다.', fa50: '가볍고 작아 잘 맞지 않습니다. 기총탄은 205발뿐입니다.', kf21: '속도를 지키며 가장 오래 돕니다.', f35a: '무거워서 오래 돌지 못합니다. 대신 적이 나를 조준하는 데 더 오래 걸립니다.', f4d: '기총이 배 밑 포드에 들어 있습니다. 탄은 1,200발로 가장 많습니다.', f5a: 'F-5E보다 가볍고 조금 더 잘 돕니다. 힘은 약해서 덜 올라갑니다.' };
/* may: やめて、元の画面へ戻ってもよい時 */
function askRide(R, may) {
  const e = Math.min(R.era, ERAS.length - 1), E = ERAS[e], L = [E.me, ...E.or]; if (L.length < 2) return Promise.resolve(E.me); const at = performance.now(); let cur = L.includes(RUNLOG.rides[e]) ? RUNLOG.rides[e] : L[0];
  $('rdSub').textContent = `${eraName(E)}. 빨간 막대가 상대의 주력 ${wa(AIRCRAFT[E.foe].name)}입니다.${R.order.length ? ' 강화는 어느 기체에든 이어집니다.' : ''}`; $('rdPick').innerHTML = L.map((id, i) => `<button type="button" data-id="${id}"><i style="${thumbAt(id)}"></i><b>${wa(AIRCRAFT[id].name)}</b>${BOOK.tag(id)}<span class="role">${SPEC.ROLE[id] || ''}</span><span class="bars">${SPEC.bars(id, E.foe, E.arms)}</span></button>`).join('');
  const show = id => { cur = id; for (const b of $('rdPick').children) b.setAttribute('aria-pressed', b.dataset.id === id); $('rdSay').textContent = RIDE_SAY[id] || ''; $('rdMore').onclick = () => SPEC.open(id, E.foe); $('rdGo').textContent = `${wa(AIRCRAFT[id].name)}로 출격`; };
  document.body.classList.add('picking', 'riding'); $('pad').hidden = true; $('ride').hidden = false; $('ride').firstElementChild.scrollTop = 0; show(cur); RU.at = clock; RU.yaw = fight ? sunSide(fight.me.f) : 1; view.f0 = view.f; RU.pick = L; if (!touch) $('rdGo').focus({ preventScroll: true });
  return new Promise(ok => { const leave = () => { RU.ride = RU.pick = RU.quit = RU.drop = null; $('ride').hidden = true; document.body.classList.remove('picking', 'riding'); }, done = id => { if (performance.now() - at < 450) return; RUNLOG.rides[e] = id; saveRun(); leave(); shot(700, .10, .5); shot(1400, .16, .4); ok(id); }; $('rdBack').hidden = !may; RU.drop = () => { leave(); ok(null); }; RU.quit = $('rdBack').onclick = may ? () => { leave(); RU.R = fight?.run || null; dirty = true; ok(null); } : null; RU.ride = (id = cur) => id === cur ? done(id) : show(id); RU.turn = d => show(L[(L.indexOf(cur) + d + L.length) % L.length]); $('rdGo').onclick = () => done(cur); for (const b of $('rdPick').children) b.onclick = () => { show(b.dataset.id); shot(1500, .04, .3); }; });
}
/* 札を選ぶ間は、自分の機体のまわりをゆっくり回る */
function runCam(dt) {
  if (!RU.pick) return false; const me = fight.me.alive || !fight.net ? fight.me : fight.net.mate, v = vis(me), T = clock - RU.at, tall = H > W, e = smooth(T / 1.1), L = me.p.len, a = (2.35 - .11 * T * (calm.matches ? 0 : 1)) * RU.yaw, f = horiz(v.n), r = cross(f, UP), D = L * (tall ? 2.1 : 1.32), out = norm(add(add(mul(f, -Math.cos(a)), mul(r, Math.sin(a))), [0, .16, 0])), at = v.pos;
  const back = mad(mad(at, view.f0, -view.d), UP, view.h), goal = add(at, mul(out, D)); CX = W / 2; CY = H * (tall ? .40 - .15 * e : .46 - .10 * e); let p = add(mul(back, 1 - e), mul(goal, e)); const floor = groundAt(p[0], p[2]) + 3; if (p[1] < floor) p[1] = floor; view.shake = 0; const F = norm(sub(at, p)); aimCamera(p, F, UP, lerp(view.fov, wideFov(40), e), true); return true;
}

/* ---------- 終わり ---------- */
/* 連続出撃の結果の頭。点を数え上げ、時代の並びのどこまで進んだかを見せる。赤は落とされた組 */
function runCard(R, sum, fresh, mark) {
  $('end').classList.add('score'); tickUp($('verdict'), sum); $('enMark').hidden = !mark; $('enMark').textContent = mark; const past = R.era >= ERAS.length; $('enRoad').hidden = false;
  $('enRoad').innerHTML = ERAS.map((E, i) => `<span class="${i < R.from ? '' : i < R.era ? 'was' : i === R.era ? 'now' : ''}"><i>${[0, 1, 2, 3].map(k => `<u class="${i >= R.from && (i < R.era || i === R.era && k < R.wave) ? 'ok' : i === R.era && k === R.wave ? 'at' : ''}"></u>`).join('')}</i>${E.year}</span>`).join(''); $('enRoad').setAttribute('aria-label', past ? '마지막 시대까지 통과' : `${ERAS[R.era].year}년까지`);
}
let counting = 0; function tickUp(e, n) { const id = ++counting, t0 = performance.now(), T = calm.matches || n < 1 ? 0 : 900, put = v => { e.innerHTML = `${num(v)}<small>점</small>`; }, step = () => { if (id !== counting || !e.isConnected) return; const u = T ? clamp((performance.now() - t0) / T, 0, 1) : 1; put(n * (1 - (1 - u) ** 3)); if (u < 1) requestAnimationFrame(step); }; step(); }
const plainCard = () => { counting++; $('end').classList.remove('score'); $('enMark').hidden = $('enRoad').hidden = true; };
/* 結果の右に、戦いぶりの等級を押す。D C B A S。等級のない戦い(訓練など)では出さない */
function stampGrade(G) { const e = $('grade'); e.hidden = !G; e.className = ''; if (!G) return; e.textContent = G; e.setAttribute('aria-label', `등급 ${G}`); if (calm.matches) { e.className = G === 'S' ? 'top best' : G === 'A' ? 'top' : ''; return; } e.style.visibility = 'hidden'; setTimeout(() => { e.style.visibility = ''; e.className = `in${G === 'S' ? ' top best' : G === 'A' ? ' top' : ''}`; if (mode === 'end') stinger('rank', .8); }, 420); }
function runEnd() {
  const w = fight, R = w.run; R.time += w.t; R.great_ = (R.great_ || 0) + (w.rush?.n.slip || 0); const E = eraOf(R), was = bestOf(R), fresh = !R.guest && R.score > was, done = R.no - R.from * 4; mode = 'end'; document.body.classList.remove('cine', 'picking'); $('cards').hidden = true; openMoves(false); hint.id = ''; showHint(); if (R.daily) DAILY.finish(R); else if (!R.guest) { RUNLOG.best = Math.max(was, R.score); RUNLOG.no = Math.max(RUNLOG.no, R.no); } if (!R.daily) RUNLOG.era = Math.max(RUNLOG.era, Math.min(R.era, ERAS.length - 1)); RUNLOG.kills += R.kills; BOOK.run(R); RUNLOG.runs++; for (const a of R.aces) if (!RUNLOG.aces.includes(a)) RUNLOG.aces.push(a); saveRun(); if (!R.guest) dropSpot(R.daily ? 'daily' : 'run'); coverRun();
  const k = w.kills.filter(k => !k.of.team).pop(), by = k?.by, who = by?.ace ? `에이스 ${ACE[by.ace].name}에게` : k?.how === 'crash' ? '적과 부딪쳐' : k?.how === 'ground' ? '땅에 부딪쳐' : by ? `${by.p.name}에` : '', m = k?.how === 'msl' ? '미사일로 ' : '';
  stampGrade(w.rush?.grade); runCard(R, R.score, fresh, R.daily ? fresh ? was ? `오늘 기록을 ${num(R.score - was)}점 넘었습니다` : `오늘의 첫 기록입니다${DAILY.LOG.streak > 1 ? `. ${DAILY.LOG.streak}일째 출격했습니다` : ''}` : was ? `오늘 최고 ${num(was)}점` : '' : fresh ? was ? `새 기록입니다. ${num(R.score - was)}점 올랐습니다` : '첫 기록입니다' : R.guest || !was ? '' : `최고 기록 ${num(was)}점`); $('why').textContent = `${R.era >= ERAS.length ? `기록 도전 ${(R.era - ERAS.length) * 4 + R.wave + 1}번째` : `${E.year}년 ${['첫 번째', '두 번째', '세 번째', '에이스와의'][R.wave]}`} 교전에서 ${who ? `${who} ${m}` : ''}격추됐습니다.${R.guest ? ' 둘이 시작한 출격이라 내 기록에는 넣지 않습니다.' : ''}`.replace(/MiG-|F-|Yak-/g, '$&\u2060');
  const row = (a, b) => `<span>${a} <b>${b}</b></span>`; $('tally').innerHTML = row('통과한 교전', `${done}번`) + row('내 격추', `${R.kills}대`) + (R.team ? row('요기 격추', `${R.team}대`) : '') + (R.best > 1 ? row('연속 격추', `${R.best}대`) : '') + (R.aces.length ? row('에이스', [...new Set(R.aces.map(a => ACE[a].pair || ACE[a].name))].join(', ')) : '') + row('시간', lasted(R.time));
  const have = {}; for (const id of R.order) if (id !== 'fix' && id !== 'mate') have[id] = (have[id] || 0) + 1; $('extras').innerHTML = Object.entries(have).map(([id, n]) => `<li class="card">${picture(id)}${CARD_TEXT[id][0]}${n > 1 ? ` ${n}장` : ''}</li>`).join(''); $('extras').hidden = !R.order.length; $('again').textContent = '다시 출격'; label($('back'), '표지로', 'home');
  const top = Math.min(ERAS.length - 1, RUNLOG.era), from = R.from === top ? 0 : top; $('next').hidden = !top || !!R.daily;      // 同じ時代からもう1度か、いちばん遠くまで進んだ時代(そこから出ていたなら初めの時代)から
  $('share').hidden = false; SNAP.ready(); KEEPER.tips(); STAT(`end-${done + 1}`); if (RUNLOG.runs > 1) STAT('again'); $('next').textContent = `${ERAS[from].year}년부터`; $('next').onclick = () => startRun(from); $('end').classList.toggle('fresh', fresh); $('end').classList.remove('lost'); $('end').hidden = false; $('pad').hidden = $('hold').hidden = $('eye').hidden = true; drawTrack(); mixSound(); $('again').focus({ preventScroll: true }); radioVoice('ctl', fresh && was ? 'record' : 'home');
  CLIP.offer(); dyeCheck();                    // 新しく開いた塗装
}
function coverRun() { const s = readSpot(); $('cvRunName').textContent = s ? '연속 출격 이어서' : '연속 출격'; $('cvAnew').hidden = !s; $('cvRunSay').innerHTML = s ? `${s.era >= ERAS.length ? `기록 도전 ${(s.era - ERAS.length) * 4 + s.wave + 1}번째` : `${ERAS[s.era].year}년 ${s.wave === 3 ? '에이스전' : `${s.wave + 1}번째 교전`}`}<br>지금 ${num(s.score)}점` : RUNLOG.best ? `최고 ${num(RUNLOG.best)}점, ${ERAS[RUNLOG.era].year}년까지` : `1950년부터 ${ERAS[ERAS.length - 1].year}년까지, 이길 때마다 강해지기`; }
const leaveRun = () => { if (!RU.R) return; RU.R = RU.pick = RU.big = null; RU.drop?.(); RU.busy = false; RU.pops = []; $('cards').hidden = true; $('end').classList.remove('fresh'); document.body.classList.remove('picking'); curtain(false); coverRun(); DAILY.face(); };
$('cvRun').onclick = () => { wake(); startRun(0, readSpot()); }; UI.sure($('cvAnew'), '정말 처음부터?', () => startRun(0)); coverRun();
