"""게임에서 떠 온 하늘(skycap.py)을 블렌더의 빛으로. 밝기의 단위가 게임과 같아서, 구운 판을 그대로 게임에 놓을 수 있다"""
from kit import *
CAP = '/home/claude/work/out/sky_%s.npz'
def equi(name, turn=True, w=1536, h=768):      # 정육면체 여섯 장 -> 펼친 한 장. turn: 집 좌표(앞이 서쪽)로 돌린다. (왼쪽, 앞)의 두 방향을 주면 그 좌표로
    q = np.load(CAP % name); F = q['faces']; n = F.shape[1]; u, v = np.meshgrid((np.arange(w) + .5) / w, (np.arange(h) + .5) / h); ph = (.5 - u) * 2 * math.pi; th = math.pi * (1 - v); bx, by, bz = np.cos(ph) * np.sin(th), np.sin(ph) * np.sin(th), np.cos(th); x, y, z = bx, bz, -by; D = (x[..., None] * np.array(turn[0]) + y[..., None] * np.array([0, 1., 0]) + z[..., None] * np.array(turn[1])) if isinstance(turn, tuple) else np.stack([-z, y, x], -1) if turn else np.stack([x, y, z], -1); out = np.zeros((h, w, 3), np.float32); got = np.zeros((h, w), bool)
    for i in range(6):
        m = q['cams'][i].reshape(4, 4).T[:3, :3]; pr = q['pr'][i].reshape(4, 4).T; c = D @ m; k = -c[..., 2]; ok = (k > 1e-6) & ~got; a = c[..., 0] / np.maximum(k, 1e-6) * pr[0, 0]; b = c[..., 1] / np.maximum(k, 1e-6) * pr[1, 1]; ok &= (np.abs(a) <= 1.0005) & (np.abs(b) <= 1.0005); X = np.clip((a + 1) / 2 * n - .5, 0, n - 1.001); Y = np.clip((b + 1) / 2 * n - .5, 0, n - 1.001); i0, j0 = X.astype(int), Y.astype(int); fx, fy = (X - i0)[..., None], (Y - j0)[..., None]; g = F[i][..., :3]; s = (g[j0, i0] * (1 - fx) + g[j0, i0 + 1] * fx) * (1 - fy) + (g[j0 + 1, i0] * (1 - fx) + g[j0 + 1, i0 + 1] * fx) * fy; out[ok] = s[ok]; got |= ok
    S = q['sun'] / np.linalg.norm(q['sun']); c = D @ S; ring = (c > math.cos(math.radians(6.5))) & (c < math.cos(math.radians(4.6))); near = c > math.cos(math.radians(4.6))
    if ring.any(): out[near] = np.minimum(out[near], out[ring].mean(0) * 1.15)
    return np.nan_to_num(np.clip(out, 0, 60)), q
def world(name, turn=True, sun_ang=.9, k_sun=1., k_sky=1., low=None):
    E, q = equi(name, turn); h, w = E.shape[:2]; im = bpy.data.images.new('sky_' + name, w, h, float_buffer=True, alpha=False); im.colorspace_settings.name = 'Non-Color'; px = np.ones((h, w, 4), np.float32); px[..., :3] = E * k_sky; im.pixels.foreach_set(px.ravel()); im.update(); W = bpy.data.worlds.new('w'); bpy.context.scene.world = W; W.use_nodes = True; t = W.node_tree; bg = t.nodes['Background']; e = t.nodes.new('ShaderNodeTexEnvironment'); e.image = im; t.links.new(e.outputs[0], bg.inputs[0]); bg.inputs[1].default_value = 1.; W.cycles.sampling_method = 'MANUAL'; W.cycles.sample_map_resolution = 512
    S = q['sun'] / np.linalg.norm(q['sun']); d = np.array([S.dot(turn[0]), S[1], S.dot(turn[1])]) if isinstance(turn, tuple) else np.array([S[2], S[1], -S[0]]) if turn else S; el = math.degrees(math.asin(d[1])); c = q['sunE'] * k_sun; p = float(c.max()); print('해', [round(float(v), 3) for v in d], round(el, 1), '세기', c.round(2), '하늘', q['skyE'].round(3), flush=True)
    if p > 1e-3 and el > -1: sun((d[0], d[2]), max(el, .3), p, sun_ang, tuple(c / p))
    return d, q
def test():      # 밝기 단위 확인
    fresh(32, 64, 64); m = Mat('a', (.8, .8, .8), 1., 0); mesh('p', [[-5, 0, -5], [5, 0, -5], [5, 0, 5], [-5, 0, 5]], [[0, 3, 2, 1]], m); sun((0, 1), 90, 1., .5, (1, 1, 1)); W = bpy.data.worlds.new('w'); bpy.context.scene.world = W; W.use_nodes = True; W.node_tree.nodes['Background'].inputs[1].default_value = 0; camera((0, 4, -.01), 0, -math.pi / 2 + .001, 40, 1); shoot('/home/claude/work/out/calib.exr')
if __name__ == '__main__': test()
