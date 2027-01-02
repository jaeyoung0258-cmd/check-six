'use strict';
/* ==================================================================
   効果。帯(曳光弾・噴射炎・翼端の筋)と粒(煙・火・水しぶき)を
   それぞれ1回の描画にまとめる
   ================================================================== */
function makeFx(tex, uni, boomA, boomB, noise, fine) {      // fine: 爆発と煙に細かい模様を足す。力の弱い電話では省く
  for (const t of [boomA, boomB]) { t.flipY = false; t.colorSpace = THREE.NoColorSpace; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; }
  const SN = 4200, PN = FIFTY ? 1040 : 700, quad = (x0) => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([x0, -1, 0, 1, -1, 0, 1, 1, 0, x0, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = 0; return g; };
  const buf = (g, name, n, k) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * k), k); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(name, a); return a; };
  const over = { transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };
  const px = { value: .001 };
  /* 深度と雲を読み、物に隠れる所は消し、触れる所と雲の奥はなじませる */
  const deep = { uDepth: { value: null }, uCloud: { value: null }, uNF: { value: new THREE.Vector2(1, 2) }, uInv: { value: new THREE.Vector2(1, 1) }, uSunC: airU.uSunC, uSkyE: airU.uSkyE, uNight: airU.uNight };
  const ROOM = `uniform highp sampler2D uDepth; uniform sampler2D uCloud; uniform vec2 uNF,uInv; uniform vec3 uSunC,uSkyE; uniform float uNight; varying float vZ;
    float room(float soft){ vec2 u=gl_FragCoord.xy*uInv; float d=texture2D(uDepth,u).r,z=d>=1.?1e6:(uNF.x*uNF.y)/((uNF.y-uNF.x)*(1.-d)+uNF.x); vec4 k=texture2D(uCloud,u); return clamp((z-vZ)/soft,0.,1.)*mix(1.,k.z,smoothstep(.72,1.35,vZ/k.w)); }`;

  const sg = quad(0), sA = buf(sg, 'aA', SN, 4), sB = buf(sg, 'aB', SN, 4), sC = buf(sg, 'aC', SN, 4);
  const streaks = new THREE.Mesh(sg, new THREE.ShaderMaterial({
    ...over, depthTest: false, uniforms: { uPx: px, uNoise: { value: noise }, ...uni, ...deep },
    vertexShader: `attribute vec4 aA,aB,aC; uniform float uPx; uniform vec3 uSun; varying vec2 vP; varying vec4 vC; varying float vK,vZ; varying vec4 vW;
      varying float vF; void main(){ vec3 p=mix(aA.xyz,aB.xyz,position.x); vec4 mv=viewMatrix*vec4(p,1.); vec3 s=cross(mat3(viewMatrix)*(aB.xyz-aA.xyz),mv.xyz); s/=length(s)+1e-5;
        float w=max(aA.w,-mv.z*uPx); mv.xyz+=s*position.y*w; vP=position.xy; vC=aC; vC.a*=sqrt(clamp(aA.w/w,.12,1.)); vK=aB.w; vec3 L=mat3(viewMatrix)*uSun; vW=vec4(dot(p,vec3(.71,.31,.63)),dot(p,vec3(-.42,.80,.43)),dot(s,L),aA.w); vC.a*=1.; float fc=dot(normalize(cross(s,normalize(mat3(viewMatrix)*(aB.xyz-aA.xyz)+1e-6))),L); vF=abs(fc); vZ=-mv.z; gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `varying vec2 vP; varying vec4 vC,vW; varying float vK,vF; uniform sampler2D uNoise; ${ROOM}
      void main(){ float x=vP.x,y=abs(vP.y),a,k=0.; vec3 c=vC.rgb;
        if(vK<.5){ float core=exp(-y*y*14.); a=(exp(-y*y*3.5)*.55+core)*pow(x,1.3)*smoothstep(1.,.96,x); c=mix(c,vec3(1.,.97,.86),core*smoothstep(.25,.75,vC.g)*.85+core*.18)*(3.+14.*core); k=.25; }
        else if(vK<1.5){ float e=1.-x*.86; a=smoothstep(e,e*.25,y)*pow(1.-x,1.15)*(1.+.55*sin(x*30.-1.2)*exp(-x*2.6)); c=mix(c,vec3(1.,.95,.85),smoothstep(e*.55,0.,y)*(1.-x)*.85)*7.; }
        else if(vK>2.5){ k=1.; a=smoothstep(1.,.45,y); }                       // 訓練の図の線。光の当たり方に左右されない
        else { k=1.; float yy=vP.y,l=clamp(.42+.58*(yy*vW.z+sqrt(max(0.,1.-yy*yy))*vF),.12,1.),q=smoothstep(.10,.6,vW.w); vec4 n=texture2D(uNoise,vW.xy*.021),n2=texture2D(uNoise,vW.yx*.083); a=exp(-yy*yy*2.4)*(1.-yy*yy)*mix(1.,.45+1.15*n.a*(.5+n2.a),q); c*=uSunC*.27*mix(1.,l,q)+uSkyE*.27; if(vK>2.1) a*=smoothstep(0.,.42,x)*smoothstep(1.,.58,x); }
        a*=vC.a*room(.35); if(vK>1.5) a*=smoothstep(3.,20.,vZ);      // 目の前を通る航跡は、点ごとの遠さで薄くする(頂点で薄くすると、長い一節がカメラを横切る時に四角く残る)
        gl_FragColor=vec4(c*a,a*k); }` }));
  const pg = quad(-1), pA = buf(pg, 'aA', PN, 4), pB = buf(pg, 'aB', PN, 4), pC = buf(pg, 'aC', PN, 4);
  const puffs = new THREE.Mesh(pg, new THREE.ShaderMaterial({
    ...over, depthTest: false, uniforms: { uPuff: { value: tex }, uBA: { value: boomA }, uBB: { value: boomB }, uNoise: { value: noise }, ...uni, ...deep },
    vertexShader: `attribute vec4 aA,aB,aC; varying vec2 vUv,vP; varying vec4 vC; varying vec4 vS; varying float vZ,vR,vFr;
      void main(){ vec4 mv=viewMatrix*vec4(aA.xyz,1.); float s=sin(aB.y),k=cos(aB.y); vec2 p=position.xy; mv.xy+=vec2(p.x*k-p.y*s,p.x*s+p.y*k)*aA.w; mv.z+=min(aA.w*.4,3.);
        float q=mod(aB.x,2.),w=floor(aB.x/2.); vUv=(vec2(q,w)+vec2(p.x*.5+.5,.5-p.y*.5)*.99+.005)*.5; vP=p; vC=aC; if(aB.z<.5) vC.a*=smoothstep(4.,24.,-mv.z);${FIFTY ? ' if(aB.w>1.5) vC.a*=smoothstep(.35,1.30,-mv.z/aA.w);' : ''}               // カメラの目の前の煙は薄くする
        vS=vec4(aB.z,aB.w,k,s); vZ=-mv.z; vR=aA.w; vFr=aB.x; gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `uniform sampler2D uPuff; uniform vec3 uSun; varying vec2 vUv,vP; varying vec4 vC,vS; varying float vR,vFr; uniform sampler2D uBA,uBB,uNoise; ${ROOM}
      vec2 cell(float f,vec2 q){ return (vec2(mod(f,6.),floor(f/6.))+q)/6.; }
      vec3 flame(float h){ return 18.*pow(h,2.3)*vec3(1.,mix(.13,.62,smoothstep(.15,1.3,h)),.22*smoothstep(.55,1.5,h)); }      // すすけた赤 → 橙 → 黄 → 白
      void main(){ float rm=room(vR*.45+.2); if(rm<=0.) discard;
        if(vS.y>1.5){ ${FIFTY ? 'if(vC.a<.004) discard; ' : ''}float f0=floor(vFr),m=vFr-f0,f1=min(f0+1.,35.); vec2 q=vec2(vP.x*.5+.5,.5-vP.y*.5)*.99+.005; ${fine && FIFTY ? 'q=clamp(q+(vec2(texture2D(uNoise,vP*.22+vS.zw*1.7).a,texture2D(uNoise,vP.yx*.22-vS.wz*2.3).a)-.5)*.045,.004,.996); ' : ''}vec4 a=mix(texture2D(uBA,cell(f0,q)),texture2D(uBA,cell(f1,q)),m); if(a.a<.004) discard; vec4 b=mix(texture2D(uBB,cell(f0,q)),texture2D(uBB,cell(f1,q)),m);
          vec3 L=mat3(viewMatrix)*uSun; L.xy=vec2(L.x*vS.z+L.y*vS.w,L.y*vS.z-L.x*vS.w); vec3 P=max(L,0.),N=max(-L,0.); float lit=dot(a.rgb,P*P)+dot(b.rgb,N*N),amb=dot(a.rgb+b.rgb,vec3(.1667));
          vec2 g=vP/mix(.34,1.,smoothstep(0.,20.,vFr)); float n=${fine ? FIFTY ? 'mix(.57,texture2D(uNoise,g*.21+vS.zw*2.7).b,.35)' : 'texture2D(uNoise,g*.21+vS.zw*2.7).b' : '.57'},n2=${fine ? FIFTY ? 'mix(.46,texture2D(uNoise,g.yx*.50-vS.zw*1.9).a,.22)' : 'texture2D(uNoise,g.yx*.50-vS.zw*1.9).a' : '.46'},e=clamp(1.+(n2-.46)*3.4*(1.-a.a),0.,1.6),h=b.a*b.a*3.*mix(.60,1.20,smoothstep(.08,.40,amb))*(.52+.62*n)*(.40+1.30*n2);      // 近くで見た時の細かいこぶと、むら
          ${FIFTY ? `{ float ag=clamp(smoothstep(6.,22.,vFr)*1.35-.30+(texture2D(uNoise,g*.13+vS.wz*3.1).a-.5)*1.2,0.,1.); h*=mix(1.,.30+1.1*(1.-smoothstep(.10,.36,amb)),ag); if(vS.x>.01) rm*=mix(1.,smoothstep(.34,1.,texture2D(uBA,cell(f0,q),4.).a),smoothstep(1.,7.,vFr)); }      /* 식는 것은 고르지 않다。겉부터 검댕이 덮고, 파인 곳에만 불이 남는다。가장자리는 번지게 */` : ''}
          gl_FragColor=vec4((vC.rgb*(.62+.36*n+.38*n2)*(uSunC*.46*lit+uSkyE*.42*amb)*(1.-.75*smoothstep(0.,.35,h)*vS.x)+flame(h*max(1.,vS.x))*min(vS.x,1.)*mix(1.,.40,uNight))*vC.a*rm*e,a.a*vC.a*rm*e); return; } if(vS.x>.5){ float r=dot(vP,vP); float a=(exp(-r*3.6)+exp(-r*22.)*1.6)*(1.-r)*vC.a*rm; if(a<=0.) discard; gl_FragColor=vec4(mix(vC.rgb,vec3(1.,.97,.9),exp(-r*16.))*a*9.,0.); return; }
        vec4 t=texture2D(uPuff,vUv); float a=t.a*vC.a*rm; if(a<.004) discard; vec2 n=t.rg*2.-1.; n=vec2(n.x*vS.z+n.y*vS.w,n.x*vS.w-n.y*vS.z);
        float l=clamp(dot(normalize(vec3(n,.7)),mat3(viewMatrix)*uSun)*${FIFTY ? '.24+.76+(t.b-.5)*.36' : '.45+.62+(t.b-.5)*.5'},.2,1.25); vec3 c=vC.rgb*(uSunC*.24*l*l+uSkyE*.27);
        if(vS.y>.5){ float h=clamp(vC.g*1.35-.12+(t.b-.5)*1.1-dot(vP,vP)*.35,0.,1.); c=mix(vec3(.16,.03,.01),vec3(.95,.25,.03),smoothstep(0.,.38,h)); c=mix(c,vec3(1.,.66,.18),smoothstep(.3,.62,h)); c=mix(c,vec3(1.,.95,.72),smoothstep(.58,.95,h)); c*=1.2+13.*h*h; a*=smoothstep(-.02,.12,h+t.a*.2); }
        gl_FragColor=vec4(c*a,a*(1.-vS.y*.22)); }` }));
  streaks.frustumCulled = puffs.frustumCulled = false; puffs.renderOrder = 6; streaks.renderOrder = 7;
  let sn = 0; const list = [];
  return {
    streaks, puffs, px, deep,
    eye: [0, 0, 0], fwd: [0, 0, -1],
    begin() { sn = 0; list.length = 0; },
    /* kind 0:曳光弾(bが先端) 1:噴射炎(aが根元) 2:白い筋 2.3:両端がぼけた筋(すぐ横を流れる霧は plunge.js、水と土の筋は jet) 3:図の線 */
    streak(a, b, w, kind, col, alpha) { if (sn >= SN || alpha < .01) return; const i = sn++ * 4; sA.array[i] = a[0]; sA.array[i + 1] = a[1]; sA.array[i + 2] = a[2]; sA.array[i + 3] = w; sB.array[i] = b[0]; sB.array[i + 1] = b[1]; sB.array[i + 2] = b[2]; sB.array[i + 3] = kind; sC.array[i] = col[0]; sC.array[i + 1] = col[1]; sC.array[i + 2] = col[2]; sC.array[i + 3] = alpha; },
    /* glow 1:光の玉。hot 1:自ら光る火、0:日が当たる煙 */
    puff(p, r, k, rot, col, alpha, glow, hot) { if (alpha < .01) return; const e = this.eye, f = this.fwd; list.push({ z: (p[0] - e[0]) * f[0] + (p[1] - e[1]) * f[1] + (p[2] - e[2]) * f[2], p, r, k, rot, col, alpha, glow, hot }); },
    end() {                                   // 粒は遠い順に描く
      list.sort((a, b) => b.z - a.z); const pn = Math.min(PN, list.length), skip = list.length - pn;
      for (let j = 0; j < pn; j++) { const q = list[j + skip], i = j * 4; pA.array.set(q.p, i); pA.array[i + 3] = q.r; pB.array[i] = q.k; pB.array[i + 1] = q.rot; pB.array[i + 2] = q.glow; pB.array[i + 3] = q.hot; pC.array.set(q.col, i); pC.array[i + 3] = q.alpha; }
      sg.instanceCount = sn; pg.instanceCount = pn; for (const a of [sA, sB, sC, pA, pB, pC]) a.needsUpdate = true;
    }
  };
}

