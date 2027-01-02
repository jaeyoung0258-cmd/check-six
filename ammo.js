'use strict';
/* ==================================================================
   弾の決まり。画面には依存しない(sim.js から呼ばれる)。画面に知らせたいことは w.fx に { k: 'ammo', what } として積む
   引き金  押しっぱなしだと、ひと続き(span)で途切れ、間(rest)を置いてまた出る。離して押し直せば、すぐ出る。照準が合っている間は、続きの減りが遅い。自分の機体だけの決まりで、訓練と、地上や海の標的を撃つ時は使わない(一気に浴びせて抜けるため)
   弾切れ  w.dry。ひとりの 연속 출격 では、相手に背を向けて離れれば、弾を受け取れる。1つの戦いで CAP 回まで。따라가기 を付けている間は、機体が相手から離れる向きへ飛ぶ(sim.js の guide)
   모의전  積んで出た分だけで戦う。機銃が空でもミサイルが残っていれば、そのまま戦う。何も無くなったら、相手に背を向けて離れれば、そこで終わりにして判定する(leave)。相手も撃ち尽くしていれば、離れなくても終わる
   동반 출격  同じく、積んで出た分だけ。何も無くなったら、相手に背を向けて離れれば、先に戻る(run.js の goHome)。みなが戻るか落とされるかして敵が残っていれば、弾を積んで、残った敵ともう一度戦う
   任せる  w.mop。僚機に残りを任せる。僚機の弾がよく効くようになる。僚機がいない連続出撃では、応援が1機来る。受け取れる分を使い切った時は、言わなくても来る
   人どうしで撃ち合う戦い(맞대결)では、飛んでいる間に弾は増えない(versus.js の refit が 0)。1 以上にした種類では、相手に背を向け、5秒まっすぐ飛び続けた時だけ受け取れる。かわせば止まって少しずつ減り、その間は相手にも知らせる(versus.js)。輪が閉じている間は、引き金は途切れない。任せる相手はいない
   訓練と 식별 では、弾切れの後の決まりは働かない。無限に撃てるようにはしない
   ================================================================== */
