"""自由な対戦の画面の釦をでたらめに押した後、空、天気、機体、釦の出方が設定と合っているか。最後に出撃もしてみる
  python3 mash.py [種=1] [回数=12]"""
from hands import *
seed = int(sys.argv[1]) if len(sys.argv) > 1 else 1; rounds = int(sys.argv[2]) if len(sys.argv) > 2 else 12; R = random.Random(seed); BAD = []
CK = """(() => { const q = MAPS[prefs.map].wx, land = prefs.goal !== 'air', wx = land ? 'clear' : typeof q === 'string' ? q : 'own', L = []; if (page !== 'free') return ['다른 화면 ' + page]; if (hourNow !== prefs.hour) L.push('하늘 시각 ' + hourNow + '/' + prefs.hour); if (WX.S.name !== wx) L.push('날씨 ' + WX.S.name + '/' + wx); if (!land && PICK.S.map !== skyOf(prefs.map, prefs.hour)) L.push('하늘 ' + PICK.S.map + '/' + skyOf(prefs.map, prefs.hour)); if (!land && inDeck(prefs.map, prefs.alt)) L.push('구름 속 고도'); if (craft.me?.id !== prefs.me || craft.foe?.id !== prefs.foe) L.push('기체 ' + [craft.me?.id, prefs.me, craft.foe?.id, prefs.foe]); if ($('hgGo').disabled) L.push('출격이 잠김'); if (+$('mist').style.opacity > .02) L.push('구름이 남음 ' + $('mist').style.opacity); const vis = e => e.offsetWidth && getComputedStyle(e).visibility !== 'hidden'; if (!land && vis($('hgMaps')) === vis($('hgBay').querySelector('button:not([hidden])'))) L.push('두 줄이 겹침'); if ($('hgMap').querySelector('b').textContent !== $t('pick_m' + prefs.map)) L.push('맵 이름'); return L; })()"""
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CH, headless=True, args=ARGS); A = Phone(b); A.js("$('cvSolo').click(); $('cvFree').click(); 0"); A.until("page === 'free' && !$('hgGo').disabled"); n = 0
    for k in range(rounds):
        for i in range(R.randint(8, 22)):
            s = A.js("""(r => { const box = !$('hgRules').hidden ? $('hgRules') : $('hang'), skip = /^(hgHome|hgGo|train|frPaint)$/, L = [...box.querySelectorAll('button,li[role=button]')].filter(e => !e.disabled && !skip.test(e.id) && !e.classList.contains('more') && e.offsetWidth && getComputedStyle(e).visibility !== 'hidden'); const W = L.filter(e => e.closest('#hgMaps') || e.id === 'hgMap' || e.dataset.k === 'hour' || e.dataset.k === 'alt'), Q = r[0] < .5 && W.length ? W : L, e = Q[Math.floor(r[1] * Q.length)]; e.click(); return e.id || e.dataset.id || (e.dataset.k || '') + ':' + (e.dataset.v ?? e.className); })(%s)""" % json.dumps([R.random(), R.random()])); n += 1; A.wait(R.choice([0, 0, 15, 60, 140, 320, 700]))
        A.js("$('hgRules').hidden || $('hgRulesX').click(); 0")
        try: A.until("!$('hgGo').disabled && (PICK.S.on || prefs.goal !== 'air')", 30)
        except Exception: pass
        A.wait(3000); q = A.js(CK); note(k, n, '번 누름', A.js("[prefs.map, prefs.hour, prefs.alt, prefs.goal, prefs.me, prefs.foe, SOLO.S.side, SOLO.S.where].join(' ')"), q or '맞음'); BAD += q
    if A.js("page === 'free'"): A.js("document.querySelector('#hgGoal button[data-v=air]').click(); 0"); A.wait(3000); m = A.js("prefs.map"); A.js("$('hgGo').click(); 0"); A.until("mode === 'fight'", 30); A.wait(800); note('싸움', A.js("[fight.map, WX.S.name, hourNow, fight.me.type, fight.foe.type].join(' ')"), m)
    b.close()
done(BAD + A.errs)
