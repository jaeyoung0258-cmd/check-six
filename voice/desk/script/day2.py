"""하루치 녹음을 한꺼번에 처리한다.
  day2.py jobs              내일 보낼 일감을 적는다 (3.8 음성 모델 둘로 열 장면씩, 3.1 로 여덟)
  day2.py cut [이름 …]      받은 녹음에서 줄 자리를 찾는다 → takes/<이름>.json
  day2.py measure [장면 …]  줄마다 입힌 뒤의 또렷함, 같은 사람인지, 길이를 잰다 → takes/measure.json
  day2.py table             장면과 녹음마다의 요약
  day2.py ask 머리 [장면 …] 장면을 토막으로 나누어 녹음끼리 견주게 한다 → voice/listen.json
  day2.py read 머리         대답을 모아 토막마다 순위를 낸다 → takes/rank.json
  day2.py pick              순위와 잰 값으로 토막마다 녹음을 고르고, 못 쓸 줄만 다른 녹음에서 메운다 → takes/day2.json"""
import sys,os,json,glob,subprocess,collections,random,numpy as np
sys.path[:0]=['/home/claude/work/rough','/home/claude/work/ear','/home/claude/work/oldvoice','/home/claude/work/script']; TV='/home/claude/check-six/tools/voice'; sys.path.append(TV)
import importlib.util
def repo(n): s=importlib.util.spec_from_file_location('repo_'+n,f'{TV}/{n}.py'); m=importlib.util.module_from_spec(s); s.loader.exec_module(m); return m
import scenes as C
V='/home/claude/work/vox/voice/'; T='/home/claude/work/takes/'; PLAN={51:'WY',52:'GDO',53:'HW',54:'DW1',55:'OW',56:'KJ',57:'DW2',58:'SR',59:'HD',60:'NN'}; PLAN31={51:'WY',52:'GDO',53:'HW',54:'KJ',55:'TB',56:'DW1',57:'OW',58:'SR'}; TWICE={'GDO','HW','DW1','OW','KJ','DW2','SR','HD'}      # g 는 짧은 장면을 한 번에 두 벌씩 읽힌다. 둘째 벌은 이름 끝에 x
SC={**{f'{m}{n}':s for n,s in PLAN.items() for m in 'fg'},**{f'g{n}x':s for n,s in PLAN.items() if s in TWICE},**{f'a{n}':s for n,s in PLAN31.items()},'b31':'C','a31':'C','a32':'NN','b32':'NN','a33':'HD','b33':'HD','b35':'TB','a34':'SR','a35':'OW','a36':'KJ','a41':'DW1','a42':'DW2','b43':'HW'}
def cuts(k):      # 장면을 들려줄 만한 토막으로. 쉬는 데서 나누고, 길면 여덟 줄쯤에서 한 번 더 나눈다
    B=[[]]
    for r in C.S[k][1]:
        if r=='---': B.append([])
        else: B[-1].append(r[1])
    out=[]
    for b in B:
        n=max(1,round(len(b)/8)); e=[round(i*len(b)/n) for i in range(n+1)]; out+=[b[x:y] for x,y in zip(e,e[1:])]
    Q=[]
    for b in out:      # 너무 짧은 토막은 앞에 붙인다
        if Q and (len(b)<3 or len(Q[-1])<3): Q[-1]+=b
        else: Q.append(b)
    return Q
def have(k): return [n for n,s in SC.items() if s==k and os.path.exists(T+n+'.json') and os.path.exists(T+n+'.flac')]
def twice(j,k):      # 같은 장면을 한 요청에 두 번. 둘째 벌은 더 거칠게, 또는 더 툭툭
    R=C.rows(k); T=j['turns']; out=list(T)
    for n,(q,t) in enumerate(zip(R,T)): out.append({**t,'text':('<long pause> ' if n==0 and not t['text'].startswith('<') else '')+t['text'],'style':t['style']+(', angrier and faster than the last take' if C.loud(q[1]) else ', more offhand than the last take')})
    return {**j,'turns':out}
