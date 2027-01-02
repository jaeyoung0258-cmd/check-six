'use strict';
/* ==================================================================
   2편(1970年代)の、後ろの席の콧노래
   허락 は飛んでいる間ずっと口ずさむ。うしろに敵が付くと、驚いて先に歌が切れる。叫ぶのはその1秒あと。聞いていれば、叫ぶ前に曲がれる
     HUMMER.go()     歌い出す。切れた所の次の節の頭から
     HUMMER.cut()    ぷつりと切れる(敵)
     HUMMER.rest()   静かにやめる(話す時、場面の終わり)
   音を消していても分かるように、字幕の所に名前と ♪ を出す。歌っている間は ♪ が1つずつ出て流れ、切れた瞬間に落ちて消える
   時計は画面の時計(S.t)で、音はそれに合わせて鳴らし始める。節の時刻と音の高さは snd/hum.mp3 と同じ物(tools/snd/hum の loop.py)
   ================================================================== */
const HUMMER = (() => {
const NOTE = [[.05,.38,62],[.43,.3,62],[.73,1.36,59],[2.1,.38,57],[2.48,.3,59],[2.78,1.36,57],[4.52,.3,55],[4.82,.38,57],[5.2,.3,59],[5.5,.38,62],[5.89,1.02,64],[6.91,.38,62],[7.29,.68,59],[7.97,.3,57],[8.27,.38,55],[8.65,1.36,57],[10.7,.3,62],[11,.38,62],[11.38,1.36,59],[12.75,.3,57],[13.05,.38,59],[13.43,1.36,57],[15.09,.38,52],[15.47,.3,55],[15.77,.38,57],[16.15,1.02,59],[17.18,.38,57],[17.56,.68,55],[18.24,.3,52],[18.54,.38,57],[18.92,1.7,55]];
const LONG = 21.309, HEAD = [0, 4.47, 10.65, 15.04], SPEED = 44, LIFE = 2.5, AMP = .88;      // AMP 声の録音と同じ大きさに聞こえる所
const S = { on: false, t: 0, n: 0, L: [], show: 0, cut: 9, hush: 0, node: null, buf: null, asked: 0, vol: 1, low: 1, who: ['허락', '#ffd98a'] };
/* 音。取り寄せられなくても、♪ だけで進む */
async function load() { if (S.asked) return; S.asked = 1; try { const raw = await (await pull('snd/hum.mp3')).arrayBuffer(), O = window.OfflineAudioContext || window.webkitOfflineAudioContext, oc = new O(1, 1, 32000); S.buf = await new Promise((ok, no) => { const p = oc.decodeAudioData(raw, ok, no); p?.catch?.(no); }); } catch (e) { S.asked = 0; console.warn('hum', e.message || e); } }
function mute(t) { const n = S.node; S.node = null; if (n) try { n.v.gain.cancelScheduledValues(ac.currentTime); n.v.gain.setTargetAtTime(0, ac.currentTime, t); n.s.stop(ac.currentTime + t * 7 + .02); } catch {} }
function sound() { if (S.node || !S.buf || !ac || ac.state !== 'running' || !prefs.loud) return; const s = ac.createBufferSource(), v = gain(0, bus.talk); s.buffer = S.buf; s.loop = true; s.loopEnd = Math.min(LONG, S.buf.duration); s.connect(v); s.start(ac.currentTime + .01, S.t % LONG); v.gain.setTargetAtTime(AMP * S.vol * S.low, ac.currentTime, .05); s.onended = () => v.disconnect(); S.node = { s, v }; }
/* 次の節の頭。i を渡せばその節から */
function go(i) { if (S.on) return; const t = S.t % LONG; S.t = i !== undefined ? HEAD[i % HEAD.length] : HEAD.find(h => h > t - .2) ?? 0; S.n = NOTE.findIndex(q => q[0] >= S.t); S.on = true; S.hush = 0; load(); }
function rest() { if (!S.on) return; S.on = false; mute(.06); }
/* 画が切り替わる時。♪ も名前も、その場で消す */
function blank() { S.hush = 0; rest(); S.L.length = 0; S.show = 0; }
/* 敵。音も ♪ も、その場で切れる。まわりの音も半秒だけ遠のくので、静かになったことが分かる */
function cut() { if (!S.on && S.hush <= 0) return false; S.on = false; S.hush = 0; S.cut = 0; mute(.006); for (const q of S.L) q.drop = rand(0, .05); if (ac && bus.veil && prefs.loud) { const f = bus.veil.frequency, t = ac.currentTime; f.cancelScheduledValues(t); f.setTargetAtTime(900, t, .03); f.setTargetAtTime(20000, t + .75, .10); } try { navigator.vibrate?.(16); } catch {} return true; }
/* 本人が話している間は、話し終わるまで休む。ほかの人が話している間は、小さく歌う */
function step(dt, { n = 1, talk = false, other = false } = {}) {
  S.cut += dt; S.low += ((other ? .36 / Math.max(1, S.vol) : 1) - S.low) * (1 - Math.exp(-dt * (other ? 16 : 3.2))); if (talk && S.on) { rest(); S.hush = .30; } else if (!talk && S.hush > 0 && (S.hush -= dt) <= 0) { S.hush = 0; go(); }
  if (S.on) { S.t += dt; if (S.t >= LONG) { S.t -= LONG; S.n = 0; } while (S.n < NOTE.length && NOTE[S.n][0] <= S.t) { const q = NOTE[S.n++]; S.L.push({ t: 0, y: q[2] - 57, d: q[1], k: S.n % 3 === 0 ? 1 : 0 }); } sound(); }
  for (const q of S.L) { q.t += dt; if (q.drop !== undefined) q.drop += dt; } while (S.L.length && (S.L[0].t > LIFE || S.L[0].drop > .42)) S.L.shift(); S.show = clamp(S.show + (S.on || S.L.some(q => q.t < LIFE * .7) ? dt * 5 : -dt * 3), 0, 1);
  /* 強く引いている間は、息が詰まって細く、少し低くなる */
  if (S.node) { const g_ = smooth((n - 3.6) / 3.4), t = ac.currentTime; S.node.v.gain.setTargetAtTime(AMP * S.vol * S.low * (1 - .42 * g_) * (1 - .16 * g_ * Math.sin(S.t * 41)), t, .03); S.node.s.playbackRate.setTargetAtTime(1 - .030 * g_ + .007 * g_ * Math.sin(S.t * 23), t, .04); }
}
/* y 字幕の下の行  h いま出ている字幕の高さ。字幕があれば、その上に出す */
function draw(y, h, a0 = 1) {
  S.lift = lerp(S.lift ?? h, h, .22); if (S.show <= 0) return; const z = H < 480 ? 13.6 : 16.8, [name, col] = S.who, y0 = y - (S.lift > 1 ? S.lift + 8 : 0); g.save(); g.textBaseline = 'alphabetic'; g.font = `700 ${z}px ${KR}`; const nw = g.measureText(name).width, x0 = W / 2 - (nw + 12 + SPEED * LIFE * .86) / 2, x1 = x0 + nw + 15;
  g.shadowColor = 'rgba(3,9,20,.92)'; g.shadowBlur = 6; g.globalAlpha = a0 * S.show; g.fillStyle = col; g.textAlign = 'left'; g.fillText(name, x0, y0); g.fillText(name, x0, y0);
  for (const q of S.L) { const d = q.drop ?? 0, a = Math.min(1, q.t / .07) * (1 - smooth((q.t - LIFE * .55) / (LIFE * .45))) * (q.drop === undefined ? 1 : 1 - smooth(d / .38)); if (a <= 0) continue; const pop = 1 + .35 * Math.max(0, 1 - q.t / .16); note_(x1 + q.t * SPEED, y0 - 5 - q.y * 1.15 - 2.2 * Math.sin(q.t * 3.4) + 74 * d * d, z * .0735 * pop * (S.vol > 1.3 ? 1.42 : 1), q.k, a0 * S.show * a, (q.y * .012) + d * 2.1); }
  g.restore();
}
/* ♪。書体によって絵文字に化けるので、自分で描く */
function note_(x, y, s, pair, a, turn) {
  g.save(); g.translate(x, y); g.rotate(turn); g.scale(s, s); g.globalAlpha = a; g.fillStyle = g.strokeStyle = '#fff6dd'; g.lineWidth = 1.5; g.lineCap = 'round'; const head = hx => { g.beginPath(); g.ellipse(hx, 4, 3, 2.25, -.36, 0, 7); g.fill(); };
  if (pair) { head(-4.4); head(4); g.beginPath(); g.moveTo(-1.8, 3.4); g.lineTo(-1.8, -7.4); g.moveTo(6.6, 3.4); g.lineTo(6.6, -9); g.stroke(); g.lineWidth = 2.8; g.beginPath(); g.moveTo(-1.8, -7); g.lineTo(6.6, -8.6); g.stroke(); }
  else { head(0); g.beginPath(); g.moveTo(2.6, 3.4); g.lineTo(2.6, -9); g.stroke(); g.lineWidth = 2; g.beginPath(); g.moveTo(2.6, -9); g.quadraticCurveTo(7.4, -6.6, 6, -1.6); g.stroke(); } g.restore();
}
const stop = () => { S.on = false; S.hush = 0; S.L.length = 0; S.show = 0; mute(.02); };
return { S, load, go, rest, blank, cut, step, draw, stop, hold: on => { if (on) mute(.03); }, get on() { return S.on; }, get live() { return S.on || S.hush > 0; } };
})();
