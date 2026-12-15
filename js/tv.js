/* Ecran de proiecție pentru sala de turneu: perechile rundei curente cu numărul mesei, timer-ul și clasamentul live.
   Se deschide din pagina turneului (tv.html?id=...) pe un laptop / TV și se actualizează singur. */
var TV_DONE={},TV_LAST=null;
var TID=new URLSearchParams(location.search).get("id"),TT=null,TMS={},TV_PREV={},TV_FLASH={},TV_ROUND=null,TV_NEWS=[],TV_PTS={},TV_PTS_FLASH={};
var FMTN={elim:"Eliminare directă",rr:"Fiecare cu fiecare",swiss:"Sistem elvețian"};
function tvPick(n){var p=TT&&(TT.cpPicks||{})[n];return p?(p.patrolName||cpPatrolLabel(p.patrolId)):""}
function tvRound(){
  var ri=TT.rounds.length-1,r=TT.rounds[ri];if(!r)return '<p class="sub">Turneul nu a pornit încă.</p>';
  var enter=TV_ROUND!==ri;TV_ROUND=ri;
  return '<h2>'+esc(r.name)+'</h2><div class="tv-pairs'+(enter?' tv-enter':'')+'">'+r.ents.map(function(e,i){
    if(e.bye)return '<div class="tv-pair bye"><span class="tv-tbl">—</span><span class="tv-n">'+esc(dn(e.bye))+'</span><span class="tv-s">liber</span><span class="tv-n"></span></div>';
    var m=TMS[e.m];if(!m)return "";
    var done=m.status==="done",sa=matchVP(m,"a"),sb=matchVP(m,"b"),st=done?(m.winner==="draw"?"remiză":"încheiat"):m.status==="confirm"?"se confirmă":m.first==null?"pregătire":"runda "+(m.turn>=10?5:Math.floor(m.turn/2)+1);
    var live=!done&&m.status==="active"&&m.first!=null,fl=TV_FLASH[m.id]&&Date.now()-TV_FLASH[m.id]<2600,jd=TV_DONE[m.id]&&Date.now()-TV_DONE[m.id]<3200;
    return '<div class="tv-pair'+(done?' done':'')+(jd?' tv-just-done':'')+(live?' is-live':'')+'" style="--i:'+i+'"><span class="tv-tbl">Masa '+tableOf(m)+(done?' ✓':'')+(live?'<i class="tv-live">● LIVE</i>':'')+'</span><span class="tv-n'+(done&&m.winner==="a"?' win':'')+'">'+esc(dn(m.a))+(TT.game==="cp"?'<small>'+esc(tvPick(m.a))+'</small>':'')+'</span><span class="tv-s"><b'+(fl?' class="tv-flash"':'')+'>'+sa+' – '+sb+'</b><small>'+esc(st)+'</small></span><span class="tv-n r'+(done&&m.winner==="b"?' win':'')+'">'+esc(dn(m.b))+(TT.game==="cp"?'<small>'+esc(tvPick(m.b))+'</small>':'')+'</span></div>';
  }).join("")+'</div>';
}
function tvStandings(){
  if((TT.fmt||"elim")==="elim"){
    var prev=(TT.status==="done"?TT.rounds:TT.rounds.slice(0,-1)).slice().reverse();if(!prev.length)return "";
    return '<h2>Rezultate</h2>'+prev.map(function(r){return '<div class="tv-res"><b>'+esc(r.name)+'</b>'+r.ents.map(function(e){if(e.bye)return '<div>'+esc(dn(e.bye))+' — liber</div>';var m=TMS[e.m];return m?'<div>'+esc(dn(m.a))+' <b>'+matchVP(m,"a")+' – '+matchVP(m,"b")+'</b> '+esc(dn(m.b))+'</div>':''}).join("")+'</div>'}).join("");
  }
  var st=Tourney.standings(TT,TMS),sw=TT.fmt==="swiss";
  return '<h2>Clasament</h2><div class="tblw"><table class="tbl tv-st"><tr><th>#</th><th>Jucător</th><th>Pct</th><th>V-E-Î</th>'+(sw?'<th>Adv.</th>':'')+'<th>VP ±</th></tr>'+st.map(function(x,i){var out=TT.out&&TT.out.indexOf(x.n)>=0;var cls=(out?'out ':'')+(i===0&&x.pts>0?'lead ':'')+(TV_PTS_FLASH[x.n]&&Date.now()-TV_PTS_FLASH[x.n]<2600?'tv-row-flash':'');return '<tr class="'+cls+'" data-n="'+esc(x.n)+'"><td>'+(i===0&&x.pts>0?'♛':(i+1))+'</td><td>'+esc(dn(x.n))+(TT.game==="cp"?' <small>'+esc(tvPick(x.n))+'</small>':'')+(out?' <small>(retras)</small>':'')+'</td><td><b>'+x.pts+'</b></td><td>'+x.w+'-'+x.d+'-'+x.l+'</td>'+(sw?'<td>'+x.sos+'</td>':'')+'<td>'+(x.vf-x.va>0?"+":"")+(x.vf-x.va)+'</td></tr>'}).join("")+'</table></div>';
}
function tvRender(){
  if(!TT){$("tv").innerHTML='<p class="err">Turneul nu există.</p>';return}
  var left=Tourney.timerLeft(TT),h='<header class="tv-head"><div><h1>'+esc(TT.name)+'</h1><div class="sub">'+(TT.game==="cp"?"Combat Patrol":"Warhammer 40K")+' · '+esc(FMTN[TT.fmt||"elim"])+(TT.totalRounds&&TT.status==="active"?' · Runda '+TT.rounds.length+' din '+TT.totalRounds:'')+'</div></div>'
    +'<div class="tv-clock'+(left===null?' off':left<=0?' over':left<15*60000?' warn':'')+'" id="tvClock" data-end="'+(left!==null?TT.timer.end:'')+'">'+(left!==null?Tourney.fmtLeft(left):'')+'</div>'
    +'<button class="sm ghost tv-fs" id="tvFs" type="button">⛶ Ecran complet</button></header>';
  if(TT.status==="registration"){
    var picks=TT.cpPicks||{};
    h+='<h2>Înscriere</h2><div class="tv-pairs">'+TT.players.map(function(n){return '<div class="tv-pair reg"><span class="tv-n">'+esc(dn(n))+'</span><span class="tv-s">'+(picks[n]?'✓ '+esc(picks[n].patrolName||""):'încă nu a ales')+'</span></div>'}).join("")+'</div>';
  }else{
    if(TT.status==="done"){var aw=Tourney.awards(TT,TMS);h+='<div class="tv-win">🏆 Câștigător: '+(window.JHH?JHH.of(TT.winner,30):'')+'<b>'+esc(dn(TT.winner))+'</b>'+(window.JHCrown?'<button type="button" class="sm tv-crown-btn" id="tvCrown">👑 Ceremonia de încoronare</button>':'')+(aw.fair.who.length?'<span>🤝 Fair Play: '+esc(dnList(aw.fair.who))+'</span>':'')+(aw.paint.who.length?'<span>🎨 Best Painted: '+esc(dnList(aw.paint.who))+'</span>':'')+'</div>'}
    h+='<div class="tv-grid"><section>'+(TT.status==="done"?'':tvRound())+'</section><section>'+tvStandings()+'</section></div>';
  }
  var before={};[].forEach.call(document.querySelectorAll(".tv-st tr[data-n]"),function(r){before[r.getAttribute("data-n")]=r.getBoundingClientRect().top});
  $("tv").innerHTML=h;
  if(!(window.JH_ANIM_REDUCED||(window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches)))[].forEach.call(document.querySelectorAll(".tv-st tr[data-n]"),function(r){
    var old=before[r.getAttribute("data-n")];if(old==null)return;var d=old-r.getBoundingClientRect().top;if(Math.abs(d)<2)return;
    r.style.transition="none";r.style.transform="translateY("+d+"px)";r.classList.add(d>0?"tv-up":"tv-down");
    requestAnimationFrame(function(){requestAnimationFrame(function(){r.style.transition="transform .9s cubic-bezier(.2,.8,.2,1)";r.style.transform="";setTimeout(function(){r.classList.remove("tv-up","tv-down")},1600)})});
  });
  tvFxCheck();
  tvTicker();
  if($("tvCrown"))$("tvCrown").onclick=tvCrown;
  $("tvFs").onclick=function(){var d=document.documentElement;if(document.fullscreenElement)document.exitFullscreen();else if(d.requestFullscreen)d.requestFullscreen()};
}
/* știri: comparăm meciurile cu starea anterioară și scriem ce s-a întâmplat */
function tvNews(txt){TV_NEWS.unshift(txt);TV_NEWS=TV_NEWS.slice(0,8)}
function tvDiff(){
  Object.keys(TMS).forEach(function(id){
    var m=TMS[id],p=TV_PREV[id],sa=matchVP(m,"a"),sb=matchVP(m,"b"),t=tableOf(m),cur={sa:sa,sb:sb,st:m.status,la:((m.sa||{}).log||[]).length,lb:((m.sb||{}).log||[]).length,first:m.first};
    if(p){
      if(sa>p.sa)tvNews('▲ '+dn(m.a)+' +'+(sa-p.sa)+' VP · Masa '+t);
      if(sb>p.sb)tvNews('▲ '+dn(m.b)+' +'+(sb-p.sb)+' VP · Masa '+t);
      if(sa!==p.sa||sb!==p.sb)TV_FLASH[id]=Date.now();
      if(p.first==null&&m.first!=null)tvNews('⚔ Masa '+t+': '+dn(m.a)+' vs '+dn(m.b)+' a început');
      if(m.status==="done"&&p.st!=="done")TV_DONE[id]=Date.now();
      if(m.status==="done"&&p.st!=="done")tvNews('✓ Masa '+t+' încheiată: '+(m.winner==="draw"?'remiză '+sa+'–'+sb:dn(m.winner==="a"?m.a:m.b)+' câștigă '+Math.max(sa,sb)+'–'+Math.min(sa,sb)));
      [["a","la"],["b","lb"]].forEach(function(k){var lg=(m["s"+k[0]]||{}).log||[];for(var i=p[k[1]];i<lg.length;i++){var l=String(lg[i].l||"");if(/^Stratagemă: /.test(l))tvNews('⚔ '+m[k[0]]+' a folosit '+l.replace(/^Stratagemă: /,''))}});
    }
    TV_PREV[id]=cur;
  });
  if(TT&&TT.status!=="registration"&&TT.fmt!=="elim"){try{Tourney.standings(TT,TMS).forEach(function(x){if(TV_PTS[x.n]!=null&&x.pts!==TV_PTS[x.n])TV_PTS_FLASH[x.n]=Date.now();TV_PTS[x.n]=x.pts})}catch(e){}}
}
function tvTicker(){
  var el=$("tvTicker");if(!el){el=document.createElement("div");el.id="tvTicker";el.className="tv-ticker";el.innerHTML='<span class="tv-ticker-in"></span>';document.body.appendChild(el)}
  var left=TT&&Tourney.timerLeft(TT),items=TV_NEWS.slice();
  if(left!=null&&left>0)items.push('⏳ '+Math.ceil(left/60000)+' minute rămase în rundă');
  if(!items.length&&TT)items.push(TT.name+' · '+(TT.game==="cp"?"Combat Patrol":"Warhammer 40K"));
  var txt=items.map(function(x){return window.JH_t?JH_t(x):x}).join('   ·   '),inn=el.firstChild;
  if(inn.getAttribute("data-t")!==txt){inn.setAttribute("data-t",txt);inn.textContent=txt;inn.style.animationDuration=Math.max(14,txt.length*0.16)+"s";inn.classList.remove("go");void inn.offsetWidth;inn.classList.add("go")}
  el.hidden=!TT||TT.status==="registration";
}
function tvList(){
  App.db.collection("tournaments").orderBy("n","desc").get().then(function(s){
    var L=s.docs.map(function(d){return Object.assign({id:d.id},d.data())}).filter(function(t){return t.status!=="done"});
    $("tv").innerHTML='<h1>Ecran de proiecție</h1><p class="sub">Alege turneul de afișat.</p>'+(L.length?L.map(function(t){return '<a class="card rowlink" href="tv.html?id='+encodeURIComponent(t.id)+'"><b>'+esc(t.name)+'</b><span>'+(t.game==="cp"?"Combat Patrol":"Warhammer 40K")+'</span></a>'}).join(""):'<p class="empty">Niciun turneu activ.</p>');
  }).catch(fail);
}
setInterval(function(){if(TT&&document.querySelector(".tv-flash,.tv-row-flash,.tv-just-done"))tvRender()},2700);
/* perechile rundei noi și podiumul de final, pe tot ecranul (doar ce se întâmplă cât TV-ul e deschis) */
/* încoronarea: campionul (+ podium) cu heraldica fiecăruia; pornește singură la final și se poate relua din banner */
function tvCrown(){
  if(!TT||TT.status!=="done"||!window.JHCrown)return;
  var places;
  if((TT.fmt||"elim")==="elim"){places=[{u:TT.winner,sub:"Câștigător"}];var fin=TT.rounds[TT.rounds.length-1],m=fin&&fin.ents[0]&&TMS[fin.ents[0].m];if(m&&m.status==="done"){var lo=m.winner==="a"?m.b:m.a;if(lo&&lo!==TT.winner)places.push({u:lo,sub:"Finalist"})}}
  else{places=Tourney.standings(TT,TMS).slice(0,3).map(function(s){return {u:s.n,sub:s.pts+" puncte"}});if(TT.winner&&places.length&&places[0].u!==TT.winner)places.unshift({u:TT.winner,sub:"Câștigător"})}
  var aw=Tourney.awards(TT,TMS),extra=[];
  if(aw.paint.who.length)extra.push('🎨 Best Painted: <b>'+esc(dnList(aw.paint.who))+'</b>');
  if(aw.fair.who.length)extra.push('🤝 Fair Play: <b>'+esc(dnList(aw.fair.who))+'</b>');
  JHCrown.play({title:TT.name,places:places,extra:extra});
}
function tvFxCheck(){
  if(!TT||!window.JHFX)return;
  var cur={r:TT.rounds.length,done:TT.status==="done"},p=TV_LAST;
  if(p&&cur.done&&!p.done&&window.JHCrown){tvCrown()}
  else if(p&&cur.done&&!p.done){
    var top;
    if((TT.fmt||"elim")==="elim"){top=[{n:dn(TT.winner),sub:"Câștigător"}];var fin=TT.rounds[TT.rounds.length-1],m=fin&&fin.ents[0]&&TMS[fin.ents[0].m];if(m&&m.status==="done"){var lo=m.winner==="a"?m.b:m.a;if(lo&&lo!==TT.winner)top.push({n:dn(lo),sub:"Finalist"})}}
    else top=Tourney.standings(TT,TMS).slice(0,3).map(function(s){return {n:dn(s.n),sub:s.pts+" p"}});
    var aw=Tourney.awards(TT,TMS),extra=[];
    if(aw.paint.who.length)extra.push('🎨 Best Painted: <b>'+esc(dnList(aw.paint.who))+'</b>');
    if(aw.fair.who.length)extra.push('🤝 Fair Play: <b>'+esc(dnList(aw.fair.who))+'</b>');
    JHFX.podium(TT.name,top,extra);
  }else if(p&&!cur.done&&cur.r>p.r){
    var r=TT.rounds[cur.r-1],L=[];
    for(var i=0;i<r.ents.length;i++){var e=r.ents[i];if(e.bye){L.push({bye:e.bye});continue}var mm=TMS[e.m];if(!mm)return; /* încă se încarcă meciurile: reîncercăm la următoarea afișare */L.push({table:tableOf(mm),a:mm.a,b:mm.b})}
    L.sort(function(x,y){return (x.bye?1:0)-(y.bye?1:0)||(x.table||0)-(y.table||0)});
    JHFX.pairings([TT.name,r.name||("Runda "+cur.r)],L,null);
  }
  TV_LAST=cur;
}
setInterval(function(){var c=$("tvClock");if(!c||!c.getAttribute("data-end"))return;var left=+c.getAttribute("data-end")-Date.now();c.textContent=Tourney.fmtLeft(left);c.classList.toggle("warn",left>0&&left<15*60000);c.classList.toggle("over",left<=0)},1000);
App.start(function(){
  if(!TID){tvList();return}
  /* nume afișate schimbate: se redesenează (doar după ce a venit turneul) */
  document.addEventListener("jh-names",function(){if(TT)tvRender()});
  App.db.collection("tournaments").doc(TID).onSnapshot(function(d){TT=d.exists?Object.assign({id:d.id},d.data()):null;tvRender()},fail);
  App.db.collection("matches").where("tid","==",TID).onSnapshot(function(s){TMS={};s.docs.forEach(function(d){TMS[d.id]=Object.assign({id:d.id},d.data())});tvDiff();if(TT)tvRender()},fail);
});
