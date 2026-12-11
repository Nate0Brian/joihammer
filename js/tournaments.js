var T=[],MS={},adv={},DRAFT={};
var FMT={elim:"Eliminare directă",rr:"Fiecare cu fiecare",swiss:"Sistem elvețian"};
function rv(n){var x=document.querySelector('input[name="'+n+'"]:checked');return x?x.value:""}
/* rezumatul formularului: câte runde, cine stă, ce se întâmplă după creare */
function tfUpdate(){
  if(!$("tfSum"))return;
  var st=$("st");if(st&&st.classList.contains("ok")&&$("tn").value.trim()){st.classList.remove("ok");st.textContent=""}
  var n=document.querySelectorAll("#tp input:checked").length,fmt=rv("tf"),game=rv("tg"),name=$("tn").value.trim();
  $("tpCount").textContent=n+" din "+document.querySelectorAll("#tp input").length+" bifați";
  $("tgHint").textContent=game==="cp"
    ?"Se deschide întâi înscrierea: fiecare jucător își alege patrula din pagina Turnee, apoi tu apeși Start și se trag perechile."
    :"Turneul pornește imediat: perechile din prima rundă se trag la întâmplare.";
  $("tbyBox").hidden=fmt==="elim";
  var rounds=n<2?0:fmt==="elim"?Math.ceil(Math.log2(n)):fmt==="rr"?n+(n%2)-1:Math.min(n-1,Math.max(2,Math.ceil(Math.log2(n))));
  var bye="";
  if(n>=2){
    if(fmt==="elim"){var sz=Math.pow(2,Math.ceil(Math.log2(n))),k=sz-n;bye=k?(k===1?"1 jucător trece":k+" jucători trec")+" direct în runda a doua":"toți joacă din prima rundă"}
    else bye=n%2?"în fiecare rundă un jucător stă („Liber”)":"nimeni nu stă";
  }
  var bad=!name?"Scrie un nume pentru turneu.":n<2?"Bifează cel puțin 2 jucători.":"";
  $("tfSum").className="tf-sum"+(bad?" bad":"");
  $("tfSum").innerHTML=bad?esc(bad):'<b>'+n+' jucători</b> · '+esc(FMT[fmt])+' · '+rounds+' '+(rounds===1?'rundă':'runde')+' · '+esc(bye);
  $("tb").textContent=game==="cp"?"Deschide înscrierea":"Creează turneul și trage perechile";
  $("tb").disabled=!!bad;
}

async function create(){
  var name=$("tn").value.trim(),fmt=rv("tf"),game=rv("tg"),sel=[].map.call(document.querySelectorAll("#tp input:checked"),function(x){return x.value});
  if(!name){alert("Dă un nume turneului.");return}
  if(sel.length<2){alert("Alege cel puțin 2 jucători.");return}
  var bySel=$("tby")?$("tby").value:"avg",byeVP=bySel==="avg"?"avg":Math.max(0,parseInt($("tbyn").value,10)||0);
  var b=App.db.batch(),tref=App.db.collection("tournaments").doc(),doc={name:name,n:Date.now(),winner:null,fmt:fmt,byeVP:byeVP,fairPlay:!!($("taFp")||{checked:true}).checked,bestPainted:!!($("taBp")||{checked:true}).checked};
  if(game==="cp"){
    /* Combat Patrol: întâi înscrierea – fiecare jucător își alege patrula, apoi adminul pornește turneul */
    Object.assign(doc,{game:"cp",status:"registration",players:sel.slice().sort(),cpPicks:{},rounds:[]});
  }else{
    var L=shuffle(sel);
    Object.assign(doc,{status:"active",players:L},Tourney.firstRound(tref.id,L,fmt,b,null));
  }
  b.set(tref,doc);
  $("tb").disabled=true;
  try{await b.commit();if(App.saved)App.saved();$("tn").value="";$("st").classList.add("ok");$("st").textContent="Turneul „"+name+"” a fost creat"+(game==="cp"?" – înscrierea e deschisă.":".");if($("tlist"))$("tlist").scrollIntoView({behavior:"smooth"})}catch(e){alert(nice(e))}
  tfUpdate();
}

