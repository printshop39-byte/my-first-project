import warnings;warnings.filterwarnings('ignore')
import json,pickle,ezdxf,numpy as np,simplekml
from ezdxf.enums import TextEntityAlignment
from shapely.geometry import Polygon
from pyproj import Transformer
T=Transformer.from_crs(4326,32643,always_xy=True)
D=json.load(open('data/layers_D2.json'));pre=json.load(open('data/villages.json'));Z=pickle.load(open('data/zones.pkl','rb'))['Z']
u=lambda c:[T.transform(p[1],p[0]) for p in c]
doc=ezdxf.new('R2010',setup=True);doc.units=6;m=doc.modelspace()
if 'MARATHI' not in doc.styles: doc.styles.add('MARATHI',font='Nirmala.ttf')
def lay(n,c):
    if n not in doc.layers: doc.layers.add(n,color=c)
def pl(n,c,pts,closed=False,elev=None):
    lay(n,c);a={'layer':n}
    if elev is not None:a['elevation']=elev
    if len(pts)>1:m.add_lwpolyline(pts,close=closed,dxfattribs=a)
def tx(n,c,t,p,h=3):
    lay(n,c);m.add_text(t,height=h,dxfattribs={'layer':n,'style':'MARATHI'}).set_placement(p,align=TextEntityAlignment.MIDDLE_CENTER)
for r in pre:
    V=r['v'].upper().replace(' ','_')
    for g,R in r['gats']:
        P=u(R[0]);pl(f'{V}_GAT_BOUNDARY',7,P,True);c=Polygon(P).representative_point();tx(f'{V}_GAT_NO',7,g,(c.x,c.y),3)
    for L,c in r['lines']:
        if 'BOUND' in L: pl(f'{V}_VILLAGE_BORDER',6,u(c))
for k,col in [('vroad',2),('vcart',2),('vwater',4),('vriver',5)]:
    for c in D['L'][k]: pl({'vroad':'VILLAGE_ROAD_DXF','vcart':'VILLAGE_CARTTRACK_DXF','vwater':'NALA_DXF','vriver':'RIVER_BANK_DXF'}[k],col,u(c))
