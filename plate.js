'use strict';
/* ==================================================================
   1950年代の編の、室内の絵。칠판、서류、필름。どれも画面いっぱいの1枚の板に描く(3D の景色は、その間は描かない)
   칠판 と 서류 は、前もって焼いた絵(war/p_*.webp。作り方は tools/plate)。そこへ、いま書かれていく字、灯り、ゆっくり動くカメラ、フィルムの粒を足す
     PLATE.fill()          絵を取り寄せて、GPU へ1枚ずつ送る(遊んでいる間に裏で)。free() で下ろす
     PLATE.board(o)        칠판。o: a 書く前  b 書いた後  tm 画の時刻  k 書いた所まで(0〜1)  lit 灯り  x y ずらし  z 寄り
     PLATE.paper(o)        서류 を斜めに見下ろす。o: z 見ている所(m, 紙の中心から手前へ)  k 書いた所まで  lit 灯り
     PLATE.film(tex, o)    景色の絵 tex を、白黒のフィルムとして4:3の枠に写す。o: n コマの番号  on 灯り  burn 端の白  lead 始まりの札
   ================================================================== */
const PLATE = (() => {
const SRC = { g15a: 'p_g15a.webp', phred: 'ph_red.webp', phbr: 'ph_br.webp', g15b: 'p_g15b.webp', g15t: 'p_g15t.png', an: 'p_an.webp', pa: 'p_pa.webp', pb: 'p_pb.webp', pt: 'p_pt.png', desk: 'p_desk.webp', lead: 'p_lead.png', ld73: 'p_ld73.png', ld1220: 'p_ld1220.png', ld112: 'p_ld112.png', ld44: 'p_ld44.png', ld727: 'p_ld727.png', ld55: 'p_ld55.png' }, BASE = ['g15a', 'g15b', 'g15t', 'an', 'pa', 'pb', 'pt', 'desk', 'lead'], T = {}, S = { ready: false, clock: 0 };
/* 1장 のほかの絵(tools/plate/more.js)。_t は、書かれる時刻の絵 */
for (const k of 'g15c g15c_t l52b d1a d1b d1c d1_t l50 l52 pwa pwb pw_t mapa mapb map_t leda ledb led_t g20a g20b g20_t g12a g12b g12_t g27a g27b g27c g27d g27_t g27b_t j25a j25b j25c j25_t j25b_t spot sta stb star_t rooma roomb'.split(' ')) SRC[k] = `p_${k}.${k.endsWith('_t') ? 'png' : 'webp'}`;
/* 短いフィルム。1コマ 288×216、横に12コマ。1秒に16コマ(tools/test/fifty/filmbake.py) */
Object.assign(SRC, { f112: 'f_112.webp', f115: 'f_115.webp', f418: 'f_418.webp', f73: 'f_73.webp', f1220: 'f_1220.webp', f727: 'f_727.webp', f55: 'f_55.webp' });
let quad = null, box = null, cam_ = null, M = {}, fit_ = [1, 1, 0, 0];
const GRAIN = `float h21(vec2 p){ p=fract(p*vec2(443.897,441.423)); p+=dot(p,p.yx+19.19); return fract((p.x+p.y)*p.x); }
  vec3 finish(vec3 c,vec2 u,float vig,float gr,float t){ vec2 q=(u-.5)*vec2(1.,.86); c*=mix(1.,smoothstep(.80,.16,length(q)),vig); c=mix(12.92*c,1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,c)); float l=dot(c,vec3(.3,.6,.1)),n=h21(gl_FragCoord.xy+fract(t*7.13)*517.)+h21(gl_FragCoord.xy*1.31+fract(t*3.7)*311.)-1.; return c+n*gr*(1.15-l*.7); }`;
const VS_ = 'varying vec2 vU; void main(){ vU=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }';
const mat = (fs, u) => new THREE.ShaderMaterial({ vertexShader: VS_, fragmentShader: 'precision highp float; varying vec2 vU;\n' + fs, uniforms: u, depthTest: false, depthWrite: false, toneMapped: false }), V = v => ({ value: v });
function make() {
  if (quad) return; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); quad = new THREE.Mesh(g); quad.frustumCulled = false; box = new THREE.Scene(); box.add(quad); cam_ = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  /* 칠판。書いている画は、時刻の絵(tm)で、その時刻に来た所だけ「書いた後」に替える */
  M.board = mat(`uniform sampler2D uA,uB,uTm; uniform vec4 uFit; uniform vec3 uK; uniform float uT; ${GRAIN}
    void main(){ vec2 p=(vU-.5)*uFit.xy+.5+uFit.zw; float bar=smoothstep(-.004,.004,min(p.y,1.-p.y)); p=clamp(p,.001,.999); vec3 a=texture2D(uA,p).rgb; if(uK.y>.5){ vec3 b=texture2D(uB,p).rgb; float m=texture2D(uTm,p).r*1.02; float r=m<1.005?smoothstep(0.,.010,uK.x-m):0.; r=max(r,smoothstep(1.02,1.2,uK.x)); a=mix(a,b,r); } a=pow(a,vec3(2.2))*uK.z; gl_FragColor=vec4(finish(a,vU,.52,.030,uT)*bar,1.); }`,
    { uA: V(null), uB: V(null), uTm: V(null), uFit: V(new THREE.Vector4(1, 1, 0, 0)), uK: V(new THREE.Vector3(0, 0, 1)), uT: V(0) });
  /* 서류。カメラは紙の上 22cm から、47度の角度で見下ろし、手前へ平行に動く。ピントの合う線から離れるほどぼける */
  M.paper = mat(`uniform sampler2D uA,uB,uTm,uD; uniform vec4 uC,uP,uDk; uniform vec3 uK; uniform float uT; ${GRAIN}
    vec3 at(vec2 w,float lod){ vec2 u=(w-uP.xy)/uP.zw+.5; vec2 e=min(u,1.-u); float k=smoothstep(0.,.02,min(e.x,e.y)); vec3 d=k<1.?textureLod(uD,clamp((w-uDk.xy)/uDk.zw+.5,.002,.998),max(0.,lod-1.)).rgb:vec3(0.); if(k<=0.) return pow(d,vec3(2.2)); vec3 a=textureLod(uA,u,lod).rgb; if(uK.x>0.&&u.y>.5&&u.x>.5){ float m=texture2D(uTm,u).r*1.02,r=m<1.005?smoothstep(0.,.006,uK.x-m):0.; r=max(r,smoothstep(1.02,1.2,uK.x)); if(r>0.) a=mix(a,textureLod(uB,u,lod).rgb,r); } return pow(mix(d,a,k),vec3(2.2)); }
    void main(){ vec2 s=(vU-.5)*2.; float ct=cos(uC.w),st=sin(uC.w); vec3 F=vec3(0.,-st,-ct),U=vec3(0.,ct,-st),d=normalize(F+vec3(1.,0.,0.)*s.x*uK.y+U*s.y*uK.z); float t=uC.y/max(-d.y,.05); vec2 w=vec2(uC.x+d.x*t,uC.z+d.z*t); float f=uC.y/st,z=dot(d*t,F),c=abs(z-f)/z*uC.y*.075; float px=c/uP.z*1856.; vec3 a=vec3(0.);
      if(px<.7) a=at(w,0.); else { float lod=max(0.,log2(px*.42)); for(int i=0;i<16;i++){ float g=float(i)+.5,r=sqrt(g/16.)*c,q=g*2.39996; a+=at(w+vec2(cos(q),sin(q)/st)*r,lod); } a/=16.; }
      gl_FragColor=vec4(finish(a*uDk.w/uDk.w*uLit_,vU,.50,.028,uT),1.); }`.replace('uniform float uT;', 'uniform float uT,uLit_;'),
    { uA: V(null), uB: V(null), uTm: V(null), uD: V(null), uC: V(new THREE.Vector4(.004, .222, .1, .82)), uP: V(new THREE.Vector4(0, .006, .234, .318)), uDk: V(new THREE.Vector4(0, 0, .9, .9)), uK: V(new THREE.Vector3(0, .5, .24)), uT: V(0), uLit_: V(1) });
  /* 필름。1秒に16コマ。コマごとに、わずかに揺れ、明るさが変わり、傷と塵が替わる */
  M.film = mat(`uniform sampler2D uF,uL; uniform vec4 uG; uniform vec4 uN,uCell; uniform vec3 uX,uTn; uniform vec2 uOff; ${GRAIN}
    float n1(float x){ float i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(h21(vec2(i,3.7)),h21(vec2(i+1.,3.7)),f); }
    float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1.,0.)),f.x),mix(h21(i+vec2(0.,1.)),h21(i+vec2(1.,1.)),f.x),f.y); }
    float lum(vec2 u){ return dot(texture2D(uF,u).rgb,uTn); }
    void main(){ vec2 q=(vU-.5)*uG.xy+uOff; float n=uN.x,wd=uX.z; vec2 wv=vec2(h21(vec2(n,1.))-.5,h21(vec2(n,2.))-.5)*vec2(.0035,.0060)+vec2(0.,uN.w); q+=wv*(1.-wd); vec2 a=abs(q)-mix(vec2(.6667,.5),uG.xy*.5+.09,wd)+.045; float e=length(max(a,0.))+min(max(a.x,a.y),0.)-.045,in_=smoothstep(.0035,-.0035,e+.0022*(vn(q*46.+n)-.5));
      float hal=exp(-max(e,0.)*26.)*.050; if(in_<=0.){ gl_FragColor=vec4(vec3(hal)*uN.y*vec3(1.,.97,.90)*(.3+uX.y),1.); return; }
      vec2 u=.5+q/uG.xy*uG.zw; vec2 d=vec2(.0011,.0011*uG.x/uG.y); if(uCell.z>0.){ u=uCell.xy+clamp(vec2(q.x/1.3334+.5,.5-q.y),.008,.992)*uCell.zw; d=uCell.zw*vec2(.0024,.0032); } float c=(lum(u)*2.+lum(u+vec2(d.x,0.))+lum(u-vec2(d.x,0.))+lum(u+vec2(0.,d.y))+lum(u-vec2(0.,d.y)))/6.; c=pow(c,2.2); c=c*1.35/(1.+c*.62); c=smoothstep(-.02,.92,pow(c,.62)); c=c*c*(3.-2.*c)*.55+c*.45;
      if(uX.x>.5){ vec4 L=texture2D(uL,vec2(q.x/1.3334+.5,.5-q.y)); c=mix(.82,.07,L.r)*(.92+.16*vn(q*5.+n)); }
      vec2 g1=mat2(.80,.60,-.60,.80)*q*250.+n*37.3,g2=mat2(.87,-.49,.49,.87)*q*430.-n*19.7,g3=mat2(.34,.94,-.94,.34)*q*96.+n*7.9; float g=vn(g1)*.42+vn(g2)*.34+(h21(gl_FragCoord.xy*.731+fract(n*.137)*911.))*.24-.5+.35*(vn(g3)-.5); c+=g*(.25-.13*c);
      c*=1.-.30*dot(q,q)*1.6; c*=.93+.11*h21(vec2(n,5.))+.05*sin(n*.9);
      for(int i=0;i<3;i++){ float f=float(i),x=(n1(n*.031+f*13.)-.5)*1.33+(h21(vec2(n,f))-.5)*.002,on=step(.52,n1(n*.07+f*31.)); c+=on*(i==1?-.30:.22)*smoothstep(.0011,.0002,abs(q.x-x))*(.4+.6*vn(vec2(q.y*9.,n+f))); }
      for(int i=0;i<5;i++){ float f=float(i)*7.+n; if(h21(vec2(f,8.))>.42) continue; vec2 o=vec2(h21(vec2(f,9.))-.5,h21(vec2(f,10.))-.5)*vec2(1.33,1.); float r=.0015+.0065*pow(h21(vec2(f,11.)),4.); c=mix(c,h21(vec2(f,12.))>.35?.05:.95,smoothstep(r,r*.55,length((q-o)*vec2(1.,.6+.8*h21(vec2(f,13.)))))); }
      c=mix(c,.985-.20*dot(q,q)-.07*vn(q*3.+n)+g*.075,uN.z); vec3 o=vec3(1.,.985,.93)*clamp(c,0.,1.)*uN.y; o+=hal*.3; if(wd>0.) o=mix(o,texture2D(uF,u).rgb,smoothstep(.12,.92,wd)); gl_FragColor=vec4(o*in_,1.); }`,
    { uF: V(null), uL: V(null), uG: V(new THREE.Vector4(1, 1, 1, 1)), uN: V(new THREE.Vector4(0, 1, 0, 0)), uX: V(new THREE.Vector3(0, 0, 0)), uCell: V(new THREE.Vector4(0, 0, 0, 0)), uOff: V(new THREE.Vector2()), uTn: V(new THREE.Vector3(.42, .50, .08)) });
  /* 영사실。막 の消えている絵 uA と、白く光っている絵 uB の間に、フィルムの明るさを挟む。uQ は絵の座標から막 の座標へ */
  M.room = mat(`uniform sampler2D uA,uB,uF,uL; uniform vec4 uFit,uCell,uN; uniform mat3 uQ; uniform vec2 uX; uniform float uT; ${GRAIN}
    float n1(float x){ float i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(h21(vec2(i,3.7)),h21(vec2(i+1.,3.7)),f); }
    float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1.,0.)),f.x),mix(h21(i+vec2(0.,1.)),h21(i+vec2(1.,1.)),f.x),f.y); }
    float lum(vec2 u){ return texture2D(uF,u).g; }
    void main(){ vec2 p=(vU-.5)*uFit.xy+.5+uFit.zw; float bar=smoothstep(-.004,.004,min(p.y,1.-p.y)); p=clamp(p,.001,.999); vec3 a=pow(texture2D(uA,p).rgb,vec3(2.2)),b=pow(texture2D(uB,p).rgb,vec3(2.2)); vec3 h=uQ*vec3(p,1.); vec2 c=h.xy/h.z; float n=uN.x; c+=vec2(h21(vec2(n,1.))-.5,h21(vec2(n,2.))-.5)*vec2(.0030,.0060);
      vec2 e=min(c,1.-c); float in_=smoothstep(-.006,.004,min(e.x*1.333,e.y)); float f=1.; if(in_>0.&&uX.x<.5){ vec2 u=uCell.xy+clamp(c,.008,.992)*uCell.zw,d=uCell.zw*vec2(.0030,.0040); f=(lum(u)*2.+lum(u+vec2(d.x,0.))+lum(u-vec2(d.x,0.))+lum(u+vec2(0.,d.y))+lum(u-vec2(0.,d.y)))/6.; f=pow(f,2.2); f=f*1.35/(1.+f*.62); f=smoothstep(-.02,.92,pow(f,.62)); f=f*f*(3.-2.*f)*.6+f*.4; }
      if(uX.x>.5&&uX.x<1.5){ float L=texture2D(uL,vec2(c.x,c.y)).r; f=mix(.84,.05,L); } vec2 q=(c-.5)*vec2(1.333,1.); f+=(vn(q*210.+n*37.3)*.5+vn(q*96.-n*7.9)*.5-.5)*.16; f*=.93+.11*h21(vec2(n,5.)); for(int i=0;i<2;i++){ float g=float(i),x=(n1(n*.031+g*13.)-.5)*1.33,on=step(.55,n1(n*.07+g*31.)); f+=on*(i==1?-.22:.16)*smoothstep(.0022,.0004,abs(q.x-x)); } f=mix(f,1.,uN.z);
      float L=uN.w*(.94+.10*h21(vec2(n,5.))); vec3 k=mix(vec3(L),vec3(max(f,0.)*1.08),in_)*uN.y; vec3 o=a+max(b-a,0.)*k; gl_FragColor=vec4(finish(o,vU,.30,.026,uT)*bar,1.); }`,
    { uA: V(null), uB: V(null), uF: V(null), uL: V(null), uFit: V(new THREE.Vector4(1, 1, 0, 0)), uCell: V(new THREE.Vector4()), uN: V(new THREE.Vector4(0, 1, 0, .4)), uQ: V(new THREE.Matrix3().set(2.46436, -.00191, -.55899, -.01408, 1.65094, -.18295, -.02248, -.00281, 1)), uX: V(new THREE.Vector2()), uT: V(0) });
  const t = renderer.getRenderTarget(); renderer.setRenderTarget(null); for (const k in M) { quad.material = M[k]; renderer.compile(box, cam_); } renderer.setRenderTarget(t);      // 4つとも先に作る。画が替わった瞬間に初めて作ると、電話ではそこで止まる
}
function show(m) { make(); quad.material = m; const a = renderer.autoClear; renderer.autoClear = false; renderer.setRenderTarget(null); renderer.render(box, cam_); renderer.autoClear = a; }

/* ---------- 絵。取り寄せた物は縮んだまま持っておき、要る間だけ開いて GPU に置く(開いた絵は1枚で数十MBになる) ---------- */
const B = {}, rest = ms => new Promise(r => setTimeout(r, ms)), isRaw = k => SRC[k].endsWith('.png'), isTime = k => /^(g15t|pt)$|_t$/.test(k); let filling = Promise.resolve();
/* blob を開いて、GPU へ送り、開いた絵は捨てる。o: raw 数の表として読む  near 補間しない  mip 縮めた絵も作る */
async function lift(blob, { raw = false, near = false, mip = !raw, aniso = 4 } = {}) {
  let im; try { im = await createImageBitmap(blob, raw ? { colorSpaceConversion: 'none', premultiplyAlpha: 'none' } : {}); } catch { im = new Image(); im.src = URL.createObjectURL(blob); await im.decode(); URL.revokeObjectURL(im.src); }
  const t = new THREE.Texture(im); t.flipY = false; t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = mip; t.magFilter = near ? THREE.NearestFilter : THREE.LinearFilter; t.minFilter = mip ? THREE.LinearMipmapLinearFilter : t.magFilter; t.anisotropy = mip ? aniso : 1; t.needsUpdate = true; t.size = [im.width, im.height]; renderer.initTexture(t); t.image = null; im.close?.(); return t;
}
const load = async (K = BASE) => { for (const k of K) if (!B[k]) B[k] = await fetchFile('war/' + SRC[k]); };
/* K の絵だけを開く。書かなければ、5번 の終わりから 6번 の始まりまでの一式 */
const fill = (K = BASE) => { const run = async () => { await load(K); make(); for (const k of K) { if (T[k]) continue; T[k] = await lift(B[k], { raw: isRaw(k), near: isTime(k) }); await rest(30); } S.ready = true; }; return filling = filling.catch(() => {}).then(run); };
/* 使い終わったら、GPU から下ろす */
const free = () => { for (const k in T) { T[k].dispose(); delete T[k]; } S.ready = false; };

/* ---------- 描く ---------- */
const AR = 2;      // 칠판 の絵の横:縦
/* 画面を絵で覆う。z 1 で、横がちょうど収まる */
function fitOf(z, x, y) { const a = W / H, w = a > AR ? 1 : Math.max(a / AR, .94); return [w / z, w * AR / a / z, x, y]; }      // 細い画面では、左右の字が切れないように、上下に黒い帯を残す
function board(o) { make(); const u = M.board.uniforms; u.uA.value = T[o.a]; u.uB.value = T[o.b || o.a]; u.uTm.value = T[o.tm || 'g15t']; u.uFit.value.set(...(fit_ = fitOf(o.z || 1.02, o.x || 0, o.y || 0))); u.uFit.value.y *= -1; u.uK.value.set(o.k ?? -1, o.b ? 1 : 0, o.lit ?? 1); u.uT.value = S.clock; show(M.board); }
function paper(o) { make(); const u = M.paper.uniforms, fov = o.fov || 27, t = Math.tan(fov * Math.PI / 360), tilt = .818, h = .222; u.uA.value = T[o.a || 'pa']; u.uB.value = T[o.b || 'pb']; u.uTm.value = T[o.tm || 'pt']; u.uD.value = T.desk; u.uC.value.set(o.x || .004, h, o.z + h / Math.tan(tilt), tilt); const wide = Math.max(W / H, 1.5); u.uK.value.set(o.k ?? 0, t * wide, t * wide / (W / H)); u.uLit_.value = o.lit ?? 1; u.uT.value = S.clock; show(M.paper); }
/* o.n コマ  on 明るさ  white 白飛び(0〜1)  slip コマのずれ  lead 札  k 枠の大きさ  x y 枠をずらす量(枠の高さが 1) */
/* 1944년의 필름은 붉은 빛을 못 본다。주황색 연습기 가、밝은 하늘 앞에 어둡게 찍힌다 */
const toneOf = () => fight?.me?.type === 'ki9' ? [.05, .40, .55] : [.42, .50, .08];
function film(tex, o) { make(); const u = M.film.uniforms, a = W / H; u.uF.value = tex; u.uTn.value.set(...toneOf()); const k = Math.max(1.10, 1.3334 * 1.06 / a) / (o.k || 1); u.uOff.value.set(o.x || 0, o.y || 0); u.uG.value.set(a * k, k, 1, 1); u.uG.value.z = 1; u.uG.value.w = 1; u.uN.value.set(o.n, o.on ?? 1, o.white || 0, o.slip || 0); u.uX.value.set(o.lead ? 1 : 0, 1, o.wide || 0); u.uL.value = o.lead || null; if (o.cell) cellOf(tex, o.cell, u.uCell.value); else u.uCell.value.set(0, 0, 0, 0); show(M.film); }
/* i 番目のコマの場所 */
const cellOf = (t, i, v) => { const c = 12, r = Math.round(t.size[1] / 216); return v.set(i % c / c, Math.floor(i / c) / r, 1 / c, 1 / r); };
/* o.film 絵の名  i コマ  n 揺れの番号  on 灯り(0〜1)  white 流れ終わった白  lum その時の明るさの平均  lead 札 */
function room(o) { make(); const u = M.room.uniforms; u.uA.value = T.rooma; u.uB.value = T.roomb; u.uF.value = T[o.film]; cellOf(T[o.film], o.i, u.uCell.value); u.uL.value = o.lead ? T[o.lead] : null; u.uFit.value.set(...(fit_ = fitOf(o.z || 1.02, o.x || 0, o.y || 0))); u.uFit.value.y *= -1; u.uN.value.set(o.n, o.on, o.white || 0, o.lum ?? .4); u.uX.value.set(o.lead ? 1 : 0, 0); u.uT.value = S.clock; show(M.room); }
/* 絵の中の点(左上から 0〜1)が、画面のどこに来ているか */
const at = (u, v) => [(.5 + (u - .5 - fit_[2]) / fit_[0]) * W, (.5 + (v - .5 - fit_[3]) / fit_[1]) * H];
return { S, T, toneOf, M, SRC, B, at, load, fill, free, lift, make, board, paper, film, room, tick(dt) { S.clock += dt; } };
})();
