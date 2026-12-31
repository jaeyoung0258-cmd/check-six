'use strict';
/* ==================================================================
   1번 の戦いの後。1944년 4월、대구 の 비행장。해 질 녘 の풀밭 に立てたままのカメラで、95식 연습기 が3機、順に降りてくるのを見る
   先に 형、次に 덕수(二度跳ねる)、最後が自分。止まった順に 발동기 が消える。自分の機体は '시동 끄기' を押した時に。人は出ない
   땅、함석집、나무 は前もって焼いた板。햇빛 と 하늘빛 を別に焼いてあるので、機体の影が本当の形で 풀밭 に落ちる(pl_strip44_l / _c / _d。作り方は tools/plate/blend/strip44.py)
   カメラのすぐ前の 풀 と 민들레 は別の板(pl_fore44)。機体より手前に重ねて、風で少し揺らす
     APRON.ready()  取り寄せる   enter()  始める   step(dt)  cam()  mark()  over()  leave()
   座標はカメラの足もとから (x 左, y 上, z 前)。本当の地形は、すぐ前に 9m のこぶがあって機体を隠すので、場面ごと 12m 上げて置く
   ================================================================== */
const APRON = (() => {
const O = [810, 99.4, -5190], AZ = 262 * PI / 180, F = [Math.sin(AZ), 0, -Math.cos(AZ)], E = [-Math.cos(AZ), 0, -Math.sin(AZ)], C = [0, .80, 0], PIT = .062, FOV = 36, ASP = 2400 / 1130, GAIN = { c: .07, l: .5, f: .8 }, REALM_ = 'dusk44';
const world_ = (x, y, z) => [O[0] + E[0] * x + F[0] * z, O[1] + y, O[2] + E[2] * x + F[2] * z], turn_ = (x, y, z) => [E[0] * x + F[0] * z, y, E[2] * x + F[2] * z], V_ = v => ({ value: v });
/* 내리는 셋。td 바퀴가 닿는 때(초)  run 굴러가는 시간  end 서는 자리 [x, z]  yaw 섰을 때의 방향(도, + 는 기수가 화면 왼쪽)  hop 튀는 높이 [시작, 길이, 높이]  off 발동기를 끄는 때 */
const PLAN = [{ td: 2.5, run: 10.0, end: [7.3, 24.5], yaw: -15, hop: [], off: 13.5, key: 'foe' }, { td: 6.1, run: 9.9, end: [-8.7, 34], yaw: 18, hop: [[0, 1.02, .46], [1.02, .66, .15], [1.68, .36, .045]], off: 17.1, key: 'ds' }, { td: 9.6, run: 10.2, end: [.7, 47], yaw: -5, hop: [[0, .52, .085]], off: 26.5, key: 'me' }];
const V0 = 20, LANE = 1.0, SWEEP = 62, WHEEL = [.78, -1.83], SKID = [-5.0, -.36], REST = Math.atan2(SKID[1] - WHEEL[1], WHEEL[0] - SKID[0]), ASK = 20.6, TAIL = 4.6;
/* 바퀴가 구를 땅의 높이(mm)。x -16~16(2m)、z 8~260(3m)。strip44.py の grid */
const LAND = /*LAND*/'/v/J//n/8//p//z/9/81ABgAIwDk//H/9f/z/+T/5f/k/9b/1/8NABMA9f/8//T/9//9/y4A9v/f/x4AHQAGAPL/x//u/9j/y//j/yQAMAAeAPT/FAAbAP//AQATAAEADQATAP7/9f/P/9H/5//r/+v/4P/t//v/w/+m/+v/GgAIABgA7f/1//n/5P/h/9L/6//j//X/1f/X/8D/rv/C/+3/8v/7/xMANgDO/9P/o//M//j/zv/d/8X/uv/E/8v/9v8XACQAIwAxAFQA9v/r/+D/1P/e/+z/0//Q/9v/4/8CAAwAJAAlAEMAOgBFAAMACwD0/xMACgD1/8f/5v/O/8b/+/9TAEIAHAAmAB0AMwAbABcAAQAdAC8AFAD9/7T/z//U/9P/HAAgAEIANwAiACsAKwAoACEAIgAaACIAyv+x/8T/rP/a/wsAJQArACUANgANADkAPQBCADYAPQAWAPn/0v/c/7H/zv/d/wgALwBGADUAJQBfAEkARgBEAB0AFAD1/8//yf+6/9T/4f/7/zIAMABIADYAPQA3AD0AUAAXAPL/BQALAOb/z//r/+v/7/8nACUAEwAbADMANgA/ACAAIAAFABAAMAAqACAA+f/Y/+f/+P8NACEAOwAfAAkALQAaAOL/CwADABoACgAjAA0A6f/y/+b/EgARABwAGAAYADkAKgDs//v/9P8EAAMAEACm/7L/8v8OAOv////k/xYAIQBPACYA+P/u/wMAr//f/8D/0f/U/8P/CwALAPb/3f8VABcACgAGANb/6/+b/4z/fP+H/8n/zf/l/+X/1//f/7b/BADt//L/6f+5/4j/Xf8q/03/h/+J/4H/oP+p/6f/nf+N/+f/8//7/8f/if93/0b/Rf81/1f/X/9M/43/kv+b/5L/iP+//9H/zf+o/4T/df9Z/xL/Ff86/zj/WP9W/23/iv9v/4r/tf+W/5j/p/+K/3//hP9h/47/if+g/3X/g/+K/33/Vv9O/57/jf9r/2v/e/+T/4j/m/+Q/6D/qv+c/6H/gP9v/5T/j/9k/2H/UP9F/1f/cP+C/4j/gf+L/47/ff+O/4n/mf+R/5L/Vv9Y/0T/OP8a/zT/bP9e/5f/gf9j/2f/fP+Z/6H/l/+e/3v/YP9e/2D/M/9H/zH/UP8v/zz/QP9N/1n/V/9e/4H/d/93/4v/h/9n/3X/Gv8K/yj/K/8m/zP/Lv9Z/0v/W/+B/4P/ff+I/4D/aP9G/w3/E//2/gr/C/8n/xL/Nv9x/6z/pv+o/4r/m/94/1z/IP8e/+n+KP84/zL/I/85/07/l/+x/5D/ov9d/0D/Zv9I/yX/Ev/4/v/+/v4X/y3/Vv9J/4X/i/+Y/6H/U/8+/zX/If8f/9/+5P73/vn+9f40/0f/S/84/2X/g/96/xT/Iv80/wH/Av/0/ub+2/7O/hL/EP9L/0z/Tf9C/zH/VP8u/yH/FP8H//T+/P7T/rv+2/70/hP/Jf8P/zP/KP8C/xf/Nf81/zT/Cf8J///+5f7y/u3+4/4T/wT/Ev8m/0r/Jv9U/yP/If8g/yX/Fv/p/hP/+/4M//H+E/8x/1D/T/9H/2n/f/9e/1X/Wf8//zb/Ef8k//H+1f4U/z7/Uf91/3X/ev9y/6P/qP+t/5v/Wv9C/w//BP/g/uL+Gv86/2v/hv/E/8r/sv+j/7X/vv+8/3D/R/8s/yb//v4m/x3/NP9t/7b/zP/M/8T/v/+j/5n/wP+N/3//Ov88/2D/N/8+/2D/Yf+M/4X/lP+a/5b/v/+1/73/m/+H/0H/aP9Q/z7/Pf9f/0z/Vv9b/1v/a/9k/7X/sv+n/7L/jf9v/4D/f/+C/3z/Tf8l/0j/Rf9O/zX/Kv/T/6z/tP+f/3j/gf+C/47/kP+G/0D/Mf8+/2n/Vv87/yr/1f+//4T/fP+D/5L/nv9s/2f/bf9Y/2P/WP9b/0//Of8l/6j/y/+v/4n/d/92/1L/Of86/0//TP9a/2//Yv8//x3/C/+R/5P/jv9u/0n/Z/9e/yj/Tf9K/0b/ZP9u/1b/Q/9E/yr/cP99/3j/c/88/1L/TP9r/03/Lf89/2X/WP9Q/0D/Nf8b/4T/g/9q/2//Nv9A/07/Zv9G/xj/UP9r/0D/OP8u/yn/Jv+Z/4H/Wf9R/0j/Wf9Y/z//X/8e/zL/NP8Q/zD/Gf8V/xL/iP94/17/hf9t/3H/af9k/1P/PP8q/z//EP/v/vL+6P7P/jX/O/88/1L/ef9s/3j/e/94/1H/UP8t/xn/+f7f/tf+0v4e/yj/Hv8s/2X/N/9O/2T/Nf8o//3++v7u/v3++/74/tf+Df/n/vr+B/8h//n+Fv8F/w//Ff/8/g3/8/70/uH+4f6+/v/+Df8E//n+4v7u/vL+E//y/vj+1v7W/tb+7f7x/rf+pv7u/uH+4f77/hH//v7f/tL+0P7N/qz+6f7s/uT+4v7G/rT+xf6o/rf+4P7l/vH+xP6r/qX+oP6r/rL+0f7S/tb+zP7S/n3+kv5v/p3+n/6w/qT+g/5+/pv+lv6Z/sv+q/6y/qj+p/56/nr+cP6D/oH+eP6C/o3+lf5d/nv+k/5z/lz+Uv5L/m/+Zf5G/kz+Uv5X/k7+Sv6U/oz+Tf5z/lb+XP5I/kL+NP4//mr+UP5G/iv+HP4t/lb+VP5g/nD+aP5E/jv+Iv4n/hv+P/5f/l7+Tf44/jf+Pf5F/m/+VP5z/lD+Nv4a/iL+B/4w/lj+a/51/lz+ZP53/oz+if5f/mP+av5P/kn+Uf5k/mT+ef50/oD+e/6I/oH+fv5z/ov+cf5//qP+nf5K/qX+p/6f/qj+nf6B/o/+ef5b/mn+gv61/rX+uv6e/rH+uP63/rX+uv7K/rr+lP6H/o7+h/5k/pH+wv7M/qP+iv6w/sL+q/60/qr+x/7N/kv+Tv5m/pD+l/6U/qH+kv6G/ob+gv6M/qL+w/7O/t/+5v5U/kD+UP6G/pL+r/6J/mf+cv5T/mL+mf6r/sL+4P7z/gX/nv6B/oT+gP6Q/ob+gf6H/nX+jv6A/qP+8P4T/yb/Tf89/5z+dv6l/qH+i/6B/oT+jv6q/qP+rP7U/hP/WP9a/4b/aP+6/rr+wP7C/rr+0P7l/tn+0v65/sz+8P4+/3L/af+P/37/Dv8U/+T+FP8h/wT///4P/wD/Ev8d/zP/av9u/3P/ZP91/yb/Nf8i/zX/Iv8X/0//MP89/1X/cP+Q/4//j/+Z/47/i/9G/zL/MP9D/1X/P/8+/0//Y/+D/3r/if+b/6n/s/+6/4r/cP9r/4L/bP93/2P/jv+F/5L/hv+W/6n/vf/j/93/4f/K/5//m/+L/4//gf+n/7H/1//S/7r/kf+h/83/7v/y/8T/2/+g/7P/sP++/6P/r//O/+7/DADh/8j/2//q/9r/AgAJAAEAoP+x/4f/qP/a/73/zP8EACIA2P/y/+z/9P/+/wUAIwAPAKn/pf+1/8b/+v/l/wsAGAAWACAAJgAyADUALQBKAEoAMQDV/9n/+f/v/xMAFwALADoALwAGAFEAQgBLAEkAOABbAEEA4f/y//L/BAAVADEAKgA2AC0AHQA/AD4AbgBGAEwAdQBgABYACQATACsAOQAfACgAHwAqAEYAUABMAF4AcQB+AH0AXgBGADoAKAAhACYAOgA/AGAAUgBpAGcAbABwAHcAngCDAG4AXgBqAIYAbABnAGoAYgBoAFYAZwCaAKAApAC8AKQAtAC8ALEA6gDwAPQAmACcAHoATwBQAHkApwDTAL0AvQCpALEA7QAVASABNQFBAeMA1wCiAJoAbgCkAKcAwwDUAAIBBgEQARABHQFYAU4BNAEvAQYB2QDGANUAtACzALUA+wApAUABTwFBAQ=='/*LAND*/;
const S = { on: false, t: 0, cut: 0, asked: 0 };
let group = null, U = null, fore = null, bits_ = null, going = null, ships = [], rest_ = [], sh = null, tex = null;

/* ---------- 땅 ---------- */
let land_ = null;
function high(x, z) { if (!LAND) return 0; if (!land_) { const s = atob(LAND), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); land_ = new Int16Array(u.buffer); } const a = clamp((x + 16) / 2, 0, 15.999), b = clamp((z - 8) / 3, 0, 83.999), i = a | 0, j = b | 0, p = a - i, q = b - j, h = (m, n) => land_[n * 17 + m] / 1000; return lerp(lerp(h(i, j), h(i + 1, j), p), lerp(h(i, j + 1), h(i + 1, j + 1), p), q); }

/* ---------- 구르는 길 ---------- */
/* 서는 자리까지 남은 거리(m)。닿기 전에는 조금 더 빠르다 */
const left = (P, t) => { const D = V0 * P.run / 2.25; if (t < P.td) { const u = P.td - t; return D + V0 * u + .30 * u * u; } return D * Math.pow(1 - clamp((t - P.td) / P.run, 0, 1), 2.25); };
/* 활주로의 가운데를 따라오다가、마지막 62m 에서 자기 자리로 휘어 들어간다。착륙하러 올 때는 해가 있는 쪽에서 돌아 들어온다 */
const side = (P, r) => { const D = V0 * P.run / 2.25, q = clamp(r / SWEEP, 0, 1), m = Math.tan(P.yaw * PI / 180) * SWEEP, a = 2 * q * q * q - 3 * q * q + 1, b = q * q * q - 2 * q * q + q, c = 3 * q * q - 2 * q * q * q; return a * P.end[0] - b * m + c * LANE - 17 * smooth((r - D - 18) / 210); };
/* 땅에서 바퀴까지의 높이。내려오다가 살며시 세운다 */
const lift = (P, t) => { const u = P.td - t; if (u > 0) return 1.75 * (u - 2.6 * (1 - Math.exp(-u / 2.6))); for (const [a, T, h] of P.hop) { const k = (-u - a) / T; if (k > 0 && k < 1) return 4 * h * k * (1 - k); } return 0; };
const SEED = [0, 2.3, 5.1];
function poseAt(i, t) {
  const P = PLAN[i], r = left(P, t), z = P.end[1] + r, x = side(P, r), e = .4, d = norm([side(P, Math.max(0, r - e)) - side(P, r + e), 0, -(Math.min(r, e) + e)]), h = lift(P, t), v = clamp((left(P, t - .02) - r) / .02, 0, 40), u = t - P.td, q = SEED[i];
  /* 기수。내려올 때 4도에서、닿을 때 꼬리바퀴까지 함께 닿는 각도로 */
  const c = Math.cos(REST), hx = d[0], hz = d[2], gw = high(x + hx * WHEEL[0] * c, z + hz * WHEEL[0] * c), gt = high(x + hx * SKID[0] * c, z + hz * SKID[0] * c), air = smooth(-u / 2.8), run = smooth(u / .3) * smooth(v / 5), at = P.hop.reduce((s, [a, T, h_]) => { const k = (u - a) / T; return k > 0 && k < 1 ? s + h_ * 6.5 * Math.sin(k * 2 * PI) : s; }, 0);
  let pit = lerp(REST + Math.atan2(gw - gt, 5.6), 4.2 * PI / 180, air) + at * PI / 180 + run * (.0055 * Math.sin(r * .93 + q) + .0038 * Math.sin(r * 2.17 + q * 3)); const stop = t - P.td - P.run + 1.1; if (stop > 0) pit -= .013 * Math.exp(-stop * 2.2) * Math.sin(stop * 6.2);
  /* 날개。오는 동안 조금씩 고치고、구르는 동안 땅을 따라 기운다 */
  const lx = -hz, lz = hx, ga = high(x + lx * .92, z + lz * .92), gb = high(x - lx * .92, z - lz * .92); let rol = smooth(-u / 1.2) * (.034 * Math.sin(t * 1.55 + q) + .016 * Math.sin(t * 3.3 + q * 2)) - (1 - air) * Math.atan2(ga - gb, 1.84) * smooth(u / .2) + run * (.010 * Math.sin(r * .71 + q * 2) + .007 * Math.sin(r * 1.63 + q)) + (P.hop.length > 1 ? .055 * Math.exp(-Math.max(0, u) * 1.5) * Math.sin(Math.max(0, u) * 4.4) : 0); if (Math.abs(side(P, r + 400)) > 1 && u < 0) rol += -.20 * smooth((-u - 1.0) / 3) * smooth((6.5 + u) / 3);
  const cp = Math.cos(pit), sp = Math.sin(pit), n = [d[0] * cp, sp, d[2] * cp], y = gw + h - (WHEEL[0] * sp + WHEEL[1] * cp) + run * (.011 * Math.sin(r * 1.27 + q) + .007 * Math.sin(r * 2.9 + q * 2)) - .012;
  return { p: [x - 0 * hx, y, z], n, rol, v, h, r, u };
}

/* ---------- 발동기 ---------- */
/* 1초에 도는 수。내려올 때는 바람에 돌고、구를 때는 낮게 돌다가、끄면 몇 번 걸리면서 멎는다 */
const offAt = i => i === 2 ? S.cut || 1e9 : PLAN[i].off;
const turns = (i, t) => { const P = PLAN[i], u = t - offAt(i), b = lerp(10.2, 13.5, smooth((P.td - t) / 2.5)) + .25 * Math.sin(t * 2.1 + i * 2); return u < 0 ? b : Math.max(0, b * Math.exp(-u / .62) - .42 * u); };
function prop(s, i, dt) {
  const c = craft[s.o.slot]; if (!c) return; if (s.c !== c) { s.c = c; s.b = null; c.root.traverse(o => { if (o.isMesh && o.userData.node === 'blades') s.b = o; }); }
  const w = turns(i, S.t), u = S.t - offAt(i); s.a += w * 2 * PI * dt; if (w <= .01 && u > 0) { if (!s.z) { s.z = S.t; } const k = S.t - s.z; s.kick = .30 * Math.exp(-k * 3.4) * Math.sin(k * 9.5); } const A = s.a - (s.kick || 0), d = smooth((w - 2.2) / 5.0);
  c.spin_ = A; if (c.disc?.uA) c.disc.uA.value = d; if (s.b) { s.b.visible = w < 9; s.b.rotation.x = A; }
}

/* ---------- 그림자 ---------- */
/* 해에서 본 기체의 모양을 한 대에 한 장씩。풀밭의 점에서 해 쪽으로 따라가 읽는다 */
const RAD = 6.9, SIZE_ = () => few ? 256 : 512;
function dark() {
  const n = SIZE_(), sc = new THREE.Scene(), cm = new THREE.OrthographicCamera(-RAD, RAD, RAD, -RAD, 0, 40), white = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, toneMapped: false }), rt = [0, 1, 2].map(() => new THREE.WebGLRenderTarget(n, n, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter })), g = new THREE.Group(); g.matrixAutoUpdate = false; sc.add(g); sh = { sc, cm, white, rt, g, n };
}
function shape(c, a) { sh.g.clear(); c.root.traverse(o => { if (!o.isMesh || !o.userData.node || o.userData.node === 'glass') return; const bl = o.userData.node === 'blades'; if (bl && !o.visible) return; const m = new THREE.Mesh(o.geometry === c.bare ? c.kit.geo.main : o.geometry, sh.white); m.matrixAutoUpdate = false; if (bl) m.matrix.makeRotationX(a); else if (o.parent !== c.root) m.matrix.makeTranslation(o.parent.position.x + o.position.x, o.parent.position.y + o.position.y, o.parent.position.z + o.position.z); m.frustumCulled = false; sh.g.add(m); }); }
const VA = new THREE.Vector3(), VB = new THREE.Vector3(), VC = new THREE.Vector3();
function shadeOf(s, i) {
  const c = craft[s.o.slot], P = U.uP.value[i]; if (!c || s.o.sunk) { P.w = 0; return; } const o = s.o, L = airU.uSun.value, p = o.pos, n = o.nose, u = o.u, r = cross(n, u); P.set(...p, 1); U.uQ.value[i].set(...norm([n[0], 0, n[2]]).filter((_, k) => k !== 1), smooth(1 - (p[1] - O[1] - 1.6) / 4.2), 0);
  if (s.still && s.drawn > 3) return; s.drawn = s.still ? (s.drawn || 0) + 1 : 0; shape(c, s.a - (s.kick || 0)); sh.g.matrix.makeBasis(VA.set(...n), VB.set(...u), VC.set(...r)).setPosition(...p); sh.g.matrixWorldNeedsUpdate = true;
  sh.cm.up.set(0, 1, 0); sh.cm.position.set(p[0] + L.x * 18, p[1] + L.y * 18, p[2] + L.z * 18); sh.cm.lookAt(...p); sh.cm.updateMatrixWorld(true); const e = sh.cm.matrixWorld.elements; U.uR.value.set(e[0], e[1], e[2]); U.uV.value.set(e[4], e[5], e[6]);
  const old = renderer.getRenderTarget(), auto = renderer.autoClear, col = renderer.getClearColor(new THREE.Color()), al = renderer.getClearAlpha(), sm = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false; renderer.setRenderTarget(sh.rt[i]); renderer.setClearColor(0, 1); renderer.clear(true, false, false); renderer.autoClear = false; renderer.render(sh.sc, sh.cm); renderer.setRenderTarget(old); renderer.autoClear = auto; renderer.setClearColor(col, al); renderer.shadowMap.autoUpdate = sm;
}
const SHADE = `uniform sampler2D uS0,uS1,uS2; uniform vec4 uP[3],uQ[3]; uniform vec3 uR,uV; uniform float uN;
  float one(sampler2D t,vec4 P,vec3 W,float more){ if(P.w<=0.) return 0.; vec3 q=W-P.xyz; float l=dot(q,uSun); vec2 u=vec2(dot(q,uR),dot(q,uV))/${RAD.toFixed(1)}; if(max(abs(u.x),abs(u.y))>1.) return 0.; float d=max(-l,0.),b=(d*.0085+more)*uN/${(RAD * 2).toFixed(1)}; return textureLod(t,u*.5+.5,log2(1.+b)).r*smoothstep(1.4,-.5,l)*(1.-.35*smoothstep(20.,75.,d)); }
  float darkAt(vec3 W,float more){ return 1.-(1.-one(uS0,uP[0],W,more))*(1.-one(uS1,uP[1],W,more))*(1.-one(uS2,uP[2],W,more)); }
  float under(vec3 W){ float k=1.; for(int i=0;i<3;i++){ if(uP[i].w<=0.) continue; vec2 q=W.xz-uP[i].xz,f=uQ[i].xy; float a=dot(q,f),b=abs(dot(q,vec2(-f.y,f.x))); k*=1.-uQ[i].z*max(.62*smoothstep(2.6,.3,abs(a-.05))*smoothstep(6.4,4.2,b),.46*smoothstep(1.5,.1,b)*smoothstep(6.4,4.2,abs(a+1.6))); } return k; }`;

