
import warnings;warnings.filterwarnings('ignore')
import json, pickle, numpy as np, collections
from shapely.geometry import shape, LineString, Point, Polygon, MultiPolygon, MultiLineString, box
from shapely.ops import unary_union, transform as stransform
from shapely.strtree import STRtree
from pyproj import Transformer
from scipy.spatial import cKDTree
T2U=Transformer.from_crs(4326,32643,always_xy=True); U2T=Transformer.from_crs(32643,4326,always_xy=True)
ll2u=lambda g: stransform(lambda x,y,z=None:T2U.transform(x,y),g)
u2ll=lambda g: stransform(lambda x,y,z=None:U2T.transform(x,y),g)
V=pickle.load(open('data/vill.pkl','rb'))
pre=json.load(open('data/villages.json'))
# village polygons from gat union
VP={}
for r in pre:
    polys=[Polygon([T2U.transform(p[1],p[0]) for p in g[1][0]]).buffer(0) for g in r['gats']]
    VP[r['v']]=unary_union([p.buffer(3) for p in polys]).buffer(-3)
for k,v in VP.items(): print(k,'ha',round(v.area/1e4))
AOI=unary_union(list(VP.values())).buffer(1500); AOIb=AOI.envelope
def clip(g):
    g=g.intersection(AOI); return g
def P2ll(g,dec=6):  # polygon/multipolygon UTM -> [[ [lat,lng]... ]] list of outer rings (+holes as separate? keep outer only)
    if g.is_empty: return []
    gs=[g] if g.geom_type=='Polygon' else [x for x in getattr(g,'geoms',[]) if x.geom_type=='Polygon']
    out=[]
    for p in gs:
        p=p.simplify(1.5)
        if p.is_empty or p.area<50: continue
        rings=[p.exterior]+list(p.interiors)
        rr=[]
        for ring in rings:
            lo,la=U2T.transform(*np.array(ring.coords).T); rr.append([[round(b,dec),round(c,dec)] for b,c in zip(la,lo)])
        out.append(rr)
    return out
def L2ll(g,dec=6,simp=1.0):
    if g.is_empty: return []
    gs=[g] if g.geom_type=='LineString' else list(getattr(g,'geoms',[]))
    out=[]
    for l in gs:
        if l.geom_type!='LineString': continue
        l=l.simplify(simp)
        lo,la=U2T.transform(*np.array(l.coords).T); out.append([[round(b,dec),round(c,dec)] for b,c in zip(la,lo)])
    return out
D={'L':{},'Z':{},'labels':[]}
# ---- village DXF lines
for key,lays in [('vbound',('V_BOUND_LINE',)),('vroad',('POLY_ROAD',)),('vcart',('LINE_CARTTRACK','LINE_FOOTPATH')),('vwater',('LINE_WATER',)),('vriver',('POLY_WATER',))]:
    acc=[]
    for v in V.values():
        for L in lays:
            for P in v['lay'].get(L,[]): acc.append([[round(p[1],6),round(p[0],6)] for p in P])
    D['L'][key]=acc
# ---- official roads (MMI)
mmi=json.load(open('data/mmi_roads.json'))['features']
CLS={'CGQ':'NH','NGQ':'NH','NHY':'NH','SHY':'SH','DHY':'MDR','RDA':'ODR','RDB':'VR'}
roads=[];nhsh=[]
for f in mmi:
    p=f['properties'];c=CLS.get(p.get('FTR_CRY'),'VR');ref=(p.get('ROUTE_NO') or '').strip()
    g=ll2u(shape(f['geometry'])).intersection(AOI)
    if g.is_empty: continue
    roads.append({'c':c,'r':ref,'n':(p.get('ROAD_NME') or '').strip(),'g':L2ll(g,simp=2)})
    if c in('NH','SH'): nhsh.append(g)
