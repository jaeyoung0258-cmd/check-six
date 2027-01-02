'use strict';
/* ==================================================================
   音楽。同じ速さ・同じ和音で作った層(calm fight danger ace menu)を、頭をそろえて同時に回し、場面に合わせて大きさだけを変える
   入れ替えは小節の頭(追われた時だけは拍の頭)。曲の位置は保たれるので、変わるたびに頭からにはならない
   状態は毎回 fight から決める。fight.mood を入れるか music('ace') と呼べば、そちらを優先する。music('') で元に戻る
   曲は自作で、楽器の録音は VSCO-2-CE(CC0)。作り方は tools/snd/mk_music.py
   ================================================================== */
const TUNE_BAR = 1.84, TUNE = { t0: 0, now: '', ask: '', L: {}, hold: 0, far: 0, tail: 0, rest: 0, sting: null, w: null, next: 0 };
/* 状態ごとの層の大きさ。vol は全体の大きさ、lp はこもらせる高さ(Hz) */
const TUNE_MIX = {
  menu: { calm: .75, menu: 1, vol: .60, lp: 18000 }, calm: { calm: 1, vol: .56, lp: 18000 }, fight: { calm: .5, fight: 1, vol: .32, lp: 18000 }, danger: { calm: .2, fight: .8, danger: 1.25, vol: .35, lp: 18000 },
  ace: { calm: .2, fight: .75, ace: 1.1, vol: .36, lp: 18000 }, acedanger: { fight: .75, ace: .95, danger: .8, vol: .36, lp: 18000 }, card: { calm: 1, vol: .46, lp: 900 }, after: { calm: 1, vol: .46, lp: 3200 }, hush: { vol: .3, lp: 900 }, off: { vol: 0, lp: 900 }
};
const TUNE_HEAT = { hush: 0, off: 0, after: 1, card: 1, menu: 1, calm: 1, fight: 2, danger: 3, ace: 3, acedanger: 4 };
function music(state) { TUNE.ask = TUNE_MIX[state] ? state : ''; if (state === 'win' || state === 'lose') tuneEnd(state); tuneWatch(true); }
/* いまの場面に合う状態 */
function moodNow() {
  if (!prefs.tune || !prefs.loud || FIFTY) return 'off'; if (TALE) return SCENE.mood(); if (TUNE.ask) return ac.currentTime < TUNE.rest ? 'hush' : TUNE.ask; if (mode === 'load' || mode === 'clip') return 'off'; if (mode === 'menu') return $('curtain')?.classList.contains('on') ? 'hush' : 'menu'; const w = fight; if (mode === 'end' && w && TUNE.sting !== w) { TUNE.sting = w; if (!w.drill) tuneEnd(w.run ? $('end').classList.contains('fresh') ? 'win' : 'lose' : w.over?.win || w.over && !w.net && resultOf(w) > 0 ? 'win' : 'lose'); } if (mode !== 'fight' || !w) return mode !== 'end' ? 'calm' : ac.currentTime < TUNE.rest ? 'hush' : 'after'; if (w.mood) return w.mood;
  const t = ac.currentTime, me = w.me; if (TUNE.w !== w) { TUNE.w = w; TUNE.far = t; TUNE.tail = 0; } if ($('curtain')?.classList.contains('on')) return 'hush'; if (w.run && RU.pick) return 'card'; if (w.drill) return 'calm';
  if (w.over) return 'hush'; if (w.back) return 'calm'; if (w.cleared) { if (KC.on || t < TUNE.rest) return 'hush'; if (w.spec?.ace && TUNE.sting !== w) { TUNE.sting = w; tuneEnd('win'); return 'hush'; } return 'calm'; }      // 最後の1機が落ちていく間は音楽を止め、場面が終わってから結ぶ
  if (!me.alive) return TUNE.now === 'off' ? 'fight' : TUNE.now || 'fight'; const foes = w.them.filter(o => o.alive), r = foes.reduce((m, o) => Math.min(m, len(sub(o.pos, me.pos))), 1e9); if (r < 3000 || w.hot && r < 4500) TUNE.far = t;
  const near = foes.some(o => { const d = sub(me.pos, o.pos), l = len(d); return l < 1000 && dot(d, o.nose) / (l || 1) > .93 && dot(d, me.f) / (l || 1) > -.55; });      // 相手の機首がこちらを向き、自分の機首は相手を向いていない
  TUNE.tail = near ? TUNE.tail + .1 : Math.max(0, TUNE.tail - .05); const bad = !!inbound(w, me) || me.hp < 34 || TUNE.tail > .7; if (bad) TUNE.hold = t + 6.5;
  const hurt = t < TUNE.hold, ace = foes.some(o => o.ace); return ace ? hurt ? 'acedanger' : 'ace' : hurt ? 'danger' : t - TUNE.far > 5 || !w.hot && r > 1300 ? 'calm' : 'fight';
}
/* 次の区切りの時刻。q は小節の何分の一でそろえるか */
const tuneAt = (q = 1) => { const t = ac.currentTime + .05, b = TUNE_BAR / q; return TUNE.t0 + Math.ceil((t - TUNE.t0) / b) * b; };
function tuneWatch(force) {
  if (!ac || !bus.all) return; const t = ac.currentTime; if (!force && t < TUNE.next) { tuneDuck(); return; } TUNE.next = t + .1; if (!bus.tune) { bus.tuneF = filt('lowpass', 18000, .3, bus.all); bus.tune = gain(0, bus.tuneF); }
  const s = moodNow(), M = TUNE_MIX[s]; if (s !== 'off') for (const k in M) if (SNDTAB['m_' + k]) { sndPull(['m_' + k]); sndClip('m_' + k, 'x'); }
  if (s !== TUNE.now) {
    const up = TUNE_HEAT[s] > TUNE_HEAT[TUNE.now || 'off'], live = Object.values(TUNE.L).some(l => l.on); if (!live) TUNE.t0 = t + .06; const at = live ? tuneAt(TUNE_HEAT[s] > 2 && up ? 4 : 1) : TUNE.t0; TUNE.was = TUNE.now; TUNE.now = s; TUNE.at = at; TUNE.up = up; for (const k in TUNE.L) TUNE.L[k].set = null;
  }
  for (const k of ['calm', 'menu', 'fight', 'danger', 'ace']) {
    const v = M[k] || 0, c = v ? sndClip('m_' + k, 'x') : null, l = TUNE.L[k] || (TUNE.L[k] = { on: null, set: null }); if (v && !c) continue;       // まだ読めていない層は、届いた次の小節から加わる
    if (v && !l.on) { const at = Math.max(tuneAt(TUNE.up && TUNE_HEAT[s] > 2 ? 4 : 1), TUNE.at || 0), g = gain(0, bus.tune), q = ac.createBufferSource(); q.buffer = c.buf; q.loop = true; q.loopStart = c.a; q.loopEnd = c.a + c.len; q.connect(g); q.start(at, c.a + (((at - TUNE.t0) % c.len) + c.len) % c.len); l.on = { s: q, g }; l.from = at; l.set = null; }
    if (l.on && l.set !== v) { const p = l.on.g.gain, at = Math.max(t, TUNE.at || t, l.from || 0), soft = v ? TUNE.up ? .045 : .5 : TUNE.now === 'hush' || TUNE.now === 'off' ? .22 : .55; p.cancelScheduledValues(t); p.setTargetAtTime(v, at, soft); l.set = v; l.quiet = v ? 0 : at + soft * 6; }
    if (l.on && l.quiet && t > l.quiet) { try { l.on.s.stop(); } catch {} l.on.g.disconnect(); l.on = null; l.quiet = 0; if (k === 'menu' && mode === 'fight' || k === 'ace') delete sndClips[`m_${k}/x`]; }      // 使わない層は止め、大きな物は手放す
  }
  tuneDuck();
}
/* 砲声・爆発・無線の間は引っこめる。時間がゆっくりな間と、一時停止と、札を選ぶ間はこもらせる */
function tuneDuck() { if (!bus.tune) return; const M = TUNE_MIX[TUNE.now || 'off'], F = mode === 'fight', stop = F && paused, slow = F ? bus.slow : 1; set(bus.tune.gain, volOf('vm') * M.vol * (F ? (1 - .42 * bus.duck) * (bus.firing ? .74 : 1) : 1) * (ac.currentTime < TALK.end ? .60 : 1) * (stop ? .5 : 1) * (.55 + .45 * slow), .09); set(bus.tuneF.frequency, Math.min(M.lp, stop ? 700 : 18000) * Math.max(.06, slow ** 1.4), .16); }
/* 勝ち負けの短い結び。次の拍から */
function tuneEnd(k) {
  if (!ac || !prefs.tune || !prefs.loud || !bus.tune) return; TUNE.rest = ac.currentTime + (k === 'win' ? 5.2 : 6); sndPull(['m_end'], true); const go = n => { const c = sndClip('m_end', k); if (!c) return n < 25 && setTimeout(() => go(n + 1), 80); const at = tuneAt(4), s = ac.createBufferSource(), g = gain(.62 * volOf('vm'), bus.all); s.buffer = c.buf; s.connect(g); s.start(at, c.a); s.onended = () => g.disconnect(); }; go(0);
}
/* 短い合図(m_st)。題字・撃墜・片づけ・段・여섯시・時間の落ちる時と戻る時。曲の拍は待たずに、その場で鳴らす */
let stingOn = null; function stinger(k, v = .5) { if (FIFTY) return;
  if (!ac || !prefs.tune || !prefs.loud || !bus.all || document.hidden) return; const c = sndClip('m_st', k); if (!c) return; const t = ac.currentTime; if (stingOn && t < stingOn.t + 1.2) { stingOn.g.gain.cancelScheduledValues(t); stingOn.g.gain.setTargetAtTime(stingOn.v * .3, t, .06); }      // 続けて鳴る時は、前の余韻を引く
  v *= volOf('vm'); const s = ac.createBufferSource(), g = gain(v, bus.all); s.buffer = c.buf; s.connect(g); s.start(t + .005, c.a); s.onended = () => g.disconnect(); stingOn = { t, g, v };
}
/* 最初の1音から鳴るように、先に読んで展開しておく */
function stingReady(n = 0) { if (FIFTY || !ac || !prefs.tune || !prefs.loud || !SNDTAB.m_st) return; sndPull(['m_st'], true); const all_ = Object.keys(SNDTAB.m_st).map(k => sndClip('m_st', k)).every(Boolean); if (!all_ && n < 60) setTimeout(() => stingReady(n + 1), 150); }
setInterval(() => { if (ac && ac.state === 'running') tuneWatch(); }, 120);
