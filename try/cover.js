'use strict';
/* ==================================================================
   表紙と画面の行き来。表紙は真上から見た空。自機が題 CHECK SIX の I の字になり、その真後ろ(6時方向)に敵が付いている
   大きく見せるのは4つだけ(싱글플레이、멀티플레이、훈련、임무)。싱글플레이 と멀티플레이 を押すと、同じ所がその中身の一覧に替わる
   page: 'cover' 表紙、'free' 自由対戦、'duty' 任務(duty.js)
   ================================================================== */
/* 副題。字を決めるのはここだけ。1つ目の語は機体の左、2つ目は右に分かれ、外の端が CHECK の端にそろう。替えたら tools/pics.py で絵も撮り直す */
const SUBTITLE = 'KOREAN SKIES';
let page = 'cover';
/* 画面の px。w, h の画面を基準に、その場の画面へ縮める。x: 軸の横の位置(割合)  y: 自機の真ん中  cap: S と X の高さ  gap: 軸から字までの隙間  top: CHECK までの隙間  len: 自機の長さ  foe: 敵までの隔たり
   sub: 副題の [SIX からの隙間, 字の高さ]  track: その字の間の [最小, 最大](字の高さを1として) */
const COVER = {
  tall: { w: 390, h: 760, x: .5, y: 247, cap: 198, gap: 30, top: 23, len: 230, foe: 226, sub: [22, 21], track: [.06, .22] },
  wide: { w: 1280, h: 720, x: .67, y: 306, cap: 250, gap: 38, top: 28, len: 290, foe: 308, sub: [27, 27], track: [.06, .22] }
};
const LANE = { x: 4000, z: -500, R: 4000, y: 5150, v: 78, a: 5.37, fov: 22 };      // 大きな円を描いて飛ぶ。景色と日の向きがゆっくり回っていく
const COVER_T = 41.4;                          // 読み込み中の絵(poster)と同じ瞬間から始める
let title = null;
/* 題を、機体の少し下に寝かせて置く */
function layTitle(C, k, at, m, B) {
  if (!title) { title = { S: flatWord('S'), X: flatWord('X'), C: flatWord('CHECK') }; for (const q in title) scene.add(title[q]); } const { S, X } = title, cap = C.cap * k, g_ = C.gap * k, wide = g_ * 2 + (S.x1 - S.x0 + X.x1 - X.x0) * cap, c2 = wide / (title.C.x1 - title.C.x0), show = !document.body.classList.contains('riding');
  const r = B ? B.r : view.r, up = B ? B.up : view.up, f = B ? B.fwd : view.fwd, z = B?.slide || 0, put = (o, x, y, h) => { o.visible = show; o.scale.setScalar(h * m); o.position.fromArray(at(x, y)); M4.makeBasis(new THREE.Vector3(...r), new THREE.Vector3(...up), new THREE.Vector3(...mul(f, -1))); o.quaternion.setFromRotationMatrix(M4); };      // B: 自機に付いて行く向き。slide は、字が両脇から滑り込む分
  put(S, -g_ - S.x1 * cap - z, -cap / 2, cap); put(X, g_ - X.x0 * cap + z, -cap / 2, cap); put(title.C, -g_ - (S.x1 - S.x0) * cap - title.C.x0 * c2, cap / 2 + C.top * k + z * .6, c2);
}
/* 副題。字の間はどちらの語も同じにし、きつい方の語が、上の字(S か X)の幅にちょうど入るまで開く(track の範囲で)。それでも入らなければ字を縮める */
let under = null; function laySub(C, k, at, m) {
  const { S, X } = title, room = [S.x1 - S.x0, X.x1 - X.x0].map(v => v * C.cap), L = SUBTITLE.split(' ');
  if (under?.C !== C) {
    if (under) for (const o of under.L) { scene.remove(o); o.geometry.dispose(); } const w = L.map(s => { const o = flatWord(s); return o.x1 - o.x0; }), n = L.map(s => s.length - 1), h = Math.min(C.sub[1], ...room.map((r, i) => r / (w[i] + n[i] * C.track[0]))), t = clamp(Math.min(...room.map((r, i) => (r / h - w[i]) / n[i])), ...C.track);
    under = { C, h, L: L.map(s => { const o = flatWord(s, t); scene.add(o); return o; }) };
  }
  const h = under.h * k; under.L.forEach((o, i) => { o.visible = title.S.visible; o.scale.setScalar(h * m); o.position.fromArray(at(i ? (C.gap + room[1]) * k - o.x1 * h : -(C.gap + room[0]) * k - o.x0 * h, -(C.cap / 2 + C.sub[0]) * k - h)); o.quaternion.copy(title.S.quaternion); });
}
const hideTitle = () => { if (title && title.S.parent) for (const q in title) title[q].visible = false; if (under) for (const o of under.L) o.visible = false; };
function coverScene(dt) {
  if (!craft.me || !craft.foe) return; const t = calm.matches ? COVER_T : clock, C = W < H * .85 ? COVER.tall : COVER.wide, k = Math.min(W / C.w, H / C.h), L = LANE, a = L.a + (t - COVER_T) * L.v / L.R, n = [-Math.sin(a), 0, Math.cos(a)], tan = Math.tan(L.fov * PI / 360) * H / (C.h * k), fov = Math.atan(tan) * 360 / PI, P = AIRCRAFT[craft.me.id], D = H * P.len / (C.len * k * 2 * tan), px = d => 2 * d * tan / H;
  CX = C === COVER.wide && W < 620 ? W - 158 : W * C.x; CY = C.y * k; view.f = [0, -1, 0]; view.u = n; view.shake = 0; view.fov = fov; cam.pit = 0; aimCamera([L.x + Math.cos(a) * L.R, L.y, L.z + Math.sin(a) * L.R], view.f, n, fov, true);      // 画角は、基準より余った高さの分だけ広げる。景色も題も同じ割合で縮むので、どの縦横比でも、読み込み中の絵(poster)とそっくり重なる
  const at = (x, y, d) => add(view.pos, add(add(mul(view.r, x * px(d)), mul(view.up, y * px(d))), mul(view.fwd, d))), low = D + 1.7, back = D * 1.22; for (const s of ['m2', 'm3', 'm4', 'f2', 'f3', 'f4']) if (craft[s]) craft[s].root.visible = false; for (const s of ['me', 'foe']) stores(s, prefs.arms ? LOADOUT[craft[s].id]?.n : -1);
  const pose = (side, p, yaw, roll) => { const v = seen[side], c = craft[side]; setSeat(c, false); v.pos = p; v.n = norm(add(n, mul(view.r, yaw))); v.u = spin(UP, v.n, roll); v.r = cross(v.n, v.u); c.root.visible = true; c.root.scale.setScalar(1); c.root.position.fromArray(p); orient(c.root, v.n, v.u, v.r); c.surfaces(.1, roll, 0, .1); if (c.disc) c.disc.uT.value = t * 23; };
  const w = calm.matches ? 0 : 1, sway = Math.sin(t * .47) * w; pose('me', at(sway * 1.6 * k, Math.sin(t * .31) * 1.5 * k * w, D), 0, .05 + sway * .07); pose('foe', at((Math.sin(t * .39 + 1.1) * 9 * w) * k, -(C.foe + Math.sin(t * .27) * 7 * w) * k, back), Math.cos(t * .39 + 1.1) * .02 * w, -.04 + Math.sin(t * .39 + 2.4) * .16 * w);
  layTitle(C, k, (x, y) => at(x, y, low), px(low)); laySub(C, k, (x, y) => at(x, y, low), px(low)); world.update(camera, dt); light(seen.me.pos); fx.begin(); fx.px.value = pxSize(); fx.eye = view.pos; fx.fwd = view.fwd; for (const s of ['me', 'foe']) jets({ type: craft[s].id }, seen[s], s === 'me' ? .82 : 1); tracers(t); moveBits(dt, fx); fx.end();
}
/* 敵の曳光弾。3秒あまりに1度の連射が、自機の脇を抜けていく */
function tracers(t) {
  const v = seen.foe, R = AIRCRAFT[craft.foe.id].guns, G = R[0].at, beat = (t - COVER_T + 340.40) % 3.4; if (calm.matches) return; const far = 1.1 * len(sub(seen.me.pos, v.pos)), aim = add(mul(v.n, 1), mul(v.r, Math.floor((t - COVER_T + 340.4) / 3.4) % 2 ? .050 : -.050)), d = norm(aim);
  for (let i = 0; i < 9; i++) { const q = beat - i * .075; if (q < 0 || q > 1.2) continue; const s = q * 150; if (s > far * 5) continue; const a = add(local(v, [G[0] + 1.5, G[1], G[2] * (i % 2 ? 1 : -1)]), mul(d, s)); fx.streak(mad(a, d, -4.6), a, .10, 0, [1, .26, .10], .95); }
  if (beat < .72 && Math.sin(t * 95) > -.2) for (const s of [-1, 1]) fx.puff(local(v, [G[0] + 1.4, G[1], G[2] * s]), .5, 0, 0, [1, .62, .25], .8, 1, 1);
}

