'use strict';
/* ==================================================================
   비행 일지 の、2장から後の長の枠。1장(chap.js)と違い、長ごとの決まりは1つの物 D にまとめて LEAVES.add(長, D) で足す(book1.js など)
     D = {
       me, foe, more  要る機体   lay [{ at, alt, head, hour, sky, … }] 飛ぶたびに替わる場所と空   old 1950年代の海と陸か   vox 先に取り寄せる声
       gun, chase, rocket  引き金、触って追う、ロケットの釦を使うか   mateName 隣の人の名札
       make(lay, n) → 試合(newFight)を作り、置く。w.chap には base() の中身が入る      step(w, C, me, dt) 筋書き
       mind(w, o, me, dt) 相手と仲間の飛ばし方(JOB[o.job] が先)   JOB, RAIL この長だけの役目と道筋
       event(e, w, C) 画面への知らせ。true なら、いつもの分は飛ばす   hud(w, C)、cam(w, C, dt, snap)、keys(w, C, k)、pace(w, C, dt)、after(w, C, dt)、mood(w, C)  見せ方
       dress(w, C) 立体の物を足す   undress() 片付ける(ほかの長へ移る時)   again(w, C) 12초 전へ戻った後の手直し   end(w, C) 終わりの場面(無ければ1枚写して日誌へ)   busy(w, C) 何か起きているか
     }
   w.play は長ごとに1つで、変わらない(past.js が中身を写さないように)。長の様子は、すべて w.chap に置く
   ================================================================== */
const LEAVES = (() => {
const D_ = {}, apis = {}, { set, bring, park, axes, far, steerTo, down, unseen, once } = CHAP.kit, { live, off, rel, tell } = CHAP;
const add_ = (no, D) => { D.no = no; D_[no] = D; }, get = no => D_[no];
/* w.chap の初めの形。S は日誌に残す数 */
const base = (w, more = {}) => { const { S, ...rest } = more; w.hot = true; w.limit = 9e9; w.fx.length = 0; w.chap = { no: 0, beat: '', t: 0, T: 0, k: 0, mate: null, rolls: [], lines: {}, wake: [], eye: null, steer: 0, touch: -9, ...rest, S: { owe: 0, owed: 0, kills: 0, holes: 0, dodge: 0, erase: 0, shots: 0, acts: [], ...S } }; return w; };
function make(no, lay, n) { const D = D_[no], w = D.make(lay, n); w.chap.no = no; w.chap.n = n; w.play = api(no); w.me.job = 'me'; w.me.hardy = w.me.hardy || 2.2; if (D.old) for (const o of w.all) o.nolamp = 1; return w; }
const go = (w, beat) => { const C = w.chap; C.beat = beat; C.t = 0; C.k = 0; tell(w, 'beat', { beat }); };
const act = (w, id) => { const A = w.chap.S.acts; if (A.includes(id)) return; A.push(id); tell(w, 'act', { id }); };
/* 落ちたわけ。海は wet、山は hill */
function why(w, me) { const C = w.chap, hit = C.hit; return me.crashed && me.why !== 'crash' ? me.ground < 1 ? 'sea' : 'hill' : me.why === 'crash' ? hit || 'yak' : 'shot'; }
function api(no) {
  if (apis[no]) return apis[no]; const D = D_[no];
  const step = (w, dt) => { const C = w.chap, me = w.me; if (C.dead || C.over) { C.t += dt; return; } C.t += dt; C.T += dt; if (Math.hypot(me.sx, me.sy) > .3) C.steer += dt; C.S.shots = me.fired; SLIP.step(w, C, me, dt); SLIP.heft(w, C, me); D.step(w, C, me, dt); };
  const mind = (w, o, dt) => { if (off(o)) return { L: UP, fire: false, thr: 0 }; const J = D.JOB?.[o.job] || CHAP.kit.JOB[o.job]; const c = J ? J(w, o, w.me, dt) : D.mind?.(w, o, w.me, dt); return c || { L: mad(UP, o.f, -o.f[1]), thr: .7, fire: false }; };
  const ride = (o, w, dt) => { const R = o.rail; if (R.k === 'park') return; const f = D.RAIL?.[R.k]; if (!f) return CHAP.ride(o, w, dt); R.t = (R.t || 0) + dt; f(o, w, dt, R); o.ground = groundAt(o.pos[0], o.pos[2]); o.M = o.V / soundV(o.pos[1]); };
  const count = w => { const C = w.chap, me = w.me; for (const o of w.all) if (!o.alive && !o.down) { o.down = Math.max(.01, w.t); o.rail = null; const by = o.hitBy?.by; if (o === me) { C.dead = { t: w.t, why: D.why?.(w, C) || why(w, me), wet: groundAt(me.pos[0], me.pos[2]) < 1 }; tell(w, 'dead'); continue; } if (by === me) { me.kills++; C.S.kills++; if (typeof POCKET === 'object') POCKET.kill(w, o); } tell(w, 'down', { o, mine: by === me }); } };
  const busy = w => { const C = w.chap, me = w.me; return !!(C.hush || C.over || C.rolls.length || D.busy?.(w, C) || [...w.them, ...w.wards].some(o => live(o) && !off(o) && (far(o, me) < 1200 || far(o, me) < 1800 && aimAt(me, o, 0).off < .9)) || me.firing || me.hitBy && w.t - me.hitBy.t < .3); };
  return apis[no] = { no, leaf: D, tell, step, mind, ride, count, busy, dodge() {}, miss() {}, unseen, off, live, yaks: w => w.them.filter(live), rel };
}
/* 前の長が置いた立体の物を片付ける */
const strip = () => { for (const k in D_) D_[k].undress?.(); };
/* 비행 경력(처음 0、조금 1、많이 2)で替わる数。難しさはこれだけで決まり、いつでも替えられる */
const ease = (a, b, c) => [a, b, c][prefs.exp || 0];
return { add: add_, get, api, strip, ease, make, base, go, act, tell, once, live, off, rel, far, axes, set, bring, park, steerTo, down, unseen, has: no => !!D_[no] };
})();
