"""손질이 끝난 소리를 임무마다 한 파일로 묶고 voxtab.js 를 쓴다.  pack5.py 폴더   폴더 안의 <번호>.wav, <번호>_b.wav …, lead.json(말보다 먼저 들리는 소리의 길이)"""
import sys,os,json,subprocess,re,glob,numpy as np,soundfile as sf; sys.path[:0]=['/home/claude/work/script']
import chap5 as C
ROOT='/home/claude/check-six'; OUT=ROOT+'/war/vox'; RATE='96k'; d=sys.argv[1]
T=dict(re.findall(r"(\w+): '((?:[^'\\]|\\.)*\|(?:[^'\\]|\\.)*)'",open(ROOT+'/lines.js',encoding='utf8').read())); ST={q[1]:q[3] for k in C.S for q in C.rows(k)}
M4={f'r{i}' for i in (*range(431,446),450)}
CALL={'r717','r724','r725'}      # 차례로 대답하는 말. 겹치지 않게
def hot(i): return i in M4 or i[0] in 'rgp' and '!' in T[i] and i not in CALL
pack=lambda k:'g' if k[0]=='g' else 'm0' if k[0]=='p' else 'm'+k[1]
K=[k for k in T if '_' not in k and os.path.exists(f'{d}/{k}.wav')]; P,TAB,tot={},{},0; R=32000
for k in K:
    for n in [k]+[k+s for s in ('_b','_c') if os.path.exists(f'{d}/{k}{s}.wav')]:
        y,r=sf.read(f'{d}/{n}.wav'); assert r==R,n; q=P.setdefault(pack(k),[np.zeros(int(R*.14))]); at=[round(sum(len(z) for z in q)/R,3),round(len(y)/R,3)]; q+=[y,np.zeros(int(R*.22))]
        if n==k: TAB[k]=[pack(k),*at]
        elif len(TAB[k])==3: TAB[k].append([at])
        else: TAB[k][3].append(at)
for k in TAB:
    if hot(k): TAB[k]=(TAB[k]+[0])[:4]+[1]
f=d+'/lead.json'
for k,v in (json.load(open(f)) if os.path.exists(f) else {}).items():
    if k in TAB: TAB[k]=(TAB[k]+[0,0])[:5]+[round(v,2)]
for n,q in P.items():
    w,o=f'/tmp/_{n}.wav',f'{OUT}/{n}.mp3'; sf.write(w,np.concatenate(q),R); subprocess.run(['ffmpeg','-y','-v','error','-i',w,'-ac','1','-c:a','libmp3lame','-b:a',RATE,'-compression_level','0','-write_xing','1',o],check=True); tot+=os.path.getsize(o); print(n,len(q)//2,'줄',round(sum(len(z) for z in q)/R,1),'초',os.path.getsize(o))
open(ROOT+'/voxtab.js','w',encoding='utf8').write("'use strict';\n/* 말마다의 목소리의 자리. [묶음, 시작, 길이(초), [[다른 녹음의 시작, 길이] …] 나 0, 급한 말이면 1, 말보다 먼저 들리는 소리(초)]。tools/voice/pack.py 가 쓴다 */\nconst VOXTAB = "+json.dumps(TAB,ensure_ascii=False,separators=(',',':')).replace('"',"'")+';\n'); print(len(TAB),'줄',tot,'소리 없는 줄',[k for k in T if '_' not in k and k not in TAB])
