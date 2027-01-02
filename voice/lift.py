"""エンジンに埋もれる行だけ、無線をかけた後の wav を少し大きくする。  lift.py 元の入れ物 先の入れ物
hear.py(ゲームの中を実際の速さで録って、声と後ろの音の差を測る)で 7 dB より小さかった行と、その続きの行"""
import sys, os, wave, shutil, numpy as np
G = {'r515': 2.5, 'r721': 3.0, 'r722': 2.5, 'r723': 2.5, 'r724': 3.0, 'r725': 3.0, 'r726': 2.2, 'r727': 2.2, 'r808': 2.5}      # dB
src, dst = sys.argv[1:3]
for i, g in G.items():
    w = wave.open(f'{src}/{i}.wav'); P = w.getparams(); a = np.frombuffer(w.readframes(P.nframes), dtype=np.int16).astype(np.float32) / 32768; w.close()
    b = a * 10 ** (g / 20); b = np.where(abs(b) > .7, np.sign(b) * (.7 + .16 * np.tanh((abs(b) - .7) / .16)), b)      # 山の頭だけ丸める
    o = wave.open(f'{dst}/{i}.wav', 'wb'); o.setparams(P); o.writeframes((np.clip(b, -1, 1) * 32767).astype(np.int16).tobytes()); o.close(); print(i, g)
