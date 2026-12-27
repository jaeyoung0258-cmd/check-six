'use strict';
/* ==================================================================
   飛んだ跡を残す。이어하기(いつ消えても続きから)と、뒷면(見直す、そこからもう一度操縦する)の両方がこれを使う
   STORE.pack(w)      戦いの様子(past.js の写し)を1本の文字列にする。機体の数値表は中身を写さず、名前で指す。関数は捨て、開く時に長の側が付け直す(revive)
   STORE.unpack(s)    その逆。乱数は新しく始める
   STORE.frame(w)     毎コマ。0.1秒ごとに全機の姿を帯へ、4秒ごとに写しを、3秒ごとに「いま」を localStorage へ
   STORE.now()        途中で消えた飛行があれば { no, n, w }
   STORE.done(no)     飛び終わった。帯と写しを IndexedDB へ移し、「いま」を消す      STORE.get(no) → 帯(約束)
   帯 { no, n, hour, ts [秒…], P [{ slot, type, team, ward, D [姿…] }], ev [[秒, 種類, …]], snaps [{ T, s }], rub [消した時刻…] }
     姿 1つは 12個: 位置3、機首3、上3、速さ、G、印(1 生きている 2 撃っている 4 燃えている 8 見えている 16 落ちた)
   ================================================================== */
