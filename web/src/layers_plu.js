
(function(){
if(!window.PLU)return;var P=window.PLU,LCx=window.LC;
function dec(a){var o=[],x=0,y=0;for(var i=0;i<a.length;i+=2){x+=a[i];y+=a[i+1];o.push([x/1e5,y/1e5]);}return o;}
var rnd=L.canvas({padding:0.3});
function add(g,n,on){if(on)g.addTo(map);if(LCx)LCx.addOverlay(g,'RP-PLU: '+n);}
var ZS={
 regpark:['प्रस्तावित Regional Park',{color:'#556b2f',weight:1,fillColor:'#8fbc5a',fillOpacity:.35},1],
 forest:['वन (Forest)',{color:'#0b5d1e',weight:1,fillColor:'#1b7f35',fillOpacity:.45},1],
 forest_b:['वन हद्द (Forest boundary)',{color:'#0b5d1e',weight:1.5,dashArray:'5 3',fill:false},0],
 wildlife:['अभयारण्य (Wild life)',{color:'#004d00',weight:2,fillColor:'#006400',fillOpacity:.5},1],
 wwf:['WWF / वन्यजीव पट्टा',{color:'#2e7d32',weight:1,fillColor:'#a5d6a7',fillOpacity:.45},1],
 irrigated:['बागायत क्षेत्र (Irrigated)',{color:'#7cb342',weight:.6,fillColor:'#c5e1a5',fillOpacity:.45},1],
 command:['सिंचन Command area',{color:'#00838f',weight:1,fillColor:'#80deea',fillOpacity:.3},0],
 gaothan:['गावठाण (RP)',{color:'#8b1a1a',weight:.8,fillColor:'#e57373',fillOpacity:.6},1],
 municipal:['नगरपरिषद / महापालिका हद्द',{color:'#ad1457',weight:2,fillColor:'#f8bbd0',fillOpacity:.25},1],
 midc_exist:['MIDC – सध्याचे',{color:'#4a148c',weight:2,fillColor:'#9575cd',fillOpacity:.5},1],
 midc_prop:['MIDC – प्रस्तावित',{color:'#6a1b9a',weight:2,dashArray:'6 4',fillColor:'#ce93d8',fillOpacity:.5},1],
 industrial:['औद्योगिक (RP)',{color:'#4a148c',weight:1,fillColor:'#b39ddb',fillOpacity:.5},1],
 water:['जलाशय / Water bodies',{color:'#0d47a1',weight:1,fillColor:'#42a5f5',fillOpacity:.55},1],
 tanks:['तलाव (Tanks)',{color:'#0d47a1',weight:1,fillColor:'#64b5f6',fillOpacity:.55},1],
 river:['नदीपात्र (RP)',{color:'#0d47a1',weight:1,fillColor:'#1e88e5',fillOpacity:.55},1],
 yellow500:['Yellow – गावठाणापासून 500 m (लोकसंख्या ≤5000, UDCPR 5.1.1)',{color:'#f9a825',weight:1,fillColor:'#ffeb3b',fillOpacity:.38},1],
 yellow1500:['Yellow – 500 ते 1500 m (लोकसंख्या >5000 गावांसाठीच)',{color:'#fbc02d',weight:1,dashArray:'5 4',fillColor:'#fff59d',fillOpacity:.3},0],
 corp2km:['महापालिका हद्दीपासून 2 km पट्टा (UDCPR 5.1.1)',{color:'#ef6c00',weight:1.2,dashArray:'6 4',fillColor:'#ffcc80',fillOpacity:.3},1],
 coun1km:['नगरपरिषद हद्दीपासून 1 km पट्टा (UDCPR 5.1.1)',{color:'#ff8f00',weight:1.2,dashArray:'6 4',fillColor:'#ffe0b2',fillOpacity:.3},1]};
var ZP={};var ORDER=['yellow1500','yellow500','corp2km','coun1km','irrigated','command','regpark','wwf','forest','forest_b','wildlife','gaothan','municipal','midc_exist','midc_prop','industrial','water','tanks','river'];
ORDER.forEach(function(k){var z=P.Z[k];if(!z||!ZS[k])return;var g=L.layerGroup();ZP[k]=[];
 z.forEach(function(pg){var rings=pg.map(dec);ZP[k].push(rings);L.polygon(rings,Object.assign({renderer:rnd},ZS[k][1])).bindTooltip('RP: '+ZS[k][0],{sticky:true}).addTo(g);});
 add(g,ZS[k][0]+' ('+(P.A[k]||0)+' km²)',ZS[k][2]);});
var LS={nh:['राष्ट्रीय महामार्ग (RP)',{color:'#c62828',weight:4},0],sh:['राज्य मार्ग (RP)',{color:'#ef6c00',weight:3},0],dr:['जिल्हा रस्ते (RP)',{color:'#f9a825',weight:1.5},0],
 rail:['रेल्वे – सध्याची',{color:'#000',weight:3},1],rail_prop:['रेल्वे – प्रस्तावित',{color:'#000',weight:3,dashArray:'10 6'},1],canal:['कालवा (Canal)',{color:'#0288d1',weight:2.5},1],gas:['Gas pipeline',{color:'#795548',weight:2.5,dashArray:'8 4 2 4'},1],
 riverline:['नदी (RP)',{color:'#1565c0',weight:2},0],waterline:['ओढे / जलस्रोत रेषा (RP)',{color:'#4fc3f7',weight:1},0],
 b_district:['जिल्हा हद्द',{color:'#000',weight:3.5,dashArray:'14 5 3 5'},1],b_taluka:['तालुका हद्द',{color:'#37474f',weight:2.5,dashArray:'10 5'},1],b_village:['गाव हद्दी (RP)',{color:'#9e9e9e',weight:.8},0],
 b_urban:['Urban Complex हद्द (Plan A–E)',{color:'#d81b60',weight:3,dashArray:'12 6'},1],b_ugc:['Urban Growth Centre हद्द',{color:'#8e24aa',weight:2.5,dashArray:'8 5'},1],b_rural:['Rural Dev. Complex हद्द',{color:'#6d4c41',weight:2.5,dashArray:'8 5'},1],
 b_midc:['MIDC हद्द',{color:'#4a148c',weight:2},1],b_buffer:['Buffer zone हद्द',{color:'#2e7d32',weight:2.5,dashArray:'4 4'},1],b_wildlife:['Wild life हद्द',{color:'#1b5e20',weight:3},1],
 b_rp:['मंजूर RP हद्द (Sanctioned)',{color:'#ff6f00',weight:2.5,dashArray:'6 3'},1],b_special:['विशेष गावे हद्द',{color:'#00897b',weight:2,dashArray:'5 5'},1],b_catch:['पाणलोट (Catchment) हद्द',{color:'#0277bd',weight:1.5,dashArray:'3 4'},0],b_command:['Command area हद्द',{color:'#00838f',weight:1.5,dashArray:'3 4'},0],
 road_study:['Study group रस्ते',{color:'#ff5722',weight:2,dashArray:'4 3'},0],open_forest:['खुले वन (Open forest)',{color:'#43a047',weight:1},0],scrub_forest:['झुडपी वन (Scrub forest)',{color:'#9ccc65',weight:1},0],
 mod164:['बदल 16(4)',{color:'#e91e63',weight:3},1],us151:['मंजूर US 15(1)',{color:'#e91e63',weight:3,dashArray:'5 3'},1]};
var LP={};
Object.keys(LS).forEach(function(k){var z=P.L[k];if(!z)return;var g=L.layerGroup();LP[k]=z.map(dec);
 LP[k].forEach(function(c){L.polyline(c,Object.assign({renderer:rnd,opacity:.9},LS[k][1])).bindTooltip('RP: '+LS[k][0],{sticky:true}).addTo(g);});add(g,LS[k][0],LS[k][2]);});
var SYM={eco:['Eco-sensitive','#2e7d32'],devrai:['देवराई','#1b5e20'],tourist:['पर्यटन स्थळ','#f57c00'],landslide:['भूस्खलन गाव','#d50000'],sugar:['साखर कारखाना','#6d4c41'],ore:['खनिज (प्रस्तावित)','#455a64'],ore_exist:['खनिज (सध्याचे)','#263238'],fort:['किल्ला','#5d4037'],hydro:['जलविद्युत प्रकल्प','#0277bd'],heritage:['वारसा स्थळ','#8e24aa'],historic:['ऐतिहासिक स्थळ','#8e24aa'],mandir:['मंदिर','#ff6f00'],airport:['विमानतळ','#000'],mc:['नगरपरिषद','#ad1457'],taluka:['तालुका मुख्यालय','#000'],dam:['धरण','#01579b']};
var sg=L.layerGroup();Object.keys(SYM).forEach(function(k){(P.P[k]||[]).forEach(function(p){L.circleMarker(p,{radius:k==='landslide'?7:5,color:'#fff',weight:1.5,fillColor:SYM[k][1],fillOpacity:1}).bindTooltip('RP: '+SYM[k][0]).addTo(sg);});});add(sg,'खुणा: Eco-sensitive, देवराई, भूस्खलन, पर्यटन, किल्ले, धरणे…',1);
var tl=L.layerGroup(),vt=L.layerGroup();
['taluka','complex','reservoir','wildlife','midc','river'].forEach(function(k){(P.T[k]||[]).forEach(function(t){L.marker([t[1],t[2]],{icon:L.divIcon({className:k==='taluka'?'vname':'iname',html:t[0]}),interactive:false}).addTo(tl);});});
(P.T.village||[]).forEach(function(t){L.marker([t[1],t[2]],{icon:L.divIcon({className:'ugl',html:t[0]}),interactive:false}).addTo(vt);});
add(tl,'नावे: तालुके, Urban complex, जलाशय, नद्या',1);
function vz(){if(map.getZoom()>=13)map.addLayer(vt);else map.removeLayer(vt);}map.on('zoomend',vz);vz();
/* zone analysis data for tool */
var Z3={};Object.keys(ZP).forEach(function(k){if(k==='forest_b')return;Z3[k]={names:ZS[k][0],polys:ZP[k].map(function(r){var o=r[0],s=90,w=180,n=-90,e=-180;o.forEach(function(p){if(p[0]<s)s=p[0];if(p[0]>n)n=p[0];if(p[1]<w)w=p[1];if(p[1]>e)e=p[1];});return {r:o,b:[s,w,n,e]};})};});
['b_urban','b_ugc','b_rural','b_buffer','b_rp','b_special'].forEach(function(k){if(!LP[k])return;var ps=LP[k].filter(function(c){var a=c[0],b=c[c.length-1];return Math.abs(a[0]-b[0])<2e-4&&Math.abs(a[1]-b[1])<2e-4&&c.length>3;});
 if(ps.length)Z3[k]={names:LS[k][0].replace(' हद्द','').replace('हद्द ',''),polys:ps.map(function(o){var s=90,w=180,n=-90,e=-180;o.forEach(function(p){if(p[0]<s)s=p[0];if(p[0]>n)n=p[0];if(p[1]<w)w=p[1];if(p[1]>e)e=p[1];});return {r:o,b:[s,w,n,e]};})};});
window.Z3=Z3;
/* legend */
var lg=document.querySelector('#side .leg');if(lg){var h='<div style="grid-column:1/-1;font-weight:700;color:#b3261e;margin-top:6px">Regional Plan – Proposed Land Use (कोल्हापूर)</div>';
 Object.keys(ZS).forEach(function(k){if(k==='forest_b'||!P.Z[k])return;var s=ZS[k][1];h+='<div class="box" style="border-color:'+s.color+';background:'+s.fillColor+'99"></div><div>'+ZS[k][0]+'</div>';});
 ['b_urban','b_ugc','b_rural','b_district','b_taluka','canal','gas','rail_prop'].forEach(function(k){var s=LS[k][1];h+='<div class="sw" style="border-color:'+s.color+';border-top-style:'+(s.dashArray?'dashed':'solid')+'"></div><div>'+LS[k][0]+'</div>';});
 h+='<div class="box" style="border-color:#ccc;background:#fff"></div><div>इतर सर्व = शेती क्षेत्र (Agriculture zone)</div>';lg.insertAdjacentHTML('beforeend',h);}
})();
