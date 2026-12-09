// Network-first: mereu versiunea nouă când ești online, copie salvată când nu ești.
var V="joihammer-2026-12-09-v23";
self.addEventListener("install",function(){self.skipWaiting()});
self.addEventListener("activate",function(e){
  e.waitUntil(caches.keys().then(function(ks){return Promise.all(ks.filter(function(k){return k!==V}).map(function(k){return caches.delete(k)}))}).then(function(){return self.clients.claim()}));
});
self.addEventListener("fetch",function(e){
  var r=e.request;
  if(r.method!=="GET"||new URL(r.url).origin!==location.origin)return;
  e.respondWith(fetch(r.mode==="navigate"?r:new Request(r,{cache:"no-cache"})).then(function(res){var c=res.clone();caches.open(V).then(function(ch){ch.put(r,c)});return res}).catch(function(){return caches.match(r)}));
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
