'use strict';
/* ==================================================================
   塗装。機体の座標から描いた柄を、その型の貼り絵の並びのまま1枚の絵に焼き付けて、外板の絵だけを差し替える
   焼くのは塗装を替えた時の1度だけ。飛んでいる間の描画の手順は元の外板とまったく同じなので、傷・破片・操縦席からの眺めもそのまま付いてくる
   国籍の標識や機番は planes/<id>_d.webp(tools/paint_marks.py)から写す。板の継ぎ目は高さの絵、汚れは陰の絵から取る
   柄は型の輪郭(FORM)に合わせる。線は前縁に平行、帯は翼端から何割、というように書いてあるので、どの型にも同じ柄が合う
   ================================================================== */

/* ---------- 型の輪郭 ----------
   w 主翼・f 垂直尾翼・t 水平尾翼 = [前縁, 傾き, 後縁, 傾き](前後の位置 = 前縁 + 傾き × 外への距離)  b 胴の半幅(翼の付け根)  t0 水平尾翼の付け根(その内側が棚になっている型だけ)
   band 胴の帯の中心の前後の位置(標識や尾翼と重なる型だけ)  skip 彫り跡を使わない所  pod 離れた部品どうしが使い回している所(柄をつけず、単色の部品として塗る)
   hot これより後ろは塗らない(焼けた金属)  raw 後ろの方の、塗っていない金属の所は残す  chip 単色の見本が並ぶ所  spot そのうち外板として塗る見本 */
const FORM = {
  p51: { band: -.88, w: [1.79, -.040, -.70, .171], f: [-2.74, -.788, -4.93, .084], t: [-3.25, -.345, -4.54, .007], b: .50, chip: [0, .770, .66, .816], spot: [[.032, .782], [.118, .782], [.183, .782], [.204, .782]] },
  f86: { band: -1.72, skip: [.745, .795, 1, .868], w: [3.14, -.787, -.15, -.500], f: [-2.66, -.857, -4.99, -.292], t: [-3.79, -.754, -4.94, -.438], b: .72, hot: -5.02, chip: [0, .770, .66, .816], spot: [[.634, .782], [.032, .782]] },
  f4e: { w: [3.90, -1.144, -2.94, -.238], f: [-1.74, -1.970, -8.66, .002], t: [-5.60, -.989, -8.38, -.128], b: 1.25, raw: 1, spot: [[.172, .971], [.516, .971]] },
  f5e: { w: [.375, -.626, -3.033, .013], f: [-2.76, -1.102, -6.04, -.019], t: [-4.256, -.758, -6.63, .058], b: .75, hot: -5.95, spot: [[.141, .971], [.484, .971], [.516, .971], [.547, .971]] },
  f16c: { band: -2.95, t0: 1.05, w: [2.60, -.839, -2.38, 0], f: [-1.567, -1.122, -4.865, -.489], t: [-2.67, -.894, -6.03, 0], b: 1.05, hot: -4.50, spot: [[.141, .971], [.484, .971], [.516, .971], [.547, .971]] },
  f15k: { w: [4.03, -1.006, -3.22, -.140], f: [-3.63, -.662, -6.72, -.039], t: [-2.90, -.956, -7.19, -.227], b: 1.75, raw: 1, spot: [[.484, .971], [.672, .971], [.422, .971]] },
  fa50: { band: -2.78, w: [2.12, -.691, -2.02, -.002], f: [-1.43, -1.006, -4.90, -.200], t: [-2.44, -.979, -5.59, .069], b: .95, raw: 1, spot: [[.484, .971], [.422, .971], [.516, .971], [.547, .971]] },
  kf21: { w: [3.12, -.808, -3.68, .163], f: [-1.89, -.350, -5.06, .384], t: [-2.55, -.814, -6.69, -.085], b: 1.65, raw: 1, spot: [[.484, .971], [.422, .971]] },
  yak9p: { w: [.60, -.049, -1.81, .219], f: [-3.74, -.555, -5.62, .272], t: [-3.98, -.175, -5.14, .151], b: .46, spot: [[.482, .967], [.461, .967], [.439, .967]] },
  mig15: { w: [2.20, -.752, -.53, -.476], f: [-.383, -1.573, -2.965, -.984], t: [-3.72, -.839, -4.64, -.594], b: .72, hot: -3.10, spot: [[.141, .971], [.297, .971]] },
  mig17: { w: [1.05, -.803, -2.07, -.525], f: [-.81, -1.609, -4.95, -.446], t: [-3.63, -.904, -4.98, -.530], b: .70, hot: -3.60, spot: [[.141, .971]] },
  mig19s: { band: -2.60, w: [3.15, -1.537, -1.24, -.910], f: [-.91, -1.517, -5.23, -.581], t: [-2.96, -1.315, -5.08, -.790], b: .88, hot: -5.75, spot: [[.141, .971]] },
  mig21: { w: [2.45, -1.503, -3.49, .012], f: [-.50, -1.704, -5.74, -.429], t: [-3.63, -1.443, -5.49, -.719], b: .66, hot: -5.35, chip: [0, .944, .26, .972], spot: [[.139, .957], [.246, .957], [.031, .957], [.053, .957]] },
  mig23: { band: -1.82, pod: [0, .858, .1255, .957], w: [2.64, -.999, -.66, -.707], f: [-.35, -1.980, -6.06, -.200], t: [-3.01, -1.268, -6.87, -.031], b: 1.00, raw: 1, hot: -6.05, spot: [[.484, .971], [.453, .971], [.141, .971]] },
  su25: { pod: [.645, .8495, 1, .912], w: [2.15, -.449, -1.97, .013], f: [-2.38, -.767, -5.97, .131], t: [-4.57, -.311, -6.33, .107], b: 1.30, raw: 1, spot: [[.484, .971], [.453, .971], [.109, .971]] },
  il10: { w: [1.35, -.190, -1.90, .100], f: [-4.58, -.920, -7.38, .240], t: [-5.13, -.248, -6.81, .062], b: .62, spot: [[.141, .971], [.484, .971], [.422, .971]] },
  f5a: { w: [.28, -.626, -3.00, .013], f: [-2.90, -1.024, -5.96, -.030], t: [-4.34, -.721, -6.49, .012], b: .62, hot: -5.90, spot: [[.141, .971], [.484, .971]] },
  f4d: { w: [3.90, -1.144, -2.94, -.238], f: [-1.74, -1.970, -8.66, .002], t: [-5.60, -.989, -8.38, -.128], b: 1.25, raw: 1, spot: [[.172, .971], [.516, .971], [.547, .971]] },
  a37: { w: [.58, 0, -1.335, .107], f: [-3.16, -.725, -5.00, .023], t: [-3.86, -.167, -4.93, .046], b: 1.15, spot: [[.141, .971], [.484, .971], [.516, .971], [.547, .971]] },
  su7: { w: [4.90, -1.920, -1.70, -.800], f: [-.80, -1.518, -5.99, -.275], t: [-2.94, -1.506, -5.70, -.711], b: .77, hot: -5.95, spot: [[.141, .971], [.484, .971]] },
  a5: { w: [3.70, -1.405, -.65, -.794], f: [-.90, -1.475, -5.45, -.465], t: [-2.97, -1.368, -5.13, -.827], b: .95, raw: 1, hot: -5.55, spot: [[.141, .971], [.484, .971], [.422, .971]] },
  f35a: { w: [2.71, -.687, -3.83, .247], f: [-2.47, -.861, -5.16, -.322], t: [-2.67, -.681, -6.93, .245], b: 1.80, raw: 1, spot: [[.141, .971], [.484, .971], [.516, .971]] },
  mig29: { w: [3.00, -.909, -2.37, -.176], f: [-2.028, -1.10, -5.389, -.034], t: [-1.539, -1.156, -5.066, -.48], b: 1.66, hot: -3.35, spot: [[.141, .971], [.484, .971], [.516, .971], [.547, .971]] }
};

