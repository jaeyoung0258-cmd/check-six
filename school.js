'use strict';
/* ==================================================================
   첫 비행。初めて来た人が、飛びながら操縦を1つずつ覚え、そのまま最初の実戦に入る。全部で2分ほど
     0 조종  前をまっすぐ飛ぶ相手を、機首の円に入れる。左の親指だけ
     1 사격  そのまま撃つ
     2 추격  横へ逃げていく相手を、따라가기 で追って撃つ
     3 회피  後ろに付かれる。時間がほとんど止まるので、기동 を右へ弾く。相手は勢い余って前へ出る
     4 실전  いま前へ出た相手と、いつもの画面で戦う。時間の限りはない。落とされたら、ここだけやり直す
   釦は、使う課になって初めて出す(index.html の body[data-school])。推力は、飛んでいる間ずっと機体に任せる(grip.js の hand)
   戦いの中身はふつうの1対1(sim.js の newFight)で、w.school を付けた物。終わりは w.endless で自分で決める。相手は課の変わり目に入れ替える(swap)。自分の機体と景色は続いたまま
   start(n)  n 課から飛ぶ   greet()  初めて来た人を迎える(boot の終わり)   frame hud pace end  戦いの間、game.js と hud.js から   off()  片付け
   初めてかどうかは、遊んだ記録(PLAYED)と、signui.js の once.fly で見る。番地に ?first を付けると、いつでも初めての人として開く
   ================================================================== */