const AMMO = (() => {
const CAP = 2, BACK = 2.4, DUEL_ = { back: 5, off: PI / 2, n: 2 };                    // BACK: 背を向けてから、受け取り終わるまでの秒  DUEL_: 맞대결 の決まり。off は背を向けたと見なす角度、n はまっすぐと見なす G の上限
const bout = w => !w.net && !w.run && !w.play && !w.duty && !w.drill && !w.school, capOf = w => faceoff(w) ? w.net.rule.refit : bout(w) || trips(w) ? 0 : CAP;      // bout: 모의전の空戦。첫 비행(school.js)は、弾の事まで覚えなくてよいので、いままでどおり受け取れる
/* まっすぐ飛んでいるか。輪をかわせるほど進路を変えている間(juke.js の DUCK)は、まっすぐとは見なさない */
const level = o => Math.abs(o.n) < DUEL_.n && !o.move && !o.flung && !o.stall && JUKE.sway(o) < JUKE.DUCK[0];
const tell = (w, what, more) => w.fx.push({ k: 'ammo', what, ...more });
/* 撃ち続けて空になるまでの秒。型によって 5〜23 秒と開きがあるので、ひと続きの長さはこれに合わせる */
const lasts = o => o.p.guns.reduce((m, g) => Math.max(m, g.rounds / (g.rps * g.n)), 1), span = o => clamp(lasts(o) * .095, .45, 2.1), rest = o => clamp(3.4 - span(o), 1.2, 2.6);
/* 照準の合い具合。2 撃てば当たりそうな所に相手がいる  1 近い  0 外れている */
function bore(w, o) { const K = o.p.sight; let n = 0; for (const L of [w.them, w.wards]) for (const e of L) if (e.alive && e.team && len(sub(e.pos, o.pos)) < 1100) { const s = aimAt(o, e, 0); if (s.off < .7 && s.err < (K.gate || 1.3) * 2 / s.r + .006) return 2; if (s.err < .16) n = 1; } return n; }
/* 引き金を引いている間、毎ステップ(shoot から)。弾を出してよければ true */
function pull(w, o, on, dt) {
  const G = o.tug || (o.tug = { t: 0, rest: 0, n: 0 }); if (!on || w.drill || onSurf(w.foe) || !(o.ammo > 0)) { G.t = G.rest = 0; return on; }
  if (faceoff(w) && w.net.lock?.st === 'fire') { G.t = G.rest = 0; return true; }      // 맞대결 の勝負どころ。ここで途切れさせない
  if (G.rest > 0) { if ((G.rest -= dt) <= 0) G.t = G.rest = 0; return false; }
  G.t += dt * [1, .5, .25][bore(w, o)]; if (G.t > span(o)) { G.rest = rest(o); G.n++; tell(w, 'cut', { n: G.n }); } return true;
}
/* 弾切れの後の決まりを使う戦いか */
const may = w => !w.drill && !w.play?.dry && !w.chap?.dry && w.duty?.kind !== 'shadow';
const nearest = (w, o) => { let e = null, top = 1e9; for (const L of [w.them, w.wards]) for (const t of L) if (t.alive && t.team && !gone(t)) { const r = len(sub(t.pos, o.pos)); if (r < top) { top = r; e = t; } } return e; };
/* 毎ステップ(stepFight から) */
function step(w, dt) {
  const me = w.me; if (!may(w) || !w.hot || !me.alive || w.over || quiet(w) || me.ammo > 0) { w.dry = null; return; }
  if ((bout(w) || trips(w)) && me.msl?.n > 0) { if (!w.gunless) { w.gunless = 1; tell(w, 'dry', { left: 0 }); } w.dry = null; return; }
  const D = w.dry || (w.dry = { t: 0, k: 0, on: false, left: capOf(w) - (w.refit || 0), near: null }); if (!D.t) tell(w, 'dry', { left: D.left }); D.t += dt; if ((D.look = (D.look || 0) - dt) <= 0) { D.look = .1; D.near = nearest(w, me); }
  const X = w.rush, e = D.near; if (X && D.t < 8) { X.next = Math.max(X.next, w.t + 1.6); X.free = Math.max(X.free, w.t + .8); } if (!e) return;      // 離れる間は、新しい刺客を送らない
  if (!D.left) { if (trips(w) || bout(w) && !w.us.some(o => o !== me && o.alive)) leave(w, D, dt); else if (D.t > 1.6) hand(w); return; }
  if (faceoff(w)) { D.back = between(me.nose, norm(sub(e.pos, me.pos))) > DUEL_.off; D.on = D.back && level(me); D.bent = D.on || !D.back ? 0 : (D.bent || 0) + dt; D.k = clamp(D.k + dt / DUEL_.back * (D.on ? 1 : -.4), 0, 1); D.more = Math.max(1, Math.ceil((1 - D.k) * DUEL_.back)); if (D.k >= 1) load(w); return; }
  const P = sub(e.pos, me.pos), r = len(P) || 1, chased = X && (X.hunter || X.atk && X.atk.st !== 'come'); D.on = between(me.nose, mul(P, 1 / r)) > .6 || r > 1500; D.k = clamp(D.k + dt / BACK * (D.on ? chased ? .6 : 1 : -.4), 0, 1); if (D.k >= 1) load(w);
}
/* 모의전と 동반 출격 で、撃つ物が何も無くなった後。背を向けて離れるほど早く抜けられる。自分の撃ったミサイルが飛んでいる間は待つ */
function leave(w, D, dt) {
  const me = w.me, P = sub(D.near.pos, me.pos), r = len(P) || 1, bare = bout(w) && w.them.every(o => !o.alive || !(o.ammo > 0) && !(o.msl?.n > 0)) && !w.missiles.length; D.out = 1; D.on = between(me.nose, mul(P, 1 / r)) > PI / 2; if (bare && !D.bare) { D.bare = 1; tell(w, 'bare'); } if (w.missiles.some(m => m.by === me)) return;
  D.k = clamp(D.k + dt / (bare ? 3 : D.on ? 3 + 6 * clamp((1500 - r) / 1200, 0, 1) : -4), 0, 1); if (D.k >= 1 && !w.quit) { w.quit = bare ? 2 : 1; if (trips(w)) return goHome(w, me); w.limit = Math.min(w.limit, w.t); tell(w, 'out'); }
}
/* 弾を受け取る */
function load(w) {
  const me = w.me, half = w.run?.twist === 'half'; me.ammo = 0; for (const G of me.guns) { G.ammo = half ? Math.ceil(G.g.rounds / 2) : G.g.rounds; G.t = G.warm = 0; me.ammo += G.ammo; } w.refit = (w.refit || 0) + 1; w.dry = null; tell(w, 'load', { left: capOf(w) - w.refit });
}
/* 따라가기 の間の、離れる向き。離れなくてよい時は null */
function away(w, o) {
  const D = w.dry, e = D && (D.left || D.out) && o === w.me ? D.near : null; if (!e) return null; const d = horiz(sub(e.pos, o.pos)), s = Math.sign(dot(cross(d, horiz(o.f)), UP)) || 1, room = o.pos[1] - o.ground, y = room > 600 ? -.14 : room > 300 ? 0 : .12;
  if (faceoff(w) || D.out) { const a = between(horiz(o.f), d); if (a < 1.65) D.way = null; else if (!D.way && a > 1.9) D.way = horiz(o.f); if (D.way) return norm(add(D.way, [0, room > 600 ? -.05 : y, 0])); }      // 背を向けたら、その向きのまま、まっすぐ飛ぶ
  return norm(add(spin(d, UP, s * 2.1), [0, y, 0]));
}
/* 応援を呼べるか。僚機がいない連続出撃で、まだ呼んでいない時だけ */
const lends = w => !!w && !!w.run && !trips(w) && !w.net && !w.mop && !!w.dry && w.us.length < 4;
/* 僚機に残りを任せる。始められたら true */
function hand(w) {
  if (!w.team || w.mop || w.net || w.over || w.cleared) return false; let L = w.us.filter(o => o !== w.me && o.alive), o = null; if (!L.length) { if (!lends(w)) return false; L = [o = guest(w)]; }
  w.mop = { t: w.t }; w.order = 'mine'; w.mark = w.foe; w.orders.push({ t: w.t, k: 'mine' }); for (const m of L) { m.ai.pickT = 0; m.skill = 'vet'; m.tight = .5; m.punch = () => 4; } for (const e of w.them) if (e.alive) { if (e.grit) e.grit *= .7; e.p = { ...e.p, best: null, green: (e.p.green || .88) * .7, tol: e.p.tol * .85 }; } tell(w, 'hand', { o }); return true;      // 任せた後は、相手も浮き足立つ。長く待たせないため
}
/* 応援の1機。いちばん近い相手の後ろ上から入ってくる */
function guest(w) {
  const me = w.me, e = nearest(w, me), k = HUNT.wide(me), f = horiz(e.f), P = add(e.pos, add(mul(f, -640 * k), [0, 190, 0])); P[1] = Math.max(P[1], groundAt(P[0], P[2]) + 260); const o = enlist(makePlane(me.type, P, norm(sub(add(e.pos, mul(f, 80)), P)), Math.max(e.V * 1.2, me.best.vs)), 0, w.us.length + 1, 'vet');
  arm(o, eraOf(w.run).arms); o.soft = .5; o.tgt = e; o.late = false; Object.assign(o.ai, { mode: 'fight', t: 0, pickT: 3, pass: 1, side: 1 }); w.us.push(o); w.all.push(o); return o;
}
return { CAP, pull, step, away, hand, lends, span, rest, lasts };
})();
