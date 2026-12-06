import json, urllib.request, urllib.parse, numpy as np, cv2, io, sys, concurrent.futures as cf
layer=sys.argv[1]; out=sys.argv[2]
import os
X0,Y0,X1,Y1=[float(v) for v in os.environ.get("BBOX","74.225,16.005,74.315,16.105").split(",")]
W,H=1800,1800
u='https://bhuvan-vec1.nrsc.gov.in/bhuvan/wms?'+urllib.parse.urlencode(dict(service='WMS',version='1.1.1',request='GetMap',layers=layer,styles='',srs='EPSG:4326',bbox=f'{X0},{Y0},{X1},{Y1}',width=W,height=H,format='image/png',transparent='true'))
img=cv2.imdecode(np.frombuffer(urllib.request.urlopen(u,timeout=120).read(),np.uint8),cv2.IMREAD_UNCHANGED)
alpha=img[:,:,3]>40
n,lab,st,cen=cv2.connectedComponentsWithStats(alpha.astype(np.uint8),8)
pts=[]
G=int(os.environ.get('GRID','0'))
if G:
    ys,xs=np.nonzero(alpha); seen=set()
    for x,y in zip(xs,ys):
        k=(x//G,y//G)
        if k not in seen: seen.add(k); pts.append((x,y))
else:
  for i in range(1,n):
    if st[i,4]<6: continue
    ys,xs=np.nonzero(lab==i); k=len(xs)//2; pts.append((xs[k],ys[k]))
print(layer,'blobs',len(pts))
def gfi(p):
    x,y=p; lon=X0+(x+.5)/W*(X1-X0); lat=Y1-(y+.5)/H*(Y1-Y0); d=0.0005
    q=dict(service='WMS',version='1.1.1',request='GetFeatureInfo',layers=layer,query_layers=layer,styles='',srs='EPSG:4326',bbox=f'{lon-d},{lat-d},{lon+d},{lat+d}',width=21,height=21,x=10,y=10,info_format='application/json',feature_count=10)
    try: return json.loads(urllib.request.urlopen('https://bhuvan-vec1.nrsc.gov.in/bhuvan/wms?'+urllib.parse.urlencode(q),timeout=90).read()).get('features',[])
    except Exception as e: return []
F={}
with cf.ThreadPoolExecutor(8) as ex:
    for fs in ex.map(gfi,pts):
        for f in fs: F[f['id']]=f
print('features',len(F))
json.dump({'type':'FeatureCollection','features':list(F.values())},open(out,'w'))
from collections import Counter; print(Counter((f['properties'].get('DESCR_1'),f['properties'].get('DESCR_2')) for f in F.values()))
