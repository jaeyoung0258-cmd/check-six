'use strict';
/* ==================================================================
   뒤표지 주머니。乗った機体の写真、훈장、적힌 문장の数。写真を押すと、자유 비행、도색、견주기
     POCKET.html()  POCKET.wire(根)   日誌の頁として出す(logbook.js の pocket)
   도색 と 견주기 と 훈장 の画面は、前からある物(paintui.js、polar.js、medals.js)をそのまま出す。その間だけ html に shop を付ける
   ================================================================== */
const POCKET = (() => {
const { esc, later } = LEAF, M = DIARY.M, S = { open: '' }, FLOWN = { p51: [1, 2, 3, 5, 6, 44], f5e: [7], f15k: [14], kf21: [17] }, FOE = { p51: 'yak9p', f5e: 'mig21', f15k: 'mig29', kf21: 'mig29' }, html_ = document.documentElement;
const flown = B => Object.entries(FLOWN).map(([id, L]) => [id, L.filter(n => B.pages[n] && !B.pages[n].skip)]).filter(([, L]) => L.length);
/* 書かれた文。同じ文は1つに数える。書き直して消えた文も、B.lines に残る。ALL は、この版の頁と余白に出る文の数(diary.js の page と acts) */
function lines(B) { const s = new Set(Object.keys(B.lines || {})); for (const k in B.pages) for (const [id] of B.pages[k].L || []) if (!SKIP.test(id)) s.add(id); for (const k in B.seen) if (/^a\d/.test(k)) for (const a of B.seen[k]) s.add(k + a); return Math.min(ALL, s.size); }
const SKIP = /instead|void/, ALL = 52, SPOT = [[2, 3, -5], [27, 0, 3], [52, 4, -3], [77, 1, 5]];
function html() {
  const B = LOGBOOK.book, L = flown(B), n = Object.keys(MED.got).length; return `<div class="fh"><div><b>${$t('pock_h')}</b></div></div><div class="pk">${L.map(([id, N], i) => { const P = B.pages[N.slice().reverse().find(n => B.pages[n].photo) || N[0]], k = P?.photo; return `<button type="button" class="pf" data-p="${id}" style="left:${SPOT[i][0]}%;top:${SPOT[i][1]}%;rotate:${SPOT[i][2]}deg"><img src="${k || at('sky.webp')}" alt=""><span class="pen">${AIRCRAFT[id].name}</span></button>`; }).join('')}<div class="env"><div class="pick3" id="pk3">${L.length ? `<span>${$t('pock_1')}</span>` : ''}</div><button type="button" id="pkMed"><b>${$t('pock_2')}</b> ${$t('pock_n', Object.keys(MEDALS).length, n)}</button><p><b>${$t('pock_3')}</b> ${$t('pock_n2', ALL, lines(B))}</p></div></div>`;
}
function wire(root) {
  const Q = s => root.querySelector(s), box = Q('#pk3'); for (const b of root.querySelectorAll('[data-p]')) b.onclick = () => { const id = S.open = b.dataset.p; for (const x of root.querySelectorAll('[data-p]')) x.setAttribute('aria-pressed', x === b); box.innerHTML = `<b>${AIRCRAFT[id].name}</b>${[['free', 'pock_a'], ['paint', 'pock_b'], ['spec', 'pock_c']].map(([k, t]) => `<button type="button" data-w="${k}">${$t(t)}</button>`).join('')}`; LEAF.scrape(.12, { f: 1200, v: .15, beat: 6 }); for (const x of box.querySelectorAll('[data-w]')) x.onclick = () => ({ free, paint, spec })[x.dataset.w](id); };
  Q('#pkMed').onclick = () => { shop(true); openMedals(); };
}
/* 落とした時と、頁が書き終わった時に、훈장 と塗装を数える。知らせは出さない */
function kill(w, o) { if (o.ward) return; const h = o.hitBy; try { medalKill(w, o, h?.how || 'ground', h?.how === 'gun' ? len(sub(w.me.pos, o.pos)) : 0); } catch (e) { console.warn('훈장', e); } }
function page_(no, r, P, daily) {
  const B = LOGBOOK.book, A = r.acts || []; B.kills = (B.kills || 0) + (r.kills || 0); B.lines = B.lines || {}; if (!daily) for (const [id] of P.L || []) if (!SKIP.test(id)) B.lines[id] = 1; if (B.kills >= 5) award('ace'); if (B.kills >= 30) award('thirty'); if (r.owed > 0) award('save'); if (A.includes('tip')) award('pair'); if (fight?.me?.hp < 20 && r.kills) award('edge'); if (no === 5 && r.mig) award('honcho'); if (no === 6 && r.done) { award('fox'); if (!r.holes) award('clean'); if (r.shots <= 60) award('thrift'); } if (no === 17) award('ops'); dyeCheck(true);
}
/* 連続出撃も任務も無いので、条件を頁の数に替える */
{ const n = k => $t('pock_dp', DIARY.read(k)); Object.assign(DYES, { mirror: [n(6), r => [r.pages, 6]], band: [n(3), r => [r.pages, 3]], ice: [n(8), r => [r.pages, 8]], deep: [n(10), r => [r.pages, 10]], night: [$t('pock_dm', DIARY.read(6)), r => [r.medals, 6]], gold: [$t('pock_de'), r => [r.last, 1]] }); }
for (const [k, t] of Object.entries({ ops: 'pock_m_ops', fox: 'pock_m_fox', honcho: 'pock_m_honcho', pair: 'pock_m_pair', twins: 'pock_m_twins', shade: 'pock_m_shade', tutor: 'pock_m_tutor' })) if (MEDALS[k]) MEDALS[k][1] = $t(t);
/* 前からある画面を、紙の上に出す */
function shop(on) { html_.classList.toggle('shop', on); if (on) LEAF.root.style.visibility = ''; }
const watch = new MutationObserver(() => { if (html_.classList.contains('shop') && $('medals').hidden && $('specs').hidden && page !== 'paint') shop(false); }); for (const id of ['medals', 'specs']) watch.observe($(id), { attributes: true, attributeFilter: ['hidden'] });
function spec(id) { shop(true); SPEC.open(id, FOE[id]); }
/* 자유 비행。相手も、終わりも無い。止める釦で戻る */
function free(id) {
  LEAF.away(); LOGBOOK.S.state = 'fly'; const at_ = [[-3000, 4200], [5200, 3000], [9800, -3400]][Math.random() * 3 | 0];
  RAW.GAMES.f = {
    me: id, foe: FOE[id], hour: ['noon', 'late', 'dusk'][Math.random() * 3 | 0], fire: true, brake: true, chase: false, once: 1,
    make() { const p = AIRCRAFT[id], w = newFight({ me: id, foe: FOE[id], us: 1, them: 1, skill: 'rookie', start: 'front', alt: 900, arms: false, seed: Math.random() * 1e9 | 0, at: at_ }), a = Math.random() * 6.28; RAW.put(w.me, [at_[0], Math.max(900, groundAt(at_[0], at_[1]) + 500), at_[1]], [Math.sin(a), 0, -Math.cos(a)], p.vne / 3.6 * .55); w.hot = true; w.raw = {}; w.me.guard = 0; const o = w.them[0]; o.job = 'park'; o.rail = { k: 'park' }; o.sunk = true; o.pos = [0, 9400, 0]; return w; },
    step(w) { for (const G of w.me.guns) G.ammo = Math.max(G.ammo, 200); }, mind: (w, o) => ({ L: mad(UP, o.f, -o.f[1]), fire: false, thr: .7 }), busy: () => true, mood: () => 'calm', keys(w, R, k) { k.thr = k.brake ? .05 : 1; return k; }, hud(w) { SCENE.sight(w.me, null); SCENE.numbers?.(w.me); },
    done() { free(id); }, quit() { RAW.S.run++; html_.classList.remove('brk'); SCENE.clearAll(); mode = 'menu'; fight = null; LOGBOOK.pocket(undefined, 'sheet'); }
  }; RAW.start('f');
}
/* 도색。前からある塗装の画面。機体を替えてから開く */
let was = null;
async function paint(id) { LEAF.away(); LOGBOOK.S.state = 'shop'; SCENE.clearAll(); fight = null; mode = 'menu'; goPage('paint'); was = { me: prefs.me, foe: prefs.foe }; prefs.me = id; prefs.foe = FOE[id]; await SCENE.ready(id, FOE[id]); if (LOGBOOK.S.state !== 'shop') return; shop(true); PAINTS.page('cover'); PAINTS.page('paint'); dirty = true; }      // goPage が、借りていた機体を元の物へ戻す(handBack)ので、機体はその後で替える
function done() { goPage('cover'); if (was) { prefs.me = was.me; prefs.foe = was.foe; was = null; } shop(false); savePrefs(); LOGBOOK.pocket(undefined, 'sheet'); }
{ const s = document.createElement('style'); s.textContent = `.pk{position:relative;flex:1;min-height:0;margin-top:calc(var(--u)*1.5)}.pf{position:absolute;width:21%;padding:calc(var(--u)*1.1) calc(var(--u)*1.1) calc(var(--u)*.6);border:0;background:#efeee6;box-shadow:0 2px 6px #0006;cursor:pointer;text-align:left}.pf[aria-pressed=true]{box-shadow:0 5px 14px #0008;z-index:2;translate:0 -3%}.pf img{display:block;width:100%;aspect-ratio:4/3;object-fit:cover}.pf span{display:block;font-size:calc(var(--u)*5.2);line-height:1.15;color:#2b2e35;margin-top:calc(var(--u)*.7);white-space:nowrap;-webkit-mask-image:none;mask-image:none}
.env{position:absolute;left:calc(var(--u)*-3);right:calc(var(--u)*-3);bottom:calc(var(--u)*-4);height:46%;background:linear-gradient(#c8b98e,#bfae80);box-shadow:0 -3px 8px #0005;padding:calc(var(--u)*4.5) calc(var(--u)*6) 0;clip-path:polygon(0 0,43% 0,50% 9%,57% 0,100% 0,100% 100%,0 100%);display:flex;flex-direction:column;gap:calc(var(--u)*.6);color:#3b3420;font:400 max(14px,calc(var(--u)*3.8))/1.45 Form,Tongue,serif}.env p{margin:0}.env button{min-height:44px;padding:0;border:0;background:none;color:inherit;font:inherit;text-align:left;cursor:pointer;text-decoration:underline;text-underline-offset:.28em;text-decoration-thickness:1px}.env #pkMed{align-self:start}.pick3{display:flex;gap:calc(var(--u)*5);align-items:center;min-height:44px}.env b{font-weight:400;font-size:1.12em}
.tale.shop :is(#medals,#specs,#paints){z-index:30;color-scheme:light;--ink:#2c3029;--soft:#50564d;--fill:rgba(40,46,36,.06);--pick:rgba(40,46,36,.13);--line:#a5ab98;--edge:#8a917f;--sheet:#d3d8c4;--foot:#d3d8c4;--hud:#2b2e35;--foe:#a8281e;--sun:#7a4d10;--kr:Form,Tongue,serif;color:var(--ink)}.tale.shop #medals,.tale.shop #specs>div,.tale.shop #paints .pn{background:#d3d8c4 url(${at('paper.webp')}) center/cover}.tale.shop #specs{background:#23271fcc}.tale.shop #specs canvas{filter:invert(1) hue-rotate(180deg)}.tale.shop #specs th.foe{color:#a8281e}.tale.shop #mdList li{background:none;border-bottom:1px solid #a5ab98;border-radius:0}.tale.shop #mdList li.ok{color:var(--ink)}.tale.shop #mdStat,.tale.shop #mdBook,.tale.shop #medals h3+#mdBook,.tale.shop #medals h3:last-of-type{display:none}@media (orientation:landscape){.tale.shop #paints.pg{display:grid;grid-template-columns:minmax(0,1fr) var(--pw);grid-template-rows:minmax(0,1fr)}}
.tale.shop #paints.pg{inset:0;background:none;border-radius:0;box-shadow:none;transform:none;padding:0}.tale.shop #paints.pg::before{content:none}.tale.shop #paints :is(#ptPlane,#ptName,#ptHome){color:#fff;text-shadow:0 1px 8px #000a}`; document.head.append(s); }
return { S, kill, page: page_, html, wire, free, paint, spec, shop, done, lines, flown };
})();
$('ptHome').onclick = () => { if (document.documentElement.classList.contains('shop')) POCKET.done(); };
