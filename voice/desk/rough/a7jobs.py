import sys,json; sys.path.insert(0,'/home/claude/work/rough'); import soldier_sys as S
K='ko-kr-'; V=['Algieba','Charon','Iapetus','Alnilam','Enceladus','Algenib','Orus','Schedar','Umbriel','Sadaltager','Rasalgethi','Gacrux',K+'csagent-2',K+'podcaster-8',K+'podcaster-10',K+'training-2',K+'storyteller-5',K+'csagent-11',K+'advisor-3',K+'techagent-9',K+'assistant-10',K+'csagent-8']
V=[v for v in V if v!='Gacrux']; J=[]
for v in V:
    for g,ids in (('b',['b1','b2']),('f',['f1','f2','f3']),('n',['n1','n2'])): J.append({'name':'sa_'+v,'models':['gemini-4-live'],'voice':v,'system':S.SYS.format(where=S.W[g]),'turns':[{'id':i,'take':t,'say':('' if not t else '한 번 더. 더 낮게, 배에 힘을 더 주고.\n')+f'[상황] {S.L[i][1]}\n[할 말] “{S.L[i][2]}”'} for i in ids for t in (0,1)]})
json.dump({'api':'v1beta','together':5,'jobs':J},open('/home/claude/work/vox/voice/live.json','w'),ensure_ascii=False,indent=1); print(len(J),'세션',sum(len(j['turns']) for j in J),'줄')
