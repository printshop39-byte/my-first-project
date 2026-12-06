"""5 m contours from Copernicus DEM GLO-30 (free, AWS).
Usage: python pipeline/contours.py <lon_min> <lat_min> <lon_max> <lat_max>
Download tile first, e.g. for N16 E074:
 curl -o data/cop.tif https://copernicus-dem-30m.s3.amazonaws.com/Copernicus_DSM_COG_10_N16_00_E074_00_DEM/Copernicus_DSM_COG_10_N16_00_E074_00_DEM.tif
"""
import sys, pickle, numpy as np, rasterio, contourpy
from rasterio.warp import reproject, Resampling
from rasterio.transform import from_origin
from scipy.ndimage import gaussian_filter
from shapely.geometry import LineString
from pyproj import Transformer
lo0,la0,lo1,la1=map(float,sys.argv[1:5]); t=Transformer.from_crs(4326,32643,always_xy=True)
x0,y0=t.transform(lo0,la0); x1,y1=t.transform(lo1,la1); x0,y0,x1,y1=[round(v,-1) for v in (x0,y0,x1,y1)]; res=10
W,H=int((x1-x0)/res),int((y1-y0)/res); dst=np.zeros((H,W),np.float32)
with rasterio.open('data/cop.tif') as r:
    reproject(rasterio.band(r,1),dst,dst_transform=from_origin(x0,y1,res,res),dst_crs='EPSG:32643',resampling=Resampling.cubic)
z=gaussian_filter(dst,1.5); X=x0+res*(np.arange(W)+.5); Y=y1-res*(np.arange(H)+.5)
gen=contourpy.contour_generator(X,Y,z); out=[]
for lv in np.arange(np.ceil(z.min()/5)*5,z.max(),5):
    for seg in gen.lines(lv):
        ls=LineString(seg).simplify(2)
        if ls.length>=60: out.append((float(lv),np.array(ls.coords)))
pickle.dump({'lines':out,'z':z,'x0':x0,'y1':y1,'res':res},open('data/contours.pkl','wb')); print(len(out),'contour lines')
