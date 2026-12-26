'use strict';
/* ==================================================================
   音の出どころ。画面の一覧と tools/snd/SOURCES.md(tools/snd/sources.js が書き出す)の元になる
   SRCS: 原本 = [題, 作者, 許諾, 頁, 何の音か]。gold/red/sse は archive.org にある USC の音響集(作者は同じ)
   CREDIT: 見出しごとに [ゲームの中の名前, 使った原本, 説明, 実物なら 1, 書き出したファイル, 機種の id]。id があれば、その機種がある時だけ載せる。砲は積んでいる機種の名前を後ろに足す
   ================================================================== */
const FS_ = 'https://freesound.org/people/', IA_ = 'https://archive.org/details/', USC_ = 'USC 영화예술대학, Craig Smith', JETS_ = 'GOLD_TAPE_08_09_10_11_Aircraft-Jets';
const LICENCE = { cc0: ['CC0', 'https://creativecommons.org/publicdomain/zero/1.0/deed.ko'], by3: ['CC BY 3.0', 'https://creativecommons.org/licenses/by/3.0/deed.ko'], rail: ['OpenRAIL-M', 'https://huggingface.co/Supertone/supertonic-3/blob/main/LICENSE'], ofl: ['OFL 1.1', 'https://openfontlicense.org'], apache: ['Apache 2.0', 'https://www.apache.org/licenses/LICENSE-2.0'] };
const SRCS = {
  saira: ['Saira Condensed', 'Omnibus-Type', 'ofl', 'https://github.com/Omnibus-Type/Saira'], wanted: ['Wanted Sans', '원티드랩', 'ofl', 'https://github.com/wanteddev/wanted-sans'], b612: ['B612', 'The B612 Project Authors', 'ofl', 'https://github.com/polarsys/b612'],
  p51: ['P-51 Mustang Takeoff', 'Fight2FlyPhoto', 'by3', FS_ + 'Fight2FlyPhoto/sounds/143561/'], p51by: ['G04-21 P-51 Mustang Past Fast', USC_, 'cc0', IA_ + 'GOLD_TAPE_04_Aircraft-WWII_Fighters'],
  bf: ['Bf-109 Flyby', 'Fight2FlyPhoto', 'by3', FS_ + 'Fight2FlyPhoto/sounds/143558/'], bfrun: ['Bf-109 - Daimler-Benz Run-Up', 'Fight2FlyPhoto', 'by3', FS_ + 'Fight2FlyPhoto/sounds/142898/'],
  f86: ['G08-10 F-86 Jets Take Off', USC_, 'cc0', IA_ + JETS_], f86by: ['G09-14 F-86 Fast Fly By', USC_, 'cc0', IA_ + JETS_], b47: ['G08-30 B-47 Approach and Land', USC_, 'cc0', IA_ + JETS_],
  f80: ['G09-04 F-80 Jet Interior Accelerate', USC_, 'cc0', IA_ + JETS_], f80lo: ['G09-02 F-80 Jet Start and Fast Idle', USC_, 'cc0', IA_ + JETS_], f80by: ['G08-07 Several F-80 Jets Fly By', USC_, 'cc0', IA_ + JETS_],
  ps3: ['ps_flighby_03', 'laribum', 'cc0', FS_ + 'laribum/sounds/215444/'], ps1: ['ps_flighby_highgain_01', 'laribum', 'cc0', FS_ + 'laribum/sounds/215449/'], psfast: ['ps_fast_flighby_01', 'laribum', 'cc0', FS_ + 'laribum/sounds/215447/'], tiger: ['Tiger F5e - Pass by fast', 'Julien_Matthey', 'cc0', FS_ + 'Julien_Matthey/sounds/162681/'],
  f4: ['Afterburner sound', 'StoneyJ', 'cc0', FS_ + 'StoneyJ/sounds/104883/'], f100: ['G08-04 F100 Jet Passes', USC_, 'cc0', IA_ + JETS_],
  f16lo: ['F16 fighter jet start up', 'ikbenraar', 'cc0', FS_ + 'ikbenraar/sounds/322178/'], f16: ['F16 takeoff 4', 'Sandermotions', 'cc0', FS_ + 'Sandermotions/sounds/276296/'], f15: ['F-15 Launch', 'qubodup', 'cc0', FS_ + 'qubodup/sounds/187708/'],
  f18: ['McDonnell Douglas F/A-18 Hornet Air Show, Kuopio, Finland', 'hhoffren', 'cc0', FS_ + 'hhoffren/sounds/395419/'], f18lo: ['Jet Fighter Views (Cockpit, Outside)', 'qubodup', 'cc0', FS_ + 'qubodup/sounds/162445/'],
  m2: ['50 Cal MG', 'qubodup', 'cc0', FS_ + 'qubodup/sounds/239138/'], m2one: ['50 cal shot', 'ajhartman42295', 'cc0', FS_ + 'ajhartman42295/sounds/668071/'], m3p: ['Air Defense Artillery Avenger Training .50cal', 'qubodup', 'cc0', FS_ + 'qubodup/sounds/160355/'],
  m242: ['Autocannon Three Shot Burst', 'qubodup', 'cc0', FS_ + 'qubodup/sounds/854186/'], at37: ['G33-02 37mm Anti-Tank Gun', USC_, 'cc0', IA_ + 'GOLD_TAPE_33_Explosions_and_War'], a10: ['A-10', 'qubodup', 'cc0', FS_ + 'qubodup/sounds/205582/'], ciws: ['Navy MK 15 Phalanx CIWS Anti-Air Fast Burst', 'qubodup', 'cc0', FS_ + 'qubodup/sounds/163119/'],
  ex1: ['Explosion', 'qubodup', 'cc0', FS_ + 'qubodup/sounds/182429/'], ex2: ['Explosion.mp3', 'florianreichelt', 'cc0', FS_ + 'florianreichelt/sounds/563010/'], ex3: ['Windy Explosion', 'qubodup', 'cc0', FS_ + 'qubodup/sounds/182797/'], exbig: ['Big Explosion', 'qubodup', 'cc0', FS_ + 'qubodup/sounds/741173/'], exmass: ['Massive Explosion', 'qubodup', 'cc0', FS_ + 'qubodup/sounds/741175/'],
  exrev: ['Heavy explosion with reverberation', USC_, 'cc0', IA_ + 'SSE_Library_EXPLOSIONS'], exone: ['Single heavy explosions 1', USC_, 'cc0', IA_ + 'SSE_Library_EXPLOSIONS'], exdeb: ['Large explosion with debris', USC_, 'cc0', IA_ + 'SSE_Library_EXPLOSIONS'],
  sheet: ['Metal Sheet Hit', 'dmitryleeo', 'cc0', FS_ + 'dmitryleeo/sounds/492177/'], cab: ['Metal Sheet Cabinet Hit, Part 1', 'breiti', 'cc0', FS_ + 'breiti/sounds/342976/'], bang: ['sheet metal sound four: Bang', 'trijohnstone', 'cc0', FS_ + 'trijohnstone/sounds/547979/'], hall: ['abandoned-ballroom-big-metal', 'willungawillunga', 'cc0', FS_ + 'willungawillunga/sounds/121998/'], gallery: ['S31-15 Shooting gallery; hitting metal targets', USC_, 'cc0', FS_ + 'craigsmith/sounds/675951/'],
  atm: ['Launching Anti-Tank Missiles', 'qubodup', 'cc0', FS_ + 'qubodup/sounds/184274/'], hell: ['AGM-114 Hellfire Rocket Missile Launch', 'qubodup', 'cc0', FS_ + 'qubodup/sounds/162368/'], flare: ['Flare gun fires', USC_, 'cc0', IA_ + 'SSE_Library_GUNS'], flare2: ['flare fire real dull crack', 'kyles', 'cc0', FS_ + 'kyles/sounds/637540/'],
  seat: ['G11-22 B-52 Ejection Seat', USC_, 'cc0', IA_ + JETS_], himars: ['M142 HIMARS Rocket Launch 5', 'qubodup', 'cc0', FS_ + 'qubodup/sounds/854473/'], chute: ['Parachute Opening 2 Options', '2create', 'cc0', FS_ + '2create/sounds/620310/'], chute2: ['G39-19 Parachute Swish Snap', USC_, 'cc0', IA_ + 'GOLD_TAPE_39_Miscellaneous'],
  flame: ['Flame thrower', USC_, 'cc0', IA_ + 'SSE_Library_FIRE'], fire: ['Fire burning with rumble; without crackle', USC_, 'cc0', IA_ + 'SSE_Library_FIRE'], dive: ['G02-23 Prop Plane Sustained Dive', USC_, 'cc0', IA_ + 'GOLD_TAPE_01_02_Aircraft-Biplanes'],
  vsco: ['VSCO 2 Community Edition', 'Versilian Studios, Sam Gossner, Simon Dalzell', 'cc0', 'https://github.com/sgossner/VSCO-2-CE'],
  s3: ['Supertonic 3', 'Supertone', 'rail', 'https://huggingface.co/Supertone/supertonic-3'], kok: ['Kokoro 82M', 'hexgrad', 'apache', 'https://huggingface.co/hexgrad/Kokoro-82M'],
  splash: ['Big Water Splash', 'qubodup', 'cc0', FS_ + 'qubodup/sounds/442773/'], fall: ['Solo Skydive Interior Plane and Freefall', 'DangerLaef', 'cc0', FS_ + 'DangerLaef/sounds/811077/']
};
const CREDIT = [
  ['엔진', '일정한 소리가 끊김 없이 이어지도록 회전수와 크기의 흔들림을 고르게 하고, 음색과 크기를 맞췄습니다.', [
    ['F-51D', ['p51', 'p51by'], '실제 기종인 P-51의 이륙과, 1940년대에 녹음한 P-51의 저공 통과입니다.', 1, 'e_p51'],
    ['Yak-9P', ['bf', 'bfrun'], 'Yak-9P의 VK-107 엔진 녹음을 구하지 못해, 같은 수랭식 V형 12기통인 Bf 109E의 DB 601 엔진으로 대신했습니다.', 0, 'e_yak9p'],
    ['Il-10', ['bf', 'bfrun'], 'AM-42 엔진 녹음을 구하지 못해, 같은 수랭식 V형 12기통인 Bf 109E의 DB 601 엔진을 낮춰 대신했습니다.', 0, 'e_yak9p', 'il10'],
    ['F-86F', ['f86', 'f86by', 'b47'], '실제 F-86의 이륙과 통과입니다. 낮은 출력은 같은 J47 엔진을 쓰는 B-47입니다.', 1, 'e_f86'],
    ['MiG-15bis', ['f80', 'f80lo', 'f80by'], 'VK-1 엔진 녹음을 구하지 못해, 같은 원심식 제트 엔진(J33)을 쓰는 F-80으로 대신했습니다.', 0, 'e_mig15'],
    ['MiG-17F', ['f80', 'f80lo', 'f80by', 'f4'], 'VK-1F 엔진 녹음을 구하지 못해, 같은 원심식 제트 엔진(J33)을 쓰는 F-80으로 대신했습니다. 애프터버너는 F-4 팬텀입니다.', 0, 'e_mig15, e_mig21', 'mig17'],
    ['MiG-19S', ['f4', 'f100'], 'RD-9B 엔진 녹음을 구하지 못해, F-4 팬텀의 J79 엔진으로 대신했습니다. 스쳐 지나가는 소리는 F-100입니다.', 0, 'e_mig21', 'mig19s'],
    ['F-5E', ['tiger', 'ps3', 'ps1', 'psfast'], '실제 기종입니다. F-5E로 나는 스위스 공군 곡예비행팀의 연습 비행과 저공 통과입니다.', 1, 'e_f5e'],
    ['F-5A, A-37B', ['tiger', 'ps3', 'ps1', 'psfast'], '같은 J85 계열 엔진을 쓰는 F-5E입니다. A-37B는 애프터버너가 없습니다.', 0, 'e_f5e', 'f5a'],
    ['MiG-21bis', ['f4', 'f100'], 'R25 엔진 녹음을 구하지 못해, 같은 시대의 애프터버너 엔진인 F-4 팬텀의 J79로 대신했습니다. 스쳐 지나가는 소리는 F-100입니다.', 0, 'e_mig21'],
    ['F-4D, F-4E', ['f4', 'f100'], '실제 F-4 팬텀의 지상 활주와 애프터버너 이륙입니다. 스쳐 지나가는 소리는 F-100입니다.', 1, 'e_mig21', 'f4e'],
    ['Su-7BMK, A-5', ['f4', 'f100'], 'AL-7F와 WP-6 엔진 녹음을 구하지 못해, F-4 팬텀의 J79 엔진으로 대신했습니다. 스쳐 지나가는 소리는 F-100입니다.', 0, 'e_mig21', 'su7'],
    ['MiG-23ML', ['f4', 'f100'], 'R-35 엔진 녹음을 구하지 못해, F-4 팬텀의 J79 엔진으로 대신했습니다. 스쳐 지나가는 소리는 F-100입니다.', 0, 'e_mig21', 'mig23'],
    ['Su-25K', ['f4', 'f100'], 'R-95Sh 엔진 녹음을 구하지 못해, F-4 팬텀의 J79 엔진에서 애프터버너를 켜지 않은 소리로 대신했습니다. 스쳐 지나가는 소리는 F-100입니다.', 0, 'e_mig21', 'su25'],
    ['KF-16C', ['f16', 'f16lo', 'f15'], '실제 F-16입니다. 네덜란드와 벨기에 공군기의 이륙과 시동이고, 애프터버너는 같은 F100 계열 엔진을 쓰는 F-15입니다.', 1, 'e_f16c'],
    ['MiG-29', ['f18', 'f18lo'], 'RD-33 엔진 녹음을 구하지 못해, 비슷한 크기의 쌍발기인 F/A-18로 대신했습니다.', 0, 'e_mig29'],
    ['F-35A', ['f15', 'f16', 'f16lo'], 'F135 엔진 녹음을 구하지 못해, 같은 회사의 F100 엔진을 쓰는 F-16과 F-15로 대신했습니다.', 0, 'e_f16c', 'f35a'],
    ['F-15K', ['f15', 'f16', 'f16lo'], '애프터버너는 F-15의 실제 이륙이고 나머지는 F-16입니다. 둘 다 F-15K의 F110이 아닌 F100 계열 엔진을 씁니다.', 0, 'e_f16c', 'f15k'],
    ['FA-50', ['f18', 'f18lo'], '같은 F404 계열 엔진을 쓰는 F/A-18로 대신했습니다.', 0, 'e_mig29', 'fa50'],
    ['KF-21', ['f18', 'f18lo'], '낮은 출력은 같은 F414 계열 엔진을 쓰는 F/A-18F, 나머지는 F404 엔진을 쓰는 F/A-18로 대신했습니다.', 0, 'e_mig29', 'kf21'],
    ['C-54, B-29, Tu-2, An-2', ['p51'], 'P-51의 엔진 소리를 낮추고, 회전수가 조금씩 다른 네 벌을 겹쳐 대신했습니다.', 0, 'e_drone'], ['RB-47H', ['b47'], '실제 B-47의 착륙 소리입니다. RB-47H는 B-47을 고쳐 만든 전자정찰기입니다.', 1, 'e_f86'], ['B-52, Tu-16, RC-135S, Il-28, MiG-19', ['b47', 'f4'], 'MiG-19는 F-4 팬텀으로, 나머지는 제트 폭격기 B-47로 대신했습니다.', 0, 'e_f86, e_mig21']]],
  ['기총과 기관포', '한 발씩 잘라 실제 발사 속도와 문수에 맞춰 겹쳤고, 낮은 울림을 더했습니다.', [
    ['12.7mm M2', ['m2', 'm2one', 'm3p'], '실제 12.7mm 기관총 사격입니다.', 1, 'g_m2'], ['12.7mm M3', ['m3p', 'm2'], 'M3를 고쳐 만든 M3P와 M2의 실제 사격입니다.', 1, 'g_m3'],
    ['20mm B-20', ['m242', 'm2'], '25mm M242 기관포와 12.7mm 기관총으로 대신했습니다.', 0, 'g_b20a, g_b20b'], ['23mm NR-23, NS-23', ['m242', 'm2'], '25mm M242 기관포와 12.7mm 기관총으로 대신했습니다.', 0, 'g_nr23'], ['37mm N-37', ['at37', 'm242'], '구경이 같은 37mm 대전차포와 25mm M242 기관포로 대신했습니다.', 0, 'g_n37'],
    ['20mm M39', ['m242', 'm2'], '25mm M242 기관포와 12.7mm 기관총으로 대신했습니다.', 0, 'g_m39'], ['23mm GSh-23', ['a10', 'm242', 'm2'], 'A-10의 30mm 기관포를 느리게 하고 25mm M242 기관포를 겹쳐 대신했습니다.', 0, 'g_gsh23'],
    ['20mm M61', ['ciws', 'm2'], '같은 M61을 쓰는 함정용 팰렁스의 사격을 전투기의 발사 속도에 맞춰 빠르게 했습니다.', 1, 'g_m61'], ['30mm GSh-30-1', ['m242', 'at37', 'm2'], '25mm M242 기관포와 37mm 대전차포로 대신했습니다.', 0, 'g_gsh30'],
    ['30mm NR-30', ['m242', 'at37', 'm2'], '25mm M242 기관포와 37mm 대전차포로 대신했습니다.', 0, 'g_nr30_14, g_nr30_28'], ['30mm GSh-30-2', ['a10', 'm242', 'at37', 'm2'], 'A-10의 30mm 기관포를 느리게 하고, 25mm M242 기관포와 37mm 대전차포를 겹쳐 대신했습니다.', 0, 'g_gsh30_50'], ['20mm 3총열 기관포', ['m242', 'm2'], '25mm M242 기관포와 12.7mm 기관총으로 대신했습니다.', 0, 'g_m61_50'],
    ['25mm GAU-22/A', ['m242', 'm2'], '구경이 같은 25mm M242 기관포와 12.7mm 기관총으로 대신했습니다.', 0, 'g_m61_50', 'gau22'], ['7.62mm 미니건', ['m3p', 'm2'], '12.7mm 기관총 M3P와 M2로 대신했습니다.', 0, 'g_m3', 'mini']]],
  ['폭발과 그 밖의 소리', '여러 녹음을 겹쳐 새로 만들었습니다.', [
    ['가까운 폭발', ['ex1', 'ex2', 'ex3', 'exbig', 'sheet', 'hall', 'bang'], '', 2, 'fx: boom1-3'], ['먼 폭발', ['exmass', 'exbig', 'exrev', 'exone'], '', 2, 'fx: far1-2'], ['추락', ['exdeb', 'ex1', 'hall'], '', 2, 'fx: crash'], ['내 기체가 맞는 소리', ['sheet', 'cab', 'bang', 'm2one'], '', 2, 'fx: hit1-4'], ['적기를 맞힌 소리', ['gallery'], '', 2, 'fx: tink1-3'], ['기체가 찢기는 소리', ['hall', 'sheet', 'cab', 'bang'], '', 2, 'fx2: rip'],
    ['미사일 발사', ['atm', 'hell'], '대전차 미사일과 헬파이어 미사일의 실제 발사입니다.', 2, 'fx2: fox'], ['플레어', ['flare', 'flare2'], '신호용 권총의 발사 소리입니다.', 2, 'fx2: flare'], ['탈출', ['seat', 'himars', 'm2one'], 'B-52의 실제 사출 좌석에 로켓 소리를 더했습니다.', 2, 'fx2: eject'], ['낙하산', ['chute', 'chute2'], '', 2, 'fx2: chute'], ['물기둥', ['splash', 'exbig'], '', 2, 'fx2: splash'], ['바람', ['fall'], '스카이다이빙으로 떨어지는 동안의 녹음입니다.', 2, 'fx: wind'], ['불타며 떨어지는 기체', ['flame', 'fire'], '', 2, 'fx2: roar'], ['급강하하는 프로펠러기', ['dive'], '', 2, 'fx2: dive']]],
  ['무전 음성', '사람이 녹음한 목소리가 아니라, 음성 합성 프로그램으로 만든 목소리입니다. 무전기로 듣는 것처럼 음역을 좁히고 잡음을 넣었습니다.', [
    ['관제, 요기, 나, 조종석 경고음', ['kok'], '실제 교신처럼 영어로 말합니다. 화면 자막은 한국어입니다.', 2, 'v_ctl, v_w2, v_w3, v_w4, v_me'], ['적 에이스', ['s3'], '한국어와 러시아어 대사입니다.', 2, 'v_ace']]],
  ['음악', '이 게임을 위해 새로 만든 곡입니다. 실제 악기를 한 음씩 녹음한 소리로 연주했고, 전황에 따라 겹치는 층이 달라집니다.', [
    ['현악기, 금관악기, 타악기', ['vsco'], '', 2, 'm_calm, m_fight, m_danger, m_ace, m_menu, m_end, m_st']]],
  ['글꼴', '화면에 나오는 글자만 추려 담았습니다.', [
    ['제목', ['saira'], '제목 속 숫자와 영문은 한글 높이에 맞춰 키웠습니다.', 2, ''],
    ['계기 숫자', ['b612'], '에어버스가 조종석 화면에 쓰려고 만든 글꼴입니다.', 2, ''],
    ['한글', ['wanted'], '쓰는 글자와 굵기만 남겼습니다.', 2, '']]]
];

