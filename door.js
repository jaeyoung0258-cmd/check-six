'use strict';
/* ==================================================================
   2편(1970年代)の、任務と任務の間の画。戦いの後に、整備の人が主脚の扉の裏へ赤い星を描く。報告書では消された数が、ここにだけ残る
     DOOR.add(id, n, k)  その任務で落とした数を覚える。前より多ければ、増えた分を次の画で描く。k は印の形(0 赤い星=飛行機  1 墨の烏賊=船  2 赤い鼻のもぐら=두더지)
     DOOR.total          いま扉にある星の数
     DOOR.OWN[id].torch  불 꺼진 격납고。손전등 빛이 그리는 별을 따라간다
     DOOR.line(id, L)    任務の後に続ける画の並び。星が増えていなければ、扉の画は入らない
   扉の絵は前もって焼いた物(war/p_door_*。作り方は tools/plate/blend/door75.py)。a 星なし  b 星を全部描いた絵(BOX の所だけ)  t 何番目の星か(R)と、その星の中で塗られる時刻(G)  c, s 同じ場所に墨の烏賊を描いた絵と、その番号  d, m もぐら。ひげだけは最後(.86 から)に描く
   ================================================================== */
const DOOR = (() => {
const KEY = 'check-six-1975-stars', BOX = [.262, .190, .894, .668], MAX = 48, S = { old: 0, now: 0, at: 1.5, each: 1, n: 0, tink: 0, kind: [] };
Object.assign(PLATE.SRC, { door_a: 'p_door_a.webp', door_b: 'p_door_b.webp', door_t: 'p_door_t.png', door_c: 'p_door_c.webp', door_s: 'p_door_s.png', door_d: 'p_door_d.webp', door_m: 'p_door_m.png' });
/* 覚え書き { 任務: 数 } と、描いた順の並び { _: [[任務, 数, 形], …] }。並びは任務をやり直しても変わらず、増えた分は後ろに付く */
const book = () => { let B; try { B = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch { B = {}; } if (!Array.isArray(B._)) B._ = Object.keys(B).filter(k => +k).sort((a, b) => a - b).map(k => [+k, +B[k] || 0, 0]); return B; };
/* 다 차면 맨 윗줄부터 지우고、늘 아랫줄의 빈 칸에 새로 그린다 */
const every = B => B._.flatMap(([, n, k]) => Array(Math.max(0, n | 0)).fill(k | 0)), gone = n => Math.max(0, Math.ceil((n - MAX) / 12) * 12), had = (B, id) => B._.reduce((a, q) => a + (q[0] === +id ? q[1] : 0), 0);
function add(id, n, k = 0) { const B = book(), was = every(B).length; const more = n - had(B, id); S.first = !had(B, id); if (more > 0) { B._.push([+id, more, k]); B[id] = n; try { localStorage.setItem(KEY, JSON.stringify(B)); } catch {} } const all = every(B), g0 = gone(all.length); S.old = Math.max(0, was - g0); S.kind = all.slice(g0); S.now = S.kind.length; S.k = k; S.id = +id; }

/* ---------- 言葉 ---------- */
const COUNT = ['', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉', '열'], G_ = s => ({ who: 'G', s }), M_ = s => ({ who: 'M', s });
/* 星を描き終えてから。扉を見るのが何度目かで変わる。OWN[任務] = { cap 日付と所, say [[話す人, 言葉, その前に筆を動かす秒数], …] } を入れておくと、その任務で初めて描く時だけ、そちらを使う */
const OWN = {};
function talk() {
  const n = S.now - S.old, mole = S.k === 2; S.each = mole ? 2.9 : clamp(5.4 / Math.max(1, n), .5, 1.25); const t = S.at + n * S.each + (mole ? .25 : .5); S.wh = mole ? t + 9 : 0; if (n <= 0) return []; const own = S.first && (S.old || mole) && OWN[S.id];
  if (own && own.say.some(q => q[2])) { let u = t; return own.say.map(([who, s, gap]) => { if (gap) { S.wh = u + .1; u += gap; } const a = u; u += INTERCOM.len(who, s) + .35; return [a, { who, s }]; }); }      // 말과 말 사이에 붓질이 들어간다
  const L = own ? own.say.map(([who, s]) => ({ who, s })) : S.k ? [G_('이번엔 별이 아니군.'), M_('라디오에서 오징어라고 했습니다.'), G_('크게 잡았군.')] : !S.old ? [G_('이 별은 뭔가?'), M_('페인트가 튀었습니다.'), n > 1 ? G_(`${COUNT[Math.min(n, 10)]} 번이나?`) : null, n > 1 ? M_('잘 튑니다.') : null, G_('모양 좋게도 튀었군.')] : S.seen % 2 ? [G_('또 튀었나?'), M_('자꾸 튑니다.')] : [G_('붓을 바꿔야겠군.'), M_('붓은 멀쩡합니다.')]; return L.filter(Boolean).map((q, i) => [t + i * .05, q]);
}

/* ---------- 画 ---------- */
let quad = null, box = null, eye = null, M = null, kinds = null;
/* 何番目がどの形かを、1×48 の絵にして渡す */
function kindTex() { if (!kinds) { kinds = new THREE.DataTexture(new Uint8Array(MAX * 4), MAX, 1, THREE.RGBAFormat); kinds.magFilter = kinds.minFilter = THREE.NearestFilter; } const d = kinds.image.data; let odd = 0; for (let i = 0; i < MAX; i++) { const v = Math.min(2, S.kind[i] | 0) * 120; if (d[i * 4] !== v) { d[i * 4] = v; odd = 1; } } if (odd || !kinds.version) kinds.needsUpdate = true; return kinds; }
function make() {
  if (M) return; M = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, vertexShader: 'varying vec2 vU; void main(){ vU=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }', uniforms: { uA: { value: null }, uB: { value: null }, uTm: { value: null }, uC: { value: null }, uTs: { value: null }, uD: { value: null }, uTd: { value: null }, uKd: { value: null }, uFit: { value: new THREE.Vector4() }, uTo: { value: new THREE.Vector4() }, uBox: { value: new THREE.Vector4(...BOX) }, uK: { value: new THREE.Vector3(0, 1, 0) } },
    fragmentShader: `precision highp float; varying vec2 vU; uniform sampler2D uA,uB,uTm,uC,uTs,uD,uTd,uKd; uniform vec4 uFit,uBox,uTo; uniform vec3 uK;
    float h21(vec2 p){ p=fract(p*vec2(443.897,441.423)); p+=dot(p,p.yx+19.19); return fract((p.x+p.y)*p.x); }
    float ink(float i,float k){ return step(abs(texture2D(uKd,vec2((i-.5)/48.,.5)).r*255./120.-k),.4); }
    float wet(vec4 m,float k){ float i=floor(m.r*255.+.5); return i>.5?ink(i,k)*smoothstep(0.,.045,uK.x-(i-1.)-m.g*.98):0.; }
    void main(){ vec2 p=(vU-.5)*uFit.xy+.5+uFit.zw; p=clamp(p,.001,.999); vec3 c=texture2D(uA,p).rgb; vec2 q=(p-uBox.xy)/(uBox.zw-uBox.xy);
      if(q.x>0.&&q.y>0.&&q.x<1.&&q.y<1.){ c=mix(c,texture2D(uB,q).rgb,wet(texture2D(uTm,q),0.)); c=mix(c,texture2D(uC,q).rgb,wet(texture2D(uTs,q),1.)); c=mix(c,texture2D(uD,q).rgb,wet(texture2D(uTd,q),2.)); }
      vec2 v=(vU-.5)*vec2(1.,.86); c=pow(c,vec3(2.2))*uK.y*mix(1.,smoothstep(.86,.20,length(v)),.42);
      if(uTo.w>0.){ vec2 e=(vU-uTo.xy)*vec2(uTo.w,1.); float d=length(e),a=atan(e.y,e.x),r=uTo.z*(1.+.035*sin(a*3.+1.)+.02*sin(a*7.)); c*=(1.55*smoothstep(r,r*.52,d)*(.82+.18*smoothstep(.0,r*.42,d))+.10*exp(-d*d*3.)+.006)*vec3(1.,.87,.64); } c=mix(12.92*c,1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,c)); float n=h21(gl_FragCoord.xy+fract(uK.z*7.13)*517.)+h21(gl_FragCoord.xy*1.31+fract(uK.z*3.7)*311.)-1.; gl_FragColor=vec4(c+n*.020,1.); }` });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); quad = new THREE.Mesh(g, M); quad.frustumCulled = false; box = new THREE.Scene(); box.add(quad); eye = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
}
/* 要る絵。烏賊ともぐらの絵は、それがある時だけ読む */
const need = () => ['door_a', 'door_b', 'door_t', ...(S.kind.includes(1) ? ['door_c', 'door_s'] : []), ...(S.kind.includes(2) ? ['door_d', 'door_m'] : [])];
/* k 何個目まで描いたか(小数は、いま描いている星)  z 寄り  (x, y) 画面の真ん中に来る絵の点  lit 明るさ */
function paint(k, z, x, y, lit, t) {
  make(); const a = W / H, w = (a > 2 ? 1 : a / 2) / z, h = (a > 2 ? 2 / a : 1) / z, u = M.uniforms; x = clamp(x, w / 2, 1 - w / 2); y = clamp(y, h / 2, 1 - h / 2); u.uA.value = PLATE.T.door_a; u.uB.value = PLATE.T.door_b; u.uTm.value = PLATE.T.door_t; u.uC.value = PLATE.T.door_c || null; u.uTs.value = PLATE.T.door_s || null; u.uD.value = PLATE.T.door_d || null; u.uTd.value = PLATE.T.door_m || null; u.uKd.value = kindTex(); if (need().some(k => !PLATE.T[k])) { renderer.setRenderTarget(null); renderer.setClearColor(0, 1); renderer.clear(true, false, false); return; }
  { const q = S.torch, a = W / H; if (q) u.uTo.value.set((q[0] - x) / w + .5, .5 - (q[1] - y) / h, q[2], a); else u.uTo.value.w = 0; } u.uFit.value.set(w, -h, x - .5, y - .5); u.uK.value.set(k, lit, t); const auto = renderer.autoClear; renderer.autoClear = false; renderer.setRenderTarget(null); renderer.render(box, eye); renderer.autoClear = auto;
}
/* 星の真ん中。絵の左上から 0〜1 */
const spotOf = i => [lerp(.2954, .8564, (i % 12) / 11), lerp(.264, .597, Math.floor(i / 12) / 3)];

/* ---------- 音 ---------- */
/* 筆のひと引き。柔らかい毛が塗料を引く、こもった擦れ */
function stroke(late, T, v = 1) { if (!ac || !prefs.loud) return; const t = ac.currentTime + late, a = gain(0, bus.all), s = loop(bus.noise, filt('bandpass', 2300 + 500 * Math.random(), .8, filt('lowpass', 4200, .5, a))); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(.085 * v * volOf('vf'), t + T * .3); a.gain.linearRampToValueAtTime(0, t + T); s.stop(t + T + .05); s.onended = () => a.disconnect(); }
/* 止めたばかりの発動機が冷えて鳴る。小さな金属の音 */
function tink() { if (!ac || !prefs.loud) return; const t = ac.currentTime + .02, hz = 2600 + 2900 * Math.random(), v = (.010 + .016 * Math.random()) * volOf('vf'); for (const [k, q, d] of [[1, 1, .16], [2.76, .5, .09], [5.4, .22, .05]]) { const o = ac.createOscillator(), a = gain(0, bus.all); o.frequency.value = hz * k; o.connect(a); a.gain.setValueAtTime(v * q, t); a.gain.exponentialRampToValueAtTime(1e-5, t + d); o.start(t); o.stop(t + d + .02); o.onended = () => a.disconnect(); } }

Object.assign(CODA.SHOTS, {
  door: {
    get need() { return need(); }, get cap() { return S.first && OWN[S.id]?.cap || '그날 저녁, 격납고. 바퀴 덮개 안쪽'; }, get talk() { return talk(); }, T: () => S.at + (S.now - S.old) * S.each + 2.6,
    in() { S.n = S.w = 0; S.tink = .9; S.seen = (S.seen || 0) + 1; FOLEY.wind(.16, .8); },
    step(dt) { if (S.wh && S.w < 6 && CODA.S.t > S.wh + S.w * .17) { stroke(0, .13, .7 + .3 * Math.random()); S.w++; } const k = (CODA.S.t - S.at) / S.each, n = Math.floor(k * 5 + .15); if (k > -.1 && n >= S.n && S.n < (S.now - S.old) * 5) { stroke(.01, S.each * .17, .8 + .4 * Math.random()); S.n = n + 1; } if ((S.tink -= dt) <= 0) { S.tink = .5 + 2.4 * Math.random() ** 1.6; tink(); } },
    draw() { const t = CODA.S.t, n = S.now - S.old, k = S.wh ? S.old + n - 1 + .85 * clamp((t - S.at) / S.each, 0, 1) + .15 * clamp((t - S.wh) / 1.02, 0, 1) : S.old + clamp((t - S.at) / S.each, 0, n), a = spotOf(S.old), b = spotOf(Math.max(S.old, S.now - 1)), x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2, wide = Math.abs(a[0] - b[0]) + .30, near = S.wh ? smooth(clamp((t - .5) / 6.5, 0, 1)) : 0, z = lerp(clamp(.86 / wide, 1.16, 1.62), 2.6, near) * (1 + .018 * clamp(t / 12, 0, 1)); if (S.first && OWN[S.id]?.torch) { const i = clamp(k - .35, S.old, Math.max(S.old, S.now - 1)), a_ = spotOf(Math.floor(i)), b_ = spotOf(Math.min(Math.max(S.old, S.now - 1), Math.floor(i) + 1)), m = smooth(clamp((i % 1 - .62) / .38, 0, 1)), on = clamp((t - .35) / .09, 0, 1) * (t > .62 && t < .70 ? .25 : 1); S.torch = [lerp(a_[0], b_[0], m) + .012 * Math.sin(t * 1.7) + .005 * Math.sin(t * 5.3), lerp(a_[1], b_[1], m) + .016 * Math.sin(t * 1.3 + 1) + .006 * Math.sin(t * 6.1), .40 * on + .001]; } else S.torch = null; paint(k, z, x + lerp(.05, .03, near), y + lerp(.07, .035, near), smooth(clamp(t / .5, 0, 1)), t); },
    out() { S.torch = null; FOLEY.wind(0); }
  },
  black: { T: .5, draw() { renderer.setRenderTarget(null); renderer.setClearColor(0, 1); renderer.clear(true, false, false); } }
});
return { S, OWN, add, book, paint, spotOf, get total() { return Math.min(MAX, every(book()).length); }, line: (id, L = []) => ({ get shots() { return [...(S.now > S.old ? ['door'] : []), ...L]; } }) };
})();