/* ---------- Combat Patrol: alegerea patrulei la înscriere ---------- */
function pickOf(t,n){return (t.cpPicks||{})[n]||null}
function pickLabel(p){if(!p)return "";var x=CPPatrols.find(p.edition,p.patrolId);return (x?x.name+" · "+(x.sourceFaction||x.group):(p.patrolName||p.patrolId))+" · "+p.edition+"th"}
function activePlayers(t){var out=t.out||[];return t.players.filter(function(n){return out.indexOf(n)<0})}
function allPicked(t){return activePlayers(t).every(function(n){return !!pickOf(t,n)})}
function canEditPick(t,n){return t.status==="registration"&&(App.isAdmin||App.me===n)}
function pickEditor(t,n){
  var k=t.id+"|"+n,cur=pickOf(t,n)||{},d=DRAFT[k]||(DRAFT[k]={ed:cur.edition||"11",pid:cur.patrolId||""});
  return '<div class="cpt-pick" data-k="'+esc(k)+'">'
    +'<select data-act="cpt-ed" data-k="'+esc(k)+'" aria-label="Ediția"><option value="11"'+(d.ed==="11"?' selected':'')+'>11th Edition</option><option value="10"'+(d.ed==="10"?' selected':'')+'>10th Edition</option></select>'
    +'<select data-act="cpt-pid" data-k="'+esc(k)+'" aria-label="Combat Patrol"><option value="">Alege Combat Patrol-ul…</option>'+CPPatrols.optionsHtml(d.ed,d.pid)+'</select>'
    +(d.pid&&window.JHCP?'<button type="button" class="sm ghost" data-cp-preview="'+esc(d.pid)+'">📄 Vezi fișa</button>':'')
    +'<button class="sm" data-act="cpt-save" data-id="'+t.id+'" data-p="'+esc(n)+'"'+(d.pid?'':' disabled')+'>'+(cur.patrolId?'Schimbă':'Salvează')+'</button></div>';
}
function registrationHtml(t){
  var ap=activePlayers(t),done=ap.filter(function(n){return !!pickOf(t,n)}).length;
  var h='<div class="banner cpt-reg">Înscriere: fiecare jucător își alege Combat Patrol-ul. Patrula aleasă rămâne aceeași în toate meciurile turneului.<div class="legend">'+done+' din '+ap.length+' jucători au ales.</div></div>';
  h+='<div class="cpt-list">'+ap.map(function(n){
    var p=pickOf(t,n);
    var rm=App.isAdmin?'<button class="sm ghost cpt-rm" data-act="reg-leave" data-id="'+t.id+'" data-p="'+esc(n)+'">Scoate</button>':n===App.me?'<button class="sm ghost cpt-rm" data-act="reg-leave" data-id="'+t.id+'" data-p="'+esc(n)+'">Mă retrag</button>':'';
    return '<div class="cpt-row'+(n===App.me?' mine':'')+'"><div class="cpt-who"><b>'+esc(dn(n))+'</b>'+(n===App.me?' <small>(tu)</small>':'')+'<small class="'+(p?'ok':'sub')+'">'+(p?'✓ '+esc(pickLabel(p)):'încă nu a ales')+'</small>'+rm+'</div>'+(canEditPick(t,n)?pickEditor(t,n):'')+'</div>';
  }).join("")+'</div>';
  if(App.isAdmin){
    var free=App.players.map(function(x){return x.name}).filter(function(x){return t.players.indexOf(x)<0});
    if(free.length)h+='<div class="cpt-add"><select data-k="add-'+t.id+'" aria-label="Jucător nou">'+free.map(function(x){return '<option value="'+esc(x)+'">'+esc(dn(x))+'</option>'}).join("")+'</select><button class="sm ghost" data-act="reg-add" data-id="'+t.id+'">Adaugă jucător</button></div>';
  }
  if(App.isAdmin)h+='<div class="vpb"><button class="sm" data-act="cpt-start" data-id="'+t.id+'"'+(allPicked(t)?'':' disabled')+'>Pornește turneul</button></div>'+(allPicked(t)?'':'<div class="legend">Turneul poate porni după ce toți jucătorii și-au ales patrula.</div>');
  return h;
}
async function savePick(t,n){
  var d=DRAFT[t.id+"|"+n];if(!d||!d.pid)return;
  var p=CPPatrols.find(d.ed,d.pid);if(!p){alert("Patrula nu mai există în bibliotecă.");return}
  try{await App.db.collection("tournaments").doc(t.id).update(new firebase.firestore.FieldPath("cpPicks",n),{edition:d.ed,patrolId:p.selectionId||p.id,patrolName:p.name,faction:p.sourceFaction||p.group||"",at:Date.now()})}catch(e){alert(nice(e))}
}
async function startCP(t){
  if(!confirm("Pornești turneul? Patrulele nu se mai pot schimba după start."))return;
  var tref=App.db.collection("tournaments").doc(t.id);
  try{
    await App.db.runTransaction(async function(tx){
      var cur=(await tx.get(tref)).data();
      if(!cur||cur.status!=="registration")return;
      var L=shuffle(activePlayers(cur));
      if(L.length<2)throw {message:"Sunt necesari cel puțin 2 jucători."};
      if(!allPicked(cur))throw {message:"Nu toți jucătorii și-au ales patrula."};
      var r=Tourney.firstRound(t.id,L,cur.fmt||"elim",tx,cur);
      tx.update(tref,Object.assign({status:"active",players:L,startedAt:Date.now()},r));
    });
  }catch(e){alert(nice(e))}
}

