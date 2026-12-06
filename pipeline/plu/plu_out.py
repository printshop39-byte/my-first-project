import pickle,numpy as np,ezdxf,simplekml,warnings;warnings.filterwarnings('ignore')
from ezdxf.enums import TextEntityAlignment
from pyproj import Transformer
T=Transformer.from_crs(4326,32643,always_xy=True)
Z,st=pickle.load(open('zones_ll.pkl','rb'));Ln,PT,TX=pickle.load(open('lines_ll.pkl','rb'))
for k in ['slope20','slope25','slope33']: Z.pop(k,None)
u=lambda c:[T.transform(p[1],p[0]) for p in c]
doc=ezdxf.new('R2010',setup=True);doc.units=6;m=doc.modelspace()
def lay(n,c):
    if n not in doc.layers: doc.layers.add(n,color=c)
ZC={'regpark':('RP_PROPOSED_REGIONAL_PARK',52),'forest':('RP_FOREST',94),'forest_b':('RP_FOREST_BOUNDARY',94),'wildlife':('RP_WILDLIFE_SANCTUARY',96),'wwf':('RP_WWF_BAND',62),'irrigated':('RP_IRRIGATED',82),'command':('RP_COMMAND_AREA',131),'gaothan':('RP_GAOTHAN',1),'municipal':('RP_MUNICIPAL_COUNCIL',221),'midc_exist':('RP_MIDC_EXISTING',190),'midc_prop':('RP_MIDC_PROPOSED',200),'industrial':('RP_INDUSTRIAL',190),'water':('RP_WATER_BODIES',150),'tanks':('RP_TANKS',150),'river':('RP_RIVER',150)}
for k,(n,c) in ZC.items():
    lay(n,c)
    for pg in Z.get(k,[]):
        R=[u(r) for r in pg]
        m.add_lwpolyline(R[0],close=True,dxfattribs={'layer':n})
        if k!='forest_b':
            try:
                h=m.add_hatch(color=c,dxfattribs={'layer':n})
                for r in R: h.paths.add_polyline_path(r,is_closed=True)
                h.transparency=0.6
            except Exception: pass
LC={'nh':('RP_NATIONAL_HIGHWAY',1),'sh':('RP_STATE_HIGHWAY',30),'dr':('RP_DISTRICT_ROAD',50),'rail':('RP_RAIL_EXISTING',7),'rail_prop':('RP_RAIL_PROPOSED',7),'canal':('RP_CANAL',5),'gas':('RP_GAS_PIPELINE',34),'riverline':('RP_RIVER_LINE',5),'waterline':('RP_STREAMS',4),
 'b_district':('RP_BOUNDARY_DISTRICT',7),'b_taluka':('RP_BOUNDARY_TALUKA',8),'b_village':('RP_BOUNDARY_VILLAGE',9),'b_catch':('RP_BOUNDARY_CATCHMENT',4),'b_command':('RP_BOUNDARY_COMMAND',131),'b_urban':('RP_BOUNDARY_URBAN_COMPLEX',221),'b_ugc':('RP_BOUNDARY_URBAN_GROWTH_CENTRE',200),'b_rural':('RP_BOUNDARY_RURAL_COMPLEX',34),'b_midc':('RP_BOUNDARY_MIDC',190),'b_buffer':('RP_BOUNDARY_BUFFER_ZONE',96),'b_wildlife':('RP_BOUNDARY_WILDLIFE',96),'b_rp':('RP_BOUNDARY_SANCTIONED_RP',30),'b_special':('RP_BOUNDARY_SPECIAL_VILLAGES',130),'road_study':('RP_ROAD_STUDY_GROUP',20),'open_forest':('RP_OPEN_FOREST',92),'scrub_forest':('RP_SCRUB_FOREST',72),'b_gaothan':('RP_BOUNDARY_GAOTHAN',1),'mod164':('RP_MODIFICATION_16_4',6),'us151':('RP_SANCTIONED_US_15_1',6)}
