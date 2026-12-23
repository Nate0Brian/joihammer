/* JoiHammer — Mini-jocuri (arcade.html).
   Sala cogitatoarelor: lista jocurilor, ecranul de scoruri dinaintea fiecărui joc (ca la arcade-urile vechi) și scorurile grupului.
   Scorurile stau în colecția Firestore „arcade”: un document pe joc și jucător (id „<joc>__<nume>”), cu cele mai bune 5 încercări ale lui.
   Tabela grupului = toate încercările, sortate, primele 10. Dacă regulile Firestore lipsesc, jocul merge oricum, cu scorurile ținute pe telefon.
   Jocurile se înregistrează cu JHA.reg({...}) din fișierele lor (arcade-reduta.js, arcade-exped.js).
   Textele jocurilor sunt scrise direct în ambele limbi, cu L(ro,en): sunt multe propoziții compuse din bucăți, greu de tradus din dicționar. */
var JHA=(function(){
  var EN=window.JH_LANG!=="ro";
  function L(ro,en){return EN?en:ro}

  /* ---------- armatele: ce escuadă primești după armata din profil ----------
     n modele, w răni pe model, bs lovire, a atacuri pe model, s forță, ap, d daune, t rezistență, sv salvare, inv invulnerabilă, ld leadership;
     hv = arma grea a escuadei (un număr fix de atacuri pe rundă, cât timp mai e cineva în picioare), cea care doboară monștrii.
     Valorile de bază sunt cele din fișele de date; numărul de modele e ales prin simulare, ca armatele să țină cam la fel de mult. */
  var ARCH={
    marines:{g:"imp",u:"Intercessors",wp:"bolt rifle",n:9,w:2,bs:3,a:2,s:4,ap:1,d:1,t:4,sv:3,ld:6,tr:"oath",hv:{n:"krak grenade",a:3,s:9,ap:2,d:3}},
    custodes:{g:"imp",u:"Custodian Guard",wp:"guardian spear",n:3,w:3,bs:2,a:3,s:7,ap:2,d:2,t:6,sv:2,inv:4,ld:6,hv:{n:"castellan axe",a:1,s:9,ap:1,d:3}},
    sisters:{g:"imp",u:"Battle Sisters",wp:"boltgun",n:8,w:1,bs:3,a:2,s:4,ap:0,d:1,t:3,sv:3,ld:7,tr:"faith",hv:{n:"meltagun",a:2,s:9,ap:4,d:4}},
    mech:{g:"imp",u:"Skitarii Rangers",wp:"galvanic rifle",n:15,w:1,bs:3,a:2,s:4,ap:0,d:1,t:3,sv:4,ld:7,hv:{n:"transuranic arquebus",a:4,s:9,ap:2,d:3}},
    guard:{g:"imp",u:"Cadian Shock Troops",wp:"lasgun",n:12,w:1,bs:4,a:2,s:3,ap:0,d:1,t:3,sv:5,ld:7,tr:"lethal",hv:{n:"lascannon",a:3,s:12,ap:3,d:4}},
    agents:{g:"imp",u:"Inquisitorial Agents",wp:"hot-shot lasgun",n:10,w:1,bs:3,a:2,s:3,ap:1,d:1,t:3,sv:4,ld:7,hv:{n:"meltagun",a:3,s:9,ap:4,d:4}},
    knight:{g:"imp",u:"Armiger Warglaive",wp:"reaper chain-cleaver",n:1,w:10,bs:3,a:8,s:6,ap:2,d:1,t:10,sv:3,ld:7,hv:{n:"thermal spear",a:1,s:12,ap:4,d:4}},
    militia:{g:"imp",u:"Miliția sectorului",uen:"Sector militia",wp:"lasgun",n:12,w:1,bs:4,a:2,s:3,ap:0,d:1,t:3,sv:5,ld:7,tr:"lethal",hv:{n:"lascannon",a:3,s:12,ap:3,d:4}},
    csm:{g:"chaos",u:"Legionaries",wp:"boltgun",n:6,w:2,bs:3,a:2,s:4,ap:0,d:1,t:4,sv:3,ld:6,tr:"sustained",hv:{n:"krak missile",a:3,s:9,ap:2,d:4}},
    dg:{g:"chaos",u:"Plague Marines",wp:"plague boltgun",n:7,w:2,bs:3,a:2,s:4,ap:0,d:1,t:5,sv:3,ld:6,tr:"lethal",hv:{n:"plasma gun",a:4,s:8,ap:3,d:2}},
    tsons:{g:"chaos",u:"Rubric Marines",wp:"inferno boltgun",n:8,w:2,bs:3,a:2,s:4,ap:2,d:1,t:4,sv:3,inv:5,ld:6,hv:{n:"Doombolt",a:3,s:9,ap:2,d:3}},
    weaters:{g:"chaos",u:"Khorne Berzerkers",wp:"chainblade",n:6,w:2,bs:3,a:3,s:5,ap:1,d:1,t:5,sv:3,ld:6,tr:"fnp6",hv:{n:"eviscerator",a:4,s:7,ap:2,d:2}},
    echildren:{g:"chaos",u:"Noise Marines",wp:"sonic blaster",n:7,w:2,bs:3,a:3,s:5,ap:1,d:1,t:4,sv:3,ld:6,tr:"sustained",hv:{n:"blastmaster",a:2,s:9,ap:2,d:3}},
    daemons:{g:"chaos",u:"Bloodletters",wp:"hellblade",n:12,w:1,bs:3,a:2,s:5,ap:2,d:1,t:4,sv:7,inv:5,ld:7,hv:{n:"Bloodreaper",a:4,s:6,ap:2,d:2}},
    cknight:{g:"chaos",u:"War Dog Stalker",wp:"reaper chaintalon",n:1,w:12,bs:3,a:4,s:6,ap:2,d:1,t:10,sv:3,ld:7,hv:{n:"daemonbreath spear",a:1,s:12,ap:4,d:4}},
    aeldari:{g:"xenos",u:"Guardian Defenders",wp:"shuriken catapult",n:11,w:1,bs:3,a:2,s:4,ap:1,d:1,t:3,sv:4,ld:7,hv:{n:"bright lance",a:2,s:12,ap:3,d:5}},
    drukhari:{g:"xenos",u:"Kabalite Warriors",wp:"splinter rifle",n:12,w:1,bs:3,a:2,s:2,ap:0,d:1,t:3,sv:4,ld:7,tr:"poison",hv:{n:"dark lance",a:2,s:12,ap:3,d:5}},
    gsc:{g:"xenos",u:"Neophyte Hybrids",wp:"autogun",n:13,w:1,bs:4,a:2,s:3,ap:0,d:1,t:3,sv:5,ld:7,tr:"regen",hv:{n:"mining laser",a:4,s:9,ap:3,d:4}},
    necrons:{g:"xenos",u:"Necron Warriors",wp:"gauss flayer",n:9,w:1,bs:4,a:2,s:4,ap:0,d:1,t:4,sv:4,ld:7,tr:"regen",hv:{n:"gauss destructor",a:2,s:14,ap:4,d:5}},
    orks:{g:"xenos",u:"Boyz",wp:"choppa",n:12,w:1,bs:3,a:3,s:4,ap:1,d:1,t:5,sv:5,ld:7,tr:"sustained",hv:{n:"power klaw",a:4,s:9,ap:2,d:2}},
    tau:{g:"xenos",u:"Strike Team",wp:"pulse rifle",n:10,w:1,bs:4,a:2,s:5,ap:0,d:1,t:3,sv:4,ld:7,tr:"oath",hv:{n:"rail rifle",a:4,s:10,ap:4,d:3}},
    tyranids:{g:"xenos",u:"Termagants",wp:"fleshborer",n:12,w:1,bs:4,a:2,s:5,ap:0,d:1,t:3,sv:5,ld:8,tr:"regen",hv:{n:"warp blast",a:3,s:12,ap:3,d:4}},
    votann:{g:"xenos",u:"Hearthkyn Warriors",wp:"autoch-pattern bolter",n:10,w:1,bs:4,a:2,s:4,ap:0,d:1,t:5,sv:4,ld:7,hv:{n:"magna-rail rifle",a:4,s:10,ap:4,d:3}}
  };
  var ARMY={"Adepta Sororitas":"sisters","Adeptus Custodes":"custodes","Adeptus Mechanicus":"mech","Aeldari":"aeldari","Astra Militarum":"guard","Black Templars":"marines","Blood Angels":"marines","Chaos Daemons":"daemons","Chaos Knights":"cknight","Chaos Space Marines":"csm","Dark Angels":"marines","Death Guard":"dg","Deathwatch":"marines","Drukhari":"drukhari","Emperor's Children":"echildren","Genestealer Cults":"gsc","Grey Knights":"marines","Imperial Agents":"agents","Imperial Knights":"knight","Leagues of Votann":"votann","Necrons":"necrons","Orks":"orks","Space Marines":"marines","Space Wolves":"marines","T'au Empire":"tau","Thousand Sons":"tsons","Tyranids":"tyranids","World Eaters":"weaters","Iron Hands":"marines","Imperial Fists":"marines","Raven Guard":"marines","Salamanders":"marines","Ultramarines":"marines","White Scars":"marines","Adeptus Titanicus":"knight","Titanicus Traitoris":"cknight"};
  /* abilitățile escuadelor: nume din joc + ce fac aici (variantă simplificată) */
  var TRAIT={
    oath:{n:{marines:"Oath of Moment",tau:"Markerlights"},t:["Reiei zarurile de 1 la lovire.","Re-roll hit rolls of 1."]},
    sustained:{n:"Sustained Hits 1",t:["Un 6 la lovire înseamnă două lovituri.","A 6 to hit scores two hits."]},
    lethal:{n:"Lethal Hits",t:["Un 6 la lovire rănește automat.","A 6 to hit wounds automatically."]},
    poison:{n:"Anti-Infantry 3+",t:["Rănești infanteria pe 3+, oricât de rezistentă e.","You wound infantry on 3+, however tough it is."]},
    faith:{n:"Acts of Faith",t:["Prima salvare ratată din fiecare rundă devine reușită.","The first failed save each round becomes a success."]},
    fnp6:{n:"Feel No Pain 6+",t:["Fiecare rană primită e ignorată pe 6.","Each wound suffered is ignored on a 6."]},
    regen:{n:{necrons:"Reanimation Protocols",tyranids:"Endless Swarm",gsc:"Cult Ambush"},t:["După fiecare val respins revin D3 răni.","After each wave you repel, D3 wounds return."]}
  };
  function archOf(army){var id=ARMY[army]||"militia";var a=Object.assign({id:id,army:army||""},ARCH[id]);a.name=(EN&&a.uen)||a.u;return a}
  function traitOf(a){if(!a.tr)return null;var t=TRAIT[a.tr],n=typeof t.n==="string"?t.n:(t.n[a.id]||Object.keys(t.n).map(function(k){return t.n[k]})[0]);return {n:n,t:L(t.t[0],t.t[1])}}
  /* tabela de rănire din reguli */
  function woundNeed(s,t){return s>=2*t?2:s>t?3:s===t?4:2*s<=t?6:5}
  function saveNeed(sv,ap,inv){var n=sv+(ap||0);if(inv&&inv<n)n=inv;return n}

  /* ---------- zaruri ---------- */
  var PIP=["","⚀","⚁","⚂","⚃","⚄","⚅"];
  /* dice: valori; need: pragul; opts.rr: indecșii reluați; opts.auto: indecșii reușiți automat (ex. Lethal Hits) */
  function diceHtml(dice,need,opts){
    opts=opts||{};var mx=opts.max||36,h="";
    dice.slice(0,mx).forEach(function(v,i){var ok=need<=6&&v>=need;h+='<i class="ad '+(ok?"ok":"no")+(v===6?" six":"")+(opts.rr&&opts.rr.indexOf(i)>=0?" rr":"")+'" style="--i:'+Math.min(i,30)+'" data-v="'+v+'">'+v+'</i>'});
    if(dice.length>mx)h+='<i class="ad more">+'+(dice.length-mx)+'</i>';
    return '<span class="adr">'+h+'</span>';
  }
  function score6(n){n=Math.max(0,Math.round(n||0));var s=String(n);if(s.length>=6)return '<em class="asc">'+s+'</em>';return '<em class="asc"><i>'+"000000".slice(s.length)+'</i>'+s+'</em>'}
  function ord(i){return EN?(i===1?"1ST":i===2?"2ND":i===3?"3RD":i+"TH"):("LOC "+i)}

  /* ---------- scoruri ---------- */
  var G={},ORDER=[],S={docs:{},loaded:false,cloud:true};
  function reg(g){G[g.id]=g;ORDER.push(g.id)}
  function lsKey(g){return "jh-arc-"+g+"-"+App.me}
  /* Tabela din cloud e sursa de adevăr. Copia de pe telefon ține doar: (1) scorurile făcute fără legătură, marcate p:1 până ajung în cloud,
     (2) tot ce ai, cât timp cloudul nu răspunde. Un scor de pe telefon care nu e marcat și nu mai e în cloud a fost șters de admin, deci dispare. */
  function localRuns(g){try{var v=JSON.parse(localStorage.getItem(lsKey(g))||"[]");return Array.isArray(v)?v:(v&&v.runs)||[]}catch(e){return []}}
  function saveLocal(g,runs){try{localStorage.setItem(lsKey(g),JSON.stringify({v:2,runs:runs}))}catch(e){}}
  function clean(r){return {s:r.s,t:r.t,d:r.d||{}}}
  function myRuns(g){
    var d=S.docs[g+"__"+App.me],a=(d&&d.runs||[]).map(clean),seen={};a.forEach(function(r){seen[r.t]=1});
    localRuns(g).forEach(function(r){if(!seen[r.t]&&(r.p||!S.cloud))a.push(r)});
    return a.sort(byScore).slice(0,5);
  }
  /* după o citire reușită din cloud: aliniază copia de pe telefon și urcă scorurile rămase neurcate */
  function reconcile(){
    if(!S.cloud||App.isAdmin||!App.me)return;
    ORDER.forEach(function(g){
      var runs=myRuns(g),pend=runs.some(function(r){return r.p});
      saveLocal(g,runs);if(!pend)return;
      var id=g+"__"+App.me,doc={g:g,u:App.me,runs:runs.map(clean)};S.docs[id]=doc;
      App.db.collection("arcade").doc(id).set(doc).then(function(){saveLocal(g,doc.runs)},function(){});
    });
  }
  function byScore(a,b){return (b.s-a.s)||(a.t-b.t)}
  function board(g){
    var all=[];Object.keys(S.docs).forEach(function(id){var d=S.docs[id];if(d.g!==g||d.u===App.me)return;(d.runs||[]).forEach(function(r){all.push({u:d.u,s:r.s,t:r.t,d:r.d||{}})})});
    if(!App.isAdmin)myRuns(g).forEach(function(r){all.push({u:App.me,s:r.s,t:r.t,d:r.d||{}})});
    return all.sort(byScore).slice(0,10);
  }
  function load(){return App.db.collection("arcade").get().then(function(s){S.docs={};s.docs.forEach(function(d){S.docs[d.id]=d.data()});S.loaded=true;S.cloud=true;reconcile()}).catch(function(){S.loaded=true;S.cloud=false})}
  /* salvează o încercare; întoarce locul ei în tabela grupului (sau 0 dacă n-a intrat) */
  function submit(g,score,detail){
    var run={s:Math.round(score),t:Date.now(),d:detail||{}};
    if(App.isAdmin||run.s<=0)return Promise.resolve({run:run,rank:0});
    function rank(){var b=board(g);for(var i=0;i<b.length;i++)if(b[i].u===App.me&&b[i].t===run.t)return i+1;return 0}
    /* recitește întâi tabela: între timp adminul poate să fi resetat scorurile, iar alții să fi jucat */
    return load().then(function(){
      var runs=myRuns(g).concat([{s:run.s,t:run.t,d:run.d,p:1}]).sort(byScore).slice(0,5);
      saveLocal(g,runs);
      var id=g+"__"+App.me,doc={g:g,u:App.me,runs:runs.map(clean)},had=S.docs[id];S.docs[id]=doc;
      if(!S.cloud)return {run:run,rank:rank()};
      return App.db.collection("arcade").doc(id).set(doc).then(function(){saveLocal(g,doc.runs);return {run:run,rank:rank()}},function(){S.cloud=false;if(had)S.docs[id]=had;else delete S.docs[id];return {run:run,rank:rank()}});
    });
  }
  function boardHtml(g,hl){
    var b=board(g),gm=G[g],h="";
    for(var i=0;i<Math.max(5,b.length);i++){var r=b[i];
      if(!r){h+='<li class="empty" style="--i:'+i+'"><i>'+ord(i+1)+'</i><b>– – –</b>'+score6(0)+'</li>';continue}
      h+='<li class="c'+(i%5)+(r.u===App.me?" me":"")+(hl&&r.t===hl?" new":"")+'" style="--i:'+i+'"><i>'+ord(i+1)+'</i><span class="hs-h">'+(window.JHH?JHH.of(r.u,22):"")+'</span><b>'+esc(dn(r.u))+'</b><small>'+esc(gm.detail(r.d))+'</small>'+score6(r.s)+'</li>';
    }
    return '<div class="hs"><h3>★ HIGH SCORES ★</h3><ol>'+h+'</ol>'+(S.cloud?'':'<p class="hs-off">'+L("Clasamentul grupului nu e disponibil acum. Scorurile tale se păstrează pe acest telefon.","The group table isn't available right now. Your scores are kept on this phone.")+'</p>')+'</div>';
  }

  /* ---------- ecrane ---------- */
  var host,cur=null,scr="";
  function me(){var p=(App.players||[]).filter(function(x){return x.name===App.me})[0];return archOf(p&&p.army)}
  function armyLine(a){var tr=traitOf(a);return '<p class="arc-army"><span>'+L("Lupți cu","You fight with")+'</span> <b>'+esc(a.army||L("fără armată aleasă","no army chosen"))+'</b> · '+a.n+' × '+esc(a.name)+(tr?' · <em>'+esc(tr.n)+'</em>':'')+(a.army?'':' <a href="profile.html">'+L("Alege-ți armata în Profil","Pick your army in Profile")+'</a>')+'</p>'}
  function hub(){
    cur=null;scr="hub";document.title=L("Mini-jocuri – JoiHammer","Mini-games – JoiHammer");
    var h='<h1>'+L("Mini-jocuri","Mini-games")+'</h1><p class="sub">'+L("Jocuri scurte din Sectorul JoiHammer, de jucat cu o mână. Fiecare are tabela de scoruri a grupului.","Short games from the JoiHammer Sector, playable with one hand. Each has the group's high score table.")+'</p><div class="arc-list">';
    ORDER.forEach(function(id,i){var g=G[id],b=board(id)[0];
      h+='<a class="arc-card" href="arcade.html?g='+id+'" style="--i:'+i+'"><span class="arc-ic" aria-hidden="true">'+g.icon+'</span><span class="arc-ct"><b>'+g.name+'</b><small>'+g.tag+'</small><em>'+(b?L("Record","Record")+': '+esc(dn(b.u))+' · '+b.s:L("Niciun scor încă. Fii primul.","No scores yet. Be the first."))+'</em></span><i aria-hidden="true">›</i></a>'});
    host.innerHTML=h+'</div>';
  }
  function attract(id){
    var g=G[id];if(!g){hub();return}cur=id;scr="attract";document.title=g.name+" – JoiHammer";
    var a=me(),mine=myRuns(id)[0],b=board(id),pos=0;if(mine)for(var i=0;i<b.length;i++)if(b[i].u===App.me&&b[i].t===mine.t){pos=i+1;break}
    host.innerHTML='<a class="pp-back" href="arcade.html">‹ '+L("Toate jocurile","All games")+'</a><section class="arc-cab"><div class="arc-crt"><p class="arc-k">JoiHammer · '+L("Cogitator de luptă","Battle cogitator")+'</p><h1 class="arc-title">'+g.name+'</h1><p class="arc-tag">'+g.tag+'</p>'
      +boardHtml(id)
      +(App.isAdmin?'<p class="arc-you">'+L("Adminul poate juca, dar nu intră în clasament.","The admin can play, but isn't ranked.")+'</p>':mine?'<p class="arc-you">'+L("Recordul tău","Your best")+': <b>'+mine.s+'</b>'+(pos?' · '+L("locul","place")+' '+pos:'')+'</p>':'<p class="arc-you">'+L("Încă n-ai niciun scor aici.","You have no score here yet.")+'</p>')
      +'<button class="arc-start primary" id="arcStart"><span>▶ START</span></button>'+armyLine(a)
      +'<details class="arc-how"><summary>'+L("Cum se joacă","How to play")+'</summary><ul>'+g.how.map(function(x){return '<li>'+x+'</li>'}).join("")+'</ul></details>'
      +(App.isAdmin&&b.length?'<button class="ghost sm danger" id="arcReset">'+L("Resetează scorurile acestui joc","Reset this game's scores")+'</button>':'')
      +'</div></section>';
  }
  function play(id){
    var g=G[id],a=me();cur=id;scr="play";window.scrollTo(0,0);
    host.innerHTML='<div class="ag" id="ag"></div>';
    g.start(document.getElementById("ag"),{arch:a,L:L,EN:EN,
      /* ok=false: ai pierdut tot (scor 0); head/lines: titlul și rândurile ecranului de final */
      end:function(score,detail,head,lines){over(id,score,detail,head,lines)},
      quit:function(){attract(id)}});
  }
  function over(id,score,detail,head,lines){
    var g=G[id];scr="over";window.scrollTo(0,0);
    host.innerHTML='<section class="arc-cab"><div class="arc-crt over"><p class="arc-k">'+g.name+'</p><h1 class="arc-title">'+head+'</h1>'+(lines||[]).map(function(x){return '<p class="arc-tag">'+x+'</p>'}).join("")+'<p class="arc-final">'+score6(score)+'</p><p class="arc-rank" id="arcRank">…</p><div id="arcBoard"></div><div class="arc-btns"><button class="primary" id="arcAgain">'+L("Joacă din nou","Play again")+'</button><a class="btn-ghost" href="arcade.html">'+L("Alt joc","Another game")+'</a></div></div></section>';
    submit(id,score,detail).then(function(r){
      var el=document.getElementById("arcRank"),bd=document.getElementById("arcBoard");if(!el)return;
      el.innerHTML=App.isAdmin?L("Adminul nu intră în clasament.","The admin isn't ranked."):score<=0?L("Fără scor de data asta.","No score this time."):r.rank===1?'<b>'+L("RECORDUL GRUPULUI!","GROUP RECORD!")+'</b>':r.rank?'<b>'+L("Locul","Place")+' '+r.rank+' '+L("în tabela grupului","on the group table")+'</b>':L("N-ai intrat în primii 10 de data asta.","You didn't make the top 10 this time.");
      if(r.rank)el.classList.add("hit");
      bd.innerHTML=boardHtml(id,r.rank?r.run.t:0);
    });
  }
  function resetGame(id){
    if(!confirm(L("Ștergi toate scorurile grupului la acest joc?","Delete all the group's scores for this game?")))return;
    /* recitește întâi: șterge și scorurile apărute de când e deschisă pagina */
    load().then(function(){
      var ids=Object.keys(S.docs).filter(function(k){return S.docs[k].g===id});
      return Promise.all(ids.map(function(k){return App.db.collection("arcade").doc(k).delete().then(function(){delete S.docs[k]})}));
    }).then(function(){attract(id)},function(e){alert(nice(e))});
  }
  function boot(){
    host=document.getElementById("arcHost");
    /* textele de aici sunt deja în limba aleasă (L): traducătorul automat din i18n.js nu trebuie să le mai atingă */
    host.setAttribute("data-no-i18n","");
    document.addEventListener("click",function(e){
      if(e.target.closest("#arcStart")){play(cur);return}
      if(e.target.closest("#arcAgain")){play(cur);return}
      if(e.target.closest("#arcReset")){resetGame(cur);return}
    });
    var id=new URLSearchParams(location.search).get("g");
    load().then(function(){if(id)attract(id);else hub();
      /* armata din profil și numele afișate pot sosi după primul desen */
      App.onPlayers=function(){if(scr==="attract")attract(cur);else if(scr==="hub")hub()};document.addEventListener("jh-names",function(){if(scr==="attract")attract(cur);else if(scr==="hub")hub()})});
  }
  return {reg:reg,boot:boot,L:L,EN:EN,ARCH:ARCH,ARMY:ARMY,archOf:archOf,traitOf:traitOf,woundNeed:woundNeed,saveNeed:saveNeed,diceHtml:diceHtml,score6:score6,PIP:PIP};
})();
