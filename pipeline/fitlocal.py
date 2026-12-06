import ezdxf,json,numpy as np,logging,sys,cv2;logging.disable(logging.WARNING)
from scipy.ndimage import distance_transform_edt, map_coordinates
from scipy.optimize import minimize
f,lat0,lng0,scale=sys.argv[1],float(sys.argv[2]),float(sys.argv[3]),float(sys.argv[4])
a=6378137;e2=0.0066943799901413165;R=np.pi/180
s=np.sin(lat0*R);w=np.sqrt(1-e2*s*s);M=a*(1-e2)/w**3;Nc=a/w*np.cos(lat0*R)
fwd=lambda la,lo:((np.asarray(lo)-lng0)*R*Nc,(np.asarray(la)-lat0)*R*M)
ways=json.load(open('data/osm_ways.json'))
H=5000;cell=2;n=int(2*H/cell);img=np.zeros((n,n),np.uint8)
for t,pts in ways:
    if t.startswith('W'): continue
    x,y=fwd([p[0] for p in pts],[p[1] for p in pts]);P=np.stack([(x+H)/cell,(H-y)/cell],1).astype(np.int32)
    cv2.polylines(img,[P],False,255,1)
dt=distance_transform_edt(img==0)*cell
d=ezdxf.readfile(f);m=d.modelspace();k=scale/1000
DRAW=('POLY_PARCEL','V_BOUND_LINE','POLY_ROAD','LINE_WATER','POLY_WATER','LINE_CARTTRACK','LINE_FOOTPATH')
allp=[];pts=[]
for e in m.query('LWPOLYLINE'):
    if e.dxf.layer in DRAW:
        P=np.array(list(e.get_points('xy')))[:,:2]; allp.append(P)
        if e.dxf.layer in('POLY_ROAD',):
            for i in range(len(P)-1):
                L=np.hypot(*(P[i+1]-P[i]))*k;nn=max(1,int(L/5))
                for t in np.linspace(0,1,nn,endpoint=False): pts.append(P[i]+(P[i+1]-P[i])*t)
A=np.vstack(allp);cx=(A[:,0].min()+A[:,0].max())/2;cy=(A[:,1].min()+A[:,1].max())/2  # same as app
pts=(np.array(pts)-[cx,cy])*k
def tr(p,th,sc,tx,ty):
    c,s_=np.cos(th),np.sin(th);return sc*(c*p[:,0]-s_*p[:,1])+tx, sc*(s_*p[:,0]+c*p[:,1])+ty
def score(q,trunc=25):
    X,Y=tr(pts,*q);v=map_coordinates(dt,[(H-Y)/cell,(X+H)/cell],order=1,mode='constant',cval=200);return np.minimum(v,trunc).mean()
best=(1e9,None)
for th in np.radians(np.arange(-3,3.01,0.5)):
  for sc in np.arange(0.97,1.031,0.01):
    for tx in range(-250,251,10):
      for ty in range(-250,251,10):
        pass
# vectorised translation search
for th in np.radians(np.arange(-3,3.01,0.5)):
  for sc in np.arange(0.97,1.031,0.01):
    X0,Y0=tr(pts,th,sc,0,0);sub=np.arange(0,len(pts),3)
    gx=np.arange(-300,301,10)
    for tx in gx:
      v=map_coordinates(dt,[(H-(Y0[sub][None,:]+gx[:,None]))/cell,np.broadcast_to((X0[sub]+tx+H)/cell,(len(gx),len(sub)))],order=0,mode='constant',cval=200)
      sc_=np.minimum(v,25).mean(1);i=sc_.argmin()
      if sc_[i]<best[0]:best=(sc_[i],(th,sc,tx,gx[i]))
print('coarse',best[0],np.degrees(best[1][0]),best[1][1:])
r=minimize(lambda q:score(q,15),list(best[1]),method='Nelder-Mead',options={'maxiter':4000,'xatol':1e-4,'fatol':1e-3})
q=r.x;X,Y=tr(pts,*q);v=map_coordinates(dt,[(H-Y)/cell,(X+H)/cell],order=1,mode='constant',cval=200)
print('fine score',r.fun,'rot',np.degrees(q[0]),'scale',q[1],'t',q[2],q[3],'median dist',np.median(v),'within8m',(v<8).mean())
json.dump({'lat0':lat0,'lng0':lng0,'th':q[0],'s':q[1],'tx':q[2],'ty':q[3],'median':float(np.median(v))},open(f+'.fit.json','w'))
