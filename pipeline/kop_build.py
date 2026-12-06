
import warnings;warnings.filterwarnings('ignore')
import json, pickle, numpy as np, ezdxf, logging, collections
logging.disable(logging.WARNING)
from shapely.geometry import shape, LineString, Point, Polygon, MultiPolygon, mapping
from shapely.ops import unary_union, polygonize, transform as stransform
from pyproj import Transformer
T2U = Transformer.from_crs(4326, 32643, always_xy=True)
U2T = Transformer.from_crs(32643, 4326, always_xy=True)
def ll2u(g): return stransform(lambda x, y, z=None: T2U.transform(x, y), g)     # input lon,lat
def u2ll(g): return stransform(lambda x, y, z=None: U2T.transform(x, y), g)

# ---------- village transforms (same maths as the app) ----------
a=6378137; e2=0.0066943799901413165; R=np.pi/180
class Local:
    def __init__(s,lat0,lng0):
        sn=np.sin(lat0*R); w=np.sqrt(1-e2*sn*sn); s.M=a*(1-e2)/w**3; s.Nc=a/w*np.cos(lat0*R); s.lat0=lat0; s.lng0=lng0
    def inv(s,x,y): return s.lat0+y/s.M/R, s.lng0+x/s.Nc/R
DRAW=('POLY_PARCEL','V_BOUND_LINE','POLY_ROAD','LINE_WATER','POLY_WATER','LINE_CARTTRACK','LINE_FOOTPATH')
VILL={'Shiye':'data/shiye.dxf','Kasaba Bavada':'data/bavada.dxf'}  # add more villages here
def dxf_layers(name,f):
    fit=json.load(open(f+'.fit.json')); d=ezdxf.readfile(f); m=d.modelspace(); k=10.0
    ents=[(e.dxf.layer,np.array(list(e.get_points('xy')))[:,:2],e.closed) for e in m.query('LWPOLYLINE')]
    A=np.vstack([p for L,p,c in ents if L in DRAW]); cx=(A[:,0].min()+A[:,0].max())/2; cy=(A[:,1].min()+A[:,1].max())/2
    loc=Local(fit['lat0'],fit['lng0']); th,s,tx,ty=fit['th'],fit['s'],fit['tx'],fit['ty']
    def tr(P):  # dxf mm -> (lon,lat)
        x=(P[:,0]-cx)*k; y=(P[:,1]-cy)*k; c,sn=np.cos(th),np.sin(th)
        X=s*(c*x-sn*y)+tx; Y=s*(sn*x+c*y)+ty; la,lo=loc.inv(X,Y); return np.stack([lo,la],1)
    out=collections.defaultdict(list)
    for L,P,c in ents:
        if c: P=np.vstack([P,P[:1]])
        out[L].append(tr(P))
    texts=[]
    for e in m.query('TEXT'):
        p=e.dxf.align_point if (e.dxf.halign or e.dxf.valign) else e.dxf.insert
        texts.append((e.dxf.layer,e.dxf.text,tr(np.array([[p.x,p.y]]))[0]))
    return out,texts
import subprocess
def kd(t):  # Kruti -> Unicode via node + tool_geo.js
    return subprocess.run(['node','-e',"eval(require('fs').readFileSync('web/src/tool_geo.js','utf8'));process.stdout.write(KD.conv(process.argv[1]))",t],capture_output=True,text=True).stdout

V={}
for name,f in VILL.items():
    lay,texts=dxf_layers(name,f)
    # faces for gaothan detection
    lines=[LineString(ll2u(LineString(P)).coords) for L in lay if not L.startswith('TEXT') and L not in('SYM_LOGO','LEGEND') for P in lay[L] if len(P)>1]
    faces=list(polygonize(unary_union(lines)))
    gao=[]
    for L,t,p in texts:
        u=kd(t) if L=='TEXT_MAPIN' else ''
        if 'गांवठाण' in u or 'गावठाण' in u or 'महारवाड' in u or 'वाडा' in u:
            pt=Point(T2U.transform(p[0],p[1])); c=[f for f in faces if f.contains(pt)]
            if c: gao.append(min(c,key=lambda f:f.area)); print(name,'gaothan face',u,round(min(c,key=lambda f:f.area).area))
    boundary=[ll2u(LineString(P)) for P in lay.get('V_BOUND_LINE',[])]
    bpoly=[p for p in polygonize(unary_union(boundary)) ]
    vpoly=max(bpoly,key=lambda p:p.area) if bpoly else unary_union([f for f in faces]).convex_hull
    hill=[Polygon(ll2u(LineString(P)).coords) for P in lay.get('POLY_HATCH',[]) if len(P)>3]
    river=[Polygon(ll2u(LineString(P)).coords).buffer(0) for P in lay.get('POLY_WATER',[]) if len(P)>3]
    V[name]=dict(lay=lay,gao=gao,vpoly=vpoly,hill=hill,river=river,texts=texts)
    print(name,'village area ha',round(vpoly.area/1e4),'hill',len(hill),'water polys',len(river))
pickle.dump(V,open('data/vill.pkl','wb'))
