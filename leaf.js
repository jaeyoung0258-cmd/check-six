'use strict';
/* ==================================================================
   紙と鉛筆。비행 일지(TALE)の、紙の上で起こる事のすべて。3D にもゲームにも依存せず、いちばん先に読む
   LEAF.sheet(中身, 種類)  紙を1枚出す。LEAF.away() で空へ戻る。LEAF.turn(中身) は、いまの頁をめくって次を出す
   LEAF.write(所, 文)      1字ずつ手で書かれていく字と、鉛筆の音
   LEAF.rub(所, 文, …)     消しゴム。書いた行を指でこすって消す。こすった跡は紙に残る
   LEAF.say(鍵)            이름표 없는 목소리。明朝体の1行。音の方は scene.js が持つ
   LEAF.later(ミリ秒, 事)  時間割。自分の時計(step)で進むので、画面が隠れている間は止まり、試験では早回しできる
   大きさは --u(紙の高さや幅の1%ほど)で決める。電話を縦に持って画面を倒している時(PAGE.laid)も同じ
   ================================================================== */
const LEAF = (() => {
const byId = id => document.getElementById(id), el = (t, c = '', h = '') => { const e = document.createElement(t); if (c) e.className = c; if (h) e.innerHTML = h; return e; }, esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const quiet = matchMedia('(prefers-reduced-motion: reduce)'), lim = (v, a, b) => v < a ? a : v > b ? b : v, soft = t => { t = lim(t, 0, 1); return t * t * (3 - 2 * t); };

/* ---------- 見た目 ---------- */
const CSS = `
.pen{font-family:Pencil,Pencil2,cursive;color:#2b2e35;font-weight:400}.ink{font-family:Pen,cursive;color:#22356f;font-weight:400;letter-spacing:-.05em}.memo{font-family:"Six Text",sans-serif;color:#20242c;font-weight:500}.mine{font-family:Mine,cursive;color:#2b2e35;font-weight:400}.crew{font-family:Crew,cursive;color:#2b2e35;font-weight:400}.redp{font-family:Note,cursive;color:#b3261e;font-weight:400}
.pen,.ink,.mine,.crew,.ln p{-webkit-mask-image:var(--grain);mask-image:var(--grain)}
#leaf,#sky{position:fixed;inset:0;overflow:hidden;contain:strict}
#leaf{z-index:9;background:#23271f;opacity:0;visibility:hidden;transition:opacity .5s,visibility .5s;perspective:1900px;user-select:none;-webkit-user-select:none}
#leaf.on{opacity:1;visibility:visible}#leaf.now{transition:none}
#sky{z-index:8;background:#7fa9d3;opacity:0;visibility:hidden;transition:opacity .9s linear,visibility .9s}#sky.on{opacity:1;visibility:visible;transition:none}
#sky img{position:absolute;left:50%;top:50%;height:108%;width:auto;max-width:none;translate:-50% -50%;animation:drift 26s linear both}
#sky i{position:absolute;inset:-30%;background:radial-gradient(38% 30% at 22% 40%,#fffffff2,#fff0 70%),radial-gradient(46% 34% at 74% 30%,#ffffffe6,#fff0 72%),radial-gradient(52% 30% at 54% 78%,#ffffffd9,#fff0 70%);opacity:0;will-change:transform,opacity;animation:wisp 7.5s linear infinite}#sky i+i{animation-delay:-3.6s;scale:-1 1}
@keyframes drift{from{transform:scale(1.10)}to{transform:scale(1)}}@keyframes wisp{0%{transform:translate(16%,3%) scale(.7);opacity:0}28%{opacity:.62}72%{opacity:.4}100%{transform:translate(-26%,-5%) scale(1.9);opacity:0}}
#dawn{position:fixed;inset:0;z-index:10;width:100%;height:100%;pointer-events:none}
#date{position:fixed;inset:0;z-index:11;display:flex;align-items:center;justify-content:center;pointer-events:none;font-size:calc(var(--u)*11);line-height:1.2;transition:color .9s,opacity .8s}#date.sky{color:#fff;-webkit-mask-image:none;mask-image:none;text-shadow:0 1px 10px #0b2a5599}#date.off{opacity:0}
.w span{display:inline-block;white-space:pre;clip-path:inset(-40% 110% -40% -10%)}.w span.on{clip-path:inset(-40% -30% -40% -12%);transition:clip-path .13s linear}
/* 頁 */
.pg{position:absolute;inset:2.6% 5% 3.4% -1%;background:#d3d8c4 url(${at('paper.webp')}) center/cover;color:#2c3029;border-radius:0 3px 3px 0;box-shadow:2px 1px 0 #b9bca9,4px 2px 0 #a4a894,5px 3px 0 #c0c3b0,0 14px 34px #000a;transform:rotate(-.4deg);padding:calc(var(--u)*5.2) calc(var(--u)*8.6) calc(var(--u)*3.6) calc(var(--u)*13);font:400 calc(var(--u)*3.6)/1.5 Form,serif;display:flex;flex-direction:column}
.pg::before{content:"";position:absolute;inset:0 auto 0 0;width:9%;background:linear-gradient(90deg,#0006,#0001 60%,#0000);pointer-events:none}
.tall .pg{inset:2% 4% 2.6% -2%;padding:calc(var(--u)*5) calc(var(--u)*6) calc(var(--u)*4) calc(var(--u)*11)}
.fh{display:flex;justify-content:space-between;align-items:flex-end;gap:calc(var(--u)*3);border-bottom:2px solid #4b5148;padding-bottom:calc(var(--u)*1.6)}
.fh b{display:block;font-weight:400;-webkit-text-stroke:.035em currentColor;font-size:calc(var(--u)*4.9);letter-spacing:.2em;line-height:1.25}
.fh>div>.pen,.fh>div>.ink,.fh>div>.memo{display:block;font-size:calc(var(--u)*5.8);line-height:1.2;white-space:nowrap;min-height:1.2em}
.tl{position:relative;display:grid;grid-template-columns:33.5fr 36.1fr 30.4fr;text-align:center;flex:none;transform:rotate(-1deg);margin-bottom:calc(var(--u)*-.4)}
.tl svg{position:absolute;inset:0;width:100%;height:100%;fill:none;stroke:#3a3d44;stroke-width:1.5;opacity:.8}.tl path{vector-effect:non-scaling-stroke}
.tl b{font-weight:400;-webkit-text-stroke:0;letter-spacing:0;font-size:max(14px,calc(var(--u)*4.7));line-height:1.2;padding:0 calc(var(--u)*2.6);white-space:nowrap}.tl span{font-size:calc(var(--u)*7.4);line-height:calc(var(--u)*7.6);height:calc(var(--u)*7.6);min-width:calc(var(--u)*13);padding:0 calc(var(--u)*1.4);white-space:nowrap}
.pg .bd{flex:1;display:flex;gap:calc(var(--u)*6);padding-top:calc(var(--u)*3.6);min-height:0}.pg .bd>.l{width:43%;display:flex;flex-direction:column;gap:calc(var(--u)*2.6)}.pg .bd>.r{flex:1;display:flex;flex-direction:column;position:relative}
.tall .pg .bd{flex-direction:column;gap:calc(var(--u)*3)}.tall .pg .bd>.l{width:auto}.tall .pg .bd>.r{flex:none}
.ph{margin:0;background:#ecece4;padding:calc(var(--u)*1.4) calc(var(--u)*1.4) calc(var(--u)*1.9);box-shadow:0 2px 5px #0006;transform:rotate(1.1deg)}.ph img{display:block;width:100%;aspect-ratio:16/9;object-fit:cover;background:#8d9186;filter:grayscale(1) contrast(.94) brightness(1.04) sepia(.16)}
.ln{position:relative;font-size:calc(var(--u)*7.4);line-height:calc(var(--u)*9.4);min-height:calc(var(--u)*28.2);background:repeating-linear-gradient(#0000 0 calc(var(--u)*9.4 - 1px),#7f8875 calc(var(--u)*9.4 - 1px) calc(var(--u)*9.4));-webkit-mask-image:none;mask-image:none}
.ln p{margin:0;height:calc(var(--u)*9.4);white-space:nowrap;position:relative}
:lang(en) .ln,.ln:lang(en){font-size:calc(var(--u)*6.3)}
:lang(ja) body{line-break:strict;overflow-wrap:anywhere;word-break:normal;word-break:auto-phrase}:lang(ja) .ln{font-size:calc(var(--u)*4.75)}:lang(ja) .dy{font-size:calc(var(--u)*5.2)}:lang(ja) #date{font-size:calc(var(--u)*8.4)}:lang(ja) .fh>div>:is(.pen,.ink,.memo){font-size:calc(var(--u)*4.5);line-height:1.5}:lang(ja) .tl b{font-size:max(12.5px,calc(var(--u)*3.6));line-height:calc(var(--u)*5.4);padding:0 calc(var(--u)*1.7)}:lang(ja) .tl span{font-size:calc(var(--u)*6)}:lang(ja) .mg{font-size:max(13px,calc(var(--u)*3.7))}:lang(ja) #jot{font-size:calc(var(--u)*5.4);-webkit-text-stroke:.022em #fff;text-shadow:0 1px 8px #000d,0 0 3px #000b}:lang(ja) .fh b{letter-spacing:.14em}
.dy{margin:0 0 calc(var(--u)*2);font-size:calc(var(--u)*7);line-height:1.3;min-height:1.3em}
.dd{flex:1;display:grid;grid-template-columns:auto 1fr;align-content:center;gap:calc(var(--u)*3.4) calc(var(--u)*8);font-family:Form,serif;font-size:max(15px,calc(var(--u)*4.6));line-height:1.5}.dd p{display:contents}.dd b{font-weight:400;-webkit-text-stroke:.03em currentColor}.dd span{color:#4b5148}.tn{flex:none;display:grid;grid-template-columns:repeat(4,1fr);gap:calc(var(--u)*3);border-top:1px solid #c9ced4;padding-top:calc(var(--u)*2);font-family:"Six Text",sans-serif}.tn b{display:block;font-size:calc(var(--u)*5);line-height:1.3;font-weight:700}.tn span{display:block;font-size:max(11.5px,calc(var(--u)*3));line-height:1.35;color:#5b636d}.td .ln{min-height:0}.td .ph img{aspect-ratio:16/8}#tdSay{margin-right:auto;color:#5b636d}.sn{font-size:max(12px,calc(var(--u)*3.2));color:#50564d}.gp{flex:1;min-height:0;display:flex;flex-direction:column;justify-content:center;gap:calc(var(--u)*5)}.slp{opacity:0;transition:opacity .5s;pointer-events:none}.slp.on{opacity:1;pointer-events:auto}.slp small{display:block;font-size:max(12px,calc(var(--u)*3.2));line-height:1.5;color:#50564d}.slp button{position:relative;display:block;min-height:max(46px,calc(var(--u)*10));padding:calc(var(--u)*1) calc(var(--u)*3.4);margin-left:calc(var(--u)*-2);font-size:calc(var(--u)*6.8);line-height:1.2}.slp svg{position:absolute;inset:0;width:100%;height:100%;fill:none;stroke:#2b2e35;stroke-width:1.8;opacity:0}.slp [aria-pressed=true] svg{opacity:.85}:lang(ja) .slp button{font-size:calc(var(--u)*5.2)}
.mg{display:flex;flex-direction:column;gap:calc(var(--u)*1.2);margin:calc(var(--u)*2.4) 0 0 calc(var(--u)*1.5);font-size:max(15px,calc(var(--u)*4.7));line-height:1.25;color:#4a4e56;rotate:-.8deg}.mg i{display:block;height:1.05em;border-bottom:1.4px solid #2b2e3538}
.rl{margin:auto 0 0;border-top:1px solid #4b5148;padding-top:calc(var(--u)*1.3);font-size:max(11.5px,calc(var(--u)*3.2));line-height:1.5;color:#3d423a}.rl b{font-weight:400;-webkit-text-stroke:.04em currentColor}
.sm{position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;object-fit:fill}
.er{position:absolute;inset:calc(var(--u)*-3) calc(var(--u)*-7) calc(var(--u)*-5) calc(var(--u)*-7);touch-action:none;cursor:grab}.er canvas{position:absolute;inset:0;width:100%;height:100%}
.rubber{position:absolute;left:0;top:0;width:calc(var(--u)*15);height:calc(var(--u)*7.8);margin:calc(var(--u)*-3.9) 0 0 calc(var(--u)*-7.5);border-radius:4px;background:linear-gradient(90deg,#d6d3c6 60%,#76848f 60%);box-shadow:0 5px 10px #0006,inset 0 -3px 0 #0002;pointer-events:none;transform:translate(var(--x,0px),var(--y,0px)) rotate(-16deg)}
.pcl{position:absolute;left:0;top:0;width:calc(var(--u)*3.2);height:calc(var(--u)*27);margin:calc(var(--u)*-27) 0 0 calc(var(--u)*-1.6);background:linear-gradient(90deg,#8d6a1c,#d9ab3c 34%,#c4932b 66%,#7d5c16);clip-path:polygon(0 0,100% 0,100% 82%,61% 97%,50% 100%,39% 97%,0 82%);filter:drop-shadow(0 5px 6px #0005);pointer-events:none;transform-origin:50% 100%;transform:translate(var(--x,0px),var(--y,0px)) rotate(38deg)}.pcl::after{content:'';position:absolute;inset:82% 0 0;background:linear-gradient(#ddc199 0 62%,#2b2e35 64%)}.pcl.hint{animation:hint 1.5s infinite ease-in-out}.rubber.hint{animation:hint 1.5s infinite ease-in-out}@keyframes hint{50%{margin-left:calc(var(--u)*-16)}}
/* 2권。縞の入った電算用紙。両端に送りの穴。ボールペン */
.k2{background:#eef1ea repeating-linear-gradient(#0000 0 calc(var(--u)*7.9),#d5e4d6 calc(var(--u)*7.9) calc(var(--u)*15.8));padding-left:calc(var(--u)*14);padding-right:calc(var(--u)*11);border-radius:0;transform:none}.k2::before{width:calc(var(--u)*9);background:radial-gradient(circle at 50% 50%,#23271f 0 calc(var(--u)*1.25),#0000 calc(var(--u)*1.35)) 0 calc(var(--u)*2)/100% calc(var(--u)*8.2),linear-gradient(90deg,#0000 calc(100% - 1px),#8f9c90 0)}.k2::after{content:"";position:absolute;inset:0 0 0 auto;width:calc(var(--u)*8);background:radial-gradient(circle at 50% 50%,#23271f 0 calc(var(--u)*1.25),#0000 calc(var(--u)*1.35)) 0 calc(var(--u)*2)/100% calc(var(--u)*8.2),linear-gradient(90deg,#8f9c90 1px,#0000 0);pointer-events:none}
.k2 .ln{font-size:calc(var(--u)*6.7);line-height:calc(var(--u)*7.9);min-height:calc(var(--u)*39.5);background:none}.k2 .ln p{height:calc(var(--u)*7.9)}.k2 .fh{padding-top:calc(var(--u)*.5)}.k2 .nx{right:calc(var(--u)*8)}.k2 .nx::before{background:linear-gradient(135deg,#c3cfc4 0 46%,#fff 50%,#dfe8e0 62%,#23271f 62.5%)}.k2 .ph{background:#fff}:lang(en) .k2 .ln{font-size:calc(var(--u)*5.6)}:lang(ja) .k2 .ln{font-size:calc(var(--u)*4.5)}
/* 3권。手に持つ板の画面。打った字 */
.k3{inset:3.6% 4.5% 4.2% 4.5%;background:#f4f5f6;color:#20242c;border-radius:calc(var(--u)*3.2);box-shadow:0 0 0 calc(var(--u)*2.3) #15181c,0 0 0 calc(var(--u)*2.7) #3b4148,0 18px 44px #000c;transform:none;padding:calc(var(--u)*4.6) calc(var(--u)*9) calc(var(--u)*3.4);font-family:"Six Text",sans-serif}.k3::before{content:none}.k3 .fh{border-bottom:1px solid #c9ced4}.k3 .fh b{font-weight:700;-webkit-text-stroke:0;letter-spacing:.02em;font-size:calc(var(--u)*4.4)}.k3 .fh>div>.memo{font-size:calc(var(--u)*4);color:#5b636d}.k3 .tl{transform:none}.k3 .tl svg{display:none}.k3 .tl b{font-size:max(12px,calc(var(--u)*3.4));font-weight:500;color:#5b636d}.k3 .tl span{font-size:calc(var(--u)*5);line-height:calc(var(--u)*7)}.k3 .ln{font-size:calc(var(--u)*4.7);line-height:calc(var(--u)*7.6);min-height:calc(var(--u)*30.4);background:none}.k3 .ln p{height:calc(var(--u)*7.6);-webkit-mask-image:none;mask-image:none}.k3 .ph{background:none;padding:0;box-shadow:none;transform:none}.k3 .ph img{filter:none;border-radius:calc(var(--u)*1.4)}.k3 .rl{border-top:1px solid #c9ced4;color:#5b636d}.k3 .mg{font-size:max(13px,calc(var(--u)*3.6));color:#5b636d;rotate:none}.k3 .dy{font-size:calc(var(--u)*4.6)}
.k3 .nx::before{background:none;filter:none;clip-path:none;width:calc(var(--u)*9);height:calc(var(--u)*9);right:calc(var(--u)*3);bottom:calc(var(--u)*3);border-radius:50%;box-shadow:inset 0 0 0 1.6px #20242c;animation:none}.k3 .nx::after{content:"";position:absolute;right:calc(var(--u)*6.6);bottom:calc(var(--u)*6);width:calc(var(--u)*2.6);height:calc(var(--u)*2.6);border:solid #20242c;border-width:1.8px 1.8px 0 0;rotate:45deg}.k3 .eb{display:none!important}.k3 .tbs{left:calc(var(--u)*-.4)}.k3 .tb span{background:#dfe3e8!important;color:#3a424c!important;box-shadow:none!important;border-radius:0 calc(var(--u)*1.4) calc(var(--u)*1.4) 0;font-family:"Six Text",sans-serif}
.undo{position:absolute;left:0;bottom:calc(var(--u)*-12);min-height:46px;padding:0 calc(var(--u)*4)!important;border-radius:calc(var(--u)*1.6);box-shadow:inset 0 0 0 1.6px #20242c;font-size:max(14px,calc(var(--u)*4.2))!important;animation:beat3 1.3s infinite}@keyframes beat3{50%{background:#20242c14}}
.fluid{position:absolute;left:0;top:0;width:calc(var(--u)*5);height:calc(var(--u)*15);margin:calc(var(--u)*-14) 0 0 calc(var(--u)*-1);background:linear-gradient(#2b4f9e 0 62%,#d9dcd6 62% 80%,#f7f7f2 80%);clip-path:polygon(0 0,100% 0,100% 62%,66% 66%,60% 100%,40% 100%,34% 66%,0 62%);filter:drop-shadow(0 3px 5px #0006);pointer-events:none;transform:translate(var(--x,0px),var(--y,0px)) rotate(24deg)}.fluid.hint{animation:hint 1.5s infinite ease-in-out}
/* 頁の端にある物。消しゴムと、めくる角 */
.pg button{font:inherit;color:inherit;background:none;border:0;padding:0;cursor:pointer;touch-action:manipulation;text-align:left}
.tool{display:flex;justify-content:flex-end;align-items:center;gap:calc(var(--u)*5);margin-top:auto;padding-top:calc(var(--u)*2);font-size:max(12px,calc(var(--u)*3.3));opacity:0;transition:opacity .6s}.tool.on{opacity:1}
.tool button{display:flex;align-items:center;gap:.6em;min-height:44px;white-space:nowrap}
.tool .eb{display:block;width:calc(var(--u)*7.6);height:calc(var(--u)*4);min-width:30px;min-height:16px;border-radius:3px;background:linear-gradient(90deg,#d9d6c9 60%,#76848f 60%);box-shadow:0 2px 4px #0005;rotate:-10deg}
.nx{position:absolute;right:0;bottom:0;width:calc(var(--u)*17);height:calc(var(--u)*17);min-width:64px;min-height:64px;opacity:0;transition:opacity .6s;pointer-events:none}.nx.on{opacity:1;pointer-events:auto}
.nx::before{content:"";position:absolute;right:0;bottom:0;width:100%;height:100%;background:linear-gradient(135deg,#b7bca7 0 46%,#e9ecdd 50%,#cfd4bf 62%,#23271f 62.5%);clip-path:polygon(100% 0,0 100%,100% 100%);filter:drop-shadow(-2px -2px 3px #0004);animation:curl 2.8s infinite ease-in-out;transform-origin:100% 100%}@keyframes curl{0%,60%,100%{transform:scale(.62)}80%{transform:scale(.78)}}
.tbs{position:absolute;left:0;top:calc(var(--u)*3);bottom:calc(var(--u)*3);width:calc(var(--u)*9);min-width:44px;z-index:2;display:flex;flex-direction:column;gap:calc(var(--u)*1.2)}.tb{position:relative;flex:0 1 calc(var(--u)*25);min-height:64px;width:100%}.tb span{position:absolute;left:1.6%;top:50%;translate:0 -50%;writing-mode:vertical-rl;white-space:nowrap;font-size:max(12px,calc(var(--u)*3));line-height:1.3;letter-spacing:.12em;color:#e8ebdc;background:#6d7360;padding:.8em .28em .8em .5em;border-radius:0 3px 3px 0;box-shadow:1px 2px 4px #0006}
/* 표지 안쪽 */
.cv{background:#a9a588 linear-gradient(100deg,#0003,#0000 18%,#0000 86%,#0002);inset:0;border-radius:0;transform:none;box-shadow:none;padding:calc(var(--u)*4) calc(var(--u)*9)}.cv::before{content:none}
.cv .fm{flex:1;min-height:0;background:#dfe2d2 url(${at('paper.webp')}) center/cover;padding:calc(var(--u)*4) calc(var(--u)*6) calc(var(--u)*3);box-shadow:0 2px 7px #0006;display:flex;flex-direction:column;overflow:hidden}
.opt_{flex:1;min-height:0;overflow:auto;overscroll-behavior:contain;margin-top:calc(var(--u)*1.4);display:grid;grid-template-columns:1fr 1fr;gap:0 calc(var(--u)*7);align-content:start}.tall .opt_{grid-template-columns:1fr}
.opt_>div{display:flex;justify-content:space-between;align-items:center;gap:1em;border-bottom:1px solid #8a9180;min-height:max(42px,calc(var(--u)*9.6));font-size:max(13px,calc(var(--u)*3.5))}.opt_>div>span:first-child{white-space:nowrap}.opt_>div>span:last-child{display:flex;gap:.3em}
.opt_ [data-k=lang]{font-family:Form,Tongue,serif}.opt_ button{display:flex;align-items:center;gap:.42em;min-height:40px;min-width:40px;padding:0 .35em;white-space:nowrap}
.ck{position:relative;display:block;width:1.15em;height:1.15em;border:1.3px solid #4b5148;flex:none}.ck svg{position:absolute;left:-.22em;top:-.62em;width:1.9em;height:1.9em;fill:none;stroke:#2b2e35;stroke-width:2.6;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:40;stroke-dashoffset:40}[aria-pressed=true] .ck svg{stroke-dashoffset:0;transition:stroke-dashoffset .22s}
.ac{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:0 1.6em;border-top:2px solid #4b5148;margin-top:calc(var(--u)*1.4);padding-top:calc(var(--u)*.6);font-size:max(13px,calc(var(--u)*3.1))}.ac button{min-height:44px;padding:0 .1em;white-space:nowrap}.ac .go{-webkit-text-stroke:.03em currentColor;font-size:1.18em}
.ac button:not(.go){text-decoration:underline;text-decoration-thickness:1px;text-underline-offset:.32em;text-decoration-color:#7f8875}
.raw{display:flex;align-items:center;gap:.2em;font-size:max(14px,calc(var(--u)*3.8))}.raw span{margin-right:.8em}.raw button{min-width:44px;min-height:44px;text-align:center;text-decoration:underline;text-underline-offset:.3em;text-decoration-thickness:1px}
.kb .pg :focus-visible,.kb #leaf :focus-visible{outline:2px solid #2b2e35;outline-offset:3px}
/* めくる */
.fl{position:absolute;inset:0;transform-origin:0 50%;transform-style:preserve-3d;transition:transform .85s cubic-bezier(.45,.05,.3,1)}.fl.off{transform:rotateY(-176deg)}.fl .pg{backface-visibility:hidden;-webkit-backface-visibility:hidden}
/* 声。이름표가 없고 명조체 */
.vd{position:relative;flex:1;font-size:calc(var(--u)*7.3)}.smg{position:absolute;left:1%;top:3%;width:72%;height:calc(var(--u)*17);background:radial-gradient(closest-side,#3c3f4526,#3c3f4510 60%,#0000);border-radius:50%;transform:rotate(-2deg);pointer-events:none}
#say{position:fixed;left:calc(var(--vw)*6);right:calc(var(--vw)*6);bottom:calc(var(--vh)*13);z-index:12;margin:0;text-align:center;font:400 clamp(24px,calc(var(--u)*9),46px)/1.3 Voice,serif;color:#fff;text-shadow:0 1px 14px #000c,0 0 3px #0009;opacity:0;pointer-events:none}#say.on{animation:mem 3.7s both}#say.on.qk{animation:memq 1.5s both;bottom:auto;top:calc(var(--vh)*24);right:auto;left:calc(var(--vw)*15);font-size:clamp(30px,calc(var(--u)*12),60px)}@keyframes memq{0%{opacity:0;transform:scale(1.10)}9%{opacity:1;transform:none}70%{opacity:1}100%{opacity:0}}
@keyframes mem{0%{opacity:0;filter:blur(9px);letter-spacing:.10em}20%{opacity:1;filter:blur(0);letter-spacing:0}78%{opacity:1}100%{opacity:0;filter:blur(5px)}}
#shade{position:fixed;inset:48% 0 0;z-index:7;pointer-events:none;background:linear-gradient(#0000,#0008);opacity:0;transition:opacity .4s}#shade.on{opacity:1}
.say2{font:400 calc(var(--u)*8)/1.2 Voice,serif}
#stuck{position:fixed;inset:0;z-index:13;display:grid;place-content:center;justify-items:center;gap:20px;padding:24px;text-align:center;font:400 18px/1.6 Form,serif;color:#2c3029;background:#d3d8c4}#stuck button{border:1.5px solid #4b5148;padding:10px 24px}
@media (prefers-reduced-motion:reduce){#leaf *,#sky *,#say.on{animation-duration:.01s!important;transition-duration:.01s!important}#say.on{animation:none;opacity:1}}
`;
{ const s = el('style'); s.textContent = CSS; document.head.append(s); }

/* ---------- 紙の目。黒鉛が紙のでこぼこに掛かって、所々かすれる。字にかぶせる模様をここで作る ---------- */
{
  const n = 180, c = el('canvas'); c.width = c.height = n; const g = c.getContext('2d'), d = g.createImageData(n, n), a = new Float32Array(n * n); for (let i = 0; i < a.length; i++) a[i] = Math.random() - .5;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let s = 0; for (const [dx, dy, w] of [[0, 0, .34], [1, 0, .22], [0, 1, .22], [1, 1, .12], [2, 1, .10]]) s += a[(y + dy) % n * n + (x + dx) % n] * w; d.data[(y * n + x) * 4 + 3] = 255 * lim(.84 + s * 1.5, 0, 1); }
  g.putImageData(d, 0, 0); try { document.documentElement.style.setProperty('--grain', `url(${c.toDataURL()})`); } catch {}
}

/* ---------- 大きさと時計 ---------- */
function fit() { const w = PAGE.w, h = PAGE.h, tall = w / h < 1.25; document.documentElement.style.setProperty('--u', (tall ? Math.min(w * .01, h * .00905) : Math.min(h * .0094, w * .0056)).toFixed(3) + 'px'); root.classList.toggle('tall', tall); }
const root = el('div'); root.id = 'leaf'; root.className = 'now'; root.setAttribute('aria-label', $t('leaf_a4')); document.body.append(root); { const p = el('p'); p.id = 'say'; p.setAttribute('role', 'status'); const q = el('div'); q.id = 'shade'; document.body.append(q, p); } fit(); addEventListener('resize', fit);
let clock_ = 0, jobs = [], serial = 0, last = 0; const S = { on: false, kind: '', manual: false, book: 1 };
/* 時間割。clear で、いまの頁の残りをまとめて捨てる */
function later(ms, f, keep) { const j = { at: clock_ + ms / 1000, f, keep, id: ++serial }; jobs.push(j); return j; }
const clear = () => { jobs = jobs.filter(j => j.keep); };
function step(dt) { clock_ += dt; for (let n = 0; n < 200; n++) { let j = null; for (const q of jobs) if (q.at <= clock_ && (!j || q.at < j.at || q.at === j.at && q.id < j.id)) j = q; if (!j) break; jobs.splice(jobs.indexOf(j), 1); j.f(); } }
requestAnimationFrame(function run(now) { requestAnimationFrame(run); const dt = Math.min(.12, (now - last) / 1000 || 0); last = now; if (!S.manual) step(dt); });

/* ---------- 書体 ---------- */
let typed = null;
const faces = L => Promise.all(L.map(async ([name, file, how]) => { const r = await pull(`fonts/${file}.woff2`); if (!r.ok) throw new Error(file); document.fonts.add(await new FontFace(name, await r.arrayBuffer(), how).load()); }));
/* 鉛筆の字がいちばん先。ほかの書体は、届いた時に替わる */
const BODY = LANG === 'ja' ? [['Six Text', 'text-ja', { weight: '400 500' }], ['Six Text', 'textb-ja', { weight: '600 900' }]] : [['Six Text', `text-${LANG}`]], TONGUE = LANGS.filter(l => l !== LANG && l !== 'en').map(l => ['Tongue', 'tongue-' + l, { unicodeRange: l === 'ko' ? 'U+AC00-D7A3' : 'U+4E00-9FFF' }]);      // Tongue: 言語を選ぶ所の「한국어」「日本語」だけの書体
const type = () => typed || (typed = faces([['Pencil', `hand-${LANG}`]]).catch(e => console.warn('書体', e)).then(() => { faces([['Voice', `say-${LANG}`], ['Form', `form-${LANG}`]]).then(() => faces([...BODY, ['Six Hud', 'hud'], ...TONGUE])).then(() => faces([['Pencil2', `hand2-${LANG}`], ['Crew', `crew-${LANG}`], ['Pen', `pen-${LANG}`], ['Mine', `mine-${LANG}`], ['Note', `note-${LANG}`]])).catch(e => console.warn('書体', e)); }));

/* ---------- 音。鉛筆と消しゴムが紙をこする ---------- */
let hiss = null;
function scrape(dur, { f = 3400, v = .10, beat = 9 } = {}) {
  if (typeof ac === 'undefined' || !ac || ac.state !== 'running' || !prefs.loud) return; const t = ac.currentTime; if (!hiss) { hiss = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const s = ac.createBufferSource(), b = ac.createBiquadFilter(), q = ac.createGain(); s.buffer = hiss; s.loop = true; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = .8; q.gain.setValueAtTime(0, t); for (let x = 0; x < dur; x += 1 / beat) { const p = v * 2.2 * (.35 + .65 * Math.random()); q.gain.linearRampToValueAtTime(p, t + x + .02); q.gain.linearRampToValueAtTime(p * .18, t + x + 1 / beat * .8); } q.gain.linearRampToValueAtTime(0, t + dur + .05); s.connect(b); b.connect(q); q.connect(bus.ui); s.start(t, Math.random() * .5); s.stop(t + dur + .1); s.onended = () => q.disconnect();
}

/* ---------- 字 ---------- */
/* 罫線からはみ出す行は、収まるまで字を詰める(英語の長い行) */
/* 言葉の切れ目で2行に折る。r は1行目に入る割合 */
const fold = (e, r) => { if (e.querySelector('br')) return; const t = e.textContent, max = Math.min(t.length - 2, Math.floor(t.length * r)); let i = 0; for (let j = 1; j <= max; j++) if (/\s/.test(t[j]) || LANG === 'ja' && /[がをはにで、]/.test(t[j]) && !/[、。]/.test(t[j + 1])) i = j; if (!i) i = max; const b = document.createElement('br'); if (e.children.length) e.insertBefore(b, e.children[i + 1]); else { e.textContent = t.slice(0, i + 1); e.append(b, t.slice(i + 1).trimStart()); } };
/* 1行に収まるまで字を少し詰める。それでも長い行は、そのままの大きさで2行に折る */
const snug = e => { if (!e.closest('.ln')) return; e.style.fontSize = e.style.whiteSpace = e.style.height = ''; const w = e.scrollWidth, W_ = e.clientWidth; if (w <= W_ + 1) return; const k = Math.floor(W_ / w * 100); if (k < 76) { e.style.height = 'auto'; e.style.fontSize = '90%'; fold(e, W_ / w / .9 * .97); } else e.style.fontSize = k + '%'; };
/* 写真を縮めて、下の記録が頁からはみ出さないようにする */
const slim = l => { const p = l?.querySelector('.ph'); if (!p) return; for (const k of [100, 90, 80, 70, 60, 50]) { p.style.width = k < 100 ? k + '%' : ''; if (l.scrollHeight <= l.clientHeight + 1) break; } };
/* 1字ずつ書く。書き終わる(秒)を返す */
function write(e, text, { ms = 62, wait = 60, done = null, keep = false } = {}) {
  e.classList.add('w'); e.setAttribute('aria-label', text); e.innerHTML = [...text].map(c => `<span aria-hidden="true">${esc(c)}</span>`).join(''); const L = [...e.children]; snug(e); if (quiet.matches) { for (const s of L) s.classList.add('on'); if (done) later(80, done, keep); return .1; }
  let t = wait, mark = wait; L.forEach((s, i) => { later(t, () => s.classList.add('on'), keep); const c = text[i]; if (c === ' ' || i === L.length - 1) { const d = (t - mark) / 1000 + .05; later(mark, () => scrape(d), keep); mark = t + ms; } t += c === ' ' ? ms * .9 : c === '.' ? ms * 4 : ms * (.8 + .4 * Math.random()); }); if (done) later(t + 60, done, keep); return t / 1000;
}
const put = (e, text) => { e.classList.remove('w'); e.textContent = text; snug(e); };

/* ---------- 紙を出す、めくる ---------- */
function sheet(html, kind = '', quick) { clear(); kind += ' k' + S.book; S.on = true; S.kind = kind; root.classList.toggle('now', !!quick); root.innerHTML = `<div class="fl"><section class="pg ${kind}">${html}</section></div>`; void root.offsetWidth; root.classList.add('on'); return root.querySelector('.pg'); }
function turn(html, kind = '') {
  clear(); kind += ' k' + S.book; S.kind = kind; const old = root.querySelector('.fl:not(.off)'), n = el('div', 'fl', `<section class="pg ${kind}">${html}</section>`); if (old) { root.insertBefore(n, old); void old.offsetWidth; old.classList.add('off'); setTimeout(() => old.remove(), quiet.matches ? 0 : 900); } else root.append(n); scrape(.32, { f: 1500, v: .16, beat: 5 }); return n.firstChild;
}
function away() { clear(); S.on = false; S.kind = ''; root.classList.remove('now', 'on'); setTimeout(() => { if (!S.on) root.innerHTML = ''; }, 600); }

/* ---------- 消しゴム ---------- */
const spot_ = (e, box) => { const r = PAGE.box(box); return [(PAGE.x(e) - r.left) * box.offsetWidth / r.width, (PAGE.y(e) - r.top) * box.offsetHeight / r.height]; };
/* box(行の親の中に置いた .er)の、row 行目に書いてある text を、こすって消させる。消えたら done(跡の絵)。戻り値の auto() は、ひとりでに消す(鍵盤と試験) */
function rub(box, text, row, done) {
  if (S.book === 3) return undo(box, text, row, done); const fluid = S.book === 2, FACE = fluid ? 'Pen' : 'Pencil', INK_ = fluid ? '#22356f' : '#2b2e35';
  const w = box.offsetWidth, h = box.offsetHeight, d = Math.min(2, devicePixelRatio || 1), mk = () => { const c = el('canvas'); c.width = w * d; c.height = h * d; const g = c.getContext('2d', { willReadFrequently: true }); g.scale(d, d); box.append(c); return [c, g]; }, [lo, gl] = mk(), [up, gt] = mk();
  const st = getComputedStyle(box.parentElement), pe = box.parentElement.querySelectorAll('p')[row], fs = parseFloat(getComputedStyle(pe || box.parentElement).fontSize), lh = parseFloat(st.lineHeight), ox = -box.offsetLeft, y = -box.offsetTop + lh * row + lh * .74, font = `${fs}px ${FACE}`; let ink = 0, fin = false, last = null, run = null, n = 0, heard = 0, smear = 0;
  const lay = (g, a) => { g.globalAlpha = a; g.fillStyle = INK_; g.font = font; g.fillText(text, ox, y); g.globalAlpha = 1; }; lay(gl, fluid ? .02 : .13); lay(gt, .92); gt.font = font; const tw = Math.min(w - ox, gt.measureText(text).width), y0 = Math.max(0, y - fs), bh = Math.min(fs * 1.35, h - y0);
  const left = () => { const q = gt.getImageData(ox * d, y0 * d, Math.max(1, tw * d), Math.max(1, bh * d)).data; let s = 0; for (let i = 3; i < q.length; i += 28) s += q[i]; return s; }; ink = left() || 1;
  const e = el('i', fluid ? 'fluid hint' : 'rubber hint'), at_ = (x, yy) => { e.style.setProperty('--x', x + 'px'); e.style.setProperty('--y', yy + 'px'); }; box.append(e); at_(Math.min(w - fs, ox + tw * .94), y + fs * .35);
  const line = (a, b) => {
    gt.globalCompositeOperation = 'destination-out'; gt.globalAlpha = .46; gt.lineCap = 'round'; gt.lineWidth = fs * 1.1; gt.beginPath(); gt.moveTo(...a); gt.lineTo(...b); gt.stroke(); gt.globalAlpha = 1; if (++smear > 90) return; if (fluid) { gl.globalAlpha = .62; gl.strokeStyle = '#fbfbf7'; gl.lineCap = 'round'; gl.lineWidth = fs * 1.0; gl.beginPath(); gl.moveTo(...a); gl.lineTo(...b); gl.stroke(); gl.globalAlpha = .10; gl.strokeStyle = '#8b9389'; gl.lineWidth = 1; gl.beginPath(); gl.moveTo(a[0], a[1] + fs * .5); gl.lineTo(b[0], b[1] + fs * .5); gl.stroke(); gl.globalAlpha = 1; return; }
    gl.globalAlpha = .022; gl.strokeStyle = '#3c3f45'; gl.lineCap = 'round'; gl.lineWidth = fs * 1.15; gl.beginPath(); gl.moveTo(...a); gl.lineTo(...b); gl.stroke(); if (Math.random() < .35) { gl.globalAlpha = .5; gl.lineWidth = 1.5; const x = b[0] + (Math.random() - .5) * fs, yy = b[1] + fs * (.5 + Math.random() * .5), r = Math.random() * 6; gl.beginPath(); gl.moveTo(x, yy); gl.quadraticCurveTo(x + 3 * Math.cos(r), yy + 3, x + 6 * Math.cos(r), yy + 5 * Math.sin(r)); gl.stroke(); } gl.globalAlpha = 1;
  };
  const move = (x, yy) => { const p = [x, yy]; if (last) line(last, p); last = p; at_(x, yy); if (clock_ - heard > .11) { heard = clock_; scrape(.13, { f: 900, v: .16, beat: 12 }); } if (++n % 5 === 0 && !fin && left() < ink * .28) end(); };
  const end = () => { if (fin) return; fin = true; run = null; for (const q of [up, e]) { q.style.transition = 'opacity .3s'; q.style.opacity = 0; } later(420, () => done(lo)); };
  box.onpointerdown = q => { if (fin) return; q.preventDefault(); try { box.setPointerCapture(q.pointerId); } catch {} run = null; e.classList.remove('hint'); last = null; move(...spot_(q, box)); }; box.onpointermove = q => { if (last && !fin && !run && (q.buttons || q.pointerType === 'touch')) move(...spot_(q, box)); }; box.onpointerup = box.onpointercancel = () => { if (!run) last = null; };
  const auto = () => { if (fin || run) return; e.classList.remove('hint'); last = null; let t = 0; run = () => { if (fin || !run) return; for (let i = 0; i < 2; i++) { t += .03; move(ox + tw * Math.min(1, t % 1.02), y - fs * .3 + Math.sin(t * 46) * fs * .34); if (fin) return; } if (t > 3.6) return end(); later(16, run); }; run(); };
  return { auto, get done() { return fin; } };
}
/* 紙の目に引っかかって、所々抜ける黒鉛。こする時に初めて作る */
let rubPat = null, tooth = null, softPat = null;
function grit() {
  if (rubPat) return; const n = 180, mk = (lo, gain, rgb) => { const c = el('canvas'); c.width = c.height = n; const g = c.getContext('2d'), d = g.createImageData(n, n), a = new Float32Array(n * n), b = new Float32Array(n * n); for (let i = 0; i < a.length; i++) a[i] = Math.random() - .5; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let s = 0; for (const [dx, dy, w] of [[0, 0, .34], [1, 0, .22], [0, 1, .22], [1, 1, .12], [2, 1, .10]]) s += a[(y + dy) % n * n + (x + dx) % n] * w; b[y * n + x] = s; } for (let i = 0; i < b.length; i++) { d.data[i * 4] = rgb[0]; d.data[i * 4 + 1] = rgb[1]; d.data[i * 4 + 2] = rgb[2]; d.data[i * 4 + 3] = 255 * lim(lo + b[i] * gain, 0, 1); } g.putImageData(d, 0, 0); return c; }; rubPat = mk(.62, 2.4, [58, 58, 64]); tooth = mk(.70, 1.9, [0, 0, 0]); softPat = mk(.60, 2.2, [142, 145, 150]);
}
/* 다시 4장。消した行の所を鉛筆でこすると、押された跡だけが白く残る(시안 の walk.js と同じ)。done(その絵) */
function press(box, lines, done) {
  grit();
  const w = box.offsetWidth, h = box.offsetHeight, d = Math.min(2, devicePixelRatio || 1), mk = () => { const c = el('canvas'); c.width = w * d; c.height = h * d; const g = c.getContext('2d', { willReadFrequently: true }); g.scale(d, d); return [c, g]; }, [[top, g], [gr, gg], [tx, gx]] = [mk(), mk(), mk()]; box.append(top); const st = getComputedStyle(box.parentElement), fs = parseFloat(st.fontSize) * 1.02, row = parseFloat(st.lineHeight) * 1.12, P = gg.createPattern(rubPat || top, 'repeat'), Q = tooth && g.createPattern(tooth, 'repeat'), ox = -box.offsetLeft, oy = -box.offsetTop; let fin = false, last = null, auto = null, tw = 0, heard = 0;
  gx.font = `${fs}px Pencil`; gx.fillStyle = '#000'; lines.forEach((s, i) => { gx.fillText(s, ox, oy + row * (i + 1) - row * .28); tw = Math.max(tw, gx.measureText(s).width); }); tw = Math.min(w - ox, tw); const cell = Math.max(10, fs * .42), nx = Math.ceil(tw / cell), ny = Math.ceil(row * lines.length / cell), seen = new Set(), e = el('i', 'pcl hint'), at_ = (x, y) => { e.style.setProperty('--x', x + 'px'); e.style.setProperty('--y', y + 'px'); }; box.append(e); at_(ox + tw * .5, oy + row);
  const show = () => { g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.clearRect(0, 0, top.width, top.height); g.globalAlpha = .84; g.drawImage(gr, 0, 0); if (Q) { g.globalAlpha = 1; g.globalCompositeOperation = 'destination-in'; g.fillStyle = Q; g.fillRect(0, 0, top.width, top.height); } g.globalCompositeOperation = 'destination-out'; g.globalAlpha = .93; g.drawImage(tx, 0, 0); };
  const move = (x, y) => { at_(x, y); if (last) { const [a, b] = last; gg.strokeStyle = P; gg.lineCap = 'round'; for (const [lw, al] of [[1.7, .07], [1.2, .12], [.7, .15]]) { gg.globalAlpha = al; gg.lineWidth = fs * lw; gg.beginPath(); gg.moveTo(a, b); gg.lineTo(x, y); gg.stroke(); } const n = Math.max(1, Math.ceil(Math.hypot(x - a, y - b) / cell)); for (let i = 0; i <= n; i++) { const cx = Math.floor((a + (x - a) * i / n - ox) / cell), cy = Math.floor((b + (y - b) * i / n - oy) / cell); for (const [p, q] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = cx + p, Y = cy + q; if (X >= 0 && X < nx && Y >= 0 && Y < ny) seen.add(X + Y * 999); } } show(); } last = [x, y]; if (clock_ - heard > .1) { heard = clock_; scrape(.12, { f: 2100, v: .17, beat: 14 }); } if (!fin && !tidy && seen.size > nx * ny * .72) rest(); };
  /* 7割こすれたら、残りはひとりでに埋まる */
  let tidy = 0; const rest = () => { tidy = 1; auto = null; last = null; const L = []; for (let X = 0; X < nx; X++) if (Array.from({ length: ny }, (_, Y) => Y).some(Y => !seen.has(X + Y * 999))) L.push(X); let i = 0; const go = () => { for (let k = 0; k < 2 && i < L.length; k++, i++) { const x = ox + (L[i] + .5) * cell; last = [x + cell * .5, oy - fs * .1]; move(x, oy + row * lines.length * (i % 2 ? .1 : 1)); last = [x, oy + row * lines.length]; move(x + cell * .6, oy); } last = null; if (i < L.length) later(16, go); else end(); }; go(); };
  const end = () => { if (fin) return; fin = true; auto = null; e.style.transition = 'opacity .4s'; e.style.opacity = 0; done(top); };
  box.onpointerdown = q => { q.preventDefault(); if (tidy) return; auto = null; try { box.setPointerCapture(q.pointerId); } catch {} e.classList.remove('hint'); last = null; move(...spot_(q, box)); }; box.onpointermove = q => { if (last && !auto && !tidy && (q.buttons || q.pointerType === 'touch')) move(...spot_(q, box)); }; box.onpointerup = box.onpointercancel = () => { if (!auto && !tidy) last = null; };
  return { auto() { if (auto || fin || tidy) return; e.classList.remove('hint'); let t = 0; last = null; auto = () => { if (!auto || fin) return; for (let i = 0; i < 2; i++) { t += .0062; const x = ox + tw * 1.04 * Math.min(1, t), y = oy + row * lines.length * (.5 + .56 * Math.sin(t * 150)); move(x + Math.cos(t * 150) * fs * .3, y); if (fin || tidy) return; } if (t >= 1.02) return rest(); later(16, auto); }; auto(); }, get done() { return fin; } };
}
/* 鉛筆の色が、紙いっぱいに広がっていく。g は画面の大きさの画布(w, h)。T 秒 */
function hatch(g, w, h, T, done) {
  grit();
  const P = softPat ? g.createPattern(softPat, 'repeat') : '#8e9196', N = 46, L = Array.from({ length: N }, (_, i) => { const u = (i * .618) % 1, s = .2 + .8 * i / N; return [w * (.36 + (u - .5) * 1.7 * s), h * (.42 + ((i * .387) % 1 - .5) * 1.8 * s), w * (.18 + .34 * s), h * (.05 + .05 * s)]; }); const t0 = clock_; let k = 0; scrape(T, { f: 1900, v: .20, beat: 13 });
  const go = () => { const n = Math.min(N, Math.ceil((clock_ - t0) / T * N)); for (; k < n; k++) { const [x, y, a, b] = L[k]; g.strokeStyle = P; g.lineCap = 'round'; for (const [lw, al] of [[1.9, .20], [1.1, .26]]) { g.globalAlpha = al; g.lineWidth = b * 2.2 * lw; g.beginPath(); for (let j = 0; j <= 7; j++) { const X = x - a + 2 * a * j / 7, Y = y + (j % 2 ? 1 : -1) * b * 2.1 - (X - x) * .24; j ? g.lineTo(X, Y) : g.moveTo(X, Y); } g.stroke(); } } g.globalAlpha = 1; if (k < N) later(16, go, true); else done(); }; go();
}
/* 3권。打った字を、後ろから1字ずつ取り消す */
function undo(box, text, row, done) {
  const p = box.parentElement.querySelectorAll('p')[row], b = el('button', 'undo', esc($t('leaf_undo'))); b.type = 'button'; p.textContent = text; box.append(b); box.style.pointerEvents = 'auto'; let fin = false; const go = () => { if (fin) return; fin = true; b.style.opacity = .3; let n = [...text].length; const cut_ = () => { n--; p.textContent = [...text].slice(0, n).join(''); if (typeof shot === 'function') shot(2100, .012, .25); if (n > 0) later(26, cut_); else later(260, () => { const c = el('canvas'); c.width = c.height = 2; b.remove(); done(c); }); }; cut_(); }; b.onclick = e => { e.stopPropagation(); go(); }; return { auto: go, get done() { return fin; } };
}
/* 跡を小さな絵にして残す。前の跡があれば重ねる */
function keepSmear(lo, was) { const c = el('canvas'), k = Math.min(1, 520 / lo.width); c.width = Math.round(lo.width * k); c.height = Math.round(lo.height * k); const g = c.getContext('2d'); if (was) { g.globalAlpha = .8; try { g.drawImage(was, 0, 0, c.width, c.height); } catch {} g.globalAlpha = 1; } g.drawImage(lo, 0, 0, c.width, c.height); return c; }

/* ---------- 声 ---------- */
let mute = null;
function say(key, quick) { const s = $t(key), p = byId('say'); if (!s) return; p.className = ''; p.textContent = LANG === 'ja' ? `「${s.replace(/。$/, '')}」` : `“${s}”`; void p.offsetWidth; p.classList.toggle('qk', !!quick); p.classList.add('on'); if (!quick) byId('shade').classList.add('on'); if (mute) jobs = jobs.filter(j => j !== mute); mute = later(quick ? 1500 : 3500, () => { byId('shade').classList.remove('on'); p.className = ''; mute = null; }, true); }

/* ---------- 始められない時 ---------- */
function stuck(why, again) { byId('stuck')?.remove(); const b = el('div', '', `<p>${esc(why)}</p>`); b.id = 'stuck'; if (again) { const q = el('button', '', esc($t('html_124'))); q.onclick = () => location.reload(); b.append(q); addEventListener('online', () => location.reload()); } document.body.append(b); }

return { S, el, esc, soft, lim, quiet, root, fit, snug, slim, later, clear, step, type, scrape, write, put, sheet, turn, away, rub, press, hatch, keepSmear, say, stuck, get clock() { return clock_; } };
})();
