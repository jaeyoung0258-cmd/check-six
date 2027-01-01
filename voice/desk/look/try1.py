from pose import *
import time
t0 = time.time(); L = lab(); print('ready', round(time.time() - t0)); L.ev("() => { SCENE.start(); draw_(false); }"); L.step(int(8.5 * 60), 60)
print(L.ev("() => [fight.play.beat, fight.me.pos, fight.me.f, fight.me.type, fight.foe.type, document.body.className, [...document.body.children].map(e => e.tagName + '#' + e.id + '.' + e.className).slice(0, 60)]"))
print(L.ev("() => { const a = []; for (const s of [400, 1200, 2400, 3200, 5200, 6400]) { const q = PEAKS.at(s); a.push([s, q.p.map(Math.round), q.f.map(v => +v.toFixed(2)), Math.round(groundAt(q.p[0], q.p[2]))]); } return a; }"))
L.close()
