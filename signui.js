'use strict';
/* ==================================================================
   콜사인を付ける画面。맞대결の一覧と待合室、설정、初めて来た時のどこから開いても、同じ板(#mtCall)を使う
   決まりは sign.js、覚えておく所は meet.js の own、置き方は index.html の #mtCall と #sgType
   SIGNUI.open({ then, fly, skip })  then(): 名前が決まった時。fly がある時は、初めて来た人の形(.first)になり、釦が「飛ぶ」と「飛ばさない」の2つになる
   SIGNUI.close()                    決めずに閉じる。打ちかけの名前は捨てる
   SIGNUI.once, mark({ … })          この端末で1度だけ見せる物の印。name 名前の板を見せた  fly 初めての飛行(school.js)
   名前の札は、押しても上の欄に入るだけ。決めるのは下の釦
   電話では、ゲームの中の文字盤(typer.js)で打つ。端末の文字盤は、画面の回転を止めてある電話だと縦に出て、横に持ったままでは打てない
   板の大きい機械(タブレット)と、電話で漢字やほかの国の字を打つ時は、端末の文字盤で打つ。その間だけ画面のいちばん上に細い板(#sgType)を出す。文字盤が下の6割を隠すので、下の欄では打った字が見えない
   頁を倒して描いている(index.html の PAGE)間も、この板だけは body の外に置くので、文字盤と同じ向きに立つ
   ================================================================== */
