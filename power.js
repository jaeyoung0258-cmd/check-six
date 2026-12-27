'use strict';
/* ==================================================================
   端末の速さに合わせた画質
   初めて開いた時は、雲を描くのに似た仕事を小さな絵でさせて見当を付け(quick)、読み込みの終わりに重い場面を何枚か描いて、1枚に掛かる時間から段を決める(tryOut)。結果は端末に覚えておく
   戦いの間に遅れてきたら、本当に GPU が間に合っていないのかを1枚だけ測って確かめてから、景色の細かさを下げる(pace)。省電力で画面が 30Hz になっているだけの時に、絵を粗くしないため
   ================================================================== */
const POWER = (() => {
const KEY = 'dogfight-gpu', VER = 1, GOAL = 9.5, S = { ms: 0, quick: 0, probe: 0, laps: [], warm: 60, rest: 0, fine: 3, held: 0, lean: 1, key: '' };      // GOAL: 60Hz で描くのに、1枚へ掛けてよい時間(ミリ秒)
const now = () => performance.now(), px = new Uint8Array(4);
const FS = '#version 300 es\nprecision highp float; precision highp sampler3D; uniform sampler3D t; out vec4 o; void main(){ vec3 p=vec3(gl_FragCoord.xy*.0131,.3); float a=0.,b=1.; for(int i=0;i<48;i++){ vec2 q=textureLod(t,p,0.).rg; a+=b*q.r*exp(-q.g*.3); b*=1.-q.r*.03; p+=vec3(.013,.021,.017)*(1.+q.g); } o=vec4(a,b,0.,1.)*.01; }';
/* 1024x512 を8回塗る時間。電話の上の方で 6〜10、非力な端末で 30 以上、GPU の無い所では 100 を超える */
function quick(gl) {
  const P = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, '#version 300 es\nvoid main(){ gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0.,1.); }'], [gl.FRAGMENT_SHADER, FS]]) { const q = gl.createShader(t); gl.shaderSource(q, s); gl.compileShader(q); gl.attachShader(P, q); gl.deleteShader(q); } gl.linkProgram(P); if (!gl.getProgramParameter(P, gl.LINK_STATUS)) return 99;
  const N = 32, d = new Uint8Array(N ** 3 * 2); let s = 7; for (let i = 0; i < d.length; i++) d[i] = (s = s * 16807 % 2147483647) & 255; const a = gl.createTexture(), b = gl.createTexture(), f = gl.createFramebuffer();
  gl.bindTexture(gl.TEXTURE_3D, a); gl.texImage3D(gl.TEXTURE_3D, 0, gl.RG8, N, N, N, 0, gl.RG, gl.UNSIGNED_BYTE, d); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_3D, k, v);
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, b); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, 1024, 512); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, b, 0); gl.activeTexture(gl.TEXTURE0);
  gl.viewport(0, 0, 1024, 512); gl.useProgram(P); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);      // 足し合わせにしないと、隠れて見えない分を GPU が省いてしまう
  const run = n => { const t = now(); for (let i = 0; i < n; i++) gl.drawArrays(gl.TRIANGLES, 0, 3); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return now() - t; }; run(1); let best = run(1) * 8; if (best < 200) { best = 200; const end = now() + 110; do best = Math.min(best, run(8)); while (now() < end); }
  gl.disable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ZERO); gl.useProgram(null); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindTexture(gl.TEXTURE_3D, null); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, null); gl.activeTexture(gl.TEXTURE0); gl.deleteFramebuffer(f); gl.deleteTexture(a); gl.deleteTexture(b); gl.deleteProgram(P); return best;
}
/* 段の見当。前に決めた物があれば、それを使う */
function start(canvas) {
  let gl = null; try { gl = canvas.getContext('webgl2', { alpha: false, depth: false, stencil: false, antialias: false, powerPreference: 'high-performance' }); } catch {} if (!gl) return 1; let name = ''; try { const e = gl.getExtension('WEBGL_debug_renderer_info'); name = gl.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : gl.RENDERER) || ''; } catch {}
  S.key = [VER, name, Math.min(screen.width, screen.height), Math.max(screen.width, screen.height), Math.round((window.devicePixelRatio || 1) * 100)].join('|'); let d = null; try { d = JSON.parse(localStorage.getItem(KEY)); } catch {} if (d && d.k === S.key && d.level >= 0 && d.level <= 3) { S.held = 1; if (d.lean >= .4 && d.lean <= 1 && !d.level) S.lean = d.lean; return d.level; }
  try { S.quick = quick(gl); } catch { S.quick = 99; } return S.quick < 8 ? 3 : S.quick < 15 ? 2 : S.quick < 36 ? 1 : 0;
}
const keep = () => { if (prefs.gfx === 'auto') try { localStorage.setItem(KEY, JSON.stringify({ k: S.key, level, lean: S.lean, ms: Math.round(S.ms * 10) / 10, quick: Math.round(S.quick) })); } catch {} };

