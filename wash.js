'use strict';
/* ==================================================================
   低く飛ぶ機体が、海と地面に残す物。影・しぶき・海面の泡の筋・土ぼこり・梢のゆれ
   world.update から毎回呼ばれ、戦っている全機(自分も相手も)に同じように効く。計算(sim.js)には触れない
   ================================================================== */
const WASH = { sea: 42, land: 30, life: 5.5 };  // 効き始める高さ(m)と、泡の筋が残る秒数
function makeWash(low, shared) {
  const SEG = few ? 40 : 72, LINES = few ? 2 : 6, NV = SEG * 2 * LINES, g = new THREE.BufferGeometry(), P = new Float32Array(NV * 3), Q = new Float32Array(NV * 4), I = [];
  for (let l = 0; l < LINES; l++) for (let i = 0; i < SEG - 1; i++) { const a = (l * SEG + i) * 2; I.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); }
  const aP = new THREE.BufferAttribute(P, 3).setUsage(THREE.DynamicDrawUsage), aQ = new THREE.BufferAttribute(Q, 4).setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', aP); g.setAttribute('aQ', aQ); g.setIndex(I);
  /* aQ: 横の位置(-1..1)、たどった距離、濃さ、古さ(0..1) */
  const m = new THREE.ShaderMaterial({ uniforms: { ...airU, uFine: shared.uFine, uNoise: shared.uNoise, uShade: shared.uShade, uEye: shared.uEye }, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -60, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: `attribute vec4 aQ; varying vec4 vQ; varying vec3 vW; uniform vec3 uEye; void main(){ vQ=aQ; vW=position; vec2 d=position.xz-uEye.xz; gl_Position=projectionMatrix*viewMatrix*vec4(position.x,position.y-dot(d,d)/12742000.,position.z,1.); }`,
    fragmentShader: `varying vec4 vQ; varying vec3 vW; uniform sampler2D uFine,uNoise,uShade; ${SKY_GLSL}
      void main(){ float u=vQ.x,k=vQ.z,age=vQ.w; vec2 p=vW.xz; float a=texture2D(uFine,p/19.).r,b=texture2D(uFine,p.yx/6.3).r,n=texture2D(uNoise,p/47.).a;
        float rim=exp(-pow((abs(u)-.52+.10*(n-.5))*6.5,2.)),mid=exp(-u*u*5.)*(.62+.5*n),c=k*pow(1.-age,1.35)*(rim*.92+mid*.86)*smoothstep(1.,.8,abs(u)); float f=smoothstep(1.02-c,1.34-c,a*.62+b*.38);
        float sh=mix(.10,1.,texture2D(uShade,(p+uSun.xz/uSun.y*1240.)/${FIELD}.).r); vec3 E=.3183*(uSunE*uSun.y*sh+uSkyE); float A=f*.80; vec3 C=vec3(.80,.85,.86)*E*A; float dim=k*(1.-age)*exp(-u*u*3.)*.20*(1.-A); vec3 T=airLoss(cameraPosition,vW);
        gl_FragColor=vec4(C*T+hazeColor(normalize(vW-cameraPosition))*(1.-T)*A,A+dim); }` });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.visible = false; mesh.renderOrder = 4;
  /* 霧の帯。航跡の節をつないだ、画面の方を向く3本(左右と中央)のやわらかい帯。粒を並べるより切れ目がなく、面も少ない */
  const MJ = 3, MS = few ? 22 : 40, ML = few ? 2 : 4, MN = MJ * MS * 2 * ML, mg = new THREE.BufferGeometry(), mP = new THREE.BufferAttribute(new Float32Array(MN * 3), 3).setUsage(THREE.DynamicDrawUsage), mD = new THREE.BufferAttribute(new Float32Array(MN * 4), 4).setUsage(THREE.DynamicDrawUsage), mQ = new THREE.BufferAttribute(new Float32Array(MN * 4), 4).setUsage(THREE.DynamicDrawUsage); let veil = null;
  { const I = []; for (let l = 0; l < ML * MJ; l++) for (let i = 0; i < MS - 1; i++) { const a = (l * MS + i) * 2; I.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); } mg.setAttribute('position', mP); mg.setAttribute('aD', mD); mg.setAttribute('aQ', mQ); mg.setIndex(I); }
  const veilM = () => new THREE.ShaderMaterial({ uniforms: { ...airU, ...fx.deep, uFine: shared.uFine, uNoise: shared.uNoise }, transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    /* aD: 進む向き(x,z)、土ぼこりなら1(y)、太さ(w)  aQ: 横(-1..1)、たどった距離、濃さ、古さ */
    vertexShader: `attribute vec4 aD,aQ; varying vec4 vQ; varying vec3 vW; varying float vZ,vR,vG; void main(){ vec4 mv=viewMatrix*vec4(position,1.); vG=aD.y; vec3 d=mat3(viewMatrix)*vec3(aD.x,0.,aD.z),s=cross(d,mv.xyz); s/=length(s)+.02; vec3 u=mat3(viewMatrix)*vec3(0.,1.,0.); mv.xyz+=s*aQ.x*aD.w; vQ=aQ; vQ.z*=smoothstep(3.,16.,-mv.z); vW=position; vZ=-mv.z; vR=aD.w; gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `varying vec4 vQ; varying vec3 vW; varying float vZ,vR,vG; uniform sampler2D uFine,uNoise,uCloud; uniform highp sampler2D uDepth; uniform vec2 uNF,uInv; ${SKY_GLSL}
      void main(){ float u=vQ.x,s=vQ.y,t=vQ.w; float n=texture2D(uNoise,vec2(s/67.,u*.09+s*.0021)).a,m=texture2D(uNoise,vec2(s/23.+.4,u*.21+t*.3)).a,l=texture2D(uFine,vec2(s/17.,u*.24+.13)).r; float b=1.-u*u,A=smoothstep(.02,.95,b*(1.05-.35*t)+(n-.5)*1.5+(m-.5)*.9+(l-.5)*.35-.22-.30*t)*vQ.z*b; if(A<.004) discard;
        vec2 q=gl_FragCoord.xy*uInv; float d=texture2D(uDepth,q).r,z=d>=1.?1e6:(uNF.x*uNF.y)/((uNF.y-uNF.x)*(1.-d)+uNF.x); vec4 k=texture2D(uCloud,q); A*=clamp((z-vZ)/(vR*.5+.3)+.25,0.,1.)*step(vZ-vR*1.5,z)*mix(1.,k.z,smoothstep(.72,1.35,vZ/k.w));
        vec3 V=normalize(vW-cameraPosition),c=mix(vec3(.86,.91,.94),vec3(.42,.35,.26),vG)*(.3183*uSunE*(uSun.y*.55+.34+(n-.5)*.45)+.3183*uSkyE*.95)+uSunE*.07*pow(max(dot(V,uSun),0.),6.),T=airLoss(cameraPosition,vW); gl_FragColor=vec4((c*T+hazeColor(V)*(1.-T))*A,A); }` });
  const lay = (l, v, o, W) => {                // 1機ぶんの3本。先の3つの節は、とがらせて薄くするための足し分
    const A = W.L.slice(-(MS - 3)), e0 = A[A.length - 1], f = o.f, h = Math.hypot(f[0], f[2]) || 1, fx_ = f[0] / h, fz = f[2] / h; if (!e0.gap && W.k > .02) for (const [d, k, n] of [[2 + v.pos[1] * .25, .42, .70], [7 + v.pos[1] * .6, .16, .42], [12 + v.pos[1], 0, .20]]) A.push({ x: v.pos[0] + fx_ * d, z: v.pos[2] + fz * d, rx: e0.rx, rz: e0.rz, w: e0.w * n, k: W.k * k * e0.a, t: 0, d: W.d + d, h: e0.h, j: n, y: e0.y, g: e0.g }); const N = A.length;
    for (let j = 0; j < MJ; j++) for (let i = 0; i < MS; i++) { const q = A[Math.min(i, N - 1)], n = ((l * MJ + j) * MS + i) * 2, t = q.t, g_ = 1 - Math.exp(-t * 2.3), side = j - 1, age = Math.min(1, t / 3.1), r = ((side ? .8 + 3.6 * g_ * (.45 + q.k) : 1.3 + 5.4 * g_ * (.4 + q.k)) + q.h * .11) * q.j, y = q.y + .25 + r * .55 + (side ? 1.5 : .8) * q.k * Math.sin(Math.min(1, t / 1.7) * PI) , off = side * (q.w * .60 + 2.6 * g_), k = i >= N || q.gap ? 0 : q.k * (side ? .80 : .50) * Math.pow(1 - age, 1.7) * Math.min(1, i / 3);
      for (const s of [0, 1]) { const e = n + s; mP.setXYZ(e, q.x + q.rx * off, y, q.z + q.rz * off); mD.setXYZW(e, -q.rz, q.g, q.rx, r); mQ.setXYZW(e, s * 2 - 1, q.d + j * 31, k, age); } }
  };
  const mist = () => { if (veil) return; veil = new THREE.Mesh(mg, veilM()); veil.frustumCulled = false; veil.visible = false; veil.renderOrder = 4.9; fxScene.add(veil); };
  const T = {}, gust = { p: Array.from({ length: 2 }, () => new THREE.Vector4()), k: new THREE.Vector2() }; shared.uGust = { value: gust.p }; shared.uGustK = { value: gust.k };
  const flyers = () => { if (mode !== 'fight' || !fight) return []; const L = []; for (const o of fight.all) { const v = seen[o.slot], c = craft[o.slot]; if (!o.sunk && v?.pos && c?.root.visible) L.push([o, v, c, Math.hypot(v.pos[0] - view.pos[0], v.pos[1] - view.pos[1], v.pos[2] - view.pos[2])]); } return L.sort((a, b) => a[3] - b[3]); };
  /* 1機ぶん。a: 海面や地面からの高さ */
  const spray = (o, v, far, dt) => {
    const ground = groundAt(v.pos[0], v.pos[2]), wet = ground < .3 && low.shore(v.pos[0], v.pos[2]) < -4, a = v.pos[1] - Math.max(0, ground), top = wet ? WASH.sea : WASH.land, W = T[o.slot] || (T[o.slot] = { at: 0, d: 0, run: 0, L: [] }), push = .55 + .45 * (o.thr ?? .7), k = a > top ? 0 : Math.pow(1 - a / top, .8) * clamp((o.V - 60) / 150, 0, 1.15) * push; W.k = k;
    for (const q of W.L) q.t += dt; while (W.L.length && W.L[0].t > WASH.life) W.L.shift(); W.d += o.V * dt;
    const S = !wet && k > .02 ? low.soil(v.pos[0], v.pos[2]) : null, dust = S ? Math.max(S[1], S[2] * .5) * (1 - S[0]) : 0, a_ = wet ? 1 : .62 * dust;
    if (k * a_ > .02) { if (W.d - W.at > 13 || !W.L.length || W.L[W.L.length - 1].gap) { W.at = W.d; const back = 0, r = [-o.f[2], 0, o.f[0]], n = Math.hypot(r[0], r[2]) || 1; W.L.push({ x: v.pos[0] - o.f[0] * back, z: v.pos[2] - o.f[2] * back, rx: r[0] / n, rz: r[2] / n, w: o.p.b * .42 + a * .16, k: k * a_, a: a_, t: 0, d: W.d, h: a, j: .72 + .56 * Math.random(), y: Math.max(0, ground), g: wet ? 0 : 1 }); if (W.L.length > SEG) W.L.shift(); } }
    else if (W.L.length && !W.L[W.L.length - 1].gap) W.L[W.L.length - 1].gap = 1;
    if (wet || k < .04 || far > 1400 || calm.matches && far < 60) return; W.run += o.V * dt; const step = lerp(11, 3.2, k) * (few ? 2 : 1) * (far > 500 ? 2 : 1); let n = 0;
    while (W.run > step && n++ < 6) {           // 進んだ距離ごとに置くので、コマ数によらず同じ濃さになる
      W.run -= step; const back = W.run - 2 - a * .35 - (Math.random() < .5 ? 10 : 0), c = [v.pos[0] - o.f[0] * back, Math.max(0, wet ? 0 : groundAt(v.pos[0] - o.f[0] * back, v.pos[2] - o.f[2] * back)) + .5, v.pos[2] - o.f[2] * back], rx = -o.f[2], rz = o.f[0], side = o.p.b * .30 + a * .14, V = o.V * .10;
      {
        const S = low.soil(c[0], c[2]);
        if (S[0] > .5 && Math.random() < .7) bit({ p: [c[0] + rx * rand(-8, 8), c[1] + rand(5, 9), c[2] + rz * rand(-8, 8)], v: [o.f[0] * V * 2 + rand(-6, 6), rand(3, 9), o.f[2] * V * 2 + rand(-6, 6)], r: .16, grow: .1, life: rand(.8, 1.6), col: Math.random() < .5 ? [.20, .26, .09] : [.34, .24, .10], a: .9, fall: 5, drag: 1.6 });
      }
    }
  };
  return {
    mesh, T, ready: mist,
    update(dt) {
      if (!low.u.uFine.value) return; const L = flyers(); low.marks(L); gust.k.set(0, 0); let n = 0;
      for (const [o, v, , far] of L) { spray(o, v, far, dt); const k = T[o.slot]?.k || 0; if (n < 2 && k > .03) { gust.p[n].set(v.pos[0], v.pos[2], o.f[0], o.f[2]); if (n) gust.k.y = k; else gust.k.x = k; n++; } }
      // 泡の筋を1つの形にまとめる。使わない所は1点につぶす
      let l = 0, any = 0; for (const [o, v] of L) { if (l >= LINES) break; const W = T[o.slot]; if (!W || W.L.length < 2) continue; any = 1; const A = W.L.slice(-(SEG - 3)), e0 = A[A.length - 1]; if (!e0.gap && W.k > .02) { const f = o.f, h = Math.hypot(f[0], f[2]) || 1, a = v.pos[1]; for (const [d, w, k] of [[a * .5 + 3, .95, .75], [a * 1.0 + 8, .75, .42], [a * 1.7 + 14, .35, 0]]) A.push({ x: v.pos[0] + f[0] / h * d, z: v.pos[2] + f[2] / h * d, rx: e0.rx, rz: e0.rz, w: e0.w * w, k: W.k * k, t: 0, d: W.d + d }); } const N = A.length; for (let i = 0; i < SEG; i++) { const q = A[Math.min(i, N - 1)], j = (l * SEG + i) * 2, w = q.w + 5.5 * Math.pow(q.t, .62), age = q.t / WASH.life, k = i >= N || q.gap || q.g ? 0 : q.k * Math.min(1, i / 3 + .2); for (const s of [0, 1]) { const u = s * 2 - 1, e = (j + s); P[e * 3] = q.x + q.rx * w * u; P[e * 3 + 1] = .22; P[e * 3 + 2] = q.z + q.rz * w * u; Q[e * 4] = u; Q[e * 4 + 1] = q.d; Q[e * 4 + 2] = k; Q[e * 4 + 3] = Math.min(1, age); } } l++; }
      mesh.visible = !!any; if (veil) { let m = 0; if (any) for (const [o, v] of L) { const W = T[o.slot]; if (m >= ML || !W || W.L.length < 2 || W.L[W.L.length - 1].t > 3) continue; lay(m++, v, o, W); } veil.visible = m > 0; if (m) { mg.setDrawRange(0, m * MJ * (MS - 1) * 6); mP.needsUpdate = mD.needsUpdate = mQ.needsUpdate = true; } } if (any) { g.setDrawRange(0, l * (SEG - 1) * 6); aP.needsUpdate = aQ.needsUpdate = true; }
    },
    clear() { for (const k in T) delete T[k]; mesh.visible = false; low.u.uMarks.value = 0; }
  };
}
