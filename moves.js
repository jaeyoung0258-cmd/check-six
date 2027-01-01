'use strict';
/* ==================================================================
   戦闘機動。数字キーで呼び出すと、同じ飛行モデルの中で操縦だけを代わりに行う
   どの機体でも、出せるG・推力・失速速度はその場の値のまま。方向キーを押し続ければ中断する(少し触れただけなら、離した所から続ける)
   name/short: 名前, steps: 段階の名前, use: いつ使うか, how: 何をするか
   ================================================================== */
const MOVES = [
  { id: 'break', name: $t('moves_1'), short: $t('moves_2'), steps: [$t('moves_3')], use: $t('moves_4'), how: $t('moves_5') },
  { id: 'hiyo', name: $t('moves_6'), short: $t('moves_7'), steps: [$t('moves_8'), $t('moves_9'), $t('moves_10')], use: $t('moves_11'), how: $t('moves_12') },
  { id: 'loyo', name: $t('moves_13'), short: $t('moves_14'), steps: [$t('moves_15'), $t('moves_16')], use: $t('moves_17'), how: $t('moves_18') },
  { id: 'barrel', name: $t('moves_19'), short: $t('moves_20'), steps: [$t('moves_21'), $t('moves_22'), $t('moves_23')], use: $t('moves_24'), how: $t('moves_25') },
  { id: 'immel', name: $t('moves_26'), short: $t('moves_27'), steps: [$t('moves_28'), $t('moves_29')], use: $t('moves_30'), how: $t('moves_31') },
  { id: 'splits', name: $t('moves_32'), short: $t('moves_33'), steps: [$t('moves_34'), $t('moves_35')], use: $t('moves_36'), how: $t('moves_37') },
  { id: 'scissors', name: $t('moves_38'), short: $t('moves_38'), steps: [$t('moves_39')], use: $t('moves_40'), how: $t('moves_41') },
  { id: 'spiral', name: $t('moves_42'), short: $t('moves_43'), steps: [$t('moves_44'), $t('moves_45')], use: $t('moves_46'), how: $t('moves_47') },
  { id: 'extend', name: $t('moves_48'), short: $t('moves_49'), steps: [$t('moves_50')], use: $t('moves_51'), how: $t('moves_52') },
  { id: 'boom', name: $t('moves_53'), short: $t('moves_54'), steps: [$t('moves_55'), $t('moves_56'), $t('moves_57'), $t('moves_60'), $t('moves_61')], use: $t('moves_58'), how: $t('moves_59') }
];
const MOVE = Object.fromEntries(MOVES.map((m, i) => [m.id, Object.assign(m, { key: i + 1 })]));
/* 横から見た飛び方の線。飛んでいる間、名前の左(flair.js)に出す。100×60 の枠 */
const MOVE_LINE = {
  boom: 'M2 46C18 46 22 8 42 8C62 8 62 54 76 54C88 54 92 32 98 16', hiyo: 'M2 50C24 50 34 8 54 10C74 12 78 40 98 44', loyo: 'M2 14C24 14 34 54 54 52C74 50 78 22 98 18', barrel: 'M2 38C26 40 62 42 66 22C68 6 46 2 42 18C38 38 70 46 98 38',
  immel: 'M2 54L52 54C96 54 96 8 52 8L22 8', splits: 'M22 8L52 8C96 8 96 54 52 54L2 54', scissors: 'M2 12C26 12 16 48 38 48C60 48 50 12 70 12C86 12 84 34 98 48', spiral: 'M10 6C40 0 92 4 86 16C80 27 26 20 30 31C34 41 74 34 70 44C66 53 48 50 40 57',
  break: 'M2 54L46 54C92 54 94 30 76 6', extend: 'M2 20C30 20 60 34 98 44'
};

/* 方向 w へ、合計 n G で曲がるための揚力 */
function bend(o, w, n) { const d = flat(w, o.f), yp = mad(UP, o.f, -o.f[1]), b = dot(yp, d), N = Math.max(1.02, Math.min(n, o.nAv)); return mad(yp, d, -b + Math.sqrt(Math.max(0, b * b + N * N - dot(yp, yp)))); }
let EDGE = 0;
const sideOf = (o, t) => Math.sign(dot(sub(t.pos, o.pos), cross(horiz(o.f), UP))) || 1;

