'use strict';
/* ==================================================================
   天気。흐림(雲の蓋)、비、소나기(遠くに立つ雨の柱と、その上の雨雲)、안개(上の面のある霧の海)、눈、번개
   どれも見た目だけでなく、隔てられた物は見えなくなる(WX.sight)。雲、霧、雨の中へ入れば、追ってくる相手は見失う
     WX.set(様子, 秒)   天気を替える。様子は PRESET の名前か、その中身。秒を付けると少しずつ替わる
     WX.sight(a, b)     a から b がどれだけ見えるか(0 見えない 〜 1)   WX.rain(p) その場所の雨の強さ(0〜1)
     WX.showers         소나기 の柱 [{ x, z, R 半径 }]。3本まで。WX.herd(i, p) で、目立たないように p の方へ寄せる
   描き方: 空・海・陸・雲・機体の全部が通る SKY_GLSL(air.js)に、ここの WX_GLSL を足してある。雨の柱と霧は、視線に沿った厚みを式で求めるので、粒の数や歩幅に左右されない。雲の蓋と雨雲は post.js の雲の中に描く
   値がすべて 0 なら、これまでの空とまったく同じになる
   ================================================================== */
const V4 = (...a) => ({ value: new THREE.Vector4(...a) }), C3 = () => ({ value: new THREE.Vector3() });
/* uWx: 雲の蓋の割合、底の高さ、上の高さ、カメラが蓋の下にいる割合  uWf: 霧の濃さ(1/m)、霧の上の高さ、面のむら、雨や雪の間の全体の霞(1/m)  uWc: 曇り空の色  uWfc: 霧の色  uWrc: 雨の柱の色
   uRn: 雨の柱(x, z, 半径, 濃さ 1/m)  uRh: 柱の上の高さ、風に流れる傾き x z、柱があるか  uWs: 地面の雪、雨の強さ、雨雲の上の高さ、時刻  uFl: 稲妻の場所と明るさ  uTopE, uTopSky, uTopSun: 蓋の上の、晴れた光   uCl: 晴れた空に浮かぶ雲を持ち上げる高さ(m)、痩せさせる厚み(m)、目のまわりの雲を取り除く半径(m) */
