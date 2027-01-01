'use strict';
/* ==================================================================
   1950年代の編の、任務ごとの土地。実際の標高(Copernicus DEM)と衛星写真(Sentinel-2)から、季節と時刻ごとに前もって焼いた絵で組む(tools/land/realm)
   x 東、y 上、z 南(m)。横は実物の 0.8 倍、縦は 1.3 倍ほど。近い範囲は 20km 四方、遠い範囲は 123km 四方
     REALM.load(名前)      絵を取り寄せて組む(WHERE の名前)。もう組んであればそれを返す
     REALM.on(名前)        今の世界と入れ替える。空、日、天気、groundAt もここで   REALM.off()  山(peaks.js)へ戻す
     REALM.near(p, r)      木を立てる
   絵: *_h, *_f 高さ(近い、遠い)  *_a, *_b 地面の色  *_m, *_n 木、水ぎわ、内陸  *_l, *_k 日の当たる所、空の見える分、照り返し
   ================================================================== */
const REALM = (() => {
const N = 1024, C = 20, FC = 120, HALF = N * C / 2, FHALF = N * FC / 2;
/* land 高さの名  sea 季節の名  sun 光の名と、日の方位と高度  wx 天気  exp 露出  low 地面の雪の量  sky: 'field' 切れ切れの雲、'none' なし、'big' 積雲
   ice 川に張る氷  fine 地面を細かく張る所 [x, z, 半径]。橋のように、地面にぴったり付く物の周り  wood 木を1本ずつ立てる帯 [始まり x, z, 終わり x, z, 半分の幅]。低く飛ぶ任務だけ */
const SEUNGHO = [-4172, -2390, 237, 3677, 860], CLEAR = [[-930, 1993, 62], [-1002, 2071, 58]];      // 승호리 の鉄橋へ、川に沿って入っていく谷
const WHERE = {
  winter51: { land: 'east', sea: 'east_win', lit: 'win51', sun: [226, 15], snow: 1, ice: 1, exp: 1.0, wx: 'clear', cloud: { base: 1700, amp: 620, deep: -270, thick: .040, gap: [-9000, -14000, -12000, 20000, 11500] }, unit: .05 },
  home52: { land: 'east', sea: 'east_win', lit: 'home52', sun: [128.5, 14.5], snow: 1, ice: 1, exp: 1.0, wx: 'clear', cloud: { base: 1900, amp: 620, deep: -250, thick: .036, gap: [-9000, -14000, -12000, 20000, 11500] }, unit: .05 },
  june50: { land: 'east', sea: 'east_jun', lit: 'jun50', sun: [250, 42], snow: 0, exp: .92, wx: 'clear', cloud: { base: 1500, amp: 760, deep: -400, thick: .045, gap: [14000, -30000, 14000, 30000, 9000] }, unit: .05 },
  july53: { land: 'east', sea: 'east_aug', lit: 'jul53', sun: [293, 7], snow: 0, exp: 1.05, wx: 'clear', cloud: { base: 1300, amp: 900, deep: -470, thick: .045, gap: [2000, -30000, 2000, 30000, 9000] }, unit: .05 },
  spring44: { land: 'dae', sea: 'dae_apr', lit: 'apr44', sun: [262, 13], snow: 0, exp: 1.0, wx: 'clear', cloud: { base: 2300, amp: 700, deep: -390, thick: .035, gap: [0, -60000, 0, -60000, 100] }, unit: .05 },
  dusk44: { land: 'dae', sea: 'dae_apr', lit: 'apr44', sun: [271, 4.6], dusk: .30, snow: 0, exp: 1.0, wx: 'clear', cloud: { base: 2300, amp: 700, deep: -390, thick: .035, gap: [0, -60000, 0, -60000, 100] }, unit: .05 },
  july50: { land: 'dae', sea: 'dae_jul', lit: 'jul50', sun: [95, 24], snow: 0, exp: 1.0, wx: 'clear', cloud: { base: 1900, amp: 900, deep: -480, thick: .045, gap: [0, -60000, 0, -60000, 100] }, unit: .05 },
  dark12: { land: 'east', sea: 'east_win', lit: 'home52', sun: [113, -3.2], snow: 1, ice: 1, exp: 15, hue: [.78, 1.14, 1.12], wx: 'clear', cloud: { base: 1900, amp: 620, deep: -300, thick: .034, gap: [-9000, -14000, -12000, 20000, 11500] }, unit: .05 },
  dawn52: { land: 'sun', sea: 'sun_win', lit: 'jan12', sun: [121, 4], snow: 1, exp: 1.12, ice: 1, wood: SEUNGHO, fine: [-880, 2140, 320], wx: 'clear', cloud: { base: 1700, amp: 620, deep: -300, thick: .040, gap: [0, -60000, 0, -60000, 100] }, unit: .05 },
  high51: { land: 'sun', sea: 'sun_win', lit: 'jan15', sun: [132, 16], snow: 1, exp: 1.0, wx: 'clear', cloud: { base: 2300, amp: 760, deep: -330, thick: .040, gap: [0, -60000, 0, -60000, 100], wide: [5200, 1100, 0, .30] }, unit: .05 },
  morn52: { land: 'sun', sea: 'sun_win', lit: 'jan15', sun: [132, 13], snow: 1, exp: 1.0, ice: 1, wood: SEUNGHO, fine: [-880, 2140, 320], wx: 'clear', cloud: { base: 1700, amp: 620, deep: -270, thick: .040, gap: [0, -60000, 0, -60000, 100] }, unit: .05 },
  autumn55: { land: 'east', sea: 'east_oct', lit: 'oct55', sun: [236, 26], snow: 0, exp: 1.0, veil: 1, wx: 'clear', cloud: { base: 1500, amp: 620, deep: -330, thick: .040, gap: [-9000, -14000, -12000, 20000, 9500], wide: [4300, 9000, 9000, .45] }, unit: .05 },
};
/* 출격 と 착륙 の場面に使う滑走路。乾いていて平らで、後ろに山が見える所を選んだ(tools/brief/land.py)。高さをならして、上を塗る
   [x, z, 離陸する方位, 種類(1 흙과 풀, 2 철판, 3 눈 덮인 철판, 4 콘크리트), 半分の幅]。長さは 1.3km */
const EAST_ = [1292, 4176], STRIP_ = { spring44: [-6500, -4722, 30, 1, 21], july50: [96, -5092, 225, 2, 23], june50: [...EAST_, 75, 1, 21], home52: [...EAST_, 255, 3, 23], dark12: [...EAST_, 255, 3, 23], july53: [...EAST_, 75, 2, 23], autumn55: [...EAST_, 75, 4, 23] }, LONG = 640;
const S = { on: '', kit: {}, now: null, was: null };
const lane_ = q => { const a = q[2] * Math.PI / 180, f = [Math.sin(a), -Math.cos(a)]; return (x, z) => { const X = x - q[0], Z = z - q[1]; return [X * f[0] + Z * f[1], -X * f[1] + Z * f[0]]; }; };
/* 高さの表 H を、滑走路の所だけ平らな1枚の斜面にする */
function level(H, q) { const at = lane_(q); let n = 0, sh = 0, ss = 0, sd = 0, k1 = 0, k2 = 0; const L = []; for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const x = (j + .5) * C - HALF, z = (i + .5) * C - HALF; if (Math.abs(x - q[0]) > 1300 || Math.abs(z - q[1]) > 1300) continue; const [s, d] = at(x, z), o = Math.max(Math.abs(s) - LONG - 120, Math.abs(d) - 170); if (o < 170) L.push([i * N + j, s, d, 1 - Math.min(1, Math.max(0, o / 170))]); if (Math.abs(s) < LONG && Math.abs(d) < 110) { const h = H[i * N + j]; n++; sh += h; ss += s * s; sd += d * d; k1 += h * s; k2 += h * d; } } const m = sh / n, a = k1 / ss, b = k2 / sd; for (const [i, s, d, k] of L) { const e = k * k * (3 - 2 * k); H[i] += (Math.max(1.5, m + a * s + b * d) - H[i]) * e; } }

/* ---------- 地面 ---------- */
const VS = `uniform vec3 uEye; varying vec3 vW,vT,vH; ${SKY_GLSL}
  void main(){ vW=position; vec2 d=vW.xz-uEye.xz; vec3 V=vW-cameraPosition; vT=airLoss(cameraPosition,vW); vH=hazeColor(normalize(V))*(1.-vT); gl_Position=projectionMatrix*viewMatrix*vec4(vW.x,vW.y-dot(d,d)/12742000.,vW.z,1.); }`;
/* 海と川。3段の波の傾きに、空の映り込みと、日のきらめき。sd 岸からの距離(m。水の側が正) */
const SEA_GLSL = `
  vec3 waters(vec2 p,vec3 V,float D,float sd,float inl,float shade,vec3 bed){
    float t=uTime; vec4 n1=texture2D(uNoise,p/2300.),n2=texture2D(uNoise,p/610.+.37),n3=texture2D(uNoise,p/143.+.71),n4=texture2D(uNoise,vec2(p.y,-p.x)/39.+.13); vec2 gx=dFdx(p),gy=dFdy(p);
    vec2 w1=textureGrad(uNoise,p/1500.+vec2(t*.0040,t*.0016),gx/1500.,gy/1500.).rg*2.-1.,w2=textureGrad(uNoise,p/390.+vec2(-t*.007,t*.011),gx/390.,gy/390.).rg*2.-1.,w3=textureGrad(uNoise,p/97.+vec2(t*.03,-t*.021),gx/97.,gy/97.).rg*2.-1.,w4=textureGrad(uNoise,p.yx/27.+vec2(-t*.07,t*.05),gx.yx/27.,gy.yx/27.).rg*2.-1.;
    float a1=exp(-D/30000.),a2=exp(-D/8000.),a3=exp(-D/2300.),a4=exp(-D/700.),calm=mix(1.,.22,inl); vec2 w=(w1*.045*a1+w2*.060*a2+w3*.080*a3+w4*.070*a4)*calm; float v2=(.0030+.0035*(1.-a2)+.0055*(1.-a3)+.0050*(1.-a4)+.010*(1.-a1)+.006*n2.a*n1.a)*mix(1.,.35,inl);
    vec3 N=normalize(vec3(w.x,1.,w.y)); float cv=max(dot(N,-V),.03),F=.02+.98*pow(1.-cv,5.); F=min(F,mix(.92,.46,smoothstep(600.,14000.,D))); vec3 R=reflect(V,N); R.y=abs(R.y)+.03+v2*1.6; R=normalize(R);
    vec3 deep=vec3(.0040,.0150,.0230)*(.80+.45*n1.a),shal=vec3(.022,.075,.078),body=mix(shal,deep,smoothstep(0.,210.,sd+(n2.a-.5)*90.)); body=mix(body,bed,.30*smoothstep(60.,0.,sd)); body=mix(body,vec3(.018,.034,.034),inl); vec3 sunH=uSunE*uSun.y*shade,S=body*.3183*(sunH+uSkyE)*(1.-F)+skyAlt(R,60.)*F*mix(.74,1.,shade);
    vec3 h=normalize(uSun-V); float ch=max(dot(N,h),.02),tn=(1.-ch*ch)/(ch*ch),Fh=.02+.98*pow(1.-max(dot(h,-V),0.),5.); { vec3 gl=uSunE*shade*Fh*exp(-tn/v2)/(3.1416*v2*pow(ch,4.)*4.*max(cv,.10))*(.45+1.1*n3.a*n2.a*2.); float gm=max(gl.r,max(gl.g,gl.b)); S+=gl/(1.+gm/3.2); }
    float cap=smoothstep(.77,.95,n3.a*.55+n4.a*.35+n1.a*.25)*smoothstep(.62,.92,n2.b)*exp(-D/5200.)*.60*(1.-inl); S=mix(S,vec3(.75)*.3183*(sunH+uSkyE),cap*.5);
    /* 바닷가의 물거품。같은 거리를 따라 그은 등고선으로 보이지 않게、물결마다 해안을 따라 군데군데만 희고 폭도 다르다。너울은 동북동에서 오므로、등진 물가와 작은 바위의 뒤에는 서지 않는다。画素が粗くなるほど縁をぼかす */
    if(sd<92.&&inl<.9){ float fp=max(length(gx),length(gy)),soft=smoothstep(.6,4.5,fp); vec2 e=vec2(34./uOrg.z,0.),q=(p-uOrg.xy)/uOrg.z+.5,sg=vec2(texture2D(uMk,q+e.xy).g-texture2D(uMk,q-e.xy).g,texture2D(uMk,q+e.yx).g-texture2D(uMk,q-e.yx).g); float gn=length(sg),face=gn>.004?dot(sg/gn,vec2(.91,-.41)):-.2,wide=gn>.004?smoothstep(75.,150.,(texture2D(uMk,q+sg/gn*170./uOrg.z).g-.5)*uOrg.w):0.;      // wide: 170m 앞에도 물이 넓은가。강과 갯벌 어귀에는 물결이 서지 않는다
     
      vec4 m1=textureGrad(uNoise,p/21.+n3.rg*.5+vec2(t*.010,-t*.006),gx/21.,gy/21.),m2=textureGrad(uNoise,p.yx/7.3+n4.rg*.4-vec2(t*.013,t*.008),gx.yx/7.3,gy.yx/7.3); float lace=m1.b*.58+m2.a*.42,wb=sd+(n2.a-.5)*34.+(n3.a-.5)*13.+(n4.a-.5)*5.,ph=wb/23.+t*.050,cr=floor(ph),f=ph-cr; vec2 so=vec2(cr*.37,cr*.73);
      float a0=textureGrad(uNoise,p/290.+so,gx/290.,gy/290.).a,b0=textureGrad(uNoise,p.yx/83.+so.yx,gx.yx/83.,gy.yx/83.).b,seg=smoothstep(.46,.72,a0*.62+b0*.42+.12*face),lee=mix(.10,1.,smoothstep(-.45,.45,face))*wide,env=smoothstep(88.,26.,wb)*smoothstep(-4.,5.,sd);
      /* f: 물마루의 바로 앞이 0。마루에서 가장 희고、뒤로 거품을 끈다 */ float c=lee*(env*seg*(exp(-f*mix(7.5,2.6,b0))*1.10+.10*(1.-f))+smoothstep(15.+9.*b0,1.,sd)*(.34+.50*b0+.16*sin(t*.55+n2.a*19.)));
      float w=mix(.13,.50,soft),fo=smoothstep(.92-c-w*.5,.92-c+w,lace+.10)*mix(1.,.74,soft); S=mix(S,vec3(.74,.78,.80)*.3183*(sunH+uSkyE),clamp(fo,0.,.92)*exp(-D/9000.)*(1.-inl)); }
    /* 川の氷。岸からは、ぎざぎざの棚氷。真ん中には、縁のめくれた丸い氷が集まって、ゆっくり流れる。その間は黒い水 */
    if(uGnd.z>0.&&inl>.25&&sd>-2.){ vec4 g1=textureGrad(uNoise,p/390.+.21,gx/390.,gy/390.),g2=textureGrad(uNoise,p/83.+.63,gx/83.,gy/83.),g3=textureGrad(uNoise,p/14.,gx/14.,gy/14.); vec2 q=p+vec2(.10,.14)*t+(vec2(g2.a,textureGrad(uNoise,p.yx/71.+.2,gx.yx/71.,gy.yx/71.).a)-.45)*17.; float c1=textureGrad(uNoise,q/520.+.17,gx/520.,gy/520.).b,c2=textureGrad(uNoise,q.yx/210.+.4,gx.yx/210.,gy.yx/210.).b,fpx=max(length(gx),length(gy));
      float shelf=smoothstep(4.,-4.,sd-15.-(g1.a-.5)*74.-(g2.a-.5)*26.-(g3.a-.5)*5.),dens=clamp(.06+2.3*(g1.a-.42)+.55*smoothstep(80.,12.,sd),0.,.90),ew=.03+.05*smoothstep(1.,5.,fpx),f1=smoothstep(.70-.52*dens-ew,.70-.52*dens+ew,c1),f2=smoothstep(.78-.50*dens-ew,.78-.50*dens+ew,c2),flo=max(f1,f2*.92),rim=max(f1*(1.-smoothstep(0.,.16,c1-(.70-.52*dens))),f2*(1.-smoothstep(0.,.20,c2-(.78-.50*dens))));
      vec3 iceA=mix(vec3(.36,.43,.50),vec3(.66,.70,.76),smoothstep(.30,.62,g2.a*.6+g3.a*.4))*(.88+.25*g3.a),flA=vec3(.47,.53,.60)*(.62+.46*g3.a+.42*g2.a)+rim*vec3(.13,.125,.12); vec3 EI=.3183*(sunH+uSkyE); S*=mix(1.,.80,uGnd.z); S=mix(S,flA*EI,flo*(1.-shelf)*.94); S=mix(S,iceA*EI,shelf); }
    return S; }`;
const FS = o => `uniform sampler2D uNm,uMk,uLm,uAl,uDt,uNoise; uniform vec4 uOrg; uniform vec3 uGnd; uniform vec4 uWood; uniform float uTime,uVeil,uWoodR; uniform vec4 uPad,uPadK,uShd[4],uShe[4]; varying vec3 vW,vT,vH; ${SKY_GLSL} ${SEA_GLSL}
  vec4 cub(sampler2D t,vec2 u,float n){ vec2 p=u*n+.5,i=floor(p),f=p-i,q=1.-f,w0=q*q*q/6.,w1=(4.-6.*f*f+3.*f*f*f)/6.,w3=f*f*f/6.,g=w0+w1,h=1.-g,a=(i-1.5+w1/g)/n,b=(i+.5+w3/h)/n; return g.y*(g.x*textureLod(t,a,0.)+h.x*textureLod(t,vec2(b.x,a.y),0.))+h.y*(g.x*textureLod(t,vec2(a.x,b.y),0.)+h.x*textureLod(t,b,0.)); }
  float hash_(vec2 p){ return fract(52.98*fract(dot(p,vec2(.0671,.00584)))); }
  void main(){${o.near ? '' : ' if(max(abs(vW.x),abs(vW.z))+2.*max(fwidth(vW.x),fwidth(vW.z))<(vW.y<.8?' + (HALF - C / 2 - 4) + '.:' + (HALF - C / 2 - 150) + '.)) discard;      /* 近い絵のある所は、近い方だけを描く。同じ高さの面が2枚重なると、奥行きの取り合いで縞が出る。陸は、継ぎ目の隙間を隠す分だけ重ねておく。遠くでは画素の幅の分も重ねる(縁の画素で背景が透けて、破線に見える) */'}
    vec3 V=vW-cameraPosition; float D=length(V); V/=D; vec2 uv=(vW.xz-uOrg.xy)/uOrg.z+.5,ed=abs(uv-.5); float out_=smoothstep(.490,.4995,max(ed.x,ed.y)); vec3 mk=texture2D(uMk,uv).rgb; vec4 n1=texture2D(uNoise,vW.xz/1900.),n2=texture2D(uNoise,vW.xz/470.+.37),n3=texture2D(uNoise,vec2(vW.z,-vW.x)/61.+.13); mk.g=mix(mk.g,1.,out_*step(.45,mk.g)); float open_=smoothstep(.80,.98,mk.g)*${o.near ? 'smoothstep(.36,.486,max(ed.x,ed.y))' : 'smoothstep(.17,.088,max(ed.x,ed.y))'};      // open_: 2枚の絵の境に近い沖。どちらの絵で描いても同じ海になるようにする
   
    float px=uOrg.w,sd=(mk.g-.5)*px+(n3.a-.5)*px*.012*exp(-D/2200.),wat=smoothstep(-px*.0045,px*.0045,sd); vec3 lm=texture2D(uLm,uv).rgb,al=texture2D(uAl,uv).rgb; al=pow(al,vec3(2.2)); vec3 c=vec3(0.);
    if(wat<1.){
      float k1=exp(-D/7000.),k2=exp(-D/1900.),k3=exp(-D/430.),kn=smoothstep(2600.,1700.,D); vec4 nm=texture2D(uNm,uv); ${o.near ? `if(kn>0.){ nm=mix(nm,cub(uNm,uv,${N}.),kn); lm=mix(lm,cub(uLm,uv+(n3.ag-.5)*vec2(.0010,.0006),${N}.).rgb,kn); if(D<1500.) al=mix(al,pow(cub(uAl,uv+(n3.rg-.5)*.0004,2048.).rgb,vec3(2.2)),smoothstep(1500.,900.,D)); }` : ''}
      if(uGnd.z>0.) al=mix(al,vec3(.60,.635,.69)*(.74+.34*n3.a+.16*n2.a),uGnd.z*smoothstep(110.,25.,-sd)*(1.-smoothstep(.16,.50,mk.r)));      // 川べりと砂州にも雪が積もる
      vec3 N=vec3(nm.r,0.,nm.g); N.y=sqrt(max(.05,1.-dot(N.xz,N.xz))); vec3 w=abs(N); w=w*w*w; w/=w.x+w.y+w.z; float tr=mk.r,Y=dot(al,vec3(.3,.59,.11));
      vec3 dx=texture2D(uDt,vW.zy/310.).rgb,dz=texture2D(uDt,vW.xy/310.+.4).rgb,dy=texture2D(uDt,vW.xz/310.+.7).rgb,d=dx*w.x+dz*w.z+dy*w.y,B=(vec3(0.,dx.g-.5,dx.r-.5)*w.x+vec3(dz.r-.5,dz.g-.5,0.)*w.z+vec3(dy.r-.5,0.,dy.g-.5)*w.y)*k1*smoothstep(.01,.10,1.-N.y);
      if(k2>.04){ vec3 ex=texture2D(uDt,vW.zy/67.).rgb,ez=texture2D(uDt,vW.xy/67.+.4).rgb,ey=texture2D(uDt,vW.xz/67.+.7).rgb,e=ex*w.x+ez*w.z+ey*w.y; B+=(vec3(0.,ex.g-.5,ex.r-.5)*w.x+vec3(ez.r-.5,ez.g-.5,0.)*w.z+vec3(ey.r-.5,0.,ey.g-.5)*w.y)*k2*(.25+.65*smoothstep(.01,.12,1.-N.y)); d.b=mix(d.b,e.b,.45*k2); }
      /* 林。近くでは、衛星写真の1点(10m)の色を、木と、木の間の地面に分ける。平均の明るさは変えない */
      float gr=texture2D(uNoise,vW.xz/212.).b*.62+texture2D(uNoise,vW.zx/97.+.31).b*.38,cov=clamp(tr*1.12-.05,0.,.96),fq=max(length(dFdx(vW.xz)),length(dFdy(vW.xz))),wk=.36*smoothstep(.8,5.,fq),tk=smoothstep(1.02-cov*.92-wk,1.20-cov*.92+wk,gr+.26*(n2.a-.5)+.12*(n3.a-.5)),kt=smoothstep(.10,.55,exp(-D/5200.)); vec3 tree=mix(uGnd.x>.5?vec3(.040,.043,.036):vec3(.022,.040,.016),al*.55,.35),gap=clamp((al-tree*cov)/max(1.-cov,.16),al,uGnd.x>.5?mix(vec3(.80,.83,.88),max(al,vec3(.26,.28,.32)),smoothstep(.35,.92,cov)):al*1.5); vec3 A=mix(al,mix(gap,tree,tk),kt*smoothstep(.06,.30,tr)); ${o.near ? 'if(uWoodR>0.&&D<1700.){ vec2 wa=uWood.xy,wb=uWood.zw-wa; float wg=length(vW.xz-wa-wb*clamp(dot(vW.xz-wa,wb)/dot(wb,wb),0.,1.)),wk2=smoothstep(uWoodR,uWoodR-130.,wg)*smoothstep(1650.,1150.,D)*smoothstep(.05,.22,tr); vec4 nf=texture2D(uNoise,vW.xz/17.); A=mix(A,mix(gap,vec3(.46,.50,.56),.35)*(.50+.42*nf.a+.22*n3.a)*mix(1.,.72,cov),wk2); tr*=1.-wk2; }' : ''}
      /* 樹冠の起伏。日の側が明るく、反対の側が暗い。6m の木と、26m ほどの木立の2段。画素が粗くなるほど薄める */ if(kt>.02&&tr>.05){ vec2 sg=normalize(uSun.xz)*mix(.9,.45,smoothstep(.25,.75,uSun.y)); float r1=texture2D(uNoise,(vW.xz+sg*7.)/903.+.57).b-texture2D(uNoise,(vW.xz-sg*7.)/903.+.57).b,r2=texture2D(uNoise,(vW.xz+sg*2.2)/212.).b-texture2D(uNoise,(vW.xz-sg*2.2)/212.).b; A*=1.-clamp((r1*.95*smoothstep(16.,5.,fq)+r2*.60*smoothstep(4.5,1.2,fq))*smoothstep(.08,.45,tr)*kt*lm.r,-.55,.55); }
      A*=1.+(n1.a-.5)*.10+(n2.a-.5)*.14*k1+(n3.a-.5)*.16*k2+(d.b-.5)*.30*k1*smoothstep(.03,.2,1.-N.y); ${o.near ? 'if(k3>.04){ vec4 n4=texture2D(uNoise,vW.xz/9.3); A*=1.+(n4.a-.5)*.22*k3+(n4.b-.42)*.26*k3; B+=vec3(n4.r-.5,0.,n4.g-.5)*.22*k3; }' : ''}
      ${o.near ? `/* 滑走路。s 離陸する向き、d その右(m)。機体の影も、ここで落とす */ float shp=1.,glz=0.; if(uPadK.x>0.){ vec2 pq=vW.xz-uPad.xy; float ps=dot(pq,uPad.zw),pd=dot(pq,vec2(-uPad.w,uPad.z)),pa=abs(pd),K_=uPadK.x; if(abs(ps)<uPadK.y+60.&&pa<210.){
        vec4 m1=texture2D(uNoise,vW.xz/11.3),m2=texture2D(uNoise,vW.zx/2.9+.3),m3=texture2D(uNoise,vW.xz/.83+.6); float fp=max(length(dFdx(pq)),length(dFdy(pq))),end_=smoothstep(uPadK.y+30.,uPadK.y-10.,abs(ps)+(n3.a-.5)*30.),wd=uPadK.z,field=smoothstep(200.,120.,pa+(n3.a-.5)*40.)*end_; vec3 G=A; B*=mix(1.,.35,field);
        if(K_<1.5||K_<2.5){ float wet=n3.a*.6+m1.a*.4; G=mix(vec3(.058,.070,.026),vec3(.150,.132,.058),smoothstep(.36,.66,wet+(n2.a-.5)*.5))*(.62+.52*m2.a+.30*m3.a); }
        else if(K_<3.5) G=vec3(.66,.70,.765)*(.80+.16*m1.a+.14*m2.a+.10*m3.a); else G=mix(vec3(.086,.082,.036),vec3(.205,.165,.078),smoothstep(.34,.64,n3.a*.6+m1.a*.4))*(.66+.48*m2.a+.26*m3.a);
        /* 흙길。이륙하는 자국 */ float rut=exp(-pow((pa-1.7)/.55,2.))*.9+exp(-pow((pa-5.4)/.8,2.))*.55,bare=smoothstep(.10,.55,1.05-pa/wd+(m1.a-.5)*.75+(n3.a-.5)*.6+(m2.a-.5)*.25); vec3 dirt=vec3(.215,.158,.100)*(.74+.30*m1.a+.24*m2.a+.18*m3.a);
        if(K_<1.5) G=mix(G,dirt*(1.-.24*rut),bare*.94);
        else { float in_=smoothstep(wd+.25+fp,wd-.25-fp,pa),sh_=smoothstep(wd+16.,wd+3.,pa+(m1.a-.5)*14.+(n3.a-.5)*8.);
          if(K_<3.5){ /* 철판。가로로 놓인 폭 38cm 의 판에, 구멍이 줄지어 있다 */ float r_=ps/.381,q_=pd/3.05+.5*mod(floor(r_),2.),lr=fwidth(r_),lq=fwidth(q_),jl=smoothstep(.07+lr,.0,.5-abs(fract(r_)-.5))*smoothstep(1.1,.25,lr),jq=smoothstep(.010+lq,.0,.5-abs(fract(q_)-.5))*smoothstep(.5,.1,lq); vec2 hc=vec2(fract(r_*3.)-.5,fract(pd/.127+.5*mod(floor(r_*3.),2.))-.5); float hf=max(fwidth(r_*3.),fwidth(pd/.127)),ho=smoothstep(.36,.24,length(hc))*smoothstep(1.,.3,hf); vec3 st_=mix(vec3(.088,.080,.070),vec3(.150,.098,.060),smoothstep(.42,.72,m1.a*.6+n3.a*.5))*(.78+.34*m2.a+.16*hash_(floor(vec2(r_,q_)))); st_=mix(st_,dirt*.92,smoothstep(.46,.74,n3.a*.55+m1.a*.35+m2.a*.2)*.62); st_*=1.-.5*jl-.45*jq; st_=mix(st_,dirt*.45,ho*.8); glz=in_*(1.-ho)*(.5+.5*m2.a);
            if(K_>2.5){ float tr_=exp(-pow((pa-2.1)/.75,2.))+exp(-pow((pa-7.2)/1.1,2.))*.7+.5*smoothstep(.55,.75,n3.a*.5+m1.a*.5); vec3 pk=vec3(.52,.555,.61)*(.80+.18*m1.a+.18*m2.a); st_=mix(pk,st_*1.1,clamp(tr_*(.45+1.1*(m2.a-.3)),0.,.86)); glz*=.35; G=mix(G,vec3(.60,.635,.69)*(.74+.30*m2.a+.16*m1.a),sh_*(1.-in_)*.8); G=mix(G,vec3(.80,.835,.885)*(.86+.18*m2.a),smoothstep(3.4,.4,abs(pa-wd-2.6+(m1.a-.5)*2.4))); G=mix(G,st_,in_); }
            else { G=mix(G,dirt,sh_*.92); G=mix(G,st_,in_); } }
          else { /* 콘크리트。6m 마다의 이음매, 한가운데의 흰 선, 바퀴 자국 */ vec2 jt=vec2(ps/6.1,pd/6.1),jw=fwidth(jt),je=.5-abs(fract(jt)-.5),jl2=smoothstep(jw+.012,vec2(0.),je)*smoothstep(vec2(.5),vec2(.1),jw); vec3 cc=vec3(.262,.250,.226)*(.84+.14*m1.a+.12*m2.a+.08*m3.a+.07*hash_(floor(jt))); cc*=1.-.42*max(jl2.x,jl2.y); cc=mix(cc,vec3(.055,.054,.052),clamp((exp(-pow((pa-3.0)/1.5,2.))*.75+exp(-pow(pa/9.,2.))*.25)*(.35+.9*n3.a*m1.a),0.,.62)); float ln=smoothstep(.42+fp*.7,.30-fp*.2,pa)*step(fract(ps/50.),.6),eg=smoothstep(.40+fp*.7,.26,abs(pa-wd+1.2)); cc=mix(cc,vec3(.62,.61,.57),max(ln,eg)*(.55+.4*m2.a)); G=mix(G,mix(dirt,G,.45),sh_*.8); G=mix(G,cc,in_); glz=in_*.25; } }
        A=mix(A,G,field); for(int i=0;i<4;i++) if(uShe[i].w>0.){ vec2 e=vW.xz-uShd[i].xy; float la=dot(e,uShd[i].zw),lb=dot(e,vec2(-uShd[i].w,uShd[i].z)),so=uShe[i].z,wg=max(abs(la-uShe[i].x*.03)/(uShe[i].x*.105*(1.-.45*min(1.,abs(lb)/uShe[i].y))),abs(lb)/uShe[i].y),fu=length(vec2((la+uShe[i].x*.05)/(uShe[i].x*.5),lb/(uShe[i].x*.062))),tl=max(abs(la+uShe[i].x*.44)/(uShe[i].x*.055),abs(lb)/(uShe[i].y*.36)),q=min(min(wg,fu),tl); shp*=1.-uShe[i].w*smoothstep(1.+so,1.-so*.6,q); } } }
` : 'float shp=1.,glz=0.;'}
      float sn=uGnd.x*smoothstep(.22,.55,dot(A,vec3(.3,.59,.11))); N=normalize(N+B*mix(.55,1.3,1.-sn)); float nl=dot(N,uSun),sun=lm.r*shp*mix(max(nl,0.),max((nl+.16)/1.16,0.),sn*.5); vec3 E=uSunE*sun,K=uSkyE*lm.g*(.60+.40*N.y),R=uSunE*vec3(1.,.90,.74)*lm.b*lm.b*uGnd.y; c=A*.3183*(E+K+R); if(glz>0.){ vec3 rf=reflect(V,normalize(vec3(B.x*.35,1.,B.z*.35))); c+=glz*(uSunE*shp*lm.r*.035*pow(max(dot(rf,uSun),0.),26.)+uSkyE*.018*pow(1.-max(-V.y,0.),6.)); }
      if(sn>0.) c+=uSunE*lm.r*sn*(.026*pow(max(dot(V,uSun),0.),5.)*(1.-abs(dot(N,V)))+.10*smoothstep(.70,.96,n3.a)*k3*pow(max(dot(reflect(V,N),uSun),0.),8.));
      c=mix(c,c*vec3(.62,.66,.72),smoothstep(-px*.03,0.,sd)*(1.-wat)*(1.-uGnd.x*.4)); }
    if(wat>0.) c=mix(c,waters(vW.xz,V,D,max(sd,0.),mk.b*(1.-open_),mix(1.,lm.r,.8*(1.-out_)*(1.-open_)),al),wat);
    vec4 x=wxTo(vW); vec3 z=(c*vT+vH)*x.a+x.rgb;
    /* 高い空から見下ろす時は、低い所に溜まった霞の層を1枚重ねる。澄んだ空気の青だけでは、影が紺に、山肌が紫に寄る */ if(uVeil>0.){ float q=uVeil*smoothstep(2600.,7600.,cameraPosition.y)*(1.-exp(-.135*max(0.,1.-vW.y/2600.)/max(.10,-V.y))); z=mix(z,uSunE*vec3(.043,.053,.060)*uSun.y*2.1+uSkyE*vec3(.130,.165,.165),q); } gl_FragColor=vec4(mix(z,hazeColor(V),${o.near ? '0.' : 'smoothstep(.470,.4990,max(ed.x,ed.y))*step(mk.g,.5)'}),1.);
  }`;

/* 帯の中へ、木を1本ずつ立てる。濃さは衛星写真の林の絵から */
function wood(K, group, shared) {
  const [ax, az, bx, bz, R] = K.Q.wood, H = K.H, cv = document.createElement('canvas'); cv.width = cv.height = N; const q2 = cv.getContext('2d', { willReadFrequently: true }); q2.drawImage(K.t.m.image, 0, 0, N, N); const D = q2.getImageData(0, 0, N, N).data, L = Math.hypot(bx - ax, bz - az), fx = (bx - ax) / L, fz = (bz - az) / L, rnd = seeded(1952), B = [];
  for (let s = 0, step = 9; s < L; s += step) { step = (Math.abs(s - 5600) < 1300 ? 6.2 : 8.4) * (few ? 1.5 : 1); for (let d = -R; d < R; d += step) {
    const u = d + (rnd() - .5) * step * 1.8, v = s + (rnd() - .5) * step * 1.8, x = ax + fx * v - fz * u, z = az + fz * v + fx * u, j = Math.round(x / C + N / 2 - .5), k = Math.round(z / C + N / 2 - .5); if (j < 2 || k < 2 || j > N - 3 || k > N - 3) continue; const o = (k * N + j) * 4, t = D[o] / 255; if (D[o + 1] > 118 || CLEAR.some(c => Math.hypot(x - c[0], z - c[1]) < c[2]) || rnd() > (t > .10 ? .10 + t * .95 : .002)) continue;
    const sl = Math.hypot(H[k * N + j + 1] - H[k * N + j - 1], H[(k + 1) * N + j] - H[(k - 1) * N + j]) / (2 * C); if (sl > 1.5) continue; const c = (s / 600 | 0) * 3 + Math.min(2, (d + R) / (2 * R) * 3 | 0); (B[c] || (B[c] = [])).push(x, PEAKS.mix4(H, N, x / C + N / 2 - .5, z / C + N / 2 - .5) - .3, z, ...PEAKS.treeOf(x, z, t, rnd)); } }
  /* 橋を撮るカメラの、すぐ前には立てない */
  PEAKS.plant(B, PEAKS.treeMat(shared, K.t.l, [0, 0, HALF * 2], few), group);
}

/* ---------- 組み立て ---------- */
const nums = { h: null };
async function load(id) {
  if (S.kit[id]) return S.kit[id]; const Q = WHERE[id], w = n => `${n}.webp`; const [h, f, a, b, m, n, l, k] = await Promise.all([PEAKS.tall(Q.land + '_h.png'), PEAKS.tall(Q.land + '_f.png'), PEAKS.sheet(w(Q.sea + '_a')), PEAKS.sheet(w(Q.sea + '_b')), PEAKS.sheet(w(Q.sea + '_m')), PEAKS.sheet(w(Q.sea + '_n')), PEAKS.sheet(w(Q.lit + '_l')), PEAKS.sheet(w(Q.lit + '_k'))]);
  const H = new Float32Array(N * N), F = new Float32Array(N * N); for (let i = 0; i < N * N; i++) { H[i] = h[i] * Q.unit; F[i] = f[i] * Q.unit; } if (STRIP_[id]) level(H, STRIP_[id]); return S.kit[id] = { id, Q, H, F, t: { a, b, m, n, l, k } };
}
function build(K) {
  const { Q, H, F, t } = K, group = new THREE.Group(); group.userData.land = 1; const base = world_(), shared = { ...airU, uEye: { value: new THREE.Vector3() }, uNoise: { value: base.noise }, uDt: { value: PEAKS.dt }, uGnd: { value: new THREE.Vector3(Q.snow, Q.bounce ?? .62, Q.ice || 0) }, uWood: { value: new THREE.Vector4(...(Q.wood || [0, 0, 1, 1])) }, uWoodR: { value: Q.wood ? Q.wood[4] : 0 }, uPad: { value: new THREE.Vector4() }, uPadK: { value: new THREE.Vector4() }, uShd: { value: [0, 1, 2, 3].map(() => new THREE.Vector4()) }, uShe: { value: [0, 1, 2, 3].map(() => new THREE.Vector4(0, 0, 0, 0)) } }, pad = STRIP_[K.id], lane = pad && lane_(pad), onPad = pad ? (x, y) => { const [s, d] = lane((x + .5) * C - HALF, (y + .5) * C - HALF); return Math.abs(s) < LONG + 100 && Math.abs(d) < 150; } : () => false, fine = Q.fine ? (x, y) => Math.hypot((x + .5) * C - HALF - Q.fine[0], (y + .5) * C - HALF - Q.fine[1]) < Q.fine[2] : () => false, few_ = few ? 1.8 : 1;
  const stuff = (nm, mk, lm, al, size, sdf, near) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS({ near }), uniforms: { ...shared, uNm: { value: nm }, uMk: { value: mk }, uLm: { value: lm }, uAl: { value: al }, uOrg: { value: new THREE.Vector4(0, 0, size, sdf) } } });
  const ma = stuff(PEAKS.slopes(H, C), t.m, t.l, t.a, HALF * 2, 500, 1), mb = stuff(PEAKS.slopes(F, FC), t.n, t.k, t.b, FHALF * 2, 3000, 0), in_ = HALF / FC - 1.5, c = N / 2 - .5, inside = (x, y) => Math.abs(x - c) < in_ && Math.abs(y - c) < in_;
  const a = PEAKS.net((j, i) => H[i * N + j], (x, y) => onPad(x, y) ? .06 : fine(x, y) ? .22 : few_ * clamp(2.2 + Math.hypot(x - c, y - c) * C / 2600, 2.2, 7), null, () => 64), b = PEAKS.net((j, i) => F[i * N + j], (x, y) => few_ * clamp(12 + (Math.hypot(x - c, y - c) * FC - 9000) * .0016, 12, 70), (ax, ay, bx, by, cx, cy) => !(inside(ax, ay) && inside(bx, by) && inside(cx, cy)), (x, y) => clamp(10 + (Math.max(Math.abs(x - c), Math.abs(y - c)) * FC - 12000) / 700, 10, 128));
  const tris = [PEAKS.meshes(a, C, HALF, ma, group, null, 0, 0), PEAKS.meshes(b, FC, FHALF, mb, group, null, 0, 0)];
  { const n = 96, m = 10, P = [], I = []; for (let i = 0; i <= n; i++) { const w = i / n * 2 * PI, s = Math.max(Math.abs(Math.cos(w)), Math.abs(Math.sin(w))), r0 = FHALF * .985 / s; for (let j = 0; j <= m; j++) { const r = r0 + (128000 - r0) * (j / m) ** 1.3; P.push(Math.cos(w) * r, 0, Math.sin(w) * r); } if (i < n) for (let j = 0; j < m; j++) { const k = i * (m + 1) + j, l = k + m + 1; I.push(k, k + 1, l, l, k + 1, l + 1); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setIndex(I); const o = new THREE.Mesh(g, mb); o.material = mb; o.frustumCulled = false; o.renderOrder = 1; mb.side = THREE.DoubleSide; group.add(o); }      // 絵の外の海
  if (pad) { const a = pad[2] * PI / 180; shared.uPad.value.set(pad[0], pad[1], Math.sin(a), -Math.cos(a)); shared.uPadK.value.set(pad[3], LONG, pad[4], 0); }
  if (Q.wood) wood(K, group, shared);
  group.add(base.dome.clone ? new THREE.Mesh(base.dome.geometry, base.dome.material) : base.dome); { const d = group.children[group.children.length - 1]; d.frustumCulled = false; d.renderOrder = base.dome.renderOrder; }
  const no = () => {}; K.ground = (x, z) => { const u = x / C + N / 2 - .5, v = z / C + N / 2 - .5; return Math.max(0, u > 0 && v > 0 && u < N - 1 && v < N - 1 ? PEAKS.mix4(H, N, u, v) : PEAKS.mix4(F, N, x / FC + N / 2 - .5, z / FC + N / 2 - .5)); };
  return { group, uni: airU, clouds, dome: base.dome, noise: base.noise, shared, tris, trees: 0, low: { ready: no, look: () => 0, prep: no, u: { uLow: { value: 0 } } }, wash: { ready: no, update: no }, settle: no, town: null, coast: null, parts: { ma, mb }, update(cam, dt) { WX.step(dt); airU.uTime.value += dt; airU.uSeaK.value.z += dt; shared.uEye.value.copy(cam.position); airU.uDusk.value += ((Q.dusk ?? .9) - airU.uDusk.value) * (dt > 0 ? 1 - Math.exp(-dt * 2.5) : 1); } };
}
let home = null; const world_ = () => home || (home = world);
/* 入れ替える */
async function on(id) { await load(id); return show(id); }
/* もう読んである土地へ、すぐ入れ替える */
function show(id) {
  const K = S.kit[id], Q = K.Q; world_(); if (!S.was) S.was = { ground: groundAt, hour: prefs.hour, sea: airU.uSeaK.value.clone(), gap: airU.uGap.value.clone(), gapR: airU.uGapR.value.clone(), amp: airU.uSeaA?.value }; if (S.now && S.now !== K) scene.remove(S.now.world.group); if (!K.world) K.world = build(K); scene.remove(home.group); scene.add(K.world.group); world = K.world; S.now = K; S.on = id; groundAt = K.ground; light_(Q); return K;
}
function light_(Q) { const h = 'r_' + Q.lit; HOURS[h] = [...Q.sun, '']; EXPO[h] = Q.exp; airU.uVeil.value = Q.veil || 0; prefs.hour = h; aimSun(h); tuneAir(); const c = Q.cloud; if (c) { airU.uSeaK.value.set(c.base, c.amp, 0, c.thick); airU.uGap.value.set(...c.gap.slice(0, 4)); airU.uGapR.value.set(c.gap[4], c.deep, 0, 0); airU.uSeaW.value.set(...(c.wide || [0, 1100, 0, 0])); } else airU.uSeaK.value.x = -9000; WX.set(Q.wx || 'clear'); post.hue?.(Q.hue); post.cut(); }
function off() { if (!S.was) return; scene.remove(S.now.world.group); scene.add(home.group); world = home; groundAt = S.was.ground; airU.uSeaK.value.copy(S.was.sea); airU.uGap.value.copy(S.was.gap); airU.uGapR.value.copy(S.was.gapR); airU.uSeaW.value.set(0, 1100, 0, 0); airU.uVeil.value = 0; prefs.hour = S.was.hour; aimSun(prefs.hour); tuneAir(); WX.set('clear'); post.hue?.(); S.was = null; S.on = ''; S.now = null; post.cut(); }
/* 使い終えた土地を、GPU と控えから下ろす。電話の記憶は少ない */
function trim(keep = []) { for (const id in S.kit) { if (keep.includes(id) || S.now === S.kit[id]) continue; const K = S.kit[id]; delete S.kit[id]; for (const k in K.t) K.t[k]?.dispose?.(); if (K.world) { for (const m of [K.world.parts.ma, K.world.parts.mb]) { m.uniforms.uNm.value?.dispose?.(); m.dispose(); } K.world.group.traverse(o => { if (o.geometry && o.geometry !== K.world.dome.geometry) o.geometry.dispose(); }); } } }
const files = id => { const Q = WHERE[id]; return S.kit[id] ? [] : [`war/${Q.land}_h.png`, `war/${Q.land}_f.png`, ...['a', 'b', 'm', 'n'].map(k => `war/${Q.sea}_${k}.webp`), `war/${Q.lit}_l.webp`, `war/${Q.lit}_k.webp`]; };
return { S, WHERE, STRIP: STRIP_, LONG, load, on, show, off, trim, files, ground: (x, z) => S.now?.ground(x, z) ?? 0 };
})();
