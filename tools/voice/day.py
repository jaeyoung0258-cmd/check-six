"""하루에 열 번까지만 시킬 수 있어서, 남은 대사를 열 묶음으로 나눠 적는다.  python3 day.py 가지폴더
  이미 받은 대사(cut.json)와 버린 묶음을 보고, 사람별로 이어서 말하게 한다"""
import json, sys, os
sys.argv = [sys.argv[0], '/tmp/plan_', *sys.argv[1:]]; HERE = os.path.dirname(os.path.abspath(__file__)); exec(open(os.path.join(HERE, 'plan.py'), encoding='utf8').read().split("only = set(")[0])
BAD = {'won2_b0', 'ho_n1', 'deok_r0', 'tower2_r0', 'new1_r1'}; have = {k for k, v in json.load(open('/home/claude/work/voxcut/cut.json')).items() if v[0] not in BAD}
need = [k for k in T if k not in have]; by = lambda v, f=lambda k: True: [k for k in need if WHO[T[k][0]] == v and f(k)]
half = lambda L: (L[:(len(L) + 1) // 2], L[(len(L) + 1) // 2:])
J = []
def one(name, v, ids): ids and J.append({'name': name, 'voice': v, 'ids': ids, 'lines': [{'text': T[k][1], 'how': how(k)} for k in ids]})
def two(name, a, b, A, B): J.append({'name': name, 'speakers': {a: a, b: b}, 'ids': A + B, 'lines': [{'who': WHO[T[k][0]], 'text': T[k][1], 'how': how(k)} for k in A + B]})
one('d_h', 'won2', by('won2', lambda k: T[k][0] == 'H')); one('d_s', 'won2', by('won2', lambda k: T[k][0] != 'H')); one('d_wn', 'ho', by('ho', lambda k: kind(k) == 'n'))
w = by('ho', lambda k: kind(k) != 'n'); a, b = half(w); one('d_w1', 'ho', a); one('d_w2', 'ho', b)
a, b = half(by('deok')); one('d_d1', 'deok', a); two('d_d2', 'deok', 'new3', b, by('new3')); one('d_c', 'choi', by('choi')); two('d_n', 'new1', 'new2', by('new1'), by('new2')); two('d_t', 'tower2', 'bomb', by('tower2'), by('bomb'))
P = {'model': 'gemini-3.8-flash-tts', 'voices': {k: {'lang': 'ko-KR', 'gender': 'male', 'is': s} for k, s in V.items()}, 'jobs': J}; json.dump(P, open(os.path.join(sys.argv[2], 'voice', 'plan.json'), 'w'), ensure_ascii=False, indent=1)
for j in J: print(j['name'], len(j['ids']), sum(len(l['text']) for l in j['lines']), ' '.join(j['ids']))
