/* どの種類の戦いでも、同じ機体が同じ性能、武装、丈夫さで飛ぶかを、画面なしで確かめる。모의전(新米とベテラン、1対1、1対2、2対4)、1대1(기본, 수동)、편대전、동반 출격(全部の時代と組、エースも)を作り、少し飛ばしてから値を比べる
     node same.js
   比べるのは、重さ、推力、耐えるG(機体)、主翼、機銃の威力と弾の数、ミサイルの種類と数、傷みやすさ(機銃とミサイル)。操縦士の腕(tol, green, fuzz)と、選んだ強化は比べない。halls.js にある機体だけを見る
   ひとりで始めた連続出撃(?run)と、이야기の任務は、別の値を使うので見ない */
'use strict';
const { world } = require('./headless.js'), W = world('HALLS, ERAS, AIRCRAFT, DUEL, JUKE, newFight, nextWave, newRun, stepFight, STEP, slung, afar'), { HALLS, ERAS, AIRCRAFT, DUEL } = W;
const sum = L => L.reduce((a, b) => a + b, 0), r3 = v => +(+v).toPrecision(4), base = {}, seen = {}; let bad = 0;
const sheet = o => { const p = o.p, hit = k => o.soft / (o.hardy || 1) * (o.guard ? o.guard(null, k) : 1); return {
  무게: p.m, 추력: r3((p.T || sum(p.P.map(q => q[1]))) * (o.push || 1)), 버티는G: p.nMax, 날개: p.S, 양력: r3(o.lift || 1), 기총: o.guns.map(G => `${G.g.kind}x${G.g.n}@${r3(G.g.rps)}`).join('+'), 탄: sum(o.guns.map(G => G.g.rounds)), 위력: r3(o.punch ? o.punch({ pos: [0, 0, 0], nose: [0, 0, 1], V: 200 }) : 1),
  미사일: W.slung(o).map(A => `${A.K.id}x${A.L.n}`).join('+') || '없음', 플레어: o.flares | 0, 단단함: p.hard, 기총에: r3(hit(false)), 미사일에: r3(hit(true)) }; };
function look(o, how) {
  if (!HALLS.some(E => E.L.includes(o.type))) return; const S = sheet(o), B = base[o.type] ||= S; (seen[o.type] ||= new Set()).add(how.split(',')[0]);
  for (const k in S) if (S[k] !== B[k] && !(o.ward && k !== '단단함')) { bad++; console.log(`!! 다름  ${o.type}  ${how}  ${k} ${S[k]}, 모의전은 ${B[k]}`); }
}
const spin = w => { for (let i = 0; i < 40; i++) { W.stepFight(w, { x: 0, y: 0, thr: 1 }, W.STEP); w.fx.length = 0; } return w; }, free = q => spin(W.newFight({ skill: 'vet', start: 'front', alt: 3000, arms: true, assist: true, even: true, seed: 3, at: [0, 1500], apart: DUEL.MEET, us: 1, them: 1, ...q }));
for (const [e, E] of HALLS.entries()) for (const [i, me] of E.L.entries()) {
  const foe = E.L[(i + 1) % E.L.length], far = W.afar(me, foe); look(free({ me, foe, far }).me, '모의전');
  for (const skill of ['vet', 'rookie']) for (const [us, them] of [[1, 1], [1, 2], [2, 4]]) { const w = free({ me, foe, us, them, skill, far }); for (const o of w.us) look(o, `모의전, ${us}대${them} ${skill}`); for (const o of w.them) look(o, `모의전, ${us}대${them} ${skill} 적`); }
  for (const mode of DUEL.MODES.keys()) for (const n of [1, 2]) { const S = Array.from({ length: 2 * n }, (_, k) => ['abcd'[k], 'ABCD'[k], k % 2 ? foe : me, k % 2, '']), w = DUEL.make({ i: 's', n: 1, seed: 5, mode, c: [0, E.alt, 1500, 0], e, a: 1, S, w: [0, 0] }, 'a'); for (const o of w.all) look(o, n > 1 ? `편대전, ${mode}` : `1대1, ${mode}`); }
}
for (const e of ERAS.keys()) for (const ride of [ERAS[e].me, ...ERAS[e].or]) for (let wave = 0; wave < 4; wave++) for (let s = 1; s < 7; s++) for (const mates of [1, 3]) {
  const R = Object.assign(W.newRun(s * 31 + wave, e), { duo: true, mates, wave, no: e * 4 + wave, ride }), w = W.nextWave(R, null, [0, 1500]); look(w.me, '동반 출격, 나'); for (const o of w.us) look(o, '동반 출격, 동료'); for (const o of w.them) look(o, `동반 출격, 시대 ${e} 편대 ${wave + 1}${o.ace ? ` 에이스 ${o.ace}` : ''}`);
}
const lone = HALLS.flatMap(E => E.L).filter(id => !['모의전', '1대1', '편대전'].every(k => seen[id]?.has(k)));
console.log(`${bad || lone.length ? '!! 실패' : ' 통과'} 기체 ${Object.keys(seen).length}종, 모드마다 다른 값 ${bad}곳${lone.length ? `, 못 본 기체 ${lone.join(' ')}` : ''}. 동반 출격에 나오는 기체 ${Object.values(seen).filter(S => S.has('동반 출격')).length}종`); process.exitCode = bad || lone.length ? 1 : 0;
