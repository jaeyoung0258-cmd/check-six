"""plan.json 에 적힌 대로 목소리를 만들고 대사를 시킨다. 표준 라이브러리만 쓴다
  목소리  voice/voices.json 에 번호를 남겨서 다음에도 같은 사람이 말하게 한다
  대사    voice/out/<이름>.flac, 무엇을 시켰고 어떻게 됐는지는 voice/out/log.json
  열쇠는 환경 변수로만 받고 어디에도 찍지 않는다"""
import base64,json,os,subprocess,sys,time,urllib.error,urllib.request
HERE=os.path.dirname(os.path.abspath(__file__)); OUT=os.path.join(HERE,'out'); os.makedirs(OUT,exist_ok=True)
BASE=os.environ.get('VOICE_API','https://generativelanguage.googleapis.com/v1beta'); KEY=os.environ.get('GEMINI_API_KEY','').strip(); GAP=float(os.environ.get('VOICE_GAP','22'))
LOG=[]; note=lambda **k: (LOG.append(k),print(json.dumps({a:b for a,b in k.items() if a!='sent'},ensure_ascii=False),flush=True))
def call(path,body=None):
    r=urllib.request.Request(BASE+path,data=None if body is None else json.dumps(body).encode(),headers={'x-goog-api-key':KEY,'Content-Type':'application/json'},method='GET' if body is None else 'POST')
    with urllib.request.urlopen(r,timeout=300) as f: return json.load(f)
def ask(path,body=None,tries=3):
    for i in range(tries):
        try: return call(path,body)
        except urllib.error.HTTPError as e:
            why=e.read().decode('utf8','replace')[:600]; day='per day' in why or 'PerDay' in why or 'limit: 10 requests' in why
            if e.code in (429,500,502,503) and i<tries-1 and not day: time.sleep(GAP*1.6*(i+1)); continue
            raise RuntimeError(f'{e.code} {why}')
def save(name,b64):
    w=os.path.join(OUT,name+'.wav'); open(w,'wb').write(base64.b64decode(b64)); subprocess.run(['flac','-s','-f','--best','--delete-input-file','-o',os.path.join(OUT,name+'.flac'),w],check=True)
def sound(d):
    a=(d.get('output_audio') or {}).get('data')
    for s in d.get('steps',[]):
        for c in s.get('content',[]) or []:
            if c.get('type')=='audio' and c.get('data'): a=c['data']
    return a
def main():
    if not KEY: sys.exit('GEMINI_API_KEY 가 비어 있다. 저장소 Settings > Secrets and variables > Actions 에 넣어야 한다')
    P=json.load(open(os.path.join(HERE,'plan.json'),encoding='utf8')); vf=os.path.join(HERE,'voices.json'); V=json.load(open(vf)) if os.path.exists(vf) else {}
    for q in P.get('library',[]):
        try: d=ask('/voices?'+q['query']); json.dump(d,open(os.path.join(OUT,q['name']+'.json'),'w'),ensure_ascii=False,indent=1); note(library=q['name'],n=len(d.get('voices',[])))
        except Exception as e: note(library=q['name'],error=str(e))
    for n,v in P.get('voices',{}).items():
        if n in V: continue
        try:
            d=ask('/voices',{'store':True,'voice':{'model':P['model'],'type':'prompted','display_name':n,'gender':v['gender'],'language_code':v['lang'],'prompted':{'input':v['is']}}}); V[n]=d['id']; json.dump(V,open(vf,'w'),indent=1); s=(d.get('sample_audio') or {}).get('data'); s and save('voice_'+n,s); note(voice=n,ok=True)
        except Exception as e: note(voice=n,error=str(e))
        time.sleep(2)
    first=True; full=set()
    for j in P['jobs']:
        if os.path.exists(os.path.join(OUT,j['name']+'.flac')): continue
        two='speakers' in j; L=j['lines']
        if two: C=[{'type':'text','text':l['text']+' <long pause>','annotations':[{'type':'speech_metadata','speaker':l['who'],**({'style':l['how']} if l.get('how') else {})}]} for l in L]; S={'speakers':[{'speaker':a,'voice':V.get(b,b)} for a,b in j['speakers'].items()]}
        else: C=[{'type':'text','text':('<short pause> ' if n==0 else '')+l['text']+' <long pause>','annotations':[{'type':'speech_metadata','style':l['how']}]} for n,l in enumerate(L)]; S=[{'voice':V.get(j['voice'],j['voice'])}]
        for m in j.get('models',P.get('models',[P['model']])):
            if m in full: continue
            if not first: time.sleep(GAP)
            first=False
            try:
                a=sound(ask('/interactions',{'model':m,'input':[{'type':'user_input','content':C}],'response_format':{'type':'audio'},'generation_config':{'speech_config':S}}))
                if not a: raise RuntimeError('소리가 안 왔다')
                save(j['name'],a); note(job=j['name'],ok=True,model=m,lines=len(L)); break
            except Exception as e:
                note(job=j['name'],model=m,error=str(e)[:500])
                if 'per day' in str(e) or 'PerDay' in str(e): full.add(m)
if __name__=='__main__':
    try: main()
    finally: json.dump(LOG,open(os.path.join(OUT,'log.json'),'w'),ensure_ascii=False,indent=1)
