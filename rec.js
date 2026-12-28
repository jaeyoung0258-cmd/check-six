'use strict';
/* ==================================================================
   声の置き場。先生、편대장、무전の声はどれも、Gemini 3.8 Flash TTS で作った合成音声。無線機の音まで入った完成品で、ここでは加工しない
     REC.say(言葉の鍵, { rank, wait, ttl, on, off })   順番を待って1つずつ話す。on(秒) は話し始め(字幕を出す)、off() は話し終わり
                                       rank 3 は話の途中でも割り込む  2 は先に話す  1 は順番。ttl 秒待っても話せなければ捨てる
     REC.load(鍵, …)                   その長で要る分だけ、先に取り寄せる。初めの画面までの量を増やさない
     REC.whistle()                     口笛。まだ無い間は何も鳴らない
   音は rec/<名前>.mp3。HAVE に載せた名前だけを鳴らす。載っていない言葉は、字幕だけが出る。声が1つも無くても、最後まで遊べる
   声を作り直した時は、同じ名前のファイルを入れ替えるだけでよい(tools/stamp.py が番地を変える)。同じ言葉の2つ目と3つ目は、名前_2、名前_3 で HAVE に足す。続けて同じ物は選ばない
   画面の言葉を何にしても声は同じで、字幕だけが替わる
   ================================================================== */
