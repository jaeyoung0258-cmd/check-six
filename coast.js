'use strict';
/* ==================================================================
   通営の海辺らしい物。牡蠣の養殖いかだ、漁船と旅客船、生けす、防波堤と岸壁、灯台、橋、送電線、ビニールハウス、道の車
   置き場所は coast.json にあり、衛星画像に写っている物の位置をそのまま読み取ってある(tools/low_make.py)
   種類ごとに1つの形を並べて描き、遠い物は小さくしてから消す。飛行の計算には関わらない
   ================================================================== */
/* 小さな形を積み木のように作る。頂点に色を持たせるので、材質は1つで足りる */
function whittle() {
  const P = [], N = [], C = [], K = {
    tri(a, b, c, col) { const n = norm(cross(sub(b, a), sub(c, a))); for (const p of [a, b, c]) { P.push(...p); N.push(...n); C.push(...col); } return K; },
    quad(a, b, c, d, col) { K.tri(a, b, c, col); return K.tri(a, c, d, col); },
    /* 底の中心と大きさ。tx,tz: 上の面の縮み */
    box(x, y, z, w, h, d, col, tx = 1, tz = tx, top = col) {
      const a = w / 2, b = d / 2, q = (sx, sy, sz) => [x + sx * a * (sy ? tx : 1), y + sy * h, z + sz * b * (sy ? tz : 1)], A = q(-1, 0, -1), B = q(1, 0, -1), D = q(1, 0, 1), E = q(-1, 0, 1), F = q(-1, 1, -1), G = q(1, 1, -1), H = q(1, 1, 1), I = q(-1, 1, 1);
      K.quad(A, F, G, B, col); K.quad(B, G, H, D, col); K.quad(D, H, I, E, col); K.quad(E, I, F, A, col); return K.quad(F, I, H, G, top);
    },
    tube(x, z, y0, y1, r0, r1, n, col, cap) { for (let i = 0; i < n; i++) { const a = i / n * 6.28318, b = (i + 1) / n * 6.28318, p = (r, y, t) => [x + Math.cos(t) * r, y, z + Math.sin(t) * r]; K.quad(p(r0, y0, a), p(r1, y1, a), p(r1, y1, b), p(r0, y0, b), col); if (cap) K.tri([x, y1, z], p(r1, y1, b), p(r1, y1, a), cap); } return K; },
    geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); return g; }, P, N, C
  }; return K;
}
const WHITE_ = [.74, .74, .71], BLUE_ = [.05, .16, .34], DARK_ = [.045, .055, .065], GREY_ = [.40, .39, .37], RED_ = [.46, .055, .035], CONC_ = [.44, .43, .40];
const SHAPES_ = {
  /* 漁船。長さ1、船首が +x。白い船体に青い帯、後ろ寄りの操舵室と細い柱 */
  boat() {
    const k = whittle(), S = [[-.5, .125, .068], [-.30, .150, .066], [.02, .150, .072], [.27, .118, .090], [.42, .062, .118], [.5, .004, .142]], y0 = -.035, ym = .030, r = (i, y, s) => { const [x, w, h] = S[i]; return y === 2 ? [x, h, w * s] : y === 1 ? [x, ym, w * s * .97] : [x - (i === 5 ? .05 : 0), y0, w * s * .72]; };
    for (let i = 0; i < 5; i++) for (const s of [-1, 1]) { const f = (a, b, c, d, col) => s > 0 ? k.quad(a, b, c, d, col) : k.quad(d, c, b, a, col); f(r(i, 0, s), r(i + 1, 0, s), r(i + 1, 1, s), r(i, 1, s), BLUE_); f(r(i, 1, s), r(i + 1, 1, s), r(i + 1, 2, s), r(i, 2, s), WHITE_); }
    for (let i = 0; i < 5; i++) k.quad([S[i][0], S[i][2] - .014, -S[i][1] * .93], [S[i][0], S[i][2] - .014, S[i][1] * .93], [S[i + 1][0], S[i + 1][2] - .014, S[i + 1][1] * .93], [S[i + 1][0], S[i + 1][2] - .014, -S[i + 1][1] * .93], [.10, .25, .24]);
    k.quad(r(0, 0, -1), r(0, 2, -1), r(0, 2, 1), r(0, 0, 1), WHITE_); k.box(-.15, .05, 0, .20, .045, .17, WHITE_); k.box(-.15, .095, 0, .19, .045, .16, DARK_); k.box(-.15, .140, 0, .24, .016, .20, WHITE_, 1, 1, [.55, .56, .55]);
    k.box(-.10, .15, 0, .010, .20, .010, GREY_); k.box(-.36, .05, .09, .010, .17, .010, GREY_); k.box(-.36, .05, -.09, .010, .17, .010, GREY_); k.box(-.36, .215, 0, .014, .012, .20, GREY_); k.box(.24, .075, 0, .010, .15, .010, GREY_); k.box(.10, .055, .02, .12, .035, .10, [.45, .20, .05]); return k.geo();
  },
  /* 車も積む旅客船。長さ1 */
  ferry() {
    const k = whittle(), hull = [.05, .12, .26]; k.box(-.04, -.03, 0, .84, .075, .215, hull, 1.05, 1.04, [.20, .33, .30]); k.quad([.40, -.03, -.107], [.40, .045, -.112], [.53, .075, -.09], [.47, -.01, -.085], hull); k.quad([.47, -.01, .085], [.53, .075, .09], [.40, .045, .112], [.40, -.03, .107], hull); k.quad([.47, -.01, -.085], [.53, .075, -.09], [.53, .075, .09], [.47, -.01, .085], [.35, .36, .36]);
    k.box(-.16, .045, 0, .56, .050, .205, WHITE_); k.box(-.16, .095, 0, .56, .022, .200, DARK_); k.box(-.16, .117, 0, .58, .012, .212, WHITE_); k.box(-.19, .129, 0, .44, .036, .17, WHITE_); k.box(-.19, .165, 0, .44, .016, .165, DARK_); k.box(-.19, .181, 0, .47, .010, .185, WHITE_); k.box(-.02, .191, 0, .085, .045, .14, WHITE_); k.box(-.012, .206, 0, .085, .018, .143, DARK_); k.box(-.02, .236, 0, .10, .008, .16, WHITE_);
    k.box(-.32, .19, 0, .06, .07, .055, BLUE_, .8); k.box(-.05, .24, 0, .006, .09, .006, GREY_); for (const z of [-.06, .06]) for (const x of [.17, .26, .35]) k.box(x, .047, z, .055, .020, .032, x > .2 && z > 0 ? RED_ : [.55, .56, .57]); return k.geo();
  },
  /* 沖を行く貨物船。長さ1 */
  cargo() {
    const k = whittle(), h = [.16, .035, .03]; k.box(-.03, -.02, 0, .88, .05, .145, h, 1.02, 1.0, [.22, .13, .10]); k.quad([.41, -.02, -.072], [.42, .03, -.073], [.52, .055, 0], [.47, -.02, 0], h); k.quad([.47, -.02, 0], [.52, .055, 0], [.42, .03, .073], [.41, -.02, .072], h); k.tri([.42, .03, -.073], [.42, .03, .073], [.52, .055, 0], [.22, .13, .10]);
    for (const x of [-.12, .05, .22]) k.box(x, .03, 0, .15, .022, .115, [.30, .32, .30]); k.box(-.37, .03, 0, .12, .085, .135, WHITE_); k.box(-.345, .115, 0, .075, .035, .15, WHITE_); k.box(-.34, .125, 0, .077, .014, .152, DARK_); k.box(-.415, .115, 0, .035, .06, .04, h); for (const x of [-.035, .135]) k.box(x, .03, 0, .010, .13, .010, [.5, .42, .15]); return k.geo();
  },
  /* 浮き。長さ1 */
  buoy() { const k = whittle(), c = [.80, .80, .77], n = 6; for (let i = 0; i < n; i++) { const a = i / n * 6.28318, b = (i + 1) / n * 6.28318, p = (x, r, t) => [x, Math.sin(t) * r, Math.cos(t) * r]; k.quad(p(-.36, .29, a), p(.36, .29, a), p(.36, .29, b), p(-.36, .29, b), c); k.tri([.5, 0, 0], p(.36, .29, b), p(.36, .29, a), c); k.tri([-.5, 0, 0], p(-.36, .29, a), p(-.36, .29, b), c); } return k.geo(); },
  /* 生けすの1ます。1辺1の枠 */
  pen() { const k = whittle(), c = [.42, .40, .35]; for (const s of [-1, 1]) { k.box(0, .0, s * .47, 1, .045, .06, c); k.box(s * .47, .0, 0, .06, .045, .88, c); } k.quad([-.44, .004, -.44], [-.44, .004, .44], [.44, .004, .44], [.44, .004, -.44], [.016, .036, .038]); return k.geo(); },
  /* いかだの上の作業小屋 */
  hut() { const k = whittle(); k.box(0, -.4, 0, 12, 1.0, 8, [.38, .36, .31]); k.box(-1.6, .6, 0, 5, 2.6, 4, [.20, .30, .40]); k.box(-1.6, 3.2, 0, 5.8, .25, 4.8, [.12, .24, .42]); k.box(3.2, .6, 1.8, 2.2, 1.0, 1.6, [.62, .30, .06]); k.box(3.4, .6, -2, .22, 4.2, .22, GREY_); return k.geo(); },
  /* 石積みの防波堤。長さ1、幅1、高さ1 */
  mole() { const k = whittle(), n = 12, S = [[-.5, -.35], [-.33, .25], [-.20, .78], [-.17, 1], [.17, 1], [.20, .78], [.33, .25], [.5, -.35]], r = (i, j) => Math.abs(Math.sin(i * 12.9898 + j * 78.233) * 43758.5453 % 1), p = (i, j) => { const q = S[j], e = j < 3 || j > 4 ? 1 : 0; return [i / n - .5, q[1] + (r(i, j) - .5) * .26 * e, q[0] + (r(i + 7, j) - .5) * .09 * e]; }; for (let i = 0; i < n; i++) for (let j = 0; j < 7; j++) { const c = j === 3 ? [.50, .49, .46] : j === 2 || j === 4 ? CONC_ : [.21 + .13 * r(i, j + 9), .20 + .12 * r(i, j + 9), .18 + .11 * r(i, j + 9)]; k.quad(p(i, j), p(i, j + 1), p(i + 1, j + 1), p(i + 1, j), c); } return k.geo(); },
  /* コンクリートの船着き場 */
  slab() { const k = whittle(); k.box(0, -.6, 0, 1, 1.5, 1, [.30, .29, .27], 1, 1, [.52, .51, .48]); return k.geo(); },
  /* 灯台。高さ 14m ほど。色は個別に掛ける */
  light() { const k = whittle(), w = [.80, .80, .77]; k.tube(0, 0, -3, 0, 4.2, 4.2, 10, CONC_, CONC_); k.tube(0, 0, 0, 9.4, 1.75, 1.15, 10, w, w); k.tube(0, 0, 9.4, 9.8, 1.9, 1.9, 10, w, [.5, .5, .5]); k.tube(0, 0, 9.8, 11.6, .95, .95, 8, DARK_, DARK_); k.tube(0, 0, 11.6, 13.0, 1.25, .12, 8, w, w); for (let i = 0; i < 8; i++) k.box(Math.cos(i * .785) * 1.8, 9.8, Math.sin(i * .785) * 1.8, .08, 1, .08, w); return k.geo(); },
  /* かまぼこ形のビニールハウス。長さ1、幅1、高さ1 */
  tunnel() { const k = whittle(), n = 7, p = (x, i) => { const a = i / n * 3.14159; return [x, Math.sin(a) ** .8, -Math.cos(a) * .5]; }; for (let i = 0; i < n; i++) { k.quad(p(-.5, i), p(-.5, i + 1), p(.5, i + 1), p(.5, i), [.66, .69, .69]); k.tri([.5, 0, 0], p(.5, i), p(.5, i + 1), [.50, .53, .53]); k.tri([-.5, 0, 0], p(-.5, i + 1), p(-.5, i), [.50, .53, .53]); } return k.geo(); },
  car() { const k = whittle(), c = [.8, .8, .8]; k.box(0, .3, 0, 4.4, .75, 1.8, c); k.box(-.25, 1.05, 0, 2.6, .55, 1.6, DARK_, .78, .86, c); return k.geo(); }
};
/* 並べて描く物に共通の光と霞。aA: 位置と向き  aB: 大きさと乱数  aC: 色 */
const COAST_VS = `attribute vec3 color; attribute vec4 aA,aB; attribute vec3 aC; uniform vec3 uEye; uniform float uTime,uFar,uBob,uReach; varying vec3 vN,vW,vT,vH,vC,vP; varying float vS; uniform sampler2D uShade; ${SKY_GLSL}
  void main(){ vec3 q=position*aB.xyz; float d=distance(aA.xyz,uEye),F=uFar*uReach,g=smoothstep(F,F*.80,d); if(g<=.01){ gl_Position=vec4(2.,2.,2.,1.); return; } q*=g; vec3 n=normal/aB.xyz; float y=0.;
    if(uBob>0.){ float t=uTime*1.15+aB.w*40.; y=(sin(t)*.6+sin(t*.63+aB.w*9.)*.4)*uBob; float r=sin(t*.8+1.)*.055*min(1.,uBob*3.),p=sin(t*.71)*.03*min(1.,uBob*3.); q.y+=q.z*r+q.x*p; }
    float k=cos(aA.w),s=sin(aA.w); vW=aA.xyz+vec3(q.x*k-q.z*s,q.y+y,q.x*s+q.z*k); vN=vec3(n.x*k-n.z*s,n.y,n.x*s+n.z*k); vC=color*aC; vP=position; vec3 V=vW-cameraPosition; airTo(vW,vT,vH);
    vS=mix(.10,1.,textureLod(uShade,(vW.xz+uSun.xz/uSun.y*(1240.+uCl.x-vW.y))/${CV.L}.,0.).r)*wxShade(vW); vec2 e=vW.xz-uEye.xz; gl_Position=projectionMatrix*viewMatrix*vec4(vW.x,vW.y-dot(e,e)/12742000.,vW.z,1.); }`;
