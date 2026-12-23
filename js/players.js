/* Profilele jucătorilor (doar citire): lista grupului + profilul public al unui jucător.
   Totul se calculează din meciurile încheiate (JHE / JHL) și din players/{username}: nu se scrie nimic în Firestore, deci nu cere reguli noi.
   - players.html            → lista jucătorilor
   - players.html?u=<user>   → profilul public al unui jucător
   - JHP.open(user)          → profilul pe scurt, peste pagina curentă (în meci și în clasamente; orice element cu data-prof="<user>") */
var JHP=(function(){
  function pl(u){return (App.players||[]).filter(function(p){return p.name===u})[0]||null}
  function her(u,sz){return window.JHH?JHH.of(u,sz):""}
  function ready(){return !!(window.JHE&&JHE.state().ready)}
  function facts(u){return ready()&&window.JHL?JHL.facts(u):[]}
  function rec(F){var r={g:F.length,w:0,d:0,l:0};F.forEach(function(x){r[x.res==="W"?"w":x.res==="L"?"l":"d"]++});return r}
  function rank(u){var c=JHE.state().calc,us=Object.keys(c.R).filter(function(x){return !!pl(x)}).sort(function(x,y){return c.R[y]-c.R[x]});return {pos:us.indexOf(u)+1,n:us.length}}
  function date(t){if(!t)return "";var d=new Date(t);return String(d.getDate()).padStart(2,"0")+"."+String(d.getMonth()+1).padStart(2,"0")+"."+d.getFullYear()}
  function armyLine(p){if(!p||!p.army)return "Armată nealeasă încă";var d=(p.dets&&p.dets.length?p.dets:(p.det?[p.det]:[])).filter(Boolean);return p.army+(d.length?" · "+d.join(", "):"")}
  function pl2(n,a,b){return n+" "+(n===1?a:b)}
  function tile(v,l){return '<div class="pp-tile"><b>'+v+'</b><span>'+l+'</span></div>'}
  /* Relicvarul jucătorului (doar relicvele lui + câte are din toate); starea Sectorului se încarcă o singură dată */
  var lv=false;
  function sect(cb){if(!window.JHS||!window.JHR)return;if(!lv){lv=true;JHS.live(function(){LS.forEach(function(f){f()})})}if(cb&&LS.indexOf(cb)<0)LS.push(cb)}
  var LS=[];
  function relHtml(u,compact){return window.JHS&&window.JHR?JHR.invHtml(JHS.cur(),u,{compact:compact,st:JHS.curSt()}):""}
  function relN(u){var R=window.JHS&&JHS.cur();return R?R.relics.filter(function(o){return o.u===u}).length:0}
  /* meciurile directe dintre mine și jucătorul privit, văzute din partea mea */
  function h2hHtml(u,F){
    if(App.isAdmin||u===App.me)return "";
    var r={g:0,w:0,d:0,l:0};F.forEach(function(x){if(x.multi||(x.opp||[]).indexOf(App.me)<0)return;r.g++;r[x.res==="W"?"l":x.res==="L"?"w":"d"]++});
    var od=Math.round(JHE.odds(App.me,u)*100);
    return '<div class="pp-h2h"><div class="pp-h2h-k">Față în față cu tine</div>'+(r.g
      ?'<div class="pp-h2h-s"><span class="w"><b>'+r.w+'</b>Tu</span><span><b>'+r.d+'</b>Remize</span><span class="l"><b>'+r.l+'</b><span class="pp-h2h-n">'+esc(dn(u))+'</span></span></div>'
      :'<p class="pp-none">Nu v-ați înfruntat încă.</p>')
      +'<div class="pp-odds"><span>Șansele tale acum</span><span class="pp-odds-bar"><i style="width:'+od+'%"></i></span><b>'+od+'%</b></div></div>';
  }
  function lastHtml(u,F,n){
    var L=F.slice(-n).reverse();if(!L.length)return '<p class="empty">Încă nicio bătălie încheiată.</p>';
    return '<div class="pp-last">'+L.map(function(x,i){
      var res=x.res==="W"?["V","w","Victorie"]:x.res==="L"?["Î","l","Înfrângere"]:["E","d","Remiză"];
      var opp=(x.opp||[]).map(dn).join(", "),sc=x.multi?x.vp+" VP":x.vp+" – "+x.ovp;
      var href=x.multi?"multi.html?id="+encodeURIComponent(x.e.id):"match.html?id="+encodeURIComponent(x.e.id);
      return '<a class="pp-m" href="'+href+'" style="--i:'+i+'"><span class="pp-res '+res[1]+'" title="'+res[2]+'">'+res[0]+'</span><span class="pp-mt"><b>vs '+esc(opp)+'</b><small>'+(x.army?esc(x.army)+" · ":"")+(x.multi?"3–4 jucători · ":"")+date(x.t)+'</small></span><span class="pp-sc">'+sc+'</span></a>'}).join("")+'</div>';
  }
  /* profilul unui jucător; compact = varianta scurtă din foaia deschisă peste pagină */
  function html(u,compact){
    var p=pl(u),nm=dn(u);
    var h='<div class="pp-head"><span class="pp-her">'+her(u,compact?60:76)+'</span><div class="pp-id"><b>'+esc(nm)+'</b><span>'+esc(armyLine(p))+'</span>'+(nm!==u?'<small>@'+esc(u)+'</small>':'')+'</div></div>';
    if(!ready())return h+'<p class="sub pp-wait">Cogitatorul adună arhivele…</p>';
    var F=facts(u),r=rec(F),c=JHE.state().calc,rk=rank(u),g=JHE.games(u),H=(c.H[u]||[]);
    h+='<div class="pp-tiles">'+tile(JHE.rating(u),"ELO"+(g<JHE.PROV?' <small>(provizoriu)</small>':''))+tile(rk.pos?rk.pos+'<small> / '+rk.n+'</small>':"—","Loc în clasament")+tile(r.g,"Bătălii")+tile(r.g?Math.round(100*r.w/r.g)+"%":"—","Victorii")+'</div>';
    if(r.g)h+='<div class="pp-rec"><span class="w">'+pl2(r.w,"victorie","victorii")+'</span><span class="d">'+pl2(r.d,"remiză","remize")+'</span><span class="l">'+pl2(r.l,"înfrângere","înfrângeri")+'</span>'+(c.leader===u?'<span class="b">🎯 Lider cu recompensă pe cap</span>':'')+'</div>';
    h+=h2hHtml(u,F);
    if(compact){
      var got=window.JHL?JHL.honours(u).filter(function(x){return x.got}):[];
      if(got.length)h+='<div class="pp-hon"><span class="pp-hon-k">'+pl2(got.length,"onoare","onoruri")+'</span>'+got.slice(0,8).map(function(x){return '<span title="'+esc(x.n)+'">'+x.i+'</span>'}).join("")+'</div>';
      h+=relHtml(u,true);
      h+='<h3>Ultimele bătălii</h3>'+lastHtml(u,F,3);
    }else{
      if(H.length>1)h+='<h2>Evoluția ratingului</h2><div class="pp-spark">'+JHE.spark(H.map(function(e){return e.r}),320,64)+'</div>';
      h+='<h2>Onoruri</h2>'+(window.JHL?(JHL.honours(u).some(function(x){return x.got})?JHL.honoursHtml(u,{onlyGot:true}):'<p class="empty">Încă nicio onoare câștigată.</p>'):'');
      h+=relHtml(u,false);
      h+='<h2>Ultimele bătălii</h2>'+lastHtml(u,F,8);
    }
    var acts="";
    if(u===App.me)acts+='<a class="pp-btn" href="profile.html">Editează profilul</a>';
    else if(!App.isAdmin)acts+='<a class="pp-btn" href="friendly.html?opp='+encodeURIComponent(u)+'">⚔ Provoacă la un meci</a>';
    if(compact)acts+='<a class="pp-btn ghost" href="players.html?u='+encodeURIComponent(u)+'">Profil complet</a>';
    return h+(acts?'<div class="pp-acts">'+acts+'</div>':'');
  }
  function listHtml(){
    var L=(App.players||[]).slice().sort(function(x,y){return dn(x.name).localeCompare(dn(y.name),"ro",{sensitivity:"base"})});
    if(!L.length)return '<p class="empty">Încă niciun jucător.</p>';
    return '<div class="pp-list">'+L.map(function(p,i){var u=p.name,rd=ready(),F=rd?facts(u):[],r=rec(F);
      return '<a class="pp-row'+(u===App.me?' me':'')+'" href="players.html?u='+encodeURIComponent(u)+'" style="--i:'+Math.min(i,14)+'">'+her(u,44)+'<span class="pp-rt"><b>'+esc(dn(u))+(u===App.me?' <small>(tu)</small>':'')+'</b><small>'+esc(p.army||"Armată nealeasă încă")+'</small></span>'
        +(rd?'<span class="pp-rr"><b>'+JHE.rating(u)+'</b><small>'+r.w+'V · '+r.d+'E · '+r.l+'Î'+(relN(u)?'<span class="pp-rl" title="Relicve"> · ◈ '+relN(u)+'</span>':'')+'</small></span>':'')+'<i class="ns-go" aria-hidden="true">›</i></a>'}).join("")+'</div>';
  }
  /* ---------- foaia de profil deschisă peste pagină ---------- */
  var box=null,cur=null,lastFocus=null;
  function close(){if(!box)return;box.hidden=true;cur=null;document.documentElement.classList.remove("pp-open");if(lastFocus&&lastFocus.focus)try{lastFocus.focus()}catch(e){}}
  function paint(){if(box&&cur)box.querySelector(".pp-body").innerHTML=html(cur,true)}
  function open(u){
    if(!u||!pl(u)){if(u)location.href="players.html?u="+encodeURIComponent(u);return}
    if(!box){
      box=document.createElement("div");box.className="pp-modal";box.hidden=true;
      box.innerHTML='<div class="pp-panel" role="dialog" aria-modal="true" aria-label="Profil jucător"><button type="button" class="pp-x ghost" aria-label="Închide">✕</button><div class="pp-body"></div></div>';
      document.body.appendChild(box);
      box.addEventListener("click",function(e){if(e.target===box||e.target.closest(".pp-x"))close()});
      document.addEventListener("keydown",function(e){if(e.key==="Escape"&&cur)close()});
      document.addEventListener("jh-names",paint);
    }
    lastFocus=document.activeElement;cur=u;box.hidden=false;document.documentElement.classList.add("pp-open");paint();
    box.querySelector(".pp-panel").scrollTop=0;box.querySelector(".pp-x").focus();
    if(!ready())JHE.whenReady(paint);
    sect(paint);
  }
  return {open:open,close:close,html:html,listHtml:listHtml,sect:sect};
})();
/* pagina players.html */
(function(){
  var host=document.getElementById("ppPage");if(!host)return;
  var U=new URLSearchParams(location.search).get("u");
  function draw(){
    if(U){
      var ok=(App.players||[]).some(function(p){return p.name===U});
      document.getElementById("ppH").textContent=ok?"Profil de jucător":"Jucători";
      document.getElementById("ppBack").hidden=false;
      host.innerHTML=ok?'<div class="pp-full">'+JHP.html(U,false)+'</div>':((App.players||[]).length?'<p class="empty">Jucătorul nu există.</p>':'<p class="sub">Se încarcă…</p>');
    }else{
      document.getElementById("ppSub").hidden=false;
      host.innerHTML=JHP.listHtml();
    }
  }
  App.start(function(){JHP.sect(draw);
    App.onPlayers=draw;draw();
    JHE.whenReady(draw);
    document.addEventListener("jh-names",draw);
  });
})();
