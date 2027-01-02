// 全部のスクリプトは1つの場所(グローバル)を分け合うので、一番外の名前がぶつかっていないか、どこにも無い名前を使っていないかを調べる
//   node names.js <サイトの場所>
const M = (process.env.CS_LIB || '/home/claude/type/node_modules') + '/', acorn = require(M + 'acorn'), scope = require(M + 'eslint-scope'), fs = require('fs'), path = require('path');
const dir = process.argv[2] || require('path').join(__dirname, '../..'), html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
const listOf = k => new RegExp(`const ${k} = \\[([^\\]]*)\\]`).exec(html)[1].match(/'([\w-]+)'/g).map(s => s.slice(1, -1));
const inline = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m, i) => [`index#${i}`, m[1]]);
const read = L => [...inline, ...['portal', 'names', 'lang/ko', 'words', ...L].map(f => [f + '.js', fs.readFileSync(path.join(dir, f + '.js'), 'utf8')])], CODE = listOf('CODE'), FULL_ONLY = new Set(listOf('FULL_ONLY'));
let bad = 0;
/* 連続出撃だけの版(LITE)では、任務やふたり用のファイルを読まない。そこにある名前を呼ぶ所は、LITE では通らない道の中だけのはず。下はそれを確かめた名前 */
const ASLEEP = new Set('FRONT P2P MAPS FINALE PARADE MINT MEDPAGE skyOf SOLO SLIP LATE KNEE indexedDB runIn upright easeIn DUEL bearOn brow stay strikeBox scathe rig haul flak puffUp wingLoose loose plunge DUO STAND wingStrike beginShadow beginStrike shadowTick shadowEnd strikeEnd DEMO_TAB MEET PICK SURFKIT showCase DUTIES besideCam launchDuty FREE endCase explain dutyEnd plainEnd openOps drillWait drillEnd ordOf shadowEvent RV reviewScene drillScene DM demoScene labelReview labelCase labelDemo drawOpening drawSlot drawDuty drillSay shadowSay drillLines reviewKey drillKey demoKey quitCase redoDemo sunkWord shadowTally dutyYear dutyScene openDrill openReview launchCase watchDrill RADAR SCOPE SIGNUI afar hallBy SCHOOL'.split(' '));
/* 1950年代の編(FIFTY)だけのファイルにある名前。みんなで使うファイルでは、FIFTY の時だけ通る道で呼ぶ */
const ONLY50 = ['PEAKS', 'CODA', 'APRON', 'YANG', 'WAR', 'DESK'];
function check(files, name, sleep) {
const at = {}, un = {};
const PIT = new Set(['cockpit.js', 'pits.js', 'pits2.js', 'pitglow.js', 'game.js']);
for (const [f, src] of files) {
  let ast; try { ast = acorn.parse(src, { ecmaVersion: 2023, sourceType: 'script', ranges: true, locations: true }); } catch (e) { console.log('文法', f, e.message); bad++; continue; }
  const sm = scope.analyze(ast, { ecmaVersion: 2023, sourceType: 'script' }), G = sm.globalScope;
  for (const v of G.variables) if (v.defs.length) (at[v.name] = at[v.name] || new Set()).add(f);
  for (const r of G.through) if (!G.set.has(r.identifier.name)) (un[r.identifier.name] = un[r.identifier.name] || new Set()).add(f + ':' + r.identifier.loc.start.line);
}
const clash = Object.entries(at).filter(([n, s]) => s.size > 1); if (clash.length) { bad++; console.log('ぶつかる名前', clash.map(([n, s]) => `${n}: ${[...s].join(',')}`).join(' | ')); }
const OK = new Set('PokiSDK CanvasRenderingContext2D window document navigator location history screen localStorage sessionStorage console performance requestAnimationFrame cancelAnimationFrame setTimeout clearTimeout setInterval clearInterval addEventListener removeEventListener dispatchEvent matchMedia getComputedStyle devicePixelRatio innerWidth innerHeight visualViewport fetch URL URLSearchParams Blob Response Request File FileReader Image Audio AudioContext webkitAudioContext OfflineAudioContext MediaRecorder MediaStream VideoEncoder VideoFrame AudioEncoder AudioData CompressionStream DecompressionStream TextEncoder TextDecoder ImageData createImageBitmap OffscreenCanvas FontFace Path2D CSS crypto btoa atob THREE Math JSON Object Array String Number Boolean Date RegExp Map Set WeakMap WeakSet Symbol Promise Proxy Reflect Error TypeError RangeError Float32Array Float64Array Uint8Array Uint8ClampedArray Uint16Array Uint32Array Int8Array Int16Array Int32Array ArrayBuffer DataView parseInt parseFloat isNaN isFinite encodeURIComponent decodeURIComponent encodeURI Infinity NaN undefined arguments globalThis Intl queueMicrotask structuredClone alert confirm getSelection KeyboardEvent PointerEvent Event CustomEvent HTMLElement Node Peer RTCPeerConnection WebSocket BroadcastChannel VER parent top self postMessage DOMException AbortController AnimationEvent eval ResizeObserver MutationObserver IntersectionObserver BigInt Function Notification caches DOMRect module HTMLCanvasElement ClipboardItem prompt'.split(' '));
const miss = Object.entries(un).filter(([n]) => !at[n] && !OK.has(n) && !sleep?.has(n)); if (miss.length) { bad++; console.log('どこにも無い名前', miss.map(([n, s]) => `${n}: ${[...s].slice(0, 4).join(',')}`).join(' | ')); }
console.log(`${name}: files ${files.length}  names ${Object.keys(at).length}  ${bad ? '要確認' : 'ok'}`);
}
const TALE_ONLY = listOf('TALE_ONLY');
check(read(CODE), '全部入り', new Set(['readPack', 'LEAF', 'LOGBOOK', 'SCENE', 'CHAP', 'CUTS', 'REC', 'PAST', 'DIARY', 'RAW', 'LEAVES', 'LATE', 'SLIP', 'REPLAY', 'STORE', 'KNEE', ...ONLY50]));      // readPack は、まとめた版(tools/portal.py)だけで呼ぶ
 const TALE_ALL = ['lite', ...TALE_ONLY, ...listOf('TALE_LATE'), ...CODE.filter(f => !FULL_ONLY.has(f) || listOf('TALE_TOO').includes(f))], NOT = listOf('LITE_NOT');
 check(read([...TALE_ALL, ...listOf('TALE_SITE')]), '비행 일지', new Set([...ASLEEP, ...ONLY50])); check(read([...TALE_ALL.filter(f => !NOT.includes(f)), 'thanks']), '포털판', new Set([...ASLEEP, 'POCKET', 'QR', ...ONLY50]));
 check(read(['lite', ...CODE.filter(f => !FULL_ONLY.has(f) || listOf('TALE_TOO').includes(f)), ...listOf('FIFTY_ONLY'), ...listOf('TALE_SITE')]), '1950년대 편', new Set([...ASLEEP, 'LEAF', 'LOGBOOK'])); check(read(['lite', ...CODE.filter(f => !FULL_ONLY.has(f) || listOf('TALE_TOO').includes(f)), ...listOf('FIFTY_ONLY'), ...listOf('SECOND_ONLY'), ...listOf('TALE_SITE')]), '2편', new Set([...ASLEEP, 'LEAF', 'LOGBOOK'])); process.exit(bad ? 1 : 0);
