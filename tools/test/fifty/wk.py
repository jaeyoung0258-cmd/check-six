"""WebKit(사파리와 같은 엔진)로 열어 본다. python3 wk.py 주소 이름 [초]"""
import json, os, subprocess, sys, time, urllib.request, base64, signal
class WK:
    def __init__(s, w=900, h=480, port=4455, disp=':77'):
        env={**os.environ,'DISPLAY':disp,'WEBKIT_DISABLE_SANDBOX_THIS_IS_DANGEROUS':'1','WEBKIT_DISABLE_DMABUF_RENDERER':'1','LIBGL_ALWAYS_SOFTWARE':'1','GDK_BACKEND':'x11','NO_AT_BRIDGE':'1','no_proxy':'127.0.0.1,localhost'}; env.pop('http_proxy',None); env.pop('HTTP_PROXY',None)
        s.x=subprocess.Popen(['Xvfb',disp,'-screen','0',f'{w}x{h}x24','-ac'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1)
        s.d=subprocess.Popen(['WebKitWebDriver',f'--port={port}'],env=env,stdout=open('/tmp/wkd.log','w'),stderr=subprocess.STDOUT); time.sleep(1); s.u=f'http://127.0.0.1:{port}'
        r=s.call('POST','/session',{'capabilities':{'alwaysMatch':{'browserName':'MiniBrowser','pageLoadStrategy':'none','webkitgtk:browserOptions':{'binary':'/usr/lib/x86_64-linux-gnu/webkit2gtk-4.1/MiniBrowser','args':['--automation']}}}},t=60); s.id=r['value']['sessionId']; print(r['value']['capabilities'].get('browserVersion'))
        s.call('POST',f'/session/{s.id}/timeouts',{'script':40000,'pageLoad':170000,'implicit':0}); s.call('POST',f'/session/{s.id}/window/rect',{'width':w,'height':h,'x':0,'y':0})
    def call(s,m,p,b=None,t=180):
        q=urllib.request.Request(s.u+p,method=m,data=None if b is None else json.dumps(b).encode(),headers={'Content-Type':'application/json'}); op=urllib.request.build_opener(urllib.request.ProxyHandler({}))
        try: return json.loads(op.open(q,timeout=t).read())
        except urllib.error.HTTPError as e: return {'error':json.loads(e.read())}
    def go(s,url): return s.call('POST',f'/session/{s.id}/url',{'url':url})
    def ev(s,js,*a): r=s.call('POST',f'/session/{s.id}/execute/sync',{'script':js,'args':list(a)}); return r.get('value') if 'error' not in r else r['error']
    def eva(s,js,*a): r=s.call('POST',f'/session/{s.id}/execute/async',{'script':js,'args':list(a)}); return r.get('value') if 'error' not in r else r['error']
    def shot(s,p): r=s.call('GET',f'/session/{s.id}/screenshot'); open(p,'wb').write(base64.b64decode(r['value'])) if 'value' in r else print(r); return p
    def close(s):
        try: s.call('DELETE',f'/session/{s.id}',t=10)
        except Exception: pass
        for p in (s.d,s.x): p.terminate()
if __name__=='__main__':
    K=WK(); K.go(sys.argv[1]); t=time.time(); n=float(sys.argv[3]) if len(sys.argv)>3 else 60
    while time.time()-t<n:
        time.sleep(4); r=K.ev("return [document.readyState, document.body && document.body.className, document.getElementById('loadNum') && document.getElementById('loadNum').textContent, document.getElementById('load') && document.getElementById('load').innerText.slice(0,120), typeof mode !== 'undefined' ? mode : null]"); print(round(time.time()-t),r)
        if isinstance(r,list) and r[1] and 'ready' in r[1]: break
    print(K.ev("const g=document.createElement('canvas').getContext('webgl2'); return [navigator.userAgent, !!g, g && g.getParameter(g.VERSION), g && g.getExtension('WEBGL_debug_renderer_info') && g.getParameter(37446), typeof DecompressionStream]")); K.shot(f'work/out/{sys.argv[2]}.png'); K.close()
