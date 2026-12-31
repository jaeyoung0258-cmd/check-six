'use strict';
/* ==================================================================
   大気と雲。空の色はレイリー・ミー・オゾンの散乱を計算して表にし、すべての物に同じ霞をかける
   雲は 96m 間隔の距離場(cloud.webp)に細かな凹凸を足し、視線に沿って光を積み上げて描く
   明るさの単位:大気の外での太陽の照度を E0 とする
   ================================================================== */
const SUN = new THREE.Vector3(.226, .682, .695).normalize(), E0 = 10;
const HOURS = { noon: [162, 43, $t('air_1')], late: [232, 21, $t('air_2')], dusk: [256, 5.2, $t('air_3')], night: [232, 27, $t('air_4')], morn52: [125.5, 7.7, ''] };          // 太陽の方位と高度。夜は月
let LUNAR = [1, 1, 1]; const MOON_ = [.030, .044, .074];      // 月の光の強さと色合い(太陽を1として)
const aimSun = h => { LUNAR = h === 'night' ? MOON_ : [1, 1, 1]; airU.uNight.value = h === 'night' ? 1 : 0; const [a, e] = HOURS[h].map(v => v * Math.PI / 180); SUN.set(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)).normalize(); };

/* ---------- 空の表。横=太陽からの方位、縦=仰角、奥=高さ6段(前半レイリー、後半ミー) ---------- */
const AIR = { G: 6360, T: 6460, R: [.005802, .013558, .0331], HR: 8, M: .0068, Ma: .0008, HM: 1.25, O: [.00065, .001881, .000085], g: .79 };
const SU = 48, SV = 64, SA = 6;
function makeAir() {
  const { G, T, R, HR, M, Ma, HM, O } = AIR, NA = 48, NM = 96, tr = new Float32Array(NA * NM * 3), ex = [0, 0, 0];
  let rr = 0, mm = 0; const dens = h => { rr = Math.exp(-h / HR); mm = Math.exp(-h / HM); const m = (M + Ma) * mm, o = Math.max(0, 1 - Math.abs(h - 25) / 15); ex[0] = R[0] * rr + m + O[0] * o; ex[1] = R[1] * rr + m + O[1] * o; ex[2] = R[2] * rr + m + O[2] * o; };
  const edge = (r, mu, S) => { const b = r * mu, d = b * b - r * r + S * S; return d < 0 ? -1 : -b + Math.sqrt(d); }, ground = (r, mu) => { const b = r * mu, d = b * b - r * r + G * G; return d < 0 || mu > 0 ? -1 : -b - Math.sqrt(d); };
  for (let a = 0; a < NA; a++) for (let j = 0; j < NM; j++) {      // 太陽までの透過率
    const h = 100 * (a / (NA - 1)) ** 2, r = G + h, mu = -.22 + 1.22 * (j / (NM - 1)) ** 1.6, q = (a * NM + j) * 3, L = edge(r, mu, T), N = 36, s = [0, 0, 0]; if (ground(r, mu) > 0) continue;
    for (let i = 0; i < N; i++) { const t0 = L * (i / N) ** 2, t1 = L * ((i + 1) / N) ** 2, t = (t0 + t1) / 2; dens(Math.sqrt(r * r + t * t + 2 * r * t * mu) - G); for (let c = 0; c < 3; c++) s[c] += ex[c] * (t1 - t0); } for (let c = 0; c < 3; c++) tr[q + c] = Math.exp(-s[c]);
  }
  const sunT = (h, mu, out) => { const a = Math.min(NA - 1.001, Math.sqrt(Math.max(0, h) / 100) * (NA - 1)), j = Math.min(NM - 1.001, Math.max(0, (mu + .22) / 1.22) ** (1 / 1.6) * (NM - 1)), a0 = a | 0, j0 = j | 0, x = a - a0, y = j - j0, k = (a0 * NM + j0) * 3; for (let c = 0; c < 3; c++) out[c] = (tr[k + c] * (1 - y) + tr[k + 3 + c] * y) * (1 - x) + (tr[k + NM * 3 + c] * (1 - y) + tr[k + NM * 3 + 3 + c] * y) * x; return out; };
  // 何度も散乱した光(向きによらない)
  const PA = 10, PM = 20, psi = new Float32Array(PA * PM * 3), t3 = [0, 0, 0];
  for (let a = 0; a < PA; a++) for (let j = 0; j < PM; j++) {
    const h = 60 * (a / (PA - 1)) ** 2 + .01, r = G + h, ms = -.2 + 1.2 * j / (PM - 1), sx = Math.sqrt(1 - ms * ms), L = [0, 0, 0], F = [0, 0, 0], D = 48;
    for (let i = 0; i < D; i++) {
      const mu = 1 - 2 * (i + .5) / D, ph = i * 2.399963, sn = Math.sqrt(1 - mu * mu), dx = sn * Math.cos(ph), hit = ground(r, mu), end = hit > 0 ? hit : edge(r, mu, T), N = 14, TT = [1, 1, 1];
      for (let k = 0; k < N; k++) { const t0 = end * (k / N) ** 1.8, t1 = end * ((k + 1) / N) ** 1.8, t = (t0 + t1) / 2, dt = t1 - t0, px = dx * t, py = r + mu * t, pz = sn * Math.sin(ph) * t, R1 = Math.sqrt(px * px + py * py + pz * pz); dens(R1 - G); sunT(R1 - G, (px * sx + py * ms) / R1, t3); for (let c = 0; c < 3; c++) { const sc = R[c] * rr + M * mm, e = Math.exp(-ex[c] * dt), I = sc * (1 - e) / Math.max(1e-9, ex[c]) * TT[c]; L[c] += I * t3[c] / (4 * Math.PI); F[c] += I; TT[c] *= e; } }
      if (hit > 0) { const px = dx * hit, py = r + mu * hit, pz = sn * Math.sin(ph) * hit, c0 = (px * sx + py * ms) / G; if (c0 > 0) { sunT(0, c0, t3); for (let c = 0; c < 3; c++) L[c] += TT[c] * .09 / Math.PI * c0 * t3[c]; } }
    }
    for (let c = 0; c < 3; c++) psi[(a * PM + j) * 3 + c] = L[c] / D / (1 - F[c] / D);
  }
  const t4 = [0, 0, 0], many = (h, mu) => { const a = Math.min(PA - 1.001, Math.sqrt(Math.max(0, h) / 60) * (PA - 1)), j = Math.min(PM - 1.001, Math.max(0, (mu + .2) / 1.2 * (PM - 1))), a0 = a | 0, j0 = j | 0, x = a - a0, y = j - j0, k = (a0 * PM + j0) * 3, w0 = (1 - y) * (1 - x), w1 = y * (1 - x), w2 = (1 - y) * x, w3 = y * x; for (let c = 0; c < 3; c++) t4[c] = psi[k + c] * w0 + psi[k + 3 + c] * w1 + psi[k + PM * 3 + c] * w2 + psi[k + PM * 3 + 3 + c] * w3; };
  const half = new Uint16Array(SU * SV * SA * 2 * 4), toHalf = THREE.DataUtils.toHalfFloat, up = SUN.y, flat_ = Math.sqrt(1 - up * up), sum = Array.from({ length: SA }, () => [0, 0, 0]);
  for (let a = 0; a < SA; a++) {
    const h = 12 * (a / (SA - 1)) ** 2 + .002, r = G + h;
    for (let v = 0; v < SV; v++) { const k = v / (SV - 1) * 2 - 1, el = Math.sign(k) * k * k * Math.PI / 2, mu = Math.sin(el), sn = Math.cos(el);
      for (let u = 0; u < SU; u++) {
        const az = u / (SU - 1) * Math.PI, dx = sn * Math.cos(az), dz = sn * Math.sin(az), hit = ground(r, mu), end = hit > 0 ? hit : edge(r, mu, T), N = 18, TT = [1, 1, 1], A = [0, 0, 0], B = [0, 0, 0], cs = dx * flat_ + mu * up, pr = 3 / (16 * Math.PI) * (1 + cs * cs);
        for (let i = 0; i < N; i++) { const t0 = end * (i / N) ** 2.2, t1 = end * ((i + 1) / N) ** 2.2, t = (t0 + t1) / 2, dt = t1 - t0, px = dx * t, py = r + mu * t, pz = dz * t, R1 = Math.sqrt(px * px + py * py + pz * pz), h1 = R1 - G, m1 = (px * flat_ + py * up) / R1; dens(h1); sunT(h1, m1, t3); many(h1, m1); for (let c = 0; c < 3; c++) { const e = Math.exp(-ex[c] * dt), w = (1 - e) / Math.max(1e-9, ex[c]) * TT[c]; A[c] += w * (R[c] * rr * pr * t3[c] + (R[c] * rr + M * mm) * t4[c]); B[c] += w * M * mm * t3[c]; TT[c] *= e; } }
        const o = ((a * SV + v) * SU + u) * 4, o2 = (((a + SA) * SV + v) * SU + u) * 4; for (let c = 0; c < 3; c++) { half[o + c] = toHalf(A[c] * E0 * LUNAR[c]); half[o2 + c] = toHalf(B[c] * E0 * LUNAR[c]); } half[o + 3] = half[o2 + 3] = 15360;
        if (mu > 0) { const g = AIR.g, ph = 3 / (8 * Math.PI) * (1 - g * g) / (2 + g * g) * (1 + cs * cs) / Math.pow(1 + g * g - 2 * g * cs, 1.5), w = mu * sn * Math.abs(k) * 2 / (SV - 1) * Math.PI / 2 * 2 * Math.PI / SU * 2; for (let c = 0; c < 3; c++) sum[a][c] += (A[c] + B[c] * ph) * E0 * LUNAR[c] * w; }
      } }
  }
  const t = new THREE.Data3DTexture(half, SU, SV, SA * 2); t.format = THREE.RGBAFormat; t.type = THREE.HalfFloatType; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = THREE.ClampToEdgeWrapping; t.needsUpdate = true;
  const sunAt = m => sunT(m / 1000, up, [0, 0, 0]).map((v, c) => v * E0 * LUNAR[c]), skyAt = m => { const x = clamp(Math.sqrt(m / 12000) * (SA - 1), 0, SA - 1.001), i = x | 0; return sum[i].map((v, c) => lerp(v, sum[i + 1][c], x - i)); };
  return { tex: t, sunAt, skyAt };           // 高さ m での太陽の照度と、空全体からの照度
}
/* どのシェーダーからも使う空と霞 */
const airU = { uVeil: { value: 0 }, uTall: { value: 1 }, uDusk: { value: 1 }, /* uDusk: 山の陰で、機体に映る空の明るさ(peaks.js) */ uClear: { value: new THREE.Vector3(0, 0, 0) }, uSun: { value: SUN }, uSky: { value: null }, uSunE: { value: new THREE.Vector3() }, uSkyE: { value: new THREE.Vector3() }, uSunC: { value: new THREE.Vector3() }, uTime: { value: 0 }, uOver: { value: [0, 1, 2].map(() => new THREE.Vector4()) }, uNight: { value: 0 }, uOld: { value: 0 }, uLamp: { value: [new THREE.Vector4(), new THREE.Vector4()] }, uLampC: { value: [new THREE.Vector3(), new THREE.Vector3()] }, ...wxU };      // uLamp: 暗い時に照らす明かり(night.js)
const SKY_GLSL = `
precision highp sampler3D;
uniform sampler3D uSky; uniform vec3 uSun,uSunE,uSkyE; uniform float uNight; uniform vec4 uLamp[2]; uniform vec3 uLampC[2]; uniform vec4 uOver[3];      // uSunE:海面での太陽の照度  uSkyE:空からの照度
vec4 skyParts(vec3 d,float alt,out vec3 mie){
  float el=asin(clamp(d.y,-1.,1.)),v=.5+.5*sign(el)*sqrt(abs(el)/1.570796),u=acos(clamp(dot(normalize(d.xz+vec2(1e-6)),normalize(uSun.xz)),-1.,1.))/3.141593;
  float a=clamp(sqrt(max(alt,0.)/12000.)*${SA - 1}.,0.,${SA - 1}.)+.5; vec2 q=vec2(mix(.5,${SU}.-.5,u)/${SU}.,mix(.5,${SV}.-.5,v)/${SV}.);
  mie=textureLod(uSky,vec3(q,(a+${SA}.)/${SA * 2}.),0.).rgb; return textureLod(uSky,vec3(q,a/${SA * 2}.),0.); }
float miePhase(float c){ const float g=${AIR.g}; return .1193662*(1.-g*g)/(2.+g*g)*(1.+c*c)/pow(1.+g*g-2.*g*c,1.5); }
${WX_GLSL}
vec3 skyAlt(vec3 d,float alt){ vec3 m,c=skyParts(d,alt,m).rgb; c+=m*miePhase(dot(d,uSun))*(1.-.5*uNight); if(uWx.x>0.&&alt<uWx.y) c=mix(c,wxCeil(d),uWx.x); return c; }
vec3 skyColor(vec3 d){ return skyAlt(d,cameraPosition.y); }
vec3 hazeColor(vec3 d){ vec3 h=normalize(vec3(d.x,.004,d.z)),m,c=skyParts(h,cameraPosition.y,m).rgb; c+=m*miePhase(dot(normalize(vec3(d.x,min(d.y,.02),d.z)),uSun))*(1.-.5*uNight); return uWx.w>0.?mix(c,wxCeil(h),uWx.w):c; }
vec3 airLoss(vec3 a,vec3 b){                           // a から b までの空気の透過率
  float L=distance(a,b)*.001,ya=max(a.y,0.)*.001,yb=max(b.y,0.)*.001,dy=yb-ya; vec2 H=vec2(${AIR.HR}.,${AIR.HM}),m=abs(dy)<.002?exp(-ya/H):(exp(-ya/H)-exp(-yb/H))*H/dy;
  return exp(-L*(vec3(${AIR.R.join(',')})*m.x+${(AIR.M + AIR.Ma).toFixed(5)}*m.y)); }
/* カメラから p までの空気。T: 透ける割合  H: 足す色。天気(weather.js)もここで重なる */
void airTo(vec3 p,out vec3 T,out vec3 H){ T=airLoss(cameraPosition,p); H=hazeColor(normalize(p-cameraPosition))*(1.-T); vec4 k=wxTo(p); T*=k.a; H=H*k.a+k.rgb; }
/* 太陽との間を横切る機体の影。uOver: [0] 中心と、影の濃さ  [1] 機首の向きと長さ  [2] 右の翼の向きと翼の幅。形は、胴、翼、尾翼の3つの帯 */
float overShade(vec3 p){ if(uOver[0].w<=0.) return 1.; vec3 f=uOver[1].xyz,r=uOver[2].xyz,n=cross(r,f),d=uOver[0].xyz-p; float k=dot(uSun,n); if(abs(k)<.05) return 1.; float t=dot(d,n)/k; if(t<4.) return 1.; vec3 q=p+uSun*t-uOver[0].xyz; float L=uOver[1].w*.5,B=uOver[2].w*.5,x=dot(q,f)/L,z=abs(dot(q,r)),s=.16+t*.0012;
  float a=max(abs(x)-1.,0.)*L+max(z-L*.13*sqrt(max(0.,1.-x*x*.8)),0.),b=max(z-B,0.)+max(abs(x*L-L*.16+z*.06)-mix(L*.30,L*.13,z/B),0.),c=max(z-B*.36,0.)+max(abs(x*L+L*.84)-L*.11,0.); return 1.-uOver[0].w*smoothstep(s,0.,min(a,min(b,c))); }
vec3 throughAir(vec3 c,vec3 p){ vec3 T,H; airTo(p,T,H); return c*T+H; }`;

