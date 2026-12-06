import numpy as np,sys
from PIL import Image
from scipy import ndimage as ndi
from skimage.morphology import skeletonize
f,out=sys.argv[1],sys.argv[2]
a=np.asarray(Image.open(f).convert('RGB')).astype(float);R,G,B=a[...,0],a[...,1],a[...,2]
mx=a.max(-1);mn=a.min(-1);sat=(mx-mn)/(mx+1)
paper=(sat<0.38)&(mx>170)&(R>G)&(G>=B-10)
col=~paper
mask=ndi.binary_closing(ndi.binary_opening(col,iterations=2),iterations=12);mask=ndi.binary_fill_holes(mask)
mask=ndi.binary_erosion(mask,iterations=15)
road=paper&mask;road=ndi.binary_opening(road,iterations=1)
sk=skeletonize(road)
lab,n=ndi.label(sk,structure=np.ones((3,3)));sz=ndi.sum(sk,lab,range(1,n+1));keep=np.isin(lab,np.where(sz>25)[0]+1)
ys,xs=np.where(keep);np.save(out,np.c_[xs,ys]);print(len(xs),mask.mean())
Image.fromarray((keep*255).astype(np.uint8)).save(out.replace('.npy','.png'))
