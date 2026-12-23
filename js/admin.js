/* admin.html: dashboardul adminului. Tab-uri: Privire de ansamblu, Meciuri, Jucători, Competiții, Comunitate.
   Doar adminii ajung aici (ceilalți sunt trimiși pe Home); regulile Firestore permit oricum scrierile de aici doar adminilor. */
var sec,ADMINS=[];
var AD={tab:"ov",M:{},X:{},T:{},C:[],MOTM:{},ST:null,ver:"",sel:{},f:{q:"",st:"all",ty:"all",p:""}};
/* ---------- conturi (neschimbat față de pagina veche) ---------- */
/* asAdmin: cont de admin suplimentar (arbitru). Nu primește profil de jucător; dreptul de admin vine din admins/{email}.
   La resetarea parolei se creează un cont Firebase nou (email cu .v+1), deci documentul admins se mută pe emailul nou. */
async function makeAccount(u,p,reset,asAdmin){
  var db=App.db,d=await db.collection("logins").doc(u).get(),old=d.exists?d.data():null,v=old?(old.v||1)+1:1;
  if(old&&!reset)throw {message:"Userul există deja. Folosește „Resetează parola”."};
  if(old)asAdmin=!!old.admin;
  if(!old&&asAdmin){var pd=await db.collection("players").doc(u).get();if(pd.exists)throw {message:"Există deja un jucător cu acest nume. Alege alt username pentru admin."}}
  if(!sec)sec=firebase.initializeApp(CFG,"sec");
  var email=u+"."+v+DOM,sa=sec.auth();
  await sa.createUserWithEmailAndPassword(email,p);await sa.signOut();
  if(asAdmin){
    await db.collection("admins").doc(email).set({u:u});
    if(old&&old.email&&old.email!==email)await db.collection("admins").doc(old.email).delete();
    await db.collection("logins").doc(u).set({email:email,v:v,admin:true});
  }else{
    await db.collection("logins").doc(u).set({email:email,v:v});
    if(!old)await db.collection("players").doc(u).set({army:"",det:"",fd:FDS[0]});
  }
}
async function removeAdmin(u){
  if(u===App.me){alert("Nu îți poți șterge propriul cont de admin.");return}
  if(!confirm("Ștergi adminul "+u+"? Nu se va mai putea loga și pierde drepturile de admin."))return;
  try{
    /* emailul se citește proaspăt: după o resetare de parolă lista din pagină poate avea emailul vechi */
    var d=await App.db.collection("logins").doc(u).get(),email=d.exists?(d.data()||{}).email:"";
    var b=App.db.batch();
    if(email)b.delete(App.db.collection("admins").doc(email));
    b.delete(App.db.collection("logins").doc(u));
    await b.commit();
    adToast("Adminul "+u+" a fost șters.");
    loadAdmins();
  }catch(e){alert(nice(e))}
}
async function removeUser(p){
  var db=App.db,mq=db.collection("matches"),docs={};
  try{
    var s1=await mq.where("a","==",p).get(),s2=await mq.where("b","==",p).get();
    [s1,s2].forEach(function(s){s.docs.forEach(function(d){docs[d.id]=d})});
    var open=Object.keys(docs).filter(function(id){return ["invited","active","confirm"].indexOf(docs[id].data().status)>=0});
    var tw=open.filter(function(id){return docs[id].data().type==="tournament"&&docs[id].data().status!=="invited"}).length;
    if(!confirm("Ștergi jucătorul "+p+"? Nu se va mai putea loga.\n\nSe închid automat "+open.length+" meciuri deschise: meciurile de turneu ("+tw+") se dau câștigate adversarului (neprezentare), restul se anulează. Scorurile deja încheiate rămân."))return;
    var tids={},ops=[];
    open.forEach(function(id){
      var m=docs[id].data(),ref=mq.doc(id);
      if(m.status!=="invited"&&m.type==="tournament"){ops.push({type:"update",ref:ref,data:{status:"done",winner:m.a===p?"b":"a",wo:true,pw:null,pBy:null}});if(m.tid)tids[m.tid]=1}
      else ops.push({type:"update",ref:ref,data:{status:"cancelled"}});
    });
    var ts=await db.collection("tournaments").get();
    ts.docs.forEach(function(d){var t=d.data();if(t.status!=="done"&&t.players.indexOf(p)>=0){ops.push({type:"update",ref:d.ref,data:{out:firebase.firestore.FieldValue.arrayUnion(p)}});tids[d.id]=1}});
    ops.push({type:"delete",ref:db.collection("logins").doc(p)});
    ops.push({type:"delete",ref:db.collection("players").doc(p)});
    await adBatch(ops);
    for(var tid in tids){try{await Tourney.tryAdvance(tid)}catch(e){fail(e)}}
    adToast("Jucătorul "+p+" a fost șters; "+open.length+" meciuri închise.");
  }catch(e){alert(nice(e))}
}
async function loadAdmins(){
  try{
    var s=await App.db.collection("logins").where("admin","==",true).get();
    ADMINS=s.docs.map(function(d){return {u:d.id,email:(d.data()||{}).email||""}}).sort(function(a,b){return a.u<b.u?-1:1});
  }catch(e){ADMINS=[];failAt("logins — lista adminilor",e)}
  adRender();
}
/* ---------- utilitare ---------- */
async function adBatch(ops){
  while(ops.length){var b=App.db.batch(),part=ops.splice(0,400);
    part.forEach(function(op){if(op.type==="delete")b.delete(op.ref);else b.update(op.ref,op.data)});await b.commit()}
}
function adToast(t){var el=$("adToast");if(!el)return;el.textContent=t;el.classList.remove("on");void el.offsetWidth;el.classList.add("on");clearTimeout(adToast.k);adToast.k=setTimeout(function(){el.classList.remove("on")},3500)}
function adT(m){return Number(m.doneAt||m.n||m.created||0)}
function adAgo(t){if(!t)return "—";var s=(Date.now()-t)/1000;if(s<3600)return "acum "+Math.max(1,Math.round(s/60))+" min";if(s<86400)return "acum "+Math.round(s/3600)+" h";var d=Math.round(s/86400);return d===1?"ieri":"acum "+d+" zile"}
var AD_TY={friendly:"Amical","combat-patrol":"Combat Patrol",tournament:"Turneu",campaign:"Campanie",multi:"3–4 jucători"};
var AD_ST={invited:"Invitație",active:"În desfășurare",confirm:"La confirmare",done:"Încheiat",declined:"Refuzat",cancelled:"Anulat",campaign_locked:"Blocat"};
var AD_OPEN=["invited","active","confirm"];
/* toate meciurile într-o singură listă: meciuri 1v1 + bătălii cu mai mulți jucători */
function adAll(){
  var L=[];
  Object.keys(AD.M).forEach(function(id){var m=AD.M[id],va=null,vb=null;try{va=matchVP(m,"a");vb=matchVP(m,"b")}catch(e){}
    L.push({id:id,k:"m",m:m,ty:AD_TY[m.type]?m.type:"friendly",st:m.status,ps:[m.a,m.b].filter(Boolean),t:adT(m),sc:["done","confirm","active"].indexOf(m.status)>=0&&va!=null?va+" – "+vb:"",
      win:m.status==="done"?(m.winner==="a"?m.a:m.winner==="b"?m.b:m.winner==="draw"?"draw":null):null,wo:!!m.wo,tid:m.tid||null})});
  Object.keys(AD.X).forEach(function(id){var m=AD.X[id];L.push({id:id,k:"x",m:m,ty:"multi",st:m.status,ps:m.players||[],t:adT(m),sc:"",win:m.status==="done"&&m.winner&&m.winner!=="draw"?(m.mode==="teams"?null:m.winner):null})});
  return L.sort(function(a,b){return b.t-a.t});
}
function adHref(it){return it.k==="x"?"multi.html#"+it.id:"match.html?id="+encodeURIComponent(it.id)}
function adNames(ps){return ps.map(function(u){return esc(dn(u))}).join(" <i>vs</i> ")}
/* ce cere atenția adminului */
function adAttention(L){
  var now=Date.now(),D=864e5,out=[];
  L.forEach(function(it){var age=now-Number(it.m.n||it.t||now);
    if(it.st==="confirm"&&age>D)out.push({it:it,why:"Scor propus, neconfirmat",lvl:"warn"});
    else if(it.st==="active"&&age>3*D&&it.ty!=="campaign")out.push({it:it,why:"În desfășurare de "+Math.round(age/D)+" zile",lvl:"warn"});
    else if(it.st==="invited"&&age>7*D)out.push({it:it,why:"Invitație fără răspuns de "+Math.round(age/D)+" zile",lvl:"info"});
    else if(it.k==="m"&&it.tid&&!AD.T[it.tid])out.push({it:it,why:"Turneul lui nu mai există",lvl:"info"});
  });
  return out;
}
/* ---------- randare ---------- */
var AD_TABS=[["ov","📊","Privire de ansamblu"],["mt","⚔️","Meciuri"],["pl","👥","Jucători"],["cp","🏆","Competiții"],["cm","🌌","Comunitate"]];
function adRender(){
  if(!$("ad"))return;
  var ae=document.activeElement,keepId=ae&&ae.id&&/^(nu|np)$/.test(ae.id)?ae.id:null;if(keepId)return; /* nu redesena peste formularul de cont în timp ce scrii */
  var L=adAll(),att=adAttention(L),y=window.scrollY,first=!$("ad").firstChild;
  var nav='<nav class="ad-tabs" role="tablist">'+AD_TABS.map(function(t){return '<button type="button" role="tab" data-tab="'+t[0]+'" class="'+(AD.tab===t[0]?"on":"")+'" aria-selected="'+(AD.tab===t[0])+'"><span aria-hidden="true">'+t[1]+'</span><b>'+t[2]+'</b>'+(t[0]==="ov"&&att.length?'<em>'+att.length+'</em>':'')+'</button>'}).join("")+'</nav>';
  var body=AD.tab==="mt"?adMatches(L):AD.tab==="pl"?adPlayers(L):AD.tab==="cp"?adComp(L):AD.tab==="cm"?adComm():adOverview(L,att);
  var anim=AD.lastTab!==AD.tab;AD.lastTab=AD.tab;
  $("ad").innerHTML=nav+'<div class="ad-body'+(anim?" in":"")+'">'+body+'</div>';
  if(!first)window.scrollTo(0,y);
  var q=$("adQ");if(q&&AD.focusQ){q.focus();q.setSelectionRange(q.value.length,q.value.length);AD.focusQ=false}
}
function adTile(ic,n,l,sub,tab,i){return '<button type="button" class="ad-tile" data-tab="'+tab+'" style="--i:'+i+'"><span class="ad-ti" aria-hidden="true">'+ic+'</span><b>'+n+'</b><small>'+l+'</small>'+(sub?'<em>'+sub+'</em>':'')+'</button>'}
function adOverview(L,att){
  var c=function(f){return L.filter(f).length},open=c(function(x){return AD_OPEN.indexOf(x.st)>=0}),done=c(function(x){return x.st==="done"});
  var T=Object.keys(AD.T).map(function(k){return AD.T[k]}),ta=T.filter(function(t){return t.status!=="done"}).length;
  var week=c(function(x){return x.st==="done"&&Date.now()-x.t<7*864e5});
  var h='<div class="ad-tiles">'+adTile("👥",(App.players||[]).length,"jucători",(ADMINS.length+1)+" admini","pl",0)+adTile("⚔️",open,"meciuri deschise",c(function(x){return x.st==="confirm"})+" la confirmare","mt",1)+adTile("✅",done,"meciuri încheiate",week+" în ultimele 7 zile","mt",2)+adTile("🏆",ta,"turnee în curs",T.length+" în total","cp",3)+adTile("🗺️",AD.C.filter(function(x){return x.status==="active"}).length,"campanii active",AD.C.length+" în total","cp",4)+'</div>';
  h+='<section class="ad-card"><h2>⚠ Necesită atenție'+(att.length?' <span class="ad-pill warn">'+att.length+'</span>':'')+'</h2>'+(att.length?'<div class="ad-list">'+att.slice(0,12).map(function(a,i){return adRow(a.it,{why:a.why,lvl:a.lvl,i:i})}).join("")+'</div>':'<p class="ad-ok">✓ Totul e în ordine. Niciun meci blocat, nicio confirmare uitată.</p>')+'</section>';
  h+='<div class="ad-two"><section class="ad-card"><h2>Activitate recentă</h2><div class="ad-list">'+L.slice(0,8).map(function(it,i){return adRow(it,{i:i,mini:true})}).join("")+'</div><button type="button" class="ghost sm ad-all" data-tab="mt">Toate meciurile →</button></section>';
  h+='<section class="ad-card"><h2>Scurtături</h2><div class="ad-links">'
    +'<a href="tournaments.html"><span aria-hidden="true">🏆</span><b>Turnee</b><small>Creează, pornește, retrage jucători</small></a>'
    +'<a href="dominatus.html"><span aria-hidden="true">🗺️</span><b>Dominatus</b><small>Campanii, faze, recompense</small></a>'
    +'<a href="sector.html"><span aria-hidden="true">🌌</span><b>Sector</b><small>Sezon, evenimente, relicve</small></a>'
    +'<a href="tv.html"><span aria-hidden="true">📺</span><b>Ecran TV</b><small>Clasament pe televizor</small></a>'
    +'<button type="button" data-tab="pl"><span aria-hidden="true">👤</span><b>Cont nou</b><small>Jucător sau admin</small></button>'
    +'<a href="ghid.html"><span aria-hidden="true">📖</span><b>Ghidul aplicației</b><small>Ce poate JoiHammer</small></a>'
    +'</div>'+(AD.ver?'<p class="ad-ver">Versiunea aplicației: <b>'+esc(AD.ver)+'</b></p>':'')+'</section></div>';
  return h;
}
/* un rând de meci, cu acțiuni */
function adRow(it,o){
  o=o||{};var key=it.k+":"+it.id,canDel=adCanDelete(it),open=AD_OPEN.indexOf(it.st)>=0&&canDel.ok;
  return '<div class="ad-row'+(o.lvl?" "+o.lvl:"")+(AD.sel[key]?" sel":"")+'" style="--i:'+(o.i||0)+'">'
    +(o.check?'<label class="ad-ck"><input type="checkbox" data-sel="'+esc(key)+'"'+(AD.sel[key]?" checked":"")+(canDel.ok?"":" disabled")+' aria-label="Selectează meciul"></label>':'')
    +'<a class="ad-rm" href="'+adHref(it)+'"><span class="ad-ty t-'+it.ty+'">'+AD_TY[it.ty]+'</span><b>'+adNames(it.ps)+'</b>'
    +'<small><span class="ad-st s-'+it.st+'">'+(AD_ST[it.st]||esc(it.st||""))+'</span>'+(it.sc?' · '+it.sc:'')+(it.win?' · '+(it.win==="draw"?"remiză":"🏆 "+esc(dn(it.win))):'')+(it.wo?' · neprezentare':'')+' · <span>'+adAgo(it.t)+'</span>'+(it.tid&&AD.T[it.tid]?' · '+esc(AD.T[it.tid].name||""):'')+'</small>'
    +(o.why?'<em>'+esc(o.why)+'</em>':'')+'</a>'
    +(o.mini?'':'<div class="ad-act">'+(open?'<button type="button" class="sm ghost" data-cancel="'+esc(key)+'">Anulează</button>':'')+(canDel.ok?'<button type="button" class="sm ghost danger" data-del="'+esc(key)+'">🗑 Șterge</button>':'<span class="ad-lock" title="'+esc(canDel.why)+'">🔒 în turneu</span>')+'</div>')+'</div>';
}
/* meciurile de turneu (cât timp turneul există) se șterg doar odată cu turneul, altfel s-ar strica tabloul */
function adCanDelete(it){if(it.k==="m"&&it.tid&&AD.T[it.tid])return {ok:false,why:"Face parte din turneul „"+(AD.T[it.tid].name||"")+"”. Șterge turneul din tab-ul Competiții."};return {ok:true}}
function adFilter(L){
  var f=AD.f,q=f.q.trim().toLowerCase();
  return L.filter(function(it){
    if(f.st==="open"&&AD_OPEN.indexOf(it.st)<0)return false;
    if(f.st!=="all"&&f.st!=="open"&&it.st!==f.st)return false;
    if(f.ty!=="all"&&it.ty!==f.ty)return false;
    if(f.p&&it.ps.indexOf(f.p)<0)return false;
    if(q&&!(it.ps.map(function(u){return u+" "+dn(u)}).join(" ").toLowerCase().indexOf(q)>=0||it.id.toLowerCase().indexOf(q)>=0))return false;
    return true;
  });
}
function adMatches(L){
  var F=adFilter(L),f=AD.f,nSel=Object.keys(AD.sel).length,lim=AD.lim||60;
  var opt=function(v,l,cur){return '<option value="'+v+'"'+(v===cur?" selected":"")+'>'+l+'</option>'};
  return '<section class="ad-card"><div class="ad-filters"><input id="adQ" type="search" placeholder="Caută jucător sau ID meci" value="'+esc(f.q)+'" aria-label="Caută">'
    +'<select id="adSt" aria-label="Stare">'+opt("all","Toate stările",f.st)+opt("open","Deschise",f.st)+Object.keys(AD_ST).map(function(k){return opt(k,AD_ST[k],f.st)}).join("")+'</select>'
    +'<select id="adTy" aria-label="Tip">'+opt("all","Toate tipurile",f.ty)+Object.keys(AD_TY).map(function(k){return opt(k,AD_TY[k],f.ty)}).join("")+'</select>'
    +'<select id="adP" aria-label="Jucător">'+opt("","Toți jucătorii",f.p)+(App.players||[]).map(function(p){return opt(esc(p.name),esc(dn(p.name)),f.p)}).join("")+'</select></div>'
    +'<div class="ad-bulk"><span>'+F.length+' din '+L.length+' meciuri</span><button type="button" class="sm ghost" id="adSelAll">Selectează tot ce se vede</button>'+(nSel?'<button type="button" class="sm ghost" id="adSelNone">Deselectează</button><button type="button" class="sm danger" id="adDelSel">🗑 Șterge selecția ('+nSel+')</button>':'')+'</div>'
    +'<p class="legend">Ștergerea e definitivă și scoate meciul și din ELO, onoruri, Sector și Codex. Meciurile de turneu se șterg odată cu turneul, din tab-ul Competiții.</p>'
    +(F.length?'<div class="ad-list">'+F.slice(0,lim).map(function(it,i){return adRow(it,{check:true,i:Math.min(i,20)})}).join("")+'</div>'+(F.length>lim?'<button type="button" class="ghost ad-more" id="adMore">Arată mai multe ('+(F.length-lim)+')</button>':''):'<p class="empty">Niciun meci nu corespunde filtrelor.</p>')+'</section>';
}
function adPlayers(L){
  var st=window.JHE&&JHE.state().ready?JHE.state():null;
  var h='<section class="ad-card"><h2>Cont nou</h2><div class="grid"><input id="nu" type="text" placeholder="Username nou" autocapitalize="none"><input id="np" type="text" placeholder="Parolă (minim 6)"><label class="opt full"><input id="nadm" type="checkbox"> Cont de admin (arbitru): nu joacă meciuri, are control total</label><button id="nb" class="full" type="button">Creează utilizator</button></div><p id="amsg" class="err"></p></section>';
  h+='<section class="ad-card"><h2>Jucători <span class="ad-pill">'+(App.players||[]).length+'</span></h2><div class="ad-list">'+(App.players||[]).slice().sort(function(a,b){return String(dn(a.name)).localeCompare(dn(b.name))}).map(function(p,i){
    var u=p.name,mine=L.filter(function(it){return it.ps.indexOf(u)>=0}),last=mine[0],openN=mine.filter(function(it){return AD_OPEN.indexOf(it.st)>=0}).length,d=(App.DN||{})[u];
    var elo=st&&st.calc&&st.calc.R[u]!=null?Math.round(st.calc.R[u]):null;
    return '<div class="ad-row ad-pl" style="--i:'+Math.min(i,20)+'">'+(window.JHH?JHH.of(u,38):"")+'<div class="ad-rm"><b>'+esc(d||u)+(d?' <span class="adm-user">@'+esc(u)+'</span>':'')+'</b><small>'+esc([p.army||"armată nedeclarată",p.det].filter(Boolean).join(" · "))+'</small>'
      +'<small>'+adParts(u,mine,openN,elo,last,p)+'</small></div>'
      +'<div class="ad-act"><button type="button" class="sm ghost" data-flt="'+esc(u)+'">Meciurile lui</button><button type="button" class="sm ghost" data-act="rpw" data-p="'+esc(u)+'">Resetează parola</button><button type="button" class="sm ghost danger" data-act="rmp" data-p="'+esc(u)+'">Șterge</button></div></div>'}).join("")+'</div></section>';
  h+='<section class="ad-card"><h2>Admini</h2><div class="ad-list"><div class="ad-row"><div class="ad-rm"><b>admin</b><small>Contul principal (nu se poate șterge)</small></div></div>'+ADMINS.map(function(a){
    return '<div class="ad-row"><div class="ad-rm"><b>'+esc(a.u)+'</b><small>'+(a.u===App.me?'Tu':'Admin')+'</small></div><div class="ad-act"><button type="button" class="ghost sm" data-act="rpw" data-p="'+esc(a.u)+'">Resetează parola</button>'+(a.u!==App.me?'<button type="button" class="ghost sm danger" data-act="rma" data-p="'+esc(a.u)+'">Șterge</button>':'')+'</div></div>'}).join("")+'</div></section>';
  return h;
}
/* fiecare bucată în span propriu: traducerea EN lucrează pe noduri text întregi */
function adParts(u,mine,openN,elo,last,p){var n=mine.filter(function(it){return it.st==="done"}).length,P=['<span>'+n+(n===1?' meci încheiat':' meciuri încheiate')+'</span>'];
  if(openN)P.push('<span>'+openN+(openN===1?' deschis':' deschise')+'</span>');if(elo!=null)P.push('<span>ELO '+elo+'</span>');if(last)P.push('<span>ultimul:</span> <span>'+adAgo(last.t)+'</span>');if(p.mentor)P.push('<span>mentor:</span> <span>'+esc(dn(p.mentor))+'</span>');return P.join(' · ')}
