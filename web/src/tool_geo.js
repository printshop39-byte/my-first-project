
/* ===== Geometry helpers (local metric, UTM) ===== */
var GEO=(function(){
 var a=6378137,f=1/298.257223563,e2=f*(2-f),RAD=Math.PI/180;
 function radii(lat){var s=Math.sin(lat*RAD),w=Math.sqrt(1-e2*s*s);return [a*(1-e2)/(w*w*w), a/w];}
 function Local(lat0,lng0){var r=radii(lat0);this.lat0=lat0;this.lng0=lng0;this.M=r[0];this.Nc=r[1]*Math.cos(lat0*RAD);}
 Local.prototype.fwd=function(lat,lng){return [(lng-this.lng0)*RAD*this.Nc,(lat-this.lat0)*RAD*this.M];};
 Local.prototype.inv=function(x,y){return [this.lat0+y/this.M/RAD,this.lng0+x/this.Nc/RAD];};
 function utm(lat,lng){var zone=Math.floor((lng+180)/6)+1,lon0=(zone-1)*6-180+3,k0=0.9996;
  var ep2=e2/(1-e2),p=lat*RAD,l=(lng-lon0)*RAD,N=a/Math.sqrt(1-e2*Math.sin(p)**2),T=Math.tan(p)**2,C=ep2*Math.cos(p)**2,A=Math.cos(p)*l;
  var M=a*((1-e2/4-3*e2*e2/64-5*e2**3/256)*p-(3*e2/8+3*e2*e2/32+45*e2**3/1024)*Math.sin(2*p)+(15*e2*e2/256+45*e2**3/1024)*Math.sin(4*p)-(35*e2**3/3072)*Math.sin(6*p));
  var E=k0*N*(A+(1-T+C)*A**3/6+(5-18*T+T*T+72*C-58*ep2)*A**5/120)+500000;
  var Nn=k0*(M+N*Math.tan(p)*(A*A/2+(5-T+9*C+4*C*C)*A**4/24+(61-58*T+T*T+600*C-330*ep2)*A**6/720));
  return {E:E,N:Nn,zone:zone};}
 function area(r){var s=0;for(var i=0,n=r.length;i<n;i++){var p=r[i],q=r[(i+1)%n];s+=p[0]*q[1]-q[0]*p[1];}return Math.abs(s)/2;}
 function pip(pt,r){var x=pt[0],y=pt[1],c=false;for(var i=0,j=r.length-1;i<r.length;j=i++){var xi=r[i][0],yi=r[i][1],xj=r[j][0],yj=r[j][1];
   if(((yi>y)!=(yj>y))&&(x<(xj-xi)*(y-yi)/(yj-yi)+xi))c=!c;}return c;}
 function segPt(p,a,b){var dx=b[0]-a[0],dy=b[1]-a[1],L=dx*dx+dy*dy,t=L?((p[0]-a[0])*dx+(p[1]-a[1])*dy)/L:0;t=Math.max(0,Math.min(1,t));var x=a[0]+t*dx-p[0],y=a[1]+t*dy-p[1];return Math.sqrt(x*x+y*y);}
 function ptRing(p,r){var m=1e18;for(var i=0,n=r.length;i<n;i++){var d=segPt(p,r[i],r[(i+1)%n]);if(d<m)m=d;}return m;}
 function segInt(a,b,c,d){function o(p,q,r){return (q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]);}
   var d1=o(c,d,a),d2=o(c,d,b),d3=o(a,b,c),d4=o(a,b,d);return ((d1>0)!=(d2>0))&&((d3>0)!=(d4>0));}
 function ringDist(A,B){var m=1e18;
   for(var i=0;i<A.length;i++){var a1=A[i],a2=A[(i+1)%A.length];
     for(var j=0;j<B.length;j++){var b1=B[j],b2=B[(j+1)%B.length];if(segInt(a1,a2,b1,b2))return 0;
       var d=Math.min(segPt(a1,b1,b2),segPt(a2,b1,b2),segPt(b1,a1,a2),segPt(b2,a1,a2));if(d<m)m=d;}}return m;}
 function polyDist(PA,PB){ // arrays of rings (outer only), metric
   var m=1e18;for(var i=0;i<PA.length;i++)for(var j=0;j<PB.length;j++){
     if(pip(PA[i][0],PB[j])||pip(PB[j][0],PA[i]))return 0;var d=ringDist(PA[i],PB[j]);if(d<m)m=d;}return m;}
 function ptPolys(p,P){var m=1e18;for(var i=0;i<P.length;i++){if(pip(p,P[i]))return 0;var d=ptRing(p,P[i]);if(d<m)m=d;}return m;}
 function centroid(r){var A=0,cx=0,cy=0;for(var i=0,n=r.length;i<n;i++){var p=r[i],q=r[(i+1)%n],c=p[0]*q[1]-q[0]*p[1];A+=c;cx+=(p[0]+q[0])*c;cy+=(p[1]+q[1])*c;}A/=2;return A?[cx/(6*A),cy/(6*A)]:r[0];}
 function interior(r){var c=centroid(r);if(pip(c,r))return c; // grid search for deepest point
   var xs=r.map(function(p){return p[0]}),ys=r.map(function(p){return p[1]});var x0=Math.min.apply(0,xs),x1=Math.max.apply(0,xs),y0=Math.min.apply(0,ys),y1=Math.max.apply(0,ys);
   var best=null,bd=-1;for(var i=1;i<20;i++)for(var j=1;j<20;j++){var p=[x0+(x1-x0)*i/20,y0+(y1-y0)*j/20];if(pip(p,r)){var d=ptRing(p,r);if(d>bd){bd=d;best=p;}}}return best||c;}
 function circle(c,rad,n){n=n||96;var o=[];for(var i=0;i<n;i++){var t=2*Math.PI*i/n;o.push([c[0]+rad*Math.cos(t),c[1]+rad*Math.sin(t)]);}return o;}
 function interArea(A,B){try{var r=polygonClipping.intersection(A.map(function(x){return [x.concat([x[0]])]}),B.map(function(x){return [x.concat([x[0]])]}));
   var s=0;r.forEach(function(poly){poly.forEach(function(ring,k){s+=(k?-1:1)*area(ring.slice(0,-1));});});return s;}catch(e){return NaN;}}
 return {Local:Local,utm:utm,area:area,pip:pip,polyDist:polyDist,ptPolys:ptPolys,ptRing:ptRing,centroid:centroid,interior:interior,circle:circle,interArea:interArea};
})();

