'use strict';
/* ==================================================================
   冬の山と雲海。1952年1月15日の朝、승호리 の鉄橋から강릉へ帰る道の途中、남강 をさかのぼった所(北緯 39.11、東経 127.0)
   高さは Copernicus DEM(30m)。横を 0.72 倍、縦を 1.25 倍にし、川に沿って谷を1本だけ、飛べる広さに整えてある
   日の当たる所、空の見える割合、雪からの照り返し、木の場所、雲海の光は、その時刻の太陽(方位 125.5、高度 7.7)で前もって計算してある(tools/land)。だから太陽は動かせない
     PEAKS.load()             war/ の絵を読む
     PEAKS.world(few, clouds) makeWorld(world.js)と同じ形の物を返す
     PEAKS.at(s)              谷の道。入口からの距離 s[m] の、川の上の点 p と、向き f、右 r
     PEAKS.near(p)            点 p にいちばん近い道の s と、横のずれ d
     PEAKS.gap(k)             雲海の切れ目(谷の上)の開き具合
   ================================================================== */
const PEAKS = (() => {
const N = 1024, C = 10, X0 = 250, Z0 = -350, LO = 250, STEP_H = .25, FC = 64, FLO = 620, FSTEP = .5, HALF = N * C / 2, FHALF = N * FC / 2;
const SEA = { base: 900, amp: 405, deep: 190 };          // 雲海の底、盛り上がりの大きさ、底から下の厚み(m)
let H = null, F = null, sunH = null, road = [], M = {}, uni = null, group = null; const SN = 256, SC = 40;

/* ---------- 絵を数に戻す ---------- */
const drawn = async (name, o = { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }) => { const b = await fetchFile('war/' + name); try { return await createImageBitmap(b, o); } catch { const im = new Image(); im.src = URL.createObjectURL(b); await im.decode(); return im; } };
async function bits(name) {
  const im = await drawn(name), c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0); const d = x.getImageData(0, 0, c.width, c.height).data; im.close?.(); return d;
}
async function sheet(name, wrap) {
  const t = new THREE.Texture(await drawn(name)); t.flipY = false; t.colorSpace = THREE.NoColorSpace; t.wrapS = t.wrapT = wrap ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; t.needsUpdate = true; return t;
}
/* 標高は 16bit の灰色の PNG。canvas で読み戻すと、追跡よけに値を揺らすブラウザ(iPhone など)で山がとげだらけになるので、中身を自分でほどく */
async function tall(name) {
  const b = await (await fetchFile('war/' + name)).arrayBuffer(), V = new DataView(b), Z = []; let p = 8, w = 0, h = 0; while (p < b.byteLength) { const n = V.getUint32(p), k = V.getUint32(p + 4); if (k === 0x49484452) { w = V.getUint32(p + 8); h = V.getUint32(p + 12); } else if (k === 0x49444154) Z.push(new Uint8Array(b, p + 8, n)); p += n + 12; }
  const d = new Uint8Array(await new Response(new Blob(Z).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer()), L = w * 2, o = new Uint16Array(w * h); let up = new Uint8Array(L), at = new Uint8Array(L), q = 0;
  for (let y = 0; y < h; y++) {
    const f = d[q++]; for (let x = 0; x < L; x++) { const a = x > 1 ? at[x - 2] : 0, u = up[x], c = x > 1 ? up[x - 2] : 0; let v = 0; if (f === 1) v = a; else if (f === 2) v = u; else if (f === 3) v = a + u >> 1; else if (f === 4) { const e = a + u - c, i = Math.abs(e - a), j = Math.abs(e - u), k = Math.abs(e - c); v = i <= j && i <= k ? a : j <= k ? u : c; } at[x] = d[q++] + v; }
    for (let x = 0, i = y * w; x < w; x++, i++) o[i] = at[x * 2] << 8 | at[x * 2 + 1]; [up, at] = [at, up];
  } return o;
}
async function load() {
  const [tr, h, m, f, l, fl, dt, sea, way] = await Promise.all([bits('tree.webp'), tall('hill.png'), bits('hill_m.webp'), tall('range.png'), sheet('hill_l.webp'), sheet('range_l.webp'), sheet('rock.webp', 1), sheet('sea.webp', 1), fetchFile('war/path.json').then(async b => JSON.parse(await b.text()))]);
  H = new Float32Array(N * N); F = new Float32Array(N * N); for (let i = 0; i < N * N; i++) { H[i] = LO + h[i] * STEP_H; F[i] = FLO + f[i] * FSTEP; }
  M = { mask: m, l, fl, dt, sea, tr: leaves(tr) }; airU.uSeaT.value = sea; coarse(sea.image); lay(way.path); shadeLine(); groundAt = ground; HILL = 2400;
}

/* 縦に4枚並んだ灰色の絵(形、明るさ、雪、横向き)を、1枚の4色に */
function leaves(d) { const w = 1024, h = 256, o = new Uint8Array(w * h * 4); for (let i = 0; i < w * h; i++) { o[i * 4] = d[(i + w * h) * 4]; o[i * 4 + 1] = d[(i + w * h * 2) * 4]; o[i * 4 + 2] = d[(i + w * h * 3) * 4]; o[i * 4 + 3] = d[i * 4]; } const t = new THREE.DataTexture(o, w, h, THREE.RGBAFormat); t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 2; t.needsUpdate = true; return t; }

/* ---------- 高さ ---------- */
const mix4 = (A, n, u, v) => { const j = u < 0 ? 0 : u > n - 1.001 ? n - 1.001 : u, i = v < 0 ? 0 : v > n - 1.001 ? n - 1.001 : v, j0 = j | 0, i0 = i | 0, a = j - j0, b = i - i0, q = i0 * n + j0; return (A[q] * (1 - a) + A[q + 1] * a) * (1 - b) + (A[q + n] * (1 - a) + A[q + n + 1] * a) * b; };
const ground = (x, z) => { const u = (x - X0) / C + N / 2 - .5, v = (z - Z0) / C + N / 2 - .5; return u > 0 && v > 0 && u < N - 1 && v < N - 1 ? mix4(H, N, u, v) : mix4(F, N, (x - X0) / FC + N / 2 - .5, (z - Z0) / FC + N / 2 - .5); };
/* 日の光が届くいちばん低い高さ。太陽の側から順に、影の線を下ろしていく */
function shadeLine() {
  const t = Math.tan(7.7 * Math.PI / 180), k = .581 / .814, d = SC * Math.hypot(1, k) * t; sunH = new Float32Array(SN * SN); const at = (i, j) => j > SN - 1 || i > SN - 2 ? -1e4 : sunH[i * SN + j];
  for (let i = SN - 1; i >= 0; i--) for (let j = SN - 1; j >= 0; j--) sunH[i * SN + j] = Math.max(ground(X0 + (j + .5 - SN / 2) * SC, Z0 + (i + .5 - SN / 2) * SC), at(i, j + 1) * (1 - k) + at(i + 1, j + 1) * k - d);
}
const sunlit = p => { const u = (p[0] - X0) / SC + SN / 2 - .5, v = (p[2] - Z0) / SC + SN / 2 - .5; if (u < 1 || v < 1 || u > SN - 2 || v > SN - 2) return 1; return smooth((p[1] - mix4(sunH, SN, u, v) + 8) / 46); };

/* ---------- 谷の道 ---------- */
const GAP = 40;
function lay(P) { road = P.map(([x, z, y]) => ({ p: [x, y, z] })); road.forEach((q, i) => { const a = road[Math.max(0, i - 1)].p, b = road[Math.min(road.length - 1, i + 1)].p; q.f = norm([b[0] - a[0], 0, b[2] - a[2]]); q.r = cross(q.f, UP); q.s = i * GAP; }); }
function at_(s) { const u = clamp(s / GAP, 0, road.length - 1.001), i = u | 0, k = u - i, a = road[i], b = road[i + 1], f = norm(add(mul(a.f, 1 - k), mul(b.f, k))); return { p: add(mul(a.p, 1 - k), mul(b.p, k)), f, r: cross(f, UP), s }; }
function near_(p, from = 0) { let b = 1e18, k = 0; const i0 = Math.max(0, (from / GAP | 0) - 12), i1 = from ? Math.min(road.length, i0 + 48) : road.length; for (let i = i0; i < i1; i++) { const q = road[i].p, d = (q[0] - p[0]) ** 2 + (q[2] - p[2]) ** 2; if (d < b) { b = d; k = i; } } const q = road[k], d = [p[0] - q.p[0], 0, p[2] - q.p[2]]; return { s: q.s + dot(d, q.f), d: dot(d, q.r), y: q.p[1] }; }

/* ---------- 面を張る。平らな所は大きく、起伏のある所は細かい三角形で(RTIN)。動かさない1枚なので、稜線が揺れない ---------- */
/* big: 平らな所でも、これより長い辺(マス)は割る。霞を頂点で計算しているので、大きすぎる三角形では海の明るさがずれる */
function net(get, tol, keep, big) {
  const s = N, n = N + 1, E = new Float32Array(n * n), Z = new Float32Array(n * n); for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) Z[i * n + j] = get(j < N ? j : N - 1, i < N ? i : N - 1);
  const T = s * s * 2 - 2, P = T - s * s; for (let i = T - 1; i >= 0; i--) {
    let id = i + 2, ax = 0, ay = 0, bx = 0, by = 0, cx = 0, cy = 0; if (id & 1) bx = by = cx = s; else ax = ay = cy = s; while ((id >>= 1) > 1) { const mx = ax + bx >> 1, my = ay + by >> 1; if (id & 1) { bx = ax; by = ay; ax = cx; ay = cy; } else { ax = bx; ay = by; bx = cx; by = cy; } cx = mx; cy = my; }
    const m = (ay + by >> 1) * n + (ax + bx >> 1); let e = Math.abs((Z[ay * n + ax] + Z[by * n + bx]) / 2 - Z[m]) / tol(ax + bx >> 1, ay + by >> 1); if (i < P) { const l = E[(ay + cy >> 1) * n + (ax + cx >> 1)], r = E[(by + cy >> 1) * n + (bx + cx >> 1)]; if (l > e) e = l; if (r > e) e = r; } if (big && e <= 1 && Math.abs(ax - bx) + Math.abs(ay - by) > big(ax + bx >> 1, ay + by >> 1)) e = 1.01; if (e > E[m]) E[m] = e;
  }
  const id = new Int32Array(n * n).fill(-1), V = [], G = 8, B = Array.from({ length: G * G }, () => []), v = (x, y) => { const q = y * n + x; if (id[q] < 0) { id[q] = V.length / 3; V.push(x, Z[q], y); } return id[q]; };
  const cut = (ax, ay, bx, by, cx, cy) => { const mx = ax + bx >> 1, my = ay + by >> 1; if (Math.abs(ax - cx) + Math.abs(ay - cy) > 1 && E[my * n + mx] > 1) { cut(cx, cy, ax, ay, mx, my); cut(bx, by, cx, cy, mx, my); return; } if (keep && !keep(ax, ay, bx, by, cx, cy)) return; const g = Math.min(G - 1, (ay + by + cy) / 3 / s * G | 0) * G + Math.min(G - 1, (ax + bx + cx) / 3 / s * G | 0); B[g].push(v(ax, ay), v(bx, by), v(cx, cy)); };
  cut(0, 0, s, s, s, 0); cut(s, s, 0, 0, 0, s); return { V, B, n };
}
function meshes({ V, B }, cell, half, mat, into, skirt, ox = X0, oz = Z0) {
  const P = new Float32Array(V.length), lo = 1e9; for (let i = 0; i < V.length; i += 3) { P[i] = ox + (V[i] + .5) * cell - half; P[i + 1] = V[i + 1]; P[i + 2] = oz + (V[i + 2] + .5) * cell - half; } const pos = new THREE.BufferAttribute(P, 3); let tris = 0;
  for (const I of B) { if (!I.length) continue; const g = new THREE.BufferGeometry(), a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9]; if (skirt) hem(I, V, P, skirt); for (const q of I) for (let c = 0; c < 3; c++) { const x = P[q * 3 + c]; if (x < a[c]) a[c] = x; if (x > b[c]) b[c] = x; } g.setAttribute('position', pos); g.setIndex(new THREE.BufferAttribute(P.length / 3 > 65535 ? new Uint32Array(I) : new Uint16Array(I), 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / 2 + 40); const m = new THREE.Mesh(g, mat); m.matrixAutoUpdate = false; m.renderOrder = 1; into.add(m); tris += I.length / 3; }
  void lo; return tris;
}
const hem = () => {};

/* 傾きと、木、氷を1枚に。光の計算が細かい段にならないよう、半精度の小数で持つ */
function slopes(A, cell, tree) {
  const d = new Uint16Array(N * N * 4), h = THREE.DataUtils.toHalfFloat, at = (i, j) => A[(i < 0 ? 0 : i > N - 1 ? N - 1 : i) * N + (j < 0 ? 0 : j > N - 1 ? N - 1 : j)];
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const x = (at(i, j - 1) - at(i, j + 1)) / (2 * cell), z = (at(i - 1, j) - at(i + 1, j)) / (2 * cell), k = 1 / Math.sqrt(x * x + z * z + 1), q = (i * N + j) * 4; d[q] = h(x * k); d[q + 1] = h(z * k); d[q + 2] = h(tree ? tree[q] / 255 : 0); d[q + 3] = h(tree ? tree[q + 1] / 255 : 0); }
  const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat, THREE.HalfFloatType); t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}