const wxU = { uWx: V4(0, 1000, 1500, 0), uWf: V4(0, 200, 0, 0), uWc: C3(), uWfc: C3(), uWrc: C3(), uRn: { value: [0, 1, 2].map(() => new THREE.Vector4()) }, uRh: V4(1200, 0, 0, 0), uWs: V4(0, 0, 3000, 0), uFl: V4(0, 0, 0, 0), uTopE: C3(), uTopSky: C3(), uTopSun: C3(), uCl: V4(0, 0, 0, 1) };
const WX_GLSL = `
uniform vec4 uWx,uWf,uRh,uWs,uFl,uCl; uniform vec3 uWc,uWfc,uWrc,uTopE,uTopSky,uTopSun; uniform vec4 uRn[3];
float wxH(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float wxN(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(wxH(i),wxH(i+vec2(1.,0.)),f.x),mix(wxH(i+vec2(0.,1.)),wxH(i+vec2(1.,1.)),f.x),f.y); }
float wxE(float x){ float a=x*x; return sign(x)*sqrt(max(0.,1.-exp(-a*(1.2732+.147*a)/(1.+.147*a)))); }
float wxSoft(float x){ return x>18.?x:log(1.+exp(x)); }
/* a から b までに通り抜ける、雨の柱の厚み。柱の濃さは中心ほど濃い釣り鐘形なので、積み上げた量が式で出る */
float wxFallen(vec3 a,vec3 b){
  vec3 d=b-a; float t0=0.,t1=1.; if(abs(d.y)>.01){ float q=(uRh.x-a.y)/d.y; if(d.y>0.) t1=min(1.,q); else t0=max(0.,q); } else if(a.y>uRh.x) return 0.; if(t1<=t0) return 0.;
  float L=length(d),L2=max(length(d.xz),1.),s=0.; vec2 u=d.xz/L2;
  for(int i=0;i<3;i++){ vec4 r=uRn[i]; if(r.w<=0.) continue; vec2 c=r.xy-a.xz; float y=a.y+d.y*clamp(dot(c,u)/L2,t0,t1); c+=uRh.yz*(uRh.x-y); float s0=dot(c,u),q=c.x*u.y-c.y*u.x,g=exp(-q*q/(r.z*r.z)); if(g<.003) continue;
    float I=.8862*r.z*g*(wxE((t1*L2-s0)/r.z)-wxE((t0*L2-s0)/r.z))*L/L2,D=length(c),k=smoothstep(r.z*.4,r.z*1.5,D);      // 外から見た時だけ、細い筋に分かれて見える
    float n=wxN(vec2(q/(r.z*.085)+float(i)*17.,y*.0011+uWs.w*.02))*.62+wxN(vec2(q/(r.z*.030)-float(i)*9.,y*.0024+uWs.w*.05))*.38*smoothstep(16000.,5000.,D); s+=I*r.w*mix(1.,.30+1.40*n,k)*mix(1.,.55+.45*smoothstep(0.,uRh.x*.8,y),k); }
  return s; }
/* カメラから p までの天気。rgb: 足す色  a: 向こうが透ける割合 */
vec4 wxTo(vec3 p){
  if(uWf.x+uWf.w+uRh.w<=0.) return vec4(0.,0.,0.,1.); vec3 a=cameraPosition,d=p-a; float L=length(d)+.001,f=0.,r=0.,m=0.; vec3 v=d/L,fc=uWfc;
  if(uRh.w>0.) r=wxFallen(a,p);
  if(uWf.w>0.){ float c=uWx.y+260.,t0=0.,t1=1.; if(abs(d.y)<1.) t1=a.y<c?1.:0.; else if(d.y>0.) t1=clamp((c-a.y)/d.y,0.,1.); else t0=clamp((c-a.y)/d.y,0.,1.); m=uWf.w*L*(t1-t0); }
  if(uWf.x>0.){ float H=uWf.y,q=abs(d.y)<1.?0.:clamp((H-a.y)/d.y,0.,1.),w=20.; vec2 o=a.xz+d.xz*q,e=uSun.xz/(length(uSun.xz)+.001)*70.; float far=length(o-a.xz),k=1.-smoothstep(9000.,30000.,far); vec2 z=vec2(uWs.w*3.,uWs.w*1.3);
    float n=wxN((o+z)/980.)*.52+wxN((o+z*1.6)/310.)*.30*k+wxN((o+z*2.)/104.)*.18*smoothstep(7000.,1500.,far),n2=wxN((o+z+e)/980.)*.52+wxN((o+z*1.6+e)/310.)*.30*k+wxN((o+z*2.+e)/104.)*.18*smoothstep(7000.,1500.,far); H+=(n-.46)*uWf.z*230.;
    float ya=(a.y-H)/w,yb=(p.y-H)/w,G=abs(yb-ya)<.02?1./(1.+exp(min(ya,40.))):1.-(wxSoft(yb)-wxSoft(ya))/(yb-ya); f=uWf.x*L*clamp(G,0.,1.);
    float above=smoothstep(-30.,60.,a.y-H),lit=uCl.w<1.?1.:clamp(.80+(n-n2)*4.4*mix(.35,1.,k)+.34*(n-.46),.0,1.25); fc=mix(fc*(1.+.55*pow(max(dot(v,uSun),0.),5.)),mix(uSkyE*vec3(.150,.158,.166),uWfc*1.16,lit),above); }
  float s=f+r+m; if(s<.0005) return vec4(0.,0.,0.,1.); float T=exp(-s); return vec4((fc*f+uWrc*r+uWc*m)/s*(1.-T),T); }
/* 日の当たり方。雨雲の下は暗い */
float wxShade(vec3 w){ float k=1.; if(uRh.w>0.) for(int i=0;i<3;i++) if(uRn[i].w>0.){ vec2 c=uRn[i].xy-w.xz-uSun.xz/max(uSun.y,.2)*max(0.,uRh.x+280.-w.y); float R=uRn[i].z*1.55; k*=1.-.86*exp(-dot(c,c)/(R*R)); } return k; }
float wxWet(vec2 p){ float k=uWs.y; if(uRh.w>0.) for(int i=0;i<3;i++) if(uRn[i].w>0.){ vec2 c=uRn[i].xy+uRh.yz*uRh.x-p; k=max(k,exp(-dot(c,c)/(uRn[i].z*uRn[i].z))); } return k; }
vec3 wxCeil(vec3 d){ return uWc*(mix(1.16,.86,smoothstep(0.,.8,d.y))+.40*pow(max(dot(d,uSun),0.),4.)); }
`;
/* 雲の中に足す形(post.js の雲のシェーダーの中)。どれも、面までの隔たり(中が負) */
const WX_CLOUD = `
vec2 wxFold(vec2 p){ return vec2(textureLod(uDet,vec3(p.x*.62,p.x*.05,p.y)/6100.+uWs.w*.00012,2.).r-.5,textureLod(uDet,vec3(p.y,p.x*.04,p.x*.72)/2300.+.43,2.).r-.5); }
float wxDeck(vec3 p){ vec2 q=wxFold(p.xz); return max(uWx.y+(q.x*360.+q.y*210.)*uCl.w-p.y,p.y-uWx.z-(q.x*640.+q.y*300.)*uCl.w)+(1.-uWx.x)*2600.*(q.x+.32)*uCl.w; }
float wxThin(vec3 p){ vec2 q=wxFold(p.xz); float d=textureLod(uDet,vec3(p.z,p.x*.1,p.x*.8)/760.+.17,2.).r-.5; return clamp(exp(-(q.x*2.6+q.y*3.4+d*1.5)*(1.-.45*uWs.y)),.34,2.4); }
float wxNimb(vec3 p){ float s=1e4; for(int i=0;i<3;i++){ if(uRn[i].w<=0.) continue; vec2 c=p.xz-uRn[i].xy; float R0=uRn[i].z,h=clamp((p.y-uRh.x)/(uWs.z-uRh.x),0.,1.),a=atan(c.y,c.x),R=R0*(1.34-.34*sin(h*3.1)+.55*h*h+.17*sin(a*3.+R0)+.12*sin(a*5.-R0*1.7)+.07*sin(a*9.+R0*.7)),e=length(c); vec2 q=vec2(e-R,max(uRh.x+70.*sin(c.x/310.+R0)*sin(c.y/270.)+.16*max(0.,e-R0*.55)-p.y,p.y-uWs.z+R0*.4*sin(a*2.+R0))); s=min(s,min(max(q.x,q.y),0.)+length(max(q,0.))); } return s; }
float wxBump(vec3 p,float s,float m){ float k=mix(.42,1.,smoothstep(0.,420.,p.y-min(uRh.w>0.?uRh.x:9e5,uWx.x>0.?uWx.y:9e5))); vec2 a=textureLod(uDet,p/1500.+.21,log2(max(1.,m/20.))).rg; s+=((.50-a.r)*330.+(.52-a.g)*90.)*k*uCl.w; if(m<24.){ vec2 b=textureLod(uDet,p/340.+.31,log2(max(1.,m/5.))).rg; b.r=1.-b.r; s+=((b.r*b.r-.32)*120.+(.52-b.g)*36.)*k*(1.-smoothstep(6.,24.,m))*uCl.w; } return s; }
`;

