'use strict';
/* ==================================================================
   音の出どころ。画面の一覧と tools/snd/SOURCES.md(tools/snd/sources.js が書き出す)の元になる
   SRCS: 原本 = [題, 作者, 許諾, 頁, 何の音か]。gold/red/sse は archive.org にある USC の音響集(作者は同じ)
   CREDIT: 見出しごとに [ゲームの中の名前, 使った原本, 説明, 実物なら 1, 書き出したファイル, 機種の id]。id があれば、その機種がある時だけ載せる。砲は積んでいる機種の名前を後ろに足す
   ================================================================== */
const FS_ = 'https://freesound.org/people/', IA_ = 'https://archive.org/details/', USC_ = $t('credits_1'), JETS_ = 'GOLD_TAPE_08_09_10_11_Aircraft-Jets';
const LICENCE = { cc0: ['CC0', 'https://creativecommons.org/publicdomain/zero/1.0/deed.' + LANG], by3: ['CC BY 3.0', 'https://creativecommons.org/licenses/by/3.0/deed.' + LANG], rail: ['OpenRAIL-M', 'https://huggingface.co/Supertone/supertonic-3/blob/main/LICENSE'], ofl: ['OFL 1.1', 'https://openfontlicense.org'], apache: ['Apache 2.0', 'https://www.apache.org/licenses/LICENSE-2.0'] };
const SRCS = {
  saira: ['Saira Condensed', 'Omnibus-Type', 'ofl', 'https://github.com/Omnibus-Type/Saira'], wanted: ['Wanted Sans', $t('credits_2'), 'ofl', 'https://github.com/wanteddev/wanted-sans'], b612: ['B612', 'The B612 Project Authors', 'ofl', 'https://github.com/polarsys/b612'],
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
  dokdo: ['East Sea Dokdo', 'YoonDesign', 'ofl', 'https://fonts.google.com/specimen/East+Sea+Dokdo'], myung: ['Song Myung', 'The Song Myung Project Authors', 'ofl', 'https://fonts.google.com/specimen/Song+Myung'], gowun: ['Gowun Batang', 'The Gowun Batang Project Authors', 'ofl', 'https://github.com/yangheeryu/Gowun-Batang'],
  klee: ['Klee One', 'The Klee Project Authors', 'ofl', 'https://github.com/fontworks-fonts/Klee'], shippori: ['Shippori Mincho', 'The Shippori Mincho Project Authors', 'ofl', 'https://github.com/fontdasu/ShipporiMincho'], zenkaku: ['Zen Kaku Gothic New', 'The Zen Project Authors', 'ofl', 'https://github.com/googlefonts/zen-kakugothic'],
  gaegu: ['Gaegu', 'The Gaegu Project Authors', 'ofl', 'https://fonts.google.com/specimen/Gaegu'], nanum: ['Nanum Pen Script, Nanum Brush Script', 'NHN Corporation, Sandoll Communications', 'ofl', 'https://fonts.google.com/specimen/Nanum+Pen+Script'], gamja: ['Gamja Flower', 'YoonDesign', 'ofl', 'https://fonts.google.com/specimen/Gamja+Flower'],
  kure: ['Zen Kurenaido', 'The Zen Kurenaido Project Authors', 'ofl', 'https://github.com/googlefonts/zen-kurenaido'], yomogi: ['Yomogi', 'The Yomogi Project Authors', 'ofl', 'https://github.com/satsuyako/YomogiFont'],
  vsco: ['VSCO 2 Community Edition', 'Versilian Studios, Sam Gossner, Simon Dalzell', 'cc0', 'https://github.com/sgossner/VSCO-2-CE'],
  s3: ['Supertonic 3', 'Supertone', 'rail', 'https://huggingface.co/Supertone/supertonic-3'], kok: ['Kokoro 82M', 'hexgrad', 'apache', 'https://huggingface.co/hexgrad/Kokoro-82M'],
  splash: ['Big Water Splash', 'qubodup', 'cc0', FS_ + 'qubodup/sounds/442773/'], fall: ['Solo Skydive Interior Plane and Freefall', 'DangerLaef', 'cc0', FS_ + 'DangerLaef/sounds/811077/']
};
const CREDIT = [
  [$t('credits_3'), $t('credits_4'), [
    ['F-51D', ['p51', 'p51by'], $t('credits_5'), 1, 'e_p51'],
    ['Yak-9P', ['bf', 'bfrun'], $t('credits_6'), 0, 'e_yak9p'],
    ['Il-10', ['bf', 'bfrun'], $t('credits_7'), 0, 'e_yak9p', 'il10'],
    ['F-86F', ['f86', 'f86by', 'b47'], $t('credits_8'), 1, 'e_f86'],
    ['MiG-15bis', ['f80', 'f80lo', 'f80by'], $t('credits_9'), 0, 'e_mig15'],
    ['MiG-17F', ['f80', 'f80lo', 'f80by', 'f4'], $t('credits_10'), 0, 'e_mig15, e_mig21', 'mig17'],
    ['MiG-19S', ['f4', 'f100'], $t('credits_11'), 0, 'e_mig21', 'mig19s'],
    ['F-5E', ['tiger', 'ps3', 'ps1', 'psfast'], $t('credits_12'), 1, 'e_f5e'],
    ['F-5A, A-37B', ['tiger', 'ps3', 'ps1', 'psfast'], $t('credits_13'), 0, 'e_f5e', 'f5a'],
    ['MiG-21bis', ['f4', 'f100'], $t('credits_14'), 0, 'e_mig21'],
    ['F-4D, F-4E', ['f4', 'f100'], $t('credits_15'), 1, 'e_mig21', 'f4e'],
    ['Su-7BMK, A-5', ['f4', 'f100'], $t('credits_16'), 0, 'e_mig21', 'su7'],
    ['MiG-23ML', ['f4', 'f100'], $t('credits_17'), 0, 'e_mig21', 'mig23'],
    ['Su-25K', ['f4', 'f100'], $t('credits_18'), 0, 'e_mig21', 'su25'],
    ['KF-16C', ['f16', 'f16lo', 'f15'], $t('credits_19'), 1, 'e_f16c'],
    ['MiG-29', ['f18', 'f18lo'], $t('credits_20'), 0, 'e_mig29'],
    ['F-35A', ['f15', 'f16', 'f16lo'], $t('credits_21'), 0, 'e_f16c', 'f35a'],
    ['F-15K', ['f15', 'f16', 'f16lo'], $t('credits_22'), 0, 'e_f16c', 'f15k'],
    ['FA-50', ['f18', 'f18lo'], $t('credits_23'), 0, 'e_mig29', 'fa50'],
    ['KF-21', ['f18', 'f18lo'], $t('credits_24'), 0, 'e_mig29', 'kf21'],
    ['C-54, B-29, Tu-2, An-2', ['p51'], $t('credits_25'), 0, 'e_drone'], ['RB-47H', ['b47'], $t('credits_26'), 1, 'e_f86'], ['B-52, Tu-16, RC-135S, Il-28, MiG-19', ['b47', 'f4'], $t('credits_27'), 0, 'e_f86, e_mig21']]],
  [$t('credits_28'), $t('credits_29'), [
    ['12.7mm M2', ['m2', 'm2one', 'm3p'], $t('credits_30'), 1, 'g_m2'], ['12.7mm M3', ['m3p', 'm2'], $t('credits_31'), 1, 'g_m3'],
    ['20mm B-20', ['m242', 'm2'], $t('credits_32'), 0, 'g_b20a, g_b20b'], ['23mm NR-23, NS-23', ['m242', 'm2'], $t('credits_32'), 0, 'g_nr23'], ['37mm N-37', ['at37', 'm242'], $t('credits_33'), 0, 'g_n37'],
    ['20mm M39', ['m242', 'm2'], $t('credits_32'), 0, 'g_m39'], ['23mm GSh-23', ['a10', 'm242', 'm2'], $t('credits_34'), 0, 'g_gsh23'],
    ['20mm M61', ['ciws', 'm2'], $t('credits_35'), 1, 'g_m61'], ['30mm GSh-30-1', ['m242', 'at37', 'm2'], $t('credits_36'), 0, 'g_gsh30'],
    ['30mm NR-30', ['m242', 'at37', 'm2'], $t('credits_36'), 0, 'g_nr30_14, g_nr30_28'], ['30mm GSh-30-2', ['a10', 'm242', 'at37', 'm2'], $t('credits_37'), 0, 'g_gsh30_50'], [$t('credits_38'), ['m242', 'm2'], $t('credits_32'), 0, 'g_m61_50'],
    ['25mm GAU-22/A', ['m242', 'm2'], $t('credits_39'), 0, 'g_m61_50', 'gau22'], [$t('credits_40'), ['m3p', 'm2'], $t('credits_41'), 0, 'g_m3', 'mini']]],
  [$t('credits_42'), $t('credits_43'), [
    [$t('credits_44'), ['ex1', 'ex2', 'ex3', 'exbig', 'sheet', 'hall', 'bang'], '', 2, 'fx: boom1-3'], [$t('credits_45'), ['exmass', 'exbig', 'exrev', 'exone'], '', 2, 'fx: far1-2'], [$t('credits_46'), ['exdeb', 'ex1', 'hall'], '', 2, 'fx: crash'], [$t('credits_47'), ['sheet', 'cab', 'bang', 'm2one'], '', 2, 'fx: hit1-4'], [$t('credits_48'), ['gallery'], '', 2, 'fx: tink1-3'], [$t('credits_49'), ['hall', 'sheet', 'cab', 'bang'], '', 2, 'fx2: rip'],
    [$t('credits_50'), ['atm', 'hell'], $t('credits_51'), 2, 'fx2: fox'], [$t('credits_52'), ['flare', 'flare2'], $t('credits_53'), 2, 'fx2: flare'], [$t('credits_54'), ['seat', 'himars', 'm2one'], $t('credits_55'), 2, 'fx2: eject'], [$t('credits_56'), ['chute', 'chute2'], '', 2, 'fx2: chute'], [$t('credits_57'), ['splash', 'exbig'], '', 2, 'fx2: splash'], [$t('credits_58'), ['fall'], $t('credits_59'), 2, 'fx: wind'], [$t('credits_60'), ['flame', 'fire'], '', 2, 'fx2: roar'], [$t('credits_61'), ['dive'], '', 2, 'fx2: dive']]],
  [$t('credits_62'), $t('credits_63'), [
    [$t('credits_64'), ['kok'], $t('credits_65'), 2, 'v_ctl, v_w2, v_w3, v_w4, v_me'], [$t('credits_66'), ['s3'], $t('credits_67'), 2, 'v_ace']]],
  [$t('credits_68'), $t('credits_69'), [
    [$t('credits_70'), ['vsco'], '', 2, 'm_calm, m_fight, m_danger, m_ace, m_menu, m_end, m_st']]],
  [$t('credits_71'), $t('credits_72'), [
    ...(TALE ? [] : [[$t('credits_73'), ['saira'], $t('credits_74'), 2, '']]),
    [$t('credits_75'), ['b612'], $t('credits_76'), 2, ''],
    [$t('credits_77'), [LANG === 'ja' ? 'zenkaku' : 'wanted'], $t('credits_78'), 2, ''],
    ...(!TALE ? [] : [[$t('credits_85a'), [LANG === 'ja' ? 'klee' : 'dokdo'], '', 2, ''], [$t('credits_88a'), LANG === 'ja' ? ['kure', 'yomogi'] : ['gaegu', 'nanum', 'gamja'], '', 2, ''], [$t('credits_86a'), [LANG === 'ja' ? 'shippori' : 'myung'], '', 2, ''], [$t('credits_87a'), [LANG === 'ja' ? 'zenkaku' : 'gowun'], '', 2, '']])]]
];

