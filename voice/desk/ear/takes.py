"""장면들을 여러 번 녹음시킬 표. 싸우는 장면은 영어 연출 노트가 더 세게 나와서 그쪽을 많이 쓴다"""
import sys,json; sys.path.insert(0,'/home/claude/work/ear'); sys.path.insert(0,'/home/claude/work/oldvoice')
import book,book_en,cast
def jobs(pre,C,scenes=None,roles=None,fight=(5,2),calm=(1,3),first=0,most=7,only=None):
    """fight, calm = (영어 지시 횟수, 한국어 지시 횟수)"""
    J=[]
    for s in book.S:
        if scenes and s['name'] not in scenes: continue
        if roles and s['role'] not in roles: continue
        L=[k for k,_ in s['lines'] if not only or k in only]
        if not L: continue
        parts=[L[i:i+most] for i in range(0,len(L),most)]
        if len(parts)>1 and len(parts[-1])<3: last=parts.pop(); parts[-1]=parts[-1]+last
        en,ko=fight if s['loud'] else calm; t=first
        for m,n in ((book_en,en),(book,ko)):
            for _ in range(n):
                for ks in parts: J.append({'name':f'{pre}_{s["name"]}','models':['gemini-4-live'],'voice':C[s['role']],'system':m.system(s),'take':t,'turns':[{'id':k,'say':book.turn(k)} for k in ks]})
                t+=1
    return J
def write(J): json.dump({'api':'v1beta','together':5,'jobs':J},open('/home/claude/work/vox/voice/live.json','w'),ensure_ascii=False,indent=1); print(len(J),'세션',sum(len(j['turns']) for j in J),'줄')
