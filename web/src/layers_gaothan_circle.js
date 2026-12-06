(function(){
if(!window.PLU||!window.PLU.Z.gaothan)return;
function dec(a){var o=[],x=0,y=0;for(var i=0;i<a.length;i+=2){x+=a[i];y+=a[i+1];o.push([x/1e5,y/1e5]);}return o;}
function pip(p,r){var c=false;for(var i=0,j=r.length-1;i<r.length;j=i++){var a=r[i],b=r[j];if((a[0]>p[0])!=(b[0]>p[0])&&p[1]<(b[1]-a[1])*(p[0]-a[0])/(b[0]-a[0])+a[1])c=!c;}return c;}
/* areas with detailed RP plan (uploaded PDFs) -> skip circles there */
var DET=[];if(window.GUC)Object.keys(GUC.A).forEach(function(k){GUC.A[k].forEach(function(e){var r=dec(e),s=90,w=180,n=-90,ee=-180;r.forEach(function(p){s=Math.min(s,p[0]);n=Math.max(n,p[0]);w=Math.min(w,p[1]);ee=Math.max(ee,p[1]);});DET.push({r:r,b:[s,w,n,ee]});});});
if(window.KDP)KDP.B.forEach(function(e){var r=dec(e),s=90,w=180,n=-90,ee=-180;r.forEach(function(p){s=Math.min(s,p[0]);n=Math.max(n,p[0]);w=Math.min(w,p[1]);ee=Math.max(ee,p[1]);});DET.push({r:r,b:[s,w,n,ee]});});
function inDet(p){for(var i=0;i<DET.length;i++){var d=DET[i];if(p[0]<d.b[0]||p[0]>d.b[2]||p[1]<d.b[1]||p[1]>d.b[3])continue;if(pip(p,d.r))return true;}return false;}
/* gaothan centres (area-weighted centroid of each RP gaothan polygon) */
var C=[];PLU.Z.gaothan.forEach(function(pg){var r=dec(pg[0]),A=0,x=0,y=0,la0=r[0][0],k=Math.cos(la0*Math.PI/180);
 for(var i=0;i<r.length-1;i++){var a=r[i],b=r[i+1],ax=(a[1])*k,ay=a[0],bx=b[1]*k,by=b[0],f=ax*by-bx*ay;A+=f;x+=(ax+bx)*f;y+=(ay+by)*f;}
 if(Math.abs(A)<1e-12)return;var c=[y/(3*A),x/(3*A*k)];var am2=Math.abs(A)/2*111320*111320;if(!inDet(c))C.push({c:c,a:am2});});
var st={on:true,mode:'d',val:1000,minHa:0};try{var sv=JSON.parse(localStorage.getItem('gcir')||'null');if(sv)st=Object.assign(st,sv);}catch(e){}
var rnd=L.canvas({padding:0.3}),grp=L.layerGroup(),cen=L.layerGroup();
function poly(c,R){var o=[],k=Math.cos(c[0]*Math.PI/180);for(var i=0;i<=48;i++){var t=i/48*2*Math.PI;o.push([c[0]+R*Math.sin(t)/111320,c[1]+R*Math.cos(t)/(111320*k)]);}return o;}
function label(){var R=st.mode==='d'?st.val/2:st.val;return 'Yellow – गावठाण केंद्रापासून वर्तुळ (व्यास '+(2*R)+' m / त्रिज्या '+R+' m)';}
function draw(){grp.clearLayers();cen.clearLayers();var R=st.mode==='d'?st.val/2:st.val,polys=[];
 C.forEach(function(g){if(g.a<st.minHa*1e4)return;var pl=poly(g.c,R);polys.push({r:pl,b:[g.c[0]-R/111000,g.c[1]-R/100000,g.c[0]+R/111000,g.c[1]+R/100000]});
  L.polygon(pl,{renderer:rnd,color:'#ff6f00',weight:1.6,dashArray:'6 4',fillColor:'#ffd600',fillOpacity:.28}).bindTooltip(label(),{sticky:true}).addTo(grp);
  L.circleMarker(g.c,{renderer:rnd,radius:3,color:'#b71c1c',weight:1,fillColor:'#fff',fillOpacity:1}).bindTooltip('गावठाण केंद्र').addTo(cen);});
 window.Z3=window.Z3||{};if(st.on)Z3.gcircle={names:label(),polys:polys};else delete Z3.gcircle;
 try{localStorage.setItem('gcir',JSON.stringify(st));}catch(e){}}
draw();if(st.on){grp.addTo(map);cen.addTo(map);}
if(window.LC){LC.addOverlay(grp,'Yellow – गावठाण केंद्रापासून वर्तुळ (जिथे RP नकाशा नाही)');LC.addOverlay(cen,'गावठाण केंद्र बिंदू');}
grp.on('add',function(){st.on=true;draw();});grp.on('remove',function(){st.on=false;draw();});
var ctl=L.control({position:'topleft'});ctl.onAdd=function(){var d=L.DomUtil.create('div','gcbox');
 d.innerHTML='<b>🟡 गावठाण वर्तुळ</b><br><label><input type="checkbox" id="gcOn"> दाखवा</label> <select id="gcMode"><option value="d">व्यास</option><option value="r">त्रिज्या</option></select><br>'+
 '<input id="gcVal" type="number" min="50" step="50" style="width:70px"> m <button id="gcGo">लागू</button><br>'+
 '<span style="font-size:10px">झटपट: <a href="#" data-v="400">400</a> · <a href="#" data-v="1000">1000</a> · <a href="#" data-v="2000">2000</a> · <a href="#" data-v="3000">3000</a> m</span><br>'+
 '<label style="font-size:10px">लहान वाड्या वगळा: गावठाण &gt; <input id="gcMin" type="number" min="0" step="0.5" style="width:42px"> हे.</label>';
 L.DomEvent.disableClickPropagation(d);L.DomEvent.disableScrollPropagation(d);return d;};ctl.addTo(map);
var css=document.createElement('style');css.textContent='.gcbox{background:#fffde7;border:2px solid #ff6f00;border-radius:6px;padding:6px 8px;font:12px/1.5 sans-serif;max-width:200px;box-shadow:0 1px 4px #0004}.gcbox input,.gcbox select,.gcbox button{font-size:12px}.gcbox button{background:#ff6f00;color:#fff;border:0;border-radius:3px;padding:1px 6px}@media print{.gcbox{display:none}}';document.head.appendChild(css);
function $(i){return document.getElementById(i)}
$('gcOn').checked=st.on;$('gcMode').value=st.mode;$('gcVal').value=st.val;$('gcMin').value=st.minHa;
function rerun(){var b=$('tGo');if(b&&window.SEL)b.click();}
function apply(){st.mode=$('gcMode').value;st.val=Math.max(50,+$('gcVal').value||1000);st.minHa=Math.max(0,+$('gcMin').value||0);st.on=$('gcOn').checked;
 if(st.on){map.addLayer(grp);map.addLayer(cen);}else{map.removeLayer(grp);map.removeLayer(cen);}draw();rerun();}
$('gcGo').onclick=apply;$('gcOn').onchange=apply;$('gcMode').onchange=apply;$('gcVal').onkeydown=function(e){if(e.key==='Enter')apply();};$('gcMin').onchange=apply;
Array.prototype.forEach.call(document.querySelectorAll('.gcbox a[data-v]'),function(a){a.onclick=function(e){e.preventDefault();$('gcMode').value='d';$('gcVal').value=a.dataset.v;apply();};});
var lg=document.querySelector('#side .leg');if(lg)lg.insertAdjacentHTML('beforeend','<div class="box" style="border:2px dashed #ff6f00;background:#ffd60047"></div><div>Yellow – गावठाण केंद्रापासून वर्तुळ (व्यास तुम्ही ठरवा; जिथे RP नकाशा upload नाही)</div>');
})();
