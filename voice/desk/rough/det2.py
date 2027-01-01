import sys; from det import *
how,out=sys.argv[1:3]; L=boot(); st=[4,2,1]
L.ev("([m,i,p]) => TOUR.start(m,i,p)",st); L.step(240,120); L.g.wait_for_timeout(4000); L.step(240,120); L.g.wait_for_timeout(1500)
L.ev("""() => { seed_(1950); art_(7); NR = 0; window.LOG = []; window.BY = {}; const st = COMM.step; COMM.step = dt => { st(dt); const w = fight; LOG.push([NR, w?.me?.pos[0], w?.me?.pos[1], w?.red?.pos[0], w?.me?.thr, w?.me?.trigger ? 1 : 0, COMM.cur?.id || '', camera.position.x]); }; }"""); L.ev("([m,i,p]) => TOUR.start(m,i,p)",st)
for k in range(0,int(os.environ.get('TO','10'))*24):
    if 'D' in how: L.step(4,120); L.ev("() => draw_(true)"); L.step(1,120); L.ev("() => draw_(false)")
    elif k%24==0: L.step(120,120)
json.dump(L.ev("() => LOG"),open(out,'w')); print(len(L.ev("() => LOG")),L.errs[:2]); L.close()
