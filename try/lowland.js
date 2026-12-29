'use strict';
/* ==================================================================
   低空で見る地面と海の細かな所。world.js の地面のシェーダーに LOW が付いた時だけ加わる
   岸に寄せる波、浅瀬の色、白波、機体の影。高い所(1500m 以上)では uLow が 0 になり、何も計算しない
   模様は1枚の継ぎ目なしの絵(uFine)から取る。最初に1回だけ GPU で焼く
   ================================================================== */
/* 衛星画像の色から土地の使われ方を見分ける。町と林の配置(town.js)、置き場所を読み取る道具(tools/low_make.py)も同じ式 */
const LAND_GLSL = `
vec3 landUse(vec3 a){                          // x 林  y 田畑  z 町
  float g=(a.g-max(a.r,a.b))/max(a.g,.02),w=1.-a.b/max(max(a.r,a.g),.02);
  return vec3(smoothstep(.14,.26,g)*(1.-smoothstep(.42,.56,a.g)),(1.-smoothstep(.12,.24,g))*smoothstep(.14,.24,w),(1.-smoothstep(.04,.12,g))*(1.-smoothstep(.15,.24,w))*smoothstep(.14,.28,a.g)); }
vec3 landTone(vec3 a,vec3 use){                // 衛星画像は明るさを引き伸ばしてあり、田畑も町も実物の3倍ほど白い。林のほかを実物の反射率へ戻す
  float l=dot(a,vec3(.3,.6,.1)),k=(1.-use.x)*smoothstep(.08,.30,l),t=smoothstep(.38,.62,use.z/max(use.y+use.z,.01))*smoothstep(.2,.5,use.y+use.z);
  return mix(a,a*mix(vec3(.500,.560,.330),vec3(.640,.625,.580),t)/(.78+.40*l),k); }
`;
/* 町と田畑の区画。ゆるく曲がった格子で、地面の道筋と家の並びが同じ式を使うのでそろう */
const LOTS_GLSL = `
float lh(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x*7.31); }
vec2 bendy(vec2 p){ return vec2(sin(p.y/310.+1.3)+.5*sin(p.x/530.),sin(p.x/370.+.6)+.5*sin(p.y/610.))*62.; }
vec2 lotOf(vec2 p){ return vec2(.956*p.x+.292*p.y,-.292*p.x+.956*p.y)+bendy(p); }
vec2 lotAt(vec2 q){ vec2 p=vec2(.956*q.x-.292*q.y,.292*q.x+.956*q.y); for(int i=0;i<4;i++){ vec2 r=q-bendy(p); p=vec2(.956*r.x-.292*r.y,.292*r.x+.956*r.y); } return p; }
`;
/* uFine の中身。R 泡の網目  G 樹冠の高さ  BA 樹冠の傾き */
const FINE_FS = `precision highp float; varying vec2 vU;
  vec2 h2(vec2 p){ vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q+=dot(q,q.yzx+33.33); return fract((q.xx+q.yz)*q.zy); }
  float web(vec2 u,float n,float s){ vec2 p=u*n,i=floor(p),f=p-i; float a=9.,b=9.; for(int y=-1;y<2;y++) for(int x=-1;x<2;x++){ vec2 o=vec2(x,y); float d=length(o+h2(mod(i+o,n)*1.37+s)-f); if(d<a){ b=a; a=d; } else b=min(b,d); } return b-a; }
  float dome(vec2 u,float n,float s){ vec2 p=u*n,i=floor(p),f=p-i; float m=0.; for(int y=-1;y<2;y++) for(int x=-1;x<2;x++){ vec2 o=vec2(x,y),h=h2(mod(i+o,n)+s),k=h2(mod(i+o,n)+s+31.7); float r=.52+.42*k.x,d=length(o+h-f)/r; m=max(m,(.55+.45*k.y)*sqrt(max(0.,1.-d*d))); } return m; }
  float crown(vec2 u){ return dome(u,22.,3.)*.86+dome(u,79.,11.)*.16; }
  void main(){ float e=.0016; vec2 v=vU+.011*sin(6.28318*vec2(4.*vU.y+sin(6.28318*2.*vU.x),5.*vU.x+sin(6.28318*3.*vU.y)))+.004*sin(6.28318*vec2(13.*vU.y,11.*vU.x)); float a=web(v,15.,7.),b=web(v,41.,19.); float l=1.-clamp(a*1.5,0.,1.)*.58-clamp(b*1.4,0.,1.)*.42,h=crown(vU);
    vec2 g=vec2(crown(vU+vec2(e,0.))-crown(vU-vec2(e,0.)),crown(vU+vec2(0.,e))-crown(vU-vec2(0.,e)))/(2.*e*22.); gl_FragColor=vec4(l,h,clamp(g*.32+.5,0.,1.)); }`;
