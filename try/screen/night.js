'use strict';
/* ==================================================================
   夜。太陽の代わりに月が照らし(air.js の LUNAR)、星と月、町の灯、沖の漁船の灯がともる
   暗い時刻(밤 と 해 질 녘)には、爆発・フレア・自分の銃口と後燃器の光が、まわりの機体・海・陸・雲を照らし、機体の灯もつく
   GLIM.on()             暗い時刻か
   GLIM.flash(p, v, 強さ)  爆発の光を1つ置く(fx.js の blast から)
   GLIM.frame()          いちばん効く明かりを2つ選んでシェーダーへ渡す。0 爆発とフレア  1 自分の銃口と後燃器
   GLIM.lamps(o, v)      機体の灯。左が赤、右が緑、尾が白、背中で赤が点滅する
   ================================================================== */
/* 照らす明かり2つ。xyz 場所 w 芯の大きさ(m²、0 なら消えている) */
const NIGHT_HASH = 'float nh(vec2 p){ p=fract(p*vec2(443.897,441.423)); p+=dot(p,p.yx+19.19); return fract((p.x+p.y)*p.x); }\n';
/* 星と天の川と月 */
const NIGHT_SKY = `${NIGHT_HASH}
float sh(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }      // 縦横に並んで見えない乱数
vec3 stars(vec3 d){
  vec3 a=abs(d),o=vec3(0.); float f=max(a.x,max(a.y,a.z)); vec2 q=f==a.x?d.yz/d.x:f==a.y?d.xz/d.y+7.:d.xy/d.z+19.; float px=max(length(fwidth(q))*.60,.00035);
  for(int l=0;l<3;l++){ float n=l==0?30.:l==1?74.:176.; vec2 p=q*n,i=floor(p),g=p-i-.5; float h=sh(i+float(l)*31.7); if(h>(l==0?.011:l==1?.010:.016)) continue; vec2 c=(vec2(sh(i+5.1),sh(i+9.7))-.5)*.86; float r=length(g-c)/n,m=sh(i+2.3);
    vec3 t=mix(vec3(1.,.78,.58),vec3(.62,.80,1.25),sh(i+4.4)); o+=t*(l==0?1.35:l==1?.46:.17)*(.12+.88*m*m*m)*exp(-r*r/(px*px))*(.80+.20*sin(uTime*(2.+5.*m)+m*40.)); }
  vec3 n=normalize(vec3(.62,.30,-.72)),u=normalize(cross(n,vec3(0.,1.,0.))),v=cross(n,u); float w=dot(d,n),s=atan(dot(d,v),dot(d,u)); vec4 k=textureLod(uNoise,vec2(s*.62,w*1.3),1.),j=textureLod(uNoise,vec2(s*2.3,w*4.1)+.3,1.); o+=vec3(.70,.80,1.05)*.040*exp(-w*w*30.)*smoothstep(.22,.80,k.a*.62+j.a*.46);
  return o*smoothstep(-.005,.20,d.y); }
vec3 moonOn(vec3 c,vec3 d,float s){
  const float R=.0125; float a=acos(clamp(s,-1.,1.)); c+=vec3(.50,.64,.92)*(.060*exp(-a*26.)+.018*exp(-a*5.5));
  if(a<R*1.05){ vec3 x=normalize(cross(uSun,vec3(0.,1.,0.))),y=cross(x,uSun); vec2 m=vec2(dot(d,x),dot(d,y))/R; float r=length(m); vec4 t=textureLod(uNoise,m*.060+.43,0.),q=textureLod(uNoise,m*.21+.11,0.); float sea=smoothstep(.44,.66,t.a*.8+q.a*.25); c=mix(c,vec3(1.,.97,.89)*2.1*(1.-.42*sea)*(.90+.20*q.a)*sqrt(max(1.-r*r*.55,0.)),smoothstep(1.02,.94,r)); }
  return c; }
`;
/* 町の灯と、沖の漁船の灯。画素の並びで見て丸い点になるよう、画素の座標に直して距離を測る */
const NIGHT_LAND = `${NIGHT_HASH}
vec2 inPix(vec2 c){ float e=gx.x*gy.y-gx.y*gy.x; return vec2(c.x*gy.y-c.y*gy.x,c.y*gx.x-c.x*gx.y)/(e<0.?min(e,-1e-7):max(e,1e-7)); }
vec4 lampAt(vec2 p,float n,float seed,float keep,float fp){
  vec2 i=floor(p/n); if(nh(i+seed)>keep) return vec4(0.); vec2 c=(i+.2+.6*vec2(nh(i+seed+3.1),nh(i+seed+7.7)))*n-p,q=inPix(c); float t=nh(i+seed+11.3),r=dot(c,c);
  vec3 k=t<.52?vec3(1.,.56,.22):t<.85?vec3(1.,.86,.66):t<.93?vec3(.60,.84,1.):t<.97?vec3(.40,1.,.62):vec3(1.,.28,.24); return vec4(k*max(exp(-dot(q,q)*.75),exp(-r*.55))*(.16+2.1*pow(nh(i+seed+17.),2.6)),exp(-r/150.)); }
vec3 cityLights(vec2 p,vec3 a0,float D,float sd,float ny){
  float city=smoothstep(.16,.62,landUse(a0).z)*smoothstep(8.,45.,sd)*smoothstep(.88,.955,ny); if(city<.02) return vec3(0.); city*=.42+.75*texture2D(uNoise,p/1730.+.2).a; float fp=sqrt(length(gx)*length(gy)),b=clamp(2.6*pow(1800./max(D,300.),.85),.42,4.2); vec3 o=vec3(1.,.60,.28)*(.030+.030*smoothstep(6.,40.,fp))*city*city;
  float k0=smoothstep(13.,5.,fp),k1=smoothstep(42.,16.,fp),k2=smoothstep(150.,60.,fp);
  if(k0>0.){ vec4 l=lampAt(p,29.,5.,city*.74,fp); o+=(l.rgb*b*.8+a0*vec3(1.,.70,.42)*l.a*.16)*k0; } if(k1>0.){ vec4 l=lampAt(p,97.,47.,city*.92,fp); o+=(l.rgb*b*1.3+a0*vec3(1.,.74,.48)*l.a*.22)*k1; } if(k2>0.) { o+=lampAt(p,240.,83.,city*.95,fp).rgb*b*1.6*k2; } return o; }
vec3 boatLights(vec2 p,float D,vec2 wv){        // 沖の漁船。強い白い灯と、手前へ伸びる照り返し
  const float n=2700.; vec2 i=floor(p/n); float fleet=smoothstep(.50,.66,textureLod(uNoise,(i+.5)*n/61000.,0.).a); if(nh(i+51.3)>.03+.46*fleet) return vec3(0.); vec2 L=(i+.28+.44*vec2(nh(i+3.7),nh(i+9.1)))*n; if((textureLod(uRelief,(L+MAP)/(2.*MAP),0.).g*255.-128.)*4.>-440.) return vec3(0.);
  vec2 c=p-L,q=inPix(-c),e=normalize(cameraPosition.xz-L); float r=dot(c,c),al=dot(c,e)+(wv.x+wv.y)*30.,ac=dot(c,vec2(-e.y,e.x))+wv.x*60.,w=9.+.10*max(al,0.)+D*.0022; vec3 k=nh(i+21.)<.7?vec3(.80,1.,.94):vec3(1.,.86,.62);
  return k*(7.*max(exp(-dot(q,q)*.42),exp(-r/30.))+.85*exp(-r/5200.)+step(0.,al)*exp(-ac*ac/(w*w))*exp(-al/(110.+D*.055))*1.1)*clamp(5200./D,.35,1.6); }
`;
const GLIM = (() => {
const L = airU.uLamp.value, C = airU.uLampC.value, hot = [], sky = []; let wink = 0, was = 0;      // sky: 照明弾(groundfx.js)
const on = () => { const h = skyHour(); return h === 'night' || h === 'dusk' || h === 'sunset'; };
const flash = (p, v, big) => { if (!on()) return; hot.push({ p, v: v || [0, 0, 0], t: 0, k: big }); if (hot.length > 12) hot.shift(); };
/* 明るさ C は、距離 d(m)で C/(d²+w) */
function frame() {
  const dt = clamp(clock - was, 0, .1); was = clock; wink += dt; L[0].w = L[1].w = 0; if (!on() || !fx) { hot.length = 0; return; } const eye = view.pos; let best = null, top = 0;
  for (let i = hot.length - 1; i >= 0; i--) { const h = hot[i]; h.t += dt; if (h.t > 1.6) { hot.splice(i, 1); continue; } h.p = mad(h.p, h.v, dt * .7); const e = h.t < .10 ? 1 : .55 * Math.exp(-(h.t - .10) * 2.6) * (.85 + .15 * Math.sin(h.t * 47)), s = 2.6e5 * h.k * e, q = s / (len(sub(h.p, eye)) ** 2 + 9e3); if (q > top) { top = q; best = [h.p, s, [1, .58, .27], 400 * h.k]; } }
  if (mode === 'fight' && fight) {
    for (const f of fight.flares || []) { const p = f.pos || f.p; if (!p) continue; const s = 5200 * (.85 + .3 * Math.random()), q = s / (len(sub(p, eye)) ** 2 + 600); if (q > top) { top = q; best = [p, s, [1, .78, .52], 9]; } }
    const me = fight.me, v = vis(me); if (me.alive && v.pos) {
      const G = me.p.guns[0].at, k = LOOK[me.type], ab = k.flame && me.thr > .90 ? smooth((me.thr - .90) / .08) : 0; if (me.firing && Math.random() < .8) { L[1].set(...local(v, [G[0] + .7, G[1], 0]), .7); C[1].set(26, 17, 8).multiplyScalar(.6 + .8 * Math.random()); }
      else if (ab > .05 && k.jets.length) { const j = k.jets[0]; L[1].set(...local(v, [j[0] - 2.4, j[1] + .5, 0]), 3); C[1].set(30, 15, 7).multiplyScalar(ab * (.9 + .2 * Math.random())); }
    }
  }
  { const Q = sky.filter(q => q.s > 1).sort((a, b) => b.s / (len(sub(b.p, eye)) + 300) - a.s / (len(sub(a.p, eye)) + 300)); for (const q of Q) { if (!best) best = [q.p, q.s, q.c, q.w]; else if (!L[1].w) { L[1].set(...q.p, q.w); C[1].set(...q.c).multiplyScalar(q.s); } } }
  if (best) { L[0].set(...best[0], best[3]); C[0].set(...best[2]).multiplyScalar(best[1]); }
  /* 灯台。白が多く、港の口は赤と緑。決まった間隔で光る。動かない表紙の景色では、隅でまたたく点が画面の汚れに見えるので出さない */
  const Z = world?.coast?.lamps; if (Z && !coverOn) for (let i = 0; i < Z.length; i++) { const d = len(sub(Z[i], eye)); if (d > 26000 || dot(sub(Z[i], eye), view.fwd) < 0) continue; const T = 3 + (i * 7 % 5), u = (wink + i * 1.7) % T, a = u < .55 ? Math.sin(u / .55 * PI) : 0, c = i % 5 === 1 ? [1, .16, .10] : i % 5 === 3 ? [.12, 1, .42] : [1, .97, .88]; fx.puff(Z[i], Math.max(.8, d * pxSize() * 3), 0, 0, c, .10 + .85 * a, 1, 1); if (a > .1 && d < 9000) fx.puff(Z[i], Math.max(6, d * pxSize() * 11), 0, 0, c, .10 * a, 1, 1); }
}
function lamps(o, v) {
  if (!on() || !v?.pos || o.sunk || o.alive === false || o.nolamp) return; const T = LOOK[o.type]?.tip; if (!T) return; const d = len(sub(v.pos, view.pos)), night = skyHour() === 'night', r = Math.max(.13, d * pxSize() * 2.6), a = (night ? .50 : .30) * clamp(1.35 - d / 9000, .4, 1), k = v.k || 1, near = d < 260;
  for (const [s, c] of [[-1, [1, .10, .06]], [1, [.08, 1, .30]]]) { const p = local(v, [T[0] + .5, T[1], s * T[2]]); fx.puff(p, r, 0, 0, c, a, 1, 1); if (near) fx.puff(p, r * 3.4, 0, 0, c, a * .09, 1, 1); }
  const H = o.p?.hull || AIRCRAFT[o.type]?.hull, x = H ? Math.min(H.fin[0], H.stab[0]) + .1 : -7, y = H ? H.fin[3] * .72 : 1, beat = (wink + (o.no || 0) * .37 + (o.team || 0) * .53) % 1.25; fx.puff(local(v, [x, y, 0]), r * .9, 0, 0, [1, .96, .86], a * .8, 1, 1);
  if (beat < .09) { const p = local(v, [0, (H ? H.body[2] + H.body[3] : .8) + .12, 0]); fx.puff(p, r * 2.1, 0, 0, [1, .12, .07], a * 1.3, 1, 1); fx.puff(p, r * 6, 0, 0, [1, .10, .05], a * .16, 1, 1); void k; }
}
return { on, flash, frame, lamps, sky };
})();
