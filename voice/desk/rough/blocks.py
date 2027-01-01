"""장면을 네 토막으로 나누어, 토막마다 어느 녹음이 제일 나은지 묻는다.  blocks.py make 머리 | read 머리"""
import sys,json,subprocess,glob,collections,random,numpy as np,soundfile as sf; sys.path[:0]=['/home/claude/work/rough','/home/claude/work/ear','/home/claude/work/oldvoice']
V='/home/claude/work/vox/voice/'; pre=sys.argv[2]; M=['gemini-4-helium','gemini-helium','gemini-3-flash-preview','gemini-3.5-flash-lite','gemini-3.1-flash-lite','gemini-3.6-flash']
B={'a':(['a1','a2','a3','a4','a5'],['g21','g22','g23','f21','f22'],'빨간 코 미그가 원호 뒤에 붙었다. 덕수가 소리쳐 알리고, 원호가 떼어 내려고 안간힘을 쓴다. 미그가 처음으로 총을 쏜다.'),
'b':(['b1','b2','b3','b4','b5','b6'],['g21','g22','g23','f21','f22'],'덕수가 원호를 살리려고 총알 앞으로 끼어든다. 원호는 말리고, 덕수는 밀고 들어온다. 마지막에 원호가 덕수의 이름을 외친다.'),
'c':(['c1','c2','c3','c4'],['g21','g22','g23','f21','f22'],'덕수의 비행기가 맞아 불이 붙었다. 원호는 뛰어내리라고 명령하고, 덕수는 덮개와 씨름한다.'),
'd':(['d1','d2','d3','d4'],['g21','g22','g23','f21','f22','g16'],'덕수의 비행기가 산 뒤로 사라졌다. 원호가 세 번 부른다. 대답이 없다. 원호는 남은 편대에게 돌아가자고 명령한다. 슬픔을 속으로 누른다.')}
if sys.argv[1]=='make':
    import film8 as F; Q=[]
    for b,(ks,src,what) in B.items():
        for s in src:
            P={k:s for k in F.TXT}
            if s=='g16': P={k:('g16' if k[0]=='d' else 'g22') for k in F.TXT}
            I,_,_=F.plan(P,dw=1.04,dd=1.0); L=[q for q in I if q[4] in ks]; t0=min(q[0] for q in L)-.15; t1=max(q[0]+len(q[1])/F.R for q in L)+.25; z=np.zeros(int((t1-t0)*F.R)); gap=0
            for at,y,*_ in L: i=int((at-t0)*F.R); z[i:i+len(y)]+=y[:len(z)-i]
            z=z/np.abs(z).max()*.85; f=f'bk_{b}_{s}'; sf.write(f'/home/claude/work/ear/{f}.wav',z,F.R); subprocess.run(['ffmpeg','-v','error','-y','-i',f'/home/claude/work/ear/{f}.wav','-ac','1','-ar','16000','-sample_fmt','s16',V+f'clip/{f}.flac'],check=True)
        for i,m in enumerate(M):
            o=src[:]; random.Random(i*7+ord(b)).shuffle(o); K='ABCDEFG'[:len(o)]; T={'type':'object','properties':{k:{'type':'string'} for k in K},'required':list(K)}
            ask=f'''너는 한국 전쟁영화의 음향감독이다. 같은 대본을 {len(o)}가지로 연기한 전투기 무전 녹음을 듣고, 극장에 걸 하나를 고른다.
장면: 1952년 평양 하늘. {what}
대사: {" / ".join(F.TXT[k] for k in ks)}
감독이 바라는 것: 낮고 굵은 군인의 목소리. 이를 악물고 짧게 받아치는 실전 무전. 숨 막히고 멋있어야 한다. 흐느끼거나 애원하거나 겁먹은 소리, 새된 소리, 만화 더빙 소리, 책 읽는 소리, 뭉개져서 못 알아듣는 소리는 안 된다.
칭찬하지 말고 들리는 대로만 판단해라. rank 에 좋은 것부터 글자를 모두 늘어놓는다. notes 에는 글자마다 어떻게 들리는지, 어느 말이 어색한지 한 문장으로 적는다.'''
            Q.append({'name':f'{pre}_{b}_{m}','models':[m],'ask':ask,'clips':{k:{'src':f'bk_{b}_{s}'} for k,s in zip(K,o)},'shape':{'type':'text','mime_type':'application/json','schema':{'type':'object','properties':{'rank':{'type':'array','items':{'type':'string'}},'notes':T},'required':['rank','notes']}}})
    json.dump({'together':3,'models':[],'asks':Q},open(V+'listen.json','w'),ensure_ascii=False,indent=1); print(len(Q),'번')
else:
    for b in B:
        S=collections.Counter(); n=0; print('=====',b,B[b][2])
        for p in sorted(glob.glob(V+f'heard/{pre}_{b}_*.json')):
            d=json.load(open(p))
            try: s=json.loads(d['said'].strip().removeprefix('```json').removesuffix('```'))
            except Exception as e: print(p,repr(e)[:60]); continue
            g=lambda k:d['clips'].get(k.strip()[:1],{}).get('src','?').split('_')[-1]; R=[g(k) for k in s['rank']]; n+=1; print('##',d['model'],' > '.join(R))
            for k in s['notes']: print('     ',g(k),s['notes'][k][:140])
            for i,k in enumerate(R): S[k]+=len(R)-i
        print('합계',n,S.most_common())
    for p in glob.glob(V+f'heard/err_{pre}_*.txt'): print(p.split('/')[-1],open(p).read()[:90])
