"""自由な対戦の地図を全部。地図を足したり直したりした後に回す
  python3 maps.py [fight leave start]      絵は mw_*.jpg
  fight  地図を選ぶ → 出撃 → 結果 → もう一度 → 機体選びへ戻る。空、天気、高さ、始まる場所が選んだ地図のものか
  leave  嵐の地図のまま、地上攻撃、訓練、塗装、表紙、連続出撃へ行って戻る。天気が付いてこないか
  start  どの地図、どの高さ、どの並びで始めても、山や雲の中から始まらないか(数だけ)"""
from hands import *
PART = sys.argv[1:] or ['fight', 'leave', 'start']; BAD = []
def ok(c, w, more=''): note('확인' if c else '틀림', w, more); c or BAD.append(w)
JS = r"""async () => {
  goPage('free'); await new Promise(r => setTimeout(r, 500)); const out = [], sum = {};
  for (let m = 0; m < MAPS.length; m++) { FREE.place(m); await new Promise(r => setTimeout(r, 60)); const q = MAPS[m].wx; if (WX.S.name !== (typeof q === 'string' ? q : 'own')) WX.set(q); await new Promise(r => setTimeout(r, 400));
    for (const alt of RULES_ALT) { if (inDeck(m, alt)) continue; for (const size of Object.keys(SIZES)) for (const start of ['front', 'behind', 'ahead']) for (const [me, foe] of BAY.filter((x, i) => AIRCRAFT[x].side === 'rok' && (i < 2 || x === 'f16c')).map(x => [x, RIVAL[x]])) for (const at of MAPS[m].spots) for (let s = 1; s <= 3; s++) {
      const [us, them] = SIZES[size], w = newFight({ us, them, me, foe, skill: 'vet', start, alt, arms: true, assist: false, seed: s * 7919 + 13, at }); clearStart(w);
      let low = 1e9, wet = 0; for (const o of w.all) for (let t = 0; t <= 8; t += .5) { const p = add(o.pos, mul(o.f, o.V * t)); low = Math.min(low, p[1] - Math.max(0, groundAt(p[0], p[2]))); if (t <= 3 && clouds.inside(p) > .3) wet++; }
      const k = [m, alt].join(); const e = sum[k] ||= { low: 1e9, wet: 0, n: 0, y0: 1e9, y1: 0 }; e.low = Math.min(e.low, low); e.wet = Math.max(e.wet, wet); e.n++; e.y0 = Math.min(e.y0, w.me.pos[1]); e.y1 = Math.max(e.y1, w.me.pos[1]); if (low < 150) out.push([m, alt, size, start, me, at.join('/'), s, Math.round(low)].join(' ')); } } }
  return [Object.entries(sum).map(([k, e]) => `맵,고도 ${k}: 시작 높이 ${Math.round(e.y0)}-${Math.round(e.y1)}m, 땅과 가장 가까운 거리 ${Math.round(e.low)}m, 구름 속 ${e.wet}, ${e.n}번`), out.length, out.slice(0, 12)]; }"""
