import json,sys; R=json.load(open(f'/home/claude/work/rough/gm_{sys.argv[1]}.json')); K=sys.argv[2].split(',') if len(sys.argv)>2 else []
for k in K:
    print(k)
    for p,d in sorted(((p,d) for p,d in R.items() if p.split('/')[1].startswith(k+'_')),key=lambda q:q[0]): print('  ',p.ljust(20),'맞음',d.get('ok'),'빠',d.get('real'),'길',d.get('span'),'틈',d.get('gap'),'높',d.get('f0'),d.get('top'),'쉼',d.get('hnr'),'움',d.get('f0sd'),'힘',d.get('eff'),'|',d.get('said'))
