'use strict';
/* ==================================================================
   12초 전으로。戦いの様子を1秒ごとに写しておき、落とされたら少し前の写しへ戻す。画面には依存しない
   PAST.keep(w, dt)   毎ステップの後に呼ぶ。w.chap.hush の間(時を止めた場面の途中)は写さない
   PAST.back(秒)      その秒だけ前の試合を、新しい物として返す。写しは残るので、何度でも戻れる
   機体の数値表や関数、3D の物は写さず、同じ物を指す。弾と、見返すための記録(tape、log)は持ち越さない
   ================================================================== */
const PAST = (() => {
let ring = [], due = 0; const KEEP = 18, LEAVE = new Set(['play', 'tape', 'log', 'know', 'shots', 'fx', 'hitLog', 'events', 'cmd', 'eye']), FIXED = new Set();
const fix = v => { if (!v || typeof v !== 'object' || FIXED.has(v)) return; FIXED.add(v); for (const k in v) fix(v[k]); };
/* 数の並び(位置や向き)は、置き換えられるだけで書き換わらないので、軌跡の中身はそのまま指す */
function copy(v, M) {
  if (v === null || typeof v !== 'object' || FIXED.has(v)) return v; const had = M.get(v); if (had) return had;
  if (Array.isArray(v)) { const a = v.slice(); M.set(v, a); if (typeof v[0] === 'object' && !(v[0] && v[0].pos && v[0].f && !v[0].type)) for (let i = 0; i < a.length; i++) a[i] = copy(a[i], M); return a; }
  const P = Object.getPrototypeOf(v); if (P !== Object.prototype && P !== null) return v; const o = {}; M.set(v, o); for (const k in v) o[k] = LEAVE.has(k) ? v[k] : copy(v[k], M); return o;
}
function begin() { ring = []; due = 0; if (!FIXED.size) { fix(AIRCRAFT); fix(ROUNDS); } }
function keep(w, dt) { const C = w.chap; if ((due -= dt) > 0 || !C || C.dead || C.over || C.hush || !w.me.alive) return; due = 1; ring.push({ T: C.T, w: copy(w, new Map()) }); if (ring.length > KEEP) ring.shift(); }
function back(now, sec) {
  if (!ring.length) return null; let i = ring.length - 1; while (i > 0 && ring[i].T > now - sec) i--; ring.length = i + 1; const w = copy(ring[i].w, new Map()); Object.assign(w, { shots: [], fx: [], hitLog: [], events: [], log: [], tape: newTape() }); due = 1; return w;
}
return { begin, keep, back, get ring() { return ring; } };
})();
