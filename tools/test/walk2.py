"""싸움 밖과 뒤의 화면: 임무 15개, 훈련, 시범, 결과, 리뷰, 둘이서.  python3 walk2.py <lang> <size> <무엇,...> [port] [글씨 하한]"""
import sys, json
src = open(__import__('os').path.join(__import__('os').path.dirname(__import__('os').path.abspath(__file__)), 'crawl.py'), encoding='utf8').read().split("L = Lab(W, H")[0]
lang_, size_, what = sys.argv[1], sys.argv[2], sys.argv[3].split(','); port_ = sys.argv[4] if len(sys.argv) > 4 else '8130'; small_ = sys.argv[5] if len(sys.argv) > 5 else '0'
sys.argv = ['x', lang_, size_, 'aim', '60', '0', port_, small_]; exec(src)
ST = dict(STORE); ST['dogfight-ops'] = {}; ST['dogfight-medals'] = {}
L = Lab(W, H, touch, dpr=1, store=ST, lang={'en': 'en-US', 'ko': 'ko-KR', 'ja': 'ja-JP'}[lang], url=f'http://127.0.0.1:{port}/index.html' + os.environ.get('Q', '')); spy(L); L.open(); L.wait(300); L.ev(SETUP); L.ev(SCAN); L.ev(f'window.TOUCHY = {str(touch).lower()}; window.DOMCHECK = min => ' + DOM.replace('(MIN)', '(min)') + '; 0')
B = []; n = f'{lang}_{size}_'
def see(name, js=None, ms=350, shot=True):
    if js: L.ev(js); L.wait(ms)
    B.extend(check(L, n + name, lang, small, shot=shot))
QUICK = "window.RAF ||= window.requestAnimationFrame; window.RR ||= renderer.render.bind(renderer); renderer.render = () => {}; 0"; SLOW = "renderer.render = window.RR; 0"
PAIR = "setPref('me', '%s'); setPref('foe', '%s'); 0" % tuple(os.environ.get('PAIR', 'f5e:mig21').split(':'))      # 훈련에서 볼 짝. 앞에서 모의전을 돌면 미사일 없는 짝이 남아, '미사일이 날아올 때'를 열 수 없다
def fightfor(sec, js=''): L.ev(f"{js}; FF({sec}); 0")
if 'duty' in what:
    L.ev("openOps()"); L.wait(1200)
    for i, k in enumerate(L.ev('OPS_LIST')):
        L.ev(f"pickDuty('{k}')"); L.wait(900 if i % 5 == 0 else 500); see('op_' + k, shot=i % 5 == 0)
if 'dutyrun' in what:
    for i, k in enumerate(L.ev('OPS_LIST')):
        L.ev(QUICK); L.ev("mode === 'menu' || toMenu(); 0"); L.wait(200); L.ev("openOps()"); L.wait(200); L.ev(f"pickDuty('{k}')"); L.until("!$('opGo').disabled", 60000); L.ev("launchDuty(); 0"); L.wait(300); see('dr_' + k + '_a', shot=i % 5 == 0)
        for t in range(5): L.ev("fight.over || FF(6); 0"); L.wait(120); see(f'dr_{k}_{t}', shot=False)
        L.ev("(() => { const w = fight; if (!w.over) { for (const o of w.us) if (o !== w.me) o.hp = 0; w.limit = w.t + .1; let i = 0; while (!w.over && i++ < 3000) FF(1/30); if (!w.over) { w.me.hp = 0; } } })(); 0"); L.wait(100); L.ev("(() => { let i = 0; while (mode === 'fight' && i++ < 900) FF(1/20); })(); 0"); L.wait(900); see('dr_' + k + '_end', shot=i % 3 == 0)
if 'free' in what:
    for i, q in enumerate(["{me:'f5e',foe:'mig21',size:'1x1',skill:'rookie',start:'tail'}", "{me:'f86',foe:'mig15',size:'2x2',skill:'vet',start:'front'}", "{me:'f16c',foe:'mig29',size:'2x4',skill:'vet',start:'front'}", "{me:'p51',foe:'yak9p',size:'1x1',skill:'vet',start:'tailed'}"]):
        L.ev(QUICK); L.ev("mode === 'menu' || toMenu(); 0"); L.wait(200); L.ev(f"GO({q})"); L.wait(200); L.ev("FF(5); 0"); L.wait(100); see(f'fr{i}_a'); L.ev("pause(true); 0"); L.wait(200); see(f'fr{i}_stop'); L.ev("pause(false); 0")
        for t in range(6): L.ev("fight.over || FF(7); 0"); L.wait(100); see(f'fr{i}_{t}', shot=False)
        L.ev(("for (const o of fight.them) o.hp = 0;" if i % 2 == 0 else "fight.me.hp = 0;") + " let i = 0; while (mode === 'fight' && i++ < 1500) FF(1/20); 0"); L.wait(1500); see(f'fr{i}_end'); L.ev("openReview?.()"); L.wait(700); see(f'fr{i}_rv')
        L.ev("(() => { for (const b of document.querySelectorAll('#rvCam button, #rvWhat button')) b.click(); })(); 0"); L.wait(200); see(f'fr{i}_rv2', shot=False); L.ev("mode === 'review' && closeReview(); 0"); L.wait(200)
