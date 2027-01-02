'use strict';
/* ==================================================================
   機動の見せ方。釦を押した瞬間から終わるまで、どの機動をどう飛んでいるかが一目で分かるように、カメラ、帯、名前、音をつける
   カメラ: 機動ごとに、形がいちばんよく見える所へ回り込む(SHOT)。多くは「相手と自分を1枚に収める向き」(both)が基本で、相手が正面に来るほど、いつもの後ろからの視点と同じ向きになる。だから狙う時には、継ぎ目なく照準の視点に戻っている
           スティックに触れた時、引き金を引いて狙っている時、狙われている時は、すぐ戻る(weight)
   帯:     両方の翼端を結んだ面。飛んだ通りにねじれるので、どこで返して、どこで引いたかが空に残る。短い線は1秒ごと。싸움 뒤の 내 기동(reel.js) も同じ物を使う(BAND)
   時間:   頂上や背面になる所で、ひと息だけ遅くする(一人で飛ぶ時だけ)
   設定の 기동 카메라 を切るか、端末が「動きを減らす」なら、カメラと時間はそのままで、帯と名前だけを出す
   ================================================================== */
/* 帯。t は時刻。uT0〜uT の間だけを描き、uOld が大きいほど古い所から消える。uNear より近い所は、目の前をふさがないように透かす */
const BAND = {
  vs: 'attribute vec3 aR;attribute vec3 aK;uniform float uW;varying vec3 vK;varying float vZ;void main(){vK=aK;vec4 mv=modelViewMatrix*vec4(position+aR*aK.x*uW,1.);vZ=-mv.z;gl_Position=projectionMatrix*mv;}',
  fs: 'uniform vec3 uA,uB;uniform float uT,uT0,uFilm,uGain,uFade,uE,uOld,uNear;varying vec3 vK;varying float vZ;void main(){float t=vK.y;if(t>uT||t<uT0)discard;float e=smoothstep(uE,uE+(1.-uE)*.5,abs(vK.x)),w=fwidth(t)*1.4+.012,s=abs(fract(t-uT0+.5)-.5),tick=(1.-smoothstep(w*.5,w,s))*step(.3,t-uT0)*step(.01,uFilm),age=uT-t,a=mix(uFilm*(.62+.38*vK.z),.96,max(e,tick*.85));a*=uFade*smoothstep(0.,.5,t-uT0)*exp(-age*uOld)*smoothstep(uNear*.35,uNear+.01,vZ);vec3 c=(gl_FrontFacing?uA:uB)*(1.+.9*vK.z)*uGain;c+=vec3(1.,.96,.86)*uGain*.8*exp(-age*2.4);gl_FragColor=vec4(c,a);}',
  material(A, B, t0 = 0) { return new THREE.ShaderMaterial({ vertexShader: BAND.vs, fragmentShader: BAND.fs, uniforms: { uW: { value: 5 }, uT: { value: 0 }, uT0: { value: t0 }, uFilm: { value: .4 }, uGain: { value: 1 }, uFade: { value: 1 }, uE: { value: .8 }, uOld: { value: 0 }, uNear: { value: 0 }, uA: { value: new THREE.Color(...A) }, uB: { value: new THREE.Color(...B) } }, transparent: true, depthWrite: false, side: THREE.DoubleSide }); },
  /* 色を塗った後で、奥行きだけを書く。仕上げ(post.js)は奥行きを見て雲を重ねるので、書かないと、帯より遠い雲まで帯の上にかぶさる */
  mesh(g, m) { const o = new THREE.Mesh(g, m), z = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: BAND.vs, fragmentShader: BAND.fs, uniforms: m.uniforms, transparent: true, colorWrite: false, depthWrite: true, side: THREE.DoubleSide })); o.frustumCulled = z.frustumCulled = false; o.renderOrder = 5; z.renderOrder = 5.5; o.add(z); scene.add(o); return o; },
  gain: () => ({ noon: 1.15, late: 1, dusk: .62, night: .34 }[prefs.hour] || 1),
  mine: [[.90, .97, 1], [1, .70, .24]], gold: [[1, .55, .07], [.92, .26, .04]], foe: [[1, .24, .16], [.85, .12, .10]], pal: [[.42, .72, 1], [.2, .45, .9]]
};
/* 空で通じる英語の名 */
const SKYNAME = { boom: ['BOOM', 'ZOOM'], hiyo: ['HIGH', 'YO-YO'], loyo: ['LOW', 'YO-YO'], barrel: ['BARREL', 'ROLL'], immel: ['IMMELMANN'], splits: ['SPLIT S'], scissors: ['SCISSORS'], spiral: ['SPIRAL', 'DIVE'], break: ['BREAK', 'TURN'], extend: ['EXTEND'], cross: ['CROSS', 'TURN'], split: ['SPLIT'], sand: ['SANDWICH'], brack: ['BRACKET'], drag: ['DRAG'] };

