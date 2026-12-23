// Network-first: mereu versiunea nouă când ești online, copie salvată când nu ești.
var V="joihammer-2026-12-23-v54";
/* Precache: ce trebuie ca un meci să meargă fără semnal (pagini, scripturi, reguli, fișele Combat Patrol, dicționarele EN).
   Se descarcă o dată, la instalarea fiecărei versiuni; un fișier care eșuează nu blochează restul. */
var PRE=["./","index.html","match.html","rules.html","combat-patrol.html","stratagems.html","missions.html","profile.html","tournaments.html","friendly.html","watch.html","stats.html","players.html","seara.html","arcade.html","js/arcade.js","js/arcade-reduta.js","js/arcade-exped.js","js/arcade-warp.js","js/relics.js","js/sector-brief.js","js/seara.js","army-stats.html","multi.html","sector.html","codex.html","ghid.html",
  "css/style.css","css/fx.css","manifest.webmanifest","icons/icon-192.png",
  "js/config.js","js/common.js","js/heraldry.js","js/elo.js","js/legacy.js","js/crown.js","js/sector.js","js/sector-page.js","js/codex.js","js/multi.js","js/ucenic.js","js/ghid.js","js/data.js","js/fx.js","js/i18n.js","js/index.js","js/servo.js","js/ambient.js","css/ambient.css","js/match.js","js/rules.js","js/rules-ui.js","js/rules-data.js",
  "js/combat-patrol.js","js/cp-sheets.js","js/cp-patrols.js","js/combat-patrol-armamentarium.js","js/combat-patrol-content.js","js/core-stratagems.js",
  "js/missions.js","js/profile.js","js/tournaments.js","js/tourney.js","js/friendly.js","js/watch.js","js/stats.js","js/players.js","js/army-stats.js",
  "js/i18n/en-ui.js","js/i18n/en-match.js","js/i18n/en-cp.js","js/i18n/en-rules.js","js/i18n/en-patterns.js","js/i18n/en-dominatus.js","js/i18n/en-dominatus-data.js",
  "data/missions.json","data/detachments.json","data/combat-patrol.json",
  "https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js","https://www.gstatic.com/firebasejs/10.12.2/firebase-auth-compat.js","https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore-compat.js"];
self.addEventListener("install",function(e){
  self.skipWaiting();
  e.waitUntil(caches.open(V).then(function(ch){return Promise.all(PRE.map(function(u){
    var req=/^https:/.test(u)?new Request(u,{mode:"cors"}):new Request(u,{cache:"reload"});
    return fetch(req).then(function(res){if(res.ok)return ch.put(u,res)}).catch(function(){});
  }))}));
});
self.addEventListener("activate",function(e){
  e.waitUntil(caches.keys().then(function(ks){return Promise.all(ks.filter(function(k){return k!==V}).map(function(k){return caches.delete(k)}))}).then(function(){return self.clients.claim()}));
});
/* biblioteci externe cu versiune fixă (Firebase SDK, fonturi): cache-first — nu se schimbă, iar fără ele pagina nu pornește offline */
var STATIC_X=/^https:\/\/(www\.gstatic\.com\/firebasejs\/|fonts\.googleapis\.com\/|fonts\.gstatic\.com\/)/;
self.addEventListener("fetch",function(e){
  var r=e.request;
  if(r.method!=="GET")return;
  if(STATIC_X.test(r.url)){
    e.respondWith(caches.match(r.url).then(function(hit){return hit||fetch(r).then(function(res){if(res.ok||res.type==="opaque"){var c=res.clone();caches.open(V).then(function(ch){ch.put(r.url,c)})}return res})}));
    return;
  }
  if(new URL(r.url).origin!==location.origin)return;
  e.respondWith(fetch(r.mode==="navigate"?r:new Request(r,{cache:"no-cache"})).then(function(res){var c=res.clone();if(res.ok)caches.open(V).then(function(ch){ch.put(r,c)});return res}).catch(function(){
    /* match.html?id=… etc.: fără semnal, servim pagina salvată indiferent de parametri */
    return caches.match(r).then(function(hit){return hit||caches.match(r,{ignoreSearch:true})});
  }));
});

// click pe notificare: deschide pagina meciului / turneului (sau aduce aplicația în față)
self.addEventListener("notificationclick",function(e){
  e.notification.close();
  var url=(e.notification.data&&e.notification.data.url)||"index.html";
  e.waitUntil(self.clients.matchAll({type:"window",includeUncontrolled:true}).then(function(cs){
    for(var i=0;i<cs.length;i++){if("focus" in cs[i]){cs[i].navigate&&cs[i].navigate(url);return cs[i].focus()}}
    return self.clients.openWindow(url);
  }));
});
