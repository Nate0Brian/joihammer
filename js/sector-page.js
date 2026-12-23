/* sector.html: harta mare, detaliile sistemelor, știrile de pe front și panoul de administrare a sectorului. */
var SX={st:null,sel:null,ready:false};
function sxRef(){return App.db.collection("sector").doc("state")}
function sxR(){var s=JHE.state();return JHS.compute(s.matches,s.multi,SX.st)}
function sxWrite(o,merge){return sxRef().set(o,{merge:merge!==false}).then(function(){if(App.saved)App.saved()}).catch(function(e){if(App.saveFailed)App.saveFailed();fail(e)})}
function sxRender(){
  if(!SX.ready)return;
  var R=sxR(),st=SX.st||{},S=SX.sel&&JHS.BY[SX.sel];
  var h='<div class="sx-head"><div><h1 class="sx-h1">'+esc(st.name||"Sectorul JoiHammer")+'</h1><small>Sezonul '+(st.season||1)+' · '+Object.keys(R.own).length+' din '+R.total+' sisteme cucerite</small></div></div>'
    +'<p class="sub">Fiecare bătălie câștigată (amical, turneu, Combat Patrol sau cu mai mulți jucători) cucerește un sistem de la cel învins, întâi pe linia frontului. Remizele nu schimbă nimic. Atinge un sistem ca să vezi cine îl stăpânește.</p>'
    +'<div class="sx-layout"><div class="sx-mapw">'+JHS.mapSvg(R,{sel:SX.sel,title:st.name,intro:!SX.drawn})+'</div><p class="sx-swipe">← Glisează harta →</p><aside class="sx-side">';
  if(S){var o=R.own[S.id],hist=R.news.filter(function(e){return e.sys===S.id&&!e.ev&&!e.rel});
    h+='<div class="sx-info" key="'+S.id+'"><small>'+esc(S.k)+'</small><b>'+esc(S.n)+'</b>'+(o?'<span class="sx-ow">'+(window.JHH?JHH.of(o,36):"")+'<span>Stăpânit de <b>'+esc(dn(o))+'</b><small>din '+JHS.ago(R.since[S.id])+'</small></span></span>':'<span class="sx-ow free">Sistem liber, așteaptă un cuceritor.</span>')
      +(R.fx.storm[S.id]?'<p class="sx-evs storm">🌀 Izolat de o furtună warp până pe <b>'+JHS.dshort(R.fx.storm[S.id])+'</b>. Nu poate fi cucerit.</p>':'')
      +(R.fx.xenos[S.id]?'<p class="sx-evs xen">👾 Ocupat de xenos. Prima victorie îl eliberează.</p>':'')
      +(R.fx.prize[S.id]&&JHR.BY[R.fx.prize[S.id]]?'<p class="sx-evs prize">'+JHR.icon(R.fx.prize[S.id],30)+'<span>Aici se află relicva <b>'+esc(JHR.BY[R.fx.prize[S.id]].n)+'</b>.</span></p>':'')
      +(hist.length?'<div class="sx-hist"><small>Istoric</small>'+hist.slice(0,5).map(function(e){return '<div>'+(e.w?esc(dn(e.w)):"liber")+' <small>'+JHS.ago(e.t)+'</small></div>'}).join("")+'</div>':'')
      +(App.isAdmin?'<div class="sx-adm1"><label class="tf-l" for="sxOwn">Schimbă stăpânul (admin)</label><select id="sxOwn"><option value="">— liber —</option>'+(App.players||[]).map(function(p){return '<option value="'+esc(p.name)+'"'+(p.name===o?" selected":"")+'>'+esc(dn(p.name))+'</option>'}).join("")+'</select><button type="button" class="sm" id="sxOwnGo">Aplică</button></div>':'')
      +'<button type="button" class="sm ghost" id="sxClose">Închide</button></div>';}
  h+='<h2>Stăpânii sectorului</h2>'+JHS.legendHtml(R)+'</aside></div>';
  h+=sxEventsHtml(R,st);
  h+='<h2>Știri de pe front</h2>'+JHS.newsHtml(R,18,true);
  h+=sxRelicsHtml(R);
  var past=(st.history||[]).slice().reverse();
  if(past.length)h+='<h2>Sezoanele trecute</h2><div class="sx-past">'+past.map(function(s){var w=(s.rank||[])[0];return '<div class="sx-ps"><b>Sezonul '+s.season+'</b>'+(w?'<span>'+(window.JHH?JHH.of(w.u,24):"")+'👑 '+esc(dn(w.u))+' · '+w.n+' sisteme</span>':'<span>fără cuceritor</span>')+'</div>'}).join("")+'</div>';
  if(App.isAdmin)h+=sxAdminHtml(R,st);
  SX.drawn=true;var mw=document.querySelector(".sx-mapw"),sl=mw?mw.scrollLeft:null;$("sx").innerHTML=h;mw=document.querySelector(".sx-mapw");if(mw){if(sl!==null)mw.scrollLeft=sl;else mw.scrollLeft=(mw.scrollWidth-mw.clientWidth)/2}
}
/* ce e în desfășurare acum + când vine următorul eveniment */
function sxEventsHtml(R,st){
  var act=R.ev.filter(function(e){return !e.done}).reverse(),h='<h2>Evenimente în curs</h2>';
  h+=act.length?'<div class="sx-evg">'+act.map(function(e,i){var I=JHS.evInfo(e);return '<article class="sx-evc t-'+e.type+'" data-ev="'+e.id+'" tabindex="0" role="button" style="--i:'+i+'"><span class="sx-evci" aria-hidden="true">'+(I.relic?JHR.icon(I.relic,46):I.ic)+'</span><div><b>'+I.title+'</b><p>'+I.lines[0]+'</p>'+(I.res?'<p class="sx-evr">'+I.res+'</p>':(I.lines[1]?'<p class="sx-evr">'+(e.type==="storm"?I.lines[1]:I.lines[2]||I.lines[1])+'</p>':''))+'</div></article>'}).join("")+'</div>'
    :'<p class="empty">Sectorul e liniștit acum.</p>';
  h+='<p class="legend sx-evn">'+(R.mode==="off"?'Evenimentele sunt oprite de admin.':R.next?'Următorul eveniment poate veni pe <b>'+JHS.dshort(R.next)+'</b>, dacă se joacă măcar o bătălie până atunci.':'')+'</p>';
  return h;
}
/* toate relicvele capturate până acum și stăpânii lor */
function sxRelicsHtml(R){
  var L=R.relics.slice().reverse(),h='<h2>Relicvele sectorului</h2><p class="legend">Capturate <b>'+L.length+'</b> din '+JHR.CAT.length+'. O relicvă are un singur stăpân, pentru totdeauna.</p>';
  if(!L.length)return h+'<p class="empty">Nicio relicvă capturată încă.</p>';
  return h+'<div class="sx-relg">'+L.map(function(o,i){var r=JHR.BY[o.id];return '<a class="sx-relc rl-'+r.r+'" href="players.html?u='+encodeURIComponent(o.u)+'" style="--i:'+Math.min(i,16)+'">'+JHR.icon(o.id,44)+'<span><b>'+esc(r.n)+'</b><small>'+(window.JHH?JHH.of(o.u,18):'')+esc(dn(o.u))+' · '+JHR.date(o.t)+'</small></span></a>'}).join("")+'</div>';
}
function sxAdminHtml(R,st){
  var ign=st.ignore||[],ov=st.overrides||[],caps=R.news.filter(function(e){return e.mid}).slice(0,10);
  return '<section class="sx-admin"><h2>⚙ Administrarea sectorului</h2>'
    +'<div class="sx-ar"><label class="tf-l" for="sxName">Numele sectorului</label><div class="dn-row"><input id="sxName" maxlength="40" value="'+esc(st.name||"Sectorul JoiHammer")+'"><button type="button" id="sxNameGo">Salvează</button></div></div>'
    +'<div class="sx-ar"><b>Sezon nou</b><p class="legend">Toate sistemele devin libere; clasamentul sezonului '+(st.season||1)+' se păstrează în „Sezoanele trecute”. Meciurile vechi rămân în ELO și statistici.</p><button type="button" class="ghost" id="sxReset">🔄 Pornește sezonul '+((st.season||1)+1)+'</button></div>'
    +'<div class="sx-ar"><b>Corectează o cucerire</b><p class="legend">Un rezultat greșit? Ignoră meciul pentru sector (nu se schimbă nimic în meci sau în ELO). Pentru un sistem anume, atinge-l pe hartă și schimbă-i stăpânul.</p>'
    +(caps.length?caps.map(function(e){return '<div class="sx-cap"><span>'+esc(dn(e.w))+' → <b>'+esc(JHS.BY[e.sys].n)+'</b> <small>'+JHS.ago(e.t)+'</small></span><button type="button" class="sm ghost" data-ign="'+esc(e.mid)+'">Ignoră meciul</button></div>'}).join(""):'<p class="empty">Nicio cucerire în sezonul curent.</p>')
    +(ign.length?'<div class="sx-ign"><small>Meciuri ignorate: '+ign.length+'</small><button type="button" class="sm ghost" id="sxUnign">Reactivează-le pe toate</button></div>':'')
    +(ov.length?'<div class="sx-ign"><small>Modificări manuale: '+ov.length+'</small><button type="button" class="sm ghost" id="sxUndoOv">Anulează ultima modificare manuală</button></div>':'')
    +'</div>'
    +sxEvAdminHtml(R,st)+'</section>';
}
function sxEvAdminHtml(R,st){
  var fx=st.relFx||{},last=R.ev.slice(-8).reverse();
  var h='<div class="sx-ar"><b>Evenimentele sectorului</b><p class="legend">Cât de des apare un eveniment. Săptămânile în care nu se joacă nimic nu aduc evenimente. Schimbarea se aplică de acum înainte.</p>'
    +'<div class="dn-row"><select id="sxEvMode" aria-label="Ritmul evenimentelor">'+Object.keys(JHS.EV_MODES).map(function(k){return '<option value="'+k+'"'+(k===R.mode?' selected':'')+'>'+JHS.EV_MODES[k]+'</option>'}).join("")+'</select><button type="button" id="sxEvModeGo">Salvează</button></div></div>'
    +'<div class="sx-ar"><b>Declanșează un eveniment acum</b><p class="legend">Apare imediat la toți jucătorii, cu briefing. Dacă tipul ales nu se poate întâmpla acum (de exemplu nu există niciun sistem liber), se alege altul.</p>'
    +'<div class="dn-row"><select id="sxEvType" aria-label="Tipul evenimentului"><option value="any">La întâmplare</option>'+Object.keys(JHS.EV_TYPES).map(function(k){return '<option value="'+k+'">'+JHS.EV_TYPES[k][1]+'</option>'}).join("")+'</select><button type="button" id="sxEvGo">Declanșează</button></div></div>'
    +'<div class="sx-ar"><b>Ultimele evenimente</b>'+(last.length?last.map(function(e){var I=JHS.evInfo(e);return '<div class="sx-cap"><span>'+I.ic+' <b>'+I.title+'</b> <small>'+JHS.dshort(e.t)+(e.forced?'<span> · manual</span>':'')+(e.done?'':'<span> · în curs</span>')+'</small></span><button type="button" class="sm ghost" data-evdel="'+e.t+'">Anulează</button></div>'}).join(""):'<p class="empty">Niciun eveniment în sezonul curent.</p>')
    +((st.evSkip||[]).length?'<div class="sx-ign"><small>Evenimente anulate: '+st.evSkip.length+'</small><button type="button" class="sm ghost" id="sxEvUnskip">Reactivează-le pe toate</button></div>':'')+'</div>'
    +'<div class="sx-ar"><b>Efectele relicvelor</b><p class="legend">Implicit, relicvele sunt trofee de colecție, fără efect în joc. Dacă vrei, scrie pentru fiecare ce face la masă (de exemplu „+1 CP la începutul bătăliei”). Textul apare pe relicvă, iar aplicarea lui rămâne între jucători.</p>'
    +'<label class="sx-chk"><input type="checkbox" id="sxFxOn"'+(fx.on?' checked':'')+'> Relicvele au efecte în joc</label>'
    +'<details class="sx-fxd"><summary>Scrie efectele ('+Object.keys(fx.t||{}).filter(function(k){return (fx.t||{})[k]}).length+' completate din '+JHR.CAT.length+')</summary><div class="sx-fxl">'
    +JHR.CAT.map(function(r){return '<label class="sx-fxr">'+JHR.icon(r.id,30)+'<span>'+esc(r.n)+'</span><input data-fx="'+r.id+'" maxlength="90" value="'+esc((fx.t||{})[r.id]||"")+'" placeholder="fără efect"></label>'}).join("")+'</div></details>'
    +'<button type="button" id="sxFxGo">Salvează efectele</button></div>';
  return h;
}
App.start(function(){
  document.addEventListener("click",function(e){
    var s=e.target.closest("[data-sys]");if(s){SX.sel=s.getAttribute("data-sys");sxRender();var i=document.querySelector(".sx-info");if(i&&window.innerWidth<900)i.scrollIntoView({behavior:"smooth",block:"nearest"});return}
    if(e.target.closest("#sxClose")){SX.sel=null;sxRender();return}
    if(!App.isAdmin)return;
    var st=SX.st||{};
    if(e.target.closest("#sxOwnGo")){var o=$("sxOwn").value||null,ov=(st.overrides||[]).concat([{t:Date.now(),sys:SX.sel,owner:o}]);sxWrite({overrides:ov});return}
    if(e.target.closest("#sxNameGo")){var n=$("sxName").value.replace(/\s+/g," ").trim();sxWrite({name:n||"Sectorul JoiHammer"});return}
    if(e.target.closest("#sxReset")){var R=sxR(),season=st.season||1;if(!confirm("Pornești sezonul "+(season+1)+"? Toate sistemele devin libere."))return;
      sxWrite({season:season+1,seasonStart:Date.now(),overrides:[],ignore:[],evForce:[],evSkip:[],relicLog:R.relics.map(function(o){return {id:o.id,u:o.u,t:o.t,sys:o.sys||null,how:o.how||null,season:o.season||season}}),history:(st.history||[]).concat([{season:season,end:Date.now(),rank:R.rank.slice(0,3).map(function(u){return {u:u,n:R.cnt[u]}})}])});return}
    var ig=e.target.closest("[data-ign]");if(ig){sxWrite({ignore:(st.ignore||[]).concat([ig.getAttribute("data-ign")])});return}
    if(e.target.closest("#sxUnign")){sxWrite({ignore:[]});return}
    if(e.target.closest("#sxUndoOv")){sxWrite({overrides:(st.overrides||[]).slice(0,-1)});return}
    if(e.target.closest("#sxEvModeGo")){var md=$("sxEvMode").value;if(JHS.EV_MODES[md])sxWrite({evSegs:(st.evSegs||[]).concat([{t:Date.now(),mode:md}])});return}
    if(e.target.closest("#sxEvGo")){if(!confirm("Declanșezi un eveniment acum? Îl vede toată lumea."))return;sxWrite({evForce:(st.evForce||[]).concat([{t:Date.now(),type:$("sxEvType").value}])});return}
    var ed=e.target.closest("[data-evdel]");if(ed){var et=Number(ed.getAttribute("data-evdel"));if(!confirm("Anulezi evenimentul? Dispare de pe hartă, iar o relicvă câștigată prin el se întoarce în catalog."))return;
      var forced=(st.evForce||[]).some(function(f){return Number(f.t)===et});sxWrite(forced?{evForce:(st.evForce||[]).filter(function(f){return Number(f.t)!==et})}:{evSkip:(st.evSkip||[]).concat([et])});return}
    if(e.target.closest("#sxEvUnskip")){sxWrite({evSkip:[]});return}
    if(e.target.closest("#sxFxGo")){var tx={};[].forEach.call(document.querySelectorAll("[data-fx]"),function(i){var v=i.value.replace(/\s+/g," ").trim();if(v)tx[i.getAttribute("data-fx")]=v});sxRef().set({relFx:{on:$("sxFxOn").checked,t:tx}},{mergeFields:["relFx"]}).then(function(){if(App.saved)App.saved()}).catch(function(er){if(App.saveFailed)App.saveFailed();fail(er)});return}
  });
  document.addEventListener("keydown",function(e){if((e.key==="Enter"||e.key===" ")&&e.target.closest&&e.target.closest("[data-sys]")){e.preventDefault();e.target.closest("[data-sys]").dispatchEvent(new MouseEvent("click",{bubbles:true}))}});
  document.addEventListener("jh-names",sxRender);App.onPlayers=sxRender;
  sxRef().onSnapshot(function(d){SX.st=d.exists?d.data():{};sxRender()},function(){SX.st={};sxRender()});
  JHE.whenReady(function(){SX.ready=true;sxRender()});
  if(window.JHSB)JHSB.start();
});