/* ---------- Retragere din turneu ---------- */
/* înscriere: jucătorul iese din listă și alegerea lui de patrulă se șterge */
async function regLeave(t,n){
  if(!confirm(n===App.me?"Te retragi din turneu?":"Scoți pe "+dn(n)+" din turneu?"))return;
  var tref=App.db.collection("tournaments").doc(t.id);
  try{await App.db.runTransaction(async function(tx){
    var cur=(await tx.get(tref)).data();if(!cur||cur.status!=="registration")return;
    var picks=Object.assign({},cur.cpPicks||{});delete picks[n];
    tx.update(tref,{players:cur.players.filter(function(x){return x!==n}),cpPicks:picks});
  })}catch(e){alert(nice(e))}
}
async function regAdd(t){
  var sel=document.querySelector('select[data-k="add-'+t.id+'"]'),n=sel&&sel.value;if(!n)return;
  var tref=App.db.collection("tournaments").doc(t.id);
  try{await App.db.runTransaction(async function(tx){
    var cur=(await tx.get(tref)).data();if(!cur||cur.status!=="registration"||cur.players.indexOf(n)>=0)return;
    tx.update(tref,{players:cur.players.concat([n]).sort()});
  })}catch(e){alert(nice(e))}
}
/* turneu pornit: jucătorul e trecut la „retrași” – meciurile lui nejucate le pierde (retragere), nu mai e împerecheat în rundele următoare */
function withdrawHtml(t){
  var ap=activePlayers(t),h="";
  if(ap.indexOf(App.me)>=0&&!App.isAdmin)h+='<div class="vpb"><button class="sm ghost" data-act="t-leave" data-id="'+t.id+'" data-p="'+esc(App.me)+'">Mă retrag din turneu</button></div>';
  if(App.isAdmin&&ap.length)h+='<details class="cpt-wd"><summary>Retrage un jucător</summary><div class="cpt-add"><select data-k="wd-'+t.id+'" aria-label="Jucător">'+ap.map(function(x){return '<option value="'+esc(x)+'">'+esc(dn(x))+'</option>'}).join("")+'</select><button class="sm ghost" data-act="t-leave" data-id="'+t.id+'">Retrage</button></div><div class="legend">Meciurile lui nejucate se închid ca pierdute prin retragere; adversarii primesc victoria. Rezultatele deja jucate rămân în clasament.</div></details>';
  return h;
}
async function tLeave(t,n){
  if(!n)return;
  var open=Object.keys(MS).map(function(k){return MS[k]}).filter(function(m){return m.tid===t.id&&(m.a===n||m.b===n)&&m.status!=="done"&&m.status!=="cancelled"});
  if(!confirm((n===App.me?"Te retragi din turneu?":"Retragi pe "+dn(n)+" din turneu?")+"\n\n"+(open.length?open.length+" meci(uri) nejucat(e) se vor închide ca pierdute prin retragere. ":"")+"Nu mai poți reveni în acest turneu."))return;
  var b=App.db.batch();
  open.forEach(function(m){b.update(App.db.collection("matches").doc(m.id),{status:"done",winner:m.a===n?"b":"a",wo:true,retired:true,pw:null,pBy:null})});
  b.update(App.db.collection("tournaments").doc(t.id),{out:firebase.firestore.FieldValue.arrayUnion(n)});
  try{await b.commit()}catch(e){alert(nice(e))}
}

function standTable(t){
  var st=Tourney.standings(t,MS),cp=Tourney.isCP(t),sw=(t.fmt||"elim")==="swiss";
  return '<div class="tblw"><table class="tbl"><tr><th>#</th><th>Jucător</th><th>Pct</th><th>V</th><th>E</th><th>Î</th>'+(sw?'<th title="Puterea adversarilor: suma punctelor adversarilor întâlniți">Adv.</th>':'')+'<th>VP +/−</th></tr>'+st.map(function(x,i){
    return '<tr'+(x.n===App.me?' class="mine"':'')+'><td>'+(i+1)+'</td><td>'+esc(dn(x.n))+(t.out&&t.out.indexOf(x.n)>=0?' <small class="sub">(retras)</small>':'')+(cp&&pickOf(t,x.n)?'<br><small class="sub">'+esc(pickLabel(pickOf(t,x.n)))+'</small>':'')+'</td><td><b>'+x.pts+'</b></td><td>'+x.w+'</td><td>'+x.d+'</td><td>'+x.l+'</td>'+(sw?'<td>'+x.sos+'</td>':'')+'<td>'+(x.vf-x.va>0?"+":"")+(x.vf-x.va)+'</td></tr>';
  }).join("")+'</table></div><div class="legend">Victorie 3 puncte, remiză 1, liber 3'+byeNote(t)+'. La egalitate: '+(sw?'puterea adversarilor, apoi ':'')+'diferența de VP, apoi VP marcate.</div>';
}
function byeNote(t){var b=t.byeVP;return b==="avg"?' (VP pentru liber: media VP-urilor proprii)':(Number(b)?' ('+Number(b)+' VP pentru liber)':'')}