/* 電話用の田畑(uMode 0: 704×744m)と町の路地(1: 276×276m)。机の上の機械では画素ごとに計算している物を、1枚の継ぎ目なしの絵に焼いておく。a: 水を張った田 */
const PLOT_FS = `precision highp float; varying vec2 vU; uniform float uMode; uniform sampler2D uNoise; ${LOTS_GLSL}
  void main(){ vec4 n=texture2D(uNoise,vU*5.),m=texture2D(uNoise,vU*2.+.3); vec3 c; float w=0.;
    if(uMode<.5){ vec2 q=vU*vec2(704.,744.); float row=floor(q.y/31.),qx=q.x+floor(lh(vec2(row,4.))*88.),col=floor(qx/88.); vec2 f=vec2(qx-col*88.,q.y-row*31.),e=min(f,vec2(88.,31.)-f),id=vec2(row,mod(col,8.)); float ed=min(e.x,e.y),v=lh(id),u=lh(id+7.7);
      c=v<.38?mix(vec3(.088,.185,.034),vec3(.150,.265,.050),u):v<.62?mix(vec3(.175,.280,.056),vec3(.260,.325,.082),u):v<.73?mix(vec3(.345,.310,.125),vec3(.430,.370,.170),u):v<.86?mix(vec3(.205,.135,.085),vec3(.300,.210,.135),u):v<.93?mix(vec3(.140,.215,.066),vec3(.230,.255,.105),u):vec3(.120,.140,.112); w=step(.93,v); c*=1.+(sin(q.y*(v<.64?2.4:3.2))*.10+(n.a-.5)*.30)*(1.-w); float lev=smoothstep(1.5,.6,ed); c=mix(c,mix(vec3(.175,.205,.082),vec3(.290,.265,.155),n.a),lev*.9); w*=1.-lev; float way=mod(row,4.)<.5?smoothstep(2.6,1.6,abs(f.y-1.9)):0.; c=mix(c,vec3(.36,.33,.27),way); w*=1.-way; }
    else { vec2 q=vU*276.,b=vec2(69.,46.),i=floor(q/b),f=q-i*b,e=min(f,b-f); float ed=min(e.x,e.y),wd=mix(2.1,3.4,step(.62,lh(e.x<e.y?vec2(mod(i.x+step(b.x*.5,f.x),4.),77.):vec2(mod(i.y+step(b.y*.5,f.y),6.),33.)))),st=smoothstep(wd+.5,wd-.4,ed); c=mix(vec3(.430,.420,.395),vec3(.340,.328,.290),n.a)*(.90+.2*m.a); { vec2 lk=mod(floor(q/23.),12.),lt=abs(fract(q/23.)-.5); float lr=lh(lk+5.1),lu=lh(lk+8.7); vec3 y=lr<.34?mix(vec3(.105,.170,.046),vec3(.190,.225,.080),lu):lr<.56?mix(vec3(.215,.160,.108),vec3(.310,.250,.178),lu):lr<.70?vec3(.155,.220,.068):vec3(.375,.365,.335)*(.80+.30*lu); c=mix(c*.86,y*(.80+.45*n.a),.94); c*=1.-.30*smoothstep(.465,.49,max(lt.x,lt.y)); } c=mix(c,vec3(.158,.161,.168),st); c=mix(c,vec3(.80,.62,.18),smoothstep(.55,.15,ed)*step(3.,wd)*.55); }
    if(uMode>.5){ vec2 q=vU*276.,k=mod(floor(q/23.),12.),t=abs(fract(q/23.)-.5); float r=lh(k+3.3); w=step(lh(k+17.),.86)*smoothstep(.36,.33,max(t.x,t.y))*(.25+.75*r); }      // 町の a: 屋根(遠くだけ使う)
    gl_FragColor=vec4(sqrt(c),w); }`;
