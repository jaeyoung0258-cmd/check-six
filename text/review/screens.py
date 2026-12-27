"""말마다 화면을 차례로 찍는다: 날짜, 하늘, 일지, 다시 쓴 일지, 다음 장, 표지 안쪽, 출처, 지우개"""
import sys,os
from playwright.sync_api import sync_playwright
LOC,TAG=sys.argv[1],sys.argv[2]; W,H=int(os.environ.get('W',800)),int(os.environ.get('H',450)); PC=os.environ.get('PC'); THREE=open('/home/claude/src/lb/three.min.js','rb').read(); OUT=f'/home/claude/lbrun/ui_{TAG}/'; os.makedirs(OUT,exist_ok=True)
ARGS=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--mute-audio','--autoplay-policy=no-user-gesture-required']
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',headless=True,args=ARGS); kw=dict(viewport={'width':W,'height':H},device_scale_factor=1,locale=LOC,timezone_id='Asia/Tokyo'); 
    if not PC: kw.update(has_touch=True,is_mobile=True,user_agent='Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Mobile Safari/537.36')
    c=b.new_context(**kw); g=c.new_page(); E=[]; g.on('pageerror',lambda e:E.append(str(e)[:300])); bad=set(); g.on('response',lambda r: bad.add(r.url[-50:]) if r.status>=400 else None)
    g.route('**/three.min.js*',lambda r:r.fulfill(body=THREE,content_type='text/javascript',headers={'access-control-allow-origin':'*'})); n=0
    def shot(name): g.screenshot(path=f'{OUT}{name}.jpg',type='jpeg',quality=86)
    g.goto('http://127.0.0.1:8131/index.html'+os.environ.get('Q',''),wait_until='domcontentloaded'); g.wait_for_timeout(1500); shot('0_date'); g.wait_for_function("document.body.classList.contains('ready')",timeout=240000); g.wait_for_timeout(1500); print('말',g.evaluate("[LANG, document.documentElement.lang, document.title]"))
    g.evaluate("""()=>{ SCENE.clearAll(); LOGBOOK.done(1,{owe:3,owed:1,kills:3,holes:12,erase:0,shots:400,alone:false,rain:'lost',acts:['tip','rain']},''); }"""); g.wait_for_timeout(9000); shot('1_page')
    g.evaluate("""()=>{ LOGBOOK.done(1,{owe:0,owed:2,kills:1,holes:0,erase:2,shots:400,alone:false,rain:'lost',acts:[]},''); }"""); g.wait_for_timeout(9000); shot('2_page')
    g.evaluate("()=>document.querySelector('.fl:not(.off) #nx')?.click()"); g.wait_for_timeout(4500); shot('3_next'); g.evaluate("()=>document.querySelector('.fl:not(.off) #tb')?.click()"); g.wait_for_timeout(1500); shot('4_cover')
    print('표지 안쪽 글',g.evaluate("()=>document.querySelector('.fl:not(.off)')?.innerText.replace(/\\n+/g,' | ')")); g.evaluate("""()=>{ const b=[...document.querySelectorAll('.fl:not(.off) button')].find(x=>x.textContent.includes($t('leaf_src'))); b?.click(); }"""); g.wait_for_timeout(1200); shot('5_src'); g.evaluate("()=>{ const q=document.querySelector('#srList'); if(q) (q.closest('.sheet')||q.parentNode).scrollTop=1e6; q&&(q.scrollTop=1e6); }"); g.wait_for_timeout(500); shot('6_src_end')
    g.evaluate("()=>{ document.querySelector('#srBack')?.click(); SCENE.clearAll?.(); LOGBOOK.fallen({why:'shot',chase:true,wet:true,photo:''},()=>{}); }"); g.wait_for_timeout(5000); shot('7_fallen'); print('오류',E[:5],'없는 파일',bad); b.close()
