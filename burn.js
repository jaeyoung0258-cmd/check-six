'use strict';
/* ==================================================================
   体積で描く物:再燃焼の炎、強く引いた時に翼の上へ湧く水蒸気、排気のかげろう
   それぞれを囲む箱の中で視線に沿って光を積み上げるので、真後ろから見ても形が崩れない
   ================================================================== */
const BOX_VS = `uniform vec3 uCam; varying vec3 vL; varying float vZ; void main(){ vL=position*vec3(1.); vec4 mv=modelViewMatrix*vec4(position,1.); vZ=-mv.z; gl_Position=projectionMatrix*mv; }`;
const BOX_FS = `uniform highp sampler2D uDepth; uniform sampler2D uNoise,uCloud; uniform vec2 uNF,uInv; uniform vec3 uCam,uLo,uHi; uniform float uTime; varying vec3 vL; varying float vZ;
  bool span(out vec3 ro,out vec3 rd,out float t0,out float t1){ ro=uCam; vec3 v=vL-uCam; float L=length(v); rd=v/L; vec3 a=(uLo-ro)/rd,b=(uHi-ro)/rd,lo=min(a,b),hi=max(a,b); t0=max(0.,max(lo.x,max(lo.y,lo.z))); t1=min(hi.x,min(hi.y,hi.z));
    vec2 u=gl_FragCoord.xy*uInv; float d=texture2D(uDepth,u).r,z=d>=1.?1e6:(uNF.x*uNF.y)/((uNF.y-uNF.x)*(1.-d)+uNF.x); t1=min(t1,z/vZ*L); return t1>t0; }
  float cover(){ vec4 k=texture2D(uCloud,gl_FragCoord.xy*uInv); return mix(1.,k.z,smoothstep(.72,1.35,vZ/k.w)); }
  float ign(){ return fract(52.9829189*fract(dot(gl_FragCoord.xy+mod(uTime*60.,64.)*5.588,vec2(.06711056,.00583715)))); }`;
