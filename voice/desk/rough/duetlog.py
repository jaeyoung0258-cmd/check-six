import json,sys
L=json.load(open('/home/claude/work/vox/voice/duet/log.json')); E=[l for l in L if 'error' in l]; print('오류',len(E),[e['error'][:90] for e in E[:4]]); R={}
for l in L:
    if 'said' in l: R.setdefault((l['scene'],l['take']),{})[l['i']]=l
for k,q in sorted(R.items()):
    if len(sys.argv)>1 and k[0] not in sys.argv[1].split(','): continue
    print(k,round(sum(x['sec'] for x in q.values()),1))
    for i,x in sorted(q.items()): print('   ',x['id'],x['who'],x['sec'],x['said'].replace('\n',' / '))