/* ---------- 塗装 ----------
   柄(coat)で使える物  P 位置(x 前 y 上 z 右) N 向き A 中心からの距離  part 0 胴 1 主翼 2 垂直尾翼 3 水平尾翼
   E 前縁・後縁・端・付け根からの距離(m)  U 弦の割合と付け根からの割合  T 背中の真ん中から外板に沿った距離(右が+)  Z 同じだが、胴の上半分は真上から見たまま  near 標識の近くで 1  plain あちこちに散った単色の部品で 1  chip 単色の部品なら、まとまった物でも 1
   出す物  K 色 R 粗さ M 金属 */
const LIVERY = [
  { id: 'stock', name: $t('paint_1'), say: $t('paint_2') },
  { id: 'six', name: 'CHECK SIX', say: $t('paint_3'),
    coat: `float k=clamp(-uW.y,.60,1.5),q=part==2?P.x-uF.y*(P.y-uY.x):P.x+k*A,q1=uW.x,q2=uW.z+uW.w*uB.z+k*uB.z,d=max(q1-q2,1.5),c=d*.105,a=q1-d*.30,b=a-c*3.; float t=part==2?P.y:abs(T);
      vec3 W=vec3(.80,.81,.82),B=vec3(.006,.030,.150),D=vec3(.72,.016,.040),Y=vec3(.95,.56,.045); K=W; R=.26;
      K=mix(K,D,on(b-q)); float e=on(a-q)*on(q-b); K=mix(K,mix(B,W,max(on(chk((a-q)/c,t/c)*c),near)),e); K=mix(K,Y,on(q-a)*on(a+c*.34-q)); K=mix(K,W,on(b-q)*on(q-b+c*.34));
      if(part>0){ float w=part==2?uY.y-uY.x:part==1?uS.x:uS.z,g=E.z-w*(part==1?.13:.20); K=mix(K,W,on(-g+w*.022)); K=mix(K,B,on(-g)); } else K=mix(K,B,on(P.x-uB.y+uB.w*.085)); K=mix(K,B,plain);` },
  { id: 'tiger', name: $t('paint_4'), say: $t('paint_5'),
    coat: `vec3 O=vec3(.84,.235,.012),C=vec3(.80,.66,.44),B=vec3(.012,.010,.010); float v=clamp((bodyTop(P.x)-P.y)/max(bodyTop(P.x)-bodyLow(P.x),.4),0.,3.),s;
      float dn=part==0?smoothstep(.62,.86,v+.05*sin(P.x*2.3)):part==2?0.:smoothstep(.1,-.1,N.y); K=mix(O,C,dn); K=mix(K,vec3(.92,.38,.03),(1.-dn)*smoothstep(.0,.6,v)*.55); R=.34;
      if(part==0){ float u=P.x+.55*v; s=max(claw(u,v,.62,.30,.80,1.),claw(u+.31,abs(1.-v),.62,.20,.36,7.)); }
      else if(part==2) s=max(claw(P.y+.25*E.x,U.x,.40,.31,.62,3.),claw(P.y+.2,1.-U.x,.40,.27,.46,9.));
      else s=max(claw(A+.22*E.x,U.x,.56,.30,.66,part==1?5.:15.),claw(A+.28,1.-U.x,.56,.27,.48,part==1?11.:21.));
      K=mix(K,B,on(s-near*.4)*(1.-chip));` },
  { id: 'mirror', name: $t('paint_6'), say: $t('paint_7'), coat: `K=vec3(.93,.935,.94); M=.80; R=.09;` },
  { id: 'band', name: $t('paint_8'), say: $t('paint_9'),
    coat: `K=vec3(.80,.805,.81); M=.60; R=.27; vec3 Y=vec3(.93,.52,.012),B=vec3(.012); float g=part==1?abs(U.y-.70)*uS.x-uS.x*.075:part==2?abs(U.y-.62)*(uY.y-uY.x)-(uY.y-uY.x)*.13:part==0&&A<uB.z*1.15+.2?abs(P.x-uV.y)-uB.w*.030:1.; g+=plain*9.; float e=uB.w*.0075,f=on(e-g); K=mix(K,B,f); K=mix(K,Y,on(-g)); M*=1.-f; R=mix(R,.32,f);` },
  { id: 'ice', name: $t('paint_10'), say: $t('paint_11'), 
    lib: `float hh(vec2 p){ return h3(vec3(p,.37)); } vec2 knot(vec2 i){ return i+.5+(vec2(hh(i),hh(i+37.))-.5)*.90; } float side(vec2 p,vec2 a,vec2 b){ return (b.x-a.x)*(p.y-a.y)-(b.y-a.y)*(p.x-a.x); } bool in3(vec2 p,vec2 a,vec2 b,vec2 c){ float u=side(p,a,b),v=side(p,b,c),w=side(p,c,a); return u>=0.&&v>=0.&&w>=0.||u<=0.&&v<=0.&&w<=0.; }
      float split(vec2 p){ vec2 c=floor(p); for(int y=-1;y<2;y++) for(int x=-1;x<2;x++){ vec2 i=c+vec2(x,y),a=knot(i),b=knot(i+vec2(1,0)),d=knot(i+vec2(0,1)),e=knot(i+1.); if(hh(i+9.)>.5){ if(in3(p,a,b,e)) return hh(i+.21); if(in3(p,a,e,d)) return hh(i+.63); } else { if(in3(p,a,b,d)) return hh(i+.21); if(in3(p,b,e,d)) return hh(i+.63); } } return .1; }`,
    coat: `R=.42; vec2 q=vec2(P.x,part==2?sign(P.z)*(P.y+3.):Z)/(uB.w*.112); q=mat2(.82,.57,-.57,.82)*q*vec2(1.,.70)+vec2(5.5,52.1); float h=split(q); K=h<.40?vec3(.74,.785,.82):h<.66?vec3(.34,.455,.56):h<.86?vec3(.105,.180,.265):vec3(.018,.030,.050);` },
  { id: 'deep', name: $t('paint_12'), say: $t('paint_13'), coat: `R=.50; float c=uB.w/58.; vec3 g=floor(P/c)+.5,h=floor(P/(c*2.))+.5; float n=fb(h*c*2.*vec3(.34,.5,.42)+3.1)*.72+fb(g*c*vec3(.95,1.2,1.1)+17.)*.28; K=n<.44?vec3(.006,.022,.070):n<.505?vec3(.012,.075,.170):n<.565?vec3(.070,.190,.270):vec3(.290,.440,.500);` },
  { id: 'night', name: $t('paint_14'), say: $t('paint_15'),
    coat: `K=vec3(.0062,.0066,.0075); R=.13; vec3 G=vec3(1.,.62,.20); float w=.028+uB.w*.0006,o=.11,s=-1.; if(part>0) s=w*.5-abs(min(min(E.x-o,E.y-o*1.3),E.z-o))-step(part==2?abs(N.z):abs(N.y),.80); else s=max(w*.5,min(px*1.5,.036))-abs(P.y-uM.x*P.x-uM.y)/max(sqrt(1.-N.y*N.y),.02)-step(.88,abs(N.y)); float h=(1.-plain)*(1.-near),f=on(s)*h; K=mix(K,G,f); M=on(s+px*1.5)*h; R=mix(R,.26,M); M*=.45;` },
  { id: 'gold', name: $t('paint_16'), say: $t('paint_17'), coat: `K=vec3(1.,.60,.150); M=.70; R=.17;` }
];
const paintNo = id => Math.max(0, LIVERY.findIndex(q => q.id === id));

