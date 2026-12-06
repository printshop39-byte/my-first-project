import pickle,json
OUT,ZA,AREA,RL,TXT=pickle.load(open('guc.pkl','rb'))
def enc(r):
    o=[];px=py=0
    for la,lo in r:x=round(la*1e5);y=round(lo*1e5);o+=[x-px,y-py];px,py=x,y
    return o
from shapely.geometry import LineString
from shapely.ops import linemerge
m=linemerge([LineString([(b,a) for a,b in l]) for l in RL]);ms=list(getattr(m,'geoms',[m]))
RL2=[[(round(y,5),round(x,5)) for x,y in g.simplify(0.00001).coords] for g in ms]
D={'Z':{k:[[enc(r) for r in pg] for pg in v] for k,v in OUT.items()},'A':{k:[enc(r) for r in v] for k,v in ZA.items()},'H':AREA,'R':[enc(l) for l in RL2],'T':TXT}
open('guc_data.js','w').write('window.GUC='+json.dumps(D,separators=(',',':'),ensure_ascii=False)+';')
print(len(RL2),sum(len(json.dumps(v)) for v in D.values())//1024,'KB')
