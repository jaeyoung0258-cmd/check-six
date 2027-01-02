"""화면 안에서 기체가 뿅 하고 옮겨지거나, 한 장 사이에 홱 돌거나, 갑자기 나타나고 사라지는 곳을 찾는다. 화면이 0.7초 안에 두 번 바뀌는 곳도 적는다
  python3 pop.py '{"at": [2, 0, 0], "to": [3, 0], "name": "p2", "port": 8160}'      쓰는 값은 walk.py 와 같음. 그리지 않으므로 임무 하나에 1~2분
  '튐' [어디, 기체, 어긋난 m, 화면에서 몇 점, 거리]   '홱' 한 장에 돈 각도   '나타남' '사라짐'   '두번' 앞의 바뀜에서 몇 초 만에 또 바뀌었는지
  화면이 바뀌는 그 한 장에서 옮기는 것은 적지 않는다. 그게 맞는 방법이라서. 흑백 사진총 필름(snap)은 본디 한 장씩 끊기니 뺀다"""
import sys, os, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
a = {"every": 99999, "from": 99999, "cut": 0, "gfx": 0, "w": 844, "h": 390, "dpr": .2, "cap": 1500, **json.loads(sys.argv[1])}; a.setdefault('name', f"pop{a['at'][0]}")
a['js'] = """() => { const V = new THREE.Vector3(), Q = new THREE.Quaternion(), was = {}; let T = 0, D = 1 / 60, cp = null, cv = [0, 0, 0], cf = null, last = -9, n = 0;
 const st = COMM.step; COMM.step = dt => { D = dt; st(dt); }; const put = (k, ...a) => LOG.push([+CK.toFixed(2), k, ...a]), at = () => [TOUR.S.id, TOUR.S.i, CODA.S.on ? CODA.id : 'p' + (WAR.S.n ?? ''), +(fight?.play?.t || 0).toFixed(2)].join(' ');
 const tick = () => { T += D; const w = fight, S = WAR.S; if (!w || CODA.S.on && CODA.id === 'snap' || SCENE.S.dark || (S.black || 0) > .85 || (S.white || 0) > .85 || (CODA.S.on && CODA.S.black > .85)) { cp = null; for (const k in was) delete was[k]; return; }
  camera.updateMatrixWorld(); const p = camera.position.toArray(), f = camera.getWorldDirection(V).toArray(), dt = Math.max(D, 1e-3); let cut = !cp; if (cp) { const miss = len(sub(p, mad(cp, cv, dt))), turn = Math.acos(clamp(dot(f, cf), -1, 1)) * 57.3; cut = miss > 11 || turn > 11; if (cut) { if (T - last < .7 && T - last > .02) put('두번', at(), +(T - last).toFixed(2)); last = T; } cv = cut ? [0, 0, 0] : mul(sub(p, cp), 1 / dt); } cp = p; cf = f;
  const k = 195 / Math.tan(camera.fov * Math.PI / 360);
  for (const s in craft) { const c = craft[s], r = c?.root; if (!r) continue; let vis_ = r.visible && !!r.parent; for (let q = r.parent; q && vis_; q = q.parent) vis_ = q.visible; const q = r.position.toArray(), d = len(sub(q, p)), px = 11 / Math.max(d, 1) * k; V.fromArray(q).project(camera); const on = vis_ && Math.abs(V.x) < 1.02 && Math.abs(V.y) < 1.02 && V.z < 1 && px > 4, o = was[s], name = s + ':' + (c.id || '');
   if (o && !cut) { const miss = len(sub(q, mad(o.q, o.v, dt))), mp = miss / Math.max(d, 1) * k; if (on && o.on && miss > 4 && mp > 14) put('튐', at(), name, +miss.toFixed(1), Math.round(mp), Math.round(d)); const g = 2 * Math.acos(clamp(Math.abs(Q.copy(r.quaternion).dot(o.r)), 0, 1)) * 57.3; if (on && o.on && g > 16 && px > 7) put('홱', at(), name, Math.round(g), Math.round(px), Math.round(d)); if (on !== o.on && vis_ !== o.vis_ && px > 6 && Math.abs(V.x) < .97 && Math.abs(V.y) < .97) put(on ? '나타남' : '사라짐', at(), name, Math.round(px), Math.round(d)); }
   was[s] = { q, v: o && !cut ? mul(sub(q, o.q), 1 / dt) : mul(sub(q, o?.q || q), 0), r: r.quaternion.clone(), on, vis_ }; if (cut && o) was[s].v = null; if (!was[s].v) { const m = w.all?.find(z => z.slot === s); was[s].v = m ? mul(m.f, m.V) : [0, 0, 0]; } } };
 const R = R0; window.draw_ = on => { post.draw = on ? (...a) => { R(...a); tick(); } : tick; }; draw_(false); }"""
sys.argv = ['walk.py', json.dumps(a)]; import walk; walk.main()
out = os.environ.get('CS_OUT', 'work/out/'); K = (' 튐 ', ' 홱 ', ' 나타남 ', ' 사라짐 ', ' 두번 '); L = [l.rstrip('\n') for l in open(f"{out}{a['name']}.log", encoding='utf8') if any(k in l for k in K)]
print(len(L), '곳'); print('\n'.join(L[:120]))
