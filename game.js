'use strict';
/* ==================================================================
   画面・カメラ・進行。飛行は sim.js / ai.js、計器は hud.js、操縦席は cockpit.js
   ================================================================== */
const $ = id => document.getElementById(id), all = q => document.querySelectorAll(q);
const cv = $('hud'), g = cv.getContext('2d');
const calmQ = matchMedia('(prefers-reduced-motion: reduce)'), calm = { get matches() { return calmQ.matches || !!prefs.still; } };      // 端末の設定か、표지 안쪽 の「흔들림, 번쩍임 줄임」
const phone = matchMedia('(pointer: coarse)').matches || Math.min(screen.width, screen.height) < 700;
let W = 0, H = 0, DPR = 1, CX = 0, CY = 0, SL = 0, SR = 0;      // SL SR: 横にした電話で、画面の切り欠きに掛かる左右の幅
let mode = 'load', fight = null, know = null, paused = false, dirty = true, clock = 0, overT = 0, lag = 0;
let burn = null, renderer, scene, inner, fxScene, camera, sunLight, sunIn, world, fx, clouds, air, post, scale = 1, wet = 0, sunny = 1;
const craft = { me: null, foe: null }, seen = { me: {}, foe: {} }, cam = { pit: 0, zoom: 0 };      // 見出しは slot。編隊戦では m2..m4 と f2..f4 が加わる
const vis = o => seen[o.slot] || (seen[o.slot] = {}), hulk = o => craft[o.slot];

/* 端末に覚えておく設定 */
const prefs = { me: 'f5e', foe: 'mig21', skill: 'rookie', start: 'front', alt: 3000, arms: true, size: '1x1', ctl: 'auto', flip: false, loud: true, assist: true, zoom: true, cine: true, hud: true, tips: true, talk: true, tune: true, unit: 'km', view: 'out', hour: 'late', map: 0, goal: 'air', pack: 2, gfx: 'auto', hide: false, auto: false, help: false, thr: '', lang: '', aim: phone ? 1 : 2, feel: 1, full: true, buzz: true, vm: 10, vf: 10, vt: 10, v: 2 };      // buzz 触った時の震え  vm vf vt 音楽・効果音・無線の大きさ 0〜10  auto 自動で撃つ  help 相手を追う  thr 推力('' は端末に合わせる)  aim 照準の補助 0〜2  feel 指の感度 0〜2  lang 言語('' はブラウザに合わせる)
prefs.paint = 'stock';                        // 塗装(paint.js の LIVERY の id)
const adopt = d => { if (d && !(d.v >= 2)) { for (const k of ['auto', 'help']) delete d[k]; if (d.assist === false) d.aim = 0; }      // 2 から、自分で狙って撃つのを標準にした
  for (const k in prefs) if (k !== 'v') if (d && typeof d[k] === typeof prefs[k]) prefs[k] = d[k]; for (const k of ['me', 'foe']) if (!AIRCRAFT[prefs[k]]) prefs[k] = k === 'me' ? 'f5e' : 'mig21'; if (!HOURS[prefs.hour]) prefs.hour = 'late'; if (!SIZES[prefs.size]) prefs.size = '1x1'; if (prefs.goal !== 'air' && !SORTIES[prefs.goal]) prefs.goal = 'air'; prefs.pack = clamp(Math.round(prefs.pack), 1, 3); prefs.map = clamp(Math.round(prefs.map), 0, 5); if (!/^[0-3]$/.test(prefs.gfx)) prefs.gfx = 'auto'; for (const k of ['vm', 'vf', 'vt']) prefs[k] = clamp(Math.round(prefs[k]), 0, 10); if (!prefs.tune) prefs.vm = 0; if (!prefs.talk) prefs.vt = 0; };
try { adopt(JSON.parse(localStorage.getItem(PREFS_KEY) || '{}')); } catch {}
/* 1950年代の編には設定の画面が無い。指の感度、上下の向き、音、画質は、表紙の설정 で決めた物に合わせる */
if (FIFTY && window.SITE) try { const q = JSON.parse(localStorage.getItem('dogfight-prefs') || '{}'); adopt({ v: 2, ...Object.fromEntries(['ctl', 'flip', 'feel', 'loud', 'tune', 'vm', 'vf', 'gfx', 'full', 'buzz', 'talk', 'vt'].filter(k => k in q).map(k => [k, q[k]])) }); } catch {}
if (!paintNo(prefs.paint)) prefs.paint = 'stock';      // 無くなった塗装
/* 連続出撃や任務の間は、機体や時刻の設定を借りて書き換え、離れる時に元へ戻す。LOAN.own が借りる前の値 */
const LOAN = { own: null, keys: ['me', 'foe', 'skill', 'start', 'alt', 'arms', 'size', 'hour'] };
function lend(d) {
  if (!LOAN.own) { LOAN.own = Object.fromEntries(LOAN.keys.map(k => [k, prefs[k]])); LOAN.at = performance.now(); } const h = prefs.hour; Object.assign(prefs, { me: d.me, foe: d.foe, skill: d.skill, start: d.start || 'front', alt: d.alt, arms: d.arms, hour: d.hour }); if (h !== prefs.hour && !coverOn) setHour(prefs.hour);
}
function handBack() { if (!LOAN.own) return; const h = prefs.hour; Object.assign(prefs, LOAN.own); LOAN.own = null; if (h !== prefs.hour && !coverOn && !coverDue()) setHour(prefs.hour); convoy([]); showPrefs(); Promise.all([board('me', prefs.me), board('foe', prefs.foe)]).then(ready).catch(e => console.error(e)); ready(); }
const own_ = () => ({ ...prefs, ...(typeof PAINTS !== 'undefined' && PAINTS.night ? { hour: 'night' } : null), ...LOAN.own, ...(typeof TR !== 'undefined' && TR.foe0 ? { foe: TR.foe0 } : null) });      // 任務や訓練の間に借りている設定は保存しない
const savePrefs = () => { try { localStorage.setItem(PREFS_KEY, JSON.stringify(own_())); } catch {} };
const setPref = (k, v) => { prefs[k] = v; if (k === 'ctl') prefs.flip = false; savePrefs(); showPrefs(); dirty = true; if (/^(size|goal|pack)$/.test(k) && mode === 'menu') fleet(crewNow()); if (post && k === 'hour' && !(mode === 'menu' && page === 'free' && prefs.goal === 'air')) setTimeout(() => setHour(skyHour()), 30); if (k === 'full') FULL.set(v); if (post && k === 'gfx') setGfx(); if (mode === 'drill') showCase(TR.id); };
/* 画質の始めの段と、非力な電話のために絵を小さくし、粒を減らすかどうか */
const LEVEL0 = prefs.gfx === 'auto' ? POWER.start($('gl')) : 2, few = phone && (prefs.gfx === 'auto' ? LEVEL0 : +prefs.gfx) < 2;

