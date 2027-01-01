'use strict';
/* ==================================================================
   操縦席の組み立てと、飛んでいる間の動き。形は pits.js、部品は pitparts.js、計器は pitdial.js
   組み立ては pitBuild が少しずつ進める。まとめて作っても、描画の合間に分けて作っても同じ物が出来る
   ================================================================== */

/* まだ操縦席の無い新しい機体は、似た機体の物を借りる。相手は types.js の kin。操縦席だけ別の相手にするなら pit.like(どちらも無ければ、前方表示装置の機体は F-16、プロペラ機は P-51、残りは MiG-15)
   風防の縁は、その機体のガラスの下端を測って合わせる。自分の操縦席を作る時は pits.js に LOOK.x.pit の数値と PITS.x を足す(縁は tools/pit_sill.py で測れる) */
function pitPlan(kit, look) {
  if (PITS[kit.id]) return PITS[kit.id]; const P = look.pit || {}, kin = kinOf(kit.id), id = PITS[P.like] ? P.like : PITS[kin] ? kin : P.sight === 'hud' ? 'f16c' : AIRCRAFT[kit.id]?.engine === 'prop' ? 'p51' : 'mig15'; if (P.sill) return PITS[id];
  const src = LOOK[id].pit, K = { kit, look, P: src }; let dy = 0, dz = 0;
  const sill = src.sill.map(([x, y, z]) => { const g = kit.geo.glass && glassAt(K, x), q = g ? g.at(g.down(-9)) : null; if (q && q[2] > .05) { dy = Math.abs(q[1] - y) < .14 ? q[1] + .003 - y : 0; dz = q[2] - .006 - z; } return [x, y + dy, Math.max(.06, z + dz)]; });
  look.pit = { ...P, ...src, ...P.own, sight: P.sight || src.sight, sill }; return PITS[id];
}
function* pitBuild(kit, look) {
  const plan = pitPlan(kit, look), P = look.pit, art = pitArt(few ? 1024 : 2048, few ? 512 : 1024);
  const K = {
    kit, look, P, art, ppm: few ? 1150 : 2250, b: pitMesh('b', few ? 34000 : 70000), m: pitMesh('m', few ? 12000 : 24000), pin: pitMesh('pin', 7000), gl: pitMesh('gl', 3600), pins: [], pane: [], parts: [], lamps: {}, nl: 5, live: [], screens: [], hook: [],
    lamp(k) { return this.lamps[k] || (this.lamps[k] = Math.min(PIT_LAMP - 1, this.nl++)); },
    part(name, at, f, on) { const v0 = this.m.verts, k0 = this.m.tris * 3; f(this.m); this.parts.push({ name, at, on, v0, k0, v1: this.m.verts, k1: this.m.tris * 3 }); }      // on: 一緒に動く相手の部品
  };
  for (const step of plan(K)) yield step;
  bodyAt(K); yield 'body';
  yield* pitShade([K.b.raw(), K.m.raw()]); yield 'shade';
  const tex = new THREE.CanvasTexture(art.cv); tex.flipY = false; tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = few ? 2 : 8;
  const root = new THREE.Group(); root.position.set(look.eye[0], look.eye[1], 0);
  const U = K.U = { uSunB: { value: new THREE.Vector3(0, 1, 0) }, uFlood: { value: new THREE.Color(0, 0, 0) }, uInk: { value: new THREE.Color(0, 0, 0) }, uBounce: { value: new THREE.Color(0, 0, 0) }, uLampA: { value: new THREE.Vector3(...(P.flood?.[0] || [P.box[0] - .10, P.box[1] + .03, -.24])) }, uLampB: { value: new THREE.Vector3(...(P.flood?.[1] || [P.box[0] - .10, P.box[1] + .03, .24])) }, uGlow: { value: new Float32Array(PIT_LAMP) }, uHoop: { value: [0, 1, 2, 3].map(i => new THREE.Vector2(...(P.hoops?.[i] || [9, 0]))) }, uRail: { value: new THREE.Vector4(...sunHole(K)) }, uHood: { value: new THREE.Vector4(P.deck[0][0] + .01, P.deck[0][1] - .012, P.deck[0][2] - .02, 0) }, uCan: { value: new THREE.Vector3(P.mid ?? -.12, 1 / (P.dome?.[0] || .34), 1 / (P.dome?.[1] || .38)) }, uSoft: { value: 0 } };
  const mat = pitMat(U, tex), solid = (g, m = mat) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; root.add(o); return o; };
  const still = solid(K.b.done()); yield 'mesh';
  const part = {}; { const g = K.m.done(); for (const p of K.parts) { const h = new THREE.BufferGeometry(); for (const k in g.attributes) { const a = g.attributes[k], s = a.itemSize; h.setAttribute(k, new THREE.BufferAttribute(a.array.slice(p.v0 * s, p.v1 * s), s, a.normalized)); } h.setIndex(new THREE.BufferAttribute(Uint16Array.from(g.index.array.subarray(p.k0, p.k1), i => i - p.v0), 1)); const o = solid(h), a = p.at; o.matrixAutoUpdate = true; if (p.on) part[p.on].o.add(o); part[p.name] = { o, at: new THREE.Vector3(...a), spin(rx, ry, rz, dx = 0, dy = 0, dz = 0) { o.rotation.set(rx, ry, rz); PV.copy(this.at).applyEuler(o.rotation); o.position.set(a[0] - PV.x + dx, a[1] - PV.y + dy, a[2] - PV.z + dz); } }; } }
  const pinU = { uPin: { value: Array.from({ length: 64 }, () => new THREE.Vector3()) }, uAtt: { value: new THREE.Vector2() }, uSkyC: { value: new THREE.Color(P.aiSky || 0x3f6f9a) }, uGndC: { value: new THREE.Color(P.aiGnd || 0x4a3526) }, uAttK: { value: P.aiK || 1.1 } };
  const pinM = pitMat({ ...U, ...pinU }, tex, { pin: 64, key: 'pin', edit: s => {
    s.vertexShader = s.vertexShader.replace('int li=int(aS.w*255.+.5);', 'int li=int(aS.w*255.+.5); if(li==3||li==4){ vMapUv+=uPin[int(aP.w+.5)].yz; li=1; }');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec2 uAtt; uniform vec3 uSkyC,uGndC; uniform float uAttK;').replace('float roughnessFactor=', `if(vBall.z>.5){ vec2 p=vBall.xy; float c=cos(uAtt.x),q=sin(uAtt.x); p=vec2(c*p.x+q*p.y,-q*p.x+c*p.y); float r2=dot(vBall.xy,vBall.xy),y=p.y*(1.+.35*r2)+uAtt.y*uAttK,w=fwidth(y)+.002; vec3 k=mix(uGndC,uSkyC,smoothstep(-w,w,y)); float a=y/(uAttK*.1745),n=abs(a-floor(a+.5)),g=smoothstep(.055+w*4.,.03,n)*step(abs(p.x),mod(floor(a+.5),3.)==0.?.34:.18)*step(.5,abs(a)); k=mix(k,vec3(.82,.81,.75),max(g*.9,smoothstep(.018+w,.018,abs(y)))); diffuseColor.rgb=k*(1.-.55*smoothstep(.55,1.,r2)); }\nfloat roughnessFactor=`);
  } });
  if (K.pin.tris) solid(K.pin.done({ pin: 1 }), pinM).castShadow = false; K.pinU = pinU;
  if (K.gl.tris) { const m = glassMat(kit.id + '-dial'), o = new THREE.Mesh(K.gl.done(), m); m.userData.clear.value = .30; o.renderOrder = 3; o.frustumCulled = false; root.add(o); }
  if (K.pane.length) { const g = pitMesh('gl', 3600); for (const p of K.pane) g.on([p.x, p.y, 0], [0, 0, 1], [Math.sin(p.t), Math.cos(p.t), 0], () => { const a = p.w / 2, c = p.h / 2, r = Math.min(p.r, a, c), L = []; for (const [x, y, q] of [[a - r, c - r, 0], [-a + r, c - r, 1], [-a + r, -c + r, 2], [a - r, -c + r, 3]]) for (let i = 0; i < 4; i++) { const t = (q + i / 3) * PI / 2; L.push([x + Math.cos(t) * r, y + Math.sin(t) * r]); } g.ink([0xdfeee8, .04, 0, 0]); const id = L.map(q => g.vert(q[0], q[1], 0, 0, 0, 1)); for (let i = 1; i + 1 < L.length; i++) g.tri(id[0], id[i], id[i + 1]); }); const m = glassMat(kit.id + '-dial'), o = new THREE.Mesh(g.done(), m); m.userData.clear.value = .45; o.renderOrder = 5; o.frustumCulled = false; root.add(o); }
  for (const s of K.screens) s.make(root);
  yield 'done';
  const S = pitLive(K, part); S.root = root; root.add(S.haze.o); S.tex = { dispose() { tex.dispose(); root.traverse(o => { o.geometry?.dispose(); if (o.material && o.material !== mat) o.material.dispose?.(); }); mat.dispose(); for (const s of K.screens) s.tex.dispose(); } }; S.K = K; S.map = tex; S.count = { tris: K.b.tris + K.m.tris + K.pin.tris + K.gl.tris, art: art.used, still }; return S;
}
const PV = new THREE.Vector3();
/* 日差しの入る口: [高さ, 左右の幅の半分, 後ろ端, 前端] */
function sunHole(K) { const S = K.P.sill, a = sillOf(K, .1); return [a[0], a[1], S[0][0], S[S.length - 1][0]]; }
/* 操縦席を用意する。1フレームに数ミリ秒ずつ進め、描画手順の準備も裏で済ませてから true を返す。now なら待たずに作り切る。作れなかった機体は、外からの視点のまま飛ぶ */
let pitJob = null;
function pitReady(c, now) {
  if (!c || c.nopit) return false; if (c.pit) return !c.pit.wait || (now && !(c.pit.wait = 0));
  if (!pitJob || pitJob.c !== c) pitJob = { c, g: pitBuild(c.kit, c.look) }; const t0 = performance.now(); let r; try { do { r = pitJob.g.next(); if (!r.done && !now && performance.now() - t0 > (few ? 7 : 4)) return false; } while (!r.done); } catch (e) { console.error(e); pitJob = null; c.nopit = true; return false; }
  pitJob = null; c.pit = r.value; c.pit.root.visible = false; c.root.add(c.pit.root); c.bare = hollow(c.kit, c.look); c.open = openSkin(c.kit, c.look); c.clear = c.glass && canopyGlass(c.kit, c.look); if (now) return true;
  const q = c.pit, T = new THREE.Group(); q.wait = 1; T.add(new THREE.Mesh(c.bare, c.open)); if (c.pane) T.add(new THREE.Mesh(c.pane.geometry, c.clear)); const was = renderer.getRenderTarget(); renderer.setRenderTarget(post.targets.b); renderer.initTexture(q.map); const on = () => { q.wait = 0; }; setTimeout(on, 1500); Promise.all([renderer.compileAsync(q.root, camera, inner), renderer.compileAsync(T, camera, inner)]).then(on, on); renderer.setRenderTarget(was); return false;
}
/* 頭の揺れをカメラに足す。p は目の位置(書き換える)、返り値は画面の上向き */
function pitSway(me, v, p, up, F) { const h = hulk(me)?.pit?.head; if (!h) return up; for (let i = 0; i < 3; i++) p[i] += v.n[i] * h[0] + v.u[i] * h[1] + v.r[i] * h[2]; return h[3] ? spin(up, F, h[3]) : up; }
