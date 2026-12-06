
(function(){
var PAPER={A4:[297,210],A3:[420,297],A2:[594,420],A1:[841,594],A0:[1189,841]};
var MARGIN=10, TB=30; // mm: outer margin, title block height
function el(h){var d=document.createElement('div');d.innerHTML=h.trim();return d.firstChild;}
var panel=el('<div id="prPanel" class="prpanel" style="display:none">'+
 '<div class="prh">🖨 Print / PDF – scale वर</div>'+
 '<label>कागद <select id="prPaper"><option>A4</option><option selected>A3</option><option>A2</option><option>A1</option><option>A0</option></select></label>'+
 '<label>दिशा <select id="prOri"><option value="L" selected>Landscape (आडवा)</option><option value="P">Portrait (उभा)</option></select></label>'+
 '<label>Scale 1 : <select id="prScale"><option>500</option><option>1000</option><option selected>2000</option><option>2500</option><option>4000</option><option>5000</option><option>8000</option><option>10000</option><option>25000</option><option>50000</option><option value="c">Custom…</option></select> <input id="prScaleC" type="number" min="100" step="100" placeholder="उदा. 3000" style="display:none;width:90px"></label>'+
 '<label><input type="checkbox" id="prHQ" checked> High-resolution satellite (2×)</label>'+
 '<label>मध्यबिंदू <select id="prCen"><option value="view" selected>सध्या दिसणारा नकाशा</option><option value="g191">गट 191</option></select></label>'+
 '<label>शीर्षक <input id="prTitle" value="मालगेवाडी गट 191 – स्थान नकाशा" style="width:100%"></label>'+
 '<label>तयार करणारा <input id="prBy" value="" placeholder="नाव / संस्था (ऐच्छिक)" style="width:100%"></label>'+
 '<div id="prInfo" class="prinfo"></div>'+
 '<div class="prbtns"><button id="prGo" class="prb prgo">Preview तयार करा</button><button id="prX" class="prb">बंद</button></div>'+
 '<div class="prnote">आधी Layers box मधून हवे ते layers चालू/बंद करा – तेच print होतील.</div></div>');
document.body.appendChild(panel);
var btn=el('<button class="tgl" id="tglP" title="Print / PDF">🖨 Print / PDF</button>');
document.getElementById('app').appendChild(btn);
var bar=el('<div id="prBar" style="display:none"><span id="prStat">तयार होत आहे…</span> <button id="prPrint" class="prb prgo">Print / Save as PDF</button> <button id="prBack" class="prb">मागे (नकाशा)</button><div class="prtip">Print dialog मध्ये: Scale = <b>100% / Default</b> (Fit to page नको), Margins = <b>None</b>, Background graphics = <b>On</b>. PDF हवी असल्यास Destination = Save as PDF.</div></div>');
document.body.appendChild(bar);
var pageStyle=document.createElement('style');document.head.appendChild(pageStyle);

function dims(){var p=PAPER[$('prPaper').value].slice();if($('prOri').value==='P')p.reverse();return p;}
function $(i){return document.getElementById(i)}
function scaleVal(){var v=$('prScale').value;return v==='c'?(+$('prScaleC').value||2000):+v;}
function info(){var p=dims(),s=scaleVal(),w=p[0]-2*MARGIN,h=p[1]-2*MARGIN-TB;
 $('prInfo').innerHTML='नकाशा भाग: '+w+' × '+h+' mm<br>जमिनीवर: <b>'+Math.round(w*s/1000)+' m × '+Math.round(h*s/1000)+' m</b><br>1 cm = '+(s/100)+' m';}
['prPaper','prOri','prScale','prScaleC'].forEach(function(i){$(i).addEventListener('input',function(){$('prScaleC').style.display=$('prScale').value==='c'?'':'none';info();});});
btn.onclick=function(){panel.style.display=panel.style.display==='none'?'':'none';info();};
$('prX').onclick=function(){panel.style.display='none'};

var saved=null;
function setHQ(on){map.eachLayer(function(l){if(l instanceof L.TileLayer){
  if(on&&!l._prOrig){l._prOrig={ts:l.options.tileSize,zo:l.options.zoomOffset||0,mnz:l.options.maxNativeZoom};
    l.options.tileSize=(l._prOrig.ts||256)/2;l.options.zoomOffset=(l._prOrig.zo)+1;
    if(l.options.maxNativeZoom)l.options.maxNativeZoom=l.options.maxNativeZoom-1;
    map.removeLayer(l);map.addLayer(l);}
  else if(!on&&l._prOrig){l.options.tileSize=l._prOrig.ts;l.options.zoomOffset=l._prOrig.zo;l.options.maxNativeZoom=l._prOrig.mnz;delete l._prOrig;map.removeLayer(l);map.addLayer(l);}
}});}
function visibleLayers(){var out=[];if(window.LC&&LC._layers)LC._layers.forEach(function(o){if(map.hasLayer(o.layer))out.push(o.name.replace(/<[^>]+>/g,''));});return out;}
function waitTiles(cb){var t0=Date.now();(function chk(){var busy=0;map.eachLayer(function(l){if(l instanceof L.TileLayer&&l._loading)busy++;});
  var n=document.querySelectorAll('#prSheet .leaflet-tile:not(.leaflet-tile-loaded)').length;
  $('prStat').textContent=busy||n?('Satellite tiles लोड होत आहेत… ('+n+' बाकी)'):'तयार ✔ – आता Print दाबा';
  if((busy||n)&&Date.now()-t0<45000)setTimeout(chk,500);else cb&&cb();})();}
function fitPreview(){var s=$('prSheet');if(!s)return;var p=dims();var pxw=p[0]*96/25.4,pxh=p[1]*96/25.4;
 var k=Math.min((window.innerWidth-40)/pxw,(window.innerHeight-130)/pxh,1);s.style.transform='scale('+k+')';}

$('prGo').onclick=function(){
 var p=dims(),s=scaleVal(),hq=$('prHQ').checked;
 var c=$('prCen').value==='g191'?L.latLng(16.0506566,74.2724631):map.getCenter();
 saved={c:map.getCenter(),z:map.getZoom(),snap:map.options.zoomSnap,retina:L.Browser.retina};
 panel.style.display='none';
 var mw=p[0]-2*MARGIN,mh=p[1]-2*MARGIN-TB;
 var lay=visibleLayers();
 var today=new Date();var ds=today.getDate()+'-'+(today.getMonth()+1)+'-'+today.getFullYear();
 var sheet=el('<div id="prSheet" style="width:'+p[0]+'mm;height:'+p[1]+'mm">'+
  '<div class="prframe" style="left:'+MARGIN+'mm;top:'+MARGIN+'mm;width:'+mw+'mm;height:'+(p[1]-2*MARGIN)+'mm">'+
  '<div id="prMapHold" style="width:'+mw+'mm;height:'+mh+'mm"></div>'+
  '<div class="prtb" style="height:'+TB+'mm">'+
   '<div class="prtb1"><div class="prt">'+esc($('prTitle').value)+'</div><div class="prs">ता. चंदगड, जि. कोल्हापूर · SOI toposheet 47 L/8 (OSM E43L8) · WGS84 / UTM 43N</div><div class="prl"><b>Layers:</b> '+esc(lay.join(' · '))+'</div></div>'+
   '<div class="prtb2"><div class="prsc">Scale 1 : '+s.toLocaleString('en-IN')+'</div><div id="prBarScale"></div><div class="prsc2">कागद '+$('prPaper').value+' · 1 cm = '+(s/100)+' m</div></div>'+
   '<div class="prtb3"><svg viewBox="0 0 40 60" width="34" height="50"><polygon points="20,2 34,52 20,42 6,52" fill="#111"/><polygon points="20,2 20,42 6,52" fill="#fff" stroke="#111" stroke-width="1.5"/><text x="20" y="60" font-size="10" text-anchor="middle" font-weight="700">N</text></svg>'+
   '<div class="prmeta">दिनांक: '+ds+(($('prBy').value)?'<br>तयार: '+esc($('prBy').value):'')+'<br>Imagery © Esri, Maxar, Earthstar · Contours: Copernicus DEM 30 m (अंदाजे) · गट हद्दी: Mahabhumi / Bhunakasha<br><i>हा नकाशा माहितीसाठी आहे – अधिकृत मोजणी नव्हे.</i></div></div>'+
  '</div></div></div>');
 document.body.appendChild(sheet);document.body.classList.add('printing');
 var m=$('map');saved.parent=m.parentNode;saved.next=m.nextSibling;
 $('prMapHold').appendChild(m);m.style.width='100%';m.style.height='100%';
 pageStyle.textContent='@page{size:'+p[0]+'mm '+p[1]+'mm;margin:0}';
 bar.style.display='';
 L.Browser.retina=true;map.options.zoomSnap=0;
 if(hq)setHQ(true);
 map.invalidateSize({pan:false});
 var mpp=s*0.0254/96; // metres per CSS px
 var z=Math.log2(40075016.686*Math.cos(c.lat*Math.PI/180)/(256*mpp));
 map.setView(c,z,{animate:false});
 // scale bar: choose nice length ~ 1/5 of map width
 var nice=[1,2,5,10,20,25,50,100,200,250,500,1000,2000,2500,5000,10000],tgt=mw*s/1000/5,L0=nice[0];nice.forEach(function(v){if(v<=tgt)L0=v;});
 var mm=L0*1000/s, seg='';for(var i=0;i<4;i++)seg+='<div style="width:'+(mm/4)+'mm;background:'+(i%2?'#fff':'#111')+'"></div>';
 $('prBarScale').innerHTML='<div class="prbar">'+seg+'</div><div class="prbarl" style="width:'+mm+'mm"><span>0</span><span>'+(L0>=1000?(L0/1000)+' km':L0+' m')+'</span></div>';
 fitPreview();window.addEventListener('resize',fitPreview);
 setTimeout(function(){waitTiles();},300);
};
function esc(t){return String(t).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]});}
$('prPrint').onclick=function(){var s=$('prSheet');s.style.transform='none';setTimeout(function(){window.print();},200);};
window.addEventListener('afterprint',fitPreview);
$('prBack').onclick=function(){
 var m=$('map');if(!saved)return;
 saved.parent.insertBefore(m,saved.next);m.style.width='';m.style.height='';
 var s=$('prSheet');s&&s.remove();document.body.classList.remove('printing');bar.style.display='none';
 setHQ(false);L.Browser.retina=saved.retina;map.options.zoomSnap=saved.snap;
 window.removeEventListener('resize',fitPreview);
 map.invalidateSize();map.setView(saved.c,Math.round(saved.z),{animate:false});saved=null;};
})();
