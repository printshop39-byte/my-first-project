import pickle,json,numpy as np,fitz,warnings;warnings.filterwarnings('ignore')
from scipy.ndimage import distance_transform_edt
from scipy.optimize import minimize
from pyproj import Transformer
T=Transformer.from_crs(4326,32643,always_xy=True)
E=json.load(open('osm.json'))
(s0,th0,tx0,ty0),oc,Rc=pickle.load(open('fit.pkl','rb'))
# OSM raster
res=5.0;x0,y0=T.transform(74.24,16.10);x1,y1=T.transform(74.46,16.34)
W=int((x1-x0)/res)+1;H=int((y1-y0)/res)+1;M=np.ones((H,W),bool)
def burn(xy):
    for (a,b),(c,d) in zip(xy[:-1],xy[1:]):
        n=int(max(abs(c-a),abs(d-b))/res)+2
        xs=np.linspace(a,c,n);ys=np.linspace(b,d,n);i=((ys-y0)/res).astype(int);j=((xs-x0)/res).astype(int)
        k=(i>=0)&(i<H)&(j>=0)&(j<W);M[i[k],j[k]]=False
for t,nm,g in E:
    pass
    burn([T.transform(q[1],q[0]) for q in g])
D=distance_transform_edt(M)*res
# PDF red road strokes
p=fitz.open('g.pdf')[0];R=p.rotation_matrix;pts=[]
for d in p.get_drawings():
    if d['type']=='s' and d.get('color') and tuple(round(x,3) for x in d['color'])==(0.0,0.0,0.0) and abs((d.get("width") or 0)-1.44)<.01:
        for it in d['items']:
            if it[0]=='l':
                a=it[1]*R;b=it[2]*R
                n=int(abs(b-a)/3)+2
                for u in np.linspace(0,1,n):pts.append((a.x+(b.x-a.x)*u,a.y+(b.y-a.y)*u))
P=np.array(pts);P=P[(P[:,0]>1400)&(P[:,0]<3800)];P=P[::6];print('pdf pts',len(P))
Pf=np.c_[P[:,0],-P[:,1]]
def tf(prm,Q=Pf):
    s,th,tx,ty=prm;t=np.radians(th);c,si=np.cos(t),np.sin(t)
    q=Q-oc;q=np.c_[c*q[:,0]-si*q[:,1],si*q[:,0]+c*q[:,1]]*s
    return q+np.array(Rc)+[tx,ty]
def cost(prm,tr=60):
    X=tf(prm);j=((X[:,0]-x0)/res).astype(int);i=((X[:,1]-y0)/res).astype(int)
    k=(i>=0)&(i<H)&(j>=0)&(j<W);d=np.full(len(X),tr);d[k]=np.minimum(D[i[k],j[k]],tr);return d.mean()
best=(0,[3.25978975,1.84626589,39.66151599,263.24254894])
for s in []:#*np.linspace(0.95,1.2,11):
  for th in np.arange(th0-3,th0+3.1,1):
    for tx in np.arange(-2000,2001,100):
      for ty in np.arange(-2000,2001,100):
        c=cost([s,th,tx0+tx,ty0+ty],100)
        if c<best[0]:best=(c,[s,th,tx0+tx,ty0+ty])
print('coarse',best)
r=minimize(lambda q:cost(q,40),best[1],method='Nelder-Mead',options={'initial_simplex':[best[1],np.add(best[1],[.03,0,0,0]),np.add(best[1],[0,.5,0,0]),np.add(best[1],[0,0,50,0]),np.add(best[1],[0,0,0,50])],'maxiter':4000})
print(r.x,r.fun)
X=tf(r.x);j=((X[:,0]-x0)/res).astype(int);i=((X[:,1]-y0)/res).astype(int);d=D[i,j];print('median dist',np.median(d),'frac<20m',(d<20).mean())
pickle.dump((r.x,oc,Rc),open('fit2.pkl','wb'))

import matplotlib;matplotlib.use('Agg');import matplotlib.pyplot as plt
plt.figure(figsize=(10,12))
for t,nm,g in E:
    xy=np.array([T.transform(q[1],q[0]) for q in g]);plt.plot(xy[:,0],xy[:,1],'r-' if not t.startswith('w') else 'b-',lw=.6)
X=tf(r.x);plt.plot(X[:,0],X[:,1],'k.',ms=.5);plt.xlim(X[:,0].min()-500,X[:,0].max()+500);plt.ylim(X[:,1].min()-500,X[:,1].max()+500);plt.gca().set_aspect(1);plt.savefig('dbg.png',dpi=70)
