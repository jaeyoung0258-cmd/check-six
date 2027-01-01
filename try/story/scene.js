'use strict';
/* ==================================================================
   비행 일지 の、空の上の見せ方。計器は出さず、照準の輪が1つと、その時に要る案内の絵だけを出す
   筋書き(w.play。chap.js)が w.fx に積んだ { k: 'leaf' } を受け取り、カメラ、字、声、音楽にする。맨몸판(raw.js)は、自分の見せ方(w.play.view)を持つ
   知らせは、左下に手書きの1行と鉛筆の音。선생님の言葉は明朝体、무전 は名札の付いたゴシック体。덕수 とは手振りだけで、声は無い
   声は rec.js の物だけ。ファイルが無い言葉は、字幕だけにする
   SCENE.start(長) その長を飛ぶ      SCENE.raw(長) 맨몸판      SCENE.pause 止めて表紙の内側を開く
   場面(題、指で数える 덕수)は、押せばすぐ終わり、2度目からは出ない(LOGBOOK.book.seen)
   ================================================================== */
const SCENE = (() => {
const { el, esc, later } = LEAF, S = { on: false, cut: null, hold: null, ring: null, ease: 0, slow: 0, fire: false, chase: false, aid: '', tag: null, dead: 0, film: null, wave: 0, taken: null, pic: '', rate: 1, notes: [], quiet: 0, was: null };

/* ---------- 見た目 ---------- */
{ const s = el('style'); s.textContent = `
.tale #fire{--x:78;--y:84;--d:96;background:rgba(10,22,44,.26);box-shadow:inset 0 0 0 2px rgba(255,255,255,.78)}.tale #fire::after{content:none}.tale #fire>*{display:none}.tale #fire::before{content:"";width:38px;height:38px;background:#fff;-webkit-mask:var(--shot) center/contain no-repeat;mask:var(--shot) center/contain no-repeat;opacity:.95}
.tale #fire{--shot:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='M7 21v-9c0-4 .8-7 1.500-9 .7 2 1.500 5 1.500 9v9zM14 21v-9c0-4 .8-7 1.500-9 .7 2 1.500 5 1.500 9v9z'/%3E%3C/svg%3E")}
.tale #fire.hit,.tale #fire.live{background:rgba(255,150,80,.42)}.tale #pad>#fire.shoot{box-shadow:inset 0 0 0 3px #ffc61a,0 0 18px #ffc61a88}.tale:not(.armed) #fire{display:none!important}.tale #fire.new{animation:arm .5s both cubic-bezier(.2,1.6,.4,1),beat 1.1s .5s 5}@keyframes arm{0%{transform:scale(.2);opacity:0}}@keyframes beat{50%{box-shadow:inset 0 0 0 2px #fff,0 0 0 10px #ffffff2e}}
.tale.rkt #pad #msl{display:grid!important;place-items:center;--x:176;--y:62;--d:76;background:rgba(10,22,44,.26);box-shadow:inset 0 0 0 2px rgba(255,255,255,.78);border:0}.tale #msl #mslName,.tale #msl #mslWord{display:none}.tale #msl::after{content:none}.tale #msl::before{content:"";position:absolute;left:50%;top:44%;width:36px;height:36px;margin:-18px 0 0 -18px;background:#fff;-webkit-mask:var(--rkt) center/contain no-repeat;mask:var(--rkt) center/contain no-repeat;opacity:.95;--rkt:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='M19.800 4.200c-3.700.1-6.300 1.300-8.300 3.300l-6 6 5 5 6-6c2-2 3.200-4.600 3.300-8.300zM4.700 14.900l-2 .9 1.900 1.900zM9.100 19.300l-.9 2-1.900-1.900zM4 18.600l1.400 1.400L2.200 21.800z'/%3E%3C/svg%3E")}.tale #msl #mslN{position:absolute;left:0;right:0;bottom:9px;text-align:center;font:700 13px/1 "Six Hud",sans-serif!important;opacity:.95}.tale #msl.out{opacity:.35}.tale #msl.hit{background:rgba(255,150,80,.42)}.tale #msl.good{box-shadow:inset 0 0 0 3px #ffc61a,0 0 18px #ffc61a88}.tale.rnew #msl{animation:arm .5s both cubic-bezier(.2,1.6,.4,1),beat 1.1s .5s 5}
.tale.bmb #msl::before{--rkt:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='M12 22c-2.900-2.300-4.200-5-4.200-8 0-2.700 1-4.900 2.700-6.600V5.200L8 3V1.800h8V3l-2.500 2.200v2.200c1.700 1.700 2.700 3.900 2.700 6.600 0 3-1.300 5.700-4.200 8z'/%3E%3C/svg%3E")}
.tale.eyes #pad #look{display:grid!important;place-items:center;--x:78;--y:196;--d:76;background:rgba(10,22,44,.26);box-shadow:inset 0 0 0 2px rgba(255,255,255,.78)}.tale #look>*{display:none}.tale #look::after{content:none}.tale #look::before{content:"";width:40px;height:40px;background:#fff;opacity:.95;-webkit-mask:var(--eye) center/contain no-repeat;mask:var(--eye) center/contain no-repeat;--eye:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23000' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M5.500 9.500C7.200 6.300 9.700 4.700 13 4.700c3.900 0 6.500 2.600 6.500 6.100 0 3.600-2.700 6.200-6.500 6.200H9.500M12.800 13.500 9.300 17l3.500 3.500M5.200 4.600l.3 4.900 4.700-.9'/%3E%3C/svg%3E")}.tale #look.hit{background:rgba(255,255,255,.34)}.tale.enew #look{animation:arm .5s both cubic-bezier(.2,1.6,.4,1),beat 1.1s .5s 5}.tale.eyes #hush_{z-index:9}
.tale #rest{left:calc(86px + var(--sl));top:calc(100% - 86px);width:104px;height:104px;border-color:rgba(255,255,255,.34)}
#jot{position:fixed;left:calc(var(--vw)*5 + var(--sl));bottom:calc(var(--vh)*6.5);z-index:7;margin:0;font-size:calc(var(--u)*7.4);line-height:1.2;color:#fff;text-shadow:0 1px 8px #000c,0 0 3px #000a;pointer-events:none;-webkit-mask-image:none;mask-image:none;transition:opacity .5s;white-space:nowrap}#jot.off{opacity:0}.fing #jot{left:calc(168px + var(--sl));bottom:18px}.fing #rad{bottom:12px}#rad.on~#jot,body:has(#rad.on) #jot{margin-bottom:calc(var(--u)*6.500)}#jot{transition:opacity .5s,margin .2s}
#rad{position:fixed;left:0;right:0;bottom:calc(var(--vh)*4.500);z-index:7;margin:0;text-align:center;font:600 clamp(14px,calc(var(--u)*3.9),22px)/1.45 "Six Text","Apple SD Gothic Neo","Noto Sans KR",sans-serif;color:#fff;text-shadow:0 1px 6px #000c,0 0 2px #000a;opacity:0;pointer-events:none;transition:opacity .16s}#rad.on{opacity:1}#rad small{display:inline-block;margin-right:.7em;font-weight:800;opacity:.82}
#seats{position:fixed;left:calc(var(--vw)*3 + var(--sl));top:calc(var(--vh)*4.500);z-index:6;display:flex;gap:8px;align-items:center;font:600 clamp(13px,calc(var(--u)*2.1),17px)/1 "Six Text",sans-serif;color:#fff;text-shadow:0 1px 5px #000a;pointer-events:none;opacity:0;transition:opacity .5s}#seats.on{opacity:.92}#seats svg{width:22px;height:22px;fill:#fff;filter:drop-shadow(0 1px 3px #0008)}#seats .bad svg{fill:#ffc61a;animation:blink .5s infinite alternate}@keyframes blink{to{opacity:.35}}#seats .hurt svg{fill:#d9dcd2;opacity:.7}
#hush_{position:fixed;right:calc(var(--sr) + 4px);top:2px;z-index:8;width:54px;height:50px;opacity:.62;display:none}#hush_::before{content:"";position:absolute;left:21px;top:16px;width:4px;height:17px;border-radius:2px;background:#fff;box-shadow:8px 0 #fff,0 0 5px #0008}.inair #hush_{display:block}
#aid{position:fixed;z-index:6;pointer-events:none;color:#fff;display:none}#aid.on{display:block;animation:fadein .35s both}@keyframes fadein{0%{opacity:0}}
#aid .th{position:relative;display:block;width:104px;height:104px;border-radius:50%;border:2px solid #ffffffb8;background:#0a163024}#aid .th::before{content:"";position:absolute;left:31px;top:31px;width:42px;height:42px;border-radius:50%;background:#fffffff0;box-shadow:0 2px 10px #0005;animation:roam 3.2s infinite cubic-bezier(.45,0,.25,1)}#aid .th.sw::before{animation:swing 1.15s infinite cubic-bezier(.5,0,.2,1)}#aid .th.sw::after{content:"";position:absolute;left:-26px;right:-26px;top:43px;height:18px;background:linear-gradient(#fff,#fff) 50% 50%/0 0 no-repeat,conic-gradient(from 45deg at 0 50%,#fff 0 90deg,#0000 0) 100% 50%/14px 18px no-repeat,conic-gradient(from 225deg at 100% 50%,#fff 0 90deg,#0000 0) 0 50%/14px 18px no-repeat}
@keyframes roam{0%,8%{transform:none}25%{transform:translate(-30px,4px)}48%{transform:translate(2px,-30px)}72%{transform:translate(30px,2px)}92%,100%{transform:none}}@keyframes swing{0%,100%{transform:translateX(-34px)}50%{transform:translateX(34px)}}#aid .th.lf::before{animation:pushl .7s infinite cubic-bezier(.2,0,.2,1)}#aid .th.lf::after{background:linear-gradient(#fff,#fff) 50% 50%/0 0 no-repeat,conic-gradient(from 225deg at 100% 50%,#fff 0 90deg,#0000 0) 0 50%/14px 18px no-repeat}@keyframes pushl{0%{transform:none}45%,80%{transform:translateX(-38px)}100%{transform:none}}
#aid .kc{display:grid;grid-template-columns:repeat(3,44px);gap:6px;justify-content:center}#aid .kc b{display:grid;place-items:center;height:42px;border:2px solid #ffffffc4;border-radius:7px;background:#0a163038;font:600 17px/1 "Six Text",sans-serif;box-shadow:0 3px 0 #ffffff55}#aid .kc b.w{grid-column:1/-1;width:190px;justify-self:center}#aid .kc.go b.a{animation:tapkey 1.2s infinite}#aid .kc.go b.b{animation:tapkey 1.2s .6s infinite}@keyframes tapkey{0%,45%,100%{background:#0a163038;color:#fff;transform:none}12%,30%{background:#fff;color:#0a1630;transform:translateY(3px);box-shadow:none}}
#mark{position:fixed;left:0;top:0;z-index:7;width:96px;height:96px;margin:-48px 0 0 -48px;border-radius:50%;display:none;touch-action:none}#mark.on{display:block}#mark i{position:absolute;inset:0;border-radius:50%;border:2.600px solid #ffc61a;box-shadow:0 0 16px #ffc61aaa;animation:beat2 1.1s infinite}@keyframes beat2{50%{box-shadow:0 0 0 8px #ffc61a33,0 0 20px #ffc61a}}#mark.got i{animation:none;opacity:.5}#mark svg{position:absolute;left:56%;top:58%;width:46px;height:46px;fill:#fff;filter:drop-shadow(0 2px 4px #0009);animation:poke 1.1s infinite}#mark.got svg{display:none}@keyframes poke{0%,100%{transform:translate(10px,12px)}45%,60%{transform:none}}
#white{position:fixed;inset:0;z-index:7;background:#fff;opacity:0;pointer-events:none}
#ttl{position:fixed;left:9%;top:50%;translate:0 -50%;z-index:7;margin:0;font:400 calc(var(--u)*12)/1.2 Voice,serif;color:#fff;text-shadow:0 1px 18px #06224f99;opacity:0;transition:opacity .7s;pointer-events:none}#ttl.on{opacity:1}
#pline{position:fixed;left:12%;bottom:6%;z-index:7;pointer-events:none;filter:drop-shadow(0 1px 3px #000b)}#pline svg{display:block;fill:none;stroke:#fff;stroke-width:2.6;stroke-linecap:round;stroke-linejoin:round;overflow:visible;-webkit-mask-image:var(--grain);mask-image:var(--grain)}.tale.gaze #pad,.tale.gaze #seats,.tale.still #pad{opacity:0!important;transition:none}.tale.still #pad{pointer-events:none}.film #pad,.film #hud,.film #jot,.film #rad,.film #seats{opacity:0!important}.tale body:not(.inair) #pad{opacity:0!important;pointer-events:none;transition:none}.tale .veil#dark,.tale .veil#hurt{z-index:1}.tale #sources{z-index:12;background:#dfe2d2;color:#2c3029;--ink:#2c3029;--soft:#5a6055;--sheet:#dfe2d2;--foot:#dfe2d2;--line:#0002;--edge:#0004;--hud:#2c3029;font-family:"Six Text","Apple SD Gothic Neo","Noto Sans KR",sans-serif}.tale #srList a,.tale #srList dt i{color:#2c3029}.tale #srList dt .sub{color:#5a6055}.tale #srList dl>div{grid-template-columns:minmax(0,170px) minmax(0,1fr);gap:4px 22px}.tale #sources header .bk,.tale #sources header .bk *{text-shadow:none;filter:none}.tale #srList .fic{margin:34px 0 8px;padding-top:14px;border-top:1px solid #0004}
`; document.head.append(s); }
const jotE = el('p', 'pen off'), rad = el('p'), seats = el('div'), stop = el('button'), aid = el('div'), mark = el('button', '', '<i></i>'), white = el('div'), ttl = el('p'); jotE.id = 'jot'; rad.id = 'rad'; seats.id = 'seats'; stop.id = 'hush_'; aid.id = 'aid'; mark.id = 'mark'; white.id = 'white'; ttl.id = 'ttl'; mark.type = stop.type = 'button'; stop.setAttribute('aria-label', $t('leaf_a3')); mark.setAttribute('aria-label', $t('leaf_a2')); jotE.setAttribute('role', 'status'); ttl.textContent = $t('say_title'); document.body.append(jotE, rad, seats, stop, aid, mark, white, ttl); stop.onclick = () => { if (mode === 'fight') pause_(true); };
const PLANE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.500 13.300 7 22.600 11.200V13.400L13.500 12.700 13 18.200 16 20.400V21.800L12 20.900 8 21.800V20.400L11 18.200 10.500 12.700 1.400 13.400V11.200L10.700 7Z"/></svg>', HANDP = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 3.200a1.600 1.600 0 0 1 3.200 0V10l.5-.9a1.500 1.500 0 0 1 2.900.5l.5-.5a1.500 1.500 0 0 1 2.600.9l.3-.2a1.500 1.500 0 0 1 2.400 1.200V16c0 3.600-2.400 6-6 6h-1.900c-2 0-3.300-.8-4.400-2.300L5 14.300a1.600 1.600 0 0 1 2.400-2L9 13.700z"/></svg>';
seats.innerHTML = `<span>${PLANE}</span><span id="mateIc">${PLANE}</span><span>${$t('name_mate')}</span>`;

/* ---------- 始める ---------- */
HOURS.sunset = [252, 1.1, '']; EXPO.sunset = 2.9; HOURS.dawn = [104, 7.5, '']; EXPO.dawn = 1.9;      // 日が海に触れる少し前。3권 の서해 の夕焼けと、폭격기 を撮る空
const LENT = ['view', 'paint', 'thr', 'hud', 'zoom', 'tips', 'auto', 'help'], own = Object.fromEntries([...LOAN.keys, ...LENT].map(k => [k, prefs[k]])); LOAN.own = own; if (prefs.num === undefined) prefs.num = false; if (prefs.seat === undefined) prefs.seat = false;      // これまでの版で選んだ機体や時刻は、書き換えずに残す
const dress_ = (me, foe, hour) => Object.assign(prefs, { me, foe, hour, skill: 'rookie', start: 'front', alt: 1500, arms: false, size: '2x4', view: prefs.seat ? 'pit' : 'out', paint: 'stock', thr: 'auto', hud: true, zoom: true, tips: false, auto: false, help: false }); dress_('p51', 'yak9p', 'noon');
/* 読み込みの時に用意する2機 */
const first = () => ['p51', 'yak9p'];
async function ready_(me, foe, more = []) { await Promise.all([needKit(me), needKit(foe), ...more.map(needKit)]); await board('me', me); await board('foe', foe); }
/* 1장の空と場所。初めて飛ぶ時はいつも同じ、もう一度飛ぶ時は、場所、時刻、雨の立つ所、敵の来る側が替わる */
const LAY = [{ at: [-3000, 4200], alt: 1450, head: .62, hour: 'noon', rain: [[.46, 7600], [-.62, 9800], [1.5, 6200]] }, { at: [5200, 3000], alt: 1500, head: -.95, hour: 'late', rain: [[-.38, 8200], [.70, 8800], [-1.7, 6500]] }, { at: [-6200, -1500], alt: 1400, head: 1.9, hour: 'noon', rain: [[.30, 9000], [-.80, 7400], [2.2, 6000]] }];
let lay = LAY[0];
/* 長ごとに要る声 */
const VOX = { 1: ['say_ahead', 'say_six', 'rad_down', 'rad_form'] };
/* 空の様子を、筋書きから見えるようにする。関数なので、保存した戦いには残らない */
function air_(w) { w.rain = WX.rain; w.mist = WX.inside; w.sunDir = [SUN.x, SUN.y, SUN.z]; w.lit = () => sunny; w.rainAt = p => { let b = null, r = 1e9; for (const q of WX.showers) { const d = Math.hypot(q.x - p[0], q.z - p[2]); if (d < r) { r = d; b = q; } } return b ? [b.x, WX.BASE, b.z] : null; }; }
/* 途中で消えた飛行や、뒷면で選んだ所から続ける。q: { no, n, hour, wx, s }(store.js)。tape: そこまでの帯 */
/* その日の空と機体を用意する。뒷면(verso.js)も使う */
async function stage(q) {
  clearAll(); await LATE.wait(); const D = LEAVES.get(q.no), L = D ? D.lay : LAY; lay = L[(q.n - 1) % L.length] || L[0]; const h = prefs.hour; D ? dress_(D.me, D.foe, q.hour) : dress_('p51', 'yak9p', q.hour); if (h !== q.hour) setHour(q.hour); await ready_(...D ? [D.me, D.foe, D.more || []] : ['p51', 'yak9p']);
  hideTitle(); mode = 'menu'; fight = null; S.no = q.no; S.on = true; WX.set(D ? lay.sky || D.sky || 'clear' : 'showers'); (q.wx?.sh || []).forEach(([x, z, r, k], i) => { if (WX.showers[i]) Object.assign(WX.showers[i], { x, z, R: r, k }); });
}
async function reopen(q, hold, tape) {
  await stage(q); const no = q.no, D = LEAVES.get(no), w = STORE.unpack(q.s); w.play = D ? LEAVES.api(no) : CHAP; D ? D.revive?.(w) : CHAP.revive(w); air_(w); airU.uOld.value = !D || D.old ? 1 : 0;
  PAST.begin(); begin(w); resume(w); airU.uOld.value = !D || D.old ? 1 : 0; STORE.begin(w, no, q.n, tape); KNEE.start(w); if (!tape && STORE.R) STORE.R.slip = q.slip || ''; REC.load(...(D ? D.vox : VOX[1]) || []); GROUND.S.rk = null; if (hold) { paused = true; document.body.classList.remove('inair'); }
}
/* 2장から後。長の決まり(tale.js の LEAVES)が、空、機体、筋書きを持つ。始まったら解ける約束を返す */
async function open_(no, hold) {
  clearAll(); await LATE.wait(); const D = LEAVES.get(no), B = LOGBOOK.book, T = B.turns || (B.turns = {}), td = LOGBOOK.S.today, n = td ? td.n : T[no] = (T[no] || 0) + 1; lay = D.lay[(n - 1) % D.lay.length]; const h = prefs.hour, hour = lay.hour || D.hour; dress_(D.me, D.foe, hour); if (prefs.hour !== h) setHour(hour);
  await Promise.all([ready_(D.me, D.foe, D.more || []), D.prep?.()]); const my = open_.n = (open_.n || 0) + 1; hideTitle(); mode = 'menu'; fight = null; S.no = no; S.on = true; WX.set(lay.sky || D.sky || 'clear'); const w = LEAVES.make(no, lay, n); if (my !== open_.n) return; w.slip = !td && B.slip?.no === no ? B.slip.id : ''; SLIP.start(w); S.pic = ''; airU.uOld.value = D.old ? 1 : 0; air_(w);
  PAST.begin(); begin(w); airU.uOld.value = D.old ? 1 : 0; D.dress?.(w, w.chap); takeOff(w); star(w); STORE.begin(w, no, n); KNEE.start(w); REC.load(...D.vox || []); GROUND.S.rk = null; if (hold) { paused = true; document.body.classList.remove('inair'); }
}
/* 止めておいた空を動かす */
function go_() { GEAR.level(); GEAR.vols(); paused = false; dirty = true; document.body.classList.add('inair'); mixSound(); }
/* 次の장に要る機体を、頁を読んでいる間に取り寄せておく */
const fetch_ = no => { const D = LEAVES.get(no); if (D) for (const t of new Set([D.me, D.foe, ...D.more || []])) needKit(t); };
/* hold: 紙の下で用意だけして、止めておく(SCENE.go で動きだす) */
function start(no, hold) {
  if (no > 1) return open_(no, hold); clearAll(); const B = LOGBOOK.book, n = LOGBOOK.S.today ? LOGBOOK.S.today.n + 1 : B.turn = (B.turn || 0) + 1; lay = LAY[(n - 1) % LAY.length]; if (prefs.me !== 'p51' || prefs.hour !== lay.hour) { const h = prefs.hour; dress_('p51', 'yak9p', lay.hour); if (h !== lay.hour) setHour(lay.hour); }
  const go = () => {
    hideTitle(); mode = 'menu'; fight = null; airU.uOld.value = 1; S.no = no; S.on = true; const w = CHAP.make({ site: lay }); if (n === 1) w.chap.way = -1; WX.set('showers'); lay.rain.forEach(([a, d], i) => { const f = spin(horiz(w.me.f), UP, -a); WX.showers[i].x = w.me.pos[0] + f[0] * d; WX.showers[i].z = w.me.pos[2] + f[2] * d; }); air_(w);
    PAST.begin(); begin(w); takeOff(w); star(w); if (typeof STORE === 'object') STORE.begin(w, no, n); if (typeof KNEE === 'object') KNEE.start(w); REC.load(...VOX[no] || []); REC.whistle(); if (hold) { paused = true; document.body.classList.remove('inair'); }
  }; if (craft.me?.id === 'p51' && craft.foe?.id === 'yak9p') go(); else return ready_('p51', 'yak9p').then(go);
}
/* 편대장 の機体。形は同じ F-51D で、標識だけを米空軍の星に描き替える。ポータル版では、実物の標識を出さない */
let us = null;
function star(w) {
  if (LITE) return;
  const L = w.chap?.lead, c = L && craft[L.slot]; if (!c?.kit?.skin.map?.image) return; if (!us || us.kit !== c.kit) {
    const k = c.kit.skin, n = few ? 512 : 1024, cv_ = document.createElement('canvas'), x = cv_.getContext('2d'), q = n / 1400; cv_.width = cv_.height = n; x.drawImage(k.map.image, 0, 0, n, n); x.scale(q, q);
    for (const [X, Y, rx, ry, a] of [[982, 176, 62, 62, PI / 2], [982, 370, 62, 62, -PI / 2], [151, 914, 80, 43, 0], [897, 914, 80, 43, PI]]) { x.save(); x.translate(X, Y); x.scale(rx / 62, ry / 62); x.rotate(a); x.fillStyle = '#14285f'; x.beginPath(); x.arc(0, 0, 63, 0, 7); x.fill(); x.fillStyle = '#eceae2'; x.beginPath(); for (let i = 0; i < 10; i++) { const e = i * PI / 5, R = i % 2 ? 21.7 : 57; x.lineTo(Math.cos(e) * R, Math.sin(e) * R); } x.closePath(); x.fill(); x.restore(); }
    x.fillStyle = '#b01f2a'; for (const [X, Y, W_, H_] of [[875, 175, 48, 10], [1041, 175, 48, 10], [875, 361, 48, 10], [1041, 361, 48, 10], [150, 834, 12, 37], [150, 958, 12, 37], [888, 834, 12, 37], [888, 958, 12, 37]]) x.fillRect(X, Y, W_, H_);
    const t = new THREE.CanvasTexture(cv_); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = 4; us?.free(); us = { n: 0, kit: c.kit, mat: skinMat('p51', t, k.roughnessMap, k.bumpMap), map: t, orm: k.roughnessMap, tint: null, free() { t.dispose(); us.mat.dispose(); us = null; } }; us.tint = 1;
  }
  const was = c.coat ? c.coat.mat : c.kit.skin; if (was === us.mat) return; c.coat = us; c.root.traverse(o => { if (o.isMesh && o.material === was) o.material = us.mat; });
}
/* 소나기 を、見えていない間に近くへ寄せておく。最後の야크が逃げ込む所 */
function drift(w, dt) { const C = w.chap; if (!C || C.no !== 1 || C.beat === 'fly' || C.beat === 'guns' || C.beat === 'home' || !WX.showers.length) return; const q = w.rainAt(w.me.pos), d = q ? Math.hypot(q[0] - w.me.pos[0], q[2] - w.me.pos[2]) : 0; if (d > 3400) WX.herd(0, add(w.me.pos, mul(spin(horiz(view.fwd), UP, C.way * 1.95), 2500)), dt); }
/* 始まりと、12초 전으로 戻った時の、画面の側の用意 */
function takeOff(w) {
  document.body.classList.add('inair'); document.body.classList.toggle('fing', touch); S.cut = S.hold = S.ring = S.tag = S.film = S.over = null; airU.uOver.value[0].w = 0; S.dead = S.slow = S.ease = 0; const D = w.play.leaf; S.fire = D ? D.gun !== false : !!w.chap?.lines.fire; S.chase = D ? D.chase !== false : !!w.chap?.lines.tap; document.documentElement.classList.toggle('rkt', !!D?.rocket && !!w.chap.lines.rocket); document.documentElement.classList.remove('gaze'); document.documentElement.classList.toggle('armed', S.fire); $('fire').classList.remove('new'); help(''); mark.className = ''; seats.classList.toggle('on', !D || !!w.chap.mate); seats.lastElementChild.textContent = $t(D?.mateName || 'name_mate'); mateSay(''); GRIP.drop(); paused = false; overT = 0; if (D) SLIP.dress(w); else if (typeof SLIP === 'object') SLIP.S.on = '';
}
function clearAll() { document.getElementById('pline')?.remove(); if (typeof LEAVES !== 'undefined') LEAVES.strip(); S.on = false; S.film = null; S.wave = 0; CUTS.rise(); hideTitle(); document.body.classList.remove('film'); S.cut = null; S.hold = null; help(''); mark.className = ''; seats.classList.remove('on'); rad.className = ''; ttl.className = ''; jotE.classList.add('off'); document.body.classList.remove('inair'); document.documentElement.classList.remove('armed', 'rkt', 'rnew', 'gaze', 'wir', 'bmb'); if (typeof SLIP === 'object') SLIP.S.on = ''; LEAF.clear(); paused = false; REC.stop(); quiet_(); }
function quit() { clearAll(); mode = 'menu'; }

/* ---------- 手書きの1行、声、무전 ---------- */
let jn = 0;
function jot(key, ...v) { if (typeof STORE === 'object') STORE.mark('jot', key, ...v); const n = ++jn, t = DIARY.text([key, ...v]); S.notes.push(key); jotE.className = key.startsWith('ink') ? 'ink' : key.startsWith('memo') ? 'memo' : key.startsWith('mine') ? 'mine' : 'pen'; const s = LEAF.write(jotE, t, { ms: 46, wait: 20, keep: true }); later(s * 1000 + 2500, () => { if (n === jn) jotE.classList.add('off'); }, true); }
/* 선생님の言葉。무전 の途中でも割り込む */
function speak(id, quick) { REC.say('say_' + id, { rank: 3, on: () => { if (S.on) LEAF.say('say_' + id, quick); } }); }
let rn = 0;
/* 무전。1〜3장の無線は、米軍の편대장の英語。字幕は、声より少し長く残す */
function radio_(id, wait = 0, who = 'lead', rank = 1) { const key = 'rad_' + id; REC.say(key, { rank, wait, on: T => { if (!S.on) return; const n = ++rn; rad.innerHTML = `<small>${esc($t('rad_' + who))}</small>${esc($t(key))}`; rad.className = 'on'; later(Math.max(2600, T * 1000 + 900), () => { if (n === rn) rad.className = ''; }, true); }, off: cut => { if (cut) rad.className = ''; } }); }
const mateSay = c => { $('mateIc').className = c; };

/* ---------- 音楽。層の入れ替えは music.js が、ここの答えを見て行う。1권の口笛は、録音が届いてから(rec.js の whistle) ---------- */
function mood() {
  if (!S.on) return LOGBOOK.S.state === 'page' || LOGBOOK.S.state === 'blank' ? 'after' : 'off'; const w = fight; if (!w?.play) return 'off'; if (w.play.view) return w.play.view.mood?.() || 'fight'; if (S.film) return 'calm'; if (S.dead) return 'hush'; const C = w.chap, D = w.play.leaf; if (D) return D.mood?.(w, C) || (S.ring ? 'danger' : 'fight');
  return C.beat === 'fly' || C.beat === 'home' || C.beat === 'guns' && !C.fell ? 'calm' : S.cut || S.ring || C.beat === 'rain' && C.amb > 1 && C.amb < 3 ? 'danger' : 'fight';
}

/* ---------- 案内の絵。字は出さない ---------- */
function help(id) {
  if (S.aid === id) return; S.aid = id; aid.className = ''; if (!id) return; const caps = (L, go) => `<div class="kc ${go ? 'go' : ''}">${L.map(([t, c]) => `<b class="${c || ''}">${t}</b>`).join('')}</div>`;
  if (touch) { if (id !== 'stick' && id !== 'dodge' && id !== 'left') return; aid.innerHTML = `<i class="th ${id === 'dodge' ? 'sw' : id === 'left' ? 'sw lf' : ''}"></i>`; aid.style.cssText = 'left:calc(34px + var(--sl));top:auto;bottom:34px;right:auto'; }
  else if (GEAR.kind === 'pad') { const B = { fire: 'fire', rocket: 'msl', eye: 'look', map: 'map' }[id]; if (!B && id !== 'stick' && id !== 'dodge' && id !== 'left') return; aid.innerHTML = B ? caps([[GEAR.padName(B), 'w a']], 1) : `<i class="th ${id === 'dodge' ? 'sw' : id === 'left' ? 'sw lf' : ''}"></i>`; aid.style.cssText = B ? 'left:50%;bottom:8%;translate:-50% 0' : 'left:8%;bottom:34px'; }
  else { aid.innerHTML = id === 'stick' ? caps([['', 'x" style="visibility:hidden'], ['↑', 'a'], ['', 'x" style="visibility:hidden'], ['←', 'b'], ['↓', ''], ['→', 'a']], 1) : id === 'dodge' ? caps([['←', 'a'], ['', 'x" style="visibility:hidden'], ['→', 'b']], 1) : id === 'left' ? caps([['←', 'a'], ['', 'x" style="visibility:hidden'], ['→', '']], 1) : id === 'fire' ? caps([[GEAR.keyName('fire'), 'w a']], 1) : id === 'tap' ? caps([['Shift', 'w a']], 1) : id === 'rocket' ? caps([[GEAR.keyName('msl'), 'w a']], 1) : id === 'eye' ? caps([[GEAR.keyName('look'), 'w a']], 1) : id === 'map' ? caps([[GEAR.keyName('map'), 'w a']], 1) : ''; aid.style.cssText = id === 'stick' ? 'left:5%;bottom:calc(var(--vh)*6.5 + var(--u)*12)' : 'left:50%;bottom:8%;translate:-50% 0'; }
  void aid.offsetWidth; aid.className = 'on';
}

/* ---------- 操縦。案内や場面の間は、ここで差し替える ---------- */
const STILL = () => ({ x: 0, y: 0, quick: 10, help: 0, fire: false, brake: false, look: false, easy: false, msl: false, flare: false });
function keys_() {
  const w = fight, P = w.play; if (P.view) return P.view.keys(GEAR.read(keys())); const C = w.chap, k = GEAR.read(keys()), me = w.me, D = P.leaf; k.thr = undefined; k.flare = false; if (D) SLIP.keys(w, C, k); if (!D?.rocket) k.msl = false; if (!S.fire) k.fire = false; if (S.film || !me.alive) return STILL();
  if (S.hold) { if (Math.abs(k.x) > .45) { const side = S.cut ? -Math.sign(k.x) : Math.sign(k.x); S.hold = null; S.ease = .9; S.quiet = 1.0; help(''); P.dodge(w, side); } return STILL(); }
  if (S.quiet > 0 || S.cut) return STILL(); const t = w.foe; if (k.help < 1) { const a = t && !P.off(t) && t.alive ? autoThr(me, t) : null; if (a) { k.thr = a.thr; k.brake = a.brake; } } else S.used = clock; if (D?.keys) D.keys(w, C, k); if (k.fire && S.aid === 'fire' && me.firing) help(''); if (S.aid === 'stick' && C.steer > .9) help('');
  return k;
}
/* 前の相手に、行き過ぎない速さで付いていく。推力は、この長ではまだ自分で動かさない */
function autoThr(me, t) { const s = aimAt(me, t, 0); if (s.off > .8 || s.r > 1300 || s.tail < 1.2) return null; const V = t.V + clamp((s.r - 230) * .13, -14, 62), d = V - me.V; return { thr: clamp(.6 + d / 22, .06, 1), brake: d < -16 }; }

/* ---------- 時の進み ---------- */
function pace(dt) {
  const w = fight, P = w.play; if (P.view) return S.rate = P.view.pace ? P.view.pace(dt) : 1; { const q = P.leaf?.pace?.(w, w.chap, dt); if (q) return S.rate = q; } S.quiet = Math.max(0, S.quiet - dt); let k = 1; if (S.hold) { S.hold.t += dt; k = .05; if (S.hold.t > S.hold.T) { S.hold = null; help(''); P.miss(w); k = .6; } } else if (S.ease > 0) { S.ease -= dt; k = lerp(1, .32, smooth(S.ease / .9)); } else if (S.slow > 0) { S.slow -= dt; k = .42; }
  if (S.dead) k = S.dead < .7 ? .45 : .9; if (S.film) k = 1; return S.rate = k;
}

/* ---------- 出来事 ---------- */
function event(e) {
  const w = fight, P = w.play; if (P.view?.event?.(e)) return true; if (e.k === 'mark' || e.k === 'call' || e.k === 'down' || e.k === 'ammo') return true; if (e.k !== 'leaf') { if (e.k === 'hit') { if (e.on === w.me) S.shook = 1; if (typeof STORE === 'object') STORE.mark('hit', e.on.slot, e.by?.slot || '', e.at || 0); } return false; } const C = w.chap, o = e.o, D = P.leaf; if (D?.event?.(e, w, C)) return true;
  switch (e.what) {
    case 'bring': fresh(o); break; case 'renew': { const c = craft[o.slot]; if (c) { WRECK.mend(c); WRECK.hurt.delete(c); c.grow = 0; c.root.scale.setScalar(1); } fresh(o); break; } case 'beat': break; case 'teach': teach(e.id, o); break;
    case 'spot': later(300, () => { if (S.on) jot('pen_j1'); }, true); break; case 'ahead': speak('ahead'); break;
    case 'radio': radio_(e.id, e.wait); break; case 'strafe': sfxPass(o); break;
    case 'cut': e.on ? cutIn(o) : cutOut(); break;
    case 'six': S.hold = { t: 0, T: 5.2 }; help('dodge'); speak('six'); sting(); stinger('six', .5); break;
    case 'ring': S.ring = { o, t: 0, T: e.T }; sting(); break; case 'ambush': sting(); stinger('six', .5); view.shake = Math.max(view.shake, .6); break;
    case 'slip': S.ring = null; S.slow = Math.max(S.slow, .3); sfxPass(o); later(e.again ? 500 : 1100, () => { if (S.on) jot(e.top ? 'pen_j15' : e.again ? 'pen_j6' : 'pen_j5'); }, true); break;
    /* 影が翼の上を通る。輪も声も無いので、音だけを少し足す */
    case 'over': S.over = { o, t: 0, side: e.side }; S.slow = Math.max(S.slow, .75); sfxPass(o); break;
    case 'hit': S.ring = null; later(700, () => { if (S.on && fight.me.alive) e.top ? jot('pen_j16') : jot('pen_d2', fight.chap.S.holes); }, true); break;
    case 'bymate': later(1900, () => { if (S.on) jot('pen_j7'); }, true); boom_(); break;
    case 'hunted': mateSay('bad'); if (e.from === 'rain') later(300, () => { if (S.on) jot('pen_j14'); }, true); break;
    case 'saved': mateSay(''); mark.className = ''; S.tag = null; if (S.aid === 'tap') help(''); GRIP.drop(); later(600, () => { if (S.on) jot('pen_j8'); }, true); C.mate.rock = 1.6; S.slow = Math.max(S.slow, .35); buzz_([14, 30, 14]); break;
    case 'alone': mateSay('hurt'); mark.className = ''; S.tag = null; if (S.aid === 'tap') help(''); GRIP.drop(); later(900, () => { if (S.on) jot('pen_j9'); }, true); break;
    case 'down': fell(e); break; case 'dead': die(); break; case 'gone': jot('pen_j10'); break; case 'wounded': later(1300, () => { if (S.on) jot('pen_j11'); }, true); break; case 'home': D ? D.end ? D.end(w, C) : over_() : homeCam(); break; case 'title': { const C_ = C, ok = () => { C_.go = 1; }; if (!film('title', ok)) ok(); else stinger('title', .5); break; }
    case 'fork': mateSay('hurt'); later(700, () => { if (S.on) jot('pen_j12'); }, true); break; case 'lost': later(200, () => { if (S.on) jot('pen_j13'); }, true); break;
    case 'act': later(200, () => { if (S.on) jot(e.id === 'tip' ? 'pen_a1' : 'pen_a2'); }, true); if (e.id === 'tip') S.wave = 2.4; break;
  } return true;
}
function fresh(o) { showPlane(o.slot, o, 0, true); trails[o.slot] = []; soot[o.slot] = []; paths[o.slot] = []; }
function teach(id, o) { if (id === 'fire') { S.fire = true; document.documentElement.classList.add('armed'); $('fire').classList.remove('new'); void $('fire').offsetWidth; $('fire').classList.add('new'); help('fire'); later(5200, () => { if (S.aid === 'fire') help(''); }, true); return; } if (id === 'tap') { S.chase = true; fight.chap.lines.tap = 1; S.tag = o; mark.className = 'on'; mark.innerHTML = '<i></i>' + (touch ? HANDP : ''); if (!touch) help('tap'); return; } help(id); }
function fell(e) { if (e.mine) { S.slow = .55; buzz_(40); boom_(); const n = fight.chap.S.kills; if (S.aid === 'fire') help(''); later(700, () => { if (S.on) n > 1 ? jot('pen_j3', n) : jot('pen_j2'); }, true); stinger(n > 1 ? 'kill2' : 'kill1', .32); } else if (!e.o.team) ; else if (fight.chap.beat !== 'rain') later(700, () => { if (S.on) jot('pen_j4'); }, true); if (S.tag === e.o) { mark.className = ''; S.tag = null; } }
const buzz_ = p => { try { navigator.vibrate?.(p); } catch {} GEAR.rumble(p); }, sting = () => { shot(420, .10, .9); shot(300, .22, .8); buzz_(30); }, boom_ = () => { view.shake = Math.max(view.shake, .35); };
/* 後ろから近づいてくる音。脇を抜ける音の、寄ってくる所だけを、低くこもらせて少しずつ大きくする */
let whine_ = null;
function whine(o, T = 5.4) { quiet_(); if (!ac || !prefs.loud) return; const c = sndClip(sndEng(o.type), 'pass'); if (!c) return; const s = ac.createBufferSource(), v = gain(0, bus.fx), f = ac.createBiquadFilter(), t = ac.currentTime, at = c.a + Math.max(.1, c.at - 1.3); s.buffer = c.buf; s.loop = true; s.loopStart = at; s.loopEnd = at + .9; s.playbackRate.value = .74; f.type = 'lowpass'; f.frequency.setValueAtTime(260, t); f.frequency.exponentialRampToValueAtTime(2600, t + T); v.gain.setValueAtTime(.0001, t); v.gain.exponentialRampToValueAtTime(.62, t + T); s.connect(f); f.connect(v); s.start(t, at); whine_ = { s, v }; later((T + .6) * 1000, quiet_, true); }
function quiet_() { const q = whine_; whine_ = null; if (!q) return; try { q.v.gain.cancelScheduledValues(ac.currentTime); q.v.gain.setTargetAtTime(0, ac.currentTime, .06); q.s.stop(ac.currentTime + .4); } catch {} }
/* 脇を抜けていく音 */
function sfxPass(o) { if (!ac || !prefs.loud) return; const c = sndClip(sndEng(o.type), 'pass'); if (!c) return; const s = ac.createBufferSource(), v = gain(.85, bus.fx); s.buffer = c.buf; s.playbackRate.value = .92; s.connect(v); s.start(ac.currentTime, c.a + Math.max(0, c.at - 1.0)); s.onended = () => v.disconnect(); }

/* ---------- 相手を触る ---------- */
function follow_(o) { const w = fight; if (!o || !o.alive || w.play.off?.(o)) return; w.foe = o; w.pin = 1; GRIP.S.chase = 2; GRIP.S.of = o; w.chap.touch = w.t; shot(1600, .06, .4); buzz_(12); if (o === S.tag) mark.classList.add('got'); help(''); }
mark.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (S.tag) follow_(S.tag); });
function tap(x, y) { const w = fight; if (w.play.view) return w.play.view.tap?.(x, y); if (!S.chase || S.film) return; if (w.play.leaf?.tap?.(w, w.chap, x, y)) return; let b = null, top = 74; for (const o of w.play.leaf?.marks?.(w) || w.them) { if (!o.alive || w.play.off(o)) continue; const p = spot(vis(o).pos); if (!p.on) continue; const d = Math.hypot(p.x - x, p.y - y); if (d < top) { top = d; b = o; } } if (b && w.play.leaf?.pick?.(w, b) !== false) follow_(b); }
const mayChase_ = () => fight.play.view ? !!fight.play.view.chase : S.chase && !S.film && !S.cut;

