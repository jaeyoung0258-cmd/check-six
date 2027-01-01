import sys,json
for l in sys.stdin:
    if ' {' not in l: 
        if l.strip(): print('!!',l.strip()[:200])
        continue
    p,j=l.split(' {',1); d=json.loads('{'+j); print(p[-44:].ljust(44),'ok',d.get('ok'),'len',d['len'],'rate',d.get('rate'),'f0',d.get('f0'),'sd',d.get('f0sd'),'eff',d.get('eff'),'hnr',d.get('hnr'),'ovrl',d.get('ovrl'),'p808',d.get('p808'),(d.get('heard') or '')[:46])
