'use strict';
/* ==================================================================
   2편(1970年代)。잎이 난 산의 숲。카메라 둘레 1.6km 안에만 나무를 한 그루씩 세우고、그 너머는 땅의 그림으로 잇는다
     REALM.WHERE 의 leaf: 1 인 땅에 저절로 붙는다。나무는 K.leaf.bare 에 적은 자리에는 안 선다 [x, z, 반지름]
   땅의 그림도 이 땅에서만 바꾼다。해를 바라보는 쪽의 숲은 그늘진 쪽이 보이므로 어둡다(가까운 나무와 같은 밝기로 잇는다)。겨울 산은 눈이 밝고 나무가 어둡지만、5월의 산은 우듬지가 밝고 그 사이가 어둡다
   나무의 그림 war/leaf.webp 는 tools/land/make_leaf.py
   ================================================================== */
const GROVE = (() => {
const N = 1024, C = 20, FC = 120, HALF = N * C / 2, CELL = 300, FAR = 1660, WIDE = 1.3, T = { tr: null };
const VS = `attribute vec4 aA; attribute vec3 aB; uniform vec3 uEye; uniform sampler2D uLm,uAl; uniform vec4 uOrg; varying vec2 vU; varying vec4 vL; varying vec3 vK,vT,vH,vA; ${SKY_GLSL}
  void main(){ vec3 d=aA.xyz-uEye; float D=length(d),g=smoothstep(${FAR}.,1080.,D); if(g<=.02){ gl_Position=vec4(2.,2.,2.,1.); return; } float dh=max(1.,length(d.xz)); vec2 o=d.xz/dh,r=vec2(-o.y,o.x); float h=aA.w*g,m=aB.y<.5?-1.:1.,ln=clamp(-d.y/max(30.,dh),0.,1.3)*.62; vec3 P=aA.xyz+vec3(r.x*position.x*h*${WIDE / 2},position.y*h*(1.-.22*ln)-h*.06,r.y*position.x*h*${WIDE / 2}); P.xz+=o*(position.y-.35)*h*ln;
    vU=vec2((position.x*m*.494+.5+aB.x)/8.,1.-position.y); vec2 uv=(aA.xz-uOrg.xy)/uOrg.z+.5; vec3 l=texture2D(uLm,uv).rgb; vec2 s=normalize(uSun.xz); vL=vec4(l.r*(.62+.38*position.y),dot(r,s)*m,dot(o,s),aB.z); vA=pow(texture2D(uAl,uv).rgb,vec3(2.2)); { float y=dot(vA,vec3(.3,.59,.11)); vA=mix(vec3(y)*vec3(.74,1.17,.46),vA,.55)/(1.+max(0.,y-.05)*3.4)*(.84+.32*aB.y); }
    vK=.3183*(uSkyE*l.g*(.42+.58*position.y)+uSunE*vec3(1.,.90,.66)*l.b*l.b*.6); vT=airLoss(cameraPosition,P); vH=hazeColor(normalize(P-cameraPosition))*(1.-vT); vec2 e=P.xz-uEye.xz; gl_Position=projectionMatrix*viewMatrix*vec4(P.x,P.y-dot(e,e)/12742000.,P.z,1.); }`;
/* c.r 밝기  c.g 새잎  c.b 옆의 기울기。볕은 옆에서 온 만큼과、등 뒤에서 비쳐 드는 만큼 */
const FS = few => `uniform sampler2D uTr; varying vec2 vU; varying vec4 vL; varying vec3 vK,vT,vH,vA; ${SKY_GLSL}
  void main(){ vec4 c=texture2D(uTr,vU,-.5); float a=c.a; ${few ? 'if(a<.42) discard; a=1.;' : 'a=clamp((a-.5)*1.3+.56,0.,1.); if(a<.08) discard;'} float nx=c.b*2.-1.,sun=vL.x*(.16+.66*max(0.,.50+nx*vL.y*.95-.34*vL.z)+max(0.,vL.z)*.34*c.r),pn=vL.w;
    vec3 A=vA*mix(vec3(1.12)*(.10+1.45*c.r*c.r)*(1.+c.g*vec3(.34,.26,-.10)),vec3(.62,.70,.80)*(.12+1.4*c.r*c.r),pn); gl_FragColor=vec4(A*(vK*(.35+.9*c.r)+.3183*uSunE*sun)*vT+vH,a); }`;

/* ---------- 땅의 그림 ---------- */
const cut = (s, a, b, to) => { const i = s.indexOf(a), j = s.indexOf(b, i); if (i < 0 || j < 0) throw Error('grove: ' + a.slice(0, 40)); return s.slice(0, i) + to + s.slice(j + b.length); };
function ground_(s, near) {
  s = cut(s, 'float gr=texture2D(uNoise,vW.xz/212.)', 'kt*smoothstep(.06,.30,tr));', `float fq=max(length(dFdx(vW.xz)),length(dFdy(vW.xz))),kt=smoothstep(.06,.50,exp(-D/5200.)),cr=texture2D(uNoise,vW.xz/286.).b*.62+texture2D(uNoise,vW.zx/118.+.31).b*.38,lf=smoothstep(.05,.28,tr); al=mix(al,mix(Y*vec3(.74,1.17,.46),al,.55)/(1.+max(0.,Y-.05)*3.4),lf); vec3 A=al*mix(vec3(1.),vec3(.66,.67,.62)*(1.+(n2.a-.45)*vec3(.20,.24,.10)),lf*kt)*max(vec3(.14),1.+(cr-.56)*kt*lf*vec3(1.05,1.02,.95)); A*=mix(vec3(1.),vec3(.52,.60,.58),lf*smoothstep(-.25,.95,dot(normalize(vW.xz-cameraPosition.xz),normalize(uSun.xz))));
      if(D<${FAR}.){ float wk2=smoothstep(${FAR - 60}.,1000.,D)*lf; vec4 nf=texture2D(uNoise,vW.xz/17.); A=mix(A,al*vec3(.15,.18,.13)*(.55+.55*nf.a+.25*n3.a),wk2*.92); tr*=1.-wk2; }`);
  if (near) s = cut(s, 'if(uWoodR>0.', 'tr*=1.-wk2; }', '');
  /* 비탈은 모두 숲이다。위성 사진의 숲은 볕 드는 비탈을 풀밭으로 잘못 본 데가 많다 */ s = cut(s, 'float tr=mk.r,', 'Y=', 'float tr=max(mk.r,.92*smoothstep(.018,.060,1.-N.y)*smoothstep(-4.,-34.,sd)),Y=');
  return s.replace('r2=texture2D(uNoise,(vW.xz+sg*2.2)/212.).b-texture2D(uNoise,(vW.xz-sg*2.2)/212.).b', 'r2=texture2D(uNoise,(vW.xz+sg*2.6)/286.).b-texture2D(uNoise,(vW.xz-sg*2.6)/286.).b');
}

/* ---------- 나무 ---------- */
function plot(im, lim) { const cv = document.createElement('canvas'); cv.width = cv.height = N; const q = cv.getContext('2d', { willReadFrequently: true }); q.drawImage(im, 0, 0, N, N); const D = q.getImageData(0, 0, N, N).data, m = new Uint8Array(N * N); for (let i = 0; i < N * N; i++) m[i] = D[i * 4 + 1] > lim ? 0 : 1 + (D[i * 4] * 254 / 255 | 0); return m; }      // 0 은 물과 물가
/* 그려진 땅의 높이。땅의 그물은 평평한 데를 크게 묶어서, 높이의 표보다 몇 m 솟거나 꺼진 데가 있다。표대로 세우면 나무가 땅에 묻힌다 */
function sheet(K, mat, half, c, ox = 0, oz = 0) {      // ox, oz 가운데의 자리
  const n = half * 2 / c | 0, A = new Float32Array(n * n).fill(-99); K.world.group.traverse(o => { if (o.material !== mat || !o.geometry.index) return; const P = o.geometry.attributes.position.array, I = o.geometry.index.array; for (let i = 0; i < I.length; i += 3) {
    const a = I[i] * 3, b = I[i + 1] * 3, d = I[i + 2] * 3, ax = (P[a] - ox + half) / c - .5, az = (P[a + 2] - oz + half) / c - .5, bx = (P[b] - ox + half) / c - .5, bz = (P[b + 2] - oz + half) / c - .5, dx = (P[d] - ox + half) / c - .5, dz = (P[d + 2] - oz + half) / c - .5, x0 = Math.max(0, Math.ceil(Math.min(ax, bx, dx) - 1e-3)), x1 = Math.min(n - 1, Math.floor(Math.max(ax, bx, dx) + 1e-3)), z0 = Math.max(0, Math.ceil(Math.min(az, bz, dz) - 1e-3)), z1 = Math.min(n - 1, Math.floor(Math.max(az, bz, dz) + 1e-3)), D = (bz - dz) * (ax - dx) + (dx - bx) * (az - dz); if (x1 < x0 || z1 < z0 || Math.abs(D) < 1e-9) continue;
    for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) { const u = ((bz - dz) * (x - dx) + (dx - bx) * (z - dz)) / D, v = ((dz - az) * (x - dx) + (ax - dx) * (z - dz)) / D; if (u < -.002 || v < -.002 || u + v > 1.002) continue; A[z * n + x] = u * P[a + 1] + v * P[b + 1] + (1 - u - v) * P[d + 1]; } } }); return { A, n, c, half };
}
/* 한 칸에 선 나무를 적는다 [x, y, z, 키], [그림, 난수, 솔] */
function fill(G, i, j, a, b) {
  const { K, mask, wide, bare, top, rim } = G, { H, F } = K, step = few ? 16 : 11.4, big = few ? 1.24 : 1, rnd = seeded(i * 73856093 ^ j * 19349663), x0 = i * CELL, z0 = j * CELL; let n = 0, lo = 1e9, hi = -1e9;
  for (let u = step / 2; u < CELL; u += step) for (let v = step / 2; v < CELL; v += step) {
    const x = x0 + u + (rnd() - .5) * step * 1.1, z = z0 + v + (rnd() - .5) * step * 1.1, p = rnd(), q = rnd(), s = rnd(), in_ = Math.max(Math.abs(x), Math.abs(z)) < HALF - 60, c_ = in_ ? C : FC, Z = in_ ? H : F, fx = x / c_ + N / 2 - .5, fz = z / c_ + N / 2 - .5, jx = Math.round(fx), jz = Math.round(fz); if (n >= G.max) break; const m = (in_ ? mask : wide)[jz * N + jx]; if (!m) continue;
    const sl = Math.hypot(Z[jz * N + jx + 1] - Z[jz * N + jx - 1], Z[(jz + 1) * N + jx] - Z[(jz - 1) * N + jx]) / (2 * c_); const t = Math.max(m / 255, .92 * smooth(clamp((sl - .19) / .17, 0, 1))); if (sl > 2.5 || p > (t > .12 ? .24 + t * 1.05 : .006) || bare.some(c => (x - c[0]) ** 2 + (z - c[1]) ** 2 < c[2] * c[2])) continue;
    const M = in_ ? top : rim, y = M && Math.max(Math.abs(x), Math.abs(z)) < M.half - 50 ? PEAKS.mix4(M.A, M.n, (x + M.half) / M.c - .5, (z + M.half) / M.c - .5) : PEAKS.mix4(Z, N, fx, fz), kind = Math.sin(x / 260 + 1.9 * Math.sin(z / 310)) + Math.sin(z / 190 + x / 430) + (q - .5) * 1.1, pine = kind > .98 ? 1 : 0, T = pine ? 5 + (s * 2.6 | 0) : s * 5 | 0, h = (pine ? 12 + 4 * q : 11.5 + 5.5 * q) * (.62 + .44 * t) * (y > 1250 ? .62 : 1) * big;
    a[n * 4] = x; a[n * 4 + 1] = y - .6 - sl * 2.6; a[n * 4 + 2] = z; a[n * 4 + 3] = h; b[n * 3] = T; b[n * 3 + 1] = rnd(); b[n * 3 + 2] = pine; if (y < lo) lo = y; if (y > hi) hi = y; n++;
  }
  return [n, lo, hi];
}
function grow(K) {
  const base = new THREE.PlaneGeometry(2, 1); base.translate(0, .5, 0); const max = few ? 380 : 720, G = { K, H: K.H, mask: plot(K.t.m.image, 119), wide: plot(K.t.n.image, 124), bare: K.Q.bare || [], top: sheet(K, K.world.parts.ma, HALF, C), rim: sheet(K, K.world.parts.mb, HALF + 4800, 40), max, live: new Map(), free: [], at: [1e9, 0, 1e9], todo: [] };
  G.mat = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS(few), uniforms: { ...K.world.shared, uTr: { value: T.tr }, uLm: { value: K.t.l }, uAl: { value: K.t.a }, uOrg: { value: new THREE.Vector4(0, 0, HALF * 2, 0) } }, side: THREE.DoubleSide, alphaToCoverage: !few });
  G.make = () => { const g = new THREE.InstancedBufferGeometry(); g.index = base.index; g.setAttribute('position', base.attributes.position); for (const [k, c] of [['aA', 4], ['aB', 3]]) { const q = new THREE.InstancedBufferAttribute(new Float32Array(max * c), c); q.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, q); } g.boundingSphere = new THREE.Sphere(); const o = new THREE.Mesh(g, G.mat); o.matrixAutoUpdate = false; o.renderOrder = 2; K.world.group.add(o); return o; };
  return G;
}
function tend(G, p) {
  const jump = Math.hypot(p.x - G.at[0], p.z - G.at[2]), high = p.y - groundAt(p.x, p.z) > FAR; if (jump > 60) { G.at = [p.x, p.y, p.z]; const want = new Set(), L = [], r = FAR + CELL * .71, n = Math.ceil(r / CELL); if (!high) for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) { const a = Math.floor(p.x / CELL) + i, b = Math.floor(p.z / CELL) + j, d = Math.hypot((a + .5) * CELL - p.x, (b + .5) * CELL - p.z); if (d > r) continue; const k = a * 4096 + b; want.add(k); if (!G.live.has(k)) L.push([d, a, b, k]); } for (const [k, o] of G.live) if (!want.has(k)) { o.visible = false; G.free.push(o); G.live.delete(k); } G.todo = L.sort((a, b) => a[0] - b[0]); }
  for (let n = jump > 500 ? 24 : 3; n-- > 0 && G.todo.length;) { const [, i, j, k] = G.todo.shift(), o = G.free.pop() || G.make(), g = o.geometry, A = g.attributes.aA, B = g.attributes.aB, [m, lo, hi] = fill(G, i, j, A.array, B.array); G.live.set(k, o); g.instanceCount = m; o.visible = m > 0; if (!m) continue; A.needsUpdate = B.needsUpdate = true; g.boundingSphere.center.set((i + .5) * CELL, (lo + hi) / 2, (j + .5) * CELL); g.boundingSphere.radius = Math.hypot(CELL * .72, (hi - lo) / 2) + 22; }
}
/* ---------- 땅에 붙인다 ---------- */
async function load() {
  if (T.tr) return; const im = (await PEAKS.sheet('leaf.webp')).image, w = im.width, h = im.height / 4, cv = document.createElement('canvas'); cv.width = w; cv.height = im.height; const q = cv.getContext('2d', { willReadFrequently: true }); q.drawImage(im, 0, 0); const d = q.getImageData(0, 0, w, im.height).data, o = new Uint8Array(w * h * 4); im.close?.(); for (let i = 0; i < w * h; i++) { o[i * 4] = d[(i + w * h) * 4]; o[i * 4 + 1] = d[(i + w * h * 2) * 4]; o[i * 4 + 2] = d[(i + w * h * 3) * 4]; o[i * 4 + 3] = d[i * 4]; }
  const t = T.tr = new THREE.DataTexture(o, w, h, THREE.RGBAFormat); t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 2; t.needsUpdate = true;
}
function dress(K) { if (K.leaf || !K.Q.leaf || !T.tr) return K; for (const [k, near] of [['ma', 1], ['mb', 0]]) { const m = K.world.parts[k]; m.fragmentShader = ground_(m.fragmentShader, near); m.needsUpdate = true; } const G = K.leaf = grow(K), up = K.world.update; K.world.update = (cam, dt) => { up.call(K.world, cam, dt); tend(G, cam.position); }; return K; }
{ const show = REALM.show, load_ = REALM.load, files = REALM.files; REALM.show = id => dress(show(id)); REALM.load = async id => { if (REALM.WHERE[id]?.leaf) await load(); return load_(id); }; REALM.on = async id => { await REALM.load(id); return REALM.show(id); }; REALM.files = id => { const L = files(id); return L.length && REALM.WHERE[id]?.leaf ? [...L, 'war/leaf.webp'] : L; }; }
return { dress, tend, sheet, FAR };
})();