/* ---------- 読み込み ---------- */
const SIZE_KB = { 'far.webp': 419, 'near.webp': 603, 'relief.webp': 441, 'puff.webp': 42, 'cloud.webp': 120, 'billow.webp': 114, 'boom_a.webp': 251, 'boom_b.webp': 196 };
let got = 0, whole = FIFTY ? 4250 : Object.values(SIZE_KB).reduce((a, b) => a + b) + (window.PACKED ? 800 : SLIM ? 1250 : 580);
/* 途中で切れたら、少し待って2度まで取り直す */
async function fetchFile(name, left = 2) {
  const was = got; try {
    const r = await pull(name); if (!r.ok) throw new Error(`${name} ${r.status}`);
    const rd = r.body.getReader(), parts = [];
    for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); got += value.length / 1024; if (mode === 'load') loading(.2 + .7 * Math.min(1, got / whole)); }
    return new Blob(parts, { type: name.endsWith('webp') ? 'image/webp' : '' });
  } catch (e) { if (!left) throw e; got = Math.min(got, was); await new Promise(r => setTimeout(r, (3 - left) * 900)); return fetchFile(name, left - 1); }
}
async function texture(name, max) {
  const b = await fetchFile(name), o = { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }; let im;
  try { im = await createImageBitmap(b, o); if (max && im.width > max) im = await createImageBitmap(b, { ...o, resizeWidth: max, resizeHeight: max, resizeQuality: 'high' }); }
  catch { im = new Image(); im.src = URL.createObjectURL(b); await im.decode(); }             // ビットマップ化に対応しないブラウザ
  const t = new THREE.Texture(im); t.flipY = false; t.needsUpdate = true; return t;
}
/* 機体は選ばれた時に読み、読んだ物は使い回す */
const kits = {}; let kitN = 0;
const kitAt = {}, kitNow = {}, needKit = id => (kitAt[id] = ++kitN, kits[id]) || (kits[id] = Promise.all([fetchFile(`planes/${id}.${KIT_AS}`).then(readPlane), texture(`planes/${id}.webp`, few ? 1024 : 0), texture(`planes/${id}_m.webp`, few ? 512 : 0), texture(`planes/${id}_h.webp`, few ? 1024 : 0)]).then(([r, m, o, h]) => (kitNow[id] = buildKit(id, r, m, o, h, few))).catch(e => { delete kits[id]; throw e; }));
const wanted = {};                            // side ごとに、いちばん後で頼まれた型。読んでいる間に設定(prefs)が書き替わっても、頼んだ機体が並ぶようにする
async function board(side, id) {              // side の機体を id に替える
  wanted[side] = id; const kit = await needKit(id); if (wanted[side] !== id) return; const old = craft[side]; if (old && old.id === id) return;
  if (side === 'me' && paintNo(prefs.paint)) { await readyCoat(kit, paintNo(prefs.paint)); if (wanted[side] !== id || craft[side]?.id === id) return; }      // 塗ってから並べる
  if (old) scrap(side); craft[side] = build(kit, id); if (mode === 'menu') fleet(crewNow()); if (fight === null) dirty = true; restKits();
  dressAll();
}
/* 使っていない型の絵と形を GPU から下ろす。次に使う時は自動で送り直される。読んだ型が増えすぎたら、長く使っていない物から捨てる(また要る時は、ブラウザに残っているファイルから作り直す) */
const onStage = id => Object.values(craft).some(c => c && (c.id === id || c.kit.id === id)) || FIFTY && typeof DESK === 'object' && DESK.uses(id);
function restKits() {
  const idle = Object.keys(kits).filter(id => !onStage(id)).sort((a, b) => kitAt[a] - kitAt[b]), n = idle.length - (few ? 4 : 6);
  idle.forEach((id, i) => { const p = kits[id], out = i < n && (SLIM || id !== FRONT.STAR); if (out) delete kits[id]; p.then(k => { if (onStage(id)) { if (out && !kits[id]) kits[id] = p; return; } const T = [k.skin.map, k.skin.roughnessMap, k.skin.bumpMap]; for (const t of T) t?.dispose(); for (const g of Object.values(k.geo)) g.dispose(); WRECK.rest(k); if (out) { WRECK.forget(k); if (kitNow[id] === k) delete kitNow[id]; for (const t of T) t?.image?.close?.(); } }).catch(() => {}); });
}
function build(kit, id) { const c = makeAircraft(kit), L = LOOK[id]; c.id = id; c.kit = kit; c.look = L; if (L.prop) c.disc = propDisc(L.prop, c.root); if (c.pane) c.glass = c.pane.material; c.arms = hang(id, c.root); kit.dress?.(c); scene.add(c.root); return c; }
const scrap = s => { const c = craft[s]; if (!c) return; c.root.removeFromParent(); c.pit?.tex.dispose(); for (const m of c.root.userData.discs || []) m.material.dispose(); c.marks?.geometry.dispose(); craft[s] = null; };
/* 相手の i 番機の型。1つの組に2つの型が混ざる時は、先に needKit で読んでおく */
const castOf = i => { const id = fight ? fight.them[i - 1]?.type : typeof page !== 'undefined' && page === 'duty' ? DUTIES[OPS.id]?.duty.foes?.[i]?.type : ''; return kitNow[id] && AIRCRAFT[id] ? id : craft.foe.id; };
/* 味方の2機目からの型。人と組んでいる時は、その人が選んだ機体 */
const allyOf = i => { const id = fight?.net ? fight.us[i - 1]?.type : ''; return kitNow[id] && AIRCRAFT[id] ? id : craft.me.id; };
/* 2機目からを、同じ型の形と模様を使い回して用意する。n = [味方, 相手] の機数。要らない機体は隠す */
function fleet(n) {
  WRECK.reset();
  if (!craft.me || !craft.foe) return; [['m', craft.me], ['f', craft.foe]].forEach(([k, L], side) => { for (let i = 2; i <= 4; i++) { const s = k + i, c = craft[s], id = side ? castOf(i) : allyOf(i); if (c && c.id !== id) scrap(s); if (i <= n[side] && !craft[s]) { craft[s] = build(id === L.id ? L.kit : kitNow[id], id); seen[s] = {}; } if (craft[s]) { movePit(craft[s], craft.me); setSeat(craft[s], false); craft[s].root.visible = i <= n[side]; craft[s].root.scale.setScalar(1); } } });
  dressAll();                                 // 塗装(paint.js)
}
/* 見た目(craft)と中身(o.type)の型が違う機体があれば、正しい形を読んで差し替える。形を読めなかった時や、順番が入れ違った時に、食い違ったまま戦わないための備え */
const misfits = w => [...w.us, ...w.them].filter(o => !o.p.surf && !o.popped && !o.sunk && craft[o.slot] && craft[o.slot].id !== o.type); let fitT = 0, fitOn = false;
async function fitModels() {
  const w = fight, L = w ? misfits(w) : []; if (fitOn || !L.length) return; fitOn = true;
  try {
    await Promise.all([...new Set(L.map(o => o.type))].map(needKit)); if (fight !== w || RU.busy) return;
    for (const s of ['me', 'foe']) { const o = w.all.find(o => o.slot === s); if (!o || o.p.surf || craft[s]?.id === o.type) continue; if (LOAN.own) prefs[s] = o.type; await board(s, o.type); if (fight !== w) return; }
    fleet([w.us.length, w.them.length]); for (const o of w.all) { shelve(o); showPlane(o.slot, o, 0, true); } tuneSound(w.us[0].type, w.them[0].type);
  } catch (e) { console.error(e); } finally { fitOn = false; }
}
/* 操縦席は1つだけ作り、乗り換えた機体へ移す */
function movePit(a, b) { if (!a?.pit || !b || a === b || a.id !== b.id) return; setSeat(a, false); if (!b.pit) { Object.assign(b, { pit: a.pit, bare: a.bare, open: a.open, clear: a.clear }); b.root.add(b.pit.root); } a.pit = null; }
const discGeo = {};
function propDisc([x, y, r, n], root) {       // 回っているプロペラ
  const u = { uT: { value: 0 }, uN: { value: n }, uA: { value: 1 }, ...(FIFTY ? { uSunE: airU.uSunE, uSkyE: airU.uSkyE } : {}) }, m = new THREE.Mesh(discGeo[r] ||= new THREE.CircleGeometry(r, 40), new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: 'varying vec2 vP; void main(){ vP=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: (FIFTY ? 'uniform vec3 uSunE,uSkyE; ' : '') + 'uniform float uT,uN,uA; varying vec2 vP; void main(){ float r=length(vP),a=atan(vP.y,vP.x); float b=pow(abs(cos((a-uT)*uN*.5)),5.); float k=(.07+.17*b)*smoothstep(1.,.97,r)*smoothstep(.10,.22,r)*(1.25-r*.6); vec3 c=mix(vec3(.05),vec3(.80,.62,.10),smoothstep(.93,.95,r));' + (FIFTY ? ' c*=.3183*(uSunE*.34+uSkyE*1.2);' : '') + ' gl_FragColor=vec4(c,k' + (FIFTY ? '*(1.-.62*smoothstep(.92,.95,r))*uA' : '') + '); }'
  })); m.position.set(x, y, 0); m.rotation.y = Math.PI / 2; m.renderOrder = 3; m.castShadow = false; root.add(m); (root.userData.discs ||= []).push(m); root.traverse(o => { if (o.isMesh && o.userData.node === 'blades') o.visible = false; }); return u;
}
/* 1950年代の編: 火の絵は最初の画面には出ないので、空の札だけ先に渡して、中身は画面が出てから入れる。飛ぶ前には tour.js が待つ */
const FLAME = { t: FIFTY ? [new THREE.Texture(), new THREE.Texture()] : null, p: null, load() { return this.p ||= Promise.all(['a', 'b'].map(async (k, i) => { const q = await texture(`war/blaze_${k}.webp`, few ? 1024 : 0), t = this.t[i]; t.image = q.image; t.needsUpdate = true; renderer.initTexture(t); })).catch(e => { this.p = null; throw e; }); } };
async function boot() {
  const first = TALE || FIFTY ? SCENE.first() : [prefs.me, prefs.foe], solo = !SLIM && !P2P.code; if (!SLIM) { coverOn = true; if (!solo) FRONT.S.asked = 1; }      // solo: 表紙から始める時。表紙に出る機体だけを先に読む。招かれて来た人は、すぐ待合室へ入る
  renderer = new THREE.WebGLRenderer({ canvas: $('gl'), antialias: false, alpha: false, stencil: false, depth: false, powerPreference: 'high-performance' });
  if (!renderer.capabilities.isWebGL2 || !(renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float'))) throw new Error('WebGL2'); renderer.shadowMap.enabled = !few; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.info.autoReset = false;
  $('gl').addEventListener('webglcontextlost', () => { if (mode === 'fight' && fight && !fight.over) pause(true); }); $('gl').addEventListener('webglcontextrestored', () => setTimeout(() => setHour(skyHour()), 60));      // 携帯で別のアプリへ移ると、3D の描画の場が失われることがある。その間は止め、戻ったら機体に映り込む空を作り直す
  scene = new THREE.Scene(); inner = new THREE.Scene(); fxScene = new THREE.Scene(); camera = new THREE.PerspectiveCamera(58, 1, 1.2, 130000);
  const none = FIFTY && new THREE.Texture(), [far, near, relief, puff, cloud, billow, boomA, boomB] = await Promise.all([none || texture('far.webp'), none || texture('near.webp', few ? 2048 : 0), none || texture('relief.webp'), texture(FIFTY ? 'war/powder.webp' : 'puff.webp'), texture('cloud.webp'), texture('billow.webp'), FIFTY ? FLAME.t[0] : texture('boom_a.webp', few ? 1024 : 0), FIFTY ? FLAME.t[1] : texture('boom_b.webp', few ? 1024 : 0), ...(solo ? [FRONT.load()] : [board('me', first[0]), board('foe', first[1])]), FIFTY && PEAKS.load()]);
  if (TALE) await LOGBOOK.calm; loading(.93); await new Promise(r => setTimeout(r, 30));      // 비행 일지 では、空が見えるまで重い用意を待つ
  aimSun(hourNow = skyHour()); clouds = makeClouds({ cloud, billow }); loading(.95); await new Promise(r => setTimeout(r, 20)); tuneAir();
  const lamp = (to, box, size, bias) => { const l = new THREE.DirectionalLight(0xffffff, 1); l.layers.enable(CRAFT); to.add(l, l.target); { const s = l.shadow; s.mapSize.set(size, size); Object.assign(s.camera, { left: -box, right: box, top: box, bottom: -box, near: 2, far: 80 }); s.normalBias = bias; s.bias = -.0012; } return l; };
  sunLight = lamp(scene, 9.6, 2048, .06); sunIn = lamp(inner, 1.7, 1024, .012);
  world = FIFTY ? PEAKS.world(few, clouds) : makeWorld({ far, near, relief }, few, clouds); scene.add(world.group); puff.flipY = false; puff.colorSpace = THREE.NoColorSpace;
  fx = makeFx(puff, { uSun: airU.uSun }, boomA, boomB, world.noise, LEVEL0 > 0); fxScene.add(fx.puffs, fx.streaks); burn = makeBurn(world.noise); { const a = fx.begin, b = fx.end; fx.begin = () => { a(); GLIM.frame(); burn.begin(); for (const k in heatU) heatU[k].uHeat.value = 0; }; fx.end = () => { b(); burn.end(); }; } post = makePost(renderer); post.bind(clouds); setGfx(); loading(.97); await new Promise(r => setTimeout(r, 30));
  mode = 'menu'; clock = COVER_T; fleet([1, 1]); if (!SLIM) FRONT.warm(); stageScene(0); post.warm(scene, fxScene, burn.warp, camera); await POWER.tryOut(); stageScene(0); paint();
  loading(1); if (TALE) { document.body.classList.add('ready'); PORT.loaded(); return LOGBOOK.ready(); } document.body.classList.add('ready'); if (FIFTY) { PORT.loaded(); FLAME.load().catch(() => {}); return SCENE.open(); } ready(); STAT('ready'); if (!SLIM) SCHOOL.greet(); PORT.loaded(); if (solo) for (const id of new Set([prefs.me, prefs.foe])) for (const k of ['.' + KIT_AS, '.webp', '_m.webp', '_h.webp']) pull(`planes/${id}${k}`).then(r => r.blob()).catch(() => {}); else if (!SLIM) FRONT.S.asked = 0;      // 届けておくだけ。組み立てるのは crew
}
/* 選んである2機。表紙には出ないので、KF-21 が飛び終わるころに裏で組み立てる(front.js)。飛んでいる間にすると、その重さで引っ掛かって見える。先に何か押された時はすぐ始め、そろうまで待つ(cover.js の swipe) */
let crewOn = null, crewAt = 0; const crew = () => crewOn ||= Promise.all([board('me', prefs.me), board('foe', prefs.foe)]).then(ready).finally(() => { crewOn = null; });
const crewSoon = () => { if (crewOn || craft.me && craft.foe || performance.now() < crewAt) return; crewAt = performance.now() + 8000; (!SLIM && SCHOOL.S.fresh ? SCHOOL.crew() : crew()).catch(e => console.warn(e)); };

/* 時刻に合わせて空・日差し・映り込みを作り直す */
const airs = new Map();      // 作った空は5つまで取っておく。맵を行き来するたびに作り直すと、そのたびに止まって見える
function tuneAir() {
  const k = [SUN.x, SUN.y, SUN.z].map(v => v.toFixed(4)).join() + airU.uNight.value; air = airs.get(k); if (air) { airs.delete(k); air.tex.needsUpdate = true; } else air = makeAir(); airs.set(k, air); if (airs.size > 5) { const [o, q] = airs.entries().next().value; q.tex.dispose(); airs.delete(o); } airU.uSky.value = air.tex; airU.uSunE.value.fromArray(air.sunAt(0)); airU.uSkyE.value.fromArray(air.skyAt(0)); airU.uSunC.value.fromArray(air.sunAt(2600)); WX.tint(true);      // 天気(weather.js)が、日差しと空の明るさを決め直し、機体に映る空もそこで作る
}
let hourNow = '';      // いまの空に入っている時刻
function setHour(h) { hourNow = h; aimSun(h); clouds.relight(); tuneAir(); post.cut(); dirty = true; }
/* 表紙の空は、選んである時刻によらず夕方の晴れ(front.js)。表紙が見えている間だけその空にし、よその画面や戦いへ移ったら返す。出撃の幕が閉じ切るまでは、まだ表紙が見えているので待つ */
let coverOn = false; const skyHour = () => coverOn ? 'dusk' : prefs.hour, coverDue = () => !SLIM && mode === 'menu' && page === 'cover' && !PICK.S.on && (!LOAN.own || performance.now() - LOAN.at < 430);
function tendCover() { const on = coverDue(); if (on === coverOn) return; coverOn = on; if (!on) FRONT.leave(); else if (WX.S.name !== 'clear') WX.set('clear'); if (hourNow !== skyHour()) setHour(skyHour()); }
/* 時刻を選んですぐ、空が替わる前に画面を離れることがある。画面と空が食い違っていたら合わせる */
const sameHour = () => { if (!post) return; tendCover(); if (hourNow !== skyHour()) setHour(skyHour()); };
/* 天気を、これからの戦いに合わせる。자유 대전 は選んだ맵の物(w.map)、ほかは晴れ。人どうしの戦いは、約束した맵の物のまま(meet.js) */
const skyFor = w => { if (w?.net) return; const q = w?.map >= 0 ? MAPS[w.map].wx : 'clear'; if (WX.S.name !== (typeof q === 'string' ? q : 'own')) WX.set(q); };
/* 画質。auto は端末の速さを測って決める(power.js) */
let level = 2;
function setLevel() {                         // 段 level に合わせて、景色・影・絵の大きさを作り直す
  const q = LEVELS[level]; post.set(q); world.settle(q.town); renderer.shadowMap.enabled = !!q.shadow; for (const l of [sunLight, sunIn]) { l.castShadow = !!q.shadow; l.shadow.normalBias = l === sunIn ? .012 : q.shadow > 1024 ? .06 : .12; if (q.shadow && l.shadow.mapSize.x !== (l === sunIn ? 1024 : q.shadow)) { l.shadow.mapSize.setScalar(l === sunIn ? 1024 : q.shadow); l.shadow.map?.dispose(); l.shadow.map = null; } } fit();
}
function setGfx() { level = prefs.gfx === 'auto' ? LEVEL0 : +prefs.gfx; scale = 1; POWER.again(); setLevel(); }

/* ---------- カメラ ---------- */
const view = { f: [0, 0, -1], u: UP, fov: 58, shake: 0, look: 0, d: 30, h: 6, pos: [0, 0, 0], sway: [0, 0], kick: 0, push: 0, ab: 0 };
const V3 = new THREE.Vector3(), M4 = new THREE.Matrix4(), A3 = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
const orient = (o, x, y, z) => { M4.makeBasis(A3[0].set(...x), A3[1].set(...y), A3[2].set(...z)); o.quaternion.setFromRotationMatrix(M4); };
/* 画面の点の数は品質の段で決め、遅い時は景色だけを粗くする(scale)。機体と文字は画面の細かさのまま */
const resize_ = r => { if (!post) return; const k = Math.min(r, Math.sqrt(post.level.px / (W * H))), c = renderer.domElement; if (renderer.getPixelRatio() !== k || c.width !== Math.floor(W * k) || c.height !== Math.floor(H * k)) { renderer.setPixelRatio(k); renderer.setSize(W, H, false); } post.size_(c.width, c.height, scale); };
function fit() {
  if (typeof CLIP !== 'undefined' && (CLIP.S.on || CLIP.S.big)) { W = CLIP.W; H = CLIP.H; return resize_(1); }      // 격추 영상を撮る間は、画面の形によらず 16:9 で描く(clip.js)
  W = PAGE.w; H = PAGE.h; { const s = getComputedStyle($('pad')); SL = parseFloat(s.borderLeftWidth) || 0; SR = parseFloat(s.borderRightWidth) || 0; } document.documentElement.style.setProperty('--low', `${Math.round(thumbY() + clamp(H * .108, 50, 108) + 82)}px`); DPR = Math.min(level > 1 ? POWER.S.fine : 2, devicePixelRatio || 1); cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR); dirty = true;
  resize_(Math.min(devicePixelRatio || 1, 3));
}
const swing = (a, b, t) => {                  // 向き a を b へ割合 t だけ回す
  const ang = between(a, b); if (ang < 1e-4) return b; const k = ang > 3.05 ? cross(a, Math.abs(a[1]) < .9 ? UP : [1, 0, 0]) : cross(a, b); return norm(spin(a, norm(k), ang * t));
};
function aimCamera(pos, f, u, fov, shift) {      // view.aim: 最後に置いたカメラ。機動の間は、追う視点(view.f view.u)とは別の向きになる
  view.aim = { p: pos, f, u, fov }; const r = norm(cross(f, u)), up = cross(r, f), n = calm.matches ? 0 : view.shake * view.shake, j = () => (Math.random() - .5) * n * .03;
  const F = norm(add(f, add(mul(r, j()), mul(up, j())))), R = norm(cross(F, up)), Q = cross(R, F); view.pos = pos; view.r = R; view.up = Q; view.fwd = F;
  camera.position.fromArray(pos); orient(camera, R, Q, [-F[0], -F[1], -F[2]]);
  camera.aspect = W / H; camera.fov = fov; if (shift) camera.setViewOffset(W, H, W / 2 - CX, H / 2 - CY, W, H); else camera.clearViewOffset();
  camera.updateProjectionMatrix(); camera.updateMatrixWorld();
}
const focal = () => H / 2 / Math.tan(camera.fov * PI / 360);
const wideFov = v => { const a = W / H; return a > 1 ? v : clamp(2 * Math.atan(Math.tan(27 * PI / 180) / a) * 180 / PI, v, 84); };      // 縦長画面では左右が狭くなりすぎないように広げる
/* 射程に入った相手を狙う時だけ、目を凝らすように画角を絞る(実寸の機体は 500m 先で豆粒ほどになるため)。相手が画面から外れない範囲まで */
function zoomTo(me, foe, base) {
  const s = aimAt(me, foe, 0), on = prefs.zoom && RUSH.still < .1 && foe.alive && fight.hot && s.r < 1200 && s.off < (cam.zoom ? .32 : .22) && !keys().look && view.look < .05; cam.zoom = on ? 1 : 0; if (!on) return base;
  return clamp(2 * Math.atan(H / 2 / (Math.max(46, H * .085) * s.r / foe.p.b)) * 180 / PI, Math.max(lerp(cam.pit ? 38 : H > W ? 25 : 33, 46, PLUNGE.hold), s.off * 230), base);
}
/* 縦長の画面の照準の高さ。背の低い画面では、下のボタンと計器が重ならないように少し上げる。計器のすぐ下が --low */
function thumbY() { return H * .40 - Math.max(0, 800 - H) * .22; }
const OPEN = 3.2;                             // 編隊を見せる秒数
const sunSide = f => dot(cross(horiz(f), UP), [SUN.x, 0, SUN.z]) >= 0 ? 1 : -1;      // 日の当たる側。右なら 1。機体を見せる場面は、こちら側から撮る
const chaseD = L => (H > W ? 2.0 : 1.0) * L + 2;      // 追う視点の距離
/* 機体の重さと空気。view.kick: 後燃器を入れた直後の、置いていかれる分(0〜1) view.sway: 風で揺れる分(m) */
function heft(me, dt, snap) {
  const ab = me.alive && me.thr > .92 && LOOK[me.type].flame ? 1 : 0, still = calm.matches; if (snap) { view.ab = ab; view.kick = view.push = 0; }
  if (ab && !view.ab) { if (!still) { view.push = 1; view.shake = Math.max(view.shake, .55); } snd('boom3', { v: .34, rate: .52, cut: 460 }); } view.ab = ab; view.push = Math.max(0, view.push - dt / .16); view.kick += ((view.push > 0 ? 1 : 0) - view.kick) * (1 - Math.exp(-dt * (view.push > 0 ? 9 : 1.5)));
  const t = clock, q = still ? 0 : (.35 + .65 * clamp(me.V / 300, 0, 1)) * (.045 + .05 * clamp((me.n - 2) / 5, 0, 1) + .05 * clamp((900 - me.pos[1] + (me.ground || 0)) / 900, 0, 1)); const b = PLUNGE.buffet; view.sway = [(Math.sin(t * 1.13) + .5 * Math.sin(t * 2.71 + 1.3)) * q + (Math.sin(t * 46) + .6 * Math.sin(t * 71 + 1)) * b, (Math.sin(t * 1.47 + 2.1) + .5 * Math.sin(t * 3.19)) * q + (Math.sin(t * 53 + 2) + .6 * Math.sin(t * 83)) * b];
}
/* 落ちる機体や、止めて眺めている自分の機体が雲の中にある時、そこまでとその向こうを見通せるだけ雲をよける(post.hole)。P: 見せている物の位置。無ければ元へ戻す  k: よける広さの割合(0 から 1 へ、カメラの動きに合わせて広げる) */
const inCloud = p => Math.max(clouds.inside(p), WX.thick(p)); let parted = 0; function partClouds(P, k = 1) {
  if (!P) { if (parted) post.hole.w = parted = 0; return; } const d = Math.max(30, len(sub(P, view.pos))); if (!parted) for (const q of [0, .35, .7, 1]) { const E = mad(view.pos, view.fwd, d * q); if (inCloud(E) > .15) parted = 1; }
  if (parted) { const C = mad(view.pos, view.fwd, d); post.hole.set(C[0], C[1], C[2], Math.max(24, d * .54) * k); }
}
function moveCamera(dt, snap) {
  if (fight.play && SCENE.cam(dt, snap)) return;      // 비행 일지 の場面(scene.js)
  if (ACEIN.cam(dt)) return;                  // エースの登場(entry.js)
  if (fight.run && runCam(dt)) return;
  if (fight.net && MEET.cam(dt)) return;      // 落とされた後、相手を見守る
  if (KC.cam(dt, snap)) return FLAIR.cut();   // 撃墜の場面の間は killcam.js が受け持つ
  const { me } = fight, foe = view.look > 0 && fight.rush?.hunter?.o || fight.foe, tall = H > W, k = v => snap ? 1 : 1 - Math.exp(-dt * v), at = vis(me).pos || me.pos, to = sub(vis(foe).pos || foe.pos, at), dist = len(to), dir = mul(to, 1 / (dist || 1)), L = me.p.len;
  CX = W / 2 - (touch && !tall ? clamp((700 - W) * .1, 0, 15) : 0); CY = touch && tall ? thumbY() : H * (touch ? .46 : .48); const lost = fight.team && !fight.over && !me.alive && downT > .35, over = lost || (fight.over && overT > 1.3);
  cam.pit = prefs.view === 'pit' && me.alive && !over ? 1 : 0;
  if (cam.pit && !pitReady(hulk(me), snap || paused || fight.t < .4)) cam.pit = 0;      // 用意が出来るまでは外から見る
  if (over) {                                 // 決着後:落ちる機体のそばから見る
    const w = fight.over, o = lost ? me.home && fight.kills.filter(k => !k.of.team).pop()?.of || me : fight.team ? fight.t < fight.limit && fight.kills.length ? fight.kills[fight.kills.length - 1].of : foe : w.win || w.both ? foe : w.lose ? me : foe, v = vis(o), a = (lost ? downT : overT) * .20 + (fight.t % 6), low = o.sunk, R = (low ? 95 : 2.4 * o.p.len + 8), q = [Math.cos(a) * R, low ? 34 : R * .30, Math.sin(a) * R];
    const p = add(low ? o.pos : v.pos, q), floor = groundAt(p[0], p[2]) + 5; if (p[1] < floor) p[1] = floor; view.f = norm(sub(low ? o.pos : v.pos, p)); view.u = UP; view.fov = wideFov(50); view.shake = Math.max(0, view.shake - dt * 2.2); view.look = 0; aimCamera(p, view.f, UP, view.fov, true); return partClouds(low ? null : v.pos);
  } if (!HALT.S.out) partClouds(); PLUNGE.S.live = 1;
  { const q = (cam.pit ? 2.8 : 4) * dt; view.look += clamp(((keys().look || glanceSide()) && foe.alive ? 1 : 0) - view.look, -q, q); } view.shake = Math.max(0, view.shake - dt * 2.2);
  if (cam.pit) {                              // 操縦席。首は相手の方へ回せるが、真後ろの下までは見えない
    CY = H * (tall ? .36 : .39);
    const v = vis(me), E = LOOK[me.type].eye, G = calm.matches ? 0 : clamp((me.n - 1) / 8, -.4, 1), off = between(v.n, dir), nod = foe.alive && !cam.zoom && off > .12 ? Math.min((off - .12) * .55, .62) * (1 - smooth((off - 1.5) / .7)) : 0;
    let F = v.n; if (nod > 0 && dot(dir, v.u) > -.25) { cam.nod = (cam.nod || 0) + (nod - (cam.nod || 0)) * k(3.5); F = swing(F, dir, Math.min(1, cam.nod / off)); } else cam.nod = (cam.nod || 0) * (1 - k(3.5));      // 旋回中は、相手のいる方へ自然に顔が向く
    if (view.look > 0) { const x = dot(dir, v.n), y = clamp(dot(dir, v.u), -.42, 1), z = dot(dir, v.r); F = swing(F, norm(add(mul(v.n, Math.max(x, -.80)), add(mul(v.u, y), mul(v.r, z)))), smooth(view.look)); }
    const p = add(v.pos, add(mul(v.n, E[0] + .05 * view.look), add(mul(v.u, E[1] - .030 * G + .03 * view.look), mul(v.r, clamp(dot(F, v.r), -.8, .8) * (.06 + .13 * smooth((-dot(F, v.n) + .2) / .8)))))), base = wideFov((tall ? 64 : 68) + PLUNGE.wide * .5);
    view.fov += (zoomTo(me, foe, base) - view.fov) * k(2.6); view.f = F; view.u = flat(v.u, F);
    view.u = pitSway(me, v, p, view.u, F);
    return aimCamera(p, F, view.u, view.fov, true);
  }
  const base = norm(add(me.f, mul(me.nose, 1.1))), off = between(base, dir), hold = prefs.ctl === 'direct' ? 1 : .30;
  const lean = fight.play && fight.play.off(foe) ? 0 : foe.alive && (GRIP.following() || byHand(fight) || me.move?.id === 'boom') ? HANDS.lean(base, me.cu, dir, off) * (1 - RUSH.still) : foe.alive && !cam.zoom ? Math.min(off * (tall ? .55 : .42), tall ? .62 : .46) * (1 - smooth((off - 1.6) / .6)) * (1 - RUSH.still) : 0;    // 敵が画面の外へ出かけたら、そちらへ少し振る
  let F = lean > .002 ? swing(base, dir, lean / off) : base; if (view.look > 0) F = swing(F, dir, smooth(view.look));
  let U1 = norm(add(mul(me.cu, 1 - hold), mul(me.u, hold))); if (len(U1) < .2) U1 = me.cu;
  /* 自機は画面の下寄りに全身が入る大きさ。画角を絞る時は、その分だけ後ろへ下がるので、自機の大きさは変わらず相手だけが大きくなる
     重さ: 後燃器を入れた瞬間は置いていかれ、ブレーキでは詰まる。強く引くと少し高い所から背中を見る */
  const v57 = 57 + clamp((me.V - 110) / 220, 0, 1) * 9 - me.brk * 3 + view.kick * 4, wide0 = wideFov(v57), wide = wideFov(v57 + PLUNGE.wide), g = clamp((me.n - 1) / 7, 0, 1), d = chaseD(L), h = d * (tall ? .175 : .285) * (1 + .16 * g);
  view.fov += (zoomTo(me, foe, wide) - view.fov) * k(2.6); view.f = swing(view.f, F, k(lerp(cam.zoom ? 11 : 7.5, 6, view.look))); view.u = flat(add(mul(view.u, 1 - k(6.5)), mul(U1, k(6.5))), view.f);
  view.d += (d - view.d) * k(3); view.h += (h - view.h) * k(3); heft(me, dt, snap);
  const far_ = view.d * (1 + .16 * view.kick + PLUNGE.back) * Math.tan(wide0 * PI / 360) / Math.tan(view.fov * PI / 360), r_ = cross(view.f, view.u);
  let p = mad(mad(mad(at, view.f, -far_), view.u, view.h + view.sway[1] * L / 15), r_, view.sway[0] * L / 15); const floor = groundAt(p[0], p[2]) + 3; if (p[1] < floor) p[1] = floor;
  if (view.open > 0) {                        // 編隊戦の始め:翼を寄せた隊形を横から見せ、間隔が開くのに合わせて自分の後ろへ回り込む
    view.open = Math.max(0, view.open - dt); const n = fight.us.length, e = smooth((1 - view.open / OPEN - .22) / .78), F0 = horiz(me.f), r = mul(cross(F0, UP), fight.net?.mine ? -1 : 1), r1 = fight.net ? r : mul(cross(F0, UP), sunSide(F0) > 0 ? -1 : 1), a = 1.75, R = (n > 2 ? 52 : n > 1 ? 38 : 28) * (tall ? 1.3 : 1) * L / 14.5;
    const mid = n > 2 ? add(mul(r, 10), mul(F0, -13)) : n > 1 ? add(mul(r, -9), mul(F0, -6)) : [0, 0, 0], O = norm(add(add(mul(F0, -Math.cos(a)), mul(r1, -Math.sin(a))), [0, .13, 0])), Q = sub(p, at), q = len(Q);
    p = add(add(at, mul(mid, 1 - e)), mul(swing(O, mul(Q, 1 / q), e), lerp(R, q, e))); { const y = groundAt(p[0], p[2]) + 3; if (p[1] < y) p[1] = y; }
    return aimCamera(p, swing(mul(O, -1), view.f, e), norm(add(mul(UP, 1 - e), mul(view.u, e))), lerp(wideFov(37), view.fov, e), true);
  }
  if (shadowOn()) { const q = besideCam(p, view.f, view.u, dt, snap); if (q) return aimCamera(q.p, q.f, q.u, view.fov, true); }
  { const q = FLAIR.cam(p, dt, snap); if (q) { aimCamera(q.p, q.f, q.u, q.fov, true); return FLAIR.clear(FLAIR.S.air, [vis(me).pos], dt, smooth(FLAIR.S.w)); } }      // 機動の間は、形がよく見える所へ回り込む(flair.js)
  aimCamera(p, view.f, view.u, view.fov, true);
}
const spot = p => { V3.set(p[0], p[1], p[2]).applyMatrix4(camera.matrixWorldInverse); const z = -V3.z, vx = V3.x, vy = V3.y; V3.applyMatrix4(camera.projectionMatrix); return { x: (V3.x * .5 + .5) * W, y: (.5 - V3.y * .5) * H, z, vx, vy, on: z > 1.5 }; };
function toggleView() { setPref('view', prefs.view === 'pit' ? 'out' : 'pit'); view.fov = wideFov(60); if (prefs.view === 'pit' && prefs.ctl === 'auto') say($t('game_1', prefs.flip ? '↓' : '↑'), INK, 4); }

/* ---------- 機体の表示 ---------- */
const local = (v, q) => { const k = v.k || 1; return mad(mad(mad(v.pos, v.n, q[0] * k), v.u, q[1] * k), v.r, q[2] * k); };
/* 遠い機体は、形と向きが分かるように大きめに描く。実寸では 600m 先で6点、3km 先では1点ほどしかない。画面での大きさが目安より小さい時は足りない分の平方根で、さらに遠くではもっとゆるやかに縮める(1.5km で 25点、3km で 21点、5km で 18点ほど)。判定も軌道も実寸のままで、描く時だけの話
   戦いの計算と壊れ方の計算は実寸で行うので、コマの始めに shrink で戻し、カメラを決めた後に swellAll で掛ける */
const swollen = (o, p) => { const v = vis(o), k = v.k || 1; return k > 1.01 ? mad(v.pos, sub(p, v.pos), k) : p; }, wingOf = o => o.p.b * (vis(o)?.k || 1), extentOf = o => Math.max(o.p.b, o.p.surf ? 0 : o.p.len * .82) * (vis(o)?.k || 1);
function shrink() { for (const s in craft) { const c = craft[s]; if (c && c.k_ > 1) { c.k_ = 1; c.grow = 0; c.root.scale.setScalar(1); } } for (const s in seen) if (seen[s]) seen[s].k = 1; }
const wideAt = n => { const w = H > W ? 116 : 108, m = w * .13; return n >= w ? n : n >= m ? Math.sqrt(w * n) : Math.sqrt(w * m) * (n / m) ** .25; }, meanOf = o => (o.p.b + o.p.len) / 2;      // n: 実寸の時の、画面での大きさ(翼幅と全長の平均)
function swellAll() {
  if (FIFTY && APRON.S.on) return;      /* 내리는 화면은 실제 크기 그대로 */ const f = focal(), yard = FIFTY && (YANG.S.on || WAR.S.shot?.even);      /* 마당 の画では、どの機体も同じように、遠ざかるほど小さくなるのが分かるくらいに */ for (const o of fight.all) { const c = craft[o.slot], v = seen[o.slot]; if (!c || !v || o === fight.me && !yard && !(FIFTY && CODA.id === 'gam') || o.type === 'span') continue; const px = (o.p.surf ? o.p.b : meanOf(o)) * f / Math.max(12, len(sub(v.pos, view.pos))), k = Math.min(o.p.surf ? 2.6 : 40, wideAt(px) / px) ** (yard ? WAR.S.shot?.even || .45 : 1); if (k < 1.02) continue; v.k = c.k_ = c.grow = k; c.slot_ = o.slot; c.root.scale.setScalar(k); if (c.wreck || o.wreck) WRECK.swell(c); }
  for (const m of BAIL.men) BAIL.place(m);
}
let trails = {}, soot = {}, paths = {}, trailT = 0;
function setSeat(c, on) {                     // 操縦席の視点に入る/出る
  if (!!c.seated === on) return; c.seated = on; const main = c.main;
  if (on) pitReady(c, true);
  if (on) lineUp(c.open, c);
  main.geometry = on ? c.bare : c.kit.geo.main; main.material = on ? c.open : skinOf(c); if (c.pit) c.pit.root.visible = on; if (c.pane) { c.pane.material = on ? c.clear : c.glass; } (on ? inner : scene).add(c.root);
}
function showPlane(side, o, dt, snap) {
  if (o.p.surf) return GROUND.show(side, o, dt, snap);
  const v = seen[side], c = craft[side], e = snap ? 1 : 1 - Math.exp(-dt * 34), wob = o.alive && !calm.matches ? (o.stall ? .05 : o.shake * .010) : 0;
  v.n = snap ? o.nose : norm(add(mul(v.n, 1 - e), mul(o.nose, e))); v.u = flat(snap ? o.u : add(mul(v.u, 1 - e), mul(o.u, e)), v.n); if (wob) v.u = spin(v.u, v.n, Math.sin(clock * 41) * wob); if (o.rock > 0) v.u = spin(o.u, v.n, Math.sin(o.rock * 8.4) * .62 * Math.min(1, o.rock * 1.5));      // rock: 翼を振る残り時間
  v.r = cross(v.n, v.u); v.pos = o.crashed || o.pin ? o.pos : mad(o.pos, o.f, o.V * lag * (o.tk || 1));      // pin: 位置を、計算の歩みではなく画面の時刻で決めている機体(1950年代の編の、物語の画)。端数の分を足すと、毎コマ前後に震える
  c.root.visible = !o.sunk && !o.unseen; c.root.position.fromArray(v.pos); orient(c.root, v.n, v.u, v.r); if (c.disc) c.disc.uT.value = c.spin_ ?? clock * 23;
  c.surfaces(clamp((o.n - 1) / (o.p.nMax - 1), -1, 1), clamp(o.w / 2.4, -1, 1), 0, dt);
}
function jets(o, v, thr, k = 1) {              // 炎は burn.js、ここではノズルの奥のにじみだけ
  const L = LOOK[o.type]; GLIM.lamps(o, v); if (!L.jets.length) return; const ab = L.flame && thr > .90 ? smooth((thr - .90) / .08) : 0, H = heatU[o.type]; if (H) H.uHeat.value = Math.max(H.uHeat.value, ab ? .35 + .65 * ab : thr * .16);
  for (const [x, y, z, r] of L.jets) fx.puff(mad(mad(mad(v.pos, v.n, (x + .15) * k), v.u, y * k), v.r, z * k), r * (ab ? 2.6 : 1.1) * k, 0, 0, [1, .50, .22], ab ? .20 * ab : .05 * thr, 1, 1);
  burn.jet(o.type, v, thr, k);
}
/* 音の壁。超えた瞬間に円すいの雲が湧き、空気がどんと鳴る。行ったり来たりしても、しばらくは起こさない */
function barrier(o, me, dt) {
  if (o.p.engine === 'prop' || !o.alive) return 0; const v = vis(o), M = o.M || 0; let B = v.wall; if (!B || B.o !== o) B = v.wall = { o, armed: M < .97, t: 9, cool: 0 }; B.t += dt; B.cool -= dt; if (M < .94) B.armed = true;
  if (B.armed && M >= .995) { B.armed = false; if (B.cool <= 0 && !calm.matches) { B.cool = 12; B.t = 0; const mine = o === me, d = len(sub(v.pos, view.pos)); if (mine && !KC.on) { view.push = 1; view.shake = Math.max(view.shake, .75); snd('boom1', { v: .62, rate: .72 }); snd('boom2', { v: .42, rate: .84, wait: .10 }); if (!fight.over && !RUSH.S.word) RUSH.word($t('game_2'), '#fff', 1.2, 0); try { navigator.vibrate?.([24, 60, 40]); } catch {} } else if (d < 900) { snd('boom1', { at: v.pos, v: .8, rate: .76 }); snd('boom2', { at: v.pos, v: .5, rate: .86, wait: .10 }); } } }
  if (B.t > 2.2) return 0; if (B.t < .40) burn.ring(mad(v.pos, v.n, -1), 4 + 70 * B.t, (1 - B.t / .40) * .8); return smooth(B.t / .12) * smooth((2.2 - B.t) / .9) * (.86 + .14 * Math.sin(B.t * 19)) * clamp(1.25 - o.pos[1] / 9000, .35, 1);
}
const ribbon = (T, life, w0, w1, col, gain) => { let p = null; for (const q of T) { if (p) { const a = Math.min(p.a, q.a) * (1 - p.t / life) ** 1.3 * gain; if (a > .012) for (let i = 0; i < q.p.length; i++) fx.streak(p.p[i], q.p[i], w0 + p.t * w1, 2, col, a); } p = q; } };
/* 遠い機体の航跡。どちらから来て、どちらへ行くのかが、形より先に目に入る。明るい雲の前でも暗い海の上でも見えるように、薄い影の上に明るい芯を重ねる */
function pathOf(o, v, dt) {
  const L = paths[o.slot] || (paths[o.slot] = []), life = 3.2; let last = L[L.length - 1]; if (L.o !== o || last && len(sub(last.p, v.pos)) > 60 + o.V * .5) { L.length = 0; L.o = o; last = null; } for (const q of L) q.t += dt; while (L.length && L[0].t > life) L.shift(); if (!last || last.t > .09) L.push({ p: v.pos, t: 0 });
  const d = len(sub(v.pos, view.pos)), show = FIFTY && WAR.S.shot ? 0 : smooth((d - 380) / 420) * (o.alive ? 1 : .4); if (show < .02 || L.length < 3) return; const from = o.p.len * (v.k || 1) * .42, px = pxSize() * d; let b = null;
  for (let i = L.length - 1; i >= 0; i--) { const q = L[i], r = len(sub(q.p, v.pos)); if (r < from) continue; if (!b) { b = { p: mad(v.pos, norm(sub(q.p, v.pos)), from), t: q.t }; } const a = (1 - (q.t + b.t) / 2 / life) ** 1.4 * show; if (a > .02) { fx.streak(q.p, b.p, px * 1.5, 2, [.16, .17, .20], a * .42); fx.streak(q.p, b.p, px * .62, 2, [1, 1, 1], a * .85); } b = q; }
}
function wakes(dt) {                          // 翼端の筋(強く引くほど濃い)と、エンジンの煙
  const low = GLIM.on();      // 日の低い時は、薄い筋まで光って見えるので抑える
  trailT -= dt; const tick_ = trailT <= 0; if (tick_) trailT = .035;      // 遠い機体の筋は粗く置く
  for (const o of fight.all) {
    if (o.p.surf) continue; const side = o.slot, v = seen[side], L = LOOK[o.type], [x, y, z] = L.tip, T = trails[side] || (trails[side] = []), S = soot[side] || (soot[side] = []), far = fight.team ? len(sub(v.pos, view.pos)) : 0, lay = tick_ && (far < 900 || (o.layN = (o.layN || 0) + 1) % (far < 2200 ? 2 : 4) === 0); for (const Q of [T, S]) for (const p of Q) p.t += dt; while (T.length && T[0].t > 1.7) T.shift(); while (S.length && S[0].t > 3.4) S.shift();
    if (o !== fight.me && !o.sunk) pathOf(o, v, dt);
    if (!o.sunk) {
      const g1 = o.alive ? clamp((o.n - 3.2) / 3.2, 0, 1) * clamp((o.V - 80) / 70, .2, 1) : 0, now = { p: [local(v, [x, y, -z]), local(v, [x, y, z])], t: 0, a: (o.ace ? .5 : FIFTY ? 0 : low ? .010 : .03) + g1 * (low ? .42 : .60) }; if (lay) T.push(now); ribbon(lay ? T : [...T, now], 1.7, o.ace ? .20 : .045, o.ace ? .42 : .16, o.ace ? [1, .16, .08] : [1, 1, 1], 1);
      if (L.smoke > .1 && o.alive) { const k = L.smoke * smooth((o.thr - .2) / .4) * (L.flame ? 1 - .85 * smooth((o.thr - .88) / .08) : 1), s = { p: L.jets.map(j => local(v, j)), t: 0, a: k * .42 }; if (lay) S.push(s); ribbon(lay ? S : [...S, s], 3.4, .22, .55, [.20, .19, .18], 1); }
      if (lay && o.alive && o.n > 5.4 && o.V > 140) for (const s of [-1, 1]) bit({ p: local(v, [rand(-1.2, .2), .25, s * rand(.35, .85) * z]), v: mul(o.f, o.V * .90), r: .8, grow: 1.1, life: .16, col: [1, 1, 1], a: clamp((o.n - 5.4) / 3, 0, 1) * .34, drag: 0 });
    } else { ribbon(T, 1.7, .045, .16, [1, 1, 1], 1); ribbon(S, 3.4, .22, .55, [.20, .19, .18], 1); }
  }
}
const SPECKS = Array.from({ length: 140 }, () => [rand(0, 1), rand(0, 1), rand(0, 1)]);
function specks(v) { const me = fight.me, k = PLUNGE.S.full ? PLUNGE.S.k : 0;      // すぐ横を流れる粒。速さが目で分かるように。急降下では、多く、長く、明るく
  if (calm.matches || !me.alive || cam.zoom && k < .1 || view.open > 0 || FIFTY && (CODA.S.on || me.pos[1] > 6500)) return; const B = 95, c = view.pos, a = lerp(cam.zoom ? 0 : clamp((v - 70) / 200, .05, 1) * .10, .55, k), L = lerp(.020 * v, .095 * PLUNGE.long(v), k), wd = .02 + .05 * k, f = me.f;
  for (let i = k > .05 ? few ? 69 : 139 : 39; i >= 0; i--) { const s = SPECKS[i], p = [0, 1, 2].map(i => c[i] + (((s[i] * B - c[i]) % B + B) % B) - B / 2), d = sub(p, c), z = dot(d, view.fwd); if (z < 5 || Math.hypot(...mad(d, f, -dot(d, f))) < 7) continue; fx.streak(mad(p, f, L), p, wd, 2.3, [1, 1, 1], a * (i > 39 ? k : 1) * smooth((z - 5) / 12)); }
}
/* 曳光弾。自分の弾は、撃っている手応えが出るように太く長く光らせ、間の弾も薄く見せる */
function drawShots() { const me = fight.me; for (const b of fight.shots) { const mine = b.by === me, hot = b.by.tracer; if (!b.lit && !mine && !hot) continue; const p = mad(b.pos, b.v, lag), far = Math.min(mine || hot ? .024 : .016, b.age + .002); const q = mad(p, b.v, -far), a = clamp(1.25 - b.age * .42, .3, 1), c = b.R.glow; if (mine && b.lit) { fx.streak(mad(p, b.v, -far * 1.3), p, b.R.w * 5, 0, [c[0], c[1] * .55, c[2] * .35], a * .30); fx.streak(q, p, b.R.w * 1.9, 0, [c[0], c[1] * .72, c[2] * .5], a); } else fx.streak(q, p, b.R.w * (mine ? .9 : hot ? 1.7 : 1), 0, c, a * (b.lit || hot ? 1 : .34)); } }

/* 開始画面:選んだ2機が編隊からほどける場面。時刻ごとに、大きな雲へ横から日が差す場所と向きを選ぶ */
const STAGE = { noon: [-700, 2250, 2300, 340], late: [-408, 2250, 1484, 337], dusk: [1625, 2200, 517, 312], night: [-408, 2250, 1484, 337] };
function menuScene(dt) {                      // 임무 の画面で、2機を飛ばして見せる(duty.js)
  const r = PAGE.box($('opView')), ph = Math.max(150, r.height); CX = r.left + r.width / 2; CY = r.top + ph * .56;
  if (!craft.me || !craft.foe) return; const t = calm.matches ? 2 : clock, A = AIRCRAFT[craft.me.id], F = AIRCRAFT[craft.foe.id], s = (A.len + F.len) / 28, s_ = s, tall = r.width < ph * .85;
  const [bx, by, bz, head] = STAGE[prefs.hour], ha = (head - 354) * PI / 180, hc = Math.cos(ha), hs = Math.sin(ha), R = v => [v[0] * hc - v[2] * hs, v[1], v[0] * hs + v[2] * hc], sway = Math.sin(t * .22) * .10, B = add([bx, by, bz], R([700 * Math.sin(t * .05), 60 * Math.sin(t * .031), 0]));
  const pose = (side, pos, n, roll) => { const v = seen[side], c = craft[side]; setSeat(c, false); v.pos = pos; v.n = norm(R(n)); v.u = spin(flat(UP, v.n), v.n, roll); v.r = cross(v.n, v.u); c.root.visible = true; c.root.position.fromArray(pos); orient(c.root, v.n, v.u, v.r); c.surfaces(.2, .2 * Math.sin(t), 0, .1); if (c.disc) c.disc.uT.value = t * 23; };
  const crew = ['m2', 'm3', 'm4', 'f2', 'f3', 'f4'].filter(s => craft[s]?.root.visible); for (const s of ['me', 'foe', ...crew]) stores(s, prefs.arms ? LOADOUT[craft[s].id]?.n : -1);
  pose('me', add(B, R([Math.sin(t * .5) * .4, Math.sin(t * .63) * .3, 0])), [.74, .06, .67], .62 + Math.sin(t * .7) * .06);
  pose('foe', add(B, R(mul(tall ? [3.6, 10.6 + Math.sin(t * .47) * .4, -15] : [15, 8.6 + Math.sin(t * .47) * .5, -18], s))), [-.62, .10, .78], -.72 + Math.sin(t * .55) * .07);
  for (const s of crew) { const i = +s[1], mine = s[0] === 'm', q = mine ? tall ? [[-9, 3.2, -20], [-17, 6, -36], [10, 5, -44]] : [[-17, 1.5, -17], [-34, 4, -36], [-12, 7, -52]] : tall ? [[10, 13, -34], [-5, 17, -48], [17, 19, -60]] : [[31, 12, -34], [2, 15.5, -44], [44, 18, -62]], j = q[i - 2]; pose(s, add(B, R(add(mul(j, s_), [Math.sin(t * .5 + i) * .5, Math.sin(t * .57 + i * 2) * .5, 0]))), mine ? [.74, .06, .67] : [-.62, .10, .78], (mine ? .60 : -.70) + Math.sin(t * .6 + i) * .06); }
  const f = norm(R([-.10 + sway, -.085, -1])), fov = wideFov(46), k = H / 2 / Math.tan(fov * PI / 360), far = s * Math.max((tall ? 17 : 24) * k / (r.width * .95), (tall ? 23 : 17) * k / (ph * .82));   // 2機が枠に収まる距離
  view.f = f; view.u = UP; view.shake = 0; view.fov = 46; cam.pit = 0; aimCamera(add(mad(B, f, -far * .90), R(mul([tall ? 1.7 : 6.4, tall ? 4 : 3, 0], s))), f, UP, fov, true);
  world.update(camera, dt); light(seen.me.pos); fx.begin(); fx.px.value = pxSize(); fx.eye = view.pos; fx.fwd = view.fwd; for (const side of ['me', 'foe', ...crew]) jets({ type: craft[side].id }, seen[side], 1); moveBits(dt, fx); fx.end();
}
const pxSize = () => Math.tan(camera.fov * PI / 360) * 1.1 / H;
function light(p) {                          // 日差し。雲の陰に入れば弱まる
  sunny += (clouds.sunlit(p) - sunny) * (mode === 'fight' ? .10 : 1); const E = air.sunAt(p[1]), k = (.06 + .94 * sunny) * WX.sun(p); for (const l of [sunLight, sunIn]) { l.color.setRGB(E[0] * k, E[1] * k, E[2] * k); const d = l === sunIn ? 8 : 40, c = l === sunIn && fight ? local(vis(fight.me), [...LOOK[fight.me.type].eye, 0]) : p; l.target.position.fromArray(c); l.position.set(c[0] + SUN.x * d, c[1] + SUN.y * d, c[2] + SUN.z * d); } }
const EXPO = { noon: 1.0, late: 1.25, dusk: 2.3, night: 2.2, morn52: 1.28 };
function paint() { if (!FIFTY || !CODA.plate()) skyPaint(); }      // 1950年代の編の、室内の絵(plate.js)の間は、景色を描かない
function skyPaint() {                         // 景色・雲・効果・操縦席の順に重ねる
  camera.near = 1.2; camera.far = 130000; camera.updateProjectionMatrix();
  post.draw(scene, camera, fxScene, cam.pit ? inner : null, { sun: SUN, sunE: mul(air.sunAt(view.pos[1]), coverOn ? FRONT.S.sun : prefs.hour === 'night' ? .34 : 1), exp: coverOn ? FRONT.EXP : EXPO[prefs.hour] * (FIFTY && SCENE.S.expo || 1), dazzle: coverOn ? FRONT.S.haze : null, blur: !SLIM && PICK.S.gust ? PICK.S.gust.blur : (mode === 'fight' || mode === 'reel') && !few && !paused && !calm.matches && !KC.far ? .40 : 0, wet, rays: FIFTY ? (APRON.S.on ? .14 : .3) : 1, warp: burn.hot && !calm.matches ? burn.warp : null, rush: rushNow(), deep: fx.deep, glare: FIFTY ? SCENE.S.glare : 1, ghost: FIFTY ? (CODA.S.on ? 0 : .40) : 1, star: FIFTY ? 1 : 0, to: FIFTY ? SCENE.S.to : null });
}
/* 景色の流れ(post.js)。[進む先の画面の位置, 強さ]。速いほど、低いほど、後燃器を入れた瞬間ほど強い */
function rushNow() {
  if (!SLIM && PICK.S.gust) return PICK.S.gust.rush; const me = fight?.me; if (mode !== 'fight' || paused || calm.matches || !me?.alive || fight.over || KC.on || view.open > 0 || view.look > .3 || FIFTY && CODA.S.on) return null; const q = spot(mad(view.pos, me.f, 4000)); if (!q.on) return null;
  const v = smooth((me.V - 150) / 210), low = v * (1 - smooth((me.pos[1] - Math.max(0, me.ground || 0) - 60) / 700)), k = PLUNGE.S.full ? PLUNGE.S.k : 0, z = (.018 * v + .010 * low + .032 * view.kick) * (cam.zoom ? lerp(.4, 1, k) : 1) + .055 * k; return z > .003 ? [clamp(q.x / W, -.2, 1.2), clamp(1 - q.y / H, -.2, 1.2), z] : null;
}
function veils() {                            // 強いGで端から暗く、被弾で赤く
  const me = fight && mode === 'fight' ? fight.me : null, dark = me && me.alive && !(FIFTY && SCENE.outer?.()) ? clamp((me.n - 5) / 4, 0, 1) * .22 + me.strain * .85 + (me.stall ? .25 : 0) : 0, fog = view.mist = me ? inCloud(view.pos) : 0; wet = clamp(wet + (fog > .5 || (WX.S.wet || 0) > wet + .06 ? .05 : -.006), 0, 1);
  $('dark').style.opacity = Math.min(.96, dark).toFixed(2); $('hurt').style.opacity = (flash * (cam.pit ? .7 : 1)).toFixed(2);
}

/* ---------- 進行 ---------- */
let flash = 0, fitWas = null, downT = 0, newT = 0;                 // downT: 自分が落とされてからの秒数  newT: 乗り換えた直後の秒数
const PLACES = [[0, 1500], [-5200, 5200], [6800, 6400], [-2600, -9000], [8600, -6200], [12400, 1800], [-6200, -10500]];      // 開戦の場所。0〜2 は海の上、3 からは陸に近く、4 と 5 は거제도の山と湾、6 は통영の北
/* 開始画面に出す組の数 */
const crewNow = () => page === 'free' && prefs.goal !== 'air' ? [prefs.pack, 1] : [1, 1];
function start() {
  if (fight?.net) return MEET.again(); if (!SLIM && fight?.school) return mode === 'fight' ? SCHOOL.start() : SCHOOL.duel();
  if (fight?.run) return fight.run.daily ? DAILY.start() : startRun(fight.run.from);
  if (page === 'duty') return launchDuty(); if (prefs.goal !== 'air') return FREE.launch();
  if (!world || !craft.me || !craft.foe || craft.me.id !== prefs.me || craft.foe.id !== prefs.foe) return;
  const [us, them] = SIZES[prefs.size], w = newFight({ us, them, me: prefs.me, foe: prefs.foe, skill: prefs.skill, start: prefs.start, alt: prefs.alt, arms: prefs.arms, assist: prefs.aim > 0, seed: (Math.random() * 1e9) | 0, at: oneOf(...MAPS[prefs.map].spots), apart: DUEL.MEET, even: true, far: !SLIM && prefs.arms && prefs.start === 'front' ? afar(prefs.me, prefs.foe) : 0 }); w.alt = prefs.alt; w.map = prefs.map; begin(w);
}
/* 雲の中で始まらないよう、最初の8秒の道が晴れている所まで、全機をまとめてずらす。遠くから始める時は、相手が来る道に山がかからないことも見る。守る相手や訓練のある時は、決めた場所のまま */
function clearStart(w) {
  if (!world || w.play || w.drill || w.wards?.length || w.op || w.net && !(w.net.duo && w.net.host)) return; const me = w.me, f = horiz(me.f), r = cross(f, UP), T = [0, .8, 1.6, 2.4, 3.2, 4.2, 5.4, 6.8, 8], O = [[0, 0], [75, 10], [-75, 10], [160, 40], [-160, 40], [0, 90], [0, -50]], S = [], cost = D => { let c = 0; for (const t of T) { const p = add(mad(me.pos, me.f, me.V * t), D), k = t < 4 ? 1 : .5; for (const [x, y] of O) c += k * clouds.inside(add(p, add(mul(r, x), [0, y, 0]))); if (p[1] - Math.max(0, groundAt(p[0], p[2])) < 420) c += 9; } if (w.meet > 7) for (const o of w.them) for (const t of [0, 2, 4, 6, 8, 10, 12]) { const p = add(mad(o.pos, o.f, o.V * t), D); if (p[1] - Math.max(0, groundAt(p[0], p[2])) < 300) c += 9; } return c; };
  for (const y of [0, -140, -280]) for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) S.push([i * 700, y, j * 700]); S.sort((a, b) => len(a) - len(b)); let best = S[0], top = 1e9; for (const q of S) { const c = cost(q); if (c < top) { top = c; best = q; } if (c < .05) break; } if (len(best)) for (const o of w.all) { o.pos = add(o.pos, best); o.trace = []; }
}
function begin(w, on) {                       // 用意した場面から戦闘を始める。訓練もここを通る。on: 동반 출격 で、同じ時代のまま出直す時(撃墜の場面は、前の出撃の分も残しておく)
  hideTitle(); if (!SLIM) FRONT.drop(); GUIDE.hide(); SETUP.close(); MANUAL.close(); for (const id of ['medals', 'sources', 'pass', 'specs']) if ($(id)) $(id).hidden = true;      // 形を読み込む間に開いた画面が、戦いの上に残らないように
  post.hole.w = 0; if (!SLIM) skyFor(w); clearStart(w); if (on && fight) { CLIP.keep(fight); REEL.keep(fight); } else { CLIP.reset(); REEL.begin(w); } if (!w.run) SNAP.reset(); if (!SLIM) $('share').hidden = $('homeTip').hidden = true; fight = w; know = w.know; RUSH.begin(w); if (!on) STAT(w.net ? 'meet' : w.run ? w.run.daily ? 'daily' : 'run' : w.op ? 'duty' : w.drill ? 'drill' : 'free');
  for (const o of w.all) o.p.sight.gate = 1.3; fleet([w.us.length, w.them.length]); for (const s of WARDS) if (craft[s]?.surf) scrap(s); convoy(w.wards || []); STANCE.ready(); HALO.warm(1e9); if (craft.me) markSpots(craft.me.kit); world.low.ready(); GROUND.begin(w); mode = 'fight'; overT = lag = flash = hitMark = downT = newT = markT = 0; RU.pops = []; note = null; feed = []; bits = []; trails = {}; soot = {}; paths = {}; fitWas = { ...fight.me.fit }; ammoShown = -1; armShown = ''; duo = duoWas = ''; duoT = 1; band = bandHome(); showDuo(); cue = { ok: 0, why: '', t: 0 }; hint = { id: '', kase: '', t: 0, since: 0, jobs: null }; Object.assign(once, { msl: 0, keep: 0, flare: 0 }); openMoves(false); openOrders(false); sweepBirds(); for (const o of w.all) shelve(o); showOrder();
  leaveReview(); shrink(); held.clear(); letGo({ pointerId: stick.id }); release(); GRIP.fresh(); wake(); stingReady(); tuneSound(prefs.me, prefs.foe);
  document.body.classList.remove('menu', 'cine'); for (const id of ['cover', 'ops', 'end', 'quit', 'redo']) if ($(id)) $(id).hidden = true; if (!SLIM) { FINALE.drop(); SOLO.off(false, true); medalWarm(); } $('hold').hidden = $('eye').hidden = false; $('pad').hidden = !touch;
  document.body.classList.toggle('escort', shadowOn()); if (!SLIM) $('replay').hidden = false; label($('look'), shadowOn() ? $t('game_3') : $t('game_4')); BESIDE.k = 0; for (const o of w.all) showPlane(o.slot, o, 0, true); view.open = w.start === 'front' && !w.drill && prefs.view !== 'pit' && !calm.matches && !w.play ? on ? 2.2 : OPEN : 0; view.look = 0; view.d = chaseD(fight.me.p.len); view.h = view.d * .25; view.shake = 0; view.fov = wideFov(60); moveCamera(0, true); world.uni.uTime.value %= 600; pause(false); cv.focus({ preventScroll: true });
}
function pause(on) {
  if (fight?.net && mode === 'fight') return MEET.hold(on);      // 人どうしの戦いは止まらない(meet.js)
  if (fight?.play && mode === 'fight') return SCENE.pause(on);   // 비행 일지 では、止めると表紙の内側が開く(scene.js)
  paused = on; dirty = true; $('stop').hidden = !on; GRIP.rest(on); if (on) { held.clear(); release(); openMoves(false); openOrders(false); $('stop').classList.remove('live'); HALT.words(); HALT.on(); $('goOn').focus({ preventScroll: true }); } else { HALT.clear(); SETUP.close(); MANUAL.close(); } mixSound();
}
/* 勝ち 1、引き分け 0、負け -1。時間切れは判定点で決める。境目は、画面の字(debrief.js、teamlog.js)と同じ */
const resultOf = w => w.over.win ? 1 : w.over.lose ? -1 : w.over.both || Math.abs(w.over.pts) <= 4 ? 0 : Math.sign(w.over.pts);
function finish() {
  if (fight.drill) return endCase();
  if (fight.net) return MEET.finish(); if (!SLIM && fight.school) return SCHOOL.end();
  if (fight.run) return runEnd();
  mode = 'end'; if (!fight.run) { const n = fight.team ? fight.kills.filter(k => k.of.team && !k.ward && k.tag === 'me' && k.how !== 'crash').length : fight.over.win ? 1 : 0; RUNLOG.kills += n; BOOK.add(fight.me.type, { k: n, n: 1 }); saveRun(); medalEnd(fight, !!fight.over.win); } document.body.classList.remove('cine'); openMoves(false); hint.id = ''; showHint(); const shots = by => { const L = fight.events.filter(e => e.k === 'fox' && e.by === by); return L.length ? $t('game_6', L.filter(e => e.m.dmg >= 3).length, L.length) : $t('game_7'); };
  const [head, why] = explain(fight, U), m = fight.me, sum = o => Object.entries(o.took).reduce((a, [k, n]) => { const z = k[0] === 'w' ? $t('game_8') : { engine: $t('game_9'), pilot: $t('game_10'), tail: $t('game_11'), body: $t('game_12') }[k]; a[z] = (a[z] || 0) + n; return a; }, {}), list = o => Object.entries(sum(o)).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join(', ');
  stampGrade(fight.drill || shadowOn() ? '' : fight.rush?.grade); plainCard(); $('verdict').textContent = head; $('why').textContent = wa(why);          // 機体名の途中で改行させない
  const row = (k, v) => `<span>${k} <b>${v}</b></span>`; $('tally').innerHTML = fight.team ? teamTally(row, shots) : row($t('game_13'), `${fight.t / 60 | 0}:${String(Math.round(fight.t) % 60).padStart(2, '0')}`) + row($t('game_14'), m.fired ? $t('game_15', m.hits, m.fired, (100 * m.hits / m.fired).toFixed(0)) : $t('game_16')) + row($t('game_17'), Math.max(...fight.log.map(l => l.n)).toFixed(1)) + (m.msl ? row($t('game_18'), shots('me')) : '') + (fight.foe.msl && fight.events.some(e => e.k === 'fox' && e.by === 'foe') ? row($t('game_19'), shots('foe')) : '') + (m.hits ? row($t('game_20'), list(fight.foe)) : '') + (fight.foe.hits ? row($t('game_21'), list(m)) : '');
  fight.duty ? dutyEnd() : plainEnd(); $('end').classList.toggle('lost', resultOf(fight) < 0); $('end').hidden = false; $('pad').hidden = $('hold').hidden = $('eye').hidden = true; drawTrack(); mixSound(); $($('next').hidden ? 'again' : 'next').focus({ preventScroll: true });
  CLIP.offer(); REEL.offer(); dyeCheck();      // 新しく開いた塗装
}
function drawTrack() {                        // 上から見た飛行の跡。右の細い欄は高度
  const c = $('track'), k = Math.min(2, devicePixelRatio || 1), w = c.clientWidth, h = c.clientHeight, x = c.getContext('2d'); c.width = w * k; c.height = h * k; x.scale(k, k); if (fight.team) return teamTrack(x, w, h); const L = fight.log, P = L.flatMap(l => [l.p, l.e]), lo = i => Math.min(...P.map(p => p[i])), hi = i => Math.max(...P.map(p => p[i])), [x0, x1, z0, z1, y0, y1] = [lo(0), hi(0), lo(2), hi(2), lo(1), hi(1)], mw = w - 74, s = Math.min((mw - 20) / Math.max(400, x1 - x0), (h - 20) / Math.max(400, z1 - z0));
  const X = p => mw / 2 + (p[0] - (x0 + x1) / 2) * s, Z = p => h / 2 + (p[2] - (z0 + z1) / 2) * s, Y = (p, i) => [mw + 12 + i / L.length * 54, h - 10 - (p[1] - y0) / Math.max(300, y1 - y0) * (h - 20)]; x.lineJoin = x.lineCap = 'round';
  for (const [key, col] of [['e', RED], ['p', '#fff']]) { x.strokeStyle = col; x.lineWidth = 1.8; x.beginPath(); L.forEach((l, i) => i ? x.lineTo(X(l[key]), Z(l[key])) : x.moveTo(X(l[key]), Z(l[key]))); x.stroke(); x.lineWidth = 1.3; x.beginPath(); L.forEach((l, i) => i ? x.lineTo(...Y(l[key], i)) : x.moveTo(...Y(l[key], i))); x.stroke(); const a = L[0][key], b = L[L.length - 1][key]; x.fillStyle = col; x.beginPath(); x.arc(X(a), Z(a), 3, 0, 7); x.fill(); if (key === 'e' ? !fight.foe.alive : !fight.me.alive) { x.lineWidth = 2.4; x.beginPath(); for (const q of [-1, 1]) { x.moveTo(X(b) - 6, Z(b) - 6 * q); x.lineTo(X(b) + 6, Z(b) + 6 * q); } x.stroke(); } }
  x.fillStyle = 'rgba(201,214,248,.9)'; x.font = `600 11px ${KR}`; x.textAlign = 'right'; x.fillText($t('game_22'), w - 6, 12); const km = s * 1000; x.textAlign = 'left'; x.strokeStyle = 'rgba(201,214,248,.9)'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(8, h - 8); x.lineTo(8 + km, h - 8); x.stroke(); x.fillText('1km', 10, h - 13);
}
function toMenu() { if (!SLIM) { FINALE.off(); SCHOOL.off(); } POWER.home(); GUIDE.hide(); FRESH.look(); GROUND.clear(); for (const s of WARDS) if (craft[s]?.surf) scrap(s); if (fight?.net) MEET.quit(); leaveRun(); leaveReview(); shrink(); leaveBoard(); sweepBirds(); sweepBirds(); mode = 'menu'; document.body.classList.remove('cine'); document.body.classList.add('menu'); fight = null; feed = []; bits = []; $('end').hidden = $('pad').hidden = true; $('hold').hidden = $('eye').hidden = $('quit').hidden = true; mixSound(); giveBack(); ready(); page === 'duty' ? openOps() : goPage(page); }