/* 引き起こせる角度より急に突っ込まない。地面(room)が近いほど、速いほど、背面になっているほど浅くする。後ろの相手へ向く時も、高さが足りなければ真下を通らず、横へ回る */
function safeDive(o, room, D) {
  const V = o.V, R = (V * 1.12) ** 2 / (G0 * Math.max(1, Math.min(o.nAv, o.p.tol) * .8 - .3)), h = room - 150 + Math.min(0, o.f[1]) * V * 1.2 - Math.max(0, -o.u[1]) * V * 1.4;
  let y = 1; while (y > .15 && V * y + R * (1 - Math.sqrt(1 - y * y)) > h) y -= .05; if (y >= 1) return D;
  const H = horiz(o.f), E = Math.hypot(D[0], D[2]) > .05 ? horiz(D) : H, far = between(H, E) > 1.1; if (!far && D[1] >= -y) return D;
  const q = Math.min(y, Math.max(.1, -D[1])); return norm(add(mul(far ? spin(H, UP, 1.1 * (Math.sign(cross(H, E)[1]) || 1)) : E, Math.sqrt(1 - q * q)), [0, -q, 0]));
}

/* レーダーミサイルに狙われている時の 브레이크。ミサイルに対して真横を向き、そのまま飛ぶ(radar.js の避け方)。追うのをやめたら終わる */
function notch(o, q, m, dt) {
  if (q && q.m.K.radar) { m.beam = RADAR.beam(o, q.m, m.way ||= Math.sign(m.held?.x || 0) || Math.sign(dot(o.f, cross(horiz(sub(q.m.pos, o.pos)), UP))) || 1); m.calm = 0; } else if ((m.calm += dt) > .7) return null; if (o.V < o.Vs * 1.2) return null;
  const a = between(o.f, m.beam); return { L: a < .03 ? mad(UP, o.f, -o.f[1]) : bend(o, mad(m.beam, o.f, -dot(m.beam, o.f)), lerp(1.1, o.nAv, clamp(a / .4, 0, 1))), thr: 1 };
}

