"""장마다 서툰 손과 익숙한 손으로 여러 번 날려 본다. 화면은 그리지 않는다.  python meas.py <장> <처음|익숙> <번 수>"""
import sys,json,os,time,re
from playwright.sync_api import sync_playwright
NO,WHO,N=sys.argv[1],sys.argv[2],int(sys.argv[3]); new=WHO=='new'
src=open('run.py').read(); BOT=re.search(r"BOT=r'''(.*?)'''",src,re.S).group(1); THREE=open('/home/claude/src/lb/three.min.js','rb').read()
ARGS=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--mute-audio','--autoplay-policy=no-user-gesture-required','--disable-background-timer-throttling','--disable-renderer-backgrounding']
LAG,NOISE=(17,.42) if new else (5,.06)
BOT=BOT.replace("const put=(x,y,f)=>{","const Q=[]; let nx=0,ny=0; const put=(x,y,f)=>{ Q.push([x,y,f]); if(Q.length>%d) [x,y,f]=Q.shift(); nx=nx*.985+(Math.random()-.5)*%s; ny=ny*.985+(Math.random()-.5)*%s; x+=nx; y+=ny;"%(LAG,NOISE*.18,NOISE*.18))
BOT=BOT.replace("if(w.play.view) return B.raw?B.raw(w,put):put(0,0,0);","if(B.pilot&&w.chap&&w.chap.no==="+NO+") return B.pilot(w,put,w.chap); if(w.play.view) return B.raw?B.raw(w,put):put(0,0,0);")
OFF='.12' if new else '.06'
AIM="const base=(w,put,msl)=>{ const me=w.me,o=w.foe; thumb.msl=false; if(!o||!o.alive||w.play.off(o)) return put(0,.02,0); const s=aimAt(me,o,0), v=vis(me), r=Math.max(200,s.r||400), lead=s.a?mad(v.pos,norm(s.a),r):o.pos, p=spot(lead), n=spot(mad(v.pos,v.n,r)); let X,Y; if(p.on&&p.x>-80&&p.x<W+80&&p.y>-80&&p.y<H+80){ X=(p.x-n.x)/(H*.16); Y=-(p.y-n.y)/(H*.16);} else { const e=edgeOf(p,30,30,H-30); X=Math.cos(e.a); Y=-Math.sin(e.a);} const g=groundAt(me.pos[0]+me.f[0]*330,me.pos[2]+me.f[2]*330); if(me.pos[1]-Math.max(0,g)<%d&&me.f[1]<.05) Y=Math.max(Y,.9); if(msl&&s.r<%d&&s.off<%s&&BOT.T-(BOT.rt||-9)>.8){ BOT.rt=BOT.T; thumb.msl=true; } put(X,Y,s.r<850&&s.off<%s); };"%(45 if new else 60,900 if new else 750,OFF,OFF)
ERR='.34' if new else '.08'
TIME="const late=()=>(Math.random()+Math.random()+Math.random()-1.5)*2*%s; let key='',e=0; const brk=(C,put,x,y)=>{ if(!(C.now>0)) return put(0,0,0); const k=C.n+'/'+(C.fail||0)+'/'+(C.R&&C.R.again||0)+'/'+C.now.toFixed(2); if(k!==key){ key=k; e=late(); } if(C.k===1&&C.t>=C.now-.05+e-%s&&C.t<C.now+.8+e) return put(x,y,0); return put(0,0,0); };"%(ERR,LAG/60)
P={ '1':"BOT.pilot=null;", '2':"BOT.pilot=(w,put,C)=>{ base(w,put,1); };",
 '3':"BOT.pilot=(w,put,C)=>{ if(C.beat==='six') return brk(C,put,-1,.2); base(w,put); };",
 '6':"let seen={}; BOT.pilot=(w,put,C)=>{ if(C.beat==='six'){ const M="+("[[-1,.1],[1,.1],[0,1],[1,.1],[0,1]]" if new else "[[1,.1],[0,1],[1,.1],[0,1],[0,-1]]")+"; const m=M[(C.stage+(C.fail||0))%5]; return brk(C,put,m[0],m[1]); } if(C.beat==='hill'&&C.pull&&C.t-C.pull>"+(".45" if new else ".15")+"&&C.t-C.pull<3) return put(0,1,0); if(C.beat==='sea') return put(0,0,0); base(w,put); };",
 '44':"BOT.pilot=(w,put,C)=>{ base(w,put); };" }
def pilot():
    if NO in P: return "(()=>{ "+AIM+TIME+P[NO]+" })()"
    return open(f'pilot_{NO}.js').read()
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',headless=True,args=ARGS); kw=dict(viewport={'width':640,'height':360},locale='ko-KR',timezone_id='Asia/Tokyo',has_touch=True,is_mobile=True,user_agent='Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Mobile Safari/537.36')
    c=b.new_context(**kw); g=c.new_page(); g.route('**/three.min.js*',lambda r:r.fulfill(body=THREE,content_type='text/javascript',headers={'access-control-allow-origin':'*'})); g.goto('http://127.0.0.1:8131/index.html',wait_until='domcontentloaded',timeout=120000); g.wait_for_function("document.body.classList.contains('ready')",timeout=240000)
    g.evaluate(BOT.replace('SKILL','.25' if new else '.9').replace('GFX','"1"').replace('GFX','"1"')); g.evaluate(pilot()); g.evaluate("()=>{ window.TRY=1; if(%s) prefs.exp=%s; }"%('true','0' if new else '1'))
    for k in range(120):
        g.evaluate("BOT.go(.2)"); g.wait_for_timeout(25)
        if g.evaluate("LOGBOOK.S.state")=='fly': break
    for run in range(N):
        g.evaluate(f"()=>{{ SCENE.quit?.(); LOGBOOK.fly({NO}); }}")
        for k in range(400):
            g.evaluate("BOT.go(.05)"); g.wait_for_timeout(30)
            if g.evaluate(f"LOGBOOK.S.state==='fly'&&typeof fight!=='undefined'&&!!fight&&!!fight.chap&&fight.chap.no==={NO}"): break
        T0=g.evaluate('BOT.T'); falls=0; was='fly'; t1=time.time(); s=None; hpmin=100
        while True:
            s=g.evaluate('BOT.go(.5)'); st=s['state']; hpmin=min(hpmin,s['hp'])
            if st=='fallen' and was!='fallen': falls+=1
            was=st
            if st=='page' or s['T']-T0>420 or time.time()-t1>300: break
            if st not in('fly',): g.wait_for_timeout(20)
        S=json.loads(s['S'] or '{}'); print(json.dumps(dict(no=NO,who=WHO,run=run,t=round(s['T']-T0,1),falls=falls,end=st,hpmin=hpmin,S={k:v for k,v in S.items() if v not in (0,[],'',False)}),ensure_ascii=False),flush=True)
    b.close()