D['L']['roads']=roads
print('roads',collections.Counter(r['c'] for r in roads))
# ---- OSM
osm=json.load(open('data/osm_full.json'))
rivers=[];streams=[];power=[];subs=[];rail=[];ind=[];water=[];riverlines=[]
for t,pts in osm:
    if t.get('power')=='substation':
        lo,la=pts[0][1],pts[0][0]
        if len(pts)>2: c=Polygon([(p[1],p[0]) for p in pts]).centroid; lo,la=c.x,c.y
        subs.append({'n':t.get('name',''),'v':t.get('voltage',''),'p':[round(la,6),round(lo,6)]});continue
    g=LineString([T2U.transform(p[1],p[0]) for p in pts]) if len(pts)>1 else None
    if g is None: continue
    if t.get('waterway') in('river','stream','canal','drain'):
        gi=g.intersection(AOI)
        if gi.is_empty: continue
        (rivers if t['waterway']=='river' else streams).append({'n':t.get('name',''),'w':t['waterway'],'g':L2ll(gi)})
        if t.get('name')=='Panchganga': riverlines.append(g)
    elif t.get('power') in('line','minor_line'):
        kv=max([int(x) for x in t.get('voltage','0').split() if x.isdigit()] or [0])//1000
        gi=g.intersection(AOI.buffer(1500))
        if gi.is_empty: continue
        power.append({'n':t.get('name',''),'kv':kv,'o':t.get('operator',''),'g':L2ll(gi),'_u':gi})
    elif t.get('railway')=='rail':
        gi=g.intersection(AOI.buffer(1500))
        if not gi.is_empty: rail.append(gi)
    elif t.get('landuse')=='industrial' and len(pts)>3:
        pg=Polygon(g.coords).buffer(0).intersection(AOI)
        if not pg.is_empty: ind.append((t.get('name',''),pg))
    elif t.get('natural')=='water' and len(pts)>3:
        pg=Polygon(g.coords).buffer(0).intersection(AOI)
        if not pg.is_empty: water.append(pg)
D['L']['rivers']=rivers;D['L']['streams']=streams
D['L']['power']=[{k:v for k,v in p.items() if k!='_u'} for p in power];D['L']['subs']=subs;D['L']['rail']=[c for g in rail for c in L2ll(g)]
print('power',collections.Counter(p['kv'] for p in power),'subs',len(subs),'rail',len(rail),'ind',len(ind),'rivers',len(rivers),'streams',len(streams))
# ---- LULC
lulc=json.load(open('data/lulc.geojson'))['features']
forest=[];builtU=[];builtR=[];mining=[]
for f in lulc:
    g=ll2u(shape(f['geometry'])).buffer(0).intersection(AOI); d1,d2=f['properties'].get('DESCR_1'),f['properties'].get('DESCR_2')
    if g.is_empty: continue
    if d1=='Forest': forest.append(g)
    elif d1=='Built-up' and d2=='Urban': builtU.append(g)
    elif d1=='Built-up' and d2=='Mining': mining.append(g)
    elif d1=='Built-up': builtR.append(g)
# ---- zones
Z={}
import cv2 as _cv
banks=[LineString([T2U.transform(q[0],q[1]) for q in P]) for v in V.values() for P in v['lay'].get('POLY_WATER',[]) if len(P)>1]
bx0,by0,bx1,by1=AOI.bounds;rs=3;BW=int((bx1-bx0)/rs)+1;BH=int((by1-by0)/rs)+1
bm=np.zeros((BH,BW),np.uint8)
for l in banks:
    c=np.array(l.coords);P=np.stack([(c[:,0]-bx0)/rs,(by1-c[:,1])/rs],1).astype(np.int32);_cv.polylines(bm,[P],False,255,2)
n,lab=_cv.connectedComponents((bm==0).astype(np.uint8),connectivity=4)
cl=unary_union(riverlines)
cand=set()
for d_ in np.arange(0,cl.length,40):
    p=cl.interpolate(d_);j=int((p.x-bx0)/rs);i=int((by1-p.y)/rs)
    if 0<=i<BH and 0<=j<BW and lab[i,j]>0: cand.add(lab[i,j])
parts=[]
for c in cand:
    m=(lab==c).astype(np.uint8);A=m.sum()*rs*rs
    cs,_=_cv.findContours(m,_cv.RETR_EXTERNAL,_cv.CHAIN_APPROX_SIMPLE)
    for cc in cs:
        if len(cc)<4: continue
        pg=Polygon([(bx0+rs*x,by1-rs*y) for x,y in cc[:,0,:]]).buffer(0)
        if pg.area>2000 and pg.area/pg.length<70: parts.append(pg)