/* 頂点と画素の両方で使う宣言 */
const LOW_HEAD = `
#ifdef LOW
uniform sampler2D uFine,uOpen,uCast; uniform float uLow,uRim,uTown; uniform vec4 uMark[12]; uniform float uMarks; varying float vO; uniform sampler2D uRoad,uPlot,uStreet; uniform vec4 uRoadO; uniform float uOld;
float castAt(vec3 w){                          // 機体の影。画素から太陽へ向かう線が、機体の面のどこを通るかを見る
  float s=1.; for(int i=0;i<4;i++){ if(float(i)>=uMarks) break; vec4 P=uMark[i*3],F=uMark[i*3+1],R=uMark[i*3+2]; vec3 d=P.xyz-w,c=d-uSun*dot(d,uSun); if(dot(c,c)>P.w*P.w*2.) continue;
    vec3 U=cross(R.xyz,F.xyz); float n=dot(uSun,U); n=(n<0.?-1.:1.)*max(abs(n),.16); float t=dot(d,U)/n; if(t<0.) continue; vec3 q=w+uSun*t-P.xyz; vec2 u=vec2(dot(q,F.xyz),dot(q,R.xyz))/P.w; if(max(abs(u.x),abs(u.y))>1.) continue;
    float b=t*.0050/P.w,k=textureLod(uCast,vec2((u.x*.5+.5+R.w)/8.,.5-u.y*.5),clamp(log2(1.+b*128.),0.,5.)).r; s*=1.-k*F.w; } return s; }
#endif
`;
/* 海。法線に足す細かな波 / 浅瀬の色 / 泡 の3か所 */
const LOW_SEA = {
  wave: `
#ifdef LOW
        if(uLow>0.){ float a5=exp(-D/260.)*uLow; w+=w4*.055*a4*uLow*mix(.55,1.,vO); if(a5>.02) w+=(textureGrad(uNoise,p/8.9+n2.rg*.4+vec2(t*.10,t*.08),gx/8.9,gy/8.9).rg*2.-1.)*.12*a5*mix(.6,1.,vO); }
#endif`,
  body: `
#ifdef LOW
        float bank=0.; if(uLow>0.){ bank=exp(min(sd+(n3.a-.5)*30.,0.)/34.)*uLow*smoothstep(2950.,2000.,D); body+=(vec3(.012,.058,.052)+vec3(.050,.060,.040)*bank*n2.a)*bank*(.6+.8*n4.a); }
#endif`,
  foam: `
#ifdef LOW
        if(uLow>0.&&D<2950.){ float kf=uLow*exp(-D/2100.)*smoothstep(2950.,2200.,D),s=-sd-(n3.a-.5)*16.-(n4.a-.5)*7.,go=mix(.42,1.,vO),fo=0.; vec2 wd=vec2(.86,.51),wq=vec2(dot(p,wd),dot(p,vec2(-wd.y,wd.x)));
          vec2 bend=(n1.rg-.5)*7.+(n2.rg-.5)*3.;      // 同じ模様が等間隔に並んで見えないように、大きなうねりで位置をずらす
          float la=textureGrad(uFine,p/23.+bend+w3*.03+vec2(t*.010,-t*.006),gx/23.,gy/23.).r, lb=textureGrad(uFine,p.yx/61.+bend.yx*.6+w2*.02,gx.yx/61.,gy.yx/61.).r;
          if(s<75.){                             // 岸に寄せる波。沖から17mおきに来て、崩れた後に泡を引く
            float q=fract(s/17.+t*.21+n2.a*3.4+n1.a*6.),env=smoothstep(66.,16.,s)*smoothstep(-6.,2.,s),c=go*env*(exp(-q*4.2)*1.02+.16)+smoothstep(15.,0.,s)*(.52+.26*sin(t*.9+n2.a*23.))*go; fo=smoothstep(1.02-c,1.22-c,la*.62+lb*.38); }
          float gust=textureGrad(uNoise,wq/vec2(640.,310.)+vec2(-t*.008,0.),vec2(gx.x,gy.x)/500.,vec2(gx.y,gy.y)/500.).a, cap=textureGrad(uNoise,wq/vec2(37.,61.)+bend*.8+vec2(-t*.075,0.),gx/48.,gy/48.).a, row=textureGrad(uNoise,wq/vec2(980.,74.)+vec2(bend.y*.10-t*.003,.37+bend.x*.9),gx/160.,gy/160.).a+(gust-.5)*.55;
          float c2=smoothstep(.62,.84,cap+(gust-.5)*.60)*.80*vO+smoothstep(.55,.74,row)*(.24+.22*vO); fo=max(fo,smoothstep(1.-c2,1.26-c2,la*.7+lb*.3)*(.40+.45*vO));
          S=mix(S,vec3(.80,.84,.84)*.3183*(sunH+uSkyE),clamp(fo*kf*.86,0.,.92)); }
#endif`
};