/* n 枚描いて、GPU が描き終わるまで待った時の、1枚あたりの時間 */
function cost(n = 1) { const gl = renderer.getContext(), read = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); read(); const t = now(); for (let i = 0; i < n; i++) paint(); read(); return (now() - t) / n; }
/* 重い場面:街のすぐ上から、雲の並ぶ水平線を見る */
function heavy() { const f = norm([.09, -.07, -1]); CX = W / 2; CY = H / 2; aimCamera([-1900, 330, -9900], f, UP, 66, true); view.f = f; world.update(camera, .016); light(view.pos); }
/* 読み込みの終わりに1度だけ。速ければ段を上げ、遅ければ下げて、もう1度測る */
async function tryOut() {
  if (prefs.gfx !== 'auto' || S.held) return; const air = () => new Promise(r => setTimeout(r, 0)); let fell = false;
  for (let i = 0; i < 4; i++) {
    heavy(); S.ms = cost(1); if (S.ms < 90) { await air(); cost(2); await air(); S.ms = cost(4); await air(); S.ms = Math.min(S.ms, cost(4)); }
    if (S.ms > GOAL && level > 0) { fell = true; shift(S.ms > GOAL * 2.4 && level > 1 ? -2 : -1); } else if (S.ms < GOAL * .46 && level < 3 && !fell) shift(1); else break; await air();
  } keep();
}
/* 段を変える。lean は、いちばん下の段でも間に合わない端末のための、画面と機体の点の数の割合(1〜.45)。game.js の resize_ が見る */
function shift(up) { level = clamp(level + up, 0, 3); if (level) S.lean = 1; setLevel(); }
/* 遅れているかを見張る */
function pace(dt) {
  crawl -= dt; S.rest -= dt; if (S.rest > 0 || (S.warm -= Math.max(1, dt * 60)) > 0) return; S.laps.push(dt); if (S.laps.length < 40 && !(S.laps.length > 9 && S.laps.reduce((a, b) => a + b) > 1.1)) return; const ms = S.laps.sort((a, b) => a - b)[S.laps.length >> 1] * 1000; S.laps = []; if (ms > 48) crawl = 9;               // 20fps も出ない時は案内を出す
  if (ms > 21 || scale < 1 && ms < 18.5) S.probe = ms; else S.rest = 2;
}
/* 1枚だけ測った結果で決める。ms: 画面の間隔  c: 描くのに掛かった時間 */
function judge(ms, c) {
  const auto = prefs.gfx === 'auto', low = auto ? .6 : .75; S.ms = c; S.warm = 30;
  if (ms <= 21) { if (c * (.4 + .6 / (scale * scale)) < GOAL) { scale = 1; fit(); } S.rest = 25; return; }      // 余裕が戻った
  if (c < GOAL + 3) { if (S.fine > 2 && !S.tried) { S.tried = 1; S.fine = 2; fit(); return; } if (S.tried === 1) { S.tried = 2; S.fine = 3; fit(); } S.rest = 30; return; }      // GPU は間に合っている。文字の画面を1度だけ粗くしてみて、それでも同じなら、画面のほうが 30Hz
  if (scale > low + .01) { scale = Math.max(low, scale * clamp(Math.sqrt(GOAL / c), .7, .93)); fit(); return; }
  const calm_ = mode !== 'fight' || !!RU.pick; if (auto && level > 0 && (calm_ || ms > 36)) { scale = 1; shift(-1); keep(); S.rest = 2; return; }      // 段は、戦いの外か札を選ぶ間に下げる(作り直しで少し止まるため)。秒に28枚も出ない時は、止まってでもすぐ下げる
  if (auto && !level && S.lean > .46 && ms > 30) { S.lean = Math.max(.45, S.lean * .8); keep(); fit(); S.rest = 1; return; } S.rest = 20;
}
/* 画面を描く。必要な時は、時間を測りながら */
function draw() { if (!S.probe) return paint(); const ms = S.probe; S.probe = 0; judge(ms, cost(1)); }
/* 戦いが終わって戻った時と、札を選ぶ間。粗くしたままなら1段下げて、元の細かさに戻す */
function home() { if (prefs.gfx === 'auto' && scale < .8 && level > 0) { scale = 1; shift(-1); keep(); } }
const again = () => { Object.assign(S, { laps: [], warm: 60, rest: 0, probe: 0, tried: 0, fine: 3 }); };
return { S, start, tryOut, pace, draw, home, again, cost };
})();
