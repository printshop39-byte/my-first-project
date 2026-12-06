
(function(){
function $(i){return document.getElementById(i)}
// extra options in print panel
var box=document.createElement('div');box.className='prextra';
box.innerHTML='<div class="prh2">Print मध्ये उजवीकडे दाखवा:</div>'+
 '<label><input type="checkbox" id="prOLeg" checked> चिन्हे (Legend)</label>'+
 '<label><input type="checkbox" id="prOList" checked> गट 191 हद्दीपासून 50 m मधील गट यादी</label>'+
 '<label><input type="checkbox" id="prOInfo" checked> गट 191 माहिती + Zone तक्ता</label>'+
 '<label><input type="checkbox" id="prOBold" checked> गट नंबर, रस्ते, नदी, वन ठळक (print साठी)</label>';
var info=$('prInfo');info.parentNode.insertBefore(box,info);

function baseName(){var n='';if(window.LC&&LC._layers)LC._layers.forEach(function(o){if(!o.overlay&&map.hasLayer(o.layer))n=o.name.replace(/<[^>]+>/g,'');});return n;}
function sec(t,node){var d=document.createElement('div');d.className='prsec';d.innerHTML='<div class="prsech">'+t+'</div>';if(node)d.appendChild(node);return d;}
var origGo=$('prGo').onclick, origBack=$('prBack').onclick;
var boldOn=false;
function bold(on){
 map.eachLayer(function(l){if(l instanceof L.Path){
   if(on){if(l._prW===undefined){l._prW=l.options.weight;l.setStyle({weight:Math.max(1.6,(l.options.weight||1)*1.7)});}}
   else if(l._prW!==undefined){l.setStyle({weight:l._prW});delete l._prW;}}});
 boldOn=on;}
$('prGo').onclick=function(){
 var oLeg=$('prOLeg').checked,oList=$('prOList').checked,oInfo=$('prOInfo').checked,oBold=$('prOBold').checked;
 var paper=$('prPaper').value;
 origGo();
 var sh=$('prSheet');if(!sh)return;
 var W=parseFloat(sh.style.width),k=Math.max(0.8,Math.min(2.2,W/420));
 sh.style.setProperty('--k',k);
 // imagery year in title block
 var bn=baseName();var prs=sh.querySelector('.prs');if(prs&&bn)prs.innerHTML+=' · <b>Imagery: '+bn.replace(/[<>&]/g,'')+'</b>';
 if(oBold){sh.classList.add('prbold');bold(true);}
 if(oLeg||oList||oInfo){
  var hold=$('prMapHold'),mw=parseFloat(hold.style.width),mh=parseFloat(hold.style.height);
  var SW=Math.round(Math.min(110,Math.max(58,mw*0.2)));
  var row=document.createElement('div');row.className='prrow';row.style.height=mh+'mm';
  hold.parentNode.insertBefore(row,hold);row.appendChild(hold);hold.style.width=(mw-SW)+'mm';
  var side=document.createElement('div');side.className='prside';side.style.width=SW+'mm';row.appendChild(side);
  var aside=document.getElementById('side');
  if(oInfo){var t=aside.querySelector('table');var d=document.createElement('div');if(t)d.appendChild(t.cloneNode(true));
    var zc=$('zconcl');if(zc){var p=document.createElement('p');p.className='prsmall';p.textContent=zc.textContent;d.appendChild(p);}
    var zt=$('ztab');if(zt)d.appendChild((zt.closest('table')||zt).cloneNode(true));
    side.appendChild(sec('गट 191 – माहिती',d));}
  if(oList){var w=$('w50');var d2=document.createElement('div');
    var p2=document.createElement('p');p2.className='prsmall';p2.textContent='50 m व्यासाचे वर्तुळ पूर्णपणे गट 191 च्या आत येते. खाली गट 191 च्या हद्दीपासून 50 m आत येणारे गट:';d2.appendChild(p2);
    if(w)d2.appendChild((w.closest('table')||w).cloneNode(true));side.appendChild(sec('50 m मधील गट',d2));}
  if(oLeg){var lg=aside.querySelector('.leg');var d3=document.createElement('div');if(lg)d3.appendChild(lg.cloneNode(true));
    var cl=document.createElement('div');cl.className='prsmall';cl.innerHTML='<span style="display:inline-block;width:22px;border-top:3px solid #ffb347;vertical-align:middle"></span> Contour दर 25 m · <span style="display:inline-block;width:22px;border-top:1px solid #d9a85a;vertical-align:middle"></span> दर 5 m (उंची m, MSL)<br><span style="display:inline-block;width:22px;border-top:2px dashed #00b8d4;vertical-align:middle"></span> SOI toposheet हद्द';
    d3.appendChild(cl);side.appendChild(sec('चिन्हे (Legend)',d3));}
  var c=map.getCenter(),z=map.getZoom();map.invalidateSize({pan:false});map.setView(c,z,{animate:false});
 }
 if(typeof fitPreview==='function')fitPreview();
};
$('prBack').onclick=function(){if(boldOn)bold(false);origBack();};
})();
