'use strict';
/* ==================================================================
   音。エンジン・機関砲・爆発・命中は実際の録音を鳴らす(出どころは credits.js、切り出し方は tools/snd)
   録音は最初に触れた後に少しずつ取り寄せる。届くまでの間と、読めなかった物は、その場で合成した音が受け持つ
   ファイルの目次は sndtab.js、無線の声は voice.js、音楽は music.js
   ================================================================== */
let ac = null; const bus = {};
/* ---------- 合成(録音が届くまで) ---------- */
/* 発動機:tone=基音(Hz), harm=倍音の並び, hiss=風切り・噴流の量と高さ, whine=タービンの笛 */
const HUM = {
  merlin: { tone: 52, harm: [1, .8, .55, .75, .3, .4, .2, .25], vol: .34, hiss: .12, cut: 420, whine: 0 }, klimov: { tone: 58, harm: [1, .5, .8, .4, .5, .2, .3, .1], vol: .34, hiss: .14, cut: 460, whine: 0 },
  jet: { tone: 0, vol: 0, hiss: .62, cut: 300, whine: 1650 }, ab: { tone: 0, vol: 0, hiss: .92, cut: 210, whine: 2300 }
};
/* 砲声:rps と、1発の太さ */
const BANG = { m2: [150, .55, 80], m3: [160, .60, 110], b20: [120, .42, 60], nr23: [86, .30, 48], n37: [58, .22, 26], m39: [135, .52, 95], gsh23: [84, .30, 70], m61: [120, .60, 130], gsh30: [66, .24, 55], nr30: [70, .26, 40], gau22: [104, .50, 100], mini: [190, .72, 150] };
const gain = (v, to) => { const x = ac.createGain(); x.gain.value = v; x.connect(to); return x; };
const filt = (t, f, q, to) => { const x = ac.createBiquadFilter(); x.type = t; x.frequency.value = f; x.Q.value = q; x.connect(to); return x; };
const loop = (buf, to) => { const s = ac.createBufferSource(); s.buffer = buf; s.loop = true; s.connect(to); s.start(); return s; };
/* 同じ値を毎フレーム予約しない */
const set = (p, v, k = .05) => { if (Math.abs((p.was ?? 1e9) - v) < Math.max(1e-4, Math.abs(v) * .004)) return; p.was = v; p.setTargetAtTime(v, ac.currentTime, k); };
/* 設定の 0〜10 を、耳に自然な大きさに直す */
const volOf = k => (prefs[k] / 10) ** 1.7;
function setVol(k, v) { prefs[k] = clamp(Math.round(v), 0, 10); if (k === 'vm') prefs.tune = prefs.vm > 0; if (k === 'vt') prefs.talk = prefs.vt > 0; savePrefs(); if (!ac || !bus.all) return; if (k === 'vf') bus.sfx.gain.setTargetAtTime(volOf('vf'), ac.currentTime, .02); if (k === 'vt') bus.talk.gain.value = prefs.loud ? .5 * volOf('vt') : 0; if (k === 'vm') tuneWatch(true); }
/* 広告の間や、ポータルの側で音を消している時は、いちばん最後で消す */
const tuneOut = () => { if (ac && bus.out) bus.out.gain.setTargetAtTime(PORT.quiet ? 0 : 1, ac.currentTime, .02); };
function wake() {
  if (!ac && navigator.userActivation?.hasBeenActive === false) return;      // まだ何も触っていない(表紙を飛ばして始まった時)。鳴らせないので、下の最初の操作まで待つ
  if (ac) { if (ac.state !== 'running' && !document.hidden && prefs.loud) ac.resume().catch(() => {}); return; }
  try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
  const sr = ac.sampleRate, noise = ac.createBuffer(1, sr * 2, sr), n = noise.getChannelData(0); for (let i = 0; i < n.length; i++) n[i] = Math.random() * 2 - 1;
  const pan = to => { if (!ac.createStereoPanner) return to; const x = ac.createStereoPanner(); x.connect(to); return x; };
  // 出口:圧縮 → 頭だけを丸める曲線。爆発と砲声が重なっても割れない
  const lid = ac.createWaveShaper(), C = new Float32Array(2049); for (let i = 0; i < 2049; i++) { const x = (i / 1024 - 1) * 2, a = Math.abs(x); C[i] = Math.sign(x) * (a < .6 ? a : .6 + .37 * Math.tanh((a - .6) / .37)); } lid.curve = C; bus.out = gain(PORT.quiet ? 0 : 1, ac.destination); lid.connect(bus.out);      // 入力の ±1 を ±2 として読む(前段で半分にしてある)
  const lim = ac.createDynamicsCompressor(); lim.threshold.value = -15; lim.knee.value = 9; lim.ratio.value = 5; lim.attack.value = .003; lim.release.value = .16; bus.hood = gain(1, gain(.38, lid)); bus.veil = filt('lowpass', 20000, .3, bus.hood); lim.connect(bus.veil); bus.talk = gain(prefs.loud ? .5 * volOf('vt') : 0, lid);      // 無線は圧縮を通さず、砲声に押されないようにする。veil と hood は、声の間だけ外の音をこもらせて下げる所(rec.js の hood)
  bus.noise = noise;
  bus.all = gain(prefs.loud ? 1 : 0, lim); bus.sfx = gain(volOf('vf'), bus.all); bus.ui = gain(1, bus.sfx); bus.muf = filt('lowpass', 18000, .4, bus.sfx); bus.low = filt('lowshelf', 130, 1, bus.sfx); bus.gun = filt('lowpass', 18000, .4, bus.low); bus.far = filt('lowpass', 18000, .3, bus.muf); bus.side = pan(bus.far); bus.farM = filt('lowpass', 18000, .3, bus.muf); bus.own = filt('lowpass', 18000, .3, bus.muf); bus.farF = filt('lowpass', 9000, .3, bus.muf); bus.farB = filt('lowpass', 9000, .3, bus.muf); bus.sideB = pan(bus.farB); bus.sideF = pan(bus.farF); bus.sideM = pan(bus.farM); bus.fx = gain(1, bus.muf); bus.panned = pan;
  bus.air = gain(0, bus.sfx); bus.airN = loop(noise, filt('bandpass', 1300, .5, bus.air)); bus.buf = gain(0, bus.sfx); bus.bufN = loop(noise, filt('lowpass', 95, 1.2, bus.buf));
  bus.stall = gain(0, bus.sfx); const beep = ac.createOscillator(); beep.type = 'square'; beep.frequency.value = 420; const gate = gain(.5, filt('lowpass', 1400, .4, bus.stall)), lfo = ac.createOscillator(); lfo.type = 'square'; lfo.frequency.value = 7; lfo.connect(gain(.5, gate.gain)); beep.connect(gate); beep.start(); lfo.start();
  // 탐색기: 낮게 으르렁거리다가 잡으면 높은 소리로 바뀐다. 미사일 경보: 끊어지는 높은 소리
  bus.seek = gain(0, bus.sfx); bus.seekF = filt('bandpass', 600, 1.1, bus.seek); const am = gain(.6, bus.seekF), gr = bus.seekO = ac.createOscillator(), al = bus.seekL = ac.createOscillator(); gr.type = 'sawtooth'; gr.frequency.value = 190; al.type = 'square'; al.frequency.value = 17; al.connect(gain(.4, am.gain)); gr.connect(am); gr.start(); al.start();
  bus.warn = gain(0, bus.sfx); const wg = gain(.5, filt('lowpass', 2600, .4, bus.warn)), wo = ac.createOscillator(), wl = bus.warnL = ac.createOscillator(); wo.type = wl.type = 'square'; bus.warnO = wo; wo.frequency.value = 980; wl.frequency.value = 9; wl.connect(gain(.5, wg.gain)); wo.connect(wg); wo.start(); wl.start();
  bus.duck = 0; bus.due = []; bus.todo = []; bus.slow = bus.bend = 1; bus.fast = true; bus.t = ac.currentTime; bus.seen = ''; sndPull(['fx']); if (!prefs.loud) ac.suspend?.().catch(() => {});
}
/* 触るか鍵を押すまで、音を出せないブラウザがある。戦いの途中で鳴っていなければ、操作のたびに起こす */
for (const t of ['pointerdown', 'pointerup', 'touchend', 'keydown']) addEventListener(t, () => { if (mode !== 'fight' || ac?.state === 'running') return; const none = !ac; wake(); if (none && ac) { stingReady(); tuneSound(prefs.me, prefs.foe); } }, { capture: true, passive: true });
document.addEventListener('visibilitychange', () => { if (!ac) return; document.hidden ? ac.suspend().catch(() => {}) : prefs.loud && ac.resume().catch(() => {}); });
function rattle(rps, tone, dull, decay) {     // 連射音:1発ごとの破裂音を並べて回す
  const sr = ac.sampleRate, one = Math.round(sr / rps), k8 = Math.max(4, Math.round(rps / 8)), b = ac.createBuffer(1, one * k8, sr), d = b.getChannelData(0), tail = Math.round(sr * Math.min(.25, 5 / decay)); let lp = 0;
  for (let k = 0; k < k8; k++) { const amp = .85 + (k * 7 % 5) * .05; for (let i = 0; i < tail; i++) { const t = i / sr; lp += (Math.random() * 2 - 1 - lp) * dull; d[(k * one + i) % d.length] += (lp * 1.5 + Math.sin(t * tone * 6.283 * (1 - t * 2)) * .8) * Math.exp(-t * decay) * amp; } }
  let m = 0; for (let i = 0; i < d.length; i++) m = Math.max(m, Math.abs(d[i])); for (let i = 0; i < d.length; i++) d[i] *= .9 / m; return b;
}

