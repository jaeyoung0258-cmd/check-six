"""나머지 임무의 녹음 일감을 만든다.  rest.py 이름 나눌수 몇째 → voice/eleven.json   이미 녹음한 4번과 함께 쓰는 말은 뺀다"""
import sys, json
name, n, k = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]); sys.argv = ['x', '/home/user/wt/k50']; sys.path.insert(0, '/home/user/wt/voice/voice'); import eleven_make as M
cast = json.load(open('/home/user/wt/voice/voice/eleven_cast.json')); AGE = {'w': 'elderly man', 's': 'elderly man in his seventies'}
def L(ids): return [[i, M.T[i][0], '[' + (AGE[M.T[i][0]] + ', ' if M.T[i][0] in AGE else '') + M.how(i) + (', slow' if M.T[i][0] == 's' else '') + '] ' + M.T[i][1]] for i in ids]
J = []
def task(id, ids): J.append({'do': 'talk', 'id': 'f_' + id, 'takes': 2, 'lines': L(ids), 'cast': {w: cast[w] for w in sorted({M.T[i][0] for i in ids})}})
task('m0_p', ['p1', 'p3']); task('m0_w', ['p2']); task('m0_n', ['p4', 'p5', 'p6'])
for m, a in [('m1', 'n11 n12 n13 n14 n15 n16'), ('m2', 'n21 n22 n23 n24 n25'), ('m3', 'n31 n32 n33 n34'), ('m4', 'n41 n42 n43'), ('m5', 'n51 n52 n53'), ('m6', 'n61 n62 n63 n64 n65 n66 n67 n68 n69'), ('m7s', 'n70 n71 n72'), ('m7w', 'n73 n74 n75 n76 n77 n78')]: task(m + '_n', a.split())
for g in M.G:
    if g.startswith(('m4', 'all')) or '_n' in g or '_p' in g: continue
    task(g, M.G[g])
# 새로 넣는 외침: 탄이 떨어져 요기에게 넘길 때(아직 게임에는 없는 줄)
M.T['g35'] = ('W', '탄 떨어졌다! 네가 잡아!'); M.T['g35_b'] = ('W', '난 탄 없다! 대신 잡아!')
J.append({'do': 'talk', 'id': 'f_all_dry', 'takes': 2, 'lines': [['g35', 'W', '[shouting over the engine, urgent] 탄 떨어졌다! 네가 잡아!'], ['g35_b', 'W', '[shouting, breathless] 난 탄 없다! 대신 잡아!']], 'cast': {'W': cast['W']}})
size = lambda t: t['takes'] * sum(len(M.T[l[0]][1]) + 4 for l in t['lines']); tot = sum(map(size, J)); print('일감', len(J), '줄', sum(len(t['lines']) for t in J), '글자(두 벌)', tot)
miss = [i for i in M.T if i not in {l[0] for t in J for l in t['lines']} and not any(i in M.G[g] for g in M.G if g.startswith(('m4', 'all')))]; print('빠진 줄', miss)
P = [[] for _ in range(n)]; S = [0] * n
for t in sorted(J, key=size, reverse=True): j = S.index(min(S)); P[j].append(t); S[j] += size(t)
q = P[k]; json.dump({'n': f'{name}{k}', 'cap': int(S[k] * 1.15) + 50, 'tasks': q + [{'do': 'usage'}]}, open('/tmp/eleven_%d.json' % k, 'w'), ensure_ascii=False, indent=0); print(k, '번째', len(q), '일감', S[k], '자')
