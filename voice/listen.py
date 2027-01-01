"""만든 소리를 듣는 귀. listen.json 에 적힌 조각들을 이름을 가리고 한꺼번에 들려주고 점수와 흠을 받는다. 결과는 voice/heard/<이름>.json"""
import base64,io,json,os,subprocess,sys,time,urllib.error,wave
HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HERE); import make
OUT=os.path.join(HERE,'heard'); os.makedirs(OUT,exist_ok=True); W={}
def src(n):
    if n not in W:
        for d in ('out','ctl','clip'):
            f=os.path.join(HERE,d,n+'.flac')
            if os.path.exists(f): break
        raw=subprocess.run(['flac','-d','-s','-c',f],capture_output=True,check=True).stdout; w=wave.open(io.BytesIO(raw)); W[n]=(w.getframerate(),w.getsampwidth(),w.getnchannels(),w.readframes(w.getnframes()))
    return W[n]
def cut(c):
    r,s,ch,d=src(c['src']); a,b=int(c.get('a',0)*r)*s*ch,int(c['b']*r)*s*ch if 'b' in c else len(d); o=io.BytesIO(); w=wave.open(o,'wb'); w.setframerate(r); w.setsampwidth(s); w.setnchannels(ch); w.writeframes(d[a:b]); w.close(); return base64.b64encode(o.getvalue()).decode()
def text(d):
    if d.get('output_text'): return d['output_text']
    return ''.join(c.get('text','') for s in d.get('steps',[]) if s.get('type')=='model_output' for c in s.get('content',[]) or [] if c.get('type')=='text')
def ask(models,I,shape):
    """붐비거나 하루치를 다 쓴 모델은 건너뛰고 다음 모델에게 묻는다"""
    why=[]
    for m in models:
        for i in range(7):
            r=urllib.request.Request(make.BASE+'/interactions',data=json.dumps({'model':m,'input':I,**({'response_format':shape} if shape else {})}).encode(),headers={'x-goog-api-key':make.KEY,'Content-Type':'application/json'},method='POST')
            try:
                with urllib.request.urlopen(r,timeout=240) as f: t=text(json.load(f))
                if t: return m,t,why
                why.append(m+' 빈 답')
            except urllib.error.HTTPError as e:
                w=e.read().decode('utf8','replace')[:260]; why.append(f'{m} {e.code} {w}')
                if e.code in (500,502,503) and i<6: time.sleep(12+10*i); continue
            except Exception as e:
                why.append(f'{m} {type(e).__name__}')
                if i<2: continue
            break
        BUSY[m]=BUSY.get(m,0)+1
    raise RuntimeError(' | '.join(why))
BUSY={}
def main():
    if not make.KEY: sys.exit('열쇠가 없다')
    J=json.load(open(os.path.join(HERE,'listen.json'),encoding='utf8')); first=True
    try: L=make.call('/models?pageSize=200'); json.dump([[m['name'].split('/')[-1],m.get('supportedGenerationMethods')] for m in L.get('models',[])],open(os.path.join(OUT,'models.json'),'w'),indent=0)
    except Exception as e: print('models',str(e)[:200],flush=True)
    from concurrent.futures import ThreadPoolExecutor
    def one(q):
        f=os.path.join(OUT,q['name']+'.json')
        if os.path.exists(f): return
        I=[{'type':'text','text':q['ask']}]
        for k,c in q['clips'].items(): I+=[{'type':'text','text':f'[{k}]'},{'type':'audio','data':cut(c),'mime_type':'audio/wav'}]
        try: m,t,why=ask([m for m in q.get('models',J['models']) if BUSY.get(m,0)<3],I,q.get('shape')); json.dump({'model':m,'clips':q['clips'],'said':t,'why':why},open(f,'w'),ensure_ascii=False,indent=1); print(q['name'],m,len(t),flush=True)
        except Exception as e: print(q['name'],'ERR',str(e)[:900],flush=True); open(os.path.join(OUT,'err_'+q['name']+'.txt'),'w').write(str(e)[:3000])
    with ThreadPoolExecutor(int(J.get("together",3))) as x: list(x.map(one,J['asks']))
main()