/* ---------- 粒の動き ---------- */
let bits = [];
const rand = (a, b) => a + (b - a) * Math.random();
const anyDir = () => { const z = rand(-1, 1), a = rand(0, 6.283), r = Math.sqrt(1 - z * z); return [r * Math.cos(a), z, r * Math.sin(a)]; };
const bit = o => {  if (bits.length < (FIFTY ? few ? 980 : 1700 : 640)) bits.push({ t: 0, k: Math.random() * 4 | 0, rot: rand(0, 6.28), spin: rand(-.5, .5), drag: 1, fall: 0, grow: 1, hot: 0, glow: 0, ...o }); };

/* 遠くの火花や水柱も点としては見えるよう、見かけの大きさに下限を置く */
const atLeast = (p, r, k) => Math.max(r, len(sub(p, view.pos)) * k);

function smokeFrom(o, v, dt) {                // 傷んだ機体が引く煙と火
  if (o.wreck || o.ward && mode === 'fight') return;      // 壊れた機体は wreck.js、大きな機体は hitfx.js が出す
  if (FIFTY) return SCENE.hurt(o, v, dt);
  const E = o.fit.engine, sick = Math.max(o.fire ? 1 : 0, (.62 - E) * 2, (50 - o.hp) / 50); if (sick <= 0 || o.sunk) return;
  o.smokeT = (o.smokeT || 0) - dt; if (o.smokeT > 0) return; const gap = .016 * (fight?.team && mode === 'fight' ? Math.max(1, .8 * fight.all.filter(q => !q.sunk && (q.fire || q.hp < 30)).length) : 1), late = -o.smokeT, n = Math.min(3, 1 + Math.floor(late / gap)); o.smokeT = Math.max(0, o.smokeT + n * gap);      // 1コマが長い時は、通ってきた間に分けて置く
  const [e0, e1] = o.p.hull.eng, J = o.ward || o.p.engine === 'prop' ? [] : LOOK[o.type].jets, T = o.took || {}, j = J[o.limp ?? (o.limp = J.length < 2 ? 0 : (T.wingL || 0) > (T.wingR || 0) ? 1 : (T.wingR || 0) > (T.wingL || 0) ? 0 : Math.random() * 2 | 0)], y = j ? j[1] : o.p.hull.body[2], p = local(v, [o.p.engine === 'prop' ? e0 : lerp(e0, e1, .35), y, (j ? j[2] : 0) + rand(-.2, .2)]),      // 双発は、傷んだ側の発動機から
     dark = o.fire || sick > .6, g = dark ? rand(.035, .06) : rand(.40, .55);
  for (let i = 0; i < n; i++) boom(mad(p, o.f, -o.V * Math.min(dt, Math.max(0, late - i * gap))), add(mul(o.f, o.V * .10), mul(anyDir(), 2.2)), dark ? 2.2 : 1.1, { grow: dark ? 15 : 6, life: dark ? 3.1 : 1.7, f0: rand(20, 27), fire: 0, col: [g, g, g * 1.03], a: (dark ? .92 : .42) * clamp(.4 + sick, 0, 1), drag: 1.5 });
  if (o.fire || !o.alive) boom(mad(p, o.f, rand(-1.8, .8) - o.V * .80 * dt), add(mul(o.f, o.V * .80), mul(anyDir(), 3)), rand(1.7, 2.8), { grow: 2.6, life: rand(.16, .38), f0: rand(5, 9), f1: 21, fire: 1.45, a: .95, drag: 1.4 });
}
function sparkAt(p, he, vel) {                // 命中:榴弾は閃光と小さな煙、徹甲弾は火花
  const k = he || .55; bit({ p, v: vel, r: atLeast(p, .5 * k, .0034 * k), grow: atLeast(p, 1.4 * k, .006 * k), life: .10 + .05 * k, col: [1, .78, .42], a: 1, glow: 1 });
  if (he) bit({ p, v: mul(vel, .5), r: .4 * k, grow: atLeast(p, 3 * k, .006), life: .7, col: [.30, .29, .28], a: .55, drag: 3 });
  for (let i = 0; i < 2 + k * 2; i++) bit({ line: 1, p, v: add(mul(vel, .85), mul(anyDir(), rand(20, 70))), r: .06, life: rand(.10, .35), col: [1, .82, .45], a: 1, drag: 1.5 });
}
function splashAt(p, wet, big = 1) { for (let i = 0; i < 2 + big; i++) bit({ p: [p[0] + rand(-.4, .4) * big, p[1] + .4, p[2] + rand(-.4, .4) * big], v: [rand(-1.5, 1.5) * big, rand(5, 13) * Math.sqrt(big), rand(-1.5, 1.5) * big], r: atLeast(p, .5 * big, .0012), grow: atLeast(p, 1.6 * big, .0022), life: rand(.7, 1.3), col: wet ? [.93, .96, .97] : [.60, .52, .40], a: .8, fall: 12, drag: .7 }); }
/* 1950년대 편의 불덩이。둥근 그림 석 장을 겹치면 공처럼 보인다。크고 작은 것을 날아가던 쪽으로 찢어 놓고, 불이 꺼진 자리에는 검은 연기가 남는다 */
function torn_(p, v, k) {
  const n = few ? 8 : 13, V = len(v), F = V > 1 ? mul(v, 1 / V) : UP; for (let i = 0; i < n; i++) { const u = i / (n - 1), d = anyDir(), core = i % 3 === 0, r = (core ? rand(13, 19) : rand(5, 10)) * k; boom(add(p, add(mul(F, lerp(12, -26, u) * k * Math.min(1, V / 40)), mul(d, (core ? rand(1, 7) : rand(5, 13)) * k))), add(mul(v, lerp(.80, .26, u)), add(mul(d, (core ? rand(4, 12) : rand(8, 20)) * Math.sqrt(k)), [0, rand(0, 9) * k, 0])), r, { grow: r * rand(.7, 1.1), life: (core ? rand(1.7, 2.6) : rand(1.0, 1.9)) * clamp(k, .6, 1.2), wait: u * .10, fire: rand(.95, 1.4), a: .96, drag: rand(1.1, 1.9) }); }
  for (let i = 0; i < (few ? 3 : 5); i++) { const d = anyDir(); boom(add(p, mul(d, rand(4, 15) * k)), add(mul(v, rand(.2, .6)), add(mul(d, rand(4, 12) * k), [0, rand(2, 8) * k, 0])), rand(6, 11) * k, { grow: rand(13, 20) * k, life: rand(3.2, 5.2), f0: rand(21, 27), fire: 0, wait: rand(.25, .6), col: [.05, .047, .044], a: .8, drag: 1.5 }); }
}
function blast(p, v, big) {                   // 爆発。big=1 で機体1機ぶん
  if (FIFTY && fight?.me.why === 'crash') return;      // 雪の上に落ちた時は、fifty.js の smash だけ
  GLIM.flash(p, v, big);
  const R = 38 * Math.pow(big, .85), far = len(sub(p, view.pos)); bit({ p, v: mul(v, .8), r: Math.max(8 * big, far * .016), grow: Math.max(24 * big, far * .045), life: .17, col: [1, .84, .58], a: clamp(far / (260 * big), .22, 1), glow: 1 });      // すぐそばでは、画面が真っ白にならないように弱める
  if (FIFTY) torn_(p, v, Math.pow(big, .85)); else boom(p, mul(v, .62), R, { life: 2.9 }), boom(mad(p, anyDir(), R * .30), mad(mul(v, .52), anyDir(), 7 * big), R * .72, { life: 2.5, wait: .04, a: .95 });
  if (big > .5) { if (!FIFTY) boom(mad(p, anyDir(), R * .45), mad(mul(v, .74), anyDir(), 12 * big), R * .60, { life: 2.3, wait: .13 }); bit({ ring: 1, p, v: [0, 0, 0], r: 6, grow: 190 * big, life: .55, a: 1, drag: 0 }); }
  if (!FIFTY) for (let i = 0; i < 5 * Math.min(1.4, big + .2); i++) boom(p, mad(mul(v, .80), anyDir(), rand(28, 75) * Math.sqrt(big)), rand(1.6, 3.0) * Math.sqrt(big), { life: rand(1.3, 2.4), f0: 8, trail: 1, fall: 9.8, drag: .5, grow: 2 });
  for (let i = 0; i < 26; i++) bit({ line: 1, p, v: mad(mul(v, .85), anyDir(), rand(30, 120) * Math.sqrt(big)), r: .14, life: rand(.6, 1.9), col: [1, .62, .25], a: 1, fall: 9.8, drag: .5 });
}
const boom = (p, v, r, o) => bit({ boom: 1, p, v, r, grow: r * .16, life: 2.9, f0: 0, f1: 35, fire: 1, rot: rand(0, 6.28), spin: rand(-.12, .12), col: [.062, .058, .055], a: 1, drag: 1.0, ...o });
function moveBits(dt, fx) {
  for (let i = bits.length - 1; i >= 0; i--) {
    const b = bits[i]; if (b.wait > 0) { b.wait -= dt; b.p = mad(b.p, b.v, dt); continue; }
    b.t += dt; if (b.t >= b.life) { bits.splice(i, 1); continue; }
    const u = b.t / b.life, q = Math.exp(-b.drag * dt); b.v = [b.v[0] * q, b.v[1] * q - b.fall * dt, b.v[2] * q]; b.p = mad(b.p, b.v, dt); b.rot += b.spin * dt;
    if (b.line) { fx.streak(mad(b.p, b.v, -.03), b.p, b.r, 0, b.col, b.a * (1 - u)); if (b.trail && Math.random() < .6) bit({ p: b.p, v: [0, 1, 0], r: .35, grow: 1.8, life: .9, col: [.17, .16, .15], a: .42 * (1 - u) }); continue; }
    if (b.jet) { fx.streak(mad(b.p, b.v, -b.jet), b.p, b.r + b.grow * u, 2.3, b.col, b.a * (1 - u) ** 1.3 * Math.min(1, b.t * 14) * (b.jet > .06 ? smooth(Math.hypot(...b.v) / 24) : 1)); continue; }      // 水と土の筋。飛ぶ向きに長く、両端が細って消える
    if (b.ring) { burn.ring(b.p, b.r + b.grow * u, b.a * (1 - u) ** 1.5); continue; }
    if (b.boom) { const f = b.f0 + (b.f1 - b.f0) * Math.pow(u, .645); fx.puff(b.p, b.r + b.grow * (b.fire ? 1 - Math.exp(-u * 3.2) : Math.sqrt(u)), f, b.rot, b.col, b.a * (1 - smooth((u - .55) / .45)) * Math.min(1, u * 40), b.fire, 2); if (b.trail && b.t > (b.tt || 0)) { b.tt = b.t + .035; bit({ boom: 1, p: b.p, v: mul(b.v, .08), r: b.r * .7, grow: b.r * 1.3, life: rand(1.1, 1.9), f0: rand(22, 28), f1: 35, fire: 0, rot: rand(0, 6.28), spin: 0, col: b.col, a: .55 * (1 - u), drag: 1.2 }); } continue; }
    const r = b.r + b.grow * (1 - Math.exp(-u * 2.6)) * 1.08, a = b.a * (b.glow ? (1 - u) ** 1.5 : Math.min(1, u * 14) * (1 - u) ** (b.hot ? .8 : 1.3));
    const col = b.hot ? [1, b.col[1] * (1 - u), 0] : b.col; fx.puff(b.p, r, b.k, b.rot, col, a, b.glow, b.hot);
  }
}