/* ---------- timer de rundă ---------- */
function timerHtml(t){
  var left=Tourney.timerLeft(t),h="";
  if(left!==null)h+='<div class="tt-timer'+(left<=0?' over':left<15*60000?' warn':'')+'" data-end="'+t.timer.end+'">⏱ <b>'+Tourney.fmtLeft(left)+'</b> <small>rămas din runda '+t.rounds.length+'</small></div>';
  if(App.isAdmin&&t.status==="active"){
    var def=t.roundMin||(Tourney.isCP(t)?90:180);
    h+='<div class="tt-timer-ctl"><input type="number" min="5" max="600" step="5" value="'+def+'" data-k="min-'+t.id+'" aria-label="Minute"> <span class="sub">min</span>'
      +'<button class="sm" data-act="tm-start" data-id="'+t.id+'">'+(left!==null?'Repornește':'Pornește timer-ul rundei')+'</button>'
      +(left!==null?'<button class="sm ghost" data-act="tm-add" data-id="'+t.id+'">+5 min</button><button class="sm ghost" data-act="tm-stop" data-id="'+t.id+'">Oprește</button>':'')+'</div>';
  }
  return h;
}
async function timerAct(t,a){
  var ref=App.db.collection("tournaments").doc(t.id),ri=t.rounds.length-1;
  try{
    if(a==="tm-start"){var inp=document.querySelector('input[data-k="min-'+t.id+'"]'),min=Math.max(5,parseInt(inp&&inp.value,10)||90);await ref.update({timer:{ri:ri,end:Date.now()+min*60000,min:min},roundMin:min})}
    if(a==="tm-add"&&t.timer)await ref.update({timer:Object.assign({},t.timer,{end:t.timer.end+5*60000})});
    if(a==="tm-stop")await ref.update({timer:null});
  }catch(e){alert(nice(e))}
}

/* ---------- schimbarea perechilor din runda curentă (admin, doar meciuri neîncepute) ---------- */
function roundPlayers(t){
  var ri=t.rounds.length-1,out=[];
  t.rounds[ri].ents.forEach(function(e){if(e.bye)out.push(e.bye);else{var m=MS[e.m];if(m)out.push(m.a,m.b)}});
  return out.sort();
}
function swapHtml(t){
  if(!App.isAdmin||t.status!=="active"||!t.rounds.length)return "";
  var ps=roundPlayers(t),opt=ps.map(function(n){return '<option value="'+esc(n)+'">'+esc(dn(n))+'</option>'}).join("");
  return '<details class="cpt-wd"><summary>Schimbă perechi în runda curentă</summary><div class="cpt-add"><select data-k="sx-'+t.id+'" aria-label="Primul jucător">'+opt+'</select><span>⇄</span><select data-k="sy-'+t.id+'" aria-label="Al doilea jucător">'+opt+'</select><button class="sm ghost" data-act="swap" data-id="'+t.id+'">Schimbă</button></div><div class="legend">Cei doi jucători își schimbă locurile (adversar sau „liber”). Merge doar la meciurile care n-au început bătălia; setup-ul acelor meciuri se resetează.</div></details>';
}
async function swapPlayers(t){
  var x=(document.querySelector('select[data-k="sx-'+t.id+'"]')||{}).value,y=(document.querySelector('select[data-k="sy-'+t.id+'"]')||{}).value;
  if(!x||!y||x===y){alert("Alege doi jucători diferiți.");return}
  var ri=t.rounds.length-1,ents=t.rounds[ri].ents.map(function(e){return Object.assign({},e)});
  function find(n){for(var k=0;k<ents.length;k++){var e=ents[k];if(e.bye===n)return {k:k};var m=e.m&&MS[e.m];if(m&&(m.a===n||m.b===n))return {k:k,m:m}}return null}
  var fx=find(x),fy=find(y);
  if(!fx||!fy){alert("Jucătorul nu e în runda curentă.");return}
  if(fx.k===fy.k){alert("Cei doi joacă deja unul cu altul.");return}
  var bad=[fx.m,fy.m].filter(function(m){return m&&(m.first!=null||m.status!=="active"||((m.sa||{}).log||[]).length||((m.sb||{}).log||[]).length)});
  if(bad.length){alert("Meciul "+dn(bad[0].a)+" vs "+dn(bad[0].b)+" a început deja – nu se mai poate schimba.");return}
  if(!confirm("Schimbi locurile lui "+dn(x)+" și "+dn(y)+"?"))return;
  function sub(n){return n===x?y:n===y?x:n}
  var b=App.db.batch();
  [fx,fy].forEach(function(f){
    if(!f.m){ents[f.k]={bye:sub(ents[f.k].bye)};return}
    var parts=f.m.id.split("_"),idx=parseInt(parts[parts.length-1],10);
    Tourney.mk(t.id,ri,idx,sub(f.m.a),sub(f.m.b),t.fmt||"elim",b,t);
  });
  var rounds=t.rounds.slice();rounds[ri]=Object.assign({},rounds[ri],{ents:ents});
  b.update(App.db.collection("tournaments").doc(t.id),{rounds:rounds});
  try{await b.commit()}catch(e){alert(nice(e))}
}

