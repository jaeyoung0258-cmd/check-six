'use strict';
/* ==================================================================
   권 と 권 の間。同じ海で年月が過ぎる。橋と船と灯が、1つずつ増えていく。8秒(枠は tale.js、場面は cuts.js と同じ形)
     60  1권 → 2권 (1953 → 1976)   61  2권 → 3권 (1976 → 2022)
   飛ぶ人はいない。終わるか、押せば、次の本の日付の頁へ
   ================================================================== */
{
const L_ = LEAVES, { set, go, tell, park } = L_, soft = LEAF.soft, lim = LEAF.lim, P0 = [2010, 176, -14930], P1 = [2290, 150, -14860], Q0 = [3300, 26, -14690];
const coast = v => { if (world.coast) world.coast.part = v; };
/* 時刻表 [秒, すること]。d は、いまある物 */
const TABLE = {
  60: { from: { old: 1, tall: 0, br: [], boat: 0, farm: 0, port: 0, grid: 0, field: 0 }, at: [[1.3, d => { d.boat = .3; }], [1.9, d => { d.boat = .6; d.port = 1; }], [2.6, d => { d.br = [1]; }], [3.4, d => { d.old = 0; d.boat = .8; }], [4.1, d => { d.farm = 1; }], [4.7, d => { d.grid = 1; d.boat = 1; }], [5.6, d => { d.night = 1; }]] },
  61: { from: { old: 0, tall: 0, br: [1], boat: .8, farm: 1, port: 1, grid: 1, field: 0 }, at: [[1.3, d => { d.field = 1; d.boat = 1; }], [2.3, d => { d.br = [0, 1]; }], [3.3, d => { d.tall = 1; }], [4.3, d => { d.br = null; }], [5.4, d => { d.night = 1; }]] }
};
function years(no) {
  return w => {
    const Z = TABLE[no], d = { ...Z.from }; let i = 0, dark = 0; const put = () => { airU.uOld.value = d.old; airU.uTall.value = d.tall; coast(d.br ? { br: d.br, boat: d.boat, farm: d.farm, port: d.port, grid: d.grid, field: d.field } : null); }; put(); const veil = document.createElement('div'); veil.style.cssText = 'position:fixed;inset:0;z-index:6;background:#05070c;opacity:0;pointer-events:none;transition:opacity .34s linear'; document.body.append(veil);
    return {
      T: 8.6, step(t) { for (; i < Z.at.length && t >= Z.at[i][0]; i++) { const was = d.night; Z.at[i][1](d); if (d.night && !was) { dark = t; veil.style.opacity = 1; } else { put(); SCENE.tick(); } } if (dark && t > dark + .42) { dark = 0; if (prefs.hour !== 'night') { SCENE.dress(w.me.type, w.foe.type, 'night'); setHour('night'); } post.cut(); veil.style.transition = 'opacity 1s linear'; veil.style.opacity = 0; } if (t > 7.9) { veil.style.transition = 'opacity .6s linear'; veil.style.opacity = 1; } },
      cam(t) { const e = soft(t / 8.6), p = [0, 1, 2].map(j => lerp(P0[j], P1[j], e)), F = norm(sub(Q0, p)); cam.pit = 0; view.look = 0; view.shake = 0; CX = W / 2; CY = H * .5; p[1] = Math.max(p[1], groundAt(p[0], p[2]) + 24); view.f = F; view.u = UP; view.fov = wideFov(56 - 4 * e); aimCamera(p, F, UP, view.fov, true); },
      end() { put(); coast(null); airU.uOld.value = 0; airU.uTall.value = 1; setTimeout(() => veil.remove(), 700); }
    };
  };
}
for (const no of [60, 61]) {
  CUTS.ALL['years' + no] = years(no);
  L_.add(no, {
    b: 1, me: no === 60 ? 'p51' : 'f5e', foe: no === 60 ? 'yak9p' : 'mig21', old: no === 60 ? 1 : 0, gun: false, chase: false, hour: 'dusk', sky: { lift: 300, thin: 0, wind: [4, 2] }, vox: [], lay: [{ hour: 'dusk' }],
    /* 自分の機体は、音も姿も届かない遠くに置く */
    make() { const D = this, w = newFight({ me: D.me, foe: D.foe, us: 1, them: 1, skill: 'rookie', start: 'front', alt: 8000, arms: false, seed: 7, at: [60000, 60000] }); L_.base(w, {}); set(w.me, [60000, 8000, 60000], [1, 0, 0], 200); w.me.guard = 0; w.me.rail = { k: 'still', t: 0 }; w.them[0].guard = 0; park(w.them[0]); return w; },
    step(w, C) { if (!C.beat) { go(w, 'years'); tell(w, 'years'); } }, JOB: {}, RAIL: { still() {} }, keys(w, C, k) { k.x = k.y = 0; k.fire = false; k.quick = 10; return k; }, hud: () => true, busy: () => true, mood: () => 'hush', red: 0,
    dress(w) { w.me.sunk = true; airU.uOld.value = TABLE[no].from.old; airU.uTall.value = TABLE[no].from.tall; const f = TABLE[no].from; coast({ br: f.br, boat: f.boat, farm: f.farm, port: f.port, grid: f.grid, field: f.field }); }, undress() { coast(null); airU.uTall.value = 1; },
    event(e) { if (e.what === 'years') { const done = () => LOGBOOK.passed(no); if (!SCENE.film('years' + no, done)) done(); return true; } return e.what !== 'dead'; }
  });
}
}
