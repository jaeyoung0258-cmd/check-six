'use strict';
/* ==================================================================
   海・島と、機体に映り込む景色。地形は Sentinel-2 の画像と標高データ(通営・閑山島・巨済の 64km 四方)
   座標は sim.js と同じ x=東, y=上, z=南(m)。原点は地図の中心
   ================================================================== */
const MAP = 32000, NEAR = 14400, HMAX = 790, FIELD = CV.L;   // 地図の半辺、高解像度部分の半辺、最高標高、雲のくり返し
const SHOT = SUN.clone();                                    // 衛星画像を撮った時の太陽。画像に焼き付いた陰をここから戻す

/* 波の法線(RG)、樹冠の粒(B)、大きなむら(A)。継ぎ目なしの1枚 */
function makeNoise() {
  const N = 256, rnd = seeded(11), d = new Uint8Array(N * N * 4), hx = new Float32Array(N * N), hy = new Float32Array(N * N), W = [];
  for (let i = 0; i < 34; i++) { const a = -.5 + gauss(rnd) * .75, k = 2 + Math.pow(rnd(), 1.4) * 26; const kx = Math.round(Math.cos(a) * k), ky = Math.round(Math.sin(a) * k); if (!kx && !ky) continue; W.push([kx, ky, rnd() * 6.283, 1 / Math.pow(Math.hypot(kx, ky), .72)]); }
  const S = new Float32Array(1024); for (let i = 0; i < 1024; i++) S[i] = Math.cos(i / 1024 * 6.283185);
  for (const [kx, ky, p, a] of W) { const kp = p / 6.283185 * 1024; for (let y = 0; y < N; y++) for (let x = 0, q = y * N; x < N; x++, q++) { const c = S[((kx * x + ky * y) * 4 + kp) & 1023] * a; hx[q] += c * kx; hy[q] += c * ky; } }
  let mx = 0; for (let i = 0; i < N * N; i += 7) mx = Math.max(mx, Math.abs(hx[i]), Math.abs(hy[i]));
  const G = 34, cell = N / G, P = Array.from({ length: G * G }, () => [rnd(), rnd(), .6 + rnd() * .5]);
  const lat = (n) => { const v = Float32Array.from({ length: n * n }, () => rnd()); return (x, y) => { x *= n; y *= n; const i = Math.floor(x), j = Math.floor(y), u = smooth(x - i), w = smooth(y - j), a = (p, q) => v[((q % n + n) % n) * n + (p % n + n) % n]; return lerp(lerp(a(i, j), a(i + 1, j), u), lerp(a(i, j + 1), a(i + 1, j + 1), u), w); }; };
  const F = [lat(4), lat(8), lat(16), lat(32), lat(64)];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const q = y * N + x, cx = Math.floor(x / cell), cy = Math.floor(y / cell); let m = 9;
    for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const p = P[((cy + j + G) % G) * G + (cx + i + G) % G], ax = (cx + i + p[0]) * cell - x, ay = (cy + j + p[1]) * cell - y; m = Math.min(m, Math.hypot(ax, ay) / cell / p[2]); }
    let f = 0; F.forEach((g, i) => { f += g(x / N, y / N) * Math.pow(.55, i); });
    d[q * 4] = clamp(127.5 + hx[q] / mx * 127, 0, 255); d[q * 4 + 1] = clamp(127.5 + hy[q] / mx * 127, 0, 255); d[q * 4 + 2] = clamp(1.05 - m * .95, 0, 1) * 255; d[q * 4 + 3] = clamp(f / 2.1, 0, 1) * 255;
  }
  const t = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}

