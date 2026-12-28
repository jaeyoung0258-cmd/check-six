'use strict';
/* ==================================================================
   무릎 위 지도。操縦席で頭を下げると、左の太ももに地図が留めてある。外から見て飛んでいる時も、下を見る間だけ操縦席へ移る
     KNEE.press(on)    頭を下げる、上げる。短く押せば下げたままになり、もう1度押せば上がる(画面の釦、M、パッドの View と右スティックの下)
     KNEE.start(w)     その長の地図をたたみ直す          KNEE.stop()  片付ける
     KNEE.cam(dt)      頭を下げている間のカメラ。前を見ている時は false(scene.js の cam_)
     KNEE.tick(w, dt)  毎コマ。通った所を覚え、操縦席を裏で組み立てておく(scene.js の after)
     KNEE.k            0 前を見ている 〜 1 地図を見ている
   地図の下絵は、地形の元と同じ標高と海岸までの距離から、シェーダーがその場で描く。海岸線、水際の線、等高線、升目
   1권 は折った紙の地図に鉛筆、2권 は地図に볼펜、3권 は太ももの태블릿。土地の名は書かない。同じ海を、長ごとに別の所として飛ぶから
   上に重ねる字と線は1枚の画布。赤 = 刷った数字、緑 = 手で書いた線、青 = 道と印
   ================================================================== */