const COAST_FS = `varying vec3 vN,vW,vT,vH,vC,vP; varying float vS; uniform float uShine; ${SKY_GLSL}
  void main(){ vec3 N=normalize(vN),V=normalize(vW-cameraPosition); if(dot(N,V)>0.) N=-N; float nl=max(dot(N,uSun),0.); vec3 c=vC*.3183*(uSunE*(nl*vS+.07*(1.-N.y)*uSun.y)+uSkyE*(.58+.42*N.y));
    if(uShine>0.){ vec3 h=normalize(uSun-V),R=reflect(V,N); R.y=abs(R.y)+.02; float f=.04+.96*pow(1.-max(dot(N,-V),0.),5.); c+=uShine*(skyAlt(normalize(R),60.)*f+uSunE*vS*nl*pow(max(dot(N,h),0.),90.)*2.2); c+=uShine*vC*uSunE*vS*.045*max(dot(V,uSun),0.); }
    gl_FragColor=vec4(c*vT+vH,1.); }`;
/* 細い線。画面で1画素より細くなったら、太さを保って薄くする(ちらつかない) */
const WIRE_VS = `attribute vec3 aE; attribute vec3 aS; attribute vec4 aA,aB; uniform vec3 uEye; uniform float uPx,uFar,uReach; varying vec4 vC; varying vec3 vW; ${SKY_GLSL}
  vec3 at(vec3 l){
#ifdef SPAN
    float t=l.x; vec3 D=aB.xyz-aA.xyz; vec2 h=normalize(D.xz+1e-4); float L=length(D.xz); return mix(aA.xyz,aB.xyz,t)+vec3(-h.y*l.z,l.y-L*L*.00011*4.*t*(1.-t),h.x*l.z);
#else
    l*=aB.xyz; float k=cos(aA.w),s=sin(aA.w); return aA.xyz+vec3(l.x*k-l.z*s,l.y,l.x*s+l.z*k);
#endif
  }
  void main(){ vec3 a=at(position),b=at(aE),p=aS.y<.5?a:b; vec2 e=p.xz-uEye.xz; float d=distance(p,uEye),y=-dot(e,e)/12742000.; vec4 ma=viewMatrix*vec4(a+vec3(0.,y,0.),1.),mb=viewMatrix*vec4(b+vec3(0.,y,0.),1.),mv=aS.y<.5?ma:mb; vec3 s=cross(mb.xyz-ma.xyz,mv.xyz); s/=length(s)+1e-5; float w=max(aS.z,-mv.z*uPx*.75);
    mv.xyz+=s*aS.x*w; vC.a=clamp(aS.z/w,0.,1.)*smoothstep(uFar*uReach,uFar*uReach*.7,d); vC.rgb=vec3(.17,.18,.19); vW=p; gl_Position=projectionMatrix*mv; }`;