/* ---------- 焼き付ける手順 ---------- */
const COAT_VS = `attribute vec4 aAt; varying vec3 vP,vN; varying vec2 vT; varying float vF; void main(){ vP=position; vN=normal; vT=uv; vF=0.;
#ifdef SPOT
  vP=aAt.xyz; vN=vec3(0.,sign(aAt.w),.2); vF=abs(aAt.w); vT=position.xy; gl_Position=vec4(position.xy*2.-1.,0.,1.);
#else
  gl_Position=vec4(uv*2.-1.,0.,1.);
#endif
}`;
/* uW uF uT 翼と尾翼の線  uHot 焼けた金属の始まりと、噴射口の高さ・左右・半径  uY 垂直尾翼の付け根・先、(空き)、水平尾翼の上反りの傾き  uFin 2枚の垂直尾翼の左右の位置(y = 0 での値、開き)  uS 翼幅の半分、翼の高さ、水平尾翼の半分と、中心での高さ  uB 胴の後端・前端・半幅・長さ  uV 目の位置、胴の帯の位置  uIn 水平尾翼の付け根  uL 胴の背と腹の高さ(24か所)  uM 胴の横を通る直線(傾き、x=0 の高さ)  uSkip 彫り跡を使わない所  uPod 使い回しの部品の所 */
const COAT_LIB = `precision highp float; varying vec3 vP,vN; varying vec2 vT; varying float vF;
  uniform sampler2D uMap,uOrm,uTall,uMark; uniform float uPass,uRaw,uIn; uniform vec4 uW,uF,uT,uY,uS,uB,uHot; uniform vec2 uV,uL[24],uM,uFin; uniform vec4 uSkip,uPod;
  vec3 P,N,K; float A,T,Z,R,M,near,plain,chip,px; vec4 E; vec2 U; int part;
  float h1(float n){ return fract(sin(n*12.9898+4.1)*43758.5453); } float h3(vec3 p){ return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453); }
  float n3(vec3 p){ vec3 i=floor(p),f=p-i; f=f*f*(3.-2.*f); float r=0.; for(int k=0;k<8;k++){ vec3 o=vec3(k&1,(k>>1)&1,k>>2),w=mix(1.-f,f,o); r+=h3(i+o)*w.x*w.y*w.z; } return r; }
  float fb(vec3 p){ return n3(p)*.55+n3(p*2.07+5.3)*.29+n3(p*4.21+1.7)*.16; }
  float on(float d){ return clamp(d/px+.5,0.,1.); }
  float tri(float x){ return abs(fract(x*.5)-.5)*4.-1.; } float chk(float a,float b){ float u=tri(a+.5),v=tri(b+.5); return sign(u*v)*min(abs(u),abs(v))*.5; }
  float body(float x,int c){ float f=clamp((x-uB.x)/uB.w,0.,1.)*23.; int i=int(min(f,22.)); vec2 q=mix(uL[i],uL[i+1],f-float(i)); return c==0?q.x:q.y; } float bodyTop(float x){ return body(x,0); } float bodyLow(float x){ return body(x,1); }
  float claw(float u,float v,float p,float w,float l,float s){ float b=-9.,i=floor(u/p); for(int j=-1;j<=1;j++){ float n=i+float(j),h=h1(n*1.7+s),g=h1(n*3.3+s+5.),c=(n+.5+(g-.5)*.30)*p+p*(.24*sin(v*5.4+h*6.3)*v+.05*sin(v*17.+g*6.)),e=max(1.-v/(l*(.60+.62*h)),0.); b=max(b,w*p*(.72+.56*g)*pow(e,.60)*(1.+.16*sin(v*13.+h*9.))-abs(u-c)); } return b; }
  void place(){                                 // どの部品の、どの辺りか
    A=abs(P.z); float w1=uW.x+uW.y*A,w2=uW.z+uW.w*A,f1=uF.x+uF.y*P.y,f2=uF.z+uF.w*P.y,t1=uT.x+uT.y*A,t2=uT.z+uT.w*A; part=0; E=vec4(9.); U=vec2(.5);
    float dz=abs(A-uFin.x-uFin.y*P.y),high=P.y-uY.x; bool side=abs(N.z)>.8,foot=uFin.x>.5?side&&dz<.25&&high>-.4&&P.x<f1+.25:side&&A<.3&&P.y>bodyTop(P.x)+.04&&P.x<f1+1.4;      // foot 尾翼の台座や、背中から立ち上がるひれ
    if((foot||high>.10&&P.x<f1+.25&&(abs(N.z)>.40&&dz<.5||high>.6&&dz<.3))&&P.x>f2-.7){ part=2; E=vec4(f1-P.x,P.x-f2,uY.y-P.y,P.y-uY.x); U=vec2((f1-P.x)/max(f1-f2,.3),(P.y-uY.x)/(uY.y-uY.x)); }
    else if(A>uIn&&P.x<t1+.15&&P.x<w2-.08&&P.x>t2-.6&&abs(P.y-uS.w-uY.w*A)<.17&&abs(N.y)>.34){ part=3; E=vec4(t1-P.x,P.x-t2,uS.z-A,A-.3); U=vec2((t1-P.x)/max(t1-t2,.3),A/uS.z); }
    else if(A>uB.z&&P.y<uY.x+.25&&P.x<w1+.35&&P.x>w2-.4&&abs(N.y)>.26){ part=1; E=vec4(w1-P.x,P.x-w2,uS.x-A,A-uB.z); U=vec2((w1-P.x)/max(w1-w2,.3),A/uS.x); }
    U.x=clamp(U.x,0.,1.); float h=part==0?asin(clamp(-N.y,0.,1.)):0.,under=min(uB.z,.70)*.9*(1.-cos(h)-sin(h)+h);      // under 腹へ回り込んだ分。これがないと、丸い腹の下で柄が筋に伸びる
    T=sign(P.z)*(A+max(bodyTop(P.x)-P.y,0.)+under); Z=sign(P.z)*(A+max(mix(bodyLow(P.x),bodyTop(P.x),.45)-P.y,0.)+under); }
`;
const COAT_MAIN = `
  void main(){
    vec4 m0=texture2D(uOrm,vT),d=texture2D(uMark,vT); vec3 k0=texture2D(uMap,vT).rgb,k=vec3(0.),dx=dFdx(vP),dy=dFdy(vP); float r=0.,m=0.; plain=max(step(.9,vF),step(uPod.x,vT.x)*step(uPod.y,vT.y)*step(vT.x,uPod.z)*step(vT.y,uPod.w)); chip=max(plain,step(.5,vF)); near=vF>.5?0.:smoothstep(.004,.05,textureLod(uMark,vT,5.).a);
    px=max(length(dx),length(dy))*.75+1e-5; if(vF>.5) px=.01; N=normalize(vN);
    for(int i=0;i<4;i++){ vec2 o=i==0?vec2(.125,.375):i==1?vec2(.375,-.125):i==2?vec2(-.125,-.375):vec2(-.375,.125); P=vP+dx*o.x+dy*o.y; if(vF>.5) P=vP; K=vec3(.5); R=.4; M=0.; place(); coat(); k+=K*.25; r+=R*.25; m+=M*.25; }
    P=vP; place(); float lum=dot(k,vec3(.3,.59,.11)),r0=r;
    if(vF<.5){                                   // 継ぎ目・汚れ・陰。塗りたての艶は残し、光り方の方を多めに乱す
      float flat_=step(uSkip.x,vT.x)*step(uSkip.y,vT.y)*step(vT.x,uSkip.z)*step(vT.y,uSkip.w),g=clamp((.78-texture2D(uTall,vT).r)*1.7,0.,1.)*(1.-flat_),gb=clamp((.785-textureLod(uTall,vT,2.6).r)*2.6,0.,1.)*(1.-flat_),n=fb(P*vec3(.55,2.6,2.6)),st=fb(P*vec3(.30,7.,7.)+9.),pl=h3(floor(vec3(P.x*1.05,P.y*1.3,P.z*1.1)+.37)),ao=m0.r;
      vec3 dirt=mix(vec3(.10,.095,.085),vec3(.02),m); float ws=smoothstep(.52,.80,st);
      k*=1.+(pl-.5)*(.05+.10*m)+(n-.5)*.10; k=mix(k,k*.80+dirt*.05,ws*.42*(1.-.5*m)); k=mix(k,mix(k*.42,dirt*.18,.35),g*.72); k=mix(k,k*.72+dirt*.02,gb*.40*(.4+n)); k+=vec3(.010)*g*smoothstep(.03,.0,lum)*(1.-m); k*=mix(.60,1.,ao);
      r=clamp(r+(pl-.5)*(.03+.05*m)+(n-.5)*.06+ws*.10+g*.25+gb*.05,.05,.95);
      float raw=uRaw*smoothstep(.42,.60,m0.b)*step(P.x,uB.x+uB.w*.36); vec2 jet=vec2(P.y-uHot.y,A-uHot.z); raw=max(raw,on(uHot.x-P.x)*on(uHot.w-length(jet))*(part==3?0.:step(.6,max(abs(dot(normalize(jet),vec2(N.y,N.z*sign(P.z)))),abs(N.x))))); k=mix(k,k0,raw); m=mix(m,m0.b,raw); r=mix(r,m0.g,raw); d.a*=1.-raw;
      float ink=1.-step(.004,d.r+d.g+d.b); vec3 I=INK,c=mix(d.rgb,I,ink); if(ink>.5&&I.g>.3) d.a=pow(d.a,2.6); if(ink<.5&&lum<.07&&c.r>c.g*4.) c=min(c*1.9+vec3(0.,.025,.018),1.);      // 暗い地に明るい字を置く時は、薄い方の色を暗い方へ寄せる。赤い数字は明るくして読めるようにする
      k=mix(k,c*mix(.72,1.,ao),d.a); r=mix(r,c.g<.05?mix(r0,.50,m):.42,d.a); m*=1.-d.a;
    }
    gl_FragColor=uPass<.5?vec4(k,1.):vec4(m0.r,r,m,1.);
  }`;
