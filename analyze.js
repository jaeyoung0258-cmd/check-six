'use strict';
/* ==================================================================
   戦闘リビューの分析。記録だけを読んで、主導権の移り変わり・転機・各場面の良し悪しを文にする
   画面には依存しない。機体名は母音で終わる読みなので、助詞は 가/를/는/와 で固定
   有利さ adv = (相手から見た自分の角度 − 自分から見た相手の角度) / π。+1 = 真後ろを取った、−1 = 取られた
   ================================================================== */
const mmss = t => `${Math.floor(Math.max(0, t) / 60)}:${String(Math.floor(Math.max(0, t) % 60)).padStart(2, '0')}`;
const deg = a => Math.round(a * 180 / Math.PI);
const FIX = {                                  // 外れた理由ごとの、次の撃ち方
  flare: $t('analyze_1'), gimbal: $t('analyze_2'), rate: $t('analyze_2'),
  cold: $t('analyze_3'), slow: $t('analyze_4'), turn: $t('analyze_5'), ground: $t('analyze_6'), past: $t('analyze_7'),
  notch: $t('analyze_130'), chaff: $t('analyze_131'), link: $t('analyze_132'), gone: ''      // ここからはレーダーミサイル
};
/* 撃ち方と避け方の言葉。自分の弾が外れた時の次の撃ち方、飛んできた弾が外れた訳、当たった時の避け方。避け方は、ミサイルの種類で違う(レーダー、切り返しで外す頃の物、フレアの効く物)。最後の物だけは、呼ぶ側で決める */
const nextShot = m => m.tail0 > 1.5 && !m.K.front && !m.K.radar ? $t('analyze_59') : FIX[m.why] ?? FIX.past;
const shookBy = m => ({ flare: $t('analyze_68'), chaff: $t('analyze_126'), notch: $t('analyze_127') })[m.why] || $t('analyze_69');
const evadeTip = m => m.K.radar ? $t('analyze_128') : m.K.balk ? $t('analyze_129') : '';

