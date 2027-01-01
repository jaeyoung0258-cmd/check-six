'use strict';
/* ==================================================================
   勲章と記録。1機落とした時と1試合が終わった時に条件を見て、初めて満たした物だけ知らせる
   MED.got = { 勲章: もらった時刻 }。通算の撃墜数は RUNLOG.kills(runui.js)
   ================================================================== */
const MEDALS = {
  first: [$t('medals_1'), $t('medals_2'), 'M12 4l2.300 4.700 5.200.8-3.800 3.700.9 5.200L12 16l-4.600 2.400.9-5.200L4.500 9.500l5.200-.8z'],
  ace: [$t('medals_3'), $t('medals_4'), 'M12 3l1.500 3 3.300.5-2.400 2.300.6 3.300L12 10.500l-3 1.600.6-3.300L7.200 6.500l3.300-.5zM5 16h14M7 20h10'],
  thirty: [$t('medals_5'), $t('medals_6'), 'M4 8l4 4 4-7 4 7 4-4-2 10H6zM6 21h12'],
  link: [$t('medals_7'), $t('medals_8'), 'M5 12h4M10.500 12h4M16 12h4M7 9v6M12.500 9v6M18 9v6'],
  four: [$t('medals_9'), $t('medals_10'), 'M6 5v4M4 7h4M16 5v4M14 7h4M6 15v4M4 17h4M16 15v4M14 17h4'],
  far: [$t('medals_11'), $t('medals_12'), 'M3 12h13M12 8l4 4-4 4M20 6v12'],
  near: [$t('medals_13'), $t('medals_14'), 'M4 12h6M14 12h6M10 7v10M14 7v10'],
  face: [$t('medals_15'), $t('medals_16'), 'M2 12h7M6 9l3 3-3 3M22 12h-7M18 9l-3 3 3 3'],
  side: [$t('medals_17'), $t('medals_18'), 'M4 20l9-9M13 11V7M13 11H9M15 5h6M18 2l3 3-3 3'],
  inv: [$t('medals_19'), $t('medals_20'), 'M12 3v8M5 11h14M9 15h6M12 15v5M7 3l5 3 5-3'],
  dirt: [$t('medals_21'), $t('medals_22'), 'M3 20l5-7 4 5 3-4 6 6zM15 3l-3 7M9 8l3 2 3-2'],
  low: [$t('medals_23'), $t('medals_24'), 'M2 19c2.500-2 4-2 6.500 0s4 2 6.500 0 4-2 7 0M5 12l14-3-5 5z'],
  dodge: [$t('medals_25'), $t('medals_26'), 'M18 4L9 13M18 4l-1 4-7 7-3-3 7-7zM4 20c4-1 5-4 9-4s5 3 8 2'],
  edge: [$t('medals_27'), $t('medals_28'), 'M12 20C6 16 4 13 4 9.500A4 4 0 0 1 12 8a4 4 0 0 1 8 1.500C20 13 18 16 12 20zM12 8l-2 4h4l-2 4'],
  clean: [$t('medals_29'), $t('medals_30'), 'M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6zM9 12l2 2 4-4'],
  thrift: [$t('medals_31'), $t('medals_32'), 'M7 21v-8c0-3 1-5 2-7 1 2 2 4 2 7v8zM15 21v-8c0-3 1-5 2-7 1 2 2 4 2 7v8z'],
  save: [$t('medals_33'), $t('medals_34'), 'M12 4v10M8 10l4 4 4-4M4 16c2 3 5 4 8 4s6-1 8-4'],
  pair: [$t('medals_35'), $t('medals_36'), 'M4 18C6 9 10 6 20 5M4 6c6 1 10 5 16 13'],
  prop: [$t('medals_37'), $t('medals_38'), 'M12 12c-1-4-1-7 0-9 1 2 1 5 0 9zM12 12c4 1 7 3 8 5-2 0-5-2-8-5zM12 12c-3 3-6 5-8 5 1-2 4-4 8-5z'],
  types: [$t('medals_39'), $t('medals_40'), 'M12 2l1.200 4 4.300 2.200-4.300.7L12 13l-1.200-4.100-4.300-.7L10.800 6zM5 16l.6 2 2.200 1-2.200.4L5 21.500l-.6-2.100L2.200 19l2.200-1zM19 16l.6 2 2.200 1-2.200.4-.6 2.100-.6-2.100-2.200-.4 2.200-1z'],
  fleet: [$t('medals_41'), $t('medals_42'), 'M12 2l1.400 5 6.600 4v1.500L13.400 11l-.5 6 2.600 2v1.200L12 19.200l-3.500 1V19l2.600-2-.5-6L4 12.500V11l6.600-4zM3 21.500h18'],
  ops: [$t('medals_43'), $t('medals_44'), 'M5 4h14v16H5zM8 9l1.500 1.500L12 8M8 15l1.500 1.500L12 14M14.500 9.500H17M14.500 15.500H17'],
  fox: [$t('medals_45'), $t('medals_46'), 'M4 5l4 3h8l4-3-1 8-7 7-7-7zM9 12h.010M15 12h.010'],
  honcho: [$t('medals_47'), $t('medals_48'), 'M12 3l2.500 5.500 6 .6-4.500 4 1.300 6L12 16l-5.300 3.100 1.300-6-4.500-4 6-.6z'],
  twins: [$t('medals_49'), $t('medals_50'), 'M8 4a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM16 4a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM3 20c0-4 2-7 5-7s4 1 4 3c0-2 1-3 4-3s5 3 5 7'],
  shade: [$t('medals_51'), $t('medals_52'), 'M12 3a9 9 0 1 0 0 18 7 7 0 0 1 0-18z'],
  tutor: [$t('medals_53'), $t('medals_54'), 'M3 9l9-4 9 4-9 4zM7 11.500V16c3 2 7 2 10 0v-4.500M21 9v6']
};
if (LITE) for (const k of ['clean', 'thrift', 'prop', 'ops']) delete MEDALS[k];      // 連続出撃では取れない物
/* 一覧に出す物。任務を閉めている間(DUTY_OPEN、missions.js)は、任務の勲章を出さない。もらった印(MED.got)と保存した物には触らず、もう取った人にはそのまま見せる */
const medalList = () => Object.keys(MEDALS).filter(k => DUTY_OPEN || k !== 'ops' || MED.got[k]);
const MED = { got: {} }; try { const d = JSON.parse(localStorage.getItem('dogfight-medals') || '{}'); if (d.got && typeof d.got === 'object') for (const k in MEDALS) if (d.got[k]) MED.got[k] = +d.got[k] || 1; } catch {}
/* 小さな絵。medals.webp に MINT.DATA(mint.js)と同じ順で、横に6つずつ並んでいる。紙の上に並べる版(SLIM)は、線の絵のまま */
const MDL = 'first ace thirty link four far near face side inv dirt low dodge edge clean thrift save pair prop types fleet ops fox honcho twins shade tutor'.split(' '), medalPic = id => { if (SLIM) return medalArt(id); const i = MDL.indexOf(id); return `<i class="mdl" aria-hidden="true" style="background-position:${i % 6 * 20}% ${(i / 6 | 0) * 25}%"></i>`; };
const medalWarm = () => { if (!medalWarm.im) { (medalWarm.im = new Image()).src = at('medals.webp'); if (LIVERY.some(q => inSight(q.id) && !hasPaint(q.id))) (medalWarm.dye = new Image()).src = at('dyes.webp'); } };      // 戦いの初めに読んでおく。知らせが出た時に、絵が遅れて出ないように
const medalArt = id => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${MEDALS[id][2]}"/></svg>`; let medalQ = [], medalT = 0;
function award(id) { if (MED.got[id] || !MEDALS[id]) return; MED.got[id] = Date.now(); try { localStorage.setItem('dogfight-medals', JSON.stringify(MED)); } catch {} if (TALE) return; medalQ.push(id);      // 비행 일지 では知らせない。뒤표지 주머니 に増えているだけ
  footSay(); if (medalQ.length === 1 && !medalT) nextMedal(); }