const VS = `uniform vec3 uEye; varying vec3 vW,vT,vH; ${SKY_GLSL}
  void main(){ vW=position; vec2 d=vW.xz-uEye.xz; vec3 V=vW-cameraPosition; vT=airLoss(cameraPosition,vW); vH=hazeColor(normalize(V))*(1.-vT); gl_Position=projectionMatrix*viewMatrix*vec4(vW.x,vW.y-dot(d,d)/12742000.,vW.z,1.); }`;
const FS = `uniform sampler2D uNm,uLm,uDt,uNoise; uniform vec4 uOrg; uniform float uTime; varying vec3 vW,vT,vH; ${SKY_GLSL}
  /* 10m ごとの点を、3次の曲線でなめらかにつなぐ。直線でつなぐと、足元の雪で光の縁が多角形に見える */
  vec4 cub(sampler2D t,vec2 u){ vec2 n=vec2(${N}.),p=u*n+.5,i=floor(p),f=p-i,o=1.-f,w0=o*o*o/6.,w1=(4.-6.*f*f+3.*f*f*f)/6.,w3=f*f*f/6.,g=w0+w1,h=1.-g,a=(i-1.5+w1/g)/n,b=(i+.5+w3/h)/n; return g.y*(g.x*textureLod(t,a,0.)+h.x*textureLod(t,vec2(b.x,a.y),0.))+h.y*(g.x*textureLod(t,vec2(a.x,b.y),0.)+h.x*textureLod(t,b,0.)); }
  void main(){
    vec3 V=vW-cameraPosition; float D=length(V); V/=D; vec2 uv=(vW.xz-uOrg.xy)/uOrg.z+.5; vec4 nm=texture2D(uNm,uv); vec3 lm=texture2D(uLm,uv).rgb;
    float k1=exp(-D/6500.),k2=exp(-D/1500.),k3=exp(-D/380.),kn=smoothstep(1250.,850.,D); vec4 n1=texture2D(uNoise,vW.xz/1900.),n2=texture2D(uNoise,vW.xz/470.+.37),n3=texture2D(uNoise,vec2(vW.z,-vW.x)/61.+.13);
    if(kn>0.&&uOrg.z<20000.){ nm=mix(nm,cub(uNm,uv),kn); lm=mix(lm,cub(uLm,uv+(n3.ag-.5)*vec2(.0016,.0009)).rgb,kn); }
    vec3 N=vec3(nm.r,0.,nm.g); N.y=sqrt(max(.05,1.-dot(N.xz,N.xz))); vec3 w=abs(N); w=w*w*w; w/=w.x+w.y+w.z;
    /* 岩と雪の細かな起伏。急な所では横から貼り、縦に伸びないようにする */
    vec3 dx=texture2D(uDt,vW.zy/310.).rgb,dz=texture2D(uDt,vW.xy/310.+.4).rgb,dy=texture2D(uDt,vW.xz/310.+.7).rgb, d=dx*w.x+dz*w.z+dy*w.y; vec3 B=(vec3(0.,dx.g-.5,dx.r-.5)*w.x+vec3(dz.r-.5,dz.g-.5,0.)*w.z+vec3(dy.r-.5,0.,dy.g-.5)*w.y)*k1;
    if(k2>.04){ vec3 ex=texture2D(uDt,vW.zy/67.).rgb,ez=texture2D(uDt,vW.xy/67.+.4).rgb,ey=texture2D(uDt,vW.xz/67.+.7).rgb,e=ex*w.x+ez*w.z+ey*w.y; B+=(vec3(0.,ex.g-.5,ex.r-.5)*w.x+vec3(ez.r-.5,ez.g-.5,0.)*w.z+vec3(ey.r-.5,0.,ey.g-.5)*w.y)*k2*.9; d.b=mix(d.b,e.b,.45*k2); }
    if(k3>.05){ vec3 ex=texture2D(uDt,vW.zy/15.).rgb,ez=texture2D(uDt,vW.xy/15.+.4).rgb,ey=texture2D(uDt,vW.xz/15.+.7).rgb; B+=(vec3(0.,ex.g-.5,ex.r-.5)*w.x+vec3(ez.r-.5,ez.g-.5,0.)*w.z+vec3(ey.r-.5,0.,ey.g-.5)*w.y)*k3*.7; d.b=mix(d.b,(ex*w.x+ez*w.z+ey*w.y).b,.30*k3); }
    float st=1.-N.y, rk=smoothstep(-.045,.055,st-.345+(d.b-.5)*.30+(n2.a-.5)*.16+(n1.a-.5)*.10)*(1.-nm.a);       // 岩の見える所
    float ledge=smoothstep(.60,.78,d.b+B.y*.8)*smoothstep(.62,.40,st); rk*=1.-ledge*.75;
    vec3 rock=mix(vec3(.060,.054,.052),vec3(.205,.178,.152),clamp(d.b*1.1-.12+(n2.a-.5)*.5,0.,1.)), snow=vec3(.80,.835,.88)*(.95+.10*n2.a), A=mix(snow,rock,rk);
    float can=texture2D(uNoise,vW.xz/212.).b,tr=nm.b*(1.-rk*.75),tk=smoothstep(.98-tr*.86,1.16-tr*.86,can+.22*(n2.a-.5)+.10*(n3.a-.5))*.80; tk=mix(tr*.50,tk,smoothstep(.10,.55,k1))*smoothstep(240.,1100.,D); A=mix(A,mix(vec3(.050,.052,.046),vec3(.150,.146,.140),.30+.5*n3.a),tk);     // 冬の木。遠くでは、雪の上の暗い粒
    float gr=smoothstep(.10,.75,tr)*(1.-tk); A*=1.-gr*(.34+.30*smoothstep(.35,.65,n3.a)); vec2 sd=normalize(uSun.xz); float ts=texture2D(uNoise,vec2(dot(vW.xz,vec2(-sd.y,sd.x))/47.,dot(vW.xz,sd)/620.)).b; ts=1.-gr*.80*mix(.5,smoothstep(.40,.60,ts),k2);      // 林の下の暗さと、雪に長く伸びる木の影
    N=normalize(N+B*mix(.62,2.3,rk)*(1.-nm.a)); float nl=dot(N,uSun),sun=lm.r*ts*mix(max(nl,0.),max((nl+.16)/1.16,0.),(1.-rk)*.5);
    vec3 E=uSunE*sun, K=uSkyE*lm.g*(.60+.40*N.y), R=uSunE*vec3(1.,.84,.62)*lm.b*lm.b*.62; vec3 c=A*.3183*(E+K+R);
    float s=max(dot(V,uSun),0.); c+=uSunE*lm.r*(1.-rk)*(1.-tk)*(.030*pow(s,5.)*(1.-abs(dot(N,V)))+.012*smoothstep(.70,.96,n3.a)*k3*pow(max(dot(reflect(V,N),uSun),0.),8.)*9.);      // 逆光の雪の縁と、近くのきらめき
    if(nm.a>.02){                                      // 凍った川。雪が吹き寄せられ、磨かれた氷がのぞく
      vec2 q=vW.xz; vec4 g=texture2D(uNoise,q/330.+.2),g2=texture2D(uNoise,q/73.); float ice=nm.a*smoothstep(.02,.32,nm.a)*smoothstep(.44,.60,g.a*.62+g2.a*.38+.02*sin(q.x*.05)); vec3 I=vec3(.125,.185,.225)*(.75+.5*g2.a); I=mix(I,vec3(.55,.62,.68),smoothstep(.035,.0,abs(g2.b-.42))*.35);
      vec3 M=normalize(vec3((g.r-.5)*.05+(g2.r-.5)*.03,1.,(g.g-.5)*.05+(g2.g-.5)*.03)),r=reflect(V,M); r.y=abs(r.y)+.02; float f=.04+.96*pow(1.-max(dot(M,-V),0.),5.); vec3 z=I*.3183*(uSunE*uSun.y*lm.r+uSkyE*lm.g)+skyAlt(normalize(r),400.)*f*mix(.45,1.,lm.g)+uSunE*lm.r*f*3.*pow(max(dot(normalize(r),uSun),0.),420.); c=mix(c,z,ice); }
    vec4 x=wxTo(vW); gl_FragColor=vec4((c*vT+vH)*x.a+x.rgb,1.);
  }`;