const TURN = n => n.k === 'won' ? n.back ? $t('analyze_8') : $t('analyze_9') : n.k === 'lost' ? n.back ? $t('analyze_10') : $t('analyze_11') : n.k === 'fox' ? n.side === 'foe' ? $t('analyze_12', n.m.K.name) : $t('analyze_13', n.m.K.name) : n.side === 'foe' ? $t('analyze_14') : $t('analyze_15');      // 転機の一文
function analyze(w, U) {
  if (w.team) return analyzeTeam(w, U);
  const L = w.log, { me, foe } = w, B = foe.p.name, notes = [], last = L.length - 1, T1 = w.over ? w.over.t : w.t; if (last < 5) return { sum: '', notes: [], tips: [], rows: [], adv: [], state: [], T1 };
  const at = t => L[Math.max(0, Math.min(last, Math.round(t * 10)))], cut = (a, b) => { const q = L.filter(l => l.t >= a && l.t <= b); return q.length ? q : [at(a)]; };
  const mean = (a, f) => a.reduce((x, l) => x + f(l), 0) / a.length, top = (a, f) => a.reduce((x, l) => Math.max(x, f(l)), -1e9), low = (a, f) => a.reduce((x, l) => Math.min(x, f(l)), 1e9);
  const E = (h, V) => h + V * V / (2 * G0), Em = l => E(l.h, l.V), Ee = l => E(l.eh, l.eV), rate = (n, V) => deg(G0 * Math.sqrt(Math.max(0, n * n - 1)) / Math.max(60, V)), add_ = (t, k, head, body, o = {}) => notes.push({ t, k, head, body, side: 'me', w: 5, ...o });
  const sm = l => U.spd(l.V, l.h), se = l => U.spd(l.eV, l.eh), drop = (a, b, foeSide) => foeSide ? `${U.num(a.eV, a.eh)}→${U.spd(b.eV, b.eh)}` : `${U.num(a.V, a.h)}→${U.spd(b.V, b.h)}`;

  // 有利さの流れ(1.4秒の移動平均)を、有利・不利の区間に分ける。1.5秒に満たない区間は数えない
  const raw = L.map(l => (l.tail - l.off) / Math.PI), adv = raw.map((_, i) => { let s = 0, n = 0; for (let j = Math.max(0, i - 7); j <= Math.min(last, i + 7); j++) { s += raw[j]; n++; } return s / n; });
  const hot0 = w.pass || 0, state = adv.map((a, i) => L[i].t < hot0 + .5 || L[i].d > 3200 ? 0 : a > .28 ? 1 : a < -.28 ? -1 : 0); let seg = [];
  for (let i = 0; i <= last; i++) { const s = seg[seg.length - 1]; if (s && s.k === state[i]) s.b = i; else seg.push({ k: state[i], a: i, b: i }); }
  seg = seg.filter(s => s.k && s.b - s.a >= 15).reduce((o, s) => { const p = o[o.length - 1]; if (p && p.k === s.k) p.b = s.b; else o.push({ ...s }); return o; }, []);
  const held = k => state.filter(s => s === k).length / 10, moves = w.events.filter(e => e.k === 'move' && e.b);

  // 初めのすれ違い
  if (w.pass) { const l = at(w.pass), d = Em(l) - Ee(l); add_(w.pass, 'merge', $t('analyze_16'), $t('analyze_20', sm(l), U.alt(l.h), se(l), U.alt(l.eh), Math.abs(d) < 150 ? $t('analyze_17') : d > 0 ? $t('analyze_18', U.alt(d)) : $t('analyze_19', U.alt(-d))), { side: 'both', w: 4 }); }

  // 主導権が移った場面と、その理由
  seg.forEach((s, i) => {
    const prev = seg[i - 1], t = L[s.a].t, t0 = Math.max(hot0, prev ? Math.max(L[prev.b].t - 2, t - 7) : t - 6), q = cut(t0, t), a = q[0], b = q[q.length - 1], near = low(q, l => l.d), chaser = q.filter(l => l.off < .9 && l.tail > 1.3 && l.d < 750), fast = chaser.length ? top(chaser, l => l.vc) : 0, passed = top(q, l => l.vc), n = mean(q, l => Math.abs(l.n)), en = mean(q, l => Math.abs(l.en)), wm = Math.round(mean(q, l => rate(l.n, l.V))), we = Math.round(mean(q, l => rate(l.en, l.eV)));
    const mv = moves.filter(e => e.t < t && e.t1 > t0 - 1 && e.t1 - e.t > 1).pop(), rates = wm && we ? ` ${$t('analyze_21', wm, we)}` : '';
    if (s.k < 0) {
      const past = prev && prev.k > 0 && near < 520 && fast > 35, [why, fix] = past ? [$t('analyze_22', U.num(fast), U.name()), $t('analyze_23')]
        : b.V < b.mvs * .80 && a.V - b.V > 12 ? [$t('analyze_24', drop(a, b)), $t('analyze_25')]
        : b.eh - b.h > 260 && b.eh - b.h > a.eh - a.h + 120 ? [$t('analyze_26', U.alt(b.eh - b.h)), $t('analyze_27')]
        : n < 1.9 ? [$t('analyze_28'), $t('analyze_29')] : [$t('analyze_30', rates), wm < we ? $t('analyze_31') : ''];
      add_(t, 'lost', prev ? $t('analyze_32') : $t('analyze_33'), why, { fix, w: 7, side: 'foe', seg: s, back: !!prev, past });
    } else {
      const why = mv ? $t('analyze_36', MOVE[mv.id].name, deg(mv.a.off), deg(mv.b.off))
        : prev && prev.k < 0 && near < 520 && passed > 30 && b.off < 1.2 ? $t('analyze_37') : b.eV < b.evs2 * .80 && a.eV - b.eV > 12 ? $t('analyze_38', B, drop(a, b, 1))
        : a.h - a.eh > 260 ? $t('analyze_39', U.alt(a.h - a.eh)) : en < 1.9 ? $t('analyze_40') : $t('analyze_41', rates);
      add_(t, 'won', prev ? $t('analyze_42') : $t('analyze_43'), why, { w: 7, seg: s, back: !!prev });
    }
  });

  // ミサイル
  for (const e of w.events) if (e.k === 'fox') {
    const m = e.m, hit = m.dmg >= 3, k = m.K, pos = `${U.dist(m.r0)}, ${e.by === 'me' ? $t('analyze_44') : $t('analyze_45')} ${m.tail0 < .7 ? $t('analyze_46') : m.tail0 < 1.3 ? $t('analyze_47') : m.tail0 < 2.2 ? $t('analyze_48') : $t('analyze_49')}`, d = dodged(w, m), over = m.live && w.over;
    if (e.by === 'me') add_(m.at, 'fox', $t('analyze_53', k.name, hit ? $t('analyze_50') : over ? $t('analyze_51') : $t('analyze_52')), $t('analyze_58', pos, hit ? m.dmg >= 60 ? $t('analyze_54') : $t('analyze_56', d.flares ? $t('analyze_55') : '', Math.round(m.dmg)) : over ? $t('analyze_57') : `${WHY_LOST[m.why] || WHY_LOST.past}.`), { w: 8, fix: hit || over ? '' : nextShot(m), m });
    else { const q = cut(m.at, m.end ?? T1), g = q.find(l => l.n > me.p.tol * .7), f = w.events.find(x => x.k === 'flare' && x.by === 'me' && x.t >= m.at - .3 && x.t <= (m.end ?? T1)), act = [g && $t('analyze_60', Math.max(.1, g.t - m.at).toFixed(1)), f && $t(k.radar ? 'analyze_125' : 'analyze_61', Math.max(.1, f.t - m.at).toFixed(1))].filter(Boolean).join(', ');
      add_(m.at, 'fox', $t('analyze_65', k.name, hit ? $t('analyze_62') : over ? $t('analyze_63') : $t('analyze_64')), $t('analyze_70', pos, act ? act + '. ' : $t('analyze_66'), hit ? $t('analyze_67', Math.min(100, Math.round(m.dmg))) : over ? '' : shookBy(m)).trim(), { side: 'foe', w: 8, fix: !hit ? '' : evadeTip(m) ? evadeTip(m) : !f && me.p && sows(me.type) ? $t('analyze_71') : d.early ? $t('analyze_124') : !g ? $t('analyze_72') : m.r0 < 900 ? $t('analyze_73') : '', m }); }
  }

  // 機関砲。4秒以内に続けて撃った分は1つにまとめる
  for (const side of ['me', 'foe']) {
    const G = []; for (const e of w.events) if (e.k === 'gun' && e.by === side) { const p = G[G.length - 1]; if (p && e.t - p.t1 < 4) { p.t1 = e.t1; p.n += e.n; p.hits += e.hits; p.dmg += e.dmg; } else G.push({ ...e }); }
    for (const g of G) if (g.hits) { const l = at((g.t + g.t1) / 2), mine = side === 'me'; add_(g.t, 'gun', mine ? $t('analyze_74', g.hits) : $t('analyze_75', g.hits), $t('analyze_76', U.dist(l.d), g.n, g.hits, Math.min(100, Math.round(g.dmg))), { side, w: 5 + Math.min(2, g.dmg / 40), dmg: g.dmg }); }
  }

  // 機動の結果
  for (const e of moves) if (e.t1 - e.t > .9) {
    const a = e.a, b = e.b, M = MOVE[e.id], gain = (b.tail - b.off - a.tail + a.off) / Math.PI, dE = b.E - a.E, dV = U.num(b.V, b.h) - U.num(a.V, a.h), hurt = w.hitLog.some(h => h.by === 'foe' && h.t >= e.t && h.t <= e.t1 + .5), spd = $t('analyze_77', dV >= 0 ? '+' : '', dV, U.name()), cutShort = e.end === 'hand' && e.t1 - e.t < 2;
    const under = a.tail < .8, kept = !under && b.off < .42 && b.tail > 1.6, flatly = Math.abs(b.h - a.h) < 25;
    const ok = e.id === 'extend' ? b.V > a.V + 8 : e.id === 'splits' || e.id === 'immel' ? gain > .1 || b.off < a.off - .7 : gain > .15 || (under && b.tail > a.tail + .4);
    add_(e.t, 'move', `${M.name}${e.end === 'stall' ? $t('analyze_78') : cutShort ? $t('analyze_79') : ok ? $t('analyze_80') : kept ? $t('analyze_81') : $t('analyze_82')}`, $t('analyze_86', (e.t1 - e.t).toFixed(1), deg(a.off), deg(b.off), spd, flatly ? $t('analyze_83') : $t('analyze_84', b.h >= a.h ? '+' : '−', U.alt(Math.abs(b.h - a.h))), hurt ? $t('analyze_85') : ''), { w: 5, fix: ok || kept || cutShort ? '' : $t('analyze_87', M.use) });
  }

  // 失速、撃てたのに撃たなかった場面
  let was = 0; for (const l of L) { if (l.st && !was) add_(l.t, 'stall', $t('analyze_88'), $t('analyze_89', sm(l)), { w: 6, side: 'foe', fix: $t('analyze_90') }); was = l.st; }
  const miss = []; { let run = null; for (const l of L) { const ok = l.t > hot0 + .5 && l.d < 750 && l.er < 1.3 / Math.max(60, l.d) + .003 && !l.fire && w.over?.t - l.t > .4; if (ok) { if (run) run.b = l.t; else run = { a: l.t, b: l.t, d: l.d }; } else if (run && l.t - run.b > .3) { if (run.b - run.a >= .5) miss.push(run); run = null; } } if (run && run.b - run.a >= .5) miss.push(run); }
  for (const r of miss.slice(0, 3)) add_(r.a, 'chance', $t('analyze_91'), $t('analyze_92', U.dist(r.d), (r.b - r.a + .1).toFixed(1)), { w: 5.5 });

  // 決着と転機
  const [head, why] = w.over ? explain(w, U) : ['', ''], end = { t: T1, k: 'end', head, body: why, side: w.over?.win ? 'me' : w.over?.lose ? 'foe' : 'both', w: 10 }; notes.push(end);
  const sign = w.over?.win ? 1 : w.over?.lose ? -1 : 0, blown = sign > 0 ? foe.blown : sign < 0 ? me.blown : null;
  let key = blown ? notes.find(n => n.m === blown.m) : null; // 主導権を取った場面が転機と言えるのは、それが決着まで続いた時だけ
  if (!key && sign) { const s = notes.filter(n => n.k === (sign > 0 ? 'won' : 'lost')).pop(), rest = s ? state.slice(s.seg.a) : []; if (s && (T1 - s.t < 25 || rest.filter(k => k === sign).length > rest.length * .5)) key = s; } if (!key && sign) key = notes.filter(n => n.k === 'gun' && n.side === (sign > 0 ? 'me' : 'foe')).sort((a, b) => b.dmg - a.dmg)[0]; if (key) { key.big = true; key.w = 9.5; }

  // 多すぎると読めないので、重い順に12個まで。近い時刻に同じ種類が続く時は重い方だけ残す
  notes.sort((a, b) => b.w - a.w); const keep = []; for (const n of notes) { if (keep.length >= 12) break; if (n.k !== 'end' && keep.some(k => k.k === n.k && Math.abs(k.t - n.t) < 2.5 && n.k !== 'fox')) continue; keep.push(n); } keep.sort((a, b) => a.t - b.t || a.w - b.w);

  // 数字の比較
  const H = L.filter(l => l.t >= hot0), avg = f => mean(H.length ? H : L, f), fox = by => w.events.filter(e => e.k === 'fox' && e.by === by), hits = by => fox(by).filter(e => e.m.dmg >= 3).length, acc = o => o.fired ? `${o.hits}/${o.fired} (${(100 * o.hits / o.fired).toFixed(o.hits / o.fired < .1 ? 1 : 0)}%)` : $t('analyze_93');
  const rows = [[$t('analyze_94'), $t('analyze_95', Math.round(held(1))), $t('analyze_95', Math.round(held(-1)))], [$t('analyze_96'), U.spd(avg(l => l.V), avg(l => l.h)), U.spd(avg(l => l.eV), avg(l => l.eh))], [$t('analyze_97'), U.alt(avg(l => l.h)), U.alt(avg(l => l.eh))], [$t('analyze_98'), top(L, l => l.n).toFixed(1), top(L, l => l.en).toFixed(1)], [$t('analyze_99'), acc(me), acc(foe)]];
  if (me.msl || foe.msl) rows.push([$t('analyze_100'), me.msl ? `${hits('me')}/${fox('me').length}` : $t('analyze_93'), foe.msl ? `${hits('foe')}/${fox('foe').length}` : $t('analyze_93')]);

  // 次の試合への助言。はっきりした物から3つまで
  const tips = [], slow = H.filter(l => l.V < l.mvs * .78).length / Math.max(1, H.length), dE = avg(l => Em(l) - Ee(l)), shots = w.events.filter(e => e.k === 'gun' && e.by === 'me'), far = shots.length ? shots.reduce((s, e) => s + at((e.t + e.t1) / 2).d * e.n, 0) / Math.max(1, shots.reduce((s, e) => s + e.n, 0)) : 0, back = held(-1), stalls = notes.filter(n => n.k === 'stall').length, rush = notes.filter(n => n.k === 'lost' && n.past).length, badFox = fox('me').filter(e => !(e.m.dmg >= 3) && !e.m.live), stung_ = fox('foe').filter(e => e.m.dmg >= 3).map(e => e.m), hard = stung_.find(m => evadeTip(m)), bare = stung_.filter(m => !evadeTip(m) && !dodged(w, m).flares).length, vs = U.spd(mean(H.length ? H : L, l => l.mvs) * .78, avg(l => l.h));
  const tip = (v, s, good) => tips.push([v, s, !!good]);
  if (stalls) tip(9, $t('analyze_101', stalls));
  if (hard) tip(8.6, evadeTip(hard)); if (bare && sows(me.type)) tip(8.5, $t('analyze_102'));
  if (stung_.some(m => !evadeTip(m) && dodged(w, m).early)) tip(8.4, $t('analyze_124'));
  if (slow > .34 && !w.over?.win) tip(8, $t('analyze_103', Math.round(slow * 100), vs));
  if (rush) tip(7.5, $t('analyze_104', rush));
  if (miss.length > 1) tip(7, $t('analyze_105', miss.length));
  if (shots.length && me.fired > 60 && far > 620 && me.hits / me.fired < .06) tip(6.5, $t('analyze_106', U.dist(far), U.dist(400)));
  if (badFox.length && !hits('me')) tip(6, $t('analyze_107'));
  if (back > 15 && back > held(1)) tip(5.5, $t('analyze_108', Math.round(back), U.dist(1000)));
  if (w.over?.win && held(1) > held(-1) + 5) tip(3, $t('analyze_109', Math.round(held(1))), 1); if (w.over?.win && dE > 200) tip(2.5, $t('analyze_110', U.alt(dE)), 1);
  if (!tips.length && dE < -250) tip(2, $t('analyze_111', U.alt(-dE))); if (!tips.length) tip(1, w.over?.win ? $t('analyze_112') : $t('analyze_113'));
  tips.sort((a, b) => b[0] - a[0]);

  const sum = $t('analyze_115', mmss(T1), Math.round(held(1)), Math.round(held(-1)), key ? ` ${$t('analyze_114', mmss(key.t), TURN(key))}` : '');
  return { head, sum, notes: keep, tips: tips.slice(0, 3).map(t => ({ s: t[1], good: t[2] })), rows, adv, state, T1 };
}
const WHY_LOST = { flare: $t('analyze_116'), gimbal: $t('analyze_117'), rate: $t('analyze_118'), cold: $t('analyze_119'), ground: $t('analyze_120'), slow: $t('analyze_121'), turn: $t('analyze_122'), past: $t('analyze_123'), notch: $t('analyze_133'), chaff: $t('analyze_134'), link: $t('analyze_135'), gone: $t('analyze_136') };
