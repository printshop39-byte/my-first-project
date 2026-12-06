import pickle,numpy as np,json,warnings,collections;warnings.filterwarnings('ignore')
from shapely.geometry import Polygon,LineString,MultiPolygon
from shapely.ops import unary_union
from shapely import make_valid
from pyproj import Transformer
U2T=Transformer.from_crs(32643,4326,always_xy=True)
P=pickle.load(open('plu.pkl','rb'));M=pickle.load(open('global.pkl','rb'))['aff']
A=lambda S:np.hstack([np.asarray(S,float)[:,:2],np.ones((len(S),1))])@M
def hpoly(paths):
    g=None
    for p in paths:
        if len(p)<3: continue
        pg=make_valid(Polygon(A(p)))
        g=pg if g is None else g.symmetric_difference(pg)
    return g
# lines
LL={'National_higways':'nh','state_highways':'sh','district_roads':'dr','rail-EXISTING':'rail','RAIL-PROPOSED':'rail_prop','canal':'canal','GAS-PIPE-LINE':'gas','river':'riverline','Waterbodies':'waterline',
 'border -district':'b_district','BOUNDARY-TALUKA':'b_taluka','BOUNDARY-VILLAGE':'b_village','BOUNDARY-CATCHMENT AREA':'b_catch','BOUNDARY-COMMAND AREA':'b_command','BOUNDARY-URBAN-COMPLEX':'b_urban','BOUNDARY-URBAN-GROWTH-CENTRE':'b_ugc',
 'BOUNDARY-RURAL-COMPLEX':'b_rural','BOUNDARY-MIDC':'b_midc','MIDC_Boun':'b_midc','BOUNDARY-BUFFER-ZONE':'b_buffer','BOUNDARY-WILD-LIFE':'b_wildlife','BOUNDARY-SANTIONED R.P.':'b_rp','boundary-special-villages':'b_special','road-STUDY GROUP':'road_study','KIL_DISTRICT_OUTER':'b_district','open_forest':'open_forest','Scrub_forest':'scrub_forest','BOUNDARY-VILLAGES-GAOTHAN':'b_gaothan','Modification 16 (4)':'mod164','SANCTIONED US  15(1)':'us151'}
Ln=collections.defaultdict(list)
for L,k in LL.items():
    for g in P.get(L,[]):
        if g[0]!='L' or len(g[1])<2: continue
        ls=LineString(A(g[1])).simplify(4 if k!='b_village' else 6)
        c=np.array(ls.coords);lo,la=U2T.transform(c[:,0],c[:,1]);Ln[k].append(np.round(np.stack([la,lo],1),5).tolist())
# points & texts
PT=collections.defaultdict(list)
SY={'symb-eco-sensitive':'eco','SYMBOL-DEVRAI':'devrai','SYMBOL-TOURIST-PLACES @ 1':'tourist','SYMBOL-LANDSLIDES-VILLAGES':'landslide','sugar-factories':'sugar','SYMBOL-MINEAL-ORES @ 1':'ore','SYMBOL-EXISTING-ORES':'ore_exist','symbol-forts':'fort','SYMBOL-HYDROELECTRIC-PROJECT @ 1':'hydro','SYMBOL-HERITAGE @ 1':'heritage','SYMBOL-HISTORICAL PLACES':'historic','SYMBOL-MANDIR':'mandir','SYMBOL- AIRPORT':'airport','SYMBOL -MUNCIPAL COUNCIL':'mc','SYMBOL -MUNCIPAL COUNCIL @ 1':'mc','SYMBOL - TALUKA @ 1':'taluka','SYMBOL - TALUKA':'taluka','hatch-public-semipublic':'ps'}
for L,k in SY.items():
    for g in P.get(L,[]):
        if g[0]=='I' and g[2][0]>190000 and g[2][1]>190000: x,y=A([g[2]])[0];lo,la=U2T.transform(x,y);PT[k].append([round(la,5),round(lo,5)])
for g in P.get('symbol-dam',[]):
    if g[0]=='L': c=A(g[1]).mean(0);lo,la=U2T.transform(*c);PT['dam'].append([round(la,5),round(lo,5)])
TX=collections.defaultdict(list)
for L,k in {'text-village-names':'village','TEXT-TALUKA':'taluka','text-complex':'complex','TEXT-RIVER':'river','text-reservoirs':'reservoir','SUGAR-TEXT':'sugar','MIDC-TEXT':'midc','TEXT-WILD-LIFE':'wildlife','TEXT-OUTSIDE':'outside','National_higways':'nh','state_highways':'sh'}.items():
    for g in P.get(L,[]):
        if g[0]=='T':
            import re
            t=re.sub(r'\{\\f[^;]*;','',g[1]).replace('}','').replace('\\P',' ').replace('\n',' ').strip()
            if not t: continue
            x,y=A([g[2]])[0];lo,la=U2T.transform(x,y);TX[k].append([t,round(la,5),round(lo,5)])
pickle.dump((Ln,PT,TX),open('lines_ll.pkl','wb'))
print({k:len(v) for k,v in Ln.items()});print({k:len(v) for k,v in PT.items()});print({k:len(v) for k,v in TX.items()})
