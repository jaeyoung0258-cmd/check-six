'use strict';
/* ==================================================================
   触って飛ばす時の手つき。片方の親指で向きを決め、もう片方は 회피・미사일・집중 だけを押す
   겨누기: 指を表的の方へ倒せば、行き過ぎずに照準まで運ぶ。離していても、ゆるく追う(sim.js の guide)
   쏘기  : 撃てば当たる間だけ、ひとりでに撃つ(sim.js の autoGun)
   보기  : 表적が画面から出ないよう、カメラを相手の方へ振る(lean)
   고르기: 相手か、相手を指す矢印を軽くたたくと、表的が替わる(tap)
   その分、避け損ねた時の傷を深くし、狙われる間を短くする(rules)
   ================================================================== */
const HANDS = (() => {
const on = () => touch && !!fight?.rush, LAZY = .25; let was = '';
const help = () => on() && prefs.help && !fight.over ? LAZY : 0, gun = () => on() && prefs.auto && autoGun(fight), rules = () => touch && prefs.auto ? { toll: 2.2 - .12 * Math.min(4, RU.R?.era || 0), pace: .75, base: .6 } : null;
/* 画面の並び。thumbs 触っている  trigger 自分で撃つ  plain 連続出撃(機動の一覧は出さない) */
function dress() { const a = on(), k = `${a ? 1 : 0}${prefs.auto ? 1 : 0}${fight?.run ? 1 : 0}`; if (k === was) return; was = k; const C = document.body.classList; C.toggle('thumbs', a); C.toggle('trigger', a && !prefs.auto); C.toggle('plain', a && !!fight.run); $('pad').style.setProperty('--low', `${Math.round(thumbY() + 68)}px`); }
/* カメラを相手の方へ何ラジアン振るか。F: 今の見る向き  dir: 相手の向き  off: その間の角 */
function lean(F, u, dir, off) {
  if (off < .02) return 0; const r = cross(F, u), x = Math.abs(dot(dir, r)), y = Math.abs(dot(dir, u)), l = Math.hypot(x, y) || 1, f = focal(), hx = Math.atan((W / 2 - 46) / f), hy = Math.atan(Math.min(CY - 120, H * .30) / f), edge = Math.min(hx * l / Math.max(.001, x), hy * l / Math.max(.001, y), .9) * .80; return clamp(off - edge, 0, 1.05) * (1 - smooth((off - 1.75) / .7));
}
/* 軽くたたいた所の近くに相手がいれば、表的にする */
function tap(x, y) {
  const w = fight; if (!w || w.over || !w.team) return; let best = null, top = 58; for (const L of [w.them, w.wards]) for (const o of L) { if (!o.alive || !o.team || o === w.foe) continue; const p = spot(vis(o).pos), e = p.on && p.x > 0 && p.x < W && p.y > 0 && p.y < H ? p : edgeOf(p, 30, 120, H - 120), d = Math.hypot(e.x - x, e.y - y); if (d < top) { top = d; best = o; } } if (!best) return; w.pin = 1; setFoe(w, best, 1); shot(1600, .06, .4); try { navigator.vibrate?.(12); } catch {}
}
/* 一時停止の画面で、手助けを切り替える */
const OPTS = [['auto', '자동 사격', '조준이 맞으면 저절로 쏩니다'], ['help', '따라가기', '손을 떼도 적을 쫓습니다']];
{ const box = document.createElement('div'); box.id = 'stopHands'; box.innerHTML = OPTS.map(([k, t, s]) => `<button type="button" data-k="${k}" aria-pressed="true"><span><b>${t}</b><small>${s}</small></span><i></i></button>`).join(''); $('stop').firstElementChild.append(box); for (const b of box.children) b.onclick = e => { e.stopPropagation(); setPref(b.dataset.k, !prefs[b.dataset.k]); show(); }; }
function show() { $('stopHands').hidden = !touch; for (const b of $('stopHands').children) b.setAttribute('aria-pressed', !!prefs[b.dataset.k]); }
return { on, help, gun, rules, dress, lean, tap, show };
})();