const FILL_FS = `precision highp float; uniform sampler2D uT0,uOld; uniform vec4 uZone; varying vec2 vU; void main(){ vec4 c=textureLod(uT0,vU,0.); if(c.a<.99){ if(vU.x>uZone.x&&vU.y>uZone.y&&vU.x<uZone.z&&vU.y<uZone.w) c=textureLod(uOld,vU,0.); else for(int l=1;l<10;l++){ vec4 s=textureLod(uT0,vU,float(l)); if(s.a>.02){ c=vec4(s.rgb/s.a,1.); break; } } } gl_FragColor=vec4(c.rgb,1.); }`;

const COATER = (() => {
const mats = {}, tex0 = new THREE.DataTexture(new Uint8Array(4), 1, 1); tex0.needsUpdate = true; const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), U = { uMap: { value: null }, uOrm: { value: null }, uTall: { value: null }, uMark: { value: tex0 }, uPass: { value: 0 }, uRaw: { value: 0 }, uIn: { value: 0 }, uV: { value: new THREE.Vector2() }, uM: { value: new THREE.Vector2() }, uFin: { value: new THREE.Vector2() }, uSkip: { value: new THREE.Vector4() }, uPod: { value: new THREE.Vector4() }, uL: { value: Array.from({ length: 24 }, () => new THREE.Vector2()) } };
for (const k of ['uW', 'uF', 'uT', 'uY', 'uS', 'uB', 'uHot']) U[k] = { value: new THREE.Vector4() };
const fillU = { uT0: { value: null }, uOld: { value: null }, uZone: { value: new THREE.Vector4() } }; let fillM = null, quad = null, small = null;
/* 胴の背と腹の高さ。垂直尾翼の厚みと操縦席の枠を避けて、中心から少し外の点で測る */
function shapeOf(kit) {
  if (kit.shape) return kit.shape; const H = AIRCRAFT[kit.id].hull, F = FORM[kit.id]; let x0 = 1e9, x1 = -1e9; for (const [k, g] of Object.entries(kit.geo)) { if (k === 'glass') continue; const P = g.attributes.position.array; for (let i = 0; i < P.length; i += 3) { if (P[i] < x0) x0 = P[i]; if (P[i] > x1) x1 = P[i]; } } x1 = Math.min(x1, H.body[1] + 1.2);
  const L = x1 - x0, top = Array(24).fill(-9), low = Array(24).fill(9), P = kit.geo.main.attributes.position.array; for (let i = 0; i < P.length; i += 3) { const z = Math.abs(P[i + 2]); if (z < .16 || z > .46) continue; const f = (P[i] - x0) / L * 23; for (const j of [Math.floor(f), Math.ceil(f)]) if (j >= 0 && j < 24) { if (P[i + 1] > top[j] && P[i + 1] < H.fin[2] + .55) top[j] = P[i + 1]; if (P[i + 1] < low[j]) low[j] = P[i + 1]; } }
  const mend = (a, bad, d) => { for (let i = 0; i < 24; i++) if (a[i] === bad) { let j = i, k = i; while (j >= 0 && a[j] === bad) j--; while (k < 24 && a[k] === bad) k++; a[i] = j >= 0 && k < 24 ? a[j] + (a[k] - a[j]) * (i - j) / (k - j) : j >= 0 ? a[j] : k < 24 ? a[k] : d; } return a.map((v, i) => (a[Math.max(0, i - 1)] + 2 * v + a[Math.min(23, i + 1)]) / 4); }, T = mend(top, -9, .5), B = mend(low, 9, -.5);
  let sx = 0, sy = 0, xx = 0, xy = 0; const J = []; for (let j = 3; j < 21; j++) { const x = x0 + L * j / 23, y = B[j] + (T[j] - B[j]) * .58; J.push([x, y]); sx += x / 18; sy += y / 18; } for (const [x, y] of J) { xx += (x - sx) ** 2; xy += (x - sx) * (y - sy); } const m = xy / xx;
  /* 水平尾翼の高さと、2枚の垂直尾翼の開き。胴の肩の丸みと取り違えないように、はっきり翼と分かる点だけに直線を当てる。[0 での値, 傾き] */
  const fit = (v0, ok) => { let n = 0, a = 0, b = 0, aa = 0, ab = 0; for (const [k, g] of Object.entries(kit.geo)) { if (k === 'glass') continue; const p = g.attributes.position.array, q = g.attributes.normal.array; for (let i = 0; i < p.length; i += 3) { const r = ok(p[i], p[i + 1], Math.abs(p[i + 2]), Math.abs(q[i + 1]), Math.abs(q[i + 2])); if (!r) continue; n++; a += r[0]; b += r[1]; aa += r[0] * r[0]; ab += r[0] * r[1]; } } const D = n * aa - a * a, m = n > 5 && D > 1e-3 ? (n * ab - a * b) / D : 0; return [n ? (b - m * a) / n : v0, m]; };
  const tail = fit(H.stab[3], (x, y, a, ny) => a > H.stab[2] * .5 && a < H.stab[2] * .97 && ny > 112 && Math.abs(y - H.stab[3]) < .9 && x < F.t[0] + F.t[1] * a + .1 && x > F.t[2] + F.t[3] * a - .1 && [a, y]), z0 = H.fin[4];
  const fin = z0 > .5 ? fit(z0, (x, y, a, ny, nz) => nz > 96 && y > H.fin[2] + .4 && y < H.fin[3] - .1 && Math.abs(a - z0) < .9 && x < F.f[0] + F.f[1] * y + .1 && x > F.f[2] + F.f[3] * y - .1 && [y, a]) : [0, 0];
  return kit.shape = { x0, x1, L, T, B, tail, fin, mid: [m, sy - m * sx], w: F.w, f: F.f, t: F.t, b: F.b, H, F };
}
/* 単色の部品のうち外板として塗る物を、貼り絵の中の小さな四角として描く。色は、その部品のある場所の柄から取る */
function spotsOf(kit) {
  if (kit.spots) return kit.spots; const S = FORM[kit.id].spot || [], Q = S.map(() => [0, 0, 0, 0, 0, 99, -99]); for (const [k, g] of Object.entries(kit.geo)) { if (k === 'glass') continue; const p = g.attributes.position.array, u = g.attributes.uv.array, n = g.attributes.normal.array, I = g.index.array; for (let i = 0; i < I.length; i += 3) { const a = I[i], s = S.findIndex(q => Math.abs(q[0] - u[a * 2] / 65535) < .004 && Math.abs(q[1] - u[a * 2 + 1] / 65535) < .004); if (s < 0) continue; const b = I[i + 1], c = I[i + 2], w = Math.hypot(...cross([p[b * 3] - p[a * 3], p[b * 3 + 1] - p[a * 3 + 1], p[b * 3 + 2] - p[a * 3 + 2]], [p[c * 3] - p[a * 3], p[c * 3 + 1] - p[a * 3 + 1], p[c * 3 + 2] - p[a * 3 + 2]])), q = Q[s]; q[0] += w; q[1] += w * p[a * 3]; q[2] += w * p[a * 3 + 1]; q[3] += w * Math.abs(p[a * 3 + 2]); q[4] += w * n[a * 3 + 1] / 127; q[5] = Math.min(q[5], p[a * 3]); q[6] = Math.max(q[6], p[a * 3]); } }
  const P = [], T = [], I = []; S.forEach(([u, v], i) => { const q = Q[i]; if (!q[0]) return; const b = P.length / 3, r = .0072; for (const [x, y] of [[-r, -r], [r, -r], [r, r], [-r, r]]) { P.push(u + x, v + y, 0); T.push(q[1] / q[0], q[2] / q[0], q[3] / q[0], (q[4] / q[0] < -.05 ? -1 : 1) * (q[6] - q[5] > 4 ? 1 : .6)); } I.push(b, b + 1, b + 2, b, b + 2, b + 3); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aAt', new THREE.Float32BufferAttribute(T, 4)); g.setIndex(I); return kit.spots = g;
}
/* 焼く順番。同じ所を2つの面が使っている時は、後に描いた方が残る。舵の切れ目や翼の付け根の壁も貼り絵の上では外板に重なっているので、面の向きで見分けて先に描く
   翼の絵の所では上下を向いた面、垂直尾翼の絵の所では横を向いた面ほど後。同じ程度なら 下向き → 左 → 右
   細い帯なのに貼り絵の上では幅いっぱいに伸びている面(巻いた絵の合わせ目)は、いちばん先に描いて隠す */
function layers(kit) {
  if (kit.layers) return kit.layers; const G = 64, Y = new Float32Array(G * G), Z = new Float32Array(G * G), sum = [0, 0], S = Object.entries(kit.geo).filter(q => q[0] !== 'glass').map(([, g]) => {
    const p = g.attributes.position.array, u = g.attributes.uv.array, I = g.index.array, N = I.length / 3, C = new Int32Array(N).fill(-1), V = new Float32Array(N * 2), W = new Float32Array(N * 2); for (let i = 0; i < N; i++) {
      const a = I[i * 3], b = I[i * 3 + 1], c = I[i * 3 + 2], x1 = p[b * 3] - p[a * 3], y1 = p[b * 3 + 1] - p[a * 3 + 1], z1 = p[b * 3 + 2] - p[a * 3 + 2], x2 = p[c * 3] - p[a * 3], y2 = p[c * 3 + 1] - p[a * 3 + 1], z2 = p[c * 3 + 2] - p[a * 3 + 2], ua = u[a * 2] / 65535, va = u[a * 2 + 1] / 65535, ub = u[b * 2] / 65535, vb = u[b * 2 + 1] / 65535, uc = u[c * 2] / 65535, vc = u[c * 2 + 1] / 65535, t = Math.abs((ub - ua) * (vc - va) - (uc - ua) * (vb - va)); if (t < 1e-9) continue;
      const nx = y1 * z2 - z1 * y2, ny = z1 * x2 - x1 * z2, nz = x1 * y2 - y1 * x2, l = Math.hypot(nx, ny, nz) || 1, q = C[i] = Math.min(G - 1, (va + vb + vc) / 3 * G | 0) * G + Math.min(G - 1, (ua + ub + uc) / 3 * G | 0); V[i * 2] = Math.abs(ny) / l; V[i * 2 + 1] = Math.abs(nz) / l; W[i * 2] = t; W[i * 2 + 1] = l; sum[0] += t; sum[1] += l;
    } return { g, C, V, W }; }), out = [], wide = sum[0] / sum[1] * 5;
  for (const { C, V, W } of S) for (let i = 0; i < C.length; i++) { if (C[i] < 0) continue; if (W[i * 2] > W[i * 2 + 1] * wide) { V[i * 2] = -1; continue; } if (V[i * 2] > .8) Y[C[i]] += W[i * 2]; if (V[i * 2 + 1] > .8) Z[C[i]] += W[i * 2]; }
  const lie = A => q => { let s = 0; const x = q % G, y = q / G | 0; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const a = x + i, b = y + j; if (a >= 0 && b >= 0 && a < G && b < G) s += A[b * G + a]; } return s * G * G / 25; }, ly = lie(Y), lz = lie(Z), kind = new Int8Array(G * G); for (let q = 0; q < G * G; q++) { const a = ly(q), b = lz(q); kind[q] = a > .30 && a >= b ? 1 : b > .30 ? 2 : 0; }      // 1 翼の絵、2 垂直尾翼の絵、0 胴など
  for (const { g, C, V } of S) { const p = g.attributes.position.array, n = g.attributes.normal.array, I = g.index.array, L = {}; for (let i = 0; i < C.length; i++) if (C[i] >= 0) { const a = I[i * 3], b = I[i * 3 + 1], c = I[i * 3 + 2], k = kind[C[i]], q = V[i * 2] < 0 ? -1 : (k ? Math.min(4, V[i * 2 + k - 1] * 6 | 0) : 4) * 3 + (n[a * 3 + 1] + n[b * 3 + 1] + n[c * 3 + 1] < -90 ? 0 : p[a * 3 + 2] < 0 ? 1 : 2); (L[q] || (L[q] = [])).push(a, b, c); } for (const k in L) out.push([+k, g, new Uint32Array(L[k])]); }
  return kit.layers = out.sort((a, b) => a[0] - b[0]);
}
function matOf(n, kind = '') { const k = n + kind, L = LIVERY[n]; return mats[k] || (mats[k] = new THREE.ShaderMaterial({ uniforms: U, vertexShader: COAT_VS, fragmentShader: COAT_LIB + (L.lib || '') + `\nvoid coat(){ ${L.coat} }\n#define INK ${L.ink || '(lum>.30?vec3(.014,.016,.020):vec3(.56,.57,.58))'}\n` + COAT_MAIN, defines: kind ? { [kind]: 1 } : {}, depthTest: false, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, blending: THREE.NoBlending })); }
/* 画面いっぱいの三角形1枚。仕上げと写しに使う */
function sheet_() { if (quad) return quad; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); fillM = new THREE.ShaderMaterial({ uniforms: fillU, vertexShader: QUAD_VS, fragmentShader: FILL_FS, depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.NoBlending }); quad = new THREE.Scene(); const o = new THREE.Mesh(g, fillM); o.frustumCulled = false; quad.add(o); return quad; }
/* 塗装 n の絵を焼く。size は色の絵の一辺 */
function bake(kit, n, size, mark) {
  const F = shapeOf(kit), H = F.H, k = kit.skin, keepRT = renderer.getRenderTarget(), auto = renderer.autoClear, cc = renderer.getClearColor(new THREE.Color()), ca = renderer.getClearAlpha();
  U.uMap.value = k.map; U.uOrm.value = k.roughnessMap; U.uTall.value = k.bumpMap; U.uMark.value = mark || tex0; const J = LOOK[kit.id].jets[0]; U.uHot.value.set(...(F.F.hot && J ? [F.F.hot, J[1], Math.abs(J[2]), J[3] * 1.5 + .05] : [-99, 0, 0, 0])); U.uRaw.value = F.F.raw || 0; U.uIn.value = F.F.t0 || .3; U.uW.value.set(...F.w); U.uF.value.set(...F.f); U.uT.value.set(...F.t); U.uY.value.set(H.fin[2], H.fin[3], 0, F.tail[1]); U.uS.value.set(H.wing[4], H.wing[5], H.stab[2], F.tail[0]); U.uB.value.set(F.x0, F.x1, F.b, F.L); U.uV.value.set(LOOK[kit.id].eye[0], F.F.band ?? F.w[2] + F.w[3] * F.b - F.L * .037); U.uM.value.set(...F.mid); U.uFin.value.set(...F.fin); U.uSkip.value.set(...(F.F.skip || [2, 2, 2, 2])); U.uPod.value.set(...(F.F.pod || [2, 2, 2, 2])); F.T.forEach((v, i) => U.uL.value[i].set(v, F.B[i]));
  const s = new THREE.Scene(), add_ = (g, m) => { const o = new THREE.Mesh(g, m); o.renderOrder = s.children.length; o.frustumCulled = false; o.matrixAutoUpdate = false; s.add(o); }; const G = layers(kit).map(([, g, ix]) => { const o = new THREE.BufferGeometry(); for (const q of ['position', 'normal', 'uv']) o.setAttribute(q, g.attributes[q]); o.setIndex(new THREE.BufferAttribute(ix, 1)); add_(o, matOf(n)); return o; }); if (F.F.spot?.length) add_(spotsOf(kit), matOf(n, 'SPOT'));
  sheet_();
  fillU.uZone.value.set(...(F.F.chip || [0, .955, 1, 1])); const out = [];
  for (const pass of [0, 1]) {
    const w = pass ? size / 2 : size, o = { colorSpace: pass ? THREE.NoColorSpace : THREE.SRGBColorSpace, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false }, a = new THREE.WebGLRenderTarget(w, w, o), b = new THREE.WebGLRenderTarget(w, w, o); U.uPass.value = pass; renderer.autoClear = true; renderer.setClearColor(0, 0); renderer.setRenderTarget(a); renderer.render(s, cam);
    fillU.uT0.value = a.texture; fillU.uOld.value = pass ? k.roughnessMap : k.map; renderer.setRenderTarget(b); renderer.render(quad, cam); a.dispose(); b.texture.anisotropy = pass ? 4 : k.map.anisotropy; out.push(b);
  }
  for (const g of G) { for (const k of ['position', 'normal', 'uv']) g.deleteAttribute(k); g.dispose(); } kit.spots?.dispose(); renderer.setRenderTarget(keepRT); renderer.autoClear = auto; renderer.setClearColor(cc, ca); return out;
}
/* 飛び散る破片の色に使う、小さな写し(64×64)。GPU から読み戻すので、戦いの始まる前に済ませる */
function tint(map) {
  const keepRT = renderer.getRenderTarget(); if (!small) small = { rt: new THREE.WebGLRenderTarget(64, 64, { depthBuffer: false }), m: new THREE.ShaderMaterial({ uniforms: { uT: { value: null } }, vertexShader: QUAD_VS, fragmentShader: 'uniform sampler2D uT; varying vec2 vU; void main(){ gl_FragColor=vec4(pow(textureLod(uT,vU,4.).rgb,vec3(1./2.2)),1.); }', depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.NoBlending }) };
  const o = sheet_().children[0], d = new Uint8Array(64 * 64 * 4); small.m.uniforms.uT.value = map; o.material = small.m; renderer.setRenderTarget(small.rt); renderer.render(quad, cam); o.material = fillM; renderer.readRenderTargetPixels(small.rt, 0, 0, 64, 64, d); renderer.setRenderTarget(keepRT); return d;
}
/* 焼く手順(シェーダー)を、画面を止めずに用意する */
function warm(kit, n) { const s = new THREE.Scene(), keep = renderer.getRenderTarget(), g = Object.values(kit.geo)[0]; for (const m of [matOf(n), matOf(n, 'SPOT')]) { const o = new THREE.Mesh(m.defines.SPOT ? spotsOf(kit) : g, m); o.frustumCulled = false; s.add(o); } if (!small) tint(kit.skin.map); renderer.setRenderTarget(small.rt); const p = renderer.compileAsync(s, cam); renderer.setRenderTarget(keep); return p.catch(() => {}); }
return { bake, tint, warm, shapeOf };
})();