/* 空の丸天井。巻雲、星、太陽 */
function makeDome(noise) {
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), new THREE.ShaderMaterial({
    uniforms: { ...airU, uNoise: { value: noise } }, side: THREE.BackSide, depthWrite: false, depthFunc: THREE.LessEqualDepth,
    vertexShader: `varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position*100.,1.); gl_Position=p.xyww; }`,
    fragmentShader: `varying vec3 vD; uniform sampler2D uNoise; uniform float uTime; ${SKY_GLSL} ${NIGHT_SKY}
      void main(){ vec3 d=normalize(vD); vec3 h=hazeColor(d),c=d.y<0.?h:mix(h,skyColor(d),smoothstep(0.,.03,d.y)); ${FIFTY ? '{ float w=.55*exp(-abs(d.y)*20.)*smoothstep(4500.,8000.,cameraPosition.y); c=mix(c,vec3(dot(c,vec3(.32,.57,.11)))*vec3(1.05,1.,.97),w); }      /* 高い空の地平線は、下の層の霞で白っぽい */' : ''} float s=dot(d,uSun); if(uNight>.5&&d.y>-.005) c+=stars(d);
        float up=9400.-cameraPosition.y; if(d.y>.012&&up>300.){          // 高い所の巻雲
          float R=6371000.,b=R*d.y,t=-b+sqrt(b*b+2.*R*up); vec2 p=(cameraPosition.xz+d.xz*t)+uTime*14.; vec2 q=vec2(dot(p,vec2(.86,.51)),dot(p,vec2(-.51,.86)));
          float lo=clamp(log2(t/16000.),0.,5.); vec4 a=textureLod(uNoise,q/vec2(74000.,31000.),lo); vec2 w=(a.rg-.5)*.16+(a.a-.5)*.22; float f=${FIFTY ? 'textureLod(uNoise,q/vec2(33000.,7600.)+w,lo+1.5).a*.66+textureLod(uNoise,q/vec2(13500.,3300.)+w*1.9,lo+2.6).a*.34' : 'textureLod(uNoise,q/vec2(33000.,6100.)+w,lo).a*.62+textureLod(uNoise,q/vec2(12500.,1900.)+w*1.9,lo+.6).a*.38'};
          float k=smoothstep(${FIFTY ? '.47,.84' : '.50,.86'},f+(a.a-.5)*.55)*smoothstep(.012,.12,d.y)*smoothstep(300.,2500.,up); vec3 L=(uTopSun*(.050+.42*miePhase(s)*.35)+uTopSky*.20); c=mix(c,L*airLoss(cameraPosition,cameraPosition+d*min(t,60000.))+c*.45,k*.42); }
        if(uNight>.5) c=moonOn(c,d,s); else c+=uTopE*(smoothstep(.999955,.999972,s)*60.+pow(max(s,0.),9000.)*1.2)*smoothstep(-.01,.02,d.y);
        vec4 x=wxTo(cameraPosition+d*70000.); gl_FragColor=vec4(c*x.a+x.rgb,1.); }` })); dome.frustumCulled = false; dome.renderOrder = 10; return dome;
}

