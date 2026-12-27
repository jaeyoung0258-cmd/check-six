import json, sys, collections
T = {}
for f in sys.argv[1:]:
    for l in open(f): r = json.loads(l); T.setdefault(r['id'], collections.OrderedDict()).setdefault(f, []).append(r)
print('임무        ' + '   '.join(f.split('/')[-1][:14].ljust(30) for f in sys.argv[1:]))
S = collections.Counter(); N = collections.Counter()
for d, q in T.items():
    row = []
    for f in sys.argv[1:]:
        R = q.get(f, []); n = len(R); ok = sum(r['ok'] for r in R); S[f] += ok; N[f] += n; row.append(f"{ok}/{n} 격추 {sum(r['kills'] for r in R) / max(1, n):.1f} 탄없음 {sum(r['dry'] for r in R) / max(1, n):4.0f}초".ljust(30))
    print(d.ljust(11), '   '.join(row))
print('합계       ', '   '.join(f'{S[f]}/{N[f]} = {100 * S[f] / max(1, N[f]):.0f}%'.ljust(30) for f in sys.argv[1:]))