/* ===== Kruti Dev 010 -> Unicode (common converter table) ===== */
var KD=(function(){
 var A=["Ú","ñ","Q+Z","sas","aa",")Z","ZZ","‘","’","“","”",
 "å","ƒ","„","…","†","‡","ˆ","‰","Š","‹",
 "¶+","d+","[+k","[+","x+","T+","t+","M+","<+","Q+",";+","j+","u+",
 "Ùk","Ù","Dr","–","—","é","™","=kk","f=k",
 "à","á","â","ã","ºz","º","í","{k","{","=","«",
 "Nî","Vî","Bî","Mî","<î","|","K","}",
 "J","Vª","Mª","<ªª","Nª","Ø","Ý","nzZ","æ","ç","Á","xz","#",":",
 "v‚","vks","vkS","vk","v","b±","Ã","bZ","b","m","Å",",s",",","_",
 "ô","d","Dk","D","[k","[","x","Xk","X","Ä","?","Ð","Ò","Ó","Ô","Õ","Ö","Ø","Ù","Ú","Û","Ü",
 "ñ","p","Pk","P","N","t","Tk","T",">","÷","¥",
 "ê","ë","V","B","ì","ï","M+","<+","M","<",".k",".",
 "r","Rk","R","Fk","F",")","n","/k","èk","/","Ë","è","u","Uk","U",
 "i","Ik","I","Q","¶","c","Ck","C","Hk","H","e","Ek","E",
 ";","¸","j","y","Yk","Y","G","o","Ok","O",
 "'k","'","\"k","\"","l","Lk","L","g",
 "È","z",
 "Ì","Í","Î","Ï","Ñ","Ò","Ó","Ô","Ö","Ø","Ù","Ük","Ü","Ú",
 "‚","¨","ks","©","kS","k","h","q","w","`","s","¢","S",
 "a","¡","%","W","•","·","∙","·","~j","~","\\","+"," ः",
 "^","*","Þ","ß","(","¼","½","¿","À","¾","A","-","&","&","Œ","]","~ ","@"];
 var B=["र्‍","॰","QZ+","sa","a","र्द्ध","Z","\"","\"","'","'",
 "०","१","२","३","४","५","६","७","८","९",
 "फ़्","क़","ख़","ख़्","ग़","ज़्","ज़","ड़","ढ़","फ़","य़","ऱ","ऩ",
 "त्त","त्त्","क्त","दृ","कृ","न्न","न्न","=k","f=",
 "ह्न","ह्य","हृ","ह्म","ह्र","ह्","द्द","क्ष","क्ष्","त्र","त्र्",
 "छ्य","ट्य","ठ्य","ड्य","ढ्य","द्य","ज्ञ","द्व",
 "श्र","ट्र","ड्र","ढ्र","छ्र","क्र","फ्र","र्द्र","द्र","प्र","प्र","ग्र","रु","रू",
 "ऑ","ओ","औ","आ","अ","ईं","ई","ई","इ","उ","ऊ","ऐ","ए","ऋ",
 "क्क","क","क","क्","ख","ख्","ग","ग","ग्","घ","घ","ङ","त्","झ","झ","ण","ण","ण","त","ष","ष","त",
 "॰","च","च","च्","छ","ज","ज","ज्","झ","झ","ञ",
 "ट्ट","ट्ठ","ट","ठ","ड्ड","ड्ढ","ड़","ढ़","ड","ढ","ण","ण्",
 "त","त","त्","थ","थ्","द्ध","द","ध","ध","ध्","ध्","ध्","न","न","न्",
 "प","प","प्","फ","फ्","ब","ब","ब्","भ","भ्","म","म","म्",
 "य","य्","र","ल","ल","ल्","ळ","व","व","व्",
 "श","श्","ष","ष्","स","स","स्","ह",
 "ीं","्र",
 "द्द","ट्ट","ट्ठ","ड्ड","कृ","भ","्य","ड्ढ","झ्","क्र","त्त्","श","श्","र्‍",
 "ॉ","ो","ो","ौ","ौ","ा","ी","ु","ू","ृ","े","े","ै",
 "ं","ँ",":","ॅ","ऽ","ऽ","ऽ","ऽ","्र","्","?","़",":",
 "‘","’","“","”",";","(",")","{","}","=","।",".","-","µ","॰",",","् ","/"];
 function conv(t){if(!t)return t;var s=t;
  for(var i=0;i<A.length;i++){if(!A[i])continue;s=s.split(A[i]).join(B[i]);}
  // reposition 'f' (i-matra) : f + consonant (+ halant+consonant)* -> consonant... + ि
  s=s.replace(/f((?:[क-ह]़?्)*[क-ह]़?)/g,"$1ि");s=s.split("f").join("ि");
  // reph 'Z' : moves before preceding consonant cluster as र्
  s=s.replace(/((?:[क-ह]़?्)*[क-ह]़?)([ािीुूृेैोौंँ]*)Z/g,"र्$1$2");
  return s;}
 return {conv:conv};
})();
