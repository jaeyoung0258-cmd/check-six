'use strict';
/* ==================================================================
   안둥 の滑走路。1951年12月の朝、北西の風。画は2つ
     가까이  止まったまま推力を上げる、赤い機首。前から、低く
     멀리    長いレンズで、滑走路の高さに置いたカメラ。赤い点が近づいてきて、頭の上を越える
   遠くの山と並木は、前もって焼いた絵(war/an_a.webp と an_b.webp。作り方は tools/land/make_andong.py)。地面、脚、低く流れる雪はここで組む。人は出さない
   場所は (s, d, 高さ) で表す。s は離陸する向き(方位192度)、d はその右(西)。カメラは s = 0
     STRIP.load()  絵を取り寄せて組む   STRIP.enter() / leave()  山と入れ替える
   ================================================================== */
const STRIP = (() => {
const S = { on: false, ready: false, t: 0, n: 0 }, AZ = 192 * PI / 180, F = [Math.sin(AZ), 0, -Math.cos(AZ)], R = cross(F, UP), WHEEL = 1.33, at = (s, d, y = 0) => [F[0] * s + R[0] * d, y, F[2] * s + R[2] * d];
const TA = 3.3, TB = 5.84, V0 = 38.4, ACC = 4.2, S0 = -312, OFF = 4.45, STAND = -430;      // 1つ目の画の長さ、2つ目の長さ、初めの速さ(m/s)、加速、初めの場所、車輪が離れる時刻、推力を上げている場所
let group = null, park = null, legs = null, U = null, was = null, veil = null, sock = null, tex = {};

/* ---------- 地面 ---------- */
const bank = (s, d) => { const a = Math.abs(d), e = (a - 34.2) / 1.9, n = .62 + .30 * Math.sin(s / 7.3 + (d > 0 ? 0 : 2)) * Math.sin(s / 17 + 1) + .18 * Math.sin(s / 2.9 + a); return s > -58 ? 0 : (.75 + .3 * Math.sin(s / 41)) * n * Math.exp(-e * e) + (a > 36 ? .10 * Math.sin(s / 13 + d / 9) + .12 : 0); };
function land() {
  const D = [-900, -420, -200, -110, -70, -52, -44, -40, -38, -37, -36.2, -35.4, -34.7, -34, -33.3, -32.6, -31.8, -31, -30, -15, 0], Ds = [...D, ...D.slice(0, -1).reverse().map(v => -v)], Ss = [60, 20, 0]; for (let s = -10; s > -900; s -= s > -200 ? 2.5 : 5) Ss.push(s); for (const s of [-1100, -1500, -2200, -3200]) Ss.push(s);
  const P = [], I = [], n = Ds.length; for (const s of Ss) for (const d of Ds) P.push(...at(s, d, bank(s, d))); for (let j = 0; j < Ss.length - 1; j++) for (let i = 0; i < n - 1; i++) { const a = j * n + i, b = a + 1, c = a + n, d = c + 1; I.push(a, b, c, b, d, c); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setIndex(I); g.computeVertexNormals(); if (g.attributes.normal.getY(n * 40 + 20) < 0) { for (let i = 0; i < I.length; i += 3) [I[i], I[i + 1]] = [I[i + 1], I[i]]; g.setIndex(I); g.computeVertexNormals(); }
  const m = airy(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0, envMapIntensity: .45 }), { key: 'strip', uniforms: U, head: `uniform sampler2D uNoise; uniform vec2 uF,uR; uniform float uT; uniform vec4 uAo,uAf; vec3 gN; vec2 bump(vec2 p,float s){ vec4 a=texture2D(uNoise,p/s); return a.rg-.5; }`,
    edit: s => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', `
      { vec2 q=vec2(dot(vWp.xz,uF),dot(vWp.xz,uR)); float D=distance(vWp,cameraPosition),run=smoothstep(31.2,29.6,abs(q.y)+1.2*(texture2D(uNoise,q/19.).a-.5))*smoothstep(-57.,-60.5,q.x+2.*(texture2D(uNoise,q/11.).b-.5));
        /* 風に流された雪の筋。風は (0.54, -0.84) の向き */
        vec2 w=vec2(dot(q,vec2(.54,-.84)),dot(q,vec2(.84,.54))); float a=texture2D(uNoise,w/vec2(150.,17.)).a,b=texture2D(uNoise,w/vec2(47.,5.1)+.37).b,c=texture2D(uNoise,w/vec2(13.,1.7)+.11).a; float nr=smoothstep(9.,34.,D); float drift=smoothstep(mix(.26,.40,nr),mix(.66,.58,nr),a*mix(.40,.58,nr)+b*.32+c*mix(.03,.10,nr)+texture2D(uNoise,q/vec2(5.3,4.1)).g*mix(.25,0.,nr)+.12*smoothstep(12.,29.,abs(q.y))+.02);
        float mv=texture2D(uNoise,vec2(w.x/38.-uT*.24,w.y/2.6)).b*texture2D(uNoise,vec2(w.x/90.-uT*.10,w.y/21.+.4)).a*2.; mv=smoothstep(.42,.80,mv);
        vec3 slab=vec3(.200,.208,.220)*(.80+.40*texture2D(uNoise,q/31.).g)*(.92+.16*texture2D(uNoise,floor(q/vec2(7.,6.))*.137).r); vec2 j=abs(fract(q/vec2(7.,6.)+.5)-.5)*vec2(7.,6.); slab*=1.-.45*smoothstep(.09,.02,min(j.x,j.y))*smoothstep(140.,50.,D); float tr=exp(-pow((abs(q.y)-1.9)/.34,2.))+.6*exp(-q.y*q.y/5.); slab*=1.-.22*tr;
        vec3 frost=mix(slab,vec3(.50,.53,.575),.30+.20*c); vec3 snow=vec3(.79,.83,.885)*(.93+.10*texture2D(uNoise,q/7.).a); float stub=(1.-run)*smoothstep(.60,.74,texture2D(uNoise,q/vec2(6.3,3.1)).b*.6+texture2D(uNoise,q/vec2(1.3,.7)).a*.4)*smoothstep(36.4,40.,abs(q.y)+step(-58.,q.x)*40.); snow=mix(snow,vec3(.40,.36,.30),stub*.42*smoothstep(170.,60.,D));
        diffuseColor.rgb=mix(snow,mix(frost,snow,max(drift,mv*.62)),run);
        vec2 h=bump(w/vec2(1.5,1.),2.9)*.30*smoothstep(60.,16.,D)+bump(w/vec2(3.,1.),9.7)*.62*smoothstep(220.,60.,D)+bump(w/vec2(3.,1.),37.)*.8; h*=mix(1.,.10+.60*drift,run)*.40; gN=vec3(uF.x*h.x+uR.x*h.y,0.,uF.y*h.x+uR.y*h.y);
        /* 機体の下の、空の光が届かない所 */
        vec2 e=vec2(dot(vWp.xz-uAo.xy,uF),dot(vWp.xz-uAo.xy,uR)); float k=1./(1.+uAo.z*.8),f=exp(-e.y*e.y/(1.1+uAo.z))*smoothstep(6.6,3.6,abs(e.x+.4)),wg=exp(-pow((e.x+.55+abs(e.y)*.52)/(1.05+uAo.z*.5),2.))*smoothstep(5.6,4.2,abs(e.y)); diffuseColor.rgb*=1.-uAo.w*k*clamp(f*.74+wg*.46,0.,.84); }`)
      .replace('#include <normal_fragment_maps>', 'normal=normalize(normal+(viewMatrix*vec4(gN,0.)).xyz);')
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse+=BRDF_Lambert(diffuseColor.rgb)*uSkyE*(.92+gN.x*.3);'); } });
  const o = new THREE.Mesh(g, m); o.receiveShadow = true; o.frustumCulled = false; return o;
}

/* ---------- 空と、遠くの山 ---------- */
function dome() {
  const m = new THREE.ShaderMaterial({ uniforms: { ...airU, ...U }, side: THREE.BackSide, depthWrite: false, depthFunc: THREE.LessEqualDepth, vertexShader: 'varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position*100.,1.); gl_Position=p.xyww; }', fragmentShader: `uniform sampler2D uPl,uNoise; uniform vec4 uPb,uJet; uniform vec2 uPs; uniform float uT; varying vec3 vD; ${SKY_GLSL}
    float cell(vec2 u,float k){ return texture2D(uPl,vec2(u.x,(k+clamp(1.-u.y,uPs.y,1.-uPs.y))*.25)).r; }
    void main(){ vec3 d=normalize(vD),c=mix(skyAlt(d,12.),wxCeil(d),.16); vec4 z=wxTo(cameraPosition+d*60000.); c=c*z.a+z.rgb;
      vec2 a=vec2(atan(d.x,-d.z),asin(d.y)); /* 立ちのぼる熱と、地面すれすれのゆらぎ */ vec2 e=(a-uJet.xy)/vec2(.030,.016); float hot=uJet.z*exp(-dot(e*vec2(1.,e.y>0.?.42:1.),e*vec2(1.,e.y>0.?.42:1.))),q=.00010*exp(-max(a.y,0.)/.012)*uJet.w+.00095*hot; vec4 n=texture2D(uNoise,vec2(a.x*5.1,a.y*13.-uT*.31)),n2=texture2D(uNoise,vec2(a.x*13.+.3,a.y*31.-uT*.83)); a+=vec2(n.r+n2.g-1.,n.b+n2.a-1.)*q*2.6;
      vec2 u=(a-uPb.xy)/uPb.zw; if(u.x>0.&&u.x<1.&&u.y<1.){ u.y=max(u.y,0.); float k=cell(u,3.); if(k>.004){ float s=cell(u,0.),b=cell(u,1.),r=300.*exp2(8.*cell(u,2.)); vec3 T,H; airTo(cameraPosition+d*r,T,H); vec3 g=(s*s*1.5*uSunE*vec3(1.,.95,.90)*.5+b*b*uSkyE)*.3183; c=mix(c,g*T+H,k); } }
      gl_FragColor=vec4(c,1.); }` });
  const o = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 24), m); o.frustumCulled = false; o.renderOrder = 10; return o;
}
/* 地面すれすれを流れる雪。奥行きの違う薄い幕を何枚か立てる。機体の手前にも奥にも入る */
function drift() {
  const L = [[-41, .9], [-55, .8], [-76, .9], [-104, 1], [-141, 1], [-190, 1], [-255, .9], [-340, .8]], g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('aS', new THREE.InstancedBufferAttribute(new Float32Array(L.flat()), 2)); g.instanceCount = L.length;
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { ...airU, ...U, ...fx.deep },
    vertexShader: `attribute vec2 aS; uniform vec2 uF,uR; varying vec3 vW; varying vec3 vQ; varying float vZ; void main(){ float w=18.+abs(aS.x)*.30; vec2 p=uF*aS.x+uR*position.x*w; vQ=vec3(position.x*w,position.y*1.5,aS.x); vW=vec3(p.x,position.y*1.5,p.y); vec4 v=viewMatrix*vec4(vW,1.); vZ=-v.z; gl_Position=projectionMatrix*v; }`,
    fragmentShader: `uniform sampler2D uNoise; uniform float uT,uGust; uniform highp sampler2D uDepth; uniform vec2 uNF,uInv; varying vec3 vW,vQ; varying float vZ; ${SKY_GLSL}
      void main(){ vec2 u=gl_FragCoord.xy*uInv; float z0=texture2D(uDepth,u).r,z=z0>=1.?1e6:(uNF.x*uNF.y)/((uNF.y-uNF.x)*(1.-z0)+uNF.x); if(z<vZ-.6) discard; float x=vQ.x+uT*8.6,y=vQ.y,o=vQ.z*.137; float g=texture2D(uNoise,vec2(x/71.+o,.21+o)).a,a=texture2D(uNoise,vec2(x/19.+o,y/2.6-uT*.05+o)).b,b=texture2D(uNoise,vec2(x/6.1-o,y/.9+o)).a; float k=smoothstep(.40,.72,g)*smoothstep(.36,.80,a*.62+b*.38+.22*exp(-y/.22))*exp(-y/.40)*smoothstep(1.5,.7,y); k*=.62*uGust*smoothstep(0.,.05,y+.03); if(k<.004) discard; vec3 T,H; airTo(vW,T,H); vec3 c=(uSunE*.30*(.7+.6*b)+uSkyE*.80)*.3183*vec3(.95,.97,1.); gl_FragColor=vec4((c*T+H)*k,k); }` });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 3; o.visible = false; return o;
}

/* ---------- 脚。寸法は MiG-15 の、前後の車輪の間 3.18m、左右 3.81m、主輪 660mm、前輪 480mm ---------- */
let mats = null;
const M_ = () => mats || (mats = Object.fromEntries(Object.entries({ steel: [0x7f878c, .42, .75], chrome: [0xd4dade, .16, 1], tyre: [0x141517, .94, 0], hub: [0x46554b, .55, .2], plate: [0xaeb4b8, .40, .92], back: [0x66716b, .7, .1], well: [0x08090a, 1, 0], lens: [0x9aa4aa, .07, .85], gun: [0x2b2d31, .36, .85], duct: [0xffffff, .62, 0] }).map(([k, [c, r, m]]) => [k, airy(new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m, side: THREE.DoubleSide, envMapIntensity: k === 'duct' ? .06 : .42, vertexColors: k === 'duct' }), { key: 'gear' })])));
function gear() {
  const G = new THREE.Group(), m = M_(), W_ = [], put = (g, k, to = G) => { const o = new THREE.Mesh(g, m[k]); o.castShadow = o.receiveShadow = true; to.add(o); return o; }, Y = new THREE.Vector3(0, 1, 0);
  const rod = (a, b, r, k, to) => { const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A), o = put(new THREE.CylinderGeometry(r, r, d.length(), 12), k, to); o.position.copy(A).addScaledVector(d, .5); o.quaternion.setFromUnitVectors(Y, d.normalize()); return o; };
  const wheel = (c, r, w, to) => { const h = new THREE.Group(), lathe = (P, k) => { const o = put(new THREE.LatheGeometry(P.map(([x, y]) => new THREE.Vector2(x * r, y * w)), 28), k, h); o.rotation.x = PI / 2; return o; }; lathe([[.60, -.44], [.72, -.50], [.90, -.46], [.985, -.30], [1, 0], [.985, .30], [.90, .46], [.72, .50], [.60, .44]], 'tyre'); lathe([[0, -.20], [.20, -.34], [.26, -.20], [.50, -.26], [.62, -.45]], 'hub'); lathe([[0, .20], [.20, .34], [.26, .20], [.50, .26], [.62, .45]], 'hub'); h.position.set(...c); to.add(h); W_.push([h, r]); return h; };
  const plate = (c, [l, h, t], ry, rx, rz = 0, k = 'plate', to = G) => { const o = put(new THREE.BoxGeometry(l, h, t), k, to); o.position.set(...c); o.rotation.set(rx, ry, rz); return o; };
  /* 前脚 */
  const N = new THREE.Group(); G.add(N); rod([3.10, -.50, 0], [3.035, -.80, 0], .056, 'steel', N); rod([3.045, -.76, 0], [3.02, -.89, 0], .037, 'chrome', N); rod([3.02, -.88, -.125], [3.02, -.88, .125], .030, 'steel', N); for (const q of [-1, 1]) { rod([3.02, -.87, q * .118], [2.95, -1.09, q * .118], .022, 'steel', N); plate([3.30, -.775, q * .285], [1.05, .33, .012], 0, q * -.22, 0, 'plate', N); } rod([2.95, -1.09, -.13], [2.95, -1.09, .13], .024, 'steel', N); rod([3.62, -.60, 0], [3.07, -.72, 0], .020, 'steel', N); wheel([2.95, -1.09, 0], .24, .175, N); plate([3.28, -.652, 0], [1.0, .012, .36], 0, 0, 0, 'well', N);
  /* 主脚。左右で鏡に映した形 */
  const L = []; for (const q of [-1, 1]) { const g = new THREE.Group(); G.add(g); L.push(g); rod([-.40, -.10, q * 2.02], [-.255, -.72, q * 1.985], .064, 'steel', g); const low = new THREE.Group(); g.add(low); rod([-.315, -.45, q * 1.995], [-.205, -.93, q * 1.965], .043, 'chrome', low); rod([-.18, -1.0, q * 1.985], [-.18, -1.0, q * 1.74], .036, 'steel', low); rod([-.205, -.93, q * 1.965], [-.18, -1.0, q * 1.965], .050, 'steel', low); rod([-.33, -.70, q * 1.985], [-.43, -.86, q * 1.975], .016, 'steel', low); rod([-.43, -.86, q * 1.975], [-.21, -.97, q * 1.97], .016, 'steel', low); wheel([-.18, -1.0, q * 1.80], .33, .165, low); g.low = low; rod([-.38, -.12, q * 1.36], [-.30, -.50, q * 1.985], .024, 'steel', g); plate([-.33, -.50, q * 2.085], [.40, .72, .014], 0, q * .03, .22, 'plate', g); plate([-.16, -.735, q * .505], [1.02, .34, .012], 0, q * -.24, 0, 'plate', g); plate([-.36, -.168, q * 1.62], [.62, .010, .66], 0, q * .10, 0, 'well', g); }
  /* 吸気口の仕切りに付いた着陸灯 */
  { const g = new THREE.Group(); G.add(g); const o = put(new THREE.CylinderGeometry(.099, .088, .20, 24, 1, true), 'plate', g); o.rotation.z = -PI / 2; o.position.set(4.415, 0, 0); const e = put(new THREE.TorusGeometry(.096, .009, 8, 28), 'chrome', g); e.rotation.y = PI / 2; e.position.set(4.515, 0, 0); const l = put(new THREE.SphereGeometry(.20, 24, 10, 0, 2 * PI, 0, .50), 'lens', g); l.rotation.z = -PI / 2; l.position.set(4.345, 0, 0); }
  /* 近くで見る時だけの仕上げ。砲身は焼いた鋼、吸気口は奥へ行くほど暗い。飛んでいる機体の絵(mig15.webp)は、離れて見るための物なので、ここだけ上からかぶせる */
  { const g = new THREE.Group(); G.add(g); const X = (r0, r1, l, x, y, z, k, open) => { const o = put(new THREE.CylinderGeometry(r1, r0, l, 28, 1, !!open), k, g); o.rotation.z = -PI / 2; o.position.set(x + l / 2, y, z); return o; };
    for (const [x0, x1, m0, r, q, y, z] of [[3.02, 4.36, 4.34, .043, .056, -.59, .20], [2.70, 3.88, 3.86, .034, .042, -.566, -.27], [2.62, 3.72, 3.70, .034, .042, -.616, -.13]]) { X(r, r, x1 - x0, x0, y, z, 'gun'); const m1 = m0 + .195; X(q, q, m1 - m0, m0, y, z, 'gun'); X(q, q * .82, .016, m1, y, z, 'gun'); const b = put(new THREE.CircleGeometry(q * .56, 24), 'well', g); b.rotation.y = PI / 2; b.position.set(m1 + .0175, y, z); }
    const T = (geo, f) => { const P = geo.attributes.position, C = new Float32Array(P.count * 3); for (let i = 0; i < P.count; i++) { const v = f(P.getX(i), P.getY(i), P.getZ(i)); C.set([v * .98, v, v * 1.03], i * 3); } geo.setAttribute('color', new THREE.BufferAttribute(C, 3)); return geo; };
    const duct = new THREE.LatheGeometry([[.366, 4.49], [.362, 4.40], [.352, 4.20], [.338, 3.95], [.318, 3.65], [.290, 3.30], [.250, 2.95]].map(([r, x]) => new THREE.Vector2(r, x)), 72); duct.rotateZ(-PI / 2); put(T(duct, (x, y) => .15 * Math.exp(-(4.49 - x) * 5.2) * (1 - .45 * smooth((y + .1) / .4))), 'duct', g);
    for (const q of [-1, 1]) { const S_ = new THREE.PlaneGeometry(1.4, .72, 30, 16), P = S_.attributes.position; for (let i = 0; i < P.count; i++) { const d = P.getX(i) + .7, y = P.getY(i), w = .0438 + .17 * smooth(d / 1.3) + .060 * Math.exp(-((y / .13) ** 2)) * smooth(d / .10) * smooth((.75 - d) / .6) + .045 * smooth((Math.abs(y) - .22) / .14) * smooth(d / .30); P.setXYZ(i, 4.405 - d, y * (.362 - .040 * d) / .36, q * w); } S_.computeVertexNormals(); put(T(S_, (x, y) => .24 * Math.exp(-(4.405 - x) * 3.6) * (1 - .55 * smooth((Math.abs(y) - .10) / .24))), 'duct', g); }
    { const e = put(T(new THREE.CapsuleGeometry(.044, .66, 6, 18), (x, y) => .30 * (1 - .4 * smooth((Math.abs(y) - .16) / .2))), 'duct', g); e.position.set(4.405, 0, 0); }
  }
  G.nose = N; G.main = L; G.spin = a => { for (const [h, r] of W_) h.rotation.z -= a / r; }; return G;
}

/* ---------- 組み立て ---------- */
function build() {
  const w2 = v => ({ value: v }); U = { uNoise: w2(world.noise), uF: w2(new THREE.Vector2(F[0], F[2])), uR: w2(new THREE.Vector2(R[0], R[2])), uT: w2(0), uAo: w2(new THREE.Vector4(0, 0, 0, 0)), uAf: w2(new THREE.Vector4()), uPl: w2(tex.b), uPb: w2(new THREE.Vector4()), uPs: w2(new THREE.Vector2()), uJet: w2(new THREE.Vector4(0, 0, 0, 1)), uGust: w2(1) };
  group = new THREE.Group(); group.userData.land = 1; group.visible = false; group.add(dome(), land()); world.group.parent.add(group); veil = drift(); fxScene.add(veil);
  /* 並んで止まっている機体と、吹き流し。機体と同じ層に描く */
  park = new THREE.Group(); park.visible = false; const kit = craft.foe.kit, G = gear(), yaw = a => { const c = Math.cos(a), s = Math.sin(a), f = add(mul(F, c), mul(R, s)), r = cross(f, UP); return new THREE.Matrix4().makeBasis(new THREE.Vector3(...f), new THREE.Vector3(0, 1, 0), new THREE.Vector3(...r)); };
  for (const [s, d, a] of [[-372, 49, -1.05], [-398, 50.5, -1.02], [-425, 51, -1.08], [-453, 52, -1.04]]) { const o = new THREE.Group(); for (const [k, g] of Object.entries(kit.geo)) { const m = new THREE.Mesh(g, k === 'glass' ? kit.glass : SCENE.bareOf(kit).mat); if (k === 'glass') m.renderOrder = 2; o.add(m); } o.add(G.clone(true)); o.quaternion.setFromRotationMatrix(yaw(a)); o.position.fromArray(at(s, d, WHEEL)); park.add(o); }
  { const m = M_(), pole = new THREE.Mesh(new THREE.CylinderGeometry(.045, .06, 6.2, 8), m.steel); pole.position.fromArray(at(-318, -39, 3.1)); sock = new THREE.Mesh(new THREE.CylinderGeometry(.17, .42, 2.6, 14, 8, true), airy(new THREE.MeshStandardMaterial({ color: 0xd8d2c4, roughness: .9, side: THREE.DoubleSide }), { key: 'gear' })); sock.geometry.rotateZ(PI / 2); sock.geometry.translate(-1.3, 0, 0); sock.geometry.scale(-1, 1, 1); sock.base = sock.geometry.attributes.position.array.slice(); sock.position.fromArray(at(-318, -39, 6.0)); const f = norm(add(mul(F, .54), mul(R, -.84))), r = cross(f, UP); sock.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(...f), new THREE.Vector3(0, 1, 0), new THREE.Vector3(...r))); sock.frustumCulled = false; park.add(pole, sock); }
  scene.add(park); legs = gear(); S.ready = true;
}
/* 吹き流しのはためき */
function flutter(t) { const P = sock.geometry.attributes.position, B = sock.base; for (let i = 0; i < B.length; i += 3) { const x = B[i], k = x / 2.6; P.array[i + 1] = B[i + 1] - .50 * k * k * (1 + .25 * Math.sin(t * 1.3)) + .11 * k * Math.sin(t * 9 - x * 2.7); P.array[i + 2] = B[i + 2] + .13 * k * Math.sin(t * 7.3 - x * 2.2 + 1); } P.needsUpdate = true; sock.geometry.computeVertexNormals(); }
let going = null;
const load = () => going || (going = (async () => { const pic = async n => PLATE.lift(await fetchFile('war/' + n), { mip: false }); const [a, b] = await Promise.all([pic('an_a.webp'), pic('an_b.webp')]); tex = { a, b }; build(); })());
/* 遠くの絵を替える */
const back = k => { const q = k ? { t: tex.b, b: [-2, -.12, 30, 1.9] } : { t: tex.a, b: [-52, -.4, 88, 3.2] }, D = PI / 180; U.uPl.value = q.t; U.uPb.value.set(...q.b.map(v => v * D)); U.uPs.value.set(0, 2 / q.t.size[1]); };

/* ---------- 入る、出る ---------- */
const SKY = { cover: .16, base: 5400, top: 6000, fog: 1500, fogTop: 15, lumpy: 0, haze: 17000, tone: [2.75, 2.98, 3.36], mist: [1.10, 1.02, .98], wind: [5, 2] };
/* 朝の空と光。計算に少し掛かるので、前の、動かない画の間に済ませておく(coda.js) */
function dawn() { if (was) return; was = { hour: prefs.hour, dusk: airU.uDusk.value }; HOURS.andong = [122, 7.5, '']; EXPO.andong = 1.10; prefs.hour = 'andong'; aimSun('andong'); tuneAir(); air.sunAt = () => [7.9, 6.25, 4.75]; WX.set(SKY); /* もやを通った朝日。計算どおりだと雪が砂の色になるので、赤みを弱める */ airU.uDusk.value = .46; }
/* 空を元へ戻す */
function dusk() { if (!was) return; airU.uDusk.value = was.dusk; prefs.hour = was.hour; aimSun(was.hour); tuneAir(); WX.set('clear'); was = null; }
function enter() {
  const w = fight; if (!was) dawn(); S.on = true; S.t = 0; S.n = 0; S.fed = 0; S.over = 0; Object.assign(was, { ground: groundAt, sea: airU.uSeaK.value.x, up: world.update }); world.group.visible = false; group.visible = park.visible = veil.visible = true; groundAt = () => 0; airU.uSeaK.value.x = -9000;
  world.update = (cam, dt) => { WX.step(dt); wxU.uWx.value.x = 0; /* 光と霞だけを薄曇りにする。高い空の雲は描かない */ airU.uTime.value += dt; U.uT.value += dt; }; w.me.sunk = true; w.me.rail = { k: 'park' }; w.foe.sunk = false; w.foe.alive = true; w.foe.took = {}; w.foe.hp = 100; MIG52.go(w, 'coda'); w.foe.rail = { fly() {} }; WRECK.mend(craft.foe); /* ひと月前の、傷のない機体 */ craft.foe.root.add(legs); legs.visible = true; SCENE.S.shot = SCENE.S.wake = null; bits.length = 0; w.shots.length = 0; shot(0);
}
function leave() { S.on = false; FOLEY.away(); group.visible = park.visible = veil.visible = false; world.group.visible = true; legs.removeFromParent(); groundAt = was.ground; world.update = was.up; airU.uSeaK.value.x = was.sea; dusk(); fight.me.sunk = false; fight.foe.sunk = true; bits.length = 0; post.cut(); }
/* 画を替える */
function shot(n) { S.n = n; S.c = 0; back(n); park.visible = !!n; bits.length = 0; const w = fight; fly(w.foe, w, 0); SCENE.fresh(w.foe); if (!n) for (let i = 0; i < 46; i++) blow(-i * .06); post.cut(); }

/* ---------- 走る機体 ---------- */
/* 推力(0〜1)。止まったまま上げきって、放す */
const power = () => S.n ? 1 : lerp(.34, 1, smooth((S.t - .35) / 2.3));
function fly(o, w, dt) {
  const D = PI / 180; let s, d = 0, v = 0, h = 0, a = 0, r = 0, dip = 0;
  if (!S.n) { const p = power(), go = Math.max(0, S.t - (TA - .42)); s = STAND + go * go * 1.6; dip = -.55 * smooth((p - .5) / .5) * (1 - smooth(go / .22)) + .35 * smooth(go / .3); a = dip * D; const q = .0016 + .0032 * p; h = q * (Math.sin(S.t * 117) + Math.sin(S.t * 83 + 1)) * .5; r = q * .55 * Math.sin(S.t * 97 + 2); }
  else { const t = S.c; s = S0 + V0 * t + .5 * ACC * t * t; v = V0 + ACC * t; const up = Math.max(0, t - OFF); a = D * (7.4 * smooth((t - 2.7) / 1.7) + .16 * Math.sin(t * 7.1) * (up ? 0 : 1)); h = 1.62 * up * up; const j = up ? Math.exp(-up * 6) : 1; h += .014 * j * Math.sin(t * 23) * Math.sin(t * 5.1); r = D * (.45 * j * Math.sin(t * 6.1 + .6) + .9 * smooth(up / .8) * Math.sin(up * 2.4)); d = .10 * Math.sin(t * .9); }
  const f = add(mul(F, Math.cos(a)), [0, Math.sin(a), 0]), x = -.18; o.nose = o.f = norm(f); o.u = o.cu = norm(spin(flat(UP, o.nose), o.nose, r)); const c = at(s - x * Math.cos(a), d, h + WHEEL * Math.cos(a) - x * Math.sin(a)); o.pos = c; o.V = v; o.pin = 1; o.n = 1; o.w = 0; o.aoa = 0; o.stall = 0; o.shake = 0; o.thr = power() > .8 ? .86 : .5; o.ground = 0; S.s = s; S.h = h;
  if (legs) { const k = S.n ? smooth((S.c - OFF) / .30) : 0; for (const g of legs.main) g.low.position.y = -.17 * k; legs.nose.position.y = S.n ? -.06 * smooth((S.c - 2.9) / .5) : -dip * .055; legs.spin(v * dt); }
  U.uAo.value.set(c[0], c[2], h, S.on ? 1 : 0); void w;
}
/* 後ろへ吹き飛ばされる雪 */
function blow(age = 0) {
  const s = S.s, k = power(), n = S.n; if (!n) { const q = at(s - rand(7, 17), rand(-1.6, 1.6), rand(.2, 1.0)), e = rand(-1, 1); bit({ p: q, v: add(mul(F, -rand(9, 20) * k), add(mul(R, e * rand(2, 5) - 3.4), [0, rand(.4, 2.3) * k, 0])), r: rand(.6, 1.1), grow: rand(3.0, 5.4) * (.5 + .5 * k), life: rand(1.5, 2.9), t: Math.max(0, -age), col: TINT(1), a: .10 + .13 * k, drag: .85 }); return; }
  const q = at(s - rand(6, 13), rand(-1.4, 1.4), .3), e = rand(-1, 1); bit({ p: q, v: add(mul(F, rand(-15, 3)), add(mul(R, e * rand(2, 6) - 5.2), [0, rand(.3, 2.6), 0])), r: rand(.7, 1.3), grow: rand(3.2, 6.4), life: rand(1.6, 4.4), col: TINT(1), a: rand(.07, .21) * (S.h > .6 ? Math.max(0, 1 - (S.h - .6) / 1.8) : 1), drag: .9 });
}
/* 雪煙の色。日の当たる側の、明るく暖かい白 */
const TINT = k => { const q = rand(.86, 1.06) * k; return [.93 * q, .97 * q, 1.03 * q]; };
function step(dt) {
  S.t += dt; S.c += dt; trails[fight.foe.slot] = []; soot[fight.foe.slot] = []; flutter(S.t); if (!S.n && S.t >= TA) shot(1); fly(fight.foe, fight, dt); U.uGust.value = S.n ? .85 + .25 * Math.sin(S.t * .8) : 1.1; S.fed += dt * (S.n ? (few ? 20 : 38) : (few ? 14 : 26) * power()); while (S.fed > 1) { S.fed--; blow(); }
  noise_();
  if (S.n) { const p = fight.foe.pos, q = sub(p, EYE), e = PI / 180; U.uJet.value.set(Math.atan2(q[0], -q[2]), Math.atan2(q[1] + .6, Math.hypot(q[0], q[2])) + 0 * e, clamp(260 / len(q), .4, 1.6), 1); } else U.uJet.value.set(0, 0, 0, .5);
}
/* 1つ目は目の前、2つ目は遠くから近づく。越える音の山は、画面が黒くなった少し後に来る */
function noise_() {
  if (!S.n) { FOLEY.jet({ p: smooth((S.t - .30) / 2.5), v: lerp(.42, .92, power()), cut: 12500 }); return; }
  const p = fight.foe.pos, r = Math.max(4, len(sub(p, EYE))), v = V0 + ACC * S.c; FOLEY.jet({ p: 1, v: clamp((62 / (r + 16)) ** .80, .14, 1.05), cut: clamp(620 + 15500 * Math.exp(-r / 88), 600, 15000), k: 343 / (343 - v) / 1.10 }); if (!S.over && S.c > 4.92) { S.over = 1; FOLEY.over(0, 1.15); }
}
const EYE = at(0, 2.3, 1.2);

/* ---------- カメラ。どちらも三脚に載せたまま動かさない ---------- */
function cam_() {
  let p, f, fov; const D = PI / 180, look = (az, el) => [Math.sin(az * D) * Math.cos(el * D), Math.sin(el * D), -Math.cos(az * D) * Math.cos(el * D)]; cam.pit = 0; CX = W / 2; CY = H / 2; view.shake = 0; view.look = 0;
  if (!S.n) { const n = STAND + 4.55; p = at(n + 3.35, -1.26, .55); const q = power(), j = .00030 * q; f = norm(add(norm(sub(at(n - 1.4, -.04, 1.17), p)), [j * Math.sin(S.t * 71), j * Math.sin(S.t * 89 + 1), 0])); fov = W / H < 2 ? Math.min(42, 2 * Math.atan(Math.tan(13.5 * D) * 2 / (W / H)) / D) : 27; }
  else { const n = len(sub(fight.foe.pos, EYE)), j = .00014 + .0019 * Math.exp(-n / 42); p = EYE; const w = W / H, h = Math.atan(Math.tan(5.1 * D) * w) / D; f = look(12 + h * .13 + (j * Math.sin(S.t * 61) + j * .7 * Math.sin(S.t * 97)) / D, 2.75 + 5.2 * smooth((S.c - 5.0) / .95) + j * Math.sin(S.t * 73 + 2) / D); fov = 10.2; }
  view.f = f; view.u = UP; view.fov = fov; aimCamera(p, f, UP, fov, true); return true;
}
return { S, TA, TB, load, dawn, dusk, enter, leave, step, cam: cam_, at, power, over: () => S.n === 1 && S.c > TB, get group() { return group; }, peek(on) { group.visible = park.visible = veil.visible = on; if (on) craft.foe.root.add(legs); else legs.removeFromParent(); } };
})();
