'use strict';
/* ==================================================================
   機体メッシュ。<機種>.json(形)・<機種>.webp(色)・<機種>_m.webp(粗さと金属)を必要な時に読む
   機体座標は x=前, y=上, z=右(m)。実寸のまま描く
   ================================================================== */
/* 形のファイル。ふだんは <機種>.json(数の並びは base64)。ポータルへ出す版(tools/portal.py)では、同じ中身を縮めた <機種>.bin(lite.js の readPack)で、数の並びはバイト列のまま渡される */
const KIT_AS = window.PACKED ? 'bin' : 'json', readPlane = file => window.PACKED ? readPack(file) : file.text().then(JSON.parse);
function unpack(b64, Type) { if (b64 instanceof ArrayBuffer) return new Type(b64); const s = atob(b64), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return new Type(u.buffer); }

/* 外板:焼き込んだ陰(R)・粗さ(G)・金属(B)と、板の継ぎ目の高さ。金属の板はわずかに波打たせ、ノズルの奥は推力に応じて赤く光らせる */
const heatU = {};
function skinMat(id, map, orm, h, cut = '') {
  const m = new THREE.MeshStandardMaterial({ map, roughness: 1, metalness: 1, roughnessMap: orm, metalnessMap: orm, aoMap: orm, aoMapIntensity: 1, bumpMap: h, bumpScale: 1, side: THREE.DoubleSide }), J = LOOK[id].jets, u = heatU[id] || (heatU[id] = { uJ0: { value: new THREE.Vector4(...(J[0] || [99, 0, 0, 0])) }, uJ1: { value: new THREE.Vector4(...(J[1] || J[0] || [99, 0, 0, 0])) }, uHeat: { value: 0 } });
  m.bumpScale = .011;
  const cloth_ = FIFTY && id === 'ki9'; return airy(m, { key: cut ? 'open-' + id : cloth_ ? 'skin-cloth' : 'skin', uniforms: u, head: 'varying vec3 vOp; varying float vCx; uniform mat3 normalMatrix; uniform vec4 uJ0,uJ1; uniform float uHeat,uDusk; float cans(vec4 j){ vec3 d=vOp-j.xyz; float r=length(d.yz)/max(j.w,.01); return smoothstep(.5,-.3,vCx-j.x)*smoothstep(1.02,.90,r)*smoothstep(-.12,.02,d.x)*exp(-max(d.x,0.)*.9)*smoothstep(2.6,1.2,d.x); }',
    edit: s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOp; varying float vCx;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOp=position; vCx=dot(modelMatrix[0].xyz,cameraPosition-modelMatrix[3].xyz);');
      if (cut) { s.uniforms.uNoise = { value: world.noise }; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uNoise;').replace('#include <color_fragment>', '#include <color_fragment>\n{ float nr=smoothstep(3.2,.8,length(vViewPosition)); vec4 a=texture2D(uNoise,vOp.xy*2.1+vOp.z*.7),b=texture2D(uNoise,vOp.xz*9.7+vOp.y*3.1); diffuseColor.rgb*=mix(1.,.62+.55*a.a+.28*b.a,nr); }'); }
      if (cloth_) s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        /* 布張りの翼と尾翼。裏から日が当たると、桁と肋材の影を残して、布の色に透ける */
        { vec3 q=vOp; float az=abs(q.z),up_=step(1.2,q.y)*smoothstep(.60,.66,az),lo_=step(q.y,-.24)*step(-.62,q.y)*smoothstep(.56,.62,az)*step(-.80,q.x)*step(q.x,.60),tl_=step(q.x,-3.68)*step(.12,az)*step(.12,q.y)*step(q.y,.34),fn_=step(q.x,-4.26)*step(.34,q.y)*step(az,.08),f=max(max(up_,lo_),max(tl_,fn_));
          if(f>0.){ float bl=0.;
            #if NUM_DIR_LIGHTS > 0
            /* 地図の座標は桁が大きく、隣の画素との差に粗い段が出る。目から見た座標で面の向きを出す */ vec3 n=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition))); if(dot(n,vViewPosition)<0.) n=-n; bl=max(dot(-n,directionalLights[0].direction),0.);
            #endif
            bl*=smoothstep(.0,.07,bl); if(bl>0.){ float c=up_>.5?(1.12-q.x)/1.38:lo_>.5?(.52-q.x)/1.26:.5,s_=fn_>.5?q.y:az,gap=tl_+fn_>.5?.26:.31,w=fwidth(s_)*.7,rb=1.-smoothstep(.009+w*.4,.024+w,abs(fract(s_/gap+.5)-.5)*gap),sp=tl_+fn_>.5?0.:max(1.-smoothstep(.016,.030,abs(c-.15)),1.-smoothstep(.014,.026,abs(c-.62))); float t=(1.-.62*rb)*(1.-.84*sp)*smoothstep(.02,.10,c)*(1.-.5*smoothstep(4.95,5.12,az)*(up_+lo_)); totalEmissiveRadiance+=pow(diffuseColor.rgb,vec3(.78))*(.45+.55*diffuseColor.rgb)*uSunE*bl*t*f*.110; } } }`);
      s.fragmentShader = s.fragmentShader.replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n' + cut).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { vec3 q=vOp*vec3(5.3,7.9,7.1),w=sin(q.yzx+2.1*sin(q.zxy*.47))+.6*sin(q.zxy*2.3+1.7*sin(q*.9)); normal=normalize(normal+normalMatrix*w*(.0035+.0125*metalnessFactor)); }`)
        /* 塗装は半つや。金属はそのまま。日の当たらない側も、空と海の照り返しで形が分かるようにする(見る側からの弱い光を足す) */
        .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nroughnessFactor=mix(.10+roughnessFactor*.58,roughnessFactor,metalnessFactor);')
        .replace('#include <aomap_fragment>', `#include <aomap_fragment>
        { float ov=overShade(vWp); reflectedLight.indirectDiffuse*=uDusk; reflectedLight.indirectSpecular*=uDusk; reflectedLight.directDiffuse*=ov; reflectedLight.directSpecular*=ov; float nv=saturate(dot(geometryNormal,geometryViewDir)),fr=.04+.96*pow(1.-nv,5.),gl=(1.-metalnessFactor)*.75,oc=mix(1.,ambientOcclusion,.8); vec3 E=(uSkyE*1.15+uSunE*.07)*(.55+.55*uNight)*uDusk;
          reflectedLight.indirectDiffuse+=BRDF_Lambert(diffuseColor.rgb)*E*(.30+.70*nv)*oc; reflectedLight.indirectSpecular+=min(getIBLRadiance(geometryViewDir,geometryNormal,.24),vec3(4.))*fr*gl*oc*uDusk;
          for(int i=0;i<2;i++) if(uLamp[i].w>0.){ vec3 l=(viewMatrix*vec4(uLamp[i].xyz-vWp,0.)).xyz; float q=dot(l,l); l/=sqrt(q); float nl=saturate(dot(geometryNormal,l)),nh_=saturate(dot(geometryNormal,normalize(l+geometryViewDir))); vec3 I=uLampC[i]*nl/(q+uLamp[i].w); reflectedLight.directDiffuse+=BRDF_Lambert(diffuseColor.rgb)*I; reflectedLight.directSpecular+=I*mix(vec3(.05),diffuseColor.rgb,metalnessFactor)*pow(nh_,mix(120.,10.,roughnessFactor))*mix(6.,.5,roughnessFactor); } }`)
        .replace('#include <emissivemap_fragment>', `{ float h=max(cans(uJ0),cans(uJ1)); totalEmissiveRadiance+=vec3(1.,.33,.07)*h*(.02+.5*uHeat+13.*uHeat*uHeat*uHeat); }`); } });
}
/* 風防:正面からは透け、斜めからは空を映す。veilU を上げると、空の映り込みで中が見えなくなる(1950年代の編) */
const veilU = { value: 0 };
function glassMat(id) {
  const gold = /^(f16c|f35a)/.test(id) && !id.endsWith('dial'), m = new THREE.MeshStandardMaterial({ color: gold ? 0xd9b160 : 0xa9c0c8, roughness: .035, metalness: 0, transparent: true, opacity: 1, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 1.25 });
  m.blending = THREE.CustomBlending; m.blendSrc = THREE.OneFactor; m.blendDst = THREE.OneMinusSrcAlphaFactor; const u = m.userData.clear = { value: 1 }; 
  return airy(m, { key: 'glass', uniforms: { uClear: u, uVeil: id === 'ki9' ? { value: 0 } : veilU }, head: 'uniform float uClear,uVeil,uDusk;', edit: s => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `{ float c=abs(dot(normal,normalize(vViewPosition))),rim=uClear*clamp(c/max(fwidth(c)*1.4,1e-4),0.,1.),f=.11+.89*pow(1.-c,4.5),a=mix(.24,.86,pow(1.-c,2.2)),q=pow(1.-c,3.); f=mix(f,.34+.44*q,uVeil); a=mix(a,.965,uVeil); vec3 spec=(reflectedLight.directSpecular+reflectedLight.indirectSpecular)*(f/.04)*.72*mix(1.,uDusk,uVeil),body=(reflectedLight.directDiffuse+reflectedLight.indirectDiffuse)*a*mix(.55,.10,uVeil); gl_FragColor=vec4((min(spec,vec3(60.))+body)*rim,a*rim); }`); } });
}

