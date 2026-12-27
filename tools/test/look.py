"""画面の字を調べる道具。DOM と canvas の字について、別の言語の字が混ざっていないか、小さすぎないか、入れ物からはみ出していないか、字どうしが重なっていないかを見る
  from look import *;  L = Lab(...); L.page の前に spy(L)。check(L, '名前') が問題の一覧を返す"""
import json, re
SPY = r'''(() => {
const S = window.SPY = { on: true, items: [], frame: 0 }, P = CanvasRenderingContext2D.prototype, ft = P.fillText, cr = P.clearRect;
P.fillText = function (s, x, y, ...r) { if (S.on && s !== undefined && String(s).trim()) { const m = /(\d+(?:\.\d+)?)px/.exec(this.font), T = this.getTransform(), k = Math.hypot(T.a, T.b), c = this.canvas, main = c.id === 'hud', dom = !main && c.isConnected && c.clientWidth > 0, dpr = main ? c.width / innerWidth : dom ? c.width / c.clientWidth : 1, w = this.measureText(s).width, al = this.textAlign, X = al === 'center' ? x - w / 2 : al === 'right' || al === 'end' ? x - w : x, z = +(m?.[1] || 0), b = this.textBaseline, Y = b === 'middle' ? y - z / 2 : b === 'top' || b === 'hanging' ? y : b === 'bottom' ? y - z : y - z * .8, q = (px, py) => [(T.a * px + T.c * py + T.e) / dpr, (T.b * px + T.d * py + T.f) / dpr], A = q(X, Y), B = q(X + w, Y + z); if (this.globalAlpha > .05) S.items.push({ s: String(s), z: z * k / dpr, x0: Math.min(A[0], B[0]), y0: Math.min(A[1], B[1]), x1: Math.max(A[0], B[0]), y1: Math.max(A[1], B[1]), main, dom, id: c.id || (dom ? c.parentElement?.className || c.parentElement?.tagName : ''), cw: c.width / dpr, ch: c.height / dpr, rot: Math.abs(T.b) > .02 }); } return ft.call(this, s, x, y, ...r); };
P.clearRect = function (x, y, w, h) { if (this.canvas.id === 'hud' && w * 2 > this.canvas.clientWidth) S.items = S.items.filter(i => !i.main); return cr.call(this, x, y, w, h); };
})();'''
DOM = r'''(min => {
const bad = [], vis = e => { const s = getComputedStyle(e); if (s.visibility === 'hidden' || s.display === 'none' || +s.opacity < .05) return false; for (let p = e; p; p = p.parentElement) { const c = getComputedStyle(p); if (c.display === 'none' || +c.opacity < .05 || p.hidden) return false; } return true; };
const w = document.createTreeWalker(document.body, 4), W_ = innerWidth, H_ = innerHeight, path = e => { const o = []; for (let p = e, i = 0; p && p !== document.body && i < 4; p = p.parentElement, i++) { o.unshift(p.tagName.toLowerCase() + (p.id ? '#' + p.id : p.className && typeof p.className === 'string' ? '.' + p.className.trim().split(/\s+/)[0] : '')); if (p.id) break; } return o.join('>'); };
const all = [];
while (w.nextNode()) { const n = w.currentNode, e = n.parentElement, t = n.data.trim(); if (!t || /SCRIPT|STYLE|NOSCRIPT|TITLE/.test(e.tagName) || !vis(e)) continue; const r = document.createRange(); r.selectNodeContents(n); const R = [...r.getClientRects()].filter(q => q.width > .5); if (!R.length) continue; const L = Math.min(...R.map(q => q.left)), T = Math.min(...R.map(q => q.top)), X = Math.max(...R.map(q => q.right)), Y = Math.max(...R.map(q => q.bottom)); if (Y < 0 || T > H_ || X < 0 || L > W_) { }
  const s = getComputedStyle(e); let k = 1; { const b = e.getBoundingClientRect(); if (e.offsetWidth > 4 && e.offsetHeight > 4 && !(e instanceof SVGElement)) k = Math.min(b.width / e.offsetWidth, b.height / e.offsetHeight) || 1; } let z = parseFloat(s.fontSize) * (k > .3 && k < 3 ? k : 1); if (e instanceof SVGElement && e.getScreenCTM) { const m = e.getScreenCTM(); z = parseFloat(s.fontSize) * Math.hypot(m.a, m.b); }
  const it = { t: t.slice(0, 70), p: path(e), z: +z.toFixed(1), r: [L, T, X, Y].map(Math.round) }; all.push(it); let clip = null, scrollX = false, scrollY = false; const on = Y > 0 && T < H_;
  if (min && z < min - .35) bad.push({ why: 'small', ...it });
  for (let p = e; p && p !== document.documentElement; p = p.parentElement) { const c = getComputedStyle(p), b = p.getBoundingClientRect(), ox = c.overflowX, oy = c.overflowY; if (/auto|scroll/.test(ox)) scrollX = true; if (/auto|scroll/.test(oy)) scrollY = true;
    if (/hidden|clip/.test(ox) && !scrollX && (X > b.right + 1.5 || L < b.left - 1.5) && b.width > 0) { bad.push({ why: 'cut x ' + Math.round(Math.max(X - b.right, b.left - L)) + ' by ' + path(p), ...it }); break; } if (/hidden|clip/.test(oy) && !scrollY && (Y > b.bottom + 3 || T < b.top - 3) && b.height > 0) { bad.push({ why: 'cut y ' + Math.round(Math.max(Y - b.bottom, b.top - T)) + ' by ' + path(p), ...it }); break; }
    if (/^(BUTTON|A)$/.test(p.tagName) || p.classList.contains('plate')) { if (X > b.right + 1 || L < b.left - 1 || Y > b.bottom + 4 || T < b.top - 4) { bad.push({ why: 'out of ' + p.tagName + ' ' + Math.round(Math.max(X - b.right, b.left - L, Y - b.bottom, b.top - T)), ...it }); break; } } }
  if (!scrollX && on && (X > W_ + 1 || L < -1)) bad.push({ why: 'off screen', ...it }); }
for (const e of document.querySelectorAll('[aria-label],[title],[placeholder]')) for (const a of ['aria-label', 'title', 'placeholder']) { const t = e.getAttribute(a); if (t) all.push({ t, p: path(e) + '@' + a, z: 99 }); }
/* 絵のない釦の字どうしの重なり */
return { bad, all }; })(MIN)'''
HANGUL = re.compile('[\u1100-\u11ff\u3130-\u318f\uac00-\ud7a3]'); KANA = re.compile('[\u3040-\u30ff\u4e00-\u9fff]')
def spy(L):
    old = L.page
    def page():
        g = old(); g.add_init_script(SPY); return g
    L.page = page
