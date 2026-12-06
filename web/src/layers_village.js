
(function(){
if(typeof D2==='undefined')return;
var LCx=window.LC;function add(g,name){if(LCx)LCx.addOverlay(g,name);}
var rnd=L.canvas({padding:0.3});
function lab(p,t,cls){return L.marker(p,{icon:L.divIcon({className:cls||'iname',html:t}),interactive:false});}
function mid(c){return c[Math.floor(c.length/2)];}
/* village names */
var vn=L.layerGroup();D2.labels.forEach(function(l){lab([l[1],l[2]],l[0]==='Shiye'?'शिये / Shiye':'कसबा बावडा / Kasaba Bavada','vname').addTo(vn);});vn.addTo(map);add(vn,'शिये / बावडा – गाव नावे');
/* DXF village lines */
var vl=L.layerGroup();
D2.L.vroad.forEach(function(c){L.polyline(c,{color:'#ffe066',weight:1.6,opacity:.9,renderer:rnd,interactive:false}).addTo(vl);});
D2.L.vcart.forEach(function(c){L.polyline(c,{color:'#ffe066',weight:1.2,dashArray:'4 3',renderer:rnd,interactive:false}).addTo(vl);});
vl.addTo(map);add(vl,'शिये/बावडा – गाव नकाशातील रस्ते, पाणंद, पायवाट');
var vw=L.layerGroup();
D2.L.vwater.forEach(function(c){L.polyline(c,{color:'#7fdbff',weight:2,renderer:rnd}).bindTooltip('ओढा / नाला (गाव नकाशा)',{sticky:true}).addTo(vw);});
D2.L.vriver.forEach(function(c){L.polyline(c,{color:'#40c4ff',weight:2,renderer:rnd}).bindTooltip('नदी / नाला काठ (गाव नकाशा)',{sticky:true}).addTo(vw);});
vw.addTo(map);add(vw,'शिये/बावडा – ओढे, नाले, नदीकाठ (गाव नकाशा)');
/* rivers OSM */
var rv=L.layerGroup();D2.L.rivers.forEach(function(r){r.g.forEach(function(c){L.polyline(c,{color:'#1e88e5',weight:4,opacity:.85}).bindTooltip((r.n||'नदी')+' नदी',{sticky:true}).addTo(rv);});
 if(r.n&&r.g.length){var lc=r.g.reduce(function(a,b){return b.length>a.length?b:a});lab(mid(lc),r.n==='Panchganga'?'पंचगंगा नदी':(r.n==='Jayanti Nala'?'जयंती नाला':r.n)).addTo(rv);}});
rv.addTo(map);add(rv,'पंचगंगा नदी / जयंती नाला');
/* official roads */
var RS={NH:['राष्ट्रीय महामार्ग',{color:'#d50000',weight:6}],SH:['राज्य मार्ग',{color:'#ff3d00',weight:5}],MDR:['प्रमुख जिल्हा मार्ग',{color:'#ff9100',weight:4}],ODR:['इतर जिल्हा मार्ग',{color:'#ffb74d',weight:3}],VR:['ग्राम रस्ता',{color:'#fff176',weight:2}]};
var RG={};Object.keys(RS).forEach(function(k){RG[k]=L.layerGroup();});
var seen={};
D2.L.roads.forEach(function(r){var st=RS[r.c];var nm=(r.r?r.r.replace('KOL MD','KOL MDR')+' – ':'')+st[0]+(r.n?' ('+r.n+')':'');
 r.g.forEach(function(c){L.polyline(c,Object.assign({opacity:.95,renderer:rnd},st[1])).bindTooltip(nm,{sticky:true}).addTo(RG[r.c]);
  if(r.r&&!seen[r.r]&&c.length>6){seen[r.r]=1;lab(mid(c),r.r.replace('KOL MD','KOL MDR')).addTo(RG[r.c]);}});});
['NH','SH','MDR','ODR','VR'].forEach(function(k){RG[k].addTo(map);add(RG[k],{NH:'NH 48 / NH 166 / NH 166G राष्ट्रीय महामार्ग',SH:'SH 128 / SH 128D / SH 136 राज्य मार्ग',MDR:'KOL MDR 1 / 2 प्रमुख जिल्हा मार्ग',ODR:'इतर जिल्हा मार्ग (ODR)',VR:'ग्राम रस्ता (VR)'}[k]);});
/* power */
var PC={400:'#6a1b9a',220:'#e040fb',132:'#ff80ab',110:'#f06292',66:'#ffab91',33:'#ffcc80'};
var pw=L.layerGroup();D2.L.power.forEach(function(p){p.g.forEach(function(c){L.polyline(c,{color:PC[p.kv]||'#ff80ab',weight:p.kv>=220?3:2.2,dashArray:'10 6'}).bindTooltip((p.n||(p.kv+' kV line'))+' · '+p.kv+' kV'+(p.o?' · '+p.o:''),{sticky:true}).addTo(pw);});});
D2.L.subs.forEach(function(s){L.circleMarker(s.p,{radius:6,color:'#000',weight:2,fillColor:'#e040fb',fillOpacity:1}).bindTooltip('उपकेंद्र: '+(s.n||'Substation')+(s.v?' ('+s.v.split(' ').map(function(x){return (+x/1000)+''}).join('/')+' kV)':'')).addTo(pw);});
pw.addTo(map);add(pw,'MSETCL वीज लाईन 400/220/110 kV + उपकेंद्रे');
var rl=L.layerGroup();D2.L.rail.forEach(function(c){L.polyline(c,{color:'#000',weight:4}).addTo(rl);L.polyline(c,{color:'#fff',weight:2,dashArray:'8 8'}).bindTooltip('रेल्वे मार्ग',{sticky:true}).addTo(rl);});
rl.addTo(map);add(rl,'रेल्वे मार्ग');
/* zones */
var ZS2={kmc:['कोल्हापूर महापालिका हद्द (कसबा बावडा – DP लागू)',{color:'#7b1fa2',weight:2,dashArray:'8 5',fillColor:'#ce93d8',fillOpacity:.08}],
 green:['Green / शेती क्षेत्र – शिये (indicative)',{color:'#7ccf5a',weight:1,fillColor:'#7ccf5a',fillOpacity:.18}],
 yellow:['Yellow zone – शिये गावठाणापासून 200 m (indicative)',{color:'#f5c400',weight:1.5,fillColor:'#f5c400',fillOpacity:.35}],
 gaothan:['गावठाण (गाव नकाशा)',{color:'#b71c1c',weight:2,fillColor:'#e53935',fillOpacity:.45}],
 built:['वस्ती / Built-up (LULC + गावठाण)',{color:'#d7261e',weight:1,fillColor:'#d7261e',fillOpacity:.25}],
 forest:['वन क्षेत्र (NRSC LULC)',{color:'#1b5e20',weight:1.5,fillColor:'#2e7d32',fillOpacity:.45}],
 hill:['डोंगर क्षेत्र (गाव नकाशा) – मृद संधारण',{color:'#a0522d',weight:1.5,fillColor:'#a0522d',fillOpacity:.35}],
 mining:['खाण क्षेत्र (LULC)',{color:'#5d4037',weight:1,fillColor:'#795548',fillOpacity:.4}],
 industrial:['औद्योगिक क्षेत्र (MIDC शिरोली इ.)',{color:'#455a64',weight:1,fillColor:'#90a4ae',fillOpacity:.35}],
 riverbed:['नदीपात्र – पंचगंगा',{color:'#0d47a1',weight:1,fillColor:'#1565c0',fillOpacity:.45}],
 water50:['नदीकाठापासून 50 m पट्टा (indicative)',{color:'#0288d1',weight:1,dashArray:'4 3',fillColor:'#4fc3f7',fillOpacity:.3}],
 flood5:['पूर-प्रवण: नदी पातळीपासून 0–5 m उंची (indicative)',{color:'#0d47a1',weight:1,fillColor:'#1e88e5',fillOpacity:.4}],
 flood10:['पूर-प्रवण: नदी पातळीपासून 5–10 m उंची (indicative)',{color:'#42a5f5',weight:1,fillColor:'#90caf9',fillOpacity:.35}],
 bl40:['NH/SH Building line – मध्यरेषेपासून 40 m',{color:'#c62828',weight:1,fillColor:'#ef5350',fillOpacity:.25}],
 cl75:['NH/SH Control line – 40 ते 75 m',{color:'#ef9a9a',weight:1,dashArray:'6 4',fillColor:'#ffcdd2',fillOpacity:.25}],
 powrow:['वीज लाईन Right-of-Way पट्टा (indicative)',{color:'#ad1457',weight:1,fillColor:'#f48fb1',fillOpacity:.35}],
 rail30:['रेल्वे हद्दीपासून 30 m (indicative)',{color:'#212121',weight:1,fillColor:'#616161',fillOpacity:.3}]};
var on={kmc:1,gaothan:1,yellow:1,forest:1,hill:1,riverbed:1,water50:1,flood5:1,flood10:1,bl40:1,cl75:1,powrow:1};
Object.keys(ZS2).forEach(function(k){var z=D2.Z[k];if(!z||!z.length)return;var g=L.layerGroup();
 z.forEach(function(pg){L.polygon(pg,Object.assign({renderer:rnd},ZS2[k][1])).bindTooltip(ZS2[k][0],{sticky:true}).addTo(g);});
 if(on[k])g.addTo(map);add(g,'Zone (शिये/बावडा): '+ZS2[k][0]);});
/* contours */
var c5=L.layerGroup(),c25=L.layerGroup(),cl=L.layerGroup(),cg=L.layerGroup([c5,c25]);
D2.C.forEach(function(r){var idx=r[0]%25==0;L.polyline(r[1],{color:idx?'#ffb347':'#ffd9a0',weight:idx?2:.9,opacity:idx?.95:.75,renderer:rnd}).bindTooltip(r[0]+' m',{sticky:true}).addTo(idx?c25:c5);
 if(r[1].length>8)lab(mid(r[1]),r[0]+' m',idx?'ctl':'ctl ctl5').addTo(cl);});
cg.addTo(map);function zl(){if(map.hasLayer(cg)&&map.getZoom()>=15)map.addLayer(cl);else map.removeLayer(cl);}map.on('zoomend overlayadd overlayremove',zl);zl();
add(cg,'Contours 5 m – शिये/बावडा (Copernicus DEM)');
/* toposheets */
var tg=L.layerGroup();[[16.75,74.0],[16.75,74.25],[16.5,74.0],[16.5,74.25]].forEach(function(s){var b=[[s[0],s[1]],[s[0]+.25,s[1]+.25]];
 L.rectangle(b,{color:'#00e5ff',weight:2.5,fill:false,dashArray:'10 6',interactive:false}).addTo(tg);lab([s[0]+.125,s[1]+.125],'SOI '+TOPO(s[0]+.1,s[1]+.1).replace('(','<br><small>(')+'</small>','tsl').addTo(tg);});
tg.addTo(map);add(tg,'SOI toposheet हद्दी – शिये/बावडा (47 L/1,2,5,6)');
/* legend entries */
var lg=document.querySelector('#side .leg');if(lg){var h='';
 [['sw','#d50000','NH राष्ट्रीय महामार्ग'],['sw','#ff3d00','SH राज्य मार्ग'],['sw','#ff9100','MDR प्रमुख जिल्हा मार्ग'],['sw','#e040fb','220 kV वीज लाईन (400 kV जांभळी, 110 kV गुलाबी)'],['sw','#000','रेल्वे'],['box','#ce93d8','महापालिका हद्द (कसबा बावडा)'],['box','#1e88e5','पूर-प्रवण 0–5 m (indicative)'],['box','#90caf9','पूर-प्रवण 5–10 m (indicative)'],['box','#ef5350','NH/SH Building line 40 m'],['box','#ffcdd2','NH/SH Control line 75 m'],['box','#f48fb1','वीज लाईन RoW'],['box','#90a4ae','औद्योगिक (MIDC)'],['box','#795548','खाण क्षेत्र']].forEach(function(x){
  h+='<div class="'+x[0]+'" style="border-color:'+x[1]+(x[0]==='box'?';background:'+x[1]+'88':'')+'"></div><div>'+x[2]+'</div>';});lg.insertAdjacentHTML('beforeend',h);}
window.Z2={};Object.keys(D2.Z).forEach(function(k){window.Z2[k]={type:'MultiPolygon',c:D2.Z[k]};});
})();
