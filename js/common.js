var ADMIN_EMAIL="admin@warhammer.example",DOM="@warhammer.example";
function $(i){return document.getElementById(i)}
function esc(s){return String(s==null?"":s).replace(/[&<>"]/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}
function shuffle(a){a=a.slice();for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1)),t=a[i];a[i]=a[j];a[j]=t}return a}
function pick(a){return a[Math.floor(Math.random()*a.length)]}
function fail(e){var s=$("st");if(s)s.textContent="Eroare: "+((e&&(e.code||e.message))||e)}
function failAt(source,e){var code=(e&&(e.code||e.message))||String(e);var msg="Eroare Firestore ["+source+"]: "+code;console.error("JoiHammer Firestore diagnostic:",source,e);var s=$("st");if(s){var prev=s.dataset.firestoreErrors||"";var entry="• "+msg;s.dataset.firestoreErrors=prev?prev+"\n"+entry:entry;s.textContent=s.dataset.firestoreErrors}}
function nice(e){var c=(e&&e.code)||"";if(c==="auth/weak-password")return "Parola trebuie să aibă minim 6 caractere.";if(c==="auth/email-already-in-use")return "Contul există deja în Firebase. Alege alt username.";if(c.indexOf("auth/")===0)return "Username sau parolă greșită. ("+c+")";if(c==="permission-denied")return "Nu ai voie să faci asta.";return (e&&e.message)||String(e)}

var App={me:"",isAdmin:false,players:[],auth:null,db:null,onPlayers:function(){}};

/* ===== Expirarea sesiunii: delogare după 24h fără activitate sau după 7 zile de la login.
   Firebase ține login-ul la nesfârșit; noi ținem în localStorage (jh-sess) uid-ul, momentul login-ului
   și ultima activitate (atingere, tastă, revenire în aplicație), comune pentru toate tab-urile. ===== */
App.SESS_IDLE=24*3600*1000;App.SESS_MAX=7*24*3600*1000;
App.sessGet=function(){try{return JSON.parse(localStorage.getItem("jh-sess"))||null}catch(e){return null}};
App.sessSet=function(v){try{if(v)localStorage.setItem("jh-sess",JSON.stringify(v));else localStorage.removeItem("jh-sess")}catch(e){}};
App.sessExpired=function(u){var x=App.sessGet(),now=Date.now();if(!x||x.uid!==u.uid)return false;return now-(x.last||0)>App.SESS_IDLE||now-(x.login||0)>App.SESS_MAX};
App.sessTouch=function(u){var x=App.sessGet(),now=Date.now();if(!x||x.uid!==u.uid)x={uid:u.uid,login:now,last:now};else x.last=now;App.sessSet(x)};
App.sessEnd=function(why){App.sessSet(null);try{if(why)sessionStorage.setItem("jh-sess-end",why)}catch(e){}App.auth.signOut().catch(function(){location.replace("index.html")})};
App.sessWatch=function(u){
  if(App._sessW)return;App._sessW=1;var lastW=0;
  function act(){var now=Date.now();if(now-lastW<60000)return;lastW=now;if(App.auth.currentUser)App.sessTouch(App.auth.currentUser)}
  function check(){var cu=App.auth.currentUser;if(cu&&App.sessExpired(cu))App.sessEnd("expired")}
  ["pointerdown","keydown","touchstart"].forEach(function(t){document.addEventListener(t,act,{passive:true,capture:true})});
  document.addEventListener("visibilitychange",function(){if(!document.hidden){check();act()}});
  setInterval(check,60000);
};

