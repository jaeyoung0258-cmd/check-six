"""lines.js 의 말을 새 대본(chap5.py)으로 갈아 끼운다"""
import re,sys; sys.path.insert(0,'/home/claude/work/script'); import chap5 as C
p='/home/claude/check-six/lines.js'; s=open(p,encoding='utf8').read(); i=s.index('const T = {'); j=s.index('\n};\nconst get'); B=s[i:j]
N={q[1]:(q[0],q[2]) for k in C.S for q in C.rows(k)}; seen=set()
def sub(m):
    k,v=m.group(1),m.group(2); who,_=v.split('|',1); seen.add(k)
    return f"{k}: '{who}|{N[k][1]}'" if k in N else m.group(0)
B=re.sub(r"(\w+): '((?:[^'\\]|\\.)*\|(?:[^'\\]|\\.)*)'",sub,B)
AFTER={'r225':'r224','r226':'r225','r320':'r319','r321':'r320','r322':'r321','r452':'r423','r453':'r452','r454':'r453','r455':'r454','r515':'r514','r516':'r515'}
new=[k for k in N if k not in seen]
for k in sorted(new,key=lambda k:(k not in AFTER,k)):
    a=AFTER.get(k) or (k[:-2] if k.endswith('_b') else k[:-2]+'_b'); who=N[k][0]; m=re.search(r"\b"+a+r": '(?:[^'\\]|\\.)*'",B); assert m,(k,a); B=B[:m.end()]+f", {k}: '{who}|{N[k][1]}'"+B[m.end():]
s=s[:i]+B+s[j:]
R="/* 앞사람 말이 끝나기 전에 받아치는 말。COMM.say 가 뒤에 바로 붙인다 */\nconst REPLY = { r211: 'r225', r218: 'r226', r304: 'r320', r315: 'r321', r317: 'r322', r406: 'r452', r407: 'r453', r408: 'r454', r414: 'r455', r511: 'r515', r515: 'r516' };\n"
if 'const REPLY' not in s: s=s.replace("const get = id =>",R+"const get = id =>",1).replace("return { T, WHO, get };","return { T, WHO, REPLY, get };")
open(p,'w',encoding='utf8').write(s); T=dict(re.findall(r"(\w+): '((?:[^'\\]|\\.)*\|(?:[^'\\]|\\.)*)'",s)); print('줄',len(T),'새로',len(new),'그대로 둔 줄',[k for k in T if k not in N])
