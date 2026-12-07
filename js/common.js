var ADMIN_EMAIL="admin@warhammer.example",DOM="@warhammer.example";
function $(i){return document.getElementById(i)}
function esc(s){return String(s==null?"":s).replace(/[&<>"]/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}
function shuffle(a){a=a.slice();for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1)),t=a[i];a[i]=a[j];a[j]=t}return a}
function pick(a){return a[Math.floor(Math.random()*a.length)]}
function fail(e){var s=$("st");if(s)s.textContent="Eroare: "+((e&&(e.code||e.message))||e)}
function failAt(source,e){var code=(e&&(e.code||e.message))||String(e);var msg="Eroare Firestore ["+source+"]: "+code;console.error("JoiHammer Firestore diagnostic:",source,e);var s=$("st");if(s){var prev=s.dataset.firestoreErrors||"";var entry="• "+msg;s.dataset.firestoreErrors=prev?prev+"\n"+entry:entry;s.textContent=s.dataset.firestoreErrors}}
function nice(e){var c=(e&&e.code)||"";if(c==="auth/weak-password")return "Parola trebuie să aibă minim 6 caractere.";if(c==="auth/email-already-in-use")return "Contul există deja în Firebase. Alege alt username.";if(c.indexOf("auth/")===0)return "Username sau parolă greșită. ("+c+")";if(c==="permission-denied")return "Nu ai voie să faci asta.";return (e&&e.message)||String(e)}

