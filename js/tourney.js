var Tourney={};
function pkey(a,b){return [a,b].sort().join("||")}
function tier(n){return n===2?"Finala":n===4?"Semifinale":n===8?"Sferturi":n===16?"Optimi de finală":"Runda de "+n}

/* ID determinist: dacă doi clienți încearcă să creeze aceeași rundă, nu apar dubluri */
/* t = datele turneului; la turneele Combat Patrol (t.game==="cp") meciul primește patrula aleasă la înscriere, blocată */
Tourney.isCP=function(t){return !!t&&t.game==="cp"};
Tourney.cpSide=function(t,name){var p=(t.cpPicks||{})[name]||{};return Object.assign(newPS(),{cpEdition:p.edition||"",cpPatrolId:p.patrolId||""})};
Tourney.mk=function(tid,ri,i,a,b,fmt,w,t){
  var ref=App.db.collection("matches").doc(tid+"_"+ri+"_"+i);
  var o={type:"tournament",tid:tid,fmt:fmt,ri:ri,table:i+1,a:a,b:b,status:"active",pa:App.snap(a),pb:App.snap(b)};
  if(Tourney.isCP(t))Object.assign(o,{gameMode:"combat-patrol",cpLocked:true,deploy:null,sa:Tourney.cpSide(t,a),sb:Tourney.cpSide(t,b)});
  w.set(ref,App.newMatch(o));
  return ref.id;
};
Tourney.ents=function(tid,ri,pairs,byes,fmt,w,t){
  var ents=[];
  byes.forEach(function(n){ents.push({bye:n})});
  pairs.forEach(function(p,i){ents.push({m:Tourney.mk(tid,ri,i,p[0],p[1],fmt,w,t)})});
  return ents;
};
/* prima rundă pentru lista L (deja amestecată); scrie meciurile în w (batch/tranzacție) */
Tourney.firstRound=function(tid,L,fmt,w,t){
  if(fmt==="elim"){
    var size=1;while(size<L.length)size*=2;
    var byes=size-L.length,rest=L.slice(byes),pairs=[];
    for(var i=0;i<rest.length;i+=2)pairs.push([rest[i],rest[i+1]]);
    return {totalRounds:Math.round(Math.log2(size)),rounds:[{name:tier(size),ents:Tourney.ents(tid,0,pairs,L.slice(0,byes),fmt,w,t)}]};
  }
  if(fmt==="rr"){
    var r0=Tourney.rr(L,0);
    return {totalRounds:L.length+(L.length%2)-1,rounds:[{name:"Runda 1",ents:Tourney.ents(tid,0,r0.pairs,r0.byes,fmt,w,t)}]};
  }
  var bye=L.length%2?[L[L.length-1]]:[],rest2=L.slice(0,L.length-bye.length),p2=[];
  for(var j=0;j<rest2.length;j+=2)p2.push([rest2[j],rest2[j+1]]);
  return {totalRounds:Math.min(L.length-1,Math.max(2,Math.ceil(Math.log2(L.length)))),rounds:[{name:"Runda 1",ents:Tourney.ents(tid,0,p2,bye,fmt,w,t)}]};
};
Tourney.roundDone=function(t,ri,MS){
  return t.rounds[ri].ents.every(function(e){return e.bye||(MS[e.m]&&MS[e.m].status==="done")});
};
Tourney.winners=function(t,ri,MS){
  return t.rounds[ri].ents.map(function(e){
    if(e.bye)return e.bye;
    var m=MS[e.m];return m.winner==="b"?m.b:m.a;
  });
};
/* clasament: victorie 3, remiză 1, liber 3.
   Departajare: puncte → (doar la sistem elvețian) puterea adversarilor → diferența VP → VP marcate, ca înainte.
   „Liber” primește VP după setarea turneului: byeVP = "avg" (media VP-urilor proprii din meciurile jucate) sau un număr fix. */