/* 1ステップぶんの操縦を返す。終わったら null。m = { id, t, st, s, side, h0, r0 } */
function flyMove(o, t, m, w, dt) {
  if (m.pair) return pairMine(w, o, m, dt); if (m.tight) return w.play.tight(o, m, dt);      // tight: 狭い谷での短い形(ace.js)
  const s = aimAt(o, t, 0), f = o.f, r = cross(horiz(f), UP), room = o.pos[1] - o.ground, R = o.best, next = () => { m.st++; m.s = 0; }, tol = o.p.tol; m.t += dt; m.s += dt;
  const yp = mad(UP, f, -f[1]), chasing = s.r < 1300 ? s.a : s.dir, on = t.alive;
  switch (m.id) {
    case 'break': {
      const q = w && inbound(w, o); if (m.beam || q && q.m.K.radar) return notch(o, q, m, dt); const turned = between(horiz(f), m.h0); if ((!q && ((turned > (m.ahead ? 1.65 : 2.9) && m.t > 1.5) || (on && s.off < .45 && m.t > 1 && !m.ahead))) || m.t > 8 || o.V < o.Vs * 1.2) return null;
      return { L: bend(o, add(mul(r, m.side), [0, clamp(.04 - f[1] * 1.6, -.5, .6), 0]), o.nAv), thr: q && q.r > 450 && o.V > R.vs * .7 ? .15 : 1 };
    }
    case 'hiyo': {
      if (!on || m.t > 12) return null;
      // 真上ではなく相手の側へ傾けて引き、推力も絞る。まっすぐ引き上げると、その間に相手だけが回ってしまう
      if (m.st === 0) { m.up = (m.up || 0) + (f[1] > 0 ? dt : 0); if (f[1] > .50 || m.up > 2.2 || m.s > 6 || o.V < R.vs * .62) next(); else return { L: bend(o, add([0, 1, 0], mul(r, 1.4 * sideOf(o, t))), Math.min(o.nAv, tol)), thr: s.vc > 12 ? .2 : 1 }; }
      if (m.st === 1) { if (s.off < .35 || m.s > 6) next(); else return { L: toward(o, s.dir, Math.min(o.nAv, tol)), thr: s.vc > 40 && s.r < 900 ? .3 : 1 }; }
      if (s.off < .10 || m.s > 4 || (s.r < 260 && s.vc > 30)) return null; return { L: toward(o, chasing, o.nAv, losRate(o, t, s)), thr: s.vc > 45 && s.r < 700 ? .25 : 1, aim: 1 };
    }
    case 'loyo': {
      if (!on || m.t > 11) return null;
      if (m.st === 0) { if (f[1] < -.42 || m.s > 2.6 || room < 800) next(); else { const Q = mad(t.pos, t.f, t.V * 1.0), D = norm(sub(Q, o.pos)); return { L: toward(o, norm([D[0], D[1] - .55, D[2]]), Math.min(o.nAv, o.nSus + 1.5)), thr: 1 }; } }
      if (s.off < .12 || m.s > 6) return null; return { L: toward(o, chasing, o.nAv, losRate(o, t, s)), thr: holdSpeed(o, o.V, o.n), aim: 1 };
    }
    case 'barrel': {
      const T = 4.6, slow = on && s.off > 1.6 ? .3 : 1;
      if (m.st === 0) { if (f[1] > .24 || m.s > 2) { next(); m.a = 0; m.ax = mad(m.h0, UP, .04); } else return { L: bend(o, UP, Math.min(o.nAv, tol) * .85), thr: slow }; }
      if (m.st === 1) { m.a += 2 * PI / T * dt; if (m.a >= 2 * PI - .25) next(); else { const e1 = flat(UP, norm(m.ax)), e2 = cross(norm(m.ax), e1), e = add(mul(e1, Math.cos(m.a)), mul(e2, Math.sin(m.a) * m.side)), n = Math.min(o.nAv, tol * .62) * (1 + .38 * Math.cos(m.a)), L = mul(flat(e, f), n); return { L, thr: slow }; } }
      if ((o.u[1] > .9 && Math.abs(f[1]) < .22) || m.s > 2.6) return null; return { L: bend(o, [0, -f[1] * 3 + .02, 0], 3.2), thr: 1 };
    }
    case 'immel': {
      if (m.st === 0) { if ((dot(f, m.h0) < 0 && f[1] < .16) || m.s > 16) next(); else return { L: mul(cross(m.r0, f), Math.min(o.nAv * .96, tol)), thr: 1 }; }
      if ((o.u[1] > .93 && Math.abs(o.w) < .6) || m.s > 3) return null; return { L: yp, top: UP, thr: 1 };
    }
    case 'splits': {
      if (m.st === 0) { if (o.u[1] < -.88 || m.s > 3) next(); else return { L: mul(flat([0, -1, 0], f), .2), top: flat([0, -1, 0], f), thr: .6 }; }
      if ((dot(f, m.h0) < 0 && f[1] > -.10) || m.s > 16) return null; const fast = o.V > R.vc * 1.12; return { L: mul(cross(f, m.r0), Math.min(o.nAv, tol + .3)), thr: fast ? .25 : .8, brake: fast ? 1 : 0 };
    }
    case 'scissors': {
      if (!on || m.t > 16 || (s.off < .75 && (m.ahead ? m.n > 2 : m.t > 1.2)) || m.ahead && m.n > 3 || o.V < o.Vs * 1.12) return null;
      const now = dot(s.dir, r); if (m.s > (m.ahead ? 1.7 : 1) && Math.sign(now) !== m.side && Math.abs(now) > .12 || m.s > 1.75 && w && w.rush || m.s > 2.4 && m.ahead) { m.side = Math.sign(now) !== m.side && Math.abs(now) > .12 ? Math.sign(now) : -m.side; m.s = 0; m.n = (m.n || 0) + 1; if (m.n > 6) return null; }
      const keep = o.V < o.Vs * 1.42; return { L: bend(o, add(mul(r, m.side), [0, clamp(.16 - f[1] * 1.4, -.5, .5), 0]), o.nAv * .94), thr: keep ? 1 : .08, brake: keep ? 0 : 1 };
    }
    case 'spiral': {
      if (m.st === 0) { const out = f[1] < -.25 ? o.V * o.V / (G0 * Math.max(1.4, Math.min(o.nAv, tol) - .7)) * (1 - Math.sqrt(1 - f[1] * f[1])) : 0; if (room < 420 + out * 1.35 - f[1] * o.V * 1.2 || m.s > 11 || (on && s.off < .9 && (m.ahead ? m.a > 5 : m.s > 2.5))) next(); else { m.a = (m.a || 0) + G0 / o.V * Math.sqrt(Math.max(0, o.n * o.n - 1)) * dt; return { L: bend(o, add(mul(r, m.side), [0, clamp((-.74 - f[1]) * 1.8, -1.2, 1), 0]), o.nAv * .97), thr: .12, brake: o.V > R.vs * .95 ? 1 : 0 }; } }
      if (f[1] > -.03 || m.s > 9) return null; return { L: mul(flat(UP, f), Math.min(o.nAv, tol + .4)), thr: 1 };
    }
    case 'extend': {
      if (m.t > 9 || (o.V > Math.max(R.vs * 1.38, m.V0 * 1.12) && m.t > 2)) return null; const away = on ? horiz(sub(o.pos, t.pos)) : m.h0, low = room < 900, D = norm(add(add(horiz(f), mul(away, .30)), [0, low ? .02 : -.30, 0])); return { L: toward(o, D, low ? 1.6 : 1.4), thr: 1 };
    }
    case 'boom': {                            // 一度押せば、一撃して抜けるまで続く。0 上へ回り込む  1 突っ込んで狙う  2 上へ抜ける  3 相手より上に立てなかったので、追いながら速さを取り戻し、0 からやり直す  4 遅い機体の、頂上での向き直り
      const B = BOOM, k = clamp(R.vs / 120, .8, 1.8), K = Math.max(1, k), dh = o.pos[1] - t.pos[1], need = boomRoom(o), hot = o.V * 3.6 * Math.sqrt(density(o.pos[1]) / 1.225) > o.p.vne * .92, go = n => { m.st = n; m.s = m.up = 0; m.y0 = o.pos[1]; };
      if (!on && m.st !== 2) { if (m.st !== 1) return null; go(2); }
      if (m.st === 3) { if (m.t > B.wait * K + 3) return null; if (m.s < Math.min(B.rest * 2 ** (o.flop - 1), B.most)) return { chase: 1 }; go(0); }
      if (m.st === 0 && f[1] > B.nose && o.V < o.Vs * B.hang) go(4);
      if (m.st === 4) {                       // 遅い機体は、宙返りの頂上まで届かない。力を抜いて浮いたまま、翼の先を軸に機首を相手へ振る(ストールターン)。揚力を使っていないので失速しない
        const D = norm(add(s.dir, [0, -.25, 0])), a = between(D, f), e = flat(D, f), T = cross(f, e);
        if (a < .32 || f[1] < -.5 && m.s > .9 || m.s > 3.4) { o.flop = 0; go(1); } else return { L: mul(o.u, .1), top: dot(T, o.u) < 0 ? mul(T, -1) : T, thr: 1, fine: mul(e, Math.min(a * 2.4, B.swing) * smooth(m.s / .35)), hang: 1 };
      }
      if (m.st === 0) {                       // 後ろにいる相手へは、上へ半分回りながら向き直る。前にいれば、速さによらず同じ早さで機首が起きる力で上がる(同じGで引くと、速いジェットほど起きない)。機首が下を向いている間は力いっぱい起こす。横にいて速さが足りている時は、強く引いて向き直る(弱いと、相手の周りを回り続ける)
        const back = s.off > 1.9, low = dh < need * B.low; m.up = (m.up || 0) + (f[1] > 0 ? dt : 0);
        // 突っ込みに移る時: 十分に上へ出た / 相手が急な角度で下に見える / 上にいて、もう下を向いている / これ以上は遅くなる / 長く上がった(相手も一緒に上がっている)
        const over = dh > need * B.over && !back, steep = !low && s.dir[1] < -B.steep && f[1] < .75 && m.s > .8, down = !low && f[1] < -.2 && s.off < 1, slow = o.V < R.vs * B.slow && !(back && f[1] > .2), long = m.up > 5 + 3 * K || m.s > 4 + 9 * K;
        if (over || steep || down || slow || long) { if (low) { o.flop = (o.flop || 0) + 1; go(3); return { chase: 1 }; } o.flop = 0; go(1); }
        else return { L: back ? toward(o, norm(add(s.dir, UP)), Math.min(o.nAv, tol * .75)) : toward(o, norm(add(mul(horiz(s.dir), .77), [0, .64, 0])), Math.min(o.nAv, f[1] < 0 ? tol : s.off > .8 && o.V > R.vs * .9 ? tol * .75 : Math.max(3.5, 1 + o.V * B.rise / G0))), thr: 1 };
      }
      if (m.st === 1) {                       // 遠いうちは相手より下へ機首を落として速さを稼ぎ、近づくにつれて照準へ寄せる。頂上から向き直る時は、ラダーも使って機首を早く落とす(速いほど効かない)
        if (m.s > 4 && dh < -80 && (s.off > .35 || s.r > 600 * k)) return null;      // 相手の方が上へ抜けた。追って上がっても失速するだけなので、ここで終える
        if ((s.r < 150 * k + o.p.b && m.s > .5 && (s.off < .5 || f[1] < -.2 || m.s > 4)) || (m.s > 9 && s.off > 1.3) || (s.off > 1.15 && s.r < 480 * k && m.s > 5) || m.s > 18) go(2);
        else {
          const wide = s.off > 1.1, far = wide || dh < -60 ? 0 : smooth((s.r - 340) / 320) * smooth((room - 500) / 600) * smooth((dh + 60) / 160), D = safeDive(o, room, wide ? norm(add(s.dir, [0, -.8, 0])) : far ? norm([chasing[0], Math.min(chasing[1], lerp(chasing[1], -B.dive, far)), chasing[2]]) : chasing), a = between(D, f);
          return { L: toward(o, D, wide ? Math.min(o.nAv, tol) : o.nAv, wide || far > .3 ? null : losRate(o, t, s)), fine: dh > 0 && a > .15 ? mul(norm(flat(D, f)), clamp(o.Vs / o.V * B.flip, .10, .24) * smooth((a - .15) / .4)) : null, thr: hot ? .15 : 1, brake: hot ? 1 : 0, aim: 1, hang: o.V < o.Vs * 1.2 && f[1] < .3 ? 1 : 0 };
        }
      }
      if (m.s > B.pull && o.V < R.vs * B.done || m.s > 5.5 || on && dh > need * 1.15 || o.pos[1] - m.y0 > need * 1.8) return null; return { L: toward(o, norm(add(mul(horiz(f), .62), [0, clamp((o.V / R.vs - .72) * 2.2, .06, .8), 0])), Math.min(o.nAv, tol)), thr: 1 };      // 遅いほど浅く上がる。突っ込みで得た速さが少なくても、まっすぐ離れて立て直す
    }
  }
  return null;
}
/* 急降下攻撃。人の操縦をまねた試合と、いろいろな瞬間に1回だけ押した時の飛び方をくり返して決めた
   over 相手よりこれだけ上へ出たら突っ込む(boomRoom の倍)  low 突っ込み始めるのに最低限いる高さ  steep 相手がこれより急な角度(sin)で下に見えたら、もう突っ込む  rise 上がる時に機首が起きる早さ(rad/s)  dive 遠いうちに機首を落とす角度(sin)  flip 頂上から向き直る時に、ラダーで足す早さ。回り続ける相手への勝ちやすさは、ほとんどこれで決まる(0 で 57%、.4 で 70%、1 で 77%)
   slow 上がる時は、旋回に一番よい速さの、この倍まで遅くなってよい  hang、nose 上を向いたまま(nose より急に)、失速する速さのこの倍より遅くなったら、機首を振って向き直る  swing その速さ(rad/s)
   rest 上に立てなかった時、追いながら待つ秒。続けて失敗するほど延び(o.flop)、most で頭打ち。ふたりとも上がり続けて決着が付かないのを防ぐ  wait 押してからこの秒を過ぎて失敗したら、そこでやめる(速い機体は長く待つ)
   pull 抜ける時に、少なくとも上がり続ける秒  done その後、旋回に一番よい速さのこの倍より遅くなったら終える
   hand 途中で手で避けても続ける秒(sim.js の pilot)  edge、off 釦を光らせる条件(boomNow)。相手との力の差(boomRoom の倍)の下限と、機首が相手から外れている角度 */