var App={me:"",isAdmin:false,players:[],auth:null,db:null,onPlayers:function(){}};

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
      } catch(e) { fail(e); if(onOut){onOut();hideLoading()}else{hideLoading();location.replace("index.html")} return; }
    }
    if($("nav")){App.nav();App.watchInvites()}
    App.db.collection("players").onSnapshot(function(s){
      App.players=s.docs.map(function(d){var x=d.data();return {name:d.id,army:x.army||"",det:x.det||"",dets:x.dets||[],fd:x.fd||FDS[0],warlordName:x.warlordName||"",warlordExtraCP:!!x.warlordExtraCP}}).sort(function(a,b){return a.name<b.name?-1:1});
      App.onPlayers();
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
App.nav=function(){
  var cur=location.pathname.split("/").pop()||"index.html";
  var items=[
    ["index.html","Home","⌂","primary"],
    ["rules.html","Rules","▤","primary"],
    ["stratagems.html","Strats","✦","primary"],
    ["friendly.html","Friendly","⚔","more"],
    ["tournaments.html","Tournaments","♜","more"],
    ["watch.html","Live","◉","more"],
    ["missions.html","Missions","◇","more"],
    ["combat-patrol.html","Combat Patrol","⬡","more"],
    ["stats.html","Leaderboard","▥","more"],
    ["army-stats.html","Army Stats","♙","more"],
    ["dominatus.html","Dominatus","✠","more"],
    ["profile.html","Profile","◉","more"]
  ];
  if(App.isAdmin)items.push(["admin.html","Admin","⚙","more"]);
  var primary=items.filter(function(x){return x[3]==="primary"});
  var secondary=items.filter(function(x){return x[3]==="more"});
  function isActive(x){
    if(x[0].indexOf("#")>=0)return cur===x[0].split("#")[0]&&location.hash===x[0].substring(x[0].indexOf("#"));
    return cur===x[0];
  }
  function link(x,cls){return '<a class="'+(isActive(x)?'on ':'')+(cls||'')+'" href="'+x[0]+'"><span class="nav-glyph" aria-hidden="true">'+x[2]+'</span><span class="nav-label">'+x[1]+'</span></a>'}
  var nav=$("nav");
  nav.innerHTML=
    '<div class="nav-brand"><span class="brand-seal">✠</span><span class="brand-copy"><b>JOIHAMMER</b><small>IMPERIAL COMMAND SYSTEM</small></span></div>'+
    '<div class="nav-desktop-links">'+primary.map(function(x){return link(x,'nav-primary')}).join('')+
      '<div class="nav-group-label">COMMAND ARCHIVE</div>'+secondary.map(function(x){return link(x,'nav-secondary')}).join('')+
      (window.JH_langToggleHtml?JH_langToggleHtml('nav-lang'):'')+
      '<button class="nav-logout" id="out" type="button"><span class="nav-glyph">⇥</span><span>Sign out · '+esc(App.me)+'</span></button></div>'+
    '<div class="nav-mobile-links">'+primary.map(function(x){return link(x,'nav-mobile-primary')}).join('')+
      '<button type="button" id="moreNav" class="nav-more" aria-expanded="false" aria-controls="moreNavPanel"><span class="nav-glyph">☷</span><span class="nav-label">More</span></button></div>'+
    '<div class="nav-more-panel" id="moreNavPanel" hidden>'+secondary.map(function(x){return link(x,'nav-more-link')}).join('')+
      (window.JH_langToggleHtml?JH_langToggleHtml('nav-lang'):'')+
      '<button class="nav-logout" id="outMobile" type="button">⇥ Sign out · '+esc(App.me)+'</button></div>';
  function signOut(e){if(e)e.preventDefault();App.auth.signOut().then(function(){location.href="index.html"})}
  $("out").onclick=signOut;
  $("outMobile").onclick=signOut;
  var more=$("moreNav"),panel=$("moreNavPanel");
  if(secondary.some(isActive))more.classList.add("on");
  function closeMore(){panel.hidden=true;more.setAttribute("aria-expanded","false");more.classList.remove("on")}
  more.onclick=function(e){e.preventDefault();e.stopPropagation();var opening=panel.hidden;panel.hidden=!opening;more.setAttribute("aria-expanded",String(opening));more.classList.toggle("on",opening)};
  panel.addEventListener("click",function(e){e.stopPropagation()});
  if(!App._navEventsBound){
    document.addEventListener("click",function(e){var p=$("moreNavPanel"),m=$("moreNav");if(p&&!p.hidden&&!p.contains(e.target)&&e.target!==m&&!m.contains(e.target)){p.hidden=true;m.setAttribute("aria-expanded","false");m.classList.remove("on")}});
    document.addEventListener("keydown",function(e){if(e.key==="Escape"){var p=$("moreNavPanel"),m=$("moreNav");if(p&&m){p.hidden=true;m.setAttribute("aria-expanded","false");m.classList.remove("on")}}});
    App._navEventsBound=true;
  }
};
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
App.score=function(m){return matchVP(m,"a")+" – "+matchVP(m,"b")};
App.matchRow=function(m){
  var st={invited:"Invitație",declined:"Refuzat",cancelled:"Anulat",active:"În desfășurare",confirm:"Așteaptă confirmarea scorului",done:"Încheiat"}[m.status]||m.status;
  var res=m.status==="done"&&m.winner?" · "+(m.winner==="draw"?"remiză":"câștigă "+esc(m.winner==="a"?m.a:m.b)+(m.wo?(m.retired?" (retragere)":" (neprezentare)"):"")):"";
  var tb=tableOf(m);
  return '<a class="card rowlink" href="match.html?id='+m.id+'"><b>'+(tb&&m.status!=="done"?'<span class="tbl-no">Masa '+tb+'</span> ':'')+(m.type==="tournament"?(isCPMatch(m)?"Turneu Combat Patrol":"Turneu"):m.type==="combat-patrol"?"Combat Patrol":m.type==="campaign"?"Dominatus":"Amical")+' · '+esc(m.a)+' vs '+esc(m.b)+'</b><span>'+st+(m.status==="invited"||m.status==="declined"||m.status==="cancelled"?"":" · "+App.score(m))+res+'</span></a>';
};

/* notificare: număr de invitații pe meniu + notificare de browser (cât timp aplicația e deschisă) */
App.badge=function(n){
  var links=document.querySelectorAll('#nav a[href="friendly.html"]');
  links.forEach(function(a){
    var label=a.querySelector('.nav-label');
    if(label)label.textContent="Friendly"+(n?" ("+n+")":"");
    a.setAttribute('aria-label',"Friendly"+(n?", "+n+" invitații":""));
    a.dataset.invites=String(n||0);
  });
};
App.notify=function(t,b){
  try{new Notification(t,{body:b})}catch(e){
    if(navigator.serviceWorker)navigator.serviceWorker.ready.then(function(r){r.showNotification(t,{body:b})}).catch(function(){});
  }
};
App.watchInvites=function(){
  var first=true;
  App.db.collection("matches").where("b","==",App.me).where("status","==","invited").onSnapshot(function(s){
    App.badge(s.size);
    if(!first&&"Notification" in window&&Notification.permission==="granted")s.docChanges().forEach(function(c){if(c.type==="added")App.notify("Invitație la meci",c.doc.data().a+" te invită la un meci "+(c.doc.data().type==="combat-patrol"?"Combat Patrol":"amical")+".")});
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
