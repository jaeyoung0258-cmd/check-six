"""公開の前に、携帯で触ってもらう版を1つのフォルダにまとめる。まとめた後、そのまま開いて足りないファイルや間違いがないかも見る
  python3 trial.py [置く所=work/trial]      絵は trial_*.jpg
claude.ai の非公開アーティファクトに載せるための形。1度に送れるのは256個までなので、スクリプトは code.json、機体と音と勲章と字は .bin にまとめる
中身の sha256 を <置く所>.sha に書く。アーティファクトの list_files が答える sha256 と比べて、変わった物だけを送る"""
from hands import *
import hashlib
DIR = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'work/trial')); shutil.rmtree(DIR, ignore_errors=True); os.makedirs(DIR)
files = subprocess.run(['git', '-C', ROOT, 'ls-files', '-co', '--exclude-standard'], capture_output=True, text=True, check=True).stdout.split('\n'); files = [f for f in files if f and os.path.isfile(f'{ROOT}/{f}') and not re.match(r'planes/(ki9|t6)[_.]', f)]      # 1950年代の編にしか出ない機体は入れない
h = open(f'{ROOT}/index.html', encoding='utf8').read()
def one(a, b, n=1):
    global h; assert h.count(a) == n, (h.count(a), a[:110]); h = h.replace(a, b)
