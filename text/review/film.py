"""logbook 가지의 빌드를 시계를 손으로 넘기며 돌린다. 화면은 필요한 때만 그린다
  python run.py chap <모는 솜씨 0..1> <몇 초마다 찍을지> <이름> [씨앗]     python run.py raw <번호> <찍는 간격> <이름>"""
import sys,json,os,time
from playwright.sync_api import sync_playwright
SITE=os.environ.get("SITE","."); URL0=os.environ.get("URL","http://127.0.0.1:8131/index.html")      # SITE: 게임 폴더(three.min.js가 있는 곳), URL: 그 폴더를 여는 서버
KIND,ARG,GAP,NAME=sys.argv[1],sys.argv[2],float(sys.argv[3]),sys.argv[4]; W,H=int(os.environ.get('W',800)),int(os.environ.get('H',450)); LIM=float(os.environ.get('LIM',170)); OUT=f'{NAME}/'; os.makedirs(OUT,exist_ok=True)
THREE=open(SITE+'/three.min.js','rb').read(); URL=URL0+(f'?raw={ARG}' if KIND=='raw' else '')+os.environ.get('Q','')
ARGS=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--mute-audio','--autoplay-policy=no-user-gesture-required','--disable-background-timer-throttling','--disable-renderer-backgrounding']
BOT=r'''(()=>{ window.ORAF=window.requestAnimationFrame.bind(window); let RQ=[]; window.requestAnimationFrame=f=>{ RQ.push(f); return RQ.length; }; const flush=t=>{ const q=RQ; RQ=[]; for(const f of q) f(t); }; if(GFX){ prefs.gfx=GFX; setGfx(); } const real=renderer.render.bind(renderer); let on=false; renderer.render=(...a)=>{ if(on) real(...a); };
 let now=performance.now()+2000, T=0, seedN=0, wob=[0,0]; const st=stick; const B=window.BOT={T:0,log:[],skill:SKILL,touchAt:0,want:null};
 const put=(x,y,f)=>{ const M=6+(FEEL[prefs.feel]||FEEL[1])[0]; const m=Math.hypot(x,y); if(m>1){x/=m;y/=m;} st.id='bot'; st.dx=x*M; st.dy=-y*M; thumb.fire=!!f; };
 const steer=()=>{ if(LOGBOOK.S.state==='fallen'&&LOGBOOK.S.rub&&!LOGBOOK.S.rub.done){ B.rb=(B.rb||0)+1; if(B.rb===70) LOGBOOK.S.rub.auto(); } else B.rb=0; const w=typeof fight!=='undefined'&&fight; if(!w||mode!=='fight'||!w.play) return put(0,0,0); const me=w.me, C=w.chap, sk=B.skill;
   if(w.play.view) return B.raw?B.raw(w,put):put(0,0,0);
   if(C.beat==='six'&&C.k===1){ B.six=(B.six||0)+1; return put(B.six>(sk>.5?20:46)?1:0,0,0); }
   for(const R of C.rolls) if(R.kind==='me'&&R.st===2&&R.t>(sk>.5?1.2:2.0)&&!(sk<.4&&T%2<1)) return put(R.go<0?-1:1,.2,0);
   const mk=document.getElementById('mark'); if(mk.className==='on'&&T-B.touchAt>1.2){ B.touchAt=T; mk.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,cancelable:true})); }
   const o=w.foe; if(!o||!o.alive||w.play.off(o)) return put(0,.02,0); const s=aimAt(me,o,0), v=vis(me), r=Math.max(200,s.r||400); const T_=add(vis(o).pos||o.pos, mul(sub(me.nose,s.a),0)); const lead=s.a?mad(v.pos,norm(s.a),r):T_; const p=spot(lead), n=spot(mad(v.pos,v.n,r)); wob=[wob[0]*.985+(Math.random()-.5)*.09*(1-sk),wob[1]*.985+(Math.random()-.5)*.09*(1-sk)]; let X,Y; if(p.on&&p.x>-80&&p.x<W+80&&p.y>-80&&p.y<H+80){ X=(p.x-n.x)/(H*.16); Y=-(p.y-n.y)/(H*.16); } else { const e=edgeOf(p,30,30,H-30); X=Math.cos(e.a); Y=-Math.sin(e.a); } put(X+wob[0],Y+wob[1],s.r<800&&s.off<.05+.05*(1-sk));};
 B.go=(sec)=>{ const n=Math.round(sec*60); for(let i=0;i<n;i++){ steer(); now+=1000/60; T+=1/60; flush(now); } B.T=T; return B.state(); };
 B.draw=()=>{ on=true; steer(); now+=1000/60; T+=1/60; flush(now); on=false; B.T=T; };
 B.state=()=>{ const w=typeof fight!=='undefined'&&fight; const C=w&&w.chap, R=w&&w.raw; return {T:+T.toFixed(1),mode,state:LOGBOOK.S.state,beat:C?C.beat+(C.k?':'+C.k:''):'',wave:C?C.wave:0,yak:C?w.them.filter(o=>o.alive&&!w.play.off(o)).length:0,hp:w&&w.me?Math.round(w.me.hp):0,S:C?JSON.stringify(C.S):'',raw:R?JSON.stringify({got:R.got,miss:R.miss,over:R.over&&R.over.win}):'',jot:(document.getElementById('jot')||{}).textContent,rad:(document.getElementById('rad')||{}).className==='on'?document.getElementById('rad').textContent:'',say:(document.getElementById('say')||{}).className?document.getElementById('say').textContent:''}; };
})()'''
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',headless=True,args=ARGS); c=b.new_context(viewport={'width':W,'height':H},device_scale_factor=float(os.environ.get('DPR',1)),has_touch=True,is_mobile=True,locale=os.environ.get('LOC','ko-KR'),timezone_id='Asia/Tokyo',user_agent='Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Mobile Safari/537.36'); g=c.new_page(); E=[]; g.on('pageerror',lambda e:E.append(str(e)[:300])); g.on('console',lambda m:E.append('C '+m.text[:200]) if m.type=='error' else None)
    g.route('**/three.min.js*',lambda r:r.fulfill(body=THREE,content_type='text/javascript',headers={'access-control-allow-origin':'*'})); t0=time.time(); g.goto(URL,wait_until='domcontentloaded',timeout=120000); g.wait_for_function("document.body.classList.contains('ready')",timeout=240000); print('준비',round(time.time()-t0,1),flush=True)
    g.evaluate(BOT.replace('SKILL',ARG if KIND=='chap' else '.6').replace('GFX',json.dumps(os.environ.get('GFX','2'))).replace('GFX',json.dumps(os.environ.get('GFX','2')))); 
    if KIND=='raw' and os.path.exists(f'bot{ARG}.js'): g.evaluate(open(f'bot{ARG}.js').read())
    L=open(OUT+'log.txt','w'); i=0; last=''
    while True:
        s=g.evaluate(f'BOT.go({GAP})'); g.evaluate('for(let i=0;i<6;i++) BOT.draw()'); g.evaluate('()=>new Promise(r=>ORAF(()=>ORAF(r)))'); g.screenshot(path=f'{OUT}{i:03d}.jpg',type='jpeg',quality=84); s['i']=i; L.write(json.dumps(s,ensure_ascii=False)+'\n'); L.flush(); print(i,s['T'],s['mode'],s['state'],s['beat'],s['wave'],s['yak'],s['hp'],s['raw'],s['jot'][:24] if s['jot'] else '',s['rad'][:30],s['say'][:16],flush=True); i+=1
        if s['T']>LIM or (KIND=='chap' and s['state'] in ('page',) and (last:=last+'p')=='pppp'): break
    print('오류',E[:6]); b.close()