# 승호리의 두 줄만 여러 벌. 같은 목소리로, 말투만 바꿔 가며 한 요청에 여섯 번씩
URGE=['screaming over the engine, words tumbling out, no gap at all','terrified for his friend, shouting faster and faster','barking orders, voice breaking with effort','roaring at him, furious, very fast','shouting while straining in a hard turn, breathless, very fast','clipped, explosive, every word on top of the last one']
LAST=['low commander voice, starts as an order, throat closing, holding everything back','a flat order, then a breath he cannot finish, the last word almost lost','hoarse and slow, every word costs him, guilt under the order','forced steady voice for his men, gives way for an instant, then steady again','exhausted, empty, barely moving his lips, still an order','angry at himself, jaw clenched, low, the last word scraped out']
def special(name,model,form):
    T=[]
    for st in URGE: T+=[{'speaker':'D','text':'원호! 뒤에 빨간 코!','style':'shouted radio warning, low and rough, very fast'},{'speaker':'W','text':'봤어! 떼고 있어!','style':'low hoarse chest voice, straining, fast'},{'speaker':'D','text':'더 꺾어! 안 떨어져!','style':st},{'speaker':'D','text':'더! 더!','style':'two explosive screams, rough, right after'}]
    for st in LAST: T+=[{'speaker':'W','text':'<long pause> 심덕수! 대답해!','style':'one hoarse furious roar'},{'speaker':'W','text':'<long pause> 전원, 남쪽으로.','style':st},{'speaker':'W','text':'<long pause> 돌아간다.','style':st+', quieter, almost to himself, not crying'}]
    return {'name':name,'model':model,'form':form,'speakers':[{'speaker':'D','voice':'Charon'},{'speaker':'W','voice':'Algenib'}],'turns':T}
def jobs():
    import jobs5; J=[]
    for n,s in PLAN.items():
        J.append(jobs5.make(f'f{n}:{s}:f:1') if s!='NN' else special('fx1','gemini-3.8-flash-tts',1)); g=jobs5.make(f'g{n}:{s}:g:2'); J.append(twice(g,s) if s in TWICE else g)
    J+=[jobs5.make(f'a{n}:{s}:a') for n,s in PLAN31.items()]
    json.dump({'gap':1,'jobs':J},open('/home/claude/work/script/tomorrow.json','w'),ensure_ascii=False,indent=1); print(len(J),[(j['name'],SC.get(j['name'],'두 줄'),len(j.get('turns',[]))) for j in J])
