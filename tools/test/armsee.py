"""ミサイルとフレアの知らせ、釦の文字が、画面にどう出るかを撮る。色や文字、大きさ、言葉を直したら見る
  python3 armsee.py alert f16c:mig29 [size=874x402] [lang=ko-KR] [touch=1] [teach=0]      敵に락온されてから 준비, 지금、まいた後まで。teach=1 なら初めての人に出る案内も
  python3 armsee.py msl   f16c:mig29 [size=…] [lang=…] [touch=…]                          미사일 の釦の9つの様子。押す前、조준 중、発射、락온、지금、フレアで外れた、横へ離れ過ぎ、あきらめた、撃ち尽くした
  python3 armsee.py quiet mig23:f5e  [era=2] [size=…] [lang=…]                            맞대결の始め、まだ撃てない間の釦と秒読み
  URL=https://jaeyoung0258-cmd.github.io/check-six/try/ を前に付けると、上げた版をそのまま撮る。size は 874x402(iPhone), 640x360(小さい携帯), 1366x768 touch=0(パソコン) など。画像は arms_… .jpg の1枚にまとまる"""
from pad import *
pos, o = args(size='874x402', lang='ko-KR', touch=1, teach=0, era=2, seed=7); kind, pair = pos[0] if pos else 'alert', pos[1] if len(pos) > 1 else 'f16c:mig29'; (w, h), I = size(o['size']), []
SEE = "JSON.stringify({ t: +fight.t.toFixed(1), 미사일: $('msl').innerText.replace(/\\s+/g, ' ').trim(), 플레어: $('flare').innerText.replace(/\\s+/g, ' ').trim(), 경고: ALERT.st, 락온: fight.me.msl.on, 남은: fight.me.msl.n, 글: note && note.s })"
with Pad(w, h, touch=bool(o['touch']), draw=True, lang=o['lang'], store={'dogfight-meet': {'era': o['era'], 'arms': 1, 'ride': {str(o['era']): pair.split(':')[0]}}} if kind == 'quiet' else None) as p:
    def pic(tag): p.ev('paused = dirty = true; 0'); p.wait(320); I.append(p.g.screenshot(type='jpeg', quality=88)); print(f'{len(I)} {tag}', p.ev(SEE), flush=True); p.ev('paused = false; 0')
    def press(k, key): p.tap(k, ms=90) if p.touch else p.g.keyboard.press(key, delay=90)
    def soon(js, s=25):      # その様子になった瞬間に止める(次に pic で撮る)。絵を描きながらだと遅く、待つ間に変わってしまう
        t = time.time()
        while time.time() - t < s:
            if p.ev(f'!!({js}) && (paused = dirty = true)'): return True
            p.wait(12)
        print('  기다렸지만 안 됨:', js); return False
    if kind == 'alert':
        p.start(pair, start='ahead', alt=3500, seed=o['seed'], teach=('flare',) if o['teach'] else ()); p.behind()
        if soon("ALERT.st === 'lock'", 40): pic('락온')
        if soon("ALERT.st === 'come'", 40): pic('준비')
        if soon("ALERT.st === 'come' && ALERT.k > .5 || ALERT.st === 'now'", 20): pic('준비, 둘레가 반 넘게 참')
        if soon("ALERT.st === 'now'", 20): pic('지금'); press('flare', 'g'); p.wait(150); pic('뿌린 뒤')
        print('플레어', p.ev("JSON.stringify(fight.events.filter(e => e.k === 'flare' && e.by === 'me').map(e => ({ t: +e.t.toFixed(1), 때맞춤: !!e.key })))"))
    elif kind == 'msl':
        p.start(pair, start='behind', alt=3500, seed=11); p.ev('GRIP.S.chase = 2; GRIP.S.of = fight.foe; 0'); p.wait(300)
        p.ahead(12, 620, 228); p.wait(60); pic('누르기 전'); p.ahead(12, 620, 228); x, y = p.at('msl')[:2]; p.down(9, x, y) if p.touch else p.g.keyboard.down('f'); pic('누른 뒤'); p.up(9) if p.touch else p.g.keyboard.up('f'); soon('fight.me.msl.n < 2'); pic('발사')
        p.ahead(2, 2600, 245); soon('fight.me.msl.on && cue.ok !== 2'); pic('락온'); p.ahead(2, 900, 215); soon('fight.me.msl.on && cue.ok === 2'); pic('지금')      # 「지금」は、当たるかを前もって飛ばしてみて決まるので、同じ場所でも出たり消えたりする
        p.ev('Object.assign(fight.me.msl, { lock: 0, on: false, rest: .3, dazed: fight.t }); askMissile(); 0'); p.wait(50); pic('플레어로 풀림')
        p.ev('GRIP.S.chase = 0; 0'); p.ahead(30, 900, 228, 80); p.ev('askMissile(); 0'); p.wait(150); pic('너무 옆'); soon('once.msl <= 0'); pic('그만둠'); p.ev('fight.me.msl.n = 0; askMissile(); 0'); p.wait(120); pic('다 씀')
    elif kind == 'quiet':
        p.ev("MEET.own.duo = 0; MEET.open(); 0"); p.wait(2500); p.ev("$('mtSpar').click(); 0"); p.until("$('meet').classList.contains('ride') && !PICKUI.busy", 90000); p.ev("$('mtGo').click(); 0"); p.until("mode === 'fight' && !!fight?.net", 120000); p.ev('fight.me.hp = 100; setInterval(() => { if (fight && mode === "fight") { fight.me.hp = 100; fight.me.fire = 0; } }, 80); window.__draw = renderer.render; renderer.render = () => {}; 0')
        print('기종', p.ev('[fight.me.type, fight.foe.type]'), '못 쏘는 시간이 끝나는 때', p.ev('fight.quiet'))
        for T in (4, 13.5, 18.5): p.until(f"!fight || mode !== 'fight' || fight.t > {T}", 120000); p.ev('renderer.render = __draw; dirty = true; 0'); p.wait(400); press('msl', 'f'); p.wait(60); pic(f'{T}초에 누름'); p.ev('renderer.render = () => {}; 0')
    else: sys.exit(__doc__)
    print('그림', sheet(I, f"{OUT}arms_{kind}_{w}_{o['lang'][:2]}.jpg", cols=3)); sys.exit(result(p.errs))