/* ---------- 一覧 ---------- */
const gunners = (f, kind) => Object.values(AIRCRAFT).filter(a => !a.ward && a.guns.some(q => kind ? q.kind === kind : !GUNKIN[q.kind] && f.split(', ').includes(gunFile(q)))).map(a => a.name);      // その砲を積んでいる機種
function openSources() {
  const link = (t, u) => `<a href="${u}" target="_blank" rel="noopener">${t}</a>`, src = k => { const [t, who, lic, u] = SRCS[k], [n, l] = LICENCE[lic]; return `<li>${link(t, u)}<span>${who}, ${link(n, l)}</span></li>`; };
  if (!$('srList').firstChild) $('srList').innerHTML = CREDIT.map(([h, how, L], i) => `<h3>${h}</h3><p>${how}</p><dl>${L.map(([name, S, note, real, f, id]) => { const by = i === 1 ? gunners(f, id) : null; return !by && id && !AIRCRAFT[id] || by && !by.length ? '' : `<div><dt>${(name + (by ? ` (${by.join(', ')})` : '')).replace(/-(?=\d)/g, '-\u2060')}${real === 1 ? `<i>${i ? '실제 화기' : '실제 기종'}</i>` : real === 0 ? '<i class="sub">다른 소리로 대신함</i>' : ''}</dt><dd>${note ? `<p>${note.replace(/-(?=\d)/g, '-\u2060')}</p>` : ''}<ul>${S.map(src).join('')}</ul></dd></div>`; }).join('')}</dl>`).join('');
  $('sources').hidden = false; $('sources').scrollTop = 0; $('srBack').focus({ preventScroll: true });
}
const shutSources = () => { $('sources').hidden = true; if (!touch) $('cvSound').focus({ preventScroll: true }); }; $('cvSound').onclick = openSources; $('srBack').onclick = shutSources; addEventListener('keydown', e => { if (e.code === 'Escape' && !$('sources').hidden) { shutSources(); e.stopImmediatePropagation(); } }, true);
