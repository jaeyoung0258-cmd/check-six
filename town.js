'use strict';
/* ==================================================================
   低空の家並みと森と磯の岩。衛星画像の色から土地の使われ方を見分け(landUse)、カメラの近くだけ立体で建てる
   置き場所はマス目ごとの乱数で決まるので、離れて戻っても同じ家が同じ所にある
   マス目は 5×5 の区画に分け、画面に入らない区画は描かない
   ================================================================== */
function makeTown(shared, q) {
  const group = new THREE.Group(), set = [], hi = q > 1;
  const HEAD = `${SKY_GLSL}
    uniform sampler2D uRelief,uNear,uFar,uShade,uRoad; uniform vec4 uRoadO; uniform vec2 uBase; uniform vec3 uEye; uniform float uR,uIn,uOld; uniform vec4 uGust[2]; uniform vec2 uGustK; uniform float uTime;
    const float MAP=${MAP}.,NEAR=${NEAR}.;
    float h1(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x*7.31); } ${LAND_GLSL} ${LOTS_GLSL}`;
  const place = `
    float hAt(vec2 p){ float r=textureLod(uRelief,(p+MAP)/(2.*MAP),0.).r; return r>.004?${HMAX}.*pow(r,1.5):0.; }
    vec3 tint(vec2 p,float lod){ vec2 e=abs(p)/NEAR; return max(e.x,e.y)<.985?textureLod(uNear,(p+NEAR)/(2.*NEAR),lod).rgb:textureLod(uFar,(p+MAP)/(2.*MAP),max(0.,lod-1.6)).rgb; }
    vec3 look(vec2 p,out float h,out float sd){ vec3 r=textureLod(uRelief,(p+MAP)/(2.*MAP),0.).rgb; h=r.r>.004?${HMAX}.*pow(r.r,1.5):0.; sd=(r.g*255.-128.)*4.; return tint(p,1.); }
    float onRoad(vec2 p,float gap){ if(uRoadO.w<.5) return 0.; vec2 r=(p-uRoadO.xy)/uRoadO.z; if(r.x<=0.||r.y<=0.||r.x>=1.||r.y>=1.) return 0.; vec4 t=textureLod(uRoad,r,0.); return t.g>.6&&abs(t.r-.5)*48.<3.+1.9*t.b+gap?1.:0.; }
    float shadeAt(vec3 w){ return mix(.10,1.,textureLod(uShade,(w.xz+uSun.xz/uSun.y*(1240.-w.y))/${FIELD}.,0.).r); }`;
  /* geo を N×N のマスに並べる。o.inner より近いマスは、細かい形の組が受け持つ */
  const build = (geo, N, cell, vs, fs, o = {}) => {
    const B = N > 60 ? hi ? 5 : 3 : N > 36 ? 3 : 1, u = { ...airU, uRelief: shared.uRelief, uNear: shared.uNear, uFar: shared.uFar, uShade: shared.uShade, uRoad: shared.uRoad, uRoadO: shared.uRoadO, uGust: shared.uGust, uGustK: shared.uGustK, uEye: shared.uEye, uFine: shared.uFine, uNoise: shared.uNoise, uBase: { value: new THREE.Vector2() }, uR: { value: N * cell * .49 }, uIn: { value: o.inner || 0 } };
    const m = new THREE.ShaderMaterial({ uniforms: u, side: o.side ?? THREE.FrontSide, vertexShader: HEAD + place + `const float CELL=${cell.toFixed(1)}; attribute vec2 aI; varying vec3 vN,vW,vT,vH,vC,vB,vD; varying float vS;\n` + vs, fragmentShader: `${SKY_GLSL} uniform float uOld; uniform sampler2D uFine; varying vec3 vN,vW,vT,vH,vC,vB,vD; varying float vS;\n` + fs }), L = [];
    for (let bj = 0; bj < B; bj++) for (let bi = 0; bi < B; bi++) {
      const [x0, x1, y0, y1] = [bi, bi + 1, bj, bj + 1].map(v => Math.round(v * N / B) - (N >> 1)), I = []; for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) { const d = Math.hypot(Math.max(Math.abs(i) - 1, 0), Math.max(Math.abs(j) - 1, 0)) * cell; if (d < N * cell * .49) I.push(i, j); } if (!I.length) continue;
      const g = new THREE.InstancedBufferGeometry(); for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]); if (geo.index) g.setIndex(geo.index); g.setAttribute('aI', new THREE.InstancedBufferAttribute(new Float32Array(I), 2)); g.instanceCount = I.length / 2;
      const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = .5; mesh.visible = false; group.add(mesh); L.push({ mesh, x: (x0 + x1) / 2 * cell, z: (y0 + y1) / 2 * cell, r: Math.hypot(x1 - x0, y1 - y0) / 2 * cell + 30 });
    }
    set.push({ L, u, cell, m, lots: o.lots, rock: o.rock });
  };
  const END = `vec3 V=vW-cameraPosition; vT=airLoss(cameraPosition,vW); vH=hazeColor(normalize(V))*(1.-vT); vS=shadeAt(vW); vec2 dd=vW.xz-uEye.xz; gl_Position=projectionMatrix*viewMatrix*vec4(vW.x,vW.y-dot(dd,dd)/12742000.,vW.z,1.); }`, GONE = 'gl_Position=vec4(2.,2.,2.,1.); return;', WARM = 'vec3(1.05,1.,.88)';

  // 家とアパート。壁4面と、棟を持ち上げられる屋根。小さな家は切妻、ほかは陸屋根
  { const P = [], N = [], I = [], add_ = (v, n) => { const o = P.length / 3; for (const p of v) { P.push(...p); N.push(...n); } for (let i = 2; i < v.length; i++) I.push(o, o + i - 1, o + i); }, a = .5;
    add_([[-a, 0, a], [a, 0, a], [a, 1, a], [-a, 1, a]], [0, 0, 1]); add_([[a, 0, -a], [-a, 0, -a], [-a, 1, -a], [a, 1, -a]], [0, 0, -1]); add_([[a, 0, a], [a, 0, -a], [a, 1, -a], [a, 2, 0], [a, 1, a]], [1, 0, 0]); add_([[-a, 0, -a], [-a, 0, a], [-a, 1, a], [-a, 2, 0], [-a, 1, -a]], [-1, 0, 0]); add_([[-a, 1, a], [a, 1, a], [a, 2, 0], [-a, 2, 0]], [0, 1, 1]); add_([[a, 1, -a], [-a, 1, -a], [-a, 2, 0], [a, 2, 0]], [0, 1, -1]);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I);
    build(g, hi ? 130 : 84, 23, `void main(){ vec2 c=uBase+aI; vec4 r=vec4(h1(c),h1(c+17.3),h1(c+41.7),h1(c+73.1)); vec2 blk=floor(c/9.),cc=c-blk*9.; float zone=h1(blk+5.),avenue=0.;
        vec2 l=(c+.5+(r.xy-.5)*.16)*CELL; { vec2 b=vec2(69.,46.),f=l-floor(l/b)*b,e=min(f,b-f); l+=vec2(e.x<11.?(f.x<b.x*.5?1.:-1.)*(11.-e.x)*.7:0.,e.y<10.?(f.y<b.y*.5?1.:-1.)*(10.-e.y)*.7:0.); }      // 路地から少し引っ込める
        vec2 p=lotAt(l); float d=length(p-uEye.xz),grow=smoothstep(uR,uR*.72,d); if(grow<.02){ ${GONE} }
        float h,sd; vec3 a=look(p,h,sd); if(sd<15.||h>140.){ ${GONE} } vec3 u1=landUse(a),u4=landUse(tint(p,4.5)); float dx=abs(hAt(p+vec2(16.,0.))-hAt(p-vec2(16.,0.)))+abs(hAt(p+vec2(0.,16.))-hAt(p-vec2(0.,16.))),flat_=smoothstep(13.,6.,dx);
        float tower=step(.64,zone)*step(.34,u4.z)*step(55.,sd)*step(dx,7.)*(1.-uOld),want=u1.z*mix(.30,.95,smoothstep(.04,.30,u4.z))*flat_*(1.-.62*uOld); if(tower>.5) want=(mod(cc.x,2.)<.5&&mod(cc.y,3.)<.5&&cc.x<8.&&cc.y<8.)?u1.z*1.4:0.; if(r.z>=want||onRoad(p,mix(5.,11.,tower))>.5){ ${GONE} }
        float dense=smoothstep(.10,.34,u4.z),big=step(.90,r.w)*dense*(1.-uOld); vec3 s=tower>.5?vec3(37.,(34.+floor(h1(blk+2.)*9.)*2.9),11.5):mix(vec3(mix(8.,12.5,r.x),mix(3.0,3.6,r.y),mix(6.5,9.,r.z*1.3)),vec3(mix(11.,17.5,r.x),3.1*floor(mix(2.,5.9,r.y*r.y)),mix(9.,13.,fract(r.z*7.))),step(.45,r.x*.5+dense*.6)*(1.-uOld)); if(big>.5&&tower<.5) s=vec3(26.,7.5+4.*r.y,16.);
        float house=tower<.5&&s.y<4.?1.:0.; vec2 t=lotAt(l+vec2(4.,0.))-p; t=normalize(t); if(tower<.5&&r.y>.5) t=vec2(-t.y,t.x); s.y*=grow; vec3 q=vec3(position.x*s.x,position.y>1.5?s.y+house*2.1*grow:position.y*s.y,position.z*s.z); vec3 n=normal; if(n.y>.5) n=house>.5?normalize(vec3(0.,s.z*.5,sign(n.z)*2.1)):vec3(0.,1.,0.);
        vB=vec3(position.x*s.x,q.y,position.z*s.z); vD=vec3(r.w,fract(r.x*7.7),tower*(abs(normal.x)>.5?1.25:1.)+.5*house); vN=vec3(n.x*t.x-n.z*t.y,n.y,n.x*t.y+n.z*t.x); vW=vec3(p.x+q.x*t.x-q.z*t.y,h-1.4-dx*.12+q.y,p.y+q.x*t.y+q.z*t.x); vC=a;` + END,
      `void main(){ vec3 N=normalize(vN); float roof=step(.45,N.y),e=floor(vD.x*64.)/64.,tw=step(.75,vD.z),side=step(1.12,vD.z),hs=step(.25,vD.z)*(1.-tw),D=length(vW-cameraPosition); vec3 wall=vD.y<.34?vec3(.60,.58,.53):vD.y<.62?vec3(.50,.46,.40):vD.y<.82?vec3(.55,.55,.54):vec3(.36,.24,.19); if(tw>.5) wall=mix(vec3(.63,.62,.58),vec3(.52,.50,.46),step(.5,vD.y));
        vec3 top=e<.16?vec3(.13,.20,.31):e<.27?vec3(.33,.15,.09):e<.55?vec3(.17,.29,.20):e<.80?vec3(.35,.345,.33):vec3(.47,.46,.43); if(hs>.5) top=uOld>.5?(e<.72?vec3(.29,.225,.125)*(.8+.4*vD.y):vec3(.145,.14,.145)):e<.30?vec3(.13,.21,.33):e<.52?vec3(.34,.16,.10):e<.80?vec3(.16,.155,.16):vec3(.27,.30,.30); if(uOld>.5) wall=mix(vec3(.40,.31,.21),vec3(.52,.47,.38),vD.y); if(tw>.5) top=vec3(.33,.34,.32);
        float fade=exp(-D/900.); vec2 u=vec2(vB.x+vB.z,vB.y),fw=fwidth(u)+.001,g=fract(u/vec2(3.3,2.95)),ew=clamp(fw/vec2(3.3,2.95),.02,.5),w=smoothstep(vec2(.24,.32)-ew,vec2(.24,.32)+ew,g)*smoothstep(vec2(.78,.80)+ew,vec2(.78,.80)-ew,g); float win=w.x*w.y*(1.-roof)*fade; vec3 c=mix(wall,top,roof); if(tw>.5){ win=side>.5?0.:w.y*smoothstep(.04-ew.x*.5,.04+ew.x*.5,abs(fract(u.x/9.25)-.5)*2.)*(1.-roof)*fade*.92; c=mix(c,mix(vec3(.30,.36,.42),vec3(.52,.36,.24),step(.5,fract(vD.x*9.))),side*(1.-roof)*smoothstep(1.7,1.5,abs(vB.z))*.65); }
        c=mix(c,vec3(.05,.065,.08),win*.84); if(roof>.5&&hs<.5){ vec2 b=abs(vB.xz); c*=.84+.30*step(.5,fract(sin(dot(floor(vB.xz/2.7+.37),vec2(12.98,78.23)))*4375.5)); } c*=mix(.66,1.,smoothstep(0.,4.,vB.y))*(.88+.24*vD.y)*${WARM};
        float nl=max(dot(N,uSun),0.); vec3 o=c*.3183*(uSunE*nl*vS+uSkyE*(.62+.38*N.y)+uSunE*uSun.y*.10*(1.-N.y)*vS); o+=uSkyE*win*.05; gl_FragColor=vec4(o*vT+vH,1.); }`, { lots: 1 }); }

  /* 遠くの林に使う、輪(y)と角度だけを持つ形 */
  const crown = (n, rings) => { const P = [], I = []; for (let j = 0; j < rings.length; j++) for (let i = 0; i < n; i++) { const a = (i + (j & 1) * .5) / n * 6.28318; P.push(Math.cos(a), rings[j], Math.sin(a)); } for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + (i + 1) % n, c = a + n, d = b + n; if (j & 1) I.push(a, d, b, a, c, d); else I.push(a, c, b, b, c, d); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); return g; };
  /* 木。大きさの違う葉のかたまり k 個と、あれば幹。position は半球、aB は何番目のかたまりか(3は幹)。近くは3つ、遠くは2つで面も粗い */
  const clump = (n, k, R, trunk) => { const P = [], A = [], I = [], m = R.length; for (let b = 0; b < k; b++) { const o = P.length / 3; for (const [y, r] of R) for (let i = 0; i < n; i++) { const a = (i + b * .4) / n * 6.28318; P.push(Math.cos(a) * r, y, Math.sin(a) * r); A.push(b); } P.push(0, 1, 0); A.push(b); for (let j = 0; j < m - 1; j++) for (let i = 0; i < n; i++) { const a = o + j * n + i, c = o + j * n + (i + 1) % n; I.push(a, a + n, c, c, a + n, c + n); } for (let i = 0; i < n; i++) I.push(o + (m - 1) * n + i, o + m * n, o + (m - 1) * n + (i + 1) % n); }
    if (trunk) { const o = P.length / 3; for (const y of [0, 1]) for (let i = 0; i < 3; i++) { P.push(Math.cos(i * 2.094) * (1 - y * .45), y, Math.sin(i * 2.094) * (1 - y * .45)); A.push(3); } for (let i = 0; i < 3; i++) { const j = (i + 1) % 3; I.push(o + i, o + 3 + i, o + j, o + j, o + 3 + i, o + 3 + j); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aB', new THREE.Float32BufferAttribute(A, 1)); g.setIndex(I); return g; };
  const TREE_VS = far => `attribute float aB; void main(){ vec2 c=uBase+aI; vec4 r=vec4(h1(c+3.),h1(c+27.3),h1(c+61.7),h1(c+93.1)); vec2 p=(c+.5+(r.xy-.5)*.9)*CELL; float d=length(p-uEye.xz),grow=${far ? 'smoothstep(uR,uR*.66,d)' : '1.'}; if(grow<.02||${far ? 'd<uIn' : 'd>=uIn'}){ ${GONE} }
      float h,sd; vec3 a=look(p,h,sd); if(sd<9.){ ${GONE} } vec3 us=landUse(a); float wood=us.x,want=${hi ? 'max(wood*.96,(us.y*.035+us.z*.05)*step(18.,sd))' : 'wood*.96'}; if(r.z>=want||onRoad(p,2.5)>.5){ ${GONE} }
      float kind=h1(floor(c/6.)+3.)*.75+r.w*.40,pine=step(.46,kind),spire=step(.93,kind),s=mix(2.6,4.4,r.w)*mix(1.,.55,spire),t=mix(5.2,10.2,r.x*.6+.4*h1(floor(c/11.)))*grow; if(wood<.5){ s*=.75; t*=.7; }
      float an=r.x*6.283+aB*2.3,lump=.74+.52*h1(vec2(dot(position,vec3(3.7,1.9,5.3))+aB*3.1,r.x*91.)); vec3 b=aB<.5?vec3(0.,mix(.54,.68,pine),.82):aB<1.5?vec3(.52,mix(.36,.50,pine),.64):vec3(.46,mix(.66,.40,pine),.56); if(spire>.5) b=aB<.5?vec3(0.,.30,1.):aB<1.5?vec3(0.,.55,.72):vec3(0.,.78,.44);
      float th=mix(.38,${far ? '.26' : '.19'},pine); if(spire>.5) th=.24; vec3 q=vec3(cos(an)*b.x*s+position.x*b.z*s*lump,(b.y+position.y*th*(.6+.5*b.z)*mix(1.,lump,.5))*t,sin(an)*b.x*s+position.z*b.z*s*lump); vN=normalize(vec3(position.x,position.y*1.2+.12,position.z)); if(aB>2.5){ q=vec3(position.x*.22,position.y*t*b.y*1.25-2.,position.z*.22); vN=normalize(vec3(position.x,.1,position.z)); } float Y=clamp(q.y/t,0.,1.); vB=vec3(aB>2.5?9.:0.,Y,position.y);
      vec2 g=vec2(0.); for(int i=0;i<2;i++){ float k=i==0?uGustK.x:uGustK.y; if(k<.02) continue; vec2 v=p-uGust[i].xy,f=uGust[i].zw; float al=dot(v,f),la=dot(v,vec2(-f.y,f.x)); g+=(f*.6+vec2(-f.y,f.x)*sign(la))*k*exp(-la*la/420.)*smoothstep(14.,-8.,al)*exp(min(al,0.)/70.)*(1.+.5*sin(uTime*19.+r.x*20.)); } q.xz+=g*Y*Y*2.6; q.xz+=sin(uTime*1.7+r.xy*30.)*.10*Y;
      vD=vec3(r.w,r.x,pine); vW=vec3(p.x+q.x,h-1.5+q.y,p.y+q.z); vC=wood>.4?a:vec3(.20,.31,.17);` + END;
  /* 葉。輪郭は葉の粒で欠けさせて、面の少ない形でも縁がぎざぎざに見えるようにする。下側と奥は暗い */
  const GROVE_FS = `uniform sampler2D uNoise; void main(){ vec3 N=normalize(vN); vec2 p=vW.xz; float D=length(vW-cameraPosition),k=exp(-D/3400.); vec4 n2=texture2D(uNoise,p/610.+.37),n3=texture2D(uNoise,p/143.+.71),n4=texture2D(uNoise,vec2(p.y,-p.x)/39.+.13),g=texture2D(uNoise,vec2(p.x+vW.y*.9,p.y)/71.); vec2 e=vec2(.9/71.,0.); float gx=texture2D(uNoise,vec2(p.x+vW.y*.9,p.y)/71.+e).b-g.b,gz=texture2D(uNoise,vec2(p.x+vW.y*.9,p.y)/71.+e.yx).b-g.b;
      N=normalize(mix(N,vec3(0.,1.,0.),.42)-vec3(gx,0.,gz)*2.1*k); vec3 L=vC*max(.20,1.+(n2.b-.42)*.62+(n3.b-.42)*.95*k+(n4.b-.42)*.55*k+(g.b-.45)*1.05*k+(n2.a-.5)*.25); L=pow(mix(vec3(dot(L,vec3(.3,.6,.1))),L,.88),vec3(1.18))*vec3(1.06,1.,.84)*.92;
      float wrap=clamp((dot(N,uSun)+.20)/1.20,0.,1.),ao=mix(.52,1.06,smoothstep(.30,.95,vB.y))*mix(1.,mix(.55,1.15,smoothstep(.25,.75,g.b)),k); vec3 c=L*.3183*(uSunE*wrap*vS+uSkyE*(.55+.45*N.y))*ao; gl_FragColor=vec4(c*vT+vH,1.); }`;
  const TREE_FS = near => `void main(){ vec3 N=normalize(vN),V=normalize(vW-cameraPosition),a=pow(mix(vec3(dot(vC,vec3(.3,.6,.1))),vC,.84),vec3(1.2))*vec3(.98,.98,.78)*(.50+.50*vD.x)*mix(vec3(1.),vec3(1.16,.92,.62),step(.93,vD.y)*(1.-vD.z))*mix(vec3(1.),vec3(.64,.76,.74),vD.z); float leaf=1.,bark=step(8.,vB.x);
      ${near ? `float D=length(vW-cameraPosition),n=exp(-D/420.); vec3 w=abs(N); vec2 u=(w.y>.62?vW.xz:w.x>w.z?vW.zy:vW.xy)+vD.xy*50.; vec4 f=texture2D(uFine,u*.060),e=texture2D(uFine,u.yx*.155); float m=f.g*.55+e.g*.45; if(bark<.5&&abs(dot(N,V))*1.25+m<.80*smoothstep(330.,150.,D)) discard; N=normalize(N+vec3(f.b-.5+(e.b-.5)*.7,(m-.45)*1.1,f.a-.5+(e.a-.5)*.7)*1.8*n); leaf=mix(1.,.22+1.45*m,n);` : ''}
      float wrap=clamp((dot(N,uSun)+.30)/1.30,0.,1.),ao=mix(.10,1.16,smoothstep(.02,.95,vB.y))*mix(.42,1.,smoothstep(-.45,.45,vB.z))*leaf; if(bark>.5){ a=vec3(.10,.075,.055); ao=.45; } vec3 c=a*.3183*(uSunE*wrap*vS*1.16+uSkyE*(.55+.45*N.y))*ao; c+=a*uSunE*vS*.05*pow(max(dot(V,uSun),0.),3.)*(1.-bark); gl_FragColor=vec4(c*vT+vH,1.); }`;
  const TC = 6.6, IN = hi ? 195 : 118; build(clump(7, 3, [[-.42, .70], [.06, 1], [.62, .74]], 1), hi ? 60 : 38, TC, TREE_VS(0), TREE_FS(1), { inner: IN, side: THREE.DoubleSide }); build(clump(hi ? 6 : 5, 2, [[-.40, .92], [.34, .90]]), hi ? 196 : 104, TC, TREE_VS(1), TREE_FS(1), { inner: IN, side: THREE.DoubleSide });
  shared.uTown.value = (hi ? 130 : 84) * 23 * .49;
  shared.uRim.value = (hi ? 196 : 104) * TC * .49;
  // 遠くの林。何本かをまとめた低い山で、尾根と林の縁の輪郭だけを出す
  if (hi) build(crown(8, [0, 1, 2, 4]), 128, 21, `void main(){ vec2 c=uBase+aI; vec4 r=vec4(h1(c+7.),h1(c+29.3),h1(c+63.7),h1(c+97.1)); vec2 p=(c+.5+(r.xy-.5)*.8)*CELL; float d=length(p-uEye.xz),grow=smoothstep(uR,uR*.75,d)*smoothstep(uIn*.72,uIn,d); if(grow<.02){ ${GONE} }
      float h,sd; vec3 a=look(p,h,sd); if(sd<16.){ ${GONE} } float wood=landUse(a).x; if(r.z>=wood*1.05){ ${GONE} } float j=position.y,R=j<.5?1.:j<1.5?.92:j<2.5?.56:0.,Y=j<.5?0.:j<1.5?.45:j<2.5?.86:1.; float lump=.66+.68*h1(vec2(dot(position,vec3(3.7,1.9,5.3)),r.x*91.)),s=mix(7.5,12.5,r.w),t=mix(4.5,8.,r.x)*grow; vec3 q=vec3(position.x*R*lump*s,Y*t*(.8+.4*lump),position.z*R*lump*s);
      vN=normalize(vec3(position.x*.8,j<.5?.3:j<1.5?.5:1.2,position.z*.8)); vB=vec3(0.,.35+.65*Y,.6); vD=vec3(.35+.3*r.w,r.x*.8,.35); vW=vec3(p.x+q.x,h-1.5+q.y,p.y+q.z); vC=a;` + END, GROVE_FS, { inner: 620, side: THREE.DoubleSide });

  // 磯の岩。岸の線のすぐそばで、陸が立ち上がる所だけ
  { const g = new THREE.IcosahedronGeometry(1, 0); g.deleteAttribute('uv');
    build(g, hi ? 112 : 58, 8.6, `void main(){ vec2 c=uBase+aI; vec4 r=vec4(h1(c+5.),h1(c+37.3),h1(c+51.7),h1(c+83.1)); vec2 p=(c+.5+(r.xy-.5)*.95)*CELL; float d=length(p-uEye.xz),grow=smoothstep(uR,uR*.66,d); if(grow<.02){ ${GONE} }
        float h,sd; vec3 a=look(p,h,sd); if(sd<-15.||sd>6.){ ${GONE} } float hm=0.; for(int i=0;i<4;i++) hm=max(hm,hAt(p+vec2(i<2?1.:-1.,(i&1)==0?1.:-1.)*42.)); float steep=smoothstep(3.,15.,hm)*(1.-.9*smoothstep(.2,.5,landUse(tint(p,3.)).z)); if(r.z>=(steep*.80+.012)*smoothstep(-15.,-6.,sd)){ ${GONE} }
        float s=mix(.7,2.6,r.w*r.w)*mix(.75,1.35,steep)*(r.x>.965?2.1:1.)*grow; vec3 q=position*(.70+.62*h1(vec2(dot(position,vec3(3.1,7.7,5.3)),r.y*71.)))*vec3(1.15,.80+.5*r.y,1.); float k=cos(r.x*6.283),n=sin(r.x*6.283); vN=vec3(0.,1.,0.); vB=position; vD=vec3(r.w,r.x,steep);
        vW=vec3(p.x+(q.x*k-q.z*n)*s,max(h,0.)-.25*s+q.y*s,p.y+(q.x*n+q.z*k)*s); vC=a;` + END,
      `void main(){ vec3 N=normalize(cross(dFdx(vW),dFdy(vW))); if(dot(N,vW-cameraPosition)>0.) N=-N; float wet=smoothstep(1.9,.5,vW.y); vec3 c=mix(vec3(.17,.150,.125),vec3(.33,.29,.235),vD.x*.6+.4*smoothstep(.2,.9,N.y))*mix(1.,.36,wet); float nl=max(dot(N,uSun),0.); vec3 o=c*.3183*(uSunE*nl*vS+uSkyE*(.55+.45*N.y)); gl_FragColor=vec4(o*vT+vH,1.); }`, { rock: 1 }); }

  const ball = new THREE.Sphere(), sight_ = new THREE.Frustum(), mat4 = new THREE.Matrix4();
  return {
    group, set,
    update(eye) {
      const low = eye.y - Math.max(0, groundAt(eye.x, eye.z)), wide = typeof PIP !== 'undefined' && !!PIP.P.o; sight_.setFromProjectionMatrix(mat4.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
      for (const { L, u, cell, lots, rock } of set) {
        const on = low < u.uR.value * .95; let x = eye.x, z = eye.z; if (lots) { const b = (x, z) => [Math.sin(z / 310 + 1.3) + .5 * Math.sin(x / 530), Math.sin(x / 370 + .6) + .5 * Math.sin(z / 610)].map(v => v * 62), [p, q_] = b(x, z);[x, z] = [.956 * x + .292 * z + p, -.292 * x + .956 * z + q_]; }
        const bx = Math.round(x / cell), bz = Math.round(z / cell); u.uBase.value.set(bx, bz);
        for (const o of L) { if (!on) { o.mesh.visible = false; continue; } let X = bx * cell + o.x, Z = bz * cell + o.z; if (lots) { const dx = o.x + bx * cell - x, dz = o.z + bz * cell - z; X = eye.x + .956 * dx - .292 * dz; Z = eye.z + .292 * dx + .956 * dz; } const r = o.r + (lots ? 60 : 0), sh = world.low.shore(X, Z); if (sh < 40 - r || rock && sh > r) { o.mesh.visible = false; continue; }      // 海だけの区画(岩は、岸のない区画)は飛ばす
          ball.center.set(X, groundAt(X, Z) + 10, Z); ball.radius = r + (lots ? 40 : 60); o.mesh.visible = wide || sight_.intersectsSphere(ball); }
      }
    },
    dispose() { for (const { L, m } of set) { for (const o of L) o.mesh.geometry.dispose(); m.dispose(); } group.removeFromParent(); }
  };
}