/* ---------- 画面の行き来 ---------- */
function goPage(p) {
  PAINTS.page(p);                               // 塗装の画面(paintui.js)
  if (!SLIM && p !== 'free') SOLO.off(true); page = p; if (!SLIM && p !== 'meet') PICK.leave(); if (p !== 'duty') { GROUND.unview(); convoy([]); if (p !== 'meet') { handBack(); if (mode === 'menu') sameHour(); } }      // 멀티플레이の間は、맵の時刻と天気を借りたまま
  for (const [id, q] of [['cover', 'cover'], ['hang', 'free'], ['ops', 'duty'], ['meet', 'meet']]) if ($(id)) $(id).hidden = p !== q; document.body.classList.toggle('on-meet', p === 'meet' || p === 'free'); document.body.classList.toggle('on-cover', p === 'cover'); document.body.classList.toggle('on-ops', p === 'duty'); dirty = true; if (mode === 'menu') { if (p !== 'duty') fleet(crewNow()); fit(); } if (p === 'free') FREE.show(); if (!SLIM) MEDPAGE.page(p);
  const b = p === 'cover' ? firstOf() : p === 'free' ? $('hgGo') : null; if (mode === 'menu' && b && !touch) b.focus({ preventScroll: true });
}
const stageScene = dt => { hideTitle(); if (year3?.rel) standYear();      // 出撃の始めに空へ立てた年が残っていたら片付ける
  return page === 'cover' ? coverScene(dt) : page === 'duty' ? dutyScene(dt) : page === 'free' && prefs.goal !== 'air' ? FREE.scene(dt) : (GROUND.unview(), page === 'paint' ? PAINTS.scene(dt) : PICK.scene(dt)); };
