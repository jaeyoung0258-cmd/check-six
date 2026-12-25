'use strict';
/* ==================================================================
   記録の持ち運びと、使われ方の数え方。どちらもゲームの中身には依存しない。いちばん先に読む
   CARRY.ready  開いた番地に記録が載っていれば(#save=)、ほかの部分が読む前に取り込む。index.html が待つ
               この端末にもう記録がある時は取り込まず、CARRY.offer に置く。home.js が尋ねてから合わせる
   STAT(名前)  その場面まで来た人がいたことを1回だけ数える。window.COUNT(GoatCounter の名前)が空なら何も送らない
   ================================================================== */
const CARRY = (() => {
const LIST = ['run', 'medals', 'paint', 'ops', 'drill', 'meet', 'daily', 'run-spot'], at_ = n => `dogfight-${n}`, read = n => { try { return JSON.parse(localStorage.getItem(at_(n)) || 'null'); } catch { return null; } };
const code = u => btoa(String.fromCharCode(...u)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), bytes = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)), run = async (u, S) => new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new S('deflate-raw'))).arrayBuffer());
/* 記録全部を1行に。先頭の字は A 詰めた物、B そのままの物 */
async function pack() { const d = {}; for (const n of LIST) { const v = read(n); if (v && typeof v === 'object') d[n] = v; } const u = new TextEncoder().encode(JSON.stringify(d)); try { return 'A' + code(await run(u, CompressionStream)); } catch { return 'B' + code(u); } }
async function unpack(s) { const m = /(?:#save=|^)([AB])([\w-]{8,60000})\s*$/.exec(String(s).trim()); if (!m) return null; try { const u = bytes(m[2]), d = JSON.parse(new TextDecoder().decode(m[1] === 'A' ? await run(u, DecompressionStream) : u)); return d && typeof d === 'object' && !Array.isArray(d) ? d : null; } catch { return null; } }
/* 2つの記録を合わせる。数は大きい方、もらった時刻は早い方、一覧は両方。名前のような字は、この端末の物を残す */
const none = v => v === null || v === undefined, join = (a, b) => none(b) ? a : none(a) ? b : Array.isArray(a) !== Array.isArray(b) || typeof a !== typeof b ? a : Array.isArray(a) ? a.concat(b).every(q => typeof q === 'boolean') ? Array.from({ length: Math.max(a.length, b.length) }, (_, i) => !!(a[i] || b[i])) : [...new Set([...a, ...b])] : typeof a === 'number' ? a > 1e12 && b > 1e12 ? Math.min(a, b) : Math.max(a, b) : typeof a === 'boolean' ? a || b : typeof a === 'object' ? Object.fromEntries([...new Set([...Object.keys(a), ...Object.keys(b)])].map(k => [k, join(a[k], b[k])])) : a;
function take(d) { for (const n of LIST) { const a = read(n), b = d[n]; if (!b || typeof b !== 'object' || Array.isArray(b)) continue; const v = n === 'run-spot' ? a || b : n === 'daily' && a && a.d !== b.d ? a.d > b.d ? a : b : join(a, b); try { localStorage.setItem(at_(n), JSON.stringify(v)); } catch {} } }
const has_ = () => !!(read('run')?.runs || read('run')?.kills || Object.keys(read('medals')?.got || {}).length), sum = d => ({ best: +d.run?.best || 0, medals: Object.keys(d.medals?.got || {}).length, kills: +d.run?.kills || 0 }), solo = navigator.standalone === true || matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches, S = { offer: null };
S.ready = (async () => { if (!location.hash.startsWith('#save=')) return; const d = await unpack(location.hash); try { history.replaceState(null, '', location.pathname + location.search); } catch {} if (!d) return; if (!has_()) take(d); else if (!solo) S.offer = d; })().catch(() => {});      // ホーム画面から開いた時は、番地に古い記録が残っている。2度目からは見ない
return Object.assign(S, { pack, unpack, take, sum, has: has_, solo });
})();
const STAT = (() => { const did = new Set(); return what => { if (!window.COUNT || did.has(what)) return; did.add(what); new Image().src = `https://${window.COUNT}.goatcounter.com/count?p=${encodeURIComponent(what)}&e=true&rnd=${Math.random().toString(36).slice(2, 8)}`; }; })();
STAT('open');