/* ---------- カメラ ---------- */
function cutIn(o) { const me = fight.me; S.cut = { o, t: 0, run: 0, p: me.pos, f: horiz(me.f), V: me.V, side: Math.random() < .5 ? -1 : 1 }; post.cut(); GRIP.drop(); mark.className = ''; }
/* 自機を置き直した後、カメラも後ろへ付け直す */
function reseat() { const w = fight; trails = {}; paths = {}; view.f = w.me.f; view.u = UP; view.look = 0; view.d = chaseD(w.me.p.len); view.h = view.d * .25; view.fov = wideFov(60); GRIP.drop(); moveCamera(0, true); post.cut(); }
function cutOut() { const me = fight.me; S.cut = null; view.f = me.f; view.u = UP; view.look = 0; view.d = chaseD(me.p.len); view.h = view.d * .25; view.fov = wideFov(60); moveCamera(0, true); post.cut(); }
function cam_(dt, snap) {
  const w = fight, me = w.me; if (typeof KNEE === 'object' && KNEE.cam(dt, snap)) return true; if (w.play.view) return w.play.view.cam ? w.play.view.cam(dt, snap) : false; if (S.film) { cam.pit = 0; S.film.step?.(S.film.t, dt); S.film.cam(S.film.t, dt); return true; } { const D = w.play.leaf; if (D?.cam && me.alive && !S.cut && D.cam(w, w.chap, dt, snap)) return true; } if (!S.cut || !me.alive) return false;
  /* 正面から。切り替えた時の速さのまま進む点に付いていくので、振り切った機体は画面の外へ抜けていく */
  const C = S.cut, v = vis(me), q = vis(C.o).pos || C.o.pos; C.t += dt; C.run += dt * S.rate; const r = cross(C.f, UP), base = add(C.p, mul(C.f, C.V * C.run)), pos = add(base, add(mul(C.f, 19.5 - .35 * C.t), add(mul(r, 5.6 * C.side), [0, 2.0, 0]))), a = norm(sub(add(v.pos, [0, 1.6, 0]), pos)), b = norm(sub(q, pos)), F = norm(add(mul(a, .74), mul(b, .26))); C.F = C.F ? swing(C.F, F, 1 - Math.exp(-dt * 5)) : F; const fov = wideFov(46); CX = W / 2; CY = H * .5; cam.pit = 0; view.f = C.F; view.u = UP; view.fov = fov; view.shake = Math.max(0, view.shake - dt * 2.2); aimCamera(pos, C.F, UP, fov, true); return true;
}