F = "({ mode, page, map: prefs.map, hour: prefs.hour, now: hourNow, alt: prefs.alt, wx: WX.S.name, sky: PICK.S.map, on: PICK.S.on, hang: !$('hang').hidden, where: SOLO.S.where, end: !$('end').hidden, w: fight ? { map: fight.map, alt: fight.alt, y: Math.round(fight.me.pos[1]), at: [Math.round(fight.me.pos[0]), Math.round(fight.me.pos[2])], t: Math.round(fight.t * 10) / 10, n: fight.all.length, over: !!fight.over } : null, say: $('hgSay').textContent, tell: $('hgTell').textContent })"
NEAR = "(() => { const s = MAPS[%d].spots; return Math.min(...s.map(q => Math.hypot(fight.me.pos[0] - q[0], fight.me.pos[2] - q[1]))); })()"
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CH, headless=True, args=ARGS); A = Phone(b); f = lambda: A.js(F)
    WANT = A.js("MAPS.map((m, i) => [typeof m.wx === 'string' ? m.wx : 'own', m.hour, MAP_ALT[i]])")
    A.tap('#cvSolo'); A.wait(500); A.tap('#cvFree'); A.until("page === 'free' && !$('hgGo').disabled"); A.wait(900); q = f(); ok(q['map'] == 0 and q['wx'] == 'clear' and not q['where'], '처음에는 한산도', q)
    A.js("Object.assign(prefs, { size: '2x2', skill: 'vet' }); savePrefs(); showPrefs(); 0")
    if 'fight' in PART:
        for m in range(1, len(WANT)):
            wx, hr, al = WANT[m]; A.tap('#hgMap'); A.wait(400); ok(f()['where'], f'{m} 맵 줄이 열림'); A.tap(f'#hgMaps button[data-v="{m}"]'); A.wait(1900); q = f(); ok((q['map'], q['hour'], q['now'], q['alt'], q['wx'], q['sky']) == (m, hr, hr, al, wx, m), f'{m} 고르면 하늘과 조건이 바뀜', q)
            A.tap('#hgGo'); A.until("mode === 'fight'", 30); A.wait(200); d = A.js(NEAR % m); q = f(); ok(q['w']['map'] == m and q['wx'] == wx and q['now'] == hr and not q['on'] and d < 4200 and abs(q['w']['y'] - al) < 420, f'{m} 고른 맵에서 시작', (q['w'], q['wx'], q['now'], round(d))); A.until("fight.t > 3", 60); A.shot(f'mw_{m}_fight')
            A.js("(() => { const w = fight; w.me.hp = 100; for (const o of w.them) if (o.alive) { o.hp = 0; o.alive = false; o.why = 'blast'; o.hitBy = { by: w.me, how: 'gun', t: w.t }; } })()"); A.until("mode === 'end' && !$('end').hidden", 90); A.wait(1200); q = f(); ok(q['wx'] == wx and q['now'] == hr, f'{m} 결과 화면도 같은 하늘', (q['wx'], q['now'])); A.shot(f'mw_{m}_end')
            A.tap('#again'); A.until("mode === 'fight' && fight.t < 2", 30); q = f(); ok(q['w']['map'] == m and q['wx'] == wx and A.js(NEAR % m) < 4200, f'{m} 다시 해도 같은 맵', q['w']); A.wait(900)
            A.tap('#hold'); A.wait(500); A.tap('#leave'); A.until("mode === 'menu' && page === 'free'", 30); A.wait(1500); q = f(); ok(q['hang'] and q['map'] == m and q['wx'] == wx and q['sky'] == m and not q['where'], f'{m} 돌아오면 고른 맵 그대로', q)
    if 'leave' in PART:
        def storm():
            A.js("FREE.place(0); FREE.place(5); 0"); A.wait(1900); q = f(); ok(q['wx'] == 'storm' and q['page'] == 'free', '폭풍으로', (q['wx'], q['page'], q['say']))
        storm(); A.tap('#hgGoal button[data-v=column]'); A.wait(1500); q = f(); ok(q['wx'] == 'clear' and not q['on'] and q['now'] == q['hour'], '지상 공격은 맑음', q); A.shot('mw_land'); A.tap('#hgGo'); A.until("mode === 'fight'", 30); A.wait(600); ok(f()['wx'] == 'clear', '지상 공격도 맑은 데서'); A.js('toMenu(); 0'); A.wait(1300); A.tap('#hgGoal button[data-v=air]'); A.wait(1600); q = f(); ok(q['wx'] == 'storm' and q['on'] and q['map'] == 5, '공중전으로 돌아오면 폭풍', (q['wx'], q['map']))
        A.tap('#train'); A.until("mode === 'drill'", 40); A.wait(600); ok(f()['wx'] == 'clear', '훈련은 맑음', f()['wx']); A.shot('mw_drill'); A.js("$('dzBack').click(); 0"); A.wait(2200); q = f(); ok(q['page'] == 'free' and q['wx'] == 'storm' and q['on'], '훈련에서 돌아오면 폭풍', (q['wx'], q['page']))
        A.tap('#frPaint'); A.until("page === 'paint'"); A.wait(1200); q = f(); ok(q['wx'] == 'clear', '도색은 맑음', q['wx']); A.shot('mw_paint'); A.tap('#ptHome'); A.until("page === 'free'"); A.wait(1800); q = f(); ok(q['wx'] == 'storm' and q['on'], '도색에서 돌아오면 폭풍', q['wx'])
        A.tap('#hgHome'); A.until("page === 'cover'"); A.wait(1500); q = f(); ok(q['wx'] == 'clear' and q['now'] == 'dusk', '표지는 맑은 노을', q); A.shot('mw_cover')
        A.js("$('cvSolo').click(); 0"); A.wait(500); A.tap('#cvRun'); A.until("mode === 'fight' || !$('hang').hidden", 60); A.wait(1500); q = f(); ok(q['wx'] == 'clear', '연속 출격은 맑음', (q['mode'], q['wx'], q['hang'], q['now'])); A.js("toMenu(); 0"); A.wait(1500)
        A.js("goPage('free'); 0"); A.wait(1800); q = f(); ok(q['wx'] == 'storm' and q['map'] == 5 and q['hour'] == 'late', '다시 열면 폭풍', q)
        A.g.reload(wait_until='domcontentloaded'); A.g.wait_for_function(READY, timeout=240000); A.js(DARK); q = f(); ok(q['map'] == 5 and q['wx'] == 'clear', '새로 고쳐도 맵을 기억', q); A.js("$('cvSolo').click(); 0"); A.wait(400); A.tap('#cvFree'); A.until("page === 'free' && !$('hgGo').disabled"); A.wait(1500); q = f(); ok(q['wx'] == 'storm' and q['sky'] == 5, '열면 폭풍', q)
    if 'start' in PART:
        A.js("toMenu(); window.RULES_ALT = [600, 1500, 3000, 6000]; 0"); r = A.js(JS); print('\n'.join(r[0])); ok(not r[1], f'낮은 자리에서 시작하는 경우 {r[1]}', r[2])
    b.close()
done(BAD + A.bad + A.errs)
