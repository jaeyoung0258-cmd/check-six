'use strict';
/* ==================================================================
   勲章の実物(全部入りの版)。金属の板と綬を3Dで組み、훈장 の画面(MEDPAGE、下)で吊るして見せる
     面の凹凸は medals/型.webp に焼いてある。左半分が法線(R G)と陰(B)、右半分が 칠보(R)・2つ目の金属(G)・粗さ(B)。機体の浮き彫りは、このゲームの機体の形をそのまま使って tools/mint が打つ
     光は空の物を使わず、撮影用の照明(studio)を映す。カメラに付いているので、板を回すと光が表を走る
     裏には、もらった日を刻む
     MINT.make(型, もらった時刻, 番号)   綬まで付いた1組を作る。{ g 全体, coin 板, sway 揺れる所, ready 絵が届いたか, free() }
   ================================================================== */
const MINT = (() => {
/* s: 形(0 は丸、数は波形の山の数、並びは角の座標 x y の1000倍)  a: 地金  b: 浮き彫りの金属  e: 칠보 の色  r: 綬(色と幅の並び) */
const DATA = {
  first: { s: 0, a: 'bronze', b: 'gold', e: [0.012,0.035,0.16], r: 'n4 w1 r2 w1 n4' },
  ace: { s: [8,967,0,976,-8,967,-262,390,-273,376,-290,370,-917,306,-928,302,-922,291,-452,-129,-442,-144,-442,-162,-575,-777,-574,-790,-562,-787,-17,-470,0,-465,17,-470,562,-787,574,-790,575,-777,442,-162,442,-144,452,-129,922,291,928,302,917,306,290,370,273,376,262,390], a: 'silver', b: 'gold', e: [0.012,0.035,0.16], r: 'w1 n2 y1 n3 y1 n2 w1' },
  thirty: { s: [0,985,-253,610,-696,696,-610,253,-985,0,-610,-253,-696,-696,-253,-610,0,-985,253,-610,696,-696,610,-253,985,0,610,253,696,696,253,610], a: 'gold', b: 'gold', e: [0.24,0.01,0.016], r: 'r3 d1 r1 d2 r1 d1 r3' },
  link: { s: 20, a: 'silver', b: 'gold', e: [0.11,0.006,0.03], r: 'm2 w1 m1 w1 m1 w1 m2' },
  four: { s: [0,985,-424,424,-985,0,-424,-424,0,-985,424,-424,985,0,424,424], a: 'gold', b: 'white', e: [0.012,0.035,0.16], r: 'n2 d1 n1 w2 n1 d1 n2' },
  far: { s: 0, a: 'bronze', b: 'gold', e: [0.004,0.1,0.11], r: 't4 w1 t1 w1 t4' },
  near: { s: 0, a: 'bronze', b: 'silver', e: [0.24,0.01,0.016], r: 'r5 k2 r5' },
  face: { s: 0, a: 'bronze', b: 'gold', e: [0.01,0.011,0.014], r: 'k3 r2 y1 r2 k3' },
  side: { s: 0, a: 'bronze', b: 'gold', e: [0.01,0.085,0.03], r: 'g3 y1 g2 w1 g2 y1 g3' },
  inv: { s: 0, a: 'bronze', b: 'gold', e: [0.012,0.035,0.16], r: 'w2 n2 w1 n4 w1 n2 w2' },
  dirt: { s: 0, a: 'bronze', b: 'gold', e: [0.17,0.04,0.01], r: 'b3 o1 b2 o1 b2 o1 b3' },
  low: { s: 0, a: 'bronze', b: 'gold', e: [0.03,0.16,0.38], r: 's4 w1 n2 w1 s4' },
  dodge: { s: [52,935,31,945,10,949,-10,949,-31,945,-52,935,-784,512,-802,499,-817,484,-827,466,-834,445,-836,422,-836,-422,-834,-445,-827,-466,-817,-484,-802,-499,-784,-512,-52,-935,-31,-945,-10,-949,10,-949,31,-945,52,-935,784,-512,802,-499,817,-484,827,-466,834,-445,836,-422,836,422,834,445,827,466,817,484,802,499,784,512], a: 'silver', b: 'gold', e: [0.012,0.035,0.16], r: 'n3 y1 w1 y1 n1 y1 w1 y1 n3' },
  edge: { s: [809,526,771,581,728,633,682,683,632,729,580,771,525,810,467,845,406,875,344,902,280,923,215,941,149,954,82,962,14,965,-54,964,-121,957,-188,947,-253,931,-318,911,-381,887,-442,858,-501,825,-557,788,-611,747,-662,702,-709,654,-753,603,-794,549,-830,492,-863,433,-891,371,-914,308,-934,243,-949,177,-959,111,-964,43,-965,-24,-961,-92,-952,-159,-938,-225,-920,-290,-898,-354,-871,-416,-840,-476,-804,-533,-765,-588,-722,-640,-675,-689,-626,-735,-573,-777,-517,-815,-459,-849,-398,-879,-336,-905,-271,-926,-206,-943,-140,-955,-72,-962,-5,-965,63,-963,130,-956,196,-945,262,-929,326,-908,389,-883,450,-854,509,-820,565,-782,618,-741,668,-696,716,-648,759,-596,799,-541,835,-484,867,-424,894,-363,917,-299,936,-234,950,-168,960,-102,964,-34,964,34,960,101,800,130,710,240,760,360], a: 'steel', b: 'silver', e: [0.11,0.006,0.03], r: 'e2 m5 e1 m1 e1' },
  clean: { s: [-836,350,-837,317,-835,284,-829,251,-731,-171,-722,-203,-708,-233,-691,-260,-429,-620,-409,-645,-386,-669,-360,-690,-40,-935,-13,-948,13,-948,40,-935,360,-690,386,-669,409,-645,429,-620,691,-260,708,-233,722,-203,731,-171,829,251,835,284,837,317,836,350,804,750,796,779,779,800,752,813,468,887,436,893,404,893,371,888,49,812,16,806,-16,806,-49,812,-371,888,-404,893,-436,893,-468,887,-752,813,-779,800,-796,779,-804,750], a: 'silver', b: 'gold', e: [0.62,0.64,0.62], r: 'w4 s1 w2 s1 w4' },
  thrift: { s: 0, a: 'silver', b: 'gold', e: [0.01,0.085,0.03], r: 'g2 d2 g3 d2 g2' },
  save: { s: 0, a: 'bronze', b: 'gold', e: [0.004,0.1,0.11], r: 't2 w2 t2 r1 t2 w2 t2' },
  pair: { s: 0, a: 'bronze', b: 'gold', e: [0.03,0.16,0.38], r: 's3 w1 s2 y2 s2 w1 s3' },
  prop: { s: 24, a: 'silver', b: 'gold', e: [0.012,0.035,0.16], r: 'n2 e2 n2 w1 n2 e2 n2' },
  types: { s: [0,985,-229,704,-579,797,-599,435,-937,304,-740,0,-937,-304,-599,-435,-579,-797,-229,-704,0,-985,229,-704,579,-797,599,-435,937,-304,740,0,937,304,599,435,579,797,229,704], a: 'gold', b: 'white', e: [0.01,0.085,0.03], r: 'g2 r1 y1 n1 w1 k1 g2' },
  fleet: { s: [0,985,-156,785,-377,910,-444,665,-696,696,-665,444,-910,377,-785,156,-985,0,-785,-156,-910,-377,-665,-444,-696,-696,-444,-665,-377,-910,-156,-785,0,-985,156,-785,377,-910,444,-665,696,-696,665,-444,910,-377,785,-156,985,0,785,156,910,377,665,444,696,696,444,665,377,910,156,785], a: 'gold', b: 'white', e: [0.012,0.035,0.16], r: 'n1 d2 n1 d1 r2 d1 n1 d2 n1' },
  ops: { s: [0,985,-253,610,-696,696,-610,253,-985,0,-610,-253,-696,-696,-253,-610,0,-985,253,-610,696,-696,610,-253,985,0,610,253,696,696,253,610], a: 'gold', b: 'gold', e: [0.004,0.1,0.11], r: 't3 d1 t1 d1 t1 d1 t3' },
  fox: { s: [52,935,31,945,10,949,-10,949,-31,945,-52,935,-784,512,-802,499,-817,484,-827,466,-834,445,-836,422,-836,-422,-834,-445,-827,-466,-817,-484,-802,-499,-784,-512,-52,-935,-31,-945,-10,-949,10,-949,31,-945,52,-935,784,-512,802,-499,817,-484,827,-466,834,-445,836,-422,836,422,834,445,827,466,817,484,802,499,784,512], a: 'steel', b: 'gold', e: [0.5,0.115,0.008], r: 'k2 o4 w1 o4 k2' },
  honcho: { s: [52,935,31,945,10,949,-10,949,-31,945,-52,935,-784,512,-802,499,-817,484,-827,466,-834,445,-836,422,-836,-422,-834,-445,-827,-466,-817,-484,-802,-499,-784,-512,-52,-935,-31,-945,-10,-949,10,-949,31,-945,52,-935,784,-512,802,-499,817,-484,827,-466,834,-445,836,-422,836,422,834,445,827,466,817,484,802,499,784,512], a: 'steel', b: 'gold', e: [0.11,0.006,0.03], r: 'k1 m3 e1 m2 e1 m3 k1' },
  twins: { s: [52,935,31,945,10,949,-10,949,-31,945,-52,935,-784,512,-802,499,-817,484,-827,466,-834,445,-836,422,-836,-422,-834,-445,-827,-466,-817,-484,-802,-499,-784,-512,-52,-935,-31,-945,-10,-949,10,-949,31,-945,52,-935,784,-512,802,-499,817,-484,827,-466,834,-445,836,-422,836,422,834,445,827,466,817,484,802,499,784,512], a: 'steel', b: 'gold', e: [0.01,0.085,0.03], r: 'k2 g3 d1 k1 e1 g3 k2' },
  shade: { s: [52,935,31,945,10,949,-10,949,-31,945,-52,935,-784,512,-802,499,-817,484,-827,466,-834,445,-836,422,-836,-422,-834,-445,-827,-466,-817,-484,-802,-499,-784,-512,-52,-935,-31,-945,-10,-949,10,-949,31,-945,52,-935,784,-512,802,-499,817,-484,827,-466,834,-445,836,-422,836,422,834,445,827,466,817,484,802,499,784,512], a: 'steel', b: 'silver', e: [0.045,0.014,0.13], r: 'k3 v3 e1 v3 k3' },
  tutor: { s: [52,935,31,945,10,949,-10,949,-31,945,-52,935,-784,512,-802,499,-817,484,-827,466,-834,445,-836,422,-836,-422,-834,-445,-827,-466,-817,-484,-802,-499,-784,-512,-52,-935,-31,-945,-10,-949,10,-949,31,-945,52,-935,784,-512,802,-499,817,-484,827,-466,834,-445,836,-422,836,422,834,445,827,466,817,484,802,499,784,512], a: 'steel', b: 'gold', e: [0.004,0.1,0.11], r: 'k2 t3 d1 t1 d1 t3 k2' }
};
const METAL = { gold: [1.0, .690, .270], silver: [.93, .92, .90], bronze: [.80, .455, .235], steel: [.30, .33, .38], white: [.97, .95, .91] };
const DYE = { n: '#16305c', w: '#e9ede6', r: '#b3202a', g: '#1f6b3d', y: '#efb42a', k: '#17191e', s: '#4f9fd8', o: '#d9651f', v: '#4b2a86', t: '#12766f', b: '#6b4326', m: '#6d1427', e: '#8b949c', d: '#c0923a' };
const P3 = a => new THREE.Vector3(...a), E_ = { value: 1 }, V_ = { value: 0 }, sweep = { value: 0 };

/* ---------- 光と肌 ---------- */
/* uVivid: 夜の仕上げ(post.js)は暗い色を青く沈めるので、その分だけ先に鮮やかにしておく */
const STUDIO = `uniform float uSweep,uVivid; vec3 vivid(vec3 c){ float g=dot(c,vec3(.2126,.7152,.0722)); return max(vec3(0.),mix(vec3(g),c,1.+uVivid*(1.-smoothstep(.06,.55,g)))); } float box_(vec3 r,vec3 c,vec3 u,float hx,float hy,float w){ float d=dot(r,c); if(d<.02) return 0.; vec3 X=normalize(cross(u,c)),Y=cross(c,X); float a=abs(dot(r,X))/d,b=abs(dot(r,Y))/d; return (1.-smoothstep(hx-w*.5,hx+w,a))*(1.-smoothstep(hy-w*.5,hy+w,b)); }
vec3 studio(vec3 r,float g){ float w=.05+.85*g,k=1./(1.+1.2*g),u=smoothstep(-.75,.95,r.y); vec3 c=mix(.05,.58,pow(u,1.4))*vec3(.86,.93,1.)+smoothstep(.2,.95,-r.y)*.36*vec3(1.,.72,.44);
  c+=box_(r,normalize(vec3(-.46+.22*uSweep,.60,.66)),vec3(0.,1.,0.),.62,.34,w)*3.5*k*vec3(1.,.98,.95); c+=box_(r,normalize(vec3(.86,.22,.40-.2*uSweep)),vec3(0.,1.,0.),.16,.95,w)*2.5*k*vec3(.82,.91,1.); c+=box_(r,normalize(vec3(-.95,-.20,.15)),vec3(0.,1.,0.),.22,.9,w)*1.1*k*vec3(1.,.85,.68); return c; }`;
const coinMat = q => new THREE.ShaderMaterial({ toneMapped: false, uniforms: { uMap: { value: null }, uBack: { value: null }, uA: { value: P3(METAL[q.a]) }, uB: { value: P3(METAL[q.b]) }, uC: { value: P3(q.e) }, uRound: { value: q.s ? 0 : 1 }, uDull: { value: 0 }, uE: E_, uVivid: V_, uSweep: sweep },
  vertexShader: 'varying vec3 vP,vN,vV; void main(){ vP=position; vN=normal; vec4 v=modelViewMatrix*vec4(position,1.); vV=v.xyz; gl_Position=projectionMatrix*v; }',
  fragmentShader: `${STUDIO} uniform sampler2D uMap,uBack; uniform vec3 uA,uB,uC; uniform float uRound,uE,uDull; uniform mat3 normalMatrix; varying vec3 vP,vN,vV;
void main(){ vec3 n=normalize(vN),v=normalize(-vV); float ao=1.,en=0.,mo=0.,ro=.16; vec2 q=vP.xy;
  if(n.z>.9){ vec2 u=vec2(clamp((q.x+1.)*.25,.001,.499),(1.-q.y)*.5); vec3 a=texture2D(uMap,u).rgb,b=texture2D(uMap,u+vec2(.5,0.)).rgb; vec2 t=a.rg*2.-1.; n=normalize(vec3(t,sqrt(max(.04,1.-dot(t,t))))); ao=a.b; en=b.r; mo=b.g; ro=b.b; }
  else if(n.z<-.9){ vec3 a=texture2D(uBack,vec2((1.-q.x)*.5,(1.-q.y)*.5)).rgb; vec2 t=a.rg*2.-1.; n=normalize(vec3(-t.x,t.y,-sqrt(max(.04,1.-dot(t,t))))); ao=a.b; ro=.22; }
  else if(uRound>.5){ n=normalize(vec3(normalize(q)*length(n.xy),n.z)); if(abs(n.z)<.2){ float a=atan(q.y,q.x)*70.; n=normalize(n+vec3(-q.y,q.x,0.)*.55*sin(a*2.)); ao=.75+.25*cos(a*2.); } }
  vec3 N=normalize(normalMatrix*n),R=reflect(-v,N); if(uDull>.5){ ro=max(ro,.34); } vec3 F=mix(uA,uB,mo); float f=pow(clamp(1.-dot(N,v),0.,1.),5.); vec3 d=studio(N,.9);
  vec3 m=(studio(R,ro)*mix(F,vec3(1.),f)*(.35+.65*ao)+d*F*.16)*ao, e=(uC*(d*1.25+.15)+studio(R,.04)*(.055+.9*f))*mix(.55,1.,ao);
  gl_FragColor=vec4(vivid(mix(m,e,en))*uE,1.); }` });
const bandMat = (tex, half, tip, top) => new THREE.ShaderMaterial({ toneMapped: false, side: THREE.DoubleSide, uniforms: { uT: { value: tex }, uE: E_, uVivid: V_, uSweep: sweep, uK: { value: new THREE.Vector4(half, tip, top, 0) }, uDull: { value: 0 } },
  vertexShader: 'varying vec3 vN,vV; varying vec2 vQ; void main(){ vQ=position.xy; vN=normalMatrix*normal; vec4 v=modelViewMatrix*vec4(position,1.); vV=v.xyz; gl_Position=projectionMatrix*v; }',
  fragmentShader: `${STUDIO} uniform sampler2D uT; uniform float uE,uDull; uniform vec4 uK; varying vec3 vN,vV; varying vec2 vQ;
void main(){ float w=min(uK.x,.055+(vQ.y-uK.y)*1.05); if(abs(vQ.x)>w) discard; vec3 c=texture2D(uT,vec2(vQ.x/uK.x*.5+.5,.5)).rgb; float k=1.-smoothstep(14.,40.,-vV.z/uK.x*.02); vec3 n=normalize(vN); if(n.z<0.) n=-n; float rib=sin(vQ.y*230.),cr=sin(vQ.x*420.);
  float fold=smoothstep(0.,.05,w-abs(vQ.x)),ed=smoothstep(0.,.018,uK.x-abs(vQ.x)); n=normalize(n+vec3(.05*cr,.16*rib,0.)); vec3 d=studio(n,.9),s=studio(reflect(normalize(vV),n),.62); c*=.86+.14*rib*cr; gl_FragColor=vec4(vivid((c*(d*1.15+.04)+s*.045)*mix(.62,1.,fold)*mix(.8,1.,ed))*uE,1.); }` });
const metalMat = (() => { const M = {}; return k => M[k] || (M[k] = new THREE.ShaderMaterial({ toneMapped: false, uniforms: { uA: { value: P3(METAL[k]) }, uE: E_, uVivid: V_, uSweep: sweep }, vertexShader: 'varying vec3 vN,vV; void main(){ vN=normalMatrix*normal; vec4 v=modelViewMatrix*vec4(position,1.); vV=v.xyz; gl_Position=projectionMatrix*v; }', fragmentShader: `${STUDIO} uniform vec3 uA; uniform float uE; varying vec3 vN,vV; void main(){ vec3 n=normalize(vN),v=normalize(-vV); float f=pow(clamp(1.-dot(n,v),0.,1.),5.); gl_FragColor=vec4((studio(reflect(-v,n),.12)*mix(uA,vec3(1.),f)+studio(n,.9)*uA*.14)*uE,1.); }` })); })();

/* ---------- 形 ---------- */
const circle = (n = 96, r = () => .965) => Array.from({ length: n }, (_, i) => { const a = 2 * PI * i / n, q = r(i); return [q * Math.cos(a), q * Math.sin(a)]; }), wavy = n => circle(n * 12, i => .955 + .026 * Math.abs(Math.cos(PI * i / 12)) ** .6 - .0104);
const outline = s => !s ? circle() : typeof s === 'number' ? wavy(s) : Array.from({ length: s.length / 2 }, (_, i) => [s[i * 2] / 1000, s[i * 2 + 1] / 1000]);
/* 真ん中の上の端。綬をつなぐ環の高さ */
const crown = L => { let y = 0; L.forEach(([x0, y0], i) => { const [x1, y1] = L[(i + 1) % L.length]; if ((x0 <= 0) !== (x1 <= 0) && y0 + y1 > 0) y = Math.max(y, lerp(y0, y1, x0 / (x0 - x1))); }); return y; };
const bodies = {}, bodyOf = q => { const k = String(q.s); return bodies[k] || (bodies[k] = (() => { const L = outline(q.s), g = new THREE.ExtrudeGeometry(new THREE.Shape(L.map(p => new THREE.Vector2(...p))), { depth: .070, bevelEnabled: true, bevelThickness: .026, bevelSize: .026, bevelOffset: -.026, bevelSegments: 3, curveSegments: 1 }); g.deleteAttribute('uv'); g.translate(0, 0, -.035); return { g, top: crown(L) }; })()); };
const ringG = {}, ringOf = (r, t) => ringG[r] || (ringG[r] = new THREE.TorusGeometry(r, t, 12, 40));
/* 綬。先が山形に折れて環へ入り、上は画面の外まで続く */
const HALF = .40; function bandG(y0, y1) { const g = new THREE.PlaneGeometry(HALF * 2, y1 - y0, 10, 60); g.translate(0, (y0 + y1) / 2, 0); const P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i) - y0; P.setZ(i, .030 * Math.sin(y * 3.1 + x * 1.6) * Math.min(1, y) - .05 * (x / HALF) ** 2 + .012 * Math.sin(x * 9 + y * 2)); } g.computeVertexNormals(); return g; }
function stripes(s) { const c = document.createElement('canvas'); c.width = 128; c.height = 4; const x = c.getContext('2d'), L = s.split(' ').map(q => [DYE[q[0]], +q.slice(1)]), n = L.reduce((a, q) => a + q[1], 0); let p = 0; for (const [col, w] of L) { x.fillStyle = col; const a = Math.round(p / n * 128); p += w; x.fillRect(a, 0, Math.round(p / n * 128) - a, 4); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; return t; }

/* ---------- 裏。もらった日と、いくつ目の勲章かを彫る ---------- */
function backOf(q, when, no) {
  const S = 512, c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }), y0 = 256; c.width = c.height = S; x.fillStyle = '#000'; x.fillRect(0, 0, S, S); x.fillStyle = x.strokeStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle';
  const put = (s, y, px, w = 700) => { x.font = `${w} ${px}px "Six Num",sans-serif`; x.fillText(s, S / 2, y); }; const d = when > 1 ? new Date(when) : null; put('CHECK SIX', y0 - 64, 44); x.fillRect(S / 2 - 88, y0 - 32, 176, 4); if (d) { put(`${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`, y0 + 10, 58); } if (no) put(`No. ${no}`, y0 + 70, 34);
  const D = x.getImageData(0, 0, S, S).data, H = new Float32Array(S * S), T = new Float32Array(S * S); for (let i = 0; i < H.length; i++) H[i] = -D[i * 4] / 255; for (let k = 0; k < 2; k++) { for (let i = 0; i < H.length; i++) T[i] = (H[i] * 2 + (H[i - 1] || 0) + (H[i + 1] || 0)) / 4; for (let i = 0; i < H.length; i++) H[i] = (T[i] * 2 + (T[i - S] || 0) + (T[i + S] || 0)) / 4; }
  if (!q.s) for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const r = Math.hypot(i - 255.5, j - 255.5) / 256, a = Math.abs((r - .84) / .025), b = Math.abs((r - .925) / .038); if (a < 1) H[j * S + i] += Math.sqrt(1 - a * a) * 1.2; if (b < 1) H[j * S + i] += Math.sqrt(1 - b * b) * 2.4; }
  const o = new Uint8Array(S * S * 4); for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const k = j * S + i, gx = ((H[k + 1] ?? H[k]) - (H[k - 1] ?? H[k])) * .9, gy = ((H[k + S] ?? H[k]) - (H[k - S] ?? H[k])) * .9, z = 1 / Math.sqrt(1 + gx * gx + gy * gy); o[k * 4] = 127.5 - 127.5 * gx * z; o[k * 4 + 1] = 127.5 + 127.5 * gy * z; o[k * 4 + 2] = 255 * clamp(1 + Math.min(0, H[k]) * .62, .3, 1); o[k * 4 + 3] = 255; }
  const t = new THREE.DataTexture(o, S, S); t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}