const FLAIR = (() => {
const S = { m: null, id: '', w: 0, on: false, yaw: 0, pit: 0, yv: 0, pv: 0, dy: 0, r: 1, fov: 55, q: 0, off: [0, 0, 0], put: null, x: null, side: 1, hand: 0, t: 0, y0: 0, hi: 0, lo: 0, vmin: 0, vmax: 0, gmax: 0, turn: 0, was: null, slow: null, beat: '', next: 0, show: null, bands: [], far: 0, air: { fog: 0, hole: 0 } };
const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), soft = (dt, k) => 1 - Math.exp(-dt * k), ramp = (x, a, b) => smooth(clamp((x - a) / (b - a), 0, 1));
const still = () => calm.matches || !prefs.cine;

/* ---------- 機動ごとの撮り方 ----------
   返す物 [機体から見たカメラの向き, 隔たり(全長の倍), 画角, 相手の方へ画面を振る割合, 機体を画面のどこに置くか x, y(±1 が端)]
   c: m 機動  n 機首  E 相手への向き  s aimAt  R 右(始めた時の向きから見て)  H 始めた時の向き  sd 相手のいる側(右なら 1)  t 始めてからの秒  u いまの段階に入ってからの秒 */
const v3 = (...L) => norm(L.reduce((a, [k, v]) => mad(a, v, k), [0, 0, 0]));
function both(E_, sd, a, b) { const E = Math.abs(E_[1]) > .87 ? dirOf(yawOf(E_), Math.sign(E_[1]) * 1.05) : E_;      // 真下や真上の相手は、60度までの向きとして扱う
  // 自分をはさんで相手の反対側から、a だけ外して見る。b は外す向き(0 横、PI/2 真上)
  const x = Math.abs(E[1]) > .97 && S.x ? S.x : S.x = norm(cross(E, UP)), y = cross(x, E); return v3([-Math.cos(a), E], [Math.sin(a) * sd * Math.cos(b), x], [Math.sin(a) * Math.sin(b), y]);
}
const from = (a, b, k) => swing(a, b, smooth(clamp(k, 0, 1)));
const SHOT = {
  /* 急降下。低い所から見上げて押し出し、上がるにつれて、眼下の相手を機体ごしに見下ろす。抜ける時は振り返る */
  boom: c => { const over = both(c.E, -c.sd, .52, .55);
    if (c.m.st === 0) { const k = ramp(c.t, .55, 2.1); return [from(v3([-.78, c.n], [-c.sd * .55, c.R], [-.36, UP]), over, k), lerp(1.65, 2.15, k), lerp(62, 54, k), .46 * k, lerp(.12 * c.sd, 0, k), lerp(-.10, -.12, k)]; }
    if (c.m.st === 4) return [both(c.E, -c.sd, .40, .60), lerp(1.9, 1.6, ramp(c.u, 0, 1.2)), 48, .44, 0, -.10];
    if (c.m.st === 2) return [both(c.E, c.sd, .46, -.12), 1.9, 56, .42, 0, -.05];
    const k = ramp(c.t, .7, 2); return [from(v3([.16, c.n], [-c.sd * .90, c.R], [.30, UP]), both(c.E, -c.sd, .30, .85), k), lerp(1.45, 1.7, k), lerp(58, 54, k), .40 * k, 0, 0]; },      // もう上にいて、押してすぐ突っ込む時は、機首が落ちるのを横から見せてから背中へ回る
  /* 하이 요요: 旋回の外、低い所から持ち上がるのを見て、頂上では高い所から、背中ごしに相手を見下ろす */
  hiyo: c => { const k = ramp(c.t, .9, 2.4) * (c.m.st ? 1 : .7); return [from(v3([-.74, c.n], [-c.sd * .62, c.R], [-.26, UP]), both(c.E, -c.sd, .50, .80), k), lerp(1.8, 2.2, k), lerp(60, 54, k), .42 * k, lerp(.10 * c.sd, 0, k), lerp(-.08, -.18, k)]; },
  /* 로우 요요: 相手のいる側の横から、機体が相手の旋回の内側へ沈むのを見て、引き上げる時は下から見上げる。後ろの高い所からだと、深く傾いた機体が線にしか見えない */
  loyo: c => c.m.st ? [both(c.E, -c.sd, .38, -.45), 1.8, 58, .42, 0, 0] : [both(c.E, c.sd, .85, .12), lerp(1.7, 2.1, ramp(c.t, 0, 2)), 58, .40, 0, -.12],
  /* 배럴 롤: 日の当たる側の斜め後ろに据え付けて、機体だけに大きな円を描かせる。回るにつれて背と腹がかわるがわる見え、追い越していく相手が横を抜けて前へ出る。真後ろからだと、どう回っても翼が1本の線にしか見えない */
  barrel: c => { const A = c.m.ax ? norm(c.m.ax) : c.H; return [v3([-.75, A], [.32, UP], [.58 * S.side, c.R]), 2.1, 60, 0, 0, 0, c.m.st === 1 ? 1 : .35]; },
  /* 임멜만: 横に据えて、半分の宙返りを横顔で見せる。頂上では、描いてきた形を見下ろす */
  immel: c => { const k = clamp(1 - (dot(c.n, c.H) + 1) / 2, 0, 1); return [from(v3([.92 * S.side, c.R], [-.34, c.H], [-.20, UP]), v3([.86 * S.side, c.R], [.30, c.H], [.34, UP]), k), lerp(2.0, 2.4, k), 52, 0, 0, lerp(-.10, .10, k)]; },
  /* 스플릿 S: 裏返るのを少し上から見て、そのまま一緒に落ちる。地面が画面いっぱいに広がる */
  splits: c => { const k = clamp(1 - (dot(c.n, c.H) + 1) / 2, 0, 1); return [from(v3([.80 * S.side, c.R], [-.42, c.H], [.42, UP]), v3([.88 * S.side, c.R], [.20, c.H], [-.10, UP]), k), lerp(1.8, 2.3, k), 54, 0, 0, lerp(.06, -.08, k)]; },
  /* 시저스: 少し先の高い所から振り返る。右へ左へ返す自分の後ろで、相手が行き過ぎそうになりながら交わる。相手が前へ出たら、背中ごしに回り込む */
  scissors: c => { const h = S.head = S.head ? norm(mix(S.head, horiz(c.n), soft(c.dt, .8))) : c.H, k = ramp(dot(c.E, h), -.2, .5); return [from(v3([.86, h], [.34, UP], [c.sd * .22, cross(h, UP)]), both(c.E, -c.sd, .46, .70), k), 1.9, 58, lerp(c.s.r < 1200 ? .34 : .15, .36, k), 0, lerp(-.16, -.10, k)]; },
  /* 스파이럴: 外側の同じ高さから、機首を真下近くへ向けて回るのを横顔で。上から追ってくる相手も入る。引き起こしは低い所から */
  spiral: c => { const o = cross(UP, horiz(c.n)); return c.m.st ? [v3([-.76, c.n], [c.m.side * .5, o], [-.30, UP]), 1.8, 58, 0, 0, -.06] : [from(v3([c.m.side * .60, o], [.40, UP], [-.55, horiz(c.n)]), v3([c.m.side * .82, o], [.10, UP], [.30, horiz(c.n)]), ramp(c.t, .3, 2)), lerp(1.7, 2.0, ramp(c.t, 0, 2)), 56, .24, 0, -.06]; },
  /* 브레이크: 前から振り返って、追ってくる相手ごと撮る。相手が前へ出てくるにつれて、カメラも自分の後ろへ回り込む */
  break: c => [both(c.E, -c.m.side, lerp(.80, .50, ramp(c.t, .3, 2.2)), lerp(-.10, .42, ramp(c.t, .2, 2))), lerp(1.25, 1.75, ramp(c.t, .3, 1.8)), lerp(64, 56, ramp(c.t, 0, 1.2)), .42, 0, -.12],
  /* 이탈: 斜め前から。後ろで小さくなっていく相手と、伸びる炎を1枚に */
  extend: c => [from(both(c.E, S.side, .72, .22), both(c.E, S.side, .50, .16), ramp(c.t, 0, 3)), lerp(1.7, 2.1, ramp(c.t, 0, 3)), 54, .40, 0, -.02],
  pair: c => [both(c.E, S.side, .48, .55), 2.7, 60, .42, 0, .04]
};
/* どれだけ機動のカメラに任せるか(0〜1)。狙う段階では、相手が正面に来るほど、いつもの視点へ返す */
const WEIGHT = {
  boom: c => c.m.st === 3 ? 0 : c.m.st === 1 ? Math.max(ramp(c.s.off, .40, .95), c.s.r > 450 ? 1 - ramp(c.t, 1.5, 2.3) : 0) : c.m.st === 2 ? 1 - ramp(c.u, 2.5, 3.3) : 1, hiyo: c => c.m.st > 1 ? 0 : c.m.st ? ramp(c.s.off, .32, .75) : 1, loyo: c => c.m.st ? ramp(c.s.off, .30, .70) : 1,
  barrel: c => c.m.st > 1 ? 1 - ramp(c.u, 0, .7) : 1, immel: c => c.m.st ? 1 - ramp(c.u, .5, 1.3) : 1, splits: c => c.m.st && dot(c.n, c.H) < 0 ? 1 - ramp(c.n[1], -.22, .02) : 1,
  scissors: c => c.m.ahead ? 1 : ramp(c.s.off, .5, 1), spiral: c => c.m.st ? 1 - ramp(c.n[1], -.45, -.12) : 1, break: c => c.m.ahead ? 1 : ramp(c.s.off, .5, 1.05), extend: c => 1 - ramp(c.t, 3.4, 4.6), pair: c => ramp(c.s.off, .45, .95)
};
/* 守りの機動。狙われたから使うので、狙われている間も撮り続ける */
const GUARD = { break: 1, barrel: 1, scissors: 1, spiral: 1, extend: 1 };

/* ---------- 始まり、段階の変わり目、終わり ---------- */
const other = m => m.on && m.on.pos ? m.on : fight.foe;
function begin(m) {
  const w = fight, me = w.me, t = other(m), R0 = cross(m.h0 || horiz(me.f), UP); Object.assign(S, { id: m.id, t: 0, u: 0, st: 0, head: null, y0: me.pos[1], hi: me.pos[1], lo: me.pos[1], V0: me.V, vmin: me.V, vmax: me.V, gmax: 0, turn: 0, was: me.f, a: frameOf(me, t), beat: '', next: 0 });
  S.side = dot(R0, [SUN.x, 0, SUN.z]) >= 0 ? 1 : -1; const pair = !!m.pair, name = MOVE[m.id]?.name || ''; S.kind = pair ? 'pair' : m.id;      // S.side: 日の当たる側から撮る
  S.show = { id: m.id, name, sky: LANG === 'en' ? '' : (SKYNAME[m.id] || []).join(m.id === 'boom' ? ' & ' : ' '), n: pair ? 0 : LANE[m.id] || MOVE[m.id].steps.length, t: 0, say: '', sayAt: 0, out: null, gone: 0 };
  const plain = !w.play || w.play.flair; if (plain) layBand(); if (plain && !cam.pit) { view.push = still() ? 0 : 1; view.shake = Math.max(view.shake, still() ? 0 : .5); } snd('boom3', { v: .42, rate: .56, cut: 520 }); snd('rip', { v: .24, rate: .82, wait: .05 }); buzz([16, 40, 26]);
}
const buzz = q => { if (prefs.buzz) try { navigator.vibrate?.(q); } catch {} };
const LANE = { boom: 3 };                     // 段階の数。急降下の 3(追い直し) と 4(頂上で返す) は、並びの外
const laneOf = (id, st) => id === 'boom' ? st === 4 ? 0 : st === 3 ? 0 : st : st;
/* 頂上や背面。ひと息だけ遅くして、音を消す。1つの機動で1度だけ */
function beat(k, deep, span) { if (S.beat) return; S.beat = k; if (fight.net || still() || fight.play && !fight.play.flair || KC.on || S.w < .5) return; S.slow = { t: 0, deep, span }; stinger('slow', .34); }
function watch(me, m, c) {
  if (m.id === 'boom') { if (m.st === 4) beat('top', .42, 1.05); else if (m.st === 1 && S.st !== 1 && S.w > .7) beat('top', .5, .7); }
  else if (m.id === 'hiyo') { if (m.st === 1 && c.u > .15) beat('top', .5, .8); } else if (m.id === 'barrel') { if (m.st === 1 && me.u[1] < -.35) beat('back', .5, .8); }
  else if (m.id === 'immel') { if (me.u[1] < -.72 && me.f[1] < .55) beat('top', .5, .8); } else if (m.id === 'splits') { if (me.u[1] < -.80) beat('back', .5, .75); }
  if (m.st !== S.st) { S.st = m.st; S.u = 0; if (m.st === 1 && (m.id === 'boom' || m.id === 'splits')) { snd('dive', { v: .5, rate: 1.05 }); view.shake = Math.max(view.shake, still() ? 0 : .35); } else if (m.id === 'boom' && m.st === 2 || m.id === 'spiral' && m.st === 1) { snd('boom3', { v: .5, rate: .6, cut: 700 }); buzz([20, 30, 30]); view.shake = Math.max(view.shake, still() ? 0 : .6); } }
}
/* 照準の輪を隠すか。横や前から撮っている間は、輪が空の変な所に浮いて見える */
const aside = () => S.w > .35;
/* 終わった時に、何が得られたかを1つだけ言う。大きな出来事から順に。自分で止めた時と失速した時は言わない */
const nose_ = a => (a.tail - a.off) / PI;     // +1 自分が後ろ  −1 相手が後ろ
function gained(m, me) {
  const how = m.ev?.end, a = S.a, t = other(m); if (!how || how === 'hand' || how === 'stall' || how === 'next' || !me.alive || !t.alive) return null; const b = frameOf(me, t), g = nose_(b) - nose_(a), up = me.pos[1] - t.pos[1], fast = me.V - S.vmin;
  if (g > .45 && nose_(a) < -.2) return $t('reel_3'); if (g > .30 && nose_(b) > .35) return $t('reel_4'); if (m.id === 'boom' && up > 150) return $t('flair_2', U.alt(up)); if (m.id === 'immel') return $t('reel_5b', U.alt(S.hi - S.y0)); if ((m.id === 'extend' || m.id === 'splits') && me.V - S.V0 > 18) return $t('reel_6', U.spd(me.V - S.V0, 0)); if (g > .22) return $t('flair_1'); return null;
}
function finish(m, me) {
  const q = S.show; S.m = null; if (!q || q.id !== m.id) return; q.out = gained(m, me) || ''; q.gone = 0; if (q.out) { stinger('back', .30); buzz(18); } for (const b of S.bands) if (b.live) { b.live = false; b.end = fight.t; }
}

/* ---------- 帯 ---------- */
const SPAN = 460;                             // 1本に置ける点の数。0.035秒ごとで16秒ぶん
const pool = [];                              // 使い終わった帯。形も絵も捨てずに回すので、釦を押した瞬間に引っかからない
function make() {
  const g = new THREE.BufferGeometry(), I = new Uint16Array((SPAN - 1) * 6); for (let i = 0; i < SPAN - 1; i++) I.set([i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2], i * 6); for (const k of ['position', 'aR', 'aK']) { const a = new THREE.BufferAttribute(new Float32Array(SPAN * 6), 3); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); }
  g.setIndex(new THREE.BufferAttribute(I, 1)); g.setDrawRange(0, 0); return BAND.mesh(g, BAND.material(...BAND.mine));
}
/* 戦いの始めに1本作って、何も描かずに1度通しておく。絵の準備(シェーダー)が、最初の機動の時に走らないように */
function warm() { for (const id in MOVE_LINE) signOf(id); if (!pool.length && !S.bands.length) { const o = make(); o.visible = true; pool.push(o); } }
function layBand() {
  if (FIFTY) return;                          // 物語の任務では、ガラス板のように見えて絵を壊す。翼端の細い水蒸気(game.js の wakes)だけで足りる
  for (const b of S.bands) if (b.live) { b.live = false; b.end = fight.t; } while (S.bands.length > 2) drop(S.bands.shift());
  const o = pool.pop() || make(); o.geometry.setDrawRange(0, 0); o.material.uniforms.uT0.value = fight.t; o.visible = true; S.bands.push({ o, n: 0, at: -9, live: true, end: 0, w: fight.me.p.b / 2, of: fight.me });
}
const drop = b => { b.o.geometry.setDrawRange(0, 0); b.o.visible = false; pool.push(b.o); };
function put(b, i, pos, x, t, g) { const G = b.o.geometry, P = G.attributes.position.array, R = G.attributes.aR.array, K = G.attributes.aK.array; for (const s of [0, 1]) { const j = (i * 2 + s) * 3; P[j] = pos[0]; P[j + 1] = pos[1]; P[j + 2] = pos[2]; R[j] = x[0]; R[j + 1] = x[1]; R[j + 2] = x[2]; K[j] = s ? 1 : -1; K[j + 1] = t; K[j + 2] = g; } }
function bandStep(dt) {
  const w = fight, T = w.t; for (let i = S.bands.length - 1; i >= 0; i--) {
    const b = S.bands[i], u = b.o.material.uniforms; if (b.live && b.of === w.me && w.me.alive) {
      const v = vis(w.me), tail = mad(v.pos, v.n, -w.me.p.len * .30), g = clamp((w.me.n - 2) / 5, 0, 1); if (T - b.at >= .035 && b.n < SPAN - 1) { b.at = T; b.n++; } if (b.n) { put(b, b.n - 1, tail, v.r, T, g); const G = b.o.geometry; for (const k of ['position', 'aR', 'aK']) G.attributes[k].needsUpdate = true; G.setDrawRange(0, Math.max(0, b.n - 1) * 6); } b.T = T;
    } else if (b.live) { b.live = false; b.end = T; }
    const age = b.live ? 0 : T - b.end, fade = 1 - ramp(age, .6, 3.4); if (fade <= .01 || T < b.end - 1) { drop(b); S.bands.splice(i, 1); continue; }
    u.uT.value = b.T || T; u.uW.value = b.w; u.uFilm.value = few ? .16 : .34; u.uE.value = .90; u.uGain.value = BAND.gain(); u.uFade.value = fade * (cam.pit ? 0 : 1); u.uOld.value = .045; u.uNear.value = lerp(60, 13, S.w);
  }
}
const few = typeof SLIM !== 'undefined' && matchMedia('(pointer: coarse)').matches && (navigator.hardwareConcurrency || 8) < 6;