const REC = (() => {
const HAVE = [/*rec*/'brother_01', 'brother_02', 'brother_03', 'brother_04', 'brother_05', 'brother_06', 'instructor_01', 'instructor_01_2', 'instructor_02', 'instructor_02_2', 'instructor_03', 'instructor_04', 'instructor_05', 'instructor_05_2', 'leader_01', 'leader_01_2', 'leader_01_3', 'leader_02', 'leader_02_2', 'leader_02_3', 'leader_03', 'leader_04', 'radio_01', 'radio_02', 'radio_03', 'radio_03_2', 'radio_03_3', 'radio_04', 'radio_04_2', 'radio_05', 'radio_05_2', 'radio_05_3', 'radio_06', 'radio_06_2', 'radio_06_3', 'radio_07', 'radio_07_2', 'radio_07_3', 'radio_08', 'radio_08_2', 'radio_08_3', 'radio_09', 'radio_09_2', 'radio_09_3', 'radio_10', 'radio_10_2', 'radio_11', 'radio_11_2', 'radio_12', 'radio_13', 'radio_14', 'teacher_01', 'teacher_01_2', 'teacher_02', 'teacher_02_2', 'teacher_03', 'teacher_03_2', 'teacher_04', 'teacher_04_2', 'teacher_05', 'teacher_06', 'teacher_07', 'teacher_08', 'teacher_09', 'teacher_10'];
/* 言葉の鍵と、声の名前。名前の番号は、原稿の上からの順。長を作るたびに、その長の分を足す */
const FILE = { say_ahead: 'teacher_01', say_six: 'teacher_02', rad_down: 'leader_01', rad_form: 'leader_02', rad_turn: 'leader_03', rad_lost: 'leader_04', say_left: 'teacher_03', say_now: 'teacher_04', say_late: 'teacher_05', say_good: 'teacher_06', say_you: 'teacher_07', say_away: 'teacher_08', say_pull: 'teacher_09', say_done: 'teacher_10', rad_go: 'radio_01', rad_hold: 'radio_02', rad_back: 'radio_03', rad_bingo: 'radio_12', rad_splash: 'radio_13', rad_gas: 'radio_14' };
const bufs = {}, last = {}; let line = [], now = null, src = null, rest = 0, tick = null;
const takes = n => [n, n + '_2', n + '_3'].filter(k => HAVE.includes(k));
const get = n => bufs[n] || (bufs[n] = pull(`rec/${n}.mp3`).then(r => r.ok ? r.arrayBuffer() : Promise.reject(r.status)).then(b => ac.decodeAudioData(b)).then(b => { bufs[n].up = lift(b); return bufs[n].b = b; }).catch(e => { console.warn('声', n, e); delete bufs[n]; return null; }));
/* 話す帯(300〜3400Hz)の大きさを測り、-29dB より小さい声だけ、そこまで上げる(5dB まで)。低くこもった声は、電話の小さなスピーカーでは他の言葉より聞こえにくい。声の色は変えない */
const lift = b => { const x = b.getChannelData(0), r = b.sampleRate, k = f => 1 - Math.exp(-2 * Math.PI * f / r), c = k(3400), a = k(300), n = r * .05 | 0, E = []; let h = 0, l = 0, m = 0, s = 0; for (let i = 0; i < x.length; i++) { h += (x[i] - h) * c; l += (h - l) * a; const y = h - l; m += (y - m) * a; s += (y - m) ** 2; if (i % n === n - 1) { E.push(s / n); s = 0; } } const top = Math.max(...E), on = E.filter(e => e > top * .0063), v = 10 * Math.log10(on.reduce((p, q) => p + q, 0) / (on.length || 1) + 1e-12); return 10 ** (LEAF.lim(-29 - v, 0, 5) / 20); };
/* 声が無い時に、字幕を出しておく長さ */
const guess = t => { const a = (t.match(/[가-힣ぁ-んァ-ヶ一-龠]/g) || []).length, b = (t.toLowerCase().match(/[aeiouy]+/g) || []).length; return .35 + a * .17 + b * .19 + (t.match(/[.!?,。、]/g) || []).length * .14; };
const can = () => typeof ac !== 'undefined' && ac && ac.state === 'running' && prefs.loud && prefs.talk;
function load(...keys) { if (typeof ac === 'undefined' || !ac) return void (wait_ = [...new Set([...wait_, ...keys])]); for (const k of keys) for (const n of takes(FILE[k] || k)) get(n); }
let wait_ = [];                                  // 音がまだ始まっていない(画面に触っていない)間に頼まれた分
/* 話している間の、まわりの音 [何Hzより上を削るか, 大きさ, 替わる速さ]。先生の言葉は頭の中に聞こえるので、エンジンも砲声も風も曲も、まとめてこもらせる。「뒤를 봐라」の間はほとんど止める。無線の間は下げるだけ */
const HOOD = { head: [560, .13, .03], still: [300, .05, .025], radio: [20000, .40, .05], '': [20000, 1, .13] }, kind = J => J.key === 'say_six' ? 'still' : J.n.startsWith('teacher') ? 'head' : 'radio';
function hood(k) { if (typeof ac === 'undefined' || !ac || !bus.veil) return; const t = ac.currentTime, [f, g, s] = HOOD[k]; for (const [p, v] of [[bus.veil.frequency, f], [bus.hood.gain, g]]) { p.cancelScheduledValues(t); if (p === bus.veil.frequency && f < 9000) p.setValueAtTime(Math.min(p.value, 5000), t); p.setTargetAtTime(v, t, s); } }
/* 話し終わり。cut なら、割り込まれて途中で止める */
function end(cut) { const J = now; if (!J) return; now = null; hood(''); rest = LEAF.clock + (cut ? .05 : .28); if (src) { const { s, g } = src; src = null; if (cut) { try { g.gain.setTargetAtTime(0, ac.currentTime, .015); s.stop(ac.currentTime + .08); } catch {} } } if (typeof TALK !== 'undefined') { TALK.now = null; if (ac) TALK.end = Math.min(TALK.end || 0, ac.currentTime + .1); } J.off?.(!!cut); }
function begin(J) {
  now = J; const L = takes(J.n), n = L.length > 1 ? L.filter(k => k !== last[J.n])[Math.random() * (L.length - 1) | 0] : L[0], b = n && can() && bufs[n]?.b; let T = guess($t(J.key));
  if (b) { last[J.n] = n; const s = ac.createBufferSource(), g = gain((J.n.startsWith('teacher') ? 1.42 : 1.18) * (bufs[n].up || 1), bus.talk); s.buffer = b; s.connect(g); s.start(); s.onended = () => g.disconnect(); src = { s, g }; T = b.duration; hood(kind(J)); if (typeof TALK !== 'undefined') { TALK.now = J; TALK.end = ac.currentTime + T + .05; } } else if (n && can()) get(n);      // まだ届いていなければ、字幕だけ
  J.till = LEAF.clock + T; J.on?.(T, !!b);
}
function run() {
  const t = LEAF.clock; if (wait_.length && typeof ac !== 'undefined' && ac) { const L = wait_; wait_ = []; load(...L); } if (now && t >= now.till) end(); line = line.filter(j => j.dead > t); const J = line.filter(j => j.at <= t).sort((a, b) => b.rank - a.rank || a.at - b.at)[0];
  if (J && (!now ? t >= rest || J.rank > 2 : J.rank > now.rank && J.rank > 2)) { if (now) end(true); line.splice(line.indexOf(J), 1); begin(J); } if (now || line.length || wait_.length) tick = LEAF.later(16, run, true); else tick = null;
}
/* 話した長さ(見込みの秒)を返す */
function say(key, { rank = 1, wait = 0, ttl = rank > 2 ? 1.2 : 5, on, off } = {}) { const n = FILE[key] || '', t = LEAF.clock + wait; line.push({ key, n, rank, at: t, dead: t + ttl, on, off }); for (const k of takes(n)) if (typeof ac !== 'undefined' && ac) get(k); if (!tick) run(); return bufs[takes(n)[0]]?.b?.duration || guess($t(key)); }
function whistle() { if (!HAVE.includes('whistle') || !can() || !(prefs.vm > 0)) return; get('whistle').then(b => { if (!b) return; const s = ac.createBufferSource(), g = gain(.6 * volOf('vm'), bus.all); s.buffer = b; s.connect(g); s.start(); s.onended = () => g.disconnect(); }); }
const stop = () => { line = []; end(true); };
return { say, load, whistle, stop, guess, takes, FILE, HAVE, get now() { return now; }, get line() { return line; } };
})();