/* 陸。近い所だけ、衛星画像の色を元に樹冠・田畑・町の路地・道・岩を描き分ける。a:色 N2:細かな向き ao:くぼみの暗さ gl:水や金物の照り */
const LOW_LAND = {
  head: `
#ifdef LOW
${LOTS_GLSL}
void nearLand(vec2 p,vec3 use,float lum,float D,float sd,vec4 n1,vec4 n2,vec4 n3,vec3 N,float hy,vec2 gh,float kd,inout vec3 a,inout vec3 N2,inout float ao,inout float gl,inout float road){
  float fp=max(length(gx),length(gy)),sl=length(N.xz)/max(N.y,.2);
  float wood=use.x*kd; vec2 tilt=vec2(0.);
  if(wood>.01){                                // 立体の木が立つ所までは暗い下草、その先は樹冠
    float far_=smoothstep(uRim*.80,uRim*.97,D); vec4 f=vec4(0.); if(far_>0.) f=textureGrad(uFine,p/109.,gx/109.,gy/109.);
#if LOW>1
    if(far_>0.){ vec2 p2=vec2(p.x*.8+p.y*.6,-p.x*.6+p.y*.8); vec4 g=textureGrad(uFine,p2/173.+.31,gx/173.,gy/173.); vec2 gt=(g.ba-.5); g.ba=vec2(gt.x*.8-gt.y*.6,gt.x*.6+gt.y*.8)+.5; f=mix(f,g,smoothstep(.40,.60,n2.a)); }
#endif
    if(far_<1.){ vec4 u=textureGrad(uFine,p.yx/29.,gx.yx/29.,gy.yx/29.); u.ba=u.ab; f=mix(u,f,far_); }
    float h=f.g; tilt+=(f.ba-.5)*mix(1.5,2.15,far_)*wood; ao*=mix(1.,mix(.34,1.16,smoothstep(.05,.80,h))*mix(.36,1.,far_),wood); a*=mix(vec3(1.),mix(vec3(.80,.86,.86),vec3(1.10,1.05,.94),h)*mix(vec3(.50,.56,.40),vec3(1.),far_)*mix(vec3(1.),vec3(1.22,1.0,.72),smoothstep(.60,.78,n3.a)*.8),wood); }
#if LOW>1
  float open_=smoothstep(.12,.50,use.y+use.z)*(1.-smoothstep(.35,.75,use.x))*kd*smoothstep(2600.,1200.,D),town_=smoothstep(.38,.62,use.z/max(use.y+use.z,.01)),fk=open_*(1.-town_)*step(8.,sd);
  if(fk>.02){                                  // 田畑。平らなら四角い田、坂なら等高線に沿った段々畑
    vec2 q=lotOf(p)*mat2(.94,-.34,.34,.94); float row=floor(q.y/31.),qx=q.x+lh(vec2(row,4.))*88.,col=floor(qx/88.); vec2 f=vec2(qx-col*88.,q.y-row*31.),e=min(f,vec2(88.,31.)-f); vec2 id=vec2(row,col); float ed=min(e.x,e.y),bank=0.;
    if(sl>.055){ float st=hy/2.4,lv=floor(st),fr=st-lv,w=2.4/max(sl,.03); float cx=dot(p,vec2(.79,.61))+lh(vec2(lv,9.))*70.,cc=floor(cx/64.); float ex=cx-cc*64.; ed=min(fr*w,min(ex,64.-ex)+.4); id=vec2(lv,cc+31.); bank=smoothstep(1.7+fp,.5,fr*w); }
    float v=lh(id),u=lh(id+7.7); vec3 cr=(v<.38?mix(vec3(.088,.185,.034),vec3(.150,.265,.050),u):v<.62?mix(vec3(.175,.280,.056),vec3(.260,.325,.082),u):v<.73?mix(vec3(.345,.310,.125),vec3(.430,.370,.170),u):v<.86?mix(vec3(.205,.135,.085),vec3(.300,.210,.135),u):v<.93||sl>.05?mix(vec3(.140,.215,.066),vec3(.230,.255,.105),u):vec3(.120,.140,.112))*(.72+.60*lum);
    float wet=(v>=.93&&sl<=.05)?1.:0.; cr*=1.+(sin(q.y*(v<.64?3.6:5.4))*.13*exp(-fp*2.6)+(n3.b-.42)*.16)*(1.-wet); float lev=smoothstep(1.0+fp*.8,.55,ed)*min(1.,1.5/(fp+.6)); cr=mix(cr,mix(vec3(.175,.205,.082),vec3(.290,.265,.155),n3.a),max(lev*.85,bank*.80)); wet*=1.-lev;
    float way=mod(row,4.)<.5&&sl<=.055?smoothstep(2.0+fp*.6,1.5,abs(f.y-1.9))*min(1.,2.4/(fp+.6)):0.; cr=mix(cr,vec3(.36,.33,.27),way); a=mix(a,cr,fk*.94); gl=max(gl,wet*(1.-way)*fk); ao*=1.-.35*bank*fk; }
  float ck=open_*town_*step(4.,sd);
  if(ck>.02){                                  // 町の地面。区画の境に路地が通る
    vec2 q=lotOf(p),b=vec2(69.,46.),i=floor(q/b),f=q-i*b,e=min(f,b-f); float ed=min(e.x,e.y),w=mix(2.1,3.4,step(.62,lh(e.x<e.y?vec2(i.x+step(b.x*.5,f.x),77.):vec2(i.y+step(b.y*.5,f.y),33.)))),st=smoothstep(w+fp*.7,w-fp*.5,ed); vec3 g=mix(vec3(.430,.420,.395),vec3(.340,.328,.290),n3.a)*(.94+.12*n3.b)*mix(1.,lum/.62,.35); { vec2 lk=floor(q/23.),lt=abs(fract(q/23.)-.5); float lr=lh(lk+5.1),lu=lh(lk+8.7); vec3 y=lr<.34?mix(vec3(.105,.170,.046),vec3(.190,.225,.080),lu):lr<.56?mix(vec3(.215,.160,.108),vec3(.310,.250,.178),lu):lr<.70?vec3(.155,.220,.068):vec3(.375,.365,.335)*(.80+.30*lu); g=mix(g*.86,y*(.80+.45*n3.a),smoothstep(24.,6.,fp)*.94); g*=1.-.34*smoothstep(.475-fp*.02,.49,max(lt.x,lt.y))*exp(-fp*1.1); } if(uOld>.5) g=mix(g,vec3(.42,.355,.26)*(.85+.3*n3.a),smoothstep(.20,.26,g.b)); g=mix(g,mix(vec3(.158,.161,.168),vec3(.45,.385,.285),uOld)*(.9+.2*n3.b),st); float ln=smoothstep(.16+fp*.5,.10,ed)*exp(-fp*1.8)*step(3.,w); g=mix(g,vec3(.80,.62,.18),ln*.8*(1.-uOld)); float rf=smoothstep(uTown*.74,uTown*.95,D)*smoothstep(15.,6.,fp)*(1.-st); if(rf>.01){ vec2 k=floor(q/23.),t=abs(fract(q/23.)-.5); float r=lh(k+3.3); vec3 c=uOld>.5?(r<.72?vec3(.29,.225,.125):vec3(.145,.14,.145)):r<.22?vec3(.205,.295,.215):r<.36?vec3(.360,.205,.140):r<.48?vec3(.180,.245,.345):vec3(.380,.370,.350); g=mix(g,c*(.75+.5*lh(k+9.1)),rf*smoothstep(.36+fp*.012,.33-fp*.012,max(t.x,t.y))*step(lh(k+17.),.86-.53*uOld)); g=mix(g,g*.62,rf*smoothstep(.02,.05,t.x-.33)*step(t.y,.40)*.7); } a=mix(a,g,ck*.90); road=max(road,st*ck); }
  float rk=(smoothstep(.40,.62,sl)*(1.-use.x*.75)+smoothstep(34.,10.,sd)*smoothstep(.20,.45,sl)*.9)*kd;
  if(rk>.02){ vec4 f=textureGrad(uFine,p.yx/53.,gx.yx/53.,gy.yx/53.),g=textureGrad(uFine,p/17.,gx/17.,gy/17.); vec3 c=mix(vec3(.30,.265,.22),vec3(.50,.45,.37),f.g*.6+g.g*.4)*(.72+.45*sin(hy*1.7+n3.a*9.)*.35+.2); a=mix(a,c,min(rk,1.)*.85); tilt+=((f.ba-.5)*2.6+(g.ba-.5)*1.8)*min(rk,1.); ao*=mix(1.,.45+.75*f.g,min(rk,1.)); }
#else
  float open_=smoothstep(.12,.50,use.y+use.z)*(1.-smoothstep(.35,.75,use.x))*kd*smoothstep(2300.,1000.,D)*step(5.,sd),fk=use.y>use.z?open_:0.,ck=open_-fk;
  if(open_>.03){ vec2 q=lotOf(p); vec4 t; if(ck>fk){ t=textureGrad(uStreet,q/276.,gx/276.,gy/276.); t.rgb*=t.rgb*mix(1.,lum/.62,.35); float rf=smoothstep(uTown*.74,uTown*.95,D)*smoothstep(.10,.24,t.a); vec3 rc=uOld>.5?(t.a<.62?vec3(.29,.225,.125):vec3(.145,.14,.145)):t.a<.42?vec3(.205,.295,.215):t.a<.52?vec3(.360,.205,.140):t.a<.62?vec3(.180,.245,.345):vec3(.380,.370,.350); float ln=smoothstep(.215,.175,t.g)*smoothstep(.125,.145,t.r); if(uOld>.5){ rf*=step(t.a,.62); t.rgb=mix(t.rgb,vec3(.42,.355,.26)*(.85+.3*n3.a),smoothstep(.20,.26,t.b)); t.rgb=mix(t.rgb,vec3(.45,.385,.285)*(.9+.2*n3.b),max(ln*smoothstep(.09,.13,t.b),smoothstep(.20,.28,t.r-t.b))); } t.rgb=mix(t.rgb,rc,rf*.85); t.a=0.; road=max(road,ln); }
    else { q=q*mat2(.94,-.34,.34,.94); vec2 dx=gx,dy=gy; if(sl>.055){ q=vec2(dot(p,vec2(.79,.61)),hy*12.9); dx=vec2(dot(gx,vec2(.79,.61)),gh.x*12.9); dy=vec2(dot(gy,vec2(.79,.61)),gh.y*12.9); } const vec2 S=vec2(704.,744.); t=textureGrad(uPlot,q/S,dx/S,dy/S); t.rgb*=t.rgb*mix(1.,lum/.66,.5); if(sl>.055) t.a=0.; }
    a=mix(a,t.rgb,max(fk,ck)*.92); gl=max(gl,t.a*fk); }
#endif
  if(uRoadO.w>0.&&D<1700.){                    // 道。uRoad は中心線からの横のずれ
    vec2 r=(p-uRoadO.xy)/uRoadO.z; if(r.x>0.&&r.y>0.&&r.x<1.&&r.y<1.){ vec4 t=textureLod(uRoad,r,0.); if(t.g>.72){ float d=(t.r-.5)*48.,w=(3.0+1.9*t.b)*(1.-.22*uOld),x=abs(d),on=smoothstep(w+fp*.6,w-fp*.6,x)*smoothstep(1700.,1300.,D)*kd*step(-3.,sd); vec3 g=vec3(.150,.153,.160)*(.92+.2*n3.b); float k=exp(-fp*1.5)*(1.-uOld); if(uOld>.5){ g=vec3(.47,.405,.30)*(.80+.40*n3.b); g*=1.-.22*smoothstep(.55+fp*.3,.15,abs(x-.95))*exp(-fp*1.2); g=mix(g,vec3(.30,.31,.16),smoothstep(.42,.10,x)*.5*exp(-fp*1.2)*step(.45,n3.a)); }      // 砂利道。わだちと、真ん中の草
      g=mix(g,vec3(.86,.66,.16),smoothstep(.17+fp*.4,.09,x)*k*.9); g=mix(g,vec3(.80,.80,.78),smoothstep(.13+fp*.4,.06,abs(x-w+.45))*k*.8); float sh=smoothstep(w+1.9+fp,w,x)*(1.-on); a=mix(a,mix(vec3(.46,.43,.36),a,.35),sh*.7*kd); a=mix(a,g,on); ao=mix(ao,1.,on); tilt*=1.-max(on,sh); road=max(road,on); } } }
  a*=mix(1.,mix(.50,1.,smoothstep(-1.,7.,sd+(n3.a-.5)*8.)),kd*step(sd,30.)); N2=normalize(N+vec3(-tilt.x,0.,-tilt.y)); }
#endif
` };