const sheets = {}, sheetOf = id => sheets[id] || (sheets[id] = texture(`medals/${id}.webp`).then(t => { t.colorSpace = THREE.NoColorSpace; t.anisotropy = 8; return t; }).catch(e => { delete sheets[id]; throw e; }));
function make(id, when = 0, no = 0, long = 6) {
  const q = DATA[id], B = bodyOf(q), g = new THREE.Group(), sway = new THREE.Group(), coin = new THREE.Group(), m = coinMat(q), at = B.top + .055, body = new THREE.Mesh(B.g, m), eye = new THREE.Mesh(ringOf(.052, .017), metalMat(q.a)), ring = new THREE.Mesh(ringOf(.105, .019), metalMat(q.a)), tex = stripes(q.r), bm = bandMat(tex, HALF, at + .125, 0), band = new THREE.Mesh(bandG(at + .10, at + .10 + long), bm);
  eye.position.y = B.top + .012; eye.rotation.y = PI / 2; ring.position.y = at + .070; coin.add(body, eye); sway.add(band, ring, coin); g.add(sway); g.traverse(o => { o.frustumCulled = false; }); body.visible = false; const O = { id, g, sway, coin, body, m, bm, top: B.top, ready: false, dead: false };
  O.done = sheetOf(id).then(t => { if (O.dead) return; m.uniforms.uMap.value = t; const b = m.uniforms.uBack.value = backOf(q, when, no); O.back = b; O.ready = body.visible = true; dirty = true; });
  O.dull = v => { if (!v) return; m.uniforms.uDull.value = 1; m.uniforms.uA.value.set(.10, .115, .14); m.uniforms.uB.value.set(.17, .19, .225); m.uniforms.uC.value.set(.010, .014, .024); const c = document.createElement('canvas'); }; O.free = () => { O.dead = true; g.removeFromParent(); m.dispose(); bm.dispose(); tex.dispose(); band.geometry.dispose(); O.back?.dispose(); }; return O;
}
return { DATA, METAL, make, sheetOf, E: E_, V: V_, sweep, outline };
})();

