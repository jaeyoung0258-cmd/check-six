"""表紙の飛行が終わりで揺れないかを数で見る。止まる所へ寄る間に、画面で後ろへ戻った量、機首と翼が戻った角度。画面からはみ出した時と、いちばん小さく見えた大きさも
  python3 steady.py [844x390]"""
from hands import *
w, h = map(int, (sys.argv[1] if len(sys.argv) > 1 else '844x390').split('x'))
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CH, args=ARGS); c = b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=1, has_touch=True, is_mobile=True, locale='ko-KR'); g = c.new_page(); g.goto(here(), wait_until='domcontentloaded'); g.wait_for_function("document.body.classList.contains('ready') && FRONT.S.t > 0", timeout=240000)
    P = g.evaluate("Array.from({ length: Math.round(FRONT.END * 60) + 1 }, (_, i) => { const t = i / 60, m = FRONT.pose(t); return [t, ...m.p, ...m.n, ...m.u]; })"); tip, size, look, W, H = g.evaluate("[LOOK[FRONT.STAR].tip, AIRCRAFT[FRONT.STAR].len, FRONT.look, W, H]"); b.close()
F, CX, CY = .86603 * look['hi'], look['cx'], look['cy']; dot = lambda a, b: sum(x * y for x, y in zip(a, b)); cross = lambda a, b: (a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]); ang = lambda a, b: math.degrees(math.acos(max(-1, min(1, dot(a, b))))); spot = lambda q: (CX + q[0] / -q[2] * F, CY - q[1] / -q[2] * F, F / -q[2])
E = P[-1]; back = [0] * 5; small = 9e9; out = []
for i, q in enumerate(P):
    t, a, n, u = q[0], q[1:4], q[4:7], q[7:10]; r = cross(n, u); pts = [spot([a[k] + n[k] * x + u[k] * y + r[k] * z for k in range(3)]) for x, y, z in ((size * .55, 0, 0), (-size * .45, 0, 0), (tip[0], tip[1], tip[2]), (tip[0], tip[1], -tip[2]))]; xs = [v[0] for v in pts]; ys = [v[1] for v in pts]
    if t > .45: small = min(small, max(math.dist(pts[0][:2], pts[1][:2]), math.dist(pts[2][:2], pts[3][:2]))); (min(xs) < 0 or max(xs) > W or min(ys) < 0) and out.append(round(t, 2))
    if i and t > E[0] * .5: o = P[i - 1]; x, y = spot(o[1:4]), spot(a); back = [back[0] + max(0, y[0] - x[0]), back[1] + max(0, y[1] - x[1]), back[2] + max(0, x[2] - y[2]), back[3] + max(0, ang(n, E[4:7]) - ang(o[4:7], E[4:7])), back[4] + max(0, ang(u, E[7:10]) - ang(o[7:10], E[7:10]))]
print('뒤쪽 절반에서 되돌아간 양: 가로 %.2fpx, 세로 %.2fpx, 크기 %.3f, 코 %.2f도, 날개 %.2f도' % tuple(back)); print('가장 작을 때 %.0fpx, 화면 밖으로 나간 때 %s' % (small, out[:6] or '없음'))
for t in (.55, .6, .65, .7, .75, .8, .85, .9, .97): q = P[round(t * (len(P) - 1))]; s = spot(q[1:4]); print('%.1f초 (%.1f, %.1f) 길이 %.0fpx, 남은 거리 %.2fm' % (q[0], s[0], s[1], s[2] * size, math.dist(q[1:4], E[1:4])))