const KNEE = (() => {
const S = { want: 0, k: 0, pit: 0, w: null, D: null, path: [], cut: 0, at: 0, down: 0, was: 0, on: false, ink: 0, box: null, seen: new Map(), tip: 0, base: 60 }, html = document.documentElement, el = LEAF.el;
const CW = 512, RATIO = 1.3, CH = Math.round(CW * RATIO), ERA = { p51: 0, yak9p: 0, mig15: 0, f86: 0, f5e: 1, f5a: 1, f4d: 1, f4e: 1, mig17: 1, mig19s: 1, mig21: 1 }, eraOf = t => ERA[t] ?? 2;

/* ---------- 長ごとの地図 ----------
   at 真ん中 [x, z]  span 横の長さ(m)  up 上にする向き(度、北から右回り)。at が無ければ、自分のいる所を真ん中にする  draw 手で書いてある物 */
const ROUTE5 = [[8060, -1500], [8330, -2300], [8290, -3150], [7890, -4000], [7480, -4700], [7520, -5450], [7560, -6050], [7700, -6700], [7480, -7180], [7320, -7520]];
const MAPS = {
  2: { at: [-1650, -12800], span: 3500, draw(w, P) { const R = laneOf('gate'), L = []; for (let s = 0; s <= R.all; s += 40) L.push(R.at(s).p); P.road(L); for (const [x, z] of [[-1922, -13672], [-1950, -13706], [-1900, -13716], [-1972, -13740], [-1986, -13664], [-1934, -13640], [-1890, -13652]]) P.house([x, 0, z]); P.ring([-1934, 0, -13690], 14); { const q = R.at(1545); P.bar(q.p, q.f, 15); P.bar(mad(q.p, q.f, 60), q.f, 15); P.arrow(L.slice(2, 12)); } for (const o of w.wards) { const p = S.seen.get(o); if (!p) continue; o.alive && !o.gone_ ? P.dot(p, 3.4) : o.gone_ ? 0 : P.cross(p, 5); } } },
  5: { at: [7850, -4500], span: 5900, draw: strait },
  44: { at: [8350, -1500], span: 12400, draw(w, P) { P.dash([[9350, 6300], [9150, 4600], [9020, 3000], [8420, 900], [8010, -120], ...ROUTE5].map(([x, z]) => [x, 0, z])); strait(w, P, 1); } },
  7: { span: 13500, lead: .16, draw(w, P) { const T = LEAVES.TREE7?.at; if (T) { P.ring([T[0], 0, T[1]], 9); P.cross([T[0], 0, T[1]], 4); } const B = w.raw?.B || w.wards?.[0]; if (B?.pos) { const f = horiz(B.f || w.me.f); P.dash([mad(B.pos, f, -5200), mad(B.pos, f, 7600)]); P.plane(B.pos, f, 10); } for (const o of w.them) { const p = S.seen.get(o); if (p && o.alive) P.cross(p, 6); } } },
  14: { span: 26000, lead: .30, draw: others }, 17: { span: 15000, draw: others }, f: { span: 12000, draw() {} }, 3: { span: 11000, draw() {} }, 6: { span: 7600, draw() {} }, 1: { span: 11000, draw() {} }
};
/* 5장 と다시 4장。飛ぶ道、岸の砲、橋 */
function strait(w, P, far_) {
  if (!far_) P.dash(ROUTE5.map(([x, z]) => [x, 0, z])); P.arrow([[9300, 0, -7080], [10450, 0, -6400]]); const f = [Math.sin(105 * Math.PI / 180), 0, -Math.cos(105 * Math.PI / 180)], b = [7300, 0, -7540]; P.line([mad(b, f, -170), mad(b, f, 170)], 4.2); for (const o of w.wards) { if (o.type === 'span') { if (!o.alive) P.cross(o.pos, 5); } else if (o.aa && o.pos[1] > -100) { P.ring(o.pos, far_ ? 4 : 6.5); o.alive ? P.dot(o.pos, 1.8) : P.cross(o.pos, 6.5); } }
}
/* 태블릿。ほかの機体もその場で映る */
function others(w, P) { for (const o of w.all) if (o !== w.me && o.alive && !w.play.off?.(o) && o.pos[1] > -100) P.blip(o.pos, horiz(o.f), !!o.team); }

/* ---------- 下絵のシェーダー ---------- */
const VS = 'varying vec2 vU; varying vec3 vN; void main(){ vU=uv; vN=normalMatrix*normal; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }';
const FS = () => `precision highp float; uniform sampler2D uRelief,uInk; uniform vec4 uAt; uniform vec3 uLight; uniform float uEra,uStep,uGrid; varying vec2 vU; varying vec3 vN;
  const float MP=${MAP}.,HM=${HMAX}.;
  /* 3次の補間。升目の粗さが等高線の角にならないように */
  vec2 R(vec2 p){ vec2 q=(p+MP)/(2.*MP)*1536.-.5,i=floor(q),f=q-i,f2=f*f,f3=f2*f,w0=(1.-f)*(1.-f)*(1.-f)/6.,w1=(4.-6.*f2+3.*f3)/6.,w3=f3/6.,w2=1.-w0-w1-w3,a=w0+w1,b=w2+w3; vec4 t=vec4(i-1.+w1/a,i+1.+w3/b)+.5; t/=1536.;
    return (textureLod(uRelief,t.xy,0.).rg*a.x+textureLod(uRelief,t.zy,0.).rg*b.x)*a.y+(textureLod(uRelief,t.xw,0.).rg*a.x+textureLod(uRelief,t.zw,0.).rg*b.x)*b.y; }
  float hsh(vec2 p){ p=fract(p*vec2(443.897,441.423)); p+=dot(p,p.yx+19.19); return fract((p.x+p.y)*p.x); }
  float nz(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hsh(i),hsh(i+vec2(1.,0.)),f.x),mix(hsh(i+vec2(0.,1.)),hsh(i+1.),f.x),f.y); }
  /* 値 v が整数になる所の線。幅は画面の点で w */
  float iso(float v,float w){ float d=abs(v-floor(v+.5)),g=max(1e-5,length(vec2(dFdx(v),dFdy(v)))); return clamp(w*.5+.5-d/g,0.,1.)*smoothstep(.62,.18,g); }
  void main(){
    vec2 q=(vU-.5)*vec2(1.,${RATIO}); float c=cos(uAt.w),s=sin(uAt.w); vec2 p=uAt.xy+uAt.z*(q.x*vec2(c,s)+q.y*vec2(s,-c)); vec2 r=R(p); float h=r.x>.004?HM*pow(r.x,1.5):0.,sd=(r.y*255.-128.)*4.; if(abs(sd)>500.) sd=sign(sd)*(500.+1.);
    vec2 e=vec2(70.,0.); float hx=pow(max(R(p+e.xy).x,0.),1.5)-pow(max(R(p-e.xy).x,0.),1.5),hz=pow(max(R(p+e.yx).x,0.),1.5)-pow(max(R(p-e.yx).x,0.),1.5),shade=clamp((hx+hz)*HM/280.,-1.,1.),m=uAt.z*fwidth(vU.x);
    float land=smoothstep(-m*.6,m*.6,sd),shore=1.-smoothstep(m*.5,m*1.5,abs(sd)),con=iso(h/uStep,1.)*land,con5=iso(h/uStep/5.,1.7)*land,wl=0.; for(int i=0;i<3;i++){ float o=float(i); wl+=(1.-smoothstep(m*.35,m*1.05,abs(sd+45.+o*(48.+14.*o))))*(.62-.17*o); }
    vec2 gp=p/uGrid; float gr=max(iso(gp.x,.9),iso(gp.y,.9)); vec3 k=texture2D(uInk,vU).rgb,col; float n=nz(vU*vec2(260.,338.)),n2=nz(vU*vec2(14.,18.))*.6+nz(vU*vec2(47.,61.))*.4,grain=smoothstep(.16,.60,nz(vU*vec2(420.,546.))*.62+n*.42);
    if(uEra<1.5){
      bool old=uEra<.5; vec3 paper=old?vec3(.905,.868,.752):vec3(.925,.925,.895),sea=old?vec3(.690,.775,.765):vec3(.715,.835,.890),line=old?vec3(.235,.360,.400):vec3(.270,.450,.600),brown=old?vec3(.560,.385,.230):vec3(.640,.455,.300);
      col=mix(sea,paper,land); if(!old) col=mix(col,mix(vec3(.800,.870,.720),vec3(.900,.850,.690),smoothstep(60.,260.,h)),land*.75); col*=1.-shade*land*(old?.13:.17); col=mix(col,line,wl*(1.-land)*(old?.70:.45)); col=mix(col,brown,con*(old?.40:.42)); col=mix(col,brown*.86,con5*.62); col=mix(col,line*.80,shore*.92);
      col=mix(col,vec3(.16,.15,.15),gr*(old?.30:.26)); col=mix(col,old?vec3(.470,.205,.120):vec3(.690,.180,.160),k.b*.86); col=mix(col,vec3(.115,.105,.100),k.r*.88);
      col*=1.-.10*(n2-.45)-.035*(n-.5); if(old){ col=mix(col,col*vec3(.93,.86,.70),smoothstep(.55,.95,n2)*.45); }
      /* 折り目。山と谷で明るさが替わる */
      for(int i=0;i<3;i++){ float a=i==0?vU.x-.5:i==1?vU.y-.345:vU.y-.69,t=a*(i==0?1.:${RATIO}),b=exp(-t*t*52000.),d=exp(-abs(t)*70.)*sign(t); col*=1.+(i==1?-1.:1.)*d*.060; col=mix(col,col*(old?vec3(1.10,1.09,1.06):vec3(1.05)),b*.55); col*=1.-b*.10*n; }
      vec2 ed=min(vU,1.-vU)*vec2(1.,${RATIO}); col*=1.-.20*exp(-min(ed.x,ed.y)*95.); col=mix(col,old?vec3(.175,.175,.190):vec3(.075,.130,.420),k.g*(old?.30+.62*grain:.88)); col=pow(col,vec3(2.2))*uLight;
    } else {
      col=mix(vec3(.070,.150,.215),vec3(.250,.285,.240)*(1.-shade*.75)+vec3(.09,.075,.03)*smoothstep(80.,400.,h),land); col=mix(col,vec3(.42,.70,.74),shore*.85); col=mix(col,vec3(.42,.40,.28),con5*.45); col+=gr*vec3(.045,.070,.075); col=mix(col,vec3(1.,.36,.24),k.b); col=mix(col,vec3(.86,.90,.90),k.r*.80); col=mix(col,vec3(.36,.92,.98),k.g*.95);
      col=pow(col,vec3(1.75))*uLight+(vU.y*.35+vU.x*.2)*.012*uLight; }
    gl_FragColor=vec4(col,1.); }`;

/* ---------- 膝の上の1枚 ---------- */
let sheet = null, cv_ = null, g_ = null, tex_ = null;
function build() {
  cv_ = document.createElement('canvas'); cv_.width = CW; cv_.height = CH; g_ = cv_.getContext('2d'); tex_ = new THREE.CanvasTexture(cv_); tex_.colorSpace = THREE.NoColorSpace; tex_.anisotropy = 4;
  const G = new THREE.PlaneGeometry(1, 1, 10, 12), A = G.attributes.position; for (let i = 0; i < A.count; i++) { const x = A.getX(i), y = A.getY(i); A.setZ(i, .0026 * Math.sin((x + .5) * Math.PI) + .0050 * Math.max(0, -y - .30) * 5); }      // 紙は真ん中がわずかに浮き、手前の端が少し反る
  const M = new THREE.ShaderMaterial({ uniforms: { uRelief: world.shared.uRelief, uInk: { value: tex_ }, uAt: { value: new THREE.Vector4(0, 0, 8000, 0) }, uLight: { value: new THREE.Color(1, 1, 1) }, uEra: { value: 0 }, uStep: { value: 40 }, uGrid: { value: 1000 } }, vertexShader: VS, fragmentShader: FS(), toneMapped: false }); sheet = new THREE.Mesh(G, M); sheet.frustumCulled = false; sheet.name = 'knee';
}
/* 操縦席が替わったら、その太ももへ付け直す。K.lap は pitparts.js の legsAt が残す */
function seat(c) {
  const L = c?.pit?.K?.lap; if (!L) return null; if (!sheet) build(); if (sheet.parent !== c.pit.root) { c.pit.root.add(sheet); const u = new THREE.Vector3(...L.u), v = new THREE.Vector3(...L.v), n = new THREE.Vector3().crossVectors(u, v); sheet.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(u, v, n)); sheet.position.set(...L.at).addScaledVector(n, L.h); const flat_ = eraOf(c.kit.id) > 1; sheet.scale.set(L.w, L.w * RATIO, flat_ ? .02 : 1); } return L;
}

/* ---------- 上に重ねる字と線 ---------- */
const box = () => S.box, toPx = p => { const B = box(), dx = p[0] - B[0], dz = p[2] - B[1], c = Math.cos(B[3]), s = Math.sin(B[3]); return [((dx * c + dz * s) / B[2] + .5) * CW, CH / 2 - (dx * s - dz * c) / B[2] * CW]; }, inside = (p, m = .06) => { const [x, y] = toPx(p); return x > CW * m && x < CW * (1 - m) && y > CH * m && y < CH * (1 - m); };
const wob = i => Math.abs(Math.sin(i * 127.1) * 43758.5453) % 1 - .5;
const PEN = {
  col: '#0f0', w: 3,
  /* 手で引いた線。まっすぐにはならない */
  line(L, w = PEN.w, col = PEN.col, jit = 1) { const g = g_; g.strokeStyle = col; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); let last = null, n = 0; for (const p of L) { if (!p) { last = null; continue; } const [x, y] = toPx(p), X = x + wob(n + L.length) * jit * 1.3, Y = y + wob(n * 3 + 7) * jit * 1.3; n++; if (last) { const mx = (last[0] + X) / 2, my = (last[1] + Y) / 2; g.quadraticCurveTo(last[0], last[1], mx, my); } else g.moveTo(X, Y); last = [X, Y]; } if (last) g.lineTo(...last); g.stroke(); },
  dash(L) { const P = L.map(toPx); g_.strokeStyle = PEN.col; g_.lineWidth = PEN.w * .82; g_.lineCap = 'round'; for (let i = 1, on = 1, left = 15; i < P.length; i++) { let [x, y] = P[i - 1]; const [X, Y] = P[i]; let d = Math.hypot(X - x, Y - y); const ux = (X - x) / (d || 1), uy = (Y - y) / (d || 1); while (d > 0) { const s = Math.min(d, left); if (on) { g_.beginPath(); g_.moveTo(x, y); g_.lineTo(x + ux * s, y + uy * s); g_.stroke(); } x += ux * s; y += uy * s; d -= s; left -= s; if (left <= 0) { on = 1 - on; left = on ? 15 : 11; } } } },
  arrow(L) { PEN.line(L); const a = toPx(L[L.length - 2]), b = toPx(L[L.length - 1]), t = Math.atan2(b[1] - a[1], b[0] - a[0]); for (const s of [-2.55, 2.62]) { g_.beginPath(); g_.moveTo(...b); g_.lineTo(b[0] + Math.cos(t + s) * 15, b[1] + Math.sin(t + s) * 15); g_.stroke(); } },
  ring(p, r) { const [x, y] = toPx(p); g_.strokeStyle = PEN.col; g_.lineWidth = PEN.w * .86; g_.beginPath(); for (let i = 0; i <= 22; i++) { const a = -1.2 + i / 22 * 6.9, q = r * 1.55 * (1 + .07 * wob(i + r)) + i * .10; g_[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q, y + Math.sin(a) * q * .93); } g_.stroke(); },
  dot(p, r) { const [x, y] = toPx(p); g_.fillStyle = PEN.col; g_.beginPath(); g_.arc(x, y, r * 1.3, 0, 7); g_.fill(); },
  cross(p, r) { const [x, y] = toPx(p), q = r * 1.5; g_.strokeStyle = PEN.col; g_.lineWidth = PEN.w; g_.lineCap = 'round'; g_.beginPath(); g_.moveTo(x - q, y - q * .9); g_.lineTo(x + q, y + q); g_.moveTo(x + q * .95, y - q); g_.lineTo(x - q, y + q * .85); g_.stroke(); },
  bar(p, f, r) { const [x, y] = toPx(p), [a, b] = toPx(mad(p, f, 50)), d = Math.hypot(a - x, b - y) || 1, nx = -(b - y) / d, ny = (a - x) / d; g_.strokeStyle = PEN.col; g_.lineWidth = PEN.w * 1.1; g_.lineCap = 'round'; g_.beginPath(); g_.moveTo(x - nx * r, y - ny * r); g_.lineTo(x + nx * r, y + ny * r); g_.stroke(); },
  plane(p, f, r) { const [x, y] = toPx(p), [a, b] = toPx(mad(p, f, 200)), t = Math.atan2(b - y, a - x), g = g_; g.save(); g.translate(x, y); g.rotate(t); g.strokeStyle = PEN.col; g.lineWidth = PEN.w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(r, 0); g.lineTo(-r, 0); g.moveTo(r * .15, -r * 1.05); g.lineTo(r * .15, r * 1.05); g.moveTo(-r * .85, -r * .45); g.lineTo(-r * .85, r * .45); g.stroke(); g.restore(); },
  road(L) { PEN.line(L, 6.4, '#00f', 0); PEN.line(L, 2.6, '#000', 0); }, house(p) { const [x, y] = toPx(p); g_.fillStyle = '#f00'; g_.fillRect(x - 2.3, y - 2.3, 4.6, 4.6); },
  /* 태블릿 の印。味方は輪、相手は塗った山形 */
  blip(p, f, bad) { const [x, y] = toPx(p), [a, b] = toPx(mad(p, f, 300)), t = Math.atan2(b - y, a - x), g = g_; g.save(); g.translate(x, y); g.rotate(t); g.strokeStyle = g.fillStyle = bad ? '#00f' : '#0f0'; g.lineWidth = 3; g.beginPath(); if (bad) { g.moveTo(11, 0); g.lineTo(-8, -9); g.lineTo(-3, 0); g.lineTo(-8, 9); g.closePath(); g.fill(); } else { g.arc(0, 0, 7.5, 0, 7); g.moveTo(8, 0); g.lineTo(22, 0); g.stroke(); } g.restore(); }
};
/* 山の高さと、升目の数字。刷ってあるので、窓が替わった時だけ選び直す */
function printed() {
  const B = box(), L = [], n = 34, m = Math.round(n * RATIO), at = (i, j) => { const x = (i / n - .5) * B[2], y = (.5 - j / m) * B[2] * RATIO, c = Math.cos(B[3]), s = Math.sin(B[3]); return [B[0] + x * c + y * s, B[1] + x * s - y * c]; }, H = []; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const p = at(i, j); H.push(groundAt(p[0], p[1])); }
  for (let j = 1; j < m; j++) for (let i = 1; i < n; i++) { const h = H[j * (n + 1) + i]; if (h < 45) continue; let top = 1; for (let b = -1; b < 2 && top; b++) for (let a = -1; a < 2; a++) if ((a || b) && H[(j + b) * (n + 1) + i + a] > h) { top = 0; break; } if (top) L.push([h, ...at(i, j)]); }
  L.sort((a, b) => b[0] - a[0]); const K = []; for (const q of L) { if (K.length > 9) break; const [x, y] = toPx([q[1], 0, q[2]]); if (x < 26 || x > CW - 62 || y < 26 || y > CH - 26 || K.some(o => Math.hypot(o[1] - x, o[2] - y) < 74)) continue; K.push([q[0], x, y]); } S.high = K;
}
function drawInk() {
  if (!g_ || !S.box) return; const g = g_, w = S.w, D = S.D, e = eraOf(w.me.type), B = box(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.fillStyle = '#000'; g.fillRect(0, 0, CW, CH); g.globalCompositeOperation = 'lighter';
  g.fillStyle = '#f00'; g.font = `${e > 1 ? '500 17px "Six Hud","Six Text"' : '400 18px Form,"Six Text"'},sans-serif`; g.textBaseline = 'middle'; for (const [h, x, y] of S.high) { g.beginPath(); g.moveTo(x, y - 5); g.lineTo(x + 5, y + 4); g.lineTo(x - 5, y + 4); g.fill(); g.fillText(String(Math.round(h)), x + 9, y); }
  PEN.w = e > 1 ? 2.8 : 3.4; D.draw?.(w, PEN); if (D.span <= 9000 || e > 1) void 0;
  /* 通った所。端が、いまの自分 */
  const me = w.me; PEN.line([...S.path.map(p => p && [p[0], 0, p[1]]), me.pos], e > 1 ? 2.2 : PEN.w, '#0f0', e > 1 ? 0 : 1); e > 1 ? (() => { const [x, y] = toPx(me.pos), [a, b] = toPx(mad(me.pos, horiz(me.f), 300)), t = Math.atan2(b - y, a - x); g.save(); g.translate(x, y); g.rotate(t); g.fillStyle = '#ff0'; g.beginPath(); g.moveTo(15, 0); g.lineTo(-10, -10); g.lineTo(-5, 0); g.lineTo(-10, 10); g.fill(); g.restore(); })() : (() => { const [x, y] = toPx(me.pos), W_ = PEN.w; g.globalCompositeOperation = 'source-over'; g.fillStyle = '#000'; g.globalAlpha = .55; g.beginPath(); g.arc(x, y, 21, 0, 7); g.fill(); g.globalAlpha = 1; g.globalCompositeOperation = 'lighter'; PEN.w = 4.6; PEN.plane(me.pos, horiz(me.f), 14); PEN.w = 3.6; PEN.ring(me.pos, 15.5); PEN.w = W_; })();
  tex_.needsUpdate = true; sheet.material.uniforms.uAt.value.set(B[0], B[1], B[2], B[3]);
}
/* どこを出して畳むか。その長の決まった窓か、自分のまわり。3권 の태블릿 は、いつも進む向きが上 */
function fold() {
  const w = S.w, me = w.me, D = S.D, e = eraOf(me.type), f = horiz(me.f), live = e > 1, up = live ? Math.atan2(f[0], -f[2]) : (D.up || 0) * Math.PI / 180, was = S.box; let B = D.at ? [D.at[0], D.at[1], D.span, up] : null; if (B) { S.box = B; if (!inside(me.pos)) B = null; } if (!B) { S.box = was; if (!live && was && was[2] === D.span && inside(me.pos, .12)) return; const L = (D.lead ?? .10) * D.span * RATIO; B = [me.pos[0] + f[0] * L, me.pos[2] + f[2] * L, D.span, up]; if (!live) { B[0] = Math.round(B[0] / 500) * 500; B[1] = Math.round(B[1] / 500) * 500; } }
  const same = was && was.every((v, i) => Math.abs(v - B[i]) < (i < 2 ? D.span * .02 : 1e-3)); S.box = B; if (!same || !S.high) printed(); const U = sheet.material.uniforms; U.uEra.value = e; U.uStep.value = D.span > 9000 ? 100 : D.span > 5000 ? 50 : 25; U.uGrid.value = D.span > 18000 ? 5000 : D.span > 9000 ? 2000 : 1000;
}
/* 紙に当たる明るさ。空の明るさと、機体の傾きで日が当たるかどうか。태블릿 は自分で光る */
function light(c) { const e = eraOf(S.w.me.type), X = EXPO[prefs.hour] || 1, U = c.pit.K.U, s = air.sunAt(view.pos[1]), up = Math.max(0, U.uSunB.value.y), L = sheet.material.uniforms.uLight.value, k = e > 1 ? 1.5 / X : (.27 + .36 * smooth(up * 1.7) * clamp(sunny + .25, 0, 1)) / X; if (e > 1) return void L.setRGB(k, k, k); const m = Math.max(s[0], s[1], s[2], .01), t = .30 * up; L.setRGB(k * lerp(1, s[0] / m, t), k * lerp(1, s[1] / m, t), k * lerp(1, s[2] / m, t)); }

/* ---------- 頭の上げ下げ ---------- */
const may = () => { const w = fight; return !!(S.on && S.w === w && w?.me?.alive && !SCENE.S.film && !SCENE.S.cut && !SCENE.S.dead && !SCENE.S.hold && !paused && !w.chap?.over && !w.chap?.hush); };
function press(on) {
  const t = performance.now(); if (on) { if (S.down) return; S.down = 1; S.at = t; S.was = S.want; S.want = 1; if (SCENE.S.aid === 'map') SCENE.help(''); } else { if (!S.down) return; S.down = 0; S.want = t - S.at < 260 ? S.was ? 0 : 1 : 0; } btn.classList.toggle('hit', !!S.want); btn.setAttribute('aria-pressed', !!S.want);
}
const drop = () => { S.want = S.down = 0; btn.classList.remove('hit'); btn.setAttribute('aria-pressed', false); };
function cam_(dt, snap) {
  const ok = may(); if (!ok && (S.want || S.k)) { drop(); S.k = 0; if (S.pit) { S.pit = 0; html.classList.remove('knee'); post.cut(); } return false; } if (!S.want && !S.k) return false;
  const me = fight.me, c = hulk(me), out = prefs.view !== 'pit'; if (S.want && !S.k) { if (!pitReady(c, false) || !seat(c)) return false; /* 外から見ていた時は、もう下を向きかけた所から始める */ S.k = out ? .42 : .001; S.pit = 1; S.base = out ? 60 : view.fov; S.ink = 0; fold(); drawInk(); html.classList.add('knee'); if (out) post.cut(); LEAF.scrape(.20, { f: 1500, v: .15, beat: 6 }); mine_(); }
  if (snap) S.k = S.want ? 1 : 0; S.k = clamp(S.k + (S.want ? dt / .26 : -dt / .22), 0, 1); if (!S.k || out && !S.want && S.k < .42) { S.k = 0; S.pit = 0; html.classList.remove('knee'); if (out) { view.f = me.f; post.cut(); } return false; }
  if (S.want && (S.ink -= dt) <= 0) { S.ink = .11; fold(); drawInk(); } light(c);
  const k = smooth(S.k), v = vis(me), E = LOOK[me.type].eye, L = c.pit.K.lap, q = (x, y, z) => add(v.pos, add(add(mul(v.n, E[0] + x), mul(v.u, E[1] + y)), mul(v.r, z))), T = q(L.at[0], L.at[1], L.at[2]), p = q(lerp(0, L.at[0] - .10, k * .62), -.13 * k, L.at[2] * .62 * k), F1 = norm(sub(T, p)), F = swing(v.n, F1, k), V = add(add(mul(v.n, L.v[0]), mul(v.u, L.v[1])), mul(v.r, L.v[2])), d = len(sub(T, p)), tn = Math.max(L.w * RATIO * .5 * 1.17, L.w * .5 * 1.22 * H / W) / d, u0 = flat(v.u, F), u1 = flat(V, F);
  CX = W / 2; CY = lerp(H * .39, H * .5, k); cam.pit = 1; view.look = 0; view.shake = Math.max(0, view.shake - dt * 2.2); view.f = F; view.u = norm(add(mul(u0, 1 - k), mul(u1, k))); view.fov = lerp(S.base, 2 * Math.atan(tn) * 180 / Math.PI, k); aimCamera(p, F, view.u, view.fov, true); return true;
}
/* 初めて見た事を覚えておく。釦の案内は、もう出さない */
function mine_() { const s = LOGBOOK.book.seen; if (!s.knee) { s.knee = 1; LOGBOOK.keep(); html.classList.remove('knew'); } }

/* ---------- 長の始めと、毎コマ ---------- */
function start(w) { const no = w?.chap?.no ?? w?.raw?.no, D = MAPS[no]; stop(); if (!D || w.play?.view && no !== 'f') return; S.w = w; S.D = D; S.on = true; S.path = []; S.box = null; S.high = null; S.seen = new Map(); S.t = 0; S.tip = 0; html.classList.toggle('lap', no !== 1); }
function stop() { drop(); S.k = 0; S.pit = 0; S.on = false; S.w = null; html.classList.remove('lap', 'knee', 'knew'); }
function tick(w, dt) {
  if (S.w !== w) { if (S.on && S.D && w?.chap?.no !== undefined && MAPS[w.chap.no] === S.D) { S.w = w; const t = w.t; S.path = S.path.filter(p => !p || p[2] <= t); S.seen = new Map(); } else return; }      // 12秒前へ戻った時は、線もそこまで消す
  const me = w.me, L = S.path, a = L[L.length - 1]; S.t += dt; if (me.alive && (!a || Math.hypot(a[0] - me.pos[0], a[1] - me.pos[2]) > S.D.span * .006)) { if (a && Math.hypot(a[0] - me.pos[0], a[1] - me.pos[2]) > 420) L.push(null); L.push([me.pos[0], me.pos[2], w.t]); if (L.length > 900) L.splice(0, 100); }
  for (const G of [w.wards, w.them]) for (const o of G) if (o.alive && o.pos[1] > -100 && !S.k) { const d = sub(o.pos, view.pos), r = len(d); if (r < (o.p.surf ? 2600 : 5200) && dot(d, view.fwd) > r * .74) S.seen.set(o, o.pos); }
  if (S.t > 1.4 && !hulk(me)?.pit && !hulk(me)?.nopit) pitReady(hulk(me), false);
  if (S.t > 6 && !S.tip && w.chap?.no !== 1 && !LOGBOOK.book.seen.knee && may() && !SCENE.S.aid && hulk(me)?.pit && !SCENE.S.ring) { S.tip = 1; html.classList.add('knew'); if (!touch) { SCENE.help('map'); LEAF.later(6000, () => { if (SCENE.S.aid === 'map') SCENE.help(''); }, true); } LEAF.later(9000, () => html.classList.remove('knew'), true); }
}

/* ---------- 釦。右上の、休む印の下 ---------- */
{ const s = el('style'); s.textContent = `#lap_{position:fixed;right:calc(var(--sr) + 4px);top:52px;z-index:8;width:54px;height:52px;opacity:.62;display:none;touch-action:none}#lap_::before{content:"";position:absolute;left:12px;top:11px;width:30px;height:30px;background:#fff;filter:drop-shadow(0 0 2px #000a);-webkit-mask:var(--fold) center/contain no-repeat;mask:var(--fold) center/contain no-repeat;--fold:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23000' stroke-width='1.9' stroke-linejoin='round' stroke-linecap='round'%3E%3Cpath d='M2.500 5.600 9 3.400l6 2.200 6.500-2.200v15L15 20.600l-6-2.200-6.500 2.200zM9 3.400v15M15 5.600v15'/%3E%3C/svg%3E")}#lap_.hit{opacity:1}.lap .inair #lap_{display:block}.film #lap_,.still #lap_,.gaze #lap_{display:none!important}.knew #lap_{opacity:1;animation:beat3_ 1.1s 7}@keyframes beat3_{50%{transform:scale(1.22)}}.knee #mark{opacity:0;pointer-events:none}`; document.head.append(s); }
const btn = el('button'); btn.id = 'lap_'; btn.type = 'button'; btn.setAttribute('aria-label', $t('gear_map')); btn.setAttribute('aria-pressed', false); document.body.append(btn);
btn.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); try { btn.setPointerCapture(e.pointerId); } catch {} press(true); }); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) btn.addEventListener(t, e => { e.stopPropagation(); press(false); }); btn.addEventListener('keydown', e => { if (e.key === 'Enter') { press(true); press(false); } });
return { S, press, start, stop, tick, cam: cam_, drop, MAPS, get k() { return S.k; }, get sheet() { return sheet; } };
})();
