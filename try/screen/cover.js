'use strict';
/* ==================================================================
   表紙の一覧と、画面の行き来。題と空は front.js
   大きく見せるのは4つだけ(싱글플레이、멀티플레이、훈련、임무)。싱글플레이 と멀티플레이 を押すと、同じ所がその中身の一覧に替わる
   page: 'cover' 表紙、'free' 自由対戦、'duty' 任務(duty.js)
   ================================================================== */
/* 副題。字を決めるのはここだけ。CHECK の上に立つ。替えたら tools/pics.py で絵も撮り直す */
const SUBTITLE = 'KOREAN SKIES';
let page = 'cover';

/* ---------- 真上から見た題 ---------- */
/* 自機が I の字になる、平たい題。비행 일지 の題の場面(cuts.js)と、ホーム画面の絵(tools/pics.py icons)で使う
   画面の px。w, h の画面を基準に、その場の画面へ縮める。x: 軸の横の位置(割合)  y: 自機の真ん中  cap: S と X の高さ  gap: 軸から字までの隙間  top: CHECK までの隙間  len: 自機の長さ  foe: 敵までの隔たり */
const COVER = {
  tall: { w: 390, h: 760, x: .5, y: 247, cap: 198, gap: 30, top: 23, len: 230, foe: 226 },
  wide: { w: 1280, h: 720, x: .67, y: 306, cap: 250, gap: 38, top: 28, len: 290, foe: 308 }
};
const LANE = { x: 4000, z: -500, R: 4000, y: 5150, a: 5.37, fov: 22 };
const COVER_T = 41.4;                          // 読み込みが終わった時の時計
let title = null;
/* 題を、機体の少し下に寝かせて置く */
function layTitle(C, k, at, m, B) {
  if (!title) { title = { S: flatWord('S'), X: flatWord('X'), C: flatWord('CHECK') }; for (const q in title) scene.add(title[q]); } const { S, X } = title, cap = C.cap * k, g_ = C.gap * k, wide = g_ * 2 + (S.x1 - S.x0 + X.x1 - X.x0) * cap, c2 = wide / (title.C.x1 - title.C.x0), show = !document.body.classList.contains('riding');
  const r = B ? B.r : view.r, up = B ? B.up : view.up, f = B ? B.fwd : view.fwd, z = B?.slide || 0, put = (o, x, y, h) => { o.visible = show; o.scale.setScalar(h * m); o.position.fromArray(at(x, y)); M4.makeBasis(new THREE.Vector3(...r), new THREE.Vector3(...up), new THREE.Vector3(...mul(f, -1))); o.quaternion.setFromRotationMatrix(M4); };      // B: 自機に付いて行く向き。slide は、字が両脇から滑り込む分
  put(S, -g_ - S.x1 * cap - z, -cap / 2, cap); put(X, g_ - X.x0 * cap + z, -cap / 2, cap); put(title.C, -g_ - (S.x1 - S.x0) * cap - title.C.x0 * c2, cap / 2 + C.top * k + z * .6, c2);
}
const hideTitle = () => { if (title && title.S.parent) for (const q in title) title[q].visible = false; if (!SLIM) FRONT.hide(); };
function topScene(dt) {
  if (!craft.me || !craft.foe) return; const C = W < H * .85 ? COVER.tall : COVER.wide, k = Math.min(W / C.w, H / C.h), L = LANE, n = [-Math.sin(L.a), 0, Math.cos(L.a)], tan = Math.tan(L.fov * PI / 360) * H / (C.h * k), fov = Math.atan(tan) * 360 / PI, D = H * AIRCRAFT[craft.me.id].len / (C.len * k * 2 * tan), px = d => 2 * d * tan / H;
  CX = W * C.x; CY = C.y * k; view.f = [0, -1, 0]; view.u = n; view.shake = 0; view.fov = fov; cam.pit = 0; aimCamera([L.x + Math.cos(L.a) * L.R, L.y, L.z + Math.sin(L.a) * L.R], view.f, n, fov, true);
  const at = (x, y, d) => add(view.pos, add(add(mul(view.r, x * px(d)), mul(view.up, y * px(d))), mul(view.fwd, d))), low = D + 1.7; for (const s in craft) if (craft[s]) craft[s].root.visible = s === 'me' || s === 'foe'; for (const s of ['me', 'foe']) stores(s, prefs.arms ? LOADOUT[craft[s].id]?.n : -1);
  const pose = (side, p, roll) => { const v = seen[side], c = craft[side]; setSeat(c, false); v.pos = p; v.n = n; v.u = spin(UP, n, roll); v.r = cross(v.n, v.u); c.root.scale.setScalar(1); c.root.position.fromArray(p); orient(c.root, v.n, v.u, v.r); c.surfaces(.1, roll, 0, .1); if (c.disc) c.disc.uT.value = clock * 23; }; pose('me', at(0, 0, D), .05); pose('foe', at(0, -C.foe * k, D * 1.22), .06);
  layTitle(C, k, (x, y) => at(x, y, low), px(low)); world.update(camera, dt); light(seen.me.pos); fx.begin(); fx.px.value = pxSize(); fx.eye = view.pos; fx.fwd = view.fwd; for (const s of ['me', 'foe']) jets({ type: craft[s].id }, seen[s], s === 'me' ? .82 : 1); moveBits(dt, fx); fx.end();
}
/* 表紙の1コマ。비행 일지 では、読み込みの終わりに題と機体のシェーダーをそろえるために1度だけ通る。出撃の幕が閉じ切った後は描かない */
const coverScene = dt => SLIM ? topScene(dt) : coverOn && FRONT.draw(dt);

