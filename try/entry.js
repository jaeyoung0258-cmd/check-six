'use strict';
/* ==================================================================
   エースの登場。時間を落として、向かってくる相手の機体を前から捉え、その後ろの空に名前を立てる
   2秒ほどで自分の機体へ切り返す。触れば飛ばせる。動きを抑える設定では、いつもの見出しだけを出す
   ================================================================== */
const ACEIN = (() => {
let C = null; const LONG = 2.4, words = {};
/* 組の始めに runui.js の hail から。場面に入るなら true */
function begin(w) {
  end(true); const L = w.them.filter(o => o.ace && o.alive); if (!L.length || calm.matches) return false; const A = ACE[L[0].ace], name = (A.pair || A.name).toUpperCase(), key = name; if ([...name.replaceAll(' ', '')].some(c => !LETTER[c])) return false;
  const word = words[key] || (words[key] = skyWord(name.split(' '), 1, 1.02, .08, .75, true)); if (!word.parent) { word.traverse(o => { o.frustumCulled = false; }); scene.add(word); } word.visible = false;
  C = { w, L, A, name, word, t: 0, i: -1 }; w.rt.hello = 1; document.body.classList.add('rushcut'); stinger('title', .55); post.cut(); return true;
}
function end(quiet) { if (!C) return; const { word, A } = C; C = null; word.visible = false; post.hole.w = 0; document.body.classList.remove('rushcut'); if (quiet || !fight || mode !== 'fight') return; view.look = 0; view.f = fight.me.f; moveCamera(0, true); post.cut(); say(A.about, GOLD, 4); }
/* moveCamera の代わり。true の間は、いつもの視点を使わない */
function look(dt) {
  if (!C) return false; if (fight !== C.w || !C.L.every(o => o.alive) || RU.pick) { end(fight !== C.w); return false; } C.t += dt; if (C.t > LONG) { end(); return false; }
  const n = C.L.length, T = LONG / n, i = Math.min(n - 1, Math.floor(C.t / T)), u = clamp((C.t - i * T) / T, 0, 1), o = C.L[i], v = vis(o), P = v.pos, f = horiz(v.n), r = cross(f, UP), tall = H > W, fov = tall ? 50 : 40, F = H / 2 / Math.tan(fov * PI / 360), a = Math.tan(fov * PI / 360);
  if (i !== C.i) { C.i = i; C.side = dot(r, [SUN.x, 0, SUN.z]) >= 0 ? 1 : -1; if (n > 1) C.side = i ? -C.side0 : C.side0 = C.side; post.cut(); if (!i) radioVoice(o.ace, `intro${C.A.v || ''}`); else if (n > 1) radioVoice(o.ace, `intro${ACE[o.ace].v || ''}`); }
  const A = .58, wide_ = (o.p.b * Math.cos(A) + o.p.len * Math.sin(A)) * .80, d = wide_ * F / ((tall ? .74 : .44) * W) * lerp(1.32, .92, 1 - (1 - u) ** 3) + o.p.len * .22, p = add(P, add(mul(f, Math.cos(A) * d), add(mul(r, C.side * Math.sin(A) * d), [0, -.13 * d, 0]))), q = norm(sub(P, p)), R = norm(cross(q, UP)), U1 = cross(R, q), g_ = norm(mad(mad(q, U1, a * (tall ? .26 : .22)), R, C.side * a * W / H * (tall ? 0 : -.16)));
  cam_(p, g_, spin(flat(UP, g_), g_, C.side * .06), fov); { let c = 0; for (const [x, y, z] of [[0, 0, 0], [d * .5, 0, 0], [d, 0, 0], [d + 60, 8, 0], [d + 110, 0, 0], [d + 110, 26, 0], [d + 110, 20, 30], [d + 110, 20, -30]]) c = Math.max(c, clouds.inside(add(mad(p, view.fwd, x), add(mul(view.up, y), mul(view.r, z))))); if (c > .15 || C.clear) { C.clear = 1; post.hole.set(P[0], P[1], P[2], Math.max(40, d * 1.5)); } }      // 雲の中で出てきた時は、見通せるだけ雲をよける
  const D_ = d + 110, wide = W / F * D_, high = H / F * D_, k = Math.min(wide * (tall ? .84 : .62) / C.word.w, high * (tall ? .40 : .62) / C.word.h), X = norm(spin(view.r, view.up, -C.side * .14)), Z = cross(X, view.up), at = add(mad(view.pos, view.fwd, D_), add(mul(view.up, high * (tall ? .20 : .06)), mul(view.r, wide * ((tall ? 0 : C.side * -.06) + (u - .5) * (tall ? .02 : .04)))));
  C.word.visible = true; C.word.scale.setScalar(k); C.word.position.fromArray(add(at, add(mul(X, -C.word.w * k / 2), mul(view.up, -C.word.h * k * .46)))); M4.makeBasis(A3[0].set(...X), A3[1].set(...view.up), A3[2].set(...Z)); C.word.quaternion.setFromRotationMatrix(M4); return true;
}
function cam_(p, f, u, fov) { const y = groundAt(p[0], p[2]) + 3; if (p[1] < y) p[1] = y; cam.pit = cam.zoom = 0; view.f = f; view.look = 0; CX = W / 2; CY = H / 2; view.shake = 0; view.fov = fov; aimCamera(p, f, u, fov, true); }
/* 名前のほかに、機体の名と最初のひと言だけを出す */
function hud() {
  const i = Math.max(0, C.i), o = C.L[i], L = ACE[o.ace].intro, s = Array.isArray(L) ? L[1] : L, slim = slimW(), low = H < 480, u = C.t - i * LONG / C.L.length, x = slim ? 18 : 48, y = slim ? H * .80 : H - (low ? 70 : 118), dx = -(1 - smooth((u - .12) / .16)) * W * .8; if (u < .12) return;
  plate($t('entry_1', o.p.name), x + dx, y, slim ? 16 : low ? 16 : 22, { a: 'left', bg: REDD }); plate(s, x - 4 + dx * 1.4, y + (slim || low ? 36 : 50), slim ? 20 : low ? 19 : 28, { a: 'left' });
}
addEventListener('pointerdown', e => { if (C && C.t > .5 && !e.target.closest?.('#top')) { end(); e.preventDefault(); e.stopImmediatePropagation(); } }, true);
addEventListener('keydown', e => { if (C && C.t > .5 && KEYS[e.code] && !e.repeat) end(); }, true);
return { begin, end, cam: look, hud, get on() { return !!C; } };
})();