/* ---------- 一覧 ---------- */
const gunners = (f, kind) => Object.values(AIRCRAFT).filter(a => !a.ward && a.guns.some(q => kind ? q.kind === kind : !GUNKIN[q.kind] && f.split(', ').includes(gunFile(q)))).map(a => a.name);      // その砲を積んでいる機種
function openSources() {
  const link = (t, u) => `<a href="${u}" target="_blank" rel="noopener">${t}</a>`, src = k => { const [t, who, lic, u] = SRCS[k], [n, l] = LICENCE[lic]; return `<li>${link(t, u)}<span>${who}, ${link(n, l)}</span></li>`; };
  /* 비행 일지 では、頭に、文、コード、絵、曲、音、声をどう作ったかを書く。昔の無線の声(credits_62)は使っていないので載せない。終わりに、地形の資料と、作り話だという一行を置く */
  const made = TALE ? `<h3>${$t('cr_h')}</h3><dl class="mk">${[1, 2, 3, 4, 5, 6].map(i => `<div><dt>${$t('cr_n' + i)}</dt><dd><p>${$t('cr_' + i)}</p></dd></div>`).join('')}</dl>` : '';
  if (TALE) { $('srBack').querySelector('span').textContent = $t('leaf_src'); $('sources').setAttribute('aria-label', $t('leaf_src')); }
  if (!$('srList').firstChild) $('srList').innerHTML = made + CREDIT.filter(q => !TALE || q[0] !== $t('credits_62')).map(([h, how, L], i) => `<h3>${h}</h3><p>${how}</p><dl>${L.map(([name, S, note, real, f, id]) => { const by = i === 1 ? gunners(f, id) : null; return !by && id && !AIRCRAFT[id] || by && !by.length ? '' : `<div><dt>${(name + (by ? ` (${by.join(', ')})` : '')).replace(/-(?=\d)/g, '-\u2060')}${real === 1 ? `<i>${i ? $t('credits_79') : $t('credits_80')}</i>` : real === 0 ? `<i class="sub">${$t('credits_81')}</i>` : ''}</dt><dd>${note ? `<p>${note.replace(/-(?=\d)/g, '-\u2060')}</p>` : ''}<ul>${S.map(src).join('')}</ul></dd></div>`; }).join('')}</dl>`).join('') + (TALE ? `<p class="fic">${$t('leaf_land')}</p><p>${$t('leaf_fic')}</p>` : '');
  $('sources').hidden = false; $('sources').lastElementChild.scrollTop = 0; if (!touch) $('srBack').focus({ preventScroll: true });
}
const shutSources = () => { $('sources').hidden = true; if (!touch) $('stSources')?.focus({ preventScroll: true }); }; $('srBack').onclick = shutSources; addEventListener('keydown', e => { if (e.code === 'Escape' && !$('sources').hidden) { shutSources(); e.stopImmediatePropagation(); } }, true);
