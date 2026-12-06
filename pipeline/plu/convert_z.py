import pickle,numpy as np,json,warnings,collections;warnings.filterwarnings('ignore')
from shapely.geometry import Polygon,LineString,MultiPolygon
from shapely.ops import unary_union
from shapely import make_valid
from pyproj import Transformer
U2T=Transformer.from_crs(32643,4326,always_xy=True)
P=pickle.load(open('plu.pkl','rb'));M=pickle.load(open('global.pkl','rb'))['aff']
A=lambda S:np.hstack([np.asarray(S,float)[:,:2],np.ones((len(S),1))])@M
def polyonly(g):
    if g.geom_type=='Polygon': return [g]
    out=[]
    for x in getattr(g,'geoms',[]): out+=polyonly(x)
    return out
def hpoly(paths):
    g=None
    for p in paths:
        if len(p)<3 or np.asarray(p)[:,0].min()<190000 or np.asarray(p)[:,1].min()<190000: continue
        pg=unary_union(polyonly(make_valid(Polygon(A(p)))))
        if pg.is_empty: continue
        g=pg if g is None else g.symmetric_difference(pg)
    return g
ZL={'HATCH-GAOTHAN':'gaothan','hatch-irrigated':'irrigated','HATCH-FOREST':'forest','Proposed Regional Park':'regpark','HATCH-WWF-BAND':'wwf','hatch-command area':'command',
 'BOUNDARY-MUNCIPAL COUNCIL':'municipal','hatch-industrial':'industrial','HATCH-MIDC-PROPOSED':'midc_prop','HATCH-MIDC- EXISTING':'midc_exist','HATCH-WIL-LIFE':'wildlife','N.P.VERGE':'np_verge',
 'HATCH-water-bodies':'water','tanks_hatch':'tanks','RIVER-HATCH':'river','Slope_20-25_Percent':'slope20','Slope_25-33_Percent':'slope25','Slope_33-100_Percent':'slope33','BOUNDARY-FOREST':'forest_b'}
SIMP={'slope20':12,'slope25':12,'slope33':12}
def tolist(g,tol):
    g=g.simplify(tol,preserve_topology=True);out=[]
    gs=[g] if g.geom_type=='Polygon' else [x for x in getattr(g,'geoms',[]) if x.geom_type=='Polygon']
    for p in gs:
        if p.area<200: continue
        rr=[]
        for ring in [p.exterior]+list(p.interiors):
            c=np.array(ring.coords);lo,la=U2T.transform(c[:,0],c[:,1]);rr.append(np.round(np.stack([la,lo],1),5).tolist())
        out.append(rr)
    return out
Z={};stats={}
for L,k in ZL.items():
    gs=[]
    for g in P.get(L,[]):
        if g[0]=='H':
            h=hpoly(g[1])
            if h is not None and not h.is_empty: gs.append(h)
        elif g[0]=='L' and g[2] and len(g[1])>3 and L in('BOUNDARY-FOREST',):
            gs.append(make_valid(Polygon(A(g[1]))))
    if not gs: continue
    from shapely import union_all
    u=union_all([p for x in gs for p in polyonly(x)],grid_size=0.5)
    Z[k]=tolist(u,SIMP.get(k,5));stats[k]=round(u.area/1e6,1)
    print(k,len(gs),'->',len(Z[k]),'km2',stats[k],flush=True)
pickle.dump((Z,stats),open('zones_ll.pkl','wb'))
