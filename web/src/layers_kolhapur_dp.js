(function(){
if(!window.KDP)return;var P=window.KDP,LCx=window.LC;
function dec(a){var o=[],x=0,y=0;for(var i=0;i<a.length;i+=2){x+=a[i];y+=a[i+1];o.push([x/1e5,y/1e5]);}return o;}
var rnd=L.canvas({padding:0.3}),T='कोल्हापूर DP – ';
function add(g,n,on){if(on)g.addTo(map);if(LCx)LCx.addOverlay(g,'कोल्हापूर मंजूर DP (दुसरी सुधारित): '+n);}
/* original scan overlay */
var img=L.imageOverlay(P.IMG,P.IB,{opacity:.75,interactive:false});add(img,'जुना हाताने रंगवलेला स्कॅन (तुलनेसाठी)',0);
var ZS={
 ndz:['नो डेव्हलपमेंट झोन',{color:'#2e7d32',weight:.5,fillColor:'#6edd6e',fillOpacity:.45}],
 green:['हरित पट्टा / हिरवळ',{color:'#558b2f',weight:.5,fillColor:'#9fff7e',fillOpacity:.55}],
 water:['नदी / नाले / तलाव',{color:'#0097a7',weight:.5,fillColor:'#00ffff',fillOpacity:.55}],
 open:['खुली जागा / बगीचा / क्रीडांगण',{color:'#1b5e20',weight:.6,fillColor:'#3fff00',fillOpacity:.65}],
 res:['Yellow – रहिवास (Residential)',{color:'#c9b400',weight:.4,fillColor:'#ffff7e',fillOpacity:.6}],
 indshift:['औद्योगिक → निवासी (स्थलांतरानंतर)',{color:'#9c4dcc',weight:.6,dashArray:'4 3',fillColor:'#ffff00',fillOpacity:.6}],
 comm:['वाणिज्य (Commercial)',{color:'#1565c0',weight:.6,fillColor:'#7ebfff',fillOpacity:.75}],
 ind:['औद्योगिक (Industrial)',{color:'#8e24aa',weight:.6,fillColor:'#df7eff',fillOpacity:.65}],
 psp:['सार्वजनिक-निमसार्वजनिक (Public Semi-Public)',{color:'#b71c1c',weight:.5,fillColor:'#ff0000',fillOpacity:.5}],
 util:['सार्वजनिक उपयोग (Public Utility)',{color:'#bf6a4a',weight:.6,fillColor:'#ff9f7e',fillOpacity:.8}],
 trans:['वाहतूक, दळणवळण (Transport)',{color:'#757575',weight:.5,fillColor:'#bababa',fillOpacity:.75}],
 mil:['लष्कर क्षेत्र (राजाराम रायफल)',{color:'#7f0000',weight:.8,fillColor:'#dd0000',fillOpacity:.7}]};
Object.keys(ZS).forEach(function(k){var z=P.Z[k];if(!z)return;var g=L.layerGroup();
 z.forEach(function(pg){L.polygon(pg.map(dec),Object.assign({renderer:rnd},ZS[k][1])).bindTooltip(T+ZS[k][0],{sticky:true}).addTo(g);});
 add(g,ZS[k][0]+' ('+(P.H[k]||0)+' हे.)',1);});
var bg=L.layerGroup();P.B.forEach(function(r){L.polyline(dec(r),{color:'#6a1b9a',weight:3,dashArray:'2 6',lineCap:'round'}).bindTooltip('कोल्हापूर महानगरपालिका हद्द (DP लागू)',{sticky:true}).addTo(bg);});add(bg,'महानगरपालिका हद्द',1);
window.Z3=window.Z3||{};Object.keys(ZS).forEach(function(k){var a=P.A[k];if(!a)return;window.Z3['kdp_'+k]={names:T+ZS[k][0],polys:a.map(function(e){var o=dec(e),s=90,w=180,n=-90,ee=-180;o.forEach(function(p){if(p[0]<s)s=p[0];if(p[0]>n)n=p[0];if(p[1]<w)w=p[1];if(p[1]>ee)ee=p[1];});return {r:o,b:[s,w,n,ee]};})};});
var lg=document.querySelector('#side .leg');if(lg){var h='<div style="grid-column:1/-1;font-weight:700;color:#b3261e;margin-top:6px">कोल्हापूर मंजूर विकास योजना (दुसरी सुधारित) – प्रस्तावित जमीन वापर (1:7920, vector PDF)</div>';
 Object.keys(ZS).forEach(function(k){var s=ZS[k][1];h+='<div class="box" style="border-color:'+s.color+';background:'+s.fillColor+'"></div><div>'+ZS[k][0]+'</div>';});
 h+='<div class="sw" style="border-color:#6a1b9a;border-top-style:dotted"></div><div>महानगरपालिका हद्द</div>';lg.insertAdjacentHTML('beforeend',h);}
})();
