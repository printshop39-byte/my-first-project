// Run in a browser console on https://maps.mail.ru/osm/tools/overpass/api/status (overpass-api.de returns 406 from some networks).
// Change BBOX = south,west,north,east. Result is downloaded as osm_full.json -> put in data/.
const BBOX='16.70,74.20,16.81,74.31';
const q=`[out:json][timeout:150];(way["highway"~"motorway|trunk|primary|secondary|tertiary|unclassified|residential|track"](${BBOX});way["waterway"](${BBOX});way["power"~"line|minor_line"](${BBOX});way["railway"="rail"](${BBOX});way["natural"="water"](${BBOX});way["landuse"~"industrial|reservoir"](${BBOX});node["power"="substation"](${BBOX});way["power"="substation"](${BBOX}););out geom;`;
fetch('https://maps.mail.ru/osm/tools/overpass/api/interpreter',{method:'POST',body:'data='+encodeURIComponent(q),headers:{'Content-Type':'application/x-www-form-urlencoded'}})
 .then(r=>r.json()).then(j=>{const F=j.elements.map(e=>[e.tags||{},e.type==='node'?[[e.lat,e.lon]]:(e.geometry||[]).map(p=>[p.lat,p.lon])]);
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(F)],{type:'application/json'}));a.download='osm_full.json';a.click();});