const STORE = (() => {
const KEY = 'dogfight-now', GAP = .1, W_ = 12, LEAVE = new Set(['play', 'tape', 'log', 'know', 'shots', 'fx', 'hitLog', 'events', 'cmd', 'eye', 'rnd', 'rain', 'lit', 'rainAt', 'sunDir', 'puffs', 'missiles', 'wreck']);
/* ---------- 文字列にする ---------- */
const path = new Map(); const index = (v, p) => { if (!v || typeof v !== 'object' || path.has(v)) return; path.set(v, p); for (const k in v) index(v[k], p + '/' + k); };
const tables = () => ({ A: AIRCRAFT, R: ROUNDS, O: ORDS }); function ready() { if (path.size) return; const T = tables(); for (const k in T) index(T[k], k); }
/* 表のうち、機体を作って初めてできる部分(照準の値)がある。先に1機作っておく */
const look = p => { const q = p.split('/'), a = AIRCRAFT[q[1]]; if (q[0] === 'A' && a && !a.sight) makePlane(q[1], [0, 9000, 0], [1, 0, 0], 100); return q.reduce((o, k, i) => i ? o?.[k] : tables()[k], null); };
function pack(w) {
  ready(); const ids = new Map(), out = [], num = v => Number.isFinite(v) ? Math.round(v * 1e5) / 1e5 : { i: v > 0 ? 1 : v < 0 ? -1 : 0 };
  const enc = (v, k) => {
    if (v === null) return null; const t = typeof v; if (t === 'number') return num(v); if (t === 'string' || t === 'boolean') return v; if (t !== 'object') return undefined; const p = path.get(v); if (p) return { t: p }; if (Array.isArray(v)) { const a = k === 'trace' && v.length > 8 ? v.slice(-8) : v; return a.map(x => enc(x) ?? null); }
    const q = Object.getPrototypeOf(v); if (q !== Object.prototype && q !== null) return undefined; let id = ids.get(v); if (id === undefined) { id = out.length; ids.set(v, id); const o = {}; out.push(o); if (typeof v.K === 'function' && 'side' in v && !v.L) v.L = v.K(v.side); for (const j in v) { if (LEAVE.has(j)) continue; const e = enc(v[j], j); if (e !== undefined) o[j] = e; } } return { r: id };
  }; enc(w); return JSON.stringify(out);
}
function unpack(s) {
  const L = JSON.parse(s), O = L.map(() => ({})), dec = v => v === null || typeof v !== 'object' ? v : Array.isArray(v) ? v.map(dec) : 'r' in v ? O[v.r] : 't' in v ? look(v.t) : v.i === 1 ? Infinity : v.i === -1 ? -Infinity : NaN; L.forEach((q, i) => { for (const k in q) O[i][k] = dec(q[k]); }); const w = O[0];
  let e = (Math.random() * 1e9 | 0) || 1; Object.assign(w, { shots: [], fx: [], hitLog: [], events: [], log: [], puffs: [], missiles: [], know: {}, tape: newTape(), rnd: () => { e = (e + 0x6D2B79F5) | 0; let t = Math.imul(e ^ e >>> 15, 1 | e); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; } }); return w;
}
/* ---------- いまの飛行 ---------- */
let R = null, due = 0, late = 0;
const wx = () => ({ sh: WX.showers.map(s => [Math.round(s.x), Math.round(s.z), s.R, s.k]) });
/* 飛び始め。turn: 同じ장の何度目か */
function begin(w, no, n, from) { if (from) { R = from; due = R.ts.length ? R.ts[R.ts.length - 1] + GAP : 0; late = 0; return; } R = { v: 1, no, n, hour: prefs.hour, wx: wx(), ts: [], P: [], ev: [], snaps: [], rub: [], slip: LOGBOOK.book.slip?.no === no ? LOGBOOK.book.slip.id : '' }; due = 0; late = 0; }
const row = (o, D) => { const v = o.sunk && !o.wreck_ ? 0 : 8; D.push(o.pos[0], o.pos[1], o.pos[2], o.nose[0], o.nose[1], o.nose[2], o.u[0], o.u[1], o.u[2], o.V, o.n, (o.alive ? 1 : 0) | (o.firing ? 2 : 0) | (o.fire ? 4 : 0) | v | (o.crashed ? 16 : 0)); };
function frame(w) {
  const C = w.chap; if (!R || !C || R.no !== C.no || C.over) return; const T = C.T; if (T >= due) { due = Math.max(due + GAP, T); for (const o of w.all) { let q = R.P.find(p => p.slot === o.slot); if (!q) { q = { slot: o.slot, type: o.type, team: o.team || 0, ward: !!o.ward, D: [] }; for (let i = 0; i < R.ts.length; i++) row(o, q.D); R.P.push(q); } row(o, q.D); } R.ts.push(T); }
  if (T - late > 3) { late = T; keep(); }
}
/* いまを書き留める。past.js のいちばん新しい写し(1秒より古くない)を使うので、場面の途中でも崩れない */
function keep() { const L = PAST.ring, q = L[L.length - 1]; if (!q || !R || !SCENE.S.on) return; try { const s = pack(q.w); if (!R.snaps.length || q.T - R.snaps[R.snaps.length - 1].T >= 3.9) R.snaps.push({ T: q.T, s }); localStorage.setItem(KEY, JSON.stringify({ v: 1, no: R.no, n: R.n, T: q.T, hour: R.hour, wx: wx(), slip: R.slip, s })); } catch (e) { console.warn('이어하기', e); } }
for (const k of ['visibilitychange', 'pagehide']) addEventListener(k, () => { if ((k === 'pagehide' || document.hidden) && SCENE.S.on && !SCENE.S.dead) keep(); });
const mark = (...a) => { if (R && fight?.chap) R.ev.push([+fight.chap.T.toFixed(2), ...a]); };
/* 消しゴムで T まで戻った。そこから先の帯を捨てる */
function rewind(T) { if (!R) return; let i = R.ts.length; while (i && R.ts[i - 1] > T) i--; R.ts.length = i; for (const p of R.P) p.D.length = i * W_; R.ev = R.ev.filter(e => e[0] <= T); R.snaps = R.snaps.filter(q => q.T <= T); R.rub.push(+T.toFixed(1)); due = T; late = T; }
const clear = () => { try { localStorage.removeItem(KEY); } catch {} };
function now() { try { const q = JSON.parse(localStorage.getItem(KEY) || 'null'); return q && q.v === 1 && q.s && DIARY.M[q.no] ? q : null; } catch { return null; } }
/* ---------- しまう ---------- */
let base = null; const mem = {};
const db = () => base || (base = new Promise((ok, no) => { const q = indexedDB.open('check-six', 1); q.onupgradeneeded = () => q.result.createObjectStore('back'); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); }).catch(e => { console.warn('뒷면', e); return null; }));
const ask = async (how, f) => { const d = await db(); if (!d) return null; return new Promise(ok => { try { const t = d.transaction('back', how), q = f(t.objectStore('back')); t.oncomplete = () => ok(q?.result ?? null); t.onerror = t.onabort = () => ok(null); } catch { ok(null); } }); };
function done(no, as = no) { clear(); const q = R; R = null; if (!q || q.no !== no || q.ts.length < 10) return null; q.ts = Float32Array.from(q.ts); for (const p of q.P) p.D = Float32Array.from(p.D); mem[as] = q; ask('readwrite', s => s.put(q, as)); return q; }
const get = async no => mem[no] || (mem[no] = await ask('readonly', s => s.get(no)) || undefined) || null, has = no => !!mem[no];
/* 頁ごとの、消してもよい古い帯 */
const drop = no => { delete mem[no]; ask('readwrite', s => s.delete(no)); };
const wipe = () => { clear(); for (const k in mem) delete mem[k]; return ask('readwrite', s => s.clear()); };
return { pack, unpack, begin, frame, keep, mark, rewind, now, clear, done, get, has, drop, wipe, wx, W: W_, GAP, get R() { return R; } };
})();
