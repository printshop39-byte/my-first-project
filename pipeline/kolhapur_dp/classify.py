import numpy as np,pickle,warnings;warnings.filterwarnings('ignore')
from skimage.color import rgb2lab
from scipy import ndimage as ndi
from rasterio import features
from rasterio.transform import from_origin
from shapely.geometry import shape
from shapely import union_all
P={'res':[(208,164,88),(217,166,71),(231,180,95),(190,150,85)],
 'psp':[(217,95,117),(205,100,115),(201,110,115),(165,96,110)],
 'ind':[(189,107,155),(201,116,167),(180,94,153)],
 'comm':[(160,145,178),(150,140,185)],
 'trans':[(143,121,114),(130,113,105),(105,88,84)],
 'util':[(181,122,90),(190,125,80)],
 'open':[(112,148,90),(120,137,95),(111,138,94)],
 'ndz':[(179,171,125),(169,161,118)],
 'water':[(136,148,160),(130,150,180),(120,145,175)]}
names=list(P);protos=[];lab=[]
for i,k in enumerate(names):
    for c in P[k]:protos.append(c);lab.append(i+1)
PL=rgb2lab(np.array(protos)[None].astype(float)/255)[0];lab=np.array(lab)
a=np.load('mos3.npy');m=np.load('kmcmask.npy')&(np.load('src3.npy')>0)
H,W=m.shape;C=np.zeros((H,W),np.uint8)
for r0 in range(0,H,400):
    blk=a[r0:r0+400];L=rgb2lab(blk.astype(float)/255)
    d=((L[...,None,:]-PL[None,None])**2).sum(-1);j=d.argmin(-1);dm=np.sqrt(d.min(-1))
    c=lab[j];c[dm>20]=0;C[r0:r0+400]=c
C[~m]=0
src=np.load('src3.npy');C[(C==names.index('ndz')+1)&(src!=3)]=0
# mode filter
from scipy.ndimage import generic_filter
out=np.zeros_like(C);best=np.zeros(C.shape,np.float32)
for i in range(1,len(names)+1):
    f=ndi.uniform_filter((C==i).astype(np.float32),5)
    upd=f>best;out[upd]=i;best[upd]=f[upd]
out[best<0.35]=0
np.save('cls.npy',out)
res=3.0;tr=from_origin(411500,1852500,res,res);kmc=pickle.load(open('kmc_rp.pkl','rb'))
Z={}
for i,k in enumerate(names,1):
    mk=ndi.binary_opening(out==i,iterations=1);mk=ndi.binary_closing(mk,iterations=1)
    lb,n=ndi.label(mk);sz=ndi.sum(mk,lb,range(1,n+1));mk=np.isin(lb,np.where(sz*9>=(400 if k!='trans' else 900))[0]+1)
    g=union_all([shape(s) for s,v in features.shapes(mk.astype(np.uint8),mask=mk,transform=tr)]).buffer(0)
    g=g.simplify(2.5,preserve_topology=True).intersection(kmc)
    Z[k]=g;print(k,round(g.area/1e4,1),'ha')
pickle.dump(Z,open('dp_zones.pkl','wb'))
