"""軽い版がエラーなしで開くかを見る。?log(日誌編)  ?portal(ポータルに出す版)  ?1950(1950年代編)
  python3 slim.py
  この3つは一部のファイルを読み込まない(index.html の FULL_ONLY など)。そこにしかない名前を共通のファイルで使うと、ふつうの版では動くのに、ここだけ落ちる。共通のファイルを直したら走らせる
  日誌編とポータル版は、最初の章を 60 秒ぶん早送りして、飛び続けているかも見る。1950年代編の中身は fifty/ の道具で見る"""
from pad import *
for q in ('?log', '?portal', '?1950'):
    with Pad(844, 390, q=q) as p:
        p.wait(4000); print(q, p.ev('({ TALE, LITE, FIFTY, mode })'))
        if q != '?1950': a = p.ev("(() => { window.requestAnimationFrame = () => 0; POWER.draw = () => {}; const t = fight ? fight.now : -1; for (let i = 0; i < 1800; i++) { beat(lastT + 1000 / 30); if (fight?.me) fight.me.hp = 100; } return [mode, +((fight ? fight.now : -1) - t).toFixed(1)]; })()"); ok(a[0] == 'fight' and a[1] > 5, f'{q} 첫 장이 이어짐', a)
        ok(not p.errs, f'{q} 오류 없이 뜸', p.errs[:3])
sys.exit(result())