function adComp(L){
  var T=Object.keys(AD.T).map(function(k){var t=AD.T[k];t.id=k;return t}).sort(function(a,b){return (b.n||0)-(a.n||0)});
  var tst={registration:"Înscrieri",active:"În desfășurare",done:"Încheiat"};
  var h='<section class="ad-card"><h2>Turnee <span class="ad-pill">'+T.length+'</span></h2>'+(T.length?'<div class="ad-list">'+T.map(function(t,i){var ms=L.filter(function(it){return it.tid===t.id}),d2=ms.filter(function(it){return it.st==="done"}).length;
      return '<div class="ad-row" style="--i:'+i+'"><a class="ad-rm" href="tournaments.html"><span class="ad-ty t-tournament">'+(t.game==="cp"?"Combat Patrol":"Warhammer 40k")+'</span><b>'+esc(t.name||t.id)+'</b><small><span class="ad-st s-'+(t.status==="done"?"done":t.status==="active"?"active":"invited")+'">'+(tst[t.status]||esc(t.status||""))+'</span> · '+(t.players||[]).length+' jucători · '+(t.rounds||[]).length+((t.rounds||[]).length===1?' rundă · ':' runde · ')+d2+'/'+ms.length+' meciuri jucate'+(t.winner?' · 👑 '+esc(dn(t.winner)):'')+'</small></a>'
        +'<div class="ad-act"><a class="btn sm ghost" href="tournaments.html">Deschide</a><button type="button" class="sm ghost danger" data-deltour="'+esc(t.id)+'">🗑 Șterge cu meciuri</button></div></div>'}).join("")+'</div>':'<p class="empty">Niciun turneu.</p>')+'<a class="btn ghost sm ad-all" href="tournaments.html">＋ Turneu nou</a></section>';
  h+='<section class="ad-card"><h2>Campanii Dominatus <span class="ad-pill">'+AD.C.length+'</span></h2>'+(AD.C.length?'<div class="ad-list">'+AD.C.map(function(c,i){
      return '<div class="ad-row" style="--i:'+i+'"><a class="ad-rm" href="dominatus.html"><span class="ad-ty t-campaign">Dominatus</span><b>'+esc(c.name||c.title||c.id)+'</b><small><span class="ad-st s-'+(c.status==="active"?"active":/done|finished|complete/.test(c.status||"")?"done":"invited")+'">'+esc(c.status||"—")+'</span>'+(c.phaseStatus?' · faza: '+esc(c.phaseStatus):'')+' · '+(c.playerIds||[]).map(function(u){return esc(dn(u))}).join(", ")+'</small></a><div class="ad-act"><a class="btn sm ghost" href="dominatus.html">Administrează</a></div></div>'}).join("")+'</div>':'<p class="empty">Nicio campanie.</p>')+'</section>';
  return h;
}
function adComm(){
  var s=AD.ST||{},R=null;try{var es=JHE.state();R=JHS.compute(es.matches,es.multi,s)}catch(e){}
  var h='<section class="ad-card"><h2>🌌 '+esc(s.name||"Sectorul JoiHammer")+'</h2><div class="ad-kv"><span>Sezon<b>'+(s.season||1)+'</b></span><span>Sisteme cucerite<b>'+(R?Object.keys(R.own).length+" / "+R.total:"—")+'</b></span><span>Lider<b>'+(R&&R.rank[0]?esc(dn(R.rank[0])):"—")+'</b></span><span>Meciuri ignorate<b>'+((s.ignore||[]).length)+'</b></span><span>Modificări manuale<b>'+((s.overrides||[]).length)+'</b></span><span>Evenimente<b>'+(R&&JHS.EV_MODES[R.mode]?JHS.EV_MODES[R.mode]:"—")+'</b></span><span>Relicve capturate<b>'+(R&&window.JHR?R.relics.length+" / "+JHR.CAT.length:"—")+'</b></span></div><a class="btn ghost sm ad-all" href="sector.html">Administrează sectorul →</a></section>';
  var ks=Object.keys(AD.MOTM).sort().reverse();
  h+='<section class="ad-card"><h2>⭐ Meciul lunii</h2><p class="legend">Fiecare lună are un vot. Poți reseta voturile unei luni dacă s-a votat greșit sau din conturi de test.</p>'+(ks.length?'<div class="ad-list">'+ks.map(function(k,i){var v=(AD.MOTM[k]||{}).votes||{},n=Object.keys(v).length,cnt={};Object.keys(v).forEach(function(u){cnt[v[u]]=(cnt[v[u]]||0)+1});var top=Object.keys(cnt).sort(function(a,b){return cnt[b]-cnt[a]})[0],tm=top&&AD.M[top];
      return '<div class="ad-row" style="--i:'+i+'"><div class="ad-rm"><b>'+esc(window.JHL?JHL.mname(k):k)+'</b><small>'+n+(n===1?' vot':' voturi')+(tm?' · conduce: '+esc(dn(tm.a))+' vs '+esc(dn(tm.b))+' ('+cnt[top]+')':'')+(n?' · '+Object.keys(v).map(function(u){return esc(dn(u))}).join(", "):'')+'</small></div><div class="ad-act"><button type="button" class="sm ghost danger" data-motm="'+esc(k)+'">Resetează voturile</button></div></div>'}).join("")+'</div>':'<p class="empty">Niciun vot încă.</p>')+'</section>';
  return h;
}
/* ---------- acțiuni ---------- */
function adSplit(key){var i=key.indexOf(":");return {k:key.slice(0,i),id:key.slice(i+1)}}
function adRef(key){var s=adSplit(key);return App.db.collection(s.k==="x"?"multi":"matches").doc(s.id)}
function adItem(key){var s=adSplit(key);return adAll().filter(function(it){return it.k===s.k&&it.id===s.id})[0]}
function adDesc(it){return (AD_TY[it.ty]||"")+": "+it.ps.map(function(u){return dn(u)}).join(" vs ")+" ("+(AD_ST[it.st]||it.st)+(it.sc?", "+it.sc:"")+")"}
async function adDelete(keys){
  var items=keys.map(adItem).filter(Boolean),bad=items.filter(function(it){return !adCanDelete(it).ok});
  if(bad.length){alert(adCanDelete(bad[0]).why);return}
  if(!items.length)return;
  var done=items.filter(function(it){return it.st==="done"}).length;
  var msg=items.length===1?"Ștergi definitiv meciul?\n\n"+adDesc(items[0]):"Ștergi definitiv "+items.length+" meciuri?\n\n"+items.slice(0,8).map(adDesc).join("\n")+(items.length>8?"\n…":"");
  if(done)msg+="\n\n"+(done===1&&items.length===1?"Meciul e încheiat: dispare":done+" dintre ele sunt încheiate: dispar")+" și din ELO, onoruri, Sector și Codex.";
  msg+="\n\nAcțiunea nu se poate anula.";
  if(!confirm(msg))return;
  try{await adBatch(items.map(function(it){return {type:"delete",ref:adRef(it.k+":"+it.id)}}));keys.forEach(function(k){delete AD.sel[k]});adToast(items.length===1?"Meciul a fost șters.":items.length+" meciuri șterse.");if(window.JHE&&JHE.refresh)JHE.refresh();adRender()}catch(e){alert(nice(e))}
}
async function adCancel(key){var it=adItem(key);if(!it||!confirm("Anulezi meciul?\n\n"+adDesc(it)+"\n\nNu se va număra nicăieri, dar rămâne în istoric ca anulat."))return;
  try{await adRef(key).update({status:"cancelled"});adToast("Meciul a fost anulat.")}catch(e){alert(nice(e))}}
