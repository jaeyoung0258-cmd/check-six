'use strict';
/* ==================================================================
   2편(1970年代)の、後ろの席の目と耳。허락 が見張って数え、うしろに付かれたら教える
   敵は決まった筋書きでなく、ai.js のまま本物の飛び方で回り込んでくる。ここで決めるのは、見えているかどうかと、撃ってよい時だけ
     LOOKOUT.take(w, P, on)   任務の区切りの頭で1度。on(出来事, 中身) で知らせる
        cut 歌が切れた   early 叫ぶ前に曲がった   shout 叫んだ   clear うしろが離れた   call 見えていない敵を言った   bird 敵がミサイルを撃った   slip それが外れた   hurt 当たった
   見え方
     見えていない敵(o.hide)には、印も矢印も出さない。前にいて近ければ自分で見つかる。ほかは 허락 が時計の向きで言い、しばらく印が出る
     暗い夜(任務10)は、P.sight(o, r) 目で見えるか  P.sweep(o, r) 探知機に映るか  P.linger 見失うまでの秒 [狙っている相手, ほか, 言った相手] に替える
   うしろに付かれた時
     機首を向けられる → 歌が切れる → HUSH 秒で叫ぶ → GRACE 秒たってから、相手は撃てる。叫ぶ前に曲がり始めれば、撃てないまま抜けていく
   ================================================================== */
