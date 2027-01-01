"""저장소의 tools/voice/book.py 와 record.py 를 지금 쓰는 녹음 방법으로 갈아 끼운다.  newbook.py '{"won":"…",…}' '{"won":1.06,…}'"""
import sys,json,re,pprint; sys.path.insert(0,'/home/claude/work/rough'); import sol,emo
D='/home/claude/work/oldvoice/'; CAST=json.loads(sys.argv[1]); DEEP=json.loads(sys.argv[2]); s=open(D+'book.py',encoding='utf8').read()
a=s.index('RULE = ('); c=s.index("NIGHT = "); d=s.index('def system(s):'); b0=s.index('"""'); b1=s.index('"""',b0+3)+3
doc='''"""연기 대본. 배역 소개, 장면, 줄마다의 상황
  대사를 글자 그대로 읽히면 국어책 읽는 소리가 난다. 그래서 장면과 그 순간의 마음을 먼저 주고, 줄마다 상황과 방금 들은 말과 할 말을 준 다음, 그 사람의 입에서 나오는 말로 한 번 내뱉게 한다
  실제로 내뱉은 말은 조금씩 다르다. 고른 녹음에 맞춰 lines.js 의 자막을 고친다
  장면(S) 하나가 녹음 한 번이다. 같은 배역이 한 장면을 이어서 말한다. fight 는 싸우는 중의 고함"""'''
q=lambda x:"'''"+x+"'''"; dd=lambda n,x: n+' = {\n'+',\n'.join(f' {k!r}: {v!r}' for k,v in x.items())+'}\n'
role=re.search(r"^ROLE = .*$",s,re.M)[0]
new='HEAD = '+q(emo.HEAD)+'\nTAIL = '+q(emo.TAIL)+'\n# 그 순간의 마음. hot 누군가를 살리려는 고함, self 내가 죽을 판, scope 관제소, air 조종석의 낮은 말, tell 이야기, brief 브리핑, teach 비행 훈련\n'+dd('NOW',emo.NOW)+dd('LEN',emo.LEN)+'# 같은 줄을 세 번 시킨다. 두 번째, 세 번째는 감독처럼 다시 주문한다\n'+dd('MORE',emo.MORE)+dd('WHO',sol.WHO)+role+'\nNAME = '+repr(sol.NAME)+'\n\n# 배역의 목소리. 모두 Gemini 에 있는 견본 목소리이고, 실제 사람을 흉내 낸 것이 아니다. DEEP 은 녹음을 몇 배 낮고 굵게 하는지(pack.py)\nCAST = '+repr(CAST)+'\nDEEP = '+repr(DEEP)+'\n\n'
mid="S = []\ndef scene(name, role, where, lines, fight=False): S.append({'name': name, 'role': role, 'scene': where, 'lines': lines, 'loud': fight})\n\n"
body=s[c:d].replace(' 술자리에서 옛날이야기를 꺼내듯 낮은 목소리로, 있었던 일을 그대로 말한다. 서두르지 않는다.',' 있었던 일을 그대로 말한다.')
tail='''def role(s): return 'tell' if s['role'] == 'won' and T[s['lines'][0][0]][0] == 'w' else s['role']      # 이야기하는 원호는 몇 해 뒤의 원호다
def mood(s):
    n = s['name']
    if s['loud']: return 'scope' if s['role'] == 'tower' else 'self' if s['role'] in ('yun', 'kang', 'cho', 'n1', 'n2', 'n3', 'bomb') and n[0] != 'g' else 'hot'
    return 'tell' if n[0] in 'ws' else 'brief' if n[0] == 'b' else 'teach' if n in ('r1', 'r1d') else 'air'
def system(s): m = mood(s); return HEAD.format(who=WHO[role(s)], where=s['scene']) + NOW[m] + TAIL.format(len=LEN[m])
NUM = (('1944년', '천구백사십사 년'), ('1월 12일', '일월 십이일'), ('1월 15일', '일월 십오일'), ('38도선', '삼팔도선'), ('38선', '삼팔선'), ('49년', '사십구 년'), ('48년', '사십팔 년'), ('51년', '오십일 년'), ('3킬로', '삼 킬로'), ('3초', '삼 초'), ('3월', '삼월'), ('8월', '팔월'), ('5월', '오월'),
       ('네가', '니가'), ('네 뒤', '니 뒤'), ('네 거', '니 거'), ('네 눈', '니 눈'))      # 말로는 니가라고 한다. 그대로 읽으면 내가로 들린다
def bone(k):      # 할 말. 쉼표를 그대로 주면 쉼표마다 쉬어서 책 읽는 소리가 된다
    t = T[k][1]
    for a, b in NUM: t = t.replace(a, b)
    return t.replace(',', '').rstrip('.')
def cue(k):      # 바로 앞에서 다른 사람이 한 말
    K = list(T); i = K.index(k)
    for j in (i - 1, i - 2):
        if j >= 0 and k[0] == 'r' and K[j][:2] == k[:2] and T[K[j]][0] != T[k][0] and T[K[j]][0] in NAME: return f'[방금 들은 말] {NAME[T[K[j]][0]]}: “{T[K[j]][1]}”\\n'
    return ''
def turn(k, n=0): return f'{MORE[mood(LINES[k][0])][n % 3]}[상황] {LINES[k][1].rstrip(".")}\\n{cue(k)}[할 말] “{bone(k)}”'
if __name__ == '__main__':
    miss = [k for k in T if k not in LINES]; dup = sum(len(s['lines']) for s in S) - len(LINES); bad = [k for k in LINES if ROLE[T[k][0]] != LINES[k][0]['role']]
    print(len(T), '줄', len(LINES), '지시', len(S), '장면', '싸우는 줄', sum(len(s['lines']) for s in S if s['loud']), '빠짐', miss, '겹침', dup, '배역 틀림', bad)
'''
open('/home/claude/work/rough/book_new.py','w',encoding='utf8').write(s[:b0]+doc+s[b1:a]+new+mid+body+tail); print('쓴 곳 book_new.py')