function nextMedal() {
  if ((!SLIM && PARADE.S.wait || mode === 'fight' && ALERT.st) && medalQ.length) {      // ミサイルに狙われている間は、その知らせに重ねない
    $('medal').classList.remove('on'); medalT = setTimeout(nextMedal, 500); return; }
  const id = medalQ.shift(), b = $('medal'); if (!id) { medalT = 0; b.classList.remove('on'); return; } b.innerHTML = id.html || `${medalPic(id)}<span><small>${$t('medals_55')}</small><b>${MEDALS[id][0]}</b></span>`; b.classList.remove('on'); void b.offsetWidth; b.classList.add('on'); shot(1500, .14, .4); setTimeout(() => shot(2000, .22, .4), 110); medalT = setTimeout(nextMedal, 3400);
}
/* 自分が o を落とした時の様子 */
function medalKill(w, o, how, d) {
  const me = w.me, P = sub(me.pos, o.pos), r = d || len(P), face = between(o.nose, norm(P)), agl = o.pos[1] - Math.max(0, groundAt(o.pos[0], o.pos[2])), gun = how === 'gun'; award('first'); if (gun && r > 500) award('far'); if (gun && r < 80) award('near'); if (gun && face < .55) award('face'); if (gun && face > 1.15 && face < 2.05 && r > 120) award('side');
  if (me.u[1] < -.35 && how !== 'ground') award('inv'); if (how === 'ground') award('dirt'); else if (agl < 100) award('low'); if (me.p.engine === 'prop' && o.p.engine !== 'prop' && !o.ward) award('prop'); if (w.pair && how !== 'ground') award('pair'); const t = o.tgt; if (t && !t.team && t !== me && t.alive && (t.chaser === o || o.wasOn === t.slot)) award('save');
  if (o.ace) { if (o.ace === 'twinA' || o.ace === 'twinB') { if (!w.them.some(e => /^twin/.test(e.ace || '') && e !== o && e.alive)) award('twins'); } else award(o.ace); }
  const n = (TALE ? LOGBOOK.tally().kills + w.me.kills - 1 : RUNLOG.kills) + (w.run ? w.run.kills : w.team ? w.kills.filter(k => k.of.team && !k.ward && k.tag === 'me' && k.how !== 'crash').length : 1); if (n >= 5) award('ace'); if (n >= 30) award('thirty'); const L = (w.kills || []).filter(k => k.of.team && k.tag === 'me' && k.how !== 'crash').map(k => k.t); if (L.length >= 4) award('four'); if (w.run ? w.run.link >= 3 : L.some((t, i) => i > 1 && t - L[i - 2] < 28 && t - L[i - 1] < 14 && L[i - 1] - L[i - 2] < 14)) award('link');
}
/* 1試合(連続出撃では1組)の終わり */
function medalEnd(w, win) {
  const me = w.me; if (w.drill) return; if (w.tape.missiles.filter(m => m.by.team && m.prey === me && !m.live && !m.dmg).length >= 3) award('dodge'); if (!win || !me.alive) return; if (me.hp < 20) award('edge');
  if (!w.run && w.skill === 'vet' && w.duty?.kind !== 'shadow' && me.hp >= 99.9 && !w.hitLog.some(h => h.on === me)) award('clean'); if (!w.team && me.fired && me.fired <= 60 && w.foe.hitBy?.how === 'gun') award('thrift'); if (OPS_LIST.length && OPS_LIST.every(k => OPS.log[k]?.[0])) award('ops');
}
/* 1対1は撃墜の記録(w.kills)が無いので、決着から作る */
function medalSolo(w) { if (!w.team && w.over?.win && !w.drill) { const o = w.foe, h = o.hitBy; medalKill(w, o, h ? h.how : 'ground', h && h.how === 'gun' ? len(sub(w.me.pos, o.pos)) : 0); } }

