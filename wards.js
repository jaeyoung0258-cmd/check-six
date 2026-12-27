'use strict';
/* ==================================================================
   任務で守る機体・止める機体。戦わず、決めた針路をまっすぐ飛ぶ(飛ばし方は team.js の ferry)
   寸法は公表値(m)。機体座標は x=前, y=上, z=右、原点は重心のあたり
   cruise: ふだんの速さ km/h(真対気速度)  hard: 1発あたりの傷みやすさ(戦闘機がおよそ 1)  hull: 被弾判定の外形。書き方は aircraft.js と同じ
   engines: エンジンの位置 [x, y, |z|](煙と炎の出どころ)。操縦できる機体ではないので ward: 1 を付け、機体選びには出さない
   ================================================================== */
const WARD_TYPES = {
  /* @full */
  c54: {
    name: NAMES.c54, full: NAMES.c54_full, side: 'rok', year: 1950, engine: 'prop', m: 28000, S: 135.6, b: 35.8, len: 28.6, cruise: 300, hard: .30,
    engines: [[3.6, -.7, 4.4], [3.2, -.4, 9.0]],
    hull: { body: [-16.4, 12.0, 0, 1.75, 1.60], wing: [2.6, -.07, -2.7, .11, 17.9, -1.05], fin: [-16.8, -12.4, 1.3, 6.4, 0], stab: [-16.4, -13.0, 6.0, .9], eng: [-2.6, 2.6], pit: [9.4, 11.6] }
  },
  b29: {
    name: NAMES.b29, full: NAMES.b29_full, side: 'rok', year: 1951, engine: 'prop', m: 50000, S: 161.3, b: 43.1, len: 30.2, cruise: 370, hard: .17,
    engines: [[4.6, -.3, 5.2], [4.0, 0, 10.8]],
    hull: { body: [-17.4, 12.6, 0, 1.50, 1.45], wing: [2.9, -.13, -2.7, .06, 21.5, .2], fin: [-17.2, -11.4, 1.1, 7.1, 0], stab: [-17.0, -13.6, 6.55, .5], eng: [-2.6, 2.8], pit: [9.8, 12.4] }
  },
  /* @end */
  tu2: {
    name: NAMES.tu2, full: NAMES.tu2_full, side: 'red', year: 1951, engine: 'prop', m: 10400, S: 48.8, b: 18.9, len: 13.8, cruise: 400, hard: .42,
    engines: [[2.6, -.15, 2.9]],
    hull: { body: [-8.0, 5.7, 0, .95, .72], wing: [1.7, -.05, -2.0, .14, 9.4, -.1], fin: [-8.2, -5.8, -.2, 2.1, 2.6], stab: [-7.7, -6.0, 2.7, .5], eng: [-1.8, 1.6], pit: [2.6, 4.4] }
  },
  an2: {                                      // 複葉の輸送機。海と山すそに張り付いて、時速185kmで忍び込む
    name: NAMES.an2, full: NAMES.an2_full, side: 'red', year: 1953, engine: 'prop', m: 5200, S: 71.5, b: 18.2, len: 12.4, cruise: 185, hard: .55,
    engines: [[2.0, -.05, .25]],
    hull: { body: [-9.0, 2.6, .05, 1.10, .85], wing: [1.05, 0, -1.40, 0, 9.1, 1.4], fin: [-9.4, -6.6, .6, 2.8, 0], stab: [-9.0, -7.0, 3.6, .35], eng: [1.2, 2.6], pit: [-.4, 1.2] }
  },
  /* @full */
  rb47: {
    name: NAMES.rb47, full: NAMES.rb47_full, side: 'rok', year: 1965, engine: 'jet', m: 70000, S: 132.7, b: 35.4, len: 33.5, cruise: 780, hard: .19,
    engines: [[.6, -.2, 6.55], [-5.5, .7, 14.25]],
    hull: { body: [-16.8, 15.6, -.05, 1.60, 1.20], wing: [6.66, -.743, 1.38, -.57, 17.7, 1.35], fin: [-17.3, -10.5, 1.2, 6.1, 0], stab: [-17.6, -13.0, 5.05, 1.45], eng: [.4, 5.3], pit: [8.0, 12.6] }
  },
  tu16: {
    name: NAMES.tu16, full: NAMES.tu16_full, side: 'red', year: 1983, engine: 'jet', m: 72000, S: 164.6, b: 33.0, len: 34.8, cruise: 760, hard: .18,
    engines: [[-6.4, -.05, 1.95]],
    hull: { body: [-19.0, 14.8, 0, 1.40, 2.0], wing: [5.6, -.79, -3.8, -.37, 16.5, -.5], fin: [-19.6, -11.0, 1.2, 7.3, 0], stab: [-19.7, -13.8, 5.9, 1.1], eng: [-6.4, 6.6], pit: [10.4, 13.0] }
  },
  /* @end */
  il28: {
    name: NAMES.il28, full: NAMES.il28_full, side: 'red', year: 2022, engine: 'jet', m: 18400, S: 60.8, b: 21.45, len: 17.65, cruise: 700, hard: .34,
    engines: [[-4.0, -.24, 3.25]],
    hull: { body: [-9.4, 7.8, 0, 1.0, .92], wing: [1.95, -.085, -2.0, .121, 10.7, .5], fin: [-9.9, -5.6, .8, 4.1, 0], stab: [-9.7, -6.6, 3.55, 1.0], eng: [-4.2, 4.0], pit: [2.2, 5.0] }
  },
  /* @full */
  b52: {
    name: NAMES.b52, full: NAMES.b52_full, side: 'rok', year: 1976, engine: 'jet', m: 150000, S: 371.6, b: 56.4, len: 47.7, cruise: 760, hard: .15,
    engines: [[7.0, -1.6, 10.3], [2.2, -1.9, 18.1]],
    hull: { body: [-26.4, 21.2, 0, 1.95, 1.55], wing: [8.6, -.70, -3.4, -.42, 28.2, 1.3], fin: [-26.4, -19.0, 1.6, 10.6, 0], stab: [-25.8, -20.6, 7.9, 1.2], eng: [-3.0, 5.0], pit: [16.6, 19.8] }
  },
  mig19: {
    name: NAMES.mig19, full: NAMES.mig19_full, side: 'red', year: 1983, engine: 'jet', m: 7400, S: 25.0, b: 9.2, len: 12.5, cruise: 700, hard: .60,
    engines: [[-6.0, 0, .45]],
    hull: { body: [-6.2, 6.2, 0, .78, .74], wing: [2.9, -1.38, -1.6, -.98, 4.6, .05], fin: [-6.2, -2.8, .7, 2.9, 0], stab: [-6.6, -4.8, 2.5, .1], eng: [-6.0, -1.4], pit: [2.4, 4.2] }
  },
  rc135: {
    name: NAMES.rc135, full: NAMES.rc135_full, side: 'rok', year: 2003, engine: 'jet', m: 110000, S: 226.0, b: 39.9, len: 41.1, cruise: 800, hard: .17,
    engines: [[5.6, -2.3, 8.3], [0.6, -1.9, 14.2]],
    hull: { body: [-20.6, 18.6, 0, 2.05, 1.85], wing: [8.0, -.72, -3.6, -.38, 19.9, -1.1], fin: [-21.4, -15.0, 1.7, 9.6, 0], stab: [-21.0, -16.6, 6.3, .9], eng: [-3.0, 4.6], pit: [15.0, 17.8] }
  }
  /* @end */
};
/* 飛行の計算には使わないが、機体の値を読む所(照準・表示・記録)が困らないように埋めておく */
for (const [id, a] of Object.entries(WARD_TYPES)) {
  Object.assign(a, { id, ward: 1, era: -1, ammo: 0, v0: 850, nMax: 2.5, nMin: -1, tol: 2, gOn: 1, roll: [[0, 12]], rollT: 1, brake: 0, vne: 1100, snap: 0, style: '', alt: 3000, guns: [{ kind: 'm2', n: 1, rps: 1, rounds: 0, at: [0, 0, 0] }] });
  a.best = Array.from({ length: 14 }, () => ({ vs: a.cruise / 3.6, ws: .05, vc: a.cruise / 3.6 }));
}
Object.assign(AIRCRAFT, WARD_TYPES);