/* ---------- 画面の行き来 ---------- */
function goPage(p) {
  PAINTS.page(p);                               // 塗装の画面(paintui.js)
  if (!SLIM && p !== 'free') SOLO.off(true); page = p; if (!SLIM && p !== 'meet') PICK.leave(); if (p !== 'duty') { GROUND.unview(); convoy([]); if (p !== 'meet') { handBack(); if (mode === 'menu') queueMicrotask(sameHour); } }      // 멀티플레이の間は、맵の時刻と天気を借りたまま。空を合わせるのは、この後に続く用意(맵 を借りる所まで)が済んでから。空の作り直しを1度で済ませる
  for (const [id, q] of [['cover', 'cover'], ['hang', 'free'], ['ops', 'duty'], ['meet', 'meet']]) if ($(id)) $(id).hidden = p !== q; document.body.classList.toggle('on-meet', p === 'meet' || p === 'free'); document.body.classList.toggle('on-cover', p === 'cover'); document.body.classList.toggle('on-ops', p === 'duty'); dirty = true; if (mode === 'menu') { if (p !== 'duty') fleet(crewNow()); fit(); } if (p === 'free') FREE.show(); if (!SLIM) MEDPAGE.page(p);
  const b = p === 'cover' ? firstOf() : p === 'free' ? $('hgGo') : null; if (mode === 'menu' && b && !touch) b.focus({ preventScroll: true });
}
const stageScene = dt => { hideTitle(); if (year3?.rel) standYear();      // 出撃の始めに空へ立てた年が残っていたら片付ける
  return page === 'cover' ? coverScene(dt) : page === 'duty' ? dutyScene(dt) : page === 'free' && prefs.goal !== 'air' ? FREE.scene(dt) : (GROUND.unview(), page === 'paint' ? PAINTS.scene(dt) : PICK.scene(dt)); };
/* 暗く落ちた瞬間に中身を替え、次のコマが描けてから明ける。選んである機体がまだ届いていなければ、そろってから動く */
let swiping = 0, queued = 0; function swipe(f) {
  if (!craft.me || !craft.foe) { if (queued) return; queued = 1; const t = setTimeout(() => UI.notice($t('menu_30')), 400), end = g => () => { clearTimeout(t); queued = 0; g(); }; return void crew().then(end(() => swipe(f)), end(() => UI.notice(NO_KIT))); }
  if (calm.matches || document.hidden) return f(); if (swiping) return; const b = $('swipe'), end = () => { if (!swiping) return; b.className = ''; swiping = 0; }; swiping = 1; b.className = 'in'; setTimeout(() => { try { f(); } finally { requestAnimationFrame(() => requestAnimationFrame(end)); setTimeout(end, 900); } }, 170); }

/* ---------- 表紙の一覧 ---------- */
/* main 4つの入口  solo 싱글플레이の中身  multi 멀티플레이の中身。よその画面から表紙へ戻った時は、入った時の一覧のまま */
const DECKS = { main: 'cvMain', solo: 'cvSoloList', multi: 'cvMultiList' }; let deck = 'main';
const firstOf = () => $(DECKS[deck])?.querySelector('button') || $('cvRun');
function openDeck(k) {
  if (!SLIM) crewSoon(); const e = $(DECKS[k]), back = k === 'main', was = deck; deck = k; for (const q in DECKS) $(DECKS[q]).hidden = q !== k; e.classList.remove('in', 'out'); void e.offsetWidth; e.classList.add(back ? 'out' : 'in'); $('cvBack').hidden = back; $('cvBackName').textContent = back ? '' : $t(k === 'solo' ? 'html_125' : 'html_39'); coverRun();
  if (!touch) (back ? $(was === 'multi' ? 'cvMulti' : 'cvSolo') : firstOf()).focus({ preventScroll: true });
}
if (!SLIM) {
  $('cvSolo').onclick = () => { wake(); openDeck('solo'); warmEra(ERAS[0], [ERAS[0].me, ...ERAS[0].mix[0]]); { const q = DAILY.plan(DAILY.today()); warmEra({ ...ERAS[q.era || 0], hour: q.hour }, [q.ride]); } }; $('cvMulti').onclick = () => { wake(); openDeck('multi'); }; $('cvBack').onclick = () => openDeck('main');
  $('cvFree').onclick = () => swipe(() => goPage('free')); $('cvTrain').onclick = () => swipe(openDrill); 
}
