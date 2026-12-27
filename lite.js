'use strict';
/* ==================================================================
   連続出撃と오늘의 출격 だけの版(LITE、ポータル版)で、読まないファイルの代わりに置く空の返事
   任務、地上攻撃、ふたりの対戦、訓練、リビュー、動画、共有、ホーム画面の案内のファイルは読まない(index.html の FULL_ONLY)
   共通のコードがそれらへ「いま要るか」と聞きに来る所にだけ、「要らない」と答える物を並べる。ここに無い名前は、LITE では通らない道の中にしか出てこない
   ================================================================== */
const NO = () => false, NOOP = () => {};
/* 地上と海の標的 ground.js, groundfx.js, station.js, shadow.js */
const onSurf = NO, ORDS = {}, RACKS = {}, GROUND = { S: {}, on: NO, aiming: NO, event: NO, hud: NO, advise: () => null, begin: NOOP, clear: NOOP, unview: NOOP, fell: NOOP }, shadowOn = NO, glanceSide = NO, BESIDE = { k: 0 };
/* 任務 missions.js, sortie.js, briefs.js, duty.js */
const SORTIES = {}, BRIEF = {}, OPS = { id: '', log: {} }, OPS_LIST = [], doneOps = () => 0;
/* ふたり versus.js, duo.js, meet.js。w.net は無いので、DUEL と DUO は呼ばれない */
const faceoff = NO;
/* 訓練、見本、リビュー、動画、共有 */
const TR = { foe0: null }, leaveReview = NOOP, leaveBoard = NOOP, giveBack = NOOP, CLIP = { S: { on: false }, reset: NOOP, keep: NOOP, offer: NOOP, after: NOOP, frame: NOOP }, SNAP = { reset: NOOP, want: NOOP, ready: NOOP, after: NOOP };
/* ホーム画面の案内と全体の画面 home.js, full.js */
const KEEPER = { can: NO, tips: NOOP, add: NOOP, move: NOOP }, FULL = { can: false, ios: false, set: NOOP };