/* ---------- 1コマ ---------- */
/* 機体を動かした後、カメラを決める前に呼ぶ。dt 実際の時間  t ゲームの中の時間 */
function step(dt, t) {
  const w = fight, me = w.me, m = me.alive && !w.over ? me.move : null; if (w !== S.of) { reset(); warm(); S.of = w; S.me = me; } if (me !== S.me) { S.me = me; S.m = null; cut(); S.show = null; }
  if (m !== S.m) { const old = S.m; if (old) finish(old, me); if (m) { begin(m); S.m = m; } }
  const q = S.show; if (q) { q.t += dt; if (!m) q.gone += dt; if (q.gone > (q.out ? 1.9 : .35) || w.over || !me.alive) S.show = null; }
  if (m) { S.t += t; S.u += t; S.hi = Math.max(S.hi, me.pos[1]); S.lo = Math.min(S.lo, me.pos[1]); S.vmin = Math.min(S.vmin, me.V); S.vmax = Math.max(S.vmax, me.V); S.gmax = Math.max(S.gmax, me.n); if (S.was) S.turn += between(S.was, me.f); S.was = me.f; }
  if (cam.pit) cut(); bandStep(t);
}
/* ほかのカメラが受け持った時。戻った時に、前の撮り方から始めない */
const cut = () => { S.w = S.dy = 0; S.on = S.turned = false; S.put = null; if (S.air.hole) { S.air.hole = S.air.fog = 0; post.hole.w = 0; } };
/* 時間の速さ。advance() の遅さに掛ける */
function pace(dt) { const L = S.slow; if (!L) return 1; if (!S.m || fight.net || fight.over || S.hand > 0) L.t = Math.max(L.t, L.span - .3); L.t += dt; if (L.t >= L.span) { S.slow = null; return 1; } return lerp(1, L.deep, ramp(L.t, 0, .14) * (1 - ramp(L.t, L.span - .34, L.span))); }
function reset() { for (const b of S.bands) drop(b); S.bands = []; cut(); Object.assign(S, { of: null, m: null, show: null, slow: null, hand: 0 }); }