/* ---------- 録音 ---------- */
const sndRaw = {}, sndClips = {}, sndLine = []; let sndBusy = 0;
/* ファイルを順番待ちの列に入れる。2つずつ取り寄せ、失敗したら間を置いて2回までやり直す */
function sndPull(L, first) { for (const f of L) if (SNDTAB[f] && !sndRaw[f] && !sndLine.includes(f)) first ? sndLine.unshift(f) : sndLine.push(f); sndNext(); }
function sndNext() {                           // 音を切っている間は取り寄せない
  while (prefs.loud && sndBusy < 2 && sndLine.length) {
    const f = sndLine.shift(); if (sndRaw[f]) continue; sndBusy++; const R = sndRaw[f] = { n: 0, buf: null };
    const go = () => pull(`snd/${f}.mp3`).then(r => { if (!r.ok) throw new Error(`${f} ${r.status}`); return r.arrayBuffer(); }).then(b => { R.buf = b; if (/^(e_|g_|fx)/.test(f)) for (const k in SNDTAB[f]) sndClip(f, k); R.done?.(); }).catch(e => { if (++R.n < 3) return new Promise(ok => setTimeout(ok, 1500 * R.n)).then(go); R.lost = true; console.warn($t('sound_1'), e.message); });
    go().finally(() => { sndBusy--; sndNext(); });
  }
}
/* 展開済みの音。まだなら展開を頼んで null を返す。a: 鳴らし始める秒(MP3 が頭に足す無音を飛ばす)、輪は a から len 秒の間を回す */
function sndClip(f, k) {
  const id = f + '/' + k, c = sndClips[id]; if (c) return c.buf ? c : null; const R = sndRaw[f], q = SNDTAB[f]?.[k]; if (!R?.buf || !q || !ac) return null; const o = sndClips[id] = { buf: null };
  new Promise((ok, no) => { const p = ac.decodeAudioData(R.buf.slice(q[0], q[0] + q[1]), ok, no); p?.catch?.(no); }).then(b => {
    if (q.length > 3) { o.a = q[2]; o.len = q[3]; } else { const d = b.getChannelData(0); let m = 0, i = 0; for (let j = 0; j < d.length; j += 3) m = Math.max(m, Math.abs(d[j])); while (i < d.length && Math.abs(d[i]) < m * .03) i++; o.a = Math.max(0, i / b.sampleRate - .0015); o.len = b.duration - o.a; o.at = q[2] || 0; } o.buf = b; }).catch(() => { o.lost = true; });
  return null;
}
const sndHas = (f, k) => !!sndClips[f + '/' + k]?.buf;
/* 輪を鳴らし始める */
function sndRing(c, to, v = 0, rate = 1, off = Math.random()) { const s = ac.createBufferSource(), g = gain(v, to); s.buffer = c.buf; s.loop = true; s.loopStart = c.a; s.loopEnd = c.a + c.len; s.playbackRate.value = rate; s.connect(g); s.start(0, c.a + off * c.len); return { s, g }; }
const sndStop = (r, t = .02) => { const now = ac.currentTime; r.g.gain.cancelScheduledValues(now); r.g.gain.setTargetAtTime(0, now, t / 3); try { r.s.stop(now + t * 2.5); } catch {} };
/* 耳(カメラ)から見た音の出どころ。遠いほど小さく、こもって、遅れて届く */
function sndFrom(p) { const d = sub(p, view.pos), r = Math.max(1, len(d)), k = KC.on ? .35 : 1; return { r, pan: clamp(dot(d, view.r || [1, 0, 0]) / r, -1, 1) * .8, late: clamp((r - 200) / 600, 0, 3) * k, vol: clamp((420 / (r * k)) ** .75, .05, 1), cut: clamp(18000 * (200 / (r * k)) ** 1.05, 260, 18000) }; }      // 撃墜の場面は望遠で寄っているので、見えている近さに合わせる
/* 短い音を1つ鳴らす。at: 出どころ(省けば耳元)、v: 大きさ、rate: 高さ、wait: 遅らせる秒。録音がまだ無ければ false */
let sndLive = 0;
const SNDPACK = {}; for (const f of ['fx', 'fx2']) for (const k in SNDTAB[f]) SNDPACK[k] = f;
function snd(name, { at, v = 1, rate = 1, wait = 0, cut = 18000, to } = {}) {
  if (!ac) return false; const f = SNDPACK[name], c = f && sndClip(f, name); if (!c) return false; if (!prefs.loud || sndLive > 22) return true;
  const q = at ? sndFrom(at) : null; if (q && mode === 'end') v *= .3; const s = ac.createBufferSource(), t = ac.currentTime + wait + (q ? q.late : 0), out = to || bus.fx, g = gain(v * (q ? q.vol : 1), q && bus.panned ? (p => { if (p.pan) p.pan.value = q.pan; return p; })(bus.panned(out)) : out), k = Math.min(cut, q ? q.cut : 18000);
  s.buffer = c.buf; s.playbackRate.value = rate * bus.bend ** .6; s.connect(k < 17000 ? filt('lowpass', k, .3, g) : g); s.start(t, c.a); sndLive++; s.onended = () => { sndLive--; g.disconnect(); }; return true;
}
/* 爆発。近ければ破裂と金属片、遠ければ低い響きだけ。近い時はエンジンと音楽を一瞬引っこめる */
function sndBoom(p, big = 1) {
  if (!ac || !sndHas('fx', 'boom1')) return false; const { r } = sndFrom(p), k = 1 + (Math.random() * 3 | 0); if (r < 1300) snd('boom' + k, { at: p, v: .95 * big, rate: rand(.88, 1.06) / (.85 + .15 * big) }); if (r > 500) snd('far' + (1 + (Math.random() * 2 | 0)), { at: p, v: 1.5 * big * clamp((r - 500) / 800, 0, 1), rate: rand(.9, 1.05) });
  const near = clamp(420 / r, 0, 1) * big; if (near > .25) bus.due.push([ac.currentTime + sndFrom(p).late, Math.min(1, near)]); return true;
}
/* 場面の出来事を音にする。advance() が、画面のために出来事を取り出す前に呼ぶ */
const heard = { me: 0, foe: 0, k: 0 };
function hear() {
  if (!ac || !prefs.loud) return; const w = fight, me = w.me, now = ac.currentTime;
  for (const o of w.all) {
    if (o.alive || o.popped || o.sunk || o.crashed) continue; const torn = o.why === 'wing' || o.why === 'tail'; bus.todo.push(() => { const p = o === me ? view.pos : o.pos; sndBoom(p, o.why === 'pilot' ? .4 : torn ? .65 : o.why === 'fire' || o.why === 'engine' ? .7 : o === me ? 1.1 : 1); if (torn) snd('rip', { at: p, v: 1.1 }); });      // 撃墜の場面ではカメラが相手のそばへ飛ぶので、カメラが決まってから(mixSound で)鳴らす。海や地面にぶつかった音は WRECK.impact が鳴らす
  }
  for (const e of w.fx) {
    if (e.k === 'boom' || e.k === 'burst') sndBoom(e.pos, e.k === 'boom' ? 1.1 : .8);
    else if (e.k === 'hit' || !e.k) {
      if (e.on === me && now - heard.me > .045) { heard.me = now; heard.k = (heard.k + 1 + (Math.random() * 2 | 0)) % 4; snd('hit' + (heard.k + 1), { v: .62 + .22 * Math.min(1.6, e.he || 0), rate: rand(.92, 1.12) - .10 * Math.min(1.6, e.he || 0), to: bus.low }); bus.duck = Math.max(bus.duck, .45); }
      else if (e.by === me && now - heard.foe > .06) { heard.foe = now; snd('tink' + (1 + (Math.random() * 3 | 0)), { v: .5, rate: rand(.9, 1.15) }); }
    }
  }
}

