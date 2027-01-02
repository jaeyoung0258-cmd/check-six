'use strict';
/* ==================================================================
   양양 の家。動かないカメラで、家の後ろの少し高い所から、마당 と田んぼと 금강산 を見る
   近い景色(家、울타리、木、田んぼ、裏山)は、光まで計算して前もって焼いた1枚の板(war/pl_*。作り方は tools/plate/blend/village.py)。板は1点ごとに距離を持っていて、飛行機、어머니、煙はその前にも後ろにも入れる。遠い山と空は realm.js の土地がそのまま後ろに見える
   어머니 も前もって焼いた絵(war/mom_*。mother.py)。空の光と日の光を別に持ち、家の影に入れば暗くなる。いつも後ろ姿で、顔は見せない
     YANG.load(名)          絵を取り寄せて組む(KIT の名前)
     YANG.enter({kit, ships, mom, press, T, mark})  始める   step(dt)  cam()  over()  leave()
       ships: [{ o 機体, v 速さ, at 家の上を通る時刻, dx 横のずれ, y 高さ, turn 曲がり方, rock 翼の合図をする時刻(押した時からの遅れ) }]
       mom: 'walk' 出てきて 문 の先まで行く  'gate' もう 문 の前に立っている  '' 出ない
   座標は家のそばの (x 左, y 上, z 前)。world() で土地の座標へ
   ================================================================== */
