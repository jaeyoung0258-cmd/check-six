import sys; sys.path.insert(0,'/home/claude/work/look')
import all as A
L, P = A.go(844, 390, dpr=1, gfx='0', name='stk', plan={'andong': [4.7]})
while L.ev("() => CODA.id") != 'strip': L.step(1, 30)
print(L.ev("() => { const f = fx.streak, M = {}; fx.streak = (...a) => { const k = new Error().stack.split('\\n').slice(2, 5).map(s => s.trim().replace(/http.*?8130\\//, '')).join(' < '); (M[k] ||= []).push(a[0].map(Math.round).join('/')); return f(...a); }; step_(1, 30); fx.streak = f; return Object.entries(M).map(([k, v]) => [k, v.length, v[0], v[v.length - 1]]); }")); L.close()
