/* Ecran de proiecție pentru sala de turneu: perechile rundei curente cu numărul mesei, timer-ul și clasamentul live.
   Se deschide din pagina turneului (tv.html?id=...) pe un laptop / TV și se actualizează singur. */
var TID=new URLSearchParams(location.search).get("id"),TT=null,TMS={};
var FMTN={elim:"Eliminare directă",rr:"Fiecare cu fiecare",swiss:"Sistem elvețian"};
function tvPick(n){var p=TT&&(TT.cpPicks||{})[n];return p?(p.patrolName||cpPatrolLabel(p.patrolId)):""}
function tvRound(){
  var ri=TT.rounds.length-1,r=TT.rounds[ri];if(!r)return '<p class="sub">Turneul nu a pornit încă.</p>';
  return '<h2>'+esc(r.name)+'</h2><div class="tv-pairs">'+r.ents.map(function(e){
    if(e.bye)return '<div class="tv-pair bye"><span class="tv-tbl">—</span><span class="tv-n">'+esc(e.bye)+'</span><span class="tv-s">liber</span><span class="tv-n"></span></div>';
    var m=TMS[e.m];if(!m)return "";
    var done=m.status==="done",sa=matchVP(m,"a"),sb=matchVP(m,"b"),st=done?(m.winner==="draw"?"remiză":"încheiat"):m.status==="confirm"?"se confirmă":m.first==null?"pregătire":"runda "+(m.turn>=10?5:Math.floor(m.turn/2)+1);
    return '<div class="tv-pair'+(done?' done':'')+'"><span class="tv-tbl">Masa '+tableOf(m)+'</span><span class="tv-n'+(done&&m.winner==="a"?' win':'')+'">'+esc(m.a)+(TT.game==="cp"?'<small>'+esc(tvPick(m.a))+'</small>':'')+'</span><span class="tv-s"><b>'+sa+' – '+sb+'</b><small>'+esc(st)+'</small></span><span class="tv-n r'+(done&&m.winner==="b"?' win':'')+'">'+esc(m.b)+(TT.game==="cp"?'<small>'+esc(tvPick(m.b))+'</small>':'')+'</span></div>';
  }).join("")+'</div>';
}
function tvStandings(){
  if((TT.fmt||"elim")==="elim"){
    var prev=(TT.status==="done"?TT.rounds:TT.rounds.slice(0,-1)).slice().reverse();if(!prev.length)return "";
    return '<h2>Rezultate</h2>'+prev.map(function(r){return '<div class="tv-res"><b>'+esc(r.name)+'</b>'+r.ents.map(function(e){if(e.bye)return '<div>'+esc(e.bye)+' — liber</div>';var m=TMS[e.m];return m?'<div>'+esc(m.a)+' <b>'+matchVP(m,"a")+' – '+matchVP(m,"b")+'</b> '+esc(m.b)+'</div>':''}).join("")+'</div>'}).join("");
  }
  var st=Tourney.standings(TT,TMS),sw=TT.fmt==="swiss";
  return '<h2>Clasament</h2><div class="tblw"><table class="tbl tv-st"><tr><th>#</th><th>Jucător</th><th>Pct</th><th>V-E-Î</th>'+(sw?'<th>Adv.</th>':'')+'<th>VP ±</th></tr>'+st.map(function(x,i){var out=TT.out&&TT.out.indexOf(x.n)>=0;return '<tr'+(out?' class="out"':'')+'><td>'+(i+1)+'</td><td>'+esc(x.n)+(TT.game==="cp"?' <small>'+esc(tvPick(x.n))+'</small>':'')+(out?' <small>(retras)</small>':'')+'</td><td><b>'+x.pts+'</b></td><td>'+x.w+'-'+x.d+'-'+x.l+'</td>'+(sw?'<td>'+x.sos+'</td>':'')+'<td>'+(x.vf-x.va>0?"+":"")+(x.vf-x.va)+'</td></tr>'}).join("")+'</table></div>';
}
function tvRender(){
  if(!TT){$("tv").innerHTML='<p class="err">Turneul nu există.</p>';return}
  var left=Tourney.timerLeft(TT),h='<header class="tv-head"><div><h1>'+esc(TT.name)+'</h1><div class="sub">'+(TT.game==="cp"?"Combat Patrol":"Warhammer 40K")+' · '+esc(FMTN[TT.fmt||"elim"])+(TT.totalRounds&&TT.status==="active"?' · Runda '+TT.rounds.length+' din '+TT.totalRounds:'')+'</div></div>'
    +'<div class="tv-clock'+(left===null?' off':left<=0?' over':left<15*60000?' warn':'')+'" id="tvClock" data-end="'+(left!==null?TT.timer.end:'')+'">'+(left!==null?Tourney.fmtLeft(left):'')+'</div>'
    +'<button class="sm ghost tv-fs" id="tvFs" type="button">⛶ Ecran complet</button></header>';
  if(TT.status==="registration"){
    var picks=TT.cpPicks||{};
    h+='<h2>Înscriere</h2><div class="tv-pairs">'+TT.players.map(function(n){return '<div class="tv-pair reg"><span class="tv-n">'+esc(n)+'</span><span class="tv-s">'+(picks[n]?'✓ '+esc(picks[n].patrolName||""):'încă nu a ales')+'</span></div>'}).join("")+'</div>';
  }else{
    if(TT.status==="done"){var aw=Tourney.awards(TT,TMS);h+='<div class="tv-win">🏆 Câștigător: <b>'+esc(TT.winner)+'</b>'+(aw.fair.who.length?'<span>🤝 Fair Play: '+esc(aw.fair.who.join(", "))+'</span>':'')+(aw.paint.who.length?'<span>🎨 Best Painted: '+esc(aw.paint.who.join(", "))+'</span>':'')+'</div>'}
    h+='<div class="tv-grid"><section>'+(TT.status==="done"?'':tvRound())+'</section><section>'+tvStandings()+'</section></div>';
  }
  $("tv").innerHTML=h;
  $("tvFs").onclick=function(){var d=document.documentElement;if(document.fullscreenElement)document.exitFullscreen();else if(d.requestFullscreen)d.requestFullscreen()};
}
function tvList(){
  App.db.collection("tournaments").orderBy("n","desc").get().then(function(s){
    var L=s.docs.map(function(d){return Object.assign({id:d.id},d.data())}).filter(function(t){return t.status!=="done"});
    $("tv").innerHTML='<h1>Ecran de proiecție</h1><p class="sub">Alege turneul de afișat.</p>'+(L.length?L.map(function(t){return '<a class="card rowlink" href="tv.html?id='+encodeURIComponent(t.id)+'"><b>'+esc(t.name)+'</b><span>'+(t.game==="cp"?"Combat Patrol":"Warhammer 40K")+'</span></a>'}).join(""):'<p class="empty">Niciun turneu activ.</p>');
  }).catch(fail);
}
setInterval(function(){var c=$("tvClock");if(!c||!c.getAttribute("data-end"))return;var left=+c.getAttribute("data-end")-Date.now();c.textContent=Tourney.fmtLeft(left);c.classList.toggle("warn",left>0&&left<15*60000);c.classList.toggle("over",left<=0)},1000);
App.start(function(){
  if(!TID){tvList();return}
  App.db.collection("tournaments").doc(TID).onSnapshot(function(d){TT=d.exists?Object.assign({id:d.id},d.data()):null;tvRender()},fail);
  App.db.collection("matches").where("tid","==",TID).onSnapshot(function(s){TMS={};s.docs.forEach(function(d){TMS[d.id]=Object.assign({id:d.id},d.data())});if(TT)tvRender()},fail);
});
