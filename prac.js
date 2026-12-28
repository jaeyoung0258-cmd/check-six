'use strict';
/* ==================================================================
   연습。ある10の状況(drill.js)を、20秒ずつ飛ぶ。일지 の頁の1つ。ポータル版(LITE)には、1권に無いミサイルの1つを除いた9つ
     PRAC.pick(長, r)   落とされた時の様子から、合う1つを選ぶ      PRAC.open(どこから)  頁を開く      PRAC.fly(id)  飛ぶ(맨몸판 の枠を借りる)
   세 번 지운 자리(B.hw)があれば、合う1つに赤い印が付く。終わればこの頁へ戻り、앞면 を押せば、消していた所へ
   ================================================================== */
const PRAC = (() => {
const { esc, later } = LEAF, T = 20, IDS = DRILLS.slice(0, LITE ? 9 : 10).map(d => d.id), GOAL = { escape: 'prac_g1', shoot: 'prac_g2', lead: 'prac_g3', speed: 'prac_g4', dodge: 'prac_g5' }, TICK = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3.500 11.200c1.700 1.300 3 2.900 4 5C9.300 11 12.300 7 17.200 3.600"/></svg>', S = { from: '', id: '' };
/* 撃たれた時の速さと、相手の近づき方で決める。山や海に落ちたなら、速度か、行き過ぎ */
function pick(no, r) {
  if (no === 6) return 'over'; if (no === 7) return 'lag'; if (no === 14) return 'pass'; if (r.why === 'mate' || r.why === 'yak') return 'hot'; const w = fight, me = w?.me, by = me?.hitBy?.by, slow = me && me.V < me.p.vne / 3.6 * .33; if (r.why === 'shot' || r.why === 'lost') return slow ? 'slow' : by && by.V > me.V + 25 ? 'rush' : 'guns'; return slow ? 'tired' : 'hot';
}
/* その本の機体で。ミサイルだけは、ミサイルを積む相手のいる2권の機体で */
const pair = id => { const b = DIARY.M[S.no || LOGBOOK.S.no]?.b || 1, D = b === 2 || id === 'msl' ? { me: 'f5e', foe: 'mig21' } : b === 3 ? LEAVES.get(14) : { me: 'p51', foe: 'yak9p' }; return { me: D.me, foe: D.foe }; };
const clock_ = s => [String(s / 60 | 0), String(Math.round(s % 60)).padStart(2, '0')];
function html() {
  const B = LOGBOOK.book, H = B.hw, P = B.prac || {}, k = H ? IDS.indexOf(H.id) : -1, v3 = H && DIARY.M[H.no].b === 3, li = IDS.map((id, i) => `<li class="${i === k ? 'hw' : ''}"><button type="button" data-d="${id}"><i>${P[id] ? TICK : ''}</i><span>${esc($t('prac_' + i))}</span><em>${i === k ? $t('prac_first') : P[id] ? $t('prac_done') : ''}</em></button></li>`).join('');
  return `<div class="fh"><div><b>${$t('leaf_prac')}</b></div><small class="sn">${$t('prac_20')}</small></div><ol class="prac">${li}</ol>${H ? `<p class="hwk ${v3 ? 'memo' : 'crew_'}">${esc($t('red_hw1', H.no === 44 ? 4 : H.no, ...clock_(H.at), DIARY.read(H.n)))} ${esc($t(v3 ? 'red_hw3' : 'red_hw2', k + 1))}</p>` : ''}`;
}
/* 飛ぶ。맨몸판 の枠に、いまの1つを差し込む */
function fly(id) {
  if (!DRILL[id]) return; const D0 = DRILL[id], P = pair(id), i = IDS.indexOf(id); S.id = id; LEAF.away(); LOGBOOK.S.state = 'fly';
  RAW.GAMES.p = {
    ...P, hour: 'noon', fire: true, brake: true, chase: true, once: 1,
    make() { const w = stageDrill(id, { ...P, skill: 'rookie', seed: Math.random() * 1e9 | 0, at: [-2600, 3400] }); w.hot = true; w.raw = { dr: { ...w.drill, D: { ...D0, T } } }; w.drill = null; w.me.hardy = 2.2; return w; },
    step(w, R, dt) { w.drill = R.dr; watchDrill(w, dt); w.drill = null;      // w.drill が付いたままだと、classic の訓練の案内(train.js)が呼ばれる
      if (R.t > .5 && !R.told) { R.told = 1; SCENE.jot('prac_' + i); } if (R.t > 4.6 && R.told === 1) { R.told = 2; SCENE.jot(GOAL[D0.goal]); } if (R.t >= T || !w.foe.alive || !w.me.alive) { w.drill = R.dr; R.res = judgeDrill(w); w.drill = null; RAW.end(w, !!R.res.ok); } },
    mind: (w, o, dt) => foePilot(o, w.me, w, dt), busy: () => true, mood: () => 'fight',
    keys(w, R, k) { const o = w.foe, s = aimAt(w.me, o, 0); if (!k.brake && s.off < .8 && s.r < 1300 && s.tail > 1.2 && id !== 'hot') { const V = o.V + clamp((s.r - 230) * .13, -14, 62), d = V - w.me.V; k.thr = clamp(.6 + d / 22, .06, 1); } else k.thr = k.brake ? .05 : 1; return k; },
    hud(w, R) {
      const me = w.me, o = w.foe, p = spot(vis(o).pos || o.pos), on = p.on && p.x > 16 && p.x < W - 16 && p.y > 16 && p.y < H - 16, close = aimAt(o, me, 0); SCENE.sight(me, o); if (o.alive) { if (!on) RAW.point(o.pos, close.off < .4 && close.r < 900 ? '#ff5a62' : '#fff'); else RAW.ring(p, clamp(8.5 * focal() / p.z, 14, 70) + 6, 0, 6.3, 1.5, '#fff'); }
      const n = Math.max(0, Math.ceil(T - R.t)), x0 = W / 2 - 57; g.lineCap = 'round'; for (let k = 0; k < T; k++) { if (k >= n) continue; const x = x0 + k * 6, y = 15 + Math.sin(k * 2.3) * 1.2; for (const [c, l] of [['rgba(4,14,32,.45)', 4], ['#fff', 2]]) { g.strokeStyle = c; g.lineWidth = l; g.beginPath(); g.moveTo(x + 1, y); g.lineTo(x - .6, y + 13); g.stroke(); } } g.lineCap = 'butt';
    },
    done(win) { end(win); }, quit() { end(false); }
  };
  RAW.start('p');
}
function end(win) { const B = LOGBOOK.book; if (win) { (B.prac ||= {})[S.id] = 1; LOGBOOK.keep(); } RAW.S.run++; document.documentElement.classList.remove('brk'); SCENE.clearAll(); mode = 'menu'; fight = null; LOGBOOK.prac(S.from, 'sheet'); }
function wire(root) { for (const b of root.querySelectorAll('[data-d]')) b.onclick = () => { if (LOGBOOK.S.state !== 'prac') return; if (typeof wake === 'function') wake(); LEAF.scrape(.2, { f: 2300, v: .2, beat: 9 }); fly(b.dataset.d); }; }
return { S, T, IDS, pick, html, fly, wire };
})();