/* ---------- カメラ ---------- */
function look(dt) {                           // いまの段階の撮り方と、任せる割合
  const w = fight, me = w.me, m = S.m, v = vis(me), t = other(m), E = norm(sub(vis(t).pos || t.pos, v.pos)), c = { m, me, n: v.n, E, s: aimAt(me, t, 0), H: m.h0 || S.head || horiz(v.n), t: S.t, u: S.u, dt }; c.R = cross(c.H, UP); c.sd = S.sd = S.t < .1 || !S.sd ? sideOf(me, t) : S.sd;
  if (!still()) watch(me, m, c); else if (m.st !== S.st) { S.st = m.st; S.u = 0; } const shot = (SHOT[S.kind] || SHOT.pair)(c), z = ramp(c.t, 1.4, 6.5); shot[0] = spin(shot[0], UP, .11 * z * Math.sin(c.t * .55 + S.side)); shot[1] *= 1 - .13 * z; return { c, shot, k: (WEIGHT[S.kind] || WEIGHT.pair)(c) };      // 長く続く時は、ゆっくり回り込みながら寄る
}
/* 向きは、方位と仰角で持つ。真上や真下を通らずに機体の周りを回り込むので、地平が傾いたり、ひっくり返ったりしない */
const yawOf = v => Math.atan2(v[0], v[2]), pitOf = v => Math.asin(clamp(v[1], -1, 1)), dirOf = (y, p) => [Math.sin(y) * Math.cos(p), Math.sin(p), Math.cos(y) * Math.cos(p)], near = (a, b) => a - 2 * PI * Math.round((a - b) / (2 * PI));      // near: a と同じ向きで、b にいちばん近い角
/* ばね。目標へ、行き過ぎずに寄る。T 寄る速さ(秒)  top いちばん速い時(毎秒)  [値, 速さ] を返す */
function damp(x, v, to, T, top, dt) { if (dt <= 0) return [x, v]; const o = 2 / T, k = o * dt, e = 1 / (1 + k + .48 * k * k + .235 * k * k * k), d = clamp(x - to, -top * T, top * T), g = x - d, q = (v + o * d) * dt; let y = g + (d + q) * e; const w = (v - o * q) * e; if ((to - x > 0) === (y > to)) return [to, 0]; return [y, w]; }
/* 点 q が、視線 f のどこに見えるか。地平に水平な枠で測った傾き(正接)。右と上が正 */
const spotIn = (q, f) => { const r = norm(cross(f, UP)), u = cross(r, f), z = Math.max(.05, dot(q, f)); return [dot(q, r) / z, dot(q, u) / z]; };
const aimFor = (q, x, y) => { const r = norm(cross(q, UP)), u = cross(r, q); return norm(mad(mad(q, r, -x), u, -y)); };
/* カメラの傾きと向き。A カメラから機体への向き  z 機体を画面のどこに置くか(正接。右と上が正)  f1 u1 いつもの視点  e 任せる割合
   いつもの視点の傾きのままの向きから、地平を水平にした向きへ、e だけ移る。どちらも、機体が画面の同じ所(z)に来るようにしてから混ぜるので、途中でどう傾いても、どれだけ速く回り込んでも、機体は決めた所から動かない。e が 0 なら、いつもの視点とぴったり同じ
   真下や真上を見ている時は水平が定まらず、1コマで絵がくるりと回ることがあるので、1コマに傾く角(top)には上限を置く */