const PART = { engine: $t('game_23'), wingL: $t('game_24'), wingR: $t('game_25'), tail: $t('game_26') };
function advance(dt) {
  if (fight.team && !fight.over) { if (!fight.me.alive && (downT += dt) > 2.8 && !fight.net && !fight.play) changeSeat(); newT = Math.max(0, newT - dt); }
  HANDS.dress(); GRIP.frame(dt); if (!fight.play || fight.play.flair) soften(dt); shrink(); const { me, foe, all: planes } = fight, was = fight.over, k = fight.play ? SCENE.keys() : fight.net ? MEET.keys() : view.open > .25 && fight.rt?.hush ? { x: 0, y: 0 } : keys(), D = fight.drill; if (D) drillWait(k); const slow = fight.play ? SCENE.pace(dt) : faceoff(fight) && !was ? MEET.pace(dt) : (RUSH.pace(dt) ?? (fight.run ? runPace(dt) : !SLIM && fight.school ? SCHOOL.pace(dt) : 1)) * FLAIR.pace(dt) * (KC.rate() ?? (D?.wait ? 0 : D?.res ? .12 : was ? (overT < 1.1 ? .35 : overT < 1.3 ? .8 : 1) : downT > 0 && downT < .8 ? .45 : newT > 0 ? .5 : $('moves').hidden && $('orders').hidden ? 1 : .3)), hands = prefs.ctl === 'direct' ? 'direct' : cam.pit ? 'seat' : 'auto'; lag += dt * slow; if (fight.net) fight.net.rate = slow;
  let ran = 0; while (lag >= STEP) { const c = pilot(me, foe, fight.over ? { x: 0, y: 0 } : k, hands, STEP, fight); stepFight(fight, c, STEP); lag -= STEP; ran = 1; if (D && !D.res) watchDrill(fight, STEP); } if (D && drillEnd(dt)) return;
  if (!was && fight.over) { if (!fight.net && !fight.school) medalSolo(fight); if (!fight.team && !fight.drill && fight.over.win) pop([$t('game_27'), 0, 'kill'], 1); }
  if ((fitT -= dt) < 0) { fitT = 1; if (!RU.busy) fitModels(); }
  if (ran) once.flare = 0; if ((down('g') || thumb.flare) && (once.wait -= dt) <= 0) askFlare();              // 押し続ければ少しずつまく
  bus.pace = slow; hear();
  for (const o of planes) if (o.crashed && !o.sunk && !o.p.surf) { WRECK.impact(o); o.sunk = true; }
  agePops(dt); if (fight.run) runFrame(dt);
  if (!fight.play) { RUSH.frame(dt); GUIDE.frame(dt); } if (!SLIM && fight.school && SCHOOL.frame(dt)) return;      // 課が変わって、場面を替えた(school.js)
  for (const e of fight.fx.splice(0)) {
    if (fight.play && SCENE.event(e)) continue;
    if (e.k === 'run') { runEvent(e); continue; }
    if (e.k === 'rush') { RUSH.event(e); continue; }
    if (e.k === 'ammo') { GRIP.ammo(e); continue; }
    if (e.k === 'shadow') { shadowEvent(e); continue; }
    if (e.k === 'net') { MEET.event(e); continue; }
    if (GROUND.event(e)) continue;
    if (e.k === 'splash') { splashAt(e.pos, groundAt(e.pos[0], e.pos[2]) < 1, e.big * 5); continue; }
    if (e.k === 'call' || e.k === 'down' || e.k === 'mark') { radio(e); continue; }
    if (e.k === 'flash') { const v = vis(e.of), a = local(v, [e.at[0] + .25, e.at[1], e.at[2]]); bit({ p: a, v: mul(e.of.f, e.of.V), r: rand(.9, 1.5) * e.big * (e.of === me ? 3.4 : 2.2), grow: .3, life: .035, col: [1, .74, .38], a: .9, glow: 1 }); if (e.of === me && !cam.pit) bit({ p: a, v: mul(e.of.f, e.of.V * .82), r: .16, grow: 1.3, life: rand(.22, .40), col: [.80, .80, .80], a: .30, drag: .6 }); continue; }
    if (e.k === 'boom') { blast(e.pos, mul(me.f, 60), 1.6); continue; }
    if (e.k === 'awake') { SCOPE.awake(e.m); continue; }
    if (e.k === 'burst') HITFX.burst(e);
    if (e.k === 'fox' || e.k === 'flare' || e.k === 'burst') { tellArms(e); continue; }
    if (onSurf(e.on)) { sparkAt(e.pos, e.he, [0, 4, 0]); if (e.on.p.surf === 'land' && Math.random() < .4) splashAt(e.pos, false, 1); if (e.by === me) { hitMark = .3; HITFX.S.kind = Math.max(HITFX.S.mark > 0 ? HITFX.S.kind : 0, e.he > 1.2 ? 1 : 0); HITFX.S.mark = HITFX.S.span = .24; } continue; }
    HITFX.hit(e);
    const on = e.on, mine = on === me; if (!(mine && cam.pit)) sparkAt(swollen(on, e.pos), e.he, mul(on.f, on.V));
    if (mine) { flash = Math.min(1, flash + .25 + e.he * .35); view.shake = Math.max(view.shake, .45 + e.he * .2); shot(240, .18, 1.6 + e.he * .5, 'lowpass'); try { navigator.vibrate?.(25); } catch {} for (const p in PART) if (me.fit[p] < .7 && fitWas[p] >= .7) say(PART[p], '#ffb3bb'); fitWas = { ...me.fit }; if (me.fire && !me.lit_) { me.lit_ = 1; say($t('game_31'), '#ff6a78', 3); } }
    else if (e.by === me) { hitMark = .3; if (Math.random() < .5 && !sndHas('fx', 'tink1')) shot(3000, .05, .22); if (on.fire && !on.lit_) { on.lit_ = 1; if (!FIFTY) say($t('game_32'), GOLD); } }
  }
  if (me.alive) { view.shake = Math.max(view.shake, PLUNGE.rattle, me.stall ? .42 : me.shake * .30, me.firing ? .16 + me.p.guns[0].rps * 0 + (me.p.guns.some(q => q.kind === 'n37' || q.kind === 'gsh30') ? .12 : 0) : 0); }
  for (const o of planes) if (!o.alive && !o.popped && o.p.surf) GROUND.fell(o); for (const o of planes) if (!o.alive && !o.popped) { HITFX.kill(o); WRECK.kill(o); KC.fell(o); }      // 壊れ方の用意がある機体は、ここで popped になる
  for (const o of planes) if (!o.alive && !o.popped) { o.popped = 1; if (o.sunk) continue; const q = loud(o.pos); blast(vis(o).pos || o.pos, mul(o.f, o.V), o.why === 'pilot' ? .35 : .9); view.shake = o === me ? 1 : Math.max(view.shake, .4 * q); shot(420, 1.2, 2.2 * q, 'lowpass'); shot(120, 1.9, 3.6 * q, 'lowpass'); }
  if (shadowOn() && (k.fire || once.msl > 0)) { once.msl = 0; if (!note) say($t('game_33'), GOLD, 2); }
  askArms(dt); if (!fight.play) tellMiss(); cueAlert(dt); if (!SLIM) SCOPE.tick(dt); if (!fight.over && !fight.play) { aimCue(dt); if (!D && !fight.school && !shadowOn() && !onSurf(foe)) { coach(dt); if (fight.team) coachPair(dt); } } cueDive(dt); if (touch) showArms(me);
  flash = Math.max(0, flash - dt * 2.6); hitMark = Math.max(0, hitMark - dt); markT = Math.max(0, markT - dt); feed = feed.filter(f => (f.t -= dt) > 0); if (note && (note.t -= dt) < 0) note = null;
  const t = dt * slow; if (world.coast) world.coast.guests.length = 0; for (const o of planes) showPlane(o.slot, o, t); if (GROUND.on()) GROUND.step(t); if (fight.over) overT += dt; PLUNGE.step(dt, t); FLAIR.step(dt, t);
  KC.ghost(t); HITFX.step(t, dt); WRECK.step(t); BAIL.step(t); WRECK.idle();
  document.body.classList.toggle('cine', !!fight.over && mode === 'fight' && overT > .5 && fight.over.t < fight.limit);
  KC.tick(dt, t);
  if (mode === 'fight' && fight.over && overT > (KC.on ? 1e9 : fight.over.t >= fight.limit ? 1 : D ? 2.6 : 4.6) && (!faceoff(fight) || MEET.ready())) return finish();
  moveCamera(dt); standYear(); setSeat(hulk(me), !!cam.pit); if (cam.pit) hulk(me).pit.update(dt, gauges(me, foe), me.sx, me.sy); world.update(camera, t); light(vis(me).pos);
  KC.after(); swellAll();
  fx.begin(); fx.px.value = pxSize(); fx.eye = view.pos; fx.fwd = view.fwd; for (const o of nearFirst(planes)) if (!o.sunk && !o.p.surf) { const mine = o === me && cam.pit; if (!mine) jets(o, vis(o), o.alive ? o.thr * o.fit.engine : 0, vis(o).k || 1); smokeFrom(o, vis(o), t); const wantMist = o.alive ? clamp((o.n - 4.2) / 3.4, 0, 1) * clamp((o.V - 95) / 60, 0, 1) * clamp(1.25 - o.pos[1] / 9000, .15, 1) * (FIFTY ? 0 : 1) : 0; o.mist = (o.mist || 0) + (wantMist - (o.mist || 0)) * (1 - Math.exp(-t * 5)); const wall = barrier(o, me, t); if (!mine) { burn.mist(o, vis(o), o.mist); if (wall > .02) burn.cone(o, vis(o), wall); } }
  HITFX.trail(t);
  wakes(t); drawShots(); if (GROUND.on()) GROUND.draw(t); WX.draw(); (fight?.play?.view || fight?.play?.leaf)?.paint?.(fight, fight.chap); drawMissiles(t); specks(me.V); PLUNGE.draw(); moveBits(t, fx); fx.end();
}
/* 炎や水蒸気の描ける数には限りがあるので、近い機体から渡す */
const nearFirst = L => L.length < 3 ? L : L.map(o => [len(sub(o.pos, view.pos)), o]).sort((a, b) => a[0] - b[0]).map(q => q[1]);
const loud = p => fight.team ? clamp(900 / len(sub(p, view.pos)), .06, 1) : 1;                 // 遠い爆発は小さく聞こえる
/* 落とされたら僚機を引き継ぐ */
function changeSeat() {
  KC.stop();
  const old = fight.me, n = takeOver(fight); if (!n) return; downT = 0; newT = .9; movePit(hulk(old), hulk(n)); setSeat(hulk(old), false); held.clear(); release(); fitWas = { ...n.fit }; ammoShown = -1; armShown = ''; hint = { id: '', kase: '', t: 0, since: 0, jobs: null }; showHint(); note = null; Object.assign(once, { msl: 0, keep: 0, flare: 0 }); showOrder();
  showPlane(n.slot, n, 0, true); view.look = 0; view.shake = 0; view.d = chaseD(n.p.len); view.h = view.d * .25; view.fov = wideFov(60); moveCamera(0, true); post.cut(); say($t('game_34', n.no), SKY, 2.6);
}
/* 操縦席の計器に渡す値 */
function gauges(me, foe) {
  const v = vis(me), d = sub(foe.pos, me.pos), r = len(d), x = [dot(d, v.n), dot(d, v.r)], now = new Date();
  return { ias: iasOf(me.V, me.pos[1]) * 3.6, alt: me.pos[1], vy: me.f[1] * me.V, g: me.n, mach: me.M, aoa: me.aoa / DEG, rpm: (me.p.engine === 'prop' ? 62 + 34 * me.thr : 60 + 40 * me.thr) * (.3 + .7 * me.fit.engine), power: me.thr, engine: me.fit.engine, fuel: .52 - fight.t / 9000, hour: now.getHours() + now.getMinutes() / 60, min: now.getMinutes(), turn: clamp((me.n * dot(me.u, v.r) + me.n * Math.sin(Math.atan2(-v.r[1], v.u[1]))) * G0 / me.V, -.35, .35), slip: clamp(me.w * .08, -1, 1), roll: Math.atan2(-v.r[1], v.u[1]), pitch: Math.asin(clamp(v.n[1], -1, 1)), head: Math.atan2(v.n[0], -v.n[2]), ammo: me.ammo, msl: me.msl ? `${me.msl.K.name} ${me.msl.n}` : '', decoy: decoysOf(me), fit: me.fit, foe: foe.alive ? { az: Math.atan2(x[1], x[0]), r } : null, foes: fight.team ? fight.them.filter(e => e.alive && e !== foe).map(e => { const q = sub(e.pos, me.pos); return { az: Math.atan2(dot(q, v.r), dot(q, v.n)), r: len(q) }; }) : [] };
}

