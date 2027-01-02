'use strict';
/* ==================================================================
   2편(1970年代)の任務10の정유공장。바닷가 들판에 선 기름 탱크 여섯、증류탑、굴뚝、남는 가스를 태우는 불
     REFINERY.raise() strike()      置く、片付ける
     REFINERY.FIRE                  굴뚝 꼭대기의 불の場所      REFINERY.TANKS  탱크 [{ i, p 真ん中, top 屋根の高さ, hit 0〜1, lost }]
     REFINERY.burn(i, quick)        탱크가 터져 불이 붙는다      REFINERY.hurt(i, k)  총알을 맞은 만큼 검게 그을린다
     REFINERY.step(dt) paint(dt)    毎コマ。불길과 연기、灯、もやの光     REFINERY.glow()  もやへ渡す光の並び
   x 東、z 南。땅은 dimout.js 가 평평하게 해 둔 자리
   ================================================================== */
const REFINERY = (() => {
const O = [5950, 0, 4620], R = 38, H = 17, WIND = [4.6, 0, -1.7], STACK_ = [330, -45, 95], S = { on: false, t: 0, G: null, T: [], k: 1, flare: 1 }, ss = (a, b, x) => smooth(clamp((x - a) / (b - a), 0, 1));
const AT = [[-560, -70], [-450, -70], [-340, -70], [-560, 60], [-450, 60], [-340, 60]], g_ = (x, z) => Math.max(1.5, groundAt(O[0] + x, O[2] + z));
const STEEL = [.235, .245, .245], SILVER = [.44, .44, .42], DULL = [.12, .125, .125], PIPE = [.30, .29, .26], RUST = [.16, .075, .038], CONC = [.20, .195, .18], YARD = [.034, .031, .026], ROAD = [.016, .016, .016], BRICK = [.17, .085, .055];

/* ---------- 形 ---------- */
/* 기름 탱크。burnt 는 터진 뒤。벽이 안으로 구겨지고 지붕이 없다 */
function tank(burnt) {
  const K = SURFKIT.carve(), n = 30, c = burnt ? [.030, .026, .022] : SILVER, rim = burnt ? i => H * (.62 + .26 * Math.sin(i * 1.7) * Math.sin(i * .9 + 1)) : () => H, r_ = burnt ? i => R * (1 - .07 * Math.abs(Math.sin(i * 1.3))) : () => R, p = (i, y, r) => { const a = i / n * 2 * PI; return [Math.cos(a) * r, y, Math.sin(a) * r]; };
  for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = p(i, -1, R), b = p(j, -1, R), d = p(i, rim(i), r_(i)), e = p(j, rim(j), r_(j)), m = burnt ? 1 : .93 + .07 * (i % 2); K.quad(a, d, e, b, c.map(v => v * m)); if (burnt) K.quad(b, e, d, a, [.016, .014, .012]); else { K.tri([0, H + 3.2, 0], e, d, SILVER.map(v => v * (.90 + .06 * (i % 3)))); K.quad(p(i, H, R + .35), p(i, H + .5, R + .35), p(j, H + .5, R + .35), p(j, H, R + .35), STEEL); } }
  if (burnt) { for (let i = 0; i < n; i++) K.tri([0, 3.2, 0], p((i + 1) % n, 3.2, R * .95), p(i, 3.2, R * .95), [.02, .016, .012]); return K.geo(); }
  for (let i = 0; i < 15; i++) { const a = i * .085 - .6, b = a + .085, q = (t, y, r) => [Math.cos(t) * r, y, Math.sin(t) * r]; K.quad(q(a, 1 + i * 1.07, R + .1), q(a, 1 + i * 1.07, R + 1.3), q(b, 2.07 + i * 1.07, R + 1.3), q(b, 2.07 + i * 1.07, R + .1), DULL); K.rod(q(a, 2 + i * 1.07, R + 1.3), q(b, 3.07 + i * 1.07, R + 1.3), .07, .07, 4, STEEL, null); }      // 벽을 감고 오르는 계단
  K.rod([0, H + 3, 0], [0, H + 4.6, 0], 1.1, 1.1, 8, STEEL); for (let i = 0; i < n; i += 2) K.rod(p(i, H + .4, R - .3), p(i, H + 1.5, R - .3), .07, .07, 4, STEEL, null); for (let i = 0; i < n; i++) K.rod(p(i, H + 1.5, R - .3), p(i + 1, H + 1.5, R - .3), .06, .06, 4, STEEL, null);
  return K.geo();
}
/* 증류탑。r 굵기, h 높이。난간을 두른 발판이 층층이 있다 */
function column(K, x, z, r, h, c = STEEL) { const y = g_(x, z), n = 14; K.rod([x, y, z], [x, y + 2.4, z], r * 1.25, r * 1.12, n, CONC); K.rod([x, y + 2.4, z], [x, y + h, z], r, r * (h > 45 ? .78 : .94), n, c, c); K.rod([x, y + h, z], [x, y + h + r * .7, z], r * (h > 45 ? .78 : .94), r * .28, n, c, c); for (let k = 9; k < h - 2; k += 8.5) { K.rod([x, y + k, z], [x, y + k + .28, z], r + 1.5, r + 1.5, n, DULL, DULL); for (let i = 0; i < 10; i++) { const a = i / 10 * 2 * PI, b = (i + 1) / 10 * 2 * PI, q = (t, v) => [x + Math.cos(t) * (r + 1.45), y + k + v, z + Math.sin(t) * (r + 1.45)]; K.rod(q(a, 1.3), q(b, 1.3), .07, .07, 3, STEEL, null); } } K.rod([x + r + .5, y, z + .7], [x + r + .5, y + h, z + .7], .34, .34, 6, PIPE, null); K.rod([x - r - .9, y + 3, z], [x - r - .9, y + h * .84, z], .22, .22, 5, PIPE, null); return y + h; }
const beam = (K, a, b, r, c = DULL, n = 4) => K.rod(a, b, r, r, n, c, null);
/* 배관 다리。다리 사이 12m、위에 관 넷 */
function rack(K, x0, z0, x1, z1, h = 6.4, w = 3.4) { const L = Math.hypot(x1 - x0, z1 - z0), f = [(x1 - x0) / L, (z1 - z0) / L], r = [-f[1], f[0]], p = (s, d, y) => { const x = x0 + f[0] * s + r[0] * d, z = z0 + f[1] * s + r[1] * d; return [x, y, z]; }, y = s => g_(x0 + f[0] * s, z0 + f[1] * s); for (let s = 0; s <= L; s += 12) { const Y = y(s); for (const d of [-w, w]) beam(K, p(s, d, Y - .5), p(s, d, Y + h), .22); beam(K, p(s, -w, Y + h), p(s, w, Y + h), .24); beam(K, p(s, -w, Y + h * .6), p(s, w, Y + h * .6), .18); } for (const [d, e, q] of [[-2.5, .42, PIPE], [-1.1, .30, STEEL], [.2, .55, PIPE], [2.0, .36, RUST]]) for (let s = 0; s < L; s += 60) { const t = Math.min(L, s + 60); K.rod(p(s, d, y(s) + h + .25 + e), p(t, d, y(t) + h + .25 + e), e, e, 7, q, null); } }
/* 공 모양의 가스 탱크 */
function ball(K, x, z, r) { const y = g_(x, z) + r + 3.2, m = 9; for (let i = 0; i < m; i++) { const a = -PI / 2 + i / m * PI, b = -PI / 2 + (i + 1) / m * PI; K.rod([x, y + Math.sin(a) * r, z], [x, y + Math.sin(b) * r, z], Math.cos(a) * r + .001, Math.cos(b) * r + .001, 16, SILVER, null); } for (let i = 0; i < 8; i++) { const a = i / 8 * 2 * PI; beam(K, [x + Math.cos(a) * r, y - r - 3.6, z + Math.sin(a) * r], [x + Math.cos(a) * r * .98, y, z + Math.sin(a) * r * .98], .34, DULL, 6); } K.rod([x, y + r, z], [x, y + r + .9, z], 1.6, 1.6, 8, DULL, DULL); }
/* 불기둥을 이고 선 굴뚝。세 다리의 철탑이 가운데 관을 붙들고 있다 */
function flare(K) { const [x, z, h] = STACK_, y = g_(x, z), leg = (i, k) => { const a = i * 2 * PI / 3 + .4, r = lerp(8.5, 1.5, k); return [x + Math.cos(a) * r, y + h * .93 * k, z + Math.sin(a) * r]; }, n = 11; for (let i = 0; i < 3; i++) for (let k = 0; k < n; k++) { const a = k / n, b = (k + 1) / n; beam(K, leg(i, a), leg(i, b), .34, RUST, 5); beam(K, leg(i, b), leg(i + 1, b), .20, STEEL); beam(K, leg(i, a), leg(i + 1, b), .15, STEEL, 3); beam(K, leg(i + 1, a), leg(i, b), .15, STEEL, 3); } K.rod([x, y, z], [x, y + h - 4, z], .72, .72, 8, PIPE, null); K.rod([x, y + h - 4, z], [x, y + h, z], 1.0, 1.25, 10, [.09, .06, .045], [.02, .016, .012]); K.rod([x, y + h * .93, z], [x, y + h * .93 + .3, z], 3.1, 3.1, 10, DULL, DULL); K.block(x - 5, x + 5, y - .5, y + 1, z - 5, z + 5, CONC); }
function works() {
  const K = SURFKIT.carve(), y0 = g_(0, 0);
  /* 마당과 길 */
  for (const [x0, x1, z0, z1] of [[-252, -24, -112, -18], [-252, -24, 30, 108], [-4, 148, -112, -30], [2, 120, 44, 112], [132, 234, 50, 96], [296, 364, -80, -12]]) for (let x = x0; x < x1; x += 40) for (let z = z0; z < z1; z += 40) { const X = Math.min(x1, x + 40), Z = Math.min(z1, z + 40), q = (a, b) => [a, g_(a, b) + .22, b], c = YARD.map(v => v * (.88 + .24 * ((x * 7 + z * 13 & 31) / 31))); K.quad(q(x, z), q(x, Z), q(X, Z), q(X, z), c); }
  for (const [x0, x1, z0, z1] of [[-640, 420, -13, -7], [-640, 420, 119, 125], [-283, -277, -140, 119], [-17, -11, -140, 119], [263, 269, -140, 119]]) for (let x = x0; x < x1; x += 40) { const X = Math.min(x1, x + 40), q = (a, b) => [a, g_(a, b) + .30, b]; K.quad(q(x, z0), q(x, z1), q(X, z1), q(X, z0), ROAD); }
  /* 탱크를 두른 둑 */
  for (const [x, z] of AT) { const y = g_(x, z), a = 51, b = z < 0 ? 52 : 50, h = 2.1; for (const s of [-1, 1]) { K.block(x - a, x + a, y - .6, y + h, z + s * b - .6, z + s * b + .6, CONC); K.block(x + s * a - .6, x + s * a + .6, y - .6, y + h, z - b, z + b, CONC); } }
  column(K, -196, -62, 3.4, 58, SILVER); column(K, -172, -84, 2.5, 44); column(K, -136, -58, 3.0, 49, SILVER); column(K, -112, -82, 2.1, 35); column(K, -78, -66, 2.6, 41); column(K, 46, -74, 2.9, 52, SILVER); column(K, 74, -60, 2.0, 33); column(K, 92, -86, 1.7, 27);
  for (const [a, b] of [[[-196, 50, -62], [-172, 40, -84]], [[-172, 38, -84], [-136, 44, -58]], [[-136, 30, -58], [-112, 30, -82]], [[-112, 24, -82], [-78, 34, -66]], [[46, 44, -74], [74, 30, -60]]]) beam(K, [a[0], y0 + a[1], a[2]], [b[0], y0 + b[1], b[2]], .5, PIPE, 7);
  /* 가열로와 굴뚝 */
  for (const [x, z, h] of [[-220, 62, 44], [-176, 66, 39], [20, 74, 41]]) { const y = g_(x, z); K.block(x - 11, x + 11, y + 2.4, y + 17, z - 7, z + 7, RUST, DULL, 2, 2, 2); for (const s of [-1, 1]) for (const d of [-9, 0, 9]) beam(K, [x + d, y - .5, z + s * 6], [x + d, y + 3, z + s * 6], .4); K.rod([x, y + 17, z], [x, y + h, z], 1.9, 1.35, 12, STEEL, [.02, .02, .02]); K.rod([x, y + h - 7, z], [x, y + h - 3.5, z], 1.55, 1.45, 12, [.34, .05, .03], null); }
  /* 층층이 쌓인 철골。통과 열교환기가 얹혀 있다 */
  for (const [x, z, w, d, n] of [[-140, 62, 17, 10, 4], [-92, 66, 13, 9, 3], [120, -68, 15, 9, 4], [-40, -70, 12, 8, 3]]) { const y = g_(x, z); for (let k = 1; k <= n; k++) { const Y = y + k * 5.6; K.block(x - w, x + w, Y - .25, Y, z - d, z + d, DULL); for (const s of [-1, 1]) beam(K, [x - w, Y + 1.2, z + s * d], [x + w, Y + 1.2, z + s * d], .07, STEEL, 3); if (k < n || n < 4) for (let i = 0; i < 2; i++) { const X = x + (i - .5) * w * .95; K.rod([X, Y + 1.5, z - d * .7], [X, Y + 1.5, z + d * .7], 1.35, 1.35, 9, i ? SILVER : PIPE, STEEL); } } for (const a of [-w, 0, w]) for (const s of [-1, 1]) beam(K, [x + a, y - .5, z + s * d], [x + a, y + n * 5.6, z + s * d], .30); }
  for (const x of [150, 182, 214]) ball(K, x, 72, 9.4);
  /* 냉각탑 */
  for (const x of [56, 74, 92]) { const y = g_(x, 92); K.block(x - 8, x + 8, y, y + 11, 82, 102, BRICK, DULL, 1, 1, 1); K.rod([x, y + 11, 92], [x, y + 14.5, 92], 5.6, 6.4, 14, DULL, [.02, .02, .02]); }
  rack(K, -286, 14, 318, 14); rack(K, -286, -22, -286, 96); rack(K, -60, -96, -60, 100, 7.6); rack(K, 318, 14, 420, 10, 5.2);
  /* 사무실과 창고 */
  for (const [x, z, w, d, h, c] of [[-6, 138, 19, 6, 9, CONC], [-64, 140, 26, 8, 7, BRICK], [-150, 140, 30, 8, 8, DULL], [150, 138, 24, 8, 8, DULL], [230, -92, 18, 9, 6, BRICK], [190, -60, 12, 8, 7, CONC]]) { const y = g_(x, z); K.block(x - w, x + w, y - .5, y + h, z - d, z + d, c, DULL); K.block(x - w - .5, x + w + .5, y + h, y + h + .5, z - d - .5, z + d + .5, DULL); }
  flare(K);
  /* 선착장과 유조선。배는 1만 톤쯤의 연안 유조선 */
  const jy = 4.6; for (let x = 424; x < 800; x += 17) for (const s of [-1, 1]) beam(K, [x, -4, 10 + s * 3.4], [x, jy, 10 + s * 3.4], .5, CONC, 6); K.block(424, 800, jy - .7, jy, 5.4, 14.6, CONC); for (const [d, e] of [[7, .45], [8.6, .36], [12.6, .3]]) K.rod([424, jy + .7, d], [800, jy + .7, d], e, e, 6, PIPE, null); K.block(790, 808, jy - 1, jy + .1, -36, 56, CONC); for (const z of [-34, -12, 32, 54]) for (const s of [-1, 1]) beam(K, [799 + s * 7, -4, z], [799 + s * 7, jy, z], .8, CONC, 7); for (const z of [2, 18]) { beam(K, [803, jy, z], [803, jy + 13, z], .5, STEEL, 6); beam(K, [803, jy + 13, z], [818, jy + 9, z], .35, PIPE, 6); }
  return K.geo();
}
function ship() {
  const K = SURFKIT.carve(), HU = [.035, .036, .040], RD = [.15, .034, .022], DK = [.085, .050, .036]; K.hull([[-76, 8.2, 8.2, 6.8, .6, -3], [-66, 10.6, 7.6, 10.0, -.4, -5], [-30, 11.0, 7.2, 11.0, -1, -6], [34, 11.0, 7.2, 11.0, -1, -6], [58, 8.6, 7.9, 8.0, -.6, -6], [70, 4.2, 9.2, 3.2, .3, -5], [77, .4, 10.6, .3, 1.6, -3]], HU, RD, DK);
  K.block(-68, -50, 7.2, 12, -8.6, 8.6, [.42, .42, .39], DK, 0, .5, .2); K.block(-66, -52, 12, 16, -7.4, 7.4, [.42, .42, .39], DK, 0, .5, .2); K.block(-64, -53, 16, 19.6, -7, 7, [.42, .42, .39], DK, 0, .6, 0); K.block(-53.2, -52.7, 17, 18.8, -6.6, 6.6, [.012, .016, .02]); K.rod([-66, 12, 0], [-66.8, 23, 0], 2.1, 1.7, 10, [.20, .05, .03], [.02, .02, .02]); K.rod([-58, 19.6, 0], [-58, 27, 0], .18, .10, 5, STEEL);
  for (let x = -44; x < 54; x += 13) { K.block(x - 1.4, x + 1.4, 7.0, 8.0, -4.6, -2.6, DULL); K.block(x - 1.4, x + 1.4, 7.0, 8.0, 2.6, 4.6, DULL); } for (const z of [-.9, .1, 1]) K.rod([-49, 8.1, z], [56, 8.1, z], .32, .32, 6, PIPE, null); K.block(-49, 60, 9.1, 9.3, -.7, .7, DULL); for (const x of [-20, 24]) { K.rod([x, 7, 0], [x, 21, 0], .30, .2, 6, STEEL); for (const s of [-1, 1]) K.rod([x, 9, s * .5], [x + 10, 16, s * 2], .14, .1, 4, STEEL, null); } K.rod([66, 8.6, 0], [66, 17, 0], .16, .1, 5, STEEL);
  return K.geo();
}
let GEO = null; const geo = () => GEO ||= { works: works(), whole: tank(0), burnt: tank(1), ship: ship() };
/* 공장의 칠. 陸と同じ4つの灯を受け、陸と同じもやが手前に掛かる(機体には掛けない。黒い影のまま残すため) */
let skin_ = null; const skin = () => skin_ ||= airy(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .7, metalness: .06, side: THREE.DoubleSide }), { key: 'refinery', uniforms: { ...DIMOUT.U, uFlr: LUMEN.U.uFlr, uFlrC: LUMEN.U.uFlrC }, head: DIMOUT.GLSL + 'uniform vec4 uFlr[4]; uniform vec3 uFlrC[4];\n', edit: s => {
  s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
 for(int i=0;i<4;i++) if(uFlr[i].w>0.){ vec3 l=(viewMatrix*vec4(uFlr[i].xyz-vWp,0.)).xyz; float q=dot(l,l); reflectedLight.directDiffuse+=diffuseColor.rgb*.3183*uFlrC[i]*(max(dot(geometryNormal,l)/sqrt(q),0.)*.94+.06)/(q+uFlr[i].w); }
 reflectedLight.indirectSpecular*=.10+.90*smoothstep(.03,.09,dot(diffuseColor.rgb,vec3(.33)));`).replace('gl_FragColor.rgb=throughAir(gl_FragColor.rgb,vWp);', 'gl_FragColor.rgb=throughAir(gl_FragColor.rgb,vWp); { vec3 e_=vWp-cameraPosition; float D_=length(e_); gl_FragColor.rgb+=haloOf(cameraPosition,e_/D_,D_); }'); } });
function raise() {
  const P = skin(), Q = geo(); if (!S.G) { const G = S.G = new THREE.Group(); G.position.set(O[0], 0, O[2]); G.userData.land = 1; G.add(new THREE.Mesh(Q.works, P)); const s = new THREE.Mesh(Q.ship, P); s.position.set(821, 0, 8); s.rotation.y = PI / 2; G.add(s); S.T = AT.map(([x, z], i) => { const m = new THREE.Mesh(Q.whole, P), y = g_(x, z); m.position.set(x, y, z); m.rotation.y = i * 1.1; G.add(m); return { i, m, p: [O[0] + x, y + 8, O[2] + z], y, top: y + H, hp: 1, lost: 0, t: 0, seed: i * 37.7 }; }); }
  for (const q of S.T) { q.m.geometry = Q.whole; q.hp = 1; q.lost = q.t = 0; } S.on = true; S.t = 0; S.flare = 1; S.puff = []; scene.add(S.G);
}
function strike() { if (S.G) scene.remove(S.G); S.on = false; }

/* ---------- 불 ---------- */
const FIRE = [O[0] + STACK_[0], 0, O[2] + STACK_[1]], fireAt = () => { FIRE[1] = g_(STACK_[0], STACK_[1]) + STACK_[2]; return FIRE; }, hash = n => { const s = Math.sin(n * 127.1 + 3.7) * 43758.5453; return s - Math.floor(s); };
/* 굴뚝의 불。밑동은 희고、위로 갈수록 붉게 찢어진다。바람에 눕는다 */
function torch(dt) {
  const p = fireAt(), t = S.t, far = len(sub(p, view.pos)), px = far * pxSize(), k = S.flare, gust = 1 + .16 * Math.sin(t * 1.3) + .10 * Math.sin(t * 3.1 + 1), N = few ? 14 : 24, T = 1.25, L = 64 * k * gust, w = norm(WIND); if (k <= .02) return;
  for (let i = 0; i < N; i++) { const u = t / T + i / N, n = Math.floor(u), a = u - n, h = hash(i * 7.3 + n * 1.9), h2 = hash(i * 3.1 + n * 5.7), y = L * a ** .9, r = (1.7 + 8.4 * a ** .62 * (1 - .62 * a)) * (.75 + .5 * h) * Math.min(1.15, k), q = [p[0] + w[0] * 26 * k * a ** 1.5 + (h - .5) * 8 * a + 3.0 * a * Math.sin(t * 5 + i), p[1] + 1 + y, p[2] + w[2] * 26 * k * a ** 1.5 + (h2 - .5) * 8 * a]; fx.puff(q, Math.max(r, px * 1.1), (i + n) & 3, h * 6.28 + t * 1.3 * (h2 - .5), [1, .84 - .70 * a ** .7, 0], .72 * (1 - a ** 2.0), 0, 1); }
  const z = ss(700, 3600, far); fx.puff([p[0], p[1] + 9 * k, p[2]], Math.max(lerp(9, 13, z) * k, px * 2.2), 0, 0, [1, .74, .38], lerp(.06, .80, z) * k, 1, 1); fx.puff([p[0] + 3, p[1] + 20 * k, p[2]], Math.max(38 * k, px * 4), 0, 0, [1, .46, .15], lerp(.05, .20, z) * k, 1, 1);
}
/* 탱크의 불。q.t 터진 뒤의 초。그을음이 많은 불길과、밑이 붉게 비치는 검은 연기 기둥 */
function blaze(q) {
  const t = q.t, grow = ss(0, 5, t) * .55 + .45, p = [q.p[0], q.top - 5, q.p[2]], far = len(sub(p, view.pos)), low = few || far > 9000, N = low ? 9 : 17, T = 2.3;
  for (let i = 0; i < N; i++) { const u = t / T + i / N + q.seed, n = Math.floor(u), a = u - n, h = hash(i * 7.3 + n * 1.9 + q.seed), h2 = hash(i * 3.1 + n * 5.7 + q.seed), b = h2 * 6.28, e = R * .74 * Math.sqrt(h) * (1 - .55 * a), y = 58 * grow * a ** .9 * (.7 + .5 * h2), r = (11 + 9 * a) * (.75 + .5 * h) * grow; fx.puff([p[0] + Math.cos(b) * e + WIND[0] * a * 3.2, p[1] + y, p[2] + Math.sin(b) * e + WIND[2] * a * 3.2], r, (i + n) & 3, h * 6.28 + t * (h2 - .5), [1, .86 - .70 * a ** .7, 0], .90 * (1 - a ** 2.4) * Math.min(1, a * 7), 0, 1); }
  fx.puff([p[0], p[1] + 16, p[2]], Math.max(44 * grow, far * .006), 0, 0, [1, .46, .14], .24 * (.85 + .3 * Math.random()), 1, 1);
  const M = low ? 9 : 15, Z = 3.4, m = Math.floor(t / Z); for (let i = 0; i < M; i++) { const j = m - i; if (j < 0) break; const a = t - j * Z, x = a / (Z * M), s = q.seed + 500 + j, y = 30 + 21 * a ** .86, r = (17 + 5.6 * a ** .80) * (.85 + .3 * hash(s)), lit = Math.exp(-a / 5); fx.puff([p[0] + WIND[0] * a * (.9 + .4 * x) + (hash(s + 1) - .5) * 16, p[1] + y, p[2] + WIND[2] * a * (.9 + .4 * x) + (hash(s + 2) - .5) * 16], r, j & 3, hash(s + 3) * 6.28 + a * .05, [.05, .046, .044], .80 * ss(0, 2.5, a) * (1 - x) ** .8, 0, 0); if (lit > .04) fx.puff([p[0] + WIND[0] * a, p[1] + y - r * .45, p[2] + WIND[2] * a], r * .9, 0, 0, [1, .36, .10], .050 * lit, 1, 1); }
}
/* 탱크가 터진다 */
function burn(i, quick) {
  const q = S.T[i]; if (!q || q.lost) return; q.lost = 1; q.hp = 0; q.t = quick ? 30 + 7 * i : 0; q.m.geometry = geo().burnt; if (quick) return; const p = [q.p[0], q.top, q.p[2]];
  blast(p, [WIND[0], 16, WIND[2]], 3.4); for (let n = 0; n < 3; n++) { const a = rand(0, 6.28); blast(add(p, [Math.cos(a) * 20, rand(-4, 12), Math.sin(a) * 20]), [0, 12, 0], 1.7); } GLIM.flash(add(p, [0, 30, 0]), [0, 8, 0], 2.2); const far = len(sub(p, view.pos)); view.shake = Math.max(view.shake, clamp(700 / far, 0, .9)); sndBoom(p, 1); try { navigator.vibrate?.([30, 40, 60]); } catch {}
  for (let n = 0; n < (few ? 8 : 18); n++) { const a = rand(0, 6.28), v = rand(14, 46); bit({ line: 1, p: p.slice(), v: [Math.cos(a) * v, rand(18, 60), Math.sin(a) * v], r: .5, life: rand(1.4, 3.2), col: [1, .55, .18], a: 1, fall: 9.8, drag: .3 }); }
}
/* 총알이 박힌 자리의 불꽃과 그을음 */
function hurt(i, k, p) { const q = S.T[i]; if (!q || q.lost) return 0; q.hp = Math.max(0, q.hp - k); if (p) for (let n = 0; n < 3; n++) bit({ line: 1, p: p.slice(), v: [rand(-14, 14), rand(4, 22), rand(-14, 14)], r: .16, life: rand(.3, .8), col: [1, .72, .32], a: 1, fall: 9.8, drag: .5 }); return q.hp; }
function step(dt) { if (!S.on) return; S.t += dt; for (const q of S.T) if (q.lost) q.t += dt; }
function paint() { if (!S.on) return; torch(); for (const q of S.T) if (q.lost) blaze(q); }
/* もやと、陸と海と機体を照らす灯。굴뚝의 불、그다음은 타는 탱크 */
function glow() { const p = fireAt(), fl = .94 + .05 * Math.sin(S.t * 9.1) * Math.sin(S.t * 3.7), B = S.T.filter(q => q.lost), dim = q => .15 + .85 * ss(300, 5200, len(sub(q, view.pos))), G = [{ p: [p[0] + 4, p[1] + 20, p[2]], k: 27 * S.flare * fl * dim(p), c: [1, .48, .18], r: 78 }];      // 바로 곁에서는 안개가 눈앞을 가리지 않게 옅게 한다
  if (B.length) { const c = B.reduce((a, q) => add(a, q.p), [0, 0, 0]).map(v => v / B.length); G.push({ p: [c[0], c[1] + 30, c[2]], k: (9 + 6.5 * B.length) * dim(c) * ss(0, 2.5, Math.max(...B.map(q => q.t))) * (.93 + .07 * Math.sin(S.t * 7.7)), c: [1, .40, .13], r: 90 }); } return G; }
function light(L) { const p = fireAt(), fl = .93 + .07 * Math.sin(S.t * 11.3) * Math.sin(S.t * 4.9); if (S.flare > .02) L.push({ p: [p[0] + 4, p[1] + 20, p[2]], e: 2.1e5 * S.flare * fl, c: [1, .44, .15], r: 26000, sea: 2.2 }); for (const q of S.T) if (q.lost) L.push({ p: [q.p[0], q.top + 26, q.p[2]], e: 2.0e5 * ss(0, 2.5, q.t) * (.9 + .1 * Math.sin(S.t * 8 + q.i * 2)), c: [1, .42, .13], r: 9000, sea: 1.6 }); }
/* 불이 꺼지기 전의、공장의 등불 [x, y, z] */
function lamps() { const A = [], y = (x, z) => g_(x, z), on = (x, h, z) => A.push([O[0] + x, y(x, z) + h, O[2] + z]); for (const [x, z, h] of [[-196, -62, 58], [-172, -84, 44], [-136, -58, 49], [-112, -82, 35], [-78, -66, 41], [46, -74, 52], [74, -60, 33]]) for (let k = 9; k < h; k += 8.5) { on(x + 3.6, k + 2, z + 1); on(x - 3.6, k + 2, z - 1); } for (let x = -280; x < 318; x += 36) on(x, 9, 14); for (const [x, z, w, d, n] of [[-140, 62, 17, 10, 4], [-92, 66, 13, 9, 3], [120, -68, 15, 9, 4], [-40, -70, 12, 8, 3]]) for (let k = 1; k <= n; k++) for (const a of [-w, 0, w]) on(x + a, k * 5.6 + 2, z + d); for (let x = -620; x < 430; x += 42) { on(x, 8, -10); on(x, 8, 122); } for (let x = 440; x < 800; x += 34) A.push([O[0] + x, 9, O[2] + 10]); for (const z of [-58, -40, 30, 62]) A.push([O[0] + 821, 22, O[2] + z]); return A; }
return { S, O, R, H, AT, get FIRE() { return fireAt(); }, get TANKS() { return S.T; }, WIND, raise, strike, burn, hurt, step, paint, glow, light, lamps };
})();
