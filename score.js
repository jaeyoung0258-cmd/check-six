'use strict';
/* ==================================================================
   1950年代の山場の音楽。自作で、1曲を8つの切れに分けてある(tools/snd/mk_score.py と song1950.py。楽器と合唱は Sonatina Symphonic Orchestra)
     in 4小節 → one 16小節(くり返す)→ dive 4 → gorge 24(終わりの8小節をくり返す)→ rise 4 → joust 4(くり返す)→ kill 爆発 → out 火を抜けた後
   切れごとに、頭の前の 0.2 秒(LEAD。合唱のように立ち上がりの遅い音は、拍より先に出始める)と余韻が付いているので、次の切れは前の余韻に重ねて始める。入れ替えは拍の頭で。爆発とその後だけは、その瞬間に鳴らす
   読むのは、最初の画面が出てから。先に読むと、その画面に要る絵と線を取り合う。初めての人はすぐ戦うので戦いの曲から、続きの人は作戦の説明の曲から
   ================================================================== */
const SCORE = (() => {
const BAR = 60 / 152 * 4, PRE = .3, LEAD = .2, S = { buf: {}, on: [], cur: '', t0: 0, want: null, raw: null, bus: null };
/* [始まりのバイト, 長さ, 秒, くり返しの頭(小節)。くり返さない物は -1、次に続く物の名前] */
const CUT = { in: [0, 158032, 6.31579, -1, "one"], one: [158032, 461471, 25.26316, 0], dive: [619503, 158032, 6.31579, -1], gorge: [777535, 663345, 37.89474, 16], rise: [1440880, 158032, 6.31579, -1, "joust"], joust: [1598912, 158032, 6.31579, 0], kill: [1756944, 128357, 3.15789, -1], out: [1885301, 570558, 28.8, -1] };
/* 브리핑、출격、임무의 끝(war/brief.mp3。tools/snd/mk_brief.py) */
const CUT2 = { brief: [0, 687221, 45.71429, 0], go: [687221, 373281, 18.46154, -1], clear: [1060502, 180602, 6.92308, -1], fail: [1241104, 143822, 4.61538, -1] };
/* 触られる前でも展開できるように、音を出さない場で読んでおく。先に要る物から */
async function load() {
  for (let n = 3; ;) try { const r = await pull('war/score.mp3'); if (!r.ok) throw new Error('score ' + r.status); S.raw = await r.arrayBuffer(); break; } catch (e) { if (!--n) throw e; await new Promise(ok => setTimeout(ok, 1200)); } const O = window.OfflineAudioContext || window.webkitOfflineAudioContext, oc = new O(2, 1, 44100);
  for (const k of ['joust', 'in', 'one', 'kill', 'dive', 'gorge', 'rise', 'out']) { const q = CUT[k]; if (q) S.buf[k] = await new Promise((ok, no) => { const p = oc.decodeAudioData(S.raw.slice(q[0], q[0] + q[1]), ok, no); p?.catch?.(no); }); got(); } S.raw = null;
}
/* 終わりの名前の曲(war/roll.mp3。tools/snd/song_end.py)。at 最初の拍の秒  T 長さ  bar 1小節 */
const ROLL = { at: 0.3251, T: 82.286, bar: 3.42857 };
async function loadRoll() { if (S.buf.roll) return; try { const raw = await (await pull('war/roll.mp3')).arrayBuffer(), O = window.OfflineAudioContext || window.webkitOfflineAudioContext, oc = new O(2, 1, 44100); S.buf.roll = await new Promise((ok, no) => { const p = oc.decodeAudioData(raw, ok, no); p?.catch?.(no); }); } catch (e) { console.warn('roll', e.message); } }
/* wait 秒後に、最初の拍 */
function roll(wait = .4) { if (!ac || !S.buf.roll || !prefs.tune || !prefs.loud) return; hush(.4); const s = ac.createBufferSource(), g = gain(1, room()), t = ac.currentTime + Math.max(.02, wait), a = Math.min(ROLL.at, t - ac.currentTime); S.veil.frequency.setTargetAtTime(20000, ac.currentTime, .05); s.buffer = S.buf.roll; s.connect(g); s.start(t - a, ROLL.at - a); const n = { s, g, k: 'roll' }; S.on.push(n); s.onended = () => { g.disconnect(); S.on = S.on.filter(q => q !== n); }; S.cur = ''; }
async function loadBrief() { for (let n = 3; ;) try { const r = await pull('war/brief.mp3'); if (!r.ok) throw new Error('brief ' + r.status); const raw = await r.arrayBuffer(), O = window.OfflineAudioContext || window.webkitOfflineAudioContext, oc = new O(2, 1, 44100); for (const k of ['brief', 'go', 'clear', 'fail']) { const q = CUT2[k]; CUT[k] = q; S.buf[k] = await new Promise((ok, no) => { const p = oc.decodeAudioData(raw.slice(q[0], q[0] + q[1]), ok, no); p?.catch?.(no); }); got(); } return; } catch (e) { if (!--n) throw e; await new Promise(ok => setTimeout(ok, 1200)); } }
const shown = new Promise(ok => { const t = setInterval(() => { if (!document.body?.classList.contains('ready')) return; clearInterval(t); setTimeout(ok, 300); }, 100); }), new_ = (() => { try { return !window.PART2 && !JSON.parse(localStorage.getItem('check-six-1950-save') || 'null')?.at; } catch { return false; } })();
const ready = shown.then(async () => { for (const f of new_ ? [load, loadBrief] : [loadBrief, load]) await f().catch(e => console.warn('score', e.message)); });
/* 頼まれた時にまだ読めていなかった曲は、読めた所で鳴らす。その間に別の曲が来るか、止められたら、やめる */
function got() { const k = S.want; if (k && S.buf[k === 'bend' ? 'gorge' : k]) play(k, 0, S.bar); }
const room = () => S.bus || (S.bus = gain(volOf('vm'), S.veil = filt('lowpass', 20000, .3, bus.all)));
/* k を at から鳴らす。bar: 途中の小節から  old: それまでの音を消すまでの秒 */
function go(k, at, { bar = 0, old = .07, v = 1 } = {}) {
  const b = S.buf[k]; if (!ac || !b || !prefs.tune || !prefs.loud) return; at = Math.max(at, ac.currentTime + .01); if (old !== null) for (const n of S.on) { n.g.gain.cancelScheduledValues(at); n.g.gain.setTargetAtTime(0, at, old); try { n.s.stop(at + old * 8 + .1); } catch {} }
  const s = ac.createBufferSource(), g = gain(v, room()); s.buffer = b; s.connect(g); if (bar) { g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(v, at + .012); } { const from = bar ? at : Math.max(ac.currentTime + .005, at - LEAD); s.start(from, PRE + bar * BAR - (at - from)); } const n = { s, g, k }; S.on.push(n); s.onended = () => { g.disconnect(); S.on = S.on.filter(q => q !== n); }; S.cur = k; S.t0 = at - bar * BAR; S.T = CUT[k][2]; S.next = null;
}
/* 今の曲の、次の拍 */
const beat = (q = 1) => { const t = ac.currentTime + LEAD * .6, d = BAR / 4 * q; return S.on.length ? S.t0 + Math.ceil((t - S.t0) / d) * d : t; };
function play(k, _, bar = 0) {
  if (!ac) return; if (S.bus) { S.veil.frequency.cancelScheduledValues(ac.currentTime); S.veil.frequency.setTargetAtTime(20000, ac.currentTime, .05); } const now = ac.currentTime + .02;
  S.want = null; S.bar = bar; if (CUT2[k]) { if (k === S.cur && S.on.length) return; if (!S.buf[k]) { S.want = k; return; } return go(k, now + (k === 'go' ? .1 : 0), { bar, old: k === 'go' ? .12 : .4 }); }
  if (k === 'wait') return hush(.35); if (k === 'sign' || k === 'fall' || k === 'coda') return; if (k === 'dead') { if (S.bus) S.veil.frequency.setTargetAtTime(420, now, .12); return; } if (!S.buf[k === 'bend' ? 'gorge' : k]) { if (k !== 'kill' && k !== 'after') S.want = k; return; }
  if (k === 'in' || k === 'kill' || k === 'out') return go(k, now, { old: k === 'out' ? .25 : k === 'kill' ? .03 : .1 }); if (k === 'one' && (S.cur === 'in' || S.cur === 'one') && S.on.length) return; if (k === 'after' || k === S.cur && S.on.length && k !== 'gorge') return;
  if (k === 'bend') return go('gorge', now, { bar: 8, old: .1 }); go(k, beat(), {});
}
function hush(t = .2) { S.want = null; if (!ac) return; for (const n of S.on) { n.g.gain.setTargetAtTime(0, ac.currentTime, t); try { n.s.stop(ac.currentTime + t * 8); } catch {} } S.cur = ''; }
/* その場で止める。余韻も残さない */
function cut() { S.want = null; if (!ac) return; const t = ac.currentTime; for (const n of S.on) { n.g.gain.cancelScheduledValues(t); n.g.gain.setTargetAtTime(0, t, .012); try { n.s.stop(t + .12); } catch {} } S.cur = ''; S.next = null; }
/* 毎コマ。終わりが近づいたら、続きを予約する */
function frame() {
  if (!ac || !S.bus) return; const t = ac.currentTime, P = fight?.play; S.bus.gain.setTargetAtTime(volOf('vm') * (prefs.loud && prefs.tune ? 1 : 0) * (1 - Math.max(.30 * (bus.duck || 0), .56 * (typeof COMM === 'object' && COMM.S.duck || 0))) * (bus.firing ? .76 : 1), t, .08);
  if (S.cur && !S.next && S.on.length) { const end = S.t0 + S.T, c = CUT[S.cur]; if (t > end - .35) { S.next = 1; if (c[3] >= 0) go(S.cur, end, { bar: c[3], old: null }); else if (c[4]) go(c[4], end, { old: null }); } } void P;
}
/* 一時停止。曲の時計ごと止める */
function hold(on) { if (!ac) return; on ? ac.suspend().catch(() => {}) : ac.resume().catch(() => {}); }
/* 低い所だけを残して、こもらせる。拍だけが聞こえる */
function muffle(hz) { if (!ac || !S.bus) return; S.veil.frequency.cancelScheduledValues(ac.currentTime); S.veil.frequency.setTargetAtTime(hz, ac.currentTime + .06, .03); }
return { muffle, play, hold, frame, stop: hush, cut, ready, S, CUT, ROLL, loadRoll, roll };
})();
