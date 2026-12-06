(function(){
if(!window.GUC)return;var P=window.GUC,LCx=window.LC;
function dec(a){var o=[],x=0,y=0;for(var i=0;i<a.length;i+=2){x+=a[i];y+=a[i+1];o.push([x/1e5,y/1e5]);}return o;}
var rnd=L.canvas({padding:0.3}),T='गडहिंग्लज UC – ';
function add(g,n,on){if(on)g.addTo(map);if(LCx)LCx.addOverlay(g,'गडहिंग्लज UC (1:10000): '+n);}
var ZS={
 agri:['शेती क्षेत्र (Agriculture) – 17',{color:'#00664c',weight:.6,fillColor:'#008f6b',fillOpacity:.32},1],
 forest:['वन (Forest) – 16',{color:'#4f7a2a',weight:.8,fillColor:'#8ab85c',fillOpacity:.55},1],
 water:['जलाशय / नदी / नाला – 14',{color:'#00acc1',weight:.8,fillColor:'#00ffff',fillOpacity:.6},1],
 res_prop:['Yellow – रहिवासी प्रस्तावित (Residential, hatched) – 9',{color:'#e0b800',weight:1.2,dashArray:'5 3',fillColor:'#ffff7f',fillOpacity:.45},1],
 res_exist:['Yellow – रहिवासी सध्याचा (Residential) – 9',{color:'#c9a400',weight:1,fillColor:'#ffff7f',fillOpacity:.8},1],
 psp_prop:['सार्वजनिक-निमसार्वजनिक प्रस्तावित – 12',{color:'#ff7f9f',weight:1.5,dashArray:'5 3',fillColor:'#ff7f9f',fillOpacity:.3},1],
 psp:['सार्वजनिक-निमसार्वजनिक (Public Semi-Public) – 12',{color:'#d84c6f',weight:1,fillColor:'#ff7f9f',fillOpacity:.75},1],
 utility:['सार्वजनिक सुविधा (Public Utility) – 13',{color:'#a9784a',weight:1,fillColor:'#dda56e',fillOpacity:.8},1],
 industrial:['औद्योगिक / MIDC (Industrial) – 11',{color:'#9c4dcc',weight:1,fillColor:'#df7fff',fillOpacity:.7},1],
 gaothan:['गावठाण / Congested area – 8',{color:'#b37400',weight:1,fillColor:'#ffbf00',fillOpacity:.85},1]};
Object.keys(ZS).forEach(function(k){var z=P.Z[k];if(!z)return;var g=L.layerGroup();
 z.forEach(function(pg){L.polygon(pg.map(dec),Object.assign({renderer:rnd},ZS[k][1])).bindTooltip(T+ZS[k][0],{sticky:true}).addTo(g);});
 add(g,ZS[k][0]+' ('+(P.H[k]||0)+' हे.)',ZS[k][2]);});
var rg=L.layerGroup();P.R.forEach(function(l){L.polyline(dec(l),{renderer:rnd,color:'#e53935',weight:1.6,opacity:.9}).bindTooltip(T+'प्रस्तावित रस्ता (रुंदी लेबलवर)',{sticky:true}).addTo(rg);});add(rg,'प्रस्तावित रस्ते / रुंदीकरण (लाल)',1);
var tg=L.layerGroup();P.T.forEach(function(t){L.marker([t[1],t[2]],{icon:L.divIcon({className:'iname',html:'<span style="color:#c62828;font-weight:700">'+t[0]+'</span>'}),interactive:false}).addTo(tg);});
var tOn=true;function tz(){if(tOn&&map.getZoom()>=15)map.addLayer(tg);else map.removeLayer(tg);}map.on('zoomend',tz);tz();
if(LCx){var tw=L.layerGroup();LCx.addOverlay(tw,'गडहिंग्लज UC: रस्ता रुंदी लेबल (zoom 15+)');tw.addTo(map);tw.on('add',function(){tOn=true;tz();});tw.on('remove',function(){tOn=false;tz();});}
/* zone analysis */
window.Z3=window.Z3||{};Object.keys(ZS).forEach(function(k){var a=P.A[k];if(!a)return;window.Z3['guc_'+k]={names:T+ZS[k][0].replace(/ – \d+$/,''),polys:a.map(function(e){var o=dec(e),s=90,w=180,n=-90,ee=-180;o.forEach(function(p){if(p[0]<s)s=p[0];if(p[0]>n)n=p[0];if(p[1]<w)w=p[1];if(p[1]>ee)ee=p[1];});return {r:o,b:[s,w,n,ee]};})};});
/* legend */
var lg=document.querySelector('#side .leg');if(lg){var h='<div style="grid-column:1/-1;font-weight:700;color:#b3261e;margin-top:6px">गडहिंग्लज Urban Complex – Draft RP PLU (1:10000)</div>';
 var LEG=[['#ffbf00','8) गावठाण / Congested area'],['#ffff7f','9) रहिवासी (Residential) – Yellow zone; तिरक्या रेषा = प्रस्तावित'],['#007fff','10) व्यापारी (Commercial) – या नकाशात क्षेत्र नाही'],['#df7fff','11) औद्योगिक (Industrial / MIDC)'],['#ff7f9f','12) सार्वजनिक-निमसार्वजनिक (Public Semi-Public)'],['#dda56e','13) सार्वजनिक सुविधा (Public Utility)'],['#00ffff','14) जलाशय – नदी, नाला, कालवा'],['#989898','15) Transportation (Truck terminus / Parking) – क्षेत्र नाही'],['#8ab85c','16) वन (Forest)'],['#008f6b','17) शेती (Agriculture)']];
 LEG.forEach(function(e){h+='<div class="box" style="border-color:#666;background:'+e[0]+'"></div><div>'+e[1]+'</div>';});
 h+='<div class="sw" style="border-color:#e53935"></div><div>प्रस्तावित रस्ते (SH 45 m, MDR 30 m, ODR 24 m, 18/15/12 m)</div>';lg.insertAdjacentHTML('beforeend',h);}
})();
