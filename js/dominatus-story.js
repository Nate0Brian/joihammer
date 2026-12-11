/* Agenda în română: condițiile Agenda Achieved („any” = oricare, „all” = toate), pregătirea, definițiile și acțiunile Primary Mission. */
function AG_ACH_HTML(list,E){return (list||[]).map(function(q){var any=q.any||[],all=q.all||[];return '<li>'+(any.length?any.map(E).join(' <i>sau</i> '):'')+(all.length?(any.length?' · ':'')+all.map(E).join(' <i>și</i> '):'')+'</li>'}).join('')}
function AG_HOW_HTML(pm,E){pm=pm||{};var h='';
 if(pm.setup)h+='<p><b>Pregătire:</b> '+E(pm.setup)+'</p>';
 if(pm.definition)h+='<p><b>Definiție:</b> '+E(pm.definition)+'</p>';
 if(pm.scoringNote)h+='<p><b>Notă:</b> '+E(pm.scoringNote)+'</p>';
 (pm.actions||[]).forEach(function(a){h+='<div class="ag-action"><b>Acțiune · '+E(a.name||'')+'</b><ul>'+(a.starts?'<li><span>Începe:</span> '+E(a.starts)+'</li>':'')+(a.units?'<li><span>Cine:</span> '+E(a.units)+'</li>':'')+(a.limit?'<li><span>Limită:</span> '+E(a.limit)+'</li>':'')+(a.completes?'<li><span>Se completează:</span> '+E(a.completes)+'</li>':'')+(a.effect?'<li><span>Efect:</span> '+E(a.effect)+'</li>':'')+'</ul></div>'});
 return h?'<details class="ag-how"><summary>Cum se joacă Agenda</summary>'+h+'</details>':'';}
function AG_VP_TAG(q){return (q.per?' / '+({objective:'obiectiv',marker:'marker','terrain area':'terrain area'}[q.per]||q.per):'')+(q.cumulative?' · cumulativ':'')+(q.bannerMultiplier?' · ×'+q.bannerMultiplier+' cu banner':'')}
/* Dominatus – partea narativă.
   - rezolvarea fazei după regulile campaniei: controlul locației și Ascendancy dau puncte narative,
     iar fiecare scor are deznodământul lui din Briefing-ul alianței (data/dominatus.json → briefings[].narrativeOutcome);
   - Cronica războiului: povestea campaniei generată din bătăliile validate, recompense și finalurile de fază;
   - „Ordinele tale”: cardul personal al jucătorului (misiunea alianței, Agenda, următoarea bătălie);
   - introducerea scurtă de pe fiecare card de bătălie.
   Totul se calculează din documentul campaniei; nu se scrie nimic nou în afară de rezultatul fazei (scris de Warmaster). */