RC={'NH':('INFRA_NH_NATIONAL_HIGHWAY',1),'SH':('INFRA_SH_STATE_HIGHWAY',10),'MDR':('INFRA_MDR_MAJOR_DISTRICT_ROAD',30),'ODR':('INFRA_ODR_OTHER_DISTRICT_ROAD',40),'VR':('INFRA_VR_VILLAGE_ROAD',50)}
seen=set()
for r in D['L']['roads']:
    n,c=RC[r['c']]
    for g in r['g']:
        P=u(g);pl(n,c,P)
        if r['r'] and (r['r'],len(seen)//1) not in seen and len(P)>6: seen.add((r['r'],0));tx('INFRA_LABELS',7,r['r'].replace('KOL MD','KOL MDR'),P[len(P)//2],12)
for r in D['L']['rivers']:
    for g in r['g']: P=u(g);pl('INFRA_RIVER',5,P)
    if r['n'] and r['g']: P=u(max(r['g'],key=len));tx('INFRA_LABELS',5,{'Panchganga':'पंचगंगा नदी','Jayanti Nala':'जयंती नाला'}.get(r['n'],r['n']),P[len(P)//2],15)
for p in D['L']['power']:
    n=f"INFRA_POWER_{p['kv']}KV";
    for g in p['g']: P=u(g);pl(n,6,P)
    if p['g']: P=u(max(p['g'],key=len));tx('INFRA_LABELS',6,f"{p['kv']} kV {p['n']}"[:60],P[len(P)//2],8)
for s in D['L']['subs']:
    x,y=T.transform(s['p'][1],s['p'][0]);lay('INFRA_SUBSTATION',6);m.add_circle((x,y),15,dxfattribs={'layer':'INFRA_SUBSTATION'});tx('INFRA_LABELS',6,'उपकेंद्र '+s['n'],(x,y+25),8)
for c in D['L']['rail']: pl('INFRA_RAILWAY',8,u(c))
ZN={'kmc':('ZONE_KMC_MUNICIPAL_LIMIT',211),'green':('ZONE_GREEN_AGRI_INDICATIVE',3),'yellow':('ZONE_YELLOW_200M_INDICATIVE',2),'gaothan':('ZONE_GAOTHAN',1),'built':('ZONE_BUILTUP_LULC',1),'forest':('ZONE_FOREST_LULC',94),'hill':('ZONE_HILL_DONGAR',32),'mining':('ZONE_MINING_LULC',34),'industrial':('ZONE_INDUSTRIAL_MIDC',8),'riverbed':('ZONE_RIVERBED',5),'water50':('ZONE_RIVER_50M_INDICATIVE',4),'flood5':('ZONE_FLOOD_PRONE_0_5M_INDICATIVE',150),'flood10':('ZONE_FLOOD_PRONE_5_10M_INDICATIVE',151),'bl40':('ZONE_NH_SH_BUILDING_LINE_40M',1),'cl75':('ZONE_NH_SH_CONTROL_LINE_75M',11),'powrow':('ZONE_POWER_ROW_INDICATIVE',6),'rail30':('ZONE_RAILWAY_30M_INDICATIVE',8)}
for k,(n,c) in ZN.items():
    g=Z[k];gs=[g] if g.geom_type=='Polygon' else [x for x in getattr(g,'geoms',[]) if x.geom_type=='Polygon']
    for pg in gs:
        pg=pg.simplify(1.0)
        if pg.is_empty or pg.area<50: continue
        ext=list(pg.exterior.coords);pl(n,c,ext,True)
        try:
            h=m.add_hatch(color=c,dxfattribs={'layer':n});h.paths.add_polyline_path(ext,is_closed=True)
            for it in pg.interiors: h.paths.add_polyline_path(list(it.coords),is_closed=True)
            h.set_solid_fill(color=c);h.transparency=0.6
        except Exception: pass
for lv,c in D['C']:
    pl('CONTOUR_25M_INDEX' if lv%25==0 else 'CONTOUR_5M',30 if lv%25==0 else 254,u(c),elev=float(lv))
    if lv%25==0 and len(c)>8: P=u(c);tx('CONTOUR_LABELS',30,f'{lv}',P[len(P)//2],6)
for la,lo,nm in [(16.75,74.0,'47 L/1 (E43L1)'),(16.75,74.25,'47 L/5 (E43L5)'),(16.5,74.0,'47 L/2 (E43L2)'),(16.5,74.25,'47 L/6 (E43L6)')]:
    pts=[];cs=[(lo,la),(lo+.25,la),(lo+.25,la+.25),(lo,la+.25),(lo,la)]
    for (a1,b1),(a2,b2) in zip(cs[:-1],cs[1:]):
        for f in np.linspace(0,1,40,endpoint=False): pts.append(T.transform(a1+(a2-a1)*f,b1+(b2-b1)*f))
    pl('TOPOSHEET_SOI_GRID',4,pts,True);x,y=T.transform(lo+.125,la+.125);tx('TOPOSHEET_SOI_GRID',4,'SOI '+nm,(x,y),120)
doc.saveas('output/Shiye_KasabaBavada_UTM43N_All_Layers.dxf');print('dxf ok')
# KMZ
k=simplekml.Kml(name='शिये व कसबा बावडा – सर्व layers')
def kl(f,name,c,col,w=2):
    x=f.newlinestring(name=name,coords=[(p[1],p[0]) for p in c]);x.style.linestyle.color=col;x.style.linestyle.width=w
f=k.newfolder(name='गट हद्दी')
for r in pre:
    ff=f.newfolder(name=r['v'])
    for g,R in r['gats']:
        p=ff.newpolygon(name=g,outerboundaryis=[(q[1],q[0]) for q in R[0]]);p.style.polystyle.fill=0;p.style.linestyle.color='ffffffff';p.style.linestyle.width=1
    for L,c in r['lines']:
        if 'BOUND' in L: kl(ff,'गाव हद्द',c,'ffff00ff',3)
f=k.newfolder(name='रस्ते (NH/SH/MDR/ODR/VR)')
KC={'NH':'ff0000d5','SH':'ff003dff','MDR':'ff0091ff','ODR':'ff4db7ff','VR':'ff76f1ff'}
for r in D['L']['roads']:
    for g in r['g']: kl(f,(r['r'] or r['c']),g,KC[r['c']],4 if r['c'] in('NH','SH') else 2)
f=k.newfolder(name='नदी / नाले')
for r in D['L']['rivers']:
    for g in r['g']: kl(f,r['n'] or 'नदी',g,'ffe5881e',4)
for g in D['L']['vwater']: kl(f,'ओढा / नाला',g,'ffffdb7f',2)
f=k.newfolder(name='वीज लाईन (MSETCL)')
for p in D['L']['power']:
    for g in p['g']: kl(f,f"{p['kv']} kV {p['n']}",g,'fffb40e0',3)
for s in D['L']['subs']: f.newpoint(name='उपकेंद्र '+s['n'],coords=[(s['p'][1],s['p'][0])])
KZ={'kmc':'40d893ce','yellow':'6000c4f5','gaothan':'80353ae5','forest':'802e7d32','hill':'602d52a0','flood5':'70e5881e','flood10':'60f9ca90','water50':'60f7c34f','bl40':'60504fef','cl75':'50d2cdff','powrow':'608f48f4','industrial':'60aea490','green':'305acf7c'}
f=k.newfolder(name='Zones (indicative)')
for kk,col in KZ.items():
    ff=f.newfolder(name=kk);ff.visibility=0 if kk=='green' else 1
    for pg in D['Z'].get(kk,[]):
        p=ff.newpolygon(name=kk,outerboundaryis=[(q[1],q[0]) for q in pg[0]]);p.style.polystyle.color=col;p.style.linestyle.width=1
f=k.newfolder(name='Contours 5 m');f.visibility=0
for lv,c in D['C']:
    if lv%5==0: x=f.newlinestring(name=f'{lv} m',coords=[(p[1],p[0]) for p in c]);x.style.linestyle.color='ff47b3ff' if lv%25==0 else 'b0a0d9ff';x.style.linestyle.width=2 if lv%25==0 else 1;x.visibility=0
k.document.lookat=simplekml.LookAt(latitude=16.757,longitude=74.255,range=9000)
k.savekmz('output/Shiye_KasabaBavada_GoogleEarth.kmz');print('kmz ok')
