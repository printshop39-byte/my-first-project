
(function(){
/* ================= DATA ================= */
var GATS=[];           // {v,g,R:[[ [lat,lng],...]], bb:[s,w,n,e]}
var VILL={};           // name -> {layer?, upl:bool}
function bbox(R){var s=90,w=180,n=-90,e=-180;R.forEach(function(r){r.forEach(function(p){if(p[0]<s)s=p[0];if(p[0]>n)n=p[0];if(p[1]<w)w=p[1];if(p[1]>e)e=p[1];});});return [s,w,n,e];}
function addGat(v,g,R){GATS.push({v:v,g:String(g),R:R,bb:bbox(R)});VILL[v]=VILL[v]||{};}
G4.forEach(function(o){addGat(o[0],o[1],o[2]);});
window.GATS=GATS;

/* ================= UI ================= */
var aside=document.getElementById('side');
var firstH2=aside.querySelector('h2');
var box=document.createElement('div');box.id='toolBox';
box.innerHTML=
'<h2>🎯 गट व वर्तुळ निवडा</h2>'+
'<div class="trow"><label>गाव<br><select id="tV"></select></label><label>गट नं.<br><input id="tG" list="tGL" placeholder="उदा. 191" style="width:90px"></label><button id="tGo" class="tbtn">जा</button></div><datalist id="tGL"></datalist>'+
'<div class="trow"><button id="tClick" class="tbtn tbtn2">📍 नकाशावर click करून मध्यबिंदू ठेवा</button></div>'+
'<div class="trow"><label>आकार<br><select id="tMode"><option value="d">व्यास</option><option value="r">त्रिज्या</option></select></label><label>मीटर<br><input id="tSize" type="number" min="1" step="1" value="50" style="width:80px"></label><label>गट हद्दीपासून<br><input id="tBuf" type="number" min="0" step="5" value="50" style="width:70px"> m</label></div>'+
'<div class="tnote">वर्तुळाचा लाल मध्यबिंदू ओढून (drag) हलवता येतो. Enter दाबा किंवा "जा" दाबा.</div>'+
'<div id="tRes"></div>';
aside.insertBefore(box,firstH2);
var up=document.createElement('div');up.id='uplBox';
up.innerHTML='<h2>📂 दुसरे गाव जोडा (Mahabhumi DXF)</h2>'+
'<input type="file" id="uFile" accept=".dxf"> <div id="uStat" class="tnote">Mahabhumi / Bhunakasha ची गाव नकाशा DXF निवडा. गट हद्दी व नंबर आपोआप वाचले जातील.</div>'+
'<div id="uStep2" style="display:none">'+
 '<div class="trow"><label>गाव<br><input id="uName" style="width:150px"></label><label>तालुका<br><input id="uTal" style="width:110px"></label><label>जिल्हा<br><input id="uDist" style="width:110px"></label></div>'+
 '<div class="trow"><label>प्रमाण 1 :<br><input id="uScale" type="number" style="width:90px"></label><label>DXF एकक<br><select id="uUnit"><option value="mm">mm (कागदावरचे)</option><option value="m">मीटर (जमिनीवरचे)</option></select></label></div>'+
 '<div class="trow"><input id="uQ" style="width:200px" placeholder="गाव शोधा (उदा. Shiye, Karvir)"><button id="uFind" class="tbtn">शोधा व ठेवा</button><button id="uHere" class="tbtn tbtn2">सध्याच्या नकाशावर ठेवा</button></div>'+
 '<div class="trow"><label>फिरवा (°)<br><input id="uRot" type="number" step="0.1" value="0" style="width:70px"></label><label>Scale सुधार %<br><input id="uSc" type="number" step="0.1" value="100" style="width:70px"></label><label>पारदर्शकता<br><input id="uOp" type="range" min="0.2" max="1" step="0.05" value="0.9"></label></div>'+
 '<div class="trow"><button id="uCP" class="tbtn tbtn2">🎯 Control points (अचूक बसवा)</button><button id="uCPx" class="tbtn">Points पुसा</button></div>'+
 '<div id="uCPinfo" class="tnote">पिवळा चौकोन ओढून नकाशा हलवा. अचूकतेसाठी: "Control points" दाबा → आधी DXF नकाशावरची खूण (रस्ता/ओढा/हद्दीचा कोपरा) click करा → मग satellite वर तीच खरी जागा click करा. किमान 2, शक्यतो 3–4 जोड्या, नकाशाच्या वेगवेगळ्या कोपऱ्यांत.</div>'+
 '<div class="trow"><button id="uDone" class="tbtn" style="background:#1f6f3f;color:#fff">✔ पूर्ण – गट नकाशात जोडा</button></div>'+
'</div>'+
'<div id="uSaved"></div>';
aside.insertBefore(up,firstH2);
function $(i){return document.getElementById(i)}
function esc(t){return String(t).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]});}
function fillVill(sel){var vs=Object.keys(VILL).sort();$('tV').innerHTML=vs.map(function(v){return '<option'+(v===sel?' selected':'')+'>'+esc(v)+'</option>'}).join('');fillGL();}
function fillGL(){var v=$('tV').value;$('tGL').innerHTML=GATS.filter(function(g){return g.v===v}).map(function(g){return '<option value="'+esc(g.g)+'">'}).join('');}
$('tV').onchange=fillGL;
fillVill('Malagewadi');

