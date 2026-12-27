'use strict';
/* ==================================================================
   機体選びの下ごしらえ。並び順、小さな絵の場所、相手の初めの選択、名前の折り返し
   HANGAR は小さな絵(thumbs.webp、4×6)と同じ順。BAY はそのうち使える型
   ================================================================== */
const HANGAR = ['p51', 'f86', 'f5a', 'f4d', 'a37', 'f4e', 'f5e', 'f16c', 'f15k', 'fa50', 'f35a', 'kf21', 'yak9p', 'il10', 'mig15', 'mig17', 'mig19s', 'su7', 'mig21', 'a5', 'mig23', 'su25', 'mig29'], BAY = HANGAR.filter(id => AIRCRAFT[id] && (!LITE || AIRCRAFT[id].side === 'rok' && id !== 'a37'));      // LITE では、連続出撃で乗れる型だけ
const thumbAt = id => `background-position:${(HANGAR.indexOf(id) % 4) * 100 / 3}% ${(HANGAR.indexOf(id) >> 2) * 100 / 5}%`;      // 小さな絵の中の場所
const RIVAL = { p51: 'yak9p', f86: 'mig15', f5e: 'mig21', f16c: 'mig29', yak9p: 'p51', mig15: 'f86', mig21: 'f5e', mig29: 'f16c' }; fromTypes(RIVAL, t => AIRCRAFT[t.rival] ? t.rival : AIRCRAFT[t.kin].side === t.craft.side ? RIVAL[t.kin] : t.kin);
/* 型番の途中で行が変わらないようにする */
const wa = n => n.replace(/(MiG|Yak|Tu|Il|An|La|Su|KF|FA|RB|RC|AIM|PL|[ABCF])-(?=\d)/g, '$1-\u2060');
/* 選んだ機体が、横に流れる列の中で見える所へ来るようにする */
function centre(box) { const b = box.querySelector('[aria-pressed=true]'); if (b && box.scrollWidth > box.clientWidth + 4) box.scrollTo({ left: b.offsetLeft - (box.clientWidth - b.offsetWidth) / 2, behavior: 'instant' }); }
