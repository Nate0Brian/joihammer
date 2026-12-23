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
    h+='<h3>Detașamente</h3><div class="cg-chips">'+dets.map(function(d){
      var pz=CG_PULSE&&CG_PULSE.n===d.n?' cg-pulse '+(CG_PULSE.on?'on':'off'):'';
      return '<label class="cg-chip'+pz+'"'+(pz?' data-dp="'+(CG_PULSE.on?'+':'−')+d.dp+' DP"':'')+'><input type="checkbox" data-d="'+esc(d.n)+'"'+(cur.dets.indexOf(d.n)>=0?' checked':'')+'><span><b>'+esc(d.n)+'</b><small>'+(d.fd?esc(d.fd):'FD neconfirmat')+(d.src!==cur.army?' · '+esc(d.src):'')+'</small></span><i>'+d.dp+' DP</i></label>';
    }).join("")+'</div>';
    var dp=dpOf(cur.army,cur.dets);
    h+='<div class="legend">Total detașamente: <b>'+dp+' DP</b> (2 DP la 1000 puncte, 3 DP la 2000 puncte).</div>';
    if(!fdo.length)h+='<div class="legend">Bifează cel puțin un detașament. Force Disposition-ul se alege doar dintre cele ale detașamentelor tale.</div>';
    else h+='<label class="opt">Force Disposition al armatei <select id="fd">'+fdo.map(function(f){return '<option'+(f===cur.fd?' selected':'')+'>'+esc(f)+'</option>'}).join("")+'</select></label>'+'<div class="legend">'+(fdo.length===1?'Din detașamentul ales.':'Alege unul dintre Force Disposition-urile detașamentelor tale.')+'</div>';
  }
  h+='<h3>Warlord</h3><label class="tf-l" for="warlordName">Numele Warlord-ului</label><input id="warlordName" type="text" maxlength="80" value="'+esc(cur.warlordName||'')+'" placeholder="ex: Captain Titus"><label class="opt"><input id="warlordExtraCP" type="checkbox"'+(cur.warlordExtraCP?' checked':'')+'> Warlord-ul meu acordă +1 CP la începutul Battle Round-ului</label>';
  h+='<p><button id="save">Salvează</button></p>';
  $("pf").innerHTML=h;CG_PULSE=null;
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
/* ===== Consola cogitator a profilului: data-slate sus + 5 module pe taburi (unul vizibil odată) ===== */
var CG_MODS={id:"Identitate",forte:"Forțe",misiuni:"Misiuni",arhive:"Arhive",relicvar:"Relicvar",sistem:"Sistem"};
function cgT(x){return window.JH_t?JH_t(x):x}
function cgReduced(){return !!window.JH_ANIM_REDUCED||(window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches)}
function cgShow(mod,anim){
  var tabs=document.querySelectorAll("#cgTabs [data-mod]"),ok=false;
  [].forEach.call(tabs,function(b){if(b.getAttribute("data-mod")===mod&&!b.hidden)ok=true});
  if(!ok)mod=App.isAdmin?"sistem":"forte";
  [].forEach.call(tabs,function(b){var on=b.getAttribute("data-mod")===mod;b.classList.toggle("on",on);b.setAttribute("aria-selected",on?"true":"false")});
  [].forEach.call(document.querySelectorAll(".cg-mod"),function(m){m.hidden=m.getAttribute("data-mod")!==mod});
  try{localStorage.setItem("jh-prof-mod",mod)}catch(e){}
  var boot=$("cgBoot"),scr=document.querySelector(".cg-screen");if(!boot||!scr)return;
  clearTimeout(cgShow.t);if(anim&&$("st"))$("st").textContent="";
  if(!anim||cgReduced()){boot.textContent="";scr.classList.remove("booting");return}
  var line="> "+cgT("accesare noosferă…")+" "+cgT("modul")+" "+cgT(CG_MODS[mod]).toUpperCase(),i=0,bin=cgBin(4);
  scr.classList.remove("booting");void scr.offsetWidth;scr.classList.add("booting");boot.innerHTML='<small></small><span></span><i class="cg-bar"><b></b></i>';
  var bs=boot.querySelector("small"),ls=boot.querySelector("span");bs.textContent=bin;
  (function tick(){ls.textContent=line.slice(0,i+=2)+"_";if(i%6===0)bs.textContent=cgBin(4);if(i<line.length)cgShow.t=setTimeout(tick,14);else cgShow.t=setTimeout(function(){scr.classList.remove("booting");boot.textContent=""},460)})();
}
var CG_PULSE=null;
function cgBin(n){var o=[];for(var k=0;k<n;k++){var b="";for(var j=0;j<8;j++)b+=Math.random()<.5?"0":"1";o.push(b)}return o.join(" ")}
/* ritul de trezire: o dată pe sesiune, la prima deschidere a profilului; atingerea îl sare */
function cgRite(){
  if(cgReduced())return;try{if(sessionStorage.getItem("jh-cg-rite"))return;sessionStorage.setItem("jh-cg-rite","1")}catch(e){}
  var cg=$("cg");if(!cg)return;
  var L=["+++ "+cgT("RITUL DE TREZIRE")+" +++","> "+cgT("invocare spirit-mașină…")+" OK","> "+cgBin(3),"> "+cgT("verificare sigilii de puritate…")+" OK","> "+cgT("autentificare")+": "+(App.me?dn(App.me):"—")+" … "+cgT("ACCEPTAT"),"+++ "+cgT("LAUDĂ OMNISSIAHULUI")+" +++"];
  var r=document.createElement("div");r.className="cg-rite";r.setAttribute("aria-hidden","true");r.innerHTML='<svg viewBox="0 0 64 64" class="cg-rgear"><use href="#cgGearPath"/><circle cx="32" cy="32" r="11" fill="#050a06" stroke="#7dff9e" stroke-width="2"/><circle cx="32" cy="32" r="4"/></svg><pre></pre>';
  cg.appendChild(r);cg.classList.add("riting");
  var pre=r.querySelector("pre"),li=0,ci=0,t;
  function end(){clearTimeout(t);if(!r.isConnected)return;r.classList.add("out");cg.classList.remove("riting");cg.classList.add("awake");setTimeout(function(){r.remove();cg.classList.remove("awake")},650)}
  r.addEventListener("click",end);
  (function tick(){
    if(li>=L.length){t=setTimeout(end,380);return}
    ci+=3;var done=L.slice(0,li).join("\n"),curL=L[li].slice(0,ci);
    pre.textContent=(done?done+"\n":"")+curL+"█";
    if(ci>=L[li].length){li++;ci=0;t=setTimeout(tick,90)}else t=setTimeout(tick,16);
  })();
}
var CG_LASTNAME=null;
function cgSlate(){
  var p=(App.players||[]).filter(function(x){return x.name===App.me})[0];
  var nm=App.me?dn(App.me):"…",el=$("cgName");
  if(CG_LASTNAME!==null&&CG_LASTNAME!==nm&&!cgReduced()){el.classList.remove("cg-glitch");void el.offsetWidth;el.classList.add("cg-glitch");el.setAttribute("data-t",nm)}
  CG_LASTNAME=nm;el.textContent=nm;if(window.JHH&&App.me&&!App.isAdmin)$("cgHer").innerHTML=JHH.of(App.me,58);
  $("cgArmy").textContent=App.isAdmin?cgT("Administrator al noosferei"):p&&p.army?[p.army,p.fd].filter(Boolean).join(" · ")+(p.warlordName?" · Warlord: "+p.warlordName:""):cgT("Nicio armată înregistrată");
}
function cgInit(){
  if(App.isAdmin){[].forEach.call(document.querySelectorAll('#cgTabs [data-mod="id"],#cgTabs [data-mod="relicvar"]'),function(t){t.hidden=true})}
  /* Relicvarul: relicvele capturate în Sector (calculate în js/sector.js, nimic de salvat) */
  if(!App.isAdmin&&window.JHS&&window.JHR)JHS.live(function(R,st){var b=$("relInv");if(b)b.innerHTML=JHR.invHtml(R,App.me,{st:st,self:true})});
  $("cgTabs").addEventListener("click",function(e){var b=e.target.closest("[data-mod]");if(b&&!b.classList.contains("on"))cgShow(b.getAttribute("data-mod"),true)});
  var m="id";try{m=localStorage.getItem("jh-prof-mod")||"id"}catch(e){}
  if(location.hash==="#relicvar")m="relicvar";
  cgShow(m,false);cgSlate();
  var scr=document.querySelector(".cg-screen");if(scr&&!cgReduced()){var bd=document.createElement("div");bd.className="cg-bin";bd.setAttribute("aria-hidden","true");var tx=[];for(var k=0;k<60;k++)tx.push(cgBin(3));bd.textContent=tx.join(" ");scr.insertBefore(bd,scr.firstChild)}
  cgRite();
  document.addEventListener("jh-names",cgSlate);
}
App.start(function(){
  cgInit();
  dnInit();
  App.onPlayers=function(){draw.apply(this,arguments);if(!App.isAdmin)dnEx();cgSlate();herDraw();legDraw();mentDraw()};
  ucPrefPaint();if(window.JHE)JHE.whenReady(mentDraw);
  if(!App.isAdmin&&window.JHL)JHL.ready(legDraw);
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
    if(d){CG_PULSE={n:d,on:t.checked};var i=cur.dets.indexOf(d);if(t.checked&&i<0)cur.dets.push(d);else if(!t.checked&&i>=0)cur.dets.splice(i,1);paint()}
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

/* Heraldica: editor în Identitate; se redesenează doar când se schimbă armata sau heraldica salvată (nu pierde selecția în curs) */
var HER_SIG=null;
function herDraw(){
  if(App.isAdmin||!window.JHH)return;
  var p=(App.players||[]).filter(function(x){return x.name===App.me})[0];if(!p)return;
  var sig=p.army+"|"+JSON.stringify(p.her||null);if(sig===HER_SIG)return;HER_SIG=sig;
  $("herBox").hidden=false;
  $("herArmy").textContent=p.army?"Culorile și simbolurile tradiționale ale armatei "+p.army+". Apar lângă numele tău în meciuri, în clasament, pe TV și în Codex.":"Alege întâi armata în Forțe. Până atunci porți heraldica Imperiului.";
  JHH.picker($("her"),p.army,p.her,function(h){App.db.collection("players").doc(App.me).update({her:h}).then(function(){if(App.saved)App.saved()}).catch(function(e){if(App.saveFailed)App.saveFailed();fail(e)})});
}

/* Arhive: rating ELO, onoruri și analiza cogitatorului (calculate din toate meciurile încheiate) */
function legDraw(){
  if(App.isAdmin||!window.JHL||!JHE.state().ready)return;
  $("legBox").hidden=false;
  $("pelo").innerHTML=JHL.eloCardHtml(App.me);
  $("phon").innerHTML=JHL.honoursHtml(App.me);
  $("pana").innerHTML=JHL.analysisHtml(App.me);
}

/* Mentor: jucătorul își alege singur mentorul (câmp în propriul document players/{u}); vede și cine l-a ales pe el */
function mentDraw(){
  if(App.isAdmin||!$("mentBox"))return;
  var me=(App.players||[]).filter(function(p){return p.name===App.me})[0];if(!me)return;
  $("mentBox").hidden=false;
  var apps=(App.players||[]).filter(function(p){return p.mentor===App.me}),g=function(u){return window.JHE&&JHE.state().ready?JHE.games(u):null};
  var cur=me.mentor||"";
  $("ment").innerHTML='<div class="ment-row">'+(cur?'<span class="ment-cur">'+(window.JHH?JHH.of(cur,34):"")+'<span><small>Mentorul tău</small><b>'+esc(dn(cur))+'</b></span></span>':'<span class="sub">Nu ai ales încă un mentor.</span>')
    +'<select id="mentSel" aria-label="Alege mentorul"><option value="">— fără mentor —</option>'+(App.players||[]).filter(function(p){return p.name!==App.me&&p.mentor!==App.me}).map(function(p){var n=g(p.name);return '<option value="'+esc(p.name)+'"'+(p.name===cur?" selected":"")+'>'+esc(dn(p.name))+(n!=null?" · "+n+(n===1?" bătălie":" bătălii"):"")+'</option>'}).join("")+'</select><button type="button" id="mentGo" class="sm">Salvează</button></div>'
    +(apps.length?'<div class="ment-apps"><small>Ucenicii tăi</small>'+apps.map(function(p){var n=g(p.name);return '<span>'+(window.JHH?JHH.of(p.name,26):"")+esc(dn(p.name))+(n!=null?' <small>'+(n>=3?'✓ ':'')+Math.min(n,3)+'/3 bătălii</small>':'')+'</span>'}).join("")+'</div>':'');
}
function ucPrefPaint(){var p=window.JHUcenic?JHUcenic.pref():null;try{p=localStorage.getItem("jh-ucenic")}catch(e){}p=p||"auto";[].forEach.call(document.querySelectorAll("#ucPref [data-uc]"),function(b){b.classList.toggle("on",b.getAttribute("data-uc")===p);b.classList.toggle("ghost",b.getAttribute("data-uc")!==p)})}
document.addEventListener("click",function(e){
  if(e.target.closest("#mentGo")){var v=$("mentSel").value;App.db.collection("players").doc(App.me).update({mentor:v}).then(function(){if(App.saved)App.saved()}).catch(function(x){if(App.saveFailed)App.saveFailed();fail(x)});return}
  var u=e.target.closest("#ucPref [data-uc]");if(u){var v2=u.getAttribute("data-uc");try{if(v2==="auto")localStorage.removeItem("jh-ucenic");else localStorage.setItem("jh-ucenic",v2)}catch(x){}ucPrefPaint();if(App.saved)App.saved()}
});
