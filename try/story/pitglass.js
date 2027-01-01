'use strict';
/* ==================================================================
   中から見た風防。普段はほとんど透き通り、太陽の方を向くと、ほこりと細かな傷が光る
   被弾すると穴とひびが入る。穴の位置は機体座標で最大4つ
   ================================================================== */
const PIT_HITS = 4;
function canopyGlass(kit, look) {
  const id = kit.id, P = look.pit, [ex, ey] = look.eye, f = v => v.toFixed(3), S = P.sill, gold = id === 'f16c', m = new THREE.MeshStandardMaterial({ color: gold ? 0xe0bd74 : 0xb9ccd0, roughness: .03, metalness: 0, transparent: true, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 1.2 });
  m.blending = THREE.CustomBlending; m.blendSrc = THREE.OneFactor; m.blendDst = THREE.OneMinusSrcAlphaFactor;
  const u = m.userData.u = { uNoise: { value: world.noise }, uHit: { value: Array.from({ length: PIT_HITS }, () => new THREE.Vector4()) }, uLit: { value: 1 }, uRed: { value: new THREE.Color(0, 0, 0) }, uTint: { value: gold ? .16 : 0 } };
  return airy(m, {
    key: 'canopy-' + id + (few ? '-s' : ''), uniforms: u,
    head: `varying vec3 vOp,vAx,vRd; uniform sampler2D uNoise; uniform vec4 uHit[${PIT_HITS}]; uniform float uLit,uTint; uniform vec3 uRed;
      float hh(float n){ return fract(sin(n*91.345)*47453.5453); }
      float lines(vec2 p,float a,float k){ float c=cos(a),s=sin(a); p=vec2(c*p.x+s*p.y,-s*p.x+c*p.y); float v=texture2D(uNoise,vec2(p.x*.55,p.y*k)+a).b*texture2D(uNoise,vec2(p.x*1.3+a,p.y*k*.37)).a; return smoothstep(.30,.62,v); }`,
    edit: s => {
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOp,vAx,vRd;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOp=position; vAx=normalize(mat3(modelMatrix)*vec3(1.,0.,0.));').replace('#include <fog_vertex>', '#include <fog_vertex>\nvRd=(modelMatrix*vec4(position,1.)).xyz-cameraPosition;');
      s.fragmentShader = s.fragmentShader.replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
        vec3 q=vOp-vec3(${f(ex)},${f(ey)},0.); { ${sillCode(P)} if(q.y<ys-.006&&q.x>${f((P.back0 ?? -.62) - .5)}&&q.x<${f(S[S.length - 1][0] + .02)}) discard; }`)
        .replace('#include <opaque_fragment>', `{ vec3 rd=normalize(vRd),wn=normalize(cross(dFdx(vRd),dFdy(vRd))); float c=abs(dot(wn,rd)),fr=.035+.965*pow(max(1.-c,0.),5.),mu=max(dot(rd,uSun),0.);
          vec3 spec=reflectedLight.indirectSpecular*fr*7.+min(reflectedLight.directSpecular*fr*2.2,vec3(30.));
          vec2 p=vec2(q.x,atan(q.z,q.y+.34)*.36); float a=uTint*(.5+.5*(1.-c)),k=0.;
          float d0=texture2D(uNoise,p*1.7).a,d1=texture2D(uNoise,p*23.).b,dust=smoothstep(.35,.8,d0)*(.35+.65*smoothstep(.55,.95,d1)); float glow=pow(mu,9.)*.030+pow(mu,60.)*.42;                       // 太陽の近くほど強く光る
          vec3 tn=normalize(cross(wn,vAx)),ta=cross(tn,wn),dl=normalize(rd-uSun+1e-4); float sc=0.;
          if(mu>.28) for(int i=0;i<${few ? 2 : 5};i++){ float al=float(i)*${few ? '1.45' : '.61'}+.3; vec3 di=ta*cos(al)+tn*sin(al); float dd=dot(dl,di),w=exp(-dd*dd*38.); sc+=lines(p,al,${few ? '19.' : '27.'})*w; }
          vec3 col=uSunE*uLit*(glow*(.020+.075*dust)+sc*pow(mu,6.)*.075)+(uSkyE*.05+uSunE*uLit*.010*max(dot(uSun,-wn*sign(dot(wn,rd))),0.))*dust*.10; col+=uRed*(.020+.10*pow(max(1.-c,0.),2.))*smoothstep(.18,-.30,q.y)*(.6+.8*d0);
          for(int i=0;i<${PIT_HITS};i++){ vec4 h=uHit[i]; if(h.w<=0.) continue; vec3 e=q-h.xyz; float r=length(e); if(r>.30) continue; float ph=atan(dot(e,tn),dot(e,ta)),sd=h.w*17.3,R=.006+.005*hh(sd); if(r<R) discard;
            float n=9.+floor(hh(sd+1.)*5.),t=ph/6.2832*n+.35*(texture2D(uNoise,vec2(r*2.1,sd)).a-.5),id=floor(t+.5),len=.05+.19*hh(id*3.1+sd),dl2=abs(t-id)/n*6.2832*r; float w=.0009+fwidth(r)*.7; float cr=smoothstep(w,w*.25,dl2)*smoothstep(len,len*.72,r);
            float ring=.0; for(int j=0;j<${few ? 1 : 3};j++){ float rr=(.017+.022*float(j))*(1.+.22*sin(id*2.4+float(j)*1.7)); ring=max(ring,smoothstep(w,w*.2,abs(r-rr-abs(t-id)*.006))*step(.35,hh(id+float(j)*7.+sd))); } float fros=smoothstep(R+.016,R,r)*(.55+.45*d1);
            float g=max(max(cr,ring*.8),fros); k=max(k,g); }
          col+=k*(uSunE*uLit*(.035+.25*pow(mu,4.))+uSkyE*.16); a=max(a*.6,k*.55); if(uTint>0.) col+=vec3(.020,.012,.003)*uTint*uSkyE; gl_FragColor=vec4(spec*.8+col,clamp(a+fr*.35,0.,1.)); }`);
    }
  });
}
/* 被弾の跡を1つ足す。前の視界の真ん中は避け、横か上のガラスに置く */
function crackAt(K, c) {
  const u = c.clear?.userData.u; if (!u) return; const H = u.uHit.value, i = H.findIndex(h => h.w <= 0); if (i < 0) return; for (let n = 0; n < 12; n++) { const g = Math.random() < .5 ? -1 : 1, x = rand(.05, i ? .60 : .42), a = rand(.05, .95), q = glassAt(K, x), r = q.R(a); if (r < .08) continue; const p = q.at(a, 0), y = sillOf(K, x)[0]; if (p[1] < y + .05) continue; H[i].set(p[0], p[1], g * p[2], .2 + Math.random()); return; }
}
/* エンジンが燃えている時に足元から上がる薄い煙 */
function pitHaze() {
  const n = few ? 5 : 9, g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('aI', new THREE.InstancedBufferAttribute(Float32Array.from({ length: n * 4 }, (_, i) => Math.random()), 4)); g.instanceCount = n;
  const u = { uT: { value: 0 }, uA: { value: 0 }, uNoise: { value: world.noise }, uC: { value: new THREE.Color(.1, .1, .1) } }, m = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: 'attribute vec4 aI; uniform float uT; varying vec2 vP; varying float vA,vS; void main(){ float t=fract(aI.x+uT*(.16+.10*aI.y)); vec3 p=vec3(.30+.42*aI.z+.05*sin(uT+aI.w*9.),-.86+t*.80,(aI.w-.5)*.62+.06*sin(uT*.8+aI.x*20.)); p.x-=t*.18; float r=.10+.20*t; vA=smoothstep(0.,.25,t)*smoothstep(1.,.55,t); vS=aI.x*7.+uT*.11; vP=position.xy; vec4 v=modelViewMatrix*vec4(p,1.); v.xy+=position.xy*r; gl_Position=projectionMatrix*v; }',
    fragmentShader: 'uniform float uA; uniform vec3 uC; uniform sampler2D uNoise; varying vec2 vP; varying float vA,vS; void main(){ float r=length(vP),n=texture2D(uNoise,vP*.16+vS).a,a=smoothstep(1.,.15,r+(.5-n)*.9)*vA*uA; gl_FragColor=vec4(uC*a,a); }' }), o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 6; o.visible = false; return { o, u };
}