/* ---------- 地面と海 ---------- */
function makeWorld(tex, few, clouds) {
  const group = new THREE.Group(), noise = makeNoise(); group.userData.land = 1;      // 景色の側に描く(post.js)
  for (const k of ['far', 'near', 'relief']) { const t = tex[k]; t.flipY = false; t.wrapS = t.wrapT = k === 'near' ? THREE.ClampToEdgeWrapping : THREE.MirroredRepeatWrapping; t.colorSpace = k === 'relief' ? THREE.NoColorSpace : THREE.SRGBColorSpace; t.anisotropy = k === 'relief' ? 1 : few ? 4 : 8; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; }

  // 標高を JS 側でも読めるようにする
  const im = tex.relief.image, N = im.width, c = document.createElement('canvas'); c.width = c.height = N; const q = c.getContext('2d', { willReadFrequently: true }); q.drawImage(im, 0, 0); const px = q.getImageData(0, 0, N, N).data, H = new Uint8Array(N * N), SD = new Uint8Array(N * N); for (let i = 0; i < H.length; i++) { H[i] = px[i * 4]; SD[i] = px[i * 4 + 1]; }
  const fold = v => { v = ((v % 2) + 2) % 2; return v > 1 ? 2 - v : v; }, at = (i, j) => H[clamp(j, 0, N - 1) * N + clamp(i, 0, N - 1)];
  groundAt = (x, z) => { const u = fold((x + MAP) / (2 * MAP)) * N - .5, v = fold((z + MAP) / (2 * MAP)) * N - .5, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, h = lerp(lerp(at(i, j), at(i + 1, j), a), lerp(at(i, j + 1), at(i + 1, j + 1), a), b) / 255; return h > .004 ? HMAX * Math.pow(h, 1.5) : 0; };

  const uni = airU, dome = makeDome(noise); group.add(dome);

  const M = few ? 64 : 96, cell0 = few ? 48 : 32, levels = 7, half = M / 2;
  const grid = hole => {                      // 外側ほど粗い格子の輪
    const P = [], I = [], w = M + 1; for (let j = 0; j <= M; j++) for (let i = 0; i <= M; i++) P.push(i - half, 0, j - half);
    const k = hole ? M / 4 - 2 : -1;
    for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) { const a = i - half, b = j - half; if (hole && a >= -k && a < k && b >= -k && b < k) continue; const v = j * w + i; I.push(v, v + w, v + 1, v + 1, v + w, v + w + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); return g;
  };
  const full = grid(false), ringG = grid(true), rings = [];
  const shared = { ...uni, uRelief: { value: tex.relief }, uFar: { value: tex.far }, uNear: { value: tex.near }, uNoise: { value: noise }, uShade: { value: clouds.shade }, uShot: { value: SHOT }, uEye: { value: new THREE.Vector3() }, uScan: { value: null }, uScanB: { value: new THREE.Vector4(0, 0, 1, 0) }, uScanR: { value: new THREE.Vector4(0, 0, 0, 0) } }, low = makeLow(shared, SD, N); Object.assign(shared, low.u); const wash = makeWash(low, shared); group.add(wash.mesh);
  const vs = `uniform sampler2D uRelief; uniform vec3 uEye; uniform vec3 uGrid; varying vec3 vW,vT,vH; ${SKY_GLSL} ${LOW_HEAD}
    const float MAP=${MAP}.;
    void main(){ vec2 g=position.xz; float cell=uGrid.z; vec2 w=uGrid.xy+g*cell;
      vec2 e=abs(w-uEye.xz)/(cell*${half}.); float m=smoothstep(.72,.93,max(e.x,e.y));
      w-=mod(g,2.)*cell*m*vec2(1.); float lod=max(0.,log2(cell/${(2 * MAP / N).toFixed(2)}))+m;
      float h=textureLod(uRelief,(w+MAP)/(2.*MAP),lod).r; h=h>.004?${HMAX}.*pow(h,1.5):0.;
#ifdef LOW
      vO=textureLod(uOpen,(w+MAP)/(2.*MAP),0.).r;
#endif
      vec2 d=w-uEye.xz; vW=vec3(w.x,h,w.y); vec3 V=vW-cameraPosition; vT=airLoss(cameraPosition,vW); vH=hazeColor(normalize(V))*(1.-vT); gl_Position=projectionMatrix*viewMatrix*vec4(w.x,h-dot(d,d)/12742000.,w.y,1.); }`;
  const fs = `uniform sampler2D uRelief,uFar,uNear,uNoise,uShade; uniform float uTime; uniform vec3 uShot; varying vec3 vW,vT,vH; ${SKY_GLSL} ${LOW_HEAD}
    const float MAP=${MAP}.;
#ifndef LOW
    uniform float uOld;
#endif
${TALE ? `
    /* 레이더 が届く海は明るく、島の陰は暗く。uScan: 届くかどうかの地図  uScanB: 地図の左上 x z、一辺、濃さ  uScanR: 레이더 の場所 x z、帯の向き(rad)、帯の明るさ。帯は向きの角が減る方へ回り、通ったばかりの所がしばらく光る */
    uniform sampler2D uScan; uniform vec4 uScanB,uScanR;
    vec3 scanSea(vec3 S,vec2 p,vec3 E){ vec2 q=(p-uScanB.xy)/uScanB.z+(texture2D(uNoise,p/1300.).rg-.5)*.010+(texture2D(uNoise,p/310.).gb-.5)*.004; float in_=step(0.,min(min(q.x,q.y),min(1.-q.x,1.-q.y))),v=mix(1.,smoothstep(.22,.78,texture2D(uScan,q).r),in_); vec2 d=p-uScanR.xy; float r=length(d),a=mod(atan(d.x,-d.y)-uScanR.z+3.14159,6.28318)-3.14159,w=.010+70./max(r,300.),k=a>0.?exp(-a*5.)*.50+exp(-a*a/(w*w)):exp(-a*a/(w*w*.16));
      return mix(S,S*mix(vec3(.30,.36,.46),vec3(1.16,1.18,1.14),v)+vec3(.55,1.,.82)*E*.3183*k*v*uScanR.w*smoothstep(26000.,9000.,r),uScanB.w); }` : ''}
    vec2 gx,gy; float relief(vec2 q){ float h=textureGrad(uRelief,(q+MAP)/(2.*MAP),gx/(2.*MAP),gy/(2.*MAP)).r; return h>.004?${HMAX}.*pow(h,1.5):0.; }
${LAND_GLSL} ${LOW_LAND.head} ${NIGHT_LAND}
    void main(){
      vec2 p=vW.xz; gx=dFdx(p); gy=dFdy(p); vec2 gh=vec2(dFdx(vW.y),dFdy(vW.y)); vec2 uv=(p+MAP)/(2.*MAP), nv=(p+${NEAR}.)/${2 * NEAR}.; vec3 V=vW-cameraPosition; float D=length(V); V/=D;
      vec2 e=abs(nv*2.-1.); float nk=1.-smoothstep(.93,.995,max(e.x,e.y));
      vec3 alb=mix(texture2D(uFar,uv).rgb,texture2D(uNear,nv).rgb,nk);
      float sd=(texture2D(uRelief,uv).g*255.-128.)*4.;
      vec4 n1=texture2D(uNoise,p/2300.), n2=texture2D(uNoise,p/610.+.37), n3=texture2D(uNoise,p/143.+.71), n4=texture2D(uNoise,vec2(p.y,-p.x)/39.+.13);
      float shade=mix(.10,1.,texture2D(uShade,(p+uSun.xz/uSun.y*(1240.+uCl.x-vW.y))/${FIELD}.).r)*wxShade(vW),wet=wxWet(p);
#ifdef LOW
      if(uMarks>0.) shade*=castAt(vW);
#endif
      float k3=exp(-D/650.), land=smoothstep(-5.+3.*k3,8.-5.*k3,sd+(n3.a-.5)*13.+(n4.a-.5)*9.*k3);
      vec3 sunH=uSunE*uSun.y*shade, c=vec3(0.);
      if(land>0.){                                       // 陸:衛星画像に、近い時だけ樹冠や畑の粒を足す
        float kd=0.,road=0.,gl=0.,ao=1.;
#ifdef LOW
        kd=uLow*smoothstep(2950.,1700.,D); float kz=1.-kd*.86;
#else
        const float kz=1.;
#endif
        float k1=exp(-D/5200.), k2=exp(-D/1700.), green=smoothstep(.0,.05,alb.g-max(alb.r,alb.b)*.98);
        vec3 L=alb*max(.22,1.+(n2.b-.42)*.62*k1*mix(.35,1.,green)+(n3.b-.42)*1.05*k2*mix(.40,1.,green)*kz+(n4.b-.42)*.95*k3*mix(.25,1.,green)*kz+(n1.a-.5)*.25+(n4.a-.5)*.5*k3*(1.-green)*kz);
        vec3 use=landUse(L); float raw=dot(L,vec3(.3,.6,.1)); L=landTone(L,use);
        vec2 s=vec2(75.,0.); vec3 N=normalize(vec3(relief(p-s.xy)-relief(p+s.xy),150.,relief(p-s.yx)-relief(p+s.yx))),N2=N;
#ifdef LOW
        if(kd>.01) nearLand(p,use,raw,D,sd,n1,n2,n3,N,LOW>1?relief(p):vW.y,gh,kd,L,N2,ao,gl,road);
#endif
        L=pow(mix(vec3(dot(L,vec3(.3,.6,.1))),L,.88),vec3(1.18))*vec3(1.06,1.,.84)*.92;
        if(uWs.x>0.){ float l0=dot(L,vec3(.3,.6,.1)); L=mix(L,vec3(.70,.73,.78)*(.82+1.1*min(l0,.20)),min(1.,uWs.x*1.12)*smoothstep(.26,.56,n2.a*.45+n1.a*.35+n3.a*.20+.12*uWs.x+vW.y*.0006)*(1.-road*.45)*(1.-.40*use.x)*.96); L=mix(L,vec3(dot(L,vec3(.3,.6,.1)))*vec3(.96,1.,1.05),uWs.x*.55); } float rel=clamp(max(dot(N2,uSun),0.)/max(dot(N,uShot),.16)*uShot.y/uSun.y,0.,3.2);
        c=L*.3183*(sunH*mix(1.,rel,.92)+uSkyE*(.55+.45*N.y))*ao; if(uNight>.5) c+=cityLights(p,alb,D,sd,N.y);
        for(int i=0;i<2;i++) if(uLamp[i].w>0.){ vec3 l=uLamp[i].xyz-vW; float q=dot(l,l); c+=L*.3183*uLampC[i]*max(dot(N2,l)/sqrt(q),0.)/(q+uLamp[i].w); }
#ifdef LOW
        if(gl>.01){ vec3 R=reflect(V,vec3(0.,1.,0.)); R.y=abs(R.y)+.02; float f=.03+.97*pow(1.-max(-V.y,0.),5.); c=mix(c,c*.35+skyAlt(normalize(R),60.)*f+uSunE*shade*f*.6*pow(max(dot(normalize(R),uSun),0.),900.)*18.,gl); }
#endif
        }
      if(land<1.){                                       // 海:水の色 + 空の映り込み + 太陽のきらめき
        if(uOld>.5&&sd<-30.){ vec3 m4=mix(texture2D(uFar,uv,3.).rgb,texture2D(uNear,nv,4.4).rgb,nk),m6=mix(texture2D(uFar,uv,4.8).rgb,texture2D(uNear,nv,6.3).rgb,nk); alb=min(m4,mix(m4,m6,smoothstep(-60.,-260.,sd))); }      // 衛星画像に写り込んだ養殖いかだの筋を、1950年代では均しておく
        float t=uTime; vec2 w1=textureGrad(uNoise,p/1500.+vec2(t*.0040,t*.0016),gx/1500.,gy/1500.).rg*2.-1., w2=textureGrad(uNoise,p/390.+vec2(-t*.007,t*.011),gx/390.,gy/390.).rg*2.-1., w3=textureGrad(uNoise,p/97.+vec2(t*.03,-t*.021),gx/97.,gy/97.).rg*2.-1., w4=textureGrad(uNoise,p.yx/27.+vec2(-t*.07,t*.05),gx.yx/27.,gy.yx/27.).rg*2.-1.;
        float a1=exp(-D/30000.),a2=exp(-D/8000.),a3=exp(-D/2300.),a4=exp(-D/700.); vec2 w=w1*.045*a1+w2*.060*a2+w3*.080*a3+w4*.070*a4;${LOW_SEA.wave}
        float v2=.0030+.0035*(1.-a2)+.0055*(1.-a3)+.0050*(1.-a4)+.010*(1.-a1)+.006*n2.a*n1.a+.022*wet;       // 見えない細かな波の傾き。雨に打たれると、ざらついて映り込みが鈍る
        vec3 N=normalize(vec3(w.x,1.,w.y)); float cv=max(dot(N,-V),.03),F=.02+.98*pow(1.-cv,5.); F=min(F,mix(.92,.46,smoothstep(600.,14000.,D)));
        vec3 R=reflect(V,N); R.y=abs(R.y)+.03+v2*1.6; R=normalize(R); vec3 body=mix(vec3(dot(alb,vec3(.2,.5,.3))),alb,.66); body=pow(body,vec3(1.20))*vec3(.24,.46,.56)*(.84+.32*n1.a)+vec3(.0008,.0050,.0095);${LOW_SEA.body}
        vec3 S=body*.3183*(sunH*1.02+uSkyE)*(1.-F)+skyAlt(R,60.)*F*mix(.74,1.,shade);
        vec3 h=normalize(uSun-V); float ch=max(dot(N,h),.02),tn=(1.-ch*ch)/(ch*ch),Fh=.02+.98*pow(1.-max(dot(h,-V),0.),5.); S+=uSunE*shade*Fh*exp(-tn/v2)/(3.1416*v2*pow(ch,4.)*4.*max(cv,.10))*(.45+1.1*n3.a*n2.a*2.); if(uNight>.5) S+=boatLights(p,D,w*.8);
        for(int i=0;i<2;i++) if(uLamp[i].w>0.){ vec3 l=uLamp[i].xyz-vW; float q=dot(l,l); l/=sqrt(q); vec3 g=normalize(l-V); float gh=max(dot(N,g),.02),gn=(1.-gh*gh)/(gh*gh); S+=uLampC[i]/(q+uLamp[i].w)*(${TALE ? 'mix(vec3(dot(body,vec3(.30,.45,.25))),body,.34)' : 'body'}*.3183*l.y+(.02+.98*pow(clamp(1.-dot(g,-V),0.,1.),5.))*exp(-gn/v2)/(3.1416*v2*pow(gh,4.)*4.*max(cv,.10))); }
        float cap=smoothstep(.77,.95,n3.a*.55+n4.a*.35+n1.a*.25)*smoothstep(.62,.92,n2.b)*exp(-D/5200.)*.60; S=mix(S,vec3(.75)*.3183*(sunH+uSkyE),cap*.5);
        float surf=smoothstep(-20.,-3.,sd+(n3.a-.5)*24.+(n4.a-.5)*16.*k3+sin(t*.7+n2.a*14.)*5.)*(1.-land); S=mix(S,vec3(.62,.70,.70)*.3183*(sunH+uSkyE),surf*(.42+.2*n4.b)*exp(-D/6500.)
#ifdef LOW
          *(1.-.88*uLow*exp(-D/3400.))
#endif
          );${LOW_SEA.foam}${TALE ? '\n        if(uScanB.w>0.) S=scanSea(S,p,sunH+uSkyE);' : ''}
        c=mix(S,c,land); }
      if(uFl.w>0.) c+=mix(alb,vec3(.5),.4)*uFl.w*vec3(.55,.62,.80)*.35; vec4 x=wxTo(vW); gl_FragColor=vec4((c*vT+vH)*x.a+x.rgb,1.);
    }`;
  for (let l = 0; l < levels; l++) {
    const m = new THREE.ShaderMaterial({ uniforms: { ...shared, uGrid: { value: new THREE.Vector3(0, 0, cell0 * 2 ** l) } }, vertexShader: vs, fragmentShader: fs, defines: {} });
    const mesh = new THREE.Mesh(l ? ringG : full, m); mesh.frustumCulled = false; mesh.renderOrder = 1 + l * .1; mesh.plain = m; rings.push(mesh); group.add(mesh);
  }
  let town = null, coast = null; const swatch = [];      // swatch: 低空用の材質を先に用意させるための、描かない見本
  return {
    group, uni, clouds, dome, noise, low, shared, wash,
    /* 低空の家と木。画質に合わせて数を変える */
    settle(n) { if (n) { low.bake(n); wash.ready(); } for (const o of swatch.splice(0)) o.removeFromParent(); rings.forEach((r, l) => { if (l > 1) return; r.fine?.dispose(); r.fine = null; if (n) { r.fine = r.plain.clone(); r.fine.uniforms = r.plain.uniforms; r.fine.defines = { LOW: n }; swatch.push(new THREE.Mesh(ringG, r.fine)); } r.material = r.fine || r.plain; }); town?.dispose(); town = n ? makeTown(shared, n) : null; if (town) group.add(town.group); coast?.dispose(); coast = n ? makeCoast(shared, n) : null; if (coast) { group.add(coast.group); setTimeout(() => coast?.ask(), 1500); } for (const o of swatch) { o.visible = false; group.add(o); }
      if (n && mode !== 'load' && post?.targets.main) { const t = renderer.getRenderTarget(); for (const [o, to] of [[group, post.targets.main], [fxScene, post.targets.b]]) { renderer.setRenderTarget(to); renderer.compile(o, camera, o === group ? scene : null); } renderer.setRenderTarget(t); } }, get town() { return town; }, get coast() { return coast; },
    update(cam, dt) {
      WX.step(dt); uni.uTime.value += dt; shared.uEye.value.copy(cam.position); const agl = low.look(cam.position); for (const r of rings) if (r.fine) r.material = low.u.uLow.value > 0 ? r.fine : r.plain; if (town) { if (mode === 'menu') low.prep(); wash.update(dt); coast.update(dt, agl); } town?.update(cam.position);
      for (const r of rings) { const g = r.plain.uniforms.uGrid.value, s = g.z * 2; g.x = Math.round(cam.position.x / s) * s; g.y = Math.round(cam.position.z / s) * s; }
    }
  };
}