App.start=function(cb,onOut){
  var status=$("st");if(status){status.textContent="";status.dataset.firestoreErrors=""}
  function hideLoading(){document.documentElement.classList.remove("jh-auth-pending")}
  if(CFG.apiKey==="PUNE_AICI"){hideLoading();document.body.insertAdjacentHTML("afterbegin",'<p class="err" style="padding:16px">Completează datele Firebase în js/config.js</p>');return}
  firebase.initializeApp(CFG);App.auth=firebase.auth();App.db=firebase.firestore();
  /* modificările se păstrează pe telefon când nu e semnal și se trimit când revine (nu se pierd la reîncărcarea paginii) */
  try{App.db.enablePersistence({synchronizeTabs:true}).catch(function(){})}catch(e){}
  App.offlineBar();
  Data.load().then(function(){App.auth.onAuthStateChanged(async function(u){
    if(!u){if(onOut){onOut();hideLoading()}else{location.replace("index.html")}return}
    if(App.sessExpired(u)){App.sessEnd("expired");return}
    App.sessTouch(u);App.sessWatch(u);
    App.isAdmin=u.email===ADMIN_EMAIL;
    if(App.isAdmin){App.me="admin";}
    else {
      // Username-ul canonic este ID-ul documentului logins/{username}, nu numele
      // complet din email (care poate conține sufixe precum .1).
      var email=String(u.email||"").toLowerCase();
      var candidate=email.split("@")[0].split(".")[0];
      try {
        var loginDoc=await App.db.collection("logins").doc(candidate).get();
        if(!loginDoc.exists || String((loginDoc.data()||{}).email||"").toLowerCase()!==email){
          throw new Error("Contul autentificat nu corespunde documentului logins/"+candidate+". Verifică emailul din Firebase Authentication și câmpul email din Firestore.");
        }
        App.me=loginDoc.id;
        /* Admini suplimentari (ex. arbitru): au cont propriu, nu sunt jucători și au aceleași drepturi ca „admin”.
           Sursa de adevăr e documentul admins/{email} (aceeași pe care o verifică regulile Firestore). */
        if((loginDoc.data()||{}).admin){
          try{var ad=await App.db.collection("admins").doc(email).get();App.isAdmin=!!ad.exists}catch(x){App.isAdmin=false}
        }
      } catch(e) { fail(e); if(onOut){onOut();hideLoading()}else{hideLoading();location.replace("index.html")} return; }
    }
    if($("nav")){App.nav();App.navAuto();App.watchInvites();App.watchNotifs()}
    App.db.collection("players").onSnapshot(function(s){
      var nm={};s.docs.forEach(function(d){var v=String((d.data()||{}).displayName||"").replace(/\s+/g," ").trim();if(v)nm[d.id]=v});
      var namesChanged=JSON.stringify(nm)!==JSON.stringify(App.DN);App.DN=nm;try{localStorage.setItem("jh-dn",JSON.stringify(nm))}catch(x){}
      /* adminii nu joacă: un eventual profil „admin” rămas din versiunile vechi nu apare în liste */
      App.players=s.docs.filter(function(d){return d.id!=="admin"}).map(function(d){var x=d.data();return {name:d.id,army:x.army||"",det:x.det||"",dets:x.dets||[],fd:x.fd||FDS[0],warlordName:x.warlordName||"",warlordExtraCP:!!x.warlordExtraCP,her:x.her||null,mentor:x.mentor||""}}).sort(function(a,b){return a.name<b.name?-1:1});
      App.onPlayers();
      if(namesChanged)document.dispatchEvent(new Event("jh-names"));
    },function(e){failAt("players — ascultare listă jucători",e)});
    try{cb();}finally{hideLoading()}
  })}).catch(function(e){hideLoading();document.body.insertAdjacentHTML("afterbegin",'<p class="err" style="padding:16px">Nu pot citi fișierele din folderul data/ ('+esc(e.message||e)+')</p>')});
};
/* bandă „Offline” vizibilă pe toate paginile cât timp telefonul nu are semnal */
App.offlineBar=function(){
  function upd(){
    var b=$("jhOffline");
    if(navigator.onLine){if(b)b.remove();document.documentElement.classList.remove("jh-offline");return}
    if(!b){b=document.createElement("div");b.id="jhOffline";b.className="jh-offline";b.setAttribute("role","status");b.innerHTML='<b>Offline</b> · punctele se salvează pe telefon și se trimit când revine semnalul. „Termină tura” și confirmarea scorului au nevoie de semnal.';document.body.appendChild(b)}
    document.documentElement.classList.add("jh-offline");
  }
  window.addEventListener("online",upd);window.addEventListener("offline",upd);
  if(document.body)upd();else document.addEventListener("DOMContentLoaded",upd);
};
/* ===== Meniul de jos (telefon) se strânge singur ca să elibereze ecranul =====
   - deschis: se strânge după 2 secunde fără atingere în meniu (nu cât timp e deschis „More”);
   - strâns: rămâne o mică lamelă jos, la mijloc; atinsă, meniul urcă la loc (și se strânge iar după 2s);
   - starea se ține pe telefon: o pagină nouă pornește strânsă dacă meniul era strâns, sau deschisă (și se strânge după 2s). */
App.navAuto=function(){
  if(App._navAuto)return;App._navAuto=true;
  var H=document.documentElement,mq=window.matchMedia?matchMedia("(max-width:760px)"):{matches:true},t=0;
  var tab=document.createElement("button");tab.type="button";tab.className="jh-navtab";
  tab.setAttribute("aria-label",window.JH_t?JH_t("Arată meniul"):"Arată meniul");tab.innerHTML='<span aria-hidden="true"></span>';
  document.body.appendChild(tab);
  function save(v){try{localStorage.setItem("jh-nav",v)}catch(e){}}
  function moreOpen(){var p=$("moreNavPanel");return !!(p&&!p.hidden)}
  function collapse(){clearTimeout(t);if(!mq.matches)return;if(moreOpen()){t=setTimeout(collapse,2000);return}H.classList.add("jh-nav-col");save("collapsed")}
  function arm(){clearTimeout(t);t=setTimeout(collapse,2000)}
  function open(){H.classList.remove("jh-nav-col");save("open");arm()}
  tab.addEventListener("click",open);
  /* animațiile pornesc abia după prima afișare, ca pagina să nu „deruleze” meniul la încărcare */
  setTimeout(function(){H.classList.add("jh-nav-anim")},80);
  $("nav").addEventListener("pointerdown",function(){if(!H.classList.contains("jh-nav-col"))arm()});
  if(!H.classList.contains("jh-nav-col"))arm();
};
/* ===== Meniul: 5 grupe, după ce vrei să faci. Pe telefon sunt 5 butoane jos; un buton de grupă deschide o foaie cu paginile ei.
   Pe desktop, aceleași grupe sunt listate în bara din stânga. „Joacă” devine „Meciul meu” (legătură directă) cât timp ai un meci în curs. ===== */