const YANG = (() => {
const AT = [6300, 6020], LEVEL = 3.2, world_ = (x, y, z) => [AT[0] - z, y, AT[1] + x], turn_ = (x, y, z) => [-z, y, x];
const KIT = { morn: { realm: 'home52', plate: 'yard52', mom: 'm52', M: 1.7, cam: [6, 9, -34.4, -.02, -.105, 34], asp: 2400 / 1130 } };
const S = { on: false, ready: false, t: 0, press: 0, rock: 0, out: 0, s: 0, smoke: 0, foot: 0, flush: 0, T: 21, k: null, q: null }, TREE = [-1.0, 9.7], FLUE = [-8.3, LEVEL + 2.35, -.8], few_ = () => few;
let made = {}, quad = null, ma = null, birds = null, yard = null, group = null;

/* ---------- 板 ---------- */
/* 画面いっぱいの三角形。視線を板のカメラの向きに直して、色と距離を読む。遠さの分の霞と、飛行機の影と、어머니 の影をここで足す */
const V_ = v => ({ value: v });
function board() {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const U = { ...airU, uC: V_(null), uD: V_(null), uSh: V_(null), uTan: V_(new THREE.Vector2()), uInv: V_(new THREE.Matrix4()), uRot: V_(new THREE.Matrix3()), uPl: V_(new THREE.Matrix3()), uFwd: V_(new THREE.Vector3()), uPj: V_(new THREE.Vector2()), uM: V_(1.7), uLift: V_(1), uFoot: V_(new THREE.Vector4()), uCell: V_(new THREE.Vector4()), uSide: V_(new THREE.Vector3()), uTop: V_(new THREE.Vector3()) }, two = [0, 1].map(edge => {      /* 半分より薄い縁は、色だけを重ねる。奥行きを書くと、そこだけ空の扱いになって、雲の白が点々と出る */
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: !edge, depthTest: true, depthFunc: THREE.AlwaysDepth, uniforms: U, vertexShader: 'varying vec2 vN; void main(){ vN=position.xy; gl_Position=vec4(position.xy,.5,1.); }',
    fragmentShader: `uniform sampler2D uC,uD,uSh; uniform vec2 uTan,uPj; uniform mat4 uInv; uniform mat3 uRot,uPl; uniform vec3 uFwd,uSide,uTop; uniform float uM,uLift; uniform vec4 uFoot,uCell; varying vec2 vN; ${SKY_GLSL}
      void main(){ vec4 q=uInv*vec4(vN,1.,1.); vec3 d=uRot*(q.xyz/q.w); d=normalize(d); vec3 p=uPl*d; if(p.z<=0.) discard; vec2 u=p.xy/p.z/uTan*vec2(.5,-.5)+.5; if(u.x<0.||u.y<0.||u.x>1.||u.y>1.) discard;
        vec3 D=texture2D(uD,u).rgb; if(${edge ? 'D.b<.012||D.b>.5' : 'D.b<=.5'}) discard; float z=D.r<.992?10.*pow(16.,D.r):10.*pow(400.,D.g); vec3 W=cameraPosition+d*(z/p.z); vec3 c=pow(texture2D(uC,u).rgb,vec3(2.2))*uM;
        /* 地面に近い所は、影が段にならないよう、平らな地面との交わりで位置を取り直す */
        vec3 G=W; float gy=uFoot.w>-900.?uFoot.w:${(LEVEL + .05).toFixed(2)}; if(d.y<-.02&&abs(W.y-gy)<.9&&z<150.) G=cameraPosition+d*((gy-cameraPosition.y)/d.y);
        vec3 es=uSunE*max(uSun.y,.02),fr=es/(es+uSkyE); float warm=smoothstep(2.0,1.05,c.b/max(c.r,.004)*(uSunE.b/uSunE.r)*2.2),sh=1.-overShade(G);
        if(uFoot.w>-900.){ vec3 r=G-uFoot.xyw.xzy; r.y=G.y-uFoot.w; float s=dot(r,uSide)/uCell.z,t=dot(r-vec3(0.,.86,0.),uTop)/1.95+.5; s+=.5; if(s>0.&&s<1.&&t>0.&&t<1.&&dot(r,uSun)<.3){ vec2 v=uCell.xy+vec2(s,1.-t)*vec2(${(1 / 16).toFixed(5)},uCell.w); sh=max(sh,texture2D(uSh,v).g*.94); } }
        c*=1.-fr*sh*warm; vec3 T,H; airTo(W,T,H); gl_FragColor=vec4(c*uLift*T+H,D.b); gl_FragDepth=(uPj.x+uPj.y/dot(W-cameraPosition,uFwd))*.5+.5; }` });
    const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = -5 + edge * .1; o.onBeforeRender = (r, s, c) => { const P = c.projectionMatrix.elements; U.uInv.value.copy(c.projectionMatrixInverse); U.uRot.value.setFromMatrix4(c.matrixWorld); const e = c.matrixWorld.elements; U.uFwd.value.set(-e[8], -e[9], -e[10]); U.uPj.value.set(-P[10], P[14]); }; return o; }); two[0].add(two[1]); return two[0];
}
/* ---------- 어머니 の板 ---------- */
const CELL = [104, 176], TALL = 1.95, HEAD = [40, 20, 4].map(v => v * PI / 180), STEP_ = .56, CYC = 26, PACE = 1.08;
function figure() {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...airU, uA: V_(null), uB: V_(null), uK: V_(null), uAt: V_(new THREE.Vector3()), uR: V_(new THREE.Vector3()), uU: V_(new THREE.Vector3()), uF: V_(new THREE.Vector4()), uG: V_(new THREE.Vector4()), uM: V_(1.7), uRow: V_(new THREE.Vector2()) },
    vertexShader: `uniform vec3 uAt,uR,uU; varying vec2 vU; varying vec3 vW; void main(){ vU=position.xy*.5+.5; vW=uAt+uR*position.x*${(TALL * CELL[0] / CELL[1] / 2).toFixed(4)}+uU*position.y*${(TALL / 2).toFixed(4)}; gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.); }`,
    fragmentShader: `uniform sampler2D uA,uB,uK; uniform vec4 uF,uG; uniform float uM; uniform vec2 uRow; varying vec2 vU; varying vec3 vW; ${SKY_GLSL}
      vec4 cell(vec2 o){ vec2 u=o+vec2(vU.x,1.-vU.y)*uRow; float a=texture2D(uK,u).r; return vec4(pow(texture2D(uA,u).rgb,vec3(2.2))*uM*.35+pow(texture2D(uB,u).rgb,vec3(2.2))*uM*uG.y,1.)*a; }
      void main(){ vec4 c=mix(cell(uF.xy),cell(uF.zw),uG.x); if(vU.y<uG.z) c*=0.; if(c.a<.01) discard; c.rgb/=c.a; vec3 T,H; airTo(vW,T,H); gl_FragColor=vec4(c.rgb*T+H,c.a*uG.w); }` });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = -4; o.visible = false; return o;
}
/* 어머니 が歩く道。툇마루 の前から、마당、문、길 へ */
const WALK = (() => { const K = [[-.7, .1], [1.1, 2.4], [3.5, 5.5], [5.4, 8.5], [6.1, 10.9], [6.25, 13.8], [6.45, 17.0], [6.9, 20.4], [7.7, 23.8]], L = []; for (let i = 0; i < K.length - 1; i++) for (let n = 0; n < 24; n++) { const t = n / 24, a = K[Math.max(0, i - 1)], b = K[i], c = K[i + 1], d = K[Math.min(K.length - 1, i + 2)]; L.push([0, 1].map(q => .5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t))); } L.push(K[K.length - 1]); const A = [0]; for (let i = 1; i < L.length; i++) A.push(A[i - 1] + Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1])); return { L, A, T: A[A.length - 1] }; })();
const walk = s => { const { L, A } = WALK; s = clamp(s, 0, WALK.T - .01); let i = 1; while (A[i] < s) i++; const k = (s - A[i - 1]) / (A[i] - A[i - 1]), a = L[i - 1], b = L[i]; return { x: lerp(a[0], b[0], k), z: lerp(a[1], b[1], k), h: Math.atan2(b[0] - a[0], b[1] - a[1]) }; };
const high = (x, z) => { const J = yard; if (!J) return LEVEL; const u = clamp((x - J.x0) / J.d, 0, J.nx - 1.001), v = clamp((z - J.z0) / J.d, 0, J.nz - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, q = j * J.nx + i, h = J.h; return ((h[q] * (1 - a) + h[q + 1] * a) * (1 - b) + (h[q + J.nx] * (1 - a) + h[q + J.nx + 1] * a) * b) / 100; };
/* 止まるまでの進み。最後の1歩で少しずつ遅くなり、手をかざす */
const SLOW = Array.from({ length: 67 }, (_, f) => { let s = 0; for (let i = 0; i < f; i++) s += 1 - smooth(i / 30); return s / CYC; });
/* 今の姿。n 歩幅の輪を何度回って止まるか。返す数: 場所、向き、絵の番号 */
function gait(t, n) { const T = CYC / 30 / PACE, k = t / T; if (k < n) { const ph = k % 1; return { s: k * 2 * STEP_, i: Math.min(CYC - 1, Math.floor(ph * CYC)), stop: 0 }; } const f = Math.min(66, (t - n * T) * 30 * PACE); return { s: (n + lerp(SLOW[f | 0], SLOW[Math.min(66, (f | 0) + 1)], f % 1)) * 2 * STEP_, j: Math.min(21, Math.floor(f / 3)), stop: 1, f }; }
function mother(dt) {
  const q = S.q; if (!q.mom || !S.out) { ma.visible = false; if (quad) quad.material.uniforms.uFoot.value.w = -999; return; } const T = S.out, G = gait(T, S.cyc), A = walk(G.s), y = high(A.x, A.z), U = ma.material.uniforms, m = S.k.mom, cols = 16, rows = m.rows, uv = i => [(i % cols) / cols, Math.floor(i / cols) / rows];
  const lit_ = yard?.lit, L = lit_ ? lerp(lit_[Math.min(lit_.length - 1, G.s / yard.ds | 0)], lit_[Math.min(lit_.length - 1, (G.s / yard.ds | 0) + 1)], (G.s / yard.ds) % 1) : 1; let a, b, k = 0;
  if (G.stop) { a = b = uv(CYC * 3 + G.j); } else { const h = clamp(A.h, HEAD[2], HEAD[0]), i = h > HEAD[1] ? 0 : 1; k = clamp((HEAD[i] - h) / (HEAD[i] - HEAD[i + 1]), 0, 1); k = smooth((k - .25) / .5); a = uv(G.i * 3 + i); b = uv(G.i * 3 + i + 1); }
  U.uF.value.set(a[0], a[1], b[0], b[1]); U.uRow.value.set(1 / cols, 1 / rows); U.uG.value.set(k, L, .018, smooth(T / .25)); const P = world_(A.x, y + .86, A.z); U.uAt.value.set(...P); U.uR.value.set(...view.r); U.uU.value.set(...view.up); ma.visible = true; S.mom = { ...A, y, T, s: G.s, stop: G.stop, L };
  const B = quad.material.uniforms, c = k > .5 ? b : a, s = norm([airU.uSun.value.x, airU.uSun.value.y, airU.uSun.value.z]), side = norm(cross(mul(s, -1), UP)), top = cross(side, mul(s, -1)); B.uFoot.value.set(AT[0] - A.z, AT[1] + A.x, 0, y); B.uCell.value.set(c[0], c[1], TALL * CELL[0] / CELL[1], 1 / rows); B.uSide.value.set(...side); B.uTop.value.set(...top); B.uFoot.value.z = 0; void dt;
  const step_ = Math.floor(G.s / STEP_ + .15); if (step_ > S.foot && !G.stop) { S.foot = step_; FOLEY.step?.((.05 + .10 * smooth((S.t - S.pass - 2) / 5)) * (A.z > 1.5 ? 1 : .4)); }
}

/* ---------- 까치 ---------- */
const FLOCK = 5;
function magpies() {
  const P = [], C = [], K = [], I = [], v = (p, c, k) => { P.push(...p); C.push(...c); K.push(k); return P.length / 3 - 1; }, quad_ = (a, b, c, d, ca, cb, cc, cd, k = [0, 0, 0, 0]) => { const i = v(a, ca, k[0]), j = v(b, cb, k[1]), n = v(c, cc, k[2]), l = v(d, cd, k[3]); I.push(i, j, n, i, n, l); }, B = [.028, .029, .034], Wt = [.70, .71, .72];
  quad_([0, 0, .20], [.035, .01, .05], [0, .02, -.24], [-.035, .01, .05], B, B, B, B); quad_([.03, 0, .06], [.30, 0, .03], [.26, 0, -.07], [.02, 0, -.06], B, Wt, B, B, [0, 1, 1, 0]); quad_([-.03, 0, .06], [-.30, 0, .03], [-.26, 0, -.07], [-.02, 0, -.06], B, Wt, B, B, [0, 1, 1, 0]);
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(C), 3)); g.setAttribute('aK', new THREE.BufferAttribute(new Float32Array(K), 1)); g.setIndex(I); const p = new THREE.InstancedBufferAttribute(new Float32Array(FLOCK * 4), 4), q = new THREE.InstancedBufferAttribute(new Float32Array(FLOCK * 2), 2); p.setUsage(THREE.DynamicDrawUsage); q.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aP', p); g.setAttribute('aF', q); g.instanceCount = FLOCK;
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { ...airU }, transparent: true, depthWrite: true, side: THREE.DoubleSide, vertexShader: 'attribute vec3 color; attribute float aK; attribute vec4 aP; attribute vec2 aF; varying vec3 vC,vW; void main(){ vec3 q=position*1.15; float w=aK*sin(aF.x)*aF.y; q.y+=abs(position.x)*.95*w; q.x*=1.-.30*abs(w); float c=cos(aP.w),s=sin(aP.w); vC=color; vW=aP.xyz+vec3(q.x*c+q.z*s,q.y,-q.x*s+q.z*c); gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.); }', fragmentShader: `varying vec3 vC,vW; ${SKY_GLSL} void main(){ vec3 T,H; airTo(vW,T,H); gl_FragColor=vec4(vC*.3183*(uSkyE+uSunE*.55)*T+H,1.); }` })); m.frustumCulled = false; m.visible = false; m.renderOrder = -3;
  const r = seeded(9), L = Array.from({ length: FLOCK }, (_, i) => ({ p: [TREE[0] + (r() - .5) * 3.2, 6.0 + r() * 1.7, TREE[1] - .6 + (r() - .5) * 2.0], v: [-5.2 - r() * 3.4, 2.6 + r() * 1.6, -1.6 + r() * 4.6], at: .05 + r() * .55, w: 2 * PI * (5.6 + r() * 1.4), h: r() * 6.28, i })); return { mesh: m, p, q, L };
}
function flight(t) { for (const b of birds.L) { const q = Math.max(0, t - b.at), k = 1 - Math.exp(-q * 1.6), e = q - (1 - Math.exp(-q * 2.2)) / 2.2, x = b.p[0] + b.v[0] * e, y = b.p[1] + b.v[1] * (1 - Math.exp(-q * .9)) + LEVEL, z = b.p[2] + b.v[2] * e + .5 * Math.sin(q * 1.3 + b.h) * k, w = world_(x, y, z), D = q > 0 ? turn_(b.v[0], 0, b.v[2]) : turn_(Math.sin(b.h), 0, Math.cos(b.h)); birds.p.setXYZW(b.i, ...w, Math.atan2(D[0], D[2]) + (q > 0 ? .25 * Math.cos(q * 1.3 + b.h) : 0)); birds.q.setXY(b.i, q * b.w, q > 0 ? .35 + .65 * (.5 + .5 * Math.sin(q * 2.1 + b.h)) : 0); } birds.p.needsUpdate = birds.q.needsUpdate = true; }