const LOOKOUT = (() => {
const { rel, far } = WAR, HUSH = 1.0, GRACE = .55, AGAIN = 2.3, DODGE = { break: 1, barrel: 1, scissors: 1, spiral: 1, splits: 1, immel: 1 };
/* 自機の受ける傷。機関砲は 0.065 倍、ミサイルは 0.45 倍。落とされてやり直すたびに、少しずつ軽くする */
const HURT = (by, msl) => (msl ? .45 : .11) * (1 - .18 * Math.min(3, fight?.play?.same || 0));
const HOUR = ['열두', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉', '열', '열한'], MANY = ['', '하나', '둘', '셋', '넷', '다섯', '여섯', '일곱', '여덟'];
const S = { w: null, on: null, th: null, st: '', t: 0, lost: 0, again: 0, held: 0, s0: [0, 0], early: 0, cuts: 0, shouts: 0, call: 3, mark: 0, hp: 100, tick: 0, birds: [], hour: '', who: null, told: -99 };
const live = w => w.them.filter(o => o.alive && !o.sunk), eye = o => o.eye ||= { k: 0, hold: 0, told: -99 };

/* ---------- 向き ---------- */
/* 自分の針路から見た、時計の数と上下。「세 시 위」 */
function clock(me, o) { const [x, y, z] = rel(me, o), h = Math.hypot(x, z), a = Math.atan2(y, h); return { n: (Math.round(Math.atan2(z, x) / (PI / 6)) + 12) % 12, up: a > .20 ? ' 위' : a < -.20 ? ' 아래' : '' }; }
const hourOf = (me, o) => { const q = clock(me, o); return `${HOUR[q.n]} 시${q.up}`; };
/* うしろから狙われている度合い。r 遠さ  tail 真うしろからのずれ  nose 相手の機首のずれ  vc 近づく速さ */
function aimOn(me, o) { const d = sub(me.pos, o.pos), r = len(d) || 1, u = mul(d, 1 / r); return { r, tail: between(me.f, u), nose: between(o.nose, u), vc: dot(sub(mul(o.f, o.V), mul(me.f, me.V)), u) }; }

/* ---------- 見張り ---------- */
/* 目で見つかる遠さ。大きな機体ほど遠くから。探知機は前の60度、海面すれすれの物は拾えない */
const SIGHT = o => 2600 + o.p.len * 130, radar = (me, o, r) => r < 19000 && between(me.nose, norm(sub(o.pos, me.pos))) < 1.0 && (o.pos[1] > 420 || r < 5000);
/* 水面に張り付いた相手(o.deep)は、上から見下ろしても海に紛れる。こちらも下りるか、すぐ近くまで寄れば見える */
const murk = (me, o, r) => o.deep && o.pos[1] - o.ground < 240 && me.pos[1] - o.pos[1] > 330 && r > 1400;
function eyes(w, dt) {
  const me = w.me, P = w.play, G = P.linger || [8, 2.4]; for (const o of w.them) { if (!o.alive || o.sunk) continue; const e = eye(o), r = far(o, me), on = (P.sight ? P.sight(o, r) : r < SIGHT(o) && !murk(me, o, r)) && WAR.VIEW.sees(o); if (on) e.hold = Math.max(e.hold, o === w.foe && r < 3400 ? G[0] : G[1]); else e.hold = Math.max(0, e.hold - dt * (o === w.foe && r < 5200 && !P.sight ? .4 : 1));      // 追っている相手は、後ろの席が目を離さない
    e.k = clamp(e.k + (e.hold > 0 ? dt / (on ? .2 + r / 2800 : .25) : -dt / .7), 0, 1); o.hide = e.k < .45; }
}
/* 手の空いた時に、まだ見えていない敵を言う。近い物から、まとまっている物は一緒に。うしろへ回ってくる相手は、くり返し言う
   目の前の相手を追っている間は、うしろへ回る者のことしか言わない */
function calls(w, P, dt) {
  const me = w.me, e0 = w.foe, lost = !!e0?.alive && !e0.sunk && !e0.hide && between(me.nose, norm(sub(e0.pos, me.pos))) > .95; S.gone = lost ? (S.gone || 0) + dt : 0;      // 追っている相手が画面から外れて、しばらくたった
  if (P.hushed || P.mute || S.th || (S.call -= dt) > 0) return; if (COMM.busy()) { S.call = .4; return; }
  const chase = e0?.alive && !e0.sunk && !e0.hide && far(e0, me) < 1900 && between(me.nose, norm(sub(e0.pos, me.pos))) < .8;
  const L = live(w).filter(o => { const hunt = o === BANDIT.S.hunter; if (o === e0 && S.gone > 2 && !o.sly && w.t - eye(o).told > 8) return true; if (!o.hide || o.sly && !P.sweep || chase && !hunt || w.t - eye(o).told < (hunt ? 12 : 16)) return false; const r = far(o, me); return P.sweep ? P.sweep(o, r) : !murk(me, o, r) && (r < 5200 || radar(me, o, r)); }); if (!L.length) { S.call = .5; return; }
  const o = L.reduce((a, b) => far(a, me) < far(b, me) ? a : b), G = L.filter(q => far(q, o) < 1100), r = far(o, me), n = G.length; for (const q of G) { const e = eye(q); e.hold = P.linger ? P.linger[2] : r > 5000 ? 9 : 4.5; e.k = 1; e.told = w.t; q.hide = false; }
  S.call = 5.5 + 3 * Math.random(); S.on?.('call', { o, n: G.length, r, s: tell(w, o, n, r) });
}
/* どこに、何をしているか。同じ向きが続けば「아직」。数は、まとまっている時だけ */
function tell(w, o, n, r) {
  const me = w.me, H = hourOf(me, o), A = aimOn(me, o), recent = w.t - S.told < 26, same = recent && S.hour === H, again = recent && S.who === o; S.hour = H; S.who = o; S.told = w.t;
  if (n > 1) return `${H}, ${MANY[Math.min(n, 8)]}이요.`; if (r > 5000) return `${H}, ${Math.round(r / 1000)}킬로요.`;
  if (o === BANDIT.S.hunter || A.nose < .45 && A.tail < 1.1) return !again ? `${H}, 우리 뒤로 돌아요.` : same ? `아직 ${H}요.` : A.tail < .9 && r < 2400 ? `${H}, 다 돌아왔어요.` : `이제 ${H}요.`; if (o.pos[1] - o.ground < 190) return `${H}, 물에 붙어서 가요.`;
  if (o.f[1] > .34) return `${H}, 올라가요.`; if (A.nose < .6 && A.vc > 110) return `${H}, 이쪽으로 와요.`; if (o.f[1] < -.32) return `${H}, 내려가요.`; if (A.nose > 2.2 && A.vc < -25) return `${H}, 달아나요.`;
  return same ? `아직 ${H}요.` : `${H}요.`;
}
/* 狙う相手。見えている中から、機首に近い物へ。自分で選んだ直後は動かさない(team.js の aimNext と同じ考え) */
function pickFoe(w, dt) {
  const me = w.me; w.pin = Math.max(w.pin || 0, 1); w.gone = 0; if (w.pin > 1.05 && w.foe.alive && !w.foe.hide) return; const A = live(w).filter(o => !o.hide); if (!A.length) return;
  const cost = o => between(me.nose, norm(sub(o.pos, me.pos))) + far(o, me) / 1700 - (o === S.th && S.st === 'shout' ? .1 : 0) - (o.b_?.leg === 'dive' && o.b_.at !== me ? 1.4 : 0), b = A.reduce((x, o) => cost(o) < cost(x) ? o : x), f = w.foe, bad = !f.alive || f.sunk || f.hide;
  if (b === f || !bad && (cost(b) > cost(f) - (far(f, me) < 1800 ? 1.3 : .8) || me.msl?.lock > .3 && between(me.nose, norm(sub(f.pos, me.pos))) < .3)) { S.mark = 0; return; } S.mark += dt; if (S.mark > (bad ? .25 : .8)) { S.mark = 0; setFoe(w, b, 1); }
}

/* ---------- うしろ ---------- */
const reach = (o, q) => (o.msl?.n > 0 ? 2100 : 850) + 2.2 * Math.max(0, q.vc), onTail = (o, q) => q.r < reach(o, q) && q.tail < 1.12 && q.nose < .34;
function tail(w, P, dt) {
  const me = w.me; if (!me.alive || P.mute || me.rail) { if (S.th) drop(); return; }
  if (!S.th) { let best = null, top = 1e9; for (const o of live(w)) { if (o.tgt !== me || o.rail || o.sly) continue; const q = aimOn(me, o); if (onTail(o, q) && q.r < top) { top = q.r; best = o; } } S.near = best ? (S.near || 0) + dt : 0; if (!best || S.near < .12) return; Object.assign(S, { th: best, st: 'hush', t: 0, lost: 0, held: 0, s0: JETS.S.stick.slice(), near: 0 }); S.cuts++; HUMMER.cut(); S.on?.('cut', best); return; }
  const o = S.th, q = aimOn(me, o), gone = !o.alive || o.sunk || o.tgt !== me; S.t += dt; S.lost = gone || q.r > reach(o, q) * 1.35 || q.tail > 1.5 || q.nose > .8 ? S.lost + dt : 0; if (gone || S.lost > (S.st === 'hush' ? .35 : 1.1)) return drop(1);
  if (S.st === 'early' && w.t > o.wait_ - .2) return drop(1);      // 叫ぶ前に曲がれば、相手は勢い余って抜けていく
  if (S.st === 'hush') { if (turned(me, dt)) return dodged(w, o); if (S.t >= HUSH) { S.st = 'shout'; S.again = 0; S.shouts++; shown(o); S.on?.('shout', { o, s: hourOf(me, o), n: S.shouts, r: q.r }); } return; }
  shown(o); if (S.st === 'shout' && (S.again += dt) > AGAIN && !COMM.busy()) { S.again = 0; S.on?.('still', { o, s: hourOf(me, o), r: q.r }); }
}
const shown = (o, T = 2.5) => { const e = eye(o); e.k = 1; e.hold = Math.max(e.hold, T); o.hide = false; };
function drop(tell) { const o = S.th, st = S.st; S.th = null; S.st = ''; S.t = 0; if (o.alive) { BANDIT.shaken(o); fight.play.shaken?.(o); } if (tell && st !== 'hush') S.on?.('clear', o); }
/* 歌が切れてから叫ぶまでの間に、機動を始めるか、操縦桿を大きく倒し直したか */
function turned(me, dt) { if (S.t < .10) return false; const m = me.move, [x, y] = JETS.S.stick, n = Math.hypot(x, y), n0 = Math.hypot(...S.s0), flip = n > .72 && (n0 < .38 || (x * S.s0[0] + y * S.s0[1]) / (n * n0) < .64); S.held = flip ? S.held + dt : 0; return !!m && !!DODGE[m.id] && m.t < S.t && m.t > .05 || S.held > .15; }
function dodged(w, o) { S.st = 'early'; S.early++; shown(o); o.wait_ = w.t + 2.4; o.ai.lock = 0; SCENE.S.pop = { t: 0, ok: 1, r: 0 }; view.shake = Math.max(view.shake, .35); try { navigator.vibrate?.([14, 40, 14]); } catch {} S.on?.('early', o); }

/* ---------- 敵の考え ---------- */
/* 自機を撃ってよいか。前から来る相手と、もう言った相手だけ。うしろの相手は、叫んで GRACE 秒たってから */
function mayFire(w, o) { const q = aimOn(w.me, o); if (w.t < (o.wait_ || 0)) return false; if (q.tail > 1.5) return !o.hide; if (S.th !== o) return false; return S.st === 'early' || S.st === 'shout' && S.t > HUSH + GRACE; }
const stray = (w, o) => { const A = w.play.arena; if (!A) return false; const d = Math.hypot(o.pos[0] - A[0], o.pos[2] - A[2]); if (d > A[3]) o.back_ = 1; else if (d < A[3] * .6) o.back_ = 0; return o.back_; };
function mind(w, o, dt) {
  if (o.rail || !o.alive) return { L: UP, thr: 1, fire: !!o.trigger }; let c;
  if (o.away) { const d = o.away, low = o.pos[1] - o.ground; c = { L: toward(o, norm([d[0], clamp((700 - low) / 900, -.25, .2), d[2]]), Math.max(2.5, o.nSus)), thr: 1, fire: false }; return c; }
  const think = w.play.think; if (!think && stray(w, o)) { const A = w.play.arena, d = sub(A, o.pos), h = Math.hypot(d[0], d[2]); c = { L: toward(o, norm([d[0], clamp(d[1] / h, -.2, .2) * h, d[2]]), Math.max(2.5, o.nSus)), thr: 1, fire: false }; }
  else c = o.team && think ? think(w, o, dt) : o.team && BANDIT.S.w === w ? BANDIT.fly(w, o, dt) : wingPilot(o, w, dt); if (o.peace) c.fire = c.msl = 0; if (o.team && o.tgt === w.me && (c.fire || c.msl) && !mayFire(w, o)) c.fire = c.msl = 0; return c;
}
/* 毎歩。P.look から */
function step(w, P, dt) {
  if (!P.peace && !w.me.guard) w.me.guard = HURT;      // 始まりの画で機体を置き直すと(war.js の put)、受ける傷が 0 に戻っている
  if (!w.me.alive || WAR.failed || S.w !== w) return;      // 落ちた後は何も言わない。言いかけの声が、やり直しの頭に残るため
  eyes(w, dt); pickFoe(w, dt); tail(w, P, dt); calls(w, P, dt); const me = w.me; if (me.hp < S.hp - .01) { const by = me.hitBy?.by; S.hurt = (S.hurt || 0) + S.hp - me.hp; if (!(S.sore > 0)) { S.on?.('hurt', { o: by, hp: me.hp }); S.sore = 1.6; } } S.sore = Math.max(0, (S.sore || 0) - dt); S.hp = me.hp;
  for (const m of w.missiles) if (m.prey === me && !m.told_) { m.told_ = 1; S.birds.push(m); S.on?.('bird', { m, o: m.by }); } S.birds = S.birds.filter(m => { if (m.live && m.tgt) return true; if (!m.dmg && !(m.best < 12)) S.on?.('slip', m); return false; });
}
function take(w, P, on, keep) {
  if (S.w !== w) Object.assign(S, { w, hp: w.me.hp, sore: 0, mark: 0, near: 0, call: 3, birds: [], who: null, told: -99 }); if (!keep) Object.assign(S, { early: 0, cuts: 0, shouts: 0 }); S.on = on; S.th = null; S.st = ''; P.mind = mind; w.pin = 1; Object.assign(w.me, { guard: HURT, safe: 0, sure: 0 });      // 1편의 仕組みは自機に弾を当てないので、ここで外す
}
/* 画面の縁の、うしろの相手の向き。叫んでから出る */
function draw(w) { for (const m of S.birds) if (m.live && m.tgt) edge({ alive: 1, pos: m.pos }, '#ff5a48', S.w.t % .24 < .14 ? 1 : .35); const o = S.th; if (!o || S.st === 'hush' || !o.alive) return; edge(o, '#ff5a48', o.firing || S.t % .5 < .32 ? 1 : .45); }
/* 画面の外にいる機体の向きを、縁の矢印で示す */
function edge(o, col, a0) {
  if (!o.alive) return; const p = spot(vis(o).pos || o.pos), on = p.on && p.x > 20 && p.x < W - 20 && p.y > 40 && p.y < H - 40; if (on) return; const a = p.on ? Math.atan2(p.y - H / 2, p.x - W / 2) : Math.atan2(-p.vy, p.vx), R = Math.min(W, H) * .33, x = W / 2 + Math.cos(a) * R * 1.25, y = H / 2 + Math.sin(a) * R * .86;
  g.save(); g.translate(x, y); g.rotate(a); g.globalAlpha *= a0; g.lineJoin = 'round'; g.beginPath(); g.moveTo(15, 0); g.lineTo(-7, -12); g.lineTo(-2, 0); g.lineTo(-7, 12); g.closePath(); g.lineWidth = 5; g.strokeStyle = 'rgba(4,14,32,.55)'; g.stroke(); g.fillStyle = col; g.fill(); g.restore();
}
return { S, take, step, mind, draw, edge, hourOf, aimOn, show: shown, HOUR, MANY, HUSH, get busy() { return !!S.th; } };
})();