var DN_PHASE_RO={1:"Primele confruntări",2:"Bătălii în câmp deschis",3:"Misiunea finală"};
var DN_BRIEF_RO={
 liberators_briefing_phase_1:["Primul val imperial trebuie să stabilească zone de debarcare și capete de pod.","Asigurați primul punct de sprijin al eliberării."],
 liberators_briefing_phase_2:["Mențineți presiunea, protejați zonele de debarcare și strângeți provizii și informații.","Pregătiți avansul final."],
 liberators_briefing_phase_3:["Asaltul final trebuie să distrugă comandamentul și mașinile de război ale inamicului și să ridice stindardele Imperiului.","Eliberați Armageddon, o dată pentru totdeauna."],
 oppressors_briefing_phase_1:["Apărați stupii cuceriți și aruncați invadatorii înapoi de pe planetă.","Păstrați teritoriul deținut."],
 oppressors_briefing_phase_2:["Încetiniți avansul inamic, tăiați liniile de aprovizionare și distrugeți depozitele dacă e nevoie.","Pregătiți contraofensiva."],
 oppressors_briefing_phase_3:["Lansați contraofensiva finală, cu warlorzii în fruntea trupelor.","Recuceriți Armageddon."],
 raiders_briefing_phase_1:["Profitați de război: contactați agenții, strângeți informații și infiltrați-vă în liniile inamice.","Pregătiți operațiunile ascunse."],
 raiders_briefing_phase_2:["Loviți rapid, capturați resurse și pregătiți terenul fără să fiți detectați.","Asigurați prada și pregătiți extragerea."],
 raiders_briefing_phase_3:["Extrageți prada, ștergeți urmele și dispăreți înainte ca marile alianțe să se întoarcă împotriva voastră.","Părăsiți Armageddon cu câștiguri strategice."]
};
function dnPhaseName(n){return DN_PHASE_RO[Number(n)]||("Faza "+n)}
function dnBrief(alliance,phase){var b=dBriefing(alliance,phase)||{},t=DN_BRIEF_RO[alliance+"_briefing_phase_"+phase]||[];return {summary:t[0]||b.narrativeSummary||"",objective:t[1]||b.strategicObjective||"",outcome:b.narrativeOutcome||null}}
function dnAlly(a){return '<span class="dn-ally dn-'+dEsc(a)+'">'+dEsc(dAllianceName(a))+'</span>'}
function dnWho(c,id){return '<b>'+dEsc(dn(id))+'</b> '+dnAlly(dPlayer(c,id).alliance)}
function dnSentences(t,n){var s=String(t||"").match(/[^.!?]+[.!?]+/g)||[String(t||"")];return s.slice(0,n||2).join(" ").trim()}
function dnLocName(id){var l=dById(DOM_DATA.locations,id);return l?l.name:""}
/* în frază: „La Mannheim Gap”, nu „La The Mannheim Gap” */
function dnPlace(id){return dnLocName(id).replace(/^The\s+/,"")}
function dnPts(n){return n===1?"1 punct narativ":n+" puncte narative"}
function dnAlliances(c){var a=[];(c.players||[]).forEach(function(p){if(p.alliance&&a.indexOf(p.alliance)<0)a.push(p.alliance)});return a}
/* aceeași bătălie primește mereu aceeași formulare (nu se schimbă la fiecare reîncărcare) */
function dnPick(arr,seed){var h=0;String(seed||"").split("").forEach(function(ch){h=(h*31+ch.charCodeAt(0))>>>0});return arr[h%arr.length]}
function dnMs(t){return t&&t.toMillis?t.toMillis():typeof t==="number"?t:0}

/* ---------- rezolvarea fazei ---------- */
function dnResolvePhase(c,phase,control){
 var alliances=dnAlliances(c),ach={};
 alliances.forEach(function(a){ach[a]=0});
 (c.players||[]).forEach(function(p){ach[p.alliance]=(ach[p.alliance]||0)+Number((c.agendaAchieved||{})[p.id]||0)});
 var max=Math.max.apply(null,alliances.map(function(a){return ach[a]}).concat([0]));
 var asc=max>0?alliances.filter(function(a){return ach[a]===max}):[];
 var points={},outcomes={};
 alliances.forEach(function(a){
  var o=dnBrief(a,phase).outcome||{},rule=o.narrativePointRule||{locationControl:1,ascendancy:1};
  var pts=(control&&control.controlAlliance===a?Number(rule.locationControl||1):0)+(asc.indexOf(a)>=0?Number(rule.ascendancy||1):0);
  points[a]=pts;
  var keys=Object.keys(o.outcomes||{}).map(Number).sort(function(x,y){return x-y}),k=keys.filter(function(x){return x<=pts}).pop();
  outcomes[a]=k==null?"":o.outcomes[String(k)];
 });
 return {phase:Number(phase),controlAlliance:control&&control.controlAlliance||"",controlMethod:control&&control.controlMethod||"",controlBattleHonours:control&&control.controlBattleHonours||{},agendaAchievedByAlliance:ach,ascendancy:asc,narrativePoints:points,outcomes:outcomes};
}
function dnResolutionText(c,r){
 var loc=dnLocName(c.locationId)||"Locația";
 var lines=[(r.controlAlliance?loc+" trece sub controlul "+dAllianceName(r.controlAlliance):loc+" rămâne în dispută")+(r.controlMethod?" ("+r.controlMethod+")":"")+".",
  "Ascendancy: "+(r.ascendancy.length?r.ascendancy.map(dAllianceName).join(", "):"nimeni (nicio Agenda îndeplinită)")+".",""];
 Object.keys(r.narrativePoints).forEach(function(a){lines.push(dAllianceName(a)+" – "+dnPts(r.narrativePoints[a])+": "+(r.outcomes[a]||"—"))});
 return lines.join("\n");
}
/* finalul campaniei: câștigă alianța cu cele mai multe puncte narative în Misiunea finală; la egalitate, totalul campaniei */
function dnFinale(c,history){
 var last=history.filter(function(h){return Number(h.phase)===3})[0]||{},alliances=dnAlliances(c),total={};
 alliances.forEach(function(a){total[a]=history.reduce(function(n,h){return n+Number((h.narrativePoints||{})[a]||0)},0)});
 var p3=last.narrativePoints||{},best=Math.max.apply(null,alliances.map(function(a){return p3[a]||0}).concat([0])),lead=alliances.filter(function(a){return (p3[a]||0)===best});
 var method="Cele mai multe puncte narative în Misiunea finală";
 if(lead.length>1){var bt=Math.max.apply(null,lead.map(function(a){return total[a]}));lead=lead.filter(function(a){return total[a]===bt});method+=", departajare după totalul campaniei"}
 return {winner:lead.length===1?lead[0]:"",tied:lead.length>1?lead:[],method:lead.length>1?"Egalitate: soarta lui Armageddon rămâne nedecisă":method,totalPoints:total,closedAt:Date.now()};
}