/* ---------- 구운 판 ---------- */
const VQ = 'varying vec2 vN; void main(){ vN=position.xy; gl_Position=vec4(position.xy,.5,1.); }', HOOK = (r, s, c) => { const P = c.projectionMatrix.elements, e = c.matrixWorld.elements; U.uInv.value.copy(c.projectionMatrixInverse); U.uRot.value.setFromMatrix4(c.matrixWorld); U.uFwd.value.set(-e[8], -e[9], -e[10]); U.uPj.value.set(-P[10], P[14]); };
const RAY = `uniform vec2 uTan,uPj; uniform mat4 uInv; uniform mat3 uRot,uPl; uniform vec3 uFwd; varying vec2 vN;`, AIM = 'vec4 q=uInv*vec4(vN,1.,1.); vec3 d=normalize(uRot*(q.xyz/q.w)),p=uPl*d; if(p.z<=0.) discard; vec2 u=p.xy/p.z/uTan*vec2(.5,-.5)+.5;';
function board() {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); const two = [0, 1].map(edge => {
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: !edge, depthTest: true, depthFunc: THREE.AlwaysDepth, uniforms: U, vertexShader: VQ, fragmentShader: `uniform sampler2D uC,uL,uD; ${RAY} ${SKY_GLSL} ${SHADE}
      void main(){ ${AIM} if(u.x<0.||u.y<0.||u.x>1.||u.y>1.) discard; vec3 D=texture2D(uD,u).rgb; if(${edge ? 'D.b<.012||D.b>.5' : 'D.b<=.5'}) discard; float z=D.r<.992?2.*pow(80.,D.r):2.*pow(2000.,D.g); vec3 W=cameraPosition+d*(z/p.z);
        vec3 k=pow(texture2D(uC,u).rgb,vec3(2.2))*${GAIN.c.toFixed(3)},l=pow(texture2D(uL,u).rgb,vec3(2.2))*${GAIN.l.toFixed(3)}; 
        /* 焼いた奥行きは目が粗く、低い日の影が点々と崩れる。地面の画素は、視線と平らな地面の交わる所で影を読む */ float zg=d.y<-.0005?(cameraPosition.y-${(O[1] + .06).toFixed(2)})/-d.y*p.z:1e6; vec3 G=abs(z-zg)<.28*zg?cameraPosition+d*(zg/p.z):W;
        float s=darkAt(G,.10); vec3 c=l*(1.-.97*s)+k*under(G);
        vec3 T,H; airTo(W,T,H); gl_FragColor=vec4(c*T+H,D.b); gl_FragDepth=(uPj.x+uPj.y/dot(W-cameraPosition,uFwd))*.5+.5; }` });
    const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = -5 + edge * .1; o.onBeforeRender = HOOK; return o; }); two[0].add(two[1]);
  /* 바로 앞의 풀과 민들레。飛行機のあとに重ねる */
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: U, vertexShader: VQ, fragmentShader: `uniform sampler2D uFc,uFd; uniform float uT; ${RAY} ${SKY_GLSL} ${SHADE}
      void main(){ ${AIM} if(u.x<0.||u.y<0.||u.x>1.||u.y>1.) discard; float w=texture2D(uFd,u).r; w*=w; float b=.55+.30*sin(uT*.53+1.)+.22*sin(uT*1.21+u.x*3.)+.12*sin(uT*2.3+u.x*9.); u.x+=w*(.0016*b*sin(uT*1.45+u.x*9.)+.0008*sin(uT*2.7+u.x*31.+u.y*7.)+.0011*(b-.55)); u.y+=w*.0005*sin(uT*1.9+u.x*17.);
        float a=texture2D(uFd,u).b; if(a<.004) discard; vec3 c=pow(texture2D(uFc,u).rgb,vec3(2.2))*${GAIN.f.toFixed(3)},W=cameraPosition+d*(1.9/p.z); c*=1.-.72*darkAt(W,.25); gl_FragColor=vec4(c*a,a); }` });
  const f = new THREE.Mesh(g, m); f.frustumCulled = false; f.renderOrder = 9; f.onBeforeRender = HOOK; f.visible = false; return [two[0], f];
}
function fit() { const ty = Math.tan(FOV * PI / 360), k = Math.cos(PIT), f = turn_(0, Math.sin(PIT), k), r = norm(cross(f, UP)), u = cross(r, f); U.uTan.value.set(ty * ASP, ty); U.uPl.value.set(...r, ...u, ...f); }