const WX = (() => {
/* cover 雲の蓋  base top 蓋の底と上(m)  haze 全体の霞が 1/e になる距離(m)  fog 霧の中の見通し(m)  fogTop 霧の上の高さ  lumpy 霧の面のむら  rain snow 降る強さ  white 地面の雪  shower 雨の柱の数  bolt 稲妻が1分に何回  dim 日差しの残り  tone 曇り空の色合い  mist 霧の色合い  lift 浮かぶ雲を持ち上げる高さ  thin 浮かぶ雲を痩せさせる厚み(大きいほど数も減る)  nimb 雨雲の底と上  low 蓋を、足もとの霧の海として敷く(空も地面も暗くしない。中へ入れば、霧の見通しになる)  fold 蓋の起伏の大きさ(1 が高い空の雲) */
const CLEAR = { cover: 0, base: 1000, top: 1500, haze: 0, fog: 0, fogTop: 200, lumpy: .5, rain: 0, snow: 0, white: 0, shower: 0, bolt: 0, dim: 1, lift: 0, thin: 0, nimb: [1220, 3150], tone: [1, 1, 1], mist: [1, 1, 1], wind: [5, 2], low: 0, fold: 1 };
const PRESET = {
  clear: {},
  showers: { shower: 3, wind: [6, 2], lift: 1000, nimb: [2350, 4400] },                                     // 1장: 장마 사이 갠 하늘과 먼 소나기。戦う高さ(1200〜2200m)に雲を置かない
  heat: { haze: 30000, lift: 520, thin: 40, wind: [3.6, 1.5] },                                                // 2장: 한여름 정오。遠くが白くかすむ
  overcast: { cover: 1, base: 1500, top: 2200, haze: 30000, tone: [.97, 1, 1.04], wind: [7, 2] },
  rain: { cover: 1, base: 1050, top: 1900, haze: 3300, rain: 1, tone: [.90, .98, 1.06], wind: [10, 4] },
  storm: { cover: 1, base: 1150, top: 2400, haze: 5200, rain: .8, bolt: 9, tone: [.80, .92, 1.08], wind: [13, 6] },
  fog: { fog: 330, fogTop: 210, lumpy: .55, wind: [2, 1] },
  seafog: { fog: 420, fogTop: 120, lumpy: .8, wind: [2, 1] },
  snow: { cover: 1, base: 900, top: 1500, haze: 4200, snow: 1, white: .92, tone: [1, 1.01, 1.03], wind: [8, -3] },
  moonless: { dim: .10, wind: [9, 4] },                                                                      // 12장: 달 없는 밤
  white: { cover: 1, base: 2200, top: 2900, haze: 42000, white: 1, tone: [1.04, 1.04, 1.05] }
};
const S = { now: { ...CLEAR }, from: null, to: null, t: 1, T: 0, name: 'clear', k: 1 }, showers = [], NUM = ['cover', 'base', 'top', 'fog', 'fogTop', 'lumpy', 'rain', 'snow', 'white', 'bolt', 'dim'], inv = v => v > 0 ? 1 / v : 0, lum = c => c[0] * .25 + c[1] * .6 + c[2] * .15;
function set(p, sec = 0) { const q = { ...CLEAR, ...(typeof p === 'string' ? PRESET[p] : p) }; S.name = typeof p === 'string' ? p : 'own'; if (q.shower !== showers.length) { showers.length = 0; for (let i = 0; i < q.shower; i++) showers.push({ x: 9e5, z: 9e5, R: [1150, 900, 1350][i], k: 1 }); } if (!sec) { S.from = S.to = null; S.now = q; S.t = 1; form(); tint(true); post?.cut?.(); return; } S.from = S.now; q.lift = S.now.lift; q.thin = S.now.thin; S.to = q; S.t = 0; S.T = sec; }
/* 浮かぶ雲の高さと量。量が替わった時だけ、光の届き方を計算し直す(少し掛かる) */
function form() { const W = S.now; wxU.uCl.value.x = W.lift; wxU.uCl.value.y = W.thin; wxU.uCl.value.w = W.fold || 1; if (clouds && clouds.thin !== W.thin) clouds.relight(W.thin); }
/* 雲の中に長くいる時は、まわりを薄くして 400m 先までは見えるようにする。日誌の長だけ(隠れるための雲がある長は除く) */
let lost = 0; function open_(dt, on) { const p = view.pos, k = on && Math.max(clouds ? clouds.inside(p) : 0, inside(p)) > .3; lost = k ? Math.min(3, lost + dt) : Math.max(0, lost - dt * 1.5); const c = wxU.uCl.value, want = lost > 1.1 ? 460 : 0; c.z = want ? Math.min(want, Math.max(90, c.z + dt * 700)) : Math.max(0, c.z - dt * 260); if (c.z < 60 && !want) c.z = 0; }
/* 光を決め直す。env: 機体に映る空も作り直す(重いので、天気や時刻が替わった時だけ) */
function tint(env) {
  if (!air) return; const W = S.now, E = air.sunAt(0), K = air.skyAt(0), T = air.sunAt(2600), c = W.low ? 0 : W.cover, U = wxU, tot = lum(E) * SUN.y + lum(K), grey = W.tone.map(v => v * tot * lerp(.24, .125, Math.max(W.rain, W.bolt ? .8 : 0)) / PI), hz = K.map(v => v / PI);
  U.uTopE.value.fromArray(E); U.uTopSky.value.fromArray(K); U.uTopSun.value.fromArray(T); const g = lum(K) / PI, warm = E.map((v, i) => v / (lum(E) || 1));
  const cov = grey.map((v, i) => v * lerp(1, warm[i], .10)); U.uWc.value.fromArray(cov); U.uWfc.value.fromArray([0, 1, 2].map(i => lerp((E[i] * SUN.y * .50 + K[i] * .62) / PI, cov[i] * 1.06, c) * (W.mist?.[i] ?? 1))); U.uWrc.value.fromArray(hz.map((v, i) => lerp(v * .50 + g * .20 + E[i] * .006, cov[i] * .9, c)));
  airU.uSunE.value.fromArray(E.map(v => v * (1 - .965 * c) * W.dim)); airU.uSkyE.value.fromArray(K.map((v, i) => lerp(v, cov[i] * PI * 1.08, c))); airU.uSunC.value.fromArray(T.map(v => v * (1 - .94 * c) * W.dim)); push(); if (env && renderer) scene.environment = inner.environment = makeEnvironment(renderer);
}
/* いまの値をシェーダーへ */
function push() {
  const W = S.now, U = wxU, e = view.pos, below = W.low ? 0 : W.cover * (1 - smooth((e[1] - W.base + 60) / 240)); U.uWx.value.set(W.cover, W.base, W.top, below); U.uWf.value.set(inv(W.fog), W.fogTop, W.lumpy, inv(W.haze)); U.uWs.value.set(W.white, W.rain, W.nimb[1], U.uWs.value.w);
  const L = showers.map(s => [Math.hypot(s.x - e[0], s.z - e[2]), s]).sort((a, b) => a[0] - b[0]); let n = 0; for (let i = 0; i < 3; i++) { const q = L[i], v = U.uRn.value[i]; if (!q || q[0] > 60000) { v.set(0, 0, 1, 0); continue; } n++; v.set(q[1].x, q[1].z, q[1].R, .00135 * q[1].k); } U.uRh.value.set(W.nimb[0], W.wind[0] / 26, W.wind[1] / 26, n ? 1 : 0);
}
/* その場所の雨の強さ */
const rainAt = (p, i) => { const s = showers[i], k = (S.now.nimb[0] - p[1]) / 26, dx = s.x + S.now.wind[0] * k - p[0], dz = s.z + S.now.wind[1] * k - p[2]; return p[1] > S.now.nimb[0] + 60 ? 0 : Math.exp(-(dx * dx + dz * dz) / (s.R * s.R)) * s.k; };
const rain = p => { let k = p[1] < S.now.base ? S.now.rain : 0; for (let i = 0; i < showers.length; i++) k = Math.max(k, rainAt(p, i)); return k; };
/* 雨雲や雲の蓋(thick)、それに霧も含めた中(inside)にいる深さ(0〜1) */
function thick(p) { const W = S.now; let k = 0; if (W.cover > .5 && !W.low && p[1] > W.base && p[1] < W.top) k = 1; for (const s of showers) { const d = Math.hypot(p[0] - s.x, p[2] - s.z); if (p[1] > W.nimb[0] && p[1] < W.nimb[1] - 150) k = Math.max(k, clamp((s.R * 1.15 - d) / 200, 0, 1)); } return k; }
function inside(p) { const W = S.now, k = thick(p); return W.fog && p[1] < W.fogTop ? Math.max(k, clamp((W.fogTop - p[1]) / 40, 0, 1)) : k; }
/* a から b が見えるか。雲、霧、雨の厚みから */
function sight(a, b) {
  const W = S.now, d = sub(b, a), L = len(d); let s = 0; const N = 10; for (let i = 0; i < N; i++) { const p = mad(a, d, (i + .5) / N); let k = 0; if (p[1] < W.base) k += inv(W.haze) * 1.1; if (W.fog && p[1] < W.fogTop) k += inv(W.fog); if (W.cover > .5 && !W.low && p[1] > W.base && p[1] < W.top) k += .02; for (let j = 0; j < showers.length; j++) k += .00135 * rainAt(p, j) * 1.6; if (inside(p) > .5 && !(W.fog && p[1] < W.fogTop)) k += .02; k += .02 * (clouds ? clouds.inside(p) : 0); s += k * L / N; } return Math.exp(-s);
}
/* その場所に、空の晴れた光がどれだけ届くか */
const sun = p => { const W = S.now; let k = W.low ? 1 - .55 * clamp((W.top - p[1]) / 90, 0, 1) : p[1] < W.base ? 1 - .965 * W.cover : p[1] < W.top ? 1 - .9 * W.cover : 1; for (const s of showers) { const t = Math.max(0, S.now.nimb[0] + 280 - p[1]) / Math.max(SUN.y, .2), dx = s.x - p[0] - SUN.x * t, dz = s.z - p[2] - SUN.z * t; k *= 1 - .86 * Math.exp(-(dx * dx + dz * dz) / (s.R * s.R * 2.4)); } return k; };
/* 雨の柱を p の方へ寄せる。画面に映っていない時は飛ばし、映っている間は風で流れて見える速さで */
function herd(i, p, dt) { const s = showers[i]; if (!s) return 9e9; const dx = p[0] - s.x, dz = p[2] - s.z, r = Math.hypot(dx, dz); if (r < 40) return r; const d = [s.x - view.pos[0], 0, s.z - view.pos[2]], R = len(d), out = between(view.fwd, norm(d)) > 1.15 + s.R / Math.max(R, 1) || R > 26000, v = out ? 1e9 : lerp(16, 70, clamp((R - 3000) / 9000, 0, 1)), k = Math.min(1, v * dt / r); s.x += dx * k; s.z += dz * k; return r * (1 - k); }

/* ---------- 降ってくる物。カメラのまわりの箱の中を、落ちながら流れる。自分が速いので、行く先から放射状に飛んでくる ---------- */
let drops = null; const BOX = 46;
function makeDrops() {
  const N = few ? 1700 : 3400, g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const a = new Float32Array(N * 4); for (let i = 0; i < a.length; i++) a[i] = Math.random(); g.setAttribute('aS', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = 0;
  const u = { uEye0: { value: new THREE.Vector3() }, uOff: { value: new THREE.Vector3() }, uRun: { value: new THREE.Vector3() }, uK: { value: 1 }, uSnow: { value: 0 }, uPx: fx.px, uCol: { value: new THREE.Vector3() }, uSp: { value: new THREE.Vector2(1, 1) }, ...fx.deep };
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: u,
    vertexShader: `attribute vec4 aS; uniform vec3 uEye0,uOff,uRun; uniform float uPx,uSnow,uK; varying vec2 vP; varying float vZ,vA; void main(){ const float B=${BOX}.; vec3 c=(fract(aS.xyz+uOff)-.5)*B,p=uEye0+c; float s=mix(1.,.55+.9*aS.w,uSnow); vec3 e=uRun*mix(1.,.45,uSnow); if(uSnow>.5) p+=vec3(sin(aS.w*40.+uOff.y*30.),0.,cos(aS.w*31.+uOff.y*27.))*.35;
      vec4 a=viewMatrix*vec4(p,1.),b=viewMatrix*vec4(p+e,1.); vP=vec2(position.x,position.y); if(a.z>-.6||b.z>-.6){ gl_Position=vec4(2.,2.,2.,1.); return; } vec4 mv=mix(a,b,position.x); vec3 t=b.xyz-a.xyz; float w=max(mix(.0055,.030*s,uSnow),-mv.z*uPx*mix(1.10,1.25,uSnow)); vec3 n=cross(t,mv.xyz); n/=length(n)+1e-5; vec3 q=normalize(t+1e-5); mv.xyz+=n*position.y*w+q*(position.x*2.-1.)*w*uSnow;
      vZ=-mv.z; float r=length(c)/(B*.5); vA=smoothstep(1.,.55,r)*smoothstep(1.2,4.,vZ)*uK; gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `varying vec2 vP; varying float vZ,vA; uniform vec3 uCol; uniform float uSnow; uniform highp sampler2D uDepth; uniform vec2 uNF,uInv; void main(){ vec2 u=gl_FragCoord.xy*uInv; float d=texture2D(uDepth,u).r,z=d>=1.?1e6:(uNF.x*uNF.y)/((uNF.y-uNF.x)*(1.-d)+uNF.x); if(z<vZ) discard; float a=uSnow>.5?smoothstep(1.,.2,abs(vP.y))*smoothstep(0.,.3,vP.x)*smoothstep(1.,.7,vP.x):(1.-abs(vP.y))*smoothstep(0.,.25,vP.x)*smoothstep(1.,.75,vP.x); a*=vA; gl_FragColor=vec4(uCol*a,a*mix(.35,.8,uSnow)); }` }));
  m.frustumCulled = false; m.renderOrder = 8; fxScene.add(m); return drops = { m, g, u, N, off: [0, 0, 0], last: null };
}
function fall(dt) {
  const W = S.now, e = view.pos, k = Math.max(rain(e), W.snow * (e[1] < W.base + 100 ? 1 : 0)), snow = W.snow > .3; S.wet = snow ? 0 : k; if (k < .03 || !fxScene || !fx) { if (drops) drops.g.instanceCount = 0; return; } const D = drops || makeDrops(), v = snow ? [W.wind[0], -2.2, W.wind[1]] : [W.wind[0], -9.5, W.wind[1]];
  const p = D.last || e, mv = sub(e, p), jump = len(mv) > 60, V = dt > 1e-4 && !jump ? mul(mv, 1 / dt) : D.V || [0, 0, 0]; D.V = V; D.last = e; for (let i = 0; i < 3; i++) { D.off[i] = (D.off[i] + (v[i] * dt - (jump ? 0 : mv[i])) / BOX) % 1; } D.u.uOff.value.set(...D.off.map(q => q + 2)); D.u.uEye0.value.fromArray(e);
  const run = sub(v, V), L = len(run), ex = calm.matches ? .004 : snow ? .011 : .016, m = Math.min(1, (snow ? 1.4 : 3.4) / Math.max(.01, L * ex)); D.u.uRun.value.fromArray(mul(run, ex * m)); D.u.uSnow.value = snow ? 1 : 0; D.u.uK.value = (snow ? .92 : .58) * Math.min(1, k * 1.3); const c = [airU.uSkyE.value.x, airU.uSkyE.value.y, airU.uSkyE.value.z].map(q => q * (snow ? .42 : .50) + lum(airU.uSunE.value.toArray()) * .05); D.u.uCol.value.fromArray(c); D.g.instanceCount = Math.round(D.N * Math.min(1, .25 + k)); D.m.visible = true;
}

/* ---------- 稲妻 ---------- */
const bolt = { t: 9, wait: 4, P: null, L: null, k: 0 };
function thunder(p) { const d = len(sub(p, view.pos)), t = Math.min(6, d / 340); if (typeof snd === 'function') { snd('boom3', { v: clamp(1.5 - d / 9000, .25, 1.1), rate: .34, cut: clamp(1500 - d * .13, 170, 1500), wait: t }); snd('boom2', { v: clamp(1.1 - d / 9000, .15, .8), rate: .26, cut: clamp(900 - d * .08, 140, 900), wait: t + .35 }); } }
function strike(p) { const e = view.pos, a = p ? 0 : (Math.random() - .5) * 2.4, f = horiz(view.fwd), q = p || add(e, add(mul(spin(f, UP, a), rand(2600, 9000)), [0, 0, 0])); const top = [q[0], S.now.base + 300, q[2]]; bolt.t = 0; bolt.P = top; const L = [], go = (a_, y1, w, n) => { let c = a_; const st = (a_[1] - y1) / n; for (let i = 0; i < n; i++) { const d = [c[0] + rand(-.62, .62) * st, c[1] - st, c[2] + rand(-.62, .62) * st]; L.push([c, d, w]); if (w > .5 && Math.random() < .16) go(d, d[1] - rand(.2, .5) * (d[1] - y1), w * .42, 5); c = d; } }; go(top, groundAt(q[0], q[2]), 1, 22); bolt.L = L; bolt.gap = Math.random() < .6 ? .11 : 9; thunder(top); }
function flash(dt) {
  const W = S.now, B = bolt; B.t += dt; if (W.bolt > 0 && (B.wait -= dt) <= 0) { B.wait = 60 / W.bolt * rand(.5, 1.5); strike(); } const k = B.t < .06 ? 1 : B.t < B.gap ? .22 : B.t < B.gap + .05 ? .8 : Math.exp(-(B.t - (B.gap < 1 ? B.gap : .06)) * 7); B.k = B.t < 1.2 && !calm.matches ? k : 0; if (B.P) wxU.uFl.value.set(B.P[0], B.P[1] + 200, B.P[2], B.k); else wxU.uFl.value.w = 0;
}
/* 稲妻の線。効果と一緒に描く(game.js の fx.begin と fx.end の間) */
function draw() { const B = bolt; if (!B.L || B.k < .03) return; for (const [a, b, w] of B.L) { const d = len(sub(a, view.pos)); const e = mul(sub(b, a), .30), k_ = Math.min(1, B.k * 1.5) * Math.min(1, w + .3); fx.streak(sub(a, e), add(b, e), Math.max(3.4 * w, d * .0012 * w), 0, [.90, .94, 1], k_); fx.streak(sub(a, e), add(b, e), Math.max(16 * w, d * .0060 * w), 0, [.40, .52, 1], k_ * .26); } }

/* ---------- 音。降る音。無線と発動機は、その分だけ聞こえにくくなる ---------- */
let hush = null;
function hear() {
  const k = clamp(S.wet || 0, 0, 1); if (typeof ac === 'undefined' || !ac || ac.state !== 'running') return; if (!hush) { if (k < .03) return; const n = ac.createBuffer(2, ac.sampleRate * 2, ac.sampleRate); for (let c = 0; c < 2; c++) { const d = n.getChannelData(c); let a = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; a += (w - a) * .42; d[i] = a + (Math.random() < .0016 ? (Math.random() - .5) * 2.4 : 0); } } const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = n; s.loop = true; f.type = 'highpass'; f.frequency.value = 520; g.gain.value = 0; s.connect(f); f.connect(g); g.connect(bus.fx || bus.all); s.start(); hush = { s, g, k: 0 }; }
  const want = prefs.loud && mode === 'fight' && !paused ? k * .30 : 0; if (Math.abs(want - hush.k) > .004) { hush.k = want; hush.g.gain.setTargetAtTime(want, ac.currentTime, .25); }
}

function step(dt) {
  if (S.to) { S.t = Math.min(1, S.t + dt / S.T); const k = smooth(S.t), A = S.from, B = S.to, W = S.now = { ...B }; for (const n of NUM) W[n] = lerp(A[n], B[n], k); W.haze = A.haze || B.haze ? 1 / Math.max(1e-7, lerp(inv(A.haze), inv(B.haze), k)) : 0; W.fog = A.fog || B.fog ? 1 / Math.max(1e-7, lerp(inv(A.fog), inv(B.fog), k)) : 0; W.tone = A.tone.map((v, i) => lerp(v, B.tone[i], k)); if (S.t >= 1) { S.now = B; S.from = S.to = null; } tint(S.t >= 1); }
  const on = S.now !== CLEAR && S.name !== 'clear' || showers.length; if (!on && !S.was) return; S.was = on; wxU.uWs.value.w += dt; push(); flash(dt); fall(dt); hear();
}
return { S, set, tint, step, rain, thick, inside, sight, sun, herd, showers, draw, strike, open: open_, PRESET, CLEAR, get BASE() { return S.now.nimb[0]; }, get flash() { return bolt.k; } };
})();