if 'ground' in what:
    for i, gk in enumerate(('column', 'boats', 'guns', 'bridge')):
        L.ev(QUICK); L.ev("mode === 'menu' || toMenu(); 0"); L.wait(200); L.ev(f"goPage('free'); setPref('goal', '{gk}')"); L.wait(700); L.ev("$('hgGo').click(); 0"); L.until("mode === 'fight'", 60000); L.ev("FF(3); 0"); L.wait(100); see(f'gr_{gk}_a')
        for t in range(6): L.ev("fight.over || FF(6); 0"); L.wait(100); see(f'gr_{gk}_{t}', shot=False)
        L.ev("(() => { fight.limit = fight.t + .1; let i = 0; while (mode === 'fight' && i++ < 1500) FF(1/20); if (mode === 'fight') { fight.me.hp = 0; i = 0; while (mode === 'fight' && i++ < 900) FF(1/20); } })(); 0"); L.wait(700); see(f'gr_{gk}_end')
    L.ev("setPref('goal', 'air'); 0")
if 'drill' in what:
    L.ev(QUICK); L.ev("mode === 'menu' || toMenu(); 0"); L.wait(200); L.ev(PAIR); L.ev("openDrill()"); L.wait(1500); see('dz_first'); ids = L.ev("Object.keys(DRILL)"); print('drills', ids)
    KIND = lambda k: f"(() => {{ const v = DRILL['{k}'].pair ? 'pair' : 'solo', b = [...document.querySelectorAll('#dzKind button')].find(b => b.dataset.v === v); b && b.click(); }})(); 0"      # 편대 の場面は、欄を切り替えた時に僚機を読む
    for i, k in enumerate(ids):
        L.ev(KIND(k)); L.wait(500)
        for skill in ('rookie', 'vet'):
            L.ev(f"prefs.skill = '{skill}'; showCase('{k}'); 0"); L.wait(250); see(f'dz_{k}_{skill}', shot=i % 4 == 0 and skill == 'rookie')
if 'try' in what:
    L.ev(QUICK); L.ev("mode === 'menu' || toMenu(); 0"); L.wait(200); L.ev(PAIR); L.ev("openDrill()"); L.wait(1200)
    for i, k in enumerate(L.ev("Object.keys(DRILL)")):
        L.ev("mode === 'drill' || toMenu(); 0"); L.wait(150); L.ev("mode === 'drill' || openDrill(); 0"); L.wait(500); L.ev(f"(() => {{ const v = DRILL['{k}'].pair ? 'pair' : 'solo', b = [...document.querySelectorAll('#dzKind button')].find(b => b.dataset.v === v); b && b.click(); }})(); 0"); L.wait(400)
        L.ev(f"showCase('{k}'); 0"); L.wait(200); L.ev("$('dzGo').click(); 0"); L.wait(700); see(f'try_{k}_demo', shot=i % 5 == 0)
        for t in range(4): L.ev("$('dmNext')?.offsetParent && $('dmNext').click(); 0"); L.wait(160); see(f'try_{k}_demo{t}', shot=False)
        L.ev("mode === 'demo' && $('dmGo').click(); 0"); L.wait(400); L.ev("if (mode === 'fight') FF(1); 0"); L.wait(100); see(f'try_{k}_wait', shot=i % 5 == 0); L.ev("if (mode === 'fight') { doMove(bandList()[0].id); FF(9); let i = 0; while (mode === 'fight' && i++ < 900) FF(1/20); } 0"); L.wait(700); see(f'try_{k}_done', shot=i % 5 == 0); L.ev("mode === 'fight' && quitCase(); 0"); L.wait(300)
if 'meet' in what:
    L.ev(QUICK); L.ev("mode === 'menu' || toMenu(); 0"); L.wait(200); L.ev("MEET.own.duo = 0; MEET.open(); 0"); L.wait(1500); see('mt_a'); L.ev("(() => { for (const b of $('mtMode').children) b.click(); })(); 0"); L.wait(500); see('mt_b')
    for k, sel in (('call', 'li.me'), ('rule', '#mtHow')): L.ev(f"document.querySelector('{sel}').click(); 0"); L.wait(300); see(f'mt_{k}'); L.ev(f"document.querySelector('#mt{k.capitalize()} header button').click(); 0"); L.wait(200)
    for i in range(6): L.ev(f"$('mtMap').children[{i}].click(); $('mtEra').children[{i % 3}].click(); 0"); L.wait(900); see(f'mt_map{i}', shot=i in (2, 4))
    L.ev("$('mtEra').children[1].click(); 0")
    for k in range(L.ev("$('mtMode').children.length")):
        L.ev(f"$('mtMode').children[{k}].click(); 0"); L.wait(400); see(f'mt_{k}'); L.ev("$('mtSpar').click(); 0"); L.until("$('meet').classList.contains('ride') && !PICKUI.busy"); L.wait(900); see(f'mt_{k}_ride')
        for i in range(L.ev("[...document.querySelectorAll('#mtBay button')].filter(b => !b.hidden).length")): L.ev(f"[...document.querySelectorAll('#mtBay button')].filter(b => !b.hidden)[{i}].click(); 0"); L.wait(260); see(f'mt_{k}_r{i}', shot=i == 0)
        L.ev("$('mtPaint').click(); 0"); L.wait(300); see(f'mt_{k}_coat', shot=k == 0)
        for i in range(L.ev("$('mtCoats').children.length")): L.ev(f"$('mtCoats').children[{i}].click(); 0"); L.wait(200); see(f'mt_{k}_c{i}', shot=k == 0 and i == 7)
        L.ev("$('mtCoats').children[0].click(); $('mtPaint').click(); 0"); L.wait(300)
        L.ev("$('mtGo').click(); 0"); L.until("mode === 'fight' && !!fight", 30000); L.wait(1500); see(f'mt_{k}_in')
        for t in range(5): L.wait(1500); see(f'mt_{k}_{t}', shot=t in (0, 3))
        L.ev("pause(true); 0"); L.wait(200); see(f'mt_{k}_sheet'); L.ev("$('leave').click(); $('leave').click(); 0"); L.wait(900); see(f'mt_{k}_left')
tell(B, 160); print('errors', L.errs[:8]); L.close()