/* ---------- 読む ---------- */
function build() { if (group) return; group = new THREE.Group(); group.userData.land = 1; quad = board(); ma = figure(); birds = magpies(); group.add(quad, ma, birds.mesh); group.visible = false; }
const load = (id = 'morn') => made[id] || (made[id] = (async () => {
  const Q = KIT[id], pic = (n, o) => fetchFile('war/' + n).then(b => PLATE.lift(b, o)); build(); yard ||= await fetchFile('war/yard.json').then(q => q.text()).then(JSON.parse); await REALM.load(Q.realm); const [c, d, s, l, m] = await Promise.all([pic(`pl_${Q.plate}_c.webp`, { aniso: few_() ? 2 : 4 }), pic(`pl_${Q.plate}_d.webp`, { raw: true, near: true }), ...(Q.mom ? ['s', 'l', 'm'].map(k => pic(`mom_${Q.mom}_${k}.webp`, {})) : [])]); S.ready = true; return { ...Q, id, c, d, mom: Q.mom ? { s, l, m, rows: Math.round(m.size[1] / CELL[1]) } : null };
})().catch(e => { delete made[id]; throw e; }));
function dress(k) { const U = quad.material.uniforms, M = ma.material.uniforms, [, , , yaw, pit, fov] = k.cam, ty = Math.tan(fov * PI / 360), c = Math.cos(pit), f = turn_(Math.sin(yaw) * c, Math.sin(pit), Math.cos(yaw) * c), r = norm(cross(f, UP)), u = cross(r, f); U.uC.value = k.c; U.uD.value = k.d; U.uM.value = k.M; U.uTan.value.set(ty * k.asp, ty); U.uPl.value.set(...r, ...u, ...f); U.uFoot.value.set(0, 0, 0, -999); if (k.mom) { M.uA.value = k.mom.s; M.uB.value = k.mom.l; M.uK.value = k.mom.m; U.uSh.value = k.mom.m; M.uM.value = k.M; } }