const BOOM = { over: .62, low: .35, steep: .45, rise: .2, dive: .5, flip: .4, slow: .7, hang: 1.4, nose: .3, swing: 1.4, rest: .6, most: 4, wait: 9, pull: 1.5, done: .8, hand: 1.6, edge: -.4, off: 1.2 };
/* 一撃の前に欲しい、相手より上の高さ(m)。速い機体ほど大きい */
const boomRoom = o => clamp(o.best.vs * o.best.vs / (2 * G0) * .55, 230, 620);
/* いま始めれば得か。画面の釦を光らせる(grip.js、arms.js)。回り合う試合のいろいろな瞬間から、そのまま回り続けた時と、急降下攻撃を1回した時を比べて決めた
   相手が横か後ろにいて、力(高さと速さ)でひどく負けていない時。後ろに付かれている時も、上へ逃げて上から返せるので光る。近すぎる時、どちらかが速すぎる時、狙われている最中は光らない */
function boomNow(w, o, t) {
  if (!w.hot || w.over || !o.alive || !t.alive || t.p.surf || o.move || o.stall || !(o.ammo > 0) || inbound(w, o) || w.rush?.atk && w.rush.atk.st !== 'come') return false;
  const s = aimAt(o, t, 0), k = Math.sqrt(HUNT.wide(o)), edge = (HUNT.energy(o) - HUNT.energy(t)) / boomRoom(o); return s.r > 250 * k && s.r < 3500 * k && o.V < o.best.vs * 1.25 && t.V < t.best.vs * 1.2 && edge > BOOM.edge && s.off > BOOM.off;
}
/* ahead: 追われていない時に押した。守りの機動は、相手が前へ出たら終わるが、この時は形をひととおり描いてから終わる */
function makeMove(o, t, id, side) {
  const h0 = Math.abs(o.f[1]) > .985 ? horiz(mul(o.u, -Math.sign(o.f[1]))) : horiz(o.f), s = aimAt(o, t, 0), b = aimAt(t, o, 0);
  return { id, t: 0, st: 0, s: 0, V0: o.V, ahead: id === 'break' ? s.off < .7 || b.off > .8 || s.r > 1800 : s.off < 1.4 || b.off > 1 || s.r > 1300, side: side || (id === 'barrel' ? -sideOf(o, t) || 1 : sideOf(o, t)), h0, r0: cross(h0, UP) };
}