/* ---------- premii: Best Painted (vot pe turneu) + Fair Play (voturi din meciuri) ---------- */
function awardsHtml(t){
  if(t.status==="registration")return "";
  var fpOn=Tourney.fpOn(t),bpOn=Tourney.bpOn(t);if(!fpOn&&!bpOn)return "";
  var aw=Tourney.awards(t,MS),me=t.players.indexOf(App.me)>=0,mine=(t.paintVotes||{})[App.me]||"",h='<details class="cpt-wd cpt-awards"'+(t.status==="done"?' open':'')+'><summary>'+(fpOn&&bpOn?'Premii · Fair Play și Best Painted':fpOn?'Premii · Fair Play':'Premii · Best Painted')+'</summary>';
  if(bpOn&&me&&t.status!=="done")h+='<div class="cpt-add"><label class="sub" for="pv-'+t.id+'">Votul tău Best Painted:</label><select id="pv-'+t.id+'" data-act="paint" data-id="'+t.id+'"><option value="">— alege armata cea mai frumoasă —</option>'+t.players.filter(function(n){return n!==App.me}).map(function(n){return '<option value="'+esc(n)+'"'+(n===mine?' selected':'')+'>'+esc(dn(n))+(Tourney.isCP(t)&&pickOf(t,n)?' · '+esc(pickOf(t,n).patrolName||""):'')+'</option>'}).join("")+'</select></div>';
  var show=t.status==="done"||App.isAdmin;
  if(show){
    if(fpOn)h+='<div class="ln">🤝 Fair Play: <b>'+(aw.fair.who.length?esc(dnList(aw.fair.who))+'</b> ('+aw.fair.n+' vot'+(aw.fair.n===1?'':'uri')+')':'—</b>')+'</div>';
    if(bpOn)h+='<div class="ln">🎨 Best Painted: <b>'+(aw.paint.who.length?esc(dnList(aw.paint.who))+'</b> ('+aw.paint.n+' vot'+(aw.paint.n===1?'':'uri')+')':'—</b>')+'</div>';
    if(bpOn&&App.isAdmin)h+='<div class="legend">Voturi Best Painted: '+Object.keys(t.paintVotes||{}).length+' din '+t.players.length+'.'+(t.status!=="done"?' Jucătorii văd rezultatele la finalul turneului.':'')+'</div>';
  }else h+='<div class="legend">'+(fpOn?'Fair Play se votează la finalul fiecărui meci (pe pagina meciului). Rezultatele apar la finalul turneului.':'Rezultatele apar la finalul turneului.')+'</div>';
  return h+'</details>';
}
async function paintVote(t,n){
  try{await App.db.collection("tournaments").doc(t.id).update(new firebase.firestore.FieldPath("paintVotes",App.me),n||firebase.firestore.FieldValue.delete())}catch(e){alert(nice(e))}
}