let crawl = 0;                                // 20fps も出ない時の案内を出しておく秒数
let lastT = 0;
/* 描く途中で続けて失敗した時。固まった画面を残さず表紙へ戻す(?1950 と ?1975 は、その編の最初の画面へ)。それでも続くなら開き直す(1分に1度まで) */
let fails = 0;
function stumble(e) {
  if (!fails++) { console.error(e); STAT('error'); } if (fails === 45) try { FIFTY ? SCENE.open() : toMenu(); UI.notice($t('game_35')); } catch (e2) { console.error(e2); }
  if (fails === 160) { let t = 0; try { t = +sessionStorage.getItem('dogfight-fell') || 0; sessionStorage.setItem('dogfight-fell', Date.now()); } catch {} if (Date.now() - t > 60000) location.reload(); }
}
function tick(now) { requestAnimationFrame(tick); try { beat(now); fails = 0; } catch (e) { stumble(e); } }
function beat(now) {
  const dt = clamp((now - lastT) / 1000 || 0, 0, .1); lastT = now; if (mode === 'load') return;
  if (!SLIM) { tendCover(); MEET.frame(); FINALE.frame(); } PORT.tick();
  if (mode !== 'fight') { WRECK.idle(2.5); if (FLAIR.S.of) FLAIR.reset(); }
  if (mode === 'review') { if (!RV.play && !dirty && (RV.rest -= dt) < 0) return; clock += dt; dirty = false; reviewScene(dt); paint(); drawHud(); veils(); return; }
  if (mode === 'drill') { if (!TR.play && !dirty && (TR.rest -= dt) < 0) return; clock += dt; dirty = false; drillScene(dt); paint(); drawHud(); veils(); return; }
  if (mode === 'demo') { if (DM.stop && !dirty) return; clock += dt; dirty = false; demoScene(dt); if (mode === 'demo') { paint(); drawHud(); veils(); } return; }
  if (mode === 'reel') { clock += dt; mixSound(); REEL.frame(dt); if (mode === 'reel') { paint(); REEL.after(); drawHud(); } return; }
  if (mode === 'clip') { clock += dt; mixSound(); CLIP.frame(); if (mode === 'clip') { paint(); CLIP.after(); } return; }
  if (!SLIM && PICK.S.over) { clock += dt; PICK.scene(dt); POWER.pace(dt); dirty = false; mixSound(); POWER.draw(); drawHud(); veils(); return; }      // 乗り換える機体を選んでいる間と、結果の空を見せている間。戦いは待たせておく(solo.js、finale.js)
  if (paused && !dirty) return; if (mode === 'menu' && page !== 'meet' && !dirty && UI.covered()) return mixSound();      // 설정などが全体を覆っている間は、下の景色を描かない。멀티플레이の間は、相手の都合で場面が進むので止めない
  if (mode === 'menu') { clock += dt; stageScene(dt); POWER.pace(dt); } else { if (!paused) { clock += dt; advance(dt); POWER.pace(dt); } else { moveCamera(0); HALT.cam(dt); } }
  showMarks();
  dirty = HALT.busy(); mixSound(); if (coverOn || craft.me && craft.foe) POWER.draw(); if (TALE || FIFTY) SCENE.after(dt); SNAP.after(); UI.pane(); PIP.draw(dt); if (TALE && typeof SLIP === 'object') SLIP.draw(); drawHud(); if (!SLIM) MEET.draw(); veils();
}
