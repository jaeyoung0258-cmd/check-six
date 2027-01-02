'use strict';
/* ==================================================================
   1950年代の編の、言葉の出し方。무전と브리핑の字幕、声、今やること(목표)、임무 변경、임무 완료
     COMM.say(번호, 옵션)   順番を待って1つずつ。字幕は下の真ん中。声(war/vox)があれば一緒に鳴らし、字幕はその長さだけ出す
        cut 今の言葉を切ってすぐ話す   keep 何秒まで待てるか(古い知らせは捨てる)   room 部屋の中の声(押釦の音を付けない)   then 話し終わりに呼ぶ
        VOXTAB の6番目は [字幕を出す秒, 消す秒]。無線が言葉より先に開いたり、言い終わっても開いたままの行に付く
        急ぐ無線(VOXTAB の5番目が 1)どうしは、間を空けずに続ける。別の人の言葉なら、前の人が言い終わる前にかぶせる。lap かぶせる秒
        받아치는 말이 정해져 있으면(LINES.REPLY) 뒤에 바로 이어서 나온다. alone 이면 그 말만
     COMM.play([[秒, 번호], …])   박자를 미리 짜 둔 대화。時刻どおりに、前の人が言い終わる前でも次の人が話す
     COMM.goal(文, {n, of, left, bar})   上の真ん中に、今やること。替わった時は、いったん大きく出してから上へ収まる
     COMM.done(文)          任務の終わり
   字幕の時計は実際の時間で進む(絵を遅くしている間も、声は遅くならない)
   ================================================================== */