Tourney.standings=function(t,MS){
  var S={},opp={},byes={};
  t.players.forEach(function(p){S[p]={n:p,pts:0,w:0,d:0,l:0,vf:0,va:0,g:0,sos:0,fp:0};opp[p]=[];byes[p]=0});
  t.rounds.forEach(function(r){r.ents.forEach(function(e){
    if(e.bye){if(S[e.bye]){S[e.bye].pts+=3;S[e.bye].w++;byes[e.bye]++}return}
    var m=MS[e.m];if(!m||m.status!=="done"||!S[m.a]||!S[m.b])return;
    var ta=matchVP(m,"a"),tb=matchVP(m,"b"),A=S[m.a],B=S[m.b];
    A.vf+=ta;A.va+=tb;B.vf+=tb;B.va+=ta;A.g++;B.g++;opp[m.a].push(m.b);opp[m.b].push(m.a);
    if(m.fpa)B.fp++;if(m.fpb)A.fp++;
    if(m.winner==="a"){A.pts+=3;A.w++;B.l++}
    else if(m.winner==="b"){B.pts+=3;B.w++;A.l++}
    else{A.pts++;B.pts++;A.d++;B.d++}
  })});
  var bv=t.byeVP;
  Object.keys(S).forEach(function(k){
    var x=S[k];if(!byes[k])return;
    var per=bv==="avg"?(x.g?Math.round(x.vf/x.g):0):(Number(bv)||0);
    x.vf+=per*byes[k];x.byeVP=per;
  });
  Object.keys(S).forEach(function(k){S[k].sos=opp[k].reduce(function(a,o){return a+(S[o]?S[o].pts:0)},0)});
  var sw=t.fmt==="swiss";
  return Object.keys(S).map(function(k){return S[k]}).sort(function(x,y){
    return y.pts-x.pts||(sw?y.sos-x.sos:0)||(y.vf-y.va)-(x.vf-x.va)||y.vf-x.vf||(x.n<y.n?-1:1);
  });
};
/* timer de rundă pornit de admin: t.timer = {ri, end, min}; contează doar pentru runda curentă */
Tourney.timerLeft=function(t){var tm=t&&t.timer;if(!tm||!t.rounds||tm.ri!==t.rounds.length-1||t.status!=="active")return null;return tm.end-Date.now()};
Tourney.fmtLeft=function(ms){if(ms<=0)return "Timp expirat";var s=Math.floor(ms/1000),h=Math.floor(s/3600),m=Math.floor(s%3600/60),x=s%60;return (h?h+":"+(m<10?"0":""):"")+m+":"+(x<10?"0":"")+x};
/* premii: Fair Play = voturi primite de la adversari; Best Painted = voturi din t.paintVotes {votant: votat} */
Tourney.fpOn=function(t){return !!t&&t.fairPlay!==false};
Tourney.bpOn=function(t){return !!t&&t.bestPainted!==false};
Tourney.awards=function(t,MS){
  var fp={},pv={};if(!Tourney.fpOn(t))MS={};
  Object.keys(MS).forEach(function(k){var m=MS[k];if(m.tid!==t.id||m.status!=="done")return;if(m.fpa)fp[m.b]=(fp[m.b]||0)+1;if(m.fpb)fp[m.a]=(fp[m.a]||0)+1});
  var votes=Tourney.bpOn(t)&&t.paintVotes||{};Object.keys(votes).forEach(function(v){var n=votes[v];if(n&&n!==v)pv[n]=(pv[n]||0)+1});
  function top(o){var best=0,who=[];Object.keys(o).forEach(function(n){if(o[n]>best){best=o[n];who=[n]}else if(o[n]===best&&best)who.push(n)});return {n:best,who:who}}
  return {fair:top(fp),paint:top(pv),fpCount:fp,paintCount:pv};
};
/* tabelă (fiecare cu fiecare), metoda cercului */
Tourney.rr=function(pl,r){
  var L=pl.slice();if(L.length%2)L.push(null);
  var n=L.length,rot=L.slice(1),pairs=[],byes=[];
  for(var i=0;i<r;i++)rot.unshift(rot.pop());
  var arr=[L[0]].concat(rot);
  for(var j=0;j<n/2;j++){
    var x=arr[j],y=arr[n-1-j];
    if(x===null)byes.push(y);else if(y===null)byes.push(x);else pairs.push([x,y]);
  }
  return {pairs:pairs,byes:byes};
};
Tourney.pairNames=function(list,played,strict){
  if(!list.length)return [];
  var f=list[0];
  for(var i=1;i<list.length;i++){
    var b=list[i];if(strict&&played[pkey(f,b)])continue;
    var sub=Tourney.pairNames(list.filter(function(x,j){return j!==0&&j!==i}),played,strict);
    if(sub)return [[f,b]].concat(sub);
  }
  return null;
};
/* jucători retrași: adversarul lor trece cu „liber” */
Tourney.dropOut=function(pb,out){
  var pairs=[],byes=pb.byes.filter(function(n){return out.indexOf(n)<0});
  pb.pairs.forEach(function(p){
    var a=out.indexOf(p[0])>=0,b=out.indexOf(p[1])>=0;
    if(a&&b)return;
    if(a)byes.push(p[1]);else if(b)byes.push(p[0]);else pairs.push(p);
  });
  return {pairs:pairs,byes:byes};
};
/* sistem elvețian: după clasament, fără reveniri dacă se poate */
Tourney.swiss=function(t,MS){
  var out=t.out||[],st=Tourney.standings(t,MS).map(function(x){return x.n}).filter(function(n){return out.indexOf(n)<0}),played={},had={},byes=[];
  t.rounds.forEach(function(r){r.ents.forEach(function(e){
    if(e.bye)had[e.bye]=1;else if(MS[e.m])played[pkey(MS[e.m].a,MS[e.m].b)]=1;
  })});
  if(st.length%2){
    for(var i=st.length-1;i>=0;i--)if(!had[st[i]]){byes=[st[i]];st.splice(i,1);break}
    if(!byes.length)byes=[st.pop()];
  }
  return {pairs:Tourney.pairNames(st,played,true)||Tourney.pairNames(st,played,false),byes:byes};
};
Tourney.advance=async function(t,MS){
  var fmt=t.fmt||"elim",ri=t.rounds.length-1;
  if(t.status!=="active"||ri<0||!Tourney.roundDone(t,ri,MS))return;
  var tref=App.db.collection("tournaments").doc(t.id);
  await App.db.runTransaction(async function(tx){
    var cur=(await tx.get(tref)).data();
    if(cur.status!=="active"||cur.rounds.length!==t.rounds.length)return;
    if(fmt==="elim"){
      var w=Tourney.winners(t,ri,MS);
      if(w.length===1){tx.update(tref,{status:"done",winner:w[0]});return}
      var pairs=[],byes=[],out=cur.out||[];
      for(var i=0;i<w.length;i+=2){
        var xo=out.indexOf(w[i])>=0,yo=out.indexOf(w[i+1])>=0;
        if(xo&&yo)byes.push(w[i]);else if(xo)byes.push(w[i+1]);else if(yo)byes.push(w[i]);else pairs.push([w[i],w[i+1]]);
      }
      tx.update(tref,{rounds:cur.rounds.concat([{name:tier(w.length),ents:Tourney.ents(t.id,ri+1,pairs,byes,fmt,tx,cur)}])});
      return;
    }
    if(t.rounds.length>=t.totalRounds){tx.update(tref,{status:"done",winner:Tourney.standings(t,MS)[0].n});return}
    t.out=cur.out||[];
    var pb=fmt==="rr"?Tourney.dropOut(Tourney.rr(t.players,ri+1),t.out):Tourney.swiss(t,MS);
    tx.update(tref,{rounds:cur.rounds.concat([{name:"Runda "+(ri+2),ents:Tourney.ents(t.id,ri+1,pb.pairs,pb.byes,fmt,tx,cur)}])});
  });
};
/* apelat și din pagina de meci, imediat ce un meci de turneu se încheie */
Tourney.tryAdvance=async function(tid){
  var d=await App.db.collection("tournaments").doc(tid).get();if(!d.exists)return;
  var t=Object.assign({id:d.id},d.data()),s=await App.db.collection("matches").where("tid","==",tid).get(),MS={};
  s.docs.forEach(function(x){MS[x.id]=Object.assign({id:x.id},x.data())});
  await Tourney.advance(t,MS);
};