const SCHOOL = (() => {
const ME = 'kf21', FOE = 'mig21', ALT = 3800, AT = 1, HOUR = 'late', LAST = 4, HOLD = 1.1;      // ALT と AT: 雲に入らない高さと場所(飛ぶ範囲の 0.1%。初めの 2600m では 2.7% で、회피 の間じゅう灰色だった)  HOLD: 円に入れておく秒数(合わせて)
const BESIDE = true;       // 初めての人の表紙。true: 題を左へ寄せて、空いた右に名前の板を並べる(2027-01-02 に使う人が選んだ形)  false: いつもの表紙に板を重ねる
const PLAYED = ['dogfight-run', 'dogfight-ops', 'dogfight-drill', 'dogfight-medals', 'check-six-1950-save', 'check-six-1950-end', 'check-six-1975-hands', 'check-six-1975-shots', 'check-six-1975-log'];
const S = { n: 0, st: 0, t: 0, k: 0, in: false, won: 0, dead: 0, away: 0, pace: 1, busy: false, fresh: false, fell: 0, hush: 0 };
const has_ = k => { try { return localStorage.getItem(k) !== null; } catch { return true; } };
if (!SLIM && !TALE && !FIFTY && !P2P.code && (/[?&]first(?=[=&#]|$)/.test(location.search) || !SIGNUI.once.fly && !PLAYED.some(has_))) { S.fresh = true; if (BESIDE) document.body.classList.add('newcomer'); }

/* ---------- 言葉の板 ---------- */
const box = document.createElement('div'); box.id = 'school'; box.hidden = true; box.setAttribute('role', 'status'); box.innerHTML = `<ol aria-hidden="true">${'<li></li>'.repeat(LAST + 1)}</ol><b></b><p></p>`; document.body.append(box);
const NAME = [1, 2, 3, 4, 5].map(i => $t('school_' + i));
/* [課][段] の言葉。[触る時, 鍵盤]。[ ] で囲んだ所は、鍵の形にする */
const SAY = [[['school_6', 'school_7']], [['school_8', 'school_9']], [['school_10', 'school_11'], ['school_12', 'school_13']], [['school_14', 'school_14'], ['school_15', 'school_16'], ['', '']], [['', ''], ['school_17', 'school_17']]];
const keyed = s => s.replace(/\[([^\]]+)\]/g, '<kbd>$1</kbd>');
function tell(k = SAY[S.n][S.st]?.[touch ? 0 : 1]) { const p = box.lastChild; if (!k) { box.classList.add('mute'); return; } box.classList.remove('mute'); box.hidden = false; box.children[1].textContent = NAME[S.n]; p.innerHTML = keyed($t(k)); p.style.animation = 'none'; void p.offsetWidth; p.style.animation = ''; [...box.firstChild.children].forEach((e, i) => { e.className = i < S.n ? 'done' : i === S.n ? 'now' : ''; }); }
const talks = () => !box.hidden && !box.classList.contains('mute'), area = () => { if (!talks()) return null; const b = PAGE.box(box); return [b.left - 4, b.top - 4, b.left + b.width + 4, b.top + b.height + 4]; };      // area: 板が出ている所。相手の札が避ける(hud.js の sayBox)
const light = id => { for (const e of document.querySelectorAll('#pad .teach')) e.classList.remove('teach'); if (id && touch) $(id)?.classList.add('teach'); };

/* ---------- 場面 ---------- */
const lay = (o, [p, f], V) => { Object.assign(o, { pos: p, f: norm(f), V, n: 1, w: 0, aoa: 0, stall: 0, trace: [] }); o.nose = o.f; o.u = o.cu = flat(UP, o.f); };
/* 自分から見て a の向き(右が正)の r m 先で、up だけ高い所。機首は to の向き */
const beside = (me, r, a, up, to) => { const f = horiz(me.f), s = cross(f, UP), way = q => add(mul(f, Math.cos(q)), mul(s, Math.sin(q))); return [add(add(me.pos, mul(way(a), r)), [0, up, 0]), way(to)]; };
/* 課ごとの、相手の置き場。[距離, 向き, 高さの差, 機首の向き] */
const SPOT = [[420, .42, 26, 0], [340, .10, 12, 0], [520, -.42, 40, -.85], [640, PI - .26, 46, 0], [330, .16, 24, .1]];
function make(n, was) {
  const w = newFight({ us: 1, them: 1, me: ME, foe: FOE, skill: 'rookie', start: 'behind', alt: ALT, arms: false, assist: prefs.aim > 0, seed: 71 + n, at: MAPS[0].spots[AT] }), { me, foe } = w;
  if (was) { carry(me, was.me); me.V = Math.max(me.V, me.best.vs * .9); } else lay(me, [[me.pos[0], me.pos[1], me.pos[2]], [0, 0, -1]], me.V); me.ammo = me.p.ammo; lay(foe, beside(me, ...SPOT[n]), me.V);
  return Object.assign(w, { school: 1, map: 0, limit: 1e6, endless: count });
}
/* 決着は、最後の課だけ(stepFight の終わりから) */
function count(w) { const { me, foe } = w; if (S.n < LAST || me.alive && foe.alive) return; w.over = { win: me.alive && !foe.alive, lose: !me.alive && foe.alive, both: !me.alive && !foe.alive, t: w.t, pts: 0 }; }
/* 相手の心持ち。獲物は狙われている間だけ逃げ、後ろを取りには来ない。最後の課だけは、ときどき来る */
function tune(w) { const X = w.rush, o = w.foe; if (!X) return; RUSH.S.taught = 1; Object.assign(X, { dir: true, era: 0, next: 1e9, free: 1e9, firm: 14, grow: 0 }); Object.assign(o, { soft: 2.6, grit: .5, ployT: 1e9 }); if (S.n < 3) o.lull = o.V; if (S.n === LAST) fierce(w); }
const fierce = w => { const X = w.rush, o = w.foe; X.free = w.t + 5; X.next = w.t + 11; o.soft = 1.7; o.grit = .62; o.ployT = w.t + 9; o.lull = 0; };
/* 画面と操縦はそのまま、相手だけを入れ替える(runui.js の joinWave と同じ) */
function swap(n) {
  const w = make(n, fight); S.n = n; WRECK.carry(w); RUSH.begin(w); fight = w; know = w.know; overT = hitMark = downT = newT = markT = 0; for (const o of w.all) o.p.sight.gate = 1.3; fleet([1, 1]); convoy([]); GROUND.begin(w); trails.foe = []; soot.foe = []; fitWas = { ...w.me.fit }; ammoShown = -1; armShown = ''; duo = duoWas = ''; duoT = 1; showDuo(); cue = { ok: 0, why: '', t: 0 }; hint = { id: '', kase: '', t: 0, since: 0, jobs: null }; showHint(); Object.assign(once, { msl: 0, flare: 0 });
  for (const o of w.all) { stores(o.slot, -1); showPlane(o.slot, o, 0, true); } tune(w); step(n);
}
function fly(n) { S.n = n; const w = make(n); begin(w); tune(w); step(n); }
/* 課を始める */
function step(n) {
  Object.assign(S, { hush: S.n === 3 && n === LAST ? 1.2 : .5, n, st: 0, t: 0, k: 0, in: false, won: 0, dead: 0, away: 0 }); document.body.dataset.school = n + 1; STAT('school-' + (n + 1)); light(['', 'fire', 'chase', '', ''][n]); tell(); const w = fight;
  if (n === 3) { HUNT.loose(w, w.foe, 1); const H = w.rush.hunter; Object.assign(H, { k: 'stick', T: 1e9, grip: 9, top: 9, shape: 'far', eye: 1e9 }); }
  if (n === LAST) fierce(w);
}

/* ---------- 毎コマ ---------- */
const range = (me, o) => len(sub(o.pos, me.pos));
/* 的は、自分との間が r m に保たれる速さで飛ぶ */
function pin(me, o, r, dt) { const want = clamp(me.V * clamp(dot(me.f, o.f), .5, 1) + clamp((r - range(me, o)) * .12, -26, 26), o.Vs * 1.3, me.V + 30); o.lull = want; o.V += clamp(want - o.V, -12 * dt, 12 * dt); }
const ringR = () => clamp(H * .13, 46, 78), noseAt = (me, o) => spot(mad(vis(me).pos, vis(me).n, clamp(range(me, o), 200, 1000)));
const inRing = (me, o) => { const c = noseAt(me, o), p = spot(vis(o).pos); return c.on && p.on && Math.hypot(p.x - c.x, p.y - c.y) < ringR(); };
const seen_ = o => { const p = spot(vis(o).pos); return p.on && p.x > -20 && p.x < W + 20 && p.y > -20 && p.y < H + 20; };
/* 的を見失ったら、画面のすぐ外に置き直す。曲がっている方に置くので、そのまま回れば入って来る */
function fetch_(w, me, o, r, dt) {
  const d = range(me, o); S.away = seen_(o) && d < 1500 ? 0 : S.away + dt; if (S.away < 3) return; S.away = 0; const a = Math.atan(W / 2 / focal()) + .14, s = dot(me.u, cross(horiz(me.f), UP)) < 0 ? -1 : 1; lay(o, beside(me, r, s * a, 20, s * (a - .5)), me.V); o.lull = o.V; trails.foe = []; showPlane('foe', o, 0, true);
}
/* 教えている間は、機銃の弾を切らさない。弾切れの後の決まり(ammo.js)まで一度に教えると多すぎるし、撃ち方を覚える前に手詰まりになる。弾は砲ごとに数えるので、砲の方を満たす */
const fill = me => { if (me.ammo >= 40) return; for (const G of me.guns) G.ammo = G.g.rounds; me.ammo = me.p.ammo; };
/* 落とした後の間合い。終われば true */
function felled(o, dt) { if (o.alive) return false; if (!S.won) { light(''); box.classList.add('mute'); pop([$t('game_27'), 0, 'kill'], 1); } S.won += dt; return S.won > 2.5; }
const ACT = [
  (w, me, o, dt) => { pin(me, o, 420, dt); fetch_(w, me, o, 440, dt); const on = inRing(me, o); if (on !== S.in) { S.in = on; if (on) shot(1500, .05, .3); } S.k = clamp(S.k + (on ? dt / HOLD : -dt * .15), 0, 1); if (S.k >= 1) { shot(2100, .07, .45); step(1); } },
  (w, me, o, dt) => { if (felled(o, dt)) return swap(2), true; if (!o.alive) return; pin(me, o, 330, dt); fetch_(w, me, o, 360, dt); fill(me); },
  (w, me, o, dt) => {
    if (felled(o, dt)) return swap(3), true; if (!o.alive) return; fill(me); const s = aimAt(me, o, 0), near = S.t > 1.2 && s.off < .24 && s.r < 640; if (!S.st && o.lull) pin(me, o, 620, dt);
    if (!S.st && (GRIP.following() || near)) { S.st = 1; S.t = 0; o.lull = 0; light('fire'); tell(); } else if (S.st && !GRIP.following() && !near && S.t > 1.5) { S.st = 0; light('chase'); tell(); } if (!GRIP.following()) fetch_(w, me, o, 560, dt);
  },
  (w, me, o, dt) => {
    const X = w.rush, H = X.hunter; if (H && S.st < 2) H.off = 0; if (S.st === 0) { if (S.t > 1.7) { S.st = 1; S.t = 0; light('move'); tell(); } else return; }
    if (S.st === 1) { if (S.t > 16 && !me.move) doMove('break'); if (me.move || !H) { S.st = 2; S.t = 0; light(''); tell(); if (H) { H.k = 'fast'; H.book = 'break'; } } return; }
    if (H && S.t > .6) H.grip = 0; if (!H) step(LAST); else if (S.t > 6) return swap(LAST), true;      // 前へ飛び出した時には、もう撃てるようにしておく
  },
  (w, me, o, dt) => { fill(me); if (!S.st) { if (!o.alive || S.t > 8) S.st = 2; else if (S.t > S.hush && !FLAIR.busy() && !o.pup && !(note && note.t > 0)) { S.st = 1; S.t = 0; tell(); } } else if (!box.hidden && (S.t > 5 || !o.alive)) box.hidden = true; }      // 振り切った場面とほめ言葉が終わってから、板を出す。もう落とした後なら出さない
];
/* advance から。場面を替えた時は true(そのコマは、そこで終わり) */
function frame(dt) {
  const w = fight, { me, foe } = w; S.t += dt; if (w.over) { if (!box.hidden) box.hidden = true; return false; }
  if (!me.alive) { if ((S.dead += dt) < 1.8) return false; S.fell++; fly(S.n); return true; }      // 海に落ちた時は、その課の初めから
  return !!ACT[S.n](w, me, foe, dt);
}
const steering = () => stick.id !== null || 'lrud'.split('').some(down);
/* 時間の進み。新しい釦を教える間は、押すまでほとんど止める。추격 では、自分で舵を取れば動きだす */
function pace(dt) { const to = S.n === 3 && S.st === 1 ? .035 : S.n === 2 && S.st === 0 && S.t > .7 && !steering() ? .05 : 1; S.pace += clamp(to - S.pace, -dt * 3.4, dt * 2.6); return S.pace; }

/* ---------- 画面に描く ---------- */
/* 最後の課より前は、計器を出さない。的と、照準と、指の動きだけ */
const bare = () => S.n < LAST;
function hud() {
  const { me, foe } = fight, k = 1 - S.pace; if (k > .02) { g.fillStyle = `rgba(4,16,52,${.44 * k})`; g.fillRect(0, 0, W, H); } HITFX.draw(); if (!me.alive) return;
  sayBox = area(); if (foe.alive) { drawFoeTag(me, foe, true); S.n ? drawSight(me, foe) : circle(me, foe); } RUSH.draw(); drawPops(); hand_(me, foe);
}
function circle(me, o) {
  const c = noseAt(me, o), p = spot(vis(o).pos), R = ringR(), shade = 'rgba(4,14,32,.40)', col = S.in ? GOLD : INK; if (!c.on) return; for (const [w, q] of [[3.2, shade], [1.3, col]]) { line(c.x - 12, c.y, c.x - 4, c.y, w, q); line(c.x + 4, c.y, c.x + 12, c.y, w, q); line(c.x, c.y + 4, c.x, c.y + 10, w, q); }
  arcAt(c.x, c.y, R, 0, 6.3, 4, shade); arcAt(c.x, c.y, R, 0, 6.3, 1.8, col); if (S.k > .01) { const a = -PI / 2 + S.k * 2 * PI; arcAt(c.x, c.y, R + 6, -PI / 2, a, 6, shade); arcAt(c.x, c.y, R + 6, -PI / 2, a, 3.6, GOLD); }
  if (S.in) return; const a = p.on ? Math.atan2(p.y - c.y, p.x - c.x) : Math.atan2(-p.vy, p.vx), q = R + 20 + (calm.matches ? 0 : 5 * Math.sin(clock * 6)); g.save(); g.translate(c.x + Math.cos(a) * q, c.y + Math.sin(a) * q); g.rotate(a); g.fillStyle = GOLD; g.strokeStyle = shade; g.lineWidth = 3; g.beginPath(); g.moveTo(11, 0); g.lineTo(-7, -9); g.lineTo(-7, 9); g.closePath(); g.stroke(); g.fill(); g.restore();
}
/* 親指の動きの手本。最初の課は、置く所から的の方へ。회피 は、기동 を押したまま右へ */
function hand_(me, o) {
  if (!touch) return; const dot_ = (x, y, a, r) => { g.globalAlpha = a; g.fillStyle = 'rgba(255,200,58,.92)'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.lineWidth = 2; g.strokeStyle = 'rgba(4,14,32,.5)'; g.stroke(); g.globalAlpha = 1; };
  if (S.n === 0 && stick.id === null && S.k < .5) {
    const b = PAGE.box($('rest')), x = b.width ? b.left + b.width / 2 : W * .16, y = b.width ? b.top + b.height / 2 : H * .74, c = noseAt(me, o), p = spot(vis(o).pos), a = p.on ? Math.atan2(p.y - c.y, p.x - c.x) : Math.atan2(-p.vy, p.vx), u = (clock % 1.7) / 1.7, k = calm.matches ? .8 : smooth((u - .12) / .36), R = 46; arcAt(x, y, R + 12, 0, 6.3, 1.6, GOLD);
    for (const q of [.45, .9]) arcAt(x + Math.cos(a) * R * q, y + Math.sin(a) * R * q, 2.2, 0, 7, 2, 'rgba(255,200,58,.55)'); dot_(x + Math.cos(a) * R * k, y + Math.sin(a) * R * k, calm.matches ? 1 : smooth(u / .1) * (1 - smooth((u - .84) / .16)), 17);
  }
  if (S.n === 3 && S.st === 1 && $('moves').hidden) {
    const b = PAGE.box($('move')); if (!b.width) return; const x = b.left + b.width / 2, y = b.top + b.height / 2, u = (clock % 1.6) / 1.6, k = calm.matches ? .9 : smooth((u - .34) / .2), L = 62; g.lineCap = 'round'; line(x + 34, y, x + L + 12, y, 7, 'rgba(4,14,32,.5)'); line(x + 34, y, x + L + 12, y, 3.4, GOLD); g.fillStyle = GOLD; g.beginPath(); g.moveTo(x + L + 24, y); g.lineTo(x + L + 9, y - 9); g.lineTo(x + L + 9, y + 9); g.closePath(); g.fill(); dot_(x + L * k, y, calm.matches ? 1 : smooth(u / .1) * (1 - smooth((u - .72) / .2)), 18);
  }
}

/* ---------- 始まりと終わり ---------- */
/* 初めての人の機体。表紙の KF-21 が飛び終わるころに、front.js が呼ぶ(game.js の crewSoon) */
const mine = () => wanted.me === ME && wanted.foe === FOE && craft.me?.id === ME && craft.foe?.id === FOE, crew_ = async () => { for (let i = 0; i < 4 && !mine(); i++) await Promise.all([board('me', ME), board('foe', FOE)]); };      // wanted: ほかの機体を呼んでいる途中なら、後から呼んだこちらが勝つ(game.js の board)
async function start(n = 0) {
  if (S.busy) return; S.busy = true; wake(); const late = setTimeout(() => UI.notice($t('menu_30')), 400);
  try { await crew_(); } catch (e) { console.error(e); S.busy = false; home(); return UI.notice(NO_KIT); } finally { clearTimeout(late); }
  const go = () => { S.busy = false; S.fresh = false; S.fell = 0; document.body.classList.remove('newcomer', 'aside'); lend({ me: ME, foe: FOE, skill: 'rookie', alt: ALT, arms: false, hour: HOUR }); fly(n); }; mode === 'menu' ? swipe(go) : go();
}
/* 題を横へ滑らせる。滑っている間は、front.js に置き場を毎コマ読ませる */
let slideT = 0; function slide(f) { const c = document.body.classList; c.add('sliding'); FRONT.S.move = 1; f(c); dirty = true; clearTimeout(slideT); slideT = setTimeout(() => { c.remove('sliding'); FRONT.S.move = -1; dirty = true; }, 1000); }
/* 初めての人の表紙を、いつもの表紙へ戻す。寄せてあれば、題が真ん中へ滑り、両側の柱が出る */
function home() { S.fresh = false; if (document.body.classList.contains('newcomer')) slide(c => c.remove('newcomer', 'aside')); crew().catch(e => console.warn(e)); }
function greet() { if (!S.fresh) return; STAT('first'); setTimeout(ask, calm.matches ? 0 : 500); }      // 読み込み中の絵が消えてから、題を左へ寄せて板を出す
function ask() { if (!S.fresh || mode !== 'menu') return; if (BESIDE) slide(c => c.add('aside')); SIGNUI.open({ fly: () => { SIGNUI.mark({ fly: 'go' }); start(0); }, skip: () => { STAT('first-skip'); SIGNUI.mark({ fly: 'skip' }); home(); } }); }
/* 実戦の決着。負けたら、そこからもう一度 */
function end() {
  if (!fight.over.win) { S.fell++; return fly(LAST); } const w = fight, m = w.me, row = (k, v) => `<span>${k} <b>${v}</b></span>`; mode = 'end'; STAT('school-end'); SIGNUI.mark({ fly: 'done' }); Object.assign(RUNLOG.learn, { aim: 1, fire: 1, chase: 1, turn: 1, shake: 1, flick: 1 }); saveRun(); off();
  document.body.classList.remove('cine'); openMoves(false); hint.id = ''; showHint(); stampGrade(''); plainCard(); $('verdict').textContent = $t('school_20'); $('why').textContent = wa($t('school_21')); $('tally').innerHTML = row($t('game_14'), m.fired ? $t('game_15', m.hits, m.fired, (100 * m.hits / m.fired).toFixed(0)) : $t('game_16')) + row($t('game_17'), Math.max(1, ...w.log.map(l => l.n)).toFixed(1));
  plainEnd(); $('replay').hidden = true; $('next').hidden = false; $('next').textContent = $t('school_22'); $('next').onclick = () => $('cvDuty').onclick(); $('again').textContent = $t('school_23'); label($('back'), $t('school_24'), 'home'); $('end').classList.remove('lost', 'fresh'); $('end').hidden = false; $('pad').hidden = $('hold').hidden = $('eye').hidden = true; drawTrack(); mixSound(); $('next').focus({ preventScroll: true }); CLIP.offer(); REEL.offer();
}
/* 結果の画面の맞대결 */
const duel = () => { toMenu(); goPage('cover'); ROOMS.open(); };
function off() { if (!document.body.dataset.school) return; delete document.body.dataset.school; box.hidden = true; light(''); S.pace = 1; if (!RUNLOG.learn.turn) RUSH.S.taught = 0; }
if (!SLIM) $('scSkip').onclick = () => { STAT('school-skip'); SIGNUI.mark({ fly: 'skip' }); swipe(() => { toMenu(); goPage('cover'); }); };
return { S, BESIDE, start, greet, frame, pace, hud, bare, talks, area, end, duel, off, crew: crew_ };
})();
