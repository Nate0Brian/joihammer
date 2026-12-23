/* Sectorul JoiHammer: harta galactică permanentă a grupului.
   Proprietarii sistemelor se calculează din meciurile încheiate (în ordine cronologică, din sezonul curent):
   câștigătorul cucerește un sistem de la cel învins (întâi pe front, lângă teritoriul lui), remiza nu schimbă nimic.
   Free-for-all: câștigătorul ia un sistem de la ultimul clasat. 2 contra 2: fiecare câștigător ia câte un sistem de la un învins.
   Adminul controlează sectorul prin documentul sector/state: {name, season, seasonStart, overrides:[{t,sys,owner}], ignore:[matchId], history:[...]}.
   Evenimentele (furtuni, răzvrătiri, relicve…) sunt descrise mai jos, la „Evenimentele Sectorului”. Cere js/relics.js încărcat înainte. */
var JHS=(function(){
  var SYS=[
    ["varn","Varn","Lume-fortăreață",120,110],["ossuar","Ossuar Prime","Lume-mormânt",250,70],["kethris","Kethris","Lume-forjă",380,130],["morvane","Morvane","Lume-stup",520,80],["halcyon","Odihna lui Halcyon","Lume-altar",660,120],["drusk","Drusk","Lume moartă",800,70],["ilium","Ilium Secundus","Lume agricolă",920,150],
    ["calvarion","Calvarion","Lume-cetate",80,250],["nyx","Nyx Tertius","Gigant gazos",210,215],["sarthis","Sarthis","Lume-junglă",330,280],["gorvane","Gorvane","Lume-deșert",470,230],["pyrr","Pyrr","Lume vulcanică",600,270],["velmor","Velmor","Lume-oceanică",730,220],["astrakhan","Poarta Astrakhan","Stație de warp",870,290],
    ["tessaly","Tessaly","Lume-grădină",140,390],["corvanis","Corvanis","Lume-închisoare",270,350],["umbra","Umbra Majoris","Nebuloasă întunecată",410,400],["kharak","Kharak","Lume-minieră",540,370],["seraphis","Seraphis","Lume-catedrală",680,410],["dunmoor","Dunmoor","Lume mlăștinoasă",810,380],["ixion","Ixion","Lume-forjă",940,440],
    ["valdris","Valdris","Lume-stup",90,520],["mortane","Abisul Mortane","Lume-mormânt",230,500],["eresh","Eresh","Lume de gheață",360,550],["thule","Thule","Lume-fortăreață",500,510],["cindral","Cindral","Lume de cenușă",640,560],["voxhollow","Vox Hollow","Releu astropatic",770,520],["ashkar","Ashkar","Lume barbară",900,580]
  ];
  var W=1000,H=640,BY={};SYS.forEach(function(s){var jx=(hash(s[0])%37)-18,jy=(hash(s[0]+"y")%31)-15;BY[s[0]]={id:s[0],n:s[1],k:s[2],x:Math.max(60,Math.min(W-60,s[3]+jx)),y:Math.max(60,Math.min(H-50,s[4]+jy))}});
  /* rutele: fiecare sistem cu cei mai apropiați 3 vecini (simetric) */
  var ADJ={},LANES=[];(function(){var ids=SYS.map(function(s){return s[0]});ids.forEach(function(a){ADJ[a]=ADJ[a]||{}});ids.forEach(function(a){var A=BY[a];ids.filter(function(b){return b!==a}).sort(function(p,q){return d2(A,BY[p])-d2(A,BY[q])}).slice(0,3).forEach(function(b){ADJ[a][b]=1;ADJ[b]=ADJ[b]||{};ADJ[b][a]=1})});var seen={};ids.forEach(function(a){Object.keys(ADJ[a]).forEach(function(b){var k=a<b?a+"|"+b:b+"|"+a;if(!seen[k]){seen[k]=1;LANES.push([a,b])}})})})();
  function d2(a,b){return (a.x-b.x)*(a.x-b.x)+(a.y-b.y)*(a.y-b.y)}
  function hash(s){var h=2166136261;s=String(s);for(var i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return (h>>>0)}
  function pick(list,seed){return list.length?list.slice().sort().map(function(x){return x})[hash(seed)%list.length]:null}
  /* ===== Evenimentele Sectorului =====
     Se calculează la fel pe fiecare telefon, din calendar + starea hărții: nu scrie nimeni nimic în Firestore.
     Un eveniment apare la o „bătaie” de calendar (lunea, 06:00 UTC), dar numai dacă s-a jucat ceva în ultimele 7 zile.
     Adminul controlează prin sector/state: evSegs:[{t,mode}] (ritmul, de când), evForce:[{t,type}] (declanșat manual),
     evSkip:[t] (anulat), relicLog:[...] (relicvele sezoanelor trecute), relFx:{on,t:{id:text}} (efecte scrise de admin).
     Tipuri: storm, rebel, reinf, xenos, lane, crusade (schimbă harta) · relic, siege, hulk, trader (aduc relicve). */
  var DAY=864e5,WEEK=7*DAY,EV_EPOCH=Date.UTC(2026,11,28,6,0,0);
  var EV_MODES={off:"Oprite",week:"Săptămânal, lunea",twice:"De două ori pe săptămână, luni și vineri",two:"La două săptămâni, lunea"};
  var EV_TYPES={storm:["🌀","Furtună warp"],rebel:["✊","Răzvrătire"],reinf:["🚀","Întăriri"],xenos:["👾","Invazie xenos"],lane:["🛰","Rută de warp"],crusade:["⚔","Cruciadă"],relic:["💠","Relicvă descoperită"],siege:["🏰","Comoara asediată"],hulk:["🛸","Space Hulk în derivă"],trader:["⚖","Negustorul rătăcitor"]};
  var EV_BAG=[["storm",2],["rebel",2],["reinf",2],["xenos",2],["lane",1],["crusade",1],["relic",4],["siege",3],["hulk",1],["trader",2]];
  /* ce fel de relicvă se găsește pe fiecare tip de lume */
  var KCAT={"Lume-fortăreață":"w","Lume de cenușă":"w","Lume vulcanică":"w","Lume-cetate":"a","Lume-închisoare":"a","Lume-oceanică":"a","Lume-forjă":"t","Stație de warp":"t","Releu astropatic":"t","Lume-minieră":"t","Lume-altar":"s","Lume-catedrală":"s","Lume-mormânt":"s","Lume-grădină":"s","Lume-junglă":"x","Lume moartă":"x","Gigant gazos":"x","Nebuloasă întunecată":"x","Lume de gheață":"x","Lume mlăștinoasă":"x","Lume-stup":"r","Lume agricolă":"r","Lume barbară":"r","Lume-deșert":"r"};
  function evSegs(st){var s=((st&&st.evSegs)||[]).filter(function(x){return x&&x.t&&EV_MODES[x.mode]}).sort(function(a,b){return a.t-b.t});return s.length&&s[0].t<=EV_EPOCH?s:[{t:EV_EPOCH,mode:"week"}].concat(s)}
  function evMode(st){var s=evSegs(st);return s[s.length-1].mode}
  function evTicks(st,from,to){
    var segs=evSegs(st),out=[];
    segs.forEach(function(s,i){
      var a=Math.max(s.t,from),b=Math.min(to,i+1<segs.length?segs[i+1].t-1:to);if(s.mode==="off"||a>b)return;
      for(var k=Math.floor((a-EV_EPOCH)/WEEK)-1;;k++){var mon=EV_EPOCH+k*WEEK;if(mon>b)break;
        if(mon>=a&&(s.mode!=="two"||k%2===0))out.push(mon);
        if(s.mode==="twice"){var fri=mon+4*DAY;if(fri>=a&&fri<=b)out.push(fri)}}
    });
    return out.sort(function(x,y){return x-y});
  }
  function evNext(st,now){return evTicks(st,now+1,now+15*DAY)[0]||null}
  /* calculul proprietarilor, al evenimentelor și al relicvelor */
  function compute(matches,multi,st,nowArg){
    st=st||{};var now=Number(nowArg)||Date.now(),t0=Number(st.seasonStart||0),ign={},skip={},own={},since={},news=[],EVS=[],REL={};
    var IDS=SYS.map(function(s){return s[0]}),arch=(st.relicLog||[]).filter(function(o){return o&&window.JHR&&JHR.BY[o.id]});
    (st.ignore||[]).forEach(function(i){ign[i]=1});(st.evSkip||[]).forEach(function(t){skip[t]=1});
    var ev=[],all=[];
    (matches||[]).forEach(function(m){if(m.status!=="done"||m.wo||ign[m.id]||!m.a||!m.b||m.a===m.b)return;var t=Number(m.doneAt||m.n||0),won=m.winner==="a"||m.winner==="b";
      all.push({t:t,pl:[m.a,m.b],w:won?[m.winner==="a"?m.a:m.b]:[]});
      if(won&&t>=t0)ev.push({t:t,k:0,id:m.id,pairs:[[m.winner==="a"?m.a:m.b,m.winner==="a"?m.b:m.a]],type:m.type})});
    (multi||[]).forEach(function(m){if(m.status!=="done"||ign[m.id]||!m.players)return;var t=Number(m.doneAt||m.n||0),dec=!!m.winner&&m.winner!=="draw";
      all.push({t:t,pl:m.players.slice(),w:!dec?[]:m.mode==="teams"?m.players.filter(function(u){return (m.teams||{})[u]===m.winner}):[m.winner]});
      if(!dec||t<t0)return;var pairs=[];
      if(m.mode==="teams"){var W1=m.players.filter(function(u){return (m.teams||{})[u]===m.winner}),L1=m.players.filter(function(u){return (m.teams||{})[u]!==m.winner});W1.forEach(function(w,i){if(L1[i])pairs.push([w,L1[i]])})}
      else{var tot=function(u){return ((m.vp||{})[u]||[]).reduce(function(a,x){return a+(Number(x)||0)},0)},last=m.players.slice().sort(function(x,y){return tot(x)-tot(y)})[0];if(last&&last!==m.winner)pairs.push([m.winner,last])}
      ev.push({t:t,k:0,id:m.id,pairs:pairs,type:"multi"})});
    (st.overrides||[]).forEach(function(o){if(BY[o.sys]&&Number(o.t||0)>=t0)ev.push({t:Number(o.t||0),k:1,ov:o})});
    evTicks(st,Math.max(t0,1),now).forEach(function(t){ev.push({t:t,k:2,tick:true})});
    (st.evForce||[]).forEach(function(f){var t=Number(f&&f.t||0);if(t>=t0&&t<=now)ev.push({t:t,k:2,tick:true,force:f.type||"any"})});
    ev.sort(function(x,y){return x.t-y.t||x.k-y.k});
    function terr(u){return IDS.filter(function(s){return own[s]===u})}
    function free(){return IDS.filter(function(s){return !own[s]})}
    function act(e,t){return !!e.until&&t>=e.t&&t<e.until}
    function stormed(s,t){return EVS.some(function(e){return e.type==="storm"&&e.sys===s&&act(e,t)})}
    function xen(s){return EVS.some(function(e){return e.type==="xenos"&&!e.done&&e.sys===s})}
    function nb(s,t){var o=Object.keys(ADJ[s]);EVS.forEach(function(e){if(e.type==="lane"&&act(e,t)){if(e.sys===s)o.push(e.sys2);else if(e.sys2===s)o.push(e.sys)}});return o}
    function pend(type){return EVS.filter(function(e){return !e.done&&e.type===type})}
    function prize(e){return (e.type==="relic"||e.type==="siege")&&!e.done}
    function award(e,u,t){e.done=true;e.res={u:u,t:t};REL[e.relic]={id:e.relic,u:u,t:t,sys:e.sys||null,how:e.type,season:st.season||1};news.push({t:t,rel:e.relic,w:u,how:e.type,sys:e.sys||null})}
    /* o victorie: w ia un sistem de la l. Sistemele cu relicvă au întâietate; cele izolate de furtună sau ocupate de xenos nu pot fi luate. */
    function take(w,l,t,seed,mid,type){
      var can=function(s){return !stormed(s,t)&&!xen(s)},mine=terr(w),front={},target=null;
      mine.forEach(function(s){nb(s,t).forEach(function(n){if(own[n]!==w)front[n]=1})});
      var fr=Object.keys(front).filter(can),lf=fr.filter(function(s){return own[s]===l}),ff=fr.filter(function(s){return !own[s]}),lo=terr(l).filter(can),fs=free().filter(can);
      var pz=EVS.filter(prize).map(function(e){return e.sys}).filter(can);
      target=pick(pz.filter(function(s){return own[s]===l}),seed)||pick(pz.filter(function(s){return !own[s]}),seed);
      if(!target){if(!mine.length)target=lo.length&&fs.length<4?pick(lo,seed):pick(fs.length?fs:lo,seed);else target=pick(lf,seed)||pick(lo,seed)||pick(ff,seed)||pick(fs,seed)}
      if(!target)return;var prev=own[target]||null;own[target]=w;since[target]=t;news.push({t:t,sys:target,w:w,l:prev,mid:mid,vs:l,type:type});
      EVS.forEach(function(e){if(prize(e)&&e.late&&e.sys===target)award(e,w,t)});
    }
    /* închide evenimentele ajunse la termen până la momentul t */
    function settle(t){
      EVS.forEach(function(e){if(e.done||!e.until||e.until>t)return;
        if(e.type==="relic"||e.type==="siege"){if(e.late)return;if(own[e.sys])award(e,own[e.sys],e.until);else e.late=true}
        else if(e.type==="trader"){var c={},w={},last={};all.forEach(function(m){if(m.t>=e.t&&m.t<e.until)m.pl.forEach(function(u){c[u]=(c[u]||0)+1;last[u]=m.t;if(m.w.indexOf(u)>=0)w[u]=(w[u]||0)+1})});
          var us=Object.keys(c).sort(function(a,b){return c[b]-c[a]||(w[b]||0)-(w[a]||0)||last[a]-last[b]||(a<b?-1:1)});
          if(us.length)award(e,us[0],e.until);else{e.done=true;e.lost=true}}
        else e.done=true;
      });
    }
    function pool(){var used={};arch.forEach(function(o){used[o.id]=1});Object.keys(REL).forEach(function(i){used[i]=1});EVS.forEach(function(e){if(e.relic&&!e.lost)used[e.relic]=1});return window.JHR?JHR.CAT.filter(function(r){return !used[r.id]}):[]}
    function relicFor(sys,pref,seed){var P=pool(),L=[];if(!P.length)return null;
      for(var i=0;i<pref.length&&!L.length;i++)L=P.filter(function(r){return r.r===pref[i]});
      if(sys){var c=KCAT[BY[sys].k],M=L.filter(function(r){return r.c===c});if(M.length)L=M}
      return pick(L.map(function(r){return r.id}),seed)}
    /* alege și aplică evenimentul unei bătăi de calendar */
    function roll(T,force){
      var cnt={};IDS.forEach(function(s){if(own[s])cnt[own[s]]=(cnt[own[s]]||0)+1});
      var lead=Object.keys(cnt).sort(function(a,b){return cnt[b]-cnt[a]||(a<b?-1:1)})[0]||null,busy={};
      EVS.forEach(function(e){if(e.sys&&(!e.done||act(e,T)))busy[e.sys]=1;if(e.sys2&&act(e,T))busy[e.sys2]=1});
      var fr=IDS.filter(function(s){return !own[s]&&!busy[s]}),ow=IDS.filter(function(s){return own[s]&&!busy[s]});
      var seed="ev:"+(st.season||1)+":"+T,last=EVS.length?EVS[EVS.length-1].type:null,bag=[],order=[],rare=hash(seed+"r")%3===0?["r","c","l"]:["c","r","l"];
      EV_BAG.forEach(function(w){for(var i=0;i<w[1];i++)bag.push(w[0])});
      for(var i=0;i<80&&order.length<EV_BAG.length;i++){var ty=bag[hash(seed+":"+i)%bag.length];if(order.indexOf(ty)<0)order.push(ty)}
      if(order[0]===last)order.push(order.shift());
      if(force&&EV_TYPES[force])order.unshift(force);
      var mk={
        storm:function(){var s=pick(ow.length?ow:fr,seed+"s");return s?{sys:s,until:T+WEEK,o:own[s]||null}:null},
        rebel:function(){if(!lead||cnt[lead]<3)return null;var s=pick(ow.filter(function(x){return own[x]===lead}),seed+"s");if(!s)return null;delete own[s];since[s]=T;return {sys:s,u:lead}},
        reinf:function(){if(!lead||!fr.length)return null;var pl={};all.forEach(function(m){if(m.t>=t0&&m.t<T)m.pl.forEach(function(u){pl[u]=1})});
          var us=Object.keys(pl).filter(function(u){return u!==lead}).sort(function(a,b){return (cnt[a]||0)-(cnt[b]||0)||(a<b?-1:1)});if(!us.length)return null;
          var u=us[0],near={};terr(u).forEach(function(s){nb(s,T).forEach(function(n){near[n]=1})});
          var c=fr.filter(function(s){return near[s]}),s=pick(c.length?c:fr,seed+"s");own[s]=u;since[s]=T;return {sys:s,u:u}},
        xenos:function(){var c=fr.length?fr:(lead&&cnt[lead]>=2?ow.filter(function(x){return own[x]===lead}):[]),s=pick(c,seed+"s");if(!s)return null;var o=own[s]||null;delete own[s];since[s]=T;return {sys:s,o:o}},
        lane:function(){var a=pick(IDS,seed+"a"),b=pick(IDS.filter(function(x){return x!==a&&!ADJ[a][x]&&d2(BY[a],BY[x])>9e4&&!busy[x]}),seed+"b");return b?{sys:a,sys2:b,until:T+WEEK}:null},
        crusade:function(){return {until:T+WEEK}},
        relic:function(){if(!fr.length)return null;var s=pick(fr,seed+"s"),r=relicFor(s,rare,seed+"q");return r?{sys:s,relic:r,until:T+WEEK}:null},
        siege:function(){if(!ow.length)return null;var rc={},mn=1e9;arch.forEach(function(o){rc[o.u]=(rc[o.u]||0)+1});Object.keys(REL).forEach(function(i){rc[REL[i].u]=(rc[REL[i].u]||0)+1});
          ow.forEach(function(x){mn=Math.min(mn,rc[own[x]]||0)});var s=pick(ow.filter(function(x){return (rc[own[x]]||0)===mn}),seed+"s"),r=relicFor(s,rare,seed+"q");return r?{sys:s,relic:r,until:T+WEEK,o:own[s]}:null},
        hulk:function(){var r=relicFor(null,["l","r","c"],seed+"q");return r?{relic:r}:null},
        trader:function(){var r=relicFor(null,["c","r","l"],seed+"q");return r?{relic:r,until:T+WEEK}:null}
      };
      for(var j=0;j<order.length;j++){var e=mk[order[j]]();if(e){e.type=order[j];e.t=T;e.id="e"+T;if(force)e.forced=true;if(!e.until&&!e.relic&&e.type!=="xenos")e.done=true;EVS.push(e);news.push({t:T,ev:e});return}}
    }
    ev.forEach(function(e){
      settle(e.t);
      if(e.ov){var prev=own[e.ov.sys]||null;if(e.ov.owner)own[e.ov.sys]=e.ov.owner;else delete own[e.ov.sys];since[e.ov.sys]=e.t;news.push({t:e.t,sys:e.ov.sys,w:e.ov.owner||null,l:prev,admin:true});return}
      if(e.tick){if(skip[e.t])return;if(!e.force&&!all.some(function(m){return m.t>=e.t-WEEK&&m.t<e.t}))return;roll(e.t,e.force);return}
      var cr=EVS.some(function(x){return x.type==="crusade"&&act(x,e.t)});
      e.pairs.forEach(function(p,pi){take(p[0],p[1],e.t,e.id+":"+pi,e.id,e.type);if(cr)take(p[0],p[1],e.t,e.id+":"+pi+":c",e.id,e.type)});
      var W=e.pairs[0]&&e.pairs[0][0];if(!W)return;
      var x=pend("xenos")[0];if(x){own[x.sys]=W;since[x.sys]=e.t;x.done=true;x.res={u:W,t:e.t};news.push({t:e.t,sys:x.sys,w:W,l:null,mid:e.id,lib:true})}
      var hk=pend("hulk")[0];if(hk)award(hk,W,e.t);
    });
    settle(now);
    var cnt={};Object.keys(own).forEach(function(s){cnt[own[s]]=(cnt[own[s]]||0)+1});
    var rank=Object.keys(cnt).sort(function(a,b){return cnt[b]-cnt[a]});
    var fx={storm:{},xenos:{},prize:{},lanes:[],crusade:0,hulk:null,trader:null};
    EVS.forEach(function(e){
      if(e.type==="storm"){if(act(e,now))fx.storm[e.sys]=e.until}
      else if(e.type==="xenos"){if(!e.done)fx.xenos[e.sys]=1}
      else if(prize(e))fx.prize[e.sys]=e.relic;
      else if(e.type==="lane"){if(act(e,now))fx.lanes.push([e.sys,e.sys2])}
      else if(e.type==="crusade"){if(act(e,now))fx.crusade=e.until}
      else if(e.type==="hulk"&&!e.done)fx.hulk=e;
      else if(e.type==="trader"&&!e.done)fx.trader=e});
    var relics=arch.map(function(o){return Object.assign({arch:true},o)}).concat(Object.keys(REL).map(function(k){return REL[k]})).sort(function(a,b){return a.t-b.t});
    news.sort(function(a,b){return a.t-b.t});
    return {own:own,since:since,news:news.reverse(),cnt:cnt,rank:rank,total:SYS.length,ev:EVS,fx:fx,relics:relics,now:now,next:evNext(st,now),mode:evMode(st)};
  }
  /* textul unui eveniment, pentru briefing, știri și ecranul serii: {ic,title,lines:[html],res:html} */
  function dshort(t){var d=new Date(t);return String(d.getDate()).padStart(2,"0")+"."+String(d.getMonth()+1).padStart(2,"0")}
  function bb(s){return '<b>'+esc(s)+'</b>'}
  function evInfo(e){
    var T=EV_TYPES[e.type]||["✠","Eveniment"],S=e.sys&&BY[e.sys],S2=e.sys2&&BY[e.sys2],r=e.relic&&window.JHR&&JHR.BY[e.relic],rn=bb(r?r.n:"necunoscută"),L=[],res="",dl=e.until?bb(dshort(e.until)):"";
    if(e.type==="storm"){L.push(bb(S.n)+' e izolat de o furtună warp.');L.push('Nu poate fi cucerit de nimeni până pe '+dl+'.');if(e.o)L.push('Până atunci rămâne al lui '+bb(dn(e.o))+'.')}
    else if(e.type==="rebel"){L.push(bb(S.n)+' s-a răzvrătit împotriva lui '+bb(dn(e.u))+' și e din nou liber.');L.push('Următoarele victorii îl pot cuceri.')}
    else if(e.type==="reinf"){L.push(bb(dn(e.u))+' primește întăriri și ocupă '+bb(S.n)+'.');L.push('Cine are cele mai puține sisteme nu rămâne în urmă.')}
    else if(e.type==="xenos"){L.push('O flotă xenos a ocupat '+bb(S.n)+'.');if(e.o)L.push('Sistemul a fost luat de la '+bb(dn(e.o))+'.');L.push('Prima victorie de acum înainte îl eliberează, iar câștigătorul îl păstrează.');if(e.res)res='Eliberat de '+bb(dn(e.res.u))+'.'}
    else if(e.type==="lane"){L.push('S-a deschis o rută de warp între '+bb(S.n)+' și '+bb(S2.n)+'.');L.push('Până pe '+dl+' cele două sisteme sunt vecine, deci frontul se mută.')}
    else if(e.type==="crusade"){L.push('Sectorul intră în cruciadă.');L.push('Până pe '+dl+' fiecare victorie cucerește două sisteme în loc de unul.')}
    else if(e.type==="relic"){L.push('Relicva '+rn+' a fost descoperită pe '+bb(S.n)+', un sistem liber.');L.push('Orice victorie cucerește acum întâi acest sistem.');L.push('Cine îl stăpânește pe '+dl+' păstrează relicva pentru totdeauna.')}
    else if(e.type==="siege"){L.push('Relicva '+rn+' e îngropată pe '+bb(S.n)+', sistemul lui '+bb(dn(e.o))+'.');L.push('Cine îl învinge pe '+bb(dn(e.o))+' îi ia sistemul.');L.push('Cine îl stăpânește pe '+dl+' păstrează relicva pentru totdeauna.')}
    else if(e.type==="hulk"){L.push('Un Space Hulk a ieșit din warp cu '+rn+' la bord.');L.push('Prima victorie de acum înainte îl abordează și ia relicva.')}
    else if(e.type==="trader"){L.push('Un negustor rătăcitor oferă '+rn+' celui mai activ comandant.');L.push('Cine joacă cele mai multe bătălii până pe '+dl+' primește relicva, indiferent de rezultat.');if(e.lost)res='Nu s-a jucat nicio bătălie, așa că negustorul a plecat mai departe.'}
    if(e.relic&&e.res)res='Relicva a ajuns la '+bb(dn(e.res.u))+'.';
    else if(e.late)res='Sistemul e încă liber: primul care îl cucerește ia relicva.';
    return {ic:T[0],title:T[1],lines:L,res:res,sys:e.sys||null,relic:e.relic||null};
  }
  function col(u){if(!u)return "#3a3f46";var p=(App.players||[]).filter(function(x){return x.name===u})[0];return window.JHH?JHH.palette(p&&p.army,p&&p.her)[0]:"#8a6a1f"}
  function col2(u){var p=(App.players||[]).filter(function(x){return x.name===u})[0];return window.JHH?JHH.palette(p&&p.army,p&&p.her)[2]:"#d2aa4f"}
  /* culoarea vizibilă pe fundalul întunecat: cea mai luminoasă dintre câmp și bordură, deschisă dacă e prea închisă */
  function hex(h){h=String(h||"#000").replace("#","");if(h.length===3)h=h.replace(/./g,"  /* aspectul fiecărui tip de lume  /* aspectul fiecărui tip de lume");var n=parseInt(h,16)||0;return [(n>>16)&255,(n>>8)&255,n&255]}
  function lum(h){var c=hex(h);return c[0]*.299+c[1]*.587+c[2]*.114}
  function vis(u){var a=col(u),b=col2(u),c=lum(a)>=lum(b)?a:b;if(lum(c)<90){var v=hex(c).map(function(x){return Math.min(255,Math.round(x+(255-x)*.5))});c="rgb("+v.join(",")+")"}return c}
  /* aspectul fiecărui tip de lume: [culoare luminată, culoare umbră, atmosferă, rază, textură] */
  var LOOK={
    "Lume-fortăreață":["#a9b0b8","#2c3138","#9fb4c8",19,"lights"],"Lume-cetate":["#b8ad98","#3a342a","#d8c8a0",19,"lights"],
    "Lume-mormânt":["#7f9a7c","#1d2a20","#7dffb0",18,"glyph"],"Lume-forjă":["#d9773a","#3b160a","#ffb070",20,"lava"],
    "Lume-stup":["#a39684","#2e2820","#c8b090",21,"lights"],"Lume-altar":["#e8d49a","#5a4620","#fff0c0",18,"lights"],"Lume-catedrală":["#ead9a8","#5a4a26","#fff3c8",19,"lights"],
    "Lume moartă":["#8a8580","#222","#999",15,"crater"],"Lume agricolă":["#a8bf5a","#2d3a14","#d8f0a0",18,"bands2"],
    "Gigant gazos":["#d9b27a","#4a3018","#f0d0a0",27,"bands"],"Lume-junglă":["#3f9a4a","#0f2a14","#9ff0a0",18,"swirl"],
    "Lume-deșert":["#dcae62","#4a3010","#ffd8a0",17,"bands2"],"Lume vulcanică":["#6a2a1a","#140605","#ff6a2a",17,"lava"],
    "Lume-oceanică":["#3a86d0","#081c3a","#9fd0ff",19,"swirl"],"Lume-grădină":["#5fb07a","#123020","#b0ffd0",18,"swirl"],
    "Lume-închisoare":["#6a7080","#181a22","#8890a8",16,"lights"],"Lume-minieră":["#a0704a","#2a1608","#d0a070",16,"crater"],
    "Lume mlăștinoasă":["#7a8a44","#1c220c","#c0d080",17,"swirl"],"Lume de gheață":["#e4f2fa","#3a5a70","#e0f6ff",18,"ice"],
    "Lume de cenușă":["#9a928a","#2a2420","#c0b0a0",16,"crater"],"Lume barbară":["#7f9a50","#1e2810","#c8e0a0",18,"swirl"],
    "Stație de warp":["#b08cff","#2a1a4a","#c8a0ff",13,"station"],"Releu astropatic":["#f0d080","#4a3410","#ffe0a0",13,"station"],
    "Nebuloasă întunecată":["#ff9a6a","#300","#ff7a4a",9,"dwarf"]
  };
  function look(k){return LOOK[k]||["#999","#222","#ccc",17,""]}
  /* harta SVG în stil hartă de navigație imperială. opts: {mini, sel, recent:ms, title} */
  var uid=0;
  function mapSvg(R,opts){
    opts=opts||{};var id="sx"+(++uid),now=Date.now(),rec=opts.recent||7*864e5,mini=!!opts.mini,h='',defs='';
    /* nebuloase: zgomot fractal colorat, așezat cu măști radiale */
    function neb(n,seed,freq,col,cx,cy,r,op){
      defs+='<filter id="'+id+'f'+n+'" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="'+freq+'" numOctaves="'+(mini?3:5)+'" seed="'+seed+'"/><feColorMatrix values="0 0 0 0 '+col[0]+' 0 0 0 0 '+col[1]+' 0 0 0 0 '+col[2]+' 0 0 0 1.6 -0.55"/></filter>'
        +'<radialGradient id="'+id+'m'+n+'" cx="'+cx+'" cy="'+cy+'" r="'+r+'"><stop offset="0" stop-color="#fff" stop-opacity="'+op+'"/><stop offset=".6" stop-color="#fff" stop-opacity="'+(op*.4)+'"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient><mask id="'+id+'k'+n+'"><rect width="'+W+'" height="'+H+'" fill="url(#'+id+'m'+n+')"/></mask>';
      return '<rect width="'+W+'" height="'+H+'" filter="url(#'+id+'f'+n+')" mask="url(#'+id+'k'+n+')"/>';
    }
    var bg='<rect width="'+W+'" height="'+H+'" fill="#04050a"/>'
      +'<rect width="'+W+'" height="'+H+'" fill="url(#'+id+'core)"/>'
      +neb(1,7,.0042,[.55,.18,.75],"18%","30%","55%",1)
      +neb(2,23,.0055,[.75,.16,.12],"88%","80%","45%",.95)
      +neb(3,41,.0038,[.16,.38,.75],"62%","42%","55%",.8)
      +neb(4,59,.009,[.9,.72,.45],"95%","8%","35%",.7);
    defs+='<radialGradient id="'+id+'core" cx="100%" cy="0%" r="75%"><stop offset="0" stop-color="#ffe2a8" stop-opacity=".55"/><stop offset=".25" stop-color="#c8783a" stop-opacity=".18"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>'
      +'<radialGradient id="'+id+'sh" cx="32%" cy="30%" r="78%"><stop offset="0" stop-color="#fff" stop-opacity=".35"/><stop offset=".35" stop-color="#fff" stop-opacity="0"/><stop offset=".62" stop-color="#000" stop-opacity=".15"/><stop offset="1" stop-color="#000" stop-opacity=".92"/></radialGradient>'
      +'<radialGradient id="'+id+'gl"><stop offset="0" stop-color="#fff" stop-opacity="1"/><stop offset=".2" stop-color="#fff" stop-opacity=".5"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>'
      +'<linearGradient id="'+id+'bd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".18" stop-color="#5a3010" stop-opacity=".5"/><stop offset=".3" stop-color="#fff" stop-opacity=".25"/><stop offset=".45" stop-color="#5a3010" stop-opacity=".55"/><stop offset=".55" stop-color="#fff" stop-opacity=".15"/><stop offset=".7" stop-color="#4a2808" stop-opacity=".5"/><stop offset=".85" stop-color="#fff" stop-opacity=".2"/><stop offset="1" stop-color="#000" stop-opacity="0"/></linearGradient>'
      +'<linearGradient id="'+id+'b2" x1="0" y1="0" x2=".3" y2="1"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset=".35" stop-color="#000" stop-opacity=".22"/><stop offset=".5" stop-color="#fff" stop-opacity=".12"/><stop offset=".7" stop-color="#000" stop-opacity=".2"/><stop offset="1" stop-color="#000" stop-opacity="0"/></linearGradient>'
      +'<filter id="'+id+'ter" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="'+(mini?14:22)+'"/></filter>'
      +'<filter id="'+id+'sw"><feTurbulence type="fractalNoise" baseFrequency=".09" numOctaves="2" seed="3"/><feDisplacementMap in="SourceGraphic" scale="6"/></filter>';
    Object.keys(LOOK).forEach(function(k,i){var L=LOOK[k];defs+='<radialGradient id="'+id+'p'+i+'" cx="35%" cy="32%" r="75%"><stop offset="0" stop-color="'+L[0]+'"/><stop offset="1" stop-color="'+L[1]+'"/></radialGradient><radialGradient id="'+id+'a'+i+'"><stop offset=".78" stop-color="'+L[2]+'" stop-opacity="0"/><stop offset=".86" stop-color="'+L[2]+'" stop-opacity=".55"/><stop offset="1" stop-color="'+L[2]+'" stop-opacity="0"/></radialGradient>'});
    var KI={};Object.keys(LOOK).forEach(function(k,i){KI[k]=i});
    /* stele: puncte fine + câteva stele mari cu raze */
    var st='',nS=mini?70:240;for(var i=0;i<nS;i++){var hx=hash("s"+i),x=hx%W,y=(hx>>>10)%H,big=i%23===0,r=big?1.6:(((hx>>>20)%4)*.28+.3),c=["#fff","#cfe0ff","#ffe8c8","#fff4e0"][(hx>>>4)%4];
      st+=big&&!mini?'<g transform="translate('+x+' '+y+')" class="sx-star" style="--d:'+((hx%60)/10)+'s"><circle r="7" fill="url(#'+id+'gl)" opacity=".5"/><path d="M-9 0H9M0-9V9" stroke="'+c+'" stroke-width=".6" opacity=".7"/><circle r="1.4" fill="'+c+'"/></g>'
        :'<circle cx="'+x+'" cy="'+y+'" r="'+r.toFixed(2)+'" fill="'+c+'" opacity="'+(.35+((hx>>>8)%60)/100).toFixed(2)+'"'+(i%7===0?' class="sx-star" style="--d:'+((hx%50)/10)+'s"':'')+'/>'}
    /* teritorii: aură difuză în culoarea stăpânului */
    var ter='';Object.keys(R.own).forEach(function(sid){var S=BY[sid];ter+='<circle cx="'+S.x+'" cy="'+S.y+'" r="'+(mini?70:78)+'" fill="'+vis(R.own[sid])+'" opacity=".42"/>'});
    /* rute warp ușor curbate */
    var lanes=LANES.map(function(l){var A=BY[l[0]],B=BY[l[1]],mx=(A.x+B.x)/2,my=(A.y+B.y)/2,dx=B.x-A.x,dy=B.y-A.y,sg=hash(l[0]+l[1])%2?1:-1,cx=mx-dy*.14*sg,cy=my+dx*.14*sg,o1=R.own[l[0]],same=o1&&o1===R.own[l[1]];
      return '<path d="M'+A.x+' '+A.y+'Q'+cx.toFixed(1)+' '+cy.toFixed(1)+' '+B.x+' '+B.y+'"'+(same?' class="own" stroke="'+vis(o1)+'"':'')+'/>'}).join("");
    var FX=R.fx||{storm:{},xenos:{},prize:{},lanes:[]};
    var evl=(FX.lanes||[]).map(function(l){var A=BY[l[0]],B=BY[l[1]],mx=(A.x+B.x)/2,my=(A.y+B.y)/2;return '<path d="M'+A.x+' '+A.y+'Q'+mx+' '+(my-60)+' '+B.x+' '+B.y+'"/>'}).join("");
    /* HUD imperial: grilă de coordonate, rame, cartuș, scală */
    var hud='';
    if(!mini){var g='';for(var gx=125;gx<W;gx+=125)g+='<path d="M'+gx+' 0V'+H+'"/>';for(var gy=128;gy<H;gy+=128)g+='<path d="M0 '+gy+'H'+W+'"/>';
      var tk='';["I","II","III","IV","V","VI","VII","VIII"].forEach(function(t,i){tk+='<text x="'+(62+i*125)+'" y="22">'+t+'</text>'});["A","B","C","D","E"].forEach(function(t,i){tk+='<text x="16" y="'+(70+i*128)+'">'+t+'</text>'});
      var cb=function(x,y,sx,sy){return '<path d="M'+x+' '+(y+sy*34)+'V'+y+'H'+(x+sx*34)+'"/><circle cx="'+(x+sx*6)+'" cy="'+(y+sy*6)+'" r="2.2"/>'};
      hud='<g class="sx-grid">'+g+'</g><g class="sx-tick">'+tk+'</g>'
        +'<g class="sx-frame"><rect x="6" y="6" width="'+(W-12)+'" height="'+(H-12)+'" rx="4"/>'+cb(6,6,1,1)+cb(W-6,6,-1,1)+cb(6,H-6,1,-1)+cb(W-6,H-6,-1,-1)+'</g>'
        +'<g class="sx-cart" transform="translate(330 14)"><path d="M0 0H340L352 12L340 24H0L-12 12Z"/><text x="170" y="17" text-anchor="middle">✠ '+esc(opts.title||"Sectorul JoiHammer")+' ✠</text></g>'
        +'<g class="sx-note" transform="translate(905 600)"><path d="M-60 0H60M-60-5V5M0-3V3M60-5V5"/><text y="-9" text-anchor="middle">10 ani-lumină</text></g>'
        +'<g class="sx-note" transform="translate(940 40)"><text text-anchor="end" x="0" y="0">Spre Terra ✠ →</text></g>'
        +'<g class="sx-note warp" transform="translate(905 545)"><text text-anchor="middle">Furtuna warp</text></g>'
        +'<g class="sx-note warp" transform="translate(140 175)"><text text-anchor="middle">Nebuloasa Lacrimilor</text></g>'
        +(FX.crusade?'<g class="sx-cru" transform="translate(500 616)"><path d="M-150-15H150L160-3 150 9H-150L-160-3Z"/><text y="3" text-anchor="middle">⚔ Cruciadă în curs ⚔</text></g>':'');}
    /* planetele */
    var pl=SYS.map(function(s0,i){var S=BY[s0[0]],L=look(S.k),ki=KI[S.k],r=Math.round(L[3]*(mini?1.05:1)),o=R.own[S.id],fresh=o&&R.since[S.id]&&now-R.since[S.id]<rec,c=o?vis(o):null,tx=L[4],hs=hash(S.id),body='';
      if(tx==="station"){body='<circle r="'+(r+9)+'" fill="url(#'+id+'gl)" opacity=".35" style="color:'+L[2]+'"/><circle class="sx-rot" r="'+(r+3)+'" fill="none" stroke="'+L[0]+'" stroke-width="2.2" stroke-dasharray="6 3"/><path d="M0 '+(-r-6)+'V'+(r+6)+'M'+(-r-6)+' 0H'+(r+6)+'" stroke="'+L[0]+'" stroke-width="2"/><rect x="-6" y="-6" width="12" height="12" transform="rotate(45)" fill="url(#'+id+'p'+ki+')" stroke="#fff3" /><circle r="2.4" fill="#fff"/>'}
      else if(tx==="dwarf"){body='<circle r="40" fill="#120608" opacity=".85" filter="url(#'+id+'sw)"/><circle r="26" fill="#2a0a10" opacity=".6"/><circle r="'+(r+10)+'" fill="url(#'+id+'gl)" opacity=".7"/><circle r="'+r+'" fill="url(#'+id+'p'+ki+')"/>'}
      else{body='<circle r="'+(r+6)+'" fill="url(#'+id+'a'+ki+')"/><circle r="'+r+'" fill="url(#'+id+'p'+ki+')"/>';
        if(tx==="bands")body+='<circle r="'+r+'" fill="url(#'+id+'bd)" transform="rotate(-14)"/><ellipse rx="'+(r*1.75)+'" ry="'+(r*.38)+'" fill="none" stroke="#e8d0a0" stroke-opacity=".55" stroke-width="2.4" transform="rotate(-14)"/>';
        if(tx==="bands2")body+='<circle r="'+r+'" fill="url(#'+id+'b2)"/>';
        if(tx==="swirl")body+='<g filter="url(#'+id+'sw)" opacity=".55"><ellipse cx="'+(-r*.2)+'" cy="'+(-r*.25)+'" rx="'+(r*.55)+'" ry="'+(r*.22)+'" fill="#fff" opacity=".5"/><ellipse cx="'+(r*.25)+'" cy="'+(r*.3)+'" rx="'+(r*.45)+'" ry="'+(r*.15)+'" fill="#fff" opacity=".35"/></g>';
        if(tx==="ice")body+='<ellipse cy="'+(-r*.72)+'" rx="'+(r*.6)+'" ry="'+(r*.28)+'" fill="#fff" opacity=".8"/>';
        if(tx==="crater"){for(var c2=0;c2<4;c2++){var hh=hash(S.id+c2);body+='<circle cx="'+((hh%(r))-r/2)+'" cy="'+(((hh>>>8)%r)-r/2)+'" r="'+(1.5+(hh>>>16)%3)+'" fill="#000" opacity=".25"/>'}}
        if(tx==="glyph")body+='<path d="M'+(-r*.5)+' 0H'+(r*.5)+'M0 '+(-r*.5)+'V'+(r*.5)+'" stroke="#7dffb0" stroke-opacity=".5" stroke-width="1.2"/>';
        body+='<circle r="'+r+'" fill="url(#'+id+'sh)"/>';
        if(tx==="lights"||tx==="lava"){var lc=tx==="lava"?"#ff7a2a":"#ffd27a";for(var q=0;q<(tx==="lava"?7:9);q++){var hq=hash(S.id+"l"+q),ang=.15+((hq%100)/100)*1.35,dd=r*(.25+((hq>>>8)%60)/100);body+='<circle cx="'+(Math.cos(ang)*dd).toFixed(1)+'" cy="'+(Math.sin(ang)*dd).toFixed(1)+'" r="'+(tx==="lava"?1.3:.9)+'" fill="'+lc+'" opacity=".9"/>'}}
      }
      if(!mini&&tx!=="station"&&tx!=="dwarf"&&hs%3===0)body+='<g class="sx-moon" style="--t:'+(8+hs%9)+'s;--o:'+(hs%360)+'deg"><circle cx="'+(r+(tx==="bands"?20:8))+'" r="'+(1.6+(hs>>>5)%2)+'" fill="#d8d2c4"/></g>';
      var own='';if(o){var rr=r+(tx==="bands"?14:9);own='<ellipse class="sx-orb" rx="'+(rr*1.15)+'" ry="'+(rr*.42)+'" fill="none" stroke="'+c+'" stroke-width="2.4" transform="rotate(-18)"/>'
        +'<g class="sx-ban" transform="translate('+(r*.55)+' '+(-r*.7)+')"><path d="M0 0V-26" stroke="#d8c080" stroke-width="1.6"/><path d="M0-26H17L13-20.5L17-15H0Z" fill="'+col(o)+'" stroke="'+c+'" stroke-width="1.2"/><circle cy="-27.5" r="1.8" fill="#f2d27a"/></g>'}
      var evm='';
      if(FX.storm[S.id])evm+='<g class="sx-storm"><circle r="'+(r+13)+'"/><circle class="b" r="'+(r+19)+'"/><path d="M-3 '+(-r-26)+'l6 0-4 8 6 0-9 12 3-9-5 0z"/></g>';
      if(FX.xenos[S.id])evm+='<g class="sx-xen"><circle r="'+(r+11)+'"/><path d="M'+(-r-4)+' '+(-r-10)+'l10 14M'+(-2)+' '+(-r-14)+'l6 16M'+(r-2)+' '+(-r-12)+'l2 16"/></g>';
      if(FX.prize[S.id])evm+='<g class="sx-prize" transform="translate(0 '+(-r-(o?34:24))+')"><circle r="11"/><path d="M0-8L6.500 0 0 8-6.500 0Z"/></g>';
      var ret=opts.sel===S.id?'<g class="sx-ret"><path d="M-'+(r+14)+' -'+(r+4)+'V-'+(r+14)+'H-'+(r+4)+'M'+(r+4)+' -'+(r+14)+'H'+(r+14)+'V-'+(r+4)+'M'+(r+14)+' '+(r+4)+'V'+(r+14)+'H'+(r+4)+'M-'+(r+4)+' '+(r+14)+'H-'+(r+14)+'V'+(r+4)+'"/></g>':'';
      return '<g class="sx-s'+(o?" own":"")+(fresh?" fresh":"")+(opts.sel===S.id?" sel":"")+'" data-sys="'+S.id+'" style="--i:'+i+'" transform="translate('+S.x+' '+S.y+')" tabindex="0" role="button" aria-label="'+esc(S.n)+(o?", stăpânit de "+esc(dn(o)):", liber")+'">'
        +'<circle r="'+(r+16)+'" fill="transparent"/>'+(fresh?'<circle class="sx-pulse" r="'+(r+8)+'" fill="none" stroke="'+c+'" stroke-width="2"/>':'')+'<g class="sx-pb">'+body+'</g>'+own+evm+ret
        +(mini?'':'<text class="sx-nm" y="'+(r+(tx==="dwarf"?30:21))+'" text-anchor="middle">'+esc(S.n)+'</text>'+(o?'<text class="sx-on" y="'+(r+(tx==="dwarf"?43:34))+'" text-anchor="middle" fill="'+c+'">'+esc(dn(o))+'</text>':''))+'</g>'}).join("");
    h='<svg class="sx-map'+(mini?" mini":"")+(opts.intro===false?"":" intro")+'" viewBox="0 0 '+W+' '+H+'" role="img" aria-label="Harta Sectorului JoiHammer" preserveAspectRatio="xMidYMid slice"><defs>'+defs+'</defs>'
      +bg+'<g class="sx-stars">'+st+'</g><g filter="url(#'+id+'ter)">'+ter+'</g>'+hud+'<g class="sx-lanes">'+lanes+'</g><g class="sx-evl">'+evl+'</g><g class="sx-sys">'+pl+'</g>'
      +'<linearGradient id="'+id+'scan" x1="0" x2="1"><stop offset="0" stop-color="#e8c46a" stop-opacity="0"/><stop offset=".85" stop-color="#e8c46a" stop-opacity=".10"/><stop offset="1" stop-color="#fff2c0" stop-opacity=".35"/></linearGradient><rect class="sx-scan" x="-220" width="220" height="'+H+'" fill="url(#'+id+'scan)" pointer-events="none"/>'
      +'<rect width="'+W+'" height="'+H+'" fill="url(#'+id+'vig)" pointer-events="none"/><radialGradient id="'+id+'vig" cx="50%" cy="50%" r="72%"><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".7"/></radialGradient></svg>';
    return h;
  }
  function legendHtml(R,n){
    if(!R.rank.length)return '<p class="empty">Sectorul e încă liber: prima victorie cucerește primul sistem.</p>';
    return '<div class="sx-leg">'+R.rank.slice(0,n||99).map(function(u,i){return '<div class="sx-lg'+(i===0?" lead":"")+'" style="--i:'+i+'">'+(window.JHH?JHH.of(u,28):"")+'<b>'+esc(dn(u))+'</b><span><i style="background:'+vis(u)+'"></i>'+R.cnt[u]+' '+(R.cnt[u]===1?"sistem":"sisteme")+'</span></div>'}).join("")+'</div>';
  }
  function ago(t){var d=Math.floor((Date.now()-t)/864e5);return d<=0?"azi":d===1?"ieri":"acum "+d+" zile"}
  function newsHtml(R,n,replay){
    var L=R.news.slice(0,n||12);if(!L.length)return '<p class="empty">Nicio știre de pe front încă.</p>';
    return '<ul class="sx-news">'+L.map(function(e,i){
      if(e.ev){var I=evInfo(e.ev);return '<li class="ev"'+(replay?' data-ev="'+e.ev.id+'" tabindex="0" role="button" title="Deschide briefingul"':'')+' style="--i:'+i+'"><span class="sx-evi" aria-hidden="true">'+I.ic+'</span><span><b class="sx-evt">'+I.title+'</b> '+I.lines[0]+' <small>'+ago(e.t)+'</small></span></li>'}
      if(e.rel){var rl=window.JHR&&JHR.BY[e.rel];return '<li class="ev rel" style="--i:'+i+'"><span class="sx-evi">'+(rl?JHR.icon(e.rel,24):'')+'</span><span><b>'+esc(dn(e.w))+'</b> a capturat relicva <b>'+esc(rl?rl.n:e.rel)+'</b> <small>'+ago(e.t)+'</small></span></li>'}
      var S=BY[e.sys];
      if(e.lib)return '<li style="--i:'+i+'"><span class="sx-dot" style="background:'+vis(e.w)+'"></span><span><b>'+esc(dn(e.w))+'</b> a eliberat <b>'+esc(S.n)+'</b> de sub ocupația xenos <small>'+ago(e.t)+'</small></span></li>';
      return '<li style="--i:'+i+'"><span class="sx-dot" style="background:'+vis(e.w)+'"></span><span>'+(e.admin?'⚙ <b>'+esc(S.n)+'</b> → '+(e.w?esc(dn(e.w)):'—')+' <small>(admin)</small>':'<b>'+esc(dn(e.w))+'</b> a '+(e.l?'smuls <b>'+esc(S.n)+'</b> de la '+esc(dn(e.l)):'cucerit <b>'+esc(S.n)+'</b>')+(e.type==="multi"?' într-o bătălie cu mai mulți jucători':''))+' <small>'+ago(e.t)+'</small></span></li>'}).join("")+'</ul>';
  }
  /* starea sectorului, calculată o singură dată pe pagină: live(cb) cheamă cb(R,st) la fiecare schimbare; cur() dă ultimul calcul */
  var LV={st:null,ok:false,on:false,R:null,cbs:[]};
  function lvFire(){if(!LV.ok||!LV.st)return;var s=JHE.state();LV.R=compute(s.matches,s.multi,LV.st);LV.cbs.forEach(function(cb){try{cb(LV.R,LV.st)}catch(e){if(window.console)console.error(e)}})}
  function live(cb){if(cb){LV.cbs.push(cb);if(LV.R)cb(LV.R,LV.st)}if(LV.on)return;LV.on=true;
    App.db.collection("sector").doc("state").onSnapshot(function(d){LV.st=d.exists?d.data():{};lvFire()},function(){LV.st={};lvFire()});
    JHE.whenReady(function(){LV.ok=true;lvFire()});document.addEventListener("jh-names",lvFire)}
  /* Home: mini-hartă + lider + ultimele știri */
  function homeMount(el,sec){
    live(function(R,ST){sec.hidden=false;
      el.innerHTML='<a class="sx-home" href="sector.html"><div class="sx-hm">'+mapSvg(R,{mini:true,title:(ST&&ST.name)})+'</div><div class="sx-hi"><b>'+esc((ST&&ST.name)||"Sectorul JoiHammer")+'</b><small>Sezonul '+((ST&&ST.season)||1)+' · '+Object.keys(R.own).length+' / '+R.total+' sisteme cucerite</small>'+(R.rank[0]?'<span class="sx-hl">'+(window.JHH?JHH.of(R.rank[0],24):"")+'<span><b>'+esc(dn(R.rank[0]))+'</b> domină cu '+R.cnt[R.rank[0]]+' '+(R.cnt[R.rank[0]]===1?"sistem":"sisteme")+'</span></span>':'')+newsHtml(R,2)+'<em>Deschide harta →</em></div></a>'});
  }
  return {vis:vis,SYS:SYS,BY:BY,ADJ:ADJ,W:W,H:H,compute:compute,mapSvg:mapSvg,legendHtml:legendHtml,newsHtml:newsHtml,homeMount:homeMount,col:col,ago:ago,
    live:live,cur:function(){return LV.R},curSt:function(){return LV.st},EV_MODES:EV_MODES,EV_TYPES:EV_TYPES,EV_EPOCH:EV_EPOCH,evInfo:evInfo,evMode:evMode,evNext:evNext,evTicks:evTicks,dshort:dshort};
})();