App.NAV=[
  {k:"home",l:"Home",g:"⌂",href:"index.html"},
  {k:"play",l:"Joacă",g:"⚔",s:"Pornește sau continuă un joc",also:["multi.html","match.html"],items:[
    ["friendly.html","Joc nou","⚔","Amical, Combat Patrol, 3–4 jucători"],
    ["tournaments.html","Turnee","♜","În curs și viitoare"],
    ["arcade.html","Mini-jocuri","☗","Trei jocuri scurte · scorurile grupului"],
    ["dominatus.html","Dominatus","✠","Campania pe facțiuni"]]},
  {k:"rules",l:"Reguli",g:"▤",s:"Tot ce cauți în timpul jocului",items:[
    ["rules.html","Reguli","▤","Core Rules, cu căutare"],
    ["stratagems.html","Stratageme","✦","Core Stratagems, pe faze"],
    ["missions.html","Misiuni","◇","Primare, secundare, glosar"],
    ["combat-patrol.html","Combat Patrol","⬡","Patrule: unități și reguli"],
    ["ghid.html","Ghidul aplicației","?","Ce poate JoiHammer"]]},
  {k:"group",l:"Grup",g:"✧",s:"Ce se întâmplă în grup",also:["army-stats.html"],items:[
    ["stats.html","Clasament","▥","Jucători și armate"],
    ["players.html","Jucători","♙","Profilele celorlalți"],
    ["sector.html","Sector","✧","Harta galactică"],
    ["codex.html","Codex","❦","Cronica grupului"],
    ["watch.html","Live","◉","Meciuri în desfășurare"]]},
  {k:"me",l:"Profil",g:"◉",s:"Contul tău",items:[
    ["profile.html","Profilul meu","◉","Armată, heraldică, statistici"]]}
];
App.nav=function(){
  var cur=location.pathname.split("/").pop()||"index.html";
  var G=App.NAV.map(function(g){return Object.assign({},g,{items:(g.items||[]).slice()})});
  if(App.isAdmin)G[4].items.unshift(["admin.html","Admin","⚙","Dashboardul de administrare"]);
  /* paginile fără intrare proprie în meniu țin aprinsă intrarea de care aparțin */
  var ALIAS={"army-stats.html":"stats.html","multi.html":"friendly.html"};
  function isOn(h){return cur===h||ALIAS[cur]===h}
  function gOn(g){return g.href?cur===g.href:g.items.some(function(x){return isOn(x[0])})||(g.also||[]).indexOf(cur)>=0||(g.k==="me"&&cur==="admin.html")}
  function nb(){return '<b class="nav-n" hidden></b>'}
  function dlink(x){return '<a class="nav-secondary'+(isOn(x[0])?' on':'')+'" href="'+x[0]+'"><span class="nav-glyph" aria-hidden="true">'+x[2]+'</span><span class="nav-label">'+x[1]+'</span>'+(x[0]==="friendly.html"?nb():'')+'</a>'}
  var nav=$("nav");
  nav.innerHTML=
    '<div class="nav-brand"><span class="brand-seal">✠</span><span class="brand-copy"><b>JOIHAMMER</b><small>IMPERIAL COMMAND SYSTEM</small></span><button type="button" class="jh-bell" id="jhBell" aria-label="Notificări" aria-expanded="false"><span aria-hidden="true">🔔</span><b id="jhBellN" hidden></b></button>'+
      (App.isAdmin?'<a class="jh-adm'+(cur==="admin.html"?' on':'')+'" href="admin.html" aria-label="Admin" title="Admin"><span aria-hidden="true">⚙</span></a>':'')+'</div>'+
    '<div class="nav-desktop-links">'+
      '<a class="nav-primary'+(cur==="index.html"?' on':'')+'" href="index.html"><span class="nav-glyph" aria-hidden="true">⌂</span><span class="nav-label">Home</span></a>'+
      '<a class="nav-primary nav-live-d" id="navLiveD" href="index.html" hidden><span class="nav-glyph" aria-hidden="true">▶</span><span class="nav-label">Meciul meu</span></a>'+
      /* adminul are dashboardul sus, imediat sub Home (pe telefon: rotița de lângă clopoțel + foaia Profil) */
      (App.isAdmin?'<a class="nav-primary'+(cur==="admin.html"?' on':'')+'" href="admin.html"><span class="nav-glyph" aria-hidden="true">⚙</span><span class="nav-label">Admin</span></a>':'')+
      G.slice(1).map(function(g){return '<div class="nav-group-label">'+g.l+'</div>'+g.items.filter(function(x){return x[0]!=="admin.html"}).map(dlink).join('')}).join('')+
      (window.JH_langToggleHtml?JH_langToggleHtml('nav-lang'):'')+
      '<button class="nav-logout" data-out type="button"><span class="nav-glyph">⇥</span><span>Sign out<span class="jh-out-dot"> · </span><span class="jh-me-dn">'+esc(dn(App.me))+'</span></span></button></div>'+
    '<div class="nav-mobile-links">'+G.map(function(g){
        if(g.href)return '<a class="nav-mobile-primary'+(gOn(g)?' on':'')+'" href="'+g.href+'"><span class="nav-glyph" aria-hidden="true">'+g.g+'</span><span class="nav-label">'+g.l+'</span></a>';
        return '<button type="button" class="nav-more nav-g'+(gOn(g)?' on':'')+'" data-g="'+g.k+'" aria-expanded="false" aria-controls="moreNavPanel"><span class="nav-glyph" aria-hidden="true">'+g.g+'</span><span class="nav-label">'+g.l+'</span>'+(g.k==="play"?nb():'')+'</button>';
      }).join('')+'</div>'+
    '<div class="nav-sheet" id="moreNavPanel" role="dialog" aria-label="Meniu" hidden></div>';
  var panel=$("moreNavPanel"),openK=null;
  var shade=$("navShade");if(!shade){shade=document.createElement("div");shade.id="navShade";shade.className="nav-shade";shade.hidden=true;document.body.appendChild(shade)}
  function btn(k){return nav.querySelector('.nav-g[data-g="'+k+'"]')}
  function close(){if(openK){var b=btn(openK);if(b){b.setAttribute("aria-expanded","false");b.classList.toggle("on",gOn(G.filter(function(g){return g.k===openK})[0]))}}openK=null;panel.hidden=true;shade.hidden=true}
  function sheetHtml(g){
    var h='<div class="ns-h"><b>'+g.l+'</b><span>'+g.s+'</span></div>';
    g.items.forEach(function(x,i){h+='<a class="ns-c'+(isOn(x[0])?' on':'')+'" href="'+x[0]+'" style="--i:'+i+'"><span class="nav-glyph" aria-hidden="true">'+x[2]+'</span><span class="ns-t"><b>'+x[1]+(x[0]==="friendly.html"?nb():'')+'</b><small>'+x[3]+'</small></span><i class="ns-go" aria-hidden="true">›</i></a>'});
    if(g.k==="me")h+='<div class="ns-foot">'+(window.JH_langToggleHtml?JH_langToggleHtml('nav-lang'):'')+'<button class="ns-out ghost" data-out type="button">⇥ Sign out<span class="jh-out-dot"> · </span><span class="jh-me-dn">'+esc(dn(App.me))+'</span></button></div>';
    return h;
  }
  function open(k){
    var g=G.filter(function(x){return x.k===k})[0];if(!g)return;close();openK=k;
    panel.innerHTML=sheetHtml(g);panel.hidden=false;shade.hidden=false;panel.scrollTop=0;
    var b=btn(k);b.setAttribute("aria-expanded","true");b.classList.add("on");App.badge(App._inv||0);
  }
  nav.onclick=function(e){
    if(e.target.closest("[data-out]")){e.preventDefault();App.sessSet(null);App.auth.signOut().then(function(){location.href="index.html"});return}
    var b=e.target.closest(".nav-g");if(!b)return;e.preventDefault();
    var k=b.getAttribute("data-g");
    /* meci în curs: „Meciul meu” duce direct în el; din pagina meciului, butonul deschide foaia „Joacă” */
    if(k==="play"&&App._live&&!App._liveHere&&openK!=="play"){location.href=App._live;return}
    if(openK===k)close();else open(k);
  };
  shade.onclick=close;
  App._navClose=close;
  if(!App._navEventsBound){
    document.addEventListener("keydown",function(e){if(e.key==="Escape"&&App._navClose)App._navClose()});
    /* numele afișat al utilizatorului se actualizează în meniu când se schimbă */
    document.addEventListener("jh-names",function(){document.querySelectorAll("#nav .jh-me-dn").forEach(function(e){e.textContent=dn(App.me)})});
    App._navEventsBound=true;
  }
  App.badge(App._inv||0);App.navLivePaint();
  /* pe desktop, pagina curentă e adusă în vedere dacă lista e mai lungă decât ecranul */
  var onD=nav.querySelector(".nav-desktop-links a.on"),boxD=nav.querySelector(".nav-desktop-links");
  if(onD&&boxD&&onD.offsetTop+onD.offsetHeight>boxD.clientHeight)boxD.scrollTop=onD.offsetTop-boxD.clientHeight/2;
};
/* „Meciul meu”: meciul în care ai ceva de făcut are prioritate (întâi cel de turneu), apoi orice meci în curs, apoi o bătălie cu 3–4 jucători */
App.navLiveSet=function(kind,list){App["_live"+kind]=list||[];App.navLivePaint()};
App.navLivePaint=function(){
  var me=App.me,href=null,CK="jh-live-"+me,cached=null;try{cached=sessionStorage.getItem(CK)}catch(e){}
  /* până vin meciurile de la server se folosește ultima stare văzută, ca butonul să nu clipească la fiecare pagină */
  if(me&&!App.isAdmin&&App._liveM===undefined)href=cached||null;
  else if(me&&!App.isAdmin){
    var L=(App._liveM||[]).filter(function(m){return (m.status==="active"||m.status==="confirm")&&(m.a===me||m.b===me)&&!((m.type==="campaign"||!!m.campaignId)&&m.campaignWarmasterConfirmed===true)}).sort(function(x,y){return (y.n||0)-(x.n||0)});
    var mine=function(m){var s=m.a===me?"a":"b";if(m.status==="confirm")return m.pBy!==s;if(m.first==null||(m.turn||0)>=10)return true;return ((m.turn||0)%2===0?m.first:(m.first==="a"?"b":"a"))===s};
    var tour=function(x){return x.type==="tournament"},U=L.filter(mine),m=U.filter(tour)[0]||L.filter(tour)[0]||U[0]||L[0];
    /* ești deja într-unul dintre meciurile tale în curs: acela e „meciul tău” cât stai pe pagina lui */
    if(/match\.html$/.test(location.pathname)){var hid=new URLSearchParams(location.search).get("id"),hm=L.filter(function(x){return x.id===hid})[0];if(hm)m=hm}
    if(m)href="match.html?id="+m.id;
    else if(App._liveX===undefined){if(cached&&cached.indexOf("multi.html")===0)href=cached}
    else{var x=App._liveX[0];if(x)href="multi.html?id="+encodeURIComponent(x.id)}
    try{if(href)sessionStorage.setItem(CK,href);else sessionStorage.removeItem(CK)}catch(e){}
  }
  App._live=href;App._liveHere=!!href&&location.pathname.split("/").pop()===href.split("?")[0]&&new URLSearchParams(location.search).get("id")===new URLSearchParams(href.split("?")[1]).get("id");
  var nav=document.getElementById("nav");if(!nav)return;
  var d=document.getElementById("navLiveD");if(d){d.hidden=!href;if(href)d.href=href;d.classList.toggle("on",App._liveHere)}
  var b=nav.querySelector('.nav-g[data-g="play"]');if(!b)return;
  var live=!!href&&!App._liveHere,lab=b.querySelector(".nav-label"),gl=b.querySelector(".nav-glyph"),t=live?"Meciul meu":"Joacă";
  b.classList.toggle("live",live);
  if(lab&&lab.getAttribute("data-t")!==t){lab.setAttribute("data-t",t);lab.textContent=t;gl.textContent=live?"▶":"⚔"}
};
/* Nume afișat: username-ul rămâne identitatea jucătorului (login, meciuri, turnee, voturi); oriunde apare un jucător
   pe ecran se afișează dn(username). Numele vin din players/{username}.displayName, cache în localStorage („jh-dn”)
   ca prima randare să le aibă deja; la orice schimbare se emite evenimentul „jh-names” pe document, iar paginile se redesenează. */
