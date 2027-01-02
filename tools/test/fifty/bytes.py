"""첫 화면이 뜰 때까지, 그리고 바로 눌러서 첫 비행이 시작될 때까지 몇 초 걸리고 무엇을 얼마나 받는지. 첫 화면에 쓰는 파일이나 받는 차례를 고쳤을 때
  python3 bytes.py https://jaeyoung0258-cmd.github.io/check-six/?1950 10
    주소   줄의 빠르기(Mbps. 안 적으면 그대로)   셋째에 list 를 적으면 60 KB 넘는 파일이 언제 오고 언제 끝났는지도 적는다
  공개 주소로 잴 것. serve.py 는 글 파일을 눌러서 내주지 않아 2 MB 쯤 더 크게 나온다."""
import sys, os, time, collections
from playwright.sync_api import sync_playwright
U, NET, LIST = sys.argv[1], float(sys.argv[2]) if len(sys.argv) > 2 else 0, len(sys.argv) > 3
PROXY = os.environ.get('HTTPS_PROXY') if U.startswith('https') else None
with sync_playwright() as p:
    b = p.chromium.launch(proxy={'server': PROXY} if PROXY else None, args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    c = b.new_context(viewport={'width': 844, 'height': 390}, has_touch=True, is_mobile=True, device_scale_factor=1, service_workers='block'); c.add_init_script("try { localStorage.setItem('check-six-1950', JSON.stringify({ gfx: '0' })); } catch {}"); g = c.new_page(); g.set_default_timeout(180000)
    AT, WHO, DONE = {}, {}, []; d = c.new_cdp_session(g); d.send('Network.enable'); d.on('Network.requestWillBeSent', lambda e: AT.__setitem__(e['request']['url'], time.time())); d.on('Network.responseReceived', lambda e: WHO.__setitem__(e['requestId'], e['response']['url'])); d.on('Network.loadingFinished', lambda e: DONE.append((time.time(), WHO.get(e['requestId'], '?'), e['encodedDataLength'])))
    if NET: d.send('Network.emulateNetworkConditions', {'offline': False, 'latency': 70, 'downloadThroughput': NET * 125000, 'uploadThroughput': 375000})
    t0 = time.time(); g.goto(U, wait_until='domcontentloaded'); name = lambda u: u.split('?')[0].split('/')[-1]
    def show(s, n0=0):
        K = collections.Counter()
        for _, u, n in DONE: K[name(u).rsplit('.', 1)[-1][:6]] += n
        print(f'{s} {time.time() - t0:.1f}초, 받은 것 {sum(K.values()) / 1e6:.1f} MB {len(DONE)}개 ', ' '.join(f'{k} {v / 1e6:.2f}' for k, v in K.most_common(6))); print('  큰 것', ', '.join(f'{name(u)} {n / 1e6:.2f}' for _, u, n in sorted(DONE[n0:], key=lambda q: -q[2])[:12]), flush=True); return len(DONE)
    g.wait_for_function("() => document.body.classList.contains('ready') && [...document.querySelectorAll('#ffList button')].some(b => b.offsetParent)"); n0 = show('첫 화면')
    q = g.evaluate("() => { const r = document.querySelector('#ffList button').getBoundingClientRect(); return [r.x + 30, r.y + r.height / 2]; }"); g.touchscreen.tap(*q); g.wait_for_function("() => fight && WAR.S.on && fight.play.run && !SCENE.S.dark"); show('첫 비행', n0); b.close()
if LIST:
    for t, u, n in sorted(DONE, key=lambda q: AT.get(q[1], q[0])):
        if n > 60000: print(f'{AT.get(u, t) - t0:6.1f} ~ {t - t0:5.1f}초  {n / 1e6:5.2f} MB  {name(u)}')
