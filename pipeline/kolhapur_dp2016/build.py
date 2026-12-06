import pickle,json,base64,numpy as np,math,warnings;warnings.filterwarnings('ignore')
from shapely.geometry import Polygon,LineString,box
from shapely.affinity import affine_transform
from shapely.ops import split
from shapely import union_all
from pyproj import Transformer
U2=Transformer.from_crs(32643,4326,always_xy=True)
A=pickle.load(open('aff.pkl','rb'));U=pickle.load(open('pdfz.pkl','rb'));leg=box(3640,3540,4819,5102)
allz=union_all([U[k] for k in U if k not in('black','orange','magenta')]).difference(leg).buffer(10).buffer(-10)
o=max(getattr(allz,'geoms',[allz]),key=lambda g:g.area);KMC=affine_transform(Polygon(o.exterior),A).buffer(0)
KEYS={'res':'res','comm':'comm','ind':'ind','yellow2':'indshift','psp':'psp','util':'util','trans':'trans','open':'open','lgreen':'green','ndz':'ndz','water':'water','mil':'mil'}
def nohole(g,depth=0):
    if g.geom_type!='Polygon':return sum([nohole(x,depth) for x in getattr(g,'geoms',[])],[])
    if not g.interiors or depth>14:return [Polygon(g.exterior)]
    h=Polygon(g.interiors[0]).centroid;b=g.bounds
    ln=LineString([(h.x,b[1]-1),(h.x,b[3]+1)]) if depth%2==0 else LineString([(b[0]-1,h.y),(b[2]+1,h.y)])
    out=[]
    for q in split(g,ln).geoms:out+=nohole(q,depth+1)
    return out
def ll(ring):
    a=np.array(ring.coords);lo,la=U2.transform(a[:,0],a[:,1]);return np.stack([la,lo],1)
def enc(r):
    o_=[];px=py=0
    for la,lo in r:x=round(la*1e5);y=round(lo*1e5);o_+=[x-px,y-py];px,py=x,y
    return o_
old=open('/home/claude/kdp/kdp_data.js').read();oldD=json.loads(old[len('window.KDP='):-1])
D={'Z':{},'A':{},'H':{},'IMG':oldD['IMG'],'IB':oldD['IB']}
Z={}
for src,k in KEYS.items():
    g=affine_transform(U[src].difference(leg),A).buffer(0).intersection(KMC).simplify(1.0,preserve_topology=True)
    ps=[]
    for x in getattr(g,'geoms',[g]):
        if x.geom_type!='Polygon' or x.area<150:continue
        circ=4*math.pi*x.area/x.length**2
        if k=='psp' and x.area<700 and circ>0.75:continue
        ps.append(x)
    Z[k]=ps
    D['Z'][k]=[[enc(ll(x.exterior))]+[enc(ll(i)) for i in x.interiors if Polygon(i).area>100] for x in ps]
    D['A'][k]=[enc(ll(q.exterior)) for x in ps for q in nohole(x)]
    D['H'][k]=round(sum(x.area for x in ps)/1e4,1)
D['B']=[enc(ll(KMC.exterior))]
open('kdp_data.js','w').write('window.KDP='+json.dumps(D,separators=(',',':'))+';')
pickle.dump((Z,KMC),open('dp16_utm.pkl','wb'))
import os;print(os.path.getsize('kdp_data.js')//1024,'KB',D['H'],'KMC km2',round(KMC.area/1e6,1))
