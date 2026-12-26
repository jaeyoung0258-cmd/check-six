'use strict';
/* ==================================================================
   無線の声。voice(話し手, 台詞 | [台詞, …], { pri, ttl, wait, tag }) で頼むと、順番を待って1つずつ流す。画面の文字は squad.js などが出す
   話し手: ctl 管制、w2 w3 w4 僚機、me 自分、ward 守る機体、jet 操縦席の警報の声(F-16 より後の機体)、fox honcho twinA twinB shade tutor 敵のエース
   味方の交信は、実際と同じく英語の略語で行う。北のエースは韓国語、혼초はロシア語。画面の字はどれも韓国語で出る
   声は音声合成(味方は Kokoro、敵のエースは Supertonic 3)に無線機の音を通した物。台詞は tools/snd/lines.py、作り方は mk_voice.py、出どころは credits.js
   まだ読めていない時や、台詞が無い時は、何もしない
   ================================================================== */
const TALK = { line: [], now: null, end: 0, last: {}, w: null };
const TALK_IN = .055, TALK_OUT = .09;          // どの声も、頭と終わりに付けた送信の音がこの長さ(秒)。つなぐ時は飛ばす
const talkFile = who => /^w[234]$/.test(who) || who === 'ctl' ? 'v_' + who : who === 'me' || who === 'ward' || who === 'jet' ? 'v_me' : 'v_ace', talkKey = (who, id) => who === 'ctl' || /^w[234]$/.test(who) ? id : `${who}_${id}`;
/* 急ぎの度合い: 3 は話の途中でも割り込む、2 は先に流す、1 は順番、0 は雑談。ttl 秒たっても流せなければ捨てる */
const TALK_PRI = { msl: 3, behind: 3, six: 3, sixL: 3, sixR: 3, pull: 3, warn: 3, cf: 3, out: 1, overg: 3, killb: 2, killc: 2, kill4: 2, kill5: 2, kill9: 2, flak: 2, hot: 2, shack: 2, good: 1, good2: 1, help: 2, help2: 2, hit: 2, fire: 2, eject: 2, down: 2, ace: 2, intro: 2, introA: 2, introB: 2, more: 2, kill: 2, kill2: 2, kill3: 2, acedown: 2, fox: 2, got: 1, got2: 1, nice: 1, nice2: 1, safe: 0, engage: 0, join: 1, hurt: 2 };
const TALK_BIG = /^(kill\d|acedown|clear|change|ok|record)$/;
function voice(who, id, { pri, ttl, wait = 0, tag } = {}) {
  if (!prefs.talk || !prefs.loud || !ac) return false; const ids = [].concat(id), f = talkFile(who), T = SNDTAB[f], keys = ids.map(i => talkKey(who, i)); if (!T || !keys.every(k => T[k])) return false; sndPull([f]); for (const k of keys) sndClip(f, k);
  const p = pri ?? Math.max(...ids.map(i => TALK_PRI[i] ?? 1)), t = ac.currentTime, key = who + '/' + ids.join('+'); if (t - (TALK.last[key] ?? -99) < (p > 2 ? 2.5 : 4)) return false; TALK.last[key] = t;
  if (TALK_BIG.test(ids[0])) { TALK.big = t; TALK.line = TALK.line.filter(j => j.tag !== 'kill'); } else if (tag === 'kill' && t - (TALK.big ?? -9) < 1.4) return false;      // 「두 대째」や「에이스가 떨어졌다」がある時は、ただの撃墜確認を重ねない
  if (tag) TALK.line = TALK.line.filter(j => j.tag !== tag); if (p < 1 && TALK.line.length > 1) return false; TALK.line.push({ who, f, keys, p, tag, from: t + wait, till: t + wait + (ttl ?? (p > 2 ? 1.8 : p > 1 ? 4.5 : p ? 4 : 2.5)) }); if (TALK.line.length > 5) TALK.line.sort((a, b) => b.p - a.p).length = 5; talkTick(); return true;
}
/* 毎フレーム:古くなった話を捨て、次を流す */
function talkTick() {
  if (!ac) return; const t = ac.currentTime, N = TALK.now; if (N && t >= TALK.end) TALK.now = null; if (!TALK.line.length) return; if (!prefs.talk || !prefs.loud || paused) { TALK.line.length = 0; return; }
  TALK.line = TALK.line.filter(j => j.till > t); const J = TALK.line.filter(j => j.from <= t && j.keys.every(k => sndHas(j.f, k))).sort((a, b) => b.p - a.p)[0]; if (!J) return;
  if (TALK.now) { if (J.p < 3 || TALK.now.p >= 3) return; const g = TALK.now.g.gain; g.cancelScheduledValues(t); g.setTargetAtTime(0, t, .012); for (const s of TALK.now.src) { try { s.stop(t + .06); } catch {} } } else if (t < TALK.end + (J.p > 2 ? .05 : .28)) return;
  const quick = J.keys.length > 3 ? 1.05 : 1; TALK.line.splice(TALK.line.indexOf(J), 1); const g = gain(1, bus.talk); J.g = g; J.src = []; let at = t + .03;
  J.keys.forEach((k, i) => { const c = sndClip(J.f, k), s = ac.createBufferSource(), last = i === J.keys.length - 1, a = i ? TALK_IN : 0, d = c.at - a - (last ? 0 : TALK_OUT); s.buffer = c.buf; s.playbackRate.value = quick; s.connect(g); s.start(at, c.a + a, d + (last ? .02 : 0)); J.src.push(s); at += d / quick + (last ? 0 : quick > 1 ? .02 : .055); });      // 4つ続ける時は少し早口にして、3秒ほどに収める
  TALK.now = J; TALK.end = at; bus.say = J.who + '/' + J.keys.join('+'); J.src[J.src.length - 1].onended = () => g.disconnect();
  const old = Object.keys(sndClips).filter(k => k.startsWith('v_') && sndClips[k].buf); if (old.length > 70) for (const k of old.slice(0, 25)) if (!J.keys.some(q => k.endsWith('/' + q))) delete sndClips[k];      // 使い終えた声は、多くなったら古い順に手放す
}
const talkHush = () => { TALK.line.length = 0; };

