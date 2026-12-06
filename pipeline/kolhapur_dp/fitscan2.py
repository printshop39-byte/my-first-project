import numpy as np,json,sys,pickle
from scipy.ndimage import distance_transform_edt
from scipy.optimize import minimize
from pyproj import Transformer
T=Transformer.from_crs(4326,32643,always_xy=True)
pts=np.load(sys.argv[1]).astype(float);cx0,cy0,px0,py0=map(float,sys.argv[2:6]);smin,smax=float(sys.argv[6]),float(sys.argv[7]);out=sys.argv[8];win=float(sys.argv[9]);TH0=float(sys.argv[10])
O=json.load(open('osm_kop.json'))
res=8.0;x0,y0=T.transform(74.17,16.63);x1,y1=T.transform(74.31,16.77)
W=int((x1-x0)/res)+1;H=int((y1-y0)/res)+1;M=np.ones((H,W),bool)
for k,n,g in O:
    if not (k.startswith('h:') or k in ('rail','w:river')):continue
    xy=np.array([T.transform(q[1],q[0]) for q in g])
    for (a,b),(c,d) in zip(xy[:-1],xy[1:]):
        m=int(max(abs(c-a),abs(d-b))/res)+2;xs=np.linspace(a,c,m);ys=np.linspace(b,d,m)
        i=((ys-y0)/res).astype(int);j=((xs-x0)/res).astype(int);k_=(i>=0)&(i<H)&(j>=0)&(j<W);M[i[k_],j[k_]]=False
D=distance_transform_edt(M)*res
rng=np.random.default_rng(0);S=pts[rng.choice(len(pts),min(4000,len(pts)),replace=False)]
def tf(p,Q):
    s,th,tx,ty=p;t=np.radians(th);c,si=np.cos(t),np.sin(t);q=np.c_[Q[:,0]-px0,-(Q[:,1]-py0)]
    return np.c_[c*q[:,0]-si*q[:,1],si*q[:,0]+c*q[:,1]]*s+[cx0+tx,cy0+ty]
def cost(p,Q=S,tr=60):
    X=tf(p,Q);j=((X[:,0]-x0)/res).astype(int);i=((X[:,1]-y0)/res).astype(int);k=(i>=0)&(i<H)&(j>=0)&(j<W)
    d=np.full(len(X),tr,float);d[k]=np.minimum(D[i[k],j[k]],tr);return d.mean()
S2=S[::4];best=(1e9,None)
for s in np.linspace(smin,smax,17):
  for th in np.arange(TH0-2,TH0+2.1,0.5):
    for tx in np.arange(-win,win+1,40):
      for ty in np.arange(-win,win+1,40):
        c=cost([s,th,tx,ty],S2)
        if c<best[0]:best=(c,[s,th,tx,ty])
print('coarse',best,flush=True)
b=best[1];best2=(1e9,None)
for s in np.linspace(b[0]*.96,b[0]*1.04,9):
  for th in np.arange(b[1]-1.5,b[1]+1.6,.5):
    for tx in np.arange(b[2]-120,b[2]+121,20):
      for ty in np.arange(b[3]-120,b[3]+121,20):
        c=cost([s,th,tx,ty],S,40)
        if c<best2[0]:best2=(c,[s,th,tx,ty])
print('mid',best2)
r=minimize(lambda q:cost(q,pts,25),best2[1],method='Nelder-Mead',options={'initial_simplex':[best2[1],np.add(best2[1],[.02,0,0,0]),np.add(best2[1],[0,.3,0,0]),np.add(best2[1],[0,0,20,0]),np.add(best2[1],[0,0,0,20])],'maxiter':3000})
X=tf(r.x,pts);j=((X[:,0]-x0)/res).astype(int);i=((X[:,1]-y0)/res).astype(int);k=(i>=0)&(i<H)&(j>=0)&(j<W);d=D[i[k],j[k]]
print('final',r.x,r.fun,'median',np.median(d),'<15m',(d<15).mean())
pickle.dump({'p':r.x,'px0':px0,'py0':py0,'cx0':cx0,'cy0':cy0},open(out,'wb'))