/* ---------- export rezultate ---------- */
function resultsText(t){
  var cp=Tourney.isCP(t),L=[];
  L.push("🏆 "+t.name+" — "+(cp?"Combat Patrol":"Warhammer 40K")+" · "+FMT[t.fmt||"elim"]);
  if(t.status==="done")L.push("Câștigător: "+dn(t.winner));
  else L.push("Runda "+t.rounds.length+(t.totalRounds?" din "+t.totalRounds:"")+" (în desfășurare)");
  if((t.fmt||"elim")!=="elim"){
    L.push("");L.push("Clasament:");
    Tourney.standings(t,MS).forEach(function(x,i){var p=cp&&pickOf(t,x.n);L.push((i+1)+". "+dn(x.n)+" — "+x.pts+" pct ("+x.w+"V "+x.d+"E "+x.l+"Î) · VP "+(x.vf-x.va>0?"+":"")+(x.vf-x.va)+(p?" · "+(p.patrolName||""):"")+(t.out&&t.out.indexOf(x.n)>=0?" (retras)":""))});
  }
  t.rounds.forEach(function(r){
    L.push("");L.push(r.name+":");
    r.ents.forEach(function(e){if(e.bye){L.push("  "+dn(e.bye)+" — liber");return}var m=MS[e.m];if(!m)return;L.push("  "+dn(m.a)+" vs "+dn(m.b)+": "+(m.status==="done"?matchVP(m,"a")+" – "+matchVP(m,"b")+(m.winner==="draw"?" (remiză)":"")+(m.wo?(m.retired?" (retragere)":" (neprezentare)"):""):"în desfășurare"))});
  });
  var aw=Tourney.awards(t,MS);
  if(t.status==="done"&&(aw.fair.who.length||aw.paint.who.length)){L.push("");if(aw.fair.who.length)L.push("🤝 Fair Play: "+dnList(aw.fair.who));if(aw.paint.who.length)L.push("🎨 Best Painted: "+dnList(aw.paint.who))}
  return L.join("\n");
}
function csvOf(t){
  var cp=Tourney.isCP(t),q=function(v){v=String(v==null?"":v);return /[",;\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v};
  var rows=[["Loc","Jucător","Puncte","V","E","Î","VP marcate","VP primite","Puterea adversarilor"].concat(cp?["Patrula"]:[])];
  Tourney.standings(t,MS).forEach(function(x,i){var p=cp&&pickOf(t,x.n);rows.push([i+1,dn(x.n),x.pts,x.w,x.d,x.l,x.vf,x.va,x.sos].concat(cp?[p?p.patrolName||"":""]:[]))});
  return "\ufeff"+rows.map(function(r){return r.map(q).join(",")}).join("\r\n");
}
async function exportAct(t,a){
  if(a==="exp-copy"){
    var txt=resultsText(t);
    try{await navigator.clipboard.writeText(txt);alert("Rezultatele au fost copiate. Le poți lipi pe WhatsApp / Facebook.")}catch(e){prompt("Copiază textul:",txt)}
  }else{
    var url=URL.createObjectURL(new Blob([csvOf(t)],{type:"text/csv;charset=utf-8"})),link=document.createElement("a");
    link.href=url;link.download=(t.name||"turneu").replace(/[^\w\-]+/g,"_")+".csv";document.body.appendChild(link);link.click();link.remove();setTimeout(function(){URL.revokeObjectURL(url)},1000);
  }
}

function roundHtml(t,r,ri,cur){
  var n=r.ents.filter(function(e){return !e.bye}).length,done=r.ents.filter(function(e){return e.bye||(MS[e.m]&&MS[e.m].status==="done")}).length;
  var body=r.ents.map(function(e){
    if(e.bye)return '<div class="ln">'+esc(dn(e.bye))+' — liber</div>';
    var m=MS[e.m];if(!m)return '<div class="ln">…</div>';
    var mine=m.a===App.me||m.b===App.me,res=m.status==="done"?(m.winner==="draw"?"remiză":(m.winner==="a"?esc(dn(m.a)):esc(dn(m.b)))+" a câștigat"+(m.wo?(m.retired?" (retragere)":" (neprezentare)"):""))+' ('+App.score(m)+')':(m.status==="confirm"?'se confirmă scorul':m.first==null?'în pregătire':'în desfășurare')+' ('+App.score(m)+')';
    return '<div class="ln'+(mine?' mine':'')+'"><span class="tbl-no">Masa '+tableOf(m)+'</span> <b>'+esc(dn(m.a))+' vs '+esc(dn(m.b))+'</b> · '+res+' · <a href="match.html?id='+m.id+'">'+(mine&&m.status!=="done"?"Joacă":"Vezi")+'</a></div>';
  }).join("");
  if(cur)return '<h3>'+esc(r.name)+' <small class="sub">'+done+'/'+r.ents.length+' încheiate</small></h3>'+body;
  return '<details class="tt-round"><summary>'+esc(r.name)+' <small class="sub">· '+n+' meci'+(n===1?'':'uri')+'</small></summary>'+body+'</details>';
}
function card(t){
  var fmt=t.fmt||"elim",cp=Tourney.isCP(t);
  var h='<div class="card"><h2 style="margin-top:0">'+esc(t.name)+' <span class="role">'+FMT[fmt]+'</span>'+(cp?' <span class="role cpt-badge">Combat Patrol</span>':'')+'</h2>';
  if(t.status==="registration")return h+registrationHtml(t)+(App.isAdmin?'<div class="vpb"><button class="sm ghost" data-act="deltour" data-id="'+t.id+'">Șterge turneul</button></div>':'')+'</div>';
  if(t.status==="done")h+='<div class="banner">Câștigător: <b>'+esc(dn(t.winner))+'</b></div>';
  else if(t.totalRounds)h+='<div class="legend">Runda '+t.rounds.length+' din '+t.totalRounds+'</div>';
  if(t.status==="active")h+=timerHtml(t);
  h+='<div class="tt-links"><a class="button sm ghost" href="tv.html?id='+encodeURIComponent(t.id)+'" target="_blank" rel="noopener">📺 Ecran de proiecție</a><button class="sm ghost" data-act="exp-copy" data-id="'+t.id+'">⧉ Copiază rezultatele</button><button class="sm ghost" data-act="exp-csv" data-id="'+t.id+'">⇩ CSV</button>'+(t.status==="done"?'<button class="sm ghost" data-act="fx-podium" data-id="'+t.id+'">🏆 Podium</button>':t.rounds.length?'<button class="sm ghost" data-act="fx-pairs" data-id="'+t.id+'">🎴 Perechile rundei</button>':'')+'</div>';
  if(fmt!=="elim")h+=standTable(t);
  else if(cp)h+='<details class="cpt-patrols"><summary>Patrulele jucătorilor</summary>'+t.players.map(function(n){return '<div class="ln"><b>'+esc(dn(n))+'</b> · '+esc(pickLabel(pickOf(t,n))||"—")+'</div>'}).join("")+'</details>';
  var last=t.rounds.length-1;
  for(var ri=last;ri>=0;ri--)h+=roundHtml(t,t.rounds[ri],ri,ri===last&&t.status!=="done");
  if(t.status!=="done")h+='<div class="legend">Runda următoare apare automat când se încheie toate meciurile rundei curente.</div>';
  h+=awardsHtml(t);
  if(t.status==="active")h+=swapHtml(t)+withdrawHtml(t);
  if(App.isAdmin)h+='<div class="vpb"><button class="sm ghost" data-act="deltour" data-id="'+t.id+'">Șterge turneul</button></div>';
  return h+'</div>';
}
function drawForm(){
  if(!App.isAdmin)return;
  var checked={};[].forEach.call(document.querySelectorAll("#tp input"),function(x){checked[x.value]=x.checked});
  $("tp").innerHTML=App.players.map(function(p){return '<label class="opt"><input type="checkbox" value="'+esc(p.name)+'"'+(checked[p.name]===false?'':' checked')+'> '+esc(dn(p.name))+'</label>'}).join("");
  tfUpdate();
}
function render(){
  var mine=Object.keys(MS).map(function(k){return MS[k]}).filter(function(m){return (m.a===App.me||m.b===App.me)&&m.status!=="done"});
  $("mine").innerHTML=mine.length?mine.map(App.matchRow).join(""):'<p class="empty">Nu ai meciuri de turneu în desfășurare.</p>';
  $("tlist").innerHTML=T.length?T.map(card).join(""):'<p class="empty">Niciun turneu încă.</p>';
  tourFx();
  T.forEach(function(t){
    if(t.status!=="active"||!t.rounds.length||!(App.isAdmin||t.players.indexOf(App.me)>=0))return;
    var ri=t.rounds.length-1,k=t.id+":"+t.rounds.length;
    if(!adv[k]&&Tourney.roundDone(t,ri,MS)){adv[k]=1;Tourney.advance(t,MS).catch(fail)}
  });
}
function byId(id){return T.filter(function(t){return t.id===id})[0]}
/* ---------- animații de turneu (js/fx.js) ---------- */
function tPairList(t,ri){
  var r=t.rounds[ri];if(!r)return null;var out=[];
  for(var i=0;i<r.ents.length;i++){var e=r.ents[i];if(e.bye){out.push({bye:e.bye});continue}var m=MS[e.m];if(!m)return null;out.push({table:tableOf(m),a:m.a,b:m.b})}
  return out.sort(function(x,y){return (x.bye?1:0)-(y.bye?1:0)||(x.table||0)-(y.table||0)});
}
function tShowPairs(t){if(!window.JHFX||!t.rounds.length)return;var ri=t.rounds.length-1,L=tPairList(t,ri);if(L)JHFX.pairings([t.name,t.rounds[ri].name||("Runda "+(ri+1))],L,App.me)}
function tShowPodium(t){
  if(!window.JHFX)return;
  var top;
  if((t.fmt||"elim")==="elim"){top=[{n:dn(t.winner),sub:"Câștigător"}];var fin=t.rounds[t.rounds.length-1],m=fin&&fin.ents[0]&&MS[fin.ents[0].m];if(m&&m.status==="done"){var lo=m.winner==="a"?m.b:m.a;if(lo&&lo!==t.winner)top.push({n:dn(lo),sub:"Finalist"})}}
  else top=Tourney.standings(t,MS).slice(0,3).map(function(s){return {n:dn(s.n),sub:s.pts+" p · "+(s.vf-s.va>=0?"+":"")+(s.vf-s.va)+" VP"}});
  var aw=Tourney.awards(t,MS),extra=[];
  if(aw.paint.who.length)extra.push('🎨 Best Painted: <b>'+esc(dnList(aw.paint.who))+'</b>');
  if(aw.fair.who.length)extra.push('🤝 Fair Play: <b>'+esc(dnList(aw.fair.who))+'</b>');
  JHFX.podium(t.name,top,extra);
}
function tourFx(){
  T.forEach(function(t){
    if(!(App.isAdmin||t.players.indexOf(App.me)>=0)||t.status==="registration")return;
    var k="jh-tfx-"+t.id,seen=null;try{seen=JSON.parse(localStorage.getItem(k))}catch(e){}
    var cur={r:t.rounds.length,done:t.status==="done"};
    if(!seen){try{localStorage.setItem(k,JSON.stringify(cur))}catch(e){}return} /* prima vizită: fără animație, doar se ține minte */
    if(cur.done&&!seen.done){tShowPodium(t)}
    else if(!cur.done&&cur.r>seen.r){if(!tPairList(t,cur.r-1))return; /* meciurile rundei încă se încarcă: se încearcă la următoarea afișare */tShowPairs(t)}
    if(cur.r!==seen.r||cur.done!==seen.done)try{localStorage.setItem(k,JSON.stringify(cur))}catch(e){}
  });
}
setInterval(function(){[].forEach.call(document.querySelectorAll(".tt-timer[data-end]"),function(el){var left=+el.getAttribute("data-end")-Date.now(),b=el.querySelector("b");if(b)b.textContent=Tourney.fmtLeft(left);el.classList.toggle("warn",left>0&&left<15*60000);el.classList.toggle("over",left<=0)})},1000);
App.start(function(){
  if(App.isAdmin)$("adm").classList.remove("hidden");
  var tby=$("tby");if(tby)tby.onchange=function(){$("tbyn").hidden=tby.value!=="fix"};
  var adm=$("adm");
  adm.addEventListener("input",tfUpdate);adm.addEventListener("change",tfUpdate);
  adm.addEventListener("click",function(e){var t=e.target.closest("[data-tp]");if(!t)return;var on=t.getAttribute("data-tp")==="all";[].forEach.call(document.querySelectorAll("#tp input"),function(x){x.checked=on});tfUpdate()});
  tfUpdate();
  App.onPlayers=drawForm;
  /* nume afișate schimbate: se redesenează (doar după ce au venit datele) */
  document.addEventListener("jh-names",function(){if(App.players&&App.players.length)drawForm();if(T.length)render()});
  App.db.collection("tournaments").orderBy("n","desc").onSnapshot(function(s){T=s.docs.map(function(d){return Object.assign({id:d.id},d.data())});render()},fail);
  App.db.collection("matches").where("type","==","tournament").onSnapshot(function(s){MS={};s.docs.forEach(function(d){MS[d.id]=Object.assign({id:d.id},d.data())});render()},fail);
  $("tb").onclick=create;
  $("tlist").addEventListener("change",function(e){
    var el=e.target,a=el.getAttribute("data-act"),k=el.getAttribute("data-k");
    if(a==="paint"){var pt=byId(el.getAttribute("data-id"));if(pt)paintVote(pt,el.value);return}
    if(!k||!DRAFT[k])return;
    if(a==="cpt-ed"){DRAFT[k]={ed:el.value,pid:""};render()}
    if(a==="cpt-pid"){DRAFT[k].pid=el.value;render()}
  });
  $("tlist").addEventListener("click",async function(e){
    var b=e.target.closest("button[data-act]");if(!b||b.disabled)return;
    var a=b.getAttribute("data-act"),t=byId(b.getAttribute("data-id"));
    if(a==="cpt-save"&&t){savePick(t,b.getAttribute("data-p"));return}
    if(a==="cpt-start"&&t){startCP(t);return}
    if(a==="reg-leave"&&t){regLeave(t,b.getAttribute("data-p"));return}
    if(a==="reg-add"&&t){regAdd(t);return}
    if((a==="tm-start"||a==="tm-add"||a==="tm-stop")&&t){timerAct(t,a);return}
    if(a==="swap"&&t){swapPlayers(t);return}
    if((a==="exp-copy"||a==="exp-csv")&&t){exportAct(t,a);return}
    if(a==="fx-podium"&&t){tShowPodium(t);return}
    if(a==="fx-pairs"&&t){tShowPairs(t);return}
    if(a==="t-leave"&&t){var ws=document.querySelector('select[data-k="wd-'+t.id+'"]');tLeave(t,b.getAttribute("data-p")||(ws&&ws.value));return}
    if(a!=="deltour"||!confirm("Ștergi turneul și toate meciurile lui?"))return;
    var id=b.getAttribute("data-id");
    var refs=Object.keys(MS).filter(function(k){return MS[k].tid===id}).map(function(k){return App.db.collection("matches").doc(k)});
    refs.push(App.db.collection("tournaments").doc(id));
    try{
      while(refs.length){
        var bt=App.db.batch(),chunk=refs.splice(0,400);
        chunk.forEach(function(ref){bt.delete(ref)});
        await bt.commit();
      }
    }catch(x){alert(nice(x))}
  });
});
