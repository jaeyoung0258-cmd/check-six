/* 2편의 칠판. 1975년 2월 27일 새벽, 비상대기실. 밤새 섬 앞까지 왔다 간 비행기를 바를 정으로 세어 두었다. 게임에서는 마지막 세 획이 그어진다
   판, 분필, 시각표는 more.js 의 것. 굽는 법은 part2.py */
NEED[KP] += '2월26일밤서해비상대기12윤재근박상호서규정허락';
/* 바를 정. i 번째 획. s 는 한 변의 반, m 은 흐트러진 정도(새벽이 될수록 아무렇게나 긋는다) */
const JEONG = (x, y, s, i, m = .10, r = rnd(x * 7 + y)) => { const j = () => (r() - .5) * s * m; for (let k = 0; k < i * 4; k++) r(); return [[[x - s * .86 + j(), y - s * .80 + j()], [x + s * .88 + j(), y - s * .86 + j()]], [[x + s * .02 + j(), y - s * .82 + j()], [x + s * .03 + j(), y + s * .84 + j()]], [[x + s * .04 + j(), y - s * .04 + j()], [x + s * .70 + j(), y - s * .09 + j()]], [[x - s * .58 + j(), y - s * .14 + j()], [x - s * .57 + j(), y + s * .84 + j()]], [[x - s * 1.0 + j(), y + s * .88 + j()], [x + s * 1.0 + j(), y + s * .83 + j()]]][i]; };
/* n 번째(0부터) 획의 자리. 한 줄에 다섯 자 */
const MARK = n => { const c = Math.floor(n / 5), q = c % 5, l = Math.floor(c / 5); return JEONG(700 + 322 * q + (q * 37 % 11), 838 + 338 * l + (c * 53 % 17) - 8, 112 * (1 - .10 * ((c * 29 % 7) / 7)), n % 5, .09 + .012 * c); };
const BEND = ([a, b]) => { const m = [(a[0] + b[0]) / 2 + (a[1] - b[1]) * .012, (a[1] + b[1]) / 2 + (b[0] - a[0]) * .010]; return [a, m, b]; };
BOARDS.w64 = n => {
  const b = slate(BW, BH, { base: [23, 42, 35], seed: 210, haze: 36 }), o = { press: .66, scale: 1.3, bold: 3 }; wipe(b, 12, .15, 51); write(b, '2월 26일 밤', 620, 384, 268, KP, { ...o, seed: 3 }); write(b, '서해', 1760, 388, 268, KP, { ...o, seed: 5 }); row(b, 560, 560, 2330, 3);
  for (let i = 0; i < n; i++) line(b, BEND(MARK(i)), 11 + (i * 29 % 6), { press: .60 + (i * 17 % 7) * .022, seed: i, scale: 1.3 });
  write(b, '비상대기', 2700, 384, 250, KP, { ...o, seed: 8 }); row(b, 560, 2540, 3800, 9); [['1', '윤재근', '박상호'], ['2', '서규정', '허락']].forEach(([k, s, t], i) => { const y = 800 + 320 * i; write(b, k, 2600, y, 236, KP, { ...o, seed: 20 + i }); write(b, s, 2760, y, 218, KP, { ...o, seed: 30 + i, gap: 4 }); write(b, t, 3330, y, 218, KP, { ...o, seed: 40 + i, gap: 4 }); }); return b;
};
const C_w64 = () => { const c = new Clock('w64'); for (const n of [61, 62, 63]) c.line(BEND(MARK(n)), 30, 820).wait(n < 63 ? .62 : .05); return c; };
/* 형광등. 판 위에서 희고 고르게. 그늘은 분필 받침 아래에만 */
const FLUO = S => { for (const x of [-.62, .62]) { const L = new T.SpotLight(0xe6f0ff, 5.6, 0, 1.15, .9, 1.4); L.position.set(x, 1.12, 1.15); L.target.position.set(x * .55, -.10, 0); L.castShadow = true; L.shadow.mapSize.set(2048, 2048); L.shadow.bias = -.0005; L.shadow.camera.near = .2; L.shadow.camera.far = 5; L.userData.size = .11; S.scene.add(L, L.target); S.lights.push(L); } S.scene.add(new T.HemisphereLight(0x8fa6c0, 0x2c3032, .95)); };
const W64 = o => () => boardScene('tmp', { eye: [-.30, -.05, 2.12], focus: [-.02, .002, 0], fov: 31, ap: .011, sticks: [[0, -.10, .046, .054, 1.7], [0, .08, .058, .030, 1.1], [1, .62, .050, .046, 1.5]], eraser: .40, wood: [104, 98, 84], wall: [96, 100, 92], post: { ex: 1.72, vig: .10, grade: [.97, 1, 1.03], sat: .96, grain: 0 }, light: FLUO, ...o });
Object.assign(SCENES, { w64a: sceneOf('w64', 61, W64()), w64b: sceneOf('w64', 64, W64()), w64_t: clockScene(C_w64, W64) });
