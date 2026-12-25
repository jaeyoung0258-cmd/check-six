'use strict';
/* ==================================================================
   操縦席に座った時の外形。内装(pit*.js)と重なる部品と外板を取り除く
   座標は目の位置を原点とする機体座標(x=前, y=上, z=右)
   ================================================================== */
const DIAL_FONT = '"Roboto Condensed", Bahnschrift, "Arial Narrow", Arial, sans-serif';
/* 窓枠の色と、単色の部品が並ぶ段 [横, 縦]。外形モデルの内装・搭乗員・窓枠はこの色で見分ける */
const TRIM = { p51: [.312, .782], yak9p: [.461, .967], f86: [.462, .782], mig15: [.268, .967], f5e: [.379, .830], mig21: [.117, .957], f16c: [.439, .967], mig29: [.439, .967] };

function mfd(c, kind, r, s) {                 // 多機能表示器:左は相手の方位と距離、右は兵装と機体の状態
  const G = '#58f07a', k = r * .86; c.save(); c.beginPath(); c.rect(-k, -k, k * 2, k * 2); c.clip(); c.strokeStyle = c.fillStyle = G; c.lineWidth = r * .022; c.font = `600 ${r * .16}px ${DIAL_FONT}`; c.textAlign = 'left'; c.textBaseline = 'middle';
  if (kind === 'mfdL') {
    c.globalAlpha = .45; c.beginPath(); for (const q of [-.4, 0, .4]) { c.moveTo(q * k, -k * .7); c.lineTo(q * k, k * .8); } c.stroke(); c.globalAlpha = 1; c.fillText('ACM', -k * .92, -k * .86); c.textAlign = 'right'; c.fillText('5', k * .92, -k * .6);
    c.globalAlpha = .7; for (const q of s.foes || []) { const x = clamp(q.az / 1.05, -1, 1) * k * .8, y = k * .75 - clamp(q.r / 5000, 0, 1) * k * 1.45; c.strokeRect(x - r * .045, y - r * .045, r * .09, r * .09); } c.globalAlpha = 1;
    if (s.foe) { const x = clamp(s.foe.az / 1.05, -1, 1) * k * .8, y = k * .75 - clamp(s.foe.r / 5000, 0, 1) * k * 1.45; c.fillRect(x - r * .06, y - r * .06, r * .12, r * .12); if (Math.abs(s.foe.az) < 1.05) { c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - r * .2); c.stroke(); } }
  } else {
    c.textAlign = 'center'; c.fillText('GUN', 0, -k * .80); c.font = `700 ${r * .34}px ${DIAL_FONT}`; c.fillText(s.ammo, 0, -k * .48); const f = s.fit, q = (v, pts) => { c.fillStyle = v > .7 ? G : v > .3 ? '#f2c230' : '#f05030'; c.beginPath(); pts.forEach(([a, b], i) => i ? c.lineTo(a * k, b * k) : c.moveTo(a * k, b * k)); c.closePath(); c.fill(); };
    q(1, [[-.07, -.2], [.07, -.2], [.09, .45], [-.09, .45]]); q(f.wingL, [[-.1, .05], [-.62, .4], [-.62, .5], [-.1, .38]]); q(f.wingR, [[.1, .05], [.62, .4], [.62, .5], [.1, .38]]); q(f.tail, [[-.3, .78], [0, .55], [.3, .78]]); q(f.engine, [[-.09, .45], [.09, .45], [.07, .60], [-.07, .60]]);
    if (s.msl) { c.fillStyle = G; c.font = `600 ${r * .17}px ${DIAL_FONT}`; c.textAlign = 'left'; c.fillText(s.msl, -k * .94, -k * .16); c.textAlign = 'right'; c.fillText('FLR ' + s.flares, k * .94, -k * .16); }
  }
  c.restore();
}

