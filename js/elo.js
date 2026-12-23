/* ELO JoiHammer: calculat din toate meciurile încheiate (nimic salvat în plus, deci nu poate fi „trucat” și nu cere reguli noi).
   - start 1200, K 32; sub 3 meciuri ratingul e „provizoriu”
   - surpriză: cine câștigă având sub 35% șanse primește +25% ELO
   - recompensa: cine îl învinge pe liderul clasamentului (minim 3 meciuri) primește +8 ELO bonus
   - meciuri cu 3–4 jucători (colecția "multi"): free-for-all pe perechi după VP (K împărțit), 2v2 pe media echipei
   Meciurile câștigate prin neprezentare/retragere (wo) nu contează. */
var JHE=(function(){
  var K=32,BASE=1200,UPSET=.35,BOUNTY=8,PROV=3;
  var ST={ready:false,loading:null,matches:[],multi:[],calc:null,waiters:[]};
  function t(m){return Number(m.doneAt||m.n||0)}
  function vpOf(m,s){try{return matchVP(m,s)}catch(e){return 0}}
  function compute(matches,multi){
    var R={},G={},H={},W={},byMatch={},list=[];
    (matches||[]).forEach(function(m){if(m.status==="done"&&!m.wo&&m.a&&m.b&&m.a!==m.b&&(m.winner==="a"||m.winner==="b"||m.winner==="draw"))list.push({k:"m",m:m,t:t(m)})});
    (multi||[]).forEach(function(m){if(m.status==="done"&&Array.isArray(m.players)&&m.players.length>=2)list.push({k:"x",m:m,t:t(m)})});
    list.sort(function(x,y){return x.t-y.t});
    function r(u){return R[u]==null?BASE:R[u]}
    function leader(){var best=null;Object.keys(R).forEach(function(u){if((G[u]||0)>=PROV&&(best===null||R[u]>R[best]))best=u});return best}
    function push(u,e){(H[u]=H[u]||[]).push(e);G[u]=(G[u]||0)+1}
    list.forEach(function(it){
      var m=it.m,ld=leader(),out={};
      if(it.k==="m"){
        var a=m.a,b=m.b,ra=r(a),rb=r(b),ea=1/(1+Math.pow(10,(rb-ra)/400)),sa=m.winner==="a"?1:m.winner==="b"?0:.5;
        var da=K*(sa-ea),up=null;
        if(sa===1&&ea<UPSET){da*=1.25;up=a}else if(sa===0&&ea>1-UPSET){da*=1.25;up=b}
        var db=-da,bty=null;
        if(ld&&sa!==.5){var win=sa===1?a:b,los=sa===1?b:a;if(los===ld&&win!==ld){bty=win;if(win===a)da+=BOUNTY;else db+=BOUNTY}}
        R[a]=ra+da;R[b]=rb+db;
        var va=vpOf(m,"a"),vb=vpOf(m,"b");
        out[a]={d:da,r:R[a],res:sa===1?"W":sa===0?"L":"D",opp:[b],odds:ea,up:up===a,bounty:bty===a,vp:va,ovp:vb};
        out[b]={d:db,r:R[b],res:sa===0?"W":sa===1?"L":"D",opp:[a],odds:1-ea,up:up===b,bounty:bty===b,vp:vb,ovp:va};
      }else{
        var ps=m.players.slice(),tot={};ps.forEach(function(u){tot[u]=multiVP(m,u)});
        var D={};ps.forEach(function(u){D[u]=0});
        if(m.mode==="teams"){
          var T={A:[],B:[]};ps.forEach(function(u){(T[(m.teams||{})[u]==="B"?"B":"A"]).push(u)});
          if(T.A.length&&T.B.length){
            var avg=function(x){return x.reduce(function(s,u){return s+r(u)},0)/x.length},sum=function(x){return x.reduce(function(s,u){return s+tot[u]},0)};
            var eA=1/(1+Math.pow(10,(avg(T.B)-avg(T.A))/400)),sA=m.winner==="A"?1:m.winner==="B"?0:(sum(T.A)>sum(T.B)?1:sum(T.A)<sum(T.B)?0:.5);
            var dA=K*(sA-eA);T.A.forEach(function(u){D[u]=dA});T.B.forEach(function(u){D[u]=-dA});
            ps.forEach(function(u){var mine=(m.teams||{})[u]==="B"?"B":"A",s=mine==="A"?sA:1-sA;out[u]={res:s===1?"W":s===0?"L":"D",opp:ps.filter(function(x){return ((m.teams||{})[x]==="B"?"B":"A")!==mine}),odds:mine==="A"?eA:1-eA,vp:tot[u]}});
          }
        }else{
          var kk=K/(ps.length-1);
          for(var i=0;i<ps.length;i++)for(var j=i+1;j<ps.length;j++){var x=ps[i],y=ps[j],ex=1/(1+Math.pow(10,(r(y)-r(x))/400)),sx=tot[x]>tot[y]?1:tot[x]<tot[y]?0:.5,d=kk*(sx-ex);D[x]+=d;D[y]-=d}
          var rank=ps.slice().sort(function(x,y){return tot[y]-tot[x]});
          ps.forEach(function(u){var pl=rank.indexOf(u)+1;out[u]={res:pl===1&&tot[rank[0]]!==tot[rank[1]]?"W":pl===1?"D":"L",place:pl,opp:ps.filter(function(x){return x!==u}),vp:tot[u]}});
        }
        ps.forEach(function(u){R[u]=r(u)+D[u];if(out[u]){out[u].d=D[u];out[u].r=R[u]}});
      }
      byMatch[m.id]={leader:ld,p:out,multi:it.k==="x"};
      Object.keys(out).forEach(function(u){var e=out[u];e.id=m.id;e.t=it.t;e.multi=it.k==="x";e.type=m.type||(it.k==="x"?"multi":"");push(u,e);if(e.res==="W")W[u]=(W[u]||0)+1});
    });
    return {R:R,G:G,H:H,W:W,byMatch:byMatch,leader:leader()};
  }
  function multiVP(m,u){var v=(m.vp||{})[u];if(Array.isArray(v))return v.reduce(function(a,x){return a+(Number(x)||0)},0);return Number(v)||0}
  function load(){
    if(ST.loading)return ST.loading;
    ST.loading=Promise.all([
      App.db.collection("matches").where("status","==","done").get().then(function(s){return s.docs.map(function(d){return Object.assign({id:d.id},d.data())})}),
      App.db.collection("multi").where("status","==","done").get().then(function(s){return s.docs.map(function(d){return Object.assign({id:d.id},d.data())})}).catch(function(){return []})
    ]).then(function(x){ST.matches=x[0];ST.multi=x[1];ST.calc=compute(x[0],x[1]);ST.ready=true;var w=ST.waiters;ST.waiters=[];w.forEach(function(f){try{f()}catch(e){console.warn(e)}});return ST.calc}).catch(function(e){console.warn("ELO",e);ST.loading=null;throw e});
    return ST.loading;
  }
  /* reîncarcă (după un meci nou încheiat) */
  function refresh(){ST.loading=null;ST.ready=false;return load()}
  function whenReady(cb){if(ST.ready){cb(ST.calc);return true}ST.waiters.push(function(){cb(ST.calc)});load().catch(function(){});return false}
  function rating(u){var c=ST.calc;return c?Math.round(c.R[u]==null?BASE:c.R[u]):BASE}
  function games(u){var c=ST.calc;return c?(c.G[u]||0):0}
  function odds(a,b){var ra=ST.calc&&ST.calc.R[a]!=null?ST.calc.R[a]:BASE,rb=ST.calc&&ST.calc.R[b]!=null?ST.calc.R[b]:BASE;return 1/(1+Math.pow(10,(rb-ra)/400))}
  function pl(n,a,b){return n+" "+(n===1?a:b)}
  function sgn(d){d=Math.round(d);return (d>0?"+":d<0?"−":"±")+Math.abs(d)}
  function her(u,sz,army){return window.JHH?JHH.of(u,sz,"",army):""}
  /* bara de șanse înainte de meci + rezultatul ELO după meci (în match.html) */
  function matchHtml(m,rerender){
    if(!ST.ready){whenReady(function(){if(rerender)rerender()});return '<div class="elo-box elo-wait">⚖ Cogitatorul calculează șansele…</div>'}
    if(m.status==="done"){
      var bm=ST.calc.byMatch[m.id];
      if(!bm){if(!ST._re||ST._re!==m.id){ST._re=m.id;refresh().then(function(){if(rerender)rerender()}).catch(function(){})}return ""}
      return '<div class="elo-box elo-res">'+["a","b"].map(function(s){var u=m[s],e=bm.p[u];if(!e)return "";
        return '<div class="elo-side elo-'+(e.d>=0?"up":"down")+'">'+her(u,30,(m["p"+s]||{}).army)+'<div><b>'+esc(dn(u))+'</b><span class="elo-d">'+sgn(e.d)+' ELO</span><small>acum '+Math.round(e.r)+'</small>'
          +(e.up?'<em class="elo-tag up">⚡ Surpriză!</em>':'')+(e.bounty?'<em class="elo-tag bty">🎯 Recompensa încasată</em>':'')+'</div></div>'}).join("")+'</div>';
    }
    var pa=odds(m.a,m.b),A=Math.round(pa*100),ld=ST.calc.leader,ga=games(m.a),gb=games(m.b);
    return '<div class="elo-box elo-odds"><div class="elo-oh"><span>⚖ Șansele cogitatorului</span>'+(ld===m.a||ld===m.b?'<em class="elo-tag bty">🎯 Recompensă pe capul lui '+esc(dn(ld))+'</em>':'')+'</div>'
      +'<div class="elo-bar"><div class="elo-pa" style="--w:'+A+'%">'+her(m.a,26,(m.pa||{}).army)+'<b>'+A+'%</b></div><div class="elo-pb" style="--w:'+(100-A)+'%"><b>'+(100-A)+'%</b>'+her(m.b,26,(m.pb||{}).army)+'</div></div>'
      +'<div class="elo-ns"><span>'+esc(dn(m.a))+' · '+rating(m.a)+(ga<PROV?' <small>(provizoriu)</small>':'')+'</span><span>'+esc(dn(m.b))+' · '+rating(m.b)+(gb<PROV?' <small>(provizoriu)</small>':'')+'</span></div>'
      +(A<UPSET*100||A>100-UPSET*100?'<div class="legend">Dacă '+esc(dn(A<50?m.a:m.b))+' câștigă, e o surpriză: primește +25% ELO.</div>':'')+'</div>';
  }
  /* clasamentul ELO (stats.html) */
  function boardHtml(){
    var c=ST.calc;if(!c)return '<p class="empty">Se încarcă…</p>';
    var us=Object.keys(c.R).filter(function(u){return (App.players||[]).some(function(p){return p.name===u})}).sort(function(x,y){return c.R[y]-c.R[x]});
    if(!us.length)return '<p class="empty">Nu există încă meciuri încheiate.</p>';
    return '<div class="elo-board">'+us.map(function(u,i){var h=c.H[u]||[],last=h.slice(-5),tr=last.reduce(function(a,e){return a+e.d},0),prov=(c.G[u]||0)<PROV;
      return '<div class="elo-row'+(u===c.leader?' lead':'')+(u===App.me?' me':'')+'" role="button" tabindex="0" data-prof="'+esc(u)+'" style="--i:'+i+'"><span class="elo-pos">'+(i+1)+'</span>'+her(u,32)+'<span class="elo-nm"><b>'+esc(dn(u))+'</b><small>'+pl(c.G[u]||0,"meci","meciuri")+' · '+pl(c.W[u]||0,"victorie","victorii")+(prov?' · provizoriu':'')+(u===c.leader?' · 🎯 recompensă pe capul lui':'')+'</small></span>'
        +'<span class="elo-spark">'+spark(h.map(function(e){return e.r}))+'</span><span class="elo-r"><b>'+Math.round(c.R[u])+'</b><small class="'+(tr>=0?"up":"down")+'">'+sgn(tr)+'</small></span></div>'}).join("")+'</div>'
      +'<p class="legend">Ratingul pornește de la 1200 și se schimbă după fiecare meci încheiat: câștigi mai mult când bați pe cineva mai bun. Victoria cu sub 35% șanse e o surpriză (+25%). Cine îl învinge pe liderul clasamentului încasează recompensa (+'+BOUNTY+'). Cifra mică: schimbarea din ultimele 5 meciuri.</p>';
  }
  function spark(vals,w,h){w=w||64;h=h||20;var v=[BASE].concat(vals||[]).slice(-12);if(v.length<2)return "";var mn=Math.min.apply(null,v),mx=Math.max.apply(null,v),rg=mx-mn||1;
    var pts=v.map(function(x,i){return (i*(w-4)/(v.length-1)+2).toFixed(1)+","+(h-2-(x-mn)*(h-4)/rg).toFixed(1)}).join(" ");
    return '<svg class="spark" viewBox="0 0 '+w+' '+h+'" width="'+w+'" height="'+h+'" aria-hidden="true"><polyline points="'+pts+'" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"/></svg>'}
  /* adversari propuși pentru un amical: rating apropiat + cât timp n-ați mai jucat */
  function suggest(me,n){
    var c=ST.calc;if(!c)return [];var rm=c.R[me]==null?BASE:c.R[me],now=Date.now(),last={},met={};
    (c.H[me]||[]).forEach(function(e){(e.opp||[]).forEach(function(o){last[o]=Math.max(last[o]||0,e.t);met[o]=(met[o]||0)+1})});
    return (App.players||[]).filter(function(p){return p.name!==me}).map(function(p){
      var u=p.name,ro=c.R[u]==null?BASE:c.R[u],gap=Math.abs(ro-rm),days=last[u]?Math.floor((now-last[u])/864e5):null,o=odds(me,u);
      var score=gap/8-(days==null?25:Math.min(30,days/2))-(Math.abs(o-.5)<.1?10:0),why=[];
      if(Math.abs(o-.5)<.1)why.push("meci echilibrat");
      if(days==null)why.push("nu v-ați înfruntat niciodată");else if(days>=21)why.push("n-ați mai jucat de "+days+" de zile");
      if(u===c.leader)why.push("🎯 are recompensă pe cap");
      return {u:u,r:Math.round(ro),odds:o,why:why,score:score,met:met[u]||0};
    }).sort(function(x,y){return x.score-y.score}).slice(0,n||3);
  }
  function suggestHtml(me){
    if(!ST.ready)return '<p class="sub">Cogitatorul caută adversari potriviți…</p>';
    var s=suggest(me,3);if(!s.length)return "";
    return '<div class="elo-sug">'+s.map(function(x,i){return '<button type="button" class="elo-sg" data-opp="'+esc(x.u)+'" style="--i:'+i+'">'+her(x.u,40)+'<span><b>'+esc(dn(x.u))+'</b><small>ELO '+x.r+' · șansele tale '+Math.round(x.odds*100)+'%</small>'+(x.why.length?'<em>'+esc(x.why.join(" · "))+'</em>':'')+'</span></button>'}).join("")+'</div>';
  }
  return {load:load,refresh:refresh,whenReady:whenReady,compute:compute,rating:rating,games:games,odds:odds,matchHtml:matchHtml,boardHtml:boardHtml,suggest:suggest,suggestHtml:suggestHtml,spark:spark,sgn:sgn,state:function(){return ST},multiVP:multiVP,BASE:BASE,PROV:PROV};
})();
