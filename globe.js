/* Ana sayfa küresi: İstanbul'dan dünyaya tescil ağı.
   Sürükleyerek çevrilir; bir ülkeye tıklanınca o ülkenin bilgisi açılır (#globe-data varsa). */
(function(){
  var cv=document.getElementById('globe'); if(!cv) return;
  var ctx=cv.getContext('2d'), lang=(document.documentElement.lang||'tr').slice(0,2);
  var N={tr:{ist:'İstanbul',US:'ABD',GB:'Birleşik Krallık',EU:'EUIPO',WIPO:'WIPO · Cenevre',AE:'BAE',CN:'Çin',JP:'Japonya',CA:'Kanada',RU:'Rusya',ZA:'Afrika',BR:'Brezilya'},
         en:{ist:'Istanbul',US:'USA',GB:'United Kingdom',EU:'EUIPO',WIPO:'WIPO · Geneva',AE:'UAE',CN:'China',JP:'Japan',CA:'Canada',RU:'Russia',ZA:'Africa',BR:'Brazil'},
         ar:{ist:'إسطنبول',US:'الولايات المتحدة',GB:'المملكة المتحدة',EU:'EUIPO',WIPO:'WIPO · جنيف',AE:'الإمارات',CN:'الصين',JP:'اليابان',CA:'كندا',RU:'روسيا',ZA:'أفريقيا',BR:'البرازيل'}}[lang]||{};
  var IST=[28.97,41.01];
  var DEST=[['US',[-77.05,38.8]],['GB',[-0.12,51.5]],['EU',[-0.48,38.35]],['WIPO',[6.14,46.2]],['AE',[55.27,25.2]],['CN',[116.4,39.9]],['JP',[139.7,35.7]],['CA',[-75.7,45.4]],['RU',[37.6,55.75]],['ZA',[28.04,-26.2]],['BR',[-47.9,-15.8]]];
  var CDN='https://cdn.jsdelivr.net/npm/';
  var land=null, countries=null, dots=[], W=0, dpr=Math.min(window.devicePixelRatio||1,2);
  var num2a2={}, names={}, hover=null, sel=null;
  var reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var dataEl=document.getElementById('globe-data'), DATA=null;
  try{ if(dataEl) DATA=JSON.parse(dataEl.textContent); }catch(e){}
  var panel=document.getElementById('globe-info');

  function size(){var r=cv.getBoundingClientRect();W=r.width;cv.width=W*dpr;cv.height=W*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);}
  size(); addEventListener('resize',size);
  function ready(){return window.d3&&window.topojson;}
  function j(u){return fetch(u).then(function(r){return r.json()});}

  function load(){
    if(!ready()) return draw0();
    j(CDN+'world-atlas@2.0.2/land-110m.json').then(function(t){
      land=topojson.feature(t,t.objects.land);
      var pts=[],step=2.4;
      for(var lat=-58;lat<80;lat+=step){var n=Math.max(1,Math.round(360*Math.cos(lat*Math.PI/180)/step));for(var i=0;i<n;i++)pts.push([-180+i*360/n,lat]);}
      var k=0;(function chunk(){var end=Math.min(pts.length,k+900);for(;k<end;k++)if(d3.geoContains(land,pts[k]))dots.push(pts[k]);if(k<pts.length)setTimeout(chunk,0);})();
    }).catch(function(){});
    // ülke sınırları ve adları: tıklama için
    Promise.all([j(CDN+'world-atlas@2.0.2/countries-110m.json'),j(CDN+'i18n-iso-countries@7.14.0/codes.json'),j(CDN+'i18n-iso-countries@7.14.0/langs/'+(lang==='ar'||lang==='en'?lang:'tr')+'.json')]).then(function(r){
      countries=topojson.feature(r[0],r[0].objects.countries).features;
      r[1].forEach(function(c){num2a2[c[2]]=c[0];});
      names=r[2].countries||{};
      cv.classList.add('is-live');
    }).catch(function(){});
    requestAnimationFrame(frame);
  }
  function draw0(){
    var r=W/2-8;ctx.clearRect(0,0,W,W);var g=ctx.createRadialGradient(W*.4,W*.35,r*.1,W/2,W/2,r);g.addColorStop(0,'#2a3f6b');g.addColorStop(1,'#101b33');
    ctx.fillStyle=g;ctx.beginPath();ctx.arc(W/2,W/2,r,0,7);ctx.fill();ctx.strokeStyle='rgba(226,194,127,.35)';ctx.stroke();
  }

  /* dönüş durumu */
  var lam=-30, phi=-24, t0=performance.now(), last=t0, idleAt=0, drag=null, target=null;
  function proj(){var r=W/2-10;return d3.geoOrthographic().scale(r).translate([W/2,W/2]).rotate([lam,phi]).clipAngle(90);}
  function a2Of(f){var id=String(f.id||'').padStart(3,'0');return num2a2[id]||null;}
  var FIX={tr:{'N. Cyprus':'Kuzey Kıbrıs Türk Cumhuriyeti','Kosovo':'Kosova','Somaliland':'Somaliland'},ar:{'N. Cyprus':'شمال قبرص','Kosovo':'كوسوفو'}}[lang]||{};
  function nameOf(f){var a=a2Of(f);var n=a&&names[a];if(Array.isArray(n))n=n[0];var en=(f.properties&&f.properties.name)||'';return n||FIX[en]||en;}
  function pick(ev){
    if(!countries) return null;
    var b=cv.getBoundingClientRect(),x=ev.clientX-b.left,y=ev.clientY-b.top;
    if(Math.hypot(x-W/2,y-W/2)>W/2-10) return null;
    var ll=proj().invert([x,y]); if(!ll) return null;
    for(var i=0;i<countries.length;i++) if(d3.geoContains(countries[i],ll)) return countries[i];
    return null;
  }

  cv.addEventListener('pointerdown',function(e){drag={x:e.clientX,y:e.clientY,lam:lam,phi:phi,moved:false};target=null;try{cv.setPointerCapture(e.pointerId);}catch(_){} });
  cv.addEventListener('pointermove',function(e){
    if(drag){var k=180/(W*1.1),dx=e.clientX-drag.x,dy=e.clientY-drag.y;
      if(Math.abs(dx)+Math.abs(dy)>4) drag.moved=true;
      lam=drag.lam+dx*k; phi=Math.max(-70,Math.min(70,drag.phi-dy*k)); idleAt=performance.now()+4000; return;}
    if(e.pointerType==='mouse'){var f=pick(e);hover=f;cv.style.cursor=f?'pointer':'grab';}
  });
  function up(e){
    if(!drag) return; var d=drag; drag=null; idleAt=performance.now()+4000;
    if(!d.moved){var f=pick(e); if(f) choose(f); }
  }
  cv.addEventListener('pointerup',up); cv.addEventListener('pointercancel',function(){drag=null;});
  cv.addEventListener('pointerleave',function(){hover=null;});

  function choose(f){
    sel=f; var c=d3.geoCentroid(f); target=[-c[0],Math.max(-60,Math.min(60,-c[1]))]; idleAt=Infinity;
    show(a2Of(f),nameOf(f));
  }
  function release(){sel=null;target=null;idleAt=performance.now()+1500;if(panel)panel.hidden=true;}

  /* bilgi paneli */
  function show(a2,name){
    if(!panel||!DATA) return;
    var g=null;
    (DATA.groups||[]).some(function(x){if(x.codes.indexOf(a2)>-1){g=x;return true;}return false;});
    if(!g&&DATA.regions&&DATA.regions[a2]) g=DATA.groups.filter(function(x){return x.id===DATA.regions[a2];})[0]||null;
    var d=g||DATA.fallback;
    panel.querySelector('[data-f=name]').textContent=name;
    var off=panel.querySelector('[data-f=office]'); off.textContent=d.office||''; off.hidden=!d.office;
    panel.querySelector('[data-f=text]').textContent=(d.text||'').replace('{ülke}',name);
    var rt=panel.querySelector('[data-f=route]'); rt.textContent=d.route||''; rt.parentNode.hidden=!d.route;
    var wa=panel.querySelector('[data-f=wa]'); wa.href=DATA.wa+encodeURIComponent(DATA.waText.replace('{ülke}',name));
    panel.hidden=false;
    if(window.innerWidth<1000){var b=panel.getBoundingClientRect();if(b.bottom>window.innerHeight)panel.scrollIntoView({behavior:reduce?'auto':'smooth',block:'nearest'});}
  }
  if(panel){var x=panel.querySelector('[data-f=close]');if(x)x.addEventListener('click',release);}
  document.addEventListener('keydown',function(e){if(e.key==='Escape'&&sel)release();});

  function frame(now){
    if(W<40){size();if(W<40){requestAnimationFrame(frame);return;}}
    var dt=Math.min(64,now-last); last=now;
    var t=reduce?0:(now-t0);
    if(target){ lam+=(target[0]-lam)*.08; phi+=(target[1]-phi)*.08; }
    else if(!drag&&now>idleAt&&!reduce){ var want=-30+38*Math.sin(t*0.00011); lam+=(want-lam)*Math.min(1,dt*.0015); phi+=(-24-phi)*Math.min(1,dt*.0015); }
    var r=W/2-10, cx=W/2, cy=W/2;
    var p=proj(), path=d3.geoPath(p,ctx);
    ctx.clearRect(0,0,W,W);
    var halo=ctx.createRadialGradient(cx,cy,r*.9,cx,cy,r*1.12);halo.addColorStop(0,'rgba(226,194,127,.16)');halo.addColorStop(1,'rgba(226,194,127,0)');
    ctx.fillStyle=halo;ctx.beginPath();ctx.arc(cx,cy,r*1.12,0,7);ctx.fill();
    var g=ctx.createRadialGradient(cx-r*.35,cy-r*.4,r*.1,cx,cy,r);g.addColorStop(0,'#2b416e');g.addColorStop(.7,'#16254a');g.addColorStop(1,'#0d1730');
    ctx.fillStyle=g;ctx.beginPath();path({type:'Sphere'});ctx.fill();
    ctx.strokeStyle='rgba(255,255,255,.05)';ctx.lineWidth=.6;ctx.beginPath();path(d3.geoGraticule10());ctx.stroke();
    var center=[-lam,-phi];
    if(dots.length){
      ctx.fillStyle='rgba(226,194,127,.72)';var s=Math.max(1.2,W/380);
      for(var i=0;i<dots.length;i++){var d=dots[i];if(d3.geoDistance(d,center)>1.55)continue;var q=p(d);ctx.fillRect(q[0]-s/2,q[1]-s/2,s,s);}
    } else if(land){ctx.fillStyle='rgba(226,194,127,.18)';ctx.beginPath();path(land);ctx.fill();}
    // seçili ve üzerinde durulan ülke
    if(hover&&hover!==sel){ctx.fillStyle='rgba(226,194,127,.14)';ctx.strokeStyle='rgba(226,194,127,.55)';ctx.lineWidth=1;ctx.beginPath();path(hover);ctx.fill();ctx.stroke();}
    if(sel){ctx.fillStyle='rgba(226,194,127,.30)';ctx.strokeStyle='#e2c27f';ctx.lineWidth=1.6;ctx.beginPath();path(sel);ctx.fill();ctx.stroke();}
    DEST.forEach(function(dd,i){
      var to=dd[1],ip=d3.geoInterpolate(IST,to),prog=reduce?1:((t*0.00018+i*.17)%1.6);
      var head=Math.min(1,prog),tail=Math.max(0,prog-.6);
      var line={type:'LineString',coordinates:[]};for(var k=0;k<=40;k++){var f=tail+(head-tail)*k/40;line.coordinates.push(ip(f));}
      ctx.strokeStyle='rgba(226,194,127,.75)';ctx.lineWidth=1.3;ctx.beginPath();path(line);ctx.stroke();
      if(d3.geoDistance(to,center)<1.5){var q=p(to);ctx.fillStyle='#e2c27f';ctx.beginPath();ctx.arc(q[0],q[1],2.6,0,7);ctx.fill();
        if(W>280&&!sel){ctx.font='500 '+Math.max(11,Math.round(W/44))+'px Inter, sans-serif';ctx.fillStyle='rgba(230,234,242,.85)';ctx.textAlign='left';ctx.fillText(N[dd[0]]||dd[0],q[0]+6,q[1]-6);}}
    });
    if(d3.geoDistance(IST,center)<1.5){var q2=p(IST),pulse=reduce?0:(t*0.0012)%1;
      ctx.strokeStyle='rgba(226,194,127,'+(1-pulse)+')';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(q2[0],q2[1],4+pulse*16,0,7);ctx.stroke();
      ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(q2[0],q2[1],4,0,7);ctx.fill();
      if(!(sel&&a2Of(sel)==='TR')){ctx.font='600 '+Math.max(12,Math.round(W/36))+'px Inter, sans-serif';ctx.fillStyle='#fff';ctx.textAlign='left';ctx.fillText(N.ist||'İstanbul',q2[0]+9,q2[1]+4);}}
    if(sel){var c=d3.geoCentroid(sel);if(d3.geoDistance(c,center)<1.4){var q3=p(c);var nm=nameOf(sel);ctx.font='600 '+Math.max(12,Math.round(W/34))+'px Inter, sans-serif';ctx.textAlign='center';ctx.lineWidth=3;ctx.strokeStyle='rgba(13,23,48,.85)';ctx.strokeText(nm,q3[0],q3[1]-10);ctx.fillStyle='#fff';ctx.fillText(nm,q3[0],q3[1]-10);ctx.textAlign='left';}}
    ctx.strokeStyle='rgba(226,194,127,.35)';ctx.lineWidth=1;ctx.beginPath();path({type:'Sphere'});ctx.stroke();
    requestAnimationFrame(frame);
  }
  if(ready()) load(); else { var tries=0,iv=setInterval(function(){if(ready()||++tries>40){clearInterval(iv);load();}},100); }
})();