/* 操縦者・座席・計器・窓枠を取り除いた形。二人乗りでは pit.cut より後ろ(後席)を残す。窓枠は内装の方で作り直すので、外形の丸い枠は使わない */
function hollow(kit, look) {
  const g = kit.geo.main, p = g.attributes.position.array, uv = g.attributes.uv.array, ix = g.index.array, out = [], [ex, ey] = look.eye, [fu, fv] = TRIM[kit.id] || [9, kit.crew?.[0]?.[1] ?? 9];      // 表に無い機体は、内装の色の段だけを頼りに外す
  const flat_ = i => uv[i * 2 + 1] / 65535 > fv - .004 && (kit.id !== 'f5e' || uv[i * 2] / 65535 > .285), frame = i => Math.abs(uv[i * 2] / 65535 - fu) < .004 && Math.abs(uv[i * 2 + 1] / 65535 - fv) < .004, back = look.pit.cut ?? -1.65, near = (i, x1) => { const x = p[i * 3] - ex, y = p[i * 3 + 1] - ey; return x > back && x < x1 && y > -1.32 && Math.abs(p[i * 3 + 2]) < .66; };
  for (let i = 0; i < ix.length; i += 3) { const [a, b, c] = [ix[i], ix[i + 1], ix[i + 2]]; if (flat_(a) && flat_(b) && flat_(c)) { const f = frame(a), x1 = f ? 1.9 : kit.byHand ? 1.6 : 1.09; if (near(a, x1) && near(b, x1) && near(c, x1)) continue; } out.push(a, b, c); }
  const h = new THREE.BufferGeometry(); for (const k in g.attributes) h.setAttribute(k, g.attributes[k]); h.setIndex(new THREE.BufferAttribute(ix.BYTES_PER_ELEMENT > 2 ? new Uint32Array(out) : new Uint16Array(out), 1)); return h;
}
/* 風防の縁の高さ ys と幅の半分 zs を、前後の位置 q.x から求める式(シェーダー用) */
function sillCode(P) { const S = P.sill, f = v => v.toFixed(3); let z = f(S[0][2]), y = f(S[0][1]); for (let i = 0; i + 1 < S.length; i++) { const [a] = S[i], [b, yb, zb] = S[i + 1], m = `clamp((q.x-(${f(a)}))/${f(b - a)},0.,1.)`; z = `mix(${z},${f(zb)},${m})`; y = `mix(${y},${f(yb)},${m})`; } return `float zs=${z},ys=${y};`; }
/* (表に無い機体は窓枠の三角形を見分けられないので、縁より上の外板をまとめて切る)
   内装と重なる外板は、描く時に点ごとに切り取る(三角形ごとだと縁がぎざぎざになる)。切り口は風防の縁と側壁の断面(pit.tub)に沿う */
function openSkin(kit, look) {
  const [ex, ey] = look.eye, P = look.pit, f = v => v.toFixed(3), k = kit.skin, last = P.sill[P.sill.length - 1], T = P.tub; let w = f(T[T.length - 1][1]); for (let i = T.length - 2; i >= 0; i--) w = `mix(${w},${f(T[i][1])},clamp((q.y-(${f(T[i + 1][0])}))/${f(T[i][0] - T[i + 1][0])},0.,1.))`;
  return skinMat(kit.id, k.map, k.roughnessMap, k.bumpMap, `
      { vec3 q=vOp-vec3(${f(ex)},${f(ey)},0.); q.z=abs(q.z); if(q.x>${f(P.sill[0][0] + .01)}&&q.x<${f(last[0])}&&q.y>-1.3){ ${sillCode(P)} float wz=${w}; wz=zs+mix(wz,-.004,clamp((q.y-(${f(T[0][0])}))/max(.02,ys-(${f(T[0][0])})),0.,1.)); ${TRIM[kit.id] ? '' : 'if(q.y>ys+.012&&q.z<zs+.09) discard; '}if(q.x<${f((P.back0 ?? -.62) - .02)}) wz=zs-.004; if(q.y>ys-.10?q.z<max(wz,zs-.004)+.004:q.x>${f((P.back0 ?? -.62) - .02)}&&q.x<${f(P.fwd ?? 1.02)}&&q.y>${f((P.floor ?? -1.04) + .02)}&&q.z<wz+.004) discard; } }`);
}
