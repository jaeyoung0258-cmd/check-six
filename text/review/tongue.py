"""영어로 연 다음 표지 안쪽에서 日本語, 한국어를 차례로 눌러 보고, 말과 일지가 그대로 남는지 본다"""
import json
from playwright.sync_api import sync_playwright
THREE=open('/home/claude/src/lb/three.min.js','rb').read(); ARGS=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--mute-audio','--autoplay-policy=no-user-gesture-required']
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',headless=True,args=ARGS); c=b.new_context(viewport={'width':800,'height':450},has_touch=True,is_mobile=True,locale='en-US',timezone_id='Asia/Tokyo'); g=c.new_page(); E=[]; g.on('pageerror',lambda e:E.append(str(e)[:300])); F=[]; g.on('response',lambda r: F.append((r.url.split('/')[-1].split('?')[0],r.status)) if 'fonts/' in r.url else None)
    g.route('**/three.min.js*',lambda r:r.fulfill(body=THREE,content_type='text/javascript',headers={'access-control-allow-origin':'*'}))
    g.goto('http://127.0.0.1:8131/index.html',wait_until='domcontentloaded'); g.wait_for_function("document.body.classList.contains('ready')",timeout=240000); g.wait_for_function("LOGBOOK.S.state==='fly'",timeout=120000); g.wait_for_timeout(4000); print('처음',g.evaluate('LANG'),F); F.clear()
    g.evaluate("""()=>{ SCENE.clearAll(); LOGBOOK.done(1,{owe:2,owed:1,kills:3,holes:12,erase:0,shots:400,alone:false,rain:'lost',acts:['tip','rain']},''); }"""); g.wait_for_timeout(6000)
    for want,l in (('日本語','ja'),('한국어','ko'),('English','en')):
        g.wait_for_function("LOGBOOK.S.state==='page'&&!!document.querySelector('.fl:not(.off) #tb')",timeout=120000); g.wait_for_timeout(1500); g.evaluate("()=>document.querySelector('.fl:not(.off) #tb').click()"); g.wait_for_function("!!document.querySelector('.cv [data-k=lang]')",timeout=60000); g.wait_for_timeout(1500)
        r=g.evaluate("""w=>{ const b=[...document.querySelectorAll('.cv [data-k=lang]')].find(x=>x.textContent.trim()===w); if(!b) return [...document.querySelectorAll('.fl:not(.off) button')].map(x=>x.textContent.trim()); b.click(); return 'ok'; }""",want)
        g.wait_for_timeout(2500); g.wait_for_function(f"typeof LANG==='string'&&LANG==='{l}'&&document.body.classList.contains('ready')",timeout=240000); g.wait_for_timeout(3500)
        print(want,r,g.evaluate("[LANG,document.documentElement.lang,LOGBOOK.S.state,document.querySelector('.fl:not(.off)')?.innerText.replace(/\\n+/g,' | ').slice(0,260)]"),[f for f in F if f[1]!=200],len(F)); F.clear(); g.screenshot(path=f'/tmp/tongue_{l}.jpg',type='jpeg',quality=84)
    print('오류',E[:5]); b.close()