/* ---------- 入る、出る ---------- */
/* 今の編(5번 の終わり)の、ふつうの呼び方 */
const DUSTY = () => ({ kit: 'morn', T: 21.5, mom: 'walk', press: 1, mark: 1, ships: [{ o: fight.me, v: 70, at: 3.3, dx: 1.2, y: 16.6, climb: 12.2, me: 1 }] });
let K_ = null;
async function ready(o) { const q = o || { kit: 'morn' }; K_ = await load(q.kit); return K_; }
function enter(o) {
  const q = S.q = { ...DUSTY(), ...o }, k = S.k = K_, w = fight; Object.assign(S, { on: true, t: 0, press: 0, rock: 0, out: 0, s: 0, smoke: 0, foot: 0, flush: 0, T: q.T, cyc: 13, pass: Math.min(...q.ships.map(s => s.at)), fell: 0, shook: 0 }); REALM.show(k.realm); BASE.hush(); scene.add(group); group.visible = true; dress(k); birds.mesh.visible = true; flight(0); ma.visible = false; bits.length = 0;
  for (const s of q.ships) { const c = s.o; c.sunk = false; c.alive = true; c.hp = 100; c.fire = 0; c.took = {}; for (const f in c.fit) c.fit[f] = 1; c.keep = c.rail; c.rail = { fly() {} }; s.rk = 0; fly(s); SCENE.fresh(c); } S.rest = w.all.filter(p => !q.ships.some(s => s.o === p)); if (q.press) btn(true, 2.0); post.cut();
}
function leave() { S.on = false; group.visible = false; scene.remove(group); airU.uOver.value[0].w = 0; REALM.off(); fight.me.dop = 1; FOLEY.wind(0); btn(false); post.cut(); }