/* 暗く落ちた瞬間に中身を替え、次のコマが描けてから明ける */
let swiping = 0; function swipe(f) { if (calm.matches || document.hidden) return f(); if (swiping) return; const b = $('swipe'), end = () => { if (!swiping) return; b.className = ''; swiping = 0; }; swiping = 1; b.className = 'in'; setTimeout(() => { try { f(); } finally { requestAnimationFrame(() => requestAnimationFrame(end)); setTimeout(end, 900); } }, 170); }

/* ---------- 表紙の一覧 ---------- */
/* main 4つの入口  solo 싱글플레이の中身  multi 멀티플레이の中身。よその画面から表紙へ戻った時は、入った時の一覧のまま */
const DECKS = { main: 'cvMain', solo: 'cvSoloList', multi: 'cvMultiList' }; let deck = 'main';
const firstOf = () => $(DECKS[deck])?.querySelector('button') || $('cvRun');
function openDeck(k) {
  const e = $(DECKS[k]), back = k === 'main', was = deck; deck = k; for (const q in DECKS) $(DECKS[q]).hidden = q !== k; e.classList.remove('in', 'out'); void e.offsetWidth; e.classList.add(back ? 'out' : 'in'); $('cvBack').hidden = back; $('cvBackName').textContent = back ? '' : $t(k === 'solo' ? 'html_125' : 'html_39'); coverRun();
  if (!touch) (back ? $(was === 'multi' ? 'cvMulti' : 'cvSolo') : firstOf()).focus({ preventScroll: true });
}
if (!SLIM) {
  $('cvSolo').onclick = () => { wake(); openDeck('solo'); warmEra(ERAS[0], [ERAS[0].me, ...ERAS[0].mix[0]]); { const q = DAILY.plan(DAILY.today()); warmEra({ ...ERAS[q.era || 0], hour: q.hour }, [q.ride]); } }; $('cvMulti').onclick = () => { wake(); openDeck('multi'); }; $('cvBack').onclick = () => openDeck('main');
  $('cvFree').onclick = () => swipe(() => goPage('free')); $('cvTrain').onclick = () => swipe(openDrill); 
}