App.DN=(function(){try{return JSON.parse(localStorage.getItem("jh-dn")||"{}")||{}}catch(e){return {}}})();
function dn(u){if(u==null)return "";u=String(u);return (App.DN&&App.DN[u])||u}
function dnList(a){return (a||[]).map(dn).join(", ")}
App.dn=dn;
App.snap=function(n){
  var p=App.players.filter(function(x){return x.name===n})[0]||{name:n,army:"",det:"",dets:[],fd:FDS[0],warlordName:"",warlordExtraCP:false};
  return {name:p.name,army:p.army,det:p.det,dets:p.dets||[],fd:p.fd,warlordName:p.warlordName||"",warlordExtraCP:!!p.warlordExtraCP};
};
App.snapOr=function(n,old){
  var p=App.players.filter(function(x){return x.name===n})[0];
  return p?Object.assign({},old||{},{name:p.name,army:p.army,det:p.det,dets:p.dets||[],fd:p.fd,warlordName:p.warlordName||"",warlordExtraCP:!!p.warlordExtraCP}):old;
};
App.newMatch=function(o){
  return Object.assign({n:Date.now(),atk:null,first:null,turn:0,sa:newPS(),sb:newPS(),cpAuto:[],turnUndo:null,deploy:pick(DEPLOYS)},o);
};
App.watchMatches=function(cb){
  var A=[],B=[],q=App.db.collection("matches");
  function out(){var m={};A.concat(B).forEach(function(x){m[x.id]=x});cb(Object.keys(m).map(function(k){return m[k]}).sort(function(x,y){return y.n-x.n}))}
  function map(s){return s.docs.map(function(d){return Object.assign({id:d.id},d.data())})}
  q.where("a","==",App.me).onSnapshot(function(s){A=map(s);out()},function(e){failAt("matches — interogare a = utilizator",e)});
  q.where("b","==",App.me).onSnapshot(function(s){B=map(s);out()},function(e){failAt("matches — interogare b = utilizator",e)});
};
/* scorul „12 – 8” nu se rupe niciodată pe două rânduri (spații care nu se rup) */
App.score=function(m){return matchVP(m,"a")+"\u00a0\u2013\u00a0"+matchVP(m,"b")};
App.matchRow=function(m){
  var st={invited:"Invitație",declined:"Refuzat",cancelled:"Anulat",active:"În desfășurare",confirm:"Așteaptă confirmarea scorului",done:"Încheiat"}[m.status]||m.status;
  var res=m.status==="done"&&m.winner?" · "+(m.winner==="draw"?"remiză":"câștigă "+esc(dn(m.winner==="a"?m.a:m.b))+(m.wo?(m.retired?" (retragere)":" (neprezentare)"):"")):"";
  var tb=tableOf(m);
  return '<a class="card rowlink" href="match.html?id='+m.id+'"><b>'+(tb&&m.status!=="done"?'<span class="tbl-no">Masa '+tb+'</span> ':'')+(m.type==="tournament"?(isCPMatch(m)?"Turneu Combat Patrol":"Turneu"):m.type==="combat-patrol"?"Combat Patrol":m.type==="campaign"?"Dominatus · <span>Faza "+Number(m.campaignPhase||1)+"</span> · <span>Runda "+Number(m.campaignRound||1)+"</span>":"Amical")+' · '+esc(dn(m.a))+' vs '+esc(dn(m.b))+'</b><span>'+st+(m.status==="invited"||m.status==="declined"||m.status==="cancelled"?"":" · "+App.score(m))+res+'</span></a>';
};

