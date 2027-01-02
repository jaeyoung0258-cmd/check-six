'use strict';
/* ==================================================================
   急降下の速さの見せ方。機首が下がり、速さが乗るほど強く出る(S.k 0〜1)
   画面: 画角が広がる分だけカメラが寄るので、自機の大きさは変わらないまま、海と雲だけが四隅へ流れていく。加速している間は、機体がカメラを少し置いていく。四隅はにじむ(game.js の rushNow)
   空気: すぐ横を抜ける筋が長く明るくなり、薄い霧のちぎれが後ろへ飛ぶ。進む先は、相手を狙う所なので空けておく
   音:   風が大きく、高く鳴る(sound.js の mixSound)
   釦の急降下攻撃(moves.js の boom)だけでなく、自分の手で突っ込んだ時にも、少し弱く出る。ひとりでも対戦でも同じ。見た目と音だけで、飛び方と当たりの計算には触らない
   端末が「動きを減らす」なら、音だけにする。物語の任務では、任務の定義に norush: true と書けば出ない。爆弾を落とす所と、的が無い所(mute)では、空気と音だけにして、画面は広げず、揺らさない
   ================================================================== */
const PLUNGE = (() => {
/* full 0 出さない  1 空気と音だけ  2 全部    live 前のコマで、いつもの視点(後ろからか操縦席)だったか。場面や撃墜の画が受け持っている間は出さない    lag 置いていかれる分(0〜1) */
const S = { k: 0, full: 0, live: 0, lag: 0, V: 0, me: null, of: null, hum: 0 }, ramp = (x, a, b) => smooth(clamp((x - a) / (b - a), 0, 1)), near = (dt, k) => 1 - Math.exp(-dt * k);
const diving = me => me.move?.id === 'boom' && !me.move.st;
/* いまの突っ込みの深さ。釦の時は始めから出す。手で飛ぶ時は、速さが乗ってからで、強く旋回している間は出さない(回るたびに画面が広がったり縮んだりしないように) */
function depth(me) {
  const d = -me.f[1], v = me.V / me.best.vs; return diving(me) ? ramp(d, .02, .34) * lerp(.72, 1, ramp(d, .3, .6)) * lerp(.7, 1, ramp(v, .75, 1.25)) : .85 * ramp(d, .22, .60) * ramp(v, .95, 1.5) * (1 - ramp(me.n, 2.6, 4.4));
}
/* 毎コマ、カメラを決める前に(game.js の advance)。dt 実際の時間  t ゲームの中の時間 */
function step(dt, t) {
  const w = fight, me = w.me, P = w.play; if (S.me !== me) Object.assign(S, { me, k: 0, lag: 0, V: me.V });
  S.full = !S.live || !me.alive || w.over || me.rail || KC.on || shadowOn() || P?.D?.norush ? 0 : P && (P.bomb || P.mute === 1) ? 1 : 2; S.live = 0;
  const to = S.full ? depth(me) : 0, a = t > 0 ? (me.V - S.V) / t : 0; S.V = me.V; S.k += (to - S.k) * near(dt, !S.full ? 9 : to > S.k ? 1.8 : diving(me) ? .8 : 2.6); if (S.k < .004) S.k = 0; S.lag += (clamp(a / 7, 0, 1) * S.k - S.lag) * near(dt, 2.4);
  const m = me.move, loud = S.full > 1 && !calm.matches; if (m?.id === 'boom' && !m.st && m !== S.of && me.f[1] < -.22) { S.of = m; snd('dive', { v: .6, rate: 1.05 }); if (loud) { view.push = 1; view.shake = Math.max(view.shake, .6); hum([12, 30, 34]); } }      // 釦の急降下で、機首が落ちた瞬間。一気に置いていかれる
  if (loud && S.k > .45 && touch && (S.hum -= dt) <= 0) { S.hum = .20; hum(Math.round(6 + 12 * S.k)); }      // 機体の震え。手に伝わるかどうかの、ごく短い物
}
const hum = q => { if (prefs.buzz) try { navigator.vibrate?.(q); } catch {} };
const long = v => (v + 190) / 2;                     // 筋の長さに使う速さ。遅い機体でも、流れて見えるように
const on = () => S.full > 1 && !calm.matches ? S.k : 0;
/* 薄い霧のちぎれ。空に据え付けた点なので、通り過ぎる速さは機体の速さそのもの。進む先の近くに見える物は、流れずに四角い塊に見えるので、長く伸びて見える所まで来てから出す */
const BOX = 220, WISP = Array.from({ length: 110 }, () => [rand(0, 1), rand(0, 1), rand(0, 1), rand(0, 1)]);
function draw() {
  const me = fight.me, k = S.full && !calm.matches && me.alive ? S.k : 0; if (k < .04) return; const c = view.pos, L = long(me.V) * (.03 + .05 * k);
  for (let i = few ? 43 : 109; i >= 0; i--) { const s = WISP[i], d = [0, 1, 2].map(j => ((s[j] * BOX - c[j]) % BOX + BOX) % BOX - BOX / 2), z = dot(d, me.f), e = Math.hypot(...mad(d, me.f, -z)); if (z < 6 || e < 14) continue; const w = 1.2 + 4.4 * s[3] ** 2, p = add(c, d); fx.streak(mad(p, me.f, -L), mad(p, me.f, L), w, 2.3, [1, 1, 1], k * (.44 - .20 * s[3]) * smooth((108 - z) / 40) * smooth((e - 14) / 16) * smooth((L * e / (z * w) - 1) / 1.6)); }
}
return { S, step, draw, long,
  get wide() { return 16 * on(); },           // 画角に足す角度
  get back() { return .30 * S.lag * (on() ? 1 : 0); },      // カメラが遅れる割合
  get rattle() { return .46 * on(); },        // カメラの震え(view.shake)の下限
  get buffet() { return .05 * on() ** 2; },   // 機体がカメラの前で揺れる幅(m)
  get hold() { return on(); }                 // 相手へ画角を絞るのを、どれだけ控えるか
};
})();
