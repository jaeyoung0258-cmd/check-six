'use strict';
/* ==================================================================
   정비 쪽지。장 사이 の頁で1枚選ぶと、次の장で1つだけ、する事が替わる
     SLIP.offer(長, 日誌)   その日に並ぶ쪽지。덕수が無事に帰っていれば3枚、撃たれていれば2枚。頁を開き直しても同じ
     SLIP.start(w)         飛び始め。機体に載せる       SLIP.dress(w)  釦と鏡を出す(12초 전へ戻った時も)
     SLIP.step(w, C, me, dt)  SLIP.keys(w, C, k)        毎コマ        SLIP.draw()  鏡を写す
   w.slip が選んだ物。C.free は、後ろの相手が離れてくれる時刻まで(長の側が見る)
     mirror 鏡  tank 増槽を1度落とせる  wire 5秒だけ全開  light 弾が半分で、よく曲がる  red 敵が自分を先に狙う  tracer 外れても驚いて離れる  rocket 空へ2発  bread 何も起きない
   ================================================================== */
const SLIP = (() => {
const SET = { 2: ['tank', 'wire', 'light', 'red', 'mirror', 'bread'], 3: ['mirror', 'wire', 'light', 'rocket', 'tracer', 'tank', 'bread'], 5: ['mirror', 'wire', 'light', 'tank', 'bread'], 6: ['mirror', 'wire', 'light', 'tracer', 'rocket', 'tank', 'bread'], 7: ['mirror', 'tank', 'bread'], 14: ['mirror', 'tank', 'bread'] };
const html = document.documentElement, S = { on: '', left: 0, used: 0, k: 0 };
/* 並べる順は毎日ちがうが、同じ日の頁では同じ */
function offer(to, B) {
  const L = SET[to]; if (!L) return []; if (B.offer?.to === to && B.offer.L.every(k => L.includes(k))) return B.offer.L; const O = DIARY.ORDER, was = B.pages[O[O.indexOf(to) - 1]], n = Math.min(L.length, was?.alone ? 2 : 3), P = L.slice(0, -1).sort(() => Math.random() - .5).slice(0, n - 1); P.push(Math.random() < .5 ? 'bread' : L.filter(k => !P.includes(k) && k !== 'bread')[0] || 'bread'); const R = [...new Set(P)].sort(() => Math.random() - .5); B.offer = { to, L: R }; return R;
}
const TANK = { ...ORDS.gp500, id: 'tank', name: '', m: 180, dmg: 130, R: 17, S: .06, len: 2.6, dia: .52, sig: .003, span: .3 }; ORDS.tank = TANK; SHAPE.tank = { body: [[0, 0, 'skin'], [.04, .38, 'skin'], [.15, .8, 'skin'], [.32, 1, 'skin'], [.62, 1, 'skin'], [.82, .74, 'skin'], [.95, .34, 'skin'], [1, 0, 'skin']], fins: [] };
const surf = w => !!(w.wards.length && w.wards[0].p.surf);
function start(w) {
  const no = w.chap?.no, id = w.slip = w.slip && (!SET[no] || SET[no].includes(w.slip)) ? w.slip : '', me = w.me; if (!id) return; if (id === 'light') { me.p = { ...me.p, m: me.p.m * .88, tol: me.p.tol + .7 }; for (const G of me.guns) G.ammo = Math.ceil(G.ammo / 2); me.ammo = me.guns.reduce((s, G) => s + G.ammo, 0); } if (id === 'tank' && surf(w) && me.ord) me.ord.L.push({ K: TANK, n: 1, all: 1, at: [[.7, 2.3]] }); w.chap.gift = id === 'tank' || id === 'rocket' || id === 'wire' ? 1 : 0;
}
/* 釦。落とす物と空へのロケットは、ロケットの釦を借りる。針金は、自分の釦 */
let wire = null; function button() { if (wire) return; wire = document.createElement('button'); wire.id = 'wire'; wire.type = 'button'; wire.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5v14M5 12h8M13 7l6 5-6 5z"/></svg>'; $('pad').append(wire); wire.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); S.want = 1; }); }
addEventListener('keydown', e => { if (!e.repeat && /^Shift/.test(e.code) && mode === 'fight' && !paused) S.want = 1; });
function dress(w) { const id = w.slip || '', C = w.chap, air = !surf(w); S.on = id; S.want = 0; button(); html.classList.toggle('wir', id === 'wire' && !!C.gift); if (air) { html.classList.toggle('rkt', (id === 'tank' || id === 'rocket') && !!C.gift); html.classList.toggle('bmb', id === 'tank' && !!C.gift); if ($('mslN')) $('mslN').textContent = ''; }
  if (!touch && C.gift && (air || id === 'wire') && C.T < 3) LEAF.later(3600, () => { if (SCENE.S.on && C.gift) { SCENE.help(id === 'wire' ? 'tap' : 'rocket'); LEAF.later(3200, () => { if (/tap|rocket/.test(SCENE.S.aid || '')) SCENE.help(''); }, true); } }, true); }
function drop(w, K, n, side) {
  const o = w.me, y = o.u, r = cross(o.nose, y), e = K.sig, q = K.bomb ? o.f : norm(add(o.nose, add(mul(r, gauss(w.rnd) * e), mul(y, gauss(w.rnd) * e)))), m = { id: ++w.serial, K, by: o, tgt: w.foe, pos: add(o.pos, add(mul(o.nose, .6), add(mul(y, -1.0), mul(r, 2.6 * side)))), v: K.bomb ? add(mul(o.f, o.V * .94), mul(y, -5)) : mul(q, o.V + 4), t: 0, a: [0, 0, 0], live: true, now: w.now, track: [], best: 1e9 }; w.ords.push(m); w.tape.ords.push(m); w.fx.push({ k: 'loose', of: o, m, last: !n }); return m;
}
function keys(w, C, k) {
  if (!w.slip || !C.gift) return k; const me = w.me; if (w.slip === 'wire') { const pad = GEAR.kind === 'pad' && GEAR.S.pad?.buttons[10]?.pressed; if (S.want || pad) { S.want = 0; C.gift = 0; C.wire = 5; C.free = w.t + 5; html.classList.remove('wir'); view.shake = Math.max(view.shake, .5); SCENE.buzz([30, 20, 60]); if (typeof snd === 'function') try { snd('boom3', { v: .35, rate: 1.8 }); } catch {} } return k; }
  if (surf(w)) return k; if (k.msl) { k.msl = false; if (w.slip === 'tank') { C.gift = 0; C.free = w.t + 4; drop(w, TANK, 0, 1); D_(w)?.tank?.(w, C); } else { C.gift = 0; const K = { ...ORDS.hvar, sig: .016 }; C.shot_ = [drop(w, K, 1, -1), drop(w, K, 0, 1)].map(m => m.id); } SCENE.buzz(20); html.classList.remove('rkt', 'bmb'); } return k;
}
const D_ = w => w.play.leaf;
function step(w, C, me, dt) {
  const id = w.slip; if (!id) return; if (C.wire > 0) { C.wire -= dt; me.V += (me.V < me.p.vne / 3.6 * .94 ? 17 : 0) * dt; me.thr = 1; }
  /* 空へ撃ったロケットが、そばを通った */
  if (C.shot_) for (const m of w.ords) if (C.shot_.includes(m.id)) for (const o of w.them) if (o.alive && !o.sunk && len(sub(m.pos, o.pos)) < 13) { C.shot_ = null; me.hits += 4; C.free = w.t + 3; w.fx.push({ k: 'hit', pos: o.pos, on: o, by: me, he: 1, zone: 'body', at: [0, 0, 0] }); if (!(o.safe > w.t)) o.hp -= 45; m.t = 99; return; }
  /* 曳光弾が鼻先を通ると、驚いて離れる */
  if (id === 'tracer' && me.firing) for (const o of w.them) if (o.alive && !o.sunk && far_(o, me) < 750 && between(me.nose, norm(sub(o.pos, me.pos))) < .075) { C.scare = (C.scare || 0) + dt; if (C.scare > .3) { C.scare = -2.5; C.scared = 1; if (o.ft !== undefined && !o.rail) o.ft = Math.max(o.ft, 4.3); } }
}
const far_ = (a, b) => len(sub(a.pos, b.pos));
/* 積んでいる物の重さ。落とす前の油槽は 14%、撃ち切った弾は -5%。sim.js が重さに掛ける */
function heft(w, C, me) { C.full = Math.max(C.full || 1, me.ammo || 0); const on = w.slip === 'tank' && (surf(w) ? !!me.ord?.L.some(q => q.K.id === 'tank' && q.n > 0) : !!C.gift); me.heft = (on ? 1.14 : 1) - .05 * (1 - (me.ammo || 0) / C.full); }

/* ---------- 鏡 ----------
   風防の上に付けた鏡。機体だけを後ろ向きの眼で描き、空と海は地平線の傾きから塗る。だから重くない */
let A = null, cam_ = null, quad = null, box_ = null; const flat_ = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const rect = () => { const w = Math.round(clamp(W * .27, 190, 330)); return { w, h: Math.round(w * .30), x: Math.round((W - w) / 2), y: fight?.raw ? 26 : 10 }; };
function ready() {
  if (quad) return; A = new THREE.WebGLRenderTarget(384, 116, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false, type: THREE.HalfFloatType, samples: 2 }); cam_ = new THREE.PerspectiveCamera(17, 384 / 116, 1.5, 9000); cam_.layers.set(CRAFT);
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  quad = new THREE.Mesh(geo, new THREE.ShaderMaterial({ vertexShader: 'varying vec2 vU; void main(){ vU=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: `uniform sampler2D uT; uniform vec3 uSky,uLow,uSea; uniform vec4 uH; uniform float uExp; varying vec2 vU;
    vec3 tone(vec3 x){ x*=uExp; x=(x*(2.51*x+.03))/(x*(2.43*x+.59)+.14); return pow(clamp(x,0.,1.),vec3(1./2.2)); }
    void main(){ vec2 u=vec2(1.-vU.x,vU.y); vec4 c=texture2D(uT,u); vec2 p=(u-.5)*2.; float h=p.y*uH.x+p.x*uH.y+uH.z; vec3 bg=h>0.?mix(uLow,uSky,smoothstep(0.,.55,h)):mix(uLow*.92,uSea,smoothstep(0.,-.09,h)); vec3 s=mix(bg,tone(c.rgb/max(c.a,.01)),clamp(c.a,0.,1.)); vec2 e=abs(vU-.5)*2.; float d=max(e.x-.955,(e.y-.86)*.30); float r=length(max(vec2(e.x-.93,(e.y-.78)*.30),0.)); float rim=smoothstep(.052,.040,r); float glass=smoothstep(.030,.022,r); s*=1.-.16*dot(p,p)*.5; s+=.05*smoothstep(.2,.0,abs(p.x*.5-p.y*.4-.35)); vec3 o=mix(vec3(.10,.105,.10)+.10*smoothstep(.0,1.,vU.y),s,glass); gl_FragColor=vec4(o,rim+0.*d); }`,
    uniforms: { uT: { value: A.texture }, uSky: { value: new THREE.Color() }, uLow: { value: new THREE.Color() }, uSea: { value: new THREE.Color() }, uH: { value: new THREE.Vector4() }, uExp: { value: 1 } }, transparent: true, depthTest: false, depthWrite: false, toneMapped: false })); quad.frustumCulled = false; box_ = new THREE.Scene(); box_.add(quad); box_.matrixWorldAutoUpdate = false;
}
const TINT = { noon: ['#5d8fc4', '#c9dbe6', '#2f5f7c'], late: ['#6f93bd', '#e6d5b4', '#40617a'], sunset: ['#6d7fa5', '#f0b887', '#4a5a72'], dusk: ['#4b5a82', '#c79a93', '#38455e'], dawn: ['#8aa2bd', '#e6dccd', '#5b7486'], night: ['#10182c', '#1b2740', '#0a1120'] };
function draw() {
  const w = fight; if (S.on !== 'mirror' || mode !== 'fight' || !w?.me?.alive || !SCENE.S.on || SCENE.S.film || w.chap?.over || LEAF.S.on || html.classList.contains('gaze')) return; const me = w.me, v = vis(me); if (!v?.pos) return; ready(); const r = rect(), f = v.n || me.nose, u = v.u || me.u, back = norm(add(mul(f, -1), mul(u, .045))), x = norm(cross(back, u)), up = cross(x, back), p = add(v.pos, add(mul(f, .9), mul(u, 1.55)));
  cam_.position.fromArray(p); orient(cam_, x, up, mul(back, -1)); cam_.aspect = A.width / A.height; cam_.fov = 12; cam_.updateProjectionMatrix(); cam_.updateMatrixWorld();
  const bg = scene.background, sh = renderer.shadowMap.autoUpdate, pr = renderer.getClearAlpha(), cc = renderer.getClearColor(new THREE.Color()); scene.background = null; renderer.shadowMap.autoUpdate = false; renderer.setRenderTarget(A); renderer.setClearColor(0, 0); renderer.autoClear = true; renderer.render(scene, cam_); renderer.setClearColor(cc, pr); scene.background = bg; renderer.shadowMap.autoUpdate = sh;
  const T = TINT[prefs.hour] || TINT.noon, U = quad.material.uniforms, th = Math.tan(cam_.fov * PI / 360), deck = typeof WX === 'object' && WX.S.now?.cover > .6, over = deck && me.pos[1] > (WX.S.now.top || 9e9) - 60, sky = deck && !over; U.uSky.value.set(sky ? '#aab4ba' : T[0]).convertLinearToSRGB(); U.uLow.value.set(sky ? '#c3cacb' : T[1]).convertLinearToSRGB(); U.uSea.value.set(sky ? '#5c6d76' : over ? { sunset: '#b0929c', dusk: '#8b7f95' }[prefs.hour] || '#c3ced6' : T[2]).convertLinearToSRGB(); U.uH.value.set(up[1] * th, x[1] * th * cam_.aspect, back[1], 0); U.uExp.value = (typeof EXPO === 'object' ? EXPO[prefs.hour] : 1) || 1;
  renderer.setRenderTarget(null); renderer.autoClear = false; renderer.setViewport(r.x, H - r.y - r.h, r.w, r.h); renderer.render(box_, flat_); renderer.setViewport(0, 0, W, H); renderer.autoClear = true;
}
{ const s = document.createElement('style'); s.textContent = '.tale.wir #pad>#wire{display:grid!important;place-items:center;--x:86;--y:196;--d:70;background:rgba(10,22,44,.26);box-shadow:inset 0 0 0 2px rgba(255,255,255,.78);border:0}.tale #wire svg{width:34px;height:34px;fill:#fff;stroke:#fff;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round}.tale:not(.wir) #wire{display:none!important}.tale.wir #rad{max-width:60%}'; document.head.append(s); }
return { S, SET, offer, start, dress, keys, step, draw, heft, get ready() { return !!quad; } };
})();