/* ---------- 떠다니는 것。홀씨와 하루살이 ---------- */
const N_ = 34;
function motes() {
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const mk = (k, n) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(N_ * n), n); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); return a; }, P = mk('aP', 4), Q = mk('aQ', 4);
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { ...airU, ...fx.deep }, vertexShader: 'attribute vec4 aP,aQ; varying vec2 vU; varying vec4 vQ; varying float vZ; void main(){ vU=position.xy; vQ=aQ; vec4 v=viewMatrix*vec4(aP.xyz,1.); v.xy+=position.xy*aP.w; vZ=-v.z; gl_Position=projectionMatrix*v; }',
    fragmentShader: `uniform highp sampler2D uDepth; uniform vec2 uNF,uInv; varying vec2 vU; varying vec4 vQ; varying float vZ; ${SKY_GLSL}
      void main(){ float d=texture2D(uDepth,gl_FragCoord.xy*uInv).r,z=d>=1.?1e6:(uNF.x*uNF.y)/((uNF.y-uNF.x)*(1.-d)+uNF.x); if(z<vZ-.05) discard; float r=length(vU),a; if(r>1.) discard;
        if(vQ.x<.5){ float t=atan(vU.y,vU.x)+vQ.y; float ray=pow(abs(cos(t*7.)),6.)*.7+.3; a=mix((exp(-r*r*26.)*1.4+ray*.42*smoothstep(1.,.15,r))*smoothstep(1.,.8,r),smoothstep(1.,.72,r)*.34,vQ.z); } else a=exp(-r*r*5.)*.9;
        a*=vQ.w; vec3 c=(uSunE*.085+uSkyE*.22)*mix(1.,1.7,step(.5,vQ.x)); gl_FragColor=vec4(c*a,a*.55); }` });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 10; o.visible = false; return { mesh: o, P, Q, L: [] };
}
function scatter() { const R = rand, L = bits_.L = []; for (let i = 0; i < N_; i++) L.push(i < 11 ? { k: 0, p: [R(-3.2, 3.4), R(.7, 2.3), R(2.2, 9)], v: R(.10, .26), a: R(0, 6), w: R(.4, .9), s: R(.016, .024), q: 0 } : { k: 1, c: i % 2 ? [-3.1, 1.75, 7.5] : [2.5, 1.45, 5.6], a: R(0, 6.28), b: R(0, 6.28), w: R(1.6, 3.4), s: R(.0045, .0075), r: R(.12, .42) }); }
function float_(t, dt) {
  let n = 0; for (const b of bits_.L) { let p, soft_ = 0, a = 1; if (!b.k) { b.p[0] += (b.v + .05 * Math.sin(t * .7 + b.a)) * dt; b.p[1] += (.035 * Math.sin(t * b.w + b.a) + .008) * dt; b.p[2] -= .05 * dt; if (b.p[0] > b.p[2] * .8 + .6 || b.p[2] < 1.4) { b.p = [-(rand(3, 8) * .78 + .6), rand(.7, 2.2), rand(3, 9)]; } p = b.p; soft_ = smooth((3.4 - p[2]) / 1.6); a = .95; } else { const j = t * b.w; p = [b.c[0] + b.r * (Math.sin(j + b.a) + .5 * Math.sin(j * 2.7 + b.b)), b.c[1] + b.r * .9 * (Math.sin(j * 1.31 + b.b) + .45 * Math.sin(j * 3.1 + b.a)) + .1 * Math.sin(t * .5), b.c[2] + b.r * Math.cos(j * .9 + b.a)]; a = .8; }
    bits_.P.setXYZW(n, ...world_(...p), b.s * (1 + soft_ * 1.1)); bits_.Q.setXYZW(n, b.k, b.a + t * .3, soft_, a); n++; }
  bits_.mesh.geometry.instanceCount = n; bits_.P.needsUpdate = bits_.Q.needsUpdate = true;
}

