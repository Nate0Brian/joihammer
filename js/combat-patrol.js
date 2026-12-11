/* Combat Patrol: biblioteca de patrule (listă grupată + ecran de patrulă cu taburi) + invitații.
   Fișele sunt desenate de js/cp-sheets.js (JHCP); keyword-urile deschid regulile din js/rules-ui.js. */
var CPED="11",CPQ="",CPMATCHES=[],CPFAVK="jh-cpfav";
try{CPED=localStorage.getItem("jh-cp-ed")||"11"}catch(e){}
function cpEsc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function cpFavs(){try{return JSON.parse(localStorage.getItem(CPFAVK))||[]}catch(e){return []}}
function cpToggleFav(k){var f=cpFavs(),on=f.indexOf(k)<0;f=f.filter(function(x){return x!==k});if(on)f.unshift(k);try{localStorage.setItem(CPFAVK,JSON.stringify(f))}catch(e){}return on}
function cpRoute(){var h=location.hash.replace(/^#/,""),o={};h.split("&").forEach(function(p){var i=p.indexOf("=");if(i>0)o[p.slice(0,i)]=decodeURIComponent(p.slice(i+1))});return o}
function cpGo(key,tab){location.hash=key?"p="+encodeURIComponent(key)+"&t="+(tab||"rules"):""}
var CP_EDS=[["11","Ediția 11"],["10new","10 · patrule noi"],["10","10 · originale"]];
function cpRow(p,favs){
  var f=favs.indexOf(p.key)>=0,v=p.verify&&p.verify.status;
  return '<div class="cpl-row"><button type="button" class="cpl-open" data-open="'+cpEsc(p.key)+'"><b>'+cpEsc(p.name)+(v?' <span class="cpl-ok" title="'+cpEsc(p.verify.label||"Verificat")+'">✓</span>':'')+'</b><span>'+cpEsc(p.faction)+' · '+p.units+' unități'+(p.fd?' · '+cpEsc(p.fd):'')+'</span></button>'+
    '<button type="button" class="jr-star'+(f?' on':'')+'" data-cpfav="'+cpEsc(p.key)+'" aria-pressed="'+f+'" aria-label="Favorite">'+(f?'★':'☆')+'</button></div>';
}
function cpListHtml(){
  var all=JHCP.list(CPED),q=CPQ.toLowerCase().trim(),favs=cpFavs();
  var L=q?all.filter(function(p){return (p.name+" "+p.faction+" "+p.group).toLowerCase().indexOf(q)>=0}):all;
  var h='<section class="cp-panel cpl"><div class="cpl-top"><input id="cpSearch" type="search" value="'+cpEsc(CPQ)+'" placeholder="Caută patrula sau facțiunea"><div class="cpl-eds">'+
    CP_EDS.map(function(x){return '<button type="button" class="sm ghost'+(x[0]===CPED?' on':'')+'" data-ed="'+x[0]+'">'+x[1]+'</button>'}).join("")+'</div></div>';
  var mine=all.filter(function(p){return favs.indexOf(p.key)>=0});
  if(mine.length&&!q)h+='<h3 class="cpl-h">★ Patrulele mele</h3>'+mine.map(function(p){return cpRow(p,favs)}).join("");
  JHCP.GROUPS.concat(L.map(function(p){return p.group}).filter(function(g,i,a){return JHCP.GROUPS.indexOf(g)<0&&a.indexOf(g)===i})).forEach(function(g){
    var G=L.filter(function(p){return p.group===g});if(!G.length)return;
    h+='<details class="cpl-g" open><summary>'+cpEsc(g)+' <span>'+G.length+'</span></summary>'+G.map(function(p){return cpRow(p,favs)}).join("")+'</details>';
  });
  if(!L.length)h+='<p class="empty">Nicio patrulă pentru căutarea aceasta.</p>';
  h+='<p class="cps-kwline">'+all.length+' patrule · ✓ = verificat cu sursa oficială · ☆ pune patrula ta prima în listă</p>';
  return h+'</section>';
}
function cpPatrolHtml(key,tab){
  var r=JHCP.record(key);if(!r)return null;
  var f=cpFavs().indexOf(key)>=0,ed=r.edition===11?"Ediția 11":"Ediția 10";
  return '<section class="cp-panel cpv"><button type="button" class="cpv-back" data-back>‹ Toate patrulele</button>'+
    '<div class="cpv-head"><div><div class="jr-meta">'+cpEsc(r.faction)+' · '+cpEsc(r.group)+' · '+ed+'</div><h2>'+cpEsc(JHCP.shortName(r))+'</h2></div>'+
    '<button type="button" class="jr-star'+(f?' on':'')+'" data-cpfav="'+cpEsc(key)+'" aria-pressed="'+f+'" aria-label="Favorite">'+(f?'★':'☆')+'</button></div>'+
    (r.verify?'<p class="cpv-verify">✓ '+cpEsc(r.verify.label||"Verificat")+'</p>':'')+
    JHCP.tabsHtml(tab)+'<div class="cpv-body">'+JHCP.bodyHtml(r,tab)+'</div></section>';
}
function cpRender(){
  var host=$("cpLibrary");if(!host||!window.JHCP)return;
  var rt=cpRoute(),h=rt.p?cpPatrolHtml(rt.p,rt.t||"rules"):null;
  if(rt.p&&!h){cpGo("");return}
  var ci=$("cpIntro");if(ci)ci.style.display=h?"none":"";
  if(h){host.innerHTML=h;return}
  host.innerHTML=cpListHtml();
  var q=$("cpSearch");q.oninput=function(){var pos=this.selectionStart;CPQ=this.value;cpRender();var n=$("cpSearch");n.focus();n.setSelectionRange(pos,pos)};
}
function cpLibClick(ev){
  var t=ev.target;
  var fv=t.closest("[data-cpfav]");if(fv){var k=fv.getAttribute("data-cpfav"),on=cpToggleFav(k);if(cpRoute().p){fv.classList.toggle("on",on);fv.textContent=on?"★":"☆";fv.setAttribute("aria-pressed",on)}else cpRender();return}
  var ed=t.closest("[data-ed]");if(ed){CPED=ed.getAttribute("data-ed");try{localStorage.setItem("jh-cp-ed",CPED)}catch(e){}CPQ="";cpRender();return}
  var op=t.closest("[data-open]");if(op){cpGo(op.getAttribute("data-open"),"rules");window.scrollTo(0,0);return}
  if(t.closest("[data-back]")){cpGo("");return}
  var tb=t.closest("[data-cps-tab]");if(tb){var rt=cpRoute();history.replaceState(null,"","#p="+encodeURIComponent(rt.p)+"&t="+tb.getAttribute("data-cps-tab"));cpRender();return}
}
function cpDrawOpponents(){var s=$('cpOpponent');if(!s)return;var cur=s.value;s.innerHTML=App.players.filter(function(p){return p.name!==App.me}).sort(function(x,y){return dn(x.name).localeCompare(dn(y.name),'ro',{sensitivity:'base'})}).map(function(p){return'<option value="'+cpEsc(p.name)+'">'+cpEsc(dn(p.name))+'</option>'}).join('');if(cur)s.value=cur;if(!s.options.length)s.innerHTML='<option value="">Nu există alți jucători</option>'}
function cpDrawInvites(ms){CPMATCHES=ms.filter(function(m){return m.type==='combat-patrol'&&m.status==='invited'});var host=$('cpInvites');if(!host)return;host.innerHTML=CPMATCHES.length?CPMATCHES.map(function(m){var incoming=m.b===App.me;return'<article class="card"><b>'+cpEsc(dn(incoming?m.a:m.b))+'</b> · Combat Patrol · '+(incoming?'te-a invitat':'invitație trimisă')+'<div class="cp-actions">'+(incoming?'<button type="button" data-cp-invite="accept" data-id="'+m.id+'">Acceptă</button><button type="button" class="ghost" data-cp-invite="decline" data-id="'+m.id+'">Refuză</button>':'<button type="button" class="ghost" data-cp-invite="decline" data-id="'+m.id+'">Anulează</button>')+'</div></article>'}).join(''):'<p class="empty">Nicio invitație Combat Patrol în așteptare.</p>'}
function cpSendInvite(){
 var opp=$('cpOpponent').value,status=$('cpInviteStatus');
 if(App.isAdmin){status.textContent='Adminii nu joacă meciuri.';return}
 if(!App.me){status.textContent='Nu am putut identifica jucătorul autentificat.';return}
 if(!opp){status.textContent='Alege un adversar.';return}
 if(opp===App.me){status.textContent='Nu poți trimite o invitație către tine.';return}
 var m=App.newMatch({type:'combat-patrol',a:App.me,b:opp,status:'invited',pa:App.snap(App.me),pb:App.snap(opp),sa:newPS(),sb:newPS()});
 $('cpSendInvite').disabled=true;status.textContent='Se creează invitația…';
 App.db.collection('matches').add(m).then(function(){status.textContent='Invitație Combat Patrol trimisă lui '+dn(opp)+'.'}).catch(function(e){
  console.error(e);
  status.textContent=(e&&e.code==='permission-denied')?'Firebase a respins crearea meciului (permission-denied). Contul este autentificat, dar regulile Firestore pentru colecția matches nu permit jucătorilor să creeze invitații Combat Patrol. Trebuie actualizate regulile Firestore; vezi firestore.rules din arhivă.':'Nu s-a putut crea invitația: '+((e&&(e.message||e.code))||e);
 }).finally(function(){$('cpSendInvite').disabled=false})
}
function cpInviteClick(e){var b=e.target.closest('[data-cp-invite]');if(!b)return;var m=CPMATCHES.filter(function(x){return x.id===b.getAttribute('data-id')})[0];if(!m)return;var ref=App.db.collection('matches').doc(m.id),act=b.getAttribute('data-cp-invite');if(act==='accept')ref.update({status:'active',pa:App.snapOr(m.a,m.pa),pb:App.snapOr(m.b,m.pb)}).then(function(){location.href='match.html?id='+m.id}).catch(fail);else ref.update({status:act==='decline'?'declined':'cancelled'}).catch(fail)}
App.start(function(){
  App.onPlayers=cpDrawOpponents;cpDrawOpponents();App.watchMatches(cpDrawInvites);
  /* nume afișate schimbate: redesenează adversarii și invitațiile (filtrul din cpDrawInvites e idempotent pe CPMATCHES) */
  document.addEventListener("jh-names",function(){cpDrawOpponents();if(CPMATCHES.length)cpDrawInvites(CPMATCHES)});
  if($('cpSendInvite'))$('cpSendInvite').onclick=cpSendInvite;if($('cpInvites'))$('cpInvites').addEventListener('click',cpInviteClick);
  $("cpLibrary").addEventListener("click",cpLibClick);
  window.addEventListener("hashchange",function(){cpRender();window.scrollTo(0,0)});
  cpRender();
});