/* notificare: număr de invitații pe meniu + notificare de browser (cât timp aplicația e deschisă) */
App.badge=function(n){
  App._inv=n||0;
  document.querySelectorAll("#nav .nav-n").forEach(function(e){e.hidden=!App._inv;e.textContent=App._inv?String(App._inv):"";if(App._inv)e.setAttribute("aria-label",App._inv+" invitații");else e.removeAttribute("aria-label")});
};
App.notify=function(t,b,url){
  var o={body:b,icon:"icons/icon-192.png",badge:"icons/icon-192.png",tag:url||t,data:{url:url||"index.html"}};
  function plain(){try{var n=new Notification(t,o);n.onclick=function(){window.focus();if(url)location.href=url;n.close()}}catch(e){}}
  if(navigator.serviceWorker&&navigator.serviceWorker.controller)navigator.serviceWorker.ready.then(function(r){return r.showNotification(t,o)}).catch(plain);else plain();
};

/* ===== Centru de notificări (fără server): urmărește meciurile și turneele mele cât timp aplicația e deschisă.
   Starea văzută ultima dată se ține în localStorage, deci ce s-a întâmplat cât timp aplicația a fost închisă apare la următoarea deschidere. ===== */
App.NK=function(k){return "jh-"+k+"-"+App.me};
App.nLoad=function(k,d){try{return JSON.parse(localStorage.getItem(App.NK(k)))||d}catch(e){return d}};
App.nSave=function(k,v){try{localStorage.setItem(App.NK(k),JSON.stringify(v))}catch(e){}};
App.notifs=function(){return App.nLoad("notifs",[])};
App.nAgo=function(t){var m=Math.floor((Date.now()-t)/60000);if(m<1)return "acum";if(m<60)return "acum "+m+" min";var h=Math.floor(m/60);if(h<24)return "acum "+h+" h";if(h<48)return "ieri";var d=new Date(t);return d.getDate()+"."+(d.getMonth()+1)};
App.nTr=function(x){return window.JH_t?JH_t(x):x};
App.pushNotif=function(n,quiet){
  var L=App.notifs();if(L.some(function(x){return x.id===n.id}))return;
  n.at=Date.now();n.read=!!quiet;L.unshift(n);App.nSave("notifs",L.slice(0,40));App.bellPaint();
  if(quiet)return;
  /* clopoțelul se clatină la o notificare nouă */
  var bl=$("jhBell");if(bl){bl.classList.remove("ring");void bl.offsetWidth;bl.classList.add("ring");setTimeout(function(){bl.classList.remove("ring")},1300)}
  try{if(navigator.vibrate)navigator.vibrate([120,60,120])}catch(e){}
  if(document.hidden&&"Notification" in window&&Notification.permission==="granted")App.notify(App.nTr(n.t),App.nTr(n.b),n.u);
  else App.nToast(n);
};
App.nToast=function(n){
  var t=$("jhNToast");if(!t){t=document.createElement("a");t.id="jhNToast";t.className="jh-ntoast";t.setAttribute("role","status");document.body.appendChild(t)}
  t.href=n.u||"#";t.innerHTML='<i aria-hidden="true">'+esc(n.ic||"✠")+'</i><span><b>'+esc(App.nTr(n.t))+'</b><small>'+esc(App.nTr(n.b))+'</small></span>';
  t.classList.add("on");clearTimeout(App.nToast.tm);App.nToast.tm=setTimeout(function(){t.classList.remove("on")},5000);
};
App.bellPaint=function(){
  var L=App.notifs(),u=L.filter(function(x){return !x.read}).length,b=$("jhBellN"),bell=$("jhBell");if(!b)return;
  b.hidden=!u;b.textContent=u>9?"9+":String(u);bell.classList.toggle("has",!!u);
  var pn=$("jhNPanel");if(pn&&!pn.hidden)App.nPanelPaint();
};
App.nPanelPaint=function(){
  var pn=$("jhNPanel"),L=App.notifs(),perm="Notification" in window?Notification.permission:"none";
  pn.innerHTML='<div class="jh-np-h"><b>Notificări</b>'+(L.some(function(x){return !x.read})?'<button type="button" data-n="read">Marchează citite</button>':'')+'</div>'+
    (L.length?L.map(function(x){return '<a class="jh-np-i'+(x.read?'':' new')+'" href="'+esc(x.u||"#")+'" data-nid="'+esc(x.id)+'"><i aria-hidden="true">'+esc(x.ic||"✠")+'</i><span><b>'+esc(x.t)+'</b><small>'+esc(x.b)+'</small><em>'+App.nAgo(x.at)+'</em></span></a>'}).join(''):'<p class="jh-np-empty">Aici apar invitațiile, rundele noi, scorurile propuse și rezultatele.</p>')+
    (perm==="default"?'<button type="button" class="jh-np-f" data-n="perm">Activează notificările pe telefon</button>':perm==="denied"?'<p class="jh-np-f">Notificările de telefon sunt blocate din setările browserului.</p>':'');
  if(window.JH_translate)try{JH_translate(pn)}catch(e){}
};
App.watchNotifs=function(){
  var bell=$("jhBell");if(!bell)return;
  var pn=document.createElement("div");pn.id="jhNPanel";pn.className="jh-npanel";pn.hidden=true;document.body.appendChild(pn);
  function close(){pn.hidden=true;bell.setAttribute("aria-expanded","false")}
  bell.onclick=function(e){e.preventDefault();e.stopPropagation();if(pn.hidden){var nt=$("jhNToast");if(nt)nt.classList.remove("on");App.nPanelPaint();pn.hidden=false;bell.setAttribute("aria-expanded","true")}else close()};
  pn.addEventListener("click",function(e){
    e.stopPropagation();var a=e.target.closest("[data-n],[data-nid]");if(!a)return;
    var L=App.notifs();
    if(a.getAttribute("data-n")==="read"){L.forEach(function(x){x.read=true});App.nSave("notifs",L);App.bellPaint();return}
    if(a.getAttribute("data-n")==="perm"){Notification.requestPermission().then(function(){App.nPanelPaint()});return}
    var id=a.getAttribute("data-nid");L.forEach(function(x){if(x.id===id)x.read=true});App.nSave("notifs",L);
  });
  document.addEventListener("click",function(e){if(!pn.hidden&&!pn.contains(e.target))close()});
  document.addEventListener("keydown",function(e){if(e.key==="Escape")close()});
  App.bellPaint();

  var ST=App.nLoad("nstate",null),fresh=!ST;ST=ST||{m:{},t:{}};
  var here=new URLSearchParams(location.search).get("id"),onMatch=/match\.html$/.test(location.pathname);
  function act(x){if(x.status!=="active"||x.first==null||(x.turn||0)>=10)return null;return (x.turn||0)%2===0?x.first:(x.first==="a"?"b":"a")}
  function seen(m){
    var me=m.a===App.me?"a":m.b===App.me?"b":null;if(!me)return;
    var op=dn(me==="a"?m.b:m.a),vs=dn(m.a)+" vs "+dn(m.b),p=ST.m[m.id],u="match.html?id="+m.id,cur={st:m.status,act:act(m),pBy:m.pBy||null,turn:m.turn||0};
    var kind=m.type==="tournament"?"Turneu":m.type==="combat-patrol"?"Combat Patrol":m.type==="campaign"?"Dominatus":"Amical";
    var quiet=onMatch&&here===m.id; // pe pagina meciului alertele le face deja meciul
    if(!fresh){
      if(!p){if(m.status==="invited"&&me==="b")App.pushNotif({id:m.id+":inv",ic:"✉",t:"Invitație de la "+op,b:kind+" · deschide ca să accepți",u:u});}
      else{
        if(p.st==="invited"&&m.status==="active"&&me==="a")App.pushNotif({id:m.id+":acc",ic:"⚔",t:op+" a acceptat invitația",b:kind+" · "+vs,u:u},quiet);
        if(p.st==="invited"&&m.status==="declined"&&me==="a")App.pushNotif({id:m.id+":dec",ic:"✕",t:op+" a refuzat invitația",b:kind,u:u},quiet);
        if(cur.act===me&&p.act!==me&&cur.turn!==p.turn)App.pushNotif({id:m.id+":t"+cur.turn,ic:"▶",t:"E rândul tău",b:vs+" · Runda "+(Math.floor(cur.turn/2)+1),u:u},quiet);
        if(m.status==="confirm"&&p.st!=="confirm"&&m.pBy&&m.pBy!==me)App.pushNotif({id:m.id+":c"+Date.now(),ic:"✓",t:op+" a propus scorul final",b:"Confirmă sau contestă",u:u},quiet);
        if(m.status==="done"&&p.st!=="done"){var va=matchVP(m,me),vo=matchVP(m,me==="a"?"b":"a");
          App.pushNotif({id:m.id+":done",ic:m.winner===me?"♛":"✠",t:m.winner==="draw"?"Remiză cu "+op:m.winner===me?"Ai câștigat vs "+op:"Ai pierdut vs "+op,b:va+"–"+vo+" · "+kind,u:u},quiet)}
      }
    }
    ST.m[m.id]=cur;
  }
  var A=[],B=[],q=App.db.collection("matches");
  function flush(){A.concat(B).forEach(seen);fresh=false;App.nSave("nstate",ST);App.navLiveSet("M",A.concat(B))}
  if(!App.isAdmin)App.db.collection("multi").where("players","array-contains",App.me).onSnapshot(function(s){App.navLiveSet("X",s.docs.map(function(d){return Object.assign({id:d.id},d.data())}).filter(function(m){return m.status==="active"}).sort(function(x,y){return (y.n||0)-(x.n||0)}))},function(){});
  var got=0;
  function map(s){return s.docs.map(function(d){return Object.assign({id:d.id},d.data())})}
  q.where("a","==",App.me).onSnapshot(function(s){A=map(s);if(++got>=2||!fresh)flush()},function(){});
  q.where("b","==",App.me).onSnapshot(function(s){B=map(s);if(++got>=2||!fresh)flush()},function(){});
  App.db.collection("tournaments").where("players","array-contains",App.me).onSnapshot(function(s){
    var first=!ST.t||!Object.keys(ST.t).length&&fresh;ST.t=ST.t||{};
    s.docs.forEach(function(d){var t=d.data(),id=d.id,p=ST.t[id],r=(t.rounds||[]).length,u="tournaments.html";
      if(p&&!first){
        if(r>p.r&&r>0)App.pushNotif({id:id+":r"+r,ic:"♜",t:"Runda "+r+" a început",b:t.name||"Turneu",u:u});
        if(t.winner&&!p.w)App.pushNotif({id:id+":w",ic:"♛",t:"Turneul "+(t.name||"")+" s-a încheiat",b:t.winner===App.me?"Ai câștigat turneul!":"Câștigă "+dn(t.winner),u:u});
      }
      ST.t[id]={r:r,w:t.winner||null};
    });
    App.nSave("nstate",ST);
  },function(){});
  setInterval(function(){var pn=$("jhNPanel");if(pn&&!pn.hidden)App.nPanelPaint()},60000);
};
App.watchInvites=function(){
  var first=true;
  App.db.collection("matches").where("b","==",App.me).where("status","==","invited").onSnapshot(function(s){
    App.badge(s.size);
    first=false;
  },function(e){failAt("matches — invitații primite (b + status)",e)});
};