/* ---------- 불러오기 ---------- */
function build() {
  if (group) return; dark(); U = { ...airU, uC: V_(null), uL: V_(null), uD: V_(null), uFc: V_(null), uFd: V_(null), uTan: V_(new THREE.Vector2()), uInv: V_(new THREE.Matrix4()), uRot: V_(new THREE.Matrix3()), uPl: V_(new THREE.Matrix3()), uFwd: V_(new THREE.Vector3()), uPj: V_(new THREE.Vector2()), uT: V_(0), uS0: V_(sh.rt[0].texture), uS1: V_(sh.rt[1].texture), uS2: V_(sh.rt[2].texture), uP: V_([0, 1, 2].map(() => new THREE.Vector4())), uQ: V_([0, 1, 2].map(() => new THREE.Vector4())), uR: V_(new THREE.Vector3(1, 0, 0)), uV: V_(new THREE.Vector3(0, 1, 0)), uN: V_(sh.n) };
  group = new THREE.Group(); group.userData.land = 1; const [a, b] = board(); group.add(a); fore = b; bits_ = motes(); fxScene.add(fore, bits_.mesh); group.visible = false; fit();
}
const ready = () => going || (going = (async () => {
  const pic = (n, o) => fetchFile('war/' + n).then(b => PLATE.lift(b, o)), q = few ? 2 : 4; build(); FOLEY.dusk(); await REALM.load(REALM_); await needKit('ki9');
  const [c, l, d, a, b] = await Promise.all([pic('pl_strip44_c.webp', { aniso: q }), pic('pl_strip44_l.webp', { aniso: q }), pic('pl_strip44_d.webp', { raw: true, near: true }), pic('pl_fore44_c.webp', { aniso: 1 }), pic('pl_fore44_d.webp', { raw: true })]); U.uC.value = c; U.uL.value = l; U.uD.value = d; U.uFc.value = a; U.uFd.value = b;
})().catch(e => { going = null; throw e; }));