const [qa, qb, qc, qo] = Array.from({ length: 4 }, () => new THREE.Quaternion()), qm = new THREE.Matrix4(), [vx, vy, vz, vk] = Array.from({ length: 4 }, () => new THREE.Vector3());
const quat = (f, u, q) => { const r = norm(cross(f, u)), v = cross(r, f); return q.setFromRotationMatrix(qm.makeBasis(vx.set(...r), vy.set(...v), vz.set(-f[0], -f[1], -f[2]))); };
const pin = (q, A) => q.premultiply(qb.setFromUnitVectors(vy.copy(vk).applyQuaternion(q).normalize(), vx.set(...A)));      // いまの傾きを保ったまま、画面の z の所に機体が来るように向け直す
function pose_(A, z, f1, u1, e, top) {
  vk.set(z[0], z[1], -1).normalize(); quat(f1, u1, qa); if (!S.turned) { S.turned = true; qo.copy(qa); } pin(qa, A); const F = aimFor(A, z[0], z[1]); pin(quat(F, flat(UP, F), qc), A); qa.slerp(qc, e);
  pin(qo, A); const a = qo.angleTo(qa); if (top > 0 && a > top) qo.slerp(qa, top / a); else qo.copy(qa); const E = qm.makeRotationFromQuaternion(qo).elements; return { f: [-E[8], -E[9], -E[10]], u: [E[4], E[5], E[6]] };
}
/* moveCamera() の最後に呼ぶ。p と view.f view.u view.fov がいつもの視点。任せる分だけ移した物を返す。任せていなければ null
   機体の周りの位置(方位、仰角、隔たり)と、機体を画面のどこに置くかの2つを、いつもの視点から移していく。だから、回り込む間も機体は画面から出ない */