/* ================= SELECTION + ANALYSIS ================= */
var selLayer=L.layerGroup().addTo(map),cm=null;var SEL=null;window.SEL=null;
var hidden191=false;
function hide191(){if(hidden191)return;hidden191=true;if(window.LC)LC._layers.forEach(function(o){if(o.overlay&&/गट 191 – 50 m/.test(o.name)&&map.hasLayer(o.layer))map.removeLayer(o.layer);});}
function radius(){var s=+$('tSize').value||50;return $('tMode').value==='d'?s/2:s;}
function findGat(v,g){g=String(g).trim().toLowerCase();var c=GATS.filter(function(o){return o.v===v&&o.g.toLowerCase()===g});
 if(!c.length)c=GATS.filter(function(o){return o.v===v&&o.g.toLowerCase().split(/[\/,]/).map(function(x){return x.replace('?','')}).indexOf(g)>=0});return c;}
function gatAt(lat,lng){var best=null;GATS.forEach(function(o){var b=o.bb;if(lat<b[0]||lat>b[2]||lng<b[1]||lng>b[3])return;
  var loc=new GEO.Local(lat,lng);var R=o.R.map(function(r){return r.map(function(p){return loc.fwd(p[0],p[1])})});
  if(R.some(function(r){return GEO.pip([0,0],r)})){var A=R.reduce(function(s,r){return s+GEO.area(r)},0);if(!best||A<best.A)best={o:o,A:A};}});return best&&best.o;}
function run(center,gObjs){
 hide191();
 var lat=center[0],lng=center[1],loc=new GEO.Local(lat,lng),r=radius(),buf=+$('tBuf').value||0;
 var P=function(o){return o.R.map(function(rr){return rr.map(function(p){return loc.fwd(p[0],p[1])})})};
 var circ=GEO.circle([0,0],r,96);
 var host=gObjs&&gObjs.length?gObjs:null; if(!host){var h=gatAt(lat,lng);host=h?[h]:null;}
 var hostP=host?[].concat.apply([],host.map(P)):null;
 var dLat=(r+buf+3000)/111000,dLng=dLat/Math.cos(lat*Math.PI/180);
 var inC=[],inB=[];
 GATS.forEach(function(o){var b=o.bb;if(b[2]<lat-dLat||b[0]>lat+dLat||b[3]<lng-dLng||b[1]>lng+dLng)return;
   var Pg=P(o);var dc=GEO.ptPolys([0,0],Pg);
   var isHost=host&&host.indexOf(o)>=0;
   if(dc<=r){var ar=GEO.interArea([circ],Pg);inC.push({o:o,d:dc,a:ar,host:isHost});}
   if(hostP&&!isHost){var db=GEO.polyDist(hostP,Pg);if(db<=buf){var c2=GEO.centroid(Pg[0]),ch=GEO.centroid(hostP[0]);inB.push({o:o,d:db,cc:Math.hypot(c2[0]-ch[0],c2[1]-ch[1])});}}
 });
 inC.sort(function(a,b){return b.a-a.a});inB.sort(function(a,b){return a.d-b.d||a.cc-b.cc});
 // draw
 selLayer.clearLayers();
 if(host)host.forEach(function(o){L.polygon(o.R,{color:'#ffeb3b',weight:3,fill:true,fillOpacity:.08,interactive:false}).addTo(selLayer);});
 L.circle([lat,lng],{radius:r,color:'#ff1744',weight:3,fill:true,fillOpacity:.12,interactive:false}).addTo(selLayer);
 if(buf>0&&hostP){/* buffer outline approx: draw dashed polygon offset via circles skipped; show circle of buf around boundary not computed */}
 if(cm)map.removeLayer(cm);
 cm=L.marker([lat,lng],{draggable:true,icon:L.divIcon({className:'tcm',html:'<div></div>',iconSize:[16,16]})}).addTo(map);
 cm.on('dragend',function(){var p=cm.getLatLng();run([p.lat,p.lng],null);});
 inC.forEach(function(x){if(!x.host)L.polygon(x.o.R,{color:'#ff9100',weight:2,dashArray:'5 4',fill:true,fillOpacity:.15,interactive:false}).addTo(selLayer);});
 // results
 var hostName=host?host.map(function(o){return o.g}).join(', '):'–',vName=host?host[0].v:'';
 var u=GEO.utm(lat,lng),area=hostP?hostP.reduce(function(s,rr){return s+GEO.area(rr)},0):0;
 SEL={lat:lat,lng:lng,E:u.E,N:u.N,zone:u.zone,v:vName,g:hostName,area:area,diam:2*r,buf:buf};window.SEL=SEL;
 var inside=hostP?GEO.interArea([circ],hostP):0,circA=Math.PI*r*r;
 var concl=host?(inC.length===1&&inC[0].host?('व्यास '+fmt(2*r)+' m चे वर्तुळ पूर्णपणे गट '+hostName+' च्या आत येते. इतर कोणताही गट वर्तुळात येत नाही.'):('वर्तुळात एकूण '+inC.length+' गट येतात (गट '+hostName+' सह).')):'मध्यबिंदू कोणत्याही गटात नाही (रस्ता/ओढा/गावाबाहेर).';
 var h='<div class="tsum"><b>'+esc(vName||'')+' गट '+esc(hostName)+'</b> · व्यास '+fmt(2*r)+' m (त्रिज्या '+fmt(r)+' m)<br>'+
   'Lat/Long: '+lat.toFixed(7)+', '+lng.toFixed(7)+'<br>UTM '+u.zone+'N: '+u.E.toFixed(2)+' E, '+u.N.toFixed(2)+' N'+(host?'<br>गट क्षेत्र: '+(area/10000).toFixed(2)+' हे. · वर्तुळ गटात: '+fmt(inside)+' / '+fmt(circA)+' m²':'')+'</div>'+
   '<p class="tconc">'+concl+'</p>'+
   '<h3>वर्तुळात येणारे गट</h3><table class="tt"><thead><tr><th>गाव</th><th>गट</th><th>वर्तुळातील क्षेत्र (m²)</th><th>मध्यापासून (m)</th></tr></thead><tbody>'+
   inC.map(function(x){return '<tr'+(x.host?' class="thost"':'')+'><td>'+esc(x.o.v)+'</td><td>'+esc(x.o.g)+'</td><td>'+fmt(x.a)+'</td><td>'+x.d.toFixed(1)+'</td></tr>'}).join('')+'</tbody></table>';
 $('tRes').innerHTML=h;
 // update existing sidebar tables used by print
 var w=$('w50');if(w){w.innerHTML=inB.map(function(x){return '<tr><td>'+esc(x.o.v)+'</td><td>'+esc(x.o.g)+'</td><td>'+x.d.toFixed(1)+'</td><td>'+fmt(x.cc)+'</td></tr>'}).join('')||'<tr><td colspan="4">या अंतरात इतर गट नाहीत</td></tr>';}
 retitle(hostName,buf,2*r,vName);
 zones(loc,hostP,circ,r,hostName);
 var t=$('prTitle');if(t)t.value=(vName?vName+' ':'')+'गट '+hostName+' – स्थान नकाशा (व्यास '+fmt(2*r)+' m)';
 var pc=$('prCen');if(pc&&pc.options[1])pc.options[1].text='निवडलेले वर्तुळ (गट '+hostName+')';
}
function fmt(x){return isNaN(x)?'–':Math.round(x).toLocaleString('en-IN');}
function retitle(g,buf,d,v){aside.querySelectorAll('h2').forEach(function(h){
  if(/हद्दीपासून .* आत येणारे गट/.test(h.textContent))h.textContent='गट '+g+' च्या हद्दीपासून '+buf+' m आत येणारे गट';
  if(/^गट .* मध्यबिंदू$/.test(h.textContent.trim()))h.textContent='गट '+g+' मध्यबिंदू';});}
