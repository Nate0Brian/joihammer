/* Codexul grupului: o carte cu istoria grupului. Copertă, cuprins, cronica marilor momente și câte o pagină pentru fiecare jucător
   (heraldică, titluri, onoruri, rivali, armate, momentul de glorie). Totul se scrie singur din meciuri, turnee, Sector și Meciul lunii. */
var CX={pages:[],i:0,ST:null,MOTM:{},ready:0};
function cxPl(n,a,b){return n+" "+(n===1?a:b)}
function cxDate(t){if(!t)return "";var d=new Date(Number(t));return d.getDate()+" "+["ian","feb","mar","apr","mai","iun","iul","aug","sep","oct","nov","dec"][d.getMonth()]+" "+d.getFullYear()}
function cxHer(u,s){return window.JHH?JHH.of(u,s):""}
function cxBuild(){
  var st=JHE.state(),c=st.calc,M=st.matches||[],X=st.multi||[];
  var tours=CX.tours||[],players=(App.players||[]).slice().sort(function(a,b){return ((c.R[b.name]||1200)-(c.R[a.name]||1200))});
  var R=JHS.compute(M,X,CX.ST),sh=(CX.ST&&CX.ST.history)||[];
  /* titlurile fiecăruia */
  var titles={};function addT(u,t){(titles[u]=titles[u]||[]).push(t)}
  tours.filter(function(t){return t.status==="done"&&t.winner}).forEach(function(t){addT(t.winner,"👑 Campion · "+t.name)});
  sh.forEach(function(s){var w=(s.rank||[])[0];if(w)addT(w.u,"🌌 Stăpânul sectorului · Sezonul "+s.season)});
  if(R.rank[0])addT(R.rank[0],"🌌 Domină sectorul acum");
  if(c.leader)addT(c.leader,"🎯 Liderul clasamentului ELO");
  var motmW=[];var closed=JHL.prevKey(JHL.mkey(new Date()),2);Object.keys(CX.MOTM).sort().filter(function(k){return k<=closed}).forEach(function(k){var w=JHL.winnerOf(JHL.candidates(k),CX.MOTM[k]);if(w)motmW.push({k:k,w:w})});
  motmW.forEach(function(x){var m=x.w.x.m,win=m.winner==="a"?m.a:m.winner==="b"?m.b:null;if(win)addT(win,"⭐ Meciul lunii · "+JHL.mname(x.k))});
  var pages=[];
  /* coperta */
  var nDone=M.filter(function(m){return m.status==="done"&&!m.wo}).length+X.filter(function(m){return m.status==="done"}).length;
  pages.push({k:"cover",h:'<div class="cx-cover"><div class="cx-orn">✠</div><small>Liber Memoriae</small><h1>Codexul grupului</h1><div class="cx-sub">Cronica bătăliilor, a eroilor și a cuceririlor JoiHammer</div><div class="cx-stats"><span><b>'+players.length+'</b>comandanți</span><span><b>'+nDone+'</b>bătălii</span><span><b>'+tours.filter(function(t){return t.status==="done"}).length+'</b>turnee</span><span><b>'+Object.keys(R.own).length+'</b>sisteme cucerite</span></div><div class="cx-orn b">❦</div><em>Atinge săgeata sau glisează ca să întorci pagina</em></div>'});
  /* cuprinsul */
  pages.push({k:"toc",h:'<h2>Cuprins</h2><ol class="cx-toc"><li data-go="2"><span>Cronica marilor momente</span></li>'+players.map(function(p,i){return '<li data-go="'+(3+i)+'">'+cxHer(p.name,26)+'<span>'+esc(dn(p.name))+'</span><small>'+esc(p.army||"")+'</small></li>'}).join("")+'<li data-go="'+(3+players.length)+'"><span>Recorduri</span></li></ol>'});
  /* cronica */
  var ev=[];
  var first=M.filter(function(m){return m.status==="done"}).sort(function(a,b){return (a.doneAt||a.n)-(b.doneAt||b.n)})[0];
  if(first)ev.push({t:first.doneAt||first.n,i:"⚔️",l:"Prima bătălie consemnată: <b>"+esc(dn(first.a))+"</b> contra <b>"+esc(dn(first.b))+"</b>."});
  tours.filter(function(t){return t.status==="done"&&t.winner}).forEach(function(t){ev.push({t:t.n||t.created||0,i:"👑",l:"<b>"+esc(dn(t.winner))+"</b> câștigă turneul <b>"+esc(t.name)+"</b>"+(t.game==="cp"?" (Combat Patrol)":"")+"."})});
  sh.forEach(function(s){var w=(s.rank||[])[0];ev.push({t:s.end,i:"🌌",l:"Se încheie Sezonul "+s.season+" al Sectorului"+(w?": <b>"+esc(dn(w.u))+"</b> stăpânește "+w.n+" sisteme.":".")})});
  motmW.forEach(function(x){var m=x.w.x.m;ev.push({t:m.doneAt||m.n,i:"⭐",l:"Meciul lunii "+JHL.mname(x.k)+": <b>"+esc(dn(m.a))+"</b> "+x.w.x.va+"–"+x.w.x.vb+" <b>"+esc(dn(m.b))+"</b> ("+esc(x.w.why.toLowerCase())+")."})});
  Object.keys(c.byMatch).forEach(function(id){var b=c.byMatch[id];Object.keys(b.p).forEach(function(u){var e=b.p[u];if(e.up)ev.push({t:e.t,i:"🌩️",l:"Surpriză: <b>"+esc(dn(u))+"</b> câștigă cu doar "+Math.round((e.odds||0)*100)+"% șanse."});if(e.bounty)ev.push({t:e.t,i:"🎯",l:"<b>"+esc(dn(u))+"</b> îl doboară pe liderul clasamentului și încasează recompensa."})})});
  X.filter(function(m){return m.status==="done"}).forEach(function(m){ev.push({t:m.doneAt||m.n,i:"🔥",l:(m.mode==="teams"?"Bătălie 2 contra 2: câștigă echipa "+esc(m.winner)+" (":"Free-for-all cu "+m.players.length+" jucători: câștigă <b>"+esc(dn(m.winner))+"</b> (")+m.players.map(function(u){return esc(dn(u))}).join(", ")+")."})});
  ev.sort(function(a,b){return b.t-a.t});
  pages.push({k:"chron",h:'<h2>Cronica marilor momente</h2>'+(ev.length?'<ul class="cx-chron">'+ev.slice(0,24).map(function(e,i){return '<li style="--i:'+i+'"><span class="cx-ci">'+e.i+'</span><span>'+e.l+'<small>'+cxDate(e.t)+'</small></span></li>'}).join("")+'</ul>':'<p class="empty">Istoria abia începe. Prima bătălie încheiată deschide cronica.</p>')});
  /* paginile jucătorilor */
  players.forEach(function(p){
    var u=p.name,F=JHL.facts(u),W=F.filter(function(x){return x.res==="W"}).length,D=F.filter(function(x){return x.res==="D"}).length,L=F.length-W-D,r=Math.round(c.R[u]==null?1200:c.R[u]);
    var opp={};F.forEach(function(x){(x.opp||[]).forEach(function(o){var q=opp[o]||(opp[o]={g:0,w:0,l:0});q.g++;if(x.res==="W")q.w++;if(x.res==="L")q.l++})});
    var riv=Object.keys(opp).sort(function(a,b){return opp[b].g-opp[a].g}).slice(0,3);
    var ar={};F.forEach(function(x){if(x.army)ar[x.army]=(ar[x.army]||0)+1});var arL=Object.keys(ar).sort(function(a,b){return ar[b]-ar[a]}).slice(0,3);
    var best=F.filter(function(x){return x.res==="W"&&!x.multi}).sort(function(a,b){return ((b.e.up?100:0)+(b.ovp?b.vp-b.ovp:0))-((a.e.up?100:0)+(a.ovp?a.vp-a.ovp:0))})[0];
    var hon=JHL.honours(u).filter(function(h){return h.got});
    var mentor=p.mentor?(App.players||[]).filter(function(x){return x.name===p.mentor})[0]:null,apps=(App.players||[]).filter(function(x){return x.mentor===u});
    var h='<div class="cx-pp"><div class="cx-ph"><div class="cx-hb">'+cxHer(u,110)+'</div><div><small>'+esc(p.army||"Armată nedeclarată")+'</small><h2>'+esc(dn(u))+'</h2><div class="cx-elo">ELO <b>'+r+'</b> · '+W+'V '+D+'E '+L+'Î · '+cxPl(R.cnt[u]||0,"sistem","sisteme")+'</div></div></div>';
    h+=(titles[u]||[]).length?'<div class="cx-tit">'+titles[u].map(function(t){return '<span>'+esc(t)+'</span>'}).join("")+'</div>':'';
    h+='<div class="cx-cols"><div><h3>Onoruri</h3>'+(hon.length?'<div class="cx-hon">'+hon.map(function(x){return '<span title="'+esc(x.d)+'">'+x.i+' '+esc(x.n)+'</span>'}).join("")+'</div>':'<p class="empty">Încă niciuna.</p>')+'</div>'
      +'<div><h3>Rivali</h3>'+(riv.length?riv.map(function(o){var q=opp[o];return '<div class="cx-riv">'+cxHer(o,22)+'<span>'+esc(dn(o))+'</span><small>'+q.w+'–'+q.l+' din '+q.g+'</small></div>'}).join(""):'<p class="empty">Niciun adversar încă.</p>')+'</div>'
      +'<div><h3>Armate purtate</h3>'+(arL.length?arL.map(function(a){return '<div>'+esc(a)+' <small>× '+ar[a]+'</small></div>'}).join(""):'<p class="empty">—</p>')+'</div></div>';
    if(best)h+='<div class="cx-glory"><small>Momentul de glorie</small><b>'+(best.e.up?"Victorie-surpriză":"Victorie")+' contra '+esc(dnList(best.opp))+(best.ovp!=null?' · '+best.vp+'–'+best.ovp:'')+'</b><span>'+cxDate(best.t)+(best.army?' · cu '+esc(best.army):'')+'</span></div>';
    if(mentor||apps.length)h+='<div class="cx-ment">🎓 '+(mentor?'Ucenic al lui <b>'+esc(dn(mentor.name))+'</b>':'')+(mentor&&apps.length?' · ':'')+(apps.length?'Mentor pentru '+apps.map(function(a){return '<b>'+esc(dn(a.name))+'</b>'}).join(", "):'')+'</div>';
    h+='</div>';pages.push({k:"p:"+u,h:h});
  });
  /* recorduri (secundar) */
  var rec=[],allF=[];players.forEach(function(p){JHL.facts(p.name).forEach(function(x){x.u=p.name;allF.push(x)})});
  var big=allF.filter(function(x){return x.res==="W"&&!x.multi&&x.ovp!=null}).sort(function(a,b){return (b.vp-b.ovp)-(a.vp-a.ovp)})[0];if(big)rec.push(["💥","Cea mai mare victorie",esc(dn(big.u))+" · "+big.vp+"–"+big.ovp]);
  var stk={};players.forEach(function(p){var b=0,cc=0;JHL.facts(p.name).forEach(function(x){if(x.res==="W"){cc++;b=Math.max(b,cc)}else cc=0});stk[p.name]=b});var sk=Object.keys(stk).sort(function(a,b){return stk[b]-stk[a]})[0];if(sk&&stk[sk])rec.push(["🔥","Cea mai lungă serie",esc(dn(sk))+" · "+stk[sk]+" victorii la rând"]);
  var pk={};Object.keys(c.H).forEach(function(u){pk[u]=c.H[u].reduce(function(m,e){return Math.max(m,e.r)},1200)});var pu=Object.keys(pk).sort(function(a,b){return pk[b]-pk[a]})[0];if(pu)rec.push(["📈","Cel mai mare ELO atins",esc(dn(pu))+" · "+Math.round(pk[pu])]);
  var gm=Object.keys(c.G).sort(function(a,b){return c.G[b]-c.G[a]})[0];if(gm)rec.push(["🛡️","Cele mai multe bătălii",esc(dn(gm))+" · "+c.G[gm]]);
  pages.push({k:"rec",h:'<h2>Recorduri</h2>'+(rec.length?'<div class="cx-rec">'+rec.map(function(r){return '<div><span>'+r[0]+'</span><small>'+r[1]+'</small><b>'+r[2]+'</b></div>'}).join("")+'</div>':'<p class="empty">Încă niciun record.</p>')+'<div class="cx-end">✠ Aici se încheie, deocamdată, cronica. Următoarea pagină se scrie la masa de joc. ✠</div>'});
  CX.pages=pages;
}
function cxShow(dir){
  var p=CX.pages[CX.i];if(!p)return;var el=$("cx");
  var nav='<div class="cx-nav"><button type="button" class="ghost" data-cx="prev"'+(CX.i?"":" disabled")+' aria-label="Pagina anterioară">◀</button><span>'+(CX.i===0?"Copertă":CX.i===1?"Cuprins":"Pagina "+(CX.i-1)+" / "+(CX.pages.length-2))+'</span><button type="button" class="ghost" data-cx="next"'+(CX.i<CX.pages.length-1?"":" disabled")+' aria-label="Pagina următoare">▶</button></div>';
  el.innerHTML='<div class="cx-book"><div class="cx-page '+(p.k==="cover"?"cover ":"")+(dir?(dir>0?"in-next":"in-prev"):"")+'" id="cxPage">'+p.h+'</div></div>'+nav+(CX.i>1?'<button type="button" class="sm ghost cx-tocb" data-go="1">☰ Cuprins</button>':'');
  try{history.replaceState(null,"","#p="+CX.i)}catch(e){}
}
function cxGo(i){i=Math.max(0,Math.min(CX.pages.length-1,i));if(i===CX.i)return;var d=i>CX.i?1:-1;CX.i=i;cxShow(d);window.scrollTo({top:0,behavior:"smooth"})}
function cxAll(){if(!CX.fs||!CX.ft)return;var keep=CX.pages[CX.i]&&CX.pages[CX.i].k;cxBuild();var j=CX.pages.findIndex?CX.pages.findIndex(function(p){return p.k===keep}):-1;if(j>=0)CX.i=j;cxShow(0)}
App.start(function(){
  var m=/#p=(\d+)/.exec(location.hash);if(m)CX.i=Number(m[1]);
  document.addEventListener("click",function(e){var b=e.target.closest("[data-cx]");if(b){cxGo(CX.i+(b.getAttribute("data-cx")==="next"?1:-1));return}var g=e.target.closest("[data-go]");if(g)cxGo(Number(g.getAttribute("data-go")))});
  document.addEventListener("keydown",function(e){if(e.key==="ArrowRight")cxGo(CX.i+1);if(e.key==="ArrowLeft")cxGo(CX.i-1)});
  var x0=null,y0=0;document.addEventListener("touchstart",function(e){if(e.target.closest(".cx-book")){x0=e.touches[0].clientX;y0=e.touches[0].clientY}},{passive:true});
  document.addEventListener("touchend",function(e){if(x0===null)return;var dx=e.changedTouches[0].clientX-x0,dy=e.changedTouches[0].clientY-y0;x0=null;if(Math.abs(dx)>60&&Math.abs(dx)>Math.abs(dy)*1.5)cxGo(CX.i+(dx<0?1:-1))},{passive:true});
  document.addEventListener("jh-names",cxAll);App.onPlayers=cxAll;
  App.db.collection("sector").doc("state").onSnapshot(function(d){CX.ST=d.exists?d.data():{};CX.fs=1;cxAll()},function(){CX.ST={};CX.fs=1;cxAll()});
  App.db.collection("motm").get().then(function(s){s.docs.forEach(function(d){CX.MOTM[d.id]=d.data()})}).catch(function(){}).then(function(){JHL.ready(function(){JHL.tours().then(function(t){CX.tours=t;CX.ft=1;cxAll()})})});
});