/* ---------- 戦いの出来事から ---------- */
const wingVoice = o => 'w' + clamp(o?.no || 2, 2, 4), PAIR_ID = { '안쪽으로 꺾는다': 'in', '적을 정면에 뒀다': 'face', '옆으로 빠진다': 'side', '적은 내 쪽이다. 끌고 간다': 'bait', '적은 그쪽이다. 뒤로 들어간다': 'behind', '바깥으로 끌고 돈다': 'drag', '적 뒤로 돈다': 'round', '계속 끌고 있다': 'hold', '뒤로 들어간다': 'enter', '옆으로 벌린다': 'wide', '적이 내 쪽으로 돈다': 'turned', '달고 달아난다': 'run', '옆에서 질러간다': 'cut', '돌아선다': 'back' };
const oneOf = (...L) => L[Math.random() * L.length | 0];
/* squad.js の radio(e) から、同じ出来事をそのまま受け取る */
function voiceFor(e) {
  const w = fight, me = w.me, mates_ = w.us.filter(o => o !== me && o.alive); if (e.k === 'mark') return;
  if (e.k === 'down') {
    const k = e.kill, o = k.of; if (k.me) return; if (onSurf(o)) return voiceGround('gone', { mine: k.tag === 'me', big: !!o.hitBy?.m?.K.bomb });
    if (o.team) { if (k.tag === 'me' && k.how !== 'crash') { const m = mates_[Math.random() * mates_.length | 0]; if (w.run && w.run.link > 1) return; m && Math.random() < .6 ? voice(wingVoice(m), oneOf('nice', 'nice2'), { wait: .7, tag: 'kill' }) : voice('ctl', oneOf('kill', 'killb', 'killc'), { wait: .7, tag: 'kill' }); } else if (k.by && !k.by.team && k.by.alive && k.by !== me) voice(wingVoice(k.by), oneOf('got', 'got2'), { wait: .8 }); return; }
    if (o.ward) return void voice('ward', 'down', { pri: 2 }); if (k.why !== 'pilot' && k.how !== 'crash') voice(wingVoice(o), k.why === 'fire' || k.why === 'engine' ? 'fire' : 'hit', { ttl: 1.5 }); const m = mates_.find(q => q !== o); if (m) voice(wingVoice(m), 'lost', { wait: 2.2, ttl: 4 }); return;
  }
  const o = e.who; if (e.what === 'wave') { const a = o || w.them.find(q => q.alive); return void voice('ctl', a ? ['more', `c${clockOf(me, norm(sub(a.pos, me.pos)))}`] : 'more', { wait: .2 }); }
  if (e.what === 'ward') return void voice('ward', 'help', { pri: 2 }); const who = wingVoice(o); if (e.what === 'pair') { const id = PAIR_ID[sayPair(e)]; return void (id && voice(who, id, { pri: 2, ttl: 1.6 })); }
  if (e.what === 'six') { if (me.alive) { const d = norm(sub(e.on.pos, me.pos)); voice(who, dot(d, cross(horiz(me.f), UP)) < 0 ? 'sixL' : 'sixR'); } return; }
  if (e.what === 'help') voice(who, oneOf('help', 'help2')); else if (e.what === 'safe') voice(who, 'safe'); else if (e.what === 'engage' && TALK.met !== w) { TALK.met = w; voice(who, 'engage'); }
}
/* 連続出撃で現れた組の呼び方: 数、型、方角、上下。「Four MiG twenty-threes, eleven o'clock, high」。型の声が無ければ「Four bandits」から */
function waveCall(w, n, c) {
  const how = w.spec.in === 'under' ? 'low' : w.spec.in, V = SNDTAB.v_ctl || {}, G = [...new Set(w.them.map(o => o.type))].map(k => { const m = w.them.filter(o => o.type === k).length; return ['d' + m, (m > 1 ? 't_' : 's_') + k]; }), known = G.every(([d, t]) => V[t] && V[d]), L = known ? G.flat() : ['n' + n];      // 型が混ざる時は「Two MiG twenty-ones, single MiG twenty-three」
  if (how === 'side' || how === 'high' || how === 'low') L.push('c' + c); if (how === 'behind') L.unshift(how); else if (how !== 'side' && how !== 'split' && (G.length < 2 || how === 'front')) L.push(known && { high: 'up', low: 'under' }[how] || how); return L;      // 後ろから来た時は、先に「Break!」と言う
}
/* 命令とその返事 */
function voiceOrder(k) { voice('me', k, { pri: 2, ttl: 1.2 }); const m = fight.us.find(o => o !== fight.me && o.alive); if (m) voice(wingVoice(m), { free: 'free', cover: 'cover', mine: 'same' }[k], { pri: 2, wait: .25, ttl: 3 }); }
/* 操縦席の警報の声と、自分の短い交信。F-16 と F-15K の言い方を、その後の機体にも使う */
const VMS = { f16c: 1, fa50: 1, kf21: 1, f35a: 1, f15k: 2 };
function seatVoice(w, me) {
  const Q = TALK.seat, t = ac.currentTime, V = VMS[me.type];
  if (V) {
    const h = me.pos[1] - Math.max(0, me.ground || 0), sink = -me.f[1] * me.V; if ((me.save || sink > 25 && h < sink * 3.4) && !(t - Q.pull < 2.6)) { Q.pull = t; voice('jet', 'pull', { ttl: .5 }); }
    if (me.hp < 60 && !Q.warn) { Q.warn = 1; voice('jet', 'warn', { ttl: 2 }); } else if (me.hp > 80) Q.warn = 0;
    if (Q.flr !== undefined && me.flares < Q.flr && !(t - Q.cf < 5)) { Q.cf = t; voice('jet', me.flares > 0 ? 'cf' : 'out', { ttl: .8 }); } Q.flr = me.flares;
    if (V === 2 && me.n > me.p.nMax * .985 && !(t - Q.g < 9)) { Q.g = t; voice('jet', 'overg', { ttl: .5 }); }
  }
  const hits = me.hits || 0; if (Q.hits !== undefined && hits > Q.hits && me.firing && !onSurf(w.foe) && !(t - Q.gun < 26)) { Q.gun = t; voice('me', 'guns', { pri: 1, ttl: .7 }); } Q.hits = hits;
}
/* 地上攻撃の交信(groundfx.js から)。what: loose 撃った、gone 標的を壊した、aa 対空砲火、lume 照明弾 */
function voiceGround(what, e) {
  const w = fight, me = w?.me, mate = w?.us.find(o => o !== me && o.alive); if (!w || !ac) return; const Q = TALK.seat || (TALK.seat = {}), t = ac.currentTime;
  if (what === 'loose') { if (e.of === me) { if (!(t - Q.shot < 9)) voice('me', e.m.K.bomb ? 'bomb' : 'rkt', { ttl: .8, pri: 1 }); Q.shot = t; } else if (!e.of.team && !(t - Q.shotW < 14)) { Q.shotW = t; voice(wingVoice(e.of), e.m.K.bomb ? 'bomb' : 'hotin', { ttl: .8, pri: 1 }); } }
  else if (what === 'gone') { if (e.mine) mate && Math.random() < .4 ? voice(wingVoice(mate), 'boom', { wait: .6, ttl: 3, pri: 1 }) : voice('ctl', e.big ? 'shack' : oneOf('good', 'good2'), { wait: .7, ttl: 4 }); }
  else if (what === 'aa') voice(mate ? wingVoice(mate) : 'w2', 'flak', { pri: 2, ttl: 2 }); else if (what === 'lume') voice('ctl', 'light', { wait: 1.2, ttl: 5, pri: 1 });
}
/* 場面の変わり目を見張る。mixSound() から毎フレーム呼ばれる */
function talkWatch() {
  const w = mode === 'fight' && !paused ? fight : null; if (!w || w.drill) { if (mode === 'menu' && TALK.line.length) talkHush(); TALK.w = w && w.drill ? w : TALK.w; return talkTick(); } const me = w.me, t = ac.currentTime;
  if (TALK.w !== w) {                          // 新しい戦い
    const fresh = !w.run; TALK.w = w; Object.assign(TALK, { hurt: 0, tail: 0, tailT: 0, over: 0, msl: new Set(), dead: 0 }); const L = ['v_ctl', 'v_me']; TALK.seat = {}; w.us.forEach((o, i) => { if (i) L.push('v_' + wingVoice(o)); }); if (w.run) L.push('v_ace', 'v_w2'); sndPull(L);
    if (fresh) { const n = Math.min(4, w.them.filter(o => !o.late).length); if (w.duty) voice('ctl', w.duty.kind === 'strike' ? 'hot' : 'go', { wait: w.duty.kind === 'strike' ? 1.6 : .3, ttl: 7 }); if (w.duty?.kind === 'strike') voice('me', 'in', { wait: .5, ttl: 5, pri: 2 }); else if (w.start === 'ahead') voice('ctl', 'behind', { wait: .5, ttl: 6 }); else if (w.start === 'front') voice('ctl', [`n${n}`, 'front'], { wait: .7, ttl: 6 }); }
  }
  for (const m of w.missiles) if (!TALK.msl.has(m)) { TALK.msl.add(m); if (m.prey === me && m.by !== me && me.alive) voice('ctl', 'msl'); else if (m.by === me) voice('me', 'fox', { wait: .45, ttl: 1 }); else if (!m.by.team && m.by.alive) voice(wingVoice(m.by), 'fox', { ttl: 1.5, pri: 1 }); }
  if (me.alive && !w.over) seatVoice(w, me); if (me.alive && !w.over && !w.cleared) {
    if (me.hp < 38 && !TALK.hurt) { TALK.hurt = 1; voice('ctl', 'hurt', { wait: .6 }); } else if (me.hp > 70) TALK.hurt = 0;
    if (w.hot && !w.us.some(o => o !== me && o.alive) && t > TALK.tail) { const on = w.them.some(e => e.alive && (a => a.r < 620 && a.off < .30)(aimAt(e, me, 0)) && dot(sub(e.pos, me.pos), me.f) < 0); TALK.tailT = on ? TALK.tailT + bus.dt : 0; if (TALK.tailT > .55) { TALK.tail = t + 15; TALK.tailT = 0; voice('ctl', 'behind'); } }      // 僚機がいれば、後ろの敵は僚機が知らせる
  }
  if (w.over && !TALK.over) { TALK.over = 1; talkHush(); const o = w.over, last = { wait: 1.5, ttl: 6, pri: 2 }; if (w.run) return talkTick(); if (o.win) { if (w.duty) { if (w.duty.kind === 'guard' && w.wards.some(q => q.alive)) voice('ward', 'thanks', { wait: .9, ttl: 5, pri: 2 }); voice('ctl', ['ok', 'home'], last); } else voice('ctl', w.team ? ['clear', 'home'] : 'kill', w.team ? last : { ...last, wait: .9 }); } else if (o.lose || o.both) voice('ctl', me.alive ? 'fail' : 'down', last); }
  talkTick();
}
