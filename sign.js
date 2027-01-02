'use strict';
/* ==================================================================
   콜사인(ほかの人に見える呼び名)の決まり。画面には依存しない。付ける画面は signui.js
   幅で数える。全角 3、半角 2 で、合わせて 24 まで。한글 なら 8字、英数字なら 12字
   使える字は、한글、ラテン、かな、漢字、キリル、ギリシャ、数字、空白、- _ だけ。見えない字、絵文字、重ねる記号、右から書く字は落とす。点と斜線も使えないので、番地は書けない
   tidy(s)        使えない字を落とし、幅に収めた物
   odd(s)         付けられない訳。'' なら付けてよい  empty 字が無い  rude 人を傷つける言葉  staff 運営のふり  taken 컴퓨터 の呼び名  digits 数字が並びすぎ(電話番号)
   show(s, or)    ほかの人の名前を見せる時。付けられない物なら or。送る側の画面だけで止めると、手を加えた端末から何でも送れるので、受け取る側でも必ず通す
   cut(s, room)   幅 room までに切る
   ================================================================== */
const SIGN = (() => {
const ROOM = 24, WIDE = /[\u1100-\u11ff\u2e80-\u9fff\uac00-\ud7a3]/, OKAY = /[A-Za-z0-9 _\-\u00c0-\u00d6\u00d8-\u00f6\u00f8-\u024f\u1e00-\u1eff\u0386\u0388-\u03ce\u0400-\u045f\u0490-\u04ff\u3005\u3041-\u3096\u30a1-\u30fa\u30fc\u3131-\u3163\u4e00-\u9fff\uac00-\ud7a3]/;      // \u3164 は幅のある見えない字なので、\u3163 で止める
const size = s => [...s].reduce((n, c) => n + (WIDE.test(c) ? 3 : 2), 0);
function cut(s, room = ROOM) { let n = 0, t = ''; for (const c of s) { n += WIDE.test(c) ? 3 : 2; if (n > room) break; t += c; } return t.trim(); }
/* 全角の英数字と半角のかなは、ふだんの形へ。Mac の한글 は字母に分かれて届くことがあるので、NFC で組み直す。NFKC を全体に掛けると ㅋ まで別の字になる */
const tidy = s => cut([...String(s ?? '').slice(0, 200).replace(/[\uff01-\uff9f]+/g, q => q.normalize('NFKC')).normalize('NFC').replace(/\s+/g, ' ')].filter(c => OKAY.test(c)).join('').replace(/ +/g, ' ').trim());

/* ---------- 使わせない言葉 ----------
   間に挟んだ数字、空白、記号を抜き、似た字と数字の置き換えを戻してから比べる。部分で見る物と、1語がそっくり同じ時だけの物を分ける(cockpit、Yoshito、Nazim のように、中にたまたま入る名前があるため) */
const KO = /[시씨쉬씌][이]?[발빨팔벌]|씹|[병븅][신싄]|지랄|존나|졸라|좆|좃|졷|자지|보지|봊|[개게][새쌔색섀]|[새쌔섀]끼|니애미|니에미|네애미|느금|엠창|앰창|애미없|에미없|애비없|섹스|쎅스|섹쓰|강간|야동|포르노|창녀|창년|화냥|후장|딸딸이|한남충|김치녀|맘충|틀딱|짱깨|쪽발|쪽바리|깜둥이|일베|히틀러|나치|자살|[ㅅㅆ]ㅂ|ㅂㅅ|ㅄ|ㅈㄹ|ㅈㄴ|ㅗ/;
const JA = /死ね|氏ね|殺す|殺し|ころす|ちんこ|ちんぽ|まんこ|せっくす|れいぷ|きちがい|気違い|強姦|売春|土人|ひとらー|傻逼|操你|妈逼|肏/, JA_ = /^(しね|くそ|なち)$/;
const EN = /fuck|phuck|fvck|motherf|bullshit|shithead|dipshit|bitch|cunt|nigg(er|a)|faggot|whore|pussy|asshole|arsehole|dickhead|bigdick|blowjob|handjob|dildo|s+h?ibal|byungsin|byungshin|byeongsin|penis|vagina|rapist|hitler|neonazi|holocaust/, EN_ = /^(fuk|fck|fuc|shit|shitty|ass|arse|cock|cocks|dick|dicks|tit|tits|cum|cums|fag|fags|rape|anal|sex|slut|sluts|nazi|nazis|kkk|coon|spic|gook|chink|kike|jap|japs|wank|wanker|twat|milf|porn|retard|retarded|suicide|chinko|chinpo|manko)$/;
const STAFF = /운영자|운영진|관리자|개발자|공식계정|運営|管理人|管理者|公式/, STAFF_ = /^(admin|administrator|moderator|official|staff|gm|dev|developer|checksix)$/, TAKEN = /^(컴퓨터|bot|cpu|com)\d*$/;
const LIKE = { а: 'a', е: 'e', о: 'o', р: 'p', с: 'c', х: 'x', у: 'y', к: 'k', м: 'm', т: 't', і: 'i', ѕ: 's', ո: 'n', α: 'a', ε: 'e', ο: 'o', ρ: 'p', ι: 'i', κ: 'k', υ: 'u', ν: 'v', τ: 't' }, LEET = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', 8: 'b', 9: 'g' };
const plain = s => s.replace(/[\u00c0-\u024f\u1e00-\u1eff]/g, c => c.normalize('NFD')[0]).toLowerCase().replace(/[\u0370-\u04ff]/g, c => LIKE[c] || c), leet = s => s.replace(/\d/g, c => LEET[c] || ''), kana = s => s.replace(/[\u30a1-\u30f6]/g, c => String.fromCharCode(c.charCodeAt(0) - 0x60));
const seen = new Map();
function look(s) {
  if (!s) return 'empty'; if ((s.match(/\d/g) || []).length > 6) return 'digits'; const low = plain(s), tight = low.replace(/[ _-]/g, ''), ko = low.replace(/[^\u3131-\u3163\uac00-\ud7a3]/g, ''), ja = kana(low).replace(/[^\u3005\u3041-\u3096\u4e00-\u9fff]/g, '');
  const parts = plain(s.replace(/([a-z])([A-Z])/g, '$1 $2')).split(/[^a-z0-9]+/).filter(Boolean), one = [...parts, tight].flatMap(q => [q.replace(/\d+/g, ''), leet(q)]), any = [tight.replace(/\d+/g, ''), leet(tight)];
  if (KO.test(ko) || JA.test(ja) || JA_.test(ja) || any.some(q => EN.test(q)) || one.some(q => EN_.test(q))) return 'rude'; if (STAFF.test(tight) || one.some(q => STAFF_.test(q))) return 'staff'; return TAKEN.test(tight) ? 'taken' : '';
}
const odd = s => { let v = seen.get(s); if (v === undefined) { if (seen.size > 300) seen.clear(); seen.set(s, v = look(s)); } return v; };      // 席の一覧は毎コマ読むので、1度見た物は覚えておく
const show = (s, or) => { const n = tidy(s), v = odd(n); return v && v !== 'taken' ? or : n; };

/* ---------- 初めに付く名前 ----------
   番号は、どの言語でも同じ意味の物が並ぶ。言語を替えると、自分で書いていない名前はその言語になる */
const names = $t('sign_names').split(' ');
return { ROOM, size, cut, tidy, odd, show, names };
})();