q = lambda name: re.findall(r"'([^']+)'", re.search(r'const ' + name + r' = \[(.*?)\];', h, re.S)[1]); CODE = q('CODE')
# スクリプトは1つのファイルにまとめ、1本ずつ別に動かす。つなげてしまうと、まだ出ていない名前を typeof で聞く所が止まる
T = {f: open(f'{ROOT}/{f}.js', encoding='utf8').read() for f in CODE}
# 1950年代の編は入れない。「任務」を押すと、公開の方を新しい窓で開く
d = "$('swipe').className = 'in'; setTimeout(() => { location.href = './?1950'; }, 170);"; assert T['duty'].count(d) == 1; T['duty'] = T['duty'].replace(d, "window.open('https://jaeyoung0258-cmd.github.io/check-six/?1950', '_blank');")
json.dump(T, open(f'{DIR}/code.json', 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
# まとめ: 名前 -> [まとめたファイル, 始まり, 長さ]
packs = {}; 
for f in files:
    m = re.match(r'planes/([a-z0-9]+?)(_[dmh])?\.(json|webp)$', f)
    if m: packs.setdefault('planes_' + m[1], []).append(f)
    elif f.startswith('snd/'): packs.setdefault('snd', []).append(f)
    elif f.startswith('medals/'): packs.setdefault('medalart', []).append(f)
    elif re.match(r'fonts/(title-|text-|textb-)?(ko|en|ja|lat|num|hud|hudb)\.woff2$', f): packs.setdefault('type', []).append(f)
PK = {}
for p, L in packs.items():
    b = b'CHECKSIX-PACK-01'      # 頭に印がないと、絵や音のファイルと間違えられる
    for f in L: d = open(f'{ROOT}/{f}', 'rb').read(); PK[f] = [p, len(b), len(d)]; b += d
    open(f'{DIR}/{p}.bin', 'wb').write(b)
MIME = "{ json: 'application/json', webp: 'image/webp', mp3: 'audio/mpeg', woff2: 'font/woff2' }"
one("const pull = f => fetch(at(f));", "const trialPk = " + json.dumps(PK, separators=(',', ':')) + ", trialBuf = {}, trialMime = " + MIME + ";\nconst pull = f => { const p = trialPk[f]; if (!p) return fetch(at(f)); return (trialBuf[p[0]] ||= fetch(p[0] + '.bin').then(r => { if (!r.ok) throw new Error(p[0]); return r.arrayBuffer(); }).catch(e => { delete trialBuf[p[0]]; throw e; })).then(b => new Response(b.slice(p[1], p[1] + p[2]), { headers: { 'content-type': trialMime[f.split('.').pop()] || '' } })); };")
one("window.TRIAL = /\\/try\\//.test(location.pathname);", "window.TRIAL = true;")
one("'three.min', ...CODE]) ask(f + '.js', 'script'); });", "'three.min']) ask(f + '.js', 'script'); ask('code.json', 'fetch'); });")
one("for (const f of CODE) { await load(f); if (f === 'save') await CARRY.ready; }", "const trialSrc = await (await fetch('code.json')).json(); for (const f of CODE) { const s = document.createElement('script'); s.textContent = trialSrc[f] + '\\n//# sourceURL=' + f + '.js'; document.body.append(s); if (f === 'save') await CARRY.ready; }")
i = h.index("document.head.append(Object.assign(document.createElement('link'), { rel: 'manifest'"); j = h.rindex('\n', 0, i) + 1; line = h[j:h.index('\n', i)]; one(line, "addEventListener('beforeinstallprompt', e => { e.preventDefault(); window.ASK_HOME = e; });")
one('<title>CHECK SIX: KOREAN SKIES</title>', '<title>CHECK SIX 시험판</title>\n<meta name="claude:search" content="Browser air-combat game with a sunset title screen: a KF-21 flies up through the 3D title, draws the letter I in smoke and circles back to park at the upper right. Menus for single play, multiplayer and training. Trial build for checking a change on a phone before it goes public.">')
h = re.sub(r'<link rel="(?:icon|apple-touch-icon)"[^>]*>\n?', '', h)
open(f'{DIR}/index.html', 'w', encoding='utf8').write(h)
keep = [f for f in files if '/' not in f and (f.endswith('.webp') or f in ('coast.json', 'three.min.js', 'peerjs.min.js', 'names.js', 'words.js', 'portal.js', 'CREDITS.txt'))] + [f for f in files if f.startswith(('side/', 'era/', 'lang/'))]
for f in keep: os.makedirs(os.path.dirname(f'{DIR}/{f}') or DIR, exist_ok=True); shutil.copy(f'{ROOT}/{f}', f'{DIR}/{f}')
L = sorted(os.path.relpath(os.path.join(d, f), DIR) for d, _, F in os.walk(DIR) for f in F); note(len(L), '개', round(sum(os.path.getsize(f'{DIR}/{f}') for f in L) / 1e6, 1), 'MB', DIR)
open(DIR + '.sha', 'w').write(''.join(hashlib.sha256(open(f'{DIR}/{f}', 'rb').read()).hexdigest() + '  ' + f + '\n' for f in L)); os.environ.pop('BASE', None); url = here(DIR)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CH, args=ARGS); c = b.new_context(viewport={'width': 844, 'height': 390}, device_scale_factor=1, has_touch=True, is_mobile=True, locale='ko-KR', timezone_id='Asia/Seoul'); g = c.new_page(); errs = watch(g, []); bad = []
    g.on('response', lambda r: bad.append((r.status, r.url)) if r.status >= 400 else None); g.on('request', lambda r: bad.append(('밖', r.url)) if not r.url.startswith((url, 'data:', 'blob:')) else None)
    g.goto(url, wait_until='domcontentloaded'); g.wait_for_timeout(350); g.screenshot(path=f'{OUT}trial_0.jpg', type='jpeg', quality=85); g.wait_for_function("document.body.classList.contains('ready')", timeout=240000); note('열림', g.evaluate("[document.title, window.TRIAL, !!navigator.serviceWorker?.controller]")); g.wait_for_function("FRONT.S.t > 0", timeout=60000); g.wait_for_function("craft.me && craft.foe", timeout=60000); g.wait_for_timeout(1500); g.screenshot(path=f'{OUT}trial_1.jpg', type='jpeg', quality=85)
    g.evaluate("(wake(), $('cvSolo').click(), 0)"); g.wait_for_timeout(800); g.evaluate("($('cvFree').click(), 0)"); g.wait_for_function("page === 'free'", timeout=60000); g.wait_for_timeout(2500); g.screenshot(path=f'{OUT}trial_2.jpg', type='jpeg', quality=85); note('자유 대전'); g.evaluate("($('hgHome').click(), 0)"); g.wait_for_function("page === 'cover'"); g.evaluate("($('cvMedal').click(), 0)"); g.wait_for_timeout(4000); g.screenshot(path=f'{OUT}trial_3.jpg', type='jpeg', quality=85); g.evaluate("(shutMedals(), 0)"); g.wait_for_function("page === 'cover'")
    g.evaluate("($('cvRun').click(), 0)"); g.wait_for_function("mode === 'fight' && fight.t > 2", timeout=240000); g.wait_for_timeout(1500); g.screenshot(path=f'{OUT}trial_4.jpg', type='jpeg', quality=85); note('연속 출격'); g.evaluate("(toMenu(), goPage('cover'), $('cvMulti').click(), $('cvVs').click(), 0)"); g.wait_for_function("page === 'meet'", timeout=60000); g.wait_for_timeout(3000); g.screenshot(path=f'{OUT}trial_5.jpg', type='jpeg', quality=85)
    b.close()
done(errs + bad)