/* ---------- 選んだ2機に合わせる ---------- */
/* 専用の録音を持たない型が借りるエンジン: [型, 高さ, 再燃焼だけ借りる型]。F-4 の録音は mig21、F/A-18(F404・F414)は mig29、F-15 の再燃焼は f16c のファイルにある */
const SNDKIN = { f4e: ['mig21', 1], mig23: ['mig21', .93], mig19s: ['mig21', 1.07], su25: ['mig21', 1.03], mig17: ['mig15', .96, 'mig21'], f15k: ['f16c', .96], fa50: ['mig29', 1.03], kf21: ['mig29', .97], f4d: ['mig21', 1], f5a: ['f5e', 1.04], a37: ['f5e', 1.0], su7: ['mig21', .91], a5: ['mig21', 1.07], il10: ['yak9p', .93], ki9: ['yak9p', .74], t6: ['p51', .80], f35a: ['f16c', .90] }, GUNKIN = { gau22: 'm61_50', mini: 'm3' };      // GUNKIN: 録音の無い砲が借りる砲
const sndKin = id => SNDTAB['e_' + id] ? [id, 1] : SNDKIN[id] || [kinOf(id), 1], sndEng = id => 'e_' + sndKin(id)[0];
/* エンジンの輪: { lo, hi, ab } それぞれのファイル。再燃焼の無い型は ab を使わない */
const sndLoops = id => { const [k, , burn] = sndKin(id), f = 'e_' + k, L = {}; for (const q in SNDTAB[f]) if (q !== 'pass') L[q] = f; if (burn) L.ab = 'e_' + burn; if (AIRCRAFT[id].engine !== 'ab') delete L.ab; return L; };
/* 砲は種類で選び、同じ種類でも発射速度が違う録音(g_種類_1秒の発数)があればそちらを使う */
const gunFile = q => { const k = 'g_' + (GUNKIN[q.kind] || q.kind), r = `${k}_${Math.round(q.rps * q.n)}`; return q.kind === 'b20' ? q.n > 1 ? 'g_b20b' : 'g_b20a' : SNDTAB[r] ? r : SNDTAB[k] ? k : 'g_n37'; };
const sndFiles = id => [...new Set([sndEng(id), ...Object.values(sndLoops(id)), ...AIRCRAFT[id].guns.map(gunFile)])];
/* 1機分の音。録音が届いていなければ合成で始め、届いたら入れ替える */
function voiceOf(id, to, guns, wide) {          // wide: 左右に少しずらした2本で鳴らす(自分の機体。広がりが出て、輪の繰り返しも目立たない)
  const v = { id, H: HUM[LOOK[id].hum], tone: sndKin(id)[1], g: gain(0, to), out: guns, live: [], rec: null, gun: AIRCRAFT[id].guns.map((q, i) => ({ q, f: gunFile(q), g: gain(0, guns), on: null, syn: null })) }; if (wide && ac.createStereoPanner) v.wide = [-.6, .6].map(p => { const x = ac.createStereoPanner(); x.pan.value = p; x.connect(v.g); return x; }); if (!recorded(v)) synth(v); return v;
}
function recorded(v) {                         // エンジンの輪がそろっていれば鳴らし始める
  const F = sndLoops(v.id), L = Object.keys(F); if (!L.length || !L.every(k => sndClip(F[k], k))) return false; v.rec = {}; for (const k of L) { const c = sndClip(F[k], k), r = v.rec[k] = sndRing(c, v.wide ? v.wide[0] : v.g); v.live.push(r.s); if (v.wide) { const q = ac.createBufferSource(); Object.assign(q, { buffer: c.buf, loop: true, loopStart: c.a, loopEnd: c.a + c.len }); q.connect(r.g2 = gain(0, v.wide[1])); q.start(0, c.a + Math.random() * c.len); r.s2 = q; v.live.push(q); } }
  if (v.syn) { for (const s of v.syn) sndStop(s, .3); v.syn = v.osc = v.wh = v.hiss = null; } return true;
}
function synth(v) {
  const H = v.H, g = gain(1, v.g); v.hf = filt('lowpass', H.cut, .6, g); v.hiss = gain(H.hiss, v.hf); v.syn = []; const add = s => { v.syn.push({ s, g }); v.live.push(s); }; add(loop(bus.noise, v.hiss));
  if (H.tone) { const im = new Float32Array(H.harm.length + 1), re = new Float32Array(H.harm.length + 1); H.harm.forEach((x, i) => im[i + 1] = x); const w = ac.createPeriodicWave(re, im); v.osc = [1, 1.006].map(k => { const o = ac.createOscillator(); o.setPeriodicWave(w); o.frequency.value = H.tone * k; o.connect(gain(H.vol, g)); o.start(); add(o); return o; }); }
  if (H.whine) { v.wh = ac.createOscillator(); v.wh.type = 'sine'; v.wh.frequency.value = H.whine; v.wg = gain(.012, g); v.wh.connect(v.wg); v.wh.start(); add(v.wh); }
}
function silence(v) { if (!v) return; const t = ac.currentTime; for (const x of [v.g, ...v.gun.map(G => G.g)]) { x.gain.cancelScheduledValues(t); x.gain.setTargetAtTime(0, t, .04); } for (const s of v.live) { try { s.stop(t + .3); } catch {} } for (const G of v.gun) for (const r of [G.on, G.syn]) if (r) { try { r.s.stop(t + .3); } catch {} } setTimeout(() => { v.g.disconnect(); for (const G of v.gun) G.g.disconnect(); }, 500); }
/* 同じ組み合わせで何度呼ばれても、作り直さない(連続出撃では波ごとに呼ばれる) */
function tuneSound(a, b) {
  if (!ac) return; sndPull([...sndFiles(a), ...sndFiles(b)], true); const mate = !!(fight?.team && (fight.us.length > 1 || fight.run));
  if (bus.me?.id !== a) { silence(bus.me); bus.me = voiceOf(a, bus.own, bus.gun, true); silence(bus.mate); bus.mate = null; } if (bus.foe?.id !== b) { silence(bus.foe); bus.foe = voiceOf(b, bus.side, bus.side); }
  if (mate && !bus.mate) bus.mate = voiceOf(a, bus.sideM, bus.sideM); else if (!mate && bus.mate) { silence(bus.mate); bus.mate = null; }      // いちばん近い僚機の分
}
function shot(freq, dur, vol, type = 'bandpass', to = bus.sfx) {
  if (!ac || !prefs.loud || type === 'lowpass' && sndHas('fx', 'boom1')) return;             // 低い破裂音は、録音があれば hear() に任せる
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), v = ac.createGain(), t = ac.currentTime;
  s.buffer = bus.noise; f.type = type; f.frequency.value = freq; f.Q.value = 1.2; v.gain.setValueAtTime(vol * .5, t); v.gain.exponentialRampToValueAtTime(.001, t + dur); s.connect(f); f.connect(v); v.connect(to); s.start(t, Math.random()); s.stop(t + dur);
}
function whoosh(vol) {                        // ロケットの点火
  if (!ac || !prefs.loud) return; if (snd('fox', { v: .62 * vol, cut: 400 + 17600 * vol * vol })) { bus.duck = Math.max(bus.duck, .5 * vol); return; }
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), v = ac.createGain(), t = ac.currentTime; s.buffer = bus.noise; f.type = 'bandpass'; f.Q.value = .7; f.frequency.setValueAtTime(1500, t); f.frequency.exponentialRampToValueAtTime(260, t + 1.6);
  v.gain.setValueAtTime(.001, t); v.gain.exponentialRampToValueAtTime(1.2 * vol, t + .05); v.gain.exponentialRampToValueAtTime(.001, t + 1.9); s.connect(f); f.connect(v); v.connect(bus.sfx); s.start(t, Math.random() * .05); s.stop(t + 1.9); shot(180, .5, 1.6 * vol, 'lowpass');
}

