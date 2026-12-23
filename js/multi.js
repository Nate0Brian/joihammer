/* Bătălii cu 3–4 jucători: free-for-all sau 2 contra 2. Colecția "multi".
   Fluxul: gazda invită (status invited) → toți acceptă (active, runda 0) → ordinea turelor (zaruri sau manual) → 5 runde
   cu VP (Primar/Secundar la 40K, VP la Combat Patrol) și CP pentru fiecare → final → status done (intră în ELO, onoruri, Sector).
   Fiecare jucător își modifică propriul card; gazda (și adminul) le poate modifica pe toate, ca să meargă și cu un singur telefon. */
var MID=new URLSearchParams(location.search).get("id"),MX=null,MINE=[],PREV={},LAST_ACT=null,FORM={game:new URLSearchParams(location.search).get("game")==="cp"?"cp":"40k",mode:"ffa",pick:[],teams:{}};
var FV=function(){return firebase.firestore.FieldValue};
function mref(){return App.db.collection("multi").doc(MID)}
function her(u,sz){return window.JHH?JHH.of(u,sz,"",(MX&&MX.armies&&MX.armies[u])||""):""}
function nm(u){return esc(dn(u))}
function tot(m,u){return ((m.vp||{})[u]||[]).reduce(function(a,x){return a+(Number(x)||0)},0)}
function teamOf(m,u){return (m.teams||{})[u]==="B"?"B":"A"}
function teamTot(m,t){return m.players.filter(function(u){return teamOf(m,u)===t}).reduce(function(a,u){return a+tot(m,u)},0)}
function canEdit(u){return App.isAdmin||App.me===u||(MX&&App.me===MX.host)}
function inIt(){return MX&&MX.players.indexOf(App.me)>=0}
function actU(){return MX&&MX.order&&MX.round>=1&&MX.round<=5?MX.order[MX.ti||0]:null}
function modeLbl(m){return (m.mode==="teams"?"2 contra 2":"Free-for-all · "+m.players.length+" jucători")+" · "+(m.game==="cp"?"Combat Patrol":"Warhammer 40K")}
function upd(o){return mref().update(o).catch(function(e){if(App.saveFailed)App.saveFailed();fail(e)})}
function logE(l){return FV().arrayUnion({u:App.me,t:Date.now(),l:l})}

