from realm import *
def deshade(A, H, c, Hf, az, el):
    """사진에 찍힌 해와 그늘을 걷어 내고 땅빛만 남긴다"""
    n = A['red'].shape[0]; k = n // H.shape[0]; h = zoom(H, k, order=3) if k > 1 else H; h = h[:n, :n]; c_ = c / k; S = LAST; a, e = math.radians(az), math.radians(el); s = (math.sin(a) * math.cos(e), math.sin(e), -math.cos(a) * math.cos(e)); nx, ny, nz = normals(h / S['VZ'], c_ / S['S']); cs = nx * s[0] + ny * s[1] + nz * s[2]
    ch = math.hypot(s[0], s[2]); T = horizon(H / S['VZ'] * S['S'], c, Hf / S['VZ'] * S['S'], FP, s[0] / ch, s[2] / ch, 15000.); V = zoom(np.clip((math.tan(e) - T) / .05 + .5, 0, 1), k, order=1)[:n, :n] if k > 1 else np.clip((math.tan(e) - T) / .05 + .5, 0, 1); dif = {'red': .10, 'green': .14, 'blue': .21, 'nir': .06, 'swir': .03}; O = {}
    for b in A: d = dif[b]; il = (np.clip(cs, 0, 1) * V + d * (.5 + .5 * ny) + .05) / (s[1] + d); O[b] = np.nan_to_num(A[b]) / np.maximum(il, .16)
    return O, cs, V, h
def stat(O, m): return {k: np.round(np.nanpercentile(v[m], [5, 25, 50, 75, 95]), 2).tolist() for k, v in O.items()}
if __name__ == '__main__':
    import realm; q = SEASON['east_win']; LAST = LAND['east']; globals()['LAST'] = LAST; G, h, f = heights('east'); A, F = pictures('east_win'); O, cs, V, hh = deshade(A, h, CP, f, 164, 27); land = hh > 2
    print(stat(O, land)); ns = (O['green'] - O['swir']) / (O['green'] + O['swir'] + 1e-3); nv = (O['nir'] - O['red']) / (O['nir'] + O['red'] + 1e-3); print('ndsi', np.round(np.percentile(ns[land], [5, 25, 50, 75, 95]), 2), 'ndvi', np.round(np.percentile(nv[land], [5, 25, 50, 75, 95]), 2))
    im = np.stack([O['red'], O['green'], O['blue']], -1); P = [im / 1.0, np.repeat((ns[..., None] * .5 + .5), 3, -1), np.repeat((nv[..., None] + .2), 3, -1), np.repeat(V[..., None] * np.clip(cs, 0, 1)[..., None], 3, -1)]
    S = np.concatenate([np.concatenate([P[0], P[1]], 1), np.concatenate([P[2], P[3]], 1)], 0); Image.fromarray((np.clip(S, 0, 1) ** (1 / 2.0) * 255).astype(np.uint8)).resize((1800, 1800), Image.LANCZOS).save('/home/claude/work/out/r_alb.jpg', quality=88)
