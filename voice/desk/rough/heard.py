import json,glob,sys
pre=sys.argv[1]
for p in sorted(glob.glob(f'/home/claude/work/vox/voice/heard/{pre}*.json')):
    d=json.load(open(p)); print('##',d['model'],{k:v['src'] for k,v in d['clips'].items()})
    try:
        s=json.loads(d['said'].strip().removeprefix('```json').removesuffix('```'))
        for k in d['clips']:
            q=s[k]; print('  ',k,d['clips'][k]['src'],{x:v for x,v in q.items() if x not in('bad','fix')}); [print('       ',b['sec'],b['why'][:160]) for b in q.get('bad',[])]; print('       고칠 것',q.get('fix','')[:240])
        print('   나은 쪽',str(s.get('better'))[:200],'=',d['clips'].get(str(s.get('better'))[:1],{}).get('src'))
    except Exception as e: print(repr(e),d['said'][:600])
for p in sorted(glob.glob(f'/home/claude/work/vox/voice/heard/err_{pre}*.txt')): print(p.split('/')[-1],open(p).read()[:260])
