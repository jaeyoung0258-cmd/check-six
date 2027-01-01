from nose import NOSE
print(L.ev(NOSE, ['me', 2.6, [34, 66, 132]]))
def c(G, dx, dy, dz, q, fov): return dict(p=[G[0] + dx, G[1] + dy, G[2] + dz], q=q, fov=fov)
V = [([40, 2.6, 7.4], [3.5, 2.25, -1.75], [0, -1.4, 1.9], 35, 9, 3, 4.6), ([38, 2.4, 7.8], [3.3, 2.3, -1.7], [0, -1.7, 1.6], 34, 14, 4, 4.8), ([40, 2.2, 7.0], [3.9, 2.35, -2.1], [0, -1.6, 2.6], 33, -6, 3, 4.4)]
for n, (G, d, q, fov, bf, bm, back) in enumerate(V):
    P.append(shot(f's_rear_{n}', dict(me=[0, 0, 0], foe=G, bf=bf, bm=bm, pm=.03, pf=.03), c(G, *d, q, fov), back=back))
sheet(P, L.out + 's_rear.jpg', cols=1, w=1100)
