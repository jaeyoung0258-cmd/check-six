'use strict';
/* ==================================================================
   連続出撃と오늘의 출격 だけの版(LITE、ポータル版)で、読まないファイルの代わりに置く空の返事
   任務、地上攻撃、ふたりの対戦、訓練、リビュー、動画、共有、ホーム画面の案内のファイルは読まない(index.html の FULL_ONLY)
   共通のコードがそれらへ「いま要るか」と聞きに来る所にだけ、「要らない」と答える物を並べる。ここに無い名前は、LITE では通らない道の中にしか出てこない
   ================================================================== */
const NO = () => false, NOOP = () => {};
/* 数え上げ stat.js */
const STAT = NOOP;
/* 地上と海の標的 ground.js, groundfx.js, station.js, shadow.js */
const onSurf = NO, ORDS = {}, RACKS = {}, GROUND = { S: {}, on: NO, aiming: NO, event: NO, hud: NO, advise: () => null, begin: NOOP, clear: NOOP, unview: NOOP, fell: NOOP }, shadowOn = NO, glanceSide = NO, BESIDE = { k: 0 };
/* 任務 missions.js, sortie.js, briefs.js, duty.js */
const SORTIES = {}, BRIEF = {}, OPS = { id: '', log: {} }, OPS_LIST = [], doneOps = () => 0;
/* ふたり versus.js, duo.js, meet.js。w.net は無いので、DUEL と DUO は呼ばれない */
const faceoff = NO;
/* 訓練、見本、リビュー、動画、共有 */
const TR = { foe0: null }, leaveReview = NOOP, leaveBoard = NOOP, giveBack = NOOP, CLIP = { S: { on: false }, reset: NOOP, keep: NOOP, offer: NOOP, after: NOOP, frame: NOOP }, SNAP = { reset: NOOP, want: NOOP, ready: NOOP, after: NOOP };
/* ホーム画面の案内、全体の画面、新しい版の知らせ home.js, full.js, fresh.js */
const KEEPER = { can: NO, tips: NOOP, add: NOOP, move: NOOP }, FULL = { can: false, ios: false, set: NOOP }, FRESH = { look: NOOP };
/* 縮めた形のファイル(tools/portal.py の pack_plane)。目次の長さ(4バイト)、目次(JSON)、zlib で縮めた数の並び。並びは成分ごとに分け、1つ前との差にしてある。戻すと planes/<機種>.json と同じ中身になる */
async function readPack(file) {
  const B = new Uint8Array(await file.arrayBuffer()), n = B[0] | B[1] << 8 | B[2] << 16, rows = JSON.parse(new TextDecoder().decode(B.subarray(4, 4 + n))), S = inflate(B.subarray(4 + n), rows[0].size); let at = 0;
  const col = (T, m, dim) => { const w = T.BYTES_PER_ELEMENT, A = new T(m * dim); for (let k = 0; k < dim; k++) { let v = 0; for (let i = 0; i < m; i++) { let q = 0; for (let b = w - 1; b >= 0; b--) q = q << 8 | S[at + b * m + i]; A[i * dim + k] = v = v + (q >>> 1 ^ -(q & 1)) | 0; } at += w * m; } return A.buffer; };
  for (const r of rows.slice(1)) { const [v, i] = r.n; r.p = col(Int16Array, v, 3); r.n = col(Int8Array, v, 3); r.u = col(Uint16Array, v, 2); r.i = col(r.w ? Uint32Array : Uint16Array, i, 1); } return rows;
}
/* zlib(RFC 1950、1951)を戻す。DecompressionStream の無いブラウザもあるので、自前で持つ。size は戻した後の長さ */
function inflate(src, size) {
  const out = new Uint8Array(size), LB = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258], LX = i => i < 8 || i > 27 ? 0 : (i >> 2) - 1, DB = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577], DX = i => i < 4 ? 0 : (i >> 1) - 1;
  let p = 2, hold = 0, have = 0, o = 0, last = 0; const take = k => { while (have < k) { hold |= src[p++] << have; have += 8; } const v = hold & (1 << k) - 1; hold >>>= k; have -= k; return v; };
  const tree = L => { const count = new Uint16Array(16), off = new Uint16Array(16), sym = new Uint16Array(L.length); for (const l of L) if (l) count[l]++; for (let i = 1; i < 16; i++) off[i] = off[i - 1] + count[i - 1]; for (let i = 0; i < L.length; i++) if (L[i]) sym[off[L[i]]++] = i; return { count, sym }; };
  const read = T => { let c = 0, first = 0, at = 0; for (let l = 1; l < 16; l++) { c |= take(1); const k = T.count[l]; if (c - k < first) return T.sym[at + c - first]; at += k; first = first + k << 1; c <<= 1; } throw new Error('inflate'); };
  while (!last) {
    last = take(1); const kind = take(2); if (kind === 0) { hold = have = 0; const n = src[p] | src[p + 1] << 8; out.set(src.subarray(p + 4, p + 4 + n), o); p += 4 + n; o += n; continue; } let lit, dist;
    if (kind === 1) { const L = new Uint8Array(288).fill(8); L.fill(9, 144, 256); L.fill(7, 256, 280); lit = tree(L); dist = tree(new Uint8Array(30).fill(5)); }
    else { const nl = take(5) + 257, nd = take(5) + 1, nc = take(4) + 4, C = new Uint8Array(19), L = new Uint8Array(nl + nd); for (let i = 0; i < nc; i++) C[[16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15][i]] = take(3); const T = tree(C); for (let i = 0; i < nl + nd;) { const s = read(T); if (s < 16) L[i++] = s; else { const v = s === 16 ? L[i - 1] : 0, n = s === 16 ? 3 + take(2) : s === 17 ? 3 + take(3) : 11 + take(7); L.fill(v, i, i + n); i += n; } } lit = tree(L.subarray(0, nl)); dist = tree(L.subarray(nl)); }
    for (;;) { let s = read(lit); if (s < 256) { out[o++] = s; continue; } if (s === 256) break; s -= 257; let n = LB[s] + take(LX(s)); const d = read(dist); let from = o - DB[d] - take(DX(d)); while (n--) out[o++] = out[from++]; }
  }
  return out;
}
/* 音と字の出どころ credits.js。元の題には実物の機体の名前が入っているので、画面には作った人と許諾だけを出す。題と頁は、まとめた物に入れる CREDITS.txt に全部ある */
const THANKS = [
  [$t('credits_3'), [['Fight2FlyPhoto', 'CC BY 3.0', $t('lite_1')], [$t('credits_1'), 'CC0'], ['laribum, Julien_Matthey, StoneyJ, ikbenraar, Sandermotions, qubodup, hhoffren', 'CC0']]],
  [$t('lite_2'), [['qubodup, ajhartman42295, florianreichelt, dmitryleeo, breiti, trijohnstone, willungawillunga, kyles, 2create, DangerLaef', 'CC0'], [$t('credits_1'), 'CC0']]],
  [$t('credits_62'), [['Kokoro 82M, hexgrad', 'Apache 2.0'], ['Supertonic 3, Supertone', 'OpenRAIL-M']], $t('credits_63')],
  [$t('credits_68'), [['VSCO 2 Community Edition, Versilian Studios, Sam Gossner, Simon Dalzell', 'CC0']], $t('credits_69')],
  [$t('credits_71'), [['Saira Condensed, Omnibus-Type', 'OFL 1.1'], ['Wanted Sans, ' + $t('credits_2'), 'OFL 1.1'], ['B612, The B612 Project Authors', 'OFL 1.1']]],
  [$t('lite_3'), [['three.js authors', 'MIT']]]
];
function openSources() {
  if (!$('srList').firstChild) { $('srList').innerHTML = THANKS.map(([h, L, how]) => `<h3>${h}</h3>${how ? `<p>${how}</p>` : ''}<ul class="thanks">${L.map(([who, lic, note]) => `<li>${who}<span>${lic}${note ? `. ${note}` : ''}</span></li>`).join('')}</ul>`).join('') + `<p>${$t('lite_4')}</p>`; const shut = () => { $('sources').hidden = true; if (!touch) $('stSources')?.focus({ preventScroll: true }); }; $('srBack').onclick = shut; addEventListener('keydown', e => { if (e.code === 'Escape' && !$('sources').hidden) { shut(); e.stopImmediatePropagation(); } }, true); }
  $('sources').hidden = false; $('sources').lastElementChild.scrollTop = 0; if (!touch) $('srBack').focus({ preventScroll: true });
}
