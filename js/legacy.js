/* Moștenirea jucătorilor: onoruri, analiza cogitatorului și Meciul lunii — totul calculat din meciurile încheiate (JHE).
   Singura scriere: votul la Meciul lunii, în motm/{AAAA-LL}.votes.{username} = id meci (regulă Firestore dedicată). */
var JHL=(function(){
  var TS=null,TSP=null;
  function tours(){if(!TSP)TSP=App.db.collection("tournaments").get().then(function(s){TS=s.docs.map(function(d){return Object.assign({id:d.id},d.data())});return TS}).catch(function(){TS=[];return TS});return TSP}
  function ready(cb){var n=0;function go(){if(++n===2)cb(JHE.state().calc)}JHE.whenReady(go);tours().then(go)}
  function all(){var st=JHE.state();return {m:st.matches||[],x:st.multi||[]}}
  function sideOf(m,u){return m.a===u?"a":m.b===u?"b":null}
  /* VP cumulat la finalul fiecărei runde (pentru reveniri) */
  function curve(m,s){var ps=m["s"+s]||{},by=[0,0,0,0,0,0];(ps.log||[]).forEach(function(e){if(e.k==="pri"||e.k==="sec"||e.k==="cpvp"){var r=e.f?5:Math.max(1,Math.min(5,Number(e.r)||1));by[r]+=Number(e.v)||0}});for(var i=1;i<6;i++)by[i]+=by[i-1];return by}
  function armyIn(m,s){var p=m["p"+s]||{},ps=m["s"+s]||{};return isCPMatch(m)?(ps.cpPatrolId?cpPatrolLabel(ps.cpPatrolId):p.army||""):p.army||""}
  /* toate faptele unui jucător, în ordine cronologică */
  function facts(u){
    var c=JHE.state().calc,H=(c&&c.H[u])||[],A=all(),byId={};A.m.forEach(function(m){byId[m.id]=m});A.x.forEach(function(m){byId[m.id]=m});
    return H.map(function(e){var m=byId[e.id]||{},s=e.multi?null:sideOf(m,u),o=s?(s==="a"?"b":"a"):null,f={e:e,m:m,s:s,res:e.res,t:e.t,multi:e.multi,army:s?armyIn(m,s):"",cp:s?isCPMatch(m):false,vp:e.vp,ovp:e.ovp,opp:e.opp||[]};
      if(s){f.first=m.first?m.first===s:null;f.atk=m.atk?m.atk===s:null;var cm=curve(m,s),co=curve(m,o);f.curve=cm;f.ocurve=co;f.maxDef=0;for(var r=1;r<5;r++)f.maxDef=Math.max(f.maxDef,co[r]-cm[r]);f.late=(cm[5]-cm[3])-(co[5]-co[3])}
      return f});
  }
  /* ---------- Onoruri ---------- */
  var HON=[
    {id:"blood",i:"🩸",n:"Primul sânge",d:"Prima victorie",t:1,f:function(F){return F.filter(function(x){return x.res==="W"}).length>=1}},
    {id:"vet10",i:"🎖️",n:"Veteran",d:"10 bătălii încheiate",t:2,p:function(F){return [F.length,10]}},
    {id:"vet25",i:"🏛️",n:"Veteran al o sută de războaie",d:"25 de bătălii încheiate",t:3,p:function(F){return [F.length,25]}},
    {id:"str3",i:"🔥",n:"Serie de foc",d:"3 victorii la rând",t:2,p:function(F){return [streak(F),3]}},
    {id:"str5",i:"⚡",n:"Neînfrânt",d:"5 victorii la rând",t:3,p:function(F){return [streak(F),5]}},
    {id:"poly",i:"🗡️",n:"Comandant polivalent",d:"Victorii cu 3 armate diferite",t:2,p:function(F){var s={};F.forEach(function(x){if(x.res==="W"&&x.army)s[x.army]=1});return [Object.keys(s).length,3]}},
    {id:"comeback",i:"🔄",n:"Revenire glorioasă",d:"Victorie după ce ai fost condus cu 10+ VP",t:3,f:function(F){return F.some(function(x){return x.res==="W"&&x.maxDef>=10})}},
    {id:"crush",i:"💥",n:"Zdrobitor",d:"Victorie la o diferență de 30+ VP",t:2,f:function(F){return F.some(function(x){return x.res==="W"&&!x.multi&&(x.vp-x.ovp)>=(x.cp?15:30)})}},
    {id:"close",i:"🪶",n:"La mustață",d:"Victorie la 1–2 VP diferență",t:1,f:function(F){return F.some(function(x){return x.res==="W"&&!x.multi&&(x.vp-x.ovp)>0&&(x.vp-x.ovp)<=2})}},
    {id:"upset",i:"🌩️",n:"Surpriza sectorului",d:"Victorie cu sub 35% șanse",t:2,f:function(F){return F.some(function(x){return x.e.up})}},
    {id:"bounty",i:"🎯",n:"Vânător de recompense",d:"L-ai învins pe liderul clasamentului ELO",t:3,f:function(F){return F.some(function(x){return x.e.bounty})}},
    {id:"multi",i:"⚔️",n:"Haosul bătăliei",d:"Ai câștigat o bătălie cu 3–4 jucători",t:2,f:function(F){return F.some(function(x){return x.multi&&x.res==="W"})}},
    {id:"champ",i:"👑",n:"Campion",d:"Ai câștigat un turneu",t:3,x:function(u){return (TS||[]).some(function(t){return t.status==="done"&&t.winner===u})}},
    {id:"mentor",i:"🎓",n:"Mentor",d:"Ucenicul tău a jucat 3 bătălii",t:2,x:function(u){var ap=(App.players||[]).filter(function(p){return p.mentor===u}).map(function(p){return p.name});var c=JHE.state().calc;return ap.some(function(a){return ((c&&c.G[a])||0)>=3})}}
  ];
  function streak(F){var b=0,c=0;F.forEach(function(x){if(x.res==="W"){c++;b=Math.max(b,c)}else c=0});return b}
  function honours(u){
    var F=facts(u);
    return HON.map(function(h){var got=false,prog=null;
      if(h.f)got=h.f(F);else if(h.x)got=h.x(u);else if(h.p){prog=h.p(F);got=prog[0]>=prog[1]}
      return {id:h.id,i:h.i,n:h.n,d:h.d,t:h.t,got:got,prog:prog}});
  }
  function honoursHtml(u,opts){
    var L=honours(u),got=L.filter(function(h){return h.got});opts=opts||{};
    if(opts.onlyGot)L=got;
    if(!L.length)return '<p class="empty">Încă nicio onoare. Prima victorie aduce „Primul sânge”.</p>';
    return '<div class="hon-head"><b>'+got.length+'</b> / '+HON.length+' onoruri câștigate</div><div class="hon-grid">'+L.map(function(h,i){
      var pr=h.prog&&!h.got?'<span class="hon-prog"><i style="width:'+Math.min(100,Math.round(100*h.prog[0]/h.prog[1]))+'%"></i></span><small>'+Math.min(h.prog[0],h.prog[1])+' / '+h.prog[1]+'</small>':'';
      return '<div class="hon t'+h.t+(h.got?' got':'')+'" style="--i:'+i+'" title="'+esc(h.d)+'"><span class="hon-medal"><span>'+h.i+'</span></span><b>'+esc(h.n)+'</b><small>'+esc(h.d)+'</small>'+pr+'</div>'}).join("")+'</div>';
  }
  /* ---------- Analiza cogitatorului ---------- */
  function pct(a,b){return b?Math.round(100*a/b):0}
  function analysis(u){
    var F=facts(u).filter(function(x){return !x.multi}),out=[];
    if(F.length<3)return {n:F.length,lines:[]};
    var W=function(L){return L.filter(function(x){return x.res==="W"}).length};
    var f1=F.filter(function(x){return x.first===true}),f2=F.filter(function(x){return x.first===false});
    if(f1.length>=2&&f2.length>=2){var a=pct(W(f1),f1.length),b=pct(W(f2),f2.length);if(Math.abs(a-b)>=20)out.push({i:"🎲",t:"Câștigi "+Math.max(a,b)+"% din meciuri când joci "+(a>b?"primul":"al doilea")+", față de "+Math.min(a,b)+"% "+(a>b?"al doilea":"primul")+".",s:a>b?"Când câștigi zarul, alege să începi.":"Când câștigi zarul, lasă-l pe adversar să înceapă: îți iese mai bine să răspunzi."})}
    var at=F.filter(function(x){return x.atk===true}),df=F.filter(function(x){return x.atk===false});
    if(at.length>=2&&df.length>=2){var x1=pct(W(at),at.length),x2=pct(W(df),df.length);if(Math.abs(x1-x2)>=20)out.push({i:"🛡️",t:"Ca "+(x1>x2?"Atacator":"Defender")+" ai "+Math.max(x1,x2)+"% victorii, ca "+(x1>x2?"Defender":"Atacator")+" doar "+Math.min(x1,x2)+"%.",s:x1>x2?"Ca Defender, gândește-ți așezarea pentru contraatac, nu doar pentru apărare.":"Ca Atacator, nu te grăbi în primele ture: tu ești mai bun când adversarul vine la tine."})}
    var lt=F.filter(function(x){return x.curve}),late=lt.reduce(function(s,x){return s+x.late},0)/(lt.length||1);
    if(lt.length>=3&&Math.abs(late)>=3)out.push({i:late<0?"⏳":"🏁",t:late<0?"În rundele 4–5 pierzi în medie "+Math.abs(late).toFixed(1)+" VP față de adversari.":"În rundele 4–5 câștigi în medie "+late.toFixed(1)+" VP în plus față de adversari.",s:late<0?"Păstrează unități proaspete și CP pentru final: meciurile tale se decid la sfârșit.":"Finalul e punctul tău forte: joacă sigur la început, revenirile îți ies."});
    var ar={};F.forEach(function(x){if(!x.army)return;var r=ar[x.army]||(ar[x.army]={g:0,w:0});r.g++;if(x.res==="W")r.w++});
    var best=Object.keys(ar).filter(function(k){return ar[k].g>=2}).sort(function(p,q){return pct(ar[q].w,ar[q].g)-pct(ar[p].w,ar[p].g)})[0];
    if(best&&Object.keys(ar).length>=2)out.push({i:"⚜️",t:"Cu "+best+" ai cele mai bune rezultate: "+pct(ar[best].w,ar[best].g)+"% victorii din "+ar[best].g+" meciuri.",s:"La turnee, mizează pe armata care îți iese."});
    var op={};F.forEach(function(x){(x.opp||[]).forEach(function(o){var r=op[o]||(op[o]={g:0,l:0,w:0});r.g++;if(x.res==="L")r.l++;if(x.res==="W")r.w++})});
    var nem=Object.keys(op).filter(function(k){return op[k].l>=2&&op[k].l>op[k].w}).sort(function(p,q){return op[q].l-op[p].l})[0];
    if(nem)out.push({i:"☠️",t:dn(nem)+" te-a învins de "+op[nem].l+" ori din "+op[nem].g+" meciuri.",s:"Nemesisul tău: o revanșă bine pregătită aduce mult ELO."});
    var wins=F.filter(function(x){return x.res==="W"}),loss=F.filter(function(x){return x.res==="L"});
    if(wins.length>=2&&loss.length>=2){var mw=wins.reduce(function(s,x){return s+(x.vp-x.ovp)},0)/wins.length,ml=loss.reduce(function(s,x){return s+(x.ovp-x.vp)},0)/loss.length;
      if(ml<=8)out.push({i:"🪶",t:"Când pierzi, pierzi la doar "+ml.toFixed(1)+" VP în medie: meciuri strânse.",s:"Un singur obiectiv în plus sau o secundară bine aleasă ar întoarce rezultatele."});
      else if(mw>=20)out.push({i:"💥",t:"Victoriile tale sunt categorice: +"+mw.toFixed(1)+" VP în medie.",s:"Ritmul tău de scor e bun; atenție doar să nu rămâi fără CP în meciurile strânse."})}
    return {n:F.length,lines:out.slice(0,5)};
  }
  function analysisHtml(u){
    var A=analysis(u);
    if(A.n<3)return '<p class="empty">Cogitatorul are nevoie de cel puțin 3 bătălii încheiate ca să tragă concluzii (acum: '+A.n+').</p>';
    if(!A.lines.length)return '<p class="empty">Stilul tău e echilibrat: cogitatorul nu găsește încă tipare clare în cele '+A.n+' bătălii.</p>';
    return '<div class="ana">'+A.lines.map(function(l,i){return '<div class="ana-l" style="--i:'+i+'"><span class="ana-i">'+l.i+'</span><div><b>'+esc(l.t)+'</b><small>⚙ '+esc(l.s)+'</small></div></div>'}).join("")+'</div>';
  }
  /* ELO pe profil */
  function eloCardHtml(u){
    var c=JHE.state().calc;if(!c)return "";var r=Math.round(c.R[u]==null?JHE.BASE:c.R[u]),us=Object.keys(c.R).filter(function(x){return (App.players||[]).some(function(p){return p.name===x})}).sort(function(x,y){return c.R[y]-c.R[x]}),pos=us.indexOf(u)+1,H=c.H[u]||[],pk=H.reduce(function(m,e){return Math.max(m,e.r)},JHE.BASE);
    return '<div class="elo-card"><div class="elo-cr"><b>'+r+'</b>'+(pos?'<span>Locul '+pos+' din '+us.length+(c.leader===u?' · 🎯 ai recompensă pe cap':'')+'</span>':'<span>Încă fără meciuri încheiate</span>')+(H.length?'<span>Cel mai bun: '+Math.round(pk)+'</span>':'')+'</div><div class="elo-cs">'+JHE.spark(H.map(function(e){return e.r}),180,54)+'</div></div>';
  }
  /* ---------- Meciul lunii ---------- */
  function mkey(d){return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")}
  var LUNI=["ianuarie","februarie","martie","aprilie","mai","iunie","iulie","august","septembrie","octombrie","noiembrie","decembrie"];
  function mname(k){var p=k.split("-");return LUNI[Number(p[1])-1]+" "+p[0]}
  function prevKey(k,n){var p=k.split("-"),d=new Date(Number(p[0]),Number(p[1])-1-(n||1),1);return mkey(d)}
  /* candidații unei luni: cel mai strâns, cea mai mare revenire, cea mai mare surpriză / cel mai mult VP */
  function candidates(k){
    var c=JHE.state().calc;if(!c)return [];
    var L=all().m.filter(function(m){return m.status==="done"&&!m.wo&&mkey(new Date(Number(m.doneAt||m.n||0)))===k&&c.byMatch[m.id]});
    if(!L.length)return [];
    var info=L.map(function(m){var va=matchVP(m,"a"),vb=matchVP(m,"b"),ca=curve(m,"a"),cb=curve(m,"b"),def=0,w=m.winner;for(var r=1;r<5;r++){if(w==="a")def=Math.max(def,cb[r]-ca[r]);if(w==="b")def=Math.max(def,ca[r]-cb[r])}var bm=c.byMatch[m.id],up=Object.keys(bm.p).some(function(u){return bm.p[u].up});return {m:m,va:va,vb:vb,margin:Math.abs(va-vb),tot:va+vb,come:def,up:up}});
    var out=[],used={};
    function add(x,why){if(x&&!used[x.m.id]){used[x.m.id]=1;out.push({id:x.m.id,why:why,x:x})}}
    add(info.slice().sort(function(p,q){return p.margin-q.margin||q.tot-p.tot})[0],"Cel mai strâns meci");
    var cm=info.filter(function(x){return x.come>=5}).sort(function(p,q){return q.come-p.come})[0];add(cm,cm?"Revenire de la −"+cm.come+" VP":"");
    var up=info.filter(function(x){return x.up})[0];add(up,"Surpriza lunii");
    add(info.slice().sort(function(p,q){return q.tot-p.tot})[0],"Cel mai spectaculos scor");
    info.slice().sort(function(p,q){return q.tot-p.tot}).forEach(function(x){if(out.length<3)add(x,"Bătălie de neuitat")});
    return out.slice(0,3);
  }
  function tally(doc){var v=(doc&&doc.votes)||{},t={};Object.keys(v).forEach(function(u){t[v[u]]=(t[v[u]]||0)+1});return t}
  function winnerOf(cands,doc){var t=tally(doc),b=null;cands.forEach(function(c){if(t[c.id]&&(!b||t[c.id]>t[b.id]))b=c});return b}
  function motmCard(c,doc,canVote,mine,big){
    var m=c.x.m,t=tally(doc),n=t[m.id]||0,lab=m.type==="tournament"?"Turneu":isCPMatch(m)?"Combat Patrol":"Amical";
    return '<div class="motm-c'+(mine===m.id?' mine':'')+(big?' big':'')+'"><div class="motm-why">'+esc(c.why)+'</div><a class="motm-vs" href="match.html?id='+encodeURIComponent(m.id)+'"><span>'+(window.JHH?JHH.of(m.a,big?34:26,"",(m.pa||{}).army):"")+'<b>'+esc(dn(m.a))+'</b></span><em>'+c.x.va+'&nbsp;–&nbsp;'+c.x.vb+'</em><span class="r"><b>'+esc(dn(m.b))+'</b>'+(window.JHH?JHH.of(m.b,big?34:26,"",(m.pb||{}).army):"")+'</span></a><div class="motm-f"><small>'+lab+' · '+n+' '+(n===1?"vot":"voturi")+'</small>'+(canVote?'<button type="button" class="sm'+(mine===m.id?'':' ghost')+'" data-motm="'+esc(m.id)+'">'+(mine===m.id?'✓ Votul tău':'Votează')+'</button>':'')+'</div></div>';
  }
  /* cardul de pe Home: votul pentru luna trecută + câștigătorul de acum două luni */
  function motmMount(el,sec){
    var cur=mkey(new Date()),vk=prevKey(cur,1),wk=prevKey(cur,2),docs={};
    function paint(){
      var vc=candidates(vk),wc=candidates(wk),h="";
      var w=winnerOf(wc,docs[wk]);
      if(w)h+='<div class="motm-win"><div class="motm-cup">🏆 Meciul lunii '+esc(mname(wk))+'</div>'+motmCard(w,docs[wk],false,null,true)+'</div>';
      if(vc.length){var mine=((docs[vk]||{}).votes||{})[App.me]||null,can=!App.isAdmin;
        h+='<div class="motm-vote"><div class="motm-q">Votează meciul lunii '+esc(mname(vk))+'<small>Votul e deschis toată luna '+esc(mname(cur))+'. Poți să-l schimbi oricând.</small></div>'+vc.map(function(c){return motmCard(c,docs[vk],can,mine)}).join("")+'</div>';}
      el.innerHTML=h;if(sec)sec.hidden=!h;
    }
    [vk,wk].forEach(function(k){App.db.collection("motm").doc(k).onSnapshot(function(d){docs[k]=d.exists?d.data():null;if(JHE.state().ready)paint()},function(){})});
    JHE.whenReady(paint);
    el.addEventListener("click",function(e){var b=e.target.closest("[data-motm]");if(!b||App.isAdmin)return;var id=b.getAttribute("data-motm"),ref=App.db.collection("motm").doc(vk),o={};o["votes."+App.me]=id;
      var v={};v[App.me]=id;ref.set({votes:v},{merge:true}).then(function(){if(App.saved)App.saved()}).catch(function(x){if(App.saveFailed)App.saveFailed();fail(x)})});
  }
  return {ready:ready,tours:tours,facts:facts,honours:honours,honoursHtml:honoursHtml,analysis:analysis,analysisHtml:analysisHtml,eloCardHtml:eloCardHtml,candidates:candidates,winnerOf:winnerOf,motmMount:motmMount,mkey:mkey,mname:mname,prevKey:prevKey,HON:HON,curve:curve,armyIn:armyIn};
})();