def cut(names):
    os.environ.setdefault('ASR','/home/claude/work/asr/ko/sherpa-onnx-zipformer-korean-2024-06-24'); R=repo('cut')
    for n in names or [n for n in SC if n[-1]!='x' and os.path.exists(V+f'talk/{n}.flac') and not os.path.exists(T+n+'.json')]:
        f=V+f'talk/{n}.flac'; two=n+'x' in SC
        if not os.path.exists(f): print(n,'없다'); continue
        for m in (n,n+'x') if two else (n,):
            if not os.path.exists(T+m+'.flac'): os.symlink(f,T+m+'.flac')
        N=C.rows(SC[n]); d=float(subprocess.run(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',f],capture_output=True,text=True).stdout); A=R.find(f,[q[2] for q in N]*(2 if two else 1))
        for m,B in ((n,A[:len(N)]),(n+'x',A[len(N):])) if two else ((n,A),):
            L=[{'id':q[1],**l} for q,l in zip(N,B) if l]; json.dump(L,open(T+m+'.json','w'),ensure_ascii=False,indent=0); print(m,SC[m],f'{d:.0f}초',len(L),'/',len(N),'줄, 맞은 정도',round(float(np.mean([l['ok'] for l in L] or [0])),2),'없는 줄',[q[1] for q in N if q[1] not in {l['id'] for l in L}],flush=True)
def measure(ks):
    import ear,who,same; from scipy.signal import resample_poly; D=repo('dress'); f=T+'measure.json'; M=json.load(open(f)) if os.path.exists(f) else {}
    REF=refs()
    for k in ks or C.S:
        for n in have(k):
            if n in M and not ks: continue
            x=ear.load(T+n+'.flac',24000).astype('f4'); G={}
            for l in json.load(open(T+n+'.json')):
                i=l['id']; w=C.Q[i][0]; y=np.concatenate([x[int(max(0,a-.02)*24000):int((b+.05)*24000)] for a,b in l['parts']])
                z,_=D.dress(i,T+n+'.flac',{}); h=ear.hear(resample_poly(z,1,z_r(D)//16000).astype('f4')); g=same.group(k,w); e=same.em(y) if len(y)>4800 else None
                G[i]={'ok':round(float(ear.match(C.Q[i][2],h)),2),'raw':l['ok'],'heard':h,'same':round(float(e@REF[g]),2) if e is not None and g in REF else None,'sec':round(len(y)/24000,2)}
            M[n]=G; json.dump(M,open(f,'w'),ensure_ascii=False,indent=0); print(n,k,'또렷함',round(float(np.mean([q['ok'] for q in G.values()])),2),'같은 사람',round(float(np.mean([q['same'] for q in G.values() if q['same'] is not None] or [0])),2),'뭉갠 줄',[i for i,q in G.items() if q['ok']<.5],'먼 줄',[i for i,q in G.items() if (q['same'] or 1)<.45],flush=True)
def z_r(D): return D.post.R
def refs():      # 사람마다의 기준. 3.8 모델이 낸 목소리를 먼저 쓴다
    import ear,same; P=T+'refs.npz'; A=collections.defaultdict(list)
    for n,k in SC.items():
        if not os.path.exists(T+n+'.json') or n[0]=='b' and k not in ('C','TB'): continue
        x=ear.load(T+n+'.flac',24000).astype('f4')
        for l in json.load(open(T+n+'.json')):
            A[(same.group(k,C.Q[l['id']][0]),n[0] in 'fg')].append(np.concatenate([x[int(a*24000):int(b*24000)] for a,b in l['parts']]))
    for n in ('g22','g23'):
        x=ear.load(T+n+'.flac',24000).astype('f4')
        for l in json.load(open(T+n+'.json')):
            if l['id'] in C.Q: A[(same.group('M4B',C.Q[l['id']][0]),True)].append(np.concatenate([x[int(a*24000):int(b*24000)] for a,b in l['parts']]))
    R={}
    for g in {q[0] for q in A}:
        L=A.get((g,True)) or A[(g,False)]
        if sum(map(len,L))<24000*6: L=L+A.get((g,False),[])
        e=same.em(np.concatenate(L)[:24000*70]); R[g]=e/np.linalg.norm(e)
    return R
def table():
    M=json.load(open(T+'measure.json'))
    for k in C.S:
        for j,b in enumerate(cuts(k)):
            print(k,j,b[0],'…',b[-1],len(b),' | '.join(f"{n} {np.mean([M[n][i]['ok'] if i in M[n] else 0 for i in b]):.2f}/{np.mean([M[n][i]['same'] or .6 if i in M[n] else 0 for i in b]):.2f}" for n in have(k) if n in M))
WHAT={'HW':'1944년 대구, 비행학교 격납고. 비행을 가르치는 형이 동생에게 마지막 시험을 설명한다. 뒤에는 조종석에서 총에 맞았을 때 지르는 짧은 말.','HD':'1944년 대구 하늘. 비행을 가르치는 형이 학생들과 모의 공중전을 하면서 무전으로 가르친다.','DW1':'1950년. 친구 둘이 정찰기로 해안을 날다가 숨어 있는 군대를 보고, 얼마 뒤 무스탕으로 강을 건너는 사람들을 지키며 첫 공중전을 한다.','DW2':'1951년 겨울 동해와 평양 가는 길. 두 친구가 폭격기를 막다가 처음 보는 빨간 코 미그에게 쫓긴다.','OW':'1952년 승호리. 사흘 전에 친구를 잃은 편대장이 부하들과 다리를 끊고, 혼자 빨간 코 미그에게 맞선다.','SR':'1952년 북쪽 미그 편대. 지친 중대장이 어린 조종사 셋을 살려서 데리고 들어오려고 싸운다.','WY':'1953년 전쟁 마지막 저녁. 편대장이 어린 부하 셋을 데리고 나가서 모두 데리고 들어온다.','KJ':'같은 저녁, 어린 조종사들이 편대장에게 소리쳐 알린다.','TB':'관제소의 병사가 조종사들에게 무전으로 알리고, 폭격조장이 다리를 치다가 실패한다.','GDO':'공중전 중에 두 사람이 편대장에게 짧게 질러 알리는 무전.','C':'천막 안. 마흔 넘은 비행대장이 지도 앞에서 조종사들에게 다음 임무를 설명한다.','NN':'전쟁이 끝나고 몇 해 뒤의 밤. 조종사가 마주 앉은 한 사람에게 지난 일을 이야기한다. 중간에는 형이 동생에게 말한다.'}
EARS=['gemini-4-helium','gemini-3-flash-preview','gemini-3.6-flash','gemini-3.8-flash','gemini-3.5-flash-lite','gemini-3.1-flash-lite','gemini-flash-lite-latest']
def ask(pre,ks,each=int(os.environ.get('EACH','4'))):
    D=repo('dress'); import soundfile as sf; Q=[]; turn=0
    for k in ks or [s for s in dict.fromkeys(PLAN.values())]:
        H=have(k)
        for j,b in enumerate(cuts(k)):
            use=[]
            for n in H:
                L={l['id'] for l in json.load(open(T+n+'.json'))}
                if sum(i in L for i in b)<len(b)*.8: continue
                z=[]
                for i in b:
                    if i in L: y,_=D.dress(i,T+n+'.flac',{}); z+=[y,np.zeros(int((.22 if C.loud(i) else .5)*D.post.R))]
                z=np.concatenate(z); z=z/np.abs(z).max()*.85; f=f'd_{k}_{j}_{n}'; sf.write(f'/tmp/{f}.wav',z,D.post.R); subprocess.run(['ffmpeg','-v','error','-y','-i',f'/tmp/{f}.wav','-ac','1','-ar','16000','-sample_fmt','s16',V+f'clip/{f}.flac'],check=True); os.remove(f'/tmp/{f}.wav'); use.append(f)
            if len(use)<2: continue
            hot=sum(C.loud(i) for i in b)>len(b)/2; want='낮고 굵은 군인의 목소리. 이를 악물고 짧게 받아치는 실전 무전. 숨 막히고 멋있어야 한다. 흐느끼거나 애원하는 소리, 새된 소리, 만화 더빙, 책 읽는 소리, 뭉개져서 못 알아듣는 소리는 안 된다.' if hot else '낮고 거친 진짜 군인의 말. 사람이 사람에게 하는 말처럼 들려야 한다. 말마다 빠르기와 힘이 달라야 한다. 책 읽는 소리, 아나운서, 내레이션, 만화 더빙, 가벼운 목소리는 안 된다.'
            for t in range(each):
                m=EARS[turn%len(EARS)]; turn+=1; o=use[:]; random.Random(turn*17+j).shuffle(o); K='ABCDEFG'[:len(o)]; S={'type':'object','properties':{x:{'type':'string'} for x in K},'required':list(K)}
                q=f'''너는 한국 전쟁영화의 음향감독이다. 같은 대본을 {len(o)}가지로 연기한 녹음을 듣고, 극장에 걸 하나를 고른다.
장면: {WHAT[k]}
대사: {" / ".join(C.Q[i][2] for i in b)}
감독이 바라는 것: {want}
칭찬하지 말고 들리는 대로만 판단해라. rank 에 좋은 것부터 글자를 모두 늘어놓는다. notes 에는 글자마다 어떻게 들리는지, 어느 말이 어색한지 한 문장으로 적는다.'''
                Q.append({'name':f'{pre}_{k}_{j}_{t}','models':[m]+[e for e in EARS if e!=m][turn%3:turn%3+2],'ask':q,'clips':{x:{'src':f} for x,f in zip(K,o)},'shape':{'type':'text','mime_type':'application/json','schema':{'type':'object','properties':{'rank':{'type':'array','items':{'type':'string'}},'notes':S},'required':['rank','notes']}}})
    json.dump({'together':5,'models':[],'asks':Q},open(V+'listen.json','w'),ensure_ascii=False,indent=1); print(len(Q),'번 묻기')
def read(pre):
    R=collections.defaultdict(lambda:collections.defaultdict(list)); N=collections.defaultdict(list)
    for p in sorted(glob.glob(V+f'heard/{pre}_*.json')):
        try: d=json.load(open(p)); s=json.loads(d['said'].strip().removeprefix('```json').removesuffix('```'))
        except Exception as e: print(p,repr(e)[:60]); continue
        g=lambda k:d['clips'].get(k.strip()[:1],{}).get('src','?_?_?_?').split('_'); L=[g(k) for k in s['rank'] if k.strip()[:1] in d['clips']]
        for i,(_,k,j,n) in enumerate(L): R[f'{k}_{j}'][n].append((len(L)-1-i)/max(1,len(L)-1))
        for k,t in s['notes'].items():
            q=g(k); N['_'.join(q[1:])].append(t[:150])
    O={b:{n:[round(float(np.mean(v)),2),len(v)] for n,v in q.items()} for b,q in R.items()}; json.dump(O,open(T+'rank.json','w'),indent=0); json.dump(N,open(T+'notes.json','w'),ensure_ascii=False,indent=0)
    for b,q in O.items(): print(b,sorted(((v[0],n,v[1]) for n,v in q.items()),reverse=True))
    print('못 들은 것',[os.path.basename(p)[4:-4] for p in glob.glob(V+f'heard/err_{pre}_*.txt')])
def pick():      # 한 사람의 말에 다른 모델의 목소리를 섞지 않는다. 이름이 같아도 모델이 다르면 다른 사람으로 들린다
    M=json.load(open(T+'measure.json')); O=json.load(open(T+'rank.json')) if os.path.exists(T+'rank.json') else {}; P={}; miss=[]
    good=lambda n,i: i in M.get(n,{}) and M[n][i]['ok']>=.5 and (M[n][i]['same'] or .6)>=(.45 if M[n][i]['sec']>=1 else .38)
    def val(n,k,j,b): q=O.get(f'{k}_{j}',{}); return q.get(n,[.45,0])[0]+.8*np.mean([M[n][i]['ok'] if i in M[n] else 0 for i in b])+.5*np.mean([M[n][i]['same'] or .6 if i in M[n] else 0 for i in b])
    for k in C.S:
        if k=='M4B': continue
        H=[n for n in have(k) if n in M and (n[0]!='b' or k in ('C','TB'))]; B=cuts(k)
        if k in ('C','TB'):      # 한 장면에만 나오는 사람들. 장면 전체를 한 모델로
            fam=max({n[0] for n in H},key=lambda m:max(np.mean([val(n,k,j,b) for j,b in enumerate(B)]) for n in H if n[0]==m)); H=[n for n in H if n[0]==fam]
        for j,b in enumerate(B):
            L=sorted(H,key=lambda n:val(n,k,j,b),reverse=True)
            if not L: miss+=b; continue
            for i in b:
                c=[n for n in L if good(n,i)]; n=c[0] if c else max((n for n in L if i in M[n]),key=lambda n:M[n][i]['ok'],default=None)
                if n is None: miss.append(i); continue
                P[i]=n+'.flac'
                if not c: miss.append(i+'?')
            print(k,j,[(n,round(float(val(n,k,j,b)),2)) for n in L],'메운 줄',[(i,P[i][:-5]) for i in b if i in P and P[i][:-5]!=L[0]])
    json.dump(P,open(T+'day2.json','w'),indent=0); print(len(P),'줄. 아쉬운 줄',miss)
def cutx(n='fx1'):      # 승호리의 두 줄만 여러 벌 받은 것
    import ear,same; from scipy.signal import resample_poly; os.environ.setdefault('ASR','/home/claude/work/asr/ko/sherpa-onnx-zipformer-korean-2024-06-24'); R=repo('cut'); q=special(n,'m',1)['turns']; ids={'원호! 뒤에 빨간 코!':'r431','봤어! 떼고 있어!':'r432','더 꺾어! 안 떨어져!':'r433','더! 더!':'r458','심덕수! 대답해!':'r450','전원, 남쪽으로.':'r451','돌아간다.':'r457'}
    f=V+f'talk/{n}.flac'; X=[t['text'].replace('<long pause> ','') for t in q]; L=R.find(f,X); REF=refs(); x=ear.load(f,24000).astype('f4'); N=collections.Counter(); out=[]
    for t,l,tn in zip(X,L,q):
        i=ids[t]; c=N[i]; N[i]+=1
        if not l: print(i,c,'없다'); continue
        y=np.concatenate([x[int(max(0,a-.02)*24000):int((b+.05)*24000)] for a,b in l['parts']]); g=same.group('M4B',tn['speaker']); out.append({'id':i,'n':c,**l}); print(i,c,l['ok'],l['heard'],'같은 사람',round(float(same.em(y)@REF[g]),2),round(len(y)/24000,2),'초',tn['style'][:50])
    json.dump(out,open(T+n+'.json','w'),ensure_ascii=False,indent=0)
if __name__=='__main__':
    a=sys.argv[1]; r=sys.argv[2:]; {'jobs':jobs,'table':table,'pick':pick}[a]() if a in ('jobs','table','pick') else cut(r) if a=='cut' else measure(r) if a=='measure' else ask(r[0],r[1:]) if a=='ask' else cutx(*r) if a=='cutx' else read(r[0])