function buildKit(id, rows, map, orm, h, few) {
  const src = rows[0], inv = 1 / src.scale, geo = {};
  for (const n of rows.slice(1)) {
    const p = unpack(n.p, Int16Array), P = new Float32Array(p.length), g = new THREE.BufferGeometry(); for (let i = 0; i < p.length; i++) P[i] = p[i] * inv;
    g.setAttribute('position', new THREE.BufferAttribute(P, 3)); const N = unpack(n.n, Int8Array); for (let i = 0; i < N.length; i += 3) if (!N[i] && !N[i + 1] && !N[i + 2]) N[i + 1] = 127; /* 長さ0の法線は計算できないので上向きにする */ g.setAttribute('normal', new THREE.BufferAttribute(N, 3, true)); g.setAttribute('uv', new THREE.BufferAttribute(unpack(n.u, Uint16Array), 2, true));
    g.setIndex(new THREE.BufferAttribute(unpack(n.i, n.w ? Uint32Array : Uint16Array), 1)); geo[n.node] = g;
    if (!src.crew && n.node !== 'glass') WRECK.outward(g, n.node === 'main');
  }
  map.colorSpace = THREE.SRGBColorSpace; map.flipY = false; map.anisotropy = few ? 4 : 8; if (orm) { orm.colorSpace = THREE.NoColorSpace; orm.flipY = false; orm.anisotropy = 4; }
  if (h) { h.colorSpace = THREE.NoColorSpace; h.flipY = false; h.anisotropy = 4; } const skin = skinMat(id, map, orm, h);
  const glass = glassMat(id);
  return { id, geo, skin, glass, pivots: src.pivots, crew: src.crew || [], byHand: !src.crew };
}

