'use strict';
/* ==================================================================
   끝。1955년 10월、양양 の家の 마당。この編で初めて、カメラが地面に立つ。어머니 がいつも立っていた所から、西の空を見上げる。人は出ない
   마당 と 감나무 は前もって焼いた2枚(war/pl_yard55*。作り方は tools/plate/blend/autumn.py)。감나무 は別の板で、枝先だけが風で動く
   빨래 と 줄 は本当の布として解く。山と空は realm.js の土地がそのまま後ろに見える
     GAM.ready()  取り寄せる   enter({ go })  始める   step(dt)  cam()  mark()  over()  leave()
   座標は yang.js と同じ、家のそばの (x 左, y 上, z 前)
   ================================================================== */
const GAM = (() => {
const LEVEL = 3.2, C = [4.8, LEVEL + 1.45, 1.2], YAW = -.06, PIT = .150, FOV = 40, ASP = 2400 / 1130, GAIN = { base: 1.3, tree: 1.8 }, REALM_ = 'autumn55', TREE = [-1.0, 9.7];
/* 頭の上を越える時刻、終わる時刻、速さ。音(war/fly.mp3)はこの時刻に合わせて作ってある */
const PASS = 13.4, OVER = 25.6, V = 118;
const S = { on: false, t: 0, press: 0, out: 0, rk: 0, go: null }, V_ = v => ({ value: v }), wind_ = [-.60, .05, -.80];
let group = null, plates = {}, cloths = [], line = null, leaves = null, tex = null, going = null, ships = [], rest_ = [];
const { world: world_, turn: turn_ } = YANG;

/* ---------- 風 ---------- */
/* 5つの波を重ねた、ゆっくりした강약。機体が越えると、上から強い風が来る */
const breath = (t, x) => { const u = t - x * .16; return .52 + .30 * Math.sin(u * .61 + .4) + .20 * Math.sin(u * 1.43 + 1.9) + .13 * Math.sin(u * 2.9 + x) + .07 * Math.sin(u * 6.1 + 2.3 * x); };
const gust = t => { const u = t - PASS - .42; return u < 0 ? 0 : smooth(u / .22) * (Math.exp(-u * .95) + .30 * Math.exp(-u * .34)); };
const blow = (t, x) => Math.max(0, breath(t, x)) * 1.02 + gust(t) * (5.4 + 1.6 * Math.sin(t * 11 + x * 3) + 1.1 * Math.sin(t * 17.3 + x * 5));

/* ---------- 焼いた板 ---------- */
function board(kind) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); const tree = kind === 'tree';
  const U = { ...airU, uC: V_(null), uD: V_(null), uTan: V_(new THREE.Vector2()), uInv: V_(new THREE.Matrix4()), uRot: V_(new THREE.Matrix3()), uPl: V_(new THREE.Matrix3()), uFwd: V_(new THREE.Vector3()), uPj: V_(new THREE.Vector2()), uM: V_(GAIN[kind]), uT: V_(0), uB: V_(0), uG: V_(0) }, two = [0, 1].map(edge => {      /* 半分より薄い縁は、色だけを重ねる。奥行きを書くと、そこだけ空の扱いになって、雲の白が点々と出る */
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: !edge, depthTest: true, depthFunc: tree ? THREE.LessEqualDepth : THREE.AlwaysDepth, uniforms: U, vertexShader: 'varying vec2 vN; void main(){ vN=position.xy; gl_Position=vec4(position.xy,.5,1.); }',
    fragmentShader: `uniform sampler2D uC,uD; uniform vec2 uTan,uPj; uniform mat4 uInv; uniform mat3 uRot,uPl; uniform vec3 uFwd; uniform float uM,uT,uB,uG; varying vec2 vN; ${SKY_GLSL}
      void main(){ vec4 q=uInv*vec4(vN,1.,1.); vec3 d=normalize(uRot*(q.xyz/q.w)),p=uPl*d; if(p.z<=0.) discard; vec2 u=p.xy/p.z/uTan*vec2(.5,-.5)+.5; if(u.x<0.||u.y<0.||u.x>1.||u.y>1.) discard;
        ${tree ? `float w=texture2D(uD,u).g; w*=w; float a=uT*1.7+u.x*7.-u.y*5.,b=uT*2.9+u.x*17.+u.y*11.; vec2 o=vec2(sin(a)+.45*sin(b)+.25*sin(uT*5.3+u.y*31.),.55*sin(a*.83+1.)+.35*sin(b*1.1+2.))*(.0011*uB)+vec2(-.0052,.0030)*uG*(1.+.35*sin(uT*15.+u.x*23.)+.25*sin(uT*21.+u.y*37.)); u+=o*w;` : ''}
        vec3 D=texture2D(uD,u).rgb; if(${edge ? 'D.b<.012||D.b>.5' : 'D.b<=.5'}) discard; float z=${tree ? '2.*pow(80.,D.r)' : 'D.r<.992?2.*pow(80.,D.r):2.*pow(2000.,D.g)'}; vec3 W=cameraPosition+d*(z/p.z),c=pow(texture2D(uC,u).rgb,vec3(2.2))*uM;
        vec3 es=uSunE*max(uSun.y,.02),fr=es/(es+uSkyE); float warm=smoothstep(2.0,1.05,c.b/max(c.r,.004)*(uSunE.b/uSunE.r)*2.2); c*=1.-fr*(1.-overShade(W))*warm;
        vec3 T,H; airTo(W,T,H); gl_FragColor=vec4(c*T+H,D.b); gl_FragDepth=(uPj.x+uPj.y/dot(W-cameraPosition,uFwd))*.5+.5; }` });
    const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = (tree ? -2 : -5) + edge * .1; o.onBeforeRender = (r, s, c) => { const P = c.projectionMatrix.elements, e = c.matrixWorld.elements; U.uInv.value.copy(c.projectionMatrixInverse); U.uRot.value.setFromMatrix4(c.matrixWorld); U.uFwd.value.set(-e[8], -e[9], -e[10]); U.uPj.value.set(-P[10], P[14]); }; return o; }); two[0].add(two[1]); return two[0];
}
function fit(o, c, d) { const U = o.material.uniforms, ty = Math.tan(FOV * PI / 360), k = Math.cos(PIT), f = turn_(Math.sin(YAW) * k, Math.sin(PIT), Math.cos(YAW) * k), r = norm(cross(f, UP)), u = cross(r, f); U.uC.value = c; U.uD.value = d; U.uTan.value.set(ty * ASP, ty); U.uPl.value.set(...r, ...u, ...f); }