function cam_(p, dt, snap) {
  const w = fight, me = w.me, v = vis(me); if (snap || !v.pos) cut(); const kk = keys(), A = w.rush?.atk; S.hand = Math.hypot(kk.x || 0, kk.y || 0) > .14 ? .55 : Math.max(0, S.hand - dt);
  let L = null, want = 0, quick = 0; if (S.m && !snap) { L = look(dt); want = L.k; if (still() || cam.pit || KC.on || w.over || view.look > .02 || S.t < .02 || shadowOn()) want = 0; if (S.hand > 0 || kk.fire && L.c.s.off < 1) { want = 0; quick = 2; } else if (A && A.st !== 'come' && !GUARD[S.id] || inbound(w, me) && S.id !== 'break') { want = 0; quick = 1; } }      // quick 2 自分で操り始めた時は、すぐ戻す  1 狙われた時は、少しだけ早く
  const turn = Math.abs(S.dy) / PI; S.w += clamp(want - S.w, -dt / (quick > 1 ? .20 + .16 * turn : quick ? .30 + .40 * turn : .46 + .66 * turn), dt / (.42 + .42 * turn)); if (S.w <= .001) { cut(); return null; }
  const at = v.pos, O = sub(p, at), D = len(O), d1 = mul(O, 1 / D), y1 = yawOf(d1), p1 = pitOf(d1), Ln = me.p.len, tall = H > W;
  if (L) {
    const [d, r, fov, q, px = 0, py = 0, hold = 0] = L.shot; if (!S.on) Object.assign(S, { on: true, yaw: y1, pit: p1, yv: 0, pv: 0, r: D, fov: view.fov, q: 0, off: [0, 0, 0], born: 0, put: null }); S.born += dt; const T = lerp(.42, .24, ramp(S.born, .2, 1.2));
    [S.yaw, S.yv] = damp(S.yaw, S.yv, near(yawOf(d), S.yaw), T, 3.4, dt); [S.pit, S.pv] = damp(S.pit, S.pv, clamp(pitOf(d), -.95, 1.16), T, 2.2, dt); S.r += (r * Ln * (tall ? 1.42 : 1) + 1.5 - S.r) * soft(dt, 3.2); S.fov += (fov - S.fov) * soft(dt, 3); S.q += (q - S.q) * soft(dt, 3); S.t0 = other(S.m); rail(hold, me, v, dt);
    /* 画面での置き方。機体を真ん中に置いた向きから、相手の方へ振る。機体の端が切れるほど(上は名前にかかるほど)は振らない */
    const C = sub(at, S.off), P = mad(C, dirOf(S.yaw, S.pit), S.r), hv = wideFov(S.fov) * DEG / 2, hh = Math.atan(Math.tan(hv) * W / H), a0 = norm(sub(C, P)); let f = a0; if (S.q > .01) { const b0 = norm(sub(vis(S.t0).pos || S.t0.pos, P)), ang = between(a0, b0); f = swing(a0, b0, Math.min(S.q, Math.min(hh, hv * 1.5) * .60 / Math.max(.01, ang))); }
    f = dirOf(yawOf(f), clamp(pitOf(f), -1.22, 1.0)); const g = spotIn(a0, f), a = Math.tan(hv), to = [clamp(g[0] + px * a * W / H, -a * W / H * .72, a * W / H * .72), clamp(g[1] + py * a, -a * (tall ? .56 : .46), a * (tall ? .50 : .34))]; S.put = S.put ? mix(S.put, to, soft(dt, 4.5)) : to;
  }
  if (!S.on || !S.put) { cut(); return null; }
  /* 回り込む角。途中では前のコマの続きとして数えるが、任せきっている間と、戻りきる間際は、何周めかを数えない。数えたままだと、機動を続けて使った後に、機体のまわりを1周も2周も余計に回る */
  const e = smooth(S.w), dy = S.dy = near(S.yaw - y1, S.w > .995 || S.w < .02 ? 0 : S.dy), C = mad(at, S.off, -e), P = mad(C, dirOf(y1 + dy * e, lerp(p1, S.pit, e)), lerp(D, S.r, e)), floor = Math.max(groundAt(P[0], P[2]), 0) + 4; if (P[1] < floor) P[1] = floor;
  /* いつもの視点の画面で機体が見える所(z0)から、決めた所(S.put)へ */
  const f1 = view.f, u1 = view.u, z1 = Math.max(.05, -dot(d1, f1)), z0 = [-dot(d1, cross(f1, u1)) / z1, -dot(d1, u1) / z1]; return { p: P, ...pose_(norm(sub(C, P)), mix(z0, S.put, e), f1, u1, e, (quick > 1 ? 14 : quick ? 9 : 7) * dt), fov: lerp(view.fov, wideFov(S.fov), e) };
}
/* 배럴 롤 のように、らせんの芯の上に据え付けて、機体だけを動かして見せる時の、芯からのずれ */
function rail(on, me, v, dt) { S.off = on ? mix(S.off, mul(v.u, -on * Math.min(clamp(me.n, 0, 6) * G0 / 1.87, S.r * .25)), soft(dt, 6)) : mul(S.off, 1 - soft(dt, 4)); }      // 揚力の向きの先に、らせんの芯がある