/* ---------- texte ---------- */
function dnBattleIntro(c,b){
 var a=dPlayer(c,b.a).alliance,bb=dPlayer(c,b.b).alliance,loc=dnLocName(b.locationId||c.locationId);
 var who=a===bb?"Rivali din aceeași tabără ("+dAllianceName(a)+") își dispută onoarea":dAllianceName(a)+" contra "+dAllianceName(bb);
 return (Number(b.phase)===3?"Bătălia finală. ":"")+who+(loc?" · "+loc:"");
}
function dnBattleStory(c,b){
 var loc=dnPlace(b.locationId||c.locationId),sa=Number(b.scoreA||0),sb=Number(b.scoreB||0),at=loc?dnPick(["La "+loc+", ","Pe câmpul de luptă de la "+loc+", ","În praful de la "+loc+", "],b.id+"l"):"";
 var t;
 if(b.winner==="draw"){
  t=at+dnWho(c,b.a)+" și "+dnWho(c,b.b)+" "+dnPick(["s-au despărțit la egalitate","au luptat până la epuizare, fără învingător","nu și-au putut smulge unul altuia victoria"],b.id)+", <b>"+sa+"–"+sb+"</b>.";
 }else{
  var w=b.winner===b.b?b.b:b.a,l=w===b.a?b.b:b.a,ws=w===b.a?sa:sb,ls=w===b.a?sb:sa,d=ws-ls;
  var verb=d>=30?dnPick(["a zdrobit forțele lui","a măturat de pe câmp armata lui","a nimicit trupele lui"],b.id):d>=10?dnPick(["a înfrânt forțele lui","a respins atacul lui","a învins trupele lui"],b.id):dnPick(["a smuls victoria, la limită, în fața lui","a câștigat la mustață împotriva lui","a rezistat și l-a învins, la limită, pe"],b.id);
  t=at+dnWho(c,w)+" "+verb+" "+dnWho(c,l)+", <b>"+ws+"–"+ls+"</b>.";
  if(Number(b.phase)===3)t+=" "+dnPick(["Steagul lui "+dEsc(dn(w))+" flutură peste ruine.","Ecoul acestei victorii se aude pe tot Armageddon-ul."],b.id+"f");
 }
 var ach=b.agendaAchieved||{};
 [[b.a,b.agendaA],[b.b,b.agendaB]].forEach(function(x){if(ach[x[0]]){var ag=dAgenda(x[1]);t+=" <b>"+dEsc(dn(x[0]))+"</b> și-a îndeplinit Agenda"+(ag?" „"+dEsc(ag.name)+"”":"")+"."}});
 return t;
}
function dnRewardLine(r){
 var card=dRewardCardById(r.category,r.selectedCardId)||{},name=r.selectedCardName||card.name||r.selectedCardId;
 return '<li><b>'+dEsc(dn(r.playerId))+'</b> primește '+dEsc(r.category)+' <b>„'+dEsc(name)+'”</b>'+(card.loreTextRo?' – <i>'+dEsc(dnSentences(card.loreTextRo,1))+'</i>':'')+'</li>';
}