function zones(loc,hostP,circ,r,g){
 if(!D.Z)return;var names={forest:'वन क्षेत्र (LULC)',hill:'डोंगर क्षेत्र',built2:'गावठाण / वस्ती',yellow2:'Yellow 200 m (indicative)',green2:'Green / शेती (indicative)',water50:'नदी/तलाव 50 m पट्टा'};
 var rows=[];
 for(var k in names){var z=D.Z[k];if(!z)continue;var polys=(z.type==='MultiPolygon'?z.c:[z.c]).map(function(pg){return pg[0].map(function(p){return loc.fwd(p[0],p[1])})});
   var inG=hostP?GEO.interArea(hostP,polys):NaN,d=hostP?GEO.polyDist(hostP,polys):GEO.ptPolys([0,0],polys);
   if(d>20000)continue;rows.push([names[k],inG>1?(inG/10000).toFixed(2)+' हे.':'–',Math.round(d)]);}
 rows.sort(function(a,b){return a[2]-b[2]});
 var zt=$('ztab');if(zt){var tb=zt.tagName==='TBODY'?zt:zt.querySelector('tbody')||zt;tb.innerHTML=rows.map(function(r){return '<tr><td>'+r[0]+'</td><td>'+r[1]+'</td><td>'+r[2]+'</td></tr>'}).join('');
   var th=(zt.closest('table')||zt).querySelector('thead');if(th)th.innerHTML='<tr><th>Zone / क्षेत्र</th><th>गट '+esc(g)+' मध्ये</th><th>अंतर (m)</th></tr>';}
 var zc=$('zconcl');if(zc){var inZ=rows.filter(function(r){return r[2]===0}).map(function(r){return r[0]});zc.textContent='गट '+g+': '+(inZ.length?inZ.join(', ')+' मध्ये येतो/स्पर्श करतो.':'वरील कोणत्याही zone मध्ये येत नाही.')+' (Zones indicative – या 4 गावांच्या परिसरासाठीच उपलब्ध)';}
}
function goGat(){var c=findGat($('tV').value,$('tG').value);if(!c.length){$('tRes').innerHTML='<p class="terr">"'+esc($('tG').value)+'" हा गट '+esc($('tV').value)+' मध्ये सापडला नाही.</p>';return;}
 var loc=new GEO.Local(c[0].R[0][0][0],c[0].R[0][0][1]);var big=c[0].R.reduce(function(a,b){return b.length>a.length?b:a});var ip=GEO.interior(big.map(function(p){return loc.fwd(p[0],p[1])}));var ll=loc.inv(ip[0],ip[1]);
 run(ll,c);var b=L.latLngBounds(c[0].R[0]);map.fitBounds(b.pad(0.8),{maxZoom:18});}