const WIRE_FS = `varying vec4 vC; varying vec3 vW; ${SKY_GLSL} void main(){ vec3 c=vC.rgb*.3183*(uSunE*(.25+.35*uSun.y)+uSkyE*.8),T,H; airTo(vW,T,H); gl_FragColor=vec4((c*T+H)*vC.a,vC.a); }`;
/* 遠くの浮きの列。1本の細い帯に白い点を並べる。近くでは立体の浮き(buoy)に代わる */
const ROWS_VS = `attribute vec4 aA,aB; uniform vec3 uEye; uniform float uPx,uFar,uReach; varying float vX,vA,vK; varying vec3 vW; void main(){ vec3 d=vec3(cos(aA.w),0.,sin(aA.w))*aB.x*.5,p=aA.xyz+d*(position.x*2.-1.); vec2 e=p.xz-uEye.xz; float D=distance(p,uEye); vec4 mv=viewMatrix*vec4(p.x,p.y-dot(e,e)/12742000.,p.z,1.); vec3 s=cross(mat3(viewMatrix)*d,mv.xyz); s/=length(s)+1e-5; float w=max(aB.y,-mv.z*uPx*.85);
  mv.xyz+=s*position.y*w; vX=position.x*aB.x; vK=aB.z; vA=pow(aB.y/w,.55)*smoothstep(uFar*uReach,uFar*uReach*.7,D)*smoothstep(200.,300.,D); vW=p; gl_Position=projectionMatrix*mv; }`;
const ROWS_FS = `varying float vX,vA,vK; varying vec3 vW; uniform sampler2D uShade; ${SKY_GLSL} void main(){ float g=4.4,w=max(fwidth(vX),.001),f=abs(fract(vX/g)-.5)*g,A=mix(smoothstep(.62+w*.5,.62-w*.5,f),.42,smoothstep(1.2,3.,w))*vA; if(A<.01) discard; float sh=mix(.10,1.,texture2D(uShade,(vW.xz+uSun.xz/uSun.y*(1240.+uCl.x))/${CV.L}.).r);
  vec3 C=vK<.72?vec3(.76,.76,.73):vK<.86?vec3(.06,.11,.20):vec3(.46,.15,.04),T,H; airTo(vW,T,H); C*=.3183*(uSunE*(uSun.y*.6+.25)*sh+uSkyE*.9); gl_FragColor=vec4((C*T+H)*A,A); }`;
/* 海面に置く船の航跡 */
const LAID_VS = `attribute vec4 aA,aB; uniform vec3 uEye; uniform float uFar,uReach; varying vec2 vU,vL; varying vec3 vW; varying float vK,vZ; void main(){ vec2 q=position.xy*aB.xy; float k=cos(aA.w),s=sin(aA.w); vW=vec3(aA.x+q.x*k-q.y*s,aA.y,aA.z+q.x*s+q.y*k); vU=position.xy; vL=aB.xy; vZ=aB.w; vec2 e=vW.xz-uEye.xz; float d=length(aA.xz-uEye.xz); vK=aB.z*smoothstep(uFar*uReach,uFar*uReach*.72,d); gl_Position=projectionMatrix*viewMatrix*vec4(vW.x,vW.y-dot(e,e)/12742000.,vW.z,1.); }`;

