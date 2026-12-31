import rasterio, numpy as np, os, sys, math
from rasterio.warp import reproject, Resampling, transform_bounds
from rasterio.transform import from_origin
from rasterio.windows import from_bounds
os.environ.setdefault('GDAL_DISABLE_READDIR_ON_OPEN', 'EMPTY_DIR'); os.environ.setdefault('CPL_VSIL_CURL_ALLOWED_EXTENSIONS', '.tif'); os.environ.setdefault('GDAL_HTTP_MAX_RETRY', '4'); os.environ.setdefault('GDAL_HTTP_RETRY_DELAY', '2'); os.environ.setdefault('VSI_CACHE', 'TRUE')
def base(id): _, t, d, *_ = id.split('_'); return f'/vsicurl/https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/{t[:2]}/{t[2]}/{t[3:]}/{d[:4]}/{int(d[4:6])}/{id}/'
def peek(id, bbox, px=700):      # 미리 보기. bbox = 서 남 동 북
    with rasterio.open(base(id) + 'TCI.tif') as s:
        b = transform_bounds('EPSG:4326', s.crs, *bbox); w = from_bounds(*b, s.transform); k = max(w.width, w.height) / px; return s.read(window=w, out_shape=(3, int(w.height / k), int(w.width / k)), boundless=True, fill_value=0).transpose(1, 2, 0)
class Grid:      # 가운데(위도 경도)에서 동서 남북으로 half m, px m. 북이 위
    def __init__(s, lat, lon, half, px): s.crs = rasterio.crs.CRS.from_proj4(f'+proj=tmerc +lat_0={lat} +lon_0={lon} +k=1 +x_0=0 +y_0=0 +datum=WGS84 +units=m'); s.n = int(round(2 * half / px)); s.px = px; s.half = half; s.t = from_origin(-half, half, px, px); s.b = transform_bounds(s.crs, 'EPSG:4326', -half, -half, half, half)
    def take(s, src, how=Resampling.bilinear, band=1, dtype=np.float32, nodata=None):
        out = np.full((s.n, s.n), np.nan, np.float32)
        with rasterio.open(src) as f: reproject(rasterio.band(f, band), out, dst_transform=s.t, dst_crs=s.crs, resampling=how, src_nodata=nodata, dst_nodata=np.nan, init_dest_nodata=True, num_threads=2)
        return out
def bands(id, G, names=('red', 'green', 'blue', 'nir'), how=Resampling.average):
    F = {'red': 'B04', 'green': 'B03', 'blue': 'B02', 'nir': 'B08', 'swir': 'B11'}; return {n: G.take(base(id) + F[n] + '.tif', how, nodata=0) / 1e4 for n in names}
def dem(G, how=Resampling.bilinear):
    W, S, E, N = G.b; out = np.full((G.n, G.n), np.nan, np.float32); d = '/home/claude/work/dem/'
    for la in range(math.floor(S), math.floor(N) + 1):
        for lo in range(math.floor(W), math.floor(E) + 1):
            f = f'{d}N{la:02d}_00_E{lo:03d}.tif'
            if not os.path.exists(f):
                os.system(f'curl -s -f -m 300 -o {f} "https://copernicus-dem-30m.s3.amazonaws.com/Copernicus_DSM_COG_10_N{la:02d}_00_E{lo:03d}_00_DEM/Copernicus_DSM_COG_10_N{la:02d}_00_E{lo:03d}_00_DEM.tif"')
                if not os.path.exists(f) or os.path.getsize(f) < 1000: open(f + '.none', 'w').write('sea'); os.path.exists(f) and os.remove(f); print('바다', la, lo); continue
            q = G.take(f, how); out = np.where(np.isnan(out), q, out)
    return np.nan_to_num(out, nan=0.)
