'use strict';
/* ==================================================================
   煙の帯。通った道に沿って見えない管を置き、その中を視線が進みながら光を積む。粒を並べるのと違い、どこから見てもふくらんだ1本の煙になる(表紙の I の字。front.js)
   模様は雲と同じ3次元の絵(clouds.det)。太陽の側にある煙の厚みも測るので、片側が明るく、反対側が陰る
   SMOKE.show(L, 横, o)  L = [{ p 場所, r 太さ, a 古さ(0 引き締まる 〜 1 ほどける), d 濃さ }] を、通った順に
                         o = { R 模様の大きさの元, flow 模様が流れた長さ, end ここまで描く(m), knee 初めからここ(m)までは、手前へ寄るほど模様が縦に伸びて見えるのを詰める, light 日の強さ, sky 空の強さ, tint 色 }
   ================================================================== */
const SMOKE = (() => {
const MAX = 104, LOW = few && (prefs.gfx === 'auto' ? LEVEL0 : +prefs.gfx) < 1, STEPS = LOW ? 14 : 24; let mesh = null, U = null, B = {}, idx = null;
const VS = `attribute vec3 aT,aN; attribute vec4 aS; attribute vec4 aK; varying float vD,vZ; varying vec3 vX,vC,vT,vN; varying vec4 vS;
  /* aS: 左右(-1 か 1)、太さ、道のりの位置、古さ  aK: 曲がり、濃さ。曲がりの内側では、帯が折り重ならない所までしか広げない */
  void main(){ vec3 v=position-cameraPosition,s=cross(aT,v); s/=length(s)+1e-5; v=normalize(v); vec3 tp=aT-v*dot(aT,v); float q=dot(aK.xyz,s)*aS.x,w=min(aS.y*1.36,q>1e-5?.80*dot(tp,tp)/q:1e9);
    vX=position+s*aS.x*w; vC=position; vT=aT; vN=aN; vS=aS; vD=aK.w; vec4 mv=viewMatrix*vec4(vX,1.); vZ=-mv.z; gl_Position=projectionMatrix*mv; }`;
const FS = `precision highp sampler3D; uniform highp sampler2D uDepth; uniform sampler2D uCloud; uniform sampler3D uDet; uniform vec2 uNF,uInv,uEnd; uniform float uTime,uFlow,uKnee; uniform vec3 uL,uLit,uAmb,uTint; varying vec3 vX,vC,vT,vN; varying vec4 vS; varying float vZ,vD; float R0;
  float dens(vec3 q,float lod){ float o=max(uEnd.x-q.x,q.x-uEnd.y),e=length(q.yz); if(o>0.) e=length(vec2(e,o)); e/=vS.y; if(e>1.34) return 0.; float lo=max(uKnee-q.x,0.); vec3 p=vec3((q.x+uFlow)*.42-lo*lo*.014,q.yz)/(R0*.72)+vec3(18.5,35.5,6.5); float a=vS.w;
    vec2 n=textureLod(uDet,p*.19,lod).rg; float am=.60*mix(.62,1.35,a),f=(.80-e)+(n.r-.50)*1.75*am+(n.g-.52)*.42*am; if(lod<1.5){ vec2 k=textureLod(uDet,p*.53+.31,lod).rg; f+=((k.r-.5)*.62+(k.g-.52)*.26)*am*1.5; } return smoothstep(0.,mix(.19,.84,a),f)*mix(1.,.42,a)*smoothstep(1.34,1.02,e); }
  void main(){ R0=length(vN); vec3 ro=cameraPosition,rd=normalize(vX-ro),T=normalize(vT),N=normalize(vN-T*dot(vN,T)),Bn=cross(T,N); float Rm=vS.y*1.35; vec3 o=ro-vC; float oT=dot(o,T),dT=dot(rd,T); vec3 op=o-T*oT,dp=rd-T*dT; float a=max(dot(dp,dp),.03),b=dot(op,dp),c=dot(op,op)-Rm*Rm,D=b*b-a*c; if(D<=0.) discard; D=sqrt(D); float t0=max((-b-D)/a,.3),t1=(-b+D)/a;
    vec2 u=gl_FragCoord.xy*uInv; float d=texture2D(uDepth,u).r,z=d>=1.?1e6:(uNF.x*uNF.y)/((uNF.y-uNF.x)*(1.-d)+uNF.x); t1=min(t1,z/vZ*length(vX-ro)); if(t1<=t0) discard;      // 物に隠れる所で止める
    float dt=(t1-t0)/float(${STEPS}),j=fract(52.9829189*fract(dot(gl_FragCoord.xy+mod(uTime*60.,64.)*5.588,vec2(.06711056,.00583715)))),t=t0+dt*(.5+(j-.5)*.6),Tr=1.,k=2.8/vS.y*vD; vec3 L=vec3(dot(uL,T),dot(uL,N),dot(uL,Bn)),C=vec3(0.);
    for(int i=0;i<${STEPS};i++){ vec3 x=ro+rd*t-vC; t+=dt; vec3 q=vec3(vS.z+dot(x,T),dot(x,N),dot(x,Bn)); float s=dens(q,0.); if(s<.01) continue;
      float tau=(dens(q+L*vS.y*.22,1.)*.35+dens(q+L*vS.y*.60,1.)*.55${LOW ? '' : '+dens(q+L*vS.y*1.15,2.)*.60'})*${LOW ? '3.1' : '2.3'},l=exp(-tau)*.80+exp(-tau*.30)*.20,e=clamp(length(q.yz)/vS.y,0.,1.2),al=1.-exp(-s*k*dt); C+=Tr*al*(uLit*uTint*l+uAmb*(.50+.50*e)*mix(1.,.72,1.-l)); Tr*=1.-al; if(Tr<.02) break; }
    if(Tr>.997) discard; vec4 w=texture2D(uCloud,u); float cv=mix(1.,w.z,smoothstep(.72,1.35,vZ/w.w)); gl_FragColor=vec4(C*cv,(1.-Tr)*cv)*smoothstep(1.,.80,abs(vS.x)); }`;
function make() {
  const g = new THREE.BufferGeometry(); for (const [n, k] of [['position', 3], ['aT', 3], ['aN', 3], ['aS', 4], ['aK', 4]]) { const a = B[n] = new THREE.BufferAttribute(new Float32Array(MAX * k), k); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); } const I = []; for (let i = 0; i + 3 < MAX; i += 2) I.push(i, i + 1, i + 2, i + 2, i + 1, i + 3); g.setIndex(I); idx = g;
  const V3_ = (x = 0, y = 0, z = 0) => ({ value: new THREE.Vector3(x, y, z) }); U = { ...fx.deep, uTime: airU.uTime, uDet: { value: clouds.det }, uL: V3_(0, 1), uLit: V3_(), uAmb: V3_(), uTint: V3_(1, 1, 1), uEnd: { value: new THREE.Vector2(0, 1e9) }, uFlow: { value: 0 }, uKnee: { value: 0 } };
  mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: U, vertexShader: VS, fragmentShader: FS, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor })); mesh.frustumCulled = false; mesh.renderOrder = -1; mesh.visible = false; fxScene.add(mesh);
}
function show(L, side, o) {
  if (!mesh) make(); const n = L.length, N = mul(norm(side), o.R), s = [0]; for (let i = 1; i < n; i++) s[i] = s[i - 1] + len(sub(L[i].p, L[i - 1].p)); const end = Math.min(o.end ?? 1e9, s[n - 1]); mesh.visible = end > .05; if (!mesh.visible) return;
  const T = i => norm(sub(L[Math.min(n - 1, i + 1)].p, L[Math.max(0, i - 1)].p)), row = []; for (const e of [1.6, .8]) row.push([mad(L[0].p, T(0), -L[0].r * e), 0, -L[0].r * e]); for (let i = 0; i < n; i++) row.push([L[i].p, i, s[i]]); for (const e of [.8, 1.6]) row.push([mad(L[n - 1].p, T(n - 1), L[n - 1].r * e), n - 1, s[n - 1] + L[n - 1].r * e]);
  let v = 0; for (const [p, i, at_] of row) { const t = T(i), K = i && i < n - 1 ? mul(sub(T(i + 1), T(i - 1)), 1 / (s[i + 1] - s[i - 1])) : [0, 0, 0], q = L[i]; for (const e of [-1, 1]) { B.position.array.set(p, v * 3); B.aT.array.set(t, v * 3); B.aN.array.set(N, v * 3); B.aS.array.set([e, q.r, at_, q.a], v * 4); B.aK.array.set([...K, q.d ?? 1], v * 4); v++; } }
  for (const k in B) B[k].needsUpdate = true; idx.setDrawRange(0, (v / 2 - 1) * 6); const E = airU.uSunC.value, A = airU.uSkyE.value; U.uEnd.value.set(0, end); U.uFlow.value = o.flow || 0; U.uKnee.value = o.knee || 0; U.uL.value.set(SUN.x, SUN.y, SUN.z).normalize(); U.uLit.value.set(E.x, E.y, E.z).multiplyScalar(o.light); U.uAmb.value.set(A.x, A.y, A.z).multiplyScalar(o.sky); U.uTint.value.fromArray(o.tint || [1, 1, 1]);
}
const hide = () => { if (mesh) mesh.visible = false; };
return { show, hide, make: () => mesh || make() };
})();
