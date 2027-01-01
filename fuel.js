'use strict';
/* ==================================================================
   2편(1970年代)の、燃料と弾。1度上がったら積んだ分だけで、途中では増えない
     BINGO.begin(w, P, { kg, msl, gun, on })   任務の頭。燃料(kg)と弾を積む
     BINGO.step(w, P, dt)                       毎歩。燃料を減らし、残りを画面の左上に出す
     on(出来事)                                 'bingo' 帰る分だけになった  'low' ほとんど無い  'dry' 尽きた  'leak' 漏れ始めた
   F-4D の数: 機内 5500kg。島に着いた時 4400。帰り道に 2300 要る。後燃器を付けると1秒に 8.3kg、切れば 2.4kg
   ================================================================== */
const BINGO = (() => {
const AB = 8.3, MIL = 2.4, IDLE = .5, FULL = 4400, HOME = 2300, root = document.documentElement;
const S = { w: null, kg: FULL, top: FULL, leak: 0, told: {}, on: null, used: 0, tick: 0 };
{ const c = document.createElement('style'); c.textContent = `#gas{position:fixed;z-index:4;left:calc(84px + var(--sl,0px));top:calc(18px + var(--st,0px));transition:opacity .4s;display:none;align-items:center;gap:8px;color:#fff;font:600 12.5px/1 var(--kr);text-shadow:0 1px 6px rgba(4,14,32,.7);pointer-events:none}.armed:not(.quiet) #gas{display:flex}#gas span{position:relative;width:104px;height:6px;border-radius:3px;background:rgba(6,18,38,.42);box-shadow:0 0 0 1px rgba(255,255,255,.34)}#gas i{position:absolute;left:0;top:0;bottom:0;width:100%;border-radius:3px;background:#fff;transform-origin:0 50%}#gas u{position:absolute;top:-4px;bottom:-4px;width:2px;margin-left:-1px;background:#ffd34d}#gas em{font-style:normal;opacity:0}#gas.home i{background:#ffd34d}#gas.home em{opacity:1;color:#ffd34d}#gas.leak i,#gas.low i{background:#ff6a52}`; document.head.append(c); }
const box = document.createElement('div'), bar = document.createElement('i'), word = document.createElement('em'); box.id = 'gas'; { const b = document.createElement('b'), s = document.createElement('span'), u = document.createElement('u'); b.textContent = '기름'; u.style.left = HOME / FULL * 100 + '%'; s.append(bar, u); box.append(b, s, word); document.body.append(box); }
function begin(w, P, { kg = FULL, msl = 4, gun = true, on = null } = {}) { const me = w.me; Object.assign(S, { w, kg, top: Math.max(FULL, kg), leak: 0, told: {}, on, used: 0, tick: 0 }); if (!me.msl) arm(me, true); me.msl.n = msl; me.flares = 0; stores(me.slot, msl); for (const G of me.guns) G.ammo = gun ? G.g.rounds : 0; me.ammo = me.guns.reduce((s, G) => s + G.ammo, 0); me.hp = 100; me.took = {}; P.worst = 100; P.dry = gun ? 0 : 1; }
const tell = k => { if (S.told[k]) return; S.told[k] = 1; S.on?.(k); };
function show() { bar.style.transform = `scaleX(${clamp(S.kg / S.top, 0, 1).toFixed(3)})`; word.textContent = S.told.low ? '모자람' : '돌아갈 만큼'; box.className = [S.told.bingo && 'home', S.told.low && 'low', S.leak && 'leak'].filter(Boolean).join(' '); }
function step(w, P, dt) {
  const me = w.me; if (w !== S.w || !me.alive) return; P.worst = Math.min(P.worst ?? 100, me.hp); if (me.hp > P.worst) { me.hp = P.worst; LOOKOUT.S.hp = Math.min(LOOKOUT.S.hp ?? 100, me.hp); } P.dry = me.ammo > 0 ? 0 : 1;      // 空では直らないし、弾も増えない(P.dry が無いと、撃ち切って離れた時に ammo.js が弾を渡してしまう)。画のために機体を置き直すと hp は 100 に戻る。それを元の傷に戻した分を、後ろの席が 撃たれた と数えないようにする
  const t = me.thr, rate = t > .92 ? AB : lerp(IDLE, MIL, clamp(t / .9, 0, 1)); if (!P.mute && !P.hold && !P.peace) { S.kg = Math.max(0, S.kg - (rate + S.leak) * dt); S.used += rate * dt; }
  if (me.hp < 62 && !S.leak) { S.leak = 2.2; tell('leak'); } if (S.kg < HOME) tell('bingo'); if (S.kg < HOME * .55) tell('low'); if (S.kg <= 0) tell('dry'); if ((S.tick -= dt) <= 0) { S.tick = .25; show(); box.style.opacity = P.peace || P.mute || WAR.S.shot || WAR.S.black > .2 ? 0 : 1; }
}
return { S, begin, step, hide() { box.style.opacity = 0; }, FULL, HOME };
})();
