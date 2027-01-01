for n, (bf, z, y, back) in enumerate([(-33, -.6, 2.6, 0), (33, .9, 2.9, 1.0), (0, 0, 2.6, .5), (-30, .3, 2.7, 2.0)]):
    P.append(shot(f's_film_{n}', dict(me=[0, 0, 0], foe=[64, y, z], bf=bf, yf=bf * .05, pf=.05), dict(p=[2, -.6, 1.2], q=[64, y * .9 + .4, z * .8 + .3], fov=11.5), back=back))
