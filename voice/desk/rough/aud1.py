import json,sys; sys.path.insert(0,'/home/claude/work/rough'); import sys_ko as S
V=[v['id'] for v in json.load(open('/home/claude/work/vox/voice/live/voices_ko.json')) if v['gender']=='male']
ST='Algenib Fenrir Orus Enceladus Charon Alnilam Zubenelgenubi Puck Umbriel Iapetus Rasalgethi Sadaltager Schedar Achird Algieba Sadachbia Gacrux'.split()
J=[]
for v in V+ST:
    for w in 'DWC':
        t=[{'id':k,'say':x} for k,r,x in S.T if r==w]
        J.append({'name':f'ra_{v}','models':['gemini-4-live'],'voice':v,'system':S.system(w),'take':0,'turns':t})
for v in ['Algenib','Fenrir','ko-kr-podcaster-8','ko-kr-csagent-2','ko-kr-commercial-7']:
    for n,tp in enumerate((1.5,2.0)):
        for w in 'DWC': J.append({'name':f'rt_{v}','models':['gemini-4-live'],'voice':v,'system':S.system(w),'take':n+1,'config':{'temperature':tp},'turns':[{'id':k,'say':x} for k,r,x in S.T if r==w]})
json.dump({'api':'v1beta','together':5,'jobs':J},open('/home/claude/work/vox/voice/live.json','w'),ensure_ascii=False,indent=1); print(len(J),'세션',sum(len(j['turns']) for j in J),'줄')