/* ---------- 毎コマ(空を描く前) ---------- */
function hud() {
  const w = fight, me = w.me; if (typeof KNEE === 'object' && KNEE.k > .3) { if (S.ring) closing(me); return; } if (w.play.view) return w.play.view.hud(g); if (S.film) return; const C = w.chap, foe = w.foe;
  const D = w.play.leaf; if (S.cut) { ringOn(S.cut.o); return; } if (S.dead || !me.alive) return; if (D?.hud?.(w, C) === true) { if (S.ring) closing(me); if (prefs.num) numbers(me); return; } if (S.fire && !(onSurf(foe) && D?.rocket)) sight(me, foe); if (S.ring) closing(me); const m = C.mate; if (m && !w.play.off(m) && m.alive) { const p = spot(vis(m).pos), d = len(sub(m.pos, me.pos)); if (p.on && d > 60 && p.x > 0 && p.x < W && p.y > 0 && p.y < H) text($t(D?.mateName || 'name_mate'), p.x, p.y - clamp(wingOf(m) * .45 * focal() / p.z, 12, 80) - 12, 13, { f: '"Six Text",sans-serif', w: 700 }); }
  if (S.wave > 0) { S.wave -= 1 / 60; if (S.wave > 0) CUTS.pose(m, CHAP.rel(m, me)[2] > 0 ? 1 : -1, { t: w.t, wave: 1, fingers: [1, 1, 1, 1, 1] }); else CUTS.rise(); }
  if (S.tag) place_(S.tag); else for (const o of C.rolls) if (o.st === 2 && o.kind === 'mate' && S.chase) { S.tag = o.o; mark.className = 'on'; } if (!S.tag && foe?.alive && !w.play.off(foe)) edge(foe, 'rgba(255,255,255,.75)'); if (prefs.num) numbers(me);
}
/* 照準の輪。相手に重ねて撃つ。離れている間は、機首の先に薄く */
function sight(me, foe) {
  const s = foe && foe.alive && !fight.play.off(foe) ? aimAt(me, foe, 0) : null, near = s && s.r < 1200 && s.off < .8, far_ = mad(vis(me).pos, vis(me).n, near ? Math.max(300, s.r) : 900), p = near ? spot(add(vis(foe).pos, mul(sub(me.nose, s.a), s.r))) : spot(far_); if (!p.on) return; const ok = near && s.err < me.p.sight.gate / s.r + .002 && s.r < me.p.sight.v * 1.02, R = near ? clamp(wingOf(foe) * .55 * focal() / p.z, 16, 74) + 5 : 22, hitn = hitMark > 0, col = ok ? '#ffc61a' : me.p.engine === 'prop' ? 'rgba(255,244,220,.92)' : 'rgba(150,255,180,.92)';
  S.R = S.R ? S.R + (R - S.R) * .2 : R; arcAt(p.x, p.y, S.R, 0, 6.3, ok ? 5 : 4, 'rgba(4,14,32,.36)'); arcAt(p.x, p.y, S.R, 0, 6.3, hitn ? 3.4 : ok ? 2.4 : 1.6, col); g.fillStyle = col; g.beginPath(); g.arc(p.x, p.y, 1.9, 0, 7); g.fill(); if (ok) GRIP.cueShoot();
}
/* 正面から見ている間、後ろの敵に閉じていく輪 */
function ringOn(o) { const p = spot(vis(o).pos); if (!p.on || !S.hold && fight.chap.k !== 1) return; const R = clamp(wingOf(o) * .8 * focal() / p.z, 26, 90), k = S.hold ? 1 - S.hold.t / S.hold.T : 0, r = R * (1 + 2.1 * k); arcAt(p.x, p.y, R, 0, 6.3, 4, 'rgba(4,14,32,.4)'); arcAt(p.x, p.y, R, 0, 6.3, 2, '#ff5a62'); g.globalAlpha = .9; arcAt(p.x, p.y, r, 0, 6.3, 2.4, '#ff5a62'); g.globalAlpha = 1; }
/* 飛びながら狙われている時。自分の機体へ閉じてくる輪 */
function closing(me) { const q = S.ring, pit = cam.pit > .5, p = pit ? { x: W / 2, y: H * .5, z: 14, on: true } : spot(vis(me).pos); if (!p.on) return; const k = clamp(1 - q.t / q.T, 0, 1), R = pit ? H * .20 : clamp(me.p.b * .5 * focal() / p.z, 40, 90), r = R + clamp(H * .34, 90, 190) * k, ok = JUKE.sway(me) > .42 || me.move, c = ok ? '#fff' : '#ff5a62'; arcAt(p.x, p.y, R, 0, 6.3, 3.4, 'rgba(4,14,32,.35)'); arcAt(p.x, p.y, R, 0, 6.3, 1.4, c); arcAt(p.x, p.y, r, 0, 6.3, 5.4, 'rgba(4,14,32,.35)'); arcAt(p.x, p.y, r, 0, 6.3, k < .4 ? 4 : 2.8, c); }
function place_(o) { const p = spot(vis(o).pos), on = p.on && p.x > 20 && p.x < W - 20 && p.y > 20 && p.y < H - 20, e = on ? p : edgeOf(p, 74, 70, H - 84), r = on ? clamp(wingOf(o) * 1.5 * focal() / p.z, 72, 150) : 78; mark.style.width = mark.style.height = r + 'px'; mark.style.margin = `${-r / 2}px 0 0 ${-r / 2}px`; mark.style.transform = `translate(${e.x}px,${e.y}px)`; if (!on) chevron(e, r / 2 + 14, '#ffc61a'); }
function edge(o, c) { const p = spot(vis(o).pos); if (p.on && p.x > 0 && p.x < W && p.y > 0 && p.y < H || len(sub(o.pos, fight.me.pos)) > 1800) return; chevron(edgeOf(p, 34, 40, H - 34), 0, c); }
function chevron(e, d, c) { g.save(); g.translate(e.x + Math.cos(e.a) * d, e.y + Math.sin(e.a) * d); g.rotate(e.a); g.strokeStyle = 'rgba(4,14,32,.45)'; g.fillStyle = c; g.lineWidth = 3; g.beginPath(); g.moveTo(11, 0); g.lineTo(-6, -10); g.lineTo(-2, 0); g.lineTo(-6, 10); g.closePath(); g.stroke(); g.fill(); g.restore(); }
/* 速さ、高さ、G。操縦席にいる時は、風防の内側に1組だけ(hud.js) */
function numbers(me) {
  if (cam.pit > .5) return LOOK[me.type].pit.sight === 'hud' ? drawGlass(me) : pitSet(me); const L = [[U.num(me.V, me.pos[1]), U.name()], [U.high(me.pos[1]).toLocaleString('en-US'), U.unitH()], [me.n.toFixed(1), 'G']];
  L.forEach(([v, u], i) => { const x = W / 2 + (i - 1) * 112; text(String(v), x, H - 22, 19, { f: HUD_, b: 1 }); text(u, x + 8 + g.measureText(String(v)).width / 2 + 12, H - 20, 11, { f: HUD_ }); });
}

