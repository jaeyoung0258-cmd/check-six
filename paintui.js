'use strict';
/* ==================================================================
   塗装を選ぶ画面と、戦いの記録で塗装が増えていく決まり
   絵を焼く仕組みと柄は paint.js。ここは画面(page === 'paint')・条件・知らせだけ
   全部入りの版では、空を画面いっぱいに敷いて塗装を下に1列で並べる(ROOM。機体と字の動きは pick.js の coat)。ほかの版は、左に機体、右に一覧のまま
   DYED.got = { 塗装: 開いた時刻 }、DYED.seen は画面で見た物。端末に覚えておく
   ================================================================== */
/* 条件の言葉と、記録 r から [いまの数, 要る数]。はじめの物は最初の出撃で開く */
const DYES = {
  six: [$t('paintui_1'), r => [r.kills, 1]],
  tiger: [$t('paintui_2'), r => [r.kills, 10]],
  mirror: [$t('paintui_3'), r => [r.aces, 1]],
  band: [$t('paintui_4'), r => LITE ? [r.era, 1] : [r.ops, 2]],
  ice: [$t('paintui_5'), r => [r.era, 2]],
  deep: [$t('paintui_6'), r => LITE ? [r.era, 3] : [r.ops, 5]],
  night: [$t('paintui_7'), r => [r.medals, 12]],
  gold: [$t('paintui_8'), r => [r.aces, 6]]
};
const DYED = { got: {}, seen: {} }; try { const d = JSON.parse(localStorage.getItem('dogfight-paint') || '{}'); for (const k in DYED) if (d[k] && typeof d[k] === 'object') for (const id in DYES) if (d[k][id]) DYED[k][id] = +d[k][id] || 1; } catch {}
const saveDyes = () => { try { localStorage.setItem('dogfight-paint', JSON.stringify(DYED)); } catch {} }, hasPaint = id => id === 'stock' || !!DYED.got[id], dyesNew = () => Object.keys(DYED.got).filter(k => !DYED.seen[k]).length;
/* 一覧に出すか。任務を閉めている間(DUTY_OPEN、missions.js)は、任務でしか開かない物を出さない。もう開けてある人には、そのまま残す */
const inSight = id => DUTY_OPEN || hasPaint(id) || !['band', 'deep'].includes(id);
/* いまの記録。連続出撃の途中なら、その出撃の分も足す */
function dyeRec() { const R = mode === 'fight' ? fight?.run : null, A = new Set([...RUNLOG.aces, ...(R?.aces || [])]); return { kills: RUNLOG.kills + (R?.kills || 0), aces: A.size, era: Math.max(RUNLOG.era, R ? Math.min(R.era, ERAS.length - 1) : 0), ops: doneOps(), medals: Object.keys(MED.got).length, ...(TALE ? LOGBOOK.tally() : {}) }; }
/* 条件を満たした塗装を開く。知らせは勲章と同じ札で、勲章の後に出す。呼ぶのは戦いが一段落した時だけ */
function dyeCheck(quiet) {
  const r = dyeRec(); let n = 0; for (const id in DYES) { if (DYED.got[id]) continue; const [a, b] = DYES[id][1](r); if (a < b) continue; DYED.got[id] = Date.now(); n++; if (quiet !== true) { medalQ.push({ html: `${SLIM ? DYE_ART : dyePic(paintNo(id) - 1)}<span><small>${$t('paintui_9')}</small><b>${LIVERY[paintNo(id)].name}</b></span>` }); if (medalQ.length === 1 && !medalT) nextMedal(); } }
  if (n) saveDyes(); dyeFoot();
}
/* 塗装を着た機体の小さな絵。dyes.webp に、stock を除いた LIVERY の順で横に4つずつ並んでいる(tools/title.py dyes) */
const dyePic = i => `<i class="dyp" style="background-position:${i % 4 / 3 * 100}% ${(i / 4 | 0) * 100}%"></i>`;
const DYE_ART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.500l1.600 7L21 14v2l-7.400-1.800-.6 4.300 2.500 2v1L12 20.700 8.500 21.500v-1l2.500-2-.6-4.300L3 16v-2l7.400-4.500z"/></svg>', LOCK_ART = '<svg class="lock" viewBox="0 0 24 24" aria-hidden="true"><path d="M7.500 11V8a4.500 4.500 0 0 1 9 0v3M5.500 11h13v9.500h-13z"/></svg>';
/* 表紙と自由対戦の画面にある、入口の字 */
function dyeFoot() { const L = LIVERY.filter(q => inSight(q.id)), n = L.filter(q => hasPaint(q.id)).length, b = $('cvPaint'); b.textContent = $t('paintui_10', n, L.length); b.classList.toggle('new', dyesNew() > 0); if (!SLIM) $('frPaintName').textContent = LIVERY[paintNo(prefs.paint)].name; }

