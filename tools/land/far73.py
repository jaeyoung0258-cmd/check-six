"""먼 그림(333m 한 칸)은 겹쳐 둔 작은 판에서 읽는다. 본디 크기로 읽으면 너무 오래 걸린다"""
import sys; sys.path.insert(0,'/tmp/r/src'); from realm import *; import concurrent.futures as cf, rasterio
from rasterio.warp import reproject, Resampling
G=grids(LAND['des'])['f']; q=SEASON['des_oct']
def take(src,lv,nodata):
    out=np.full((G.n,G.n),np.nan,np.float32)
    try:
        with rasterio.open(src,overview_level=lv) as f: reproject(rasterio.band(f,1),out,dst_transform=G.t,dst_crs=G.crs,resampling=Resampling.average,src_nodata=nodata,dst_nodata=np.nan,init_dest_nodata=True)
    except Exception as e: print('x',src[-60:],str(e)[:80])
    return out
def merge(L):
    o=None
    for a in L: o=a if o is None else np.where(np.isnan(o),a,o)
    return o
what=sys.argv[1]
if what=='dem':
    W_,S_,E_,N_=G.b; T=[(la,lo) for la in range(math.floor(S_),math.floor(N_)+1) for lo in range(math.floor(W_),math.floor(E_)+1)]; u=lambda la,lo:f'/vsicurl/https://copernicus-dem-30m.s3.amazonaws.com/Copernicus_DSM_COG_10_N{la:02d}_00_E{lo:03d}_00_DEM/Copernicus_DSM_COG_10_N{la:02d}_00_E{lo:03d}_00_DEM.tif'
    with cf.ThreadPoolExecutor(6) as ex: R=list(ex.map(lambda t:take(u(*t),2,None),T))
    f=np.nan_to_num(merge(R),nan=0.); np.save('/tmp/r/cache/des_demf.npy',f.astype(np.float32)); print('dem',f.shape,f.min(),f.max(),len(T))
else:
    B={'red':('B04',3),'green':('B03',3),'blue':('B02',3),'nir':('B08',3),'swir':('B11',2)}
    for n in what.split(','):
        b,lv=B[n]
        with cf.ThreadPoolExecutor(6) as ex: R=list(ex.map(lambda i:take(base(i)+b+'.tif',lv,0),q['id'].split('+')))
        o=merge(R)/1e4; np.save(f'/tmp/r/cache/des_oct_f_{n}.npy',o.astype(np.float32)); print(n,np.nanpercentile(o,[1,25,50,75,99]).round(3),'없는 데',np.isnan(o).mean().round(3),flush=True)