async function adDelTour(id){var t=AD.T[id];if(!t)return;var ms=Object.keys(AD.M).filter(function(k){return AD.M[k].tid===id});
  if(!confirm("Ștergi turneul „"+(t.name||id)+"” și toate cele "+ms.length+" meciuri ale lui?\n\nAcțiunea nu se poate anula."))return;
  try{var ops=ms.map(function(k){return {type:"delete",ref:App.db.collection("matches").doc(k)}});ops.push({type:"delete",ref:App.db.collection("tournaments").doc(id)});await adBatch(ops);adToast("Turneul a fost șters.");if(window.JHE&&JHE.refresh)JHE.refresh()}catch(e){alert(nice(e))}}
async function adResetMotm(k){if(!confirm("Resetezi toate voturile pentru Meciul lunii "+(window.JHL?JHL.mname(k):k)+"?"))return;
  try{await App.db.collection("motm").doc(k).delete();delete AD.MOTM[k];adToast("Voturile au fost resetate.");adRender()}catch(e){alert(nice(e))}}
App.start(function(){
  if(!App.isAdmin){location.href="index.html";return}
  var m=/#(ov|mt|pl|cp|cm)/.exec(location.hash);if(m)AD.tab=m[1];
  App.onPlayers=adRender;document.addEventListener("jh-names",adRender);
  loadAdmins();
  var db=App.db;
  db.collection("matches").onSnapshot(function(s){AD.M={};s.docs.forEach(function(d){AD.M[d.id]=d.data()});adRender()},function(e){failAt("matches",e)});
  db.collection("multi").onSnapshot(function(s){AD.X={};s.docs.forEach(function(d){AD.X[d.id]=d.data()});adRender()},function(){});
  db.collection("tournaments").onSnapshot(function(s){AD.T={};s.docs.forEach(function(d){AD.T[d.id]=d.data()});adRender()},function(e){failAt("tournaments",e)});
  db.collection("dominatusCampaigns").get().then(function(s){AD.C=s.docs.map(function(d){var x=d.data();x.id=d.id;return x});adRender()}).catch(function(){});
  db.collection("motm").get().then(function(s){s.docs.forEach(function(d){AD.MOTM[d.id]=d.data()});adRender()}).catch(function(){});
  db.collection("sector").doc("state").onSnapshot(function(d){AD.ST=d.exists?d.data():{};adRender()},function(){});
  fetch("sw.js",{cache:"no-store"}).then(function(r){return r.text()}).then(function(t){var v=/-(v\d+)"/.exec(t);if(v){AD.ver=v[1];adRender()}}).catch(function(){});
  if(window.JHE)JHE.whenReady(adRender);
  var tt=$("adToast");if(tt)document.body.appendChild(tt);
  var ad=$("ad");
  ad.addEventListener("click",async function(e){
    var b=e.target.closest("[data-tab]");if(b){AD.tab=b.getAttribute("data-tab");try{history.replaceState(null,"","#"+AD.tab)}catch(x){}adRender();window.scrollTo({top:0,behavior:"smooth"});return}
    if((b=e.target.closest("[data-del]"))){adDelete([b.getAttribute("data-del")]);return}
    if((b=e.target.closest("[data-cancel]"))){adCancel(b.getAttribute("data-cancel"));return}
    if((b=e.target.closest("[data-deltour]"))){adDelTour(b.getAttribute("data-deltour"));return}
    if((b=e.target.closest("[data-motm]"))){adResetMotm(b.getAttribute("data-motm"));return}
    if((b=e.target.closest("[data-flt]"))){AD.f={q:"",st:"all",ty:"all",p:b.getAttribute("data-flt")};AD.tab="mt";try{history.replaceState(null,"","#mt")}catch(x){}adRender();window.scrollTo({top:0,behavior:"smooth"});return}
    if(e.target.closest("#adSelAll")){adFilter(adAll()).slice(0,AD.lim||60).forEach(function(it){if(adCanDelete(it).ok)AD.sel[it.k+":"+it.id]=1});adRender();return}
    if(e.target.closest("#adSelNone")){AD.sel={};adRender();return}
    if(e.target.closest("#adDelSel")){adDelete(Object.keys(AD.sel));return}
    if(e.target.closest("#adMore")){AD.lim=(AD.lim||60)+60;adRender();return}
    if(e.target.closest("#nb")){
      var u=$("nu").value.trim().toLowerCase().replace(/[^a-z0-9_]/g,""),p=$("np").value,adm=$("nadm").checked;$("amsg").textContent="";
      if(!u||u==="admin"){$("amsg").textContent="Username: litere mici, cifre sau _, diferit de „admin”.";return}
      try{await makeAccount(u,p,false,adm);$("nu").value="";$("np").value="";$("nadm").checked=false;adToast((adm?"Admin creat: ":"Utilizator creat: ")+u);if(adm)loadAdmins()}catch(x){$("amsg").textContent=nice(x)}
      return}
    var el=e.target.closest("button[data-act]");if(el){var a=el.getAttribute("data-act"),pp=el.getAttribute("data-p");
      if(a==="rpw"){var np=prompt("Parola nouă pentru "+pp+" (minim 6 caractere):");if(!np)return;try{await makeAccount(pp,np,true);alert("Parola lui "+pp+" a fost schimbată.");loadAdmins()}catch(x){alert(nice(x))}}
      if(a==="rmp")removeUser(pp);
      if(a==="rma")removeAdmin(pp)}
  });
  ad.addEventListener("change",function(e){
    var c=e.target.closest("[data-sel]");if(c){var k=c.getAttribute("data-sel");if(c.checked)AD.sel[k]=1;else delete AD.sel[k];adRender();return}
    if(e.target.id==="adSt"){AD.f.st=e.target.value;adRender()}
    if(e.target.id==="adTy"){AD.f.ty=e.target.value;adRender()}
    if(e.target.id==="adP"){AD.f.p=e.target.value;adRender()}
  });
  ad.addEventListener("input",function(e){if(e.target.id==="adQ"){AD.f.q=e.target.value;AD.focusQ=true;clearTimeout(AD.qt);AD.qt=setTimeout(adRender,180)}});
});