/* 見せたい点(at の並び)が雲の中や向こうにある間だけ、そこまでの雲をよける(post.hole)。Q { fog, hole } は撮る側の覚え書き  k 任せる割合  snap カットの変わり目。狭く開けると窓をくり抜いたように見えるので、画面いっぱいに開ける  puff 雲の殻からこの距離(m)までを、雲の中とみなす */
function clear(Q, at, dt, k = 1, snap = false, puff = 20) {
  let hid = false; const m = clamp(Math.ceil(len(sub(at[0], view.pos)) / 80), 4, 24); for (const p of at) for (let i = 1; i <= m && !hid; i++) { const q = mix(view.pos, p, i / m); hid = clouds.gap(q) < puff || WX.thick(q) > .12; } Q.fog = hid ? .7 : Math.max(0, Q.fog - dt); const to = Q.fog > 0 ? 1 : 0; Q.hole = snap ? to : Q.hole + clamp(to - Q.hole, -dt * 1.4, dt * 4.5);
  const w = smooth(Q.hole) * k; if (w < .01) { post.hole.w = 0; return; } const d = Math.max(30, len(sub(at[0], view.pos))), C = mad(view.pos, view.fwd, d); post.hole.set(C[0], C[1], C[2], Math.max(24, d * .54) * w);
}

/* ---------- 形の印 ----------
   名前の左に、飛び方の線(moves.js の MOVE_LINE)を出す。飛んだ分だけ金色になる */
const signs = {}, signOf = id => signs[id] ||= (() => { if (!MOVE_LINE[id]) return []; const e = document.createElementNS('http://www.w3.org/2000/svg', 'path'); e.setAttribute('d', MOVE_LINE[id]); const L = e.getTotalLength(), n = 44; return Array.from({ length: n + 1 }, (_, i) => { const q = e.getPointAtLength(L * i / n); return [q.x / 100, q.y / 100]; }); })();
/* いま形のどこまで飛んだか(0〜1) */
function along(m, me) {
  const u = S.u, k = (a, b, T) => a + (b - a) * Math.min(1, u / T), th = between(me.f, m.h0) / PI, st = m.st; switch (m.id) {
    case 'boom': return st === 0 ? k(0, .38, 6) : st === 4 ? k(.38, .48, 2) : st === 1 ? k(.48, .76, 6) : st === 2 ? k(.76, 1, 3.5) : 0; case 'hiyo': return st === 0 ? k(0, .42, 2.4) : st === 1 ? k(.42, .74, 4) : k(.74, 1, 3); case 'loyo': return st === 0 ? k(0, .46, 2.4) : k(.46, 1, 4.5);
    case 'barrel': return st === 0 ? k(0, .20, 1.2) : st === 1 ? .20 + .58 * Math.min(1, (m.a || 0) / (2 * PI)) : k(.78, 1, 1.6); case 'immel': return st === 0 ? .10 + .76 * th : k(.86, 1, 1.6); case 'splits': return st === 0 ? k(0, .16, 1) : .16 + .80 * th; case 'break': return Math.min(1, .12 + .9 * th);
    case 'spiral': return st === 0 ? k(0, .84, 9) : k(.84, 1, 3); default: return Math.min(1, S.t / 9); }
}
function sign(id, x, y, w, p, a) {            // x, y 左上  w 幅
  const L = signOf(id), n = L.length - 1; if (n < 1) return; const at = i => [x + L[i][0] * w, y + L[i][1] * w], line = (j, c, lw) => { g.beginPath(); for (let i = 0; i <= j; i++) g[i ? 'lineTo' : 'moveTo'](...at(i)); g.strokeStyle = c; g.lineWidth = lw; g.lineJoin = g.lineCap = 'round'; g.stroke(); };
  g.save(); g.globalAlpha *= a; g.shadowColor = 'rgba(4,14,36,.75)'; g.shadowBlur = 5; line(n, 'rgba(244,251,255,.42)', 2); const j = Math.round(clamp(p, 0, 1) * n); if (j > 0) line(j, GOLD, 2.6); g.shadowBlur = 0; const q = at(j); g.beginPath(); g.arc(q[0], q[1], 3.4, 0, 7); g.fillStyle = '#fff'; g.fill(); g.restore();
}

