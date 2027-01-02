'use strict';
/* ==================================================================
   2편의 목소리。말은 '말하는 이|말' 로 VOXTWO(voxtwo.js)에서 찾는다。無い言葉は、これまで通り字幕だけ
     「세 시 위, 올라가요.」のように、その場で組み立てる言葉は、まるごと録った物が無ければ、토막をつないで1つの音にする
     묶음  two 戦っている間の言葉  clk 方角  m101 … 任務ごとの話。長く置いておく two と clk は 16kHz、ほかは 24kHz で開く(1편は 32kHz)。電話の置き場を空けるため
   押釦の音は無線だけ。規정と허락は同じ機体の中で話すので、付けない
   ================================================================== */
const INTERCOM = (() => {
/* 2편 목소리를 공개판에서 낼지。낼 때까지는 자막만 나오고, 주소에 voice 를 붙이면(?1975&voice) 들린다。작업하는 컴퓨터에서는 늘 나오고, voice=0 이면 안 나온다 */
const OPEN = false, ask = location.search.match(/[?&]voice(=0)?(?=[&#]|$)/), ON = ask ? !ask[1] : OPEN || /^(127\.|localhost)/.test(location.hostname);
for (const k in VOXTAB) delete VOXTAB[k]; if (ON) Object.assign(VOXTAB, VOXTWO);      // 1편의 목소리는 2편에서 안 쓴다。남겨 두면 그 묶음(1.2MB)까지 받아 온다
const RADIO = 'YTNC', ALWAYS = ['two', 'clk'], { S } = COMM, memo = new Map(), made = [];

/* この言葉を出すのに要る録音。まるごと1つか、前から順につなぐ토막。無ければ null */
function cover(who, s) {
  const k = `${who}|${s}`; if (VOXTAB[k]) return [k]; if (memo.has(k)) return memo.get(k); let r = null;
  for (let i = s.lastIndexOf(' '); i > 0 && !r; i = s.lastIndexOf(' ', i - 1)) { const h = `${who}|${s.slice(0, i)}`, q = VOXTAB[h] && cover(who, s.slice(i + 1)); if (q) r = [h, ...q]; }
  memo.set(k, r); return r;
}
/* 토막をつないで、1つの音として置く。新しい方から 12 だけ残す */
function glue(L) {
  const id = '~' + L.join('~'); if (S.buf[id]) return id; const P = L.map(k => { const q = VOXTAB[k], b = S.buf[q[0]], all = [[q[1], q[2]], ...(q[3] || [])]; return b && [b, ...all[Math.random() * all.length | 0]]; }); if (!ac || P.some(p => !p)) return null;
  const R = Math.max(...P.map(p => p[0].sampleRate)), n = P.map(p => Math.round(p[2] * R)), out = ac.createBuffer(1, n.reduce((a, b) => a + b, 0), R), D = out.getChannelData(0); let at = 0;
  P.forEach(([b, t0], i) => { const X = b.getChannelData(0), k = b.sampleRate / R, x0 = t0 * b.sampleRate, e = Math.round(R * .006); for (let j = 0; j < n[i]; j++) { const x = x0 + j * k, a = x | 0, f = x - a; D[at + j] = ((X[a] || 0) * (1 - f) + (X[a + 1] || 0) * f) * Math.min(1, j / e, (n[i] - j) / e); } at += n[i]; });
  S.buf[id] = out; VOXTAB[id] = [id, 0, out.duration, 0, L.some(k => VOXTAB[k][4]) ? 1 : 0]; made.push(id); while (made.length > 12) { const k = made.shift(); if (S.cur?.id === k) { made.push(k); break; } delete S.buf[k]; delete VOXTAB[k]; } return id;
}
const dress = L => { const C = cover(L.who, L.s), id = C && (C.length > 1 ? glue(C) : C[0]); return id ? { ...L, id } : L; };
const len = (who, s) => cover(who, s)?.reduce((t, k) => t + VOXTAB[k][2], 0) ?? COMM.guess(s);

{ const say = COMM.say, trim = COMM.trim;
  COMM.say = (L, o = {}) => { if (!L || typeof L !== 'object' || L.id) return say(L, o); const r = say(dress(L), { ...o, room: o.room ?? !RADIO.includes(L.who) }), q = S.q.at(-1); if (q && q.s === L.s) q.T = Math.max(q.T, .85); return r; };      // 「둘!」のような短い声でも、字幕は読める間だけ残す
  COMM.load = k => !COMM.has(k) ? undefined : S.pack[k] ||= (async () => { try { const raw = await (await pull(`war/vox/${k}.mp3`)).arrayBuffer(), O = window.OfflineAudioContext || window.webkitOfflineAudioContext, open = r => { try { return new O(1, 1, r); } catch { return new O(1, 1, 32000); } }, oc = open(ALWAYS.includes(k) ? 16000 : 24000); S.buf[k] = await new Promise((ok, no) => { const p = oc.decodeAudioData(raw, ok, no); p?.catch?.(no); }); } catch (e) { delete S.pack[k]; console.warn('vox', k, e.message || e); } })();
  COMM.trim = keep => trim([...keep, ...ALWAYS]); }
return { ON, cover, len, packs: ALWAYS.filter(COMM.has) };
})();
