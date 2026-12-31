'use strict';
/* ==================================================================
   画面の仕上げ
   景色(空・海・地面・雲・煙)と機体を別々の絵に描き、別々に明るさを整えてから重ねる。機体は画面の細かさのまま、縁を4つの点で平均して描くので、明るい空や雲の前でも輪郭が崩れない
   景色だけを先にぼかしたり粗くしたりできるので、流れる景色が機体の縁に混ざることもない
   品質は4段。端末の速さを測って選び、遅ければ景色の細かさから下げる(game.js)
   px: 画面と機体の点の数の上限  wpx: 景色の点の数の上限  msaa, edge: 景色と機体の縁の点の数  cloud: 景色に対する雲の細かさ
   ================================================================== */
const LEVELS = [
  { name: $t('post_1'), px: 1.2e6, wpx: .72e6, msaa: 0, edge: 2, cloud: .30, steps: 26, near: 0, rays: 0, bloom: 4, shadow: 0, town: 0 },
  { name: $t('post_2'), px: 2.2e6, wpx: 1.35e6, msaa: 2, edge: 4, cloud: .3334, steps: 36, near: 1, rays: 1, bloom: 5, shadow: 1024, town: 1 },
  { name: $t('post_3'), px: 3.4e6, wpx: 2.2e6, msaa: 4, edge: 4, cloud: .40, steps: 48, near: 1, rays: 1, bloom: 6, shadow: 2048, town: 2 },
  { name: $t('post_4'), px: 5.4e6, wpx: 3.6e6, msaa: 4, edge: 4, cloud: .50, steps: 72, near: 1, rays: 1, bloom: 6, shadow: 2048, town: 2 }
];
const CRAFT = 3;                               // 機体・ミサイル・破片・題の字を描く層。0 は景色と、地面や海にある物
const SAFE_GLSL = 'vec3 safe(vec3 c){ return c.r>=0.&&c.g>=0.&&c.b>=0.&&c.r<9e4&&c.g<9e4&&c.b<9e4?min(c,vec3(400.)):vec3(0.); }\n';
const QUAD_VS = 'varying vec2 vU; void main(){ vU=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }';
const RAY_GLSL = `
uniform mat4 uIP,uCW; uniform vec3 uEye,uFwd; uniform vec2 uNF; uniform highp sampler2D uDepth;
#define cameraPosition uEye
vec3 rayDir(vec2 uv){ vec4 v=uIP*vec4(uv*2.-1.,1.,1.); return normalize(mat3(uCW)*(v.xyz/v.w)); }
float farOf(float d,vec3 rd){ return d>=1.?2e5:(uNF.x*uNF.y)/((uNF.y-uNF.x)*(1.-d)+uNF.x)/max(.05,dot(rd,uFwd)); }
`;
const CLOUD_GLSL = `
uniform sampler3D uVol,uLit,uDet;
const float TILE=${CV.L}.;
#define YB (${CV.B}.+uCl.x)
#define YT (${CV.T}.+uCl.x)
float shell(vec3 p){ float e=textureLod(uVol,vec3(p.x/TILE,(p.y-YB)/(YT-YB),p.z/TILE),0.).r*255.-100.; return e*(e<0.?3.2:10.)+uCl.y; }
float bumpy(vec3 p,float s,float m){                  // m: 雲の1点の幅(m)。点より細かいこぶは足さない
  vec2 a=textureLod(uDet,p/1180.,log2(max(1.,m/16.))).rg; s+=(.50-a.r)*215.+(.52-a.g)*58.;
  if(m<20.){ vec2 b=textureLod(uDet,p/287.+.31,log2(max(1.,m/4.2))).rg; b.r=1.-b.r; s+=((b.r*b.r-.32)*112.+(.52-b.g)*34.)*(1.-smoothstep(5.,20.,m)); }
  return s+max(0.,1370.+uCl.x-p.y)*.55; }
${WX_CLOUD}`;