/* 低空の下ごしらえ。shared に足す値と、高さや機体に合わせて毎回変える値 */
function makeLow(shared, G, N) {                    // G 岸までの距離(0..255、128 が岸)、N 一辺の画素数
  const u = { uFine: { value: null }, uOpen: { value: null }, uCast: { value: null }, uLow: { value: 0 }, uRim: { value: 300 }, uTown: { value: 900 }, uMark: { value: Array.from({ length: 12 }, () => new THREE.Vector4()) }, uMarks: { value: 0 }, uRoad: { value: null }, uPlot: { value: null }, uStreet: { value: null }, uRoadO: { value: new THREE.Vector4(0, 0, 1, 0) } };
  u.uRoad.value = u.uPlot.value = u.uStreet.value = new THREE.DataTexture(new Uint8Array(4), 1, 1); u.uRoad.value.needsUpdate = true;
  { // 外海にどれだけ開いているか。まわり 3km の陸の割合から。入り江は静かで、外海は波が高い
    const n = 128, k = N / n, a = new Float32Array(n * n), b = new Float32Array(n * n); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { let s = 0; for (let y = 1; y < k; y += 3) for (let x = 1; x < k; x += 3) s += G[(j * k + y) * N + i * k + x] > 128 ? 1 : 0; a[j * n + i] = s / 16; }
    const R = 6, w = Array.from({ length: R * 2 + 1 }, (_, i) => Math.exp(-(((i - R) / 3.4) ** 2))), sum = w.reduce((p, c) => p + c); for (const [s, d, sx, sy] of [[a, b, 1, 0], [b, a, 0, 1]]) for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { let v = 0; for (let q = -R; q <= R; q++) v += w[q + R] * s[clamp(j + q * sy, 0, n - 1) * n + clamp(i + q * sx, 0, n - 1)]; d[j * n + i] = v / sum; }
    const d = new Uint8Array(n * n); for (let i = 0; i < d.length; i++) d[i] = 255 * smooth((.34 - a[i]) / .30); const t = new THREE.DataTexture(d, n, n, THREE.RedFormat); t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; u.uOpen.value = t;
  }
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), box = new THREE.Scene(), eye = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); quad.frustumCulled = false; box.add(quad);
  const L = {
    u,
    /* 模様を焼く。画質が上がった時に1回だけ */
    bake(n) {
      if (n === 1 && !L.plots) { L.plots = true; const old = renderer.getRenderTarget(), mt = new THREE.ShaderMaterial({ uniforms: { uMode: { value: 0 }, uNoise: shared.uNoise }, vertexShader: QUAD_VS, fragmentShader: PLOT_FS, depthTest: false, depthWrite: false, toneMapped: false }); quad.material = mt; for (const [k, name, size] of [[0, 'uPlot', 1024], [1, 'uStreet', 512]]) { const t = new THREE.WebGLRenderTarget(size, size, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, anisotropy: 4 }); mt.uniforms.uMode.value = k; renderer.setRenderTarget(t); renderer.render(box, eye); u[name].value = t.texture; } renderer.setRenderTarget(old); mt.dispose(); }
      if (u.uFine.value) return; const t = new THREE.WebGLRenderTarget(512, 512, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, anisotropy: few ? 4 : 8 });
      quad.material = new THREE.ShaderMaterial({ vertexShader: QUAD_VS, fragmentShader: FINE_FS, depthTest: false, depthWrite: false, toneMapped: false }); const old = renderer.getRenderTarget(); renderer.setRenderTarget(t); renderer.render(box, eye); renderer.setRenderTarget(old); quad.material.dispose(); u.uFine.value = t.texture;
      const c = new THREE.WebGLRenderTarget(1024, 128, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter }); L.castRT = c; u.uCast.value = c.texture;
    },
    /* 機体を真上から見た形を、影のために焼いておく(機種ごとに1回) */
    cell: {}, order: [],
    shape(c) {
      if (L.cell[c.id] !== undefined || !L.castRT) return L.cell[c.id]; let n = L.order.length; if (n >= 8) { n = 7; delete L.cell[L.order[7]]; L.order.length = 7; } L.order[n] = c.id; L.cell[c.id] = n;
      const P = AIRCRAFT[c.id], r = Math.max(P.len, P.b) * .5 * 1.5, s = new THREE.Scene(), cam_ = new THREE.OrthographicCamera(-r, r, r, -r, 0, 60), white = L.white || (L.white = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, toneMapped: false })); cam_.position.set(0, 30, 0); cam_.up.set(0, 0, -1); cam_.lookAt(0, 0, 0);
      c.root.traverse(o => { if (!o.isMesh || !o.userData.node || o.userData.node === 'glass' || o.userData.node === 'blades') return; const m = new THREE.Mesh(o.geometry === c.bare ? c.kit.geo.main : o.geometry, white); m.matrixAutoUpdate = false; if (o.parent !== c.root) m.matrix.makeTranslation(o.parent.position.x + o.position.x, o.parent.position.y + o.position.y, o.parent.position.z + o.position.z); m.frustumCulled = false; s.add(m); });
      const t = L.castRT, old = renderer.getRenderTarget(), auto = renderer.autoClear, col = renderer.getClearColor(new THREE.Color()), al = renderer.getClearAlpha(); renderer.autoClear = false; t.viewport.set(n * 128, 0, 128, 128); t.scissor.set(n * 128, 0, 128, 128); t.scissorTest = true; renderer.setRenderTarget(t); renderer.setClearColor(0, 1); renderer.clear(true, false, false); renderer.render(s, cam_); renderer.setRenderTarget(old); renderer.autoClear = auto; renderer.setClearColor(col, al); L.size[c.id] = r; return n;
    }, size: {},
    /* 近くを低く飛ぶ機体の影を、最大4機まで */
    marks(list, eye) {
      let n = 0; const M = u.uMark.value; for (const [o, v, c] of list) { if (n > 3) break; const h = v.pos[1] - Math.max(0, groundAt(v.pos[0], v.pos[2])), d = h / Math.max(.05, SUN.y); if (d > 1500) continue; const i = L.shape(c); if (i === undefined) continue; const r = L.size[c.id]; M[n * 3].set(v.pos[0], v.pos[1], v.pos[2], r); M[n * 3 + 1].set(v.n[0], v.n[1], v.n[2], .92 * smooth((1500 - d) / 900)); M[n * 3 + 2].set(v.r[0], v.r[1], v.r[2], i); n++; }
      u.uMarks.value = n;
    },
    /* 岸までの距離(m、海は負)。海かどうかの見分けに使う */
    shore(x, z) { const f = v => { v = ((v % 2) + 2) % 2; return v > 1 ? 2 - v : v; }, i = Math.min(N - 1, f((x + MAP) / (2 * MAP)) * N | 0), j = Math.min(N - 1, f((z + MAP) / (2 * MAP)) * N | 0); return (G[j * N + i] - 128) * 4; },
    /* その場所の土地 [林, 田畑, 町]。衛星画像を 80m 四方に縮めた物から */
    soil(x, z) {
      if (!L.land) { const n = 360, c = document.createElement('canvas'); c.width = c.height = n; const q = c.getContext('2d', { willReadFrequently: true }); q.drawImage(shared.uNear.value.image, 0, 0, n, n); L.land = q.getImageData(0, 0, n, n).data; }
      const n = 360, i = Math.floor((x + NEAR) / (2 * NEAR) * n), j = Math.floor((z + NEAR) / (2 * NEAR) * n); if (i < 0 || j < 0 || i >= n || j >= n) return [.6, .3, 0]; const o = (j * n + i) * 4, [r, g, b] = [0, 1, 2].map(k => ((L.land[o + k] / 255 + .055) / 1.055) ** 2.4), G_ = (g - Math.max(r, b)) / Math.max(g, .02), w = 1 - b / Math.max(r, g, .02), s = (a, b, v) => smooth((v - a) / (b - a));
      return [s(.14, .26, G_) * (1 - s(.42, .56, g)), (1 - s(.12, .24, G_)) * s(.14, .24, w), (1 - s(.04, .12, G_)) * (1 - s(.15, .24, w)) * s(.14, .28, g)];
    },
    /* 戦いの途中で止まらないよう、影の形と土地の色の表は、表紙や選ぶ画面のうちに1コマに1つずつ作っておく */
    prep() { if (!L.castRT || (L.wait_ = (L.wait_ || 0) + 1) < 30) return; if (!L.land) return void L.soil(0, 0); for (const k of ['me', 'foe', 'ward']) if (craft[k] && L.cell[craft[k].id] === undefined && AIRCRAFT[craft[k].id]) return void L.shape(craft[k]); },
    /* 出撃の幕の間に、自分と相手の影の形を済ませる */
    ready() { if (L.castRT) for (const k of ['me', 'foe']) if (craft[k] && AIRCRAFT[craft[k].id]) L.shape(craft[k]); },
    look(eye) { const a = eye.y - Math.max(0, groundAt(eye.x, eye.z)); u.uLow.value = smooth((1500 - a) / 600); return a; }
  };
  return L;
}