/* ---------- 落ちた、終わった ---------- */
function die() { S.dead = .001; GRIP.drop(); S.ring = S.hold = null; S.cut = null; help(''); mark.className = ''; S.tag = null; buzz_([60, 40, 120]); later(2500, fallen, true); }
/* 紙が出たら、飛んでいた時のエンジンを必ず止める。止まっている間は毎コマの mixSound が来ないので、ここで1度呼ぶ(呼ばないと、敵や덕수の音が最後の大きさのまま鳴り続け、鉛筆の音が埋もれる) */
function fallen() {
  if (!S.on || !fight?.chap?.dead) return; const w = fight, C = w.chap, E = C.S.eras || [], at_ = C.T, same = E.filter(t => Math.abs(t - at_) < 22).length + 1, st = typeof STORE === 'object', away = { no: S.no, n: st && STORE.R?.n || 1, hour: prefs.hour, wx: st ? STORE.wx() : null, R: st && STORE.R };      // away: 연습 を飛んで帰ってきた時に、空と帯を元へ戻すため
  paused = true; mixSound(); document.body.classList.remove('inair'); LOGBOOK.fallen({ no: S.no, same, at: at_, holes: C.S.holes, beat: C.beat, why: C.dead.why, chase: C.touch > w.t - 8, wet: C.dead.wet, photo: S.pic, S: C.S }, async () => { const no = away.no, q = PAST.back(at_, 12), n = C.S.erase + 1; if (!q) return start(no); q.chap.S.erase = n; q.chap.S.eras = [...E, Math.round(at_)]; q.me.hp = Math.max(q.me.hp, 60); w.play.leaf?.again?.(q, q.chap); if (same > 2) aid_(q); if (S.no !== no) { await stage(away); air_(q); begin(q); REC.load(...(LEAVES.get(no)?.vox || VOX[no]) || []); STORE.begin(q, no, away.n, away.R); } if (typeof STORE === 'object') STORE.rewind(q.chap.T); resume(q); { const D = q.play.leaf; airU.uOld.value = !D || D.old ? 1 : 0; } });
}
const C1 = q => q.chap.no === 1;
/* 같은 데서(22초 안쪽) 세 번 지웠다。같이 난 사람이 적 한 대를 맡아 간다 */
const aid_ = q => { q.chap.aided = (q.chap.aided || 0) + 1; C1(q) ? CHAP.aid(q) : q.play.leaf?.help?.(q, q.chap); };
/* 前の試合へ戻す */
function resume(q) {
  fight = q; know = q.know; downT = newT = overT = lag = flash = hitMark = 0; bits = []; trails = {}; soot = {}; paths = {}; feed = []; note = null; WRECK.reset(); fleet([q.us.length, q.them.length]); for (const o of q.all) { if (!o.alive) { o.sunk = true; o.popped = 1; } if (craft[o.slot]) craft[o.slot].root.scale.setScalar(1); showPlane(o.slot, o, 0, true); stores(o.slot, -1); } star(q); if (q.wards.length) { convoy(q.wards); GROUND.begin(q); airU.uOld.value = q.play.leaf?.old || C1(q) ? 1 : 0; q.play.leaf?.dress?.(q, q.chap); } fitWas = { ...q.me.fit }; held.clear(); release(); takeOff(q); view.f = q.me.f; view.u = UP; view.shake = 0; view.d = chaseD(q.me.p.len); view.h = view.d * .25; view.fov = wideFov(60); moveCamera(0, true); post.cut(); S.ease = .9; for (const R of q.chap.rolls) if (R.kind === 'mate' && R.st === 2) { S.tag = R.o; mark.className = 'on'; mateSay('bad'); } mixSound();
}
/* 終わり。自機が題の I になり、덕수 が隣で穴を数え、日誌へ */
function homeCam() { GRIP.drop(); help(''); mark.className = ''; S.tag = null; S.ring = null; seats.classList.remove('on'); rad.className = ''; const rec = { ...fight.chap.S }; if (!film('one', () => finish_(rec))) { S.snap = 1; later(160, () => finish_(rec), true); } }
/* 場面の無い終わり。1枚写して、日誌へ */
function over_(keep) { GRIP.drop(); help(''); mark.className = ''; S.tag = null; S.ring = null; seats.classList.remove('on'); rad.className = ''; const rec = { ...fight.chap.S }; if (!keep || !S.pic) S.snap = 1; later(160, () => finish_(rec), true); }
/* 短い場面(cuts.js)。もう見た物なら始めずに false を返す。押せば終わる */
function film(id, done) {
  const seen = LOGBOOK.book.seen; if (seen[id]) return false; S.ring = S.hold = null; GRIP.drop(); help(''); mark.className = ''; document.body.classList.add('film'); document.body.classList.remove('inair'); S.film = CUTS.play(id, fight, () => { seen[id] = 1; LOGBOOK.keep(); done(); }); return true;
}
function cutFilm() { const f = S.film; if (!f) return; S.film = null; document.body.classList.remove('film'); if (S.on) document.body.classList.add('inair'); f.end(); f.done(); }
for (const k of ['pointerdown', 'keydown']) addEventListener(k, e => { if (S.film && !e.repeat && S.film.t > .2 && !paused) { S.film.t = 1e9; e.stopPropagation(); if (k === 'keydown') e.preventDefault(); } }, true);
/* 鉛筆の線が1本、左から引かれて、途中で止まる */
function pencil(T = 1.35, at_ = .56) {
  const e = document.createElement('div'), w = Math.round(PAGE.w * .66), P = Array.from({ length: 23 }, (_, i) => [w * i / 22, 17 + 1.7 * Math.sin(i * 1.7) + 1.3 * Math.sin(i * .63 + 1)]); e.id = 'pline'; e.innerHTML = `<svg width="${w}" height="34" aria-hidden="true"><path d="M${P.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(2)).join('L')}"/></svg>`; document.body.append(e);
  const p = e.querySelector('path'), L = p.getTotalLength(), t0 = LEAF.clock; p.style.strokeDasharray = L + ' ' + L; LEAF.scrape(T, { f: 3000, v: .15, beat: 7 }); const go = () => { const u = LEAF.lim((LEAF.clock - t0) / T, 0, 1), v = at_ * (u + .035 * Math.sin(u * 19)); p.style.strokeDashoffset = L * (1 - Math.min(at_, Math.max(0, v))); if (u < 1) later(16, go, true); }; go();
}
function finish_(rec) { if (typeof KNEE === 'object') KNEE.stop(); document.getElementById('pline')?.remove(); S.on = false; S.film = null; document.body.classList.remove('inair'); paused = true; mixSound(); ttl.className = ''; hideTitle(); LOGBOOK.done(S.no, rec, S.pic); }

