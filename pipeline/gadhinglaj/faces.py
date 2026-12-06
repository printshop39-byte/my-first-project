import fitz,numpy as np,pickle,warnings;warnings.filterwarnings('ignore')
from shapely.geometry import LineString,box
from shapely import union_all,STRtree
from shapely.ops import polygonize
p=fitz.open('g.pdf')[0];R=p.rotation_matrix;clip=box(1400,400,3800,4700)
H={(1.0,1.0,0.498):[], (1.0,0.498,0.624):[]};E=[]
for dr in p.get_drawings():
    if dr['type']!='s' or not dr.get('color'):continue
    col=tuple(round(x,3) for x in dr['color']);w=round(dr.get('width') or 0,2)
    for it in dr['items']:
        if it[0]=='l':pts=[it[1]*R,it[2]*R]
        elif it[0]=='c':pts=[it[1]*R,it[4]*R]
        elif it[0]=='re':r=it[1];pts=[q*R for q in (r.tl,r.tr,r.br,r.bl,r.tl)]
        else:continue
        ls=LineString([(q.x,q.y) for q in pts])
        if ls.length==0 or not ls.intersects(clip):continue
        if w==2.88 and col in H:H[col].append(ls)
        elif col!=(0.0,0.0,0.0) or w>=0.72:E.append(ls)
print('edges',len(E))
net=union_all(E+[clip.exterior]);F=[f for f in polygonize(net) if f.area>20];print('faces',len(F))
out={}
for col,L in H.items():
    tr=STRtree(L);sel=[]
    for f in F:
        idx=tr.query(f);
        if len(idx)==0:continue
        ln=sum(L[i].intersection(f).length for i in idx)
        if ln/f.area>0.012:sel.append(f)
    g=union_all(sel).buffer(0.5).buffer(-0.5);out[col]=g;print(col,len(sel),g.area*3.19**2/1e4,'ha')
pickle.dump(out,open('hatchpoly.pkl','wb'))