/* ---------- 谷の木。目の高さを飛び過ぎて、速さを見せる。1本は、こちらを向く1枚の板 ---------- */
const TREE_VS = `attribute vec4 aA; attribute vec2 aB; uniform vec3 uEye; uniform sampler2D uLm; uniform vec4 uOrg; varying vec2 vU; varying vec4 vL; varying vec3 vK,vT,vH; ${SKY_GLSL}
  void main(){ vec3 d=aA.xyz-uEye; float D=length(d),g=smoothstep(1700.,1250.,D); if(g<=.01){ gl_Position=vec4(2.,2.,2.,1.); return; } vec2 r=normalize(vec2(-d.z,d.x)+1e-4); float h=aA.w*g,m=aB.y<.5?-1.:1.; vec3 P=aA.xyz+vec3(r.x*position.x*h*.25,position.y*h-h*.02,r.y*position.x*h*.25);
    vU=vec2((position.x*m*.496+.5+aB.x)/8.,1.-position.y); vec3 l=texture2D(uLm,(aA.xz-uOrg.xy)/uOrg.z+.5).rgb; float sd=dot(r,normalize(uSun.xz)),bk=dot(normalize(d.xz),normalize(uSun.xz)); vL=vec4(l.r*(.55+.45*position.y),sd*m,bk,aB.x>4.5?-1.:fract(aB.y*7.)); vK=.3183*(uSkyE*l.g*(.50+.45*position.y)+uSunE*vec3(1.,.84,.62)*l.b*l.b*.55); vT=airLoss(cameraPosition,P); vH=hazeColor(normalize(P-cameraPosition))*(1.-vT); vec2 e=P.xz-uEye.xz; gl_Position=projectionMatrix*viewMatrix*vec4(P.x,P.y-dot(e,e)/12742000.,P.z,1.); }`;
