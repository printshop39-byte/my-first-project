import pickle,numpy as np,json,pymupdf as fitz,warnings;warnings.filterwarnings('ignore')
from shapely.geometry import box,Polygon
from shapely import union_all,affinity
from scipy.optimize import minimize
from scipy.ndimage import distance_transform_edt
from pyproj import Transformer
T=Transformer.from_crs(4326,32643,always_xy=True)
U=pickle.load(open('pdfz.pkl','rb'));leg=box(3640,3540,4819,5102)
allz=union_all([U[k] for k in U if k not in('black','orange','magenta')]).difference(leg).buffer(10).buffer(-10)
o=max(getattr(allz,'geoms',[allz]),key=lambda g:g.area);o=Polygon(o.exterior);o=affinity.scale(o,1,-1,origin=(0,0))
R=pickle.load(open('/home/claude/kdp/kmc_rp.pkl','rb'));R=max(getattr(R,'geoms',[R]),key=lambda g:g.area)
print('areas',o.area*2.794**2/1e6,R.area/1e6)
oc=o.centroid;Rc=R.centroid
def tf(p):
    s,th,tx,ty=p;g=affinity.rotate(o,th,origin=oc);g=affinity.scale(g,s,s,origin=oc);return affinity.translate(g,Rc.x-oc.x+tx,Rc.y-oc.y+ty)
f=lambda p:tf(p).symmetric_difference(R).area/R.area
s0=np.sqrt(R.area/o.area);best=min(((f([s0,th,0,0]),th) for th in range(-10,11)),key=lambda x:x[0]);print('coarse',best)
r=minimize(f,[s0,best[1],0,0],method='Nelder-Mead',options={'initial_simplex':[[s0,best[1],0,0],[s0*1.02,best[1],0,0],[s0,best[1]+1,0,0],[s0,best[1],200,0],[s0,best[1],0,200]],'maxiter':3000})
print('shape fit',r.x,r.fun)
s,th,tx,ty=r.x
# chamfer refine with black road strokes
p=fitz.open('k.pdf')[0];pts=[]
for d in p.get_drawings():
    if d['type']=='s' and d.get('color') and tuple(round(x,3) for x in d['color'])==(0,0,0) and round(d.get('width') or 0,2) in(0.84,0.72):
        for it in d['items']:
            if it[0]=='l':
                a,b=it[1],it[2];n=int(abs(b-a)/2)+2
                for u in np.linspace(0,1,n):pts.append((a.x+(b.x-a.x)*u,a.y+(b.y-a.y)*u))
P=np.array(pts);P=P[(P[:,0]<3640)|(P[:,1]<3540)];P=np.c_[P[:,0],-P[:,1]];print('pts',len(P))
O=json.load(open('/home/claude/kdp/osm_kop.json'));res=6.0;x0,y0=T.transform(74.17,16.63);x1,y1=T.transform(74.31,16.77)
W=int((x1-x0)/res)+1;H=int((y1-y0)/res)+1;M=np.ones((H,W),bool)
for k,n,g in O:
    if not k.startswith('h:'):continue
    xy=np.array([T.transform(q[1],q[0]) for q in g])
    for (a,b),(c,d) in zip(xy[:-1],xy[1:]):
        m=int(max(abs(c-a),abs(d-b))/res)+2;xs=np.linspace(a,c,m);ys=np.linspace(b,d,m);i=((ys-y0)/res).astype(int);j=((xs-x0)/res).astype(int);kk=(i>=0)&(i<H)&(j>=0)&(j<W);M[i[kk],j[kk]]=False
D=distance_transform_edt(M)*res
rng=np.random.default_rng(0);S=P[rng.choice(len(P),min(20000,len(P)),replace=False)]
def tfp(p,Q):
    s,th,tx,ty=p;t=np.radians(th);c,si=np.cos(t),np.sin(t);q=Q-[oc.x,oc.y]
    return np.c_[c*q[:,0]-si*q[:,1],si*q[:,0]+c*q[:,1]]*s+[Rc.x+tx,Rc.y+ty]
def cost(p,Q=S,tr=40):
    X=tfp(p,Q);j=((X[:,0]-x0)/res).astype(int);i=((X[:,1]-y0)/res).astype(int);k=(i>=0)&(i<H)&(j>=0)&(j<W);d=np.full(len(X),tr,float);d[k]=np.minimum(D[i[k],j[k]],tr);return d.mean()
best=(cost(r.x),list(r.x))
for ds in np.linspace(.97,1.03,7):
  for dth in np.arange(-1.5,1.6,.5):
    for dx in range(-200,201,25):
      for dy in range(-200,201,25):
        c=cost([s*ds,th+dth,tx+dx,ty+dy],S[::4])
        if c<best[0]:best=(c,[s*ds,th+dth,tx+dx,ty+dy])
print('grid',best)
r2=minimize(lambda q:cost(q,S,20),best[1],method='Nelder-Mead',options={'initial_simplex':[best[1],np.add(best[1],[.03,0,0,0]),np.add(best[1],[0,.3,0,0]),np.add(best[1],[0,0,15,0]),np.add(best[1],[0,0,0,15])],'maxiter':3000})
X=tfp(r2.x,S);j=((X[:,0]-x0)/res).astype(int);i=((X[:,1]-y0)/res).astype(int);d=D[i,j]
print('final',r2.x,'median',np.median(d),'<10m',(d<10).mean(),'scale 1:',r2.x[0]/0.3528e-3)
pickle.dump((r2.x,(oc.x,oc.y),(Rc.x,Rc.y)),open('fit.pkl','wb'))