$('tGo').onclick=goGat;$('tG').addEventListener('keydown',function(e){if(e.key==='Enter')goGat();});
['tSize','tBuf','tMode'].forEach(function(i){$(i).addEventListener('change',function(){if(SEL)run([SEL.lat,SEL.lng],SEL.g&&SEL.v?findGat(SEL.v,SEL.g.split(', ')[0]):null);});});
var clickMode=false;$('tClick').onclick=function(){clickMode=!clickMode;this.classList.toggle('ton',clickMode);this.textContent=clickMode?'✋ आता नकाशावर click करा…':'📍 नकाशावर click करून मध्यबिंदू ठेवा';map.getContainer().style.cursor=clickMode?'crosshair':'';};
map.on('click',function(e){if(CPmode)return;if(!clickMode)return;clickMode=false;$('tClick').classList.remove('ton');$('tClick').textContent='📍 नकाशावर click करून मध्यबिंदू ठेवा';map.getContainer().style.cursor='';run([e.latlng.lat,e.latlng.lng],null);});
// print centre uses SEL
window._selCentre=function(){return SEL?L.latLng(SEL.lat,SEL.lng):null};

/* ================= PHASE 2: DXF UPLOAD ================= */
var U=null,uLayer=L.layerGroup().addTo(map),handle=null,CPmode=false,cpStage=0,CP=[],cpLayer=L.layerGroup().addTo(map);
function loadJSTS(cb){if(window.jsts)return cb();var s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/jsts@2.12.1/dist/jsts.min.js';s.onload=function(){cb()};s.onerror=function(){$('uStat').textContent='JSTS library लोड झाली नाही – internet तपासा.'};document.head.appendChild(s);}
$('uFile').onchange=function(ev){var f=ev.target.files[0];if(!f)return;$('uStat').textContent='DXF वाचत आहे… ('+(f.size/1e6).toFixed(1)+' MB)';
 var rd=new FileReader();rd.onload=function(){setTimeout(function(){try{parseDXF(rd.result,f.name);}catch(e){$('uStat').textContent='DXF वाचता आली नाही: '+e.message;}},30)};rd.readAsText(f);};
function tpos(e){return (e.halign||e.valign)&&e.endPoint?e.endPoint:e.startPoint;}
function parseDXF(txt,fname){
 var P=new (window.DxfParser.default||window.DxfParser)();var dx=P.parseSync(txt);var ents=dx.entities||[];
 var LINE_L=/^(POLY_PARCEL|POLY_ROAD|POLY_WATER|V_BOUND_LINE|POLY_SUBPARCEL|PLOT_BOUNDARY|VILLAGE_BORDER)$/i;
 var lines=[],draw=[],labels=[],meta={};
 ents.forEach(function(e){var L0=e.layer||'';
  if((e.type==='LWPOLYLINE'||e.type==='POLYLINE')&&e.vertices&&e.vertices.length>1){var pts=e.vertices.map(function(v){return [v.x,v.y]});if(e.shape||e.closed)pts.push(pts[0]);
    if(LINE_L.test(L0))lines.push(pts);
    if(/^(POLY_PARCEL|V_BOUND_LINE|POLY_ROAD|LINE_WATER|POLY_WATER|LINE_CARTTRACK|LINE_FOOTPATH|PLOT_BOUNDARY|VILLAGE_BORDER)$/i.test(L0))draw.push({l:L0.toUpperCase(),p:pts});}
  else if(e.type==='LINE'&&LINE_L.test(L0)){var p2=[[e.vertices[0].x,e.vertices[0].y],[e.vertices[1].x,e.vertices[1].y]];lines.push(p2);draw.push({l:L0.toUpperCase(),p:p2});}
  else if(e.type==='TEXT'||e.type==='MTEXT'){var t=(e.text||'').trim();if(!t)return;var pp=tpos(e)||e.position;if(!pp)return;
    if(/^(TEXT_PARCEL|PLOT_NUMBER)$/i.test(L0)&&/^\d/.test(t))labels.push({t:t,x:pp.x,y:pp.y});
    if(/SYM_LOGO/i.test(L0)){var u=KD.conv(t);if(/^मौजे/.test(u))meta.v=u.split(':').slice(1).join(':').trim();if(/^तालुका/.test(u))meta.t=u.replace(/^तालुका\s*/,'').trim();if(/^जिल्हा/.test(u))meta.d=u.replace(/^जिल्हा\s*/,'').trim();
      var m=u.match(/1\s*:\s*(\d{3,6})/);if(/प्रमाण/.test(u)&&m)meta.s=+m[1];}}
 });
 if(!lines.length){$('uStat').textContent='या DXF मध्ये POLY_PARCEL / गट हद्दीचा layer सापडला नाही.';return;}
 $('uStat').textContent='गट तयार करत आहे… ('+lines.length+' रेषा, '+labels.length+' गट नंबर)';
 loadJSTS(function(){setTimeout(function(){
  var gf=new jsts.geom.GeometryFactory();
  var ls=lines.map(function(p){return gf.createLineString(p.map(function(q){return new jsts.geom.Coordinate(q[0],q[1])}))});
  var noded=gf.createMultiLineString(ls).union();
  var pz=new jsts.operation.polygonize.Polygonizer();pz.add(noded);var polys=pz.getPolygons().toArray();
  var faces=polys.map(function(pg){var c=pg.getExteriorRing().getCoordinates().map(function(k){return [k.x,k.y]});c.pop();return {r:c,a:GEO.area(c),bb:bb2(c)}}).filter(function(f){return f.a>0.01});
  var lab={};labels.forEach(function(L1){var best=-1,ba=1e18;faces.forEach(function(f,i){var b=f.bb;if(L1.x<b[0]||L1.x>b[2]||L1.y<b[1]||L1.y>b[3])return;if(f.a<ba&&GEO.pip([L1.x,L1.y],f.r)){ba=f.a;best=i;}});if(best>=0)(lab[best]=lab[best]||[]).push(gatTxt(L1.t));});
  var gats=[];Object.keys(lab).forEach(function(i){gats.push({g:lab[i].join('/'),r:faces[i].r});});
  var all=[].concat.apply([],draw.map(function(d){return d.p}));var bb=bb2(all);
  U={name:meta.v||fname.replace(/\.dxf$/i,'').replace(/^\d+_/,''),tal:meta.t||'',dist:meta.d||'',scale:meta.s||'',draw:draw,gats:gats,bb:bb,cx:(bb[0]+bb[2])/2,cy:(bb[1]+bb[3])/2,
     T:{lat0:null,lng0:null,s:1,th:0,tx:0,ty:0}};
  var span=Math.max(bb[2]-bb[0],bb[3]-bb[1]);
  $('uUnit').value=span>3000?'m':'mm';
  $('uName').value=U.name;$('uTal').value=U.tal;$('uDist').value=U.dist;$('uScale').value=U.scale||( $('uUnit').value==='m'?1:4000);
  $('uQ').value=[U.name,U.tal,U.dist,'Maharashtra'].filter(Boolean).join(', ');
  $('uStep2').style.display='';
  $('uStat').innerHTML='✔ <b>'+esc(U.name)+'</b> '+(U.tal?'ता. '+esc(U.tal)+' ':'')+(U.dist?'जि. '+esc(U.dist):'')+' · '+gats.length+' गट ओळखले ('+faces.length+' भाग, '+labels.length+' नंबर)'+(U.scale?' · प्रमाण 1:'+U.scale:'')+'<br>आता "शोधा व ठेवा" दाबा.';
 },30);});
}
function bb2(c){var a=1e18,b=1e18,cc=-1e18,d=-1e18;c.forEach(function(p){if(p[0]<a)a=p[0];if(p[0]>cc)cc=p[0];if(p[1]<b)b=p[1];if(p[1]>d)d=p[1];});return [a,b,cc,d];}
function gatTxt(t){var m=t.match(/^(\d+)(.*)$/);if(!m)return t;var suf=m[2].trim();return m[1]+(suf?KD.conv(suf):'');}
function k(){return $('uUnit').value==='m'?(+$('uScale').value||1):(+$('uScale').value||4000)/1000;}
function d2m(p){return [(p[0]-U.cx)*k(),(p[1]-U.cy)*k()];}
function m2ll(q){var T=U.T,c=Math.cos(T.th),s=Math.sin(T.th);var x=T.s*(c*q[0]-s*q[1])+T.tx,y=T.s*(s*q[0]+c*q[1])+T.ty;return new GEO.Local(T.lat0,T.lng0).inv(x,y);}
function d2ll(p){return m2ll(d2m(p));}
function place(lat,lng){U.T={lat0:lat,lng0:lng,s:1,th:(+$('uRot').value||0)*Math.PI/180,tx:0,ty:0};render();map.fitBounds(uBounds(),{padding:[20,20]});}
function uBounds(){var b=U.bb;return L.latLngBounds([d2ll([b[0],b[1]]),d2ll([b[2],b[3]]),d2ll([b[0],b[3]]),d2ll([b[2],b[1]])]);}
var STY={V_BOUND_LINE:{color:'#ff00ff',weight:3},POLY_PARCEL:{color:'#ffffff',weight:1},PLOT_BOUNDARY:{color:'#ffffff',weight:1},VILLAGE_BORDER:{color:'#ff00ff',weight:3},POLY_ROAD:{color:'#ffd54f',weight:1.5},LINE_CARTTRACK:{color:'#ffd54f',weight:1.5,dashArray:'4 3'},LINE_FOOTPATH:{color:'#ffd54f',weight:1,dashArray:'2 3'},LINE_WATER:{color:'#40c4ff',weight:2},POLY_WATER:{color:'#40c4ff',weight:2}};
function render(){if(!U||U.T.lat0===null)return;uLayer.clearLayers();var op=+$('uOp').value;
 var rnd=L.canvas({padding:0.3});
 U.draw.forEach(function(d){var st=STY[d.l]||{color:'#fff',weight:1};L.polyline(d.p.map(d2ll),Object.assign({opacity:op,interactive:false,renderer:rnd},st)).addTo(uLayer);});
 if(map.getZoom()>=15)U.gats.forEach(function(g){var ip=GEO.interior(g.r);L.marker(d2ll(ip),{icon:L.divIcon({className:'ugl',html:esc(g.g)}),interactive:false}).addTo(uLayer);});
 var c=d2ll([U.cx,U.cy]);if(!handle){handle=L.marker(c,{draggable:true,icon:L.divIcon({className:'uhd',html:'✥',iconSize:[26,26]})}).addTo(map);
   handle.on('drag',function(){var p=handle.getLatLng();var loc=new GEO.Local(U.T.lat0,U.T.lng0);var q=loc.fwd(p.lat,p.lng);U.T.tx=q[0];U.T.ty=q[1];});
   handle.on('dragend',function(){render();drawCP();});}
 else handle.setLatLng(c);drawCP();}
map.on('zoomend',function(){if(U&&U.T.lat0!==null)render();});
$('uOp').oninput=render;
$('uRot').onchange=function(){if(!U)return;U.T.th=(+this.value||0)*Math.PI/180;render();};
$('uSc').onchange=function(){if(!U)return;U.T.s=(+this.value||100)/100;render();};
$('uScale').onchange=$('uUnit').onchange=function(){render();};
$('uHere').onclick=function(){var c=map.getCenter();place(c.lat,c.lng);};
$('uFind').onclick=function(){var q=$('uQ').value;$('uStat').textContent='"'+q+'" शोधत आहे…';
 fetch('https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=in&q='+encodeURIComponent(q)).then(function(r){return r.json()}).then(function(j){
   if(j&&j[0]){place(+j[0].lat,+j[0].lon);$('uStat').innerHTML='सापडले: '+esc(j[0].display_name)+'<br>आता पिवळा ✥ ओढून किंवा Control points ने अचूक बसवा.';}
   else{$('uStat').textContent='सापडले नाही – इंग्रजी नाव टाकून पहा (उदा. "Shiye, Kolhapur") किंवा नकाशा तिथे नेऊन "सध्याच्या नकाशावर ठेवा" दाबा.';}
 }).catch(function(){$('uStat').textContent='शोध झाला नाही (internet?). नकाशा गावावर नेऊन "सध्याच्या नकाशावर ठेवा" दाबा.';});};
/* control points */
function snap(latlng){var best=null,bd=1e18,pt=map.latLngToContainerPoint(latlng);
 U.draw.forEach(function(d){d.p.forEach(function(p){var ll=d2ll(p);var q=map.latLngToContainerPoint(ll);var dd=(q.x-pt.x)**2+(q.y-pt.y)**2;if(dd<bd){bd=dd;best=p;}});});
 return bd<400?best:null;}
$('uCP').onclick=function(){if(!U||U.T.lat0===null){$('uCPinfo').textContent='आधी नकाशा ठेवा (शोधा व ठेवा).';return;}CPmode=!CPmode;cpStage=0;this.classList.toggle('ton',CPmode);map.getContainer().style.cursor=CPmode?'crosshair':'';
 $('uCPinfo').innerHTML=CPmode?'<b>Step 1:</b> DXF नकाशावरची खूण click करा (जवळचा कोपरा आपोआप पकडला जाईल).':'Control points बंद.';};
$('uCPx').onclick=function(){CP=[];cpStage=0;drawCP();};
map.on('click',function(e){if(!CPmode||!U)return;
 if(cpStage===0){var s=snap(e.latlng);if(!s){$('uCPinfo').innerHTML='DXF रेषेच्या कोपऱ्याजवळ click करा (zoom वाढवा).';return;}CP.push({d:s,t:null});cpStage=1;$('uCPinfo').innerHTML='<b>Step 2:</b> आता satellite वर हीच खरी जागा click करा.';}
 else{CP[CP.length-1].t=[e.latlng.lat,e.latlng.lng];cpStage=0;fit();$('uCPinfo').innerHTML=cpMsg()+'<br><b>Step 1:</b> पुढची DXF खूण click करा, किंवा Control points बंद करा.';}
 drawCP();});
function fit(){var pr=CP.filter(function(c){return c.t});if(pr.length<2){if(pr.length===1){var loc=new GEO.Local(U.T.lat0,U.T.lng0);var q=loc.fwd(pr[0].t[0],pr[0].t[1]);var cur=loc.fwd.apply(loc,d2ll(pr[0].d));U.T.tx+=q[0]-cur[0];U.T.ty+=q[1]-cur[1];render();}return;}
 var loc=new GEO.Local(U.T.lat0,U.T.lng0);var A=pr.map(function(c){return d2m(c.d)}),B=pr.map(function(c){return loc.fwd(c.t[0],c.t[1])});
 var n=A.length,ax=0,ay=0,bx=0,by=0;A.forEach(function(p,i){ax+=p[0];ay+=p[1];bx+=B[i][0];by+=B[i][1];});ax/=n;ay/=n;bx/=n;by/=n;
 var sr=0,si=0,ss=0;A.forEach(function(p,i){var x=p[0]-ax,y=p[1]-ay,u=B[i][0]-bx,v=B[i][1]-by;sr+=x*u+y*v;si+=x*v-y*u;ss+=x*x+y*y;});
 var a=sr/ss,b=si/ss;U.T.s=Math.hypot(a,b);U.T.th=Math.atan2(b,a);U.T.tx=bx-(a*ax-b*ay);U.T.ty=by-(b*ax+a*ay);
 var res=A.map(function(p,i){var x=a*p[0]-b*p[1]+U.T.tx,y=b*p[0]+a*p[1]+U.T.ty;return Math.hypot(x-B[i][0],y-B[i][1]);});
 U.rms=Math.sqrt(res.reduce(function(s,r){return s+r*r},0)/n);U.res=res;
 $('uRot').value=(U.T.th*180/Math.PI).toFixed(2);$('uSc').value=(U.T.s*100).toFixed(2);render();}
function cpMsg(){var n=CP.filter(function(c){return c.t}).length;if(n<2)return n+' जोडी झाली – अजून किमान 1 हवी.';
 return n+' जोड्या · सरासरी चूक (RMS) <b>'+U.rms.toFixed(1)+' m</b> · scale '+(U.T.s*100).toFixed(1)+'% · फिरवले '+(U.T.th*180/Math.PI).toFixed(2)+'°'+(Math.abs(U.T.s-1)>0.05?' <span style="color:#b3261e">(scale 5% पेक्षा जास्त बदलला – खुणा तपासा)</span>':'');}
function drawCP(){cpLayer.clearLayers();CP.forEach(function(c,i){var a=d2ll(c.d);L.circleMarker(a,{radius:6,color:'#ff9100',weight:3,fillOpacity:.6}).bindTooltip('DXF '+(i+1)).addTo(cpLayer);
  if(c.t){L.circleMarker(c.t,{radius:6,color:'#00e676',weight:3,fillOpacity:.6}).bindTooltip('खरी जागा '+(i+1)+(U.res&&U.res[i]!=null?' · '+U.res[i].toFixed(1)+' m':'')).addTo(cpLayer);L.polyline([a,c.t],{color:'#00e676',weight:2,dashArray:'4 3'}).addTo(cpLayer);}});}
/* finish */
$('uDone').onclick=function(){if(!U||U.T.lat0===null)return;var name=$('uName').value.trim()||U.name;
 var rec={v:name,tal:$('uTal').value,dist:$('uDist').value,gats:U.gats.map(function(g){return [g.g,[g.r.map(function(p){var ll=d2ll(p);return [+ll[0].toFixed(7),+ll[1].toFixed(7)]})]]}),
  lines:U.draw.filter(function(d){return /PARCEL|BOUND|BORDER|PLOT/.test(d.l)}).map(function(d){return [d.l,d.p.map(function(p){var ll=d2ll(p);return [+ll[0].toFixed(7),+ll[1].toFixed(7)]})]}),rms:U.rms||null,cp:CP.filter(function(c){return c.t}).length};
 addUploaded(rec,true);
 uLayer.clearLayers();cpLayer.clearLayers();if(handle){map.removeLayer(handle);handle=null;}CPmode=false;$('uCP').classList.remove('ton');map.getContainer().style.cursor='';
 $('uStep2').style.display='none';$('uStat').innerHTML='✔ <b>'+esc(name)+'</b> जोडले – '+rec.gats.length+' गट. वरच्या "गट व वर्तुळ निवडा" मध्ये हे गाव निवडा.';U=null;CP=[];};
var SAVED=[];
function addUploaded(rec,save){
 VILL[rec.v]={upl:true};GATS=GATS.filter(function(o){return o.v!==rec.v});window.GATS=GATS;
 rec.gats.forEach(function(g){addGat(rec.v,g[0],g[1]);});
 var grp=L.layerGroup(),rnd=L.canvas();rec.lines.forEach(function(l){var st=STY[l[0]]||{color:'#fff',weight:1};L.polyline(l[1],Object.assign({interactive:false,renderer:rnd},st)).addTo(grp);});
 var labs=L.layerGroup();rec.gats.forEach(function(g){var r=g[1][0];var loc=new GEO.Local(r[0][0],r[0][1]);var ip=GEO.interior(r.map(function(p){return loc.fwd(p[0],p[1])}));L.marker(loc.inv(ip[0],ip[1]),{icon:L.divIcon({className:'ugl',html:esc(g[0])}),interactive:false}).addTo(labs);});
 grp.addTo(map);function zl(){if(map.getZoom()>=16&&map.hasLayer(grp))map.addLayer(labs);else map.removeLayer(labs);}map.on('zoomend overlayadd overlayremove',zl);zl();
 if(window.LC)LC.addOverlay(grp,'📂 '+rec.v+' – गट हद्दी (DXF)');
 SAVED=SAVED.filter(function(s){return s.v!==rec.v});SAVED.push(rec);
 if(save){try{localStorage.setItem('pshVillages',JSON.stringify(SAVED));}catch(e){}}
 fillVill(rec.v);showSaved();}
function showSaved(){$('uSaved').innerHTML=SAVED.length?'<div class="tnote"><b>जोडलेली गावे:</b> '+SAVED.map(function(s,i){return esc(s.v)+(s.rms?' (±'+s.rms.toFixed(1)+' m)':'')+' <a href="#" data-i="'+i+'" class="uexp">GeoJSON</a> · <a href="#" data-k="'+i+'" class="uexp">KML</a> · <a href="#" data-x="'+i+'" class="uexp">DXF (UTM)</a> · <a href="#" data-r="'+i+'" class="uexp" style="color:#b3261e">काढा</a>'}).join('<br>')+'</div>':'';
 $('uSaved').querySelectorAll('a.uexp').forEach(function(a){a.onclick=function(ev){ev.preventDefault();var d=this.dataset;
   if(d.i!==undefined)dl(SAVED[+d.i].v+'_gat.geojson',geojson(SAVED[+d.i]),'application/geo+json');
   if(d.k!==undefined)dl(SAVED[+d.k].v+'_gat.kml',kml(SAVED[+d.k]),'application/vnd.google-earth.kml+xml');
   if(d.x!==undefined)dl(SAVED[+d.x].v+'_UTM.dxf',dxfOut(SAVED[+d.x]),'application/dxf');
   if(d.r!==undefined){SAVED.splice(+d.r,1);try{localStorage.setItem('pshVillages',JSON.stringify(SAVED));}catch(e){}location.reload();}};});}
function dl(n,t,ty){var a=document.createElement('a');a.href=URL.createObjectURL(new Blob([t],{type:ty}));a.download=n;document.body.appendChild(a);a.click();a.remove();}
function geojson(r){return JSON.stringify({type:'FeatureCollection',features:r.gats.map(function(g){return {type:'Feature',properties:{village:r.v,taluka:r.tal,district:r.dist,gat:g[0]},geometry:{type:'Polygon',coordinates:g[1].map(function(rr){var c=rr.map(function(p){return [p[1],p[0]]});c.push(c[0]);return c;})}}})});}
function kml(r){return '<?xml version="1.0" encoding="UTF-8"?><kml xmlns="http://www.opengis.net/kml/2.2"><Document><name>'+esc(r.v)+'</name>'+r.gats.map(function(g){return '<Placemark><name>'+esc(g[0])+'</name><Style><LineStyle><color>ffffffff</color></LineStyle><PolyStyle><fill>0</fill></PolyStyle></Style><Polygon><outerBoundaryIs><LinearRing><coordinates>'+g[1][0].concat([g[1][0][0]]).map(function(p){return p[1]+','+p[0]}).join(' ')+'</coordinates></LinearRing></outerBoundaryIs></Polygon></Placemark>'}).join('')+'</Document></kml>';}
function dxfOut(r){var o=['0','SECTION','2','ENTITIES'];function pl(layer,pts,closed){o.push('0','POLYLINE','8',layer,'66','1','70',closed?'1':'0');pts.forEach(function(p){var u=GEO.utm(p[0],p[1]);o.push('0','VERTEX','8',layer,'10',u.E.toFixed(3),'20',u.N.toFixed(3));});o.push('0','SEQEND');}
 r.gats.forEach(function(g){pl('GAT_BOUNDARY',g[1][0],true);var c=g[1][0];var loc=new GEO.Local(c[0][0],c[0][1]);var ip=GEO.interior(c.map(function(p){return loc.fwd(p[0],p[1])}));var ll=loc.inv(ip[0],ip[1]);var u=GEO.utm(ll[0],ll[1]);
   o.push('0','TEXT','8','GAT_NO','10',u.E.toFixed(3),'20',u.N.toFixed(3),'40','3','1',g[0]);});
 r.lines.filter(function(l){return /BOUND|BORDER/.test(l[0])}).forEach(function(l){pl('VILLAGE_BORDER',l[1],false);});
 o.push('0','ENDSEC','0','EOF');return o.join('\r\n');}
try{var sv=JSON.parse(localStorage.getItem('pshVillages')||'[]');sv.forEach(function(r){addUploaded(r,false);});}catch(e){}
if(window.PRELOAD)window.PRELOAD.forEach(function(r){if(!VILL[r.v])addUploaded(r,false);});
fillVill('Malagewadi');
// initial: run for gat 191 to populate tables consistently
setTimeout(function(){ $('tV').value='Malagewadi';fillGL();$('tG').value='191'; var c=findGat('Malagewadi','191'); if(c.length){var loc=new GEO.Local(16.0506566,74.2724631);run([16.0506566,74.2724631],c);} },400);
})();
