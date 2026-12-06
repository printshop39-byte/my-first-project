import numpy as np,pickle
from PIL import Image
from pyproj import Transformer
from rasterio import features
from rasterio.transform import from_origin
T=Transformer.from_crs(4326,32643,always_xy=True)
kmc=pickle.load(open('kmc_rp.pkl','rb'))
la0,la1,lo0,lo1=16.645,16.775,74.185,74.300;d=0.00002
W=int((lo1-lo0)/d);H=int((la1-la0)/d);out=np.zeros((H,W,4),np.uint8)
SH=[('s2w.png','fit_s2.pkl'),('s2_q.png','fit_s1.pkl'),('s3w.png','fit_s3.pkl')]
Ais={f:np.asarray(Image.open(f).convert('RGB')) for f,_ in SH};Fs={f:pickle.load(open(p,'rb')) for f,p in SH}
from shapely.ops import transform as stf
U2=Transformer.from_crs(32643,4326,always_xy=True)
kll=stf(lambda x,y:U2.transform(x,y),kmc.buffer(40))
mask=features.rasterize([(kll,1)],out_shape=(H,W),transform=from_origin(lo0,la1,d,d)).astype(bool)
for r0 in range(0,H,400):
    r1=min(H,r0+400);LO,LA=np.meshgrid(lo0+(np.arange(W)+.5)*d,la1-(np.arange(r0,r1)+.5)*d);gx,gy=T.transform(LO,LA)
    blk=out[r0:r1];done=np.zeros(gx.shape,bool)
    for f,_ in SH:
        a=Ais[f];F=Fs[f];s,th,tx,ty=F['p'];t=np.radians(th)
        u=(gx-(F['cx0']+tx))/s;v=(gy-(F['cy0']+ty))/s;qx=np.cos(t)*u+np.sin(t)*v;qy=-np.sin(t)*u+np.cos(t)*v
        px=(qx+F['px0']).astype(int);py=(-qy+F['py0']).astype(int);k=(px>=0)&(px<a.shape[1])&(py>=0)&(py<a.shape[0])
        c=a[py.clip(0,a.shape[0]-1),px.clip(0,a.shape[1]-1)];mx=c.max(-1).astype(int);mn=c.min(-1).astype(int)
        colr=k&~(((mx-mn)/(mx+1)<0.30)&(mx>175))&~done
        blk[...,:3][colr]=c[colr];blk[...,3][colr]=255;done|=colr
    # paper inside kmc: show as semi-transparent paper
    pm=mask[r0:r1]&~done;blk[pm]=(235,215,195,110)
out[~mask]=0
im=Image.fromarray(out,'RGBA');im.save('dp_overlay.webp',quality=72,method=6);print(W,H)
import os;print(os.path.getsize('dp_overlay.webp')//1024,'KB')
