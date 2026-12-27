"""소리까지 켜고 실제 시간으로 1장을 난다. 나가는 소리를 통째로 녹음하고, 말이 나온 때마다 말 음역(300~3400Hz)의 크기를 앞뒤와 견준다
  python3 mix.py 105 out      out.webm(소리)와 out.json(말이 나온 때). numpy, scipy, ffmpeg이 있으면 표까지 낸다"""
import sys,re,json,base64,time,os
SITE=os.environ.get("SITE","."); URL0=os.environ.get("URL","http://127.0.0.1:8131/index.html")      # SITE: 게임 폴더(three.min.js가 있는 곳), URL: 그 폴더를 여는 서버
from playwright.sync_api import sync_playwright
src=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'film.py')).read(); BOT=re.search(r"BOT=r'''(.*?)'''",src,re.S).group(1); SEC=int(sys.argv[1]); OUT=sys.argv[2]; LOC=sys.argv[3] if len(sys.argv)>3 else 'ko-KR'; THREE=open(SITE+'/three.min.js','rb').read(); ARGS=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required','--disable-background-timer-throttling','--disable-renderer-backgrounding','--mute-audio']
i=BOT.index("const put="); j=BOT.index("B.go="); core=BOT[i:j]
JS="""(()=>{ const real=renderer.render; renderer.render=()=>{}; let T=0, wob=[0,0]; const st=stick; const B=window.BOT={T:0,skill:.6,touchAt:0}; """+core+""" setInterval(()=>{ T+=1/60; B.T=T; try{ steer(); }catch(e){} },16); })()"""
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',headless=True,args=ARGS); c=b.new_context(viewport={'width':800,'height':450},device_scale_factor=.4,has_touch=True,is_mobile=True,locale=LOC,user_agent='Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Mobile Safari/537.36'); g=c.new_page(); E=[]; g.on('pageerror',lambda e:E.append(str(e)[:200]))
    g.route('**/three.min.js*',lambda r:r.fulfill(body=THREE,content_type='text/javascript',headers={'access-control-allow-origin':'*'}))
    g.add_init_script("""(()=>{ const o=AudioNode.prototype.connect; window.__rec=null; AudioNode.prototype.connect=function(d,...a){ if(d===this.context.destination&&this.context instanceof AudioContext){ const x=this.context; if(!window.__md){ window.__md=x.createMediaStreamDestination(); window.__rec=new MediaRecorder(window.__md.stream,{mimeType:'audio/webm;codecs=opus',audioBitsPerSecond:192000}); window.__ch=[]; __rec.ondataavailable=e=>__ch.push(e.data); __rec.start(1000); window.__t0=performance.now(); } o.call(this,window.__md); } return o.call(this,d,...a); }; })()""")
    g.goto(URL0,wait_until='domcontentloaded'); g.wait_for_function("document.body.classList.contains('ready')",timeout=240000); g.touchscreen.tap(400,200); g.wait_for_timeout(300); g.evaluate(JS); g.evaluate("""()=>{ window.__say=[]; const o=REC.say; if(o){ const b=()=>{ const n=REC.now; if(n&&n!==window.__n){ window.__n=n; __say.push([Math.round(performance.now()-(window.__t0||0)),n.key,n.n]); } }; setInterval(b,20); } }""")
    for k in range(SEC): g.wait_for_timeout(1000)
    r=g.evaluate("""async()=>{ if(!window.__rec) return null; await new Promise(ok=>{ __rec.onstop=ok; __rec.stop(); }); const b=new Blob(__ch); const u=await new Promise(ok=>{ const f=new FileReader(); f.onload=()=>ok(f.result); f.readAsDataURL(b); }); return [u.split(',')[1], __say, fight&&fight.chap?fight.chap.beat:null, LOGBOOK.S.state, ac.state]; }"""); print('오류',E[:4])
    if r: open(OUT+'.webm','wb').write(base64.b64decode(r[0])); json.dump(r[1],open(OUT+'.json','w'),ensure_ascii=False); print(r[1],r[2:],len(r[0])//1024,'KB')
    b.close()
try:
    import numpy as np, subprocess; from scipy.signal import butter, sosfilt
    x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',OUT+'.webm','-f','f32le','-ac','1','-ar','24000','-'],capture_output=True,check=True).stdout,np.float32); y=sosfilt(butter(3,[300,3400],'band',fs=24000,output='sos'),x); L=lambda a,b: 20*np.log10(np.sqrt((y[int(max(0,a)*24000):int(b*24000)]**2).mean())+1e-9)
    for t,k,n in r[1]: a=t/1000; print(f'{n:14s} {a:6.1f}초  말할 때 {L(a,a+1):6.1f}dB  앞 {L(a-1.2,a-.1):6.1f}  뒤 {L(a+1.6,a+2.8):6.1f}')
except Exception as e: print('표는 못 냄',e)
