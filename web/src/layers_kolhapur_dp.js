(function(){
if(!window.KDP)return;var P=window.KDP,LCx=window.LC;
function dec(a){var o=[],x=0,y=0;for(var i=0;i<a.length;i+=2){x+=a[i];y+=a[i+1];o.push([x/1e5,y/1e5]);}return o;}
var rnd=L.canvas({padding:0.3}),T='कोल्हापूर DP – ';
function add(g,n,on){if(on)g.addTo(map);if(LCx)LCx.addOverlay(g,'कोल्हापूर DP (1991–2011): '+n);}
/* original scan overlay */
var img=L.imageOverlay(P.IMG,P.IB,{opacity:.75,interactive:false});add(img,'मूळ स्कॅन नकाशा (रंगीत, georeferenced)',0);
var ZS={
 ndz:['नो डेव्हलपमेंट झोन',{color:'#8a9a4a',weight:.6,fillColor:'#b5c27a',fillOpacity:.5}],
 water:['नदी / नाले / तलाव',{color:'#1e88e5',weight:.6,fillColor:'#64b5f6',fillOpacity:.6}],
 open:['खुली जागा / बगीचा / क्रीडांगण',{color:'#1b5e20',weight:.6,fillColor:'#43a047',fillOpacity:.65}],
 res:['Yellow – रहिवास (Residential)',{color:'#c79100',weight:.5,fillColor:'#ffc93c',fillOpacity:.6}],
 comm:['वाणिज्य (Commercial)',{color:'#3949ab',weight:.6,fillColor:'#7986cb',fillOpacity:.7}],
 ind:['औद्योगिक (Industrial)',{color:'#8e24aa',weight:.6,fillColor:'#d05ce3',fillOpacity:.65}],
 psp:['सार्वजनिक-निमसार्वजनिक (Public Semi-Public)',{color:'#b0003a',weight:.6,fillColor:'#e8506e',fillOpacity:.6}],
 util:['सार्वजनिक उपयोग (Public Utility)',{color:'#8d4a1c',weight:.6,fillColor:'#c47a43',fillOpacity:.7}],
 trans:['वाहतूक, दळणवळण (Transport)',{color:'#424242',weight:.6,fillColor:'#757575',fillOpacity:.7}]};
Object.keys(ZS).forEach(function(k){var z=P.Z[k];if(!z)return;var g=L.layerGroup();
 z.forEach(function(pg){L.polygon(pg.map(dec),Object.assign({renderer:rnd},ZS[k][1])).bindTooltip(T+ZS[k][0],{sticky:true}).addTo(g);});
 add(g,ZS[k][0]+' ('+(P.H[k]||0)+' हे.)',1);});
var bg=L.layerGroup();P.B.forEach(function(r){L.polyline(dec(r),{color:'#6a1b9a',weight:3,dashArray:'2 6',lineCap:'round'}).bindTooltip('कोल्हापूर महानगरपालिका हद्द (DP लागू)',{sticky:true}).addTo(bg);});add(bg,'महानगरपालिका हद्द',1);
window.Z3=window.Z3||{};Object.keys(ZS).forEach(function(k){var a=P.A[k];if(!a)return;window.Z3['kdp_'+k]={names:T+ZS[k][0],polys:a.map(function(e){var o=dec(e),s=90,w=180,n=-90,ee=-180;o.forEach(function(p){if(p[0]<s)s=p[0];if(p[0]>n)n=p[0];if(p[1]<w)w=p[1];if(p[1]>ee)ee=p[1];});return {r:o,b:[s,w,n,ee]};})};});
var lg=document.querySelector('#side .leg');if(lg){var h='<div style="grid-column:1/-1;font-weight:700;color:#b3261e;margin-top:6px">कोल्हापूर विकास योजना (दुसरी सुधारित) – प्रस्तावित जमीन वापर 1991–2011</div>';
 Object.keys(ZS).forEach(function(k){var s=ZS[k][1];h+='<div class="box" style="border-color:'+s.color+';background:'+s.fillColor+'"></div><div>'+ZS[k][0]+'</div>';});
 h+='<div class="sw" style="border-color:#6a1b9a;border-top-style:dotted"></div><div>महानगरपालिका हद्द</div>';lg.insertAdjacentHTML('beforeend',h);}
})();
