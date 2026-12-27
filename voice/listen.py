"""만든 소리를 듣는 귀. listen.json 에 적힌 조각들을 이름을 가리고 한꺼번에 들려주고 점수와 흠을 받는다. 결과는 voice/heard/<이름>.json"""
import base64,io,json,os,subprocess,sys,time,urllib.error,wave
HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HERE); import make
OUT=os.path.join(HERE,'heard'); os.makedirs(OUT,exist_ok=True); W={}
def src(n):
    if n not in W:
        for d in ('out','ctl'):
            f=os.path.join(HERE,d,n+'.flac')
            if os.path.exists(f): break
        raw=subprocess.run(['flac','-d','-s','-c',f],capture_output=True,check=True).stdout; w=wave.open(io.BytesIO(raw)); W[n]=(w.getframerate(),w.getsampwidth(),w.getnchannels(),w.readframes(w.getnframes()))
    return W[n]
def cut(c):
    r,s,ch,d=src(c['src']); a,b=int(c.get('a',0)*r)*s*ch,int(c['b']*r)*s*ch if 'b' in c else len(d); o=io.BytesIO(); w=wave.open(o,'wb'); w.setframerate(r); w.setsampwidth(s); w.setnchannels(ch); w.writeframes(d[a:b]); w.close(); return base64.b64encode(o.getvalue()).decode()
def text(d):
    if d.get('output_text'): return d['output_text']
    return ''.join(c.get('text','') for s in d.get('steps',[]) if s.get('type')=='model_output' for c in s.get('content',[]) or [] if c.get('type')=='text')
def main():
    if not make.KEY: sys.exit('열쇠가 없다')
    J=json.load(open(os.path.join(HERE,'listen.json'),encoding='utf8')); first=True
    for q in J['asks']:
        f=os.path.join(OUT,q['name']+'.json')
        if os.path.exists(f): continue
        if not first: time.sleep(13)
        first=False; I=[{'type':'text','text':q['ask']}]
        for k,c in q['clips'].items(): I+=[{'type':'text','text':f'[{k}]'},{'type':'audio','data':cut(c),'mime_type':'audio/wav'}]
        try: d=make.ask('/interactions',{'model':J['model'],'input':I,**({'response_format':q['shape']} if q.get('shape') else {})}); t=text(d); json.dump({'clips':q['clips'],'said':t},open(f,'w'),ensure_ascii=False,indent=1); print(q['name'],'ok',len(t),flush=True)
        except Exception as e: print(q['name'],'ERR',str(e)[:500],flush=True); open(os.path.join(OUT,'err_'+q['name']+'.txt'),'w').write(str(e)[:1500])
main()