def check(L, name, lang='en', small=0, shot=True, canvas=True, pad=1):
    D = L.ev(DOM.replace('MIN', str(small))); out = [dict(q, at=name) for q in D['bad']]
    alien = (HANGUL if lang == 'en' else re.compile('[\uac00-\ud7a3]') if lang == 'ja' else KANA)
    for q in D['all']:
        if alien.search(q['t']): out.append({'why': 'alien', 'at': name, **q})
    if canvas:
        I = L.ev('SPY.items'); W, H = L.w, L.h; m = [i for i in I if i['main']]
        for i in I:
            if alien.search(i['s']): out.append({'why': 'alien canvas ' + (i['id'] or '-'), 'at': name, 't': i['s'], 'z': round(i['z'], 1), 'p': ''})
        for i in I:
            if small and i.get('dom') and i['z'] < small - .05: out.append({'why': 'small canvas ' + (i['id'] or '-'), 'at': name, 't': i['s'], 'z': round(i['z'], 1), 'p': ''})
        for i in m:
            if small and i['z'] < small - .05: out.append({'why': 'small canvas', 'at': name, 't': i['s'], 'z': round(i['z'], 1), 'p': ''})
            if not i['rot'] and (i['x0'] < -pad or i['x1'] > W + pad or i['y0'] < -4 or i['y1'] > H + 4) and i['x1'] > 0 and i['x0'] < W: out.append({'why': 'off canvas', 'at': name, 't': i['s'], 'z': round(i['z'], 1), 'p': '', 'r': [round(i[k]) for k in ('x0', 'y0', 'x1', 'y1')]})
        seen = set()
        for a in range(len(m)):
            for b in range(a + 1, len(m)):
                A, B = m[a], m[b]
                if A['s'] == B['s'] and abs(A['x0'] - B['x0']) < 4 and abs(A['y0'] - B['y0']) < 4: continue
                ox = min(A['x1'], B['x1']) - max(A['x0'], B['x0']); oy = min(A['y1'], B['y1']) - max(A['y0'], B['y0'])
                if ox > 3 and oy > min(A['z'], B['z']) * .35 and (A['s'], B['s']) not in seen: seen.add((A['s'], B['s'])); out.append({'why': 'overlap', 'at': name, 't': A['s'] + ' | ' + B['s'], 'z': round(A['z'], 1), 'p': '', 'r': [round(ox), round(oy)]})
    if shot: L.shot(name)
    return out
def tell(L_, limit=200):
    seen = set()
    for q in L_:
        k = (q['why'].split(' ')[0], q['t'], q.get('p', ''))
        if k in seen: continue
        seen.add(k); print(f"{q['at']:<22} {q['why']:<34} {q.get('z', '')!s:<6} {q['t'][:90]!r}  {q.get('p', '')}  {q.get('r', '')}")
        if len(seen) > limit: print('...'); break
    print('total', len(L_), 'kinds', len(seen))