const COMM = (() => {
const S = { q: [], cur: null, rest: 0, goal: null, ban: null, node: null, buf: {}, pack: {}, on: true, a: 0, y: 0 };
const TAB = typeof VOXTAB === 'object' ? VOXTAB : {};
const guess = s => clamp(.85 + s.replace(/\s/g, '').length * .108 + (s.match(/[.?!]/g) || []).length * .15, 1.5, 9), lenOf = id => TAB[id] ? TAB[id][2] : guess(LINES.get(id)?.s || '');
const can = () => ac && ac.state === 'running' && prefs.loud && prefs.talk !== false && !(prefs.vt === 0);

/* ---------- 声。任務ごとに1つのファイルを、要る時に取り寄せて開く ---------- */
/* 受け取り中なら、同じ約束を返す。待ちたい所では await できる */
async function load(k) { if (!k || !Object.values(TAB).some(q => q[0] === k)) return; return S.pack[k] ||= (async () => { try { const raw = await (await pull(`war/vox/${k}.mp3`)).arrayBuffer(), O = window.OfflineAudioContext || window.webkitOfflineAudioContext, oc = new O(1, 1, 32000); S.buf[k] = await new Promise((ok, no) => { const p = oc.decodeAudioData(raw, ok, no); p?.catch?.(no); }); } catch (e) { delete S.pack[k]; console.warn('vox', k, e.message || e); } })(); }
/* 通り過ぎた任務の声は捨てる。1つ開くと 13MB ほどで、最後まで続けて遊ぶと電話には重い。鳴っている最中の物は、鳴り終わるまで残る */
function trim(keep) { for (const k in S.buf) if (!keep.includes(k)) { delete S.buf[k]; delete S.pack[k]; } }
function voice(id, room, n) { const q = TAB[id], b = q && S.buf[q[0]]; if (!b || !can()) return null; const [at, T] = n ? q[3][n - 1] : [q[1], q[2]]; const s = ac.createBufferSource(), v = gain(room ? 1.25 : 1.2, bus.talk); s.buffer = b; s.connect(v); s.start(ac.currentTime + .02, at, T + .12); s.onended = () => v.disconnect(); return { s, v }; }
function hushVoice(t = .04) { const n = S.node; S.node = null; if (n) try { n.v.gain.setTargetAtTime(0, ac.currentTime, t); n.s.stop(ac.currentTime + t * 6); } catch {} }
/* 押釦の音と、話している間の薄い雑音 */
function key(on) { if (!ac || !prefs.loud) return; WAR.click(1, 0, on ? .8 : .5); }

/* ---------- 順番 ---------- */
/* 何度も出る言葉は、録った声をかわるがわる使う。言い方が違えば、字幕も lines.js の <번호>_b, <번호>_c に替える */
const turn = {}, pickOf = id => { const n = TAB[id]?.[3]?.length; return n ? (turn[id] = ((turn[id] ?? -1) + 1) % (n + 1)) : 0; };
function say(id, o = {}) { const L = typeof id === 'string' ? LINES.get(id) : id; if (!L) return 0; if (o.cut) { S.q.length = 0; const up = !!TAB[L.id]?.[4]; if (!(S.cur?.hot && !up && S.cur.T - S.cur.t < 2.6)) if (!(S.cur && !S.cur.hot && !up && S.cur.T - S.cur.t < 1.2)) end(S.cur && S.cur.T - S.cur.t < .45); if (up) S.rest = Math.min(S.rest, .05); }      /* 외치는 말은、차분한 말로는 자르지 않는다。다 말해 가는 말도 마저 하게 둔다 */ const n = L.id ? pickOf(L.id) : 0, T = n ? TAB[L.id][3][n - 1][1] : L.id ? lenOf(L.id) : guess(L.s), hot = !!TAB[L.id]?.[4], gap = o.gap ?? (hot ? .06 : .22); S.q.push({ ...L, s: n && LINES.get(`${L.id}_${'bc'[n - 1]}`)?.s || L.s, T, n, left: o.keep ?? 6, gap, hot, lap: o.lap, room: !!o.room, then: o.then, re: o.re }); const r = L.id && !o.alone && LINES.REPLY?.[L.id]; return T + gap + (r ? say(r, { keep: 3, lap: .16, re: L.id }) : 0); }
/* 言い終わってから字幕が消えるまで。急ぐ無線は、すぐ次の言葉に譲る */
const tail = c => c.room ? .30 : c.hot ? .05 : .14;
/* 미리 박자를 짜 둔, 주고받는 말。L は [[秒, 番号], …]。前の言葉が残っていても、その時刻に次の人が話し出す(前の声は最後まで鳴らす) */
function play(L, o = {}) { clear(); S.book = { t: 0, L: L.slice(), then: o.then }; const e = L[L.length - 1]; return e[0] + lenOf(e[1]); }
/* 말을 늘어놓는다. L 은 [[앞말이 끝나고 몇 초 뒤, 번호], …](음수면 앞말에 겹친다), 돌려주는 것은 play 에 줄 [[시각, 번호], …]. 시각은 음성의 길이에서 나오므로, 목소리를 바꾸어도 박자가 남는다 */
const lay = (L, t = 0) => L.map(([g, id]) => { const at = t + g; t = at + lenOf(id); return [+at.toFixed(3), id]; }), endOf = L => L[L.length - 1][0] + lenOf(L[L.length - 1][1]);
const all = (L, o) => L.reduce((t, id) => t + say(id, { keep: 60, ...o }), 0);
/* 英語と日本語の字幕は、声が終わっても、次の言葉が来なければ読み終わるまで残す(最長1.4秒)。韓国語の字幕は声と同じ長さだけ */
const more = c => LANG === 'ko' || !c || c === S.cur && S.q.length ? 0 : clamp(c.s.length / (LANG === 'ja' ? 7 : 16) - c.T, 0, 1.4);
/* ring  声は最後まで鳴らしたまま、次の言葉に移る */
function end(ring) { const c = S.cur; if (!c) return; S.last = ring || !more(c) ? null : c; S.cur = null; S.rest = ring ? 0 : c.gap; if (ring) S.node = null; else { hushVoice(); if (!c.room) key(0); } c.then?.(); }
function begin(c) { S.cur = c; S.last = null; c.t = 0; c.a = 0; if (!c.room) { key(1); if (ac) bus.duck = Math.max(bus.duck || 0, .8); } S.node = c.id ? voice(c.id, c.room, c.n) : null; }
function step(dt) {
  if (S.held) return; if (S.book) { const b = S.book; b.t += dt; while (b.L.length && b.L[0][0] <= b.t) { const id = b.L.shift()[1], L = LINES.get(id); if (!L) continue; if (S.cur) end(1); begin({ ...L, id, T: lenOf(id), n: 0, gap: .05, hot: !!TAB[id]?.[4], left: 9 }); } if (!b.L.length && !S.cur) { S.book = null; b.then?.(); } }
  const c = S.cur; for (const q of S.q) if (!q.re || q.re !== c?.id && !S.q.some(z => z.id === q.re)) q.left -= dt; while (S.q.length && S.q[0].left < 0) { const z = S.q.shift(); S.q = S.q.filter(q => !q.re || q.re !== z.id); }      // 前の人が話している間も、待ち時間は減る。遅れた「뒤에!」は言わない。받아치는 말은 앞말이 끝날 때까지 기다리고, 앞말이 버려지면 함께 버린다
  if (c) { c.t += dt; if (ac && !c.room) bus.duck = Math.max(bus.duck || 0, .7); const n = S.q[0], lap = n && c.hot && n.hot && n.who !== c.who ? n.lap ?? .14 : 0; if (c.t > c.T + (lap ? -lap : tail(c))) end(lap); } else { S.rest -= dt; if (S.q.length && S.rest <= 0) begin(S.q.shift()); }
  if (S.last && !c) { S.last.t += dt; if (S.last.t > S.last.T + tail(S.last) + more(S.last)) S.last = null; }
  if (S.ban) { S.ban.t += dt; if (S.ban.t > S.ban.T) S.ban = null; } if (S.goal) S.goal.t += dt;
}
const clear = () => { S.q.length = 0; S.book = null; if (S.cur) { S.cur.then = null; S.cur.room = true; end(); } S.last = null; S.rest = 0; }, reset = () => { clear(); S.goal = S.ban = null; };
/* 말하는 동안, 음악과 바깥 소리를 낮춘다. 말이 끝나면 천천히 되돌린다。毎コマ(fifty.js の frame から) */
function duck(dt) {
  const c = S.cur, on = c && S.node && !S.held && c.t < c.T + .05 ? 1 : 0; S.duck = (S.duck || 0) + (on - (S.duck || 0)) * (1 - Math.exp(-dt * (on ? 16 : 4))); if (S.duck < .004) S.duck = 0;
  if (ac && bus.hood && S.hood_ !== S.duck) { S.hood_ = S.duck; bus.hood.gain.setTargetAtTime(1 - .58 * S.duck, ac.currentTime, .03); }
}
/* 지금 하는 말과 차례를 기다리는 말이 다 끝나기까지 몇 초 */
const rest = () => (S.cur ? Math.max(0, S.cur.T - S.cur.t) : 0) + S.q.reduce((a, q) => a + q.T + q.gap, 0);
const busy = () => !!S.cur || !!S.book || S.q.length > 0, hold = on => { S.held = on; if (on) hushVoice(); };

/* ---------- 今やること ---------- */
function goal(s, o = {}) { if (!s) { S.goal = null; return; } s = $k(s); if (S.goal && S.goal.s === s) { Object.assign(S.goal, o); return; } const first = !S.goal; S.goal = { s, t: 0, ...o }; S.ban = { h: $k(o.head || (first ? '목표' : '임무 변경')), s, t: 0, T: 3.6 }; if (!first && ac) { snd('tink2', { v: .55, rate: .72 }); snd('tink2', { v: .4, rate: .96, wait: .13 }); } }
/* 해야 할 일은 그대로 두고, 바뀐 형편만 알린다 */
const note = (h, s, T = 3.6) => { S.ban = { h: $k(h), s: $k(s), t: 0, T, hint: 1 }; };
/* s わけ  tip 次にやること。一行 */
const fail = (s, tip, T = 3.9) => { S.goal = null; S.ban = { big: 1, bad: 1, s: $k('임무 실패'), more: $k(s), tip: $k(tip), t: 0, T }; };
const done = (s = '임무 완료', T = 4.2) => { S.goal = null; S.ban = { big: 1, s: $k(s), t: 0, T }; };

/* ---------- 字 ---------- */
const shade = (s, x, y) => { g.shadowColor = 'rgba(3,9,20,.92)'; g.shadowBlur = 7; g.fillText(s, x, y); g.shadowBlur = 2.5; g.fillText(s, x, y); g.shadowBlur = 0; };
/* 句点か空白で、2行に分ける。空白のない日本語は、句読点の後か、ひらがなからほかの字に替わる所 */
function fold(s, room) {
  if (g.measureText(s).width <= room) return [s]; const mid = s.length / 2, ja = LANG === 'ja'; let at = -1, top = 1e9;
  for (let i = 1; i < s.length - 1; i++) { const a = s[i - 1], b = s[i], dot = /[.?!,。、！？]/.test(a); if (ja ? !dot && !(/[ぁ-ん]/.test(a) && !/[ぁ-んー。、！？（）]/.test(b)) : b !== ' ') continue; const v = Math.abs(i - mid) - (dot ? 5 : 0); if (v < top) { top = v; at = i; } }
  return at < 0 ? [s] : [s.slice(0, at), s.slice(at).trimStart()];
}
/* 字幕。y は下の行の高さ。名前は、無線なら色を付けて前に置く */
function subtitle(y, o = {}) {
  const c = S.cur || S.last, [from, till] = TAB[c?.id]?.[5] || [0, 0], a = c ? clamp((c.t - from) / .12, 0, 1) * clamp(((till || c.T + tail(c)) + more(c) - c.t) / Math.min(.14, tail(c)), 0, 1) : 0; if (!c || a <= 0) return 0; const [nm, col] = LINES.WHO[c.who] || ['', '#fff'], low = H < 480, z = o.z || (low ? 17 : 21), room = Math.min(W * (o.wide || .60), z * 34); g.save(); g.globalAlpha = a; g.textBaseline = 'alphabetic'; g.font = `600 ${z}px ${KR}`; const L = fold(c.s, room), lh = z * 1.42, w = Math.max(...L.map(s => g.measureText(s).width)); let sz = z; if (w > W * .74) { sz = z * W * .74 / w; g.font = `600 ${sz}px ${KR}`; }
  const nz = Math.round(z * .80); let nw = 0; if (nm) { g.font = `700 ${nz}px ${KR}`; nw = g.measureText(nm).width + nz * .8; } g.font = `600 ${sz}px ${KR}`; const w0 = g.measureText(L[0]).width, x0 = W / 2 - (L.length > 1 ? 0 : nw / 2), y0 = y - (L.length - 1) * lh;
  if (!o.bare) { const ww = Math.max(w0 + nw * 2, w) / 2 + 60, q = g.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, 'rgba(4,12,26,.40)'); q.addColorStop(.55, 'rgba(4,12,26,.26)'); q.addColorStop(1, 'rgba(4,12,26,0)'); g.save(); g.translate(W / 2, (y + y0) / 2 - z * .35); g.scale(ww, lh * (L.length * .5 + .75)); g.fillStyle = q; g.beginPath(); g.arc(0, 0, 1, 0, 7); g.fill(); g.restore(); }
  g.textAlign = 'center'; g.fillStyle = '#fff'; L.forEach((s, i) => shade(s, i || L.length > 1 ? W / 2 : x0 + nw / 2 + (L.length > 1 ? 0 : nw / 2), y0 + i * lh)); if (nm) { g.font = `700 ${nz}px ${KR}`; g.fillStyle = col; g.textAlign = 'right'; shade(nm, (L.length > 1 ? W / 2 - w0 / 2 : x0 + nw - w0 / 2) - nz * .8 + (L.length > 1 ? 0 : 0), y0 - 1); }
  g.restore(); return lh * L.length;
}
/* その行の字幕が、画面の下でどこまで広がるか。[左の端, 高さ]。同じ高さに字を置く前に見る */
function reach(id, o = {}) {
  const c = LINES.get(id); if (!c) return [W, 0]; const low = H < 480, z = o.z || (low ? 17 : 21), nm = (LINES.WHO[c.who] || [''])[0], nz = Math.round(z * .80); g.save(); g.font = `600 ${z}px ${KR}`; const L = fold(c.s, Math.min(W * (o.wide || .60), z * 34)), w = Math.min(W * .74, Math.max(...L.map(s => g.measureText(s).width))); g.font = `700 ${nz}px ${KR}`; const nw = nm ? g.measureText(nm).width + nz * .8 : 0; g.restore(); return [W / 2 - w / 2 - nw, L.length * z * 1.42];
}
/* 上の真ん中。替わった時は大きく */
function top(dt, k = 1) {
  const G = S.goal, B = S.ban, low = H < 480, from = S.from || 0; S.box = null; S.from = 0;      /* from: 左上に何か並んでいる時、目標の文字が始まれる所。毎コマ、置く側が書く */
  if (B) { const a = clamp(B.t / .22, 0, 1) * clamp((B.T - B.t) / .4, 0, 1) * k; if (a > 0) { g.save(); g.globalAlpha = a; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; if (B.big) { const z = low ? 40 : 54, y = H * (B.bad ? .205 : .40); g.font = `800 ${z}px ${KR}`; g.fillStyle = '#fff'; shade(B.s, W / 2, y); const w1 = g.measureText(B.s).width, w = w1 * smooth(clamp((B.t - .1) / .5, 0, 1)); g.fillStyle = B.bad ? '#ff8a80' : 'rgba(255,255,255,.85)'; g.fillRect(W / 2 - w / 2, y + z * .36, w, 2); S.box = [W / 2 - w1 / 2, y - z, W / 2 + w1 / 2, y + z * .5]; if (B.more) { g.font = `600 ${low ? 17 : 21}px ${KR}`; g.fillStyle = '#fff'; g.globalAlpha = a * smooth(clamp((B.t - .35) / .4, 0, 1)); shade(B.more, W / 2, y + z * .36 + (low ? 30 : 38)); } if (B.tip) { g.font = `600 ${low ? 15.5 : 19}px ${KR}`; g.fillStyle = '#ffdf9a'; g.globalAlpha = a * smooth(clamp((B.t - 1.0) / .45, 0, 1)); shade(B.tip, W / 2, y + z * .36 + (low ? 59 : 74)); } } else { const z = low ? 22 : 28, y = H * .285; g.font = `700 ${low ? 13 : 15}px ${KR}`; g.fillStyle = GOLD; shade(B.h, W / 2, y - z * 1.15); g.font = `700 ${z}px ${KR}`; g.fillStyle = '#fff'; shade(B.s, W / 2, y); const w = g.measureText(B.s).width / 2; S.box = [W / 2 - w, y - z * 1.9, W / 2 + w, y + z * .3]; } g.restore(); } }
  if (!G) return 0; const a = clamp((G.t - 3.1) / .4, 0, 1) * k; if (a <= 0) return 0; const z = low ? 14 : 16, y = low ? 21 : 26; g.save(); g.globalAlpha = a; g.textBaseline = 'middle'; g.font = `600 ${z}px ${KR}`; const n = G.of ? `${G.n || 0}/${G.of}` : '', t = G.left !== undefined ? `${Math.max(0, G.left) / 60 | 0}:${String(Math.ceil(Math.max(0, G.left)) % 60).padStart(2, '0')}` : '', w = g.measureText(G.s).width, wn = n ? g.measureText(n).width + 10 : 0, wt = t ? g.measureText(t).width + 12 : 0, x = Math.max(W / 2 - (w + wn + wt) / 2, from); S.wide = w + wn + wt; g.textAlign = 'left'; g.fillStyle = '#fff'; shade(G.s, x, y); if (n) { g.fillStyle = GOLD; shade(n, x + w + 10, y); } if (t) { g.fillStyle = G.left < 20 ? '#ff8a90' : GOLD; shade(t, x + w + wn + 12, y); }
  if (G.bar !== undefined) { const bw = 150, by = y + z * .82, k_ = clamp(G.bar, 0, 1); g.fillStyle = 'rgba(4,14,32,.45)'; g.fillRect(W / 2 - bw / 2 - 1, by - 1, bw + 2, 5); g.fillStyle = k_ < .25 ? '#ff6a70' : '#fff'; g.fillRect(W / 2 - bw / 2, by, bw * k_, 3); } g.restore(); return y + z;
}
const has = k => Object.values(TAB).some(q => q[0] === k);
return { S, has, say, play, lay, endOf, all, rest, step, duck, subtitle, reach, top, goal, note, done, fail, clear, reset, busy, hold, load, trim, guess, lenOf, get cur() { return S.cur; } };
})();
