import fitz,pickle,numpy as np
from shapely.geometry import Polygon
from shapely import union_all
d=fitz.open('g.pdf');p=d[0];M=p.rotation_matrix
print(p.mediabox,p.cropbox)
COL={(1.0,0.749,0.0):'gaothan',(1.0,1.0,0.498):'residential',(0.0,0.498,1.0):'commercial',(0.875,0.498,1.0):'industrial',(1.0,0.498,0.624):'pubsemi',(0.867,0.647,0.431):'utility',(0.0,1.0,1.0):'water',(0.596,0.596,0.596):'transport',(0.224,0.447,0.0):'forest_leg',(0.541,0.722,0.361):'forest',(0.0,0.561,0.42):'agri',(1.0,0.0,1.0):'magenta',(0.627,0.0,0.69):'purple',(1.0,0.498,0.0):'orange2',(0.0,0.0,0.0):'black'}
G={}
for dr in p.get_drawings():
    f=dr.get('fill')
    if not f:continue
    k=COL.get(tuple(round(x,3) for x in f))
    if not k or k=='black':continue
    rings=[];cur=[]
    for it in dr['items']:
        if it[0]=='l':pts=[it[1],it[2]]
        elif it[0]=='c':pts=[it[1],it[4]]
        elif it[0]=='re':r=it[1];pts=[r.tl,r.tr,r.br,r.bl,r.tl]
        elif it[0]=='qu':q=it[1];pts=[q.ul,q.ur,q.lr,q.ll,q.ul]
        else:continue
        pts=[fitz.Point(x)*M for x in pts]
        if cur and abs(cur[-1][0]-pts[0].x)+abs(cur[-1][1]-pts[0].y)>0.01:
            rings.append(cur);cur=[]
        for q in pts:cur.append((q.x,q.y))
    if cur:rings.append(cur)
    for r in rings:
        if len(r)>=3:
            g=Polygon(r).buffer(0)
            if g.area>0:G.setdefault(k,[]).append(g)
U={}
for k,v in G.items():
    u=union_all(v);b=u.bounds;U[k]=u;print(k,len(v),round(u.area),[round(x) for x in b])
pickle.dump(U,open('pdfzones.pkl','wb'))