print('riverbed parts',len(parts),[round(p.area/1e4,1) for p in parts][:10])
_pl=unary_union(riverlines).buffer(300);banks=[l for l in banks if l.intersection(_pl).length>0.6*l.length]
print('panchganga banks',len(banks))
riverpoly=unary_union([l.buffer(1) for l in banks]).buffer(75).buffer(-71).intersection(AOI)
if riverpoly.is_empty: riverpoly=unary_union([l.buffer(35) for l in riverlines]).intersection(AOI)
gao=unary_union([g for v in V.values() for g in v['gao']])
Z['forest']=unary_union(forest)
Z['built']=unary_union(builtU+builtR+[gao])
Z['gaothan']=gao
Z['mining']=unary_union(mining)
Z['hill']=unary_union([h.buffer(0) for v in V.values() for h in v['hill']])
Z['water50']=riverpoly.buffer(50).difference(riverpoly).intersection(AOI)
Z['riverbed']=riverpoly
shiye=VP['Shiye'];bav=VP['Kasaba Bavada']
shg=unary_union([g for g in V['Shiye']['gao']])
Z['yellow']=shg.buffer(200).difference(shg).intersection(shiye)
Z['kmc']=bav
nh=unary_union(nhsh)
Z['bl40']=nh.buffer(40).intersection(AOI)
Z['cl75']=nh.buffer(75).difference(nh.buffer(40)).intersection(AOI)
ROW={400:52,220:35,132:27,110:22,66:18,33:15}
Z['powrow']=unary_union([p['_u'].buffer(ROW.get(p['kv'],15)/2) for p in power]).intersection(AOI) if power else Polygon()
Z['rail30']=unary_union([g.buffer(30) for g in rail]).intersection(AOI) if rail else Polygon()
Z['industrial']=unary_union([g for n,g in ind]) if ind else Polygon()
# flood HAND
dem=pickle.load(open('data/contours.pkl','rb')); z=dem['z'];x0=dem['x0'];y1=dem['y1'];res=dem['res']
H,W=z.shape
rl=unary_union(riverlines)
samp=[rl.interpolate(d) for d in np.arange(0,rl.length,30)] if not rl.is_empty else []
sp=np.array([[p.x,p.y] for p in samp]);
def zat(x,y): i=((y1-y)/res).astype(int);j=((x-x0)/res).astype(int);ok=(i>=0)&(i<H)&(j>=0)&(j<W);o=np.full(len(x),np.nan);o[ok]=z[i[ok],j[ok]];return o
zs=zat(sp[:,0],sp[:,1])
# water level = rolling min over 15 samples (450 m) along river order
wl=np.array([np.nanmin(zs[max(0,i-7):i+8]) for i in range(len(zs))])
tree=cKDTree(sp)
xs=x0+res*(np.arange(W)+.5);ys=y1-res*(np.arange(H)+.5);XX,YY=np.meshgrid(xs,ys)
d,ix=tree.query(np.stack([XX.ravel(),YY.ravel()],1),distance_upper_bound=3000)
ok=np.isfinite(d);hand=np.full(XX.size,np.nan);hand[ok]=z.ravel()[ok]-wl[ix[ok]];hand=hand.reshape(H,W)
import cv2
from shapely.geometry import shape as shp
def mask2poly(m):
    cs,_=cv2.findContours(m.astype(np.uint8),cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_SIMPLE);ps=[]
    for c in cs:
        if len(c)<4: continue
        c=c[:,0,:];ps.append(Polygon([(x0+res*(j+.5),y1-res*(i+.5)) for j,i in c]).buffer(0))
    return unary_union(ps)
f5=mask2poly(np.nan_to_num(hand,nan=99)<=5);f10=mask2poly(np.nan_to_num(hand,nan=99)<=10)
Z['flood5']=f5.intersection(AOI).difference(riverpoly)
Z['flood10']=f10.difference(f5).intersection(AOI).difference(riverpoly)
print('river WL range',np.nanmin(wl),np.nanmax(wl))
excl=unary_union([Z[k] for k in('built','forest','hill','water50','riverbed','yellow','mining','industrial')])
Z['green']=shiye.difference(excl)
for k,g in Z.items(): print(k,round(g.area/1e4,1),'ha')
D['Z']={k:P2ll(g) for k,g in Z.items()}
D['ind']=[n for n,g in ind]
# contours
ct=pickle.load(open('data/contours.pkl','rb'))['lines']
C=[]
for lv,c in ct:
    g=LineString(c).intersection(AOI)
    for l in L2ll(g,simp=2): C.append([int(lv),l])
D['C']=C
# labels
for name,poly in VP.items():
    c=poly.representative_point();lo,la=U2T.transform(c.x,c.y);D['labels'].append([name,round(la,6),round(lo,6)])
D['wl']=[float(np.nanmin(wl)),float(np.nanmax(wl))]
json.dump(D,open('data/layers_D2.json','w'),ensure_ascii=False,separators=(',',':'))
pickle.dump({'Z':Z,'VP':VP,'nh':nh,'power':power,'rail':rail,'riverlines':riverlines,'roads':roads},open('data/zones.pkl','wb'))
import os;print('D2 KB',os.path.getsize('data/layers_D2.json')//1024)