/* ---------- 毎フレームの調整 ---------- */
/* エンジン。lo: 絞った音、hi: 全開、ab: 再燃焼。回転に合わせて混ぜ、傷んでいれば息をつく */
function runEngine(v, o, amp, dop) {
  dop *= bus.bend; const H = v.H, w = o.thr * o.fit.engine, sick = o.alive ? clamp((.75 - o.fit.engine) / .5, 0, 1) : 0; if (sick > .05) { v.gasp = (v.gasp || 0) - bus.dt; if (v.gasp < -.09) v.gasp = rand(.08, .5) / (.4 + sick); if (v.gasp < 0) amp *= 1 - .75 * sick; } if (!v.rec) recorded(v);
  set(v.g.gain, amp, sick ? .03 : .10);
  if (v.rec) { dop *= v.tone;
    const R = v.rec, P = !R.ab && H.tone > 0, x = smooth((w - (P ? .12 : .18)) / (P ? .5 : .5)), ab = R.ab ? smooth((o.thr - .90) / .08) * clamp(o.fit.engine * 2 - .4, 0, 1) : 0, load = 1 + clamp((o.V - o.p.vne * .15) / 200, -1, 1) * (P ? .035 : .015);
    const mix = (r, a, k, rate) => { if (!r) return; set(r.g.gain, a, k); set(r.s.playbackRate, rate * dop * load, .12); if (r.s2) { set(r.g2.gain, a, k); set(r.s2.playbackRate, rate * dop * load * (P ? 1 : .955), .12); } };
    mix(R.lo, Math.cos(x * PI / 2) * .9, .14, P ? .86 + .5 * w : .88 + .34 * w); mix(R.hi, Math.sin(x * PI / 2) * (1 - .4 * ab), .14, P ? .86 + .17 * w : .88 + .14 * w); mix(R.ab, ab * .95, .10, 1); return;
  }
  set(v.hiss.gain, H.hiss * (H.whine ? .25 + .75 * w * w : .6 + .4 * w), .15); set(v.hf.frequency, H.cut * (.75 + .5 * w) * dop + o.V * .5, .15); if (v.osc) v.osc.forEach((x, i) => set(x.frequency, H.tone * (.72 + .28 * w) * dop * (1 + i * .006), .12)); if (v.wh) { set(v.wh.frequency, H.whine * (.6 + .4 * w) * dop, .2); set(v.wg.gain, .012 * w, .2); }
}
/* 機関砲。引き金と同時に頭から鳴らし、離したら撃ち終わりの響きへつなぐ */
function runGuns(v, o, amp, mine) {
  v.gun.forEach((G, i) => {
    const q = o && o.guns[i], on = !!(q && o.firing && q.ammo > 0 && amp > .004 && o.alive);
    if (on && !G.on && !G.syn) { const c = sndClip(G.f, 'loop'); if (c) G.on = sndRing(c, G.g, 1, 1, 0); else { const [tone, dull, decay] = BANG[G.q.kind]; G.syn = { g: gain(.9, G.g) }; G.syn.s = loop(rattle(G.q.rps * G.q.n, tone, dull, decay), G.syn.g); } G.t = ac.currentTime; }
    if (on) { set(G.g.gain, amp * (G.on ? .5 + .5 * q.warm : q.warm), .008); if (G.on) set(G.on.s.playbackRate, (G.q.kind === 'm61' ? .62 + .38 * q.warm : 1) * bus.bend, .04); if (mine) bus.firing = 1; }
    else if (G.on || G.syn) { const c = G.on && sndClip(G.f, 'tail'); if (G.on) sndStop(G.on, .014); if (G.syn) sndStop(G.syn, .03); if (c && prefs.loud) { const s = ac.createBufferSource(), g = gain(G.g.gain.value, v.out); s.buffer = c.buf; s.playbackRate.value = bus.bend; s.connect(g); s.start(0, c.a); } G.on = G.syn = null; set(G.g.gain, 0, .05); }
  });
}
/* 時間がゆっくりな間(撃墜の場面、機動の一覧、札を選ぶ間)は、すべての輪の高さを下げる。落ちこむ瞬間に低いうねりを1つ */
function slowDown(on) {
  const p = on && bus.pace > 0 ? bus.pace : 1, t = ac.currentTime; bus.slow += (p - bus.slow) * (1 - Math.exp(-bus.dt / (p < bus.slow ? .11 : .07))); bus.bend = Math.max(.52, bus.slow ** .27);
  if (p > .75) bus.fast = true; else if (p < .5 && bus.fast) { bus.fast = false; const o = ac.createOscillator(), g = gain(0, bus.sfx), n = ac.createBufferSource(), h = filt('lowpass', 420, .5, g); o.frequency.setValueAtTime(82, t); o.frequency.exponentialRampToValueAtTime(34, t + .9); g.gain.setValueAtTime(.001, t); g.gain.exponentialRampToValueAtTime(.42, t + .09); g.gain.exponentialRampToValueAtTime(.001, t + 1.3); o.connect(g); n.buffer = bus.noise; h.frequency.setValueAtTime(700, t); h.frequency.exponentialRampToValueAtTime(90, t + .8); n.connect(h); o.start(t); n.start(t, Math.random()); o.stop(t + 1.35); n.stop(t + 1.35); }
}
/* 燃えながら落ちていく機体の唸り。撃墜の場面ではその機体、ふだんはいちばん近い物 */
function falling(on) {
  const C = on && KC.on && KC.K.C, o = C ? C.o : on ? fight.all.reduce((a, q) => q === fight.me || q.alive || q.sunk || a && len(sub(a.pos, view.pos)) < len(sub(q.pos, view.pos)) ? a : q, null) : null; if (!bus.fall) { const c = o && sndClip('fx2', 'roar'); if (!c) return; bus.fall = sndRing(c, bus.sideF); }
  const p = o && (C ? C.at() : vis(o).pos || o.pos), d = p ? Math.max(1, len(sub(p, view.pos))) : 1; set(bus.fall.g.gain, p ? Math.min(1, 80 / d) * (1 + .22 * Math.sin(ac.currentTime * 5.3 * bus.slow)) * .34 : 0, p ? .10 : .25); if (!p) return;
  if (bus.sideF.pan) set(bus.sideF.pan, clamp(dot(sub(p, view.pos), view.r || [1, 0, 0]) / d, -1, 1) * .7); set(bus.farF.frequency, clamp(15000 * (150 / d) ** .8, 500, 15000), .1); set(bus.fall.s.playbackRate, bus.bend * (.96 + .05 * Math.sin(ac.currentTime * 3.1)), .1);
  if (o !== bus.dived && o.p.engine === 'prop' && !o.ward && d < 700 && !o.crashed) { bus.dived = o; snd('dive', { at: p, v: .7 }); }
}
/* 爆撃機と輸送機の唸り。いちばん近い1機の分だけ、近づいた時に取り寄せて鳴らす: 型 → [ファイル, 輪, 高さ] */
const SNDBIG = { c54: ['e_drone', 'hi', 1.05], b29: ['e_drone', 'hi', 1], tu2: ['e_drone', 'hi', 1.2], an2: ['e_drone', 'hi', 1.3], b52: ['e_f86', 'lo', .82], rb47: ['e_f86', 'lo', .90], il28: ['e_f86', 'lo', 1.12], tu16: ['e_f86', 'lo', .86], rc135: ['e_f86', 'lo', .95], mig19: ['e_mig21', 'hi', 1.07] };
function bigHum(on) {
  const o = on && !KC.on ? fight.all.reduce((a, q) => !q.ward || !q.alive || a && len(sub(a.pos, view.pos)) < len(sub(q.pos, view.pos)) ? a : q, null) : null, d = o ? Math.max(1, len(sub(o.pos, view.pos))) : 1e9, q = o && d < 1600 && SNDBIG[o.type]; if (!q) { if (bus.big) set(bus.big.g.gain, 0, .3); return; }
  if (bus.big?.id !== o.type) { const c = sndClip(q[0], q[1]); if (!c) return sndPull([q[0]], true); if (bus.big) sndStop(bus.big, .6); bus.big = sndRing(c, bus.sideB); bus.big.id = o.type; }
  const to = mul(sub(o.pos, view.pos), 1 / d), rel = dot(sub(mul(o.f, o.V), mul(fight.me.f, fight.me.V)), to); set(bus.big.g.gain, Math.min(1, 75 / d) * 1.2 * clamp((1600 - d) / 500, 0, 1) * (1 - .62 * bus.duck) * (bus.firing ? .7 : 1), .12); set(bus.big.s.playbackRate, q[2] * bus.bend * clamp(340 / (340 + rel), .6, 1.7), .12);
  if (bus.sideB.pan) set(bus.sideB.pan, clamp(dot(to, view.r || [1, 0, 0]), -1, 1) * .7); set(bus.farB.frequency, clamp(17000 * (190 / d) ** .75, 600, 17000), .1);
}
/* すれ違い。いちばん近づく瞬間を先に読み、録音の山がそこに来るように鳴らし始める */
function flyBy(w) {
  const t = ac.currentTime, me = w.me; for (const o of w.all) {
    if (o === me || !o.alive || o.ward || t < (o.by_ || 0)) continue; const d = sub(o.pos, view.pos), u = sub(mul(o.f, o.V), mul(me.f, me.V)), V = dot(u, u); if (V < 8100) continue; const T = -dot(d, u) / V; if (T < .12 || T > 1.0) continue; const miss = len(add(d, mul(u, T))); if (miss > 210) continue;
    const c = sndClip(sndEng(o.type), 'pass'); o.by_ = t + 3.5; if (!c || !prefs.loud) continue; const s = ac.createBufferSource(), p = bus.panned(bus.muf), g = gain(clamp(70 / (miss + 25), .15, 1.15), p), side = dot(add(d, mul(u, T)), view.r || [1, 0, 0]) > 0 ? .5 : -.5; if (p.pan) { p.pan.setValueAtTime(clamp(dot(d, view.r || [1, 0, 0]) / len(d), -1, 1) * .6, t); p.pan.linearRampToValueAtTime(side, t + T); p.pan.linearRampToValueAtTime(-side * .2, t + T + .8); }
    const k = clamp(Math.sqrt(V) / (o.p.engine === 'prop' ? 230 : 420), .82, 1.25) * sndKin(o.type)[1]; s.buffer = c.buf; s.playbackRate.value = k; s.connect(g); s.start(t, Math.max(0, c.at + .02 - T * k)); s.onended = () => g.disconnect();
  }
}
function mixSound() {
  if (!ac) return; talkWatch(); tuneWatch(); const t = ac.currentTime, on = mode === 'fight' && !paused && !(!SLIM && PICK.S.over) && fight, { me } = fight || {}, pit = on && inside(); bus.dt = clamp(t - bus.t, 0, .1); bus.t = t; for (const f of bus.todo.splice(0)) f(); bus.due = bus.due.filter(([T, k]) => T > t || (bus.duck = Math.max(bus.duck, k), false));
  if (mode === 'menu' && bus.seen !== prefs.me + prefs.foe) { bus.seen = prefs.me + prefs.foe; sndPull([...sndFiles(prefs.me), ...sndFiles(prefs.foe)], true); sndPull(['fx2']); }      // 選んだ機体の分から取り寄せる
  if (!bus.me) return; const close = L => L.reduce((a, b) => !b.alive ? a : !a || len(sub(b.pos, view.pos)) < len(sub(a.pos, view.pos)) ? b : a, null), foe = on ? fight.team ? close(fight.them) || fight.foe : fight.foe : null, rec = v => v.rec ? 1 : 0;
  if (!bus.windy && sndClip('fx', 'wind')) { const c = sndClip('fx', 'wind'); bus.windy = [sndRing(c, filt('highpass', 240, .3, bus.air), .55), sndRing(c, filt('lowpass', 170, .8, bus.buf), 1.1, .7)]; bus.airN.stop(t + .3); bus.bufN.stop(t + .3); }
  const dive_ = on && me.alive && !KC.on ? PLUNGE.S.k : 0; slowDown(on); const dim = bus.slow ** 1.1, seat = on && !pit ? Math.max(1, len(sub(vis(me).pos || me.pos, view.pos))) : 1, away = clamp(70 / seat, 0, 1); set(bus.muf.frequency, (pit ? 1900 : 18000) * Math.max(.12, dim), .1); set(bus.gun.frequency, (pit ? 4200 : 15000) * Math.max(.2, dim) * (away < 1 ? clamp(1.8 * away ** .5, .08, 1) : 1), .1); set(bus.own.frequency, away < 1 ? clamp(17000 * (170 / seat) ** .75, 600, 17000) : 18000, .1); falling(on); set(bus.low.gain, pit ? 4 : 1.5, .2);                // 操縦席では外の音がこもり、砲の振動は機体を伝わる
  set(bus.fx.gain, TALK.now ? .7 : 1, .07); bus.firing = 0; const calmly = (1 - .62 * bus.duck) * (TALK.now ? .74 : 1) * (on && fight.run && RU.pick ? .35 : 1);                                             // 爆発・命中・自分の砲声の間は、エンジンを引っこめる
  if (on) {
    const d = Math.max(1, len(sub(foe.pos, view.pos))), rel = dot(sub(mul(foe.f, foe.V), mul(me.f, me.V)), mul(sub(foe.pos, view.pos), 1 / d)), R = rec(bus.me); runGuns(bus.me, me, .92 * away, true); const hush = calmly * (bus.firing ? .55 : 1);
    if (bus.me.id === me.type) runEngine(bus.me, me, me.alive ? (R ? (pit ? .36 : .27) * (.75 + .25 * me.thr) : bus.me.osc ? .28 : .6) * hush * away : 0, (me.dop || 1) * (1 + .07 * dive_));
    if (bus.side.pan) set(bus.side.pan, clamp(dot(sub(foe.pos, view.pos), view.r || [1, 0, 0]) / d, -1, 1) * .8); set(bus.far.frequency, clamp(17000 * (170 / d) ** .75, 700, 17000), .1);
    if (fight.mixed && bus.foe.id !== foe.type && t > (bus.foeAt || 0)) { bus.foeAt = t + 2.5; tuneSound(me.type, foe.type); } const same = bus.foe.id === foe.type; if (same) runEngine(bus.foe, foe, foe.alive ? Math.min(1, (rec(bus.foe) ? 42 : 26) / d) * (rec(bus.foe) ? 1.1 : bus.foe.osc ? .6 : 1.2) * hush : 0, clamp(340 / (340 + rel), .55, 2)); else set(bus.foe.g.gain, 0, .1); runGuns(bus.foe, same ? foe : null, clamp(170 / d, .05, .8));
    const m = bus.mate && fight.team ? close(fight.us.filter(o => o !== me)) : null; if (bus.mate) { if (m && m.type === bus.mate.id) { const e = Math.max(1, len(sub(m.pos, view.pos))); if (bus.sideM.pan) set(bus.sideM.pan, clamp(dot(sub(m.pos, view.pos), view.r || [1, 0, 0]) / e, -1, 1) * .8); set(bus.farM.frequency, clamp(17000 * (170 / e) ** .75, 700, 17000), .1); runEngine(bus.mate, m, Math.min(1, (rec(bus.mate) ? 40 : 26) / e) * (rec(bus.mate) ? .8 : bus.mate.osc ? .6 : 1.2) * hush, 1); runGuns(bus.mate, m, clamp(130 / e, .03, .55)); } else { set(bus.mate.g.gain, 0, .1); runGuns(bus.mate, null, 0); } }
    if (!KC.on) flyBy(fight);
    bigHum(true);
  } else for (const v of [bus.me, bus.foe, bus.mate]) if (v) { set(v.g.gain, 0, .1); runGuns(v, null, 0); }
  if (!on) bigHum(false);
  bus.duck = Math.max(0, bus.duck - bus.dt * 1.5); const W = (bus.windy ? 2 : 1) * (.35 + .65 * bus.slow) * (on && KC.on ? .4 : 1);
  if (bus.windy) set(bus.windy[0].s.playbackRate, (1 + .55 * dive_) * bus.bend, .12);      // 急降下では、風が大きく、高くなる
  set(bus.air.gain, on && me.alive ? (clamp((me.V - 70) / 330, 0, 1) * .05 + dive_ * .30 + clamp((me.n - 3) / 6, 0, 1) * .07 + me.brk * .05 + (view.mist || 0) * .035) * W : 0, .1); set(bus.buf.gain, on && me.alive && !KC.on ? dive_ * .22 + me.shake * (bus.windy ? .45 : .9) + clamp((me.n - 4) / 5, 0, 1) * (bus.windy ? .10 : 0) : 0, .05);
  set(bus.stall.gain, on && me.alive && !KC.on && (me.stall || me.V < me.Vs * 1.10) ? .05 : 0, .02);
  const live = on && me.alive && !fight.over && !KC.on, A = live && fight.hot && me.msl?.n && !me.msl.K.radar ? me.msl : null, lk = !A ? 0 : A.on ? 1 : A.lock > 0 ? .5 : 0, q = !live ? 0 : fight.play ? inbound(fight, me) ? 2 : 0 : { lock: 1, come: 2, now: 3 }[ALERT.st] || 0;
  set(bus.seek.gain, lk === 1 ? .055 : lk ? .04 : 0, .03); if (lk) { set(bus.seekO.frequency, lk === 1 ? 620 : 190, .03); set(bus.seekF.frequency, lk === 1 ? 1500 : 600, .04); set(bus.seekL.frequency, lk === 1 ? 31 : 17, .05); }
  set(bus.warn.gain, [0, .042, .070, .085][q], .01); if (q) { set(bus.warnL.frequency, [0, 3.2, 9, 18][q], .05); set(bus.warnO.frequency, [0, 740, 980, 1240][q], .02); }      // 락온 はゆっくり低く、飛んでくる間は速く、まき時はさらに速く高く
}
function toggleSound() {
  prefs.loud = !prefs.loud; savePrefs(); $('sound').setAttribute('aria-pressed', prefs.loud); if (!ac) return; bus.all.gain.value = prefs.loud ? 1 : 0; bus.talk.gain.value = prefs.loud ? .5 * volOf('vt') : 0;
  if (prefs.loud) { ac.resume().catch(() => {}); sndNext(); } else setTimeout(() => { if (!prefs.loud) ac.suspend().catch(() => {}); }, 250);      // 切っている間は電池を使わない
}
