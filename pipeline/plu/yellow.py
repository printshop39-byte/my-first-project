import pickle,numpy as np,json,warnings;warnings.filterwarnings('ignore')
from shapely.geometry import Polygon,Point
from shapely.ops import unary_union
from shapely import union_all
from pyproj import Transformer
T=Transformer.from_crs(4326,32643,always_xy=True);U2T=Transformer.from_crs(32643,4326,always_xy=True)
Z,st=pickle.load(open('zones_ll.pkl','rb'))
def U(k):
    ps=[]
    for pg in Z.get(k,[]):
        R=[[T.transform(p[1],p[0]) for p in r] for r in pg]
        ps.append(Polygon(R[0],R[1:]).buffer(0))
    return union_all(ps) if ps else Polygon()
gao=U('gaothan');muni=U('municipal');excl=union_all([U(k) for k in ('forest','water','tanks','river','wildlife')]);rp=U('regpark')
print('gaothan km2',gao.area/1e6,'muni parts',len(getattr(muni,'geoms',[muni])))
# municipal: largest near Kolhapur = corporation
kx,ky=T.transform(74.24,16.70);mps=list(getattr(muni,'geoms',[muni]))
corp=[p for p in mps if p.distance(Point(kx,ky))<3000];council=[p for p in mps if p not in corp]
print('corp',[round(p.area/1e6,1) for p in corp],'councils',[round(p.area/1e6,1) for p in council])
corpU=union_all(corp);counU=union_all(council)
def belt(d):
    b=gao.buffer(d,resolution=8).difference(gao)
    b=b.difference(excl)
    # in Regional Park area restrict to 200 m
    if d>200: b=b.difference(rp.difference(gao.buffer(200,resolution=8)))
    return b.difference(muni)
Y={'yellow500':belt(500),'yellow1500':belt(1500).difference(gao.buffer(500,resolution=8)),'corp2km':corpU.buffer(2000,resolution=8).difference(corpU).difference(excl),'coun1km':counU.buffer(1000,resolution=8).difference(counU).difference(excl)}
def tolist(g,tol=10):
    g=g.simplify(tol,preserve_topology=True);out=[]
    for p in ([g] if g.geom_type=='Polygon' else [x for x in getattr(g,'geoms',[]) if x.geom_type=='Polygon']):
        if p.area<500: continue
        rr=[]
        for ring in [p.exterior]+list(p.interiors):
            c=np.array(ring.coords);lo,la=U2T.transform(c[:,0],c[:,1]);rr.append(np.round(np.stack([la,lo],1),5).tolist())
        out.append(rr)
    return out
YL={k:tolist(v) for k,v in Y.items()}
for k,v in Y.items(): print(k,round(v.area/1e6,1),'km2',len(YL[k]))
pickle.dump((YL,{k:round(v.area/1e6,1) for k,v in Y.items()}),open('yellow_ll.pkl','wb'))