/* ---------- 機体に着せる ---------- */
/* 標識の絵。塗装を使う型の分だけ読む。読めなくても、標識なしで塗る */
const stampOf = kit => kit.stamp || (kit.stamp = texture(`planes/${kit.id}_d.webp`, few ? 1024 : 0).then(t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return kit.stampT = t; }).catch(() => (kit.stampT = null)));
/* 塗装 n を焼く用意(標識の絵と手順)。画面を止めない */
const readyCoat = (kit, n) => Promise.all([stampOf(kit), COATER.warm(kit, n)]);
/* 相手の塗装まで決まっている戦い(対人戦など)では、begin の前にこれを待つと、始まった瞬間から塗れている。L = [[型, 塗装の id], …] */
const readyPaints = L => Promise.all(L.map(async ([type, id]) => { const n = paintNo(id); if (n) await readyCoat(await needKit(type), n); }));
/* 型 kit の塗装 n。同じ型の僚機は同じ絵を分け合う */
function coatOf(kit, n) {
  const C = kit.coats || (kit.coats = {}); if (C[n]) return C[n]; const [a, b] = COATER.bake(kit, n, few ? 1024 : 2048, kit.stampT), k = kit.skin, mat = skinMat(kit.id, a.texture, b.texture, k.bumpMap); return C[n] = { n, kit, mat, map: a.texture, orm: b.texture, free() { a.dispose(); b.dispose(); mat.dispose(); delete C[n]; } };
}
const skinOf = c => c.coat ? c.coat.mat : c.kit.skin;
/* 材質 m(傷んだ外板・操縦席から見る外板)の絵を、c のいまの塗装に合わせる */
const lineUp = (m, c) => { if (!m) return m; const k = skinOf(c); m.map = k.map; m.roughnessMap = m.metalnessMap = m.aoMap = k.roughnessMap; return m; };
/* 機体 c を塗装 n にする。標識の絵がまだなら、届いてから塗る */
function repaint(c, n) {
  if (!c?.kit || !FORM[c.kit.id] || !LIVERY[n]) return Promise.resolve(); c.wants = n; if ((c.coat?.n || 0) === n) return Promise.resolve(); if (n && c.kit.stampT === undefined) return stampOf(c.kit).then(() => { if (c.wants === n) repaint(c, n); });
  const was = skinOf(c), old = c.coat; c.coat = n ? coatOf(c.kit, n) : null; const now = skinOf(c); c.root.traverse(o => { if (o.isMesh && o.material === was) o.material = now; }); lineUp(c.scar, c); lineUp(c.open, c); if (old) spareCoats(old.kit); dirty = true; return Promise.resolve();
}
/* だれも着ていない塗装の絵を捨てる */
function spareCoats(kit) { for (const q of Object.values(kit.coats || {})) if (!Object.values(craft).some(c => c?.coat === q)) q.free(); }
/* slot の機体が着る塗装。機体(o)に paint があればそれ、なければ自分の組だけが自分の塗装。僚機も同じ物を着て、1つの組に見えるようにする */
const wantOf = s => { const o = fight?.all.find(o => o.slot === s), q = !fight && page === 'meet' ? MEET.coat(s) : undefined; return o && o.paint !== undefined ? paintNo(o.paint) : q !== undefined ? paintNo(q) : s === 'me' || /^m\d$/.test(s) || s === 'f2' && !SLIM && PARADE.S.on ? paintNo(prefs.paint) : 0; };      // 全部の時代を抜けた時は、f2 にも自分の機体が並ぶ(parade.js)
/* 並んでいる全機に着せる。もう着ていれば何もしない。戦いの前なら、破片の色も用意しておく */
function dressAll() {
  for (const s in craft) if (craft[s]) repaint(craft[s], wantOf(s)); for (const id in kitNow) { spareCoats(kitNow[id]); if (fight || !onStage(id)) kitNow[id].stampT?.dispose(); } if (fight) for (const s in craft) { const q = craft[s]?.coat; if (q && !q.tint) q.tint = COATER.tint(q.map); }
}