/* ---------- 雲の体積 ---------- */
const CV = { X: 256, Y: 48, Z: 256, V: 96, B: 1000, SIG: .034 }; CV.L = CV.X * CV.V; CV.T = CV.B + CV.Y * CV.V;
const cloudD = e => e < 100 ? (e - 100) * 3.2 : (e - 100) * 10;                // 8bit の値 → 雲の表面までの距離(内側が負)
function readVolume(im) {                     // 8×6 に並べた断面の画像を体積に戻す
  const { X, Y, Z } = CV, c = document.createElement('canvas'); c.width = X * 8; c.height = Z * 6; const q = c.getContext('2d', { willReadFrequently: true }); q.drawImage(im, 0, 0); const px = q.getImageData(0, 0, c.width, c.height).data, E = new Uint8Array(X * Y * Z);
  for (let j = 0; j < Y; j++) { const ox = (j % 8) * X, oy = (j >> 3) * Z; for (let k = 0; k < Z; k++) { let s = ((oy + k) * c.width + ox) * 4, d = (k * Y + j) * X; for (let i = 0; i < X; i++, s += 4) E[d++] = px[s]; } } return E;
}
function lightVolume(E, thin = 0) {                     // 太陽と空の光がどこまで届くか。粗い格子で上から順に積む
  const { X, Y, V, SIG } = CV, n = X / 2, N = n * n, D = new Float32Array(N * Y), K = new Float32Array(256); for (let e = 0; e < 256; e++) K[e] = clamp(-(cloudD(e) + thin) / 110 + .12, 0, 1) * SIG / 4;
  for (let j = 0; j < Y; j++) for (let k = 0; k < n; k++) for (let i = 0; i < n; i++) { const p = (k * 2 * Y + j) * X + i * 2, q = p + Y * X; D[j * N + k * n + i] = K[E[p]] + K[E[p + 1]] + K[E[q]] + K[E[q + 1]]; }
  const at = (F, o, x, z) => { const i = Math.floor(x), k = Math.floor(z), a = x - i, b = z - k, i0 = i & (n - 1), i1 = (i + 1) & (n - 1), k0 = o + (k & (n - 1)) * n, k1 = o + ((k + 1) & (n - 1)) * n; return (F[k0 + i0] * (1 - a) + F[k0 + i1] * a) * (1 - b) + (F[k1 + i0] * (1 - a) + F[k1 + i1] * a) * b; };
  const any = Array.from({ length: Y }, (_, j) => { for (let q = j * N; q < (j + 1) * N; q++) if (D[q] > 0) return 1; return 0; });      // 雲のない段は飛ばす
  const sweep = d => { const F = new Float32Array(N * Y), sx = d[0] / d[1] / 2, sz = d[2] / d[1] / 2, m = Math.max(1, Math.ceil(Math.hypot(sx, sz) * 1.2)), ds = V / d[1] / m; let seen_ = 0; for (let j = Y - 2; j >= 0; j--) { const a = any[j], b = any[j + 1]; seen_ |= a | b; if (!seen_) continue; const o = j * N, o1 = o + N; for (let k = 0; k < n; k++) for (let i = 0; i < n; i++) { let t = 0; if (a | b) for (let s = 0; s < m; s++) { const f = (s + .5) / m, x = i + sx * f, z = k + sz * f; t += (a ? at(D, o, x, z) * (1 - f) : 0) + (b ? at(D, o1, x, z) * f : 0); } F[o + k * n + i] = t * ds + at(F, o1, i + sx, k + sz); } } return F; };
  const sun = sweep([SUN.x, Math.max(.09, SUN.y), SUN.z]), sky = [[0, 1, 0], [.8, .6, 0], [-.8, .6, 0], [0, .6, .8], [0, .6, -.8]].map(sweep), lit = new Uint8Array(N * Y * 2);
  for (let j = 0; j < Y; j++) for (let k = 0; k < n; k++) for (let i = 0; i < n; i++) { const q = j * N + k * n + i, p = ((k * Y + j) * n + i) * 2; lit[p] = 255 * Math.exp(-sun[q] * .15); let s = 0; for (const F of sky) s += Math.exp(-F[q] * .30); lit[p + 1] = 51 * s; }
  const shade = new Uint8Array(X * X); for (let k = 0; k < X; k++) for (let i = 0; i < X; i++) shade[k * X + i] = 255 * Math.exp(-at(sun, 2 * N, (i - .5) / 2, (k - .5) / 2) * .55);        // 地面に落ちる影(高さ 1240m の面で見た濃さ)
  return { lit, shade };
}
function makeClouds(tex) {
  const { X, Y, Z, V, B } = CV, n = X / 2, E = readVolume(tex.cloud.image), T3 = (d, x, y, z, f) => { const t = new THREE.Data3DTexture(d, x, y, z); t.format = f; t.type = THREE.UnsignedByteType; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapR = THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping; t.unpackAlignment = 1; t.needsUpdate = true; return t; };
  const vol = T3(E, X, Y, Z, THREE.RedFormat), lit = T3(new Uint8Array(n * Y * n * 2), n, Y, n, THREE.RGFormat), sh = new THREE.DataTexture(new Uint8Array(X * X), X, X, THREE.RedFormat); sh.wrapS = sh.wrapT = THREE.RepeatWrapping; sh.minFilter = sh.magFilter = THREE.LinearFilter; sh.unpackAlignment = 1;
  let det; { const c = document.createElement('canvas'); c.width = 512; c.height = 1024; const q = c.getContext('2d', { willReadFrequently: true }); q.drawImage(tex.billow.image, 0, 0); const px = q.getImageData(0, 0, 512, 1024).data, d = new Uint8Array(64 ** 3 * 2); for (let c_ = 0; c_ < 2; c_++) for (let k = 0; k < 64; k++) for (let j = 0; j < 64; j++) for (let i = 0; i < 64; i++) d[((k * 64 + j) * 64 + i) * 2 + c_] = px[((c_ * 512 + (k >> 3) * 64 + j) * 512 + (k & 7) * 64 + i) * 4]; det = T3(d, 64, 64, 64, THREE.RGFormat); det.wrapT = THREE.RepeatWrapping; det.minFilter = THREE.LinearMipmapLinearFilter; det.generateMipmaps = true; }
  const done = new Map(), relight = (thin = WX.S.now.thin) => { out.thin = thin; const k = [SUN.x, SUN.y, SUN.z].map(v => v.toFixed(4)).join() + '/' + thin, r = done.get(k) || lightVolume(E, thin); done.delete(k); done.set(k, r); if (done.size > 5) done.delete(done.keys().next().value); lit.image.data = r.lit; lit.needsUpdate = true; sh.image.data = r.shade; sh.needsUpdate = true; };
  const out = { vol, lit, det, shade: sh, relight, thin: 0,
    /* p から雲の殻までの距離(中が負)。見えている雲は、ここから 100m ほどまで膨らむ */
    gap: p => { const W = WX.S.now, q = [p[0] / V - .5, (p[1] - B - W.lift) / V - .5, p[2] / V - .5], b = q.map(Math.floor), f = q.map((v, i) => v - b[i]); if (b[1] < 0 || b[1] >= Y - 1) return 999; let s = 0; for (let m = 0; m < 8; m++) s += (m & 1 ? f[0] : 1 - f[0]) * (m & 2 ? f[1] : 1 - f[1]) * (m & 4 ? f[2] : 1 - f[2]) * cloudD(E[((b[2] + (m >> 2) & Z - 1) * Y + b[1] + (m >> 1 & 1)) * X + (b[0] + (m & 1) & X - 1)]); return s + W.thin; }, inside: p => clamp(-out.gap(p) / 90 + .1, 0, 1),
    sunlit: p => { const L = WX.S.now.lift, j = Math.floor((p[1] - B - L) / V); if (j >= Y) return 1; const k = Math.max(0, j), t = (B + L + V / 2 - p[1]) / SUN.y, x = j < 0 ? p[0] + SUN.x * t : p[0], z = j < 0 ? p[2] + SUN.z * t : p[2]; return Math.pow(Math.max(.004, lit.image.data[(((Math.floor(z / V / 2) & n - 1) * Y + k) * n + (Math.floor(x / V / 2) & n - 1)) * 2] / 255), 3.7); } };        // その場所に日が当たっているか(0..1)
  relight(0); return out;
}