/* 機体の後ろに立てる字と、その色 [表の上, 表の下, 日の当たる縁, 陰の縁]。色の無い物は、空の色のまま */
const DYE_WORD = {
  six: ['SIX', [[2.7, 2.75, 2.8], [2.2, 2.3, 2.45], [2.0, .10, .13], [.50, .012, .03]]],
  tiger: ['TIGER', [[2.3, .74, .05], [1.35, .26, .012], [.10, .06, .03], [.012, .008, .006]]],
  mirror: ['MIRROR', [[2.6, 2.75, 3.0], [.09, .15, .26], [3.6, 3.7, 3.9], [.16, .23, .34]]],
  band: ['1953', [[2.2, 1.15, .05], [1.6, .72, .02], [.09, .07, .04], [.012, .010, .008]]],
  ice: ['ICE', [[1.75, 2.6, 3.1], [.14, .56, 1.20], [3.2, 3.7, 4.0], [.07, .28, .60]]],
  deep: ['SEA', [[.20, .52, 1.05], [.02, .085, .25], [1.1, 2.0, 2.9], [.015, .05, .14]]],
  night: ['BLACK', [[.060, .064, .076], [.014, .015, .020], [3.0, 1.75, .50], [.80, .36, .07]]],
  gold: ['GOLD', [[1.9, 1.0, .28], [.95, .30, .03], [2.8, 2.2, 1.1], [.42, .15, .02]]]
};

