'use strict';
/* ==================================================================
   実在の名前と、その別名。機体・兵装・機関砲・エンジン・作った所・軍と国の名前は、すべてここだけに書く
   NAMES[鍵]   いま使う方の名前。公開版は REAL、ポータル版(window.PORTAL)は ALIAS。別名に無い鍵は空になる
               使う所は aircraft.js や missile.js の name と、lang/*.js の {@鍵}。言語で変わる名前は { ko, en, ja } で書く
   別名の決まり  実在の型番も、マスタングやセイバーのような愛称も使わない。青軍は刀剣の名、紅軍は F で始まる言葉
               (NATO が使った呼び名は避ける)、爆撃機と輸送機は B で始まる言葉。機関砲は口径だけ、ミサイルは SR(レーダーミサイルは MR)と番号だけ
   tail        韓国語の助詞を選ぶための、別名の終わりの音(0 母音  8 ㄹ  1 そのほかの子音)
   ================================================================== */
const NAMES = (() => {
const REAL = {
  /* 戦闘機と攻撃機。_full は愛称まで付けた名前 */
  p51: 'F-51D', p51_full: { ko: 'F-51D 머스탱', en: 'F-51D Mustang', ja: 'F-51D マスタング' },
  yak9p: 'Yak-9P', yak9p_full: 'Yak-9P',
  f86: 'F-86F', f86_full: { ko: 'F-86F 세이버', en: 'F-86F Sabre', ja: 'F-86F セイバー' }, f86_nick: { ko: '세이버', en: 'Sabre', ja: 'セイバー' },
  mig15: 'MiG-15bis', mig15_full: 'MiG-15bis',
  f5e: 'F-5E', f5e_full: { ko: 'KF-5E 제공호', en: 'KF-5E Jegong-ho', ja: 'KF-5E 制空号' }, f5e_nick: { ko: '제공호', en: 'Jegong-ho', ja: '制空号' },
  mig21: 'MiG-21bis', mig21_full: 'MiG-21bis',
  f16c: 'KF-16C', f16c_full: 'KF-16C',
  mig29: 'MiG-29', mig29_full: 'MiG-29',
  mig17: 'MiG-17F', mig17_full: 'MiG-17F',
  mig19s: 'MiG-19S', mig19s_full: 'MiG-19S',
  f4e: 'F-4E', f4e_full: { ko: 'F-4E 팬텀 II', en: 'F-4E Phantom II', ja: 'F-4E ファントムII' }, f4_nick: { ko: '팬텀', en: 'Phantom', ja: 'ファントム' },
  mig23: 'MiG-23ML', mig23_full: 'MiG-23ML',
  su25: 'Su-25K', su25_full: 'Su-25K',
  fa50: 'FA-50', fa50_full: { ko: 'FA-50 파이팅 이글', en: 'FA-50 Fighting Eagle', ja: 'FA-50 ファイティング・イーグル' },
  f15k: 'F-15K', f15k_full: { ko: 'F-15K 슬램 이글', en: 'F-15K Slam Eagle', ja: 'F-15K スラムイーグル' },
  kf21: 'KF-21', kf21_full: { ko: 'KF-21 보라매', en: 'KF-21 Boramae', ja: 'KF-21 ポラメ' },
  il10: 'Il-10', il10_full: 'Il-10',
  f5a: 'F-5A', f5a_full: { ko: 'F-5A 프리덤 파이터', en: 'F-5A Freedom Fighter', ja: 'F-5A フリーダムファイター' },
  f4d: 'F-4D', f4d_full: { ko: 'F-4D 팬텀 II', en: 'F-4D Phantom II', ja: 'F-4D ファントムII' },
  a37: 'A-37B', a37_full: { ko: 'A-37B 드래곤플라이', en: 'A-37B Dragonfly', ja: 'A-37B ドラゴンフライ' },
  su7: 'Su-7BMK', su7_full: 'Su-7BMK',
  a5: 'A-5', a5_full: 'A-5(Q-5)',
  f35a: 'F-35A', f35a_full: { ko: 'F-35A 프리덤 나이트', en: 'F-35A Freedom Knight', ja: 'F-35A フリーダムナイト' },
  /* 爆撃機、輸送機、偵察機 */
  c54: 'C-54', c54_full: { ko: 'C-54 스카이마스터', en: 'C-54 Skymaster', ja: 'C-54 スカイマスター' },
  b29: 'B-29', b29_full: { ko: 'B-29 슈퍼포트리스', en: 'B-29 Superfortress', ja: 'B-29 スーパーフォートレス' },
  tu2: 'Tu-2', tu2_full: 'Tu-2', an2: 'An-2', an2_full: 'An-2', tu16: 'Tu-16', tu16_full: 'Tu-16', il28: 'Il-28', il28_full: 'Il-28', mig19: 'MiG-19', mig19_full: 'MiG-19S',
  rb47: 'RB-47H', rb47_full: { ko: 'RB-47H 스트래토제트', en: 'RB-47H Stratojet', ja: 'RB-47H ストラトジェット' },
  b52: 'B-52', b52_full: { ko: 'B-52D 스트래토포트리스', en: 'B-52D Stratofortress', ja: 'B-52D ストラトフォートレス' },
  rc135: 'RC-135S', rc135_full: { ko: 'RC-135S 코브라 볼', en: 'RC-135S Cobra Ball', ja: 'RC-135S コブラボール' },
  /* ミサイル、ロケット、爆弾 */
  aim9p: 'AIM-9P', pl2: 'PL-2', r3s: 'R-3S', aim9m: 'AIM-9M', r60m: 'R-60M', r73: 'R-73', aim9x: 'AIM-9X', irist: 'IRIS-T',
  aim120c: 'AIM-120C', meteor: { ko: '미티어', en: 'Meteor', ja: 'ミーティア' }, nkmrm: { ko: '신형 중거리 미사일', en: 'New MRAAM', ja: '新型中距離ミサイル' }, nkmrm_: { ko: '신형 중거리', en: 'New MRAAM', ja: '新型中距離' },
  hvar: 'HVAR', s5: 'S-5', s8: 'S-8', rs132: 'RS-132', fab250: 'FAB-250', fab100: 'FAB-100',
  /* 機関銃と機関砲(g_ 機体) */
  g_p51: 'AN/M2 ×6', g_ki9: { ko: '사진총', en: 'Gun camera', ja: '写真銃' }, g_t6: '', g_yak9p: 'B-20 ×3', g_f86: 'AN/M3 ×6', g_mig15: 'NR-23 N-37', g_mig17: 'NR-23 N-37', g_mig19s: 'NR-30 ×3', g_f4e: 'M61A1', g_f5e: 'M39A2 ×2', g_mig21: 'GSh-23', g_mig23: 'GSh-23L', g_f16c: 'M61A1', g_f15k: 'M61A1', g_fa50: 'M197', g_kf21: 'M61A2', g_mig29: 'GSh-30-1', g_su25: 'GSh-30-2', g_il10: 'NS-23 ×2', g_f5a: 'M39A2 ×2', g_f4d: 'SUU-23/A', g_a37: 'GAU-2B/A', g_su7: 'NR-30 ×2', g_a5: '23-2 ×2', g_f35a: 'GAU-22/A',
  /* 地上と海の物 */
  t34: 'T-34', t34_full: 'T-34-85', gaz51: 'GAZ-51', zpu4: 'ZPU-4', chaho: { ko: '차호급', en: 'Chaho-class', ja: 'チャホ級' }, kongbang: { ko: '공방급', en: 'Kongbang-class', ja: 'コンバン級' }, sungho: { ko: '승호리', en: 'Sungho-ri', ja: '勝湖里' },
  /* 軍と国、作った所 */
  rokaf: { ko: '한국 공군', en: 'South Korea', ja: '韓国空軍' }, kpaf: { ko: '북한 공군', en: 'North Korea', ja: '北朝鮮空軍' }, dprk: { ko: '북한', en: 'North Korean', ja: '北朝鮮の' },
  f5e_maker: { ko: '대한항공', en: 'Korean Air', ja: '大韓航空' }
};
const ALIAS = {
  p51: 'Dirk', f86: 'Foil', f86_nick: 'Foil', f5e: 'Rondel', f5e_nick: 'Rondel', f16c: 'Epee', f4e: 'Halberd', f4_nick: 'Halberd', fa50: 'Kris', f15k: 'Glaive', kf21: 'Flamberge', f5a: 'Estoc', f4d: 'Billhook', a37: 'Falx', f35a: 'Falchion',
  yak9p: 'Fable', il10: 'Furrow', mig15: 'Flint', mig17: 'Flail', mig19s: 'Ferret', mig21: 'Fuse', mig23: 'Flux', mig29: 'Fathom', su7: 'Flume', a5: 'Fallow', su25: 'Foundry', mig19: 'Ferret',
  c54: 'Bellows', b29: 'Bastion', rb47: 'Beacon', b52: 'Bulwark', rc135: 'Belfry', tu2: 'Barrow', an2: 'Bobbin', tu16: 'Basalt', il28: 'Brine',
  aim9p: 'SR-1', pl2: 'SR-2', aim9m: 'SR-3', r60m: 'SR-4', r73: 'SR-5', aim9x: 'SR-6', irist: 'SR-7', r3s: 'SR-8', aim120c: 'MR-1', meteor: 'MR-2', nkmrm: 'MR-3', nkmrm_: 'MR-3', hvar: '127mm', s5: '57mm', s8: '80mm', rs132: '132mm', fab250: '250kg', fab100: '100kg',
  g_p51: '12.7mm ×6', g_yak9p: '20mm ×3', g_f86: '12.7mm ×6', g_mig15: '23mm 37mm', g_mig17: '23mm 37mm', g_mig19s: '30mm ×3', g_f4e: '20mm', g_f5e: '20mm ×2', g_mig21: '23mm', g_mig23: '23mm', g_f16c: '20mm', g_f15k: '20mm', g_fa50: '20mm', g_kf21: '20mm', g_mig29: '30mm', g_su25: '30mm', g_il10: '23mm ×2', g_f5a: '20mm ×2', g_f4d: '20mm', g_a37: '7.62mm', g_su7: '30mm ×2', g_a5: '23mm ×2', g_f35a: '25mm',
  rokaf: { ko: '청군', en: 'Blue', ja: '青軍' }, kpaf: { ko: '홍군', en: 'Red', ja: '紅軍' }, dprk: { ko: '홍군', en: 'Red', ja: '紅軍の' }, chaho: '', kongbang: '', sungho: '', gaz51: '', zpu4: '', t34: '', t34_full: ''
};
const tail = { Foil: 8, Rondel: 8, Estoc: 1, Billhook: 1, Falchion: 1, Fable: 8, Flail: 8, Ferret: 1, Fathom: 1, Flume: 1, Bobbin: 1, Brine: 1, Bastion: 1, Beacon: 1 };
const pick = v => typeof v === 'object' ? v[LANG] ?? v.en : v, N = {};
for (const k in REAL) N[k] = pick(window.PORTAL ? ALIAS[k] ?? ALIAS[k.replace(/_full$/, '')] ?? '' : REAL[k]);
Object.defineProperty(N, 'tail', { value: tail });
return N;
})();
