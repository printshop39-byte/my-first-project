import pickle,json,base64,numpy as np,warnings;warnings.filterwarnings('ignore')
from shapely.geometry import Polygon,LineString
from shapely.ops import split
from pyproj import Transformer
U2=Transformer.from_crs(32643,4326,always_xy=True)
Z=pickle.load(open('dp_zones.pkl','rb'));kmc=pickle.load(open('kmc_rp.pkl','rb'))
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
    o=[];px=py=0
    for la,lo in r:x=round(la*1e5);y=round(lo*1e5);o+=[x-px,y-py];px,py=x,y
    return o
D={'Z':{},'A':{},'H':{}}
for k,g in Z.items():
    ps=[x for x in getattr(g,'geoms',[g]) if x.geom_type=='Polygon' and x.area>=300]
    D['Z'][k]=[[enc(ll(x.exterior))]+[enc(ll(i)) for i in x.interiors if Polygon(i).area>200] for x in ps]
    D['A'][k]=[enc(ll(q.exterior)) for x in ps for q in nohole(x)]
    D['H'][k]=round(sum(x.area for x in ps)/1e4,1)
kp=[x for x in getattr(kmc,'geoms',[kmc])];D['B']=[enc(ll(x.exterior)) for x in kp]
D['IMG']='data:image/webp;base64,'+base64.b64encode(open('dp_overlay.webp','rb').read()).decode()
D['IB']=[[16.645,74.185],[16.775,74.300]]
open('kdp_data.js','w').write('window.KDP='+json.dumps(D,separators=(',',':'))+';')
import os;print(os.path.getsize('kdp_data.js')//1024,'KB',D['H'])
