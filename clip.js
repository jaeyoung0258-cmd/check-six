'use strict';
/* ==================================================================
   격추 영상。戦いの記録(tape)から、自分の撃墜の前後 9 秒ほどを映画のように撮り直し、音も付けて1本の動画にする
   再生の仕組みは 전투 리뷰 と同じ(review.js の pose と playShots、relive.js)で、カメラだけをここで決める
   カット: tail 撃つ自分の後ろから望遠で → ride ミサイルのすぐ後ろ(ミサイルの時だけ) → hit 相手のすぐ前から、ゆっくり → fall 落ちていく所 → card 題字
   撮る間は画面の形によらず 1280×720 で描き(game.js の fit)、板 #clipCv に写して字を重ね、その板と音を MediaRecorder で録る。だから、作るのにかかる時間は動画の長さと同じ
   連続出撃では組ごとに戦いが替わるので、いちばん見せたい撃墜のあった戦いを丸ごと覚えておき(keep)、撮る間だけその組に戻す(swap)
   ================================================================== */
const CLIP = (() => {
const W0 = 1280, H0 = 720, HOME = 'jaeyoung0258-cmd.github.io/check-six', NAME = $t('clip_1'), FAIL = $t('clip_2');
const S = { on: false, busy: false, best: null, cand: null, made: null, back: null, list: [], i: 0, t: 0, T: 0, all: 0, heat: 0, stop: 0, at: 0, q: null, u: 0, x: null, L: null, rec: null, bits: [], file: null, url: '', a: null, dl: null, late: 0, film: 0 };
/* 送った先でそのまま再生できるのは H.264 の mp4。無い端末だけ、ほかの形にする */
const TYPES = ['video/mp4;codecs=avc1.640028,mp4a.40.2', 'video/mp4;codecs=avc1.42E01F,mp4a.40.2', 'video/mp4;codecs=avc1,mp4a.40.2', 'video/mp4;codecs=avc1.42E01F,opus', 'video/mp4', 'video/webm;codecs=h264,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
const typeOf = () => { if (typeof MediaRecorder === 'undefined' || !HTMLCanvasElement.prototype.captureStream) return ''; return TYPES.find(t => { try { return MediaRecorder.isTypeSupported(t); } catch { return false; } }) || ''; };
const text = s => label($('clip'), s);

/* ---------- どの撃墜を見せるか ---------- */
function pick(w) {
  if (!w || w.net || w.drill || !w.tape?.me?.length || w.duty?.kind === 'strike' || w.duty?.kind === 'shadow') return null;
  const L = w.team ? w.kills.filter(k => k.tag === 'me' && k.of.team && k.how !== 'crash' && k.by && k.of.fate) : w.over?.win && w.foe.fate && w.me.alive ? [{ of: w.foe, by: w.me, how: w.foe.hitBy?.how || 'gun', now: w.foe.fate.now, d: len(sub(w.foe.pos, w.me.pos)), m: w.foe.hitBy?.m }] : [];
  let k = null, v = -1; for (const q of L) { const s = (q.of.ace ? 6 : 0) + (q.how === 'msl' ? 1 : 1.6) + (q.d && q.d < 260 ? .8 : 0) + q.now / 2000; if (s > v) { v = s; k = q; } } return k && { w, k, v, hour: prefs.hour };
}
const reset = () => { S.best = S.cand = S.made = S.file = S.back = null; if (S.url) URL.revokeObjectURL(S.url); S.url = ''; $('clip').hidden = true; };
/* 組が替わる直前に呼ぶ(runui.js の joinWave) */
const keep = w => { if (!typeOf()) return; const c = pick(w); if (c && (!S.best || c.v >= S.best.v)) S.best = c; };
/* 終わりの画面が出た時。見せる撃墜があればボタンを出す */
function offer() { const a = pick(fight), b = S.best && fight?.run && S.best.w.run === fight.run ? S.best : null; S.cand = a && b ? b.v > a.v ? b : a : a || b; $('clip').hidden = !S.cand || !typeOf(); text(NAME); }

/* ---------- 組を入れ替える ---------- */
const types = w => [...new Set(w.all.map(o => o.type))];
function swap(w, hour) {                       // w に出る機体は、先に needKit で読んでおく
  for (const s of SIDES) { const o = w.all.find(o => o.slot === s) || (s === 'me' ? w.us : w.them)[0]; if (craft[s]?.id !== o.type) { scrap(s); craft[s] = build(kitNow[o.type], o.type); seen[s] = {}; } }
  fight = w; know = w.know; fleet([w.us.length, w.them.length]); convoy(w.wards || []); GROUND.begin(w); if (prefs.hour !== hour) setHour(prefs.hour = hour);
}
const seat = s => { const o = planeOf(s); setSeat(craft[s], false); RV.o[s] = { type: o.type, p: o.p, fit: { engine: 1 }, side: s, slot: s, ward: o.ward }; RV.k[s] = 1; };

/* ---------- カットの組み立て ---------- */
const slotOf = o => fight.team ? o.slot : o === fight.me ? 'me' : 'foe', cutOf = k => S.list.find(s => s.kind === k);
function plan(c) {
  const k = c.k, t = k.now, m = k.m?.track?.length > 3 ? k.m : null, L = [], q = { me: slotOf(k.by), foe: slotOf(k.of), side: Math.random() < .5 ? 1 : -1, m };
  if (m && t - m.now > 1.3) { L.push({ ...q, kind: 'tail', T0: Math.max(.1, m.now - .8), T1: Math.min(m.now + 1.5, t - 1.1), rate: 1 }); L.push({ ...q, kind: 'ride', T0: Math.max(m.now + .7, t - 1.3), T1: t - .10, rate: .85 }); } else L.push({ ...q, kind: 'tail', T0: Math.max(.1, t - 2.9), T1: t - .16, rate: 1 });
  L.push({ ...q, kind: 'hit', T0: t - .28, T1: t + .50, rate: .36 }, { ...q, kind: 'fall', T0: t + .50, T1: t + 3.1, rate: 1 }, { ...q, kind: 'card', T0: t + 3.1, T1: t + 3.95, rate: .5 }); return lay(L);
}
const lay = L => { let at = 0; for (const s of L) { s.dur = (s.T1 - s.T0) / s.rate; s.at = at; at += s.dur; } S.all = at; return L; };
/* 落ちていく途中でもう一度爆発する機体は、それを見届けてから題字へ移る */
function stretch(q) { const late = Math.max(0, ...(craft[q.foe].wreck?.at || []).map(a => a[0]).filter(t => t < 3.7)), C = cutOf('card'), end = S.cand.k.now + clamp(late + .95, 3.1, 4.6); S.late = late; q.T1 = C.T0 = end; C.T1 = end + .85; lay(S.list); }
/* 隔たり d にある長さ size の物が、画面の高さの frac を占める画角 */
const lens = (d, size, frac) => clamp(2 * Math.atan(size / (2 * Math.max(5, d) * frac)) / DEG, 5, 58), above = (p, h = 5) => { const y = Math.max(0, groundAt(p[0], p[2])) + h; return p[1] < y ? [p[0], y, p[2]] : p; }, blend = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
const eye = (p, f, up, fov, shake = 0) => { CX = W / 2; CY = H / 2; view.f = f; view.u = up; view.fov = fov; view.look = 0; view.shake = shake; cam.pit = cam.zoom = 0; aimCamera(p, f, up, fov, true); };
/* ミサイルの時刻 T の位置と向き */
function shotAt(m, T) { const Q = m.track, a = T - m.now; let i = Q.length - 2; while (i > 0 && Q[i][3] > a) i--; const p = Q[i], q = Q[i + 1], k = clamp((a - p[3]) / Math.max(1e-3, q[3] - p[3]), 0, 1), P = [0, 1, 2].map(j => lerp(p[j], q[j], k)); return [P, norm(sub(q, p).slice(0, 3))]; }
function shoot(q, u) {
  const a = seen[q.me], b = seen[q.foe], d0 = sub(b.pos, a.pos), D = len(d0) || 1, d = mul(d0, 1 / D), La = AIRCRAFT[craft[q.me].id].len, ba = AIRCRAFT[craft[q.me].id].b, Lb = AIRCRAFT[craft[q.foe].id].len, sun = [SUN.x, SUN.y, SUN.z], T = S.T;
  if (q.kind === 'tail') {                    // 相手と自分を結ぶ線の後ろから。離れているほど下がって絞り、それでも小さい相手は、戦いの画面と同じように少し大きく描く(scene_)。カメラを少し上へずらすので、相手は自分の機体の上に見える
    const back = clamp(D / 9, La * 1.5 + 6, 60), far = ba * (1 + back / D), up = norm(add(mul(UP, .72), mul(a.u, .28))), r = norm(cross(d, up)), v = cross(r, d), p = above(add(mad(a.pos, d, -back), add(mul(v, far * .74), mul(r, q.side * far * .62)))), f = norm(add(mul(norm(sub(b.pos, p)), .56), mul(norm(sub(a.pos, p)), .44)));
    return eye(p, f, up, lens(back, ba, lerp(.39, .50, smooth(u))));
  }
  if (q.kind === 'ride') { const [P, f] = shotAt(q.m, T), r = norm(cross(f, UP)), p = above(add(mad(P, f, -5.2), add(mul(UP, 1.2), mul(r, q.side * 2.1)))), to = norm(sub(b.pos, p)); return eye(p, norm(add(mul(f, .35), mul(to, .65))), UP, lerp(58, 44, u)); }
  const tk = S.cand.k.now, jolt = T < tk ? 0 : .46 * Math.exp(-(T - tk) * 5);
  if (q.kind === 'hit') {
    if (!q.v) { const t = tk, A = rowAt(q.me, t).pos, w = rowAt(q.foe, t), B = w.pos, e = norm(sub(B, A)), r = norm(cross(e, UP)), R = Lb * 2.3 + 13; let top = -99; for (const s of [1, -1]) for (const h of [.26, .06, .5]) { const o = add(mul(e, R * .62), add(mul(r, s * R * .74), [0, R * h, 0])), v = dot(norm(o), sun) * .8 - (B[1] + o[1] < Math.max(0, groundAt(B[0] + o[0], B[2] + o[2])) + 6 ? 3 : 0) - clouds.inside(add(B, o)) * 2 + Math.random() * .25; if (v > top) { top = v; q.o = o; } } q.B = B; q.v = mul(w.f, w.V * .93); }
    const p = above(add(add(q.B, mul(q.v, T - tk)), q.o)), to = blend(b.pos, a.pos, Math.min(.08, 7 / D)), l = len(sub(b.pos, p)); return eye(p, norm(sub(to, p)), UP, lens(l, Lb * 1.25, lerp(.42, .52, u)), jolt);
  }
  const F = cutOf('fall'); if (!F.v) { const w = rowAt(q.foe, F.T0), B = w.pos, e = norm(horiz(d)), r = norm(cross(e, UP)), R = 46 + Lb * 2.2; let top = -99; for (const s of [1, -1]) for (const h of [.10, .32]) { const o = add(mul(e, -R * .35), add(mul(r, s * R * .9), [0, R * h, 0])), v = dot(norm(o), sun) - clouds.inside(add(B, o)) * 2 + Math.random() * .2; if (v > top) { top = v; F.p = add(B, o); } } F.v = mul(w.f, w.V * .62); }
  const p = above(mad(F.p, F.v, T - F.T0)), l = len(sub(b.pos, p)); eye(p, norm(sub(mad(b.pos, UP, -Lb * .1), p)), UP, lens(l, Lb * 1.5, lerp(.50, .36, smooth((T - F.T0) / 2.4))), jolt);
}

/* ---------- 毎フレーム ---------- */
function scene_(q, T0, T, dt) {
  const step = Math.max(0, T - T0), G = sides(); S.q = q; S.T = T; for (const s of G) { pose(s, T, dt); RV.k[s] = 1; craft[s].root.scale.setScalar(1); } shoot(q, S.u); if (q.kind === 'tail') { const c = craft[q.foe], k = RV.k[q.foe] = clamp(.055 * H * len(sub(seen[q.foe].pos, view.pos)) / (focal() * AIRCRAFT[c.id].len), 1, 2.4); c.root.scale.setScalar(k); } if (fight.team) G.sort((a, b) => len(sub(seen[a].pos, view.pos)) - len(sub(seen[b].pos, view.pos))); RELIVE.step(T0, T, step);
  world.update(camera, dt); light(seen[q.foe].pos); fx.begin(); fx.px.value = pxSize(); fx.eye = view.pos; fx.fwd = view.fwd; for (const s of G) { const o = RV.o[s]; if (!o.sunk) { jets(o, seen[s], o.alive ? o.thr : 0, 1); if (step > 0) smokeFrom(o, seen[s], step); } } playShots(T0, T, step); fx.end();
}
function run() {
  const now = performance.now(), dt = S.film || Math.min(.34, (now - S.at) / 1000); S.at = now; if (S.stop) return;
  if (S.heat) { const q = S.list[S.list.length - S.heat--]; S.u = .5; bits = []; post.cut(); scene_(q, q.T0, q.T0, 1 / 60); if (q.kind === 'fall') stretch(q); return; }      // 撮り始める前に、全部のカットの頭を1枚ずつ描いておく。形や絵を送る引っかかりを、動画に残さない
  let q = S.list[S.i], T0 = S.T, hop = false; if (S.t < 0) { S.t = 0; hop = true; } else S.t += dt; while (S.t > q.at + q.dur && S.i < S.list.length - 1) { q = S.list[++S.i]; hop = q.kind !== 'card'; }
  S.u = clamp((S.t - q.at) / q.dur, 0, 1); const T = q.T0 + (q.T1 - q.T0) * S.u; if (hop) { T0 = T; bits = []; post.cut(); } scene_(q, T0, T, dt); hear_(T0, T, q); $('clipBar').style.width = `${Math.min(100, S.t / S.all * 100)}%`; if (S.t >= S.all) S.stop = 1;
}
const frame = () => { try { run(); } catch (e) { console.error(e); quit(); text(FAIL); } };
/* 画面を描いた直後に、板へ写して字を重ねる(game.js の tick)。撮り始めるのは、最初の1枚が板に載ってから */
function after() { if (!S.on || S.heat || S.t < 0) return; const c = renderer.domElement; S.x.drawImage(c, 0, 0, c.width, c.height, 0, 0, W0, H0); words(); if (!S.rec && !S.film && !S.stop) roll(); if (S.stop === 1) { S.stop = 2; if (!S.film) setTimeout(done, 160); } }

/* ---------- 字 ----------
   影の付いた字は重いので、始める前に1枚ずつ作っておき、濃さだけを変えて重ねる */
function plates() {
  const k = S.cand.k, w = S.cand.w, A = wa(AIRCRAFT[k.by.type].name), B = wa(AIRCRAFT[k.of.type].name), D = w.op && BRIEF[w.op], ace = k.of.ace && ACE[k.of.ace], LAT = '"Six Lat","Six Title"', PL = '#dfe8f2', when = D ? `${D.date}, ${D.place}` : w.run ? $t('clip_3', eraOf(w.run).year) : $t('clip_4'), how = `${ace ? `${$t('clip_5', ace.name)} ` : ''}${k.how === 'msl' && k.m?.K ? wa(k.m.K.name) : $t('clip_6')} ${U.dist(k.d || 0)}`;
  const plate = (w, h, dim, f) => { const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = w; c.height = h; if (dim) { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(5,14,32,0)'); g.addColorStop(1, `rgba(5,14,32,${dim})`); x.fillStyle = g; x.fillRect(0, 0, w, h); } x.shadowColor = 'rgba(4,12,30,.8)'; x.shadowBlur = 14; f((s, a, y, z, face, col = '#fff', wt = 700, al = 'left') => { s = tidy(s); x.font = `${wt} ${z}px ${face}`; x.textAlign = al; x.fillStyle = col; x.fillText(s, a, y); return x.measureText(s).width; }, x); return c; };
  S.L = {
    mark: plate(340, 100, 0, T => T('CHECK SIX', 44, 68, 36, LAT, '#fff', 400)),
    who: plate(W0, 250, .62, (T, x) => { const l = T(A, 44, 174, 50, KR); x.fillStyle = '#ff4a52'; x.fillRect(44 + l + 20, 136, 4, 44); T(B, 44 + l + 44, 174, 50, KR, PL, 500); T(when, 46, 213, 25, KR, PL, 500); }),
    kill: plate(W0, 250, .62, T => { T($t('clip_7'), 42, 166, 84, KR); T(how, 46, 212, 27, KR, PL, 600); }),
    card: plate(W0, H0, 0, T => { T('CHECK SIX', W0 / 2, H0 / 2 + 14, 118, LAT, '#fff', 400, 'center'); T($t('clip_8'), W0 / 2, H0 / 2 + 72, 30, KR, PL, 500, 'center'); T(HOME, W0 / 2, H0 / 2 + 124, 25, HUD, '#a7b5c6', 400, 'center'); })
  };
}
function words() {
  const x = S.x, L = S.L, t = S.t, fade = (a, b) => clamp((t - a) / b, 0, 1), F = cutOf('fall'), hit = cutOf('hit'), card = S.q.kind === 'card' ? smooth(S.u / .5) : 0, put = (c, a, y) => { if (a > .01) { x.globalAlpha = a; x.drawImage(c, 0, y); x.globalAlpha = 1; } };
  put(L.who, 1 - fade(S.list[0].dur - .4, .3), H0 - 250); put(L.kill, Math.min(fade(hit.at + hit.dur * .36, .10), 1 - fade(F.at + 1.6, .3)), H0 - 250); put(L.mark, .92 * (1 - card), 0);
  if (card) { x.globalAlpha = card * .74; x.fillStyle = '#071226'; x.fillRect(0, 0, W0, H0); put(L.card, card, 0); x.globalAlpha = 1; }
}

/* ---------- 音 ----------
   戦いの音とは別に、この動画だけの音を組む。耳にも同じ物を流す(소리를 끈 때는 영상にだけ入れる) */
function tune() {
  S.a = null; if (!ac || !ac.createMediaStreamDestination) return []; const out = ac.createMediaStreamDestination(), lim = ac.createDynamicsCompressor(), top = gain(.8, lim); lim.threshold.value = -12; lim.ratio.value = 6; lim.connect(out); if (prefs.loud) lim.connect(gain(.55, ac.destination)); const k = S.cand.k, A = S.a = { lim, top, live: [], gun: null, did: {} };
  const ring = (f, n, v, rate = 1) => { const c = f && sndClip(f, n); if (!c) return null; const r = sndRing(c, top, 0, rate); r.g.gain.setTargetAtTime(v, ac.currentTime, .05); A.live.push(r.s); return r; }, E = sndLoops(k.by.type), n = E.ab && k.by.thr > .9 ? 'ab' : 'hi'; A.eng = ring(E[n], n, .52); if (prefs.tune) A.mus = ring('m_fight', 'x', .36); A.wind = ring('fx', 'wind', .22); return out.stream.getAudioTracks();
}
const one = (f, n, v, rate = 1, wait = 0) => { const c = S.a && sndClip(f, n); if (!c) return; const s = ac.createBufferSource(); s.buffer = c.buf; s.playbackRate.value = rate; s.connect(gain(v, S.a.top)); s.start(ac.currentTime + wait, c.a); };
function hear_(T0, T1, q) {
  const A = S.a; if (!A) return; const k = S.cand.k, t = ac.currentTime, slow = q.kind === 'hit', tail = q.kind === 'tail', firing = T1 <= k.now + .1 && fight.tape.shots.some(s => s.by === 'me' && s.t > T1 - .09 && s.t <= T1), once_ = (n, f) => { if (!A.did[n]) { A.did[n] = 1; f(); } }, ease = (r, v, d) => r?.g.gain.setTargetAtTime(v, t, d);
  if (firing && !A.gun) { const f = gunFile(AIRCRAFT[k.by.type].guns[0]), c = sndClip(f, 'loop'); if (c) { A.gun = sndRing(c, A.top, tail ? .8 : .45, 1, 0); A.gunF = f; } } if (A.gun) A.gun.s.playbackRate.setTargetAtTime(slow ? .55 : 1, t, .03); if (!firing && A.gun) { sndStop(A.gun, .02); one(A.gunF, 'tail', tail ? .7 : .4, slow ? .6 : 1); A.gun = null; }
  if (k.m?.track && k.m.now > T0 && k.m.now <= T1) one('fx2', 'fox', .9); if (T1 >= k.now) once_('hit', () => { one('fx', 'boom1', .95, .8); one('fx', 'far1', .75, .85, .15); if (prefs.tune) one('m_st', 'kill1', .55); }); if (S.late && T1 >= k.now + S.late) once_('late', () => { one('fx', 'boom2', .7, .85); one('fx', 'far1', .5, .9, .12); }); if (slow) once_('slow', () => { ease(A.eng, .16, .1); ease(A.mus, .14, .1); if (prefs.tune) one('m_st', 'slow', .5); }); if (q.kind === 'fall') once_('told', () => { ease(A.mus, .32, .3); if (prefs.talk) one('v_ctl', 'kill', 1, 1, .45); });
  if (q.kind === 'card') once_('card', () => { ease(A.eng, 0, .35); ease(A.wind, 0, .35); ease(A.mus, 0, .4); if (prefs.tune) one('m_st', 'title', .5); });
}
function mute() { const A = S.a; if (!A) return; S.a = null; for (const s of A.live) try { s.stop(ac.currentTime + .05); } catch {} if (A.gun) sndStop(A.gun); setTimeout(() => A.lim.disconnect(), 200); if (!prefs.loud) ac.suspend?.().catch(() => {}); }
/* 要る音を先に取り寄せる。1.8 秒待っても来なければ、来た分だけで作る */
async function fetchSounds(k) {
  if (!ac) return; try { if (ac.state !== 'running') await Promise.race([ac.resume(), new Promise(r => setTimeout(r, 400))]); } catch {} const E = sndLoops(k.by.type), G = gunFile(AIRCRAFT[k.by.type].guns[0]), need = [['fx', 'boom1'], ['fx', 'boom2'], ['fx', 'far1'], ['fx', 'wind'], ['fx2', 'fox'], [E.hi, 'hi'], [E.ab, 'ab'], [G, 'loop'], [G, 'tail'], ['v_ctl', 'kill'], ...(prefs.tune ? [['m_fight', 'x'], ['m_st', 'title'], ['m_st', 'kill1'], ['m_st', 'slow']] : [])].filter(([f, n]) => f && SNDTAB[f]?.[n]), files = [...new Set(need.map(q => q[0]))], t = performance.now();
  for (;;) { const was = prefs.loud; prefs.loud = true; try { sndPull(files, true); } finally { prefs.loud = was; } for (const [f, n] of need) sndClip(f, n); if (need.every(([f, n]) => sndHas(f, n)) || performance.now() - t > 1800) return; await new Promise(r => setTimeout(r, 60)); }
}

/* ---------- 始める、終える ---------- */
async function start() {
  const c = S.cand; if (!c || S.busy || mode !== 'end') return; if (S.made === c && S.file) return show(); S.busy = true; wake(); text($t('clip_9'));
  try { await Promise.all([fetchSounds(c.k), ...(c.w === fight ? [] : types(c.w).map(needKit))]); if (mode !== 'end' || S.cand !== c) return; FINALE.off(); if (c.w !== fight) { const b = { w: fight, hour: prefs.hour }; swap(c.w, c.hour); S.back = b; } open(c); } catch (e) { console.error(e); if (mode === 'clip') quit(); text(FAIL); } finally { S.busy = false; }
}
function open(c) {
  const w = c.w, k = c.k, R = w.run; if (!w.over) w.over = { win: true, lose: false, both: false, t: k.now + 5.6 - 7.8 - TAPE * 2 };      // 前の組は「決着」が無いので、撃墜の少し後までを決着の後とみなして記録を延ばす
  shrink(); w.run = null; try { RELIVE.open(); } finally { w.run = R; } mode = 'clip'; S.on = true; S.stop = 0; RV.open = true; RV.play = true; RV.down = {}; RV.w = {}; RV.now = -1; RV.rate = 1; bits = []; flash = 0; sweepBirds(); sweepBirds(); sides().forEach(seat);
  S.list = plan(c); S.i = 0; S.t = -1; S.T = S.list[0].T0; S.heat = S.list.length; S.q = null; S.at = performance.now(); if (!S.x) S.x = $('clipCv').getContext('2d', { alpha: false }); S.x.globalAlpha = 1; S.x.fillStyle = '#071226'; S.x.fillRect(0, 0, W0, H0); plates(); fit(); document.body.classList.add('clip'); $('end').hidden = true; $('clipRun').hidden = false; $('clipBar').style.width = '0';
}
/* 録り始める */
function roll() { const st = new MediaStream([...$('clipCv').captureStream(30).getVideoTracks(), ...tune()]), rec = S.rec = new MediaRecorder(st, { mimeType: typeOf(), videoBitsPerSecond: 7e6, audioBitsPerSecond: 128e3 }); S.bits = []; rec.ondataavailable = e => { if (e.data?.size) S.bits.push(e.data); }; rec.onerror = e => { console.error(e.error || e); quit(); text(FAIL); }; rec.start(); S.at = performance.now(); }
function leave() {
  $('clipRun').hidden = true; document.body.classList.remove('clip'); leaveReview(); S.on = false; mode = 'end'; lag = 0; RELIVE.close(); if (S.back) { const b = S.back; S.back = null; swap(b.w, b.hour); sides().forEach(seat); RELIVE.close(); }
  fit(); post.cut(); for (const s of sides()) showPlane(s, planeOf(s), 0, true); moveCamera(0, true); $('end').hidden = false; text(NAME); mixSound();
}
function done() {
  const rec = S.rec, c = S.cand; if (!rec) return; S.rec = null; S.end = rec;
  rec.onstop = () => { const T = (rec.mimeType || typeOf()).split(';')[0], b = new Blob(S.bits, { type: T }); S.end = null; S.bits = []; for (const t of rec.stream.getTracks()) t.stop(); mute(); leave(); if (b.size < 4000) return text(FAIL); S.made = c; if (S.url) URL.revokeObjectURL(S.url); S.file = new File([b], `check-six-kill.${/mp4/.test(T) ? 'mp4' : 'webm'}`, { type: T }); S.url = URL.createObjectURL(b); show(); }; try { rec.stop(); } catch (e) { console.error(e); S.rec = rec; quit(); text(FAIL); }
}
/* 途中でやめる */
function quit() { if (S.big) return S.big.quit(); const rec = S.rec || S.end; S.rec = S.end = null; S.stop = 2; if (rec) { rec.onstop = rec.ondataavailable = null; try { if (rec.state !== 'inactive') rec.stop(); } catch {} for (const t of rec.stream.getTracks()) t.stop(); } mute(); S.bits = []; if (mode === 'clip') leave(); }

/* ---------- 送る、しまう ----------
   비공개판(Claude の中)では送る窓も普通の保存も使えないので、向こうが用意した保存(downloads)を使う */
const inside_ = !!self.claude?.use; if (inside_) self.claude.use('downloads').then(d => { S.dl = d; }, () => {});
const note_ = s => { $('clipSay').textContent = s; }, apple = /iPhone|iPad|iPod/.test(navigator.userAgent) || /Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1;
function show() {
  const v = $('clipVid'), can = !inside_ && !!(navigator.share && navigator.canShare?.({ files: [S.file] })), keep_ = !inside_ || !!S.dl; $('clipBox').hidden = false; document.body.classList.add('clipped'); v.src = S.url; v.muted = !prefs.loud; v.play().catch(() => {}); $('clipSend').hidden = !can; $('clipSave').hidden = !keep_; $('clipSave').classList.toggle('sub', can);
  note_(!can && !keep_ ? $t('clip_10') : can && apple ? $t('clip_11') : $t('clip_12', (S.file.size / 1048576).toFixed(1), Math.round(S.all))); $(can ? 'clipSend' : keep_ ? 'clipSave' : 'clipBack').focus({ preventScroll: true });
}
/* ほかの画面(reel.js)が録った動画を、同じ窓で渡す。home は閉じた後に戻る釦 */
function give(file, secs, home) { if (S.url) URL.revokeObjectURL(S.url); S.made = null; S.file = file; S.url = URL.createObjectURL(file); S.all = secs; S.home = home; show(); }
function shut() { const v = $('clipVid'); v.pause(); v.removeAttribute('src'); v.load?.(); $('clipBox').hidden = true; document.body.classList.remove('clipped'); (S.home || $('clip')).focus({ preventScroll: true }); S.home = null; }
async function send() { try { await navigator.share({ files: [S.file] }); } catch (e) { if (e.name !== 'AbortError') save(); } }
function save() {
  if (S.dl) return S.dl.save({ filename: S.file.name, data: S.file }).then(() => note_($t('clip_13')), e => note_(e.code === 'declined' ? $t('clip_14') : /host_unavailable|unavailable|not_granted/.test(e.code) ? $t('clip_10') : $t('clip_15')));
  const a = document.createElement('a'); a.href = S.url; a.download = S.file.name; document.body.append(a); a.click(); a.remove(); note_($t('clip_16'));
}
$('clip').onclick = start; $('clipNo').onclick = quit; $('clipBack').onclick = shut; $('clipSend').onclick = send; $('clipSave').onclick = save;
document.addEventListener('visibilitychange', () => { if (document.hidden && mode === 'clip') quit(); });
return { S, W: W0, H: H0, HOME, reset, keep, offer, frame, after, quit, start, shut, give, typeOf, pick, swap };
})();
