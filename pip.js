'use strict';
/* ==================================================================
   戦いの途中で落とした相手を、右上の小さな窓で2秒ほど見せる。余力のあるパソコンの横長画面だけ
   景色を小さな画面にもう一度描き、煙と火を重ね、色を整えてから本画面の隅に写す。雲は描かない
   ================================================================== */
const PIP = (() => {
const LIFE = 2.3, P = { o: null, t: 0, k: 0 }; let A = null, B = null, cam2 = null, quad = null, copyM, lastM, clear_, was = '';
const able = () => level >= 2 && !phone && !touch && W > H * 1.2 && W >= 900 && !calm.matches && prefs.hud;
const rect = () => { const w = Math.round(clamp(W * .20, 230, 360)); return { w, h: Math.round(w * .58), x: W - w - 14, y: 64 }; };
/* 使う前に用意しておく。初めての時に止まらないように、1度だけ空で描く */
function ready() {
  if (!able()) return false; const r = rect(), k = Math.min(1.5, renderer.getPixelRatio()), w = Math.round(r.w * k), h = Math.round(r.h * k), key = w + 'x' + h; if (key === was) return true; was = key; A?.depthTexture.dispose(); A?.dispose(); B?.dispose();
  const o = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false }, d = new THREE.DepthTexture(w, h, THREE.UnsignedIntType); d.minFilter = d.magFilter = THREE.NearestFilter; A = new THREE.WebGLRenderTarget(w, h, { ...o, samples: 4, depthBuffer: true, depthTexture: d }); B = new THREE.WebGLRenderTarget(w, h, { ...o, depthBuffer: false });
  if (!quad) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); const m = fs => new THREE.ShaderMaterial({ vertexShader: QUAD_VS, fragmentShader: fs, uniforms: { uT: { value: null }, uExp: { value: 1 } }, depthTest: false, depthWrite: false, toneMapped: false }); copyM = m('uniform sampler2D uT; varying vec2 vU; void main(){ gl_FragColor=vec4(min(max(texture2D(uT,vU).rgb,0.),vec3(400.)),1.); }');
    lastM = m(`uniform sampler2D uT; uniform float uExp; varying vec2 vU; vec3 curve(vec3 x){ const float a=1.02,m=.235,l=.38,c=1.22; const float l0=((1.-m)*l)/a,S0=m+l0,S1=m+a*l0,C2=a/(1.-S1); vec3 w0=1.-smoothstep(vec3(0.),vec3(m),x),w2=step(vec3(m+l0),x),w1=1.-w0-w2; return pow(max(x,0.)/m,vec3(c))*m*w0+(m+a*(x-m))*w1+(1.-(1.-S1)*exp(-C2*(x-S0)))*w2; }
      void main(){ vec3 c=curve(texture2D(uT,vU).rgb*uExp); vec2 v=(vU-.5)*2.; c*=1.-dot(v,v)*.10; c=clamp(c,0.,1.); c=mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c)); gl_FragColor=vec4(c,1.); }`);
    quad = new THREE.Mesh(g, copyM); quad.frustumCulled = false; const s = new THREE.Scene(); s.add(quad); s.matrixWorldAutoUpdate = false; quad.box = s; cam2 = new THREE.PerspectiveCamera(40, 1, 1.2, 130000); cam2.layers.enable(CRAFT); clear_ = new THREE.DataTexture(new Float32Array([0, 0, 1, 6e4]), 1, 1, THREE.RGBAFormat, THREE.FloatType); clear_.needsUpdate = true;
  } return true;
}
const flat2 = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), pass = (m, to) => { quad.material = m; renderer.setRenderTarget(to); renderer.render(quad.box, flat2); };
function show(o) { if (!ready() || fight.run) return; P.o = o; P.t = 0; P.side = dot(vis(o).r || [1, 0, 0], [SUN.x, 0, SUN.z]) > 0 ? 1 : -1; P.a = Math.atan2(SUN.z, SUN.x) + .5 * P.side; }
function hide() { P.o = null; }
/* 本画面を描いた後に呼ぶ */
function draw(dt) {
  const o = P.o; if (!o) return; if (mode !== 'fight' || paused && !dirty || KC.on || o.sunk || fight.over || !fight.me.alive) { if (mode !== 'fight' || KC.on || fight.over || !fight.me.alive || P.t > .4) hide(); return; } P.t += dt; if (P.t > LIFE) return hide(); if (!ready()) return hide();
  const r = rect(), Q = vis(o).pos, S = o.p.len * .62 + o.p.b * .38, R = S * 2.6 + 6, a = P.a + P.t * .22, p = add(Q, [Math.cos(a) * R, R * .20, Math.sin(a) * R]), y = groundAt(p[0], p[2]) + 4; if (p[1] < y) p[1] = y; const f = norm(sub(Q, p)), x = norm(cross(f, UP)), u = cross(x, f);
  cam2.position.fromArray(p); orient(cam2, x, u, mul(f, -1)); cam2.aspect = r.w / r.h; cam2.fov = 2 * Math.atan(S / (2 * len(sub(Q, p)) * .52)) / DEG; cam2.updateProjectionMatrix(); cam2.updateMatrixWorld();
  const D = fx.deep, keep = [D.uDepth.value, D.uCloud.value, D.uInv.value.x, D.uInv.value.y, fx.px.value], sh = renderer.shadowMap.autoUpdate, group = fxScene.children.filter(q => q !== fx.puffs && q !== fx.streaks && q.visible), pr = renderer.getPixelRatio();
  renderer.shadowMap.autoUpdate = false; renderer.setRenderTarget(A); renderer.autoClear = true; renderer.render(scene, cam2); renderer.autoClear = false; copyM.uniforms.uT.value = A.texture; pass(copyM, B); D.uDepth.value = A.depthTexture; D.uCloud.value = clear_; D.uInv.value.set(1 / A.width, 1 / A.height); fx.px.value = Math.tan(cam2.fov * PI / 360) * 1.1 / r.h; for (const q of group) q.visible = false; renderer.setRenderTarget(B); renderer.render(fxScene, cam2);
  for (const q of group) q.visible = true; [D.uDepth.value, D.uCloud.value, D.uInv.value.x, D.uInv.value.y, fx.px.value] = keep; renderer.shadowMap.autoUpdate = sh; const e = P.k = smooth(P.t / .18) * smooth((LIFE - P.t) / .22), h = Math.max(1, r.h * e); lastM.uniforms.uT.value = B.texture; lastM.uniforms.uExp.value = EXPO[prefs.hour]; renderer.setRenderTarget(null); renderer.setViewport(r.x, H - r.y - r.h / 2 - h / 2, r.w, h); pass(lastM, null); renderer.setViewport(0, 0, W, H); renderer.autoClear = true;
}
/* 窓の枠と名前。計器の画面に描く */
function frame() { const o = P.o; if (!o || P.k <= .02) return; const r = rect(), h = r.h * P.k, y = r.y + r.h / 2 - h / 2; g.globalAlpha = P.k; g.strokeStyle = 'rgba(4,16,52,.75)'; g.lineWidth = 4; g.strokeRect(r.x, y, r.w, h); g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 1.4; g.strokeRect(r.x, y, r.w, h); text($t('pip_1', whoIs(fight, o)), r.x + 10, y + h - 15, 14, { a: 'left', f: KR, h: .7 }); g.globalAlpha = 1; }
return { P, able, ready, show, hide, draw, frame };
})();