/* 機体に映り込む景色。空・雲・海の色だけの小さな場面から作る */
let envRT = null;
function makeEnvironment(renderer) {
  const s = new THREE.Scene(), m = new THREE.ShaderMaterial({
    uniforms: airU, side: THREE.BackSide, vertexShader: 'varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 vD; uniform vec3 uSunC; ${SKY_GLSL}
      float h3(vec3 p){ return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453); } float vn(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); float r=0.; for(int k=0;k<8;k++){ vec3 o=vec3(k&1,(k>>1)&1,k>>2); vec3 w=mix(1.-f,f,o); r+=h3(i+o)*w.x*w.y*w.z; } return r; }
      void main(){ vec3 d=normalize(vD),c; float cl=vn(d*4.+3.)*.6+vn(d*9.)*.3+vn(d*19.)*.1; vec3 white=uSunC*.18+uSkyE*.2;
        if(d.y>0.){ c=skyAlt(d,uWx.x>.5&&uWx.y>0.?uWx.y*.5:2500.); c=mix(c,white*(.75+.5*max(dot(d,uSun),0.)),smoothstep(.52,.66,cl)*smoothstep(.42,.06,d.y)*.9*(1.-uWx.x)); }
        else { ${FIFTY ? 'c=mix(vec3(.30,.35,.44)*(uSunE*.10+uSkyE*.62)+white*.55*smoothstep(-.02,.8,dot(normalize(d.xz+1e-5),normalize(uSun.xz))),hazeColor(d),exp(d.y*6.)*.8); gl_FragColor=vec4(min(c,vec3(12.)),1.); return;' : ''} vec3 g=mix(vec3(.020,.050,.062),vec3(.060,.075,.040),smoothstep(.46,.56,vn(d*5.+9.)))*.3183*(uSunE*uSun.y+uSkyE); c=mix(g,hazeColor(d),exp(d.y*7.)*.9); c=mix(c,white*.9,smoothstep(.60,.70,cl)*.8*smoothstep(0.,-.12,d.y)*(1.-uWx.x)); vec3 r=vec3(d.x,-d.y,d.z); c+=uSunE*.10*pow(max(dot(r,uSun),0.),60.); }
        gl_FragColor=vec4(min(c,vec3(12.)),1.); }`
  });
  const ball = new THREE.SphereGeometry(10, 32, 24); s.add(new THREE.Mesh(ball, m)); const g = new THREE.PMREMGenerator(renderer), t = g.fromScene(s, .008); g.dispose(); m.dispose(); ball.dispose(); envRT?.dispose(); envRT = t; return t.texture;
}
/* 縁を何点かで平均する時、面に掛かっていない画素の中心で値を引き延ばすと、法線が裏返って輪郭に白い粒が並ぶ。面の中の点で計算させる */
const CENTROID = [['vertexShader', '#undef varying\n#define varying centroid out\n'], ['fragmentShader', '#undef varying\n#define varying centroid in\n']];
/* 景色の中に置く材質に、空気の霞をかける */
function airy(m, more) {
  m.onBeforeCompile = s => { Object.assign(s.uniforms, airU, more?.uniforms); for (const [k, q] of CENTROID) s[k] = q + s[k]; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;').replace('#include <project_vertex>', '#include <project_vertex>\nvWp=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vWp;\n${SKY_GLSL}\n${more?.head || ''}`).replace('#include <fog_fragment>', 'gl_FragColor.rgb=throughAir(gl_FragColor.rgb,vWp);'); more?.edit?.(s); };
  m.customProgramCacheKey = () => 'airy' + (more?.key || ''); return m;
}
