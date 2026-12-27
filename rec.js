'use strict';
/* ==================================================================
   人が録音した物の置き場。声、口笛、手書きの写真
     REC.play(言葉の鍵, 無線か)  その言葉を鳴らし、長さ(秒)を返す。録音が無い言葉は、字の数だけ途切れる雑音にする
     REC.whistle()               口笛。録音が無い間は何も鳴らない
   録音は rec/<名前>.mp3 に置き、名前を HAVE に足す(tools/rec.py が、通しの録音を切り分け、無線の音にして、両方を行う)
   HAVE に無い名前は、ネットへ探しに行かない。録音が1つも無くても、字幕と画面だけで最後まで遊べる
   ================================================================== */
const REC = (() => {
const HAVE = [/*rec*/];
/* 言葉の鍵と、録音の名前。名前の番号は、原稿の上からの順 */
const FILE = { say_ahead: 'teacher_01', say_six: 'teacher_02', rad_down: 'leader_01', rad_form: 'leader_02' };
const bufs = {}; let hiss = null, live = [];
const pull_ = n => bufs[n] || (bufs[n] = pull(`rec/${n}.mp3`).then(r => r.arrayBuffer()).then(b => ac.decodeAudioData(b)).then(b => (bufs[n].b = b)).catch(e => { console.warn('録音', n, e); return null; }));
/* 息つぎで分けた、音節の数 */
const beats = t => t.split(/[.!?,]+/).map(s => (s.match(/[가-힣]/g) || []).length || Math.round((s.toLowerCase().match(/[aeiouy]+/g) || []).length)).filter(Boolean);
function noise() { if (hiss) return hiss; hiss = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return hiss; }
/* t から dur 秒の雑音。f は中心の高さ */
function puff(to, t, dur, f, v, q = .9) { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise(); s.loop = true; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + Math.min(.02, dur * .3)); g.gain.setValueAtTime(v * .8, t + dur * .55); g.gain.linearRampToValueAtTime(0, t + dur); s.connect(b); b.connect(g); g.connect(to); s.start(t, Math.random() * .7); s.stop(t + dur + .02); live.push(s); s.onended = () => { g.disconnect(); live = live.filter(q_ => q_ !== s); }; }
/* 言葉のかわりの雑音。無線なら、前後に「カチッ」と、話し終わりの「ザッ」が付く */
function murmur(text, radio) {
  const L = beats(text), beat = .15, T = L.reduce((a, n) => a + n * beat + .20, 0) + (radio ? .22 : 0); if (typeof ac === 'undefined' || !ac || ac.state !== 'running' || !prefs.loud || !prefs.talk) return T; let t = ac.currentTime + .03; const to = bus.talk;
  if (radio) { puff(to, t, .035, 3000, .42, .6); t += .09; } for (const n of L) { for (let i = 0; i < n; i++) { const d = beat * (.62 + .30 * Math.random()), f = radio ? 1100 + 900 * Math.random() : 300 + 260 * Math.random(); puff(to, t, d, f, (radio ? .46 : .34) * (.55 + .45 * Math.random()), radio ? 1.1 : .8); t += beat; } t += .20; }
  if (radio) { puff(to, t - .06, .10, 1900, .40, .5); puff(to, t + .06, .03, 2600, .42, .6); } TALK.end = Math.max(TALK.end || 0, t + .1); bus.due?.push([ac.currentTime, .4]); return T;
}
function play(key, radio) {
  const n = FILE[key], text = $t(key); if (!HAVE.includes(n)) return murmur(text, radio); if (!ac || ac.state !== 'running' || !prefs.loud || !prefs.talk) return murmur(text, radio);
  const go = () => { const b = bufs[n].b; if (!b) return; const s = ac.createBufferSource(), g = gain(1, bus.talk); s.buffer = b; s.connect(g); s.start(); live.push(s); s.onended = () => { g.disconnect(); live = live.filter(q => q !== s); }; TALK.end = Math.max(TALK.end || 0, ac.currentTime + b.duration + .1); bus.due?.push([ac.currentTime, .5]); };
  if (bufs[n]?.b) go(); else pull_(n).then(go); return bufs[n]?.b?.duration || beats(text).reduce((a, c) => a + c * .17 + .2, .2);
}
function whistle() { if (!HAVE.includes('whistle') || !ac || !prefs.loud || !(prefs.vm > 0)) return; pull_('whistle').then(b => { if (!b) return; const s = ac.createBufferSource(), g = gain(.6 * volOf('vm'), bus.all); s.buffer = b; s.connect(g); s.start(); live.push(s); s.onended = () => g.disconnect(); }); }
const stop = () => { for (const s of live) try { s.stop(); } catch {} live = []; };
return { play, murmur, whistle, stop, FILE, HAVE, beats };
})();
