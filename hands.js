'use strict';
/* ==================================================================
   触って飛ばす時の手つき。左の親指で向きを決め、右の親指で装置(grip.js)を扱う
   標準では、狙いも引き金も推力も自分で決める。次の手助けは、一時停止の画面か설정で足せる
   자동 사격  : 撃てば当たる間だけ、ひとりでに撃つ(sim.js の autoGun)。画面から指を離して2.5秒たてば撃たない。何もしなくても勝てる遊びにしないため
   따라가기   : 指を表的の方へ倒せば行き過ぎずに照準まで運び、離していてもゆるく追う(sim.js の guide)。カメラも相手の方へ振る(lean)
   조준 보조  : 照準がほぼ合った時に、そこへ吸い付ける強さと広さ(sim.js の o.assist と o.aid)
   相手か、相手を指す矢印を軽くたたくと、表的が替わる(tap)
   避け損ねた時の傷は、時代ごとに決まった重さ。자동 사격 を使う間は、それを重くし、狙われる間も短くする(rules)
   ================================================================== */
const HANDS = (() => {
const on = () => touch && !!fight?.rush, LAZY = .25, FIRM = [[13, 26, 38, 48, 58], [16, 28, 38, 46, 54]], AID = [[0, 0], [.62, .60], [1, 1]], EASE = [.6, .75, .9]; let was = '';      // FIRM: 時代ごとの、避け損ねた1回の傷(juke.js の settle)。[自分で撃つ時, 自動 사격 の時]。続けて見逃すほど重くなる(grow)。EASE: 初めての3回の出撃だけ、傷を軽くする
let last = -9e9; addEventListener('pointerdown', () => { last = performance.now(); }, true); addEventListener('pointerup', () => { last = performance.now(); }, true);
const busy = () => stick.id !== null || performance.now() - last < 2500 || !!fight.rush?.turn || fight.rush?.fo > 0;      // 操っているか。반격と집중の間は、もう片方の手だけでもよい
const help = () => on() && prefs.help && !fight.over ? LAZY : 0, gun = () => on() && prefs.auto && busy() && autoGun(fight), rules = () => { const e = Math.min(4, RU.R?.era || 0), k = RU.R && !RU.R.daily && !RU.R.from ? EASE[RUNLOG.runs] || 1 : 1; return touch && prefs.auto ? { firm: FIRM[1][e] * k, grow: .5, pace: .75, base: .5 } : { firm: FIRM[0][e] * k, grow: .2 }; };
/* 毎コマ。照準の補助を自分の機体に付け、画面の並びを合わせる */
function dress() { const me = fight.me; if (me) [me.assist, me.aid] = AID[prefs.aim] || AID[1]; if (touch === was) return; was = touch; document.body.classList.toggle('thumbs', touch); }
/* カメラを相手の方へ何ラジアン振るか。F: 今の見る向き  dir: 相手の向き  off: その間の角 */
function lean(F, u, dir, off) {
  if (off < .02) return 0; const r = cross(F, u), x = Math.abs(dot(dir, r)), y = Math.abs(dot(dir, u)), l = Math.hypot(x, y) || 1, f = focal(), hx = Math.atan((W / 2 - 46) / f), hy = Math.atan(Math.min(CY - 120, H * .30) / f), edge = Math.min(hx * l / Math.max(.001, x), hy * l / Math.max(.001, y), .9) * .80; return clamp(off - edge, 0, 1.05) * (1 - smooth((off - 1.75) / .7));
}
/* 軽くたたいた所の近くに相手がいれば、表的にする */
function tap(x, y) {
  const w = fight; if (!w || w.over || !w.team) return; let best = null, top = 58; for (const L of [w.them, w.wards]) for (const o of L) { if (!o.alive || !o.team || o === w.foe) continue; const p = spot(vis(o).pos), e = p.on && p.x > 0 && p.x < W && p.y > 0 && p.y < H ? p : edgeOf(p, 30, 120, H - 120), d = Math.hypot(e.x - x, e.y - y); if (d < top) { top = d; best = o; } } if (!best) return; w.pin = 1; setFoe(w, best, 1); shot(1600, .06, .4); try { navigator.vibrate?.(12); } catch {}
}
/* 操作の設定。一時停止の画面と、自由対戦の설정の両方に並べる。[見出し, [[値, 名前]...], 触る時だけ] */
const ROWS = {
  auto: ['사격', [[false, '직접'], [true, '자동']], 1], thr: ['추력', [['hand', '직접'], ['auto', '자동']]], ctl: ['조종', [['auto', '미는 쪽으로'], ['direct', '직접 롤']]],
  aim: ['조준 보조', [[0, '끔'], [1, '약하게'], [2, '세게']]], help: ['적 따라가기', [[false, '끔'], [true, '켬']], 1], feel: ['손 감도', [[0, '낮게'], [1, '보통'], [2, '높게']], 1], loud: ['소리', [[true, '켬'], [false, '끔']], 1]
};
{ const box = document.createElement('div'); box.id = 'stopHands'; box.innerHTML = Object.entries(ROWS).map(([k, [name, list, t]]) => `<span id="h-${k}"${t ? ' class="t"' : ''}>${name}</span><span class="pick${t ? ' t' : ''}" role="group" aria-labelledby="h-${k}">${list.map(([v, s]) => `<button type="button" data-k="${k}" data-v="${v}">${s}</button>`).join('')}</span>`).join(''); $('stop').firstElementChild.append(box); }
function show() { $('stopHands').classList.toggle('keys', !touch); }
return { on, help, gun, rules, dress, lean, tap, show, ROWS };
})();
