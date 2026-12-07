var cur=null;

function dpOf(army,dets){
  var all=Data.detsOf(army);
  return dets.reduce(function(a,n){var d=all.filter(function(x){return x.n===n})[0];return a+(d?d.dp:0)},0);
}
function paint(){
  var dets=Data.detsOf(cur.army),fdo=Data.fdsFor(cur.army,cur.dets);
  if(fdo.length&&fdo.indexOf(cur.fd)<0)cur.fd=fdo[0];
  var h='<label class="tf-l" for="army">Armata</label><div class="grid"><select id="army" class="full"><option value="">— alege armata —</option>'+Data.armies().map(function(a){return '<option'+(a===cur.army?' selected':'')+'>'+esc(a)+'</option>'}).join("")+'</select></div>';
  if(cur.army){
    h+='<h3>Detașamente</h3><div class="dets">'+dets.map(function(d){
      return '<label class="opt dl"><input type="checkbox" data-d="'+esc(d.n)+'"'+(cur.dets.indexOf(d.n)>=0?' checked':'')+'> <span>'+esc(d.n)+'<small>'+(d.fd?esc(d.fd):'Force Disposition neconfirmat')+' · '+d.dp+' DP'+(d.src!==cur.army?' · '+esc(d.src):'')+'</small></span></label>';
    }).join("")+'</div>';
    var dp=dpOf(cur.army,cur.dets);
    h+='<div class="legend">Total detașamente: <b>'+dp+' DP</b> (2 DP la 1000 puncte, 3 DP la 2000 puncte).</div>';
    if(!fdo.length)h+='<div class="legend">Bifează cel puțin un detașament. Force Disposition-ul se alege doar dintre cele ale detașamentelor tale.</div>';
    else h+='<label class="opt">Force Disposition al armatei <select id="fd">'+fdo.map(function(f){return '<option'+(f===cur.fd?' selected':'')+'>'+esc(f)+'</option>'}).join("")+'</select></label>'+'<div class="legend">'+(fdo.length===1?'Din detașamentul ales.':'Alege unul dintre Force Disposition-urile detașamentelor tale.')+'</div>';
  }
  h+='<h3>Warlord</h3><label class="tf-l" for="warlordName">Numele Warlord-ului</label><input id="warlordName" type="text" maxlength="80" value="'+esc(cur.warlordName||'')+'" placeholder="ex: Captain Titus"><label class="opt"><input id="warlordExtraCP" type="checkbox"'+(cur.warlordExtraCP?' checked':'')+'> Warlord-ul meu acordă +1 CP la începutul Battle Round-ului</label>';
  h+='<p><button id="save">Salvează</button></p>';
  $("pf").innerHTML=h;
  if(!fdo.length){$("pm").innerHTML='<p class="empty">Alege un detașament ca să vezi misiunile tale.</p>';return}
  var rows=FDS.map(function(opp,i){return '<tr><td>'+esc(opp)+'</td><td><b>'+esc(FDM[cur.fd][i])+'</b></td></tr>'}).join("");
  $("pm").innerHTML='<div class="tblw"><table class="tbl"><tr><th>Dacă adversarul are</th><th>Misiunea ta primară</th></tr>'+rows+'</table></div><div class="legend">Regulile fiecărei misiuni sunt în pagina <a href="missions.html">Misiuni</a>.</div>';
}
function draw(){
  var p=App.players.filter(function(x){return x.name===App.me})[0];
  if(!p){
    $("pf").innerHTML='<p class="empty">Nu ești în lista de jucători.</p>'+(App.isAdmin?'<button id="addme" class="sm">Adaugă-mă ca jucător</button>':'');
    if($("addme"))$("addme").onclick=function(){App.db.collection("players").doc("admin").set({army:"",det:"",dets:[],fd:FDS[0]}).catch(fail)};
    return;
  }
  if(!cur)cur={army:DET[p.army]?p.army:"",dets:(p.dets||[]).slice(),fd:p.fd,warlordName:p.warlordName||"",warlordExtraCP:!!p.warlordExtraCP};
  if(!FDM[cur.fd])cur.fd=FDS[0];
  paint();
}
/* istoricul Combat Patrol al jucătorului, pe patrule: cu ce patrulă joacă cel mai bine */
function drawCPHistory(ms){
  var P={},tot={g:0,w:0,d:0,l:0};
  ms.forEach(function(m){
    if(m.status!=="done"||m.wo||!isCPMatch(m))return;
    var s=m.a===App.me?"a":m.b===App.me?"b":null;if(!s)return;
    var o=s==="a"?"b":"a",ps=m["s"+s]||{},id=ps.cpPatrolId||"—",r=P[id]||(P[id]={id:id,g:0,w:0,d:0,l:0,vf:0,va:0,t:0,last:0});
    r.g++;tot.g++;r.vf+=matchVP(m,s);r.va+=matchVP(m,o);if(m.type==="tournament")r.t++;r.last=Math.max(r.last,m.n||0);
    if(m.winner===s){r.w++;tot.w++}else if(m.winner==="draw"){r.d++;tot.d++}else{r.l++;tot.l++}
  });
  var rows=Object.keys(P).map(function(k){return P[k]}).sort(function(a,b){return (b.w/b.g)-(a.w/a.g)||b.g-a.g});
  if(!rows.length){$("pcp").innerHTML='<p class="empty">Încă niciun meci Combat Patrol încheiat.</p>';return}
  function pct(a,b){return b?Math.round(a*100/b)+"%":"—"}
  $("pcp").innerHTML='<div class="cpx-stats"><span><small>Meciuri</small><b>'+tot.g+'</b></span><span><small>Victorii</small><b>'+tot.w+'</b></span><span><small>Remize</small><b>'+tot.d+'</b></span><span><small>Înfrângeri</small><b>'+tot.l+'</b></span><span><small>V%</small><b>'+pct(tot.w,tot.g)+'</b></span></div>'
    +'<div class="tblw"><table class="tbl"><tr><th>Patrula</th><th>J</th><th>V-E-Î</th><th>V%</th><th>VP med.</th><th>Turneu</th></tr>'+rows.map(function(r){return '<tr><td>'+esc(cpPatrolLabel(r.id))+'</td><td>'+r.g+'</td><td>'+r.w+'-'+r.d+'-'+r.l+'</td><td>'+pct(r.w,r.g)+'</td><td>'+(r.vf/r.g).toFixed(1)+' / '+(r.va/r.g).toFixed(1)+'</td><td>'+(r.t||"")+'</td></tr>'}).join("")+'</table></div><div class="legend">VP med. = VP marcate / VP primite pe meci. „Turneu” = câte dintre meciuri au fost în turnee.</div>';
}
App.start(function(){
  App.onPlayers=draw;
  if(!App.isAdmin)App.watchMatches(drawCPHistory);else $("pcp").innerHTML='<p class="empty">Contul de admin nu joacă meciuri.</p>';
  $("pf").addEventListener("change",function(e){
    var t=e.target;
    if(t.id==="army"){cur.army=t.value;cur.dets=[];paint();return}
    if(t.id==="fd"){cur.fd=t.value;paint();return}
    if(t.id==="warlordName"){cur.warlordName=t.value;return}
    if(t.id==="warlordExtraCP"){cur.warlordExtraCP=t.checked;return}
    var d=t.getAttribute&&t.getAttribute("data-d");
    if(d){var i=cur.dets.indexOf(d);if(t.checked&&i<0)cur.dets.push(d);else if(!t.checked&&i>=0)cur.dets.splice(i,1);paint()}
  });
  $("pf").addEventListener("input",function(e){if(e.target.id==="warlordName")cur.warlordName=e.target.value});
  $("pf").addEventListener("click",function(e){
    if(e.target.id!=="save")return;
    var allowed=Data.fdsFor(cur.army,cur.dets);
    if(!cur.army||!cur.dets.length||allowed.indexOf(cur.fd)<0){$("st").textContent="Alege armata, cel puțin un detașament și un Force Disposition permis de ele.";return}
    App.db.collection("players").doc(App.me).update({army:cur.army,dets:cur.dets,det:cur.dets.join(", "),fd:cur.fd,warlordName:cur.warlordName||"",warlordExtraCP:!!cur.warlordExtraCP})
      .then(function(){$("st").textContent="Salvat.";cur=null}).catch(fail);
  });
  $("chp").onclick=async function(){
    var c=prompt("Parola actuală:");if(!c)return;
    var nw=prompt("Parola nouă (minim 6 caractere):");if(!nw)return;
    try{var u=App.auth.currentUser;await u.reauthenticateWithCredential(firebase.auth.EmailAuthProvider.credential(u.email,c));await u.updatePassword(nw);alert("Parola a fost schimbată.")}catch(e){alert(nice(e))}
  };
  var nb=$("nt");
  if(nb){
    if(!("Notification" in window))nb.classList.add("hidden");
    else nb.onclick=function(){Notification.requestPermission().then(function(r){$("st").textContent=r==="granted"?"Notificările sunt active (merg cât timp aplicația e deschisă).":"Notificările nu au fost permise."})};
  }
});
