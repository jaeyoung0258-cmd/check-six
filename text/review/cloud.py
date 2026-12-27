"""1장을 여러 판 돌려서, 눈이 구름 속에 있던 시간을 잰다. 그림은 그리지 않는다
  python3 cloud.py 12 .6,.2 out.jsonl [turn]   판 수, 솜씨, 결과 파일. turn을 붙이면 시작하는 곳을 셋 다 돈다"""
import sys,json,os,re
SITE=os.environ.get("SITE","."); URL0=os.environ.get("URL","http://127.0.0.1:8131/index.html")      # SITE: 게임 폴더(three.min.js가 있는 곳), URL: 그 폴더를 여는 서버
from playwright.sync_api import sync_playwright
src=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'film.py')).read(); BOT=re.search(r"BOT=r'''(.*?)'''",src,re.S).group(1); ARGS=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--mute-audio','--autoplay-policy=no-user-gesture-required','--disable-background-timer-throttling','--disable-renderer-backgrounding']; THREE=open(SITE+'/three.min.js','rb').read(); N=int(sys.argv[1]); SK=[float(x) for x in sys.argv[2].split(',')]; OUT=open(sys.argv[3],'a')
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',headless=True,args=ARGS)
    for n in range(N):
        sk=SK[n%len(SK)]; c=b.new_context(viewport={'width':800,'height':450},device_scale_factor=.4,has_touch=True,is_mobile=True,locale='ko-KR',user_agent='Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Mobile Safari/537.36'); g=c.new_page(); E=[]; g.on('pageerror',lambda e:E.append(str(e)[:200])); g.route('**/three.min.js*',lambda r:r.fulfill(body=THREE,content_type='text/javascript',headers={'access-control-allow-origin':'*'}))
        if len(sys.argv)>4: g.add_init_script("localStorage.setItem('dogfight-log', JSON.stringify({v:2,at:1,pages:{},seen:{},turn:%d}))"%(n%3))
        g.goto(URL0,wait_until='domcontentloaded'); g.wait_for_function("document.body.classList.contains('ready')",timeout=240000); g.evaluate(BOT.replace('SKILL',str(sk)).replace('GFX',"''").replace('GFX',"''"))
        r=g.evaluate("""()=>{ const R=[]; let t0=null, dead=0, was=''; for(let i=0;i<1700;i++){ BOT.go(.1); const w=typeof fight!=='undefined'&&fight, st=LOGBOOK.S.state; if(st==='page') break; if(st==='fallen'&&was!=='fallen') dead++; was=st; if(st!=='fly'||!w||!w.chap||mode!=='fight') continue; if(t0===null) t0=BOT.T; const C=w.chap, o=w.foe, me=w.me; const inn=clouds.inside(view.pos), of=o&&o.alive&&!w.play.off(o); let blk=0; if(of){ const d=sub(o.pos,view.pos), L=len(d); for(let k=1;k<=8;k++) blk=Math.max(blk,clouds.inside(mad(view.pos,mul(d,1/L),L*k/8))); } const p=of?spot(vis(o).pos||o.pos):null; R.push([+(BOT.T-t0).toFixed(1), C.beat, +inn.toFixed(2), of?+blk.toFixed(2):-1, of?Math.round(len(sub(o.pos,me.pos))):-1, p&&p.on&&p.x>0&&p.x<W&&p.y>0&&p.y<H?1:0, Math.round(me.pos[1])]); } return {R,dead,S:fight&&fight.chap?fight.chap.S:null}; }""")
        R=r['R']; T=len(R)*.1; fog=sum(q[2]>.3 for q in R)*.1; blk=sum(q[2]<=.3 and q[3]>.4 for q in R)*.1; run=best=0
        for q in R: run=run+.1 if q[2]>.3 else 0; best=max(best,run)
        o={'n':n,'skill':sk,'T':round(T,1),'fog':round(fog,1),'fogmax':round(best,1),'hidden':round(blk,1),'dead':r['dead'],'S':r['S'],'err':E[:2],'R':R}; OUT.write(json.dumps(o,ensure_ascii=False)+'\n'); OUT.flush(); print({k:v for k,v in o.items() if k not in ('R','S')},(r['S'] or {}).get('kills'),flush=True); c.close()
    b.close()