/* ---------- 飛ぶ道 ---------- */
/* s: v 速さ  at 家を越える時刻  dx dy 右左と上下のずれ  y 高さ  climb 上り(m/s)  ease 後で上りをゆるめる割合  turn 曲がり(rad/s)  from 曲がり始め  arc 曲がり終わるまでの角 */
/* 海からまっすぐ来て、カメラと家の上を低く越え、田んぼの先でゆるく左へ曲がりながら昇る。1/60 秒刻みで先に計算しておく */
const LANE = new Map(); function lane(s) { const key = [s.v, s.at, s.y, s.turn ?? .030, s.climb ?? 9, s.ease || 0, s.from ?? 2.6, s.arc || 0].join(); if (LANE.has(key)) return LANE.get(key); const L = [], dt = 1 / 60, n = Math.ceil(40 * 60); let h = .01, x = 1.5 - Math.sin(h) * s.v * s.at, z = -Math.cos(h) * s.v * s.at, y = s.y + 3; for (let i = 0; i <= n; i++) { const t = i * dt - s.at, vy = -3 / 2.2 * Math.max(0, 1 - Math.abs(t + 1.6) / 1.1) * 2 + (s.climb ?? 9) * smooth((t + .2) / 2) * (1 - (s.ease || 0) * smooth((t - 4) / 7)), a = s.from ?? 2.6, w = (s.turn ?? .030) * smooth((t - a) / 2.6) * (s.arc ? 1 - smooth((t - a - s.arc / Math.abs(s.turn)) / 2.6) : 1); L.push([x, y, z, h, vy, w]); x += Math.sin(h) * s.v * dt; z += Math.cos(h) * s.v * dt; y += vy * dt; h += w * dt; } LANE.set(key, L); return L; }
const path = (s, t) => { const L = lane(s), q = clamp((t - (s.lag || 0)) * 60, 0, L.length - 1.001), i = q | 0, k = q - i, a = L[i], b = L[i + 1], m = a.map((v, j) => v + (b[j] - v) * k), D = [Math.cos(m[3]), -Math.sin(m[3])]; return { p: [m[0] + D[0] * (s.dx || 0), m[1] + (s.dy || 0), m[2] + D[1] * (s.dx || 0)], f: norm([Math.sin(m[3]) * s.v, m[4], Math.cos(m[3]) * s.v]), w: m[5] }; };
const ROCK_T = 2.7;
function fly(s) { const o = s.o, t = S.t, A = path(s, t), rk = s.rk > 0 ? -.52 * Math.sin((1 - s.rk / ROCK_T) * 4 * PI) * Math.min(1, s.rk * 3, (ROCK_T - s.rk) * 4) : 0, n = s.o.no || 1; o.pos = world_(A.p[0], A.p[1] + .25 * Math.sin(t * .9 + n), A.p[2]); o.f = turn_(...A.f); o.nose = norm(add(o.f, [0, .03, 0])); const b = -Math.atan(A.w * s.v / 9.8) + rk + .014 * Math.sin(t * 1.7 + n * 2); o.u = o.cu = norm(spin(flat(UP, o.nose), o.nose, b)); o.V = s.v; o.pin = 1; o.n = 1; o.w = 0; o.aoa = 0; o.stall = 0; o.shake = 0; o.thr = .6; o.ground = REALM.ground(o.pos[0], o.pos[2]); trails[o.slot] = []; paths[o.slot] = []; }
/* 日を横切る影。機体の影は低い日のせいで、機体より先に 마당 を走る */
function shade() { const U = airU.uOver.value, a = S.q.ships[0], o = a?.o; if (!o || S.t > S.pass + 9) { U[0].w = 0; return; } const f = horiz(o.f), r = norm(cross(f, UP)); U[0].set(o.pos[0], o.pos[1], o.pos[2], .93 * smooth(airU.uSun.value.y * 12)); U[1].set(f[0], 0, f[2], o.p.len); U[2].set(r[0], 0, r[2], o.p.b); }
function step(dt) {
  S.t += dt; const t = S.t, q = S.q; for (const s of q.ships) { if (s.rk > 0) s.rk = Math.max(0, s.rk - dt); if (s.go && t > s.go) { s.go = 0; s.rk = ROCK_T; } fly(s); s.o.trigger = s.o.firing = false; } for (const p of S.rest) p.sunk = true; fight.shots.length = 0; shade();
  if (q.mom === 'walk') { if (!S.out && t > (S.press ? clamp(S.press + .7, S.pass + .9, 7.6) : S.pass + 4.2)) { S.out = .001; S.cyc = S.press && S.press < 7 ? 13 : 11; } if (S.out) S.out += dt; } else if (q.mom === 'gate') S.out = 60 + t; if (S.out || q.mom) mother(dt);
  if (!S.flush && t > S.pass - .45) S.flush = t; if (S.flush) flight(t - S.flush);
  S.smoke -= dt; if (S.smoke <= 0) { S.smoke = few ? .10 : .05; const [x, y, z] = FLUE, g = Math.sin(t * .7) * .12 + Math.sin(t * 1.9 + 1) * .08, L = airU.uSunE.value, K = airU.uSkyE.value, lum = [0, 1, 2].map(i => (L.getComponent(i) * .17 + K.getComponent(i) * 1.45) * .3183 * .86); bit({ p: world_(x + rand(-.10, .10), y - .1, z + rand(-.10, .10)), v: turn_(-.85 + g + rand(-.16, .16), 1.55 + rand(-.18, .18), .32 + rand(-.16, .16)), r: .15, grow: rand(1.6, 2.6), life: rand(4.5, 12), col: lum, a: rand(.12, .21), drag: .03, fall: .095 }); }
  /* 低く越えた後、木の枝に載った雪が、ぱらぱら落ちる */
  if (t > S.pass + .35 && S.fell < (few ? 26 : 60)) { const n = Math.min(3, Math.ceil(dt * 40)); for (let i = 0; i < n; i++) { S.fell++; const L = airU.uSunE.value, K = airU.uSkyE.value; bit({ p: world_(TREE[0] + rand(-2.4, 2.4), LEVEL + rand(3.6, 7.2), TREE[1] + rand(-2.2, 2.2)), v: turn_(rand(-.5, .5), rand(-.8, .2), rand(0, .9)), r: rand(.05, .10), grow: rand(.10, .34), life: rand(.7, 1.5), wait: rand(0, .5), col: [0, 1, 2].map(j => (L.getComponent(j) * .5 + K.getComponent(j)) * .24), a: rand(.3, .6), drag: 1.2, fall: 3.2 }); } }
  if (!S.shook && t > S.pass - .12) { S.shook = 1; view.shake = .42; } view.shake = Math.max(0, view.shake - dt * .55);
  const o = q.ships[0]?.o; if (o === fight.me) { const E = eye(), d = sub(o.pos, E), D = len(d), vr = dot(mul(o.f, o.V), mul(d, 1 / D)); o.dop = 340 / (340 + clamp(vr, -250, 250)); } FOLEY.wind(.15 * smooth((t - S.pass - 1) / 5)); if (t > S.pass + 8 && b_ && !b_.hidden && !S.press) btn(false); if (S.show && t > S.show && b_) { b_.hidden = false; S.show = 0; }
}
/* ---------- カメラ ---------- */
const eye = () => { const c = S.k.cam; return world_(c[0], c[1], c[2]); };
function cam_() { const c = S.k.cam, [, , , yaw, pit, fov] = c, A = W / H, ty = Math.tan(fov * PI / 360) * .985, tx = ty * S.k.asp, half = Math.min(ty, tx / A, Math.tan(15 * PI / 180) * clamp(2.0 / A, 1, 1.2)), up = pit + (S.k.up ?? .9) * Math.max(0, Math.atan(ty) - Math.atan(half)), k = Math.cos(up); cam.pit = 0; CX = W / 2; CY = H * .5; view.look = 0; view.f = turn_(Math.sin(yaw) * k, Math.sin(up), Math.cos(yaw) * k); let z = 1; /* near: 문 앞의 어머니에게 천천히 다가든다 [시작, 걸리는 초, 얼마나, 머리 위로] */ if (S.q.near && S.mom) { const [a, T, q, h] = S.q.near, e = smooth((S.t - a) / T), m = S.mom, d = norm(sub(world_(m.x, m.y + h, m.z), eye())); z = lerp(1, q, e); view.f = norm(add(mul(view.f, 1 - e), mul(d, e))); } view.u = UP; view.fov = 2 * Math.atan(half * z) * 180 / PI; aimCamera(eye(), view.f, UP, view.fov, true); return true; }
/* 家の上の '집'。機が来る前に、少しだけ */
function mark() { if (!S.q?.mark) return; const t = S.t, a = clamp((t - .7) / .6, 0, 1) * clamp((S.pass - .1 - t) / .5, 0, 1); if (a <= 0) return; const p = spot(world_(-2.6, LEVEL + 4.6, -2.2)); if (!p.on) return; const x = Math.round(p.x), y = Math.round(p.y); g.globalAlpha = a; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.font = `600 14px ${KR}`; g.shadowColor = 'rgba(8,16,28,.85)'; g.shadowBlur = 5; g.fillStyle = '#fff'; g.fillText($k('집'), x, y - 22); g.fillRect(x - .5, y - 16, 1, 14); g.shadowBlur = 0; g.globalAlpha = 1; }

