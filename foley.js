'use strict';
/* ==================================================================
   1950年代の編の、戦いの後の音。영사기、전등、분필、펜촉 は war/foley.mp3(作り方は tools/snd/mk_foley.py。全部計算で作った音)、ジェットは e_mig15 の録音
   空の音(bus.sfx)は、室内の画の間は止めてあるので、別の出口から鳴らす
     FOLEY.load()  取り寄せて展開する
     thread()      영사기 を回し始める(필름 の画の少し前から)   reel(T)  필름 が流れる T 秒と、流れ終わった後
     lamp chalk pen(wait)  wait 秒後に。chalk と pen は、字が書かれる時刻に合わせて作ってある   hush(on)  部屋の静かな音
     wind(v)       空に残ったカメラの、風の音   step(v)  雪を踏む音を1つ
     jet(o)        ジェットの音。p 推力(0〜1)  v 大きさ  cut こもり(Hz)  k 高さ(近づく時は高い)。null で消える   over(wait)  頭の上を越える音
   ================================================================== */
const FOLEY = (() => {
/* [始まりのバイト, 長さ, 鳴らし始める秒, 輪の長さか、音の長さ] */
const CUT = { start: [0, 8882, 0.0851, 0.8], run: [8882, 42319, 0.0851, 4.0], tail: [51201, 18547, 0.0851, 1.75], lamp: [69748, 8098, 0.0851, 0.7], chalk: [77846, 33959, 0.0851, 3.3], pen: [111805, 144980, 0.0851, 14.4], hush: [256785, 62172, 0.0851, 6.0], snow: [318957, 21421, 0.0851, 2.04] };
/* 글씨가 쓰이고 지워지는 소리(war/foley2.mp3。tools/snd/mk_foley2.py)。最後の数は、絵の時刻が終わるまでの秒 */
const CUT2 = { d1: [0, 61648, 0.0851, 7.6, 7.1], j25: [61648, 36153, 0.0851, 4.43, 3.93], j25b: [97801, 53289, 0.0851, 6.555, 6.055], g20: [151090, 34481, 0.0851, 4.206, 3.706], g12: [185571, 31764, 0.0851, 3.87, 3.37], g27: [217335, 79203, 0.0851, 9.812, 9.312], g27b: [296538, 39497, 0.0851, 4.85, 4.35], led: [336035, 40960, 0.0851, 5.025, 4.525], pw: [376995, 41377, 0.0851, 5.064, 4.564], map: [418372, 26749, 0.0851, 3.241, 2.741], star: [445121, 34899, 0.0851, 4.26, 3.76], g15c: [480020, 33854, 0.0851, 4.133, 3.633] };
/* 끝 の 마당 の音をひと続きで(war/fly.mp3。tools/snd/mk_fly.py)。[鳴らし始める秒, 長さ] */
const CUT3 = { fly: [0.0851, 26.2] };
/* 1번 の後、해 질 녘 の 비행장(war/dusk.mp3。tools/snd/mk_dusk.py)。land 3機が降りて前の2機が止まるまで  idle 3機目が止まって低く回る音(輪)  shut それが止まる音  amb 風と蛙(輪) */
const CUT4 = { land: [0, 253283, 0.0851, 21.0], idle: [253283, 62694, 0.0851, 5.0], shut: [315977, 42005, 0.0851, 3.4], amb: [357982, 162221, 0.0851, 16.0] };
const S = { raw2: null, buf: {}, on: [], bus: null, start: 0, jet: null, tone: null, raw: null }, HEAR = () => !!ac && prefs.loud;
let going = null;
const load = () => going || (going = (async () => { sndPull(['e_mig15']); for (let n = 3; ;) try { S.raw = await (await fetchFile('war/foley.mp3')).arrayBuffer(); break; } catch (e) { if (!--n) { going = null; return console.warn('foley', e.message); } await new Promise(r => setTimeout(r, 1000)); } const O = window.OfflineAudioContext || window.webkitOfflineAudioContext, oc = new O(2, 1, 44100); for (const k in CUT) S.buf[k] = await new Promise((ok, no) => { const q = CUT[k], p = oc.decodeAudioData(S.raw.slice(q[0], q[0] + q[1]), ok, no); p?.catch?.(no); }); S.raw = null; if (S.still && !S.tone) hush(true);      /* 소리가 오기 전에 방이 먼저 열렸으면, 이제라도 깐다 */ })());
/* CUT2 のうち、要る物だけを開く */
async function more(K) { try { S.raw2 ||= await (await fetchFile('war/foley2.mp3')).arrayBuffer(); const O = window.OfflineAudioContext || window.webkitOfflineAudioContext, oc = new O(2, 1, 44100); for (const k of K) if (!S.buf[k] && CUT2[k]) S.buf[k] = await new Promise((ok, no) => { const q = CUT2[k], p = oc.decodeAudioData(S.raw2.slice(q[0], q[0] + q[1]), ok, no); p?.catch?.(no); }); } catch (e) { console.warn('foley2', e.message); } }
async function flight() { if (S.buf.fly) return; try { const raw = await (await fetchFile('war/fly.mp3')).arrayBuffer(), O = window.OfflineAudioContext || window.webkitOfflineAudioContext, oc = new O(2, 1, 44100); S.buf.fly = await new Promise((ok, no) => { const p = oc.decodeAudioData(raw, ok, no); p?.catch?.(no); }); } catch (e) { console.warn('fly', e.message); } }
async function dusk() { if (S.buf.land) return; try { const raw = await (await fetchFile('war/dusk.mp3')).arrayBuffer(), O = window.OfflineAudioContext || window.webkitOfflineAudioContext, oc = new O(2, 1, 44100); for (const k in CUT4) S.buf[k] = await new Promise((ok, no) => { const q = CUT4[k], p = oc.decodeAudioData(raw.slice(q[0], q[0] + q[1]), ok, no); p?.catch?.(no); }); } catch (e) { console.warn('dusk', e.message); } }
const out = () => { const v = volOf('vf'); if (!S.bus) S.bus = gain(v, bus.all); S.bus.gain.setTargetAtTime(v, ac.currentTime, .02); return S.bus; };
function play(k, { at, v = 1, ring = false, fade = 0 } = {}) { const b = S.buf[k]; if (!HEAR() || !b) return null; const s = ac.createBufferSource(), g = gain(fade ? 0 : v, out()), q = CUT[k] || CUT2[k] || CUT3[k] || CUT4[k], t = Math.max(at || 0, ac.currentTime + .005); s.buffer = b; if (ring) { s.loop = true; s.loopStart = q[2]; s.loopEnd = q[2] + q[3]; } if (fade) { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + fade); } s.connect(g); s.start(t, q[2]); const n = { s, g, t }; S.on.push(n); s.onended = () => { g.disconnect(); S.on = S.on.filter(x => x !== n); }; return n; }
const end = (n, at, t = .03) => { if (!n) return; at = Math.max(at, ac.currentTime); n.g.gain.setTargetAtTime(0, at, t); try { n.s.stop(at + t * 6); } catch {} };
const soon = (k, wait, o) => HEAR() && play(k, { at: ac.currentTime + (wait || 0), ...o });

function thread() { if (!HEAR()) return; S.start = ac.currentTime; play('start', { v: .68 }); }
function reel(T, k = 1) { if (!HEAR()) return; const now = ac.currentTime, a = now - S.start < 1 ? S.start : (k < 1 ? play('start', { v: .68 * k }) : thread(), now), r = play('run', { at: a + .76, ring: true, fade: .03, v: .68 * k }); end(r, now + T, .012); play('tail', { at: now + T, v: .74 * k }); S.start = 0; }
function hush(on) { S.still = !!on; if (!on) { if (S.tone) end(S.tone, ac.currentTime, .3); S.tone = null; } else if (HEAR() && !S.tone) S.tone = play('hush', { ring: true, fade: 1.2, v: .62 }); }
function jet(o) {
  if (!HEAR()) return; const t = ac.currentTime; let J = S.jet; if (!o) { if (J) { J.g.gain.setTargetAtTime(0, t, .25); for (const r of [J.lo, J.hi]) try { r.s.stop(t + 2); } catch {} setTimeout(() => J.g.disconnect(), 2600); S.jet = null; } return; }
  if (!J) { const a = sndClip('e_mig15', 'lo'), b = sndClip('e_mig15', 'hi'); if (!a || !b) return; const g = gain(0, out()), f = filt('lowpass', 500, .4, g); J = S.jet = { g, f, lo: sndRing(a, f, 0, .8), hi: sndRing(b, f, 0, .8) }; }
  const p = o.p, k = (o.k || 1) * lerp(.60, 1, p ** .8); J.g.gain.setTargetAtTime(o.v, t, o.soft || .06); J.f.frequency.setTargetAtTime(o.cut, t, .06); J.lo.g.gain.setTargetAtTime(.95 * Math.cos(p * PI / 2) ** .7, t, .08); J.hi.g.gain.setTargetAtTime(Math.sin(p * PI / 2) ** 1.2, t, .08); J.lo.s.playbackRate.setTargetAtTime(k, t, .08); J.hi.s.playbackRate.setTargetAtTime(k, t, .08);
}
function over(wait = 0, v = 1) { if (!HEAR()) return; const c = sndClip('e_mig15', 'pass'); if (!c) return; const s = ac.createBufferSource(), g = gain(v, out()); s.buffer = c.buf; s.connect(g); s.start(ac.currentTime + wait, c.a); const n = { s, g }; S.on.push(n); s.onended = () => { g.disconnect(); S.on = S.on.filter(x => x !== n); }; return n; }
function stop() { S.still = false; if (!ac) return; const t = ac.currentTime; for (const n of S.on) end(n, t, .02); S.on = []; S.tone = null; jet(null); wind(0); }
/* 셋이 내린다。idle は、3機目が止まった頃に輪へ引き継ぐ(録音の中の3機目は、20.0~20.5초 に消えていく)。shut で止まる */
function landing() { if (!HEAR()) return; const t = ac.currentTime + .02; S.amb = play('amb', { at: t, ring: true, fade: 1.4, v: 1 }); play('land', { at: t, v: 1 }); S.idle = play('idle', { at: t + 20.0, ring: true, fade: .5, v: 1 }); }
function shut() { if (!HEAR()) return; const t = ac.currentTime + .01; if (S.idle) { S.idle.g.gain.cancelScheduledValues(t); if (S.idle.t > t) S.idle.g.gain.setValueAtTime(0, t); end(S.idle, t, .02); } S.idle = null; play('shut', { at: t, v: 1 }); }
/* 雪を踏む音を1つ。6つの歩みを順に使う */
function step(v = .3) { const b = S.buf.snow, q = CUT.snow; if (!HEAR() || !b) return; const s = ac.createBufferSource(), g = gain(v, filt('lowpass', 3600, .3, out())), k = S.foot = ((S.foot ?? -1) + 1) % 6; s.buffer = b; s.playbackRate.value = .94 + .12 * Math.random(); s.connect(g); s.start(ac.currentTime + .005, q[2] + k * .34, .33); s.onended = () => g.disconnect(); }
/* 機体が行ってしまった後に残る、風の音。風切り音の録音を、低くこもらせて回す。0 で消える */
function wind(v, soft = .5) { if (!HEAR()) return; const t = ac.currentTime; if (!v) { if (S.air) end(S.air, t, .12); S.air = null; return; } if (!S.air) { const c = sndClip('fx', 'wind'); if (!c) return; const g = gain(0, out()), r = sndRing(c, filt('highpass', 110, .4, filt('lowpass', 520, .5, g)), 1, .72); S.air = { g, s: r.s }; } S.air.g.gain.setTargetAtTime(v, t, soft); }
/* 最後の画が黒くなった後。鳴り残りだけを、遠ざかりながら消す */
function away() { if (!HEAR() || !S.jet) return; const t = ac.currentTime, J = S.jet; J.f.frequency.cancelScheduledValues(t); J.f.frequency.setTargetAtTime(900, t + .28, .42); J.g.gain.cancelScheduledValues(t); J.g.gain.setTargetAtTime(0, t + .30, .40); for (const r of [J.lo, J.hi]) { r.s.playbackRate.setTargetAtTime(.80, t + .10, .16); try { r.s.stop(t + 3); } catch {} } setTimeout(() => J.g.disconnect(), 3400); S.jet = null; }
return { S, CUT, CUT2, CUT4, more, flight, dusk, landing, shut, fly: () => soon('fly', 0, { v: 1 }), ink: (k, w, v = 1) => soon(k, w, { v }), lengthOf: k => CUT2[k]?.[4] || 4, load, away, thread, reel, lamp: w => soon('lamp', w), chalk: w => soon('chalk', w), pen: w => soon('pen', w, { v: 1.55 }), hush, jet, over, wind, step, stop };
})();