/* ---------- lista + formularul de creare ---------- */
function drawHome(){
  var others=(App.players||[]).filter(function(p){return p.name!==App.me});
  var mx=FORM.mode==="teams"?3:3,teamsOk=FORM.mode!=="teams"||FORM.pick.length===3;
  $("mh").textContent="Joc nou";
  var h='<p class="sub">O bătălie cu 3 sau 4 jucători la aceeași masă: fiecare luptă pentru el (free-for-all) sau în echipe de câte doi. Fiecare are VP, CP și tura lui.</p>';
  if(!App.isAdmin){
    h+='<div class="mx-form ng-form"><div class="tf-l"><span class="stp">1</span>Câți jucători</div><div class="seg"><label><input type="radio" name="mn" value="2"><span>2 jucători</span></label><label><input type="radio" name="mn" value="m" checked><span>3–4 jucători</span></label></div><div class="tf-l"><span class="stp">2</span>Joc</div><div class="seg"><label><input type="radio" name="mg" value="40k"'+(FORM.game==="40k"?" checked":"")+'><span>Warhammer 40K</span></label><label><input type="radio" name="mg" value="cp"'+(FORM.game==="cp"?" checked":"")+'><span>Combat Patrol</span></label></div>'
      +'<div class="tf-l"><span class="stp">3</span>Mod</div><div class="seg"><label><input type="radio" name="mm" value="ffa"'+(FORM.mode==="ffa"?" checked":"")+'><span>Free-for-all</span></label><label><input type="radio" name="mm" value="teams"'+(FORM.mode==="teams"?" checked":"")+'><span>2 contra 2</span></label></div>'
      +'<div class="tf-l"><span class="stp">4</span>Adversari <small class="sub">('+(FORM.mode==="teams"?"alege exact 3":"alege 2 sau 3")+')</small></div><div class="mx-pick">'+others.map(function(p){var on=FORM.pick.indexOf(p.name)>=0,dis=!on&&FORM.pick.length>=mx;return '<button type="button" class="mx-pp'+(on?" on":"")+'" data-pick="'+esc(p.name)+'"'+(dis?" disabled":"")+'>'+(window.JHH?JHH.of(p.name,30):"")+'<span>'+nm(p.name)+'</span></button>'}).join("")+'</div>';
    if(FORM.mode==="teams"&&FORM.pick.length===3){var all=[App.me].concat(FORM.pick);all.forEach(function(u,i){if(!FORM.teams[u])FORM.teams[u]=i<2?"A":"B"});
      h+='<div class="tf-l">Echipele <small class="sub">(atinge un jucător ca să-l muți)</small></div><div class="mx-teams">'+["A","B"].map(function(t){return '<div class="mx-team t'+t+'"><b>Echipa '+t+'</b>'+all.filter(function(u){return FORM.teams[u]===t}).map(function(u){return '<button type="button" class="mx-tm" data-tm="'+esc(u)+'">'+(window.JHH?JHH.of(u,24):"")+nm(u)+'</button>'}).join("")+'</div>'}).join("")+'</div>';}
    var cnt=function(t){return [App.me].concat(FORM.pick).filter(function(u){return FORM.teams[u]===t}).length};
    var ok=FORM.pick.length>=2&&(FORM.mode!=="teams"||(FORM.pick.length===3&&cnt("A")===2&&cnt("B")===2));
    h+='<button type="button" id="mxSend" class="full"'+(ok?"":" disabled")+'>Trimite invitațiile</button>'+(FORM.mode==="teams"&&FORM.pick.length===3&&!ok?'<p class="legend">Fiecare echipă trebuie să aibă exact 2 jucători.</p>':'')+'</div>';
  }
  h+='<h2>Bătăliile mele</h2>'+(MINE.length?MINE.map(function(m){var st={invited:"Invitație",active:m.round>5?"Se încheie":m.round>=1?"Runda "+m.round+"/5":"Pregătire",done:"Încheiată",declined:"Refuzată",cancelled:"Anulată"}[m.status]||m.status;
      var res=m.status==="done"?(m.mode==="teams"?(m.winner==="draw"?" · remiză":" · câștigă echipa "+m.winner):" · câștigă "+nm(m.winner)):"";
      var need=m.status==="invited"&&(m.accepted||[]).indexOf(App.me)<0;
      return '<a class="card rowlink mx-row'+(need?" need":"")+'" href="multi.html?id='+encodeURIComponent(m.id)+'"><b>'+esc(modeLbl(m))+'</b><span class="mx-hs">'+m.players.map(function(u){return (window.JHH?JHH.of(u,20):"")+'<span>'+nm(u)+'</span>'}).join('<i>·</i>')+'</span><span>'+st+res+(need?' · <b class="mx-need">te așteaptă răspunsul tău</b>':'')+'</span></a>'}).join(""):'<p class="empty">Nicio bătălie cu mai mulți jucători încă.</p>');
  $("mx").innerHTML=h;
}
function send(){
  var ps=[App.me].concat(FORM.pick),o={n:Date.now(),host:App.me,game:FORM.game,mode:FORM.mode,players:ps,teams:FORM.mode==="teams"?(function(){var t={};ps.forEach(function(u){t[u]=FORM.teams[u]});return t})():{},accepted:[App.me],armies:{},status:"invited",order:null,round:0,ti:0,vp:{},vk:{},cp:{},log:[{u:App.me,t:Date.now(),l:"a trimis invitațiile"}]};
  var me=(App.players||[]).filter(function(p){return p.name===App.me})[0];o.armies[App.me]=(me&&me.army)||"";
  ps.forEach(function(u){o.vp[u]=[0,0,0,0,0];o.vk[u]={p:0,s:0};o.cp[u]=0});
  App.db.collection("multi").add(o).then(function(r){if(App.saved)App.saved();location.href="multi.html?id="+r.id}).catch(fail);
}