/* 本番の前に同じ飛行モデルで先に飛ばしてみる。高さや速度が足りるかを調べる */
function rehearse(o, t, id, side, V) {
  const q = { ...o, fit: { ...o.fit }, ai: {}, trace: [], move: null, V: V || o.V }, e = { ...t, trace: [] }, m = makeMove(q, e, id, side), dt = 1 / 40, h0 = q.pos[1]; let slow = 9, low = 1e9, i = 0, top = h0, bottom = h0;
  for (; i < 720; i++) { const c = flyMove(q, e, m, null, dt); if (!c) break; fly(q, c, dt, () => .5); e.pos = mad(e.pos, e.f, e.V * dt); slow = Math.min(slow, q.V / q.Vs); low = Math.min(low, q.pos[1] - q.ground); top = Math.max(top, q.pos[1]); bottom = Math.min(bottom, q.pos[1]); if (!q.alive || q.stall) break; }
  return { ok: q.alive && !q.stall && slow > 1.06 && low > 180, slow, low, up: top - h0, down: h0 - bottom, turn: between(horiz(o.f), horiz(q.f)), time: i * dt, q };
}
/* 機動を始める。できない時は理由を返す { no: 'speed'|'height'|'target', need }。急降下攻撃だけは、足りない速さも自分で稼ぐので、相手がいればいつでも始まる */
function startMove(w, o, t, id, held, way) {       // way: 曲がる側を先に決めてある時(右 1、左 -1)
  if (MOVE[id]?.pair) return startPair(w, o, t, id, held);
  const s = aimAt(o, t, 0); if (!o.alive || o.stall || !MOVE[id]) return { no: 'stall' };
  if ((id === 'hiyo' || id === 'loyo') && (!t.alive || s.off > 1.75)) return { no: 'target' };
  const lean = dot(o.u, cross(horiz(o.f), UP)), dodge_ = w && w.rush && w.rush.hunter && o === w.me && Math.abs(lean) > .2 && (id === 'break' || id === 'spiral' || id === 'scissors' || id === 'barrel') ? -Math.sign(lean) : 0;      // 狙われている時は、今の旋回と逆へ切り返す。1970년대 のミサイルからも(missile.js の shrug)
  const q0 = id === 'break' && w ? inbound(w, o) : null, side = way || (q0?.m.K.balk && Math.abs(lean) > .35 && o.n > 2 ? -Math.sign(lean) : 0) || (held && held.x && (id === 'break' || id === 'spiral' || id === 'barrel' || id === 'scissors') ? Math.sign(held.x) : dodge_ && !q0 ? dodge_ : q0 ? Math.sign(dot(q0.dir, cross(horiz(o.f), UP))) || 1 : 0), m = makeMove(o, t, id, side);
  if (id === 'boom' && !t.alive) return { no: 'target' };
  if (id !== 'break' && id !== 'scissors' && id !== 'boom') {
    const q = rehearse(o, t, id, side);
    if (!q.ok) {
      if (id === 'immel' || q.low > 180) { let V = o.V; for (let i = 0; i < 16 && V < o.p.vne / 3.6 * 1.25; i++) { V *= 1.05; if (rehearse(o, t, id, side, V).ok) return { no: 'speed', need: V }; } return { no: 'speed', need: 0 }; }
      return { no: 'height', need: q.down + (id === 'splits' ? 250 : 300) };
    }
  }
  if (o.move) endMove(w, o, o.move.on || t, 'next'); m.on = t; m.held = held ? { x: held.x, y: held.y } : { x: 0, y: 0 }; o.move = m; o.hold = 0;
  if (w) { m.ev = { t: w.t, t1: w.t, k: 'move', by: 'me', id, a: frameOf(o, t), b: null, end: '', who: o.slot, on: t.slot, marks: [] }; w.events.push(m.ev); if (w.rush && o === w.me) HUNT.answer(w, id); } return { ok: true, m };
}
/* 機動の前後を比べるための値 */
function frameOf(o, t) { const s = aimAt(o, t, 0); return { off: s.off, tail: s.tail, r: s.r, vc: s.vc, V: o.V, h: o.pos[1], E: o.pos[1] + o.V * o.V / (2 * G0) }; }
function endMove(w, o, t, how) { const m = o.move; o.move = null; if (m && m.ev) { m.ev.t1 = w ? w.t : m.ev.t; m.ev.b = t ? frameOf(o, t) : m.ev.a; m.ev.end = how; } }

