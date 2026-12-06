import pickle,numpy as np,cv2,warnings;warnings.filterwarnings('ignore')
from scipy.ndimage import distance_transform_edt,map_coordinates
from scipy.optimize import minimize
P=pickle.load(open('plu.pkl','rb'));TG=pickle.load(open('targets.pkl','rb'))
p0,q0=1.0014188590995237*np.cos(np.radians(1.0058882429)),1.0014188590995237*np.sin(np.radians(1.0058882429));t0=np.array([165119.07349724,1539702.74989678])
G=lambda S,x:np.stack([x[0]*S[:,0]-x[1]*S[:,1]+x[2],x[1]*S[:,0]+x[0]*S[:,1]+x[3]],1)
def fit(key,layers):
    tl=TG[key];A=np.vstack(tl);B=[A[:,0].min()-2000,A[:,1].min()-2000,A[:,0].max()+2000,A[:,1].max()+2000];cell=5
    W=int((B[2]-B[0])/cell)+1;H=int((B[3]-B[1])/cell)+1;img=np.zeros((H,W),np.uint8)
    for c in tl: cv2.polylines(img,[np.stack([(c[:,0]-B[0])/cell,(B[3]-c[:,1])/cell],1).astype(np.int32)],False,255,1)
    dt=distance_transform_edt(img==0)*cell
    x0=[p0,q0,t0[0],t0[1]];src=[]
    for L in layers:
        for g in P.get(L,[]):
            if g[0]!='L' or len(g[1])<2: continue
            c=G(g[1],x0)
            if c[:,0].max()<B[0]+1500 or c[:,0].min()>B[2]-1500 or c[:,1].max()<B[1]+1500 or c[:,1].min()>B[3]-1500: continue
            S=g[1]
            for i in range(len(S)-1):
                n=max(1,int(np.hypot(*(S[i+1]-S[i]))/15))
                for t in np.linspace(0,1,n,endpoint=False): src.append(S[i]+(S[i+1]-S[i])*t)
    S=np.array(src);print(key,'src',len(S))
    def sc(x,tr=60):
        X=G(S,x);v=map_coordinates(dt,[(B[3]-X[:,1])/cell,(X[:,0]-B[0])/cell],order=1,mode='constant',cval=1e4);m=v<1e4
        return np.minimum(v[m],tr).mean() if m.sum()>100 else 1e4
    best=(1e9,None)
    for dr in np.radians(np.arange(-1.5,1.51,0.5)):
      for ds in (0.995,1.0,1.005):
        r=np.hypot(p0,q0)*ds;a=np.arctan2(q0,p0)+dr;pp,qq=r*np.cos(a),r*np.sin(a)
        for dx in range(-1500,1501,50):
          for dy in range(-1500,1501,50):
            # keep rotation about cluster centre: adjust translation
            x=[pp,qq,t0[0]+dx,t0[1]+dy];c=S.mean(0);X0=G(c[None],[p0,q0,t0[0],t0[1]])[0];X1=G(c[None],[pp,qq,0,0])[0]
            x=[pp,qq,X0[0]-X1[0]+dx,X0[1]-X1[1]+dy];s_=sc(x)
            if s_<best[0]:best=(s_,x)
    x=best[1];print(' coarse',best[0])
    for tr in (40,20,12):
        r=minimize(lambda z:sc(z,tr),x,method='Nelder-Mead',options={'maxiter':4000,'xatol':1e-7,'fatol':1e-4});x=list(r.x)
    X=G(S,x);v=map_coordinates(dt,[(B[3]-X[:,1])/cell,(X[:,0]-B[0])/cell],order=1,mode='constant',cval=1e4);v=v[v<1e4]
    print(' scale',np.hypot(x[0],x[1]),'rot',np.degrees(np.arctan2(x[1],x[0])),'median',np.median(v),'<20m',(v<20).mean(),'<50m',(v<50).mean())
    return x
xk=fit('kop',['National_higways','state_highways'])
xm=fit('mal',['state_highways','district_roads'])
pickle.dump({'kop':xk,'mal':xm},open('roadfits.pkl','wb'))
