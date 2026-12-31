import json, sys, urllib.request
def find(bbox, t0, t1, cc=5, n=60):
    b = json.dumps({'collections': ['sentinel-2-l2a'], 'bbox': bbox, 'datetime': f'{t0}T00:00:00Z/{t1}T23:59:59Z', 'query': {'eo:cloud_cover': {'lt': cc}}, 'limit': n, 'sortby': [{'field': 'properties.eo:cloud_cover', 'direction': 'asc'}]}).encode()
    r = urllib.request.Request('https://earth-search.aws.element84.com/v1/search', b, {'Content-Type': 'application/json'}); return json.load(urllib.request.urlopen(r, timeout=90))['features']
if __name__ == '__main__':
    R = {'east': [128.45, 38.0, 128.75, 38.22], 'nak': [128.3, 35.4, 128.55, 35.62], 'sun': [125.9, 38.9, 126.2, 39.1]}
    Q = {'east': [('snow', y, m) for y in range(2017, 2026) for m in ('01', '02')] + [('jun', y, '06') for y in range(2017, 2026)] + [('oct', y, '10') for y in range(2017, 2026)] + [('aug', y, '08') for y in range(2017, 2026)], 'nak': [('apr', y, '04') for y in range(2017, 2026)] + [('jul', y, m) for y in range(2017, 2026) for m in ('07', '08')], 'sun': [('jan', y, m) for y in range(2017, 2026) for m in ('01', '02')]}
    for k in Q:
        for tag, y, m in Q[k]:
            try: F = find(R[k], f'{y}-{m}-01', f'{y}-{m}-{"28" if m == "02" else "30"}', 8)
            except Exception as e: print(k, tag, y, m, 'x', e); continue
            for f in F[:4]: p = f['properties']; print(k, tag, f['id'], 'cloud', round(p['eo:cloud_cover'], 1), 'nodata', round(p.get('s2:nodata_pixel_percentage', 0)), 'snow', round(p.get('s2:snow_ice_percentage', 0), 1), 'sun', round(p['view:sun_azimuth']), round(p['view:sun_elevation']), flush=True)