/* Dominatus Warmaster Orders: campaign-only battle effects, selected per player and round. */
window.JH_ORDERS = [
 {id:"rapid-deployment",name:"Rapid Deployment",type:"buff",effect:"One Infantry unit may make a Normal Move of up to 3\" after both armies finish deployment and before the first turn. It cannot end this move within Engagement Range."},
 {id:"enhanced-supplies",name:"Enhanced Supplies",type:"buff",effect:"At the start of the selected Battle Round, gain 1 CP. The normal CP cap still applies."},
 {id:"tactical-superiority",name:"Tactical Superiority",type:"buff",effect:"Once during this Battle Round, reroll one Hit roll for one of your units."},
 {id:"fire-support",name:"Fire Support",type:"buff",effect:"One selected unit gets +1 to Hit for its ranged attacks during this Battle Round, subject to the normal modifier cap."},
 {id:"scrambled-communications",name:"Scrambled Communications",type:"debuff",effect:"You cannot use Stratagems during this Battle Round."},
 {id:"supply-shortage",name:"Supply Shortage",type:"debuff",effect:"At the start of this Battle Round, lose 1 CP if you have any CP."},
 {id:"orbital-interference",name:"Orbital Interference",type:"debuff",effect:"Warmaster marks one objective. The first enemy unit that ends a move within 3\" of it this round suffers D3 mortal wounds."},
 {id:"disrupted-deployment",name:"Disrupted Deployment",type:"debuff",effect:"One selected unit cannot be set up in Reserves this battle. Select it before deployment."},
 {id:"desperate-assault",name:"Desperate Assault",type:"mixed",effect:"One selected unit gets +1 Attack for its melee weapons, but suffers -1 to its Save characteristic during this Battle Round."},
 {id:"last-stand",name:"Last Stand",type:"mixed",effect:"One selected unit gains Feel No Pain 6+, but cannot Advance or Fall Back during this Battle Round."},
 {id:"overextended-forces",name:"Overextended Forces",type:"mixed",effect:"One selected unit gains +2\" Move, but suffers -1 Leadership during this Battle Round."},
 {id:"all-or-nothing",name:"All or Nothing",type:"mixed",effect:"One selected unit gets +1 to Hit. If it destroys no enemy unit this Battle Round, it suffers -1 OC until the end of the next Battle Round."}
];
window.jhOrderById = function(id){return (window.JH_ORDERS||[]).filter(function(x){return x.id===id})[0]||null};