/* 日は板の横向き(絵の3色目)と、逆光の時の縁で受ける */
const TREE_FS = few => `uniform sampler2D uTr; varying vec2 vU; varying vec4 vL; varying vec3 vK,vT,vH; ${SKY_GLSL} void main(){ vec4 c=texture2D(uTr,vU,-.4); float a=c.a,b=vL.w<-.5?1.:0.,q=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))); ${few ? 'if(a<mix(.34,.10+.62*q,b)) discard; a=1.;' : 'a=mix(clamp((a-.5)*1.25+.56,0.,1.),a*.92,b); if(a<.08) discard;'} float nx=c.b*2.-1.,edge=smoothstep(.42,.95,c.r),sun=vL.x*(max(0.,nx*vL.y*.85+.16-.42*vL.z)+max(0.,vL.z)*edge*(.42+.5*c.g)); vec3 A=mix(mix(mix(vec3(.066,.082,.060),vec3(.110,.106,.074),vL.w),vec3(.155,.135,.115),b)*(.45+1.5*c.r),vec3(.82,.855,.90)*(.62+.38*c.r),clamp(c.g*1.35-.04,0.,1.)); gl_FragColor=vec4(A*(vK*(.35+.75*c.r)+.3183*uSunE*sun)*vT+vH,a); }`;
/* lm 地面の光の絵  org その絵の [中心 x, 中心 z, 一辺]。ほかの土地(realm.js)でも使う */
const treeMat = (shared, lm, org, few) => new THREE.ShaderMaterial({ vertexShader: TREE_VS, fragmentShader: TREE_FS(few), uniforms: { ...shared, uTr: { value: M.tr }, uLm: { value: lm }, uOrg: { value: new THREE.Vector4(org[0], org[1], org[2], 0) } }, side: THREE.DoubleSide, alphaToCoverage: true });
/* 木の種類と高さ。同じ種類が、数十mの林になってまとまる  t その場所の木の濃さ */
const treeOf = (x, z, t, rnd) => { const kind = Math.sin(x / 210 + 1.7 * Math.sin(z / 260)) + Math.sin(z / 170 + x / 390) + (rnd() - .5) * 1.7, T = kind > .35 ? rnd() * 3 | 0 : kind > -.45 ? 3 + (rnd() * 2 | 0) : 5 + (rnd() * 3 | 0); return [(T < 3 ? 7 + 8 * rnd() * rnd() + 3 * rnd() : T < 5 ? 6 + 5 * rnd() : 7 + 5 * rnd()) * (.72 + .42 * t), T, rnd()]; };
/* B: 区画ごとの [x, y, z, 高さ, 種類, 乱数, …] の並び。区画ごとに1つの網にする */
function plant(B, mat, into) {
  const base = new THREE.PlaneGeometry(2, 1); base.translate(0, .5, 0);
  for (const L of B) { if (!L?.length) continue; const m = L.length / 6, a = new Float32Array(m * 4), b = new Float32Array(m * 2), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < m; i++) { for (let c = 0; c < 4; c++) a[i * 4 + c] = L[i * 6 + c]; b[i * 2] = L[i * 6 + 4]; b[i * 2 + 1] = L[i * 6 + 5]; for (let c = 0; c < 3; c++) { const v = L[i * 6 + c]; if (v < lo[c]) lo[c] = v; if (v > hi[c]) hi[c] = v; } }
    const g = new THREE.InstancedBufferGeometry(); g.index = base.index; g.setAttribute('position', base.attributes.position); g.setAttribute('aA', new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute('aB', new THREE.InstancedBufferAttribute(b, 2)); g.instanceCount = m; g.boundingSphere = new THREE.Sphere(new THREE.Vector3((lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2), Math.hypot(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / 2 + 20); const o = new THREE.Mesh(g, mat); o.matrixAutoUpdate = false; o.renderOrder = 2; into.add(o); }
}
function woods(shared, few) {
  const rnd = seeded(1952), B = [], mat = treeMat(shared, M.l, [X0, Z0, HALF * 2], few); let n = 0;
  const step = few ? 10 : 7; for (let s = 200; s < 8300; s += step) { const q = at_(s), i = s / 620 | 0, L = B[i] || (B[i] = []); for (let d = -370; d < 370; d += step) { const u = d + (rnd() - .5) * step * 1.7, v = (rnd() - .5) * step * 1.7, x = q.p[0] + q.r[0] * u + q.f[0] * v, z = q.p[2] + q.r[2] * u + q.f[2] * v, j = Math.round((x - X0) / C + N / 2 - .5), k = Math.round((z - Z0) / C + N / 2 - .5); if (j < 2 || k < 2 || j > N - 3 || k > N - 3) continue; const o = (k * N + j) * 4, t = M.mask[o] / 255, ice = M.mask[o + 1] / 255; if (ice > .2 || rnd() > (t > .08 ? .05 + t * t * .72 : .004)) continue;
    const y = ground(x, z), sl = Math.hypot(H[k * N + j + 1] - H[k * N + j - 1], H[(k + 1) * N + j] - H[(k - 1) * N + j]) / (2 * C); if (sl > 1.2 || y > 1080) continue; L.push(x, y - .3, z, ...treeOf(x, z, t, rnd)); n++; } }
  plant(B, mat, group); return n;
}

/* ---------- 雲海(post.js の雲の絵の代わり) ---------- */
/* uSeaT: 高さ、日の光、空の光(tools/land/make_sea.py)  uSeaK: 底の高さ、盛り上がり、流れた時間、濃さ  uGap: 切れ目の端から端(x z x z)  uGapR: 切れ目の半分の幅、雲の底の下の厚み
   uSeaW: 高い空から広く見下ろす任務だけが使う。[6km ごとの繰り返しを崩すゆがみ(m), 切れ目の縁で雲がまばらになっていく幅(m), 縁の入り組み(m), 大きなむら] */
Object.assign(airU, { uSeaT: { value: null }, uSeaK: { value: new THREE.Vector4(SEA.base, SEA.amp, 0, .055) }, uGap: { value: new THREE.Vector4(-1545, -1420, 2390, 620) }, uGapR: { value: new THREE.Vector4(820, SEA.deep, 0, 0) }, uSeaW: { value: new THREE.Vector4(0, 1100, 0, 0) } });
const SEA_GLSL = `
  uniform sampler2D uSeaT; uniform vec4 uSeaK,uGap,uGapR,uSeaW; uniform sampler3D uDet;
  float seaGap(vec2 p){ vec2 a=uGap.xy,b=uGap.zw-a; float g=length(p-a-b*clamp(dot(p-a,b)/dot(b,b),0.,1.)); if(uSeaW.z>0.) g+=((textureLod(uSeaT,p/43000.+.11,4.).r-.42)+(textureLod(uSeaT,p/13000.+.57,3.).r-.42)*.45)*uSeaW.z; return g; }
  vec3 seaAt(vec2 p,float L){ vec2 q=p+uSeaK.z*vec2(5.,2.); if(uSeaW.x>0.) q+=(vec2(textureLod(uSeaT,q/29000.+.23,6.).r,textureLod(uSeaT,q.yx/31000.+.71,6.).r)-.42)*uSeaW.x; float l=max(0.,log2(L/5.86)),w=smoothstep(.40,.62,textureLod(uSeaT,q/47000.+.3,2.).r); vec3 a=mix(textureLod(uSeaT,q/6000.,l).rgb,textureLod(uSeaT,q/6000.+vec2(.37,.61),l).rgb,w),c=textureLod(uSeaT,q/21000.+.17,max(0.,l-1.8)).rgb; a.r=a.r*.80+(c.r-.45)*(.40+uSeaW.w)+.05; a.g*=mix(.70,1.12,c.g); return a; }`;
const seaFs = q => `precision highp float; ${RAY_GLSL} ${SKY_GLSL} ${SEA_GLSL}
  uniform vec2 uRes; uniform vec3 uJit; uniform float uPix; varying vec2 vU;
  float hg(float c,float g){ return .0795775*(1.-g*g)/pow(1.+g*g-2.*g*c,1.5); }
  void main(){
    vec2 uv=(gl_FragCoord.xy+uJit.xy)/uRes; vec3 rd=rayDir(uv),ro=uEye; vec2 e=.27/uRes; float z=max(max(texture2D(uDepth,vU+e).r,texture2D(uDepth,vU-e).r),max(texture2D(uDepth,vU+vec2(e.x,-e.y)).r,texture2D(uDepth,vU+vec2(-e.x,e.y)).r));
    float far=min(farOf(z,rd),90000.),Y1=uSeaK.x+uSeaK.y*1.02,Y0=uSeaK.x-uGapR.y-60.,a=(Y1-ro.y)/rd.y,b=(Y0-ro.y)/rd.y; if(abs(rd.y)<1e-4){ a=ro.y<Y1&&ro.y>Y0?-1.:9e5; b=9e5; } float t=max(0.,min(a,b)),t1=min(far,max(a,b)+(rd.y<0.?t*.25:0.)); gl_FragColor=vec4(0.,0.,1.,6e4); if(t>=t1&&!(rd.y<-.0012&&ro.y>9e2+uSeaK.x&&farOf(z,rd)>9e4)) return;
    float j=fract(52.9829189*fract(dot(gl_FragCoord.xy+uJit.z*5.588238,vec2(.06711056,.00583715)))),mu=dot(rd,uSun),T=1.,S=0.,A=0.,dm=0.,dw=0.,ph=.135+.66*hg(mu,.52)+.07*hg(mu,.86),in_=1.; t+=j*min(70.,t*.016+5.);
    for(int i=0;i<${q.steps + 14};i++){
      if(t>=t1||T<.02) break; vec3 p=ro+rd*t; vec2 o=p.xz-ro.xz; p.y+=dot(o,o)/12742000.; float L=max(1.,t*uPix); vec3 m=seaAt(p.xz,L); float g=seaGap(p.xz),fall=smoothstep(uGapR.x+uSeaW.y,uGapR.x,g),top=uSeaK.x+uSeaK.y*m.r-fall*560.,s=max(p.y-top,uSeaK.x-uGapR.y+50.*(m.r-.5)-p.y); s=max(s,(uGapR.x-g)*.8);
      float soft=9.+t*.0045,st=max(8.,t*.0125);
      if(s<soft+26.&&L<9.){ vec2 n=textureLod(uDet,p/310.+vec3(uSeaK.z*.004,0.,0.),log2(max(1.,L/4.))).rg; s+=((.52-n.r)*58.+(.5-n.g)*20.)*(1.-smoothstep(4.,9.,L)); if(L<2.6){ float h=textureLod(uDet,p/74.+.31,log2(max(1.,L/1.1))).r; s+=(.5-h)*17.*(1.-smoothstep(1.2,2.6,L)); } }
      if(s<soft){ if(in_>.5){ in_=0.; t-=st*.5*j; } st=max(7.,t*.0075); float d=smoothstep(soft,-soft,s),tr=exp(-d*uSeaK.w*st),dep=max(0.,top-p.y),w=(1.-tr)*T,lit=m.g*(.42*exp(-dep/34.)+.58*exp(-dep/150.)); S+=w*lit*ph*mix(1.,.45,fall*.5); A+=w*mix(.26,.86,m.b*m.b)*(.45+.55*exp(-dep/120.)); dm+=w*t; dw+=w; T*=tr; t+=st; }
      else t+=max(st,s/(max(-rd.y,0.)+.92));
    }
    if(T>.03&&rd.y<-.0012&&(t<t1||t1>=89000.)&&ro.y>uSeaK.x+uSeaK.y*.42){ float v_=-rd.y,q2=v_*v_-(ro.y-uSeaK.x-uSeaK.y*.42)/3185500.,k=q2>0.?6371000.*(v_-sqrt(q2)):9e9; if(k<min(farOf(z,rd),3.2e5)){      /* 地球の丸みに沿った雲の面 */ vec3 m=seaAt(ro.xz+rd.xz*k,k*uPix*2.); float q=T; if(uGapR.y<0.){ vec2 e=ro.xz+rd.xz*k; float g_=seaGap(e); q*=smoothstep(-40.,60.,uSeaK.y*m.r+uGapR.y-(uSeaW.z>0.?smoothstep(uGapR.x+uSeaW.y,uGapR.x,g_)*560.:0.))*smoothstep(uGapR.x,uGapR.x+900.,g_); } S+=q*m.g*ph; A+=q*mix(.26,.86,m.b*m.b); dm+=q*k; dw+=q; T-=q; } }      // 歩数が尽きた遠くは、平らな雲海として塗る
    T=T<.03?0.:T; gl_FragColor=vec4(S,A,T,dw>.002?dm/dw:6e4);
  }`;
/* 雲の面の高さ。画面の側(seaAt)と同じ式を、粗い絵で。潜る所、突き抜ける所、煙や音をここに合わせる */
let CO = null; const CN = 256;
function coarse(im) { try { const c = document.createElement('canvas'); c.width = c.height = CN; const x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, CN, CN); const d = x.getImageData(0, 0, CN, CN).data; CO = new Float32Array(CN * CN); for (let i = 0; i < CN * CN; i++) CO[i] = d[i * 4] / 255; } catch { CO = null; } }
const co = (u, v) => { u = (u - Math.floor(u)) * CN - .5; v = (v - Math.floor(v)) * CN - .5; const i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, q = (y, x) => CO[((y + CN) % CN) * CN + (x + CN) % CN]; return (q(j, i) * (1 - a) + q(j, i + 1) * a) * (1 - b) + (q(j + 1, i) * (1 - a) + q(j + 1, i + 1) * a) * b; };
const gapAt = (x, z) => { const g = airU.uGap.value, a = [g.x, g.y], b = [g.z - g.x, g.w - g.y], t = clamp(((x - a[0]) * b[0] + (z - a[1]) * b[1]) / (b[0] * b[0] + b[1] * b[1]), 0, 1); const d = Math.hypot(x - a[0] - b[0] * t, z - a[1] - b[1] * t), W = airU.uSeaW.value; return W.z > 0 && CO ? d + (co(x / 43000 + .11, z / 43000 + .11) - .42 + (co(x / 13000 + .57, z / 13000 + .57) - .42) * .45) * W.z : d; };
const topAt = (x, z) => { const k = airU.uSeaK.value, R = airU.uGapR.value.x, W = airU.uSeaW.value, fall = smooth((R + W.y - gapAt(x, z)) / W.y) * 560; if (!CO) return k.x + k.y * .42 - fall; let X = x + k.z * 5, Z = z + k.z * 2; if (W.x > 0) { const a = co(X / 29000 + .23, Z / 29000 + .23) - .42, b = co(Z / 31000 + .71, X / 31000 + .71) - .42; X += a * W.x; Z += b * W.x; } const w = smooth((co(X / 47000 + .3, Z / 47000 + .3) - .40) / .22), r = lerp(co(X / 6000, Z / 6000), co(X / 6000 + .37, Z / 6000 + .61), w) * .80 + (co(X / 21000 + .17, Z / 21000 + .17) - .45) * (.40 + W.w) + .05; return k.x + k.y * r - fall; };
/* 雲海の中にいる深さ(0〜1) */
const inSea = p => { const k = airU.uSeaK.value; return clamp(Math.min(topAt(p[0], p[2]) - p[1], p[1] - (k.x - SEA.deep), (gapAt(p[0], p[2]) - airU.uGapR.value.x) * .8) / 45, 0, 1); };

/* ---------- 組み立て ---------- */
function world_(few, clouds) {
  const noise = makeNoise(), dome = makeDome(noise); group = new THREE.Group(); group.userData.land = 1; group.add(dome); uni = airU; const shared = { ...airU, uEye: { value: new THREE.Vector3() }, uNoise: { value: noise }, uDt: { value: M.dt } };
  const stuff = (nm, lm, size) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: { ...shared, uNm: { value: nm }, uLm: { value: lm }, uOrg: { value: new THREE.Vector4(X0, Z0, size, 0) } } }), K = few ? 1.9 : 1;
  const ma = stuff(slopes(H, C, M.mask), M.l, HALF * 2), mb = stuff(slopes(F, FC), M.fl, FHALF * 2), dist = (x, y) => M.mask[(Math.min(N - 1, y) * N + Math.min(N - 1, x)) * 4 + 2] * 10;
  const a = net((j, i) => H[i * N + j], (x, y) => K * clamp(1.1 + (dist(x, y) - 350) / 380, 1.1, 7)), in_ = HALF / FC - 1.5, c = N / 2 - .5, inside = (x, y) => Math.abs(x - c) < in_ && Math.abs(y - c) < in_;
  const b = net((j, i) => F[i * N + j], (x, y) => { const r = Math.hypot(x - c, y - c) * FC; return K * clamp(9 + (r - 5000) * .0022, 9, 70); }, (ax, ay, bx, by, cx, cy) => !(inside(ax, ay) && inside(bx, by) && inside(cx, cy)) && Math.max(F[ay * N + ax] || 0, F[by * N + bx] || 0, F[cy * N + cx] || 0) > FLO + 40);
  const tris = [meshes(a, C, HALF, ma, group), meshes(b, FC, FHALF, mb, group)]; const trees = woods(shared, few); M.mask = null;
  Object.assign(clouds, { inside: inSea, sunlit }); const no = () => {};
  return { group, uni, clouds, dome, noise, shared, tris, trees, low: { ready: no, look: () => 0, prep: no, u: { uLow: { value: 0 } } }, wash: { ready: no, update: no }, settle: no, town: null, coast: null, parts: { ma, mb },
    update(cam, dt) { WX.step(dt); uni.uTime.value += dt; airU.uSeaK.value.z += dt; shared.uEye.value.copy(cam.position); const p = view.pos, q = near_(p), deep = clamp((q.y + 520 - p[1]) / 360, 0, 1) * smooth((900 - Math.abs(q.d)) / 400); airU.uDusk.value += (lerp(.72, .34, deep) - airU.uDusk.value) * (dt > 0 ? 1 - Math.exp(-dt * 2.5) : 1); } };
}
return { load, treeMat, treeOf, plant, world: world_, at: at_, near: near_, ground, sunlit, inSea, top: topAt, seaFs, SEA, leaf: async name => leaves(await bits(name)), net, meshes, slopes, tall, sheet, mix4, get dt() { return M.dt; }, get road() { return road; }, get len() { return (road.length - 1) * GAP; } };
})();