/* いまの状況に合う機動。教本どおりの条件に合い、先に飛ばしてみて「このまま追う」より良くなる時だけ返す
   画面の番号を光らせるためのもので、勝手には始めない */
function advise(w, o, t) {
  if (!o.alive || !t.alive || o.stall || !w.hot) return ''; const k = caseNow(w, o, t), c = choices(w, o, t, k); if (k === 'msl') return c[0]; if (!c.length) return ''; let best = '', top = 0; const base = foresee(o, t, '') + EDGE;
  for (const id of c) { const v = merit(foresee(o, t, id) - base, prior(w, o, t, k, id), k); if (v > top) { top = v; best = id; } } return best;
}
/* 勧める強さ。先読みで得にならない物は勧めず、残った中では訓練の表の勝率の差(相手の腕ごと)を足して比べる */
let TRUST = 3;
const merit = (gain, known, k) => gain > (CHASE[k] ? -.5 : 0) ? gain + TRUST * known + (CHASE[k] ? .5 : 0) : -1;
/* いまの形が、訓練の10の状況のどれに近いか。どれでもなければ '' */
function caseNow(w, o, t) {
  const s = aimAt(o, t, 0), R = o.best, room = o.pos[1] - o.ground, u = scaleOf(w); if (inbound(w, o)) return 'msl';
  if (s.off > 1.5 && s.tail < .65 && s.r < 1900) return s.r < 480 * u && s.vc > 10 && s.off > 1.95 && s.off < 2.80 ? 'over' : o.V < o.Vs * 1.62 && s.r > 700 * u ? 'slow' : s.vc > 48 * u ? 'rush' : 'guns';
  if (s.off < 1.1 && s.tail > 1.3 && s.r < 1500 * u) return s.vc > 30 * u && PI - s.tail > .35 ? 'hot' : s.off > .22 && Math.abs(t.n) > 2 && s.vc < 25 ? 'lag' : '';
  if (o.V < o.Vs * 1.40 && s.tail > .8) return 'tired'; if (s.off > 1.9 && s.tail > 1.5 && s.r > 300) return o.V > R.vc * 1.12 ? 'pass' : room > 3200 && o.pos[1] - t.pos[1] > 260 ? 'high' : ''; return '';
}
/* 距離の物差し。2機の旋回半径が大きいほど、同じ状況でも間合いは広い */
const scaleOf = w => w.span || (w.span = clamp(.35 + .325 * (w.know.me.vs / w.know.me.ws + w.know.foe.vs / w.know.foe.ws) / 1000, .6, 1.12));
const tabOf = (w, o, t, k) => k ? DRILL_TAB[o.type + ':' + t.type]?.[k]?.[w.skill] : null, worth = r => r[2] / 100;      // 実戦で勧める時は、最後まで戦った勝率だけを見る
/* 表から見た、その機動の得。機動なしとの差(-1..1)。表のない組では 0 */
function prior(w, o, t, k, id) { const c = tabOf(w, o, t, k), r = c && c[DRILL[k].try.indexOf(id) + 1]; return r && DRILL[k].try.includes(id) ? worth(r) - worth(c[0]) : 0; }
/* 候補。追っている時は、訓練の表で相手の腕ごとに確かめた上位2つ。守りと互角の時は教本の条件に合う物から、表で勝率が下がる物を外す
   ミサイルは避けることが先なので、表で最も避けられた物を出す */