/* ---------- Cronica ---------- */
function dnChronicleEntries(c){
 var out=[],hist=c.phaseHistory||[],cur=Number(c.phase||1),battles=c.battles||[];
 var kept=(DOM_REWARDS||[]).filter(function(r){return r.status==="selected"});
 var allies=dnAlliances(c);
 out.push({kind:"start",kicker:"ÎNCEPUTUL RĂZBOIULUI",title:c.name||"Războiul pentru Armageddon",html:'<p>Pe Armageddon se adună '+allies.map(dnAlly).join(", ")+'. '+(c.players||[]).length+' comandanți intră în luptă: '+(c.players||[]).map(function(p){return '<b>'+dEsc(dn(p.id))+'</b>'+(p.army?' ('+dEsc(p.army)+')':'')}).join(", ")+'.</p>'});
 for(var ph=1;ph<=Math.min(3,cur);ph++){
  var rec=hist.filter(function(h){return Number(h.phase)===ph})[0],locId=rec?rec.locationId:(ph===cur?c.locationId:""),loc=dById(DOM_DATA.locations,locId);
  if(ph===cur&&!rec&&c.phaseStatus==="setup"){out.push({kind:"phase",kicker:"FAZA "+ph+" · "+dnPhaseName(ph).toUpperCase(),title:"Warmaster-ul pregătește următoarea fază",html:'<p>Teatrul de război și Agendele sunt în curs de stabilire.</p>'});break}
  out.push({kind:"phase",kicker:"FAZA "+ph+" · "+dnPhaseName(ph).toUpperCase(),title:loc?loc.name:"Teatru necunoscut",html:(loc?'<p class="dn-lore">'+dEsc(dnSentences(loc.loreTextRo,2))+'</p>':'')+'<ul class="dn-missions">'+allies.map(function(a){return '<li>'+dnAlly(a)+' '+dEsc(dnBrief(a,ph).summary)+'</li>'}).join("")+'</ul>'});
  battles.filter(function(b){return Number(b.phase)===ph&&b.status==="completed"}).sort(function(x,y){return (x.completedAt||0)-(y.completedAt||0)}).forEach(function(b){
   var rw=kept.filter(function(r){return r.battleId===b.id});
   out.push({kind:"battle",kicker:"FAZA "+ph+(b.round?" · RUNDA "+b.round:"")+" · BĂTĂLIE",title:dEsc(dn(b.a))+" vs "+dEsc(dn(b.b)),html:'<p>'+dnBattleStory(c,b)+'</p>'+(rw.length?'<ul class="dn-rewards">'+rw.map(dnRewardLine).join("")+'</ul>':'')});
  });
  if(rec){
   var relics=kept.filter(function(r){return !r.battleId&&Number(r.phase)===ph});
   var body=rec.narrativePoints?('<p>'+(rec.controlAlliance?'<b>'+dEsc(dnLocName(rec.locationId))+'</b> trece sub controlul '+dnAlly(rec.controlAlliance)+'.':'<b>'+dEsc(dnLocName(rec.locationId))+'</b> rămâne în dispută.')+' '+((rec.ascendancy||[]).length?'Ascendancy: '+rec.ascendancy.map(dnAlly).join(", ")+'.':'Nicio alianță nu a obținut Ascendancy.')+'</p><div class="dn-outcomes">'+Object.keys(rec.outcomes||{}).map(function(a){return '<blockquote>'+dnAlly(a)+' <small>'+dnPts(rec.narrativePoints[a]||0)+'</small><p>'+dEsc(rec.outcomes[a]||"")+'</p></blockquote>'}).join("")+'</div>'):'<p>Faza s-a încheiat.</p>';
   if(relics.length)body+='<ul class="dn-rewards">'+relics.map(dnRewardLine).join("")+'</ul>';
   out.push({kind:"end",kicker:"SFÂRȘITUL FAZEI "+ph,title:rec.controlAlliance?dAllianceName(rec.controlAlliance)+" câștigă "+(dnLocName(rec.locationId)||"locația"):"Linia frontului nu s-a mișcat",html:body});
  }
 }
 if(c.finale){
  var f=c.finale,last=hist.filter(function(h){return Number(h.phase)===3})[0]||{};
  out.push({kind:"finale",kicker:"EPILOG",title:f.winner?"Victorie: "+dAllianceName(f.winner):f.method,html:'<p>'+(f.winner?dnAlly(f.winner)+' iese învingătoare din războiul pentru Armageddon ('+dEsc(f.method)+').':dEsc(f.method)+'.')+'</p><div class="dn-outcomes">'+Object.keys(last.outcomes||{}).map(function(a){return '<blockquote>'+dnAlly(a)+' <small>'+dnPts((f.totalPoints||{})[a]||0)+' în campanie</small><p>'+dEsc(last.outcomes[a]||"")+'</p></blockquote>'}).join("")+'</div>'});
 }else if(c.phaseStatus==="active"){
  var left=battles.filter(function(b){return Number(b.phase)===cur&&b.status!=="completed"});
  if(left.length)out.push({kind:"next",kicker:"URMEAZĂ",title:left.length+(left.length===1?" bătălie":" bătălii")+" până la sfârșitul fazei",html:'<p>'+left.slice(0,4).map(function(b){return dEsc(dn(b.a))+' vs '+dEsc(dn(b.b))}).join(" · ")+(left.length>4?' …':'')+'</p>'});
 }
 return out;
}
function dnEntryHtml(e){return '<article class="dn-entry dn-'+e.kind+'"><span class="dom-kicker">'+dEsc(e.kicker)+'</span><h4>'+e.title+'</h4>'+e.html+'</article>'}
function dnChronicleHtml(c){
 var e=dnChronicleEntries(c);
 return '<section class="dom-panel dn-chronicle" data-dom-tab-panel="chronicle"><div class="dom-section-head"><div><span class="dom-kicker">WAR JOURNAL · ARMAGEDDON</span><h3>Cronica războiului</h3><p>Povestea campaniei, scrisă din bătăliile voastre.'+(App.isAdmin?'':' Recompensele altor jucători rămân secrete.')+'</p></div></div><div class="dn-timeline">'+e.map(dnEntryHtml).join("")+'</div></section>';
}
function dnLatestHtml(c){
 var e=dnChronicleEntries(c).filter(function(x){return x.kind==="battle"||x.kind==="end"||x.kind==="finale"}).slice(-2).reverse();
 if(!e.length)return "";
 return '<section class="dom-panel dn-latest" data-dom-tab-panel="overview"><div class="dom-section-head"><div><span class="dom-kicker">ULTIMELE VEȘTI DE PE FRONT</span><h3>Din cronică</h3></div><button type="button" class="ghost sm" data-dn-tab="chronicle">Toată cronica →</button></div>'+e.map(dnEntryHtml).join("")+'</section>';
}

