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
    $("pf").innerHTML=App.isAdmin?'<p class="empty">Ești admin: nu joci meciuri, ai control asupra întregii aplicații.</p>':'<p class="empty">Nu ești în lista de jucători.</p>';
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
  var best=rows.filter(function(r){return r.g>=2&&r.w>0})[0];
  var bestH=best?'<p class="pst-opp">Cea mai bună patrulă: <b>'+esc(cpName(best.id))+'</b> · '+pct(best.w,best.g)+' victorii în '+best.g+' meciuri</p>':'';
  $("pcp").innerHTML=bestH+'<div class="cpx-stats"><span><small>Meciuri</small><b>'+tot.g+'</b></span><span><small>Victorii</small><b>'+tot.w+'</b></span><span><small>Remize</small><b>'+tot.d+'</b></span><span><small>Înfrângeri</small><b>'+tot.l+'</b></span><span><small>V%</small><b>'+pct(tot.w,tot.g)+'</b></span></div>'
    +'<div class="tblw"><table class="tbl"><tr><th>Patrula</th><th>J</th><th>V-E-Î</th><th>V%</th><th>VP med.</th><th>Turneu</th></tr>'+rows.map(function(r){return '<tr><td>'+esc(cpName(r.id))+'</td><td>'+r.g+'</td><td>'+r.w+'-'+r.d+'-'+r.l+'</td><td>'+pct(r.w,r.g)+'</td><td>'+(r.vf/r.g).toFixed(1)+' / '+(r.va/r.g).toFixed(1)+'</td><td>'+(r.t||"")+'</td></tr>'}).join("")+'</table></div><div class="legend">VP med. = VP marcate / VP primite pe meci. „Turneu” = câte dintre meciuri au fost în turnee.</div>';
}
/* Statistici din jurnalul meciurilor încheiate (toate tipurile): formă, VP pe rundă, secundare, stratageme, adversari. */
/* facțiunea adversarului: la Combat Patrol din patrula aleasă (Armamentarium, încărcat doar dacă e nevoie), altfel armata din meci */
var ARM_LOADING=false,LAST_MS=null;
function cpFaction(id){var A=window.CP_ARMAMENTARIUM&&CP_ARMAMENTARIUM.patrols,r=A&&A[id];return r?r.faction:""}
function cpName(id){var A=window.CP_ARMAMENTARIUM&&CP_ARMAMENTARIUM.patrols,r=A&&A[id];if(!r)return cpPatrolLabel(id);var n=r.displayName||r.name||"",m=n.match(/\(([^)]+)\)\s*$/);return m?m[1]:n}
function needArm(ms){
  if(window.CP_ARMAMENTARIUM||ARM_LOADING)return;
  if(!ms.some(function(m){return m.status==="done"&&isCPMatch(m)}))return;
  ARM_LOADING=true;var sc=document.createElement("script");sc.src="js/combat-patrol-armamentarium.js";
  sc.onload=function(){if(LAST_MS){drawMyStats(LAST_MS);drawCPHistory(LAST_MS)}};document.head.appendChild(sc);
}
function drawMyStats(ms){
  LAST_MS=ms;needArm(ms);
  var FAC={},G=[],pr=[0,0,0,0,0,0],prn=[0,0,0,0,0,0],SEC={},STR={},OPP={},cpSpent=0,vpF=0,vpA=0;
  ms.forEach(function(m){
    if(m.status!=="done"||m.wo)return;
    var s=m.a===App.me?"a":m.b===App.me?"b":null;if(!s)return;
    var o=s==="a"?"b":"a",ps=m["s"+s]||{},log=ps.log||[],res=m.winner===s?"V":m.winner==="draw"?"E":"Î";
    var paper=!!m.paper||log.some(function(x){return /^Corecție admin/.test(x.l||"")});
    G.push({n:m.n||0,res:res});vpF+=matchVP(m,s);vpA+=matchVP(m,o);
    var fo=(isCPMatch(m)&&cpFaction((m["s"+o]||{}).cpPatrolId))||(m["p"+o]||{}).army||"";
    if(fo){var fq=FAC[fo]||(FAC[fo]={n:fo,g:0,w:0,l:0,d:0});fq.g++;if(res==="V")fq.w++;else if(res==="Î")fq.l++;else fq.d++}
    var op=m[o]||"—",q=OPP[op]||(OPP[op]={n:op,g:0,w:0,l:0,d:0});q.g++;if(res==="V")q.w++;else if(res==="Î")q.l++;else q.d++;
    if(!paper){var by={};log.forEach(function(x){if((x.k==="pri"||x.k==="sec"||x.k==="cpvp")&&x.r>=1&&x.r<=5)by[x.r]=(by[x.r]||0)+(+x.v||0)});
      var last=Math.max.apply(null,[0].concat(log.map(function(x){return x.r||0})));for(var r=1;r<=Math.min(5,last);r++){pr[r]+=by[r]||0;prn[r]++}}
    log.forEach(function(x){
      if(x.k==="sec"&&x.l&&!/^Corecție/.test(x.l)){var c=SEC[x.l]||(SEC[x.l]={n:x.l,c:0,v:0});c.c++;c.v+=(+x.v||0)}
      if(x.k==="cp"&&x.v<0){cpSpent-=x.v;var m2=String(x.l||"").match(/^Stratagem[ăa]:\s*(.+)$/);if(m2){var t=STR[m2[1]]||(STR[m2[1]]={n:m2[1],c:0});t.c++}}
    });
  });
  if(!G.length){$("pst").innerHTML='<p class="empty">Încă niciun meci încheiat.</p>';return}
  G.sort(function(a,b){return b.n-a.n});
  var g=G.length,w=G.filter(function(x){return x.res==="V"}).length;
  var EN=(localStorage.getItem("jh-lang")||"en")!=="ro",LT=EN?{V:"W",E:"D","Î":"L"}:{V:"V",E:"E","Î":"Î"};
  var form=G.slice(0,5).map(function(x){return '<span class="pst-f r-'+(x.res==="V"?"w":x.res==="E"?"d":"l")+'" translate="no">'+LT[x.res]+'</span>'}).join("");
  var h='<div class="cpx-stats"><span><small>Meciuri</small><b>'+g+'</b></span><span><small>V%</small><b>'+Math.round(w*100/g)+'%</b></span><span><small>VP med.</small><b>'+(vpF/g).toFixed(0)+'</b></span><span><small>CP / meci</small><b>'+(cpSpent/g).toFixed(1)+'</b></span></div>';
  h+='<div class="pst-row"><small>Forma (ultimele '+Math.min(5,g)+', cel mai recent primul)</small><div class="pst-form">'+form+'</div></div>';
  var mx=Math.max.apply(null,[1].concat([1,2,3,4,5].map(function(r){return prn[r]?pr[r]/prn[r]:0})));
  if(prn[1])h+='<h3 class="pst-h">VP pe rundă (medie)</h3><div class="pst-bars">'+[1,2,3,4,5].map(function(r){var a=prn[r]?pr[r]/prn[r]:0;return '<div><i style="height:'+Math.round(a*100/mx)+'%"></i><b>'+(prn[r]?a.toFixed(1):"—")+'</b><small>R'+r+'</small></div>'}).join("")+'</div>';
  var sec=Object.keys(SEC).map(function(k){return SEC[k]}).sort(function(a,b){return b.c-a.c||b.v-a.v}).slice(0,5);
  if(sec.length)h+='<h3 class="pst-h">Secundarele tale de top</h3><div class="tblw"><table class="tbl"><tr><th>Secundar</th><th>De câte ori</th><th>VP med.</th></tr>'+sec.map(function(x){return '<tr><td>'+esc(x.n)+'</td><td>'+x.c+'</td><td>'+(x.v/x.c).toFixed(1)+'</td></tr>'}).join("")+'</table></div>';
  var st=Object.keys(STR).map(function(k){return STR[k]}).sort(function(a,b){return b.c-a.c}).slice(0,5);
  if(st.length)h+='<h3 class="pst-h">Stratagemele folosite cel mai des</h3><div class="pst-chips">'+st.map(function(x){return '<span>'+esc(x.n)+' <b>×'+x.c+'</b></span>'}).join("")+'</div>';
  var opp=Object.keys(OPP).map(function(k){return OPP[k]}).filter(function(x){return x.g>=2}).sort(function(a,b){return (a.w/a.g)-(b.w/b.g)||b.l-a.l})[0];
  if(opp&&opp.l>0)h+='<p class="pst-opp">Cel mai greu adversar: <b>'+esc(dn(opp.n))+'</b> · '+opp.w+'-'+opp.d+'-'+opp.l+' (V-E-Î)</p>';
  var fac=Object.keys(FAC).map(function(k){return FAC[k]}).sort(function(a,b){return b.g-a.g||(b.w/b.g)-(a.w/a.g)});
  if(fac.length)h+='<h3 class="pst-h">Contra facțiunilor</h3><div class="tblw"><table class="tbl"><tr><th>Facțiunea adversă</th><th>J</th><th>V-E-Î</th><th>V%</th></tr>'+fac.map(function(x){return '<tr><td>'+esc(x.n)+'</td><td>'+x.g+'</td><td>'+x.w+'-'+x.d+'-'+x.l+'</td><td>'+Math.round(x.w*100/x.g)+'%</td></tr>'}).join("")+'</table></div>';
  h+='<div class="legend">Din meciurile încheiate, toate tipurile. VP pe rundă nu include meciurile cu scor corectat de pe hârtie.</div>';
  $("pst").innerHTML=h;
}
/* nume afișat: 2–24 caractere, unic (nu poate fi numele altcuiva, nici username-ul altui jucător); gol = username */
/* exemplul din câmpul „Nume afișat”, după armata jucătorului */
var DN_EX={"Adepta Sororitas":"Canoness Seraphine","Adeptus Custodes":"Shield-Captain Aurex","Adeptus Mechanicus":"Magos Vex-Theta","Aeldari":"Farseer Ithrenil","Astra Militarum":"Commissar Vorne","Black Templars":"Castellan Ulric","Blood Angels":"Brother Sanguinor","Chaos Daemons":"Herald of Ruin","Chaos Knights":"Tyrant Malgrax","Chaos Space Marines":"Lord Vashtorr","Dark Angels":"Interrogator Azrel","Death Guard":"Plague Lord Morbus","Deathwatch":"Watch Captain Kael","Drukhari":"Archon Vyrael","Emperor's Children":"Lord Exquisite","Genestealer Cults":"Magus Xyrrath","Grey Knights":"Brother-Captain Aldric","Imperial Agents":"Inquisitor Hale","Imperial Knights":"Baron Valoran","Leagues of Votann":"Kâhl Grimbrak","Necrons":"Overlord Szarekh-Ra","Orks":"Warboss Grukk","Space Marines":"Brother-Sergeant Kael","Space Wolves":"Wolf Lord Ragnvald","T'au Empire":"Shas'O Vior'la","Thousand Sons":"Sorcerer Ahzeret","Tyranids":"Hive Mind Omega","World Eaters":"Skullhunter Khorvak","Iron Hands":"Iron Father Kardan","Imperial Fists":"Captain Dornas","Raven Guard":"Shadow Captain Corvan","Salamanders":"Brother Vulkhar","Ultramarines":"Captain Severus","White Scars":"Khan Jubal","Adeptus Titanicus":"Princeps Varn","Titanicus Traitoris":"Princeps Malveth"};
function dnEx(a){var p=(App.players||[]).filter(function(x){return x.name===App.me})[0];a=a||(p&&p.army)||"";var i=document.getElementById("dnIn");if(i)i.placeholder="ex: "+(DN_EX[a]||"Brother-Sergeant Kael")}
function dnInit(){
  if(App.isAdmin)return;
  var box=$("dnBox"),inp=$("dnIn"),st=$("dnSt");box.hidden=false;$("dnUser").textContent=App.me;
  var touched=false;inp.addEventListener("input",function(){touched=true;st.textContent=""});
  function fill(){if(!touched)inp.value=(App.DN||{})[App.me]||""}
  fill();dnEx();document.addEventListener("jh-names",fill);
  async function save(){
    var v=inp.value.replace(/\s+/g," ").trim(),k=v.toLowerCase();
    if(v&&v.length<2){st.textContent="Numele trebuie să aibă cel puțin 2 caractere.";return}
    if(v&&/[<>]/.test(v)){st.textContent="Numele nu poate conține < sau >.";return}
    var taken=v&&(App.players||[]).some(function(p){return p.name!==App.me&&(p.name.toLowerCase()===k||String((App.DN||{})[p.name]||"").toLowerCase()===k)});
    if(taken){st.textContent="Numele ăsta e deja folosit de alt jucător.";return}
    $("dnSave").disabled=true;
    try{await App.db.collection("players").doc(App.me).update({displayName:v});if(App.saved)App.saved();touched=false;inp.value=v;st.textContent=v?"Salvat. Ceilalți te văd acum ca „"+v+"”.":"Salvat. Se afișează username-ul."}
    catch(e){st.textContent=nice(e);if(App.saveFailed)App.saveFailed()}finally{$("dnSave").disabled=false}
  }
  $("dnSave").onclick=save;inp.addEventListener("keydown",function(e){if(e.key==="Enter")save()});
}
App.start(function(){
  dnInit();
  App.onPlayers=function(){draw.apply(this,arguments);if(!App.isAdmin)dnEx()};
  /* nume afișate schimbate: redesenează statisticile (numele adversarilor) */
  document.addEventListener("jh-names",function(){if(LAST_MS&&!App.isAdmin)drawMyStats(LAST_MS)});
  if(!App.isAdmin)App.watchMatches(function(ms){drawMyStats(ms);drawCPHistory(ms)});else{$("pst").innerHTML='<p class="empty">Contul de admin nu joacă meciuri.</p>';}if(App.isAdmin)$("pcp").innerHTML='<p class="empty">Contul de admin nu joacă meciuri.</p>';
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
      .then(function(){$("st").textContent="Salvat.";cur=null;if(App.saved)App.saved();}).catch(function(e){if(App.saveFailed)App.saveFailed();fail(e)});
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
/* preferința de animații (doar pe acest telefon); opțiunea activă e evidențiată */
(function(){
  var box=document.getElementById("animPref");if(!box)return;
  var cur=window.JH_ANIM_REDUCED?"reduced":"full";
  [].forEach.call(box.querySelectorAll("button[data-anim]"),function(b){
    var on=b.getAttribute("data-anim")===cur;b.classList.toggle("ghost",!on);b.setAttribute("aria-pressed",on?"true":"false");
    b.onclick=function(){if(!on)JH_setAnim(b.getAttribute("data-anim")==="reduced")};
  });
})();