/* 1機ぶんの表示物。舵面は回転軸ごとの入れ物に入れて動かす */
function makeAircraft(kit) {
  const root = new THREE.Group(), parts = {}; let main = null, pane = null;
  for (const [k, g] of Object.entries(kit.geo)) {
    const m = new THREE.Mesh(g, k === 'glass' ? kit.glass : kit.skin); m.userData.node = k; m.castShadow = k !== 'glass'; m.receiveShadow = k !== 'glass'; if (k === 'glass') m.renderOrder = 2;
    if (k === 'main') main = m; if (k === 'glass') pane = m; const pv = kit.pivots[k];
    if (pv) { const h = new THREE.Group(); h.position.fromArray(pv[0]); m.position.set(-pv[0][0], -pv[0][1], -pv[0][2]); h.add(m); root.add(h); const ax = new THREE.Vector3().fromArray(pv[1]).normalize(); if (!k.startsWith('rudder') && ax.z < 0) ax.negate(); parts[k] = { h, ax, a: 0 }; }
    else root.add(m);
  }
  const swing = (k, a, e) => { const p = parts[k]; if (p) { p.a += (a - p.a) * e; p.h.quaternion.setFromAxisAngle(p.ax, p.a); } };
  return {
    root, id: kit.id, parts, main, pane,
    /* pull: 引き+、roll: 右+、yaw: 右+(-1..1) */
    surfaces(pull, roll, yaw, dt) {
      const e = 1 - Math.exp(-dt * 14); swing('stab', -pull * .16, e); swing('elev', -pull * .34, e); swing('stabL', -pull * .22 + roll * .08, e); swing('stabR', -pull * .22 - roll * .08, e);
      swing('ailL', roll * .30, e); swing('ailR', -roll * .30, e); swing('rudder', yaw * .25 + roll * .06, e); swing('rudder2', yaw * .25 + roll * .06, e);      // 軸は右向き。+ で後縁が下がる
    }
  };
}
