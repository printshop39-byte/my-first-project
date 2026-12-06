import numpy as np,pickle
from PIL import Image
res=3.0;X0,Y0,X1,Y1=411500,1838500,426500,1852500
W=int((X1-X0)/res);H=int((Y1-Y0)/res);canvas=np.zeros((H,W,3),np.uint8);src=np.zeros((H,W),np.uint8)
SH=[('s2w.png','fit_s2.pkl',1),('s2_q.png','fit_s1.pkl',2),('s3w.png','fit_s3.pkl',3)]
for f,fp,sid in SH:
    a=np.asarray(Image.open(f).convert('RGB'));F=pickle.load(open(fp,'rb'));s,th,tx,ty=F['p'];t=np.radians(th)
    for r0 in range(0,H,500):
        r1=min(H,r0+500);gx,gy=np.meshgrid(np.arange(W)*res+X0+res/2,Y1-np.arange(r0,r1)*res-res/2)
        u=(gx-(F['cx0']+tx))/s;v=(gy-(F['cy0']+ty))/s
        qx=np.cos(t)*u+np.sin(t)*v;qy=-np.sin(t)*u+np.cos(t)*v
        px=(qx+F['px0']).astype(int);py=(-qy+F['py0']).astype(int)
        k=(px>=0)&(px<a.shape[1])&(py>=0)&(py<a.shape[0])
        c=a[py.clip(0,a.shape[0]-1),px.clip(0,a.shape[1]-1)]
        mx=c.max(-1).astype(int);mn=c.min(-1).astype(int);sat=(mx-mn)/(mx+1)
        col=k&~((sat<0.30)&(mx>175))
        blk=canvas[r0:r1];sb=src[r0:r1]
        put=col&(sb==0);blk[put]=c[put];sb[put]=sid
np.save('mos3.npy',canvas);np.save('src3.npy',src);Image.fromarray(canvas).save('mos3.png');print(W,H)