/* ---------- 진행 ---------- */
function put_(s, i, dt) {
  const o = s.o, q = poseAt(i, S.t); o.pos = world_(...q.p); o.nose = turn_(...q.n); o.f = norm(turn_(q.n[0], q.h > .02 ? -.05 : 0, q.n[2])); o.u = o.cu = norm(spin(flat(UP, o.nose), o.nose, q.rol)); o.V = q.v; o.pin = 1; o.w = clamp(-q.rol * 9, -1.6, 1.6) + (q.u > 0 && q.v > 3 ? .5 * Math.sin(S.t * 2.6 + i) : 0); o.n = 1 + (o.p.nMax - 1) * (q.u > -2.4 ? .25 + .6 * smooth((q.u + 2.4) / 2.4) * (offAt(i) < S.t ? .35 : 1) : .12); o.aoa = 0; o.stall = 0; o.shake = 0; o.thr = 0; o.trigger = o.firing = false; o.ground = O[1] - 1; s.q = q; s.still = q.v < .02 && turns(i, S.t) <= .01 && S.t - (s.z || S.t) > 1.8; trails[o.slot] = []; paths[o.slot] = [];
  prop(s, i, dt);
  /* 바퀴가 닿을 때의 흙먼지。해를 등지고 뜬 먼지라 금빛이다 */
  if (!s.hit && q.u >= 0) { s.hit = 1; s.gone = S.t; dust(s, 9, .30); } else if (s.hit && q.h > .03) s.up = 1; else if (s.up && q.h < .01) { s.up = 0; dust(s, 6, .22); } if (s.hit && q.v > 5 && q.h < .02 && (s.dt -= dt) < 0) { s.dt = .10 + .9 / q.v; dust(s, 1, .10 * smooth(q.v / 20)); }
  if (S.t > offAt(i) && !s.puff) { s.puff = 1; for (let k = 0; k < 5; k++) smoke(s, k); }
}
const warm = (a, b) => { const L = airU.uSunE.value, K = airU.uSkyE.value; return [0, 1, 2].map(j => L.getComponent(j) * a + K.getComponent(j) * b); };
function dust(s, n, a) { const o = s.o, r = cross(o.nose, o.u); for (let k = 0; k < n; k++) { const e = k % 2 ? .95 : -.95, p = add(add(o.pos, mul(o.nose, WHEEL[0] - .3 - rand(0, .8))), add(mul(r, e + rand(-.2, .2)), [0, WHEEL[1] + .12, 0])); bit({ p, v: add(mul(horiz(o.nose), o.V * rand(.05, .28)), [rand(-.6, .6), rand(.25, 1.0), rand(-.6, .6)]), r: rand(.22, .5), grow: rand(.7, 1.5), life: rand(1.2, 2.6), rise: .10, col: warm(.052, .30), a, drag: 1.4, fall: 0 }); } }
function smoke(s, k) { const o = s.o, r = cross(o.nose, o.u), p = add(add(o.pos, mul(o.nose, 1.1 - k * .12)), add(mul(r, .42), [0, -.55, 0])); bit({ p, v: add(mul(o.nose, -.5 - k * .15), [rand(-.1, .1), rand(.10, .35), rand(-.1, .1)]), r: rand(.10, .18), grow: rand(.35, .6), life: rand(1.6, 2.8), rise: .16, col: warm(.030, .42), a: .16, drag: 1.0, fall: 0 }); }
function enter() {
  const w = fight, pick = [w.foe, w.ds || w.us?.find(o => o !== w.me), w.me], L = pick.filter((o, i) => o && pick.indexOf(o) === i); Object.assign(S, { on: true, t: 0, cut: 0, asked: 0, idle: null, end: 0 }); REALM.show(REALM_); scene.add(group); group.visible = fore.visible = bits_.mesh.visible = true; bits.length = 0; scatter(); ships = L.map(o => ({ o, a: rand(0, 6), dt: 0 }));
  ships.forEach((s, i) => { const o = s.o; o.sunk = false; o.unseen = 0; o.alive = true; o.hp = 100; o.fire = 0; o.smoke_ = 0; o.took = {}; o.wreck = null; for (const f in o.fit) o.fit[f] = 1; o.rail = { fly() {} }; put_(s, i, 0); SCENE.fresh(o); }); rest_ = w.all.filter(o => !L.includes(o)); for (const o of rest_) o.sunk = true; w.shots.length = 0; FOLEY.landing(); post.cut();
}
function kill() { if (S.cut || !S.on) return; S.cut = S.t; WAR.hide('cut'); FOLEY.shut(); }
function step(dt) {
  S.t += dt; const t = S.t; U.uT.value = t; ships.forEach((s, i) => put_(s, i, dt)); ships.forEach(shadeOf); for (const o of rest_) o.sunk = true; fight.shots.length = 0; float_(t, dt);
  if (!S.asked && t > ASK) { S.asked = 1; WAR.btn('cut', '시동 끄기', { icon: 'prop', at: 'mid', key: 'KeyR', go: kill }); } if (!S.cut && t > PLAN[2].off) kill();
}
const over = () => S.cut > 0 && S.t > S.cut + TAIL + 1.9;
function cam_() { const A = W / H, ty = Math.tan(FOV * PI / 360) * .988, tx = ty * ASP, half = Math.min(ty, tx / A), k = Math.cos(PIT); cam.pit = 0; CX = W / 2; CY = H * .5; view.look = 0; view.shake = 0; view.f = turn_(0, Math.sin(PIT), k); view.u = UP; view.fov = 2 * Math.atan(half) * 180 / PI; aimCamera(world_(...C), view.f, UP, view.fov, true); return true; }
/* 이름은 내려오는 동안만。始めと終わりの暗転は、画の上から塗る */
function mark() {
  const t = S.t, on = (a, b) => smooth((t - a) / .6) * (1 - smooth((t - b) / .7)); if (ships[0]) WAR.tag({ o: ships[0].o, s: '형', a: .95 * on(1.0, 4.6), on: 1 }); if (ships[1] && ships.length > 2) WAR.tag({ o: ships[1].o, s: '덕수', a: .95 * on(4.9, 8.6), on: 1 });
  const a = Math.max(1 - smooth((t - .15) / 1.2), S.cut ? smooth((t - S.cut - TAIL) / 1.7) : 0); if (a > 0) { g.globalAlpha = a; g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
}
function leave() {
  S.on = false; WAR.hide('cut'); for (const s of ships) { const c = s.c; if (c) { c.spin_ = undefined; if (c.disc?.uA) c.disc.uA.value = 1; if (s.b) { s.b.visible = false; s.b.rotation.x = 0; } } /* 멈춘 채로 두면 다음 계산에서 값이 깨진다。하늘에 되돌려 둔다 */ const o = s.o; o.pin = 0; o.rail = null; o.pos = world_(-60 * ships.indexOf(s), 900, 400); o.f = o.nose = F.slice(); o.u = o.cu = [0, 1, 0]; o.V = 55; o.n = 1; o.w = 0; } ships = []; group.visible = fore.visible = bits_.mesh.visible = false; scene.remove(group); REALM.off(); post.cut();
}
return { S, PLAN, poseAt, turns, high, ready, enter, step, cam: cam_, mark, over, leave, kill, get group() { return group; }, get U() { return U; } };
})();