/* 線の束。[ax,ay,az, bx,by,bz, 太さの半分] を並べた物から、画面の向きに広がる帯を作る */
function strands(L) {
  const P = [], E = [], S = [], I = []; L.forEach(([a, b, c, d, e, f, w], i) => { for (const [s, t] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { P.push(a, b, c); E.push(d, e, f); S.push(s, t, w); } I.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aE', new THREE.Float32BufferAttribute(E, 3)); g.setAttribute('aS', new THREE.Float32BufferAttribute(S, 3)); g.setIndex(I); return g;
}
/* 高さ 46m の鉄塔。4本の脚と筋交い、3段の腕 */
function towerLines() {
  const L = [], Y = [-6, 7, 15, 22, 28, 34, 40, 46], R = [4.6, 3.6, 2.9, 2.2, 1.5, 1.3, 1.1, .3], c = [[1, 1], [1, -1], [-1, -1], [-1, 1]], p = (i, k) => [c[k & 3][0] * R[i], Y[i], c[k & 3][1] * R[i]], add_ = (a, b, w) => L.push([...a, ...b, w]);
  for (let i = 0; i < 7; i++) for (let k = 0; k < 4; k++) { add_(p(i, k), p(i + 1, k), .17); if (i) add_(p(i, k), p(i, k + 1), .08); if (i < 6) { add_(p(i, k), p(i + 1, k + 1), .08); add_(p(i, k + 1), p(i + 1, k), .08); } }
  for (const [y, w] of [[28, 8.2], [34, 7.2], [40, 6.2]]) for (const s of [-1, 1]) { const e = [0, y + .6, s * w]; for (const x of [-1.3, 1.3]) { add_([x, y, s * 1.2], e, .11); add_([x * .8, y + 2.6, s * 1.1], e, .08); } add_(e, [0, y - 1.4, s * w], .10); } return L;
}
function makeCoast(shared, q) {
  const group = new THREE.Group(), lamps = [], guests = [], sets = [], own = [], light = q < 2, k_ = few ? .55 : 1;
  const base = { ...airU, uEye: shared.uEye, uShade: shared.uShade, uFine: shared.uFine, uNoise: shared.uNoise, uPx: { value: .001 }, uReach: { value: 1 } }, over = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };
  /* 1種類ぶんの入れ物。max 個まで、far メートル先まで */
  const kind = (geo, max, far, mat, names, o = {}) => {
    const g = new THREE.InstancedBufferGeometry(); for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]); if (geo.index) g.setIndex(geo.index); const B = {}; for (const [n, s] of names) { B[n] = new THREE.InstancedBufferAttribute(new Float32Array(max * s), s).setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, B[n]); } g.instanceCount = 0;
    const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.visible = false; m.renderOrder = o.order ?? .4; group.add(m); own.push(g, mat); const S = { m, B, max, far, n: 0, add(a, b, c) { if (S.n >= max) return; B.aA.array.set(a, S.n * 4); B.aB.array.set(b, S.n * 4); if (c) B.aC.array.set(c, S.n * 3); S.n++; }, done() { g.instanceCount = S.n; m.visible = S.n > 0; for (const k in B) if (S.n) B[k].needsUpdate = true; } }; sets.push(S); return S;
  };
  const ABC = [['aA', 4], ['aB', 4], ['aC', 3]], AB = [['aA', 4], ['aB', 4]];
  const solid = (name, max, far, bob = 0, shine = 0) => kind(SHAPES_[name](), Math.round(max * k_), far * (light ? .7 : 1), new THREE.ShaderMaterial({ uniforms: { ...base, uFar: { value: far * (light ? .7 : 1) }, uBob: { value: bob }, uShine: { value: shine } }, vertexShader: COAST_VS, fragmentShader: COAST_FS, side: THREE.DoubleSide }), ABC);
  const plane = new THREE.BufferGeometry(); plane.setAttribute('position', new THREE.Float32BufferAttribute([-.5, -.5, 0, .5, -.5, 0, .5, .5, 0, -.5, .5, 0], 3)); plane.setIndex([0, 2, 1, 0, 3, 2]);
  const laid = (fs, max, far) => kind(plane, Math.round(max * k_), far, new THREE.ShaderMaterial({ uniforms: { ...base, uFar: { value: far } }, ...over, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -30, vertexShader: LAID_VS, fragmentShader: `varying vec2 vU,vL; varying vec3 vW; varying float vK,vZ; uniform sampler2D uFine,uNoise,uShade; uniform float uTime; ${SKY_GLSL} void main(){ float sh=mix(.10,1.,texture2D(uShade,(vW.xz+uSun.xz/uSun.y*(1240.+uCl.x))/${CV.L}.).r); vec3 E=.3183*(uSunE*uSun.y*sh+uSkyE),C; float A; ${fs} vec3 T,H; airTo(vW,T,H); gl_FragColor=vec4((C*E*T+H)*A,A); }` }), AB, { order: 3 });
  // 列になった浮き。近くでは立体(buoy)に代わる
  const line2 = new THREE.BufferGeometry(); line2.setAttribute('position', new THREE.Float32BufferAttribute([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0], 3)); line2.setIndex([0, 2, 1, 0, 3, 2]);
  const rows = kind(line2, few ? 1300 : 2600, few ? 2400 : 4600, new THREE.ShaderMaterial({ uniforms: { ...base, uFar: { value: few ? 2400 : 4600 } }, ...over, side: THREE.DoubleSide, vertexShader: ROWS_VS, fragmentShader: ROWS_FS }), AB, { order: 3 });
  // 船の航跡。船尾から広がる泡と、両わきの斜めの波
  const trail = laid(`float x=.5-vU.x,y=vU.y*2.,a=abs(y); vec2 p=vec2(x*vL.x-uTime*vZ*.35,vU.y*vL.y); float n=texture2D(uFine,p/17.).r,m=texture2D(uFine,p.yx/5.7).r,c=texture2D(uNoise,p/31.).a; float core=smoothstep(.10+.16*x,.02,a)*exp(-x*2.6)*1.15,arm=exp(-pow((a-(.10+.84*x))*mix(15.,7.,x),2.))*exp(-x*2.1)*.80*(.5+.9*c); float f=max(core,arm)*smoothstep(0.,.015,x)*smoothstep(1.,.7,x); A=smoothstep(.98-f,1.32-f,n*.6+m*.4)*vK*.85; C=vec3(.80,.85,.86); if(A<.01) discard;`, 120, few ? 2600 : 5200);
  const O = { boat: solid('boat', 420, 2400, .16), ferry: solid('ferry', 8, 9000, .1), cargo: solid('cargo', 4, 14000), buoy: solid('buoy', 1900, 330, .10), pen: solid('pen', 900, 1500, .05), hut: solid('hut', 60, 2200, .08), mole: solid('mole', 90, 3800), slab: solid('slab', 160, 2400), light: solid('light', 40, 6500) };
  if (!light) Object.assign(O, { tunnel: solid('tunnel', 420, 2300, 0, 1), car: solid('car', 90, 900, 0, .35) });
  const wire = (geo, max, far, span) => { const m = new THREE.ShaderMaterial({ uniforms: { ...base, uFar: { value: far } }, ...over, side: THREE.DoubleSide, vertexShader: WIRE_VS, fragmentShader: WIRE_FS, defines: span ? { SPAN: 1 } : {} }); return kind(geo, max, far, m, AB, { order: 3.2 }); };
  if (!light) { O.tower = wire(strands(towerLines()), 60, 5200); const L = [], N = 12; for (const [y, z] of [[27.2, 8.2], [27.2, -8.2], [33.2, 7.2], [33.2, -7.2], [39.2, 6.2], [39.2, -6.2], [46, 0]]) for (let i = 0; i < N; i++) L.push([i / N, y, z, (i + 1) / N, y, z, y > 45 ? .012 : .022]); O.span = wire(strands(L), 60, 3800, 1); }
  /* 動かない大きな物(橋と岸壁)。それぞれ1つの形で、遠ければ隠す */
  const fixM = new THREE.ShaderMaterial({ uniforms: { ...base, uReach: { value: 1 }, uFar: { value: 1e6 }, uBob: { value: 0 }, uShine: { value: 0 } }, vertexShader: COAST_VS, fragmentShader: COAST_FS, side: THREE.DoubleSide }), fixW = new THREE.ShaderMaterial({ uniforms: { ...base, uReach: { value: 1 }, uFar: { value: 9000 } }, ...over, side: THREE.DoubleSide, vertexShader: WIRE_VS, fragmentShader: WIRE_FS }), fixed = []; own.push(fixM, fixW);
  let bridge_ = -1;      // いま作っている橋の番号。岸壁は -1
  const fix = (geo, x, z, a, far, m) => { const g = new THREE.InstancedBufferGeometry(); for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]); if (geo.index) g.setIndex(geo.index); g.setAttribute('aA', new THREE.InstancedBufferAttribute(new Float32Array([x, 0, z, a]), 4)); g.setAttribute('aB', new THREE.InstancedBufferAttribute(new Float32Array([1, 1, 1, 0]), 4)); g.setAttribute('aC', new THREE.InstancedBufferAttribute(new Float32Array([1, 1, 1]), 3)); g.instanceCount = 1; const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.visible = false; o.renderOrder = m === fixW ? 3.2 : .4; group.add(o); own.push(g); fixed.push([o, x, z, far, bridge_]); };
  { const o = new THREE.Mesh(line2, fixM), w = new THREE.Mesh(line2, fixW); o.visible = w.visible = false; group.add(o, w); }      // 材質を先に用意させるための、描かない見本
  const sites = {};                            // 読み込んだ後、置き場所を 1km のます目に分けておく
  const reach = base.uReach; let high = false, data = null, asked = false, turn = 0, eye0 = [1e9, 0, 0], dir0 = [0, 0, 0];
  const TILE = 1000, tile = (name, x, z, v) => { const m = sites[name] || (sites[name] = new Map()), k = Math.floor(x / TILE) * 4096 + Math.floor(z / TILE), a = m.get(k); if (a) a.push(v); else m.set(k, [v]); };
  const near_ = (name, far0, f) => {           // 見る向きの後ろにある物は飛ばす
    const far = far0 * reach.value;
    const m = sites[name]; if (!m) return; const [ex, , ez] = view.pos, r = Math.ceil(far / TILE), fx_ = view.fwd?.[0] || 0, fz = view.fwd?.[2] || 0, h = Math.hypot(fx_, fz), cx = Math.floor(ex / TILE), cz = Math.floor(ez / TILE);
    for (let i = cx - r; i <= cx + r; i++) for (let j = cz - r; j <= cz + r; j++) { const dx = (i + .5) * TILE - ex, dz = (j + .5) * TILE - ez; if (dx * dx + dz * dz > (far + 750) ** 2 || h > .3 && dx * fx_ + dz * fz < -800) continue; const L = m.get(i * 4096 + j); if (L) for (const v of L) { const x = v[0] - ex, z = v[1] - ez, d2 = x * x + z * z; if (d2 < (far + (v.R || 0)) ** 2 && (h < .3 || x * fx_ + z * fz > -160 - (v.R || 0))) f(v, d2); } }
  };
  const hash = (a, b = 0) => { const s = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return s - Math.floor(s); }, ONE = [1, 1, 1];
  const TINT = [[1, 1, 1], [1, 1, 1], [.92, .97, 1.02], [1.0, .93, .80], [.55, .75, .95], [.95, .55, .45]];
  /* 置き場所の表を読み、ます目に分ける。少しずつ進める */
  function* unpack_(d) {
    let n = 0; for (const b of d.boat) { const v = [b[0], b[1], b[2] < 0 ? hash(b[0], b[1]) * 6.283 : b[2] / 100, b[3], b[4], hash(b[1], b[0])]; tile('boat', v[0], v[1], v); if (++n % 300 === 0) yield; } yield;
    for (const f of d.farm) { const v = [f[0], f[1], f[2] / 100, f[3], f[4], hash(f[0], f[1])]; v.R = Math.max(f[3], f[4]) * .6; tile('farm', v[0], v[1], v); } yield;
    for (const f of d.cage) { const v = [f[0], f[1], f[2] / 100, f[3], f[4], hash(f[0], f[1])]; v.R = f[3] * .5; tile('cage', v[0], v[1], v); } yield;
    n = 0; for (const p of d.pier) { const a = p[2] / 100, L = p[3], c = Math.cos(a), s = Math.sin(a), out = world.low.shore(p[0] + c * L / 2, p[1] + s * L / 2) < world.low.shore(p[0] - c * L / 2, p[1] - s * L / 2) ? 1 : -1, big = L > 74, v = [p[0], p[1], a, L, p[4], big, n++]; v.R = L / 2; tile('pier', p[0], p[1], v); if (big) tile('light', p[0], p[1], [p[0] + c * out * (L / 2 - 4), p[1] + s * out * (L / 2 - 4), 3.1, .62, n % 2 ? 1 : 2]); } yield;
    for (const [x, z] of d.light) { lamps.push([x, Math.max(0, groundAt(x, z)) + 13, z]); } for (const [x, z] of d.light) tile('light', x, z, [x, z, Math.max(0, groundAt(x, z)), .95 + .4 * hash(x, z), 0]); yield;
    if (!light) { for (const h of d.house) { const v = [h[0], h[1], h[2] / 100, h[3], h[4], hash(h[0], h[1])]; v.R = h[3] * .5; tile('house', h[0], h[1], v); } yield; }
    if (!light) for (const [k, L] of d.pylon.entries()) { const n = L.length / 2, H = [], A = []; for (let i = 0; i < n; i++) { const x = L[i * 2], z = L[i * 2 + 1], a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1); H.push(Math.max(0, groundAt(x, z))); A.push(Math.atan2(L[b * 2 + 1] - L[a * 2 + 1], L[b * 2] - L[a * 2])); } for (let i = 0; i < n; i++) { const x = L[i * 2], z = L[i * 2 + 1], v = [x, z, H[i], A[i]]; tile('tower', x, z, v); if (i < n - 1) { const s = [(x + L[i * 2 + 2]) / 2, (z + L[i * 2 + 3]) / 2, x, H[i], z, L[i * 2 + 2], H[i + 1], L[i * 2 + 3]]; s.R = 200; tile('span', s[0], s[1], s); } } yield; }
    yield* solidBits(d); data = d;
  }
  let job = null;
  const roads = [], F = [];                      // 道の折れ線と、航路
  function* solidBits(d) {
    for (const f of d.ferry) { const L = [0]; for (let i = 2; i < f.length; i += 2) L.push(L[L.length - 1] + Math.hypot(f[i] - f[i - 2], f[i + 1] - f[i - 1])); F.push({ f, L, len: L[L.length - 1] }); } yield;
    for (const [i, r] of d.road.entries()) { const L = [0]; for (let j = 2; j < r.length; j += 2) L.push(L[L.length - 1] + Math.hypot(r[j] - r[j - 2], r[j + 1] - r[j - 1])); const b = [1e9, 1e9, -1e9, -1e9]; for (let j = 0; j < r.length; j += 2) { b[0] = Math.min(b[0], r[j]); b[1] = Math.min(b[1], r[j + 1]); b[2] = Math.max(b[2], r[j]); b[3] = Math.max(b[3], r[j + 1]); } roads.push({ f: r, L, len: L[L.length - 1], w: d.wide[i], box: b }); } yield;
    for (const [i, b] of d.bridge.entries()) { bridge_ = i; span_(b); bridge_ = -1; yield; }
    // 岸壁。岸の線に沿った垂直の壁と、上の作業場
    let k = whittle(), c = null, n = 0; const cut = () => { if (n) fix(k.geo(), c[0], c[1], 0, light ? 1800 : 3600, fixM); k = whittle(); n = 0; c = null; };
    for (const Q of d.quay) { let p = null; for (let i = 0; i < Q.length; i += 2) { const x = Q[i], z = Q[i + 1], a = Math.max(0, i - 2), b = Math.min(Q.length - 2, i + 2); let tx = Q[b] - Q[a], tz = Q[b + 1] - Q[a + 1]; const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l; const s = world.low.shore(x - tz * 26, z + tx * 26) > world.low.shore(x + tz * 26, z - tx * 26) ? 1 : -1, nx = -tz * s, nz = tx * s; if (!c) c = [x, z]; const o = [x - c[0] - nx * 3, z - c[1] - nz * 3], at = (d_, y) => [o[0] + nx * d_, y, o[1] + nz * d_], g1 = groundAt(x + nx * 9, z + nz * 9), g2 = groundAt(x + nx * 17, z + nz * 17), cur = [at(0, -1.6), at(0, 1.8), at(0, 2.2), at(.5, 2.2), at(.5, 1.8), at(9, clamp(g1 + .1, .7, 2.0)), at(20, g2 - 1.2)];
          if (p) { const C = [[.27, .26, .24], [.52, .41, .10], [.50, .42, .14], [.42, .35, .14], [.47, .46, .43], CONC_]; for (let j = 0; j < 6; j++) k.quad(p[j], p[j + 1], cur[j + 1], cur[j], C[j]); n++; } p = cur; } if (n > 60 || (c && Math.hypot(c[0] - Q[Q.length - 2], c[1] - Q[Q.length - 1]) > 700)) { cut(); yield; } else if (n % 12 === 0) yield; if (c && n === 0) c = null; }
    cut();
  }
  /* 橋。両端は陸に上がるまで延ばし、中ほどを高く反らせる。形は 0 桁橋 1 アーチ 2 斜張橋 */
  function span_([x0, z0, x1, z1, type]) {
    const L0 = Math.hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / L0, uz = (z1 - z0) / L0, long = L0 > 1000, clear = type === 2 ? long ? 42 : 30 : type ? 22 : L0 > 200 ? 15 : 7, ends = [-1, 1].map(s => { let e = 0; for (; e < 260; e += 20) { const x = s < 0 ? x0 - ux * e : x1 + ux * e, z = s < 0 ? z0 - uz * e : z1 + uz * e; if (groundAt(x, z) > clear * .55) break; } return e; }), Lt = L0 + ends[0] + ends[1], cx = (x0 - ux * ends[0] + x1 + ux * ends[1]) / 2, cz = (z0 - uz * ends[0] + z1 + uz * ends[1]) / 2, a = Math.atan2(uz, ux), G = s => Math.max(0, groundAt(cx + ux * s, cz + uz * s)), h0 = G(-Lt / 2) + 1.2, h1 = G(Lt / 2) + 1.2, W = L0 < 120 ? 9 : long ? 21 : 13;
    const H = s => { const t = clamp(s / Lt + .5, 0, 1), b = Math.min(1, Math.min(t, 1 - t) * Lt / Math.min(260, Lt * .42)); return lerp(lerp(h0, h1, t), clear + (type ? 3 : 1.5) * Math.sin(t * PI), smooth(b)); }, k = whittle(), wires = [], deck = [.36, .36, .35], road = [.085, .087, .09], step = Math.max(12, Lt / 90), n = Math.ceil(Lt / step), steel = type === 1 ? L0 > 500 ? [.50, .13, .05] : [.62, .66, .68] : [.66, .67, .66];
    for (let i = 0; i < n; i++) { const a_ = -Lt / 2 + i * Lt / n, b = a_ + Lt / n, ya = H(a_), yb = H(b), w = W / 2; k.quad([a_, ya, -w], [a_, ya, w], [b, yb, w], [b, yb, -w], road); k.quad([a_, ya - 2.1, -w * .7], [b, yb - 2.1, -w * .7], [b, yb - 2.1, w * .7], [a_, ya - 2.1, w * .7], [.20, .20, .20]); for (const s of [-1, 1]) { k.quad([a_, ya + 1, s * w], [b, yb + 1, s * w], [b, yb - .5, s * w], [a_, ya - .5, s * w], [.56, .56, .54]); k.quad([a_, ya - .5, s * w], [b, yb - .5, s * w], [b, yb - 2.1, s * w * .7], [a_, ya - 2.1, s * w * .7], deck); } }
    const pier = (s, wide = 1) => { const y = H(s) - 2, g = G(s); if (y - g < 2.5) return; k.box(s, Math.min(g, 0) - 4, 0, 3.2 * wide, y - Math.min(g, 0) + 4, W * .5, [.46, .45, .43], .9, 1); if (g <= .3) k.box(s, -3, 0, 9 * wide, 4.4, W * .95, [.40, .39, .37], .92); };
    if (type === 0) for (let s = -Lt / 2 + 30; s < Lt / 2 - 15; s += Math.min(55, L0 / 2.01)) pier(s);
    if (type === 1) { const R = Math.min(L0 * .70, 330), rise = R * .19, m = 26, y0 = H(0), rib = t => [t * R / 2, y0 + rise * (1 - t * t) - .5]; for (let s = -Lt / 2 + 28; s < Lt / 2 - 12; s += 42) if (Math.abs(s) > R / 2 + 12) pier(s); for (const e of [-1, 1]) pier(e * R / 2, 1.8);
      for (const z of [-W * .56, W * .56]) for (let i = 0; i < m; i++) { const [xa, ya] = rib(i / m * 2 - 1), [xb, yb] = rib((i + 1) / m * 2 - 1), e = .75; k.quad([xa, ya - e, z - e], [xb, yb - e, z - e], [xb, yb + e, z - e], [xa, ya + e, z - e], steel); k.quad([xa, ya - e, z + e], [xa, ya + e, z + e], [xb, yb + e, z + e], [xb, yb - e, z + e], steel); k.quad([xa, ya + e, z - e], [xb, yb + e, z - e], [xb, yb + e, z + e], [xa, ya + e, z + e], steel); k.quad([xa, ya - e, z - e], [xa, ya - e, z + e], [xb, yb - e, z + e], [xb, yb - e, z - e], steel); if (i && ya > H(xa) + 1.5) wires.push([xa, H(xa), z, xa, ya, z, .09]); }
      for (let i = 5; i < m - 4; i += 2) { const [xa, ya] = rib(i / m * 2 - 1); k.box(xa, ya - .4, 0, .8, .8, W * 1.12, steel); } }
    if (type === 2) { const T = long ? [-.18, .18] : [-.24, .24], top = long ? 98 : 62, half = long ? L0 * .17 : L0 * .235; for (let s = -Lt / 2 + 30; s < Lt / 2 - 15; s += 56) if (Math.abs(s) > Math.abs(T[0]) * L0 + half || Math.abs(s) < Math.abs(T[0]) * L0 - half) pier(s);
      for (const t of T) { const s = t * L0, y = H(s), Y = y + top * (long ? .62 : .80); k.box(s, -4, 0, 17, 7, W * 1.9, [.42, .41, .39], .9); for (const z of [-1, 1]) { const za = z * W * .80, zb = z * W * .42, w = 1.7; k.quad([s - w, 2, za - w], [s - w, Y, zb - w], [s + w, Y, zb - w], [s + w, 2, za - w], steel); k.quad([s - w, 2, za + w], [s + w, 2, za + w], [s + w, Y, zb + w], [s - w, Y, zb + w], steel); k.quad([s - w, 2, za - w], [s - w, 2, za + w], [s - w, Y, zb + w], [s - w, Y, zb - w], steel); k.quad([s + w, 2, za - w], [s + w, Y, zb - w], [s + w, Y, zb + w], [s + w, 2, za + w], steel);
          const N = long ? 13 : 9; for (let i = 1; i <= N; i++) for (const e of [-1, 1]) { const xe = s + e * half * (i / N), yt = lerp(y + (Y - y) * .55, Y - 1.5, i / N); wires.push([xe, H(xe), z * W * .5, s, yt, lerp(za, zb, clamp((yt - 2) / (Y - 2), 0, 1)), .10]); } }
        k.box(s, y - 4.5, 0, 3, 2.4, W * 1.5, steel); k.box(s, Y - 5, 0, 2.8, 2.6, W * .85, steel); } }
    fix(k.geo(), cx, cz, a, 14000, fixM); if (wires.length) fix(strands(wires), cx, cz, a, 9000, fixW); spans.push([cx, cz, a, Lt, W, H]);
  }
  /* 道の地図。カメラのまわり 3km 四方だけ、中心線からの横のずれ(R)・道の近くか(G)・幅(B)を画素に書く。地面のシェーダーが読む */
  const RN = light ? 256 : 512, RM = light ? 8 : 6, road = { d: new Uint8Array(RN * RN * 4), near: new Float32Array(RN * RN), x: 1e9, z: 0, t: null };
  { const t = road.t = new THREE.DataTexture(road.d, RN, RN); t.minFilter = t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; t.needsUpdate = true; own.push({ dispose() { shared.uRoadO.value.w = 0; } }, t); shared.uRoad.value = t; }
  const pave = () => {
    const [ex, , ez] = view.pos, half = RN * RM / 2, x0 = Math.round((ex - half) / 384) * 384, z0 = Math.round((ez - half) / 384) * 384; if (x0 === road.x && z0 === road.z || Math.abs(ex - half - road.x) < 340 && Math.abs(ez - half - road.z) < 340) return; road.x = x0; road.z = z0; const { d, near: D } = road; const lim = light ? 16 : 13, edge = lim + RM * 1.7, pad = Math.ceil(edge / RM); D.fill(edge); d.fill(0);
    for (const { f, w, box } of roads) { if (box[0] > x0 + 2 * half || box[2] < x0 || box[1] > z0 + 2 * half || box[3] < z0) continue;
      for (let i = 0; i + 3 < f.length; i += 2) { const ax = (f[i] - x0) / RM - .5, az = (f[i + 1] - z0) / RM - .5, bx = (f[i + 2] - x0) / RM - .5, bz = (f[i + 3] - z0) / RM - .5, i0 = Math.max(0, Math.floor(Math.min(ax, bx) - pad)), i1 = Math.min(RN - 1, Math.ceil(Math.max(ax, bx) + pad)), j0 = Math.max(0, Math.floor(Math.min(az, bz) - pad)), j1 = Math.min(RN - 1, Math.ceil(Math.max(az, bz) + pad)); if (i0 > i1 || j0 > j1) continue; const ux = bx - ax, uz = bz - az, L = Math.hypot(ux, uz) || 1;
        for (let j = j0; j <= j1; j++) for (let k = i0; k <= i1; k++) { const px_ = k - ax, pz = j - az, t = clamp((px_ * ux + pz * uz) / (L * L), 0, 1), e = Math.hypot(px_ - ux * t, pz - uz * t) * RM, o = j * RN + k; if (e < D[o]) { D[o] = e; const s = (ux * pz - uz * px_) / L * RM; d[o * 4] = clamp(127.5 + (Math.abs(s) < e - .5 ? Math.sign(s || 1) * e : s) / 24 * 127.5, 0, 255); d[o * 4 + 1] = e < lim ? 255 : 0; d[o * 4 + 2] = w ? 255 : 0; } } } }
    road.t.needsUpdate = true; shared.uRoadO.value.set(x0, z0, RN * RM, 1);
  };
  const spans = [];
  const along = (R, s) => { const { f, L } = R; let a = 0, b = L.length - 1; while (b - a > 1) { const m = a + b >> 1; if (L[m] <= s) a = m; else b = m; } const t = (s - L[a]) / (L[b] - L[a] || 1), x0 = f[a * 2], z0 = f[a * 2 + 1], x1 = f[b * 2], z1 = f[b * 2 + 1]; return [lerp(x0, x1, t), lerp(z0, z1, t), Math.atan2(z1 - z0, x1 - x0)]; };
  const LAY = {
    farm() {                                   // 四角の短い向きに、10m おきの列
      rows.n = O.buoy.n = 0; near_('farm', rows.far, (v, d2) => { const [x, z, a, L, W, h] = v, cross_ = W > 75, n = Math.max(3, Math.round((cross_ ? L : W) / (9.5 + 3 * h))), len_ = (cross_ ? W : L) * .94, dir = cross_ ? a + PI / 2 : a, sx = cross_ ? Math.cos(a) : -Math.sin(a), sz = cross_ ? Math.sin(a) : Math.cos(a), gap = (cross_ ? L : W) / n, c = Math.cos(dir), s = Math.sin(dir), close = d2 < (330 + v.R) ** 2;
        for (let i = 0; i < n; i++) { const g = (i - (n - 1) / 2) * gap + (hash(x + i, z) - .5) * 1.6, px = x + sx * g, pz = z + sz * g, hue = hash(h * 77 + (i >> 2), 3), ln = len_ * (.86 + .14 * hash(i, x)); rows.add([px, .30, pz, dir], [ln, .30, hue, 0]);
          if (close) { const m = Math.floor(ln / 4.4 / 2), col = hue < .72 ? ONE : hue < .86 ? [.07, .13, .26] : [.60, .19, .05]; for (let j = -m; j <= m; j++) { const t = j * 4.4 + 0, bx = px + c * t, bz = pz + s * t; if ((bx - view.pos[0]) ** 2 + (bz - view.pos[2]) ** 2 < 330 ** 2) O.buoy.add([bx, .10, bz, dir + (hash(i, j) - .5) * .5], [1.25, 1.25, 1.25, hash(i, j)], col); } } }
      }); rows.done(); O.buoy.done();
    },
    boat() { O.boat.n = 0; near_('boat', O.boat.far, v => { if (light && v[5] > .5 && !v[4]) return; const L = v[3], c = TINT[v[5] * 6 | 0]; O.boat.add([v[0], 0, v[1], v[2]], [L, L, L, v[5]], c); }); O.boat.done(); },
    cage() { O.pen.n = O.hut.n = 0; near_('cage', O.pen.far, v => { const [x, z, a, L, W, h] = v, s = 11, n = Math.max(2, Math.round(L / s)), m = Math.max(1, Math.round(W / s / 1.4)), c = Math.cos(a), e = Math.sin(a); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const u = (i - (n - 1) / 2) * s, w = (j - (m - 1) / 2) * s; O.pen.add([x + c * u - e * w, .30, z + e * u + c * w, a], [s, s, s, h], ONE); } if (h > .35) { const w = (m / 2 + .8) * s * .9; O.hut.add([x - e * w, .4, z + c * w, a], [1, 1, 1, h], ONE); } }); O.pen.done(); O.hut.done(); },
    port() {
      O.mole.n = O.slab.n = O.light.n = 0; near_('pier', O.mole.far, v => { const [x, z, a, L, W, big] = v; if (big) O.mole.add([x, .2, z, a], [L * 1.04, 3.4, Math.max(13, W * 1.1), 0], ONE); else O.slab.add([x, .7, z, a], [L, 1.7, Math.min(9, W * .7), 0], ONE); });
      near_('light', O.light.far, v => { const c = v[4] === 1 ? [.70, .09, .06] : v[4] === 2 ? [1, 1, 1] : [1, 1, 1]; O.light.add([v[0], v[2], v[1], v[0]], [v[3], v[3], v[3], 0], c); }); O.mole.done(); O.slab.done(); O.light.done();
    },
    field() { if (light) return; O.tunnel.n = 0; near_('house', O.tunnel.far, v => { const [x, z, a, L, W] = v, n = Math.max(1, Math.round(W / 8.6)), c = Math.cos(a), s = Math.sin(a); for (let i = 0; i < n; i++) { const w = (i - (n - 1) / 2) * 8.6, px = x - s * w, pz = z + c * w; O.tunnel.add([px, groundAt(px, pz) - .3, pz, a], [L * .92, 3.3, 7.1, 0], ONE); } }); O.tunnel.done(); },
    grid() { if (light) return; O.tower.n = O.span.n = 0; near_('tower', O.tower.far, v => O.tower.add([v[0], v[2], v[1], v[3]], [1, 1, 1, 0])); near_('span', O.span.far, v => O.span.add([v[2], v[3], v[4], 0], [v[5], v[6], v[7], 0])); O.tower.done(); O.span.done(); },
    fixed() { const [x, , z] = view.pos; for (const [o, a, b, far] of fixed) o.visible = Math.hypot(a - x, b - z) < far; }
  };
  const ORDER_ = Object.keys(LAY);
  /* 動く物は毎回置き直す:旅客船と航跡、車 */
  const move = () => {
    const t = airU.uTime.value; O.ferry.n = O.cargo.n = trail.n = 0;
    for (const [i, R] of F.entries()) for (let k = 0; k < 2; k++) { const big = i === F.length - 1, V = big ? 6.5 : 10.5, run = (t * V + (k + .37 * i) * R.len + 400 * i) % (R.len * 2), back = run > R.len, [x, z, a] = along(R, back ? R.len * 2 - run : run), h = back ? a + PI : a, S = big ? 96 : 40 + 8 * k; (big ? O.cargo : O.ferry).add([x, .1, z, h], [S, S, S, hash(i, k)], ONE); const L = big ? 420 : 330; trail.add([x - Math.cos(h) * (L / 2 - S * .42), .14, z - Math.sin(h) * (L / 2 - S * .42), h], [L, big ? 120 : 105, 1, V]); }
    near_('boat', trail.far, v => { if (v[4]) { const L = 150 + 90 * v[5]; trail.add([v[0] - Math.cos(v[2]) * (L / 2 - v[3] * .4), .14, v[1] - Math.sin(v[2]) * (L / 2 - v[3] * .4), v[2]], [L, L * .36, 1, 9]); } });
    for (const q of guests) trail.add([q[0] - Math.cos(q[2]) * q[3] * .5, .15, q[1] - Math.sin(q[2]) * q[3] * .5, q[2]], [q[3], q[4], q[5], q[6]]);      // 標的の船の航跡(groundfx.js)。[x, z, 向き, 長さ, 幅, 濃さ, 速さ]
    O.ferry.done(); O.cargo.done(); trail.done(); pave(); if (O.car) cars(t);
  };
  const cars = t => { O.car.n = 0; const [ex, , ez] = view.pos; for (const [i, R] of roads.entries()) { const { f } = R, m = f.length >> 1, mx = f[(m >> 1) * 2], mz = f[(m >> 1) * 2 + 1]; if (Math.hypot(mx - ex, mz - ez) > O.car.far + R.len * .6) continue; const n = Math.ceil(R.len / (R.w ? 170 : 420)); for (let k = 0; k < n; k++) { const s = k % 2 ? 1 : -1, V = 13 + 7 * hash(i, k), run = ((t * V * s + (k + hash(k, i)) * R.len / n) % R.len + R.len) % R.len, [x, z, a] = along(R, run); if ((x - ex) ** 2 + (z - ez) ** 2 > O.car.far ** 2) continue; let h = groundAt(x, z); if (h < 1.2) { const b = spans.find(b => { const dx = x - b[0], dz = z - b[1], u = dx * Math.cos(b[2]) + dz * Math.sin(b[2]); return Math.abs(u) < b[3] / 2 && Math.abs(dz * Math.cos(b[2]) - dx * Math.sin(b[2])) < 40; }); if (!b) { if (h < .3) continue; } else h = b[5]((x - b[0]) * Math.cos(b[2]) + (z - b[1]) * Math.sin(b[2])); } const c = hash(k, i * 3), col = c < .4 ? [.95, .95, .95] : c < .62 ? [.10, .10, .11] : c < .8 ? [.45, .46, .48] : c < .9 ? [.10, .22, .55] : [.60, .10, .08], o = s * 1.7; O.car.add([x - Math.sin(a) * o, h + .05, z + Math.cos(a) * o, s > 0 ? a : a + PI], [1, 1 + (c > .72 ? .5 : 0), 1, 0], col); } } O.car.done(); };
  /* 時代の途中。coast.part = { br [ある橋の番号], boat 0〜1, farm, port, grid, field }。無い物を隠す */
  const partly = Q => { const no = (L, v) => { if (!v) for (const k of L) if (O[k]) O[k].m.visible = false; }; no(['boat', 'ferry', 'cargo'], Q.boat); no(['mole', 'slab', 'light'], Q.port); no(['buoy', 'pen', 'hut'], Q.farm); no(['tower', 'span'], Q.grid); no(['tunnel', 'car'], Q.field); if (!Q.farm) rows.m.visible = false; if (!Q.boat) trail.m.visible = false; else if (Q.boat < 1) O.boat.m.geometry.instanceCount = Math.ceil(O.boat.n * Q.boat); for (const [o, , , , br] of fixed) if (br >= 0 ? !Q.br.includes(br) : !Q.port) o.visible = false; };
  const coast = {
    part: null,
    group, sets, O, sites, lamps, guests, get ready() { return !!data; }, roads,
    ask(n = 0) { if (asked) return; asked = true; pull('coast.json').then(r => r.ok ? r.json() : Promise.reject(r.status)).then(d => { job = unpack_(d); }).catch(e => { console.warn('coast', e); if (n < 4) setTimeout(() => { asked = false; coast.ask(n + 1); }, 4000 * (n + 1)); }); },      // 取れなくても飛べる。間を置いて取り直す
    /* 高さが低い時だけ並べ直す。1コマに1種類ずつ */
    update(dt, agl) {
      if (job) { const t0 = performance.now(); while (performance.now() - t0 < 1.6) if (job.next().done) { job = null; break; } }
      const on = data && !job; group.visible = !!on; if (!on) return; base.uPx.value = pxSize(); reach.value = .30 + .70 * smooth((1750 - agl) / 650);
      if (agl > 1700) { if (!high) { high = true; for (const S of sets) S.m.visible = false; for (const f of fixed) if (f[3] < 4000) f[0].visible = false; } if (turn++ % 12 === 0) for (const [o, a, b, far, br] of fixed) if (far > 4000) o.visible = (coast.part ? br < 0 || coast.part.br.includes(br) : !airU.uOld.value) && Math.hypot(a - view.pos[0], b - view.pos[2]) < far; return; }      // 高い所では、大きな橋だけ残す
      const p = view.pos, f = view.fwd || [0, 0, -1], jump = high || Math.hypot(p[0] - eye0[0], p[2] - eye0[2]) > 260 || dot(f, dir0) < .97; high = false; if (jump) { for (const k of ORDER_) LAY[k](); eye0 = p; dir0 = f; } else { LAY[ORDER_[turn++ % ORDER_.length]](); if (turn % ORDER_.length === 0) { eye0 = p; dir0 = f; } } move(); if (coast.part) partly(coast.part); else if (airU.uOld.value) { for (const k of ['tunnel', 'tower', 'span', 'car', 'pen', 'buoy', 'hut', 'cargo', ...(TALE ? ['boat', 'ferry', 'mole', 'slab', 'light'] : [])]) if (O[k]) O[k].m.visible = false; rows.m.visible = false; if (TALE) trail.m.visible = guests.length > 0; for (const [o] of fixed) o.visible = false; } else if (!airU.uTall.value) for (const k of ['tunnel', 'car']) if (O[k]) O[k].m.visible = false;      // 1950年代には無い物。1976年は、温室と車だけ無い
    },
    dispose() { for (const o of own) o.dispose(); group.removeFromParent(); }
  };
  return coast;
}