/* ---------- Ordinele tale / panoul Warmaster-ului ---------- */
function dnNextBattle(c,id){
 var cur=Number(c.phase||1);
 return (c.battles||[]).filter(function(b){return Number(b.phase)===cur&&b.status!=="completed"&&(b.a===id||b.b===id)}).sort(function(x,y){return Number(x.round||1)-Number(y.round||1)})[0]||null;
}
function dnOrdersHtml(c){
 var me=(c.players||[]).filter(function(p){return p.id===App.me})[0],ph=Number(c.phase||1),h='';
 if(c.finale)h+='<section class="dom-panel dn-finale" data-dom-tab-panel="overview"><span class="dom-kicker">RĂZBOIUL S-A ÎNCHEIAT</span><h3>'+(c.finale.winner?'Victorie: '+dnAlly(c.finale.winner):dEsc(c.finale.method))+'</h3><p>Citește epilogul în cronică.</p><button type="button" class="primary sm" data-dn-tab="chronicle">Deschide cronica</button></section>';
 if(me&&!c.finale){
  var br=dnBrief(me.alliance,ph),ag=dAgenda((c.agendaSelections||{})[me.id]),nb=dnNextBattle(c,me.id),ach=Number((c.agendaAchieved||{})[me.id]||0),pend=(DOM_REWARDS||[]).filter(function(r){return r.playerId===me.id&&r.status==="pending"}).length;
  var next='';
  if(c.phaseStatus==="setup")next='<p class="dom-muted">Warmaster-ul pregătește faza. Bătăliile apar după aprobare.</p>';
  else if(nb){var opp=nb.a===me.id?nb.b:nb.a;next='<h4>vs '+dnWho(c,opp)+'</h4><p>'+(nb.round?'Runda '+dEsc(nb.round)+' · ':'')+dEsc(dnLocName(nb.locationId||c.locationId))+' · '+dEsc(nb.battleSize||"Strike Force")+'</p>'+'<button class="primary dn-btn" data-dom-start-match="'+dEsc(nb.id)+'">'+(nb.matchId?'Deschide meciul ↗':'⚔ Pornește / deschide meciul')+'</button>'}
  else next='<p class="dom-muted">Nu mai ai bătălii în faza aceasta.</p>';
  h+='<section class="dom-panel dn-orders" data-dom-tab-panel="overview"><span class="dom-kicker">ORDINELE TALE · FAZA '+ph+' · '+dEsc(dnPhaseName(ph).toUpperCase())+'</span><h3>Comandant '+dEsc(dn(me.id))+' '+dnAlly(me.alliance)+'</h3>'+
   '<p class="dn-brief">„'+dEsc(br.summary)+'”</p><p class="dn-objective"><b>Obiectiv:</b> '+dEsc(br.objective)+'</p>'+
   '<div class="dn-orders-grid"><article><span class="dom-kicker">AGENDA TA</span>'+(ag?'<h4>'+dEsc(ag.name)+'</h4><p>'+dEsc(dnSentences(ag.loreTextRo,2))+'</p><small>Îndeplinită dacă: '+dEsc(((ag.agendaAchieved||[])[0]||{any:[]}).any.join(" SAU "))+'</small>':'<h4>Fără Agenda</h4><p class="dom-muted">Joci după misiunile Chapter Approved.</p>')+'<div class="dn-pips">'+[0,1,2].map(function(i){return '<i class="'+(i<ach?'on':'')+'"></i>'}).join("")+'<span>'+ach+'/3 Agenda Achieved</span></div></article>'+
   '<article><span class="dom-kicker">URMĂTOAREA BĂTĂLIE</span>'+next+'</article></div>'+
   (pend?'<button type="button" class="dn-alert" data-dn-tab="rewards">✦ Ai '+pend+(pend===1?' carte de ales':' cărți de ales')+' din recompense →</button>':'')+'</section>';
 }
 if(App.isAdmin&&!c.finale){
  var cur=(c.battles||[]).filter(function(b){return Number(b.phase)===ph}),done=cur.filter(function(b){return b.status==="completed"}).length,reports=(DOM_REPORTS||[]).length,pr=(DOM_REWARDS||[]).filter(function(r){return r.status==="pending"}).length;
  var step=c.phaseStatus==="setup"?"Verifică teatrul de război, Force Disposition-urile și Agendele, apoi apasă „Aprobă și activează faza”.":reports?"Ai rapoarte de validat în tab-ul Bătălii.":cur.length&&done===cur.length?(pr?"Toate bătăliile fazei sunt încheiate. Mai așteaptă ca jucătorii să-și aleagă "+pr+" cărți, apoi încheie faza.":"Toate bătăliile fazei sunt încheiate. Poți încheia faza: se stabilesc controlul locației, Ascendancy și deznodământul fiecărei alianțe."):cur.length?"Bătălii încheiate: "+done+" din "+cur.length+".":"Generează sau programează bătăliile fazei din tab-ul Bătălii.";
  h+='<section class="dom-panel dn-warmaster" data-dom-tab-panel="overview"><span class="dom-kicker">WARMASTER · PASUL URMĂTOR</span><h3>Faza '+ph+' · '+dEsc(dnPhaseName(ph))+'</h3><div class="dn-progress"><i style="width:'+(cur.length?Math.round(done*100/cur.length):0)+'%"></i></div><p>'+dEsc(step)+'</p></section>';
 }
 return h;
}

/* bonusul locației controlate în faza trecută (ex. Staging Post: controlorul alege următoarea locație) */
function dnPrevControlHtml(c){
 var prev=(c.phaseHistory||[]).filter(function(h){return Number(h.phase)===Number(c.phase||1)-1})[0];
 if(!prev||!prev.controlAlliance)return "";
 var loc=dById(DOM_DATA.locations,prev.locationId)||{},bn=loc.bonus||{};
 return '<div class="dn-prev-control">'+dnAlly(prev.controlAlliance)+' controlează <b>'+dEsc(loc.name||"")+'</b>'+(bn.name?' · bonus <b>„'+dEsc(bn.name)+'”</b>: '+dEsc(bn.summary||""):'')+'</div>';
}
