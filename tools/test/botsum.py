import json, sys, statistics as s
for f in sys.argv[1:]:
    R = [json.loads(l) for l in open(f)]; sh = [r['dry'] / max(1, r['live']) for r in R]; lg = [sum(x[3] == 0 for x in r['log']) / max(1, len(r['log'])) for r in R]
    print(f.split('/')[-1], 'n', len(R)); print('  탄 없는 시간 비율: 중앙값 %.0f%%, 평균 %.0f%%, 전체 합 %.0f%%  (15초 기록 방식 중앙값 %.0f%%)' % (100 * s.median(sh), 100 * s.mean(sh), 100 * sum(r['dry'] for r in R) / sum(r['live'] for r in R), 100 * s.median(lg)), [round(100 * a) for a in sh])
    d = [r['dryAt'] for r in R if r['dryAt']]; print('  처음 탄이 떨어진 때', sorted(d), f'({len(d)}/{len(R)}판)'); print('  이긴 싸움(출격 번호)', sorted(r['no'] for r in R), ' 시대', sorted(r['era'] for r in R), ' 두 번째 시대 도달', sum(r['era'] >= 1 for r in R), '/', len(R)); print('  격추', sorted(r['kills'] for r in R), ' 끝난 때', sorted(round(r['lost'] or r['end']) for r in R), ' 끝까지 버팀', sum(not r['lost'] for r in R), ' 오류', sum(bool(r['errs']) for r in R))