function choices(w, o, t, k) {
  const c = tabOf(w, o, t, k), both = r => r ? (r[0] + r[2]) / 200 : -1, top = c ? DRILL[k].try.map((id, i) => [id, both(c[i + 1])]).sort((a, b) => b[1] - a[1]) : [];
  if (k === 'msl') return [top.map(x => x[0]).find(id => id === 'break' || rehearse(o, t, id, 0).ok) || 'break'];
  return c && CHASE[k] ? top.filter(x => x[1] > both(c[0]) - .02 && x[0] !== 'break').slice(0, 2).map(x => x[0]) : suited(w, o, t).filter(id => prior(w, o, t, k || HOME[id], id) > -.06);
}
const CHASE = { hot: 1, lag: 1 }, HOME = { break: 'guns', barrel: 'rush', scissors: 'over', spiral: 'slow', hiyo: 'hot', loyo: 'lag', immel: 'pass', splits: 'high', extend: 'tired' };      // HOME: どの状況にも当たらない時に、表のどこを見るか
/* 教本の条件に合う機動の候補 */
function suited(w, o, t) {
  const s = aimAt(o, t, 0), room = o.pos[1] - o.ground, R = o.best, cross_ = PI - s.tail, c = [];
  if (s.off > 1.5 && s.tail < .65 && s.r < 1700) { if (s.r < 800 && s.vc > 25) c.push('scissors'); if (s.r < 800 && room > 2000) c.push('spiral'); if (s.vc > 45 && s.r < 900 && o.V > o.Vs * 1.8) c.push('barrel'); if (o.V > o.Vs * 1.5) c.push('break'); return c; }
  if (s.off < 1.1 && s.tail > 1.3 && s.r < 1600) { if (s.vc > 25 && s.r < 1200 && cross_ > .35) c.push('hiyo'); if (s.vc < 12 && s.off > .22 && Math.abs(t.n) > 2 && room > 1300 && s.r > 300) c.push('loyo'); }
  if (o.V < R.vs * .68 && s.tail > .8 && w.know.me.vmax > w.know.foe.vmax * .98) c.push('extend');      // 相手の方が速い時に離れようとすると、主導権を渡すだけになる
  if (s.off > 1.9 && s.tail > 1.5 && s.r > 400) { if (o.V > R.vc && Math.abs(o.f[1]) < .35) c.push('immel'); if (room > 2500 && Math.abs(o.f[1]) < .35) c.push('splits'); }
  return c;
}
/* id の機動をしたあと普通に追う場合の、9秒間の有利さ。id が空なら初めから追う。相手は、こちらを狙える時は追ってきて、それ以外は今の旋回を続ける */
function foresee(o, t, id) {
  const clone = a => ({ ...a, fit: { ...a.fit }, ai: {}, trace: [], move: null }), q = clone(o), e = clone(t), dt = 1 / 30, N = 270, hunts = aimAt(t, o, 0).off < .9; let m = id ? makeMove(q, e, id, 0) : null, sum = 0;
  if (id && id !== 'break' && id !== 'scissors' && !rehearse(o, t, id, 0).ok) return -99;
  for (let i = 0; i < N; i++) {
    let c = null; if (m) { c = flyMove(q, e, m, null, dt); if (!c) m = null; } const s = aimAt(q, e, 0), r = aimAt(e, q, 0);
    if (!c) c = { L: toward(q, s.r < 1300 ? s.a : s.dir, thrifty(q)), thr: holdSpeed(q, q.V, q.n), brake: s.vc > 60 && s.r < 500 ? 1 : 0 };
    const up = !m && saveFrom(q, .8); if (up) { c.L = up; c.top = null; }
    if (!e.ward) { const d = hunts ? { L: toward(e, r.r < 1300 ? r.a : r.dir, e.nAv), thr: holdSpeed(e, e.V, e.n) } : { L: mul(e.u, e.n), thr: e.thr }; const eu = saveFrom(e, .7); if (eu) d.L = eu; fly(q, c, dt, () => .5); fly(e, d, dt, () => .5); }
    else { fly(q, c, dt, () => .5); e.pos = mad(e.pos, e.f, e.V * dt); }                    // 任務の大きな機体はまっすぐ飛ぶだけ
    if (!q.alive) return -99; if (!e.alive) break;
    const near = s.r < 1800 ? 1 : 1800 / s.r; sum += dt * near * ((s.tail - s.off) / PI + (s.r < 850 && s.off < .22 && s.tail > .9 ? 1.2 * (1 - s.off / .22) : 0) - (s.r < 850 && r.off < .22 ? 1.4 * (1 - r.off / .22) : 0));
  }
  const E = a => a.pos[1] + a.V * a.V / (2 * G0); return sum + clamp((E(q) - E(e) - E(o) + E(t)) / 600, -1.5, 1.5) * 1.1;
}
