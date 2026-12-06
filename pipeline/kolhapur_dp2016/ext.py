import pymupdf as fitz,pickle
from shapely.geometry import Polygon,box
from shapely import union_all
p=fitz.open('k.pdf')[0]
COL={(1.0,1.0,0.494):'res',(0.494,0.749,1.0):'comm',(0.875,0.494,1.0):'ind',(1.0,0.0,0.0):'psp',(1.0,0.624,0.494):'util',(0.729,0.729,0.729):'trans',(0.247,1.0,0.0):'open',(0.431,0.867,0.431):'ndz',(0.624,1.0,0.494):'lgreen',(0.0,1.0,1.0):'water',(0.867,0.0,0.0):'mil',(0.0,1.0,0.0):'green2',(1.0,0.494,0.0):'orange',(1.0,0.0,1.0):'magenta',(1.0,1.0,0.0):'yellow2',(0.0,0.0,0.0):'black'}
clip=box(150,100,3640,4700)  # exclude legend/title roughly
G={}
for dr in p.get_drawings():
    f=dr.get('fill')
    if not f:continue
    k=COL.get(tuple(round(x,3) for x in f))
    if not k:continue
    if k=='black' and dr['rect'].width*dr['rect'].height<400:continue
    rings=[];cur=[]
    for it in dr['items']:
        if it[0]=='l':pts=[it[1],it[2]]
        elif it[0]=='c':pts=[it[1],it[4]]
        elif it[0]=='re':r=it[1];pts=[r.tl,r.tr,r.br,r.bl,r.tl]
        elif it[0]=='qu':q=it[1];pts=[q.ul,q.ur,q.lr,q.ll,q.ul]
        else:continue
        if cur and abs(cur[-1][0]-pts[0].x)+abs(cur[-1][1]-pts[0].y)>0.01:rings.append(cur);cur=[]
        for q in pts:cur.append((q.x,q.y))
    if cur:rings.append(cur)
    ps=[]
    for r in rings:
        if len(r)>=3:
            g=Polygon(r).buffer(0)
            if g.area>0:ps.append(g)
    if not ps:continue
    # even-odd within one path
    g=ps[0]
    for q in ps[1:]:g=g.symmetric_difference(q)
    G.setdefault(k,[]).append(g)
U={}
for k,v in G.items():
    u=union_all(v).buffer(0);U[k]=u;b=u.bounds;print(k,len(v),round(u.area),[round(x) for x in b],flush=True)
pickle.dump(U,open('pdfz.pkl','wb'))
