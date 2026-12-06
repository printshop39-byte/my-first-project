import fitz,pickle,json,numpy as np,warnings;warnings.filterwarnings('ignore')
from shapely.geometry import Polygon,LineString,box,MultiPolygon
from shapely import union_all
from shapely.ops import split
from shapely.affinity import affine_transform
from pyproj import Transformer
U2=Transformer.from_crs(32643,4326,always_xy=True)
prm,oc,Rc=pickle.load(open('fit3.pkl','rb'));s,th,tx,ty=prm;t=np.radians(th);c,si=np.cos(t)*s,np.sin(t)*s
# pdf (x, ydown) -> utm : flip y then rotate/scale about oc
# X = c*(x-ox) - si*(-y-oy) + Rcx+tx ; Y = si*(x-ox) + c*(-y-oy) + Rcy+ty
ox,oy=oc;A=[c,si,-si*-1*-1,c,0,0]
a,b,d,e=c,si,si,-c
xoff=-c*ox - si*(-oy) + Rc[0]+tx   # careful expand below
def toutm(g):
    # x'=c*(x-ox)-si*(-y-oy)+Rx ; y'=si*(x-ox)+c*(-y-oy)+Ry
    return affine_transform(g,[c, si, si, -c, -c*ox+si*oy+Rc[0]+tx, -si*ox-c*oy+Rc[1]+ty])
p=fitz.open('g.pdf')[0];R=p.rotation_matrix;clip=box(1400,400,3800,4700)
U=pickle.load(open('pdfzones.pkl','rb'))
def strokes(col,w):
    L=[]
    for dr in p.get_drawings():
        if dr['type']=='s' and dr.get('color') and tuple(round(x,3) for x in dr['color'])==col and abs((dr.get('width') or 0)-w)<.01:
            for it in dr['items']:
                if it[0]=='l':a_=it[1]*R;b_=it[2]*R;L.append(LineString([(a_.x,a_.y),(b_.x,b_.y)]))
    return L
def hatch(col,r):
    L=[l for l in strokes(col,2.88) if l.intersects(clip)]
    g=union_all([l.buffer(r,cap_style=2) for l in L]).buffer(-r*0.9).buffer(r*0.9*0+0)
    return g,len(L)
HP=pickle.load(open('hatchpoly.pkl','rb'));solid=union_all([U[k] for k in ['residential','gaothan','industrial','pubsemi','utility','water','forest','agri']])
res_p=HP[(1.0,1.0,0.498)].difference(solid);psp_p=HP[(1.0,0.498,0.624)].difference(solid)
Zp={'res_exist':U['residential'],'res_prop':res_p,'gaothan':U['gaothan'],'industrial':U['industrial'],'psp':U['pubsemi'],'psp_prop':psp_p,'utility':U['utility'],'water':U['water'],'forest':U['forest'],'agri':U['agri']}
roads=strokes((1.0,0.0,0.0),0.84)
def nohole(g,depth=0):
    if g.geom_type!='Polygon':return sum([nohole(x,depth) for x in getattr(g,'geoms',[])],[])
    if not g.interiors or depth>12:return [Polygon(g.exterior)]
    h=Polygon(g.interiors[0]).centroid;mn,_,mx,_=g.bounds;b=g.bounds
    ln=LineString([(h.x,b[1]-1),(h.x,b[3]+1)]) if depth%2==0 else LineString([(b[0]-1,h.y),(b[2]+1,h.y)])
    out=[]
    for q in split(g,ln).geoms:out+=nohole(q,depth+1)
    return out
OUT={};AREA={};ZA={}
for k,g in Zp.items():
    g=toutm(g.intersection(clip).buffer(0)).buffer(0)
    g=g.simplify(1.5 if k!='agri' else 3,preserve_topology=True)
    ps=[x for x in getattr(g,'geoms',[g]) if x.geom_type=='Polygon' and x.area>(50 if k!='agri' else 400)]
    AREA[k]=round(sum(x.area for x in ps)/1e4,1)
    def ll(ring):
        a_=np.array(ring.coords);lo,la=U2.transform(a_[:,0],a_[:,1]);return np.round(np.stack([la,lo],1),6).tolist()
    OUT[k]=[[ll(x.exterior)]+[ll(i) for i in x.interiors] for x in ps]
    ZA[k]=[ll(q.exterior) for x in ps for q in nohole(x)]
    print(k,len(ps),AREA[k],'ha',len(ZA[k]))
RL=[]
for l in roads:
    if l.intersects(clip):
        q=toutm(l);a_=np.array(q.coords);lo,la=U2.transform(a_[:,0],a_[:,1]);RL.append(np.round(np.stack([la,lo],1),6).tolist())
# road labels (widths)
TXT=[]
for b in p.get_text('dict')['blocks']:
    for li in b.get('lines',[]):
        for sp in li['spans']:
            tx_=sp['text'].strip()
            if any(k in tx_ for k in ['M.','M ','30M','24M','18M','15M','SH','MDR','ODR','RING']) and len(tx_)<20:
                bb=fitz.Rect(sp['bbox']);cc=((bb.tl+bb.br)/2)*R
                if 1400<cc.x<3800:
                    from shapely.geometry import Point
                    q=toutm(Point(cc.x,cc.y));lo,la=U2.transform(q.x,q.y);TXT.append([tx_,round(la,6),round(lo,6)])
print('roads',len(RL),'labels',len(TXT))
pickle.dump((OUT,ZA,AREA,RL,TXT),open('guc.pkl','wb'))
