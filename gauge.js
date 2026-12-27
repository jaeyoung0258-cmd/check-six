'use strict';
/* ==================================================================
   성능 재기。설정の화면で入れて遊ぶと、1枚ごとの間隔を書き留め、結果を文にする。文はそのまま写して送れる。公開版だけ(ポータル版では読まない)
   数えるのは、描いている間だけ。일시정지の間、画面が隠れている間は入れない
   frame(now, cpu)  game.js の tick から毎コマ。now 画面の時刻  cpu そのコマの計算と描く指図に掛かった時間
   間隔は 0.5ms 刻みの数え表に入れるので、長く遊んでも覚える量は増えない。描く時間(GPU)は、10秒に1度、1枚だけ余分に描いて測る。その1枚は数えない
   ================================================================== */
const PERF = (() => {
const BIN = 2, TOP = 600, S = { on: false, last: 0, skip: 0, R: null, shown: '', tick: 0, few: [] };
const blank = () => ({ at: Date.now(), t: 0, n: 0, all: new Uint32Array(TOP), cpu: new Uint32Array(TOP), slow: 0, stuck: [], place: {}, line: [], part: [0, 0], gpu: [], level: [level, level], scale: [1, 1], mem: null, cost: 0 });
const put = (H, v) => { H[Math.min(TOP - 1, Math.round(v * BIN))]++; }, of = (H, q) => { let n = 0; for (const v of H) n += v; let k = n * q; for (let i = 0; i < TOP; i++) if ((k -= H[i]) <= 0) return i / BIN; return 0; };
/* いまの場面の名前。싸움 は、時代と、飛んでいる機体の数で分ける */
function where() { const w = mode === 'fight' && fight; if (!w) return mode === 'menu' ? $t('gauge_1') : mode === 'end' ? $t('gauge_2') : $t('gauge_3'); if (w.run && RU.pick) return $t('gauge_4'); const n = w.all.filter(o => o.alive).length; return w.run ? $t('gauge_5', eraOf(w.run).year, n) : $t('gauge_6', n); }
const memory = () => performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : 0;
function frame(now, cpu) {
  if (!S.on) return; const dt = now - S.last; S.last = now; if (paused || document.hidden || mode === 'load' || dt <= 0 || dt > 3000) return; if (S.skip) { S.skip--; return; } const R = S.R ||= blank();
  R.n++; R.t += dt; put(R.all, dt); put(R.cpu, cpu); if (dt > 34) R.slow++; if (dt > 100) { R.stuck.push([Math.round(dt), Math.round(R.t / 1000), where()]); R.stuck.sort((a, b) => b[0] - a[0]); R.many = (R.many || 0) + 1; if (R.stuck.length > 5) R.stuck.pop(); }
  const k = where(), P = R.place[k] ||= [0, 0]; P[0]++; P[1] += dt; R.part[0]++; R.part[1] += dt; if (R.part[1] >= 10000) { R.line.push(Math.round(R.part[0] / R.part[1] * 1000)); R.part = [0, 0]; const m = memory(); if (m) R.mem = R.mem ? [R.mem[0], m, Math.max(R.mem[2], m)] : [m, m, m]; if (mode === 'fight' || mode === 'menu') { try { R.gpu.push(POWER.cost(1)); } catch {} S.skip = 2; } }
  R.level = [Math.min(R.level[0], level), Math.max(R.level[1], level)]; R.scale = [Math.min(R.scale[0], scale), scale]; S.few.push(dt); if (S.few.length > 30) S.few.shift(); if (now - S.tick > 500) { S.tick = now; S.shown = String(Math.round(1000 * S.few.length / S.few.reduce((a, b) => a + b, 0))); }
}
/* 싸움 の間、上の真ん中に、いまの数を小さく出す */
function draw() { if (S.on && S.shown && mode === 'fight' && !paused) text(`${S.shown} FPS`, W / 2, 13, 12, { b: 1, c: +S.shown < 30 ? GOLD : INK }); }
const has = () => (S.R?.n || 0) > 20, time = s => $t('gauge_7', Math.floor(s / 60), Math.round(s % 60)), fps = ms => ms ? Math.min(240, Math.round(1000 / ms)) : 0;
let model = ''; navigator.userAgentData?.getHighEntropyValues?.(['model', 'platformVersion']).then(d => { model = [d.model, d.platform, String(d.platformVersion || '').split('.')[0]].filter(Boolean).join(' '); }, () => {});
/* 使っている端末。模型の名前を教えないブラウザでは、名乗っている文から拾う */
function device() { const u = navigator.userAgent, os = model || (/\(([^)]*)\)/.exec(u)?.[1] || '').split(';').slice(0, 3).join(';'), b = /(SamsungBrowser|Whale|Edg|OPR|CriOS|FxiOS|Firefox|Chrome|Version)\/(\d+)/.exec(u); return `${os}, ${b ? `${{ Version: 'Safari', Edg: 'Edge', CriOS: 'Chrome iOS', FxiOS: 'Firefox iOS' }[b[1]] || b[1]} ${b[2]}` : '?'}`; }
function report() {
  const R = S.R; if (!has()) return $t('gauge_8'); const c = renderer.domElement, name = (POWER.S.key || '').split('|')[1] || '?', Q = LEVELS.map(q => q.name), L = R.level[0] === R.level[1] ? Q[R.level[0]] : `${Q[R.level[0]]}~${Q[R.level[1]]}`, G = R.gpu.sort((a, b) => a - b), D = new Date(R.at), two = n => String(n).padStart(2, '0');
  return [`CHECK SIX ${$t('gauge_9')} ${D.getFullYear()}-${two(D.getMonth() + 1)}-${two(D.getDate())} ${two(D.getHours())}:${two(D.getMinutes())} (${SETUP.DAY})`,
    $t('gauge_10', device(), name, `${screen.width}x${screen.height} @${Math.round((devicePixelRatio || 1) * 100) / 100}`, `${c.width}x${c.height}`),
    $t('gauge_11', time(R.t / 1000), R.n),
    $t('gauge_12', fps(R.t / R.n), fps(of(R.all, .5)), fps(of(R.all, .95)), fps(of(R.all, .99))),
    $t('gauge_13', (100 * R.slow / R.n).toFixed(1), R.many || 0) + (R.stuck.length ? ' ' + R.stuck.map(([ms, s, k]) => `${ms}ms(${time(s)}, ${k})`).join(', ') : ''),
    $t('gauge_14', of(R.cpu, .5).toFixed(1), of(R.cpu, .95).toFixed(1), G.length ? G[G.length >> 1].toFixed(1) : '?'),
    $t('gauge_15', prefs.gfx === 'auto' ? $t('setup_5') : $t('setup_4'), L, Math.round(R.scale[0] * 100)) + (R.mem ? ' ' + $t('gauge_16', R.mem[0], R.mem[1], R.mem[2]) : ''),
    $t('gauge_17', Object.entries(R.place).filter(([, q]) => q[0] > 30).sort((a, b) => b[1][1] - a[1][1]).slice(0, 12).map(([k, q]) => `${k} ${fps(q[1] / q[0])}`).join(', ')),
    R.line.length ? $t('gauge_18', R.line.join(' ')) : ''].filter(Boolean).join('\n');
}
/* ---------- 結果の画面 ---------- */
const box = document.createElement('section'); box.id = 'gaView'; box.className = 'full'; box.hidden = true; box.innerHTML = `<header><button id="gaBack" class="bk">${pic('back')}<span>${$t('gauge_9')}</span></button></header><div class="bd"><textarea id="gaText" readonly spellcheck="false" aria-label="${$t('gauge_9')}"></textarea><div class="two"><button id="gaCopy" class="slab"></button><button id="gaAnew" class="slab sub">${$t('gauge_20')}</button></div></div>`; document.body.append(box);
let back = 0; const shut = () => { box.hidden = true; clearTimeout(back); if (!touch) $('stGauge')?.focus({ preventScroll: true }); };
function open() { $('gaText').value = report(); $('gaCopy').textContent = $t('gauge_19'); box.hidden = false; if (!touch) $('gaCopy').focus({ preventScroll: true }); }
$('gaBack').onclick = shut; addEventListener('keydown', e => { if (e.code === 'Escape' && !box.hidden) { shut(); e.stopImmediatePropagation(); } }, true);
$('gaCopy').onclick = async () => { const e = $('gaText'); let ok = false; try { await navigator.clipboard.writeText(e.value); ok = true; } catch { e.focus(); e.select(); try { ok = document.execCommand('copy'); } catch {} } $('gaCopy').textContent = ok ? $t('gauge_21') : $t('gauge_22'); clearTimeout(back); back = setTimeout(() => { $('gaCopy').textContent = $t('gauge_19'); }, 2600); };
$('gaAnew').onclick = () => { S.R = null; S.few = []; S.shown = ''; $('gaText').value = report(); };
const set_ = on => { S.on = !!on; S.last = performance.now(); S.few = []; S.shown = ''; }; set_(prefs.gauge);
return { S, frame, draw, report, has, open, set: set_, sum: () => has() ? $t('gauge_23', time(S.R.t / 1000), fps(S.R.t / S.R.n)) : '' };
})();