/* ---------- 釦 ---------- */
let b_ = null;
function btn(on, wait = 0) { if (!b_) { b_ = document.createElement('button'); b_.id = 'ffRock'; b_.type = 'button'; b_.innerHTML = `<svg viewBox="0 0 48 24" aria-hidden="true"><path d="M4 17 L20 12.6 L24 5 L28 10.4 L44 6"/><path d="M8 5.5 a22 22 0 0 0 -2.6 4.6 M40 18.5 a22 22 0 0 0 2.6 -4.6"/></svg><span>${$k('날개 흔들기')}</span>`; $('ff').append(b_); const go = e => { e.preventDefault(); wake(); if (!S.on || S.press) return; S.press = S.t; S.q.ships.forEach((s, i) => { s.go = S.t + (s.late || 0) + .001; }); S.q.onRock?.(); b_.classList.add('hit'); setTimeout(() => b_.classList.remove('hit'), 180); setTimeout(() => btn(false), 420); }; b_.addEventListener('pointerdown', go); addEventListener('keydown', e => { if (S.on && !b_.hidden && (e.code === 'Space' || e.code === 'Enter')) go(e); }); } S.show = on && wait ? wait : 0; b_.hidden = !on || !!wait; }
return { S, KIT, get T1() { return S.T; }, load, ready, enter, leave, step, cam: cam_, mark, eye, over: () => S.t > S.T, world: world_, turn: turn_, high, get group() { return group; }, peek(on) { if (on) { REALM.show(K_.realm); dress(K_); scene.add(group); } else { scene.remove(group); REALM.off(); } group.visible = on; ma.visible = birds.mesh.visible = on; } };
})();