if("serviceWorker" in navigator)window.addEventListener("load",function(){navigator.serviceWorker.register("sw.js").catch(function(){})});


/* ===== Elemente „vii” pe pagini (servo-skull mic, lumânări, tech-priest, heruvim…): se încarcă pe toate paginile ===== */
(function(){
  var css=document.createElement("link");css.rel="stylesheet";css.href="css/ambient.css";document.head.appendChild(css);
  /* după ce s-a citit toată pagina: Home are deja servo.js în HTML, nu-l încărcăm de două ori */
  function load(){["js/servo.js","js/ambient.js"].forEach(function(src){
    if(document.querySelector('script[src="'+src+'"]'))return;
    var s=document.createElement("script");s.src=src;s.async=false;document.body.appendChild(s);
  })}
  /* scripturile pornesc abia după ce s-au încărcat ȘI pagina, ȘI stilurile lor; altfel servo-skull-ul apare o clipă nestilizat (mare, pe fundal galben) */
  var cssOk=false,domOk=document.readyState!=="loading",done=false;
  function go(){if(done||!cssOk||!domOk)return;done=true;load()}
  css.onload=css.onerror=function(){cssOk=true;go()};
  setTimeout(function(){cssOk=true;go()},4000); /* plasă de siguranță dacă evenimentul de încărcare nu vine */
  if(!domOk)document.addEventListener("DOMContentLoaded",function(){domOk=true;go()});else go();
})();