/* ---------- 一覧 ---------- */
const footSay = () => { const L = medalList(); $('cvMedal').textContent = $t('medals_56', L.filter(k => MED.got[k]).length, L.length); };
function medalStat() {
  const row = (a, b) => `<div><dt>${a}</dt><dd>${b}</dd></div>`; $('mdStat').innerHTML = row($t('medals_57'), $t('medals_58', num(RUNLOG.kills))) + row($t('medals_59'), `${BOOK.aces()}/${BAY.length}`) + (RUN_OPEN || RUNLOG.best ? row($t('medals_60'), RUNLOG.best ? $t('medals_61', num(RUNLOG.best)) : $t('medals_62')) : '') + (LITE || !DUTY_OPEN ? '' : row($t('medals_63'), `${doneOps()}/${OPS_LIST.length}`));
  $('mdBook').innerHTML = BOOK.list();
}
function openMedals() {
  if (typeof MEDPAGE === 'object') return MEDPAGE.open();      // 全部入りの版は、勲章を3Dで見せる(mint.js)
  const L = medalList(); $('mdCount').textContent = `${L.filter(k => MED.got[k]).length}/${L.length}`; medalStat(); $('mdList').innerHTML = L.map(k => `<li class="${MED.got[k] ? 'ok' : ''}">${medalPic(k)}<span><b>${MEDALS[k][0]}</b>${MEDALS[k][1]}</span></li>`).join(''); $('medals').hidden = false; $('medals').lastElementChild.scrollTop = 0; if (!touch) $('mdBack').focus({ preventScroll: true });
}
const shutMedals = () => { if (typeof MEDPAGE === 'object') return MEDPAGE.close(); $('medals').hidden = true; if (!touch) $('cvMedal').focus({ preventScroll: true }); }; $('cvMedal').onclick = openMedals; $('mdBack').onclick = shutMedals; addEventListener('keydown', e => { if (e.code === 'Escape' && !$('medals').hidden) { shutMedals(); e.stopImmediatePropagation(); } }, true); footSay();
