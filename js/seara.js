/* seara.html: ecranul de pus pe televizor într-o seară obișnuită de joc (nu de turneu; pentru turnee e tv.html).
   Rotește singur trei panouri: bătăliile în desfășurare, Sectorul (harta + evenimentele în curs) și clasamentul ELO.
   Doar citește: meciurile active (live), meciurile încheiate (reîncărcate la 3 minute) și sector/state.
   ?t=<secunde> schimbă cât stă un panou pe ecran (implicit 20). */
var SR={M:[],X:[],st:null,ok:false,i:0,t:null,sec:Math.max(8,Number(new URLSearchParams(location.search).get("t"))||20)};
function srR(){var s=JHE.state();return JHS.compute(s.matches,s.multi,SR.st||{})}
function srRound(m){return m.turn>=10?5:Math.floor((m.turn||0)/2)+1}
function srHer(u,sz){return window.JHH?JHH.of(u,sz):""}
function srLive(){
  var L=SR.M.map(function(m){
    var a=matchVP(m,"a"),b=matchVP(m,"b"),st=m.status==="confirm"?"Se confirmă scorul":m.first==null?"Pregătire":m.turn>=10?"Bătălie încheiată":"Runda "+srRound(m)+" / 5";
    var kind=m.type==="tournament"?"Turneu":isCPMatch(m)?"Combat Patrol":m.type==="campaign"||m.campaignId?"Campanie":"Amical";
    var side=function(s,v,lead){var p=m["p"+s]||{},u=m[s]||p.name;return '<div class="sr-sd'+(lead?" lead":"")+'">'+srHer(u,54)+'<b>'+esc(dn(u))+'</b><small>'+esc(p.army||"")+'</small><span class="sr-vp">'+v+'</span></div>'};
    return '<article class="sr-m"><header><span class="chip">'+kind+'</span><span>'+st+'</span></header><div class="sr-vs">'+side("a",a,a>b)+'<i>VS</i>'+side("b",b,b>a)+'</div></article>'});
  SR.X.forEach(function(m){
    var tot=function(u){return ((m.vp||{})[u]||[]).reduce(function(x,y){return x+(Number(y)||0)},0)},top=Math.max.apply(null,(m.players||[]).map(tot));
    L.push('<article class="sr-m multi"><header><span class="chip">'+(m.mode==="teams"?"2 contra 2":"Free-for-all")+'</span><span>Runda '+Math.min(5,m.round||1)+' / 5</span></header><div class="sr-ffa">'+(m.players||[]).map(function(u){var v=tot(u);return '<div class="sr-sd'+(v===top&&v>0?" lead":"")+'">'+srHer(u,40)+'<b>'+esc(dn(u))+'</b><span class="sr-vp">'+v+'</span></div>'}).join("")+'</div></article>')});
  return L;
}
function srPanels(){
  var P=[],L=srLive(),R=SR.ok&&SR.st?srR():null;
  if(L.length)P.push({k:"live",t:"Bătălii în desfășurare",h:'<div class="sr-grid n'+Math.min(L.length,6)+'">'+L.slice(0,6).join("")+'</div>'+(L.length>6?'<p class="sr-more">și încă '+(L.length-6)+'</p>':'')});
  if(R){
    var act=R.ev.filter(function(e){return !e.done}).reverse(),show=act.length?act.slice(0,3):R.ev.slice(-1);
    P.push({k:"sector",t:(SR.st.name||"Sectorul JoiHammer")+" · Sezonul "+(SR.st.season||1),h:'<div class="sr-sec"><div class="sr-map">'+JHS.mapSvg(R,{title:SR.st.name,intro:false})+'</div><aside>'
      +(show.length?'<h2>'+(act.length?"Evenimente în curs":"Ultimul eveniment")+'</h2>'+show.map(function(e){var I=JHS.evInfo(e);return '<div class="sr-ev"><span aria-hidden="true">'+(I.relic?JHR.icon(I.relic,52):I.ic)+'</span><div><b>'+I.title+'</b><p>'+I.lines[0]+'</p>'+(I.res?'<p class="r">'+I.res+'</p>':'')+'</div></div>'}).join(""):'')
      +'<h2>Stăpânii sectorului</h2>'+JHS.legendHtml(R,5)+'</aside></div>'});
    var c=JHE.state().calc,us=Object.keys(c.R).filter(function(u){return (App.players||[]).some(function(p){return p.name===u})}).sort(function(x,y){return c.R[y]-c.R[x]}).slice(0,8);
    var rel={};R.relics.forEach(function(o){rel[o.u]=(rel[o.u]||0)+1});
    var last=JHE.state().matches.filter(function(m){return m.winner&&m.a&&m.b}).sort(function(x,y){return (y.doneAt||y.n||0)-(x.doneAt||x.n||0)}).slice(0,6);
    if(us.length)P.push({k:"board",t:"Clasamentul grupului",h:'<div class="sr-sec sr-rank"><ol class="sr-board">'+us.map(function(u,i){var F=window.JHL?JHL.facts(u):[],w=F.filter(function(x){return x.res==="W"}).length;
        return '<li class="'+(i===0?"lead":"")+'" style="--i:'+i+'"><i>'+(i+1)+'</i>'+srHer(u,46)+'<b>'+esc(dn(u))+'</b><small>'+w+' victorii din '+F.length+(rel[u]?'<span class="pp-rl"> · ◈ '+rel[u]+'</span>':'')+'</small><span class="sr-elo">'+Math.round(c.R[u])+'</span></li>'}).join("")+'</ol>'
      +'<aside><h2>Ultimele rezultate</h2>'+(last.length?last.map(function(m){var wa=m.winner==="a",wb=m.winner==="b";return '<div class="sr-res"><span class="'+(wa?"w":"")+'">'+esc(dn(m.a))+'</span><b>'+matchVP(m,"a")+' – '+matchVP(m,"b")+'</b><span class="'+(wb?"w":"")+'">'+esc(dn(m.b))+'</span></div>'}).join(""):'<p class="empty">Niciun meci încheiat încă.</p>')+'</aside></div>'});
  }
  return P;
}
function srClock(){var d=new Date(),c=$("srClock");if(c)c.textContent=String(d.getHours()).padStart(2,"0")+":"+String(d.getMinutes()).padStart(2,"0")}
function srRender(keep){
  var P=srPanels(),host=$("sr");if(!P.length){host.innerHTML='<p class="sub sr-wait">Se încarcă…</p>';return}
  if(!keep)SR.i++;SR.i=((SR.i%P.length)+P.length)%P.length;var p=P[SR.i];
  host.innerHTML='<header class="sr-head"><div><small>JoiHammer · Seara de joc</small><h1>'+esc(p.t)+'</h1></div><div class="sr-right"><span class="sr-dots" aria-hidden="true">'+P.map(function(x,i){return '<i class="'+(i===SR.i?"on":"")+'"></i>'}).join("")+'</span><span class="sr-clock" id="srClock"></span><button class="sm ghost" id="srFs" type="button">⛶ Ecran complet</button></div></header><section class="sr-panel k-'+p.k+'">'+p.h+'</section><i class="sr-bar" style="animation-duration:'+SR.sec+'s"></i>';
  srClock();
}
function srTick(){clearTimeout(SR.t);SR.t=setTimeout(function(){srRender(false);srTick()},SR.sec*1000)}
App.start(function(){
  document.addEventListener("click",function(e){
    if(e.target.closest("#srFs")){var d=document.documentElement;if(document.fullscreenElement)document.exitFullscreen();else if(d.requestFullscreen)d.requestFullscreen();return}
    if(e.target.closest(".sr-panel")){srRender(false);srTick()}
  });
  var db=App.db;
  db.collection("matches").where("status","in",["active","confirm"]).onSnapshot(function(s){SR.M=s.docs.map(function(d){return Object.assign({id:d.id},d.data())}).sort(function(x,y){return (y.n||0)-(x.n||0)});srRender(true)},function(){});
  db.collection("multi").where("status","==","active").onSnapshot(function(s){SR.X=s.docs.map(function(d){return Object.assign({id:d.id},d.data())});srRender(true)},function(){});
  db.collection("sector").doc("state").onSnapshot(function(d){SR.st=d.exists?d.data():{};srRender(true)},function(){SR.st={};srRender(true)});
  JHE.whenReady(function(){SR.ok=true;srRender(true)});
  setInterval(function(){JHE.refresh().then(function(){srRender(true)}).catch(function(){})},180000);
  setInterval(srClock,20000);
  document.addEventListener("jh-names",function(){srRender(true)});App.onPlayers=function(){srRender(true)};
  SR.i=-1;srRender(false);srTick();
});
