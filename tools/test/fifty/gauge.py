"""미그가 비행기답게 나는지 잰다. python3 gauge.py 종류 [시작 단계] [초]
 화면에 보이는 동안만: 하중(g), 앞뒤 가속(m/s²), 구르는 빠르기(도/초), 기수와 나아가는 쪽의 어긋남(도), 기울기가 선회보다 앞서는지(초, +면 기울이고 나서 돈다)"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from pads import *
import numpy as np
LOG = """() => { window.GG = []; const real = MIG52.ride_ || null; let L = null; const S0 = SCENE.after; SCENE.after = dt => { S0(dt); const w = fight, P = w?.play; if (!P || SCENE.S.state !== 'fly') { L = null; return; } const o = w.foe, q = spot(o.pos), see = !o.sunk && q.on && q.x > 0 && q.x < W && q.y > 0 && q.y < H; const b = P.beat === 'gorge' ? 'gorge' + (P.rev && P.rev.st < 3 ? '-앞지름' : '') : P.beat === 'one' ? 'one-' + P.mode : P.beat === 'joust' ? 'joust' + P.k : P.beat === 'rise' ? 'rise' + P.k : P.beat === 'last' ? 'last' + P.k : P.beat; GG.push([w.t, see ? 1 : 0, b, ...o.pos, ...o.f, ...o.nose, ...o.u, o.V, len(sub(o.pos, w.me.pos)), w.play.time]); }; }"""
def run(kind, at='', cap=240, start=None):
    L = Lab(8130, '?1950', w=844, h=390, ios=True, ls={'check-six-1950': {'gfx': '0'}}); L.ready(t=200000); L.hold(); L.ev("() => { renderer.render = () => {}; }"); L.ev(BOT, KIND[kind]); L.ev(LOG); L.step(2); L.ev("() => { SCENE.start(); }")
    if at: L.ev(f"() => SCENE.again('{at}')")
    if start: L.ev(start)
    t = 0
    while t < cap:
        L.step(60, 60); t += 1; s = L.ev(INFO)
        if s[3] in ('end', 'coda'): break
    G = L.ev("() => GG"); print(kind, at, f'{t:.0f}s', L.errs[:2]); L.close(); return G
def report(G):
    by = {}
    T = np.array([g[0] for g in G], float); see = np.array([g[1] for g in G], bool); B = [g[2] for g in G]; A = np.array([g[3:] for g in G], float); P, F, N, U, V, D = A[:, 0:3], A[:, 3:6], A[:, 6:9], A[:, 9:12], A[:, 12], A[:, 13]
    vel = np.gradient(P, T + np.arange(len(T)) * 1e-9, axis=0); sp = np.linalg.norm(vel, axis=1); k = np.ones(5) / 5; sm = lambda x: np.stack([np.convolve(x[:, i], k, 'same') for i in range(x.shape[1])], 1) if x.ndim > 1 else np.convolve(x, k, 'same'); vel = sm(vel); acc = np.gradient(vel, T + np.arange(len(T)) * 1e-9, axis=0); acc = sm(acc); d = vel / (np.linalg.norm(vel, axis=1)[:, None] + 1e-9); lon = np.sum(acc * d, 1); lat = acc - d * lon[:, None]; lift = lat + np.array([0, 9.81, 0]) - d * (d[:, 1:2] * 9.81); g = np.linalg.norm(lift, axis=1) / 9.81; slip = np.degrees(np.arccos(np.clip(np.sum(N * d, 1), -1, 1)))
    r = np.cross(d, [0, 1, 0]); r /= np.linalg.norm(r, axis=1)[:, None] + 1e-9; bank = np.degrees(np.arctan2(np.sum(U * r, 1), np.sum(U * np.cross(r, d), 1))); want = np.degrees(np.arctan2(np.sum(lift * r, 1), np.sum(lift * np.cross(r, d), 1))); roll = np.abs(np.gradient(np.unwrap(np.radians(bank)))) / np.maximum(np.gradient(T), 1e-4) * 57.3; off = np.abs((bank - want + 180) % 360 - 180)
    for b in dict.fromkeys(B):
        m = np.array([x == b for x in B]) & see; m[:6] = m[-6:] = False
        if m.sum() < 20: continue
        p = lambda x, q: np.percentile(x[m], q); print(f'{b:12s} {m.sum()/60:5.1f}s  하중 중간 {p(g,50):4.1f} 95% {p(g,95):5.1f}g  앞뒤 {p(lon,3):6.0f}~{p(lon,97):4.0f} m/s2  구름 95% {p(roll,95):4.0f}도/초  기수 어긋남 95% {p(slip,95):4.0f}도  양력과 어긋난 기울기 중간 {p(off,50):3.0f} 90% {p(off,90):4.0f}도  거리 {p(D,50):4.0f}')
if __name__ == '__main__':
    a = sys.argv; report(run(a[1], a[2] if len(a) > 2 and a[2] != '-' else '', float(a[3]) if len(a) > 3 else 240))
