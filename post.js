'use strict';
/* ==================================================================
   画面の仕上げ。HDR で描いた景色に、雲(視線に沿って積分)・効果・操縦席・にじみ・日差しの筋・レンズの光・色の調整を順に重ねる
   品質は4段。遅い端末では自動で下がる
   ================================================================== */
const LEVELS = [
  { name: '가벼움', msaa: 0, cloud: .25, steps: 26, near: 0, rays: 0, blur: 0, bloom: 4, px: .75e6, shadow: 0, town: 0 },
  { name: '보통', msaa: 2, cloud: .25, steps: 36, near: 1, rays: 1, blur: 0, bloom: 5, px: 1.3e6, shadow: 1024, town: 1 },
  { name: '높음', msaa: 4, cloud: .3334, steps: 48, near: 1, rays: 1, blur: 1, bloom: 6, px: 2.4e6, shadow: 2048, town: 2 },
  { name: '최고', msaa: 4, cloud: .5, steps: 72, near: 1, rays: 1, blur: 1, bloom: 6, px: 4.2e6, shadow: 2048, town: 2 }
];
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
const float YB=${CV.B}.,YT=${CV.T}.,TILE=${CV.L}.;
float shell(vec3 p){ float e=textureLod(uVol,vec3(p.x/TILE,(p.y-YB)/(YT-YB),p.z/TILE),0.).r*255.-100.; return e*(e<0.?3.2:10.); }
float bumpy(vec3 p,float s,float lod){                  // 近いほど細かいこぶを足す
  vec2 a=textureLod(uDet,p/1180.,lod).rg; s+=(.50-a.r)*215.+(.52-a.g)*58.;
  if(lod<1.8){ vec2 b=textureLod(uDet,p/287.+.31,lod).rg; s+=((.50-b.r)*62.+(.52-b.g)*26.)*(1.-lod/1.8); }
  return s+max(0.,1370.-p.y)*.55; }`;

function makePost(renderer) {
  const gl = renderer.getContext(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const quad = new THREE.Mesh(tri); quad.frustumCulled = false; const box = new THREE.Scene(); box.add(quad); box.matrixWorldAutoUpdate = false;
  const pass = (m, to, keep) => { quad.material = m; renderer.setRenderTarget(to); renderer.autoClear = false; if (!keep && to) { /* 全面を塗るので消さない */ } renderer.render(box, cam); };
  const mat = (fs, u, o = {}) => new THREE.ShaderMaterial({ vertexShader: QUAD_VS, fragmentShader: fs, uniforms: u, depthTest: false, depthWrite: false, toneMapped: false, ...o });
  const rt = (w, h, o = {}) => { const t = new THREE.WebGLRenderTarget(Math.max(1, Math.round(w)), Math.max(1, Math.round(h)), { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, generateMipmaps: false, ...o }); return t; };
  let Q = LEVELS[2], w = 0, h = 0, T = {}, frame = 0, hist = 0, fresh = true;
  const ray = { uIP: { value: new THREE.Matrix4() }, uCW: { value: new THREE.Matrix4() }, uEye: { value: new THREE.Vector3() }, uFwd: { value: new THREE.Vector3() }, uNF: { value: new THREE.Vector2() }, uDepth: { value: null } }, last = new THREE.Matrix4(), now = new THREE.Matrix4(), eye0 = new THREE.Vector3();
  const vol = { uVol: { value: null }, uLit: { value: null }, uDet: { value: null } };
  const cU = { ...airU, ...ray, ...vol, uRes: { value: new THREE.Vector2() }, uJit: { value: new THREE.Vector3() }, uHole: { value: new THREE.Vector4() } };      // uHole: 訓練の図で、2機の手前と奥にかかる雲を取り除く範囲(中心と半径)
  const cloudFs = q => `precision highp float; ${RAY_GLSL} ${SKY_GLSL} ${CLOUD_GLSL}
    uniform vec2 uRes; uniform vec3 uJit; uniform vec4 uHole; varying vec2 vU;
    float hole(vec3 p){ if(uHole.w<1.) return 1.; vec3 c=uHole.xyz-uEye; float h=max(dot(p-uEye,c)/dot(c,c),0.),R=uHole.w*max(.35,h); return smoothstep(R,R*1.5,distance(p,uEye+c*h)); }
    float hg(float c,float g){ return .0795775*(1.-g*g)/pow(1.+g*g-2.*g*c,1.5); }
    void main(){
      vec2 uv=(gl_FragCoord.xy+uJit.xy)/uRes; vec3 rd=rayDir(uv),ro=uEye; vec2 e=.27/uRes;
      float z=max(max(texture2D(uDepth,vU+e).r,texture2D(uDepth,vU-e).r),max(texture2D(uDepth,vU+vec2(e.x,-e.y)).r,texture2D(uDepth,vU+vec2(-e.x,e.y)).r));
      float far=min(farOf(z,rd),52000.),y0=YB+90.,y1=YT-60.,a=(y0-ro.y)/rd.y,b=(y1-ro.y)/rd.y; if(abs(rd.y)<1e-4){ a=ro.y<y1&&ro.y>y0?-1.:9e5; b=9e5; }
      float t=max(0.,min(a,b)),t1=min(far,max(a,b)); gl_FragColor=vec4(0.,0.,1.,6e4); if(t>=t1) return;
      float j=fract(52.9829189*fract(dot(gl_FragCoord.xy+uJit.z*5.588238,vec2(.06711056,.00583715))));
      float mu=dot(rd,uSun),T=1.,S=0.,A=0.,dm=0.,dw=0.,ph1=hg(mu,.72)*1.0+hg(mu,-.20)*.35,ph2=hg(mu,.35)*.8+.022,first=1.,lift=mix(2.1,1.,smoothstep(.34,.64,uSun.y)); t+=j*min(60.,t*.012+10.);      // lift: 日が低いと、照り返しと空の明るさが影の側へ回りこむ

      for(int i=0;i<${q.steps};i++){
        if(t>=t1||T<.025) break; vec3 p=ro+rd*t; p.y+=dot(p.xz-ro.xz,p.xz-ro.xz)/12742000.; float st=max(14.,t*.0115),s=shell(p);
        if(s>150.){ t+=max(s-134.,st); continue; }
        float lod=log2(1.+t/${q.near ? '3400.' : '1700.'}); s=bumpy(p,s,lod); float soft=13.+t*.0042;
        if(s<soft){
          st=max(7.,t*.0062)*(T<.45?1.7:1.); if(first>.5){ first=0.; t-=st*.6*j; }
          float d=smoothstep(soft,-soft,s)*mix(.55,1.,smoothstep(1350.,1900.,p.y))*hole(p),tr=exp(-d*.062*st); vec2 l=textureLod(uLit,vec3(p.x/TILE,(p.y-YB)/(YT-YB),p.z/TILE),0.).rg;
          float tau=-log(max(l.r,.004))/.15;
          ${q.near ? 'vec3 q=p+uSun*58.; float sl=bumpy(q,shell(q),lod+.3),rim=clamp((sl-s)/58.*.62+.42,0.,1.); tau+=(1.-rim)*3.4;' : 'tau+=.9*smoothstep(0.,-80.,s);'}
          float lit=exp(-tau)*ph1*1.55+exp(-tau*.34)*ph2*1.75+exp(-tau*.085)*.018,w=(1.-tr)*T;
          S+=w*lit; A+=w*max(l.g*mix(.42,1.,smoothstep(1300.,2500.,p.y))*mix(1.,.50,smoothstep(12.,-60.,s)),.20)*lift; dm+=w*t; dw+=w; T*=tr; t+=st;
        } else t+=max(s*.62,st*.8);
      }
      T=T<.03?0.:T; gl_FragColor=vec4(S,A,T,dw>.002?dm/dw:6e4);
    }`;
  let cloudM = null;
  const tU = { ...ray, uNew: { value: null }, uOld: { value: null }, uPrev: { value: last }, uRes: cU.uRes, uKeep: { value: 0 } };
  const tempM = mat(`precision highp float; ${RAY_GLSL} uniform sampler2D uNew,uOld; uniform mat4 uPrev; uniform vec2 uRes; uniform float uKeep; varying vec2 vU;
    void main(){ vec2 e=1./uRes; vec4 c=texture2D(uNew,vU),lo=c,hi=c,m=c; float z=c.w;
      for(int i=0;i<8;i++){ vec2 o=vec2(i<3?-1.:i<5?0.:1.,i==0||i==3||i==5?-1.:i==1||i==6?0.:1.); vec4 s=textureLod(uNew,vU+o*e,0.); lo=min(lo,s); hi=max(hi,s); m+=s; z=min(z,s.w); } m/=9.;
      vec3 rd=rayDir(vU),p=uEye+rd*min(z,45000.); vec4 q=uPrev*vec4(p,1.); vec2 u=q.xy/q.w*.5+.5; float ok=step(0.,min(min(u.x,u.y),min(1.-u.x,1.-u.y)))*step(0.,q.w)*uKeep;
      vec4 h=texture2D(uOld,u); vec3 pad=(hi.xyz-lo.xyz)*.12; h.xyz=clamp(h.xyz,lo.xyz-pad,hi.xyz+pad); gl_FragColor=vec4(mix(c.xyz,h.xyz,.90*ok),c.w>5e4?z:c.w); }`, tU);
  /* 雲を景色に重ねる。手前の機体には掛からないよう、画素ごとに距離を比べる */
  const oU = { ...airU, ...ray, uScene: { value: null }, uCloud: { value: null }, uRes: cU.uRes };
  const overM = mat(`precision highp float; ${SAFE_GLSL} ${RAY_GLSL} ${SKY_GLSL} uniform sampler2D uScene,uCloud; uniform vec3 uSunC; uniform vec2 uRes; varying vec2 vU;
    void main(){ vec3 c=safe(texture2D(uScene,vU).rgb); vec4 k=texture2D(uCloud,vU); vec3 rd=rayDir(vU); float z=farOf(texture2D(uDepth,vU).r,rd),d=texelFetch(uCloud,ivec2(vU*uRes),0).w;
      if(k.z<.998){ float f=smoothstep(.62,1.12,z/d); vec3 p=uEye+rd*min(d,50000.),L=airLoss(uEye,p),col=uSunC*k.x+(uSkyE*.92+uSunE*uSun.y*vec3(.050,.066,.074))*.318*k.y; for(int i=0;i<2;i++) if(uLamp[i].w>0.){ vec3 q=uLamp[i].xyz-p; col+=uLampC[i]*(1.-k.z)*.22/(dot(q,q)+uLamp[i].w+2500.); } col=col*L+hazeColor(rd)*(1.-L)*(1.-k.z); c=c*mix(1.,k.z,f)+col*f; }
      gl_FragColor=vec4(c,1.); }`, oU);
  /* にじみ:半分ずつ縮めて、広げながら足し戻す */
  const dU = { uT: { value: null }, uP: { value: new THREE.Vector2() }, uFirst: { value: 0 } };
  const downM = mat(`${SAFE_GLSL} uniform sampler2D uT; uniform vec2 uP; uniform float uFirst; varying vec2 vU; vec3 g(float x,float y){ return safe(texture2D(uT,vU+vec2(x,y)*uP).rgb); } float w(vec3 c){ return uFirst>.5?1./(1.+dot(c,vec3(.25,.5,.25))*.35):1.; }
    void main(){ vec3 a=g(-2.,-2.),b=g(0.,-2.),c=g(2.,-2.),d=g(-2.,0.),e=g(0.,0.),f=g(2.,0.),h=g(-2.,2.),i=g(0.,2.),j=g(2.,2.),k=g(-1.,-1.),l=g(1.,-1.),m=g(-1.,1.),n=g(1.,1.);
      vec3 q0=(k+l+m+n)*.25,q1=(a+b+d+e)*.25,q2=(b+c+e+f)*.25,q3=(d+e+h+i)*.25,q4=(e+f+i+j)*.25; float w0=w(q0)*.5,w1=w(q1)*.125,w2=w(q2)*.125,w3=w(q3)*.125,w4=w(q4)*.125;
      gl_FragColor=vec4((q0*w0+q1*w1+q2*w2+q3*w3+q4*w4)/(w0+w1+w2+w3+w4),1.); }`, dU);
  const uU = { uT: { value: null }, uP: { value: new THREE.Vector2() }, uK: { value: 1 } };
  const upM = mat(`uniform sampler2D uT; uniform vec2 uP; uniform float uK; varying vec2 vU; vec3 g(float x,float y){ return texture2D(uT,vU+vec2(x,y)*uP).rgb; }
    void main(){ gl_FragColor=vec4((g(0.,0.)*4.+(g(-1.,0.)+g(1.,0.)+g(0.,-1.)+g(0.,1.))*2.+g(-1.,-1.)+g(1.,-1.)+g(-1.,1.)+g(1.,1.))/16.*uK,1.); }`, uU, { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor });
  /* 日差しの筋:空の明るい所だけを取り出し、太陽の方向へ引き伸ばす */
  const sunU = { uS: { value: new THREE.Vector3() } };
  const pitU = { uPit: { value: null }, uPk: { value: 0 } };      // 操縦席の絵。枠や計器板が太陽を隠している間は、まぶしさを出さない
  const maskM = mat(`uniform sampler2D uCloud,uPit; uniform float uPk; uniform highp sampler2D uDepth; uniform vec3 uS; uniform vec2 uA; varying vec2 vU; void main(){ float o=step(.99999,texture2D(uDepth,vU).r)*texture2D(uCloud,vU).z; if(uPk>.5) o*=1.-smoothstep(.55,.98,texture2D(uPit,vU).a); vec2 d=(vU-uS.xy)*uA; gl_FragColor=vec4(vec3(o*(exp(-dot(d,d)*9.)+.22*exp(-dot(d,d)*1.3))),1.); }`, { ...pitU, uCloud: oU.uCloud, uDepth: ray.uDepth, uS: sunU.uS, uA: { value: new THREE.Vector2(1, 1) } });
  const rayU = { uT: { value: null }, uS: sunU.uS, uK: { value: 1 } }, rayM = mat(`uniform sampler2D uT; uniform vec3 uS; uniform float uK; varying vec2 vU; void main(){ vec2 d=(uS.xy-vU)*uK; float s=0.,w=0.; for(int i=0;i<10;i++){ float t=float(i)/10.,q=1.-t*.55; s+=textureLod(uT,vU+d*t,0.).r*q; w+=q; } gl_FragColor=vec4(vec3(s/w),1.); }`, rayU);
  /* 動きのぶれ:カメラの動きだけ。近い物(自機)はぶれない */
  const bU = { ...ray, uScene: { value: null }, uPrev: { value: last }, uK: { value: 0 } };
  const blurM = mat(`precision highp float; ${RAY_GLSL} uniform sampler2D uScene; uniform mat4 uPrev; uniform float uK; varying vec2 vU;
    void main(){ vec3 rd=rayDir(vU); float z=farOf(texture2D(uDepth,vU).r,rd); vec4 q=uPrev*vec4(uEye+rd*min(z,60000.),1.); vec2 v=(vU-(q.xy/q.w*.5+.5))*uK*smoothstep(45.,130.,z); float L=length(v); v*=min(1.,.035/max(L,1e-5)); vec3 c=texture2D(uScene,vU).rgb; if(L<.0011){ gl_FragColor=vec4(c,1.); return; }
      float n=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5,w=1.; for(int i=0;i<7;i++){ vec2 u=vU+v*((float(i)+.5+n)/7.-.5); float zz=farOf(textureLod(uDepth,u,0.).r,rd),k=smoothstep(45.,130.,zz); c+=textureLod(uScene,u,0.).rgb*k; w+=k; } gl_FragColor=vec4(c/w,1.); }`, bU);
  const pitM = mat('uniform sampler2D uT; varying vec2 vU; void main(){ gl_FragColor=texture2D(uT,vU); }', { uT: { value: null } }, { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
  /* 最後の1枚 */
  const fU = { uNight: airU.uNight, ...pitU, uScene: { value: null }, uBloom: { value: null }, uTiny: { value: null }, uRays: { value: null }, uCloud: oU.uCloud, uDepth: ray.uDepth, uS: sunU.uS, uA: { value: new THREE.Vector2(1, 1) }, uSunK: { value: new THREE.Vector4() }, uExp: { value: 1 }, uT: { value: 0 }, uWet: { value: 0 }, uFlow: { value: new THREE.Vector2(0, 1) }, uNoise: { value: null }, uLook: { value: new THREE.Vector4(1, 1, 1, 1) }, uPix: { value: new THREE.Vector2() }, uWarp: { value: null }, uWk: { value: 0 }, uRush: { value: new THREE.Vector3(.5, .5, 0) } };
  const lastM = new THREE.ShaderMaterial({
    uniforms: fU, depthTest: false, depthWrite: false, toneMapped: false,
    vertexShader: `uniform sampler2D uTiny,uCloud,uPit; uniform float uPk; uniform highp sampler2D uDepth; uniform vec3 uS; uniform vec4 uSunK; varying vec2 vU; varying float vE,vSun;
      void main(){ vU=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); float s=0.; for(int j=0;j<4;j++) for(int i=0;i<5;i++){ vec3 c=textureLod(uTiny,vec2(.1+.2*float(i),.125+.25*float(j)),0.).rgb; s+=log(.02+dot(min(c,vec3(3.)),vec3(.25,.6,.15))); } vE=exp(s/20.);
        float o=0.; if(uS.z>0.){ for(int i=0;i<9;i++){ vec2 q=uS.xy+vec2(float(i%3)-1.,float(i/3)-1.)*.006; o+=step(.99999,textureLod(uDepth,clamp(q,.002,.998),0.).r)*textureLod(uCloud,clamp(q,.002,.998),0.).z*(uPk>.5?1.-smoothstep(.55,.98,textureLod(uPit,clamp(q,.002,.998),0.).a):1.); } vec2 m=smoothstep(vec2(-.35),vec2(.03),uS.xy)*smoothstep(vec2(1.35),vec2(.97),uS.xy); o*=m.x*m.y/9.; } vSun=o; }`,
    fragmentShader: `precision highp float; uniform sampler2D uScene,uBloom,uRays,uNoise,uWarp; uniform float uWk; uniform vec3 uS; uniform vec2 uA,uFlow,uPix; uniform vec4 uSunK,uLook; uniform highp sampler2D uDepth; uniform sampler2D uPit; uniform float uPk,uExp,uT,uWet,uNight; uniform vec3 uRush; varying vec2 vU; varying float vE,vSun;
      vec3 curve(vec3 x){ const float a=1.02,m=.235,l=.38,c=1.22,b=0.; const float l0=((1.-m)*l)/a,L0=m-m/a,S0=m+l0,S1=m+a*l0,C2=(a)/(1.-S1); vec3 w0=1.-smoothstep(vec3(0.),vec3(m),x),w2=step(vec3(m+l0),x),w1=1.-w0-w2; return pow(max(x,0.)/m,vec3(c))*m*w0+(m+a*(x-m))*w1+(1.-(1.-S1)*exp(-C2*(x-S0)))*w2; }
      float hash(vec2 p){ p=fract(p*vec2(443.897,441.423)); p+=dot(p,p.yx+19.19); return fract((p.x+p.y)*p.x); }
      vec3 drops(vec2 u,float k){                 // 雲を抜けた時の水滴。xy:ずれ z:光
        vec3 o=vec3(0.); for(int l=0;l<2;l++){ float s=l==0?15.:27.; vec2 p=u*uA*s+uFlow*uT*(l==0?.35:.8)*k,i=floor(p),f=fract(p)-.5; float h=hash(i+float(l)*17.),r=(.10+.24*h)*smoothstep(1.-k*.55,1.,fract(h*7.13)+.12); vec2 c=vec2(hash(i+3.1),hash(i+7.7))-.5; vec2 d=f-c*.5; d.y*=.72; float q=length(d); if(q<r){ vec2 n=d/r; o.xy+=n*(.018+.02*h)*smoothstep(r,r*.3,q); o.z+=smoothstep(.55,.95,dot(n,normalize(vec2(.5,.8))))*.5; } } return o; }
      ${SAFE_GLSL}
      void main(){
        vec2 u=vU; if(uWk>0.) u+=texture2D(uWarp,vU).xy*uWk; float glint=0.; if(uWet>.01){ vec3 d=drops(u,uWet); u-=d.xy; glint=d.z*uWet; }
        vec3 c=safe(texture2D(uScene,u).rgb),b=texture2D(uBloom,u).rgb*uLook.y; if(uLook.z>0.){ vec2 e=uPix; vec3 m=min((texture2D(uScene,u+vec2(e.x,0.)).rgb+texture2D(uScene,u-vec2(e.x,0.)).rgb+texture2D(uScene,u+vec2(0.,e.y)).rgb+texture2D(uScene,u-vec2(0.,e.y)).rgb)*.25,vec3(6.)); c=max(c+clamp(c-m,-.12*(c+.05),.12*(c+.05))*uLook.z,0.); }
        /* 速さ: 進む先を中心に、画面の端ほど景色が流れる。近くの物(自機)と操縦席は流さない */
        if(uRush.z>.002){ vec2 d=u-uRush.xy; float e=uRush.z*smoothstep(.20,.95,length(d*uA)); if(uPk>.5) e*=1.-smoothstep(.02,.3,texture2D(uPit,vU).a);
          if(e>.0012){ float n=hash(vU*731.+fract(uT*7.))-.5,w=smoothstep(70.,120.,1.2/(1.00001-texture2D(uDepth,vU).r)); if(w>.01){ vec3 q=c; float a=1.; for(int i=1;i<=5;i++){ vec2 v=u-d*e*(float(i)+n)*.2; float k=smoothstep(70.,120.,1.2/(1.00001-textureLod(uDepth,v,0.).r)); q+=min(safe(textureLod(uScene,v,0.).rgb),vec3(9.))*k; a+=k; } c=mix(c,q/a,w); } } }
        c=mix(c,b,.095)+max(b-1.2,0.)*.12+glint*b*.9;
        float ry=texture2D(uRays,vU).r; c+=uSunK.rgb*ry*uSunK.w*.085;
        if(vSun>.004){                             // 太陽を直接見た時のレンズの光
          vec2 p=(vU-uS.xy)*uA,q=(vU-.5)*uA,s=(uS.xy-.5)*uA; float r=length(p),a=atan(p.y,p.x); vec3 f=uSunK.rgb*(.10*exp(-r*7.)+.030/(1.+r*r*60.))*1.4;
          f+=uSunK.rgb*pow(abs(cos(a*3.+.4)),90.)*exp(-r*5.5)*.22+uSunK.rgb*pow(abs(cos(a*4.+1.1)),160.)*exp(-r*8.)*.10;
          for(int i=0;i<5;i++){ float k=i==0?-.32:i==1?.46:i==2?-.75:i==3?-1.15:.82,z=i==0?.055:i==1?.028:i==2?.10:i==3?.17:.04; float g=length(q-s*k); vec3 t=i==0?vec3(.5,.9,.7):i==1?vec3(1.,.7,.3):i==2?vec3(.3,.6,1.):i==3?vec3(.7,.35,.9):vec3(.4,1.,.6); f+=t*uSunK.rgb*.010*(smoothstep(z,z*.86,g)*(.35+.65*smoothstep(z*.4,z,g))); }
          float hr=length(q+s*.9); f+=vec3(.9,.5,.35)*uSunK.rgb*.006*exp(-pow((hr-.62)*22.,2.))+vec3(.3,.6,.9)*uSunK.rgb*.006*exp(-pow((hr-.66)*22.,2.));
          c+=f*vSun; }
        float ev=uExp*clamp(pow(.42/vE,.34),.72,uLook.w); c*=ev; vec2 v=(vU-.5)*vec2(1.,.92); c*=1.-dot(v,v)*.66;
        c=curve(c); float g=dot(c,vec3(.2126,.7152,.0722)); c=mix(vec3(g),c,uLook.x); if(uNight>.5) c=mix(c,g*vec3(.70,.92,1.30),.56*(1.-smoothstep(.10,.42,g))); c=mix(c*vec3(.955,1.005,1.055),c*vec3(1.035,1.,.955),smoothstep(.08,.72,g)); c=clamp(c,0.,1.);
        c=mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c)); c=mix(c,c*c*(3.-2.*c),.20); c+=(hash(vU*917.+fract(uT))-.5)*(.013+.0*g); gl_FragColor=vec4(c,1.); }`
  });
  const free = () => { for (const k in T) for (const t of [].concat(T[k])) t?.dispose(); T = {}; };
  const build = () => {
    free(); const d = new THREE.DepthTexture(w, h, THREE.UnsignedIntType); d.minFilter = d.magFilter = THREE.NearestFilter;
    T.main = rt(w, h, { samples: Q.msaa, depthBuffer: true, depthTexture: d }); T.b = rt(w, h); if (Q.blur) T.c = rt(w, h); const cw = Math.ceil(w * Q.cloud), ch = Math.ceil(h * Q.cloud); T.cloud = rt(cw, ch); T.hist = [rt(cw, ch), rt(cw, ch)]; if (Q.rays) T.rays = [rt(w / 4, h / 4), rt(w / 4, h / 4)]; else T.rays = [rt(1, 1), rt(1, 1)];
    T.warp = rt(w / 4, h / 4); T.down = []; for (let i = 0, a = w, b = h; i < Q.bloom; i++) { a = Math.max(2, a / 2); b = Math.max(2, b / 2); T.down.push(rt(a, b)); } T.up = T.down.slice(0, -1).map(t => rt(t.width, t.height)); fresh = true;
    if (!Q.rays) { renderer.setRenderTarget(T.rays[0]); renderer.setClearColor(0, 1); renderer.clear(); renderer.setRenderTarget(null); }
  };
  const P = {
    get level() { return Q; }, hole: cU.uHole.value, get size() { return [w, h]; }, look: fU, vol, ray, get targets() { return T; },
    set(q) { Q = q; let s = 0; for (let i = 0; i < q.bloom; i++) s += .85 ** i; fU.uLook.value.set(1.10, 1 / s, q.rays ? .9 : 0, 1); cloudM?.dispose(); cloudM = mat(cloudFs(q), cU); if (w) build(); },
    size_(a, b) { if (a === w && b === h) return; w = a; h = b; fU.uPix.value.set(1 / a, 1 / b); build(); },
    bind(clouds) { vol.uVol.value = clouds.vol; vol.uLit.value = clouds.lit; vol.uDet.value = clouds.det; },
    cloudNow: () => T.hist[hist ^ 1].texture,      // このフレームで書き込む方
    /* 初めて使う時に止まらないよう、読み込みの間に全部の描画手順を用意しておく */
    warm(scene, fxScene, warp, camera) { renderer.setRenderTarget(T.main); renderer.compile(scene, camera); renderer.setRenderTarget(T.b); renderer.compile(fxScene, camera); renderer.compile(warp, camera); for (const m of [cloudM, tempM, overM, downM, upM, maskM, rayM, blurM, pitM, lastM]) { quad.material = m; renderer.setRenderTarget(m === lastM ? null : T.b); renderer.compile(box, cam); } renderer.setRenderTarget(null); },
    cut() { fresh = true; },                  // 場面が飛んだ時は前の画面を使わない
    /* scene → 雲 → 効果 → (操縦席) → 仕上げ */
    draw(scene, camera, fxScene, inner, o) {
      frame++; ray.uIP.value.copy(camera.projectionMatrixInverse); ray.uCW.value.copy(camera.matrixWorld); ray.uEye.value.copy(camera.position); const m = camera.matrixWorld.elements; ray.uFwd.value.set(-m[8], -m[9], -m[10]).normalize(); ray.uNF.value.set(camera.near, camera.far); ray.uDepth.value = T.main.depthTexture;
      now.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); if (fresh || eye0.distanceToSquared(camera.position) > 250000) { last.copy(now); fresh = true; }
      scene.traverseVisible(q => { if (q.layers.mask === 1 && q.material?.userData?.late) q.layers.set(2); }); renderer.autoClear = true; renderer.setRenderTarget(T.main); renderer.render(scene, camera);
      // 雲
      const i = frame % 16, hal = (n, b) => { let f = 1, r = 0; for (n++; n > 0; n = Math.floor(n / b)) { f /= b; r += f * (n % b); } return r; }; cU.uRes.value.set(T.cloud.width, T.cloud.height); cU.uJit.value.set(hal(i, 2) - .5, hal(i, 3) - .5, frame % 64); pass(cloudM, T.cloud);
      tU.uNew.value = T.cloud.texture; tU.uOld.value = T.hist[hist].texture; tU.uKeep.value = fresh ? 0 : 1; hist ^= 1; pass(tempM, T.hist[hist]); oU.uCloud.value = T.hist[hist].texture; oU.uScene.value = T.main.texture; pass(overM, T.b);
      // 透ける物(風防、プロペラの円盤)。雲の後に、奥行きを自分で比べながら重ねる
      { const auto = renderer.shadowMap.autoUpdate, moved = scene.matrixWorldAutoUpdate; scene.matrixWorldAutoUpdate = false; lateU.uLateZ.value = T.main.depthTexture; lateU.uLateK.value.set(1 / w, 1 / h, camera.near, camera.far); renderer.shadowMap.autoUpdate = false; camera.layers.set(2); renderer.setRenderTarget(T.b); renderer.autoClear = false; renderer.render(scene, camera); camera.layers.set(0); lateU.uLateK.value.z = 0; renderer.shadowMap.autoUpdate = auto; scene.matrixWorldAutoUpdate = moved; }
      // 効果(深度はシェーダーの中で比べる)
      renderer.setRenderTarget(T.b); renderer.autoClear = false; if (o.fx !== false) renderer.render(fxScene, camera);
      if (o.warp && Q.near) { renderer.setRenderTarget(T.warp); renderer.setClearColor(0, 0); renderer.clear(); renderer.render(o.warp, camera); } fU.uWarp.value = T.warp.texture; fU.uWk.value = o.warp && Q.near ? 1 : 0;
      let S = T.b; if (Q.blur && o.blur > 0 && !fresh) { bU.uScene.value = S.texture; bU.uK.value = o.blur; pass(blurM, T.c); S = T.c; }
      pitU.uPk.value = inner ? 1 : 0; if (inner) { if (!T.pit) T.pit = rt(w, h, { samples: Math.max(2, Q.msaa), depthBuffer: true }); const n = camera.near, f = camera.far; camera.near = .035; camera.far = 90; camera.updateProjectionMatrix(); renderer.setRenderTarget(T.pit); renderer.setClearColor(0, 0); renderer.autoClear = true; camera.layers.enable(2); renderer.render(inner, camera); camera.layers.set(0); camera.near = n; camera.far = f; camera.updateProjectionMatrix(); pitM.uniforms.uT.value = pitU.uPit.value = T.pit.texture; pass(pitM, S); }
      // にじみ
      let src = S.texture, sw = w, sh = h; T.down.forEach((t, k) => { dU.uT.value = src; dU.uP.value.set(1 / sw, 1 / sh); dU.uFirst.value = k ? 0 : 1; pass(downM, t); src = t.texture; sw = t.width; sh = t.height; });
      { const D = T.down; for (let k = D.length - 2; k >= 0; k--) { uU.uT.value = D[k + 1].texture; uU.uP.value.set(1 / D[k + 1].width, 1 / D[k + 1].height); uU.uK.value = .85; pass(upM, D[k], true); } }
      // 太陽
      const sp = now4.set(o.sun.x * 1e5 + camera.position.x, o.sun.y * 1e5 + camera.position.y, o.sun.z * 1e5 + camera.position.z, 1).applyMatrix4(now), on = sp.w > 0, sx = sp.x / sp.w * .5 + .5, sy = sp.y / sp.w * .5 + .5, close = on ? clamp(1.45 - Math.max(Math.abs(sx - .5), Math.abs(sy - .5)), 0, 1) : 0; sunU.uS.value.set(sx, sy, on ? 1 : 0); fU.uA.value.set(w / h, 1); maskM.uniforms.uA.value.set(w / h, 1);
      let rayK = 0; if (Q.rays && close > 0) { rayK = close * (o.rays ?? 1); pass(maskM, T.rays[1]); rayU.uT.value = T.rays[1].texture; rayU.uK.value = .55; pass(rayM, T.rays[0]); rayU.uT.value = T.rays[0].texture; rayU.uK.value = .10; pass(rayM, T.rays[1]); }
      fU.uScene.value = S.texture; fU.uBloom.value = T.down[0].texture; fU.uTiny.value = T.down[T.down.length - 1].texture; fU.uRays.value = T.rays[1].texture; fU.uSunK.value.set(o.sunE[0], o.sunE[1], o.sunE[2], rayK); fU.uExp.value = o.exp; fU.uLook.value.w = inner ? .98 : 1.42; fU.uT.value = (fU.uT.value + .0167) % 97; fU.uWet.value = o.wet || 0; if (o.rush) fU.uRush.value.fromArray(o.rush); else fU.uRush.value.z = 0; pass(lastM, null);
      last.copy(now); eye0.copy(camera.position); fresh = false; renderer.autoClear = true;
    }
  };
  const now4 = new THREE.Vector4(); return P;
}