function makeBurn(noise) {
  const deep = fx.deep, base = { ...deep, uNoise: { value: noise }, uTime: airU.uTime }, jobs = [], group = new THREE.Group(), geo = new THREE.BoxGeometry(1, 1, 1);
  const boxMesh = (fs, blend, u) => {
    const m = new THREE.ShaderMaterial({ uniforms: { ...base, uCam: { value: new THREE.Vector3() }, uLo: { value: new THREE.Vector3() }, uHi: { value: new THREE.Vector3() }, ...u }, vertexShader: BOX_VS, fragmentShader: BOX_FS + fs, side: THREE.BackSide, transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: blend });
    const o = new THREE.Mesh(geo.clone(), m); o.frustumCulled = false; o.visible = false; o.matrixAutoUpdate = false; group.add(o); return o;
  };
  /* x,y,z 方向の軸と箱の大きさを入れる */
  const put = (o, pos, x, y, z, lo, hi) => {
    const u = o.material.uniforms; M4.makeBasis(A3[0].set(...x), A3[1].set(...y), A3[2].set(...z)); o.matrix.copy(M4).setPosition(...pos); const d = sub(view.pos, pos); u.uCam.value.set(dot(d, x), dot(d, y), dot(d, z)); u.uLo.value.set(...lo); u.uHi.value.set(...hi);
    const p = o.geometry.attributes.position, c = [lo, hi]; if (o.box !== lo.join() + hi.join()) { o.box = lo.join() + hi.join(); const s = geo.attributes.position; for (let i = 0; i < p.count; i++) p.setXYZ(i, c[s.getX(i) > 0 ? 1 : 0][0], c[s.getY(i) > 0 ? 1 : 0][1], c[s.getZ(i) > 0 ? 1 : 0][2]); p.needsUpdate = true; } o.visible = true;
  };
  const flameFs = `uniform vec4 uF;                       // 長さ, 半径, 強さ, 種
    void main(){ vec3 ro,rd; float t0,t1; if(!span(ro,rd,t0,t1)) discard; const int N=16; float dt=(t1-t0)/float(N),t=t0+dt*ign(); vec3 s=vec3(0.); float L=uF.x,R=uF.y;
      for(int i=0;i<N;i++){ vec3 p=ro+rd*t; t+=dt; float u=max(p.x,0.)/L,r=length(p.yz)/R; if(r>1.75) continue; float a=atan(p.y,p.z),n=textureLod(uNoise,vec2(p.x*.11-uTime*4.3+uF.w,a*.16+uF.w*.37),0.).a,n2=textureLod(uNoise,vec2(p.x*.34-uTime*9.,a*.32+.4),0.).b;
        float w=mix(.95,.50,smoothstep(0.,.75,u))*(1.+(n-.5)*.55*u),cell=R*2.05,k=p.x/cell,ph=fract(k)-.5,fade=smoothstep(-.02,.03,u)*smoothstep(1.,.55,u);
        float dia=exp(-ph*ph*17.-pow(r*(2.0+ph*ph*13.),2.))*exp(-u*3.1),core=exp(-pow(r/(w*.74),4.))*exp(-u*2.7),rim=exp(-pow((r-w*.92)*5.5,2.))*exp(-u*4.2),tail=exp(-pow(r/w,2.6))*pow(max(1.-u,0.),1.5)*(.35+.9*n);
        s+=(vec3(.40,.50,1.)*core*.50+vec3(1.,.80,.50)*dia*4.2+vec3(.70,.40,1.)*rim*.30+vec3(1.,.36,.10)*tail*(.62+.6*n2))*fade; }
      s*=dt/R*uF.z*cover(); gl_FragColor=vec4(s,0.); }`;
  const vaporFs = `uniform vec3 uSunC,uSkyE; uniform vec4 uV,uW;  // uV: 付け根x, 翼端x, 翼端z, 翼の高さ  uW: 濃さ, 速さ, 0, 0
    void main(){ vec3 ro,rd; float t0,t1; if(!span(ro,rd,t0,t1)) discard; const int N=14; float dt=(t1-t0)/float(N),t=t0+dt*ign(),A=0.;
      for(int i=0;i<N;i++){ vec3 p=ro+rd*t; t+=dt; float s=abs(p.z)/uV.z; if(s>1.||A>.97) continue; float x0=mix(uV.x,uV.y,s),c=mix(2.6,1.0,s),x=(x0+c*.35-p.x)/c; if(x<0.||x>2.6) continue;      // x:前縁0 → 後ろ
        float h=.10+.34*x*(1.-.45*s),y=(p.y-uV.w-.05-h*.55)/h,env=smoothstep(0.,.16,x)*smoothstep(2.4,.75,x)*exp(-y*y*2.2)*smoothstep(1.,.80,s)*smoothstep(.10,.24,s);
        float f=textureLod(uNoise,vec2(p.x*.045+uTime*uW.y,p.z*.17+p.y*.05),0.).a*.65+textureLod(uNoise,vec2(p.x*.15+uTime*uW.y*2.1,p.z*.46+p.y*.21+.3),0.).a*.35; float d=env*smoothstep(.34,.72,f+uW.x*.16); A+=(1.-A)*(1.-exp(-d*uW.x*2.7*dt)); }
      A*=cover(); gl_FragColor=vec4((uSunC*.20+uSkyE*.30)*A,A); }`;
  const flames = Array.from({ length: few ? 4 : 8 }, () => boxMesh(flameFs, THREE.OneFactor, { uF: { value: new THREE.Vector4() } })), vapor = Array.from({ length: few ? 2 : 3 }, () => boxMesh(vaporFs, THREE.OneMinusSrcAlphaFactor, { uV: { value: new THREE.Vector4() }, uW: { value: new THREE.Vector4() } }));
  /* かげろう:小さな画面に「ずれ」だけを描き、仕上げで景色をずらす */
  const N = 60, wg = new THREE.InstancedBufferGeometry(); wg.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); wg.setIndex([0, 1, 2, 0, 2, 3]); const wA = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4), wB = new THREE.InstancedBufferAttribute(new Float32Array(N), 1); wg.setAttribute('aA', wA); wg.setAttribute('aB', wB);
  const warpM = new THREE.Mesh(wg, new THREE.ShaderMaterial({ uniforms: { ...base, uAsp: { value: 1 } }, transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
    vertexShader: `attribute vec4 aA; attribute float aB; varying vec2 vP; varying float vA,vZ; void main(){ vec4 mv=viewMatrix*vec4(aA.xyz,1.); mv.xy+=position.xy*aA.w; vP=position.xy; vA=aB; vZ=-mv.z; gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `uniform highp sampler2D uDepth; uniform sampler2D uNoise; uniform vec2 uNF; uniform float uTime; varying vec2 vP; varying float vA,vZ; void main(){ float r=dot(vP,vP); if(r>1.) discard; if(vA<0.){ float q=sqrt(r),k=exp(-pow((q-.90)*17.,2.)); gl_FragColor=vec4(vP/max(q,.01)*k*vA,0.,0.); return; } vec2 u=gl_FragCoord.xy/vec2(textureSize(uDepth,0))*4.; float d=texture2D(uDepth,u).r,z=d>=1.?1e6:(uNF.x*uNF.y)/((uNF.y-uNF.x)*(1.-d)+uNF.x);
      vec2 n=texture2D(uNoise,vP*.21+vec2(vA*7.,-uTime*1.9)).rg+texture2D(uNoise,vP*.09+vec2(uTime*.8,vA*3.)).rg-1.; gl_FragColor=vec4(n*vA*(1.-r)*(1.-r)*clamp((z-vZ)/.6,0.,1.),0.,0.); }` })); warpM.frustumCulled = false; const warpScene = new THREE.Scene(); warpScene.add(warpM);
  fxScene.add(group); let wn = 0;
  return {
    warp: warpScene, get hot() { return wn; },
    begin() { for (const o of group.children) o.visible = false; wn = 0; this.f = 0; this.v = 0; },
    /* 1機ぶんの炎。v:姿勢 thr:推力 k:拡大(リビュー用) */
    jet(type, v, thr, k = 1) {
      const L = LOOK[type], ab = L.flame && thr > .90 ? smooth((thr - .90) / .08) : 0, back = mul(v.n, -1); for (const [x, y, z, r] of L.jets) {
        const a = mad(mad(mad(v.pos, v.n, x * k), v.u, y * k), v.r, z * k); if (ab > .02 && this.f < flames.length) { const o = flames[this.f++], len_ = L.flame * 1.28 * k * (.65 + .35 * ab), R = r * k; put(o, a, back, v.u, cross(back, v.u), [-.10 * k, -R * 1.75, -R * 1.75], [len_, R * 1.75, R * 1.75]); o.material.uniforms.uF.value.set(len_, R * 1.02, (1.55 + rand(-.14, .14)) * ab, this.f * .27); }
        const far = len(sub(a, view.pos)); if (far < 260 && thr > .3) for (let i = 0; i < 7 && wn < N; i++) { const d = (1.2 + i * 2.4) * k; wA.array.set([...mad(a, back, d), (r * 1.5 + i * .23) * k], wn * 4); wB.array[wn++] = (ab ? .0062 : .0036) * (1 - i / 8) * clamp(30 / far, .25, 1.6); }
      }
    },
    /* 翼の上の水蒸気。amt 0..1 */
    mist(o, v, amt) { if (amt < .03 || this.v >= vapor.length) return; const T = LOOK[o.type].tip, q = vapor[this.v++], s = T[2] * .97, x0 = o.p.engine === 'prop' ? .9 : T[0] + (T[2] < 4.2 ? 3.1 : 3.0); put(q, v.pos, v.n, v.u, v.r, [T[0] - 4.6, T[1] - .15, -s], [x0 + 1.2, T[1] + 1.35, s]); q.material.uniforms.uV.value.set(x0, T[0] + .5, s, T[1]); q.material.uniforms.uW.value.set(amt, .85, 0, 0); },
    ring(p, r, a) { if (wn < N && a > .01) { wA.array.set([...p, r], wn * 4); wB.array[wn++] = -.019 * a; } },      // 爆風。空気の壁が広がって景色がゆがむ
    end() { wg.instanceCount = wn; wA.needsUpdate = wB.needsUpdate = true; }
  };
}
