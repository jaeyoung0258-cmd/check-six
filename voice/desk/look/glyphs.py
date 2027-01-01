import re,sys,json
from fontTools.ttLib import TTFont
R='/home/claude/check-six/'; L='peaks realm base flyer ace score plate foley yang gam apron strip coda roll bridge war lines voxtab comm rise fifty desk orders saga tour'.split()
used={}
for f in L:
    s=open(R+f+'.js',encoding='utf8').read(); s=re.sub(r'/\*.*?\*/','',s,flags=re.S); s=re.sub(r'(?m)//[^\n]*$','',s)
    for c in s:
        if '\uac00'<=c<='\ud7a3' or c in '·×°~': used.setdefault(c,set()).add(f)
h=open(R+'index.html',encoding='utf8').read(); i=h.find('id="ff"'); 
for c in re.sub(r'<!--.*?-->','',h[i:i+6000],flags=re.S):
    if '\uac00'<=c<='\ud7a3': used.setdefault(c,set()).add('index')
for n in ('text-ko','title-ko'):
    M=TTFont(R+f'fonts/{n}.woff2').getBestCmap(); miss=[c for c in sorted(used) if ord(c) not in M]; print(n,len(M),'missing',len(miss),''.join(miss)); print({c:sorted(used[c]) for c in miss[:40]})
print(len(used))
