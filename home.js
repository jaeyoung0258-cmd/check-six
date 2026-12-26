'use strict';
/* ==================================================================
   記録を守る窓。ホーム画面に追加、別の端末へ移す、届いた記録と合わせる
   ブラウザの記録は、履歴を消した時や、iPhone で長く開かなかった時に消える。ホーム画面に置けば残る
   ホーム画面の案内は公開版(window.SITE がある所)で、触る端末の時だけ出す
   ================================================================== */
const KEEPER = (() => {
const ua = navigator.userAgent, ios = /iP(hone|ad|od)/.test(ua) || navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1, kakao = /KAKAOTALK/i.test(ua), box = $('pass'), URL_ = 'https://jaeyoung0258-cmd.github.io/check-six/', can = () => !!window.SITE && navigator.maxTouchPoints > 0 && matchMedia('(pointer: coarse)').matches && !CARRY.solo;
const SHARE_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3.500M8.500 7L12 3.500 15.500 7M7 10.500H5.500V20.500h13V10.500H17"/></svg>', words = q => [q.best ? `최고 ${num(q.best)}점` : '', q.medals ? `훈장 ${q.medals}개` : '', `격추 ${num(q.kills)}대`].filter(Boolean).join(', '); let from = null, back = '';
const link = async () => `${URL_}#save=${await CARRY.pack()}`, tell = s => { $('psNote').textContent = s; };
function open(html, title) { from = document.activeElement; box.setAttribute('aria-label', title); $('psBody').innerHTML = `<h2>${title}</h2>${html}<p id="psNote" role="status"></p>`; box.hidden = false; $('psShut').focus({ preventScroll: true }); }
function shut() { if (box.hidden) return; box.hidden = true; if (back) { try { history.replaceState(null, '', location.pathname + location.search); } catch {} back = ''; } if (!touch) from?.focus?.({ preventScroll: true }); }
/* 記録を番地に載せてから案内する。iPhone は今の番地をそのままホーム画面へ置くので、開いた時に記録が付いてくる */
async function add() {
  STAT('home'); if (window.ASK_HOME) { const e = window.ASK_HOME; window.ASK_HOME = null; try { await e.prompt(); await e.userChoice; } catch {} return tips(); }
  if (kakao) { open('<p>카카오톡 안에서 열면 기록이 따로 저장됩니다. 쓰던 브라우저로 열면 지금 기록도 함께 옮겨집니다.</p><button id="psGo" class="slab">브라우저로 열기</button>', '기록 지키기'); const url = await link(); $('psGo').onclick = () => { location.href = `kakaotalk://web/openExternal?url=${encodeURIComponent(url)}`; }; return; }
  open(ios ? `<ol><li>브라우저의 공유 버튼 ${SHARE_ICON} 을 누르세요.</li><li>‘홈 화면에 추가’를 고르세요.</li></ol><p>전체 화면으로 열리고, 오래 열지 않아도 기록이 남습니다. 지금 기록도 함께 옮겨집니다.</p>` : '<ol><li>브라우저의 메뉴를 여세요.</li><li>‘홈 화면에 추가’나 ‘앱 설치’를 고르세요.</li></ol><p>전체 화면으로 열리고, 오래 열지 않아도 기록이 남습니다.</p>', '홈 화면에 추가');
  if (ios) { const s = await CARRY.pack(); if (box.hidden) return; try { history.replaceState(null, '', `${location.pathname}#save=${s}`); back = s; } catch {} }
}
function move() {
  open('<p>내 기록을 담은 링크를 다른 기기로 보내서 여세요. 그 기기의 기록과 합쳐집니다.</p><button id="psSend" class="slab">기록 링크 보내기</button><label for="psIn">받은 링크로 합치기</label><div class="row"><input id="psIn" inputmode="url" autocomplete="off" spellcheck="false" placeholder="링크 붙여넣기"><button id="psTake" class="slab sub">합치기</button></div>', '다른 기기로 옮기기');
  const made = link(); $('psSend').onclick = async () => { const url = await made; if (touch && navigator.share) { try { await navigator.share({ title: 'CHECK SIX 기록', url }); return; } catch (e) { if (e.name === 'AbortError') return; } } try { await navigator.clipboard.writeText(url); tell('복사했습니다. 다른 기기에서 이 링크를 여세요.'); } catch { $('psIn').value = url; $('psIn').select(); tell('아래 칸의 링크를 복사하세요.'); } };
  $('psTake').onclick = async () => { const d = await CARRY.unpack($('psIn').value); if (!d) return tell('링크가 잘렸거나 기록 링크가 아닙니다.'); merge(d); }; $('psIn').onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') $('psTake').click(); if (e.key === 'Escape') shut(); };
}
const merge = d => { CARRY.take(d); back = ''; tell('합쳤습니다. 다시 여는 중입니다.'); setTimeout(() => { try { history.replaceState(null, '', location.pathname + location.search); } catch {} location.reload(); }, 500); };
function ask(d) { const mine = CARRY.sum({ run: RUNLOG, medals: MED }), his = CARRY.sum(d); open(`<dl><div><dt>받은 기록</dt><dd>${words(his)}</dd></div><div><dt>이 기기</dt><dd>${words(mine)}</dd></div></dl><p>합치면 항목마다 더 좋은 쪽이 남습니다.</p><button id="psJoin" class="slab">합치기</button>`, '기록 합치기'); $('psJoin').onclick = () => merge(d); }
/* 結果の画面の1行。記録ができた頃に、3回まで */
function tips() { const p = $('homeTip'); let n = 0; try { n = +localStorage.getItem('dogfight-tip') || 0; } catch {} const on = can() && n < 3 && RUNLOG.runs > 1 && mode === 'end' && !!fight?.run; p.hidden = !on; if (on && ios) p.firstElementChild.textContent = '홈 화면에 추가하면 주소창 없이 전체 화면으로 열리고, 기록도 오래 남습니다.'; if (on) try { localStorage.setItem('dogfight-tip', n + 1); } catch {} if (!/Firefox/.test(ua)) try { navigator.storage?.persist?.().catch(() => {}); } catch {} }      // Firefox はここで許可の窓を出すので頼まない
const rows = () => { $('mdHome').hidden = !can(); $('mdSay').textContent = CARRY.solo ? '기록은 이 기기에 저장됩니다.' : can() ? '기록은 이 브라우저에만 저장됩니다. 홈 화면에 추가해 두면 오래 열지 않아도 남습니다.' : '기록은 이 브라우저에만 저장됩니다.'; };
$('psShut').onclick = shut; box.onclick = e => { if (e.target === box) shut(); }; $('mdHome').onclick = $('htGo').onclick = add; $('mdMove').onclick = move; addEventListener('keydown', e => { if (e.code === 'Escape' && !box.hidden) { shut(); e.stopImmediatePropagation(); } }, true); rows(); addEventListener('beforeinstallprompt', rows);
if (CARRY.offer) { const t = setInterval(() => { if (!document.body.classList.contains('ready') || mode !== 'menu') return; clearInterval(t); ask(CARRY.offer); }, 200); }
/* Android では、画面の端からなぞると「戻る」になる。戦っている間は出ていかず、止めるだけにする(iPhone は、番地を足すとかえって戻る動きが付くので触らない) */
if (window.SITE && /Android/.test(ua)) { let armed = false; addEventListener('pointerdown', () => { if (mode !== 'fight' || armed) return; try { history.pushState({ six: 1 }, ''); armed = true; } catch {} }, true); addEventListener('popstate', () => { armed = false; if (mode === 'fight' && !fight.over && !paused) pause(true); }); }
return { add, move, tips, shut, ask, can };
})();