/* ---------- 毎コマ ---------- */
/* 描いた直後。写真を撮る */
function after(dt) {
  if (mode !== 'fight' || !fight?.play) return; const w = fight; WX.open(paused ? 0 : dt, !w.play.view && !w.chap?.hide); if (S.snap) { S.snap = 0; const c = document.createElement('canvas'), a = renderer.domElement, k = Math.max(640 / a.width, 360 / a.height); c.width = 640; c.height = 360; const x = c.getContext('2d'); x.drawImage(a, (640 - a.width * k) / 2, (360 - a.height * k) / 2, a.width * k, a.height * k); try { S.pic = c.toDataURL('image/jpeg', .74); } catch {} }
  if (paused) return; if (S.film) { S.film.t += dt; if (S.film.t >= S.film.T) cutFilm(); eyeOf(w); return; } if (w.play.view) { w.play.view.after?.(dt); if (typeof KNEE === 'object') KNEE.tick(w, dt); eyeOf(w); return; } if (S.dead) S.dead += dt; overhead(dt * S.rate); if (S.ring && (S.ring.t += dt * S.rate) > S.ring.T + .3) S.ring = null; eyeOf(w); drift(w, dt); w.play.leaf?.after?.(w, w.chap, dt * S.rate); w.chap.sun = sunSide(w.me.f); if (S.tag && (!S.tag.alive || w.play.off(S.tag))) { S.tag = null; mark.className = ''; } PAST.keep(w, dt * S.rate); if (typeof KNEE === 'object') KNEE.tick(w, dt * S.rate); guard_(w, dt); if (typeof STORE === 'object') { if (!STORE.R) STORE.begin(w, S.no, LOGBOOK.book.turn || 1); STORE.frame(w); }
}
/* 終わりの知らせを取りこぼしたり、筋書きが進まなくなったりしても、必ず頁へたどり着く。17장だけは、いつ降りるかを自分で決めるので数えない */
let lastT = -1, still = 0;
function guard_(w, dt) {
  const C = w.chap; if (!C || !S.on || S.film || S.dead) { still = 0; return; } if (C.T !== lastT) { lastT = C.T; still = 0; } else still += dt; if (C.over ? C.t < 6 && still < 9 : C.no === 17 ? true : C.T < 420 && still < 40) return; console.warn('막힘', C.no, C.beat, C.k, C.T); window.STUCK_ = [C.no, C.beat, C.k, +C.T.toFixed(1), C.over ? 1 : 0, +still.toFixed(1)]; still = 0; C.over = true; finish_({ ...C.S });
}
/* 太陽との間を横切る機体。その位置をシェーダーへ渡すと、自分の翼の上を影が通る(planes.js) */
function overhead(dt) { const q = S.over, U = airU.uOver.value; if (!q) return; q.t += dt; if (q.t > 1.5 || !q.o.alive) { S.over = null; U[0].w = 0; return; } const v = vis(q.o), P = v.pos || q.o.pos, f = spin(horiz(q.o.f), UP, -q.side * .75), r = norm(cross(f, UP)), k = clamp(sunny, 0, 1) * .92; U[0].set(P[0], P[1], P[2], k); U[1].set(f[0], f[1], f[2], q.o.p.len); U[2].set(r[0], r[1], r[2], q.o.p.b); }
const eyeOf = w => { const F = H / 2 / Math.tan(camera.fov * PI / 360), x = Math.max(CX, W - CX) / F, y = Math.max(CY, H - CY) / F, q = w.chap || w.raw; if (q) q.eye = { p: view.pos, f: view.fwd, a: Math.atan(Math.hypot(x, y)) }; };
function pause_(on) {
  if (!on) { GEAR.level(); paused = false; dirty = true; document.body.classList.toggle('inair', S.on && !S.film); mixSound(); cv.focus({ preventScroll: true }); return; } if (paused || !S.on || S.dead || S.film || LEAF.S.on || !document.body.classList.contains('ready')) return; if (fight.play.view) return RAW.stop(); paused = true; held.clear(); release(); document.body.classList.remove('inair'); LOGBOOK.cover('sky'); mixSound();
}
return { S, start, stage, reopen, star, get lay() { return lay; }, go: go_, fetch: fetch_, follow: follow_, radioOn: radio_, film, over: over_, pencil, pass: o => { quiet_(); sfxPass(o); }, whine, place: place_, seat: mateSay, reseat, sting, stinger: (id, v) => stinger(id, v), boom: boom_, buzz: buzz_, fell, fresh, raw: no => RAW.start(no), first, keys: keys_, pace, event, cam: cam_, hud, after, tap, mayChase: mayChase_, pause: pause_, quit, speak, jot, radio: radio_, mood, help, finish: finish_, resume, clearAll, takeOff, dress: dress_, ready: ready_, sight, numbers, chevron, edge, white, ttl, tune: () => {}, tick: () => shot(1500, .03, .30) };
})();
