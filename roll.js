'use strict';
/* ==================================================================
   終わりの名前。1944年 から順に、飛んだ任務の写真銃を映しながら、その横を名前が上がっていく。曲は war/roll.mp3(score.js の roll)
     任務の区切りで取っておいた1本(WAR.reel)を、画面を暗くしている間にもう1度置き直し、288×216 の白黒のコマに縮めておく(snap)。見せている写真銃(2번 の後と 5번 の後)は、見せながら縮める
     コマは12列の1枚の絵にして、端末にしまう。まだ飛んでいない任務の分は、前もって撮っておいた物(war/f_*)を使う
     ROLL.open(F)  縮め始める   grab(tex)  いまの画を1コマ   shut()  しまう
   ================================================================== */
const ROLL = (() => {
const CW = 288, CH = 216, COLS = 12, MAX = 132, S = { got: {}, card: '', i: 0, cv: null, q: null, buf: null, k: -1, tex: {}, off: 0 }, { SHOTS } = CODA, Q = CODA.S;
/* 札の名前、撮っておいた物、その中の [始まり, コマ数] */
const FILMS = [['ld44', 'f418', 0, 74], ['ld73', 'f73', 0, 0], ['ld1220', 'f1220', 0, 0], ['lead', 'f115', 0, 96], ['ld727', 'f727', 0, 0], ['ld55', 'f55', 0, 0]];
/* 撮っておいた物のコマ数(tools/test/fifty/rollbake.py が書く) */
const BASE_N = { f73: 98, f1220: 117, f727: 117, f55: 117 };

/* ---------- 端末にしまう ---------- */
const DB = (() => {
  let p = null; const open_ = () => p ||= new Promise((ok, no) => { const r = indexedDB.open('check-six-1950', 1); r.onupgradeneeded = () => r.result.createObjectStore('film'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); r.onblocked = () => no(new Error('blocked')); setTimeout(() => no(new Error('slow')), 4000); });
  const run = async (mode, f) => { const d = await open_(); return new Promise((ok, no) => { const t = d.transaction('film', mode), q = f(t.objectStore('film')); t.oncomplete = () => ok(q.result); t.onerror = t.onabort = () => no(t.error); }); };
  return { put: (k, v) => run('readwrite', s => s.put(v, k)).catch(() => {}), get: k => run('readonly', s => s.get(k)).catch(() => null) };
})();

/* ---------- コマに縮める ---------- */
let rt = null, box = null, cam_ = null, mat_ = null;
function kit() {
  if (rt) return; rt = new THREE.WebGLRenderTarget(CW * COLS, CH, { depthBuffer: false, generateMipmaps: false, minFilter: THREE.LinearFilter }); S.buf = new Uint8Array(CW * COLS * CH * 4); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  mat_ = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, uniforms: { uF: { value: null }, uC: { value: new THREE.Vector2() }, uTn: { value: new THREE.Vector3(.42, .50, .08) } }, vertexShader: 'varying vec2 vU; void main(){ vU=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: 'uniform sampler2D uF; uniform vec2 uC; uniform vec3 uTn; varying vec2 vU; void main(){ vec3 c=vec3(0.); for(int j=0;j<4;j++) for(int i=0;i<4;i++){ vec2 o=(vec2(float(i),float(j))+.5)/4.-.5; c+=texture2D(uF,.5+(vU-.5+o/vec2(288.,216.))*uC).rgb; } gl_FragColor=vec4(vec3(dot(c/16.,uTn)),1.); }' });
  const m = new THREE.Mesh(g, mat_); m.frustumCulled = false; box = new THREE.Scene(); box.add(m); cam_ = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
}
function open(F) { S.card = F && FILMS.some(q => q[0] === F.card) ? F.card : ''; S.i = 0; }
/* tex は、いま描いた画。フィルムの枠に入る所だけを取る */
function grab(tex) {
  if (!S.card || S.i >= MAX) return; kit(); if (!S.cv) { S.cv = document.createElement('canvas'); S.cv.width = CW * COLS; S.cv.height = CH * Math.ceil(MAX / COLS); S.q = S.cv.getContext('2d', { willReadFrequently: true }); }
  const c = S.i % COLS, k = Math.max(1.10, 1.3334 * 1.06 * H / W), auto = renderer.autoClear; mat_.uniforms.uF.value = tex; mat_.uniforms.uTn.value.set(...PLATE.toneOf()); mat_.uniforms.uC.value.set(1.3334 * H / W / k, 1 / k); renderer.autoClear = false; rt.viewport.set(c * CW, 0, CW, CH); rt.scissor.set(c * CW, 0, CW, CH); rt.scissorTest = true; renderer.setRenderTarget(rt); renderer.render(box, cam_); renderer.setRenderTarget(null); renderer.autoClear = auto; S.i++; if (c === COLS - 1) flush();
}
/* 1枚だけ、白黒の紙焼きにする(정찰 사진)。画面の字(2D)にも、机の上の写真(desk.js の pic)にも使えるよう、canvas で返す */
function print(tex, w = 576, h = 432) {
  kit(); const T = new THREE.WebGLRenderTarget(w, h, { depthBuffer: false, generateMipmaps: false }), c = document.createElement('canvas'), q = c.getContext('2d'), b = new Uint8Array(w * h * 4), auto = renderer.autoClear, k = Math.max(1.10, 1.3334 * 1.06 * H / W); c.width = w; c.height = h; const im = q.createImageData(w, h);
  mat_.uniforms.uF.value = tex; mat_.uniforms.uTn.value.set(...PLATE.toneOf()); mat_.uniforms.uC.value.set(1.3334 * H / W / k, 1 / k); renderer.autoClear = false; renderer.setRenderTarget(T); renderer.render(box, cam_); renderer.readRenderTargetPixels(T, 0, 0, w, h, b); renderer.setRenderTarget(null); renderer.autoClear = auto; T.dispose();
  /* 空の上の紙焼きは眠いので、明るさの幅を広げる */
  const n = new Uint32Array(256); for (let i = 0; i < b.length; i += 4) n[b[i]]++; let lo = 0, hi = 255, a = 0; while (lo < 255 && (a += n[lo]) < w * h * .01) lo++; a = 0; while (hi > 0 && (a += n[hi]) < w * h * .004) hi--; const z = 226 / Math.max(40, hi - lo);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4, v = clamp((b[((h - 1 - y) * w + x) * 4] - lo) * z + 14 + (Math.random() - .5) * 15, 0, 255); im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; } q.putImageData(im, 0, 0); return c;
}
/* 1列(12コマ)がそろったら、読み戻して、上下を直して貼る */
function flush() { const w = CW * COLS, r = Math.ceil(S.i / COLS) - 1, im = S.q.createImageData(w, CH), d = im.data, b = S.buf; renderer.readRenderTargetPixels(rt, 0, 0, w, CH, b); for (let y = 0; y < CH; y++) d.set(b.subarray((CH - 1 - y) * w * 4, (CH - y) * w * 4), y * w * 4); for (let i = 3; i < d.length; i += 4) d[i] = 255; S.q.putImageData(im, 0, r * CH); }
function shut() {
  const card = S.card, n = S.i; S.card = ''; if (!card || n < 30) return; if (n % COLS) flush(); const c = document.createElement('canvas'); c.width = CW * COLS; c.height = CH * Math.ceil(n / COLS); c.getContext('2d').drawImage(S.cv, 0, 0); S.cv.width = 1; S.cv = null;
  const keep = async b => { if (!b) return; S.got[card] = { b, n }; DB.put(card, { n, type: b.type, data: await b.arrayBuffer() }); }; c.toBlob(b => { if (b && b.type === 'image/webp') return keep(b); c.toBlob(keep, 'image/jpeg', .74); }, 'image/webp', .70);
}
/* 暗い画面のうちに撮る。1つの画で1コマずつ進める。待たせないよう、任務の最後の画の後に置き、その間は '있었던 일' の字を出しておく */
const G = SHOTS.gun; SHOTS.snap = { sky: 1, hidden: 1, lead: G.lead, tail: 0, in() { G.set(WAR.reel); WAR.reel = null; Q.t = G.lead; open(Q.film); FOLEY.wind(.14, .6); TOUR.factNow?.(); }, pose: G.pose, step(dt) { if (Q.t >= SHOTS.snap.T()) return; Q.t += 1 / 16 - dt; G.step(); }, /* 마지막 임무는 뒤에 이름이 이어지니, '있었던 일'을 다 읽을 때까지 기다린다 */ done: () => Q.t >= SHOTS.snap.T() && ($('ffFact').hidden || TOUR.M[TOUR.S.id]?.line[TOUR.S.i]?.shots?.at(-1) === 'snap'), rate: dt => 1 / 16 / Math.max(dt, .001), fire: () => G.fire(), cam: dt => SHOTS.film.lens(Q.film.fov, G.lean(dt)), T: () => G.lead + Math.min(Q.film.T, MAX / 16), look: () => ({ film: 1 }), out() { G.out(); FOLEY.wind(0); } };

/* ---------- 名前 ---------- */
const NAMES = [['만든 사람', 'JAEYOUNG', 'CLAUDE'], ['나온 사람', '함원호', '함원섭', '심덕수', '양양의 어머니'], ['땅과 하늘', 'Copernicus DEM', 'Copernicus Sentinel-2', 'Natural Earth'], ['악기', 'Sonatina Symphonic Orchestra', 'Mattias Westlund', 'Peter Eastman'], ['엔진과 기총 소리', 'Fight2FlyPhoto', 'Craig Smith, USC', 'qubodup', 'ajhartman42295'], ['글씨', 'Nanum Pen Script', 'Nanum Brush Script', 'Nanum Myeongjo', 'Yomogi', 'Yuji Boku', 'Wanted Sans']], END_ = 'CHECK SIX';
/* 曲の何小節目から、何本目を映すか */
const AT = [1, 4, 7, 10, 13, 16], LEAD_ = .95, IN = 1.3, BAR = () => SCORE.ROLL.bar, startOf = k => IN + AT[k] * BAR() - LEAD_, OUT = () => IN + 21.4 * BAR(), STOP = () => IN + 25.4 * BAR();
/* 1本を開く。飛んで撮った物、しまってあった物、撮っておいた物の順に */
async function fetch_(k) { const [card, base, from, n] = FILMS[k]; if (S.tex[k]) return; S.tex[k] = { wait: 1 }; try { let q = S.got[card], f = 0; if (!q) { const v = await DB.get(card); if (v?.data) q = S.got[card] = { b: new Blob([v.data], { type: v.type }), n: v.n }; } if (!q) { q = { b: await fetchFile('war/' + PLATE.SRC[base]), n: n || BASE_N[base] }; f = from; } const t = await PLATE.lift(q.b, { mip: false, aniso: 1 }); if (S.off) return t.dispose(); S.tex[k] = { t, n: q.n, from: f }; } catch (e) { console.warn('roll', e.message); delete S.tex[k]; } }
const drop = k => { S.tex[k]?.t?.dispose(); delete S.tex[k]; };
let total = 0;
function names(t) {
  const x = W * .735, s = clamp(H / 390, .8, 1.5), gap = 46 * s, L0 = 25 * s, y0 = H + 30 * s; if (!total) total = NAMES.reduce((a, q) => a + q.length * L0 + gap, 0) + H * .5; const t0 = 1.2 * BAR(), t1 = 20.6 * BAR(), go = total + y0 - H * .5 + 12 * s, u = clamp((t - t0) / (t1 - t0), 0, 1); let y = y0 - go * u; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  const end = 1 - smooth((t - 24.0 * BAR()) / 2.4), put_ = (txt, yy, f, c) => { const a = end * smooth((yy - 26 * s) / (46 * s)) * smooth((H - 14 * s - yy) / (46 * s)); if (a <= 0) return; g.globalAlpha = a; g.font = f; g.fillStyle = c; g.fillText(txt, x, yy); }; for (const q of NAMES) { q.forEach((n, i) => { put_($k(n), y, i ? `500 ${17 * s}px ${KR}` : `500 ${12.5 * s}px ${KR}`, i ? '#f3efe6' : 'rgba(243,239,230,.56)'); y += i ? L0 : L0 * 1.06; }); y += gap; }
  y += H * .5; g.globalAlpha = end * smooth((H - 14 * s - y) / (46 * s)); g.font = `700 ${19 * s}px ${KR}`; g.fillStyle = '#f3efe6'; g.fillText(END_, x, Math.max(y, H * .5 + 6 * s)); g.globalAlpha = 1;
}
SHOTS.roll = { need: FILMS.map(q => q[0]), load: async () => { S.off = 0; await Promise.all([SCORE.loadRoll(), fetch_(0), fetch_(1)]); }, in() { Object.assign(S, { k: -1, off: 0, sang: 0 }); total = 0; FOLEY.hush(false); }, T: () => STOP(),
  step() { const t = Q.t; if (!S.sang && t > IN - .4) { S.sang = 1; SCORE.roll(IN - t); } let k = -1; for (let i = 0; i < AT.length; i++) if (t > startOf(i)) k = i; if (k !== S.k) { S.k = k; drop(k - 1); if (k >= 0) { fetch_(k); fetch_(Math.min(k + 1, AT.length - 1)); const q = S.tex[k]; if (q?.t) FOLEY.reel(LEAD_ + q.n / 16 + (k === AT.length - 1 ? OUT() - t - LEAD_ - q.n / 16 : .1), .20); } } },
  draw() {
    const t = Q.t, k = S.k, q = S.tex[k], n = Math.floor(t * 16), u = k < 0 ? 0 : t - startOf(k) - LEAD_, T = (q?.n || 1) / 16, last = k === AT.length - 1, any = q?.t || Object.values(S.tex).find(v => v.t)?.t; if (!any) { renderer.setRenderTarget(null); renderer.setClearColor(0, 1); renderer.clear(true, false, false); return; }
    const on = !q?.t ? 0 : last ? t > OUT() ? 0 : 1 : u > T + .42 ? 0 : 1, white = u < 0 ? 0 : u < .07 ? 1 : u > T ? soft_(0, .14, u - T) : 0, K = .78; PLATE.film(any, { n, cell: (q?.from || 0) + clamp(Math.floor(u * 16), 0, (q?.n || 1) - 1), on: on * smooth((u + LEAD_) / .10), white, slip: u > T ? .06 * Math.sin(n * 2.1) * soft_(0, .3, u - T) * (1 - soft_(.4, 1.2, u - T)) : 0, lead: u < 0 && k >= 0 ? PLATE.T[FILMS[k][0]] : null, k: K, x: .185 * W / H * 1.10 / K });
  }, mark() { names(Q.t - IN); }, out() { S.off = 1; for (const k in S.tex) drop(k); S.k = -1; } };
const soft_ = (a, b, x) => smooth((x - a) / (b - a));
/* 縮める手順を、暗いうちに1度動かしておく。初めの1枚を撮った時に止まらないように */
function ready() { if (rt) return; kit(); const t = renderer.getRenderTarget(); renderer.setRenderTarget(rt); renderer.render(box, cam_); renderer.setRenderTarget(t); }
return { S, FILMS, BASE_N, DB, open, grab, print, shut, ready, fetch: fetch_ };
})();