/* ===== JH_SAVEFX: confirmarea vizuală a unei salvări reușite (App.saved) =====
   Trei variante 40k, pe rând la fiecare salvare: servo-skull cu pecete „SFINȚIT”,
   terminal cogitator „ÎNREGISTRAT ÎN ARHIVE”, aquila „AVE IMPERATOR”.
   Se ancorează pe ultimul buton apăsat (poziția e reținută la click, pentru că butonul
   poate dispărea la redesenare); fără buton recent, apare sus pe centrul ecranului. */
(function(){
  var last=null;
  document.addEventListener("click",function(e){var b=e.target&&e.target.closest&&e.target.closest("button,[role=button],input[type=submit]");if(b){var r=b.getBoundingClientRect();last={el:b,x:r.left+r.width/2,y:r.top,t:Date.now()}}},true);
  function T(s){return window.JH_t?JH_t(s):s}
  function reduced(){return !!window.JH_ANIM_REDUCED||(window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches)}
  var KINDS=["seal","cog","aquila"];
  function next(){var i=0;try{i=(+localStorage.getItem("jh-svfx")||0)%3;localStorage.setItem("jh-svfx",String(i+1))}catch(e){}return KINDS[i]}
  function anchor(){
    var a=last&&Date.now()-last.t<15000?last:null,x,y,el=a&&a.el&&a.el.isConnected?a.el:null;
    if(el){var r=el.getBoundingClientRect();if(r.width){x=r.left+r.width/2;y=r.top}}
    if(x==null&&a){x=a.x;y=a.y}
    if(x==null){x=innerWidth/2;y=Math.min(innerHeight*.35,260)}
    return {x:x,y:y,el:el};
  }
  function glow(el,cls){if(!el)return;el.classList.remove("jh-sv-ok","jh-sv-bad");void el.offsetWidth;el.classList.add(cls);setTimeout(function(){el.classList.remove(cls)},1400)}
  function saved(){
    var p=anchor(),k=reduced()?"plain":next(),w=document.createElement("div");
    w.className="jh-svfx jh-svfx-"+k;w.setAttribute("aria-hidden","true");
    var half=k==="cog"?150:120;w.style.left=Math.max(half+6,Math.min(innerWidth-half-6,p.x))+"px";w.style.top=Math.max(k==="seal"?124:100,p.y)+"px";
    if(k==="seal")w.innerHTML='<i class="sk"><b></b></i><i class="beam"></i><span class="wax">✠</span><span class="rib">+ '+T("SFINȚIT")+' +</span>';
    else if(k==="cog")w.innerHTML='<div class="scr"><div class="l1">&gt; +++ '+T("TRANSMISIE CONFIRMATĂ")+' +++</div><div class="l2">&gt; <span></span><em>_</em></div></div>';
    else if(k==="aquila")w.innerHTML='<svg viewBox="0 0 120 60" class="aq"><path class="wl" d="M58 30 C44 14 22 10 2 14 C14 18 20 22 24 26 C14 26 8 30 4 34 C16 33 26 34 34 38 C26 40 22 44 20 48 C34 44 46 40 56 36Z"/><path class="wr" d="M62 30 C76 14 98 10 118 14 C106 18 100 22 96 26 C106 26 112 30 116 34 C104 33 94 34 86 38 C94 40 98 44 100 48 C86 44 74 40 64 36Z"/><circle class="bd" cx="52" cy="17" r="5"/><circle class="bd" cx="68" cy="17" r="5"/><path class="bd" d="M48 15l-8 3 8 3z M72 15l8 3-8 3z"/><path class="bd" d="M53 22h14l-2 16h-10z"/><path class="bd" d="M55 38h10l4 12-9-4-9 4z"/><circle class="bd ey" cx="50" cy="16" r="1.2"/><circle class="bd ey" cx="70" cy="16" r="1.2"/></svg><span class="flash"></span><span class="txt">'+T("AVE IMPERATOR")+'</span>';
    else w.innerHTML='<span class="txt">✓ '+T("Salvat")+'</span>';
    document.body.appendChild(w);
    if(k==="cog"){var s=T("ÎNREGISTRAT ÎN ARHIVE"),sp=w.querySelector(".l2 span"),i=0;setTimeout(function tick(){if(!w.isConnected)return;sp.textContent=s.slice(0,++i);if(i<s.length)setTimeout(tick,38)},380)}
    glow(p.el,"jh-sv-ok");
    setTimeout(function(){w.remove()},k==="plain"?1400:2300);
  }
  function failed(){glow(anchor().el,"jh-sv-bad")}
  window.App=window.App||{};App.saved=saved;App.saveFailed=failed;
})();


/* Profilul unui jucător: orice element cu data-prof="<username>" îl deschide (foaie peste pagină unde e încărcat players.js, altfel pagina players.html) */
App.profOpen=function(u){if(!u)return;if(window.JHP&&window.JHE)JHP.open(u);else location.href="players.html?u="+encodeURIComponent(u)};
document.addEventListener("click",function(e){var el=e.target.closest&&e.target.closest("[data-prof]");if(!el)return;e.preventDefault();App.profOpen(el.getAttribute("data-prof"))});
document.addEventListener("keydown",function(e){if(e.key!=="Enter"&&e.key!==" ")return;var el=e.target&&e.target.matches&&e.target.matches("[data-prof]")?e.target:null;if(!el)return;e.preventDefault();App.profOpen(el.getAttribute("data-prof"))});