for k,(n,c) in LC.items():
    lay(n,c)
    for l in Ln.get(k,[]):
        if len(l)>1: m.add_lwpolyline(u(l),dxfattribs={'layer':n})
lay('RP_SYMBOLS',6);lay('RP_TEXT',7)
SN={'eco':'ECO','devrai':'DEVRAI','tourist':'TOURIST','landslide':'LANDSLIDE','sugar':'SUGAR','ore':'ORE','ore_exist':'ORE-EX','fort':'FORT','hydro':'HYDRO','heritage':'HERITAGE','historic':'HISTORIC','mandir':'MANDIR','airport':'AIRPORT','mc':'MC','taluka':'TALUKA HQ','dam':'DAM'}
for k,pts in PT.items():
    for la,lo in pts:
        x,y=T.transform(lo,la);m.add_circle((x,y),60,dxfattribs={'layer':'RP_SYMBOLS'});m.add_text(SN.get(k,k),height=40,dxfattribs={'layer':'RP_SYMBOLS'}).set_placement((x+80,y),align=TextEntityAlignment.MIDDLE_LEFT)
H={'village':40,'taluka':300,'complex':150,'river':100,'reservoir':100,'sugar':60,'midc':80,'wildlife':150,'outside':200,'nh':80,'sh':80}
for k,tt in TX.items():
    for t,la,lo in tt:
        if not(15.5<la<17.4 and 73.5<lo<74.8): continue
        x,y=T.transform(lo,la);m.add_text(t,height=H.get(k,50),dxfattribs={'layer':'RP_TEXT'}).set_placement((x,y),align=TextEntityAlignment.MIDDLE_CENTER)
doc.saveas('/home/claude/geo/Kolhapur_RP_PLU_UTM43N.dxf');print('dxf')
k=simplekml.Kml(name='Kolhapur Regional Plan – Proposed Land Use')
KZ={'regpark':'5a5abc8f','forest':'80357f1b','wildlife':'90006400','wwf':'70a7d6a5','irrigated':'70a5e1c5','command':'50eade80','gaothan':'a07373e5','municipal':'60d0bbf8','midc_exist':'a0db7595','midc_prop':'a0d893ce','industrial':'a0db9db3','water':'b0f5a542','tanks':'b0f5b564','river':'b0e5881e'}
f=k.newfolder(name='Zones')
for kk,col in KZ.items():
    ff=f.newfolder(name=kk)
    for pg in Z.get(kk,[]):
        p=ff.newpolygon(name=kk,outerboundaryis=[(q[1],q[0]) for q in pg[0]],innerboundaryis=[[(q[1],q[0]) for q in r] for r in pg[1:]]);p.style.polystyle.color=col;p.style.linestyle.width=0.5
f=k.newfolder(name='Boundaries & roads')
for kk,col,w in [('b_district','ff000000',4),('b_taluka','ff4f4737',2),('b_urban','ff601bd8',3),('b_ugc','ffaa248e',2),('b_rural','ff414c6d',2),('nh','ff2828c6',4),('sh','ff006cef',3),('canal','ffd18802',2),('gas','ff485579',2),('rail_prop','ff000000',2)]:
    ff=f.newfolder(name=kk)
    for l in Ln.get(kk,[]):
        x=ff.newlinestring(name=kk,coords=[(q[1],q[0]) for q in l]);x.style.linestyle.color=col;x.style.linestyle.width=w
f=k.newfolder(name='Symbols')
for kk,pts in PT.items():
    for la,lo in pts: f.newpoint(name=SN.get(kk,kk),coords=[(lo,la)])
k.document.lookat=simplekml.LookAt(latitude=16.45,longitude=74.15,range=150000)
k.savekmz('/home/claude/geo/Kolhapur_RP_PLU_GoogleEarth.kmz');print('kmz')