function makePost(renderer) {
  const gl = renderer.getContext(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const quad = new THREE.Mesh(tri); quad.frustumCulled = false; const box = new THREE.Scene(); box.add(quad); box.matrixWorldAutoUpdate = false;
  const pass = (m, to, keep) => { quad.material = m; renderer.setRenderTarget(to); renderer.autoClear = false; if (!keep && to) { /* 全面を塗るので消さない */ } renderer.render(box, cam); };
  const mat = (fs, u, o = {}) => new THREE.ShaderMaterial({ vertexShader: QUAD_VS, fragmentShader: fs, uniforms: u, depthTest: false, depthWrite: false, toneMapped: false, ...o });
  const rt = (w, h, o = {}) => { const t = new THREE.WebGLRenderTarget(Math.max(1, Math.round(w)), Math.max(1, Math.round(h)), { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, generateMipmaps: false, ...o }); return t; };
  let Q = LEVELS[2], w = 0, h = 0, ow = 0, oh = 0, T = {}, frame = 0, hist = 0, fresh = true;      // w, h: 景色の点の数  ow, oh: 画面の点の数
  const ray = { uIP: { value: new THREE.Matrix4() }, uCW: { value: new THREE.Matrix4() }, uEye: { value: new THREE.Vector3() }, uFwd: { value: new THREE.Vector3() }, uNF: { value: new THREE.Vector2() }, uDepth: { value: null } }, last = new THREE.Matrix4(), now = new THREE.Matrix4(), eye0 = new THREE.Vector3();
  const vol = { uVol: { value: null }, uLit: { value: null }, uDet: { value: null } };
  const cU = { ...airU, ...ray, ...vol, uRes: { value: new THREE.Vector2() }, uJit: { value: new THREE.Vector3() }, uHole: { value: new THREE.Vector4() }, uIn: { value: new THREE.Vector3() }, uPix: { value: .0015 } };      // uHole: 訓練の図で、2機の手前と奥にかかる雲を取り除く範囲(中心と半径)
  const cloudFs = q => FIFTY ? PEAKS.seaFs(q) : `precision highp float; ${RAY_GLSL} ${SKY_GLSL} ${CLOUD_GLSL}
    uniform vec2 uRes; uniform vec3 uJit; uniform vec4 uHole; uniform float uPix; uniform vec3 uIn; varying vec2 vU;
    float cR=0.; float hole(vec3 p){ float k=cR>1.?smoothstep(cR*.50,cR,distance(p,uEye)):1.; if(uHole.w<1.) return k; vec3 c=uHole.xyz-uEye; float h=max(dot(p-uEye,c)/dot(c,c),0.),R=uHole.w*max(.35,h)*(1.+1.4*textureLod(uDet,normalize(p-uEye)*.55+.31,0.).r); return min(k,smoothstep(R,R*1.5,distance(p,uEye+c*h))); }
    float hg(float c,float g){ return .0795775*(1.-g*g)/pow(1.+g*g-2.*g*c,1.5); }
    void main(){
      vec2 uv=(gl_FragCoord.xy+uJit.xy)/uRes; vec3 rd=rayDir(uv),ro=uEye; vec2 e=.27/uRes; cR=uCl.z; if(uCl.w<1.&&uWx.x>0.) cR=max(cR,440.*smoothstep(45.,-15.,wxDeck(ro)));
      float z=max(max(texture2D(uDepth,vU+e).r,texture2D(uDepth,vU-e).r),max(texture2D(uDepth,vU+vec2(e.x,-e.y)).r,texture2D(uDepth,vU+vec2(-e.x,e.y)).r));
      float fz=farOf(z,rd),far=min(fz,52000.),y0=uWx.x>0.?min(YB+90.,uWx.y-260.):YB+90.,y1=YT-60.,a=(y0-ro.y)/rd.y,b=(y1-ro.y)/rd.y; if(abs(rd.y)<1e-4){ a=ro.y<y1&&ro.y>y0?-1.:9e5; b=9e5; }
      float t=max(cR*.5,min(a,b)),t1=min(far,max(a,b)); gl_FragColor=vec4(0.,0.,1.,6e4); if(t>=t1) return;
      float j=fract(52.9829189*fract(dot(gl_FragCoord.xy+uJit.z*5.588238,vec2(.06711056,.00583715))));
      float mu=dot(rd,uSun),T=1.,S=0.,A=0.,dm=0.,dw=0.,ph1=hg(mu,.72)*1.0+hg(mu,-.20)*.35,ph2=hg(mu,.35)*.8+.022,first=1.,lift=mix(2.1,1.,smoothstep(.34,.64,uSun.y)); t+=j*min(60.,t*.012+10.);      // lift: 日が低いと、照り返しと空の明るさが影の側へ回りこむ

      for(int i=0;i<${q.steps};i++){
        if(t>=t1||T<.025) break; vec3 p=ro+rd*t; p.y+=dot(p.xz-ro.xz,p.xz-ro.xz)/12742000.; float st=max(14.,t*.0115),s=shell(p),wd=1e4,go=s-134.; if(uRh.w>0.){ wd=wxNimb(p); go=min(go,wd-134.); } if(uWx.x>0.){ float k=wxDeck(p),q=p.y-uWx.z-470.*uCl.w; wd=min(wd,k); go=min(go,max(k-134.,q/max(-rd.y,.004))); } bool wx=wd<s; s=min(s,wd);      // wx: 天気の雲(蓋と雨雲)
        if(s>150.){ t+=max(go,st); continue; }      // go: 蓋の上を飛ぶ時は、視線が蓋に届く所まで一度に進む
        float m=t*uPix; s=wx?wxBump(p,s,m):bumpy(p,s,m); if(m<4.8&&abs(s)<46.){ vec2 c=textureLod(uDet,p/83.+.17,log2(max(1.,m/1.3))).rg; c.r=1.-c.r; s+=((c.r*c.r-.32)*42.+(.52-c.g)*14.)*(1.-smoothstep(1.4,4.8,m)); } float soft=(9.+t*.0036)*(wx?mix(2.6,1.,uCl.w):1.);
        if(s<soft){
          st=max(7.,t*.0062)*(T<.45?1.7:1.); if(first>.5){ first=0.; t-=st*.6*j; }
          float d=smoothstep(soft,-soft,s)*mix(.55,1.,wx?1.:smoothstep(1350.,1900.,p.y-uCl.x))*hole(p),tr=exp(-d*.062*st); vec2 l=textureLod(uLit,vec3(p.x/TILE,(p.y-YB)/(YT-YB),p.z/TILE),0.).rg;
          float tau=-log(max(l.r,.004))/.15;
          ${q.near ? 'vec3 q=p+uSun*58.; float sl=bumpy(q,shell(q),m*1.23),rim=clamp((sl-s)/58.*.62+.42,0.,1.); tau+=(1.-rim)*3.4;' : 'tau+=.9*smoothstep(0.,-80.,s);'}
          if(wx){ bool dk=uWx.x>0.&&p.y<uWx.z+500.; float hi=dk?uWx.z:uWs.z,lo=dk?uWx.y:uRh.x,h=clamp((p.y-lo)/(hi-lo),0.,1.); tau=dk?max(0.,(hi-p.y)/uCl.w+60.)/max(uSun.y,.30)*.020+(1.-smoothstep(-40.,40.,wxDeck(p+uSun*150.)))*1.2:clamp(-wxNimb(p+uSun*330.)/70.,0.,7.)+clamp(-wxNimb(p+uSun*110.)/60.,0.,3.)+(1.-h)*2.2; ${q.near ? 'vec3 q=p+uSun*58.; tau+=(1.-clamp((wxBump(q,dk?wxDeck(q):wxNimb(q),m*1.23)-s)/58.*.62+.42,0.,1.))*2.6;' : ''} l.g=dk?mix(.62*wxThin(p),1.2,h*h)/mix(.42,1.,smoothstep(1300.,2500.,p.y-uCl.x)):mix(.20,1.05,smoothstep(.02,.95,h)); }
          float low=wx?0.:smoothstep(-.02,.20,rd.y)*(1.-smoothstep(1500.,2400.,p.y-uCl.x)); if(low>.01) low*=(.62+.95*textureLod(uDet,p/780.+.6,1.).r)*(1.-.55*uNight);      // low: 下から見上げた時の底。海と地面の照り返しと、雲を抜けてきた光で、黒く沈まない
          float lit=(wx&&uCl.w<1.?mix(1.,.66,smoothstep(.22,.50,uSun.y)):1.)*(exp(-tau)*ph1*1.55+exp(-tau*.34)*ph2*1.75+exp(-tau*.085)*.018+low*.0095),w=(1.-tr)*T;
          S+=w*lit; A+=w*max(l.g*mix(wx&&uWx.x<=0.?1.:.42,1.,smoothstep(1300.,2500.,p.y-uCl.x))*mix(1.,.50,smoothstep(12.,-60.,s)),wx?.05:.20+.22*low)*lift; dm+=w*t; dw+=w; T*=tr; t+=st;
        } else t+=max(s*(wx?.62/max(uCl.w,.30):.62),st*.8);
      }
      if(uWx.x>0.&&uCl.w>.99&&T>.03&&rd.y<0.&&ro.y>uWx.z+60.&&(t<t1||fz>51900.)){      // 歩幅が尽きて届かなかった遠くの蓋。面として足し、水平線まで雲海を続ける
        float h=ro.y-uWx.z,D=rd.y*rd.y-h/3185500.; if(D>0.){ float g=2.*h/(sqrt(D)-rd.y); vec2 q=wxFold(ro.xz+rd.xz*g); float h2=h-q.x*640.-q.y*300.,D2=rd.y*rd.y-h2/3185500.; if(h2>0.&&D2>0.) g=2.*h2/(sqrt(D2)-rd.y);
          if(g>t+400./min(rd.y,-.004)&&g<fz){ vec3 p=ro+rd*g; p.y+=dot(p.xz-ro.xz,p.xz-ro.xz)/12742000.; float m=g*uPix; p.y-=wxBump(p,wxDeck(p),m); float k=smoothstep(10.,-50.,wxDeck(p-vec3(0.,120.,0.)))*hole(p)*T,y=clamp((p.y-uWx.y)/(uWx.z-uWx.y),0.,1.); vec3 e=p+uSun*58.;
            float tau=max(0.,uWx.z-p.y+60.)/max(uSun.y,.30)*.020+(1.-smoothstep(-40.,40.,wxDeck(p+uSun*150.)))*1.2+(1.-clamp(wxBump(e,wxDeck(e),m*1.23)/58.*.62+.42,0.,1.))*2.6;
            S+=k*(exp(-tau)*ph1*1.55+exp(-tau*.34)*ph2*1.75+exp(-tau*.085)*.018); A+=k*mix(.62*wxThin(p),1.2,y*y)*.88*lift; dm+=k*max(g,t); dw+=k; T-=k; } } }
      if(uIn.x+uIn.y>.01){ float q=uIn.y*(1.-T),f=0.,r=70.; S=mix(S,max(S,.052),q); A=mix(A,max(A,.50),q); q=uIn.z*(1.-T); S=mix(S,max(S,.034),q); A=mix(A,min(A,.55),q); for(int i=0;i<4;i++){ float u=r*(.86+.28*j); if(u>far) break; vec3 p=ro+rd*u; vec2 c=textureLod(uDet,p/(r*1.7+90.)+float(i)*.37,0.).rg; f+=((c.r-.45)+(c.g-.5)*.5)*(i==0?.7:1.); r*=1.75; } f=clamp(f*uIn.x,-.6,.8); S*=1.+f*.85; A*=1.+f*.55; }      // uIn: 雲の中を飛んでいる(x)。そばを流れていく切れ端のむら。浮かぶ雲の中(y)は、日の光が回りこんで明るい。雨雲や蓋の上のほう(z)は、青みを抜いて灰色に寄せる
      T=T<.03?0.:T; gl_FragColor=vec4(S,A,T,dw>.002?dm/dw:6e4);
    }`;
  let cloudM = null;
  const tU = { ...ray, uNew: { value: null }, uOld: { value: null }, uPrev: { value: last }, uRes: cU.uRes, uKeep: { value: 0 } };
  const tempM = mat(`precision highp float; ${RAY_GLSL} uniform sampler2D uNew,uOld; uniform mat4 uPrev; uniform vec2 uRes; uniform float uKeep; varying vec2 vU;
    void main(){ vec2 e=1./uRes; vec4 c=texture2D(uNew,vU),lo=c,hi=c,m=c; float z=c.w;
      for(int i=0;i<8;i++){ vec2 o=vec2(i<3?-1.:i<5?0.:1.,i==0||i==3||i==5?-1.:i==1||i==6?0.:1.); vec4 s=textureLod(uNew,vU+o*e,0.); lo=min(lo,s); hi=max(hi,s); m+=s; z=min(z,s.w); } m/=9.;
      vec3 rd=rayDir(vU),p=uEye+rd*min(z,45000.); vec4 q=uPrev*vec4(p,1.); vec2 u=q.xy/q.w*.5+.5; float ok=step(0.,min(min(u.x,u.y),min(1.-u.x,1.-u.y)))*step(0.,q.w)*uKeep;
      vec4 h=texture2D(uOld,u); vec3 pad=(hi.xyz-lo.xyz)*.12; h.xyz=clamp(h.xyz,lo.xyz-pad,hi.xyz+pad); gl_FragColor=vec4(mix(c.xyz,h.xyz,.90*ok),c.w>5e4?z:c.w); }`, tU);
  /* 雲の奥行きと透け具合をならした物。雲は1点ごとに少しずつ違う深さで調べるので、そのまま使うと、雲の中の煙や炎や機体に網の目が出る */
  const mU = { uCloud: { value: null }, uRes: cU.uRes };
  const mistM = mat(`precision highp float; uniform sampler2D uCloud; uniform vec2 uRes; varying vec2 vU;
    void main(){ float T=0.,d=0.,w=0.; for(int i=0;i<16;i++){ vec4 k=textureLod(uCloud,vU+(vec2(float(i%4),float(i/4))-1.5)/uRes,0.); float q=1.001-k.z; T+=k.z; d+=min(k.w,6e4)*q; w+=q; } gl_FragColor=vec4(0.,0.,T/16.,d/w); }`, mU);
  /* 雲の色。空気の霞と明かりをここで1度だけ計算し、景色にも機体にも同じ物を重ねる。rgb: 色  a: 後ろの景色が透ける割合 */
  const nU = { ...airU, ...ray, uCloud: { value: null } };
  const tintM = mat(`precision highp float; ${RAY_GLSL} ${SKY_GLSL} uniform sampler2D uCloud; varying vec2 vU;
    void main(){ vec4 k=texture2D(uCloud,vU); if(k.z>.9985){ gl_FragColor=vec4(0.,0.,0.,1.); return; } vec3 rd=rayDir(vU),p=uEye+rd*min(k.w,${FIFTY ? '110000.' : '50000.'}),L=airLoss(uEye,p),b=(uTopSky*.92+uTopE*uSun.y*vec3(.050,.066,.074))*.318; if(uWx.x>0.) b=mix(b,uWc*2.05,uWx.x*(1.-smoothstep(uWx.y,uWx.z,p.y))); vec3 c=uTopSun*k.x+b*k.y; if(uFl.w>0.){ vec3 q=(uFl.xyz-p)/${FIFTY ? 'vec3(420.,380.,420.)' : 'vec3(1100.,700.,1100.)'}; c+=${FIFTY ? 'vec3(5.6,2.5,.85)' : 'vec3(2.6,3.0,4.2)'}*uFl.w/(.12+dot(q,q)); }
      for(int i=0;i<2;i++) if(uLamp[i].w>0.){ vec3 q=uLamp[i].xyz-p; c+=uLampC[i]*(1.-k.z)*.22/(dot(q,q)+uLamp[i].w+2500.); } c=c*L+hazeColor(rd)*(1.-L)*(1.-k.z); vec4 x=wxTo(p); gl_FragColor=vec4(c*x.a+x.rgb*(1.-k.z),k.z); }`, nU);
  /* 雲を景色に重ねる。粗い雲の絵は4点をなめらかに混ぜて広げ、山の稜線は隣の画素とも奥行きを見くらべて、縁を平均する */
  const VEIL_GLSL = `uniform sampler2D uTint,uCloud; uniform vec2 uRes;
    vec4 veil(vec2 u){ vec2 p=u*uRes-.5,f=fract(p); p=floor(p); vec2 w0=(1.-f)*(1.-f)*(1.-f)/6.,w1=(4.-6.*f*f+3.*f*f*f)/6.,w3=f*f*f/6.,w2=1.-w0-w1-w3,g0=w0+w1,g1=w2+w3,a=(p+w1/g0-.5)/uRes,b=(p+1.5+w3/g1)/uRes;
      return (texture2D(uTint,a)*g0.x+texture2D(uTint,vec2(b.x,a.y))*g1.x)*g0.y+(texture2D(uTint,vec2(a.x,b.y))*g0.x+texture2D(uTint,b)*g1.x)*g1.y; }`;
  const oU = { ...ray, uScene: { value: null }, uTint: { value: null }, uCloud: { value: null }, uRes: cU.uRes, uPx: { value: new THREE.Vector2() } };
  const overM = mat(`precision highp float; ${SAFE_GLSL} ${RAY_GLSL} ${VEIL_GLSL} uniform sampler2D uScene; uniform vec2 uPx; varying vec2 vU;
    void main(){ vec3 c=safe(texture2D(uScene,vU).rgb); vec4 k=veil(vU);
      if(k.a<.998){ vec3 rd=rayDir(vU); float d=texture2D(uCloud,vU).w,f=0.; for(int i=0;i<5;i++){ vec2 e=i==0?vec2(0.):i==1?vec2(uPx.x,0.):i==2?vec2(-uPx.x,0.):i==3?vec2(0.,uPx.y):vec2(0.,-uPx.y); f+=(i==0?.4:.15)*smoothstep(.62,1.12,farOf(texture2D(uDepth,vU+e).r,rd)/d); } c=c*mix(1.,k.a,f)+k.rgb*f; }
      gl_FragColor=vec4(c,1.); }`, oU);
  /* 流れる景色。カメラの動きと、進む先を中心に端ほど強い流れ。半分の細かさで、長い歩幅と短い歩幅の2回に分けてならすので、粒が立たない。a: どれだけ混ぜるか */
  const bU = { ...ray, uScene: { value: null }, uPrev: { value: last }, uK: { value: 0 }, uRush: { value: new THREE.Vector3(.5, .5, 0) }, uA: { value: new THREE.Vector2(1, 1) }, uPx: { value: new THREE.Vector2() }, uStep: { value: 1 } };
  const blurM = mat(`precision highp float; ${SAFE_GLSL} ${RAY_GLSL} uniform sampler2D uScene; uniform mat4 uPrev; uniform float uK,uStep; uniform vec3 uRush; uniform vec2 uA,uPx; varying vec2 vU;
    void main(){ vec3 rd=rayDir(vU); float z=farOf(texture2D(uDepth,vU).r,rd); vec4 q=uPrev*vec4(uEye+rd*min(z,60000.),1.); vec2 v=(vU-(q.xy/q.w*.5+.5))*uK*smoothstep(25.,90.,z); v*=min(1.,.030/max(length(v),1e-5)); vec2 d=vU-uRush.xy; v+=d*uRush.z*smoothstep(.22,1.,length(d*uA));
      float L=length(v/uPx); if(L<1.6){ gl_FragColor=vec4(texture2D(uScene,vU).rgb,0.); return; } vec3 c=vec3(0.); for(int i=0;i<8;i++) c+=min(safe(textureLod(uScene,vU+v*uStep*((float(i)+.5)/8.-.5),0.).rgb),vec3(12.)); gl_FragColor=vec4(c/8.,smoothstep(1.6,6.,L)); }`, bU);
  /* 機体を描く前に、景色の奥行きを写しておく。山の陰に入った機体は、ここで自然に隠れる。遠い機体は大きめに描くので、遠いほど景色を少し奥へ下げて、海や尾根に食い込まないようにする */
  const zU = { uDepth: ray.uDepth, uNF: ray.uNF }, hold = new THREE.Mesh(tri, new THREE.ShaderMaterial({ uniforms: zU, vertexShader: QUAD_VS, fragmentShader: `precision highp float; uniform highp sampler2D uDepth; uniform vec2 uNF; varying vec2 vU; void main(){ float d=texture2D(uDepth,vU).r,k=uNF.x/(uNF.y-uNF.x),z=uNF.x*uNF.y/((uNF.y-uNF.x)*(1.-d)+uNF.x); gl_FragDepth=clamp(1.-((1.-d+k)/(1.+.07*smoothstep(500.,2600.,z))-k),0.,1.); gl_FragColor=vec4(0.); }`, depthTest: true, depthFunc: THREE.AlwaysDepth, depthWrite: true, colorWrite: false, toneMapped: false }));
  hold.frustumCulled = false; hold.renderOrder = -1e6; hold.layers.set(CRAFT); hold.visible = false; hold.matrixAutoUpdate = false;
  /* 機体の前を通る煙と炎。機体の絵の上へ、機体のある所にだけ重ねる(背景の側にはもう描いてある) */
  const ATOP = { blendSrc: THREE.DstAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }, KEYS = Object.keys(ATOP);
  /* にじみ:半分ずつ縮めて、広げながら足し戻す。最初の1回で景色と機体を合わせる */
  const crU = { uCraft: { value: null }, uCraftZ: { value: null } }, pitU = { uPit: { value: null }, uPk: { value: 0 } };      // uPit: 操縦席の絵。枠や計器板が太陽を隠している間は、まぶしさを出さない
  const dU = { ...crU, ...pitU, uT: { value: null }, uP: { value: new THREE.Vector2() } }, down = first => mat(`${SAFE_GLSL} uniform sampler2D uT,uCraft,uPit; uniform float uPk; uniform vec2 uP; varying vec2 vU;
    vec3 g(float x,float y){ vec2 u=vU+vec2(x,y)*uP; vec3 c=safe(texture2D(uT,u).rgb); ${first ? 'vec4 p=texture2D(uCraft,u); c=c*(1.-p.a)+min(safe(p.rgb),vec3(40.)); if(uPk>.5){ vec4 q=texture2D(uPit,u); c=c*(1.-q.a)+safe(q.rgb); }' : ''} return c; } float w(vec3 c){ return ${first ? '1./(1.+dot(c,vec3(.25,.5,.25))*.35)' : '1.'}; }
    void main(){ vec3 a=g(-2.,-2.),b=g(0.,-2.),c=g(2.,-2.),d=g(-2.,0.),e=g(0.,0.),f=g(2.,0.),h=g(-2.,2.),i=g(0.,2.),j=g(2.,2.),k=g(-1.,-1.),l=g(1.,-1.),m=g(-1.,1.),n=g(1.,1.);
      vec3 q0=(k+l+m+n)*.25,q1=(a+b+d+e)*.25,q2=(b+c+e+f)*.25,q3=(d+e+h+i)*.25,q4=(e+f+i+j)*.25; float w0=w(q0)*.5,w1=w(q1)*.125,w2=w(q2)*.125,w3=w(q3)*.125,w4=w(q4)*.125;
      gl_FragColor=vec4((q0*w0+q1*w1+q2*w2+q3*w3+q4*w4)/(w0+w1+w2+w3+w4),1.); }`, dU), downA = down(1), downB = down(0);
  const uU = { uT: { value: null }, uP: { value: new THREE.Vector2() }, uK: { value: 1 } };
  const upM = mat(`uniform sampler2D uT; uniform vec2 uP; uniform float uK; varying vec2 vU; vec3 g(float x,float y){ return texture2D(uT,vU+vec2(x,y)*uP).rgb; }
    void main(){ gl_FragColor=vec4((g(0.,0.)*4.+(g(-1.,0.)+g(1.,0.)+g(0.,-1.)+g(0.,1.))*2.+g(-1.,-1.)+g(1.,-1.)+g(-1.,1.)+g(1.,1.))/16.*uK,1.); }`, uU, { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor });
  /* 日差しの筋:空の明るい所だけを取り出し、太陽の方向へ引き伸ばす */
  const sunU = { uS: { value: new THREE.Vector3() } };
  const maskM = mat(`uniform sampler2D uCloud,uPit,uCraft; uniform float uPk; uniform highp sampler2D uDepth; uniform vec3 uS; uniform vec2 uA; varying vec2 vU; void main(){ float o=step(.99999,texture2D(uDepth,vU).r)*texture2D(uCloud,vU).z*(1.-texture2D(uCraft,vU).a); if(uPk>.5) o*=1.-smoothstep(.55,.98,texture2D(uPit,vU).a); vec2 d=(vU-uS.xy)*uA; gl_FragColor=vec4(vec3(o*(exp(-dot(d,d)*9.)+.22*exp(-dot(d,d)*1.3))),1.); }`, { ...pitU, ...crU, uCloud: oU.uCloud, uDepth: ray.uDepth, uS: sunU.uS, uA: bU.uA });
  const rayU = { uT: { value: null }, uS: sunU.uS, uK: { value: 1 } }, rayM = mat(`uniform sampler2D uT; uniform vec3 uS; uniform float uK; varying vec2 vU; void main(){ vec2 d=(uS.xy-vU)*uK; float s=0.,w=0.; for(int i=0;i<10;i++){ float t=float(i)/10.,q=1.-t*.55; s+=textureLod(uT,vU+d*t,0.).r*q; w+=q; } gl_FragColor=vec4(vec3(s/w),1.); }`, rayU);
  /* 最後の1枚。景色・機体・操縦席を、それぞれ目に見える明るさに直してから重ねる(明るい空との境でも、縁の平均が正しく効く) */
  const fU = { uStar: { value: 0 }, uHue: { value: new THREE.Vector3(1, 1, 1) }, uNight: airU.uNight, uNF: ray.uNF, ...pitU, ...crU, uScene: { value: null }, uMo: { value: null }, uMk: { value: 0 }, uBloom: { value: null }, uTiny: { value: null }, uRays: { value: null }, uTint: oU.uTint, uCloud: oU.uCloud, uRes: cU.uRes, uDepth: ray.uDepth, uS: sunU.uS, uA: bU.uA, uSunK: { value: new THREE.Vector4() }, uGh: { value: 1 }, uExp: { value: 1 }, uT: { value: 0 }, uWet: { value: 0 }, uFlow: { value: new THREE.Vector2(0, 1) }, uLook: { value: new THREE.Vector4(1, 1, 1, 1) }, uDazzle: { value: new THREE.Vector4(0, 0, 1, 1) }, uWd: { value: new THREE.Vector3() }, uPix: { value: new THREE.Vector2() }, uWarp: { value: null }, uWk: { value: 0 } };
  const lastM = new THREE.ShaderMaterial({
    uniforms: fU, depthTest: false, depthWrite: false, toneMapped: false,
    vertexShader: `uniform sampler2D uTiny,uCloud,uPit,uCraft; uniform float uPk; uniform highp sampler2D uDepth; uniform vec3 uS; varying vec2 vU; varying float vE,vSun;
      void main(){ vU=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); float s=0.; for(int j=0;j<4;j++) for(int i=0;i<5;i++){ vec3 c=textureLod(uTiny,vec2(.1+.2*float(i),.125+.25*float(j)),0.).rgb; s+=log(.02+dot(min(c,vec3(3.)),vec3(.25,.6,.15))); } vE=exp(s/20.);
        float o=0.; if(uS.z>0.){ for(int i=0;i<9;i++){ vec2 q=clamp(uS.xy+vec2(float(i%3)-1.,float(i/3)-1.)*.006,.002,.998); o+=step(.99999,textureLod(uDepth,q,0.).r)*textureLod(uCloud,q,0.).z*(1.-textureLod(uCraft,q,0.).a)*(uPk>.5?1.-smoothstep(.55,.98,textureLod(uPit,q,0.).a):1.); } vec2 m=smoothstep(vec2(-.35),vec2(.03),uS.xy)*smoothstep(vec2(1.35),vec2(.97),uS.xy); o*=m.x*m.y/9.; } vSun=o; }`,
    fragmentShader: `precision highp float; uniform sampler2D uScene,uMo,uBloom,uRays,uWarp,uCraft,uPit; uniform highp sampler2D uCraftZ; uniform float uWk,uMk,uStar; uniform vec3 uS,uWd; uniform vec2 uA,uFlow,uPix,uNF; uniform vec4 uSunK,uLook; uniform float uGh,uPk,uExp,uT,uWet,uNight; uniform vec3 uHue; uniform vec4 uDazzle; varying vec2 vU; varying float vE,vSun; ${VEIL_GLSL}
      vec3 curve(vec3 x){ const float a=1.02,m=.235,l=.38,c=1.22,b=0.; const float l0=((1.-m)*l)/a,L0=m-m/a,S0=m+l0,S1=m+a*l0,C2=(a)/(1.-S1); vec3 w0=1.-smoothstep(vec3(0.),vec3(m),x),w2=step(vec3(m+l0),x),w1=1.-w0-w2; return pow(max(x,0.)/m,vec3(c))*m*w0+(m+a*(x-m))*w1+(1.-(1.-S1)*exp(-C2*(x-S0)))*w2; }
      float hash(vec2 p){ p=fract(p*vec2(443.897,441.423)); p+=dot(p,p.yx+19.19); return fract((p.x+p.y)*p.x); }
      vec3 drops(vec2 u,float k){                 // 雲を抜けた時の水滴。xy:ずれ z:光
        vec3 o=vec3(0.); for(int l=0;l<2;l++){ float s=l==0?15.:27.; vec2 p=u*uA*s+uFlow*uT*(l==0?.35:.8)*k,i=floor(p),f=fract(p)-.5; float h=hash(i+float(l)*17.),r=(.10+.24*h)*smoothstep(1.-k*.55,1.,fract(h*7.13)+.12); vec2 c=vec2(hash(i+3.1),hash(i+7.7))-.5; vec2 d=f-c*.5; d.y*=.72; float q=length(d); if(q<r){ vec2 n=d/r; o.xy+=n*(.018+.02*h)*smoothstep(r,r*.3,q); o.z+=smoothstep(.55,.95,dot(n,normalize(vec2(.5,.8))))*.5; } } return o; }
      ${SAFE_GLSL}
      vec3 S_(vec2 u){ return safe(textureLod(uScene,u,0.).rgb); }
      /* 景色。画面より粗く描いた時は、輪郭を保ったまま広げる(3次の補間)。はみ出しは近くの点の範囲に収める */
      vec3 land(vec2 u){ vec3 c; if(uWd.z>.5){ vec2 p=u*uWd.xy,q=floor(p-.5)+.5,f=p-q,w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f),w=w1+w2,a=(q-1.)/uWd.xy,b=(q+w2/w)/uWd.xy,d=(q+2.)/uWd.xy;
          vec3 m=S_(b),x0=S_(vec2(a.x,b.y)),x1=S_(vec2(d.x,b.y)),y0=S_(vec2(b.x,a.y)),y1=S_(vec2(b.x,d.y)); float k0=w.x*w.y,k1=w0.x*w.y,k2=w3.x*w.y,k3=w.x*w0.y,k4=w.x*w3.y; c=(m*k0+x0*k1+x1*k2+y0*k3+y1*k4)/(k0+k1+k2+k3+k4); c=clamp(c,min(m,min(min(x0,x1),min(y0,y1))),max(m,max(max(x0,x1),max(y0,y1)))); }
        else { c=S_(u); if(uLook.z>0.){ vec2 e=uPix; vec3 m=min((S_(u+vec2(e.x,0.))+S_(u-vec2(e.x,0.))+S_(u+vec2(0.,e.y))+S_(u-vec2(0.,e.y)))*.25,vec3(6.)); c=max(c+clamp(c-m,-.10*(c+.05),.10*(c+.05))*uLook.z,0.); } }
        if(uMk>.5){ vec4 m=texture2D(uMo,u); c=mix(c,m.rgb,m.a); } return c; }
      /* 明るさを目に合わせ、色を整えて画面の値にする */
      vec3 shown(vec3 c,float ev){ c*=ev*uHue; vec3 o=max(c-.55,0.); c=curve(min(c,.55)+o/(1.+.34*o));      // 太陽のまわりや光る海でも、白く潰れずに濃淡が残るように、明るい側をゆるやかに詰める
        float g=dot(c,vec3(.2126,.7152,.0722)); c=mix(vec3(g),c,uLook.x); if(uNight>.5) c=mix(c,g*vec3(.70,.92,1.30),.56*(1.-smoothstep(.10,.42,g))); c=mix(c*vec3(.955,1.005,1.055),c*vec3(1.035,1.,.955),smoothstep(.08,.72,g)); c=clamp(c,0.,1.);
        c=mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c)); return mix(c,c*c*(3.-2.*c),.20); }
      float zOf(vec2 u){ return uNF.x*uNF.y/((uNF.y-uNF.x)*(1.-texture2D(uCraftZ,u).r)+uNF.x); }
      void main(){
        vec2 u=vU; if(uWk>0.) u+=texture2D(uWarp,vU).xy*uWk; float glint=0.; if(uWet>.01){ vec3 d=drops(u,uWet); if(uPk>.5) d*=1.-smoothstep(.30,.70,max(texture2D(uPit,vU).a,texture2D(uPit,u-d.xy).a)); u-=d.xy; glint=d.z*uWet; }
        vec3 b=texture2D(uBloom,u).rgb*uLook.y,glow=max(b-1.2,0.)*.10+glint*b*.9,beam=vec3(0.),lens=vec3(0.); { float r=texture2D(uRays,vU).r; beam=uSunK.rgb*r*(.35+1.1*r)*uSunK.w*.062; }      // 筋は、明るい所だけを残す。薄い所まで足すと、画面の半分が白く曇る
        if(vSun>.004){                             // 太陽を直接見た時のレンズの光
          vec2 p=(vU-uS.xy)*uA,q=(vU-.5)*uA,s=(uS.xy-.5)*uA; float r=length(p),a=atan(p.y,p.x); vec3 f=uSunK.rgb*(.075*exp(-r*9.)+.026/(1.+r*r*90.))*1.4;
          if(uStar<.5) f+=uSunK.rgb*pow(abs(cos(a*3.+.4)),90.)*exp(-r*5.5)*.22+uSunK.rgb*pow(abs(cos(a*4.+1.1)),160.)*exp(-r*8.)*.10;
          else for(int i=0;i<7;i++){ float t=float(i)*.448799+.19+(i==2?.035:i==5?-.03:0.); vec2 d=vec2(cos(t),sin(t)); float l=abs(dot(p,d)),e=(p.x*d.y-p.y*d.x)/(.0013+.0030*exp(-l*11.)),m=i==0?1.:i==1?.42:i==2?.72:i==3?.34:i==4?.86:i==5?.40:.60; f+=uSunK.rgb*exp(-e*e)*exp(-l*(15.5-7.*m))*m*.21; }      // 絞りの羽根が作る細い光の筋。先へ行くほど細く、長さは1本ずつ違う
          for(int i=0;i<5;i++){ float k=i==0?-.32:i==1?.46:i==2?-.75:i==3?-1.15:.82,z=i==0?.055:i==1?.028:i==2?.10:i==3?.17:.04; float g=length(q-s*k); vec3 t=i==0?vec3(.5,.9,.7):i==1?vec3(1.,.7,.3):i==2?vec3(.3,.6,1.):i==3?vec3(.7,.35,.9):vec3(.4,1.,.6); f+=t*uSunK.rgb*.010*uGh*(smoothstep(z,z*.86,g)*(.35+.65*smoothstep(z*.4,z,g))); }
          float hr=length(q+s*.9); f+=vec3(.9,.5,.35)*uSunK.rgb*.006*uGh*exp(-pow((hr-.62)*22.,2.))+vec3(.3,.6,.9)*uSunK.rgb*.006*uGh*exp(-pow((hr-.66)*22.,2.));
          lens=f*vSun; }
        vec2 v=(vU-.5)*vec2(1.,.92); float ev=uExp*clamp(pow(.42/vE,vE>.42?.46:.34),.52,uLook.w)*(1.-dot(v,v)*.52);
        vec4 p=texture2D(uCraft,u),q=uPk>.5?texture2D(uPit,u):vec4(0.); vec3 c=vec3(0.);
        if(p.a<.997&&q.a<.997) c=shown(mix(land(u),b,.095)+glow+beam+lens,ev);
        if(p.a>.003&&q.a<.997){ float z=zOf(u); if(p.a<.997) for(int i=0;i<4;i++) z=min(z,zOf(u+(i==0?vec2(uPix.x,0.):i==1?vec2(-uPix.x,0.):i==2?vec2(0.,uPix.y):vec2(0.,-uPix.y))));
          vec3 m=safe(p.rgb)/p.a; if(z>60.){ vec4 k=veil(u); float f=smoothstep(.62,1.12,z/texture2D(uCloud,u).w); m=m*mix(1.,k.a,f)+k.rgb*f; } float dz=uDazzle.w<1.?mix(1.,uDazzle.w,smoothstep(uDazzle.z,uDazzle.z*.7,length((u-uDazzle.xy)*uA))):1.; c=mix(c,shown(mix(m,b,.055*dz)+(glow*.45+beam*.22+lens*.7)*dz,ev),p.a); }      // uDazzle: 機体にかぶる眩しさを、xy を真ん中にした半径 z の中だけ w 倍にする。表紙で、日の前を回る機体を影として見せるため
        if(q.a>.003) c=mix(c,shown(mix(safe(q.rgb)/q.a,b,.05)+glow*.5+beam*.25+lens*.7,ev),q.a);
        gl_FragColor=vec4(c+(hash(vU*917.+fract(uT))-.5)*.0068,1.); }`
  });
  const free = L => { for (const k of L) { for (const t of [].concat(T[k] || [])) { t?.depthTexture?.dispose(); t?.dispose(); } delete T[k]; } };
  const deepOf = (a, b) => { const d = new THREE.DepthTexture(a, b, THREE.UnsignedIntType); d.minFilter = d.magFilter = THREE.NearestFilter; return d; };
  const WORLD = ['main', 'b', 'mo', 'cloud', 'hist', 'tint', 'mist', 'rays', 'warp', 'down', 'up'], FRONT = ['atop', 'craft', 'pit'];
  const build = () => {                       // 景色の側の絵
    free(WORLD); T.main = rt(w, h, { samples: Q.msaa, depthBuffer: true, depthTexture: deepOf(w, h) }); T.b = rt(w, h); T.mo = [rt(w / 2, h / 2), rt(w / 2, h / 2)]; const cw = Math.ceil(w * Q.cloud), ch = Math.ceil(h * Q.cloud); T.cloud = rt(cw, ch); T.hist = [rt(cw, ch), rt(cw, ch)]; T.tint = rt(cw, ch); T.mist = rt(cw / 2, ch / 2); T.rays = Q.rays ? [rt(w / 4, h / 4), rt(w / 4, h / 4)] : [rt(1, 1), rt(1, 1)];
    T.warp = rt(w / 4, h / 4); T.down = []; for (let i = 0, a = w, b = h; i < Q.bloom; i++) { a = Math.max(2, a / 2); b = Math.max(2, b / 2); T.down.push(rt(a, b)); } T.up = []; fresh = true; bU.uPx.value.set(1 / w, 1 / h); oU.uPx.value.set(1 / w, 1 / h); fU.uWd.value.set(w, h, w < ow * .985 ? 1 : 0);
    if (!Q.rays) { renderer.setRenderTarget(T.rays[1]); renderer.setClearColor(0, 1); renderer.clear(); renderer.setRenderTarget(null); }
  };
  const front = () => {                       // 機体の側の絵。atop は同じ絵に、奥行きを付けずに描き足すための口
    free(FRONT); T.craft = rt(ow, oh, { samples: Q.edge, depthBuffer: true, depthTexture: deepOf(ow, oh) }); T.atop = rt(ow, oh); T.atop.texture = T.craft.texture; renderer.setRenderTarget(T.craft); renderer.setRenderTarget(T.atop); renderer.setRenderTarget(null); crU.uCraft.value = T.craft.texture; crU.uCraftZ.value = T.craft.depthTexture; fU.uPix.value.set(1 / ow, 1 / oh); bU.uA.value.set(ow / oh, 1);
  };
  /* 機体の写っている四角(画面の点)。重なる物はまとめる */
  const V = new THREE.Vector3(), reachOf = c => { if (c.userData.reach === undefined) { let R = 0; c.updateWorldMatrix(true, true); const o = V.setFromMatrixPosition(c.matrixWorld).clone(), s = c.matrixWorld.getMaxScaleOnAxis() || 1; c.traverse(q => { if (!q.geometry || q.isInstancedMesh) return; if (!q.geometry.boundingSphere) q.geometry.computeBoundingSphere(); const b = q.geometry.boundingSphere; R = Math.max(R, V.copy(b.center).applyMatrix4(q.matrixWorld).distanceTo(o) + b.radius * q.matrixWorld.getMaxScaleOnAxis()); }); c.userData.reach = R / s; } return c.userData.reach * c.scale.x; };
  const boxes = (L, camera) => {
    const F = oh * .5 * camera.projectionMatrix.elements[5], B = []; for (const c of L) { const R = reachOf(c); if (!(R > 0)) continue; V.setFromMatrixPosition(c.matrixWorld).applyMatrix4(camera.matrixWorldInverse); const z = -V.z; if (z < -R) continue; if (z < R * 1.05) { B.length = 0; B.push([0, 0, ow, oh]); break; } const r = R * F / Math.sqrt(Math.max(1e-6, z * z - R * R)) + 3; V.applyMatrix4(camera.projectionMatrix); const x = (V.x * .5 + .5) * ow, y = (V.y * .5 + .5) * oh, b = [Math.max(0, Math.floor(x - r)), Math.max(0, Math.floor(y - r)), Math.min(ow, Math.ceil(x + r)), Math.min(oh, Math.ceil(y + r))]; if (b[2] > b[0] && b[3] > b[1]) B.push(b); }
    for (let again = 1; again;) { again = 0; for (let i = 0; i < B.length && !again; i++) for (let j = i + 1; j < B.length; j++) { const a = B[i], b = B[j]; if (B.length > 5 || a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3]) { B[i] = [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])]; B.splice(j, 1); again = 1; break; } } } return B;
  };
  const P = {
    get level() { return Q; }, hole: cU.uHole.value, get size() { return [w, h]; }, get full() { return [ow, oh]; }, look: fU, vol, ray, get targets() { return T; }, hold,
    set(q) { Q = q; let s = 0; for (let i = 0; i < q.bloom; i++) s += .85 ** i; fU.uLook.value.set(1.10, 1 / s, q.rays ? .9 : 0, 1); cloudM?.dispose(); cloudM = mat(cloudFs(q), cU); w = ow = 0; },
    /* a, b: 画面の点の数。景色は、その端末に決めた細かさ(k 倍)で描く */
    size_(a, b, k = 1) { const s = Math.min(1, Math.sqrt(Q.wpx / (a * b))) * k, c = Math.max(2, Math.round(a * s)), d = Math.max(2, Math.round(b * s)), f = a !== ow || b !== oh; if (f) { ow = a; oh = b; front(); } if (f || c !== w || d !== h) { w = c; h = d; build(); } },
    bind(clouds) { vol.uVol.value = clouds.vol; vol.uLit.value = clouds.lit; vol.uDet.value = clouds.det; },
    /* 初めて使う時に止まらないよう、読み込みの間に全部の描画手順を用意しておく */
    hue(q) { fU.uHue.value.set(...(q || [1, 1, 1])); },
    warm(scene, fxScene, warp, camera) { renderer.setRenderTarget(T.main); renderer.compile(scene, camera); renderer.setRenderTarget(T.b); renderer.compile(fxScene, camera); renderer.compile(warp, camera); for (const m of [cloudM, tempM, tintM, mistM, overM, downA, downB, upM, maskM, rayM, blurM, lastM]) { quad.material = m; renderer.setRenderTarget(m === lastM ? null : T.b); renderer.compile(box, cam); } renderer.setRenderTarget(null); },
    cut() { fresh = true; },                  // 場面が飛んだ時は前の画面を使わない
    /* 景色 → 雲 → 効果 → 流れ、機体 → 手前の効果、(操縦席) → にじみ・日差し → 仕上げ
       o.deep: 効果のシェーダーが読む奥行きと雲(fx.js)  o.land: 景色の入れ物  o.to: 画面の代わりに描く先 */
    draw(scene, camera, fxScene, inner, o) {
      const D = o.deep, auto = renderer.shadowMap.autoUpdate, moved = scene.matrixWorldAutoUpdate; frame++; ray.uIP.value.copy(camera.projectionMatrixInverse); ray.uCW.value.copy(camera.matrixWorld); ray.uEye.value.copy(camera.position); const m = camera.matrixWorld.elements; ray.uFwd.value.set(-m[8], -m[9], -m[10]).normalize(); ray.uNF.value.set(camera.near, camera.far); ray.uDepth.value = T.main.depthTexture; D.uNF.value.set(camera.near, camera.far);
      now.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); if (fresh || eye0.distanceToSquared(camera.position) > 250000) { last.copy(now); fresh = true; }
      const L = []; for (const c of scene.children) if (c.visible && !c.isLight && !c.userData.land) { c.traverse(q => { if (q.layers.mask === 1) q.layers.set(CRAFT); }); if (!c.isInstancedMesh && !c.isLine) L.push(c); }
      // 景色。機体の影の地図は、機体を描く時にだけ作る
      renderer.shadowMap.autoUpdate = false; camera.layers.set(0); renderer.autoClear = true; renderer.setRenderTarget(T.main); renderer.render(scene, camera);
      // 雲
      const i = frame % 16, hal = (n, b) => { let f = 1, r = 0; for (n++; n > 0; n = Math.floor(n / b)) { f /= b; r += f * (n % b); } return r; }; cU.uRes.value.set(T.cloud.width, T.cloud.height); cU.uPix.value=2*Math.tan(camera.fov*Math.PI/360)/T.cloud.height; cU.uJit.value.set(hal(i, 2) - .5, hal(i, 3) - .5, frame % 64); { const q = cU.uIn.value, p = view.pos, a = clouds.inside(p), b = WX.thick(p), W = WX.S.now, c = W.cover > .5 && !W.low && p[1] < W.top ? b * smooth((p[1] - W.base) / (W.top - W.base)) : b; q.x += ((calm.matches ? 0 : Math.max(a, b)) - q.x) * .14; q.y += (a * (1 - c) - q.y) * .14; q.z += (c - q.z) * .14; } pass(cloudM, T.cloud);
      tU.uNew.value = T.cloud.texture; tU.uOld.value = T.hist[hist].texture; tU.uKeep.value = fresh ? 0 : 1; hist ^= 1; pass(tempM, T.hist[hist]); const K = T.hist[hist].texture; nU.uCloud.value = mU.uCloud.value = K; pass(tintM, T.tint); pass(mistM, T.mist); oU.uCloud.value = D.uCloud.value = T.mist.texture; oU.uTint.value = T.tint.texture; oU.uScene.value = T.main.texture; pass(overM, T.b);
      // 効果(奥行きはシェーダーの中で比べる)。機体に隠れる分は、上に機体が重なるので気にしない
      D.uDepth.value = T.main.depthTexture; D.uInv.value.set(1 / w, 1 / h); renderer.setRenderTarget(T.b); renderer.autoClear = false; if (o.fx !== false) renderer.render(fxScene, camera);
      const hot = o.warp && Q.near; if (hot) { renderer.setRenderTarget(T.warp); renderer.setClearColor(0, 0); renderer.clear(); renderer.render(o.warp, camera); } fU.uWarp.value = T.warp.texture; fU.uWk.value = hot ? 1 : 0;
      const run = o.rush && o.rush[2] > .002, move = o.blur > 0 && !fresh; fU.uMk.value = run || move ? 1 : 0; if (run || move) { bU.uK.value = move ? o.blur : 0; bU.uRush.value.fromArray(run ? o.rush : [.5, .5, 0]); bU.uScene.value = T.b.texture; bU.uStep.value = 1; pass(blurM, T.mo[0]); bU.uScene.value = T.mo[0].texture; bU.uStep.value = .125; pass(blurM, T.mo[1]); fU.uMo.value = T.mo[1].texture; }
      // 機体
      if (hold.parent !== scene) scene.add(hold); hold.visible = true; renderer.shadowMap.autoUpdate = auto; scene.matrixWorldAutoUpdate = false; camera.layers.set(CRAFT); renderer.setClearColor(0, 0); renderer.autoClear = true; renderer.setRenderTarget(T.craft); renderer.render(scene, camera); hold.visible = false; scene.matrixWorldAutoUpdate = moved; camera.layers.set(0); renderer.autoClear = false;
      if (o.fx !== false) {                   // 機体より手前にある煙と炎
        const R = boxes(L, camera), M = []; if (R.length) { fxScene.traverseVisible(q => { const a = q.material; if (a && !M.includes(a)) { M.push(a); a.keep_ = KEYS.map(k => a[k]); Object.assign(a, ATOP); } }); D.uDepth.value = T.craft.depthTexture; D.uInv.value.set(1 / ow, 1 / oh); T.atop.scissorTest = true; for (const [x0, y0, x1, y1] of R) { T.atop.scissor.set(x0, y0, x1 - x0, y1 - y0); renderer.setRenderTarget(T.atop); renderer.render(fxScene, camera); } for (const a of M) KEYS.forEach((k, i) => { a[k] = a.keep_[i]; }); D.uDepth.value = T.main.depthTexture; D.uInv.value.set(1 / w, 1 / h); }
      }
      pitU.uPk.value = inner ? 1 : 0; if (inner) { if (!T.pit) { T.pit = rt(ow, oh, { samples: Q.edge, depthBuffer: true }); } const n = camera.near, f = camera.far; camera.near = .035; camera.far = 90; camera.updateProjectionMatrix(); renderer.setRenderTarget(T.pit); renderer.setClearColor(0, 0); renderer.autoClear = true; camera.layers.enable(CRAFT); renderer.render(inner, camera); camera.layers.set(0); camera.near = n; camera.far = f; camera.updateProjectionMatrix(); pitU.uPit.value = T.pit.texture; }
      // にじみ
      let src = T.b.texture, sw = w, sh = h; T.down.forEach((t, k) => { dU.uT.value = src; dU.uP.value.set(1 / sw, 1 / sh); pass(k ? downB : downA, t); src = t.texture; sw = t.width; sh = t.height; });
      { const D = T.down; for (let k = D.length - 2; k >= 0; k--) { uU.uT.value = D[k + 1].texture; uU.uP.value.set(1 / D[k + 1].width, 1 / D[k + 1].height); uU.uK.value = .85; pass(upM, D[k], true); } }
      // 太陽
      const sp = now4.set(o.sun.x * 1e5 + camera.position.x, o.sun.y * 1e5 + camera.position.y, o.sun.z * 1e5 + camera.position.z, 1).applyMatrix4(now), on = sp.w > 0, sx = sp.x / sp.w * .5 + .5, sy = sp.y / sp.w * .5 + .5, close = on ? clamp(1.45 - Math.max(Math.abs(sx - .5), Math.abs(sy - .5)), 0, 1) : 0; sunU.uS.value.set(sx, sy, on ? 1 : 0);
      let rayK = 0; if (Q.rays && close > 0) { rayK = close * (o.rays ?? 1); pass(maskM, T.rays[1]); rayU.uT.value = T.rays[1].texture; rayU.uK.value = .55; pass(rayM, T.rays[0]); rayU.uT.value = T.rays[0].texture; rayU.uK.value = .10; pass(rayM, T.rays[1]); }
      fU.uScene.value = T.b.texture; fU.uBloom.value = T.down[0].texture; fU.uTiny.value = T.down[T.down.length - 1].texture; fU.uRays.value = T.rays[1].texture; fU.uGh.value = o.ghost ?? 1; fU.uStar.value = o.star || 0; { const k = o.glare ?? 1; fU.uSunK.value.set(o.sunE[0] * k, o.sunE[1] * k, o.sunE[2] * k, rayK * k); } fU.uExp.value = o.exp; if (o.dazzle) fU.uDazzle.value.fromArray(o.dazzle); else fU.uDazzle.value.w = 1; fU.uLook.value.w = inner ? .98 : 1.42; fU.uT.value = (fU.uT.value + .0167) % 97; fU.uWet.value = o.wet || 0; pass(lastM, o.to || null);
      last.copy(now); eye0.copy(camera.position); fresh = false; renderer.autoClear = true; renderer.shadowMap.autoUpdate = auto;
    }
  };
  const now4 = new THREE.Vector4(); return P;
}
