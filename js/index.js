function showLogin(){$("login").classList.remove("hidden");$("dash").classList.add("hidden")}
var MS=[],CPT_MS=[],CPT_TOURS=[];
/* „Continuă meciul”: meciul tău în desfășurare, sus pe Home, cu ce ai de făcut acum */
/* meci de campanie raportat din pagina campaniei și validat de Warmaster: rezultatul e deja în campanie, nu mai e „în desfășurare” */
function campaignSettled(m){return (m.type==="campaign"||!!m.campaignId)&&m.campaignWarmasterConfirmed===true&&m.status!=="done"}
var TODO_READY=false;
function todoPaint(){
  if(!TODO_READY)return;
  var any=!!($("resume").innerHTML||$("todoMore").innerHTML||$("inv").innerHTML||$("todoMx").innerHTML);
  $("todoNone").hidden=any||App.isAdmin;$("todoAdmin").hidden=!App.isAdmin;
}
function drawResume(ms){
  var live=ms.filter(function(m){return (m.status==="active"||m.status==="confirm")&&(m.a===App.me||m.b===App.me)&&!campaignSettled(m)});
  if(!live.length){$("resume").innerHTML="";$("todoMore").innerHTML="";return}
  function todo(m){
    var me=m.a===App.me?"a":"b";
    if(m.status==="confirm")return m.pBy===me?"Aștepți confirmarea scorului":"Ai un scor de confirmat";
    if(m.first==null)return "Pregătire: armata, misiunile, cine începe";
    if(m.turn>=10)return "Bătălia s-a încheiat · propune scorul final";
    var act=m.turn%2===0?m.first:(m.first==="a"?"b":"a");
    return "Runda "+(Math.floor(m.turn/2)+1)+"/5 · "+(act===me?"<b>e tura ta</b>":"tura adversarului");
  }
  var urgent=live.filter(function(m){var me=m.a===App.me?"a":"b";if(m.status==="confirm")return m.pBy!==me;if(m.first==null||m.turn>=10)return true;return (m.turn%2===0?m.first:(m.first==="a"?"b":"a"))===me});
  /* meciul de turneu are prioritate: rundele se joacă pe mai multe zile, deci jucătorul trebuie să-l vadă imediat */
  var tour=function(x){return x.type==="tournament"};
  var m=(urgent.filter(tour)[0]||live.filter(tour)[0]||urgent[0]||live[0]),tb=tableOf(m),opp=m.a===App.me?m.b:m.a;
  var head=tour(m)?'▶ Meciul tău de turneu'+(m.ri!=null?' · Runda '+(m.ri+1):'')+(tb?' · Masa '+tb:''):'▶ Continuă meciul'+(tb?' · Masa '+tb:'');
  $("resume").innerHTML='<a class="resume-card'+(tour(m)?' is-tour':'')+'" href="match.html?id='+m.id+'"><span class="resume-k">'+head+'</span><b>'+(tour(m)?'vs '+esc(dn(opp)):esc(dn(m.a))+' vs '+esc(dn(m.b)))+'</b><span>'+todo(m)+' · '+App.score(m)+'</span></a>';
  var more=urgent.filter(function(x){return x.id!==m.id}),rest=live.length-1-more.length;
  $("todoMore").innerHTML=more.map(function(x){var tx=tableOf(x),o=x.a===App.me?x.b:x.a;return '<a class="card rowlink todo-row" href="match.html?id='+x.id+'"><b>vs '+esc(dn(o))+(tx?' · Masa '+tx:'')+'</b><span>'+todo(x)+' · '+App.score(x)+'</span></a>'}).join("")+(rest>0?'<p class="legend">Mai ai '+rest+' meci'+(rest>1?'uri':'')+' în desfășurare, mai jos.</p>':'');
}
/* Secțiunea „Combat Patrol tournament”: înscrieri în care jucătorul trebuie să-și aleagă patrula + meciurile lui de turneu CP */
function drawCPT(){
  var reg=CPT_TOURS.filter(function(t){return t.status==="registration"}),h="";
  reg.forEach(function(t){
    var pk=(t.cpPicks||{})[App.me];
    h+='<a class="card rowlink" href="tournaments.html"><b>'+esc(t.name||"Turneu Combat Patrol")+' · înscriere</b><span>'+(pk?'Patrula ta: '+esc(pk.patrolName||"—")+' · așteaptă startul':'Alege-ți patrula înainte de start')+'</span></a>';
  });
  var live=CPT_MS.filter(function(m){return m.status==="active"||m.status==="confirm"});
  var done=CPT_MS.filter(function(m){return m.status==="done"}).slice(0,5);
  h+=live.map(App.matchRow).join("");
  if(done.length)h+='<p class="legend">Încheiate</p>'+done.map(App.matchRow).join("");
  $("cpt").innerHTML=h;
  $("cptSec").hidden=!h;
}
function draw(ms){
  MS=ms;
  var inv=ms.filter(function(m){return m.status==="invited"});
  var campaignMatches=ms.filter(function(m){
    return (m.type==="campaign"||!!m.campaignId)&&m.status!=="cancelled";
  });
  var campaigns=campaignMatches.filter(function(m){
    if(App.isAdmin)return m.status!=="campaign_locked";
    if(m.a!==App.me&&m.b!==App.me)return false;
    return m.status!=="done"&&m.status!=="campaign_locked"&&!campaignSettled(m);
  });
  /* în ordinea jocului: pe campanie, apoi faza, apoi runda (runda 1 înaintea rundei 2); meciurile încheiate (le vede doar adminul) la final */
  campaigns.sort(function(x,y){
    var dx=x.status==="done"?1:0,dy=y.status==="done"?1:0;if(dx!==dy)return dx-dy;
    var cx=String(x.campaignName||x.campaignId||""),cy=String(y.campaignName||y.campaignId||"");if(cx!==cy)return cx<cy?-1:1;
    var p=Number(x.campaignPhase||1)-Number(y.campaignPhase||1);if(p)return p;
    var r=Number(x.campaignRound||1)-Number(y.campaignRound||1);if(r)return r;
    return String(x.a||"")<String(y.a||"")?-1:1;
  });
  /* meciurile de turneu Combat Patrol au secțiunea lor; nu apar și în Active battles / Recent records */
  var cpt=ms.filter(function(m){return m.type==="tournament"&&isCPMatch(m)});
  var regular=ms.filter(function(m){return m.type!=="campaign"&&!m.campaignId&&!(m.type==="tournament"&&isCPMatch(m))});
  CPT_MS=cpt;drawCPT();
  drawResume(ms);
  var act=regular.filter(function(m){return m.status==="active"||m.status==="confirm"});
  var done=regular.filter(function(m){return m.status==="done"}).slice(0,8);
  $("inv").innerHTML=inv.length?inv.map(function(m){
    if(m.b===App.me)return '<div class="card"><b>'+esc(dn(m.a))+'</b> te invită la un meci '+(m.type==='combat-patrol'?'Combat Patrol':'amical')+'.<div class="vpb"><button class="sm" data-act="acc" data-id="'+m.id+'">Acceptă</button><button class="sm ghost" data-act="dec" data-id="'+m.id+'">Refuză</button></div></div>';
    if(m.a===App.me)return '<div class="card">Invitație trimisă lui <b>'+esc(dn(m.b))+'</b> · în așteptare.<div class="vpb"><button class="sm ghost" data-act="cancel" data-id="'+m.id+'">Anulează invitația</button></div></div>';
    return '';
  }).join(""):'';
  /* invitațiile apar sus, sub „Continuă meciul”, doar când există */
  $("invSec").hidden=!$("inv").innerHTML;
  $("camp").innerHTML=campaigns.map(App.matchRow).join("");$("campSec").hidden=!campaigns.length;
  $("act").innerHTML=act.map(App.matchRow).join("");$("actSec").hidden=!act.length;
  TODO_READY=true;todoPaint();
  $("done").innerHTML=done.length?done.map(App.matchRow).join(""):'<p class="empty">Încă niciun meci încheiat.</p>';
}
async function login(){
  var u=$("lu").value.trim().toLowerCase(),p=$("lp").value;$("lerr").textContent="";
  try{
    var email;
    if(u==="admin")email=ADMIN_EMAIL;
    else{var d=await App.db.collection("logins").doc(u).get();if(!d.exists)throw {code:"auth/user-not-found"};email=d.data().email}
    App.sessSet(null);
    await App.auth.signInWithEmailAndPassword(email,p);
  }catch(e){$("lerr").textContent=nice(e)}
}
App.start(function(){
  if(window.JHFX&&!$("login").classList.contains("hidden"))JHFX.accessGranted(App.me);
  $("login").classList.add("hidden");$("dash").classList.remove("hidden");
  if(window.JHServo)JHServo.init();
  App.watchMatches(draw);
  if(window.JHL)JHL.motmMount($("motm"),$("motmSec"));
  /* bătăliile cu 3–4 jucători în care sunt invitat sau care sunt în desfășurare */
  if(!App.isAdmin)App.db.collection("multi").where("players","array-contains",App.me).onSnapshot(function(s){
    var L=s.docs.map(function(d){return Object.assign({id:d.id},d.data())}).filter(function(m){return m.status==="invited"||m.status==="active"}).sort(function(x,y){return y.n-x.n});
    var row=function(m){var need=m.status==="invited"&&(m.accepted||[]).indexOf(App.me)<0;return '<a class="card rowlink mx-row'+(need?' need':'')+'" href="multi.html?id='+encodeURIComponent(m.id)+'"><b>'+(m.mode==="teams"?"2 contra 2":"Free-for-all")+' · '+(m.game==="cp"?"Combat Patrol":"Warhammer 40K")+'</b><span class="mx-hs">'+m.players.map(function(u){return (window.JHH?JHH.of(u,20):"")+'<span>'+esc(dn(u))+'</span>'}).join('<i>·</i>')+'</span><span>'+(need?'<b class="mx-need">Invitație: te așteaptă răspunsul tău</b>':m.status==="invited"?"Se așteaptă ceilalți jucători":m.round>=1&&m.round<=5?"Runda "+m.round+"/5":m.round>5?"Se încheie":"Pregătire")+'</span></a>'};
    var isNeed=function(m){return m.status==="invited"&&(m.accepted||[]).indexOf(App.me)<0},N=L.filter(isNeed),O=L.filter(function(m){return !isNeed(m)});
    $("todoMx").innerHTML=N.map(row).join("");$("mxSec").hidden=!O.length;$("mxl").innerHTML=O.map(row).join("");todoPaint();
  },function(){});
  if(window.JHS)JHS.homeMount($("sect"),$("sectSec"));
  if(window.JHSB)JHSB.start();
  /* nume afișate schimbate: redesenează Home */
  document.addEventListener("jh-names",function(){if(MS.length)draw(MS)});
  App.db.collection("tournaments").where("players","array-contains",App.me).onSnapshot(function(s){
    CPT_TOURS=s.docs.map(function(d){return Object.assign({id:d.id},d.data())}).filter(function(t){return t.game==="cp"});drawCPT();
  },function(){CPT_TOURS=[];drawCPT()});
  document.addEventListener("click",function(e){
    var el=e.target.closest("button[data-act]");if(!el)return;
    var m=MS.filter(function(x){return x.id===el.getAttribute("data-id")})[0];if(!m)return;
    var ref=App.db.collection("matches").doc(m.id);
    var action=el.getAttribute("data-act");
    if(action==="acc")ref.update({status:"active",pa:App.snapOr(m.a,m.pa),pb:App.snapOr(m.b,m.pb)}).then(function(){location.href="match.html?id="+m.id}).catch(fail);
    else if(action==="cancel"&&m.a===App.me)ref.update({status:"cancelled"}).catch(fail);
    else if(action==="dec"&&m.b===App.me)ref.update({status:"declined"}).catch(fail);
  });
},showLogin);
if(App.auth){$("lb").onclick=login;$("lp").onkeydown=function(e){if(e.key==="Enter")login()}}

/* mesaj după delogarea automată (sesiune expirată) */
(function(){try{var w=sessionStorage.getItem("jh-sess-end");if(w){sessionStorage.removeItem("jh-sess-end");var e=document.getElementById("lerr");if(e)e.textContent="Sesiunea a expirat. Autentifică-te din nou."}}catch(x){}})();