/* ---------- bătălia ---------- */
function render(){
  var m=MX;if(!m){$("mx").innerHTML='<p class="err">Bătălia nu există.</p>';return}
  $("mh").textContent=m.mode==="teams"?"2 contra 2":"Free-for-all";
  var h='<div class="info">'+esc(modeLbl(m))+' · gazda: '+nm(m.host)+'</div>';
  if(m.status==="invited"){
    var acc=m.accepted||[];
    h+='<div class="mx-wait">'+m.players.map(function(u){var ok=acc.indexOf(u)>=0;return '<div class="mx-w'+(ok?" ok":"")+'">'+her(u,44)+'<b>'+nm(u)+'</b><small>'+(ok?"✓ în luptă":"așteaptă…")+'</small>'+(m.mode==="teams"?'<em class="mx-tg t'+teamOf(m,u)+'">'+teamOf(m,u)+'</em>':'')+'</div>'}).join("")+'</div>';
    if(inIt()&&acc.indexOf(App.me)<0)h+='<div class="vpb mx-c"><button type="button" data-a="acc">Acceptă</button><button type="button" class="ghost" data-a="dec">Refuză</button></div>';
    else if(App.me===m.host||App.isAdmin)h+='<div class="vpb mx-c"><button type="button" class="ghost" data-a="cancel">Anulează bătălia</button></div>';
    $("mx").innerHTML=h;return;
  }
  if(m.status==="declined"||m.status==="cancelled"){$("mx").innerHTML=h+'<div class="banner">'+(m.status==="declined"?"Invitația a fost refuzată"+(m.declinedBy?" de "+nm(m.declinedBy):"")+".":"Bătălia a fost anulată.")+'</div>';return}
  if(m.status==="done"){$("mx").innerHTML=h+resultHtml(m);return}
  if(!m.round){$("mx").innerHTML=h+setupHtml(m);return}
  $("mx").innerHTML=h+boardHtml(m);
  fx(m);
}
function setupHtml(m){
  var o=m.order||m.players,can=inIt()||App.isAdmin;
  return '<div class="mx-setup"><h2>Ordinea turelor</h2><p class="sub">Aruncați zarurile (fiecare un D6, la egalitate se aruncă din nou) sau aranjați ordinea cum ați stabilit la masă.</p>'
    +'<ol class="mx-ord">'+o.map(function(u,i){return '<li style="--i:'+i+'"><span class="mx-pos">'+(i+1)+'</span>'+her(u,34)+'<b>'+nm(u)+'</b>'+(m.roll&&m.roll[u]?'<span class="mx-die">'+m.roll[u]+'</span>':'')+(m.mode==="teams"?'<em class="mx-tg t'+teamOf(m,u)+'">'+teamOf(m,u)+'</em>':'')+(can&&i>0?'<button type="button" class="sm ghost" data-a="up" data-u="'+esc(u)+'" aria-label="Mută mai sus">▲</button>':'')+'</li>'}).join("")+'</ol>'
    +(can?'<div class="vpb mx-c"><button type="button" class="ghost" data-a="roll">🎲 Aruncă zarurile</button><button type="button" data-a="start">⚔ Începe bătălia</button></div>':'')
    +'<p class="legend">La începutul turei tale primești automat +1 CP. Fiecare își trece VP-urile pe cardul lui; gazda poate completa pentru toți, dacă jucați de pe un singur telefon.</p></div>';
}
function boardHtml(m){
  var a=actU(),ended=m.round>5,h='';
  h+='<div class="mx-top'+(ended?" end":"")+'">'+(ended?'<b>Bătălia s-a încheiat</b><span>Verificați scorurile, apoi înregistrați rezultatul.</span>':'<b>Runda '+m.round+' / 5</b><span>Tura lui '+her(a,22)+nm(a)+'</span>')+'</div>';
  if(m.mode==="teams")h+='<div class="mx-ts"><div class="tA"><small>Echipa A</small><b>'+teamTot(m,"A")+'</b></div><i>–</i><div class="tB"><small>Echipa B</small><b>'+teamTot(m,"B")+'</b></div></div>';
  h+='<div class="mx-grid">'+(m.order||m.players).map(function(u){return cardHtml(m,u,a)}).join("")+'</div>';
  var canEnd=App.isAdmin||App.me===a||App.me===m.host;
  h+='<div class="vpb mx-c">'+(ended?'<button type="button" data-a="finish"'+(inIt()||App.isAdmin?"":" disabled")+'>🏁 Înregistrează rezultatul</button>':'<button type="button" data-a="end"'+(canEnd?"":" disabled")+'>Termină tura</button>')+'<button type="button" class="ghost" data-a="undo"'+(m.undo&&(inIt()||App.isAdmin)?"":" disabled")+'>Undo tură</button></div>';
  if(App.me===m.host||App.isAdmin)h+='<div class="vpb mx-c"><button type="button" class="ghost sm" data-a="cancel">Anulează bătălia</button></div>';
  h+='<details class="mx-log"><summary>Jurnalul bătăliei</summary><ul>'+(m.log||[]).slice(-14).reverse().map(function(e){return '<li><b>'+nm(e.u)+'</b> '+esc(e.l)+'</li>'}).join("")+'</ul></details>';
  return h;
}
function cardHtml(m,u,a){
  var t=tot(m,u),ed=canEdit(u)&&m.round<=5,vk=(m.vk||{})[u]||{p:0,s:0},rs=(m.vp||{})[u]||[0,0,0,0,0];
  var btn=function(k,v){return '<button type="button" class="sm'+(v<0?" ghost":"")+'" data-a="vp" data-u="'+esc(u)+'" data-k="'+k+'" data-v="'+v+'">'+(v>0?"+":"−")+Math.abs(v)+'</button>'};
  var rows=m.game==="cp"?[["v","VP"]]:[["p","Primar"],["s","Secundar"]];
  return '<div class="mx-card'+(u===a?" act":"")+(u===App.me?" me":"")+(m.mode==="teams"?" t"+teamOf(m,u):"")+'" data-card="'+esc(u)+'"><div class="mx-ch">'+her(u,34)+'<span><b>'+nm(u)+(u===App.me?' <small>(tu)</small>':'')+'</b><small>'+esc((m.armies||{})[u]||"")+'</small></span>'+(m.mode==="teams"?'<em class="mx-tg t'+teamOf(m,u)+'">'+teamOf(m,u)+'</em>':'')+'</div>'
    +'<div class="mx-sc"><b class="mx-vp" data-vp="'+esc(u)+'">'+t+'</b><small>VP</small>'+(m.game==="cp"?'':'<span>P '+vk.p+' · S '+vk.s+'</span>')+'<span class="mx-cp">'+((m.cp||{})[u]||0)+' CP</span></div>'
    +'<div class="mx-rs">'+rs.map(function(x,i){return '<span class="'+(i+1===m.round?"cur":"")+'"><small>R'+(i+1)+'</small><b>'+x+'</b></span>'}).join("")+'</div>'
    +(ed?'<div class="mx-ed">'+rows.map(function(r){return '<div><small>'+r[1]+'</small>'+[1,2,3,5].map(function(v){return btn(r[0],v)}).join("")+btn(r[0],-1)+'</div>'}).join("")+'<div><small>CP</small><button type="button" class="sm" data-a="cp" data-u="'+esc(u)+'" data-v="1">+1</button><button type="button" class="sm ghost" data-a="cp" data-u="'+esc(u)+'" data-v="-1">−1</button></div></div>':'')+'</div>';
}
function ranking(m){var ps=m.players.slice().sort(function(x,y){return tot(m,y)-tot(m,x)}),pl={},p=0,last=null;ps.forEach(function(u,i){var t=tot(m,u);if(t!==last){p=i+1;last=t}pl[u]=p});return {list:ps,place:pl}}
function resultHtml(m){
  var r=ranking(m),bm=window.JHE&&JHE.state().ready&&JHE.state().calc.byMatch[m.id];
  if(window.JHE&&!bm&&!render._re){render._re=1;JHE.refresh().then(render).catch(function(){})}
  var h='<div class="mx-res"><div class="mx-rh">'+(m.mode==="teams"?(m.winner==="draw"?"Remiză între echipe":"🏆 Câștigă echipa "+m.winner+' <span>'+teamTot(m,"A")+' – '+teamTot(m,"B")+'</span>'):"🏆 "+her(m.winner,30)+nm(m.winner)+" câștigă bătălia")+'</div>';
  var pf=function(u){return m.mode==="teams"?(m.winner==="draw"||teamOf(m,u)===m.winner?1:2):r.place[u]},L=m.mode==="teams"?r.list.slice().sort(function(x,y){return pf(x)-pf(y)||tot(m,y)-tot(m,x)}):r.list;
  h+='<div class="mx-rl">'+L.map(function(u,i){var e=bm&&bm.p[u];return '<div class="mx-rr p'+pf(u)+'" style="--i:'+i+'"><span class="mx-pos">'+pf(u)+'</span>'+her(u,36)+'<span class="mx-rn"><b>'+nm(u)+'</b><small>'+(m.mode==="teams"?"Echipa "+teamOf(m,u)+" · ":"")+tot(m,u)+' VP</small></span>'+(e?'<span class="mx-elo '+(e.d>=0?"up":"down")+'">'+JHE.sgn(e.d)+' ELO</span>':'')+'</div>'}).join("")+'</div></div>';
  return h;
}
/* animații: VP care cresc, schimbarea turei */
function fx(m){
  var red=window.JH_ANIM_REDUCED;
  m.players.forEach(function(u){var t=tot(m,u),el=document.querySelector('[data-vp="'+CSS.escape(u)+'"]');if(el&&PREV[u]!=null&&t!==PREV[u]&&!red){el.classList.add(t>PREV[u]?"pop":"drop");var d=document.createElement("i");d.className="mx-dv";d.textContent=(t>PREV[u]?"+":"−")+Math.abs(t-PREV[u]);el.parentNode.appendChild(d);setTimeout(function(){d.remove()},1200)}PREV[u]=t});
  var a=actU(),key=m.round+":"+a;
  if(LAST_ACT!==null&&LAST_ACT!==key&&a&&!red){var b=document.createElement("div");b.className="mx-turn";b.innerHTML='<small>Runda '+m.round+'</small>'+her(a,60)+'<b>Tura lui '+nm(a)+'</b>';document.body.appendChild(b);setTimeout(function(){b.classList.add("out")},1500);setTimeout(function(){b.remove()},2100)}
  LAST_ACT=key;
}
function act(e){
  var b=e.target.closest("[data-a]");if(!b||b.disabled)return;var a=b.getAttribute("data-a"),u=b.getAttribute("data-u"),m=MX;
  if(a==="acc"){var me=(App.players||[]).filter(function(p){return p.name===App.me})[0],o={accepted:FV().arrayUnion(App.me),log:logE("a acceptat")};o["armies."+App.me]=(me&&me.army)||"";
    mref().update(o).then(function(){return mref().get()}).then(function(d){var x=d.data();if(x.status==="invited"&&x.players.every(function(p){return (x.accepted||[]).indexOf(p)>=0}))return mref().update({status:"active",log:logE("bătălia poate începe")})}).then(function(){if(App.saved)App.saved()}).catch(fail);return}
  if(a==="dec"){upd({status:"declined",declinedBy:App.me});return}
  if(a==="cancel"){if(confirm("Anulezi bătălia? Nu se va număra nicăieri."))upd({status:"cancelled",log:logE("a anulat bătălia")});return}
  if(a==="up"){var o2=(m.order||m.players).slice(),i=o2.indexOf(u);if(i>0){o2.splice(i,1);o2.splice(i-1,0,u);upd({order:o2,roll:null})}return}
  if(a==="roll"){var r={},ps=m.players.slice(),go=function(list){var g={};list.forEach(function(p){r[p]=1+Math.floor(Math.random()*6);(g[r[p]]=g[r[p]]||[]).push(p)});return g};
    var out=[],grp=function(list){var g=go(list);Object.keys(g).map(Number).sort(function(x,y){return y-x}).forEach(function(k){if(g[k].length>1)grp(g[k]);else out.push(g[k][0])})};grp(ps);
    upd({order:out,roll:r,log:logE("a aruncat zarurile pentru ordinea turelor")});return}
  if(a==="start"){var ord=m.order||m.players,c={};c["cp."+ord[0]]=((m.cp||{})[ord[0]]||0)+1;upd(Object.assign({order:ord,round:1,ti:0,undo:null,log:logE("a început bătălia")},c));return}
  if(a==="vp"){var k=b.getAttribute("data-k"),v=Number(b.getAttribute("data-v")),arr=((m.vp||{})[u]||[0,0,0,0,0]).slice(),ri=Math.min(4,Math.max(0,(m.round||1)-1)),vk=Object.assign({p:0,s:0},(m.vk||{})[u]);
    if(v<0&&arr[ri]<=0)return;if(k!=="v"){if(v<0&&vk[k]<=0)return;vk[k]=Math.max(0,vk[k]+v)}arr[ri]=Math.max(0,arr[ri]+v);
    var o3={log:logE((v>0?"+":"−")+Math.abs(v)+" VP "+(k==="p"?"primar":k==="s"?"secundar":"")+(u!==App.me?" pentru "+dn(u):"")+" · R"+(ri+1))};o3["vp."+u]=arr;if(k!=="v")o3["vk."+u]=vk;upd(o3);return}
  if(a==="cp"){var cv=Number(b.getAttribute("data-v")),cur=(m.cp||{})[u]||0;if(cur+cv<0)return;var o4={log:logE((cv>0?"+1":"−1")+" CP"+(u!==App.me?" pentru "+dn(u):""))};o4["cp."+u]=cur+cv;upd(o4);return}
  if(a==="end"){var ord2=m.order||m.players,ti=(m.ti||0)+1,rd=m.round,o5={undo:{round:m.round,ti:m.ti||0,cp:Object.assign({},m.cp)}};if(ti>=ord2.length){ti=0;rd++}
    o5.ti=ti;o5.round=rd;if(rd<=5){o5["cp."+ord2[ti]]=((m.cp||{})[ord2[ti]]||0)+1}o5.log=logE(rd>5?"a încheiat ultima tură":"a terminat tura");upd(o5);return}
  if(a==="undo"){if(!m.undo)return;upd({round:m.undo.round,ti:m.undo.ti,cp:m.undo.cp,undo:null,log:logE("a anulat ultima tură")});return}
  if(a==="finish"){var rk=ranking(m),w;
    if(m.mode==="teams"){var A=teamTot(m,"A"),B=teamTot(m,"B");w=A>B?"A":B>A?"B":"draw"}else{w=rk.list[0];if(rk.place[rk.list[1]]===1)w="draw"}
    if(!confirm("Înregistrezi rezultatul final? După asta scorurile nu se mai pot schimba."))return;
    upd({status:"done",winner:w,place:rk.place,doneAt:Date.now(),log:logE("a înregistrat rezultatul")}).then(function(){if(App.saved)App.saved();if(window.JHE)JHE.refresh().then(render)});return}
}
App.start(function(){
  document.addEventListener("click",function(e){
    if(!MID){var p=e.target.closest("[data-pick]");if(p){var u=p.getAttribute("data-pick"),i=FORM.pick.indexOf(u);if(i>=0){FORM.pick.splice(i,1);delete FORM.teams[u]}else FORM.pick.push(u);drawHome();return}
      var t=e.target.closest("[data-tm]");if(t){var v=t.getAttribute("data-tm");FORM.teams[v]=FORM.teams[v]==="A"?"B":"A";drawHome();return}
      if(e.target.closest("#mxSend")){send();return}return}
    act(e);
  });
  document.addEventListener("change",function(e){if(MID)return;if(e.target.name==="mn"&&e.target.value==="2"){location.href="friendly.html?game="+FORM.game;return}if(e.target.name==="mg"){FORM.game=e.target.value;drawHome()}if(e.target.name==="mm"){FORM.mode=e.target.value;FORM.teams={};if(FORM.mode==="teams"&&FORM.pick.length>3)FORM.pick=FORM.pick.slice(0,3);drawHome()}});
  document.addEventListener("jh-names",function(){if(MID){if(MX)render()}else drawHome()});
  if(!MID){App.onPlayers=drawHome;App.db.collection("multi").where("players","array-contains",App.me).onSnapshot(function(s){MINE=s.docs.map(function(d){return Object.assign({id:d.id},d.data())}).sort(function(x,y){return y.n-x.n});drawHome()},function(e){failAt("multi — bătăliile mele",e)});if(App.isAdmin)App.db.collection("multi").onSnapshot(function(s){MINE=s.docs.map(function(d){return Object.assign({id:d.id},d.data())}).sort(function(x,y){return y.n-x.n});drawHome()},function(){});return}
  App.onPlayers=function(){if(MX)render()};
  mref().onSnapshot(function(d){MX=d.exists?Object.assign({id:d.id},d.data()):null;render()},fail);
});