/* ---------- 줄 と 빨래 ---------- */
const POST = [[7.35, LEVEL + 2.42, 2.15], [3.55, LEVEL + 2.86, 5.75], [-.86, LEVEL + 2.30, 9.62]], SPAN = [0, 1].map(k => len(sub(POST[k + 1], POST[k])));
/* 줄 の上の点。布の重みで少し垂れ、風で揺れる */
function rope(k, s, t) { const a = POST[k], b = POST[k + 1], h = 4 * s * (1 - s), g = gust(t); return [lerp(a[0], b[0], s) + h * (.012 * Math.sin(t * 2.1 + k) - .07 * g * (1 + .4 * Math.sin(t * 13))), lerp(a[1], b[1], s) - h * (k ? .15 : .20) + h * (.008 * Math.sin(t * 2.7 + 1) + .035 * g * Math.sin(t * 9)), lerp(a[2], b[2], s) + h * (.010 * Math.sin(t * 1.8 + 2) - .08 * g * (1 + .4 * Math.sin(t * 11 + 1)))]; }
/* 布の重なり(R)と形(A)。이불홑청、수건、저고리、버선 */
function shapes() {
  const mk = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const q = c.getContext('2d'); f(q, w, h); const t = new THREE.CanvasTexture(c); t.flipY = false; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4; return t; }, lay = n => `rgb(${Math.round(n * 50)},0,0)`;
  const sheet = (hem, fold) => mk(512, 512, (q, w, h) => { q.fillStyle = lay(1); q.fillRect(0, 0, w, h); q.fillStyle = lay(2); q.fillRect(0, 0, w, h * fold); for (const [x, y, a, b] of [[0, 0, hem, h], [w - hem, 0, hem, h], [0, h - hem * 1.4, w, hem * 1.4]]) { q.fillStyle = lay(2.6); q.fillRect(x, y, a, b); } q.fillStyle = lay(2.9); q.fillRect(0, h * fold - 4, w, 5); });
  const jacket = mk(768, 512, (q, w, h) => {      // 등 쪽에서 본 저고리。소매 를 줄 에 나란히 펴서 걸었다
    const X = v => w / 2 + v * w / 1.34, Y = v => v * h / .96, path = L => { q.beginPath(); L(); q.closePath(); }, body = () => { q.moveTo(X(-.235), Y(.0)); q.lineTo(X(.235), Y(.0)); q.lineTo(X(.250), Y(.36)); q.quadraticCurveTo(X(.0), Y(.435), X(-.250), Y(.36)); }, sleeve = s => { q.moveTo(X(s * .18), Y(.0)); q.lineTo(X(s * .655), Y(.012)); q.lineTo(X(s * .660), Y(.165)); q.quadraticCurveTo(X(s * .47), Y(.285), X(s * .235), Y(.245)); q.lineTo(X(s * .18), Y(.24)); };
    q.fillStyle = lay(1.9); path(body); q.fill(); for (const s of [-1, 1]) { path(() => sleeve(s)); q.fill(); } q.strokeStyle = lay(3.2); q.lineWidth = 5; for (const s of [-1, 1]) { q.beginPath(); q.moveTo(X(s * .20), 0); q.quadraticCurveTo(X(s * .235), Y(.13), X(s * .225), Y(.25)); q.stroke(); q.beginPath(); q.moveTo(X(s * .640), Y(.012)); q.lineTo(X(s * .644), Y(.170)); q.stroke(); } q.beginPath(); q.moveTo(X(0), Y(.04)); q.lineTo(X(.004), Y(.40)); q.stroke(); q.beginPath(); q.moveTo(X(-.248), Y(.352)); q.quadraticCurveTo(X(0), Y(.424), X(.248), Y(.352)); q.stroke();
    q.fillStyle = lay(3.6); path(() => { q.moveTo(X(-.085), 0); q.quadraticCurveTo(X(0), Y(.060), X(.085), 0); q.lineTo(X(.060), 0); q.quadraticCurveTo(X(0), Y(.030), X(-.060), 0); }); q.fill(); q.fillStyle = lay(1.4); for (const [x, l, k] of [[.055, .90, .035], [.105, .78, -.02]]) path(() => { q.moveTo(X(x), Y(.30)); q.lineTo(X(x + .034), Y(.30)); q.quadraticCurveTo(X(x + .034 + k), Y(.62), X(x + .044), Y(l)); q.lineTo(X(x + .006), Y(l + .015)); q.quadraticCurveTo(X(x + k), Y(.62), X(x), Y(.30)); }), q.fill(); });
  const socks = mk(512, 256, (q, w, h) => { q.fillStyle = lay(2.2); for (const [x, s] of [[.14, 1], [.60, 1]]) { const X = v => (x + v) * w, Y = v => v * h; q.beginPath(); q.moveTo(X(.02), 0); q.lineTo(X(.17), 0); q.lineTo(X(.175), Y(.52)); q.quadraticCurveTo(X(.20), Y(.66), X(.30), Y(.74)); q.quadraticCurveTo(X(.345), Y(.76), X(.325), Y(.86)); q.quadraticCurveTo(X(.20), Y(1.0), X(.06), Y(.94)); q.quadraticCurveTo(X(-.02), Y(.86), X(.015), Y(.55)); q.closePath(); q.fill(); void s; } });
  return { sheet: sheet(7, .20), towel: sheet(12, .44), jacket, socks };
}
/* k 줄 の区間  a b 掛けた所  h 丈  w 줄 の幅に対する布の幅(余りは縦の襞になる)  f 襞の数 */
const WASH = [{ k: 0, a: .02, b: .405, h: 1.80, w: 1.075, f: 5.5, nu: 33, nv: 19, t: 'sheet', seed: 1 }, { k: 1, a: .085, b: .175, h: .98, w: 1.05, f: 1.5, nu: 9, nv: 13, t: 'towel', seed: 4 }, { k: 1, a: .235, b: .462, h: .96, w: 1.03, f: 2.5, nu: 21, nv: 14, t: 'jacket', seed: 7 }, { k: 1, a: .565, b: .655, h: .30, w: 1.02, f: 1, nu: 9, nv: 6, t: 'socks', seed: 9 }];
/* 줄 の上での、襞のふくらみ(m)。줄 と布の面に直角 */
const DIR = [0, 1].map(k => { const a = POST[k], b = POST[k + 1], l = Math.hypot(b[0] - a[0], b[2] - a[2]); return [(b[2] - a[2]) / l, -(b[0] - a[0]) / l]; }), tuck = (c, i) => { const u = i / (c.nu - 1); return Math.sin(u * c.f * 2 * PI + c.seed) * .55 + Math.sin(u * c.f * 3.7 * PI + c.seed * 2.1) * .45; };
const peg = (c, i, t) => { const s = c.a + (c.b - c.a) * i / (c.nu - 1), p = rope(c.k, s, t), q = tuck(c, i) * .016; return world_(p[0] + DIR[c.k][0] * q, p[1] - .004 - .006 * Math.abs(q) / .016, p[2] + DIR[c.k][1] * q); };
function cloth(o) {
  const nu = few && o.nu > 12 ? Math.ceil(o.nu * .62) | 1 : o.nu, nv = few && o.nv > 12 ? Math.ceil(o.nv * .62) : o.nv, n = nu * nv, W_ = SPAN[o.k] * (o.b - o.a) * o.w, du = W_ / (nu - 1), dv = o.h / (nv - 1), p = new Float32Array(n * 3), q = new Float32Array(n * 3), N = new Float32Array(n * 3), uv = new Float32Array(n * 2), I = [], K = [];
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const m = j * nu + i; uv[m * 2] = i / (nu - 1); uv[m * 2 + 1] = j / (nv - 1); if (i < nu - 1) K.push(m, m + 1, du, 1); if (j < nv - 1) K.push(m, m + nu, dv, 1); if (i < nu - 1 && j < nv - 1) { const d = Math.hypot(du, dv); K.push(m, m + nu + 1, d, .35, m + 1, m + nu, d, .35); I.push(m, m + nu, m + 1, m + 1, m + nu, m + nu + 1); } if (i < nu - 2) K.push(m, m + 2, du * 2, .06); if (j < nv - 2) K.push(m, m + nu * 2, dv * 2, .06); }
  const g = new THREE.BufferGeometry(), A = new THREE.BufferAttribute(p, 3), B = new THREE.BufferAttribute(N, 3); A.setUsage(THREE.DynamicDrawUsage); B.setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', A); g.setAttribute('normal', B); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(I);
  const m = new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, uniforms: { ...airU, uK: V_(tex[o.t]), uS: V_(new THREE.Vector2(W_, o.h)), uSeed: V_(o.seed) }, vertexShader: 'varying vec3 vN,vW; varying vec2 vU; void main(){ vU=uv; vN=normal; vW=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform sampler2D uK; uniform vec2 uS; uniform float uSeed; varying vec3 vN,vW; varying vec2 vU; ${SKY_GLSL}
      float h2(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7))+uSeed)*43758.5453); } float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
      void main(){ vec4 k=texture2D(uK,vU); if(k.a<.5) discard; vec2 m=vU*uS; float lay=max(1.,k.r*5.1/max(k.a,.5)); vec3 v=normalize(cameraPosition-vW),n=normalize(vN),dx=dFdx(vW),dy=dFdy(vW); if(dot(n,v)<0.) n=-n;
        /* 접혔던 자국과 잔주름 */
        vec2 e=vec2(.004,0.); float a=vn(m*vec2(9.,3.5))*.55+vn(m*vec2(31.,13.))*.25,ax=vn((m+e.xy)*vec2(9.,3.5))*.55+vn((m+e.xy)*vec2(31.,13.))*.25,ay=vn((m+e.yx)*vec2(9.,3.5))*.55+vn((m+e.yx)*vec2(31.,13.))*.25; vec2 gr=vec2(ax-a,ay-a)/e.x*.0135; vec2 cr=abs(fract(vU*vec2(4.,3.)+.5)-.5)/vec2(4.,3.)*uS; float fold=(exp(-cr.x*cr.x/1.6e-5)*vn(vec2(m.y*3.,7.))+exp(-cr.y*cr.y/1.6e-5)*vn(vec2(m.x*3.,19.)))*uS.y*.55; vec3 tu=normalize(cross(vec3(0.,1.,0.),n)),tv=cross(n,tu); n=normalize(n-tu*gr.x-tv*gr.y);
        float dl=dot(n,uSun),fr=max(dl,0.),bk=pow(max(-dl,0.),2.1)*1.16,g=max(dot(-v,uSun),0.),tau=.200*exp(-.62*(lay-1.))*(1.-.13*min(fold,1.)); vec3 alb=vec3(.80,.782,.742),grd=vec3(.36,.265,.17)*(uSunE*uSun.y+uSkyE);
        vec3 amb=uSkyE*(.58+.26*n.y)+grd*(.30-.20*n.y); vec3 warm=mix(vec3(1.),vec3(1.,.93,.80),clamp(lay-1.,0.,1.5)*.55); vec3 c=alb*.3183*(uSunE*(fr*.74+bk*tau*(1.+1.5*pow(g,4.))*warm)+amb*(.92+tau*.5))+uSunE*alb*bk*tau*(.07*pow(g,24.)+.55*pow(g,260.))*warm;
        vec3 T,H; airTo(vW,T,H); gl_FragColor=vec4(c*T+H,1.); }` });
  const o3 = new THREE.Mesh(g, m); o3.frustumCulled = false; o3.renderOrder = -4; return { ...o, nu, nv, n, du, dv, p, q, N, K: new Float32Array(K), A, B, mesh: o3 };
}
/* 布を進める。上の縁は 줄 に留めてある */
const G_ = -9.8;
function hang(c, t) { for (let j = 0; j < c.nv; j++) for (let i = 0; i < c.nu; i++) { const m = (j * c.nu + i) * 3, w = peg(c, i, t), r = tuck(c, i) * .075 * Math.min(1, j / 3), D = turn_(DIR[c.k][0], 0, DIR[c.k][1]); c.p[m] = c.q[m] = w[0] + D[0] * r; c.p[m + 1] = c.q[m + 1] = w[1] - j * c.dv; c.p[m + 2] = c.q[m + 2] = w[2] + D[2] * r; } }
function sway(c, t, dt) {
  const { p, q, nu, nv, n, K } = c, W = turn_(wind_[0], wind_[1], wind_[2]), d2 = dt * dt, damp = .9935;
  for (let j = 1; j < nv; j++) for (let i = 0; i < nu; i++) {
    const m = (j * nu + i) * 3, N = c.N, x = p[m], y = p[m + 1], z = p[m + 2], vx = (x - q[m]) / dt, vy = (y - q[m + 1]) / dt, vz = (z - q[m + 2]) / dt, b = blow(t, c.k * 5 + (c.a + (c.b - c.a) * i / nu) * 5 - j * .05), tu = .28 * b * Math.sin(t * 3.1 + i * .55 + j * .35 + c.seed), ax = W[0] * b - vx + tu * W[2], ay = W[1] * b - vy + .10 * tu, az = W[2] * b - vz - tu * W[0], vn = ax * N[m] + ay * N[m + 1] + az * N[m + 2], f = 3.4 * vn * Math.min(6, Math.abs(vn) + .25);
    q[m] = x; q[m + 1] = y; q[m + 2] = z; p[m] = x + vx * dt * damp + f * N[m] * d2; p[m + 1] = y + vy * dt * damp + (f * N[m + 1] + G_) * d2; p[m + 2] = z + vz * dt * damp + f * N[m + 2] * d2;
  }
  for (let i = 0; i < nu; i++) { const w = peg(c, i, t); q[i * 3] = p[i * 3] = w[0]; q[i * 3 + 1] = p[i * 3 + 1] = w[1]; q[i * 3 + 2] = p[i * 3 + 2] = w[2]; }
  const it = few ? 4 : 6; for (let r = 0; r < it; r++) for (let k = 0; k < K.length; k += 4) { const a = K[k] * 3, b = K[k + 1] * 3, dx = p[b] - p[a], dy = p[b + 1] - p[a + 1], dz = p[b + 2] - p[a + 2], l = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6, wa = a < nu * 3 ? 0 : 1, wb = b < nu * 3 ? 0 : 1, w = wa + wb; if (!w) continue; const s = (l - K[k + 2]) / l * K[k + 3] / w; p[a] += dx * s * wa; p[a + 1] += dy * s * wa; p[a + 2] += dz * s * wa; p[b] -= dx * s * wb; p[b + 1] -= dy * s * wb; p[b + 2] -= dz * s * wb; }
  void n;
}
function face(c) { const { p, N, nu, nv } = c; for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = (j * nu + Math.max(0, i - 1)) * 3, b = (j * nu + Math.min(nu - 1, i + 1)) * 3, e = (Math.max(0, j - 1) * nu + i) * 3, f = (Math.min(nv - 1, j + 1) * nu + i) * 3, ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[f] - p[e], vy = p[f + 1] - p[e + 1], vz = p[f + 2] - p[e + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, l = Math.hypot(x, y, z) || 1, m = (j * nu + i) * 3; N[m] = x / l; N[m + 1] = y / l; N[m + 2] = z / l; } }
/* 줄。カメラの方を向く細い帯 */
const KNOT = 40;
function cord() { const g = new THREE.BufferGeometry(), n = KNOT * 2 + 2, A = new THREE.BufferAttribute(new Float32Array(n * 6), 3), E = new THREE.BufferAttribute(new Float32Array(n * 2), 1), I = []; for (let i = 0; i < n; i++) { E.array[i * 2] = -1; E.array[i * 2 + 1] = 1; if (i < n - 1 && i !== KNOT) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); } A.setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', A); g.setAttribute('aE', E); g.setIndex(I);
  const o = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, uniforms: { ...airU }, vertexShader: 'attribute float aE; varying float vE; varying vec3 vW; void main(){ vE=aE; vW=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }', fragmentShader: `varying float vE; varying vec3 vW; ${SKY_GLSL} void main(){ float k=sqrt(max(0.,1.-vE*vE)),u=max(0.,.45*vE+.18*k),tw=.82+.18*sin((vW.x+vW.y*1.7+vW.z)*420.); vec3 c=vec3(.42,.33,.215)*tw*.3183*(uSunE*(u+.10)+uSkyE*(.62-.30*vE)); vec3 T,H; airTo(vW,T,H); gl_FragColor=vec4(c*T+H,1.); }` })); o.frustumCulled = false; o.renderOrder = -4; return { mesh: o, A }; }
function draw_(t) { const E = eye(), P = line.A.array; for (let k = 0; k < 2; k++) for (let i = 0; i <= KNOT; i++) { const s = i / KNOT, a = world_(...rope(k, s, t)), b = world_(...rope(k, Math.min(1, s + .01), t)), c = world_(...rope(k, Math.max(0, s - .01), t)), w = norm(cross(sub(b, c), sub(a, E))), r = .0052, m = (k * (KNOT + 1) + i) * 6; for (let j = 0; j < 3; j++) { P[m + j] = a[j] + w[j] * r * (w[1] > 0 ? -1 : 1); P[m + 3 + j] = a[j] - w[j] * r * (w[1] > 0 ? -1 : 1); } } line.A.needsUpdate = true; }

/* ---------- 지는 잎 ---------- */
const FALL = 74;
function fall() {
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const mk = (k, n) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(FALL * n), n); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); return a; }, P = mk('aP', 4), Q = mk('aQ', 4), D = mk('aD', 4);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, uniforms: { ...airU }, vertexShader: 'attribute vec4 aP,aQ,aD; varying vec2 vU; varying vec3 vN,vW,vC; vec3 rq(vec4 q,vec3 v){ return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v); } void main(){ vU=position.xy; vec3 l=vec3(position.x*.62,position.y,.30*position.x*position.x-.22*position.y*position.y); vN=rq(aQ,normalize(vec3(-.6*position.x,.44*position.y,1.))); vW=aP.xyz+rq(aQ,l*aP.w); vC=aD.rgb; gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.); }',
    fragmentShader: `varying vec2 vU; varying vec3 vN,vW,vC; ${SKY_GLSL} void main(){ float y=vU.y*.5+.5,w=pow(max(sin(3.14159*pow(clamp(y,0.,1.),.82)),0.),.85); if(abs(vU.x)>w*.98) discard; vec3 n=normalize(vN),v=normalize(cameraPosition-vW); if(dot(n,v)<0.) n=-n; float d=dot(n,uSun),r=smoothstep(.10,.0,abs(vU.x)); vec3 c=mix(vC,vec3(.62,.45,.16),r*.35)*.3183*(uSunE*(max(d,0.)*.7+max(-d,0.)*.95)+uSkyE*(.6+.25*n.y)); vec3 T,H; airTo(vW,T,H); gl_FragColor=vec4(c*T+H,1.); }` })); m.frustumCulled = false; m.renderOrder = -1;
  return { mesh: m, P, Q, D, L: Array.from({ length: FALL }, () => ({ on: 0 })) };
}
const TINT = [[.56, .13, .02], [.56, .27, .03], [.42, .06, .016], [.50, .34, .05], [.33, .27, .04]];
function shed(b) { const a = rand(0, 6.283), r = Math.sqrt(Math.random()) * 3.4; Object.assign(b, { on: 1, t: 0, p: [TREE[0] + Math.cos(a) * r, LEVEL + rand(2.9, 6.6), TREE[1] + Math.sin(a) * r * .8 - .4], v: [0, -.4, 0], ax: norm([rand(-1, 1), rand(-.4, .4), rand(-1, 1)]), th: rand(0, 6.28), w: rand(2.2, 5.6) * (Math.random() < .5 ? -1 : 1), h: rand(0, 6.28), s: rand(.036, .060), c: TINT[Math.random() * 5 | 0], land: 0 }); }
function drift(dt) {
  const t = S.t, g = gust(t); S.shed -= dt * (g > .06 ? 26 * g : .85); if (S.shed <= 0) { const b = leaves.L.find(q => !q.on); if (b) shed(b); S.shed = rand(.5, 1.5); }
  let n = 0; for (const b of leaves.L) if (b.on) { b.t += dt; const w = blow(t, b.p[0]) * .62; if (!b.land) { const k = Math.min(1, dt * 2.2); b.v[0] += (wind_[0] * w + .55 * Math.sin(b.t * 2.6 + b.h) - b.v[0]) * k; b.v[1] += (-.95 - .45 * Math.cos(b.t * 5.2 + b.h) + (g > .1 ? .8 * g * Math.sin(b.h + t * 4) : 0) - b.v[1]) * k; b.v[2] += (wind_[2] * w + .50 * Math.cos(b.t * 2.2 + b.h * 1.7) - b.v[2]) * k; b.p = add(b.p, mul(b.v, dt)); b.th += b.w * dt * (1 + g * 2); if (b.p[1] < LEVEL + .04) { b.p[1] = LEVEL + .035; b.land = 1; b.q = norm([rand(-.25, .25), 1, rand(-.25, .25)]); } } if (b.t > 16) { b.on = 0; continue; }
    const W_ = world_(...b.p), ax = turn_(...b.ax), A = b.land ? null : b.th; let q; if (b.land) { const f = b.th; q = [Math.sin(PI / 4) * Math.cos(f), Math.sin(PI / 4) * Math.sin(f) * 0, Math.sin(PI / 4) * Math.sin(f), Math.cos(PI / 4)]; } else { const s = Math.sin(A / 2); q = [ax[0] * s, ax[1] * s, ax[2] * s, Math.cos(A / 2)]; } leaves.P.setXYZW(n, ...W_, b.s); leaves.Q.setXYZW(n, ...q); leaves.D.setXYZW(n, ...b.c, 1); n++; }
  leaves.mesh.geometry.instanceCount = n; for (const a of [leaves.P, leaves.Q, leaves.D]) a.needsUpdate = true;
}

/* ---------- 読む ---------- */
function build() { if (group) return; group = new THREE.Group(); group.userData.land = 1; tex = shapes(); for (const k of ['base', 'tree']) group.add(plates[k] = board(k)); cloths = WASH.map(cloth); for (const c of cloths) group.add(c.mesh); line = cord(); leaves = fall(); group.add(line.mesh, leaves.mesh); group.visible = false; }
const ready = () => going || (going = (async () => { const pic = (n, o) => fetchFile('war/' + n).then(b => PLATE.lift(b, o)); build(); FOLEY.flight(); await REALM.load(REALM_); const [a, b, c, d] = await Promise.all([pic('pl_yard55_c.webp', { aniso: few ? 2 : 4 }), pic('pl_yard55_d.webp', { raw: true, near: true }), pic('pl_gam55_c.webp', { aniso: few ? 2 : 4 }), pic('pl_gam55_d.webp', { raw: true })]); fit(plates.base, a, b); fit(plates.tree, c, d); for (const q of cloths) { hang(q, 0); face(q); for (let i = 0; i < 260; i++) { sway(q, i / 120 - 2.2, 1 / 120); if (i % 6 === 0) face(q); } } })().catch(e => { going = null; throw e; }));

/* ---------- 飛ぶ道 ---------- */
/* 산 の向こうから、まっすぐこちらへ降りてきて、마당 の上を越える。D は頭の上までの残り(m) */
const SEAT = [[0, 0, 0], [-27, 19, 1.6], [28, 22, 2.4], [55, 41, 4.2]], BEAR = .030, ROCK = 2.3;
function at(i, t) { const [sx, sb, sy] = SEAT[i], D = V * (PASS - t) + sb, k = D > 0 ? .118 : .070, y = 39 + k * (Math.sqrt(D * D + 14400) - 120) + sy, x = C[0] + 6.5 + sx, c = Math.cos(BEAR), s = Math.sin(BEAR); return [C[0] + (x - C[0]) * c + D * s, LEVEL + y, C[2] - (x - C[0]) * s + D * c]; }
function fly(i) {
  const s = ships[i], o = s.o, t = S.t; if (s.go && t > s.go) { s.go = 0; s.rk = ROCK; } const a = at(i, t), b = at(i, t + .02), f = norm(sub(b, a)), r = s.rk > 0 ? -.62 * Math.sin((1 - s.rk / ROCK) * 4 * PI) * Math.min(1, s.rk * 3.2, (ROCK - s.rk) * 4.5) : 0, w = .018 * Math.sin(t * 1.3 + i * 2.1) + .010 * Math.sin(t * 2.9 + i); o.pos = world_(a[0] + .5 * Math.sin(t * .7 + i * 1.9), a[1] + .4 * Math.sin(t * .9 + i), a[2]); o.f = turn_(...f); o.nose = norm(add(o.f, [0, .045, 0])); o.u = o.cu = norm(spin(flat(UP, o.nose), o.nose, r + w)); o.V = V; o.pin = 1; o.n = 1; o.w = 0; o.aoa = 0; o.stall = 0; o.shake = 0; o.thr = .55; o.trigger = o.firing = false; o.ground = LEVEL; trails[o.slot] = []; paths[o.slot] = [];
  /* 옅은 배기 연기 */
  const T = s.T, l = T[T.length - 1]; if (!l || len(sub(l.p, o.pos)) > 13) T.push({ p: local(vis(o), [-o.p.len * .52, .1, 0]), t: 0 }); while (T.length && T[0].t > 15) T.shift();
}
function haze(dt) { const L = airU.uSunE.value, K = airU.uSkyE.value, col = [0, 1, 2].map(j => (L.getComponent(j) * .035 + K.getComponent(j) * .34) * .36), W_ = turn_(wind_[0] * 2.2, .1, wind_[2] * 2.2); for (const s of ships) { let b = null; for (let i = s.T.length - 1; i >= 0; i--) { const q = s.T[i]; q.t += dt; q.p = add(q.p, mul(W_, dt)); if (b) { const z = len(sub(q.p, view.pos)), a = .34 * smooth(q.t / .3) * (1 - smooth((q.t - 4) / 11)) * smooth((z - 40) / 80); if (a > .008) fx.streak(q.p, b.p, Math.max(.42 + .55 * Math.pow(q.t, .6), z * .0016), 2, col, a); } b = q; } } }

/* ---------- 進行 ---------- */
const eye = () => world_(...C);
function enter() {
  const w = fight, F = [w.me, ...w.all.filter(o => o !== w.me && o.type === 'f86'), ...w.all.filter(o => o !== w.me && o.type !== 'f86')].slice(0, 4); Object.assign(S, { on: true, t: 0, press: 0, shed: .4, shook: 0, asked: 0, acc: 0 }); ships = F.map(o => ({ o, go: 0, rk: 0, T: [] })); REALM.show(REALM_); BASE.hush(); scene.add(group); group.visible = true; bits.length = 0; for (const b of leaves.L) b.on = 0; for (let i = 0; i < 5; i++) { shed(leaves.L[i]); leaves.L[i].p[1] = LEVEL + rand(1, 5); }
  ships.forEach((s, i) => { const c = s.o; c.sunk = false; c.alive = true; c.hp = 100; c.fire = 0; c.took = {}; for (const f in c.fit) c.fit[f] = 1; c.rail = { fly() {} }; fly(i); SCENE.fresh(c); }); rest_ = w.all.filter(p => !F.includes(p)); for (const c of cloths) { face(c); c.A.needsUpdate = c.B.needsUpdate = true; } drift(0); draw_(0); FOLEY.fly(); post.cut();
}
function rock() { if (S.press || !S.on) return; S.press = S.t; WAR.hide('rock'); ships.forEach((s, i) => { s.go = S.t + .04 + i * .40; }); }
function step(dt) {
  S.t += dt; const t = S.t; for (const s of ships) if (s.rk > 0) s.rk = Math.max(0, s.rk - dt); ships.forEach((s, i) => fly(i)); for (const p of rest_) p.sunk = true; fight.shots.length = 0; haze(dt);
  const o = ships[0].o, U = airU.uOver.value, f = horiz(o.f), r = norm(cross(f, UP)); if (t < PASS + 1.2) { U[0].set(...o.pos, .9 * smooth(airU.uSun.value.y * 12)); U[1].set(f[0], 0, f[2], o.p.len); U[2].set(r[0], 0, r[2], o.p.b); } else U[0].w = 0;
  S.acc = Math.min(.05, S.acc + dt); const h = 1 / 120; let q = 0; while (S.acc >= h) { S.acc -= h; q++; for (const c of cloths) sway(c, t - S.acc, h); } if (q) for (const c of cloths) { face(c); c.A.needsUpdate = c.B.needsUpdate = true; } draw_(t); drift(dt);
  for (const k of ['base', 'tree']) { const m = plates[k].material.uniforms; m.uT.value = t; m.uB.value = .35 + breath(t, 0); m.uG.value = gust(t); }
  if (!S.asked && t > 6.4) { S.asked = 1; WAR.btn('rock', '날개 흔들기', { icon: 'rock', at: 'mid', key: 'KeyR', go: rock }); } if (S.asked === 1 && t > PASS + .5) { S.asked = 2; WAR.hide('rock'); }
  if (!S.shook && t > PASS - .10) { S.shook = 1; view.shake = .20; } view.shake = Math.max(0, view.shake - dt * .30);
}
function cam_() { const A = W / H, ty = Math.tan(FOV * PI / 360) * .988, tx = ty * ASP, half = Math.min(ty, tx / A), k = Math.cos(PIT); cam.pit = 0; CX = W / 2; CY = H * .5; view.look = 0; view.f = turn_(Math.sin(YAW) * k, Math.sin(PIT), Math.cos(YAW) * k); view.u = UP; view.fov = 2 * Math.atan(half) * 180 / PI; aimCamera(eye(), view.f, UP, view.fov, true); return true; }
/* 始めと終わりの暗転。画の上から塗る */
function mark() { const t = S.t, a = Math.max(1 - smooth((t - .25) / 1.5), smooth((t - OVER + 2.0) / 1.7)); if (a > 0) { g.globalAlpha = a; g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.globalAlpha = 1; } }
function leave() { S.on = false; WAR.hide('rock'); group.visible = false; scene.remove(group); airU.uOver.value[0].w = 0; REALM.off(); view.shake = 0; post.cut(); }
return { S, PASS, OVER, V, SEAT, at, ready, enter, step, cam: cam_, mark, over: () => S.t > OVER, leave, get group() { return group; } };
})();