const SIGNUI = (() => {
const box = $('mtCall'), field = $('mtName'), list = $('mtCalls'), say = $('sgSay'), fix = $('sgGo'), bar = $('sgType'), form = bar.firstElementChild, typed = $('sgIn'), why = $('sgWhy'), eyes = window.visualViewport;
const WHY = { empty: 'sign_7', rude: 'sign_8', staff: 'sign_9', taken: 'sign_9', digits: 'sign_10' }, S = { n: '', at: 0, order: [], then: null, fly: null, skip: null, from: null, cut: false, t: 0 };
const KEY = 'dogfight-first', once = {}; try { Object.assign(once, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch {}
const mark = q => { Object.assign(once, q); try { localStorage.setItem(KEY, JSON.stringify(once)); } catch {} };
/* 幅を超えた分は、その場で切る。文字盤が字を組み立てている途中で書き換えると、組み立てが壊れるので、終わるのを待つ */
const trim = e => { S.cut = SIGN.size(e.value) > SIGN.ROOM; if (S.cut) e.value = SIGN.cut(e.value); };

/* ---------- 板 ---------- */
function face() {
  const bad = SIGN.odd(S.n); say.textContent = $t(bad ? WHY[bad] : S.cut ? 'sign_14' : 'sign_2'); say.classList.toggle('bad', !!bad); fix.disabled = !!bad; for (const e of list.children) if (e !== more) e.setAttribute('aria-pressed', e.textContent === S.n);
}
function put(n) { S.n = n; S.cut = false; field.value = n; face(); }
/* 名前の札。最後の1枚は、次の組へ送る釦 */
const more = document.createElement('button'); more.type = 'button'; more.id = 'sgMore'; more.innerHTML = pic('again'); more.setAttribute('aria-label', $t('sign_3')); more.title = $t('sign_3');
function fill() {
  const k = S.fly ? 5 : 11; list.replaceChildren(...Array.from({ length: k }, (_, i) => { const n = S.order[(S.at + i) % S.order.length], b = document.createElement('button'); b.type = 'button'; b.textContent = n; b.onclick = () => put(n); return b; }), more); face();
}
more.onclick = () => { S.at += list.children.length - 1; fill(); };
function open({ then = null, fly = null, skip = null } = {}) {
  const now = MEET.own.name; Object.assign(S, { then, fly, skip, at: 0, from: document.activeElement }); S.order = SIGN.names.filter(n => n !== now).map(n => [Math.random(), n]).sort((a, b) => a[0] - b[0]).map(q => q[1]); if (SIGN.names.includes(now)) S.order.unshift(now);
  box.classList.toggle('first', !!fly); $('mtCallX').hidden = !!fly; $('sgSkip').hidden = !fly; fix.textContent = $t(fly ? 'sign_5' : 'sign_4'); put(now); fill(); box.hidden = false; if (!once.name) mark({ name: 1 }); if (touch) return; if (fly) fix.focus({ preventScroll: true }); else { field.focus({ preventScroll: true }); field.select(); }
}
function shut() { if (box.hidden) return; hush(); box.hidden = true; if (!touch) S.from?.focus?.({ preventScroll: true }); }
const close = () => { const f = S.skip; shut(); S.skip = null; f?.(); };
/* 名前を決めて閉じる。f: その後にすること */
function done(f) { if (SIGN.odd(S.n)) { field.focus(); return; } PICKUI.on.name(S.n); S.skip = null; shut(); S.then?.(); f?.(); }
fix.onclick = () => done(S.fly); $('mtCallX').onclick = close; $('sgSkip').onclick = () => { if (!SIGN.odd(S.n)) PICKUI.on.name(S.n); close(); };      // 飛ばす時も、選んだ名前は残す
box.onclick = e => { if (e.target === box && !S.fly) close(); };

/* ---------- 打つ ---------- */
/* 鍵盤のある機械では、欄にそのまま打つ */
const hand = coarse.matches; field.readOnly = hand;
field.oninput = e => { if (!e.isComposing) trim(field); S.n = SIGN.tidy(field.value); face(); }; field.addEventListener('compositionend', () => { trim(field); S.n = SIGN.tidy(field.value); face(); }); field.onblur = () => { field.value = S.n; };
field.onkeydown = e => { e.stopPropagation(); if (e.isComposing || e.keyCode === 229) return; if (e.key === 'Enter') { e.preventDefault(); done(S.fly); } else if (e.key === 'Escape') close(); else if (/^Arrow(Up|Down)$/.test(e.key)) { e.preventDefault(); UI.step(box, e.key); } };
/* 端末の文字盤では、上の板に打つ。iPhone は、触ったその場で focus しないと文字盤が出ない */
document.documentElement.append(bar);
const place = () => { if (bar.hidden || !eyes) return; form.style.transform = `translate(${eyes.offsetLeft}px,${eyes.offsetTop}px)`; form.style.width = eyes.width + 'px'; }; for (const t of ['resize', 'scroll']) eyes?.addEventListener(t, place);
const own = (s = S.n) => { typed.value = s; why.textContent = $t('sign_2'); why.className = ''; bar.hidden = false; place(); typed.focus({ preventScroll: true }); typed.setSelectionRange(0, 99); };
/* 電話。ゲームの中の文字盤で打つ */
const small = Math.min(screen.width, screen.height) < 600, type = () => TYPER.open({ text: S.n, hint: $t('type_1'), fit: s => SIGN.size(s) <= SIGN.ROOM, odd: s => { const bad = SIGN.odd(SIGN.tidy(s)); return bad ? $t(WHY[bad]) : ''; }, done: s => put(SIGN.tidy(s)), own });
$('sgBox').onclick = e => { if (!hand) return field.focus(); e.preventDefault(); field.blur(); small ? type() : own(); };
const hush = () => { TYPER.close(); clearTimeout(S.t); if (bar.hidden) return; bar.hidden = true; typed.blur(); };
const tell = (k, bad) => { why.textContent = $t(k); why.className = bad ? 'bad' : ''; };
/* 打っている途中の字は、たまたま悪い言葉に見えることがある。手が止まってから言う */
const look = () => { clearTimeout(S.t); tell(S.cut ? 'sign_14' : 'sign_2'); S.t = setTimeout(() => { const bad = SIGN.odd(SIGN.tidy(typed.value)); if (bad && bad !== 'empty') tell(WHY[bad], true); }, 700); };
typed.oninput = e => { if (!e.isComposing) trim(typed); look(); }; typed.addEventListener('compositionend', () => { trim(typed); look(); }); typed.onkeydown = e => { e.stopPropagation(); if (e.key === 'Escape') hush(); };
form.onsubmit = e => { e.preventDefault(); const n = SIGN.tidy(typed.value), bad = SIGN.odd(n); if (bad) { clearTimeout(S.t); tell(WHY[bad], true); typed.focus(); return; } hush(); put(n); };
/* 文字盤を下ろした時と、板の外を触った時も、打った分は欄へ入れる。付けられない名前なら、わけが下の板に出る */
typed.onblur = () => setTimeout(() => { if (bar.hidden || document.activeElement === typed || document.hidden) return; const n = SIGN.tidy(typed.value); bar.hidden = true; if (n) put(n); }, 180); bar.onclick = e => { if (e.target === bar) typed.blur(); };
$('sgOk').onpointerdown = e => e.preventDefault();

return { S, once, mark, open, close };
})();
