import sys,json; sys.path.insert(0,'/home/claude/work/ear'); import cast,takes,book; from again import climb,KEY
C=cast.A
J=climb('ng',C,['en','ko','en'])+climb('ng',C,['ko','en'],only=KEY,first=9)
J+=takes.jobs('nh',C,only={'b85','r701','r724','b29','p2','r722','r723','r512','r725'},fight=(0,0),calm=(2,4)); takes.write(J); n=[(j['name'],t['id'],t.get('take',j['take'])) for j in J for t in j['turns']]; assert len(n)==len(set(n)); print('겹치는 이름 없음, 기다릴 시간',round(len(n)/58,1),'분')
json.dump({'models':[],'asks':[]},open('/home/claude/work/vox/voice/listen.json','w'))