const PAINTS = (() => {
/* 全部入りの版の置き方。字と釦を組み替えて、舞台(#ptStage)を画面いっぱいに敷く */
const ROOM = !SLIM; if (ROOM) { const root = $('paints'), d = id => { const e = document.createElement('div'); e.id = id; return e; }, st = d('ptStage'), tx = d('ptText'); st.setAttribute('aria-hidden', 'true'); $('ptPlane').className = $('ptName').className = ''; tx.append($('ptPlane'), $('ptName'), $('ptSay')); const L = [st, $('ptHome'), $('ptDone'), tx, $('ptList')]; root.replaceChildren(...L); root.classList.add('sky'); }
const stageOn = () => ROOM && page === 'paint' && PICK.S.step === 'coat', wordOf = id => DYE_WORD[id] ? { word: DYE_WORD[id][0], ink: DYE_WORD[id][1] } : { word: PICK.nameOf(craft.me?.id || prefs.me) };
let held = 0, shown = false, night = false, from = 'cover', look = 'stock', hold = null, spot_ = null, spotFor = '', job = null, turn = { a: 2.45, e: .46, v: .17, rest: 0 }; const pics = {};
/* ---------- 開く、閉じる、選ぶ ---------- */
function open() { from = page === 'free' ? 'free' : 'cover'; look = prefs.paint; turn = { a: 2.45, e: .46, v: .17, rest: 0 }; goPage('paint'); if (ROOM) enter_(); }
/* 空を借りて舞台に立つ。どの塗装の色も見分けられる、늦은 오후 の空にする */
function enter_() { const m = from === 'free' && prefs.map !== 3 && prefs.map !== 5 ? prefs.map : 1; if (!held) { held = 1; PICK.grip($('ptStage')); } PICK.enter('ptStage'); PICK.world(skyOf(m, 'late')); if (craft.me && craft.foe) PICK.coat(wordOf(look)); }
const back = () => swipe(() => goPage(from));
/* 画面が替わるたびに goPage から呼ばれる */
function onPage(p) {
  const on = p === 'paint'; if (!ROOM && on !== night && (night || prefs.hour === 'night')) { night = on; prefs.hour = on ? 'late' : 'night'; setHour(prefs.hour); }      // 夜の色では塗装が見分けられないので、この画面の間だけ昼にする
  $('paints').hidden = !on; if (!on) { if (job) job = null; if (look !== prefs.paint || shown) { shown = false; look = prefs.paint; dressAll(); } return; } shown = true;
  build_(); show(); job = snapAll(); if (!touch) $('ptList').querySelector('[aria-pressed=true]')?.focus({ preventScroll: true });
}
function pick(id) {
  look = id; if (hasPaint(id)) { if (prefs.paint !== id) { prefs.paint = id; savePrefs(); shot(700, .10, .5); shot(1400, .16, .4); } } else shot(300, .08, .3, 'lowpass'); if (craft.me) wear(id); if (!DYED.seen[id] && DYED.got[id]) { DYED.seen[id] = 1; saveDyes(); } show(); dyeFoot(); dirty = true;
}
/* 選んだ塗装を着せる。舞台では、焼く用意ができてから一回転させ、背中が向こうを向いた間に着せ替える */
let turnNo = 0; function wear(id) {
  const c = craft.me, n = paintNo(id), put = () => repaint(c, n).then(() => { dirty = true; }); if (!stageOn()) return put(); if ((c.coat?.n || 0) === n && c.wants === n) return PICK.coat(wordOf(id));
  const k = ++turnNo, ok = () => k === turnNo && page === 'paint' && look === id && craft.me === c; (n ? readyCoat(c.kit, n) : Promise.resolve()).then(() => { if (ok()) PICK.coat({ ...wordOf(id), mid: () => ok() && put() }); });
}
function build_() {
  const box = $('ptList'); if (box.children.length) return; box.innerHTML = LIVERY.map(q => `<button type="button" data-id="${q.id}"><canvas width="${SNAP_W}" height="${SNAP_H}" aria-hidden="true"></canvas><b>${q.name}</b><small></small>${LOCK_ART}</button>`).join(''); for (const b of box.children) b.onclick = () => pick(b.dataset.id);
}
function show() {
  /* 開けるまでの進み具合。1つずつ数えられる長さなら、目盛りで見せる */
  const bar = id => { const [a, b] = DYES[id][1](r); return b < 2 ? '' : `<span class="bar" aria-hidden="true">${'<i class="on"></i>'.repeat(Math.min(a, b))}${'<i></i>'.repeat(Math.max(0, b - a))}</span><b>${Math.min(a, b)}/${b}</b>`; };
  const r = dyeRec(), L = LIVERY[paintNo(look)], ok = hasPaint(look), part = id => { const [a, b] = DYES[id][1](r); return b > 1 ? ` (${Math.min(a, b)}/${b})` : ''; }; $('ptPlane').textContent = wa(AIRCRAFT[craft.me?.id || prefs.me].name); $('ptName').textContent = L.name; $('ptSay').innerHTML = ok ? L.say : `${LOCK_ART}<span>${DYES[look][0]}${ROOM ? '' : part(look)}</span>${ROOM ? bar(look) : ''}`; { const V = LIVERY.filter(q => inSight(q.id)), n = V.filter(q => hasPaint(q.id)).length, say = $t('paintui_11', V.length, n); if (ROOM) { $('ptDone').textContent = `${n}/${V.length}`; $('ptDone').setAttribute('aria-label', say); } else $('ptDone').textContent = say; }
  for (const b of $('ptList').children) { const id = b.dataset.id, has = hasPaint(id), [a, z] = has || !ROOM ? [] : DYES[id][1](r); b.hidden = !inSight(id); b.classList.toggle('shut', !has); b.classList.toggle('see', id === look && !has); b.classList.toggle('new', has && id !== 'stock' && !DYED.seen[id]); b.setAttribute('aria-pressed', id === prefs.paint); b.querySelector('small').textContent = has ? '' : ROOM ? z > 1 ? `${Math.min(a, z)}/${z}` : '' : DYES[id][0]; b.setAttribute('aria-label', `${LIVERY[paintNo(id)].name}${has ? '' : $t('paintui_12', DYES[id][0])}`); }
  if (ROOM) { const l = $('ptList'), b = l.children[paintNo(look)]; if (l.scrollWidth > l.clientWidth + 4) l.scrollTo({ left: b.offsetLeft - l.offsetLeft - (l.clientWidth - b.offsetWidth) / 2, behavior: calm.matches ? 'instant' : 'smooth' }); }      // 横に入らない幅では、選んだ札を見える所へ
}

/* ---------- 飛んでいる自分の機体のまわりを、ゆっくり回って見せる ---------- */
/* まわりに雲がなく、日の当たる所を探す */
function clearSpot() {
  if (spot_ && spotFor === prefs.hour) return spot_; const [bx, , bz] = STAGE[prefs.hour], ring = p => { let c = 0; for (let i = 0; i < 12; i++) for (const y of [-26, 10, 46]) c = Math.max(c, clouds.inside([p[0] + Math.cos(i * PI / 6) * 62, p[1] + y, p[2] + Math.sin(i * PI / 6) * 62])); return c; }; spotFor = prefs.hour;
  for (let i = 0; i < 90; i++) { const p = [bx + (i % 5 - 2) * 170, 1900 + (i / 5 | 0) * 95, bz + (i % 3 - 1) * 190]; if (ring(p) < .02 && clouds.sunlit(p) > .75) return spot_ = p; } return spot_ = [bx, 4200, bz];
}
function scene_(dt) {
  if (ROOM) { if (PICK.S.on && PICK.S.step !== 'coat' && craft.me && craft.foe) PICK.coat(wordOf(look)); if (PICK.scene(dt)) shoot(); return; }
  const c = craft.me; if (!c) return; const r = PAGE.box($('ptView')), A = AIRCRAFT[c.id], t = calm.matches ? 2 : clock, tall = r.width < r.height * 1.25, S = Math.hypot(A.len, A.b) * .74 + A.len * .06, fov = 34, F = H / 2 / Math.tan(fov * PI / 360), fit_ = Math.min(r.width * .88, (r.height - 96) * (tall ? 1.5 : 1.35)), D = S * F / fit_ + A.len * .22;
  for (const s in craft) if (s !== 'me' && craft[s]) craft[s].root.visible = false; setSeat(c, false); stores('me', prefs.arms && LOADOUT[c.id] ? LOADOUT[c.id].n : -1);
  if (!hold && !calm.matches) { turn.rest = Math.max(0, turn.rest - dt); const k = 1 - Math.exp(-dt * 1.6); turn.v += ((turn.rest ? 0 : .17) - turn.v) * k; turn.a += turn.v * dt; if (!turn.rest) turn.e += (.44 + .20 * Math.sin(t * .19) - turn.e) * k * .5; }
  const at = add(clearSpot(), [0, Math.sin(t * .5) * .25, 0]), n = norm([-.62, .03, -.78]), v = seen.me, bank = .16 * Math.sin(t * .33) + .10; v.pos = at; v.n = n; v.u = spin(flat(UP, n), n, bank); v.r = cross(v.n, v.u); c.root.visible = true; c.root.scale.setScalar(1); c.root.position.fromArray(at); orient(c.root, v.n, v.u, v.r); c.surfaces(.12, .16 * Math.cos(t * .33), 0, .1); if (c.disc) c.disc.uT.value = t * 23;
  const f = horiz(n), q = cross(f, UP), dir = add(add(mul(f, Math.cos(turn.a) * Math.cos(turn.e)), mul(q, Math.sin(turn.a) * Math.cos(turn.e))), [0, Math.sin(turn.e), 0]), p = mad(at, dir, D); CX = r.left + r.width / 2; CY = r.top + r.height * (tall ? .62 : .56); cam.pit = 0; view.f = mul(dir, -1); view.u = UP; view.shake = 0; view.fov = fov; aimCamera(p, view.f, UP, fov, true);
  world.update(camera, dt); light(at); fx.begin(); fx.px.value = pxSize(); fx.eye = view.pos; fx.fwd = view.fwd; jets({ type: c.id }, v, .84); moveBits(dt, fx); fx.end();
  shoot();
}
/* 一覧の絵を、数コマに1つずつ撮る。舞台では、機体が入ってくる間と回っている間は撮らない */
function shoot() { if (!job || (clock * 30 | 0) % 2 || ROOM && (PICK.T.ride < 1.4 || PICK.T.roll < 1)) return; const s = job.next(); if (s.done) job = null; }
/* 指やマウスで回す */
if (!ROOM) { const v = $('ptView'), up = e => { if (hold?.id !== e.pointerId) return; hold = null; turn.rest = 2.4; }; v.addEventListener('pointerdown', e => { if (e.target.closest('button')) return; hold = { id: e.pointerId, x: PAGE.x(e), y: PAGE.y(e), a: turn.a, e: turn.e }; try { v.setPointerCapture(e.pointerId); } catch {} }); v.addEventListener('pointermove', e => { if (hold?.id !== e.pointerId) return; turn.a = hold.a + (PAGE.x(e) - hold.x) * .0085; turn.e = clamp(hold.e + (PAGE.y(e) - hold.y) * .0070, -1.0, 1.35); turn.v = 0; dirty = true; }); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) v.addEventListener(t, up); }

/* ---------- 一覧の小さな絵。いまの型に1つずつ着せて、小さく撮る ---------- */
const SNAP_W = 264, SNAP_H = 132; let kitS = null;
function snapTools() {
  if (kitS) return kitS; const rt = new THREE.WebGLRenderTarget(SNAP_W * 2, SNAP_H * 2, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false, samples: 4 }), out = new THREE.WebGLRenderTarget(SNAP_W, SNAP_H, { depthBuffer: false });
  const m = new THREE.ShaderMaterial({ uniforms: { uT: { value: rt.texture }, uE: { value: 1 } }, vertexShader: QUAD_VS, fragmentShader: `uniform sampler2D uT; uniform float uE; varying vec2 vU; void main(){ vec4 c=texture2D(uT,vec2(vU.x,1.-vU.y)); vec3 x=c.rgb/max(c.a,.001)*uE; x=clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); float g=dot(x,vec3(.2126,.7152,.0722)); x=max(mix(vec3(g),x,1.12),0.); gl_FragColor=vec4(pow(x,vec3(1./2.2)),c.a); }`, depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.NoBlending });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); const box = new THREE.Scene(), o = new THREE.Mesh(g, m); o.frustumCulled = false; box.add(o); const eye = new THREE.PerspectiveCamera(16, SNAP_W / SNAP_H, 1, 900); eye.layers.set(7); return kitS = { rt, out, m, box, eye, flat: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1) };
}
/* 機体を、画面の横 x と縦 y の向き(機体座標)へ映した時の広がり [左, 右, 下, 上] */
function frame(kit, x, y) { const B = [9, -9, 9, -9]; for (const [k, g] of Object.entries(kit.geo)) { if (k === 'blades') continue; const P = g.attributes.position.array; for (let i = 0; i < P.length; i += 9) { const u = P[i] * x[0] + P[i + 1] * x[1] + P[i + 2] * x[2], v = P[i] * y[0] + P[i + 1] * y[1] + P[i + 2] * y[2]; B[0] = Math.min(B[0], u); B[1] = Math.max(B[1], u); B[2] = Math.min(B[2], v); B[3] = Math.max(B[3], v); } } return B; }
/* 塗装 n を着せた機体を撮って、一覧の n 番目に描く */
function snap(kit, c, n) {
  const T = snapTools(), keep = renderer.getRenderTarget(), auto = renderer.autoClear, cc = renderer.getClearColor(new THREE.Color()), ca = renderer.getClearAlpha(), k = kit.skin, P = n ? COATER.bake(kit, n, few ? 512 : 1024, kit.stampT) : null, mat = P ? skinMat(kit.id, P[0].texture, P[1].texture, k.bumpMap) : k;
  c.root.traverse(o => { if (o.isMesh && o.userData.skin_) o.material = mat; }); const at = clearSpot(), n_ = horiz([-.62, 0, -.78]), q = cross(n_, UP); c.root.visible = true; c.root.position.fromArray(at); orient(c.root, n_, UP, q); scene.add(c.root); c.root.updateMatrixWorld(true);
  const az = 2.12, el = .66, dir = add(add(mul(n_, Math.cos(az) * Math.cos(el)), mul(q, Math.sin(az) * Math.cos(el))), [0, Math.sin(el), 0]), tan = Math.tan(8 * PI / 180), X = norm(cross(mul(dir, -1), UP)), Y = norm(cross(X, mul(dir, -1))), B = frame(kit, [dot(n_, X), dot(UP, X), dot(q, X)], [dot(n_, Y), dot(UP, Y), dot(q, Y)]), D = Math.max((B[1] - B[0]) * SNAP_H / SNAP_W, B[3] - B[2]) / (tan * 2) * 1.10, e = add(mad(at, dir, D), add(mul(X, (B[0] + B[1]) / 2), mul(Y, (B[2] + B[3]) / 2))); T.eye.position.fromArray(e); orient(T.eye, X, Y, dir); T.eye.updateMatrixWorld(true);
  const lit = [sunLight.position.clone(), sunLight.target.position.clone()]; sunLight.target.position.fromArray(at); sunLight.position.set(at[0] + SUN.x * 40, at[1] + SUN.y * 40, at[2] + SUN.z * 40); sunLight.updateMatrixWorld(); sunLight.target.updateMatrixWorld(); sunLight.layers.enable(7);
  renderer.autoClear = true; renderer.setClearColor(0, 0); renderer.setRenderTarget(T.rt); renderer.render(scene, T.eye); T.m.uniforms.uE.value = EXPO[prefs.hour] * .92; renderer.setRenderTarget(T.out); renderer.render(T.box, T.flat);
  const d = new Uint8Array(SNAP_W * SNAP_H * 4); renderer.readRenderTargetPixels(T.out, 0, 0, SNAP_W, SNAP_H, d); renderer.setRenderTarget(keep); renderer.autoClear = auto; renderer.setClearColor(cc, ca); c.root.removeFromParent(); sunLight.position.copy(lit[0]); sunLight.target.position.copy(lit[1]); if (P) { P[0].dispose(); P[1].dispose(); mat.dispose(); }
  const im = new ImageData(new Uint8ClampedArray(d.buffer), SNAP_W, SNAP_H); (pics[kit.id + prefs.hour] || (pics[kit.id + prefs.hour] = {}))[n] = im; draw(n, im);
}
const draw = (n, im) => { const c = $('ptList').children[n]?.firstElementChild; if (c) { c.getContext('2d').putImageData(im, 0, 0); c.classList.add('in'); } };
/* 数コマに1つずつ。型が同じなら、前に撮った物を使う */
function* snapAll() {
  while (!craft.me) yield; const kit = craft.me.kit, have = pics[kit.id + prefs.hour] || {}, order = [paintNo(look), ...LIVERY.keys()].filter((n, i, a) => a.indexOf(n) === i && inSight(LIVERY[n].id)); for (const n of order) if (have[n]) draw(n, have[n]); else $('ptList').children[n]?.firstElementChild.classList.remove('in'); if (order.every(n => have[n])) return;
  let ok = false; stampOf(kit).then(() => { ok = true; }); while (!ok) yield; const c = makeAircraft(kit); c.root.traverse(o => { o.layers.set(7); if (o.isMesh && o.material === kit.skin) o.userData.skin_ = 1; if (o.userData.node === 'blades') o.visible = false; });
  for (const n of order) { if (have[n]) continue; let done = !n; if (n) COATER.warm(kit, n).then(() => { done = true; }); while (!done) yield; if (craft.me?.kit !== kit) { job = snapAll(); return; } snap(kit, c, n); yield; yield; }
}
$('ptHome').onclick = back; for (const id of ['cvPaint', 'frPaint']) if ($(id)) $(id).onclick = () => { wake(); swipe(open); }; addEventListener('keydown', e => { if (e.code === 'Escape' && page === 'paint' && mode === 'menu') { back(); e.stopImmediatePropagation(); } }, true);
return { open, page: onPage, scene: scene_, pick, get look() { return look; }, get night() { return night; }, get busy() { return !!job; } };
})();
dyeCheck(true); if (!hasPaint(prefs.paint)) prefs.paint = 'stock'; dyeFoot();