/* ---------- 훈장 の画面 ---------- */
/* 左の空に、選んだ勲章を1つ吊るす。指で回せて、軽く押すと1回転する。右に全部を並べ、その下に記録を続ける。入れ物は index.html の #medals を組み替えて使う */
const MEDPAGE = (() => {
const root = $('medals'), S = { on: false, id: '', cur: null, old: null, t: 9, yaw: 0, pitch: 0, vy: 0, rest: 0, phi: 0, om: 0 }, el = (id, tag = 'div') => { const e = document.createElement(tag); e.id = id; return e; }; let hold = null;
const stage = el('mdStage'), text = el('mdText'), side = root.querySelector('.bd'), name = el('mdName', 'h2'), what = el('mdWhat', 'p'), when = el('mdWhen', 'p'); stage.setAttribute('aria-hidden', 'true'); text.setAttribute('aria-live', 'polite'); text.append(name, what, when); side.prepend($('mdList')); { const c = $('mdCount'), h = c.parentElement; root.replaceChildren(stage, $('mdBack'), c, text, side); h.remove(); } root.className = 'pg sky'; side.className = 'sc';
const list = $('mdList'), lit = id => !!MED.got[id], day = id => MED.got[id] > 1 ? new Date(MED.got[id]).toLocaleDateString(LANG, { year: 'numeric', month: 'long', day: 'numeric' }) : '';
/* まだの勲章の進み具合 [いま, 要る数]。数えられる物だけ */
const NEED = { ace: () => [RUNLOG.kills, 5], thirty: () => [RUNLOG.kills, 30], types: () => [BOOK.aces(), 5], fleet: () => [BOOK.aces(), BAY.length], ops: () => [doneOps(), OPS_LIST.length] };
/* 初めに見せる物。いちばん新しくもらった物、なければ先頭 */
const newest = () => medalList().filter(lit).sort((a, b) => MED.got[b] - MED.got[a])[0] || medalList()[0];

function open() { swipe(() => { goPage('medal'); fill(); PICK.enter('mdStage'); PICK.world(skyOf(2, 'dusk')); MINT.E.value = 1 / EXPO[prefs.hour]; MINT.V.value = prefs.hour === 'night' ? .9 : 0; PICK.prop(pose); hang(newest(), true); if (!touch) list.querySelector('[aria-pressed=true]')?.focus({ preventScroll: true }); }); }
const close = () => swipe(() => { goPage('cover'); if (!touch) $('cvMedal').focus({ preventScroll: true }); });
/* 画面が替わるたびに goPage から呼ばれる */
function page_(p) { const on = p === 'medal'; root.hidden = !on; if (S.on && !on) { S.cur?.free(); S.old?.free(); S.cur = S.old = hold = null; S.id = ''; } S.on = on; }
function fill() {
  const L = medalList(); $('mdCount').textContent = `${L.filter(lit).length}/${L.length}`; list.replaceChildren(...L.map(id => { const li = document.createElement('li'), b = document.createElement('button'); b.type = 'button'; b.dataset.id = id; b.className = lit(id) ? '' : 'no'; b.setAttribute('aria-label', MEDALS[id][0] + (lit(id) ? `. ${MEDALS[id][1]}` : $t('paintui_12', MEDALS[id][1]))); b.innerHTML = medalPic(id) + (lit(id) ? '' : LOCK_ART); b.onclick = () => hang(id); li.append(b); return li; })); side.scrollTop = 0; medalStat();
}
/* 勲章を掛け替える。前の物は上へ引き上げ、次の物が降りてきて揺れる */
function hang(id, first) {
  if (S.id === id) return spin(); S.id = id; const got = lit(id), L = medalList(), order = L.filter(lit).sort((a, b) => MED.got[a] - MED.got[b]); for (const b of list.querySelectorAll('button')) b.setAttribute('aria-pressed', b.dataset.id === id);
  name.textContent = MEDALS[id][0]; what.innerHTML = `${got ? '' : LOCK_ART}<span></span>`; what.lastElementChild.textContent = MEDALS[id][1]; { const n = !got && NEED[id]?.(); when.innerHTML = got ? '' : n ? `<span class="bar"><i style="width:${Math.min(100, n[0] / n[1] * 100)}%"></i></span><b>${num(Math.min(n[0], n[1]))}/${num(n[1])}</b>` : ''; if (got) when.textContent = day(id); }
  if (!first && !calm.matches) { text.classList.remove('in'); void text.offsetWidth; text.classList.add('in'); } S.old?.free(); S.old = S.cur; S.told = 0; const O = S.cur = MINT.make(id, got ? MED.got[id] : 0, got ? order.indexOf(id) + 1 : 0); if (!got) O.dull(1); O.g.visible = false; scene.add(O.g); S.t = calm.matches ? 9 : -9; S.yaw = calm.matches ? .22 : 1.1; S.pitch = 0; S.vy = 0; S.rest = 0; S.phi = calm.matches ? 0 : .16; S.om = 0;
  O.done.then(() => { if (S.cur === O && S.t < 0) { S.t = 0; if (!first) { shot(1250, .05, .28); shot(2300, .10, .16); } } }).catch(() => { if (S.cur === O) UI.notice(NO_KIT); }); dirty = true;
}
function spin() { if (calm.matches) return; S.vy = 11; S.rest = 1.4; S.om += .25; shot(1900, .10, .22); shot(2850, .22, .12); }
/* 位置と揺れ。横の軸の振り子として、綬ごと少しだけ揺れる */
function pose(dt, t, q) {
  const still = calm.matches, r = q.r, tall = r.width < r.height * .95, R = Math.min(r.height * (tall ? .30 : .365), r.width * .35), x = r.left + r.width * (tall ? .5 : .55), y = r.top + r.height * (tall ? .50 : .985) - (tall ? 0 : R * 1.04), d = 40, k = R * d / q.F; S.t += dt; MINT.sweep.value = still ? 0 : Math.sin(t * .6);
  if (!hold) { if (S.vy) { S.yaw += S.vy * dt; S.vy *= Math.exp(-dt * 1.7); if (Math.abs(S.vy) < .5) S.vy = 0; } S.rest = Math.max(0, S.rest - dt); if (!S.vy && !S.rest) { const home = Math.round(S.yaw / (2 * PI)) * 2 * PI + (still ? .22 : .34 * Math.sin(t * .62)); S.yaw += (home - S.yaw) * (1 - Math.exp(-dt * 2.6)); S.pitch *= Math.exp(-dt * 2.2); } }
  S.om += (-9 * S.phi - 1.1 * S.om) * dt; S.phi += S.om * dt; const put = (O, up, turn, sway) => { O.g.visible = true; O.g.position.fromArray(q.at(x, y - up, d)); O.g.scale.setScalar(k); orient(O.g, view.r, view.up, mul(view.fwd, -1)); O.sway.position.set(0, 4.2 * (1 - Math.cos(sway)), 0); O.sway.position.x = 4.2 * Math.sin(sway); O.sway.rotation.z = sway; O.coin.rotation.set(S.pitch * (O === S.cur) + .02, turn, 0); };
  if (S.old) { S.told += dt; const u = S.told / .30; if (u >= 1 || still) { S.old.free(); S.old = null; } else put(S.old, u * u * (R * 3 + r.height * .5), S.yaw * 0 + u, 0); }
  if (S.cur && S.t >= 0) { const e = still ? 1 : PICK.spring((S.t - .10) / .85); put(S.cur, (1 - e) * (R * 2.4 + r.height * .55), S.yaw, S.phi + (still ? 0 : .010 * Math.sin(t * 1.1))); }
}
{ const up = e => { if (hold?.id !== e.pointerId) return; const h = hold; hold = null; S.rest = 1.6; if (Math.hypot(PAGE.x(e) - h.x0, PAGE.y(e) - h.y0) < 7 && performance.now() - h.t < 320) spin(); else S.vy = clamp(h.v, -14, 14); };
  stage.addEventListener('pointerdown', e => { hold = { id: e.pointerId, x: PAGE.x(e), y: PAGE.y(e), x0: PAGE.x(e), y0: PAGE.y(e), v: 0, t: performance.now(), at: performance.now() }; S.vy = 0; try { stage.setPointerCapture(e.pointerId); } catch {} });
  stage.addEventListener('pointermove', e => { if (hold?.id !== e.pointerId) return; const X = PAGE.x(e), Y = PAGE.y(e), n = performance.now(), dx = X - hold.x; S.yaw += dx * .0125; S.pitch = clamp(S.pitch + (Y - hold.y) * .008, -.75, .75); hold.v = lerp(hold.v, dx * .0125 / Math.max(.008, (n - hold.at) / 1000), .35); hold.x = X; hold.y = Y; hold.at = n; S.om += dx * .0006; dirty = true; });
  for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) stage.addEventListener(k, up); }
list.addEventListener('keydown', e => { const B = [...list.querySelectorAll('button')], i = B.indexOf(document.activeElement); if (i < 0) return; const row = b => PAGE.box(b).top, cols = B.filter(b => Math.abs(row(b) - row(B[0])) < 4).length, n = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: cols, ArrowUp: -cols }[e.code]; if (!n || !B[i + n]) return; B[i + n].focus(); hang(B[i + n].dataset.id); e.preventDefault(); e.stopPropagation(); });
return { S, open, close, page: page_, hang };      // 戻る釦と Esc は medals.js が受けて、close を呼ぶ
})();