/* ---------- 名前 ----------
   始めは大きく、1秒あまりで小さくなって、段階の名と並ぶ。終わった時は、得た物を金色で出す。描いた枠 [左, 上, 右, 下] を返す */
const busy = () => !!S.show, loud = () => busy() && (S.kind !== 'pair' || S.show.t < 1.8);      // loud: 狭い画面で、無線より先に見せるか。編隊の機動は、始めだけ名を見せて、後は僚機の声に譲る
function draw(x, y) {
  const q = S.show; if (!q) return null; const low = H < 480, slim = W < 520, m = S.m, t = q.t, out = q.out, a = (out ? smooth(clamp(q.gone / .12, 0, 1)) * (1 - ramp(q.gone, 1.55, 1.9)) : m ? 1 : 1 - ramp(q.gone, .1, .35)) * smooth(clamp(t / .10, 0, 1)), k = calm.matches ? 1 : ramp(t, 1.15, 1.55), Z = low ? 31 : slim ? 30 : 38, z = lerp(Z, low ? 17 : 19, out ? 1 : k), step_ = m ? moveNow(fight.me) : '', s = out || (step_.startsWith(q.name + ': ') ? step_.slice(q.name.length + 2) : step_);
  if (q.say !== s && !out) { q.say = s; q.sayAt = t; } g.save(); g.globalAlpha = a; g.textBaseline = 'alphabetic'; g.textAlign = 'center'; const base = y + (low ? 23 : 26), rise = calm.matches ? 0 : (1 - smooth(clamp(t / .26, 0, 1))) * z * .9;
  g.font = `800 ${z}px ${KR}`; const nw = g.measureText(q.name).width; let wide = nw; g.save(); g.beginPath(); g.rect(x - nw, base - z * 1.1, nw * 2, z * 1.42); g.clip(); g.shadowColor = 'rgba(4,14,36,.85)'; g.shadowBlur = 11; g.fillStyle = INK; for (let i = 0; i < 2; i++) g.fillText(q.name, x, base + rise); g.restore();      // 明るい雲の前でも読めるよう、影を2度敷く
  if (q.sky && k < 1 && !out) { g.globalAlpha = a * (1 - k) * smooth(clamp((t - .12) / .2, 0, 1)); g.font = `400 ${low ? 11 : 12.5}px "Six Lat","Six Title"`; g.shadowColor = 'rgba(4,14,36,.75)'; g.shadowBlur = 6; g.fillStyle = GOLD; if ('letterSpacing' in g) g.letterSpacing = '2.4px'; g.fillText(q.sky, x + 1.2, base - z * 1.02); if ('letterSpacing' in g) g.letterSpacing = '0px'; g.shadowBlur = 0; g.globalAlpha = a; }
  if (m && !m.pair) q.p = Math.max(q.p || 0, along(m, fight.me)); if (MOVE_LINE[q.id] && !out) { const iw = Math.max(36, z * 1.62); sign(q.id, x - nw / 2 - iw - z * .52, base - z * .92, iw, q.p || 0, smooth(clamp((t - .08) / .2, 0, 1))); wide += iw * 2 + z; }
  /* 段階の目盛り。済んだ物は白、いまの物は金、これからの物は薄く */
  const n = q.n, ln = laneOf(q.id, m ? m.st : 9), by = base + z * .30, bw = clamp((Math.max(nw, 84) - (n - 1) * 4) / Math.max(1, n), 14, 46), x0 = x - (bw * n + 4 * (n - 1)) / 2; if (n && !out) for (let i = 0; i < n; i++) { const X = x0 + i * (bw + 4), on = i < ln ? 1 : i === ln ? Math.min(1, .12 + S.u / 2.4) : 0; g.fillStyle = 'rgba(244,251,255,.30)'; g.fillRect(X, by, bw * smooth(clamp((t - .16 - i * .06) / .18, 0, 1)), 2.5); if (on) { g.fillStyle = i === ln ? GOLD : INK; g.fillRect(X, by, bw * on, 2.5); } }
  let bottom = by + 4; if (s) { const sz = out ? low ? 16 : 18 : low ? 14 : 15.5, al = out ? 1 : smooth(clamp((t - q.sayAt - .05) / .16, 0, 1)); g.globalAlpha = a * al; g.font = `${out ? 700 : 600} ${sz}px ${KR}`; let w1 = g.measureText(s).width, zz = sz; if (w1 > W - 24) { zz = sz * (W - 24) / w1; g.font = `${out ? 700 : 600} ${zz}px ${KR}`; w1 = W - 24; } g.shadowColor = 'rgba(4,14,36,.85)'; g.shadowBlur = 8; g.fillStyle = out ? GOLD : INK; for (let i = 0; i < 2; i++) g.fillText(tidy(s), x, by + zz * 1.36 + (out ? -4 : 0)); wide = Math.max(wide, w1); bottom = by + zz * 1.75; }
  g.restore(); return [x - wide / 2 - 10, base - z - (q.sky && k < 1 ? 12 : 0), x + wide / 2 + 10, bottom];
}
return { S, step, pace, cam: cam_, cut, clear, draw, busy, loud, get aside() { return aside(); }, reset, SHOT, WEIGHT };
})();
