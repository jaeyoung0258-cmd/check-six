'use strict';
/* ==================================================================
   時代ごとの機体と武装。時代ごとに、乗れる機体も、積む武装も、戦い方も違う
     1950년대    機銃だけ。プロペラ機どうし(0)と、ジェット機どうし(1)
     1970년대    機銃と、後ろからしか捉えられない熱追尾ミサイル。フレアはまだ積んでいないので、曲がって振り切る(2)
     2010~20년대  40km 離れて始まり、レーダーミサイルを撃ち合ってから近付く(3。中身は radar.js)
   ここに書いた積み方は、LOADOUT にそのまま入る。だから 모의전、맞대결、편대전、동반 출격、훈련 のどれでも、同じ機体なら同じ物を同じ数だけ積む。モードごとに変えないこと
   並びの番号は部屋の約束(table.js の o, v, M.e)で送る。함께 출격の時代(run.js の ERAS)の番号も同じ。足したり並べ替えたりしたら、TABLE の V も上げる
     name 名前の文(lang/)の鍵  sub 同じ年代を分ける時の短い名前  y 空に立てる年  L 乗れる機体。初めの2つは、ふたりが何も選んでいない時の物  alt 始める高さ(m)
     load 機体ごとの武装。形は missile.js の LOADOUT と同じで、far に2種類目(レーダーミサイル)。書いていない機体は機銃だけ
     gap  始まりの、ふたりの間の距離(m)。無ければ、いつもの目に見える距離から(versus.js の rule)
     rule versus.js の MODES の決まりのうち、この時代では違う物
     own この時代だけ説明が違う機体(lang/ の pick_u_ + 型)  up その機体の、年の代わりに書く言葉  plain 機体の年を出さない(1970년대 には、韓国や北朝鮮に入ったのが 80 年代の機体も混ざる)
   ================================================================== */
const AFAR = 40000, HALLS = (() => {
/* 1970년대 の熱追尾ミサイル(名前の後ろに _)。後ろからしか捉えられず、狙われた側にフレアも無いので、避け方は曲がることだけになる。同じ旋回を続ける相手には当たり、着く間際に切り返した相手からは外れるように、曲がり方をほかのモードの物より良くしてある(実物に近い元の値では、回っている相手にほとんど当たらず、積む意味がなかった)
   balk 着く間際に急に向きを変えた相手を、見失う割合(missile.js の shrug)  pure 相手の後ろで、これより離れていれば、따라가기 が機銃の狙いではなく相手そのものへ機首を向ける(m)。ミサイルが残っている間だけ */
const OLD = { gim: 38, CL: 13, tau: .30, nav: 4, jit: 2.6, balk: .85, pure: 600 };
for (const [id, more] of [['aim9p', { g: 24, slew: 23 }], ['r3s', { g: 21, slew: 21 }], ['pl2', { g: 21, slew: 21 }]]) MISSILES[id + '_'] = { ...MISSILES[id], ...OLD, ...more, id: id + '_', form: id };
const bare = id => ({ ...LOADOUT[id], kind: LOADOUT[id].kind + '_', flares: 0 }), FL = 60;      // bare: フレアの無い頃の、同じ積み方
return [
  { name: 'pick_41', sub: 'pick_43', y: 1950, L: ['p51', 'yak9p', 'il10'], alt: 1700 },
  { name: 'pick_42', sub: 'pick_44', y: 1953, L: ['f86', 'mig15', 'mig17'], alt: 2600 },
  { name: 'pick_39', y: 1970, L: ['f4e', 'mig21', 'f5e', 'mig23', 'f4d', 'mig19s', 'f5a', 'a5'], alt: 3000, plain: 1, own: ['f5e'], load: {
    f4d: bare('f4d'), f4e: bare('f4e'), f5a: bare('f5a'), f5e: bare('f5e'), a5: bare('a5'),
    mig21: { kind: 'r3s_', n: 2, flares: 0, at: [-1.38, -.50, 2.20, .42] }, mig19s: { kind: 'r3s_', n: 2, flares: 0, at: [-2.20, -.42, 3.00, .34] },
    mig23: { kind: 'r3s_', n: 4, flares: 0, at: [1.45, -1.135, .62, .16], more: [[.30, -.16, 2.02, .44]] }
  }, rule: { far: 600, tame: .6 } },
  { name: 'pick_40', y: 2020, L: ['f16c', 'mig29', 'f15k', 'kf21', 'f35a', 'fa50'], alt: 5000, own: ['f16c', 'mig29', 'fa50'], up: 'pick_48', load: {
    f16c: { kind: 'aim9x', n: 2, flares: FL, at: [-1.34, -.30, 3.99, .30], far: { kind: 'aim120c', n: 4, at: [-1.20, .02, 4.80, 0], more: [[-.57, -.38, 3.05, .36]] } },
    f15k: { kind: 'aim9x', n: 4, flares: FL, at: LOADOUT.f15k.at, more: LOADOUT.f15k.more, far: { kind: 'aim120c', n: 4, at: [2.35, -.80, 1.72, .10], more: [[-1.60, -.80, 1.72, .10]] } },
    fa50: { kind: 'aim9x', n: 2, flares: FL, at: LOADOUT.fa50.at, far: { kind: 'aim120c', n: 2, at: [-.75, -.28, 3.25, .32] } },
    f35a: { kind: 'aim120c', n: 4, flares: FL, at: [.60, -.95, .62, 0], more: [[.60, -.95, .62, 0]], bay: 1 },
    kf21: { kind: 'irist', n: 2, flares: FL, at: LOADOUT.kf21.at, far: { kind: 'meteor', n: 4, at: [2.30, -1.10, .62, .02], more: [[-1.70, -1.10, .62, .02]] } },
    mig29: { kind: 'r73', n: 2, flares: FL, at: LOADOUT.mig29.at, far: { kind: 'nkmrm', n: 4, at: [-.25, -.50, 2.70, .42], more: [[-1.17, -.45, 3.60, .36]] } }
  }, rule: { T: 300, more: 0, wins: 2, gap: AFAR, hot: 1, tame: .6 } }
].map(E => ({ ...E, L: E.L.filter(id => AIRCRAFT[id]) }));
})();
/* 고르는 화면に並べる年代。in はその中の HALLS の番号  duo 함께 출격の時の名前(run.js の ERAS は 1986年) */
const AGES = [{ name: 'pick_38', in: [0, 1] }, { name: 'pick_39', duo: 'pick_46', in: [2] }, { name: 'pick_40', in: [3] }], ageOf = e => AGES.findIndex(A => A.in.includes(e));
/* どのモードでも同じ物を積む */
for (const E of HALLS) Object.assign(LOADOUT, E.load);
/* その機体が乗れる時代。無い機体もある(su7, a37, su25) */
const hallBy = id => HALLS.find(E => E.L.includes(id));
/* レーダーミサイルを積んだ機体どうしが向かい合って始める時の、間の距離(m)。片方でも積んでいなければ 0 で、いつもの目に見える距離から始める */
const afar = (a, b) => [a, b].every(id => racksOf(true, id).some(L => MISSILES[L.kind].radar)) ? AFAR : 0;
