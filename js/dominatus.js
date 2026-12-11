/* JoiHammer · Dominatus Campaign module
   Campaign administration is restricted to the existing Admin account.
   Players can submit battle reports; the Admin validates and records campaign outcomes. */
var DOM_DATA=null, DOM_CAMPAIGNS=[], DOM_CURRENT=null, DOM_REPORTS=[], DOM_REWARDS=[], DOM_REWARD_UNSUB=null, DOM_REWARD_CAMPAIGN_ID="", DOM_LOADOUTS=[], DOM_LOADOUT_UNSUB=null, DOM_LOADOUT_CAMPAIGN_ID="";
var DOM_COLL="dominatusCampaigns";
function dEsc(v){return esc(v==null?"":String(v))}
function dOrderOptionsHtml(type,selected){return '<option value="">No Order</option>'+((window.JH_ORDERS||[]).filter(function(x){return !type||x.type===type})).map(function(x){return '<option value="'+dEsc(x.id)+'" '+(x.id===selected?'selected':'')+'>'+dEsc(x.name)+'</option>'}).join('')}
function dOrderSetupHtml(side){return '<div class="dom-order-config"><b>Player '+side+' · Orders</b><label class="opt">Type<select id="domOrderType'+side+'"><option value="">No Order</option><option value="buff">Buff</option><option value="debuff">Debuff</option><option value="mixed">Mixed</option></select></label><label class="opt">Order<select id="domOrderId'+side+'">'+dOrderOptionsHtml('', '')+'</select></label><label class="opt">Battle Round<select id="domOrderRound'+side+'">'+[1,2,3,4,5].map(function(n){return '<option value="'+n+'">Round '+n+'</option>'}).join('')+'</select></label></div>'}

function dAllianceName(id){return ({liberators:"Liberators",oppressors:"Oppressors",raiders:"Raiders"})[id]||id}
function dPhaseName(n){var p=(DOM_DATA.phases||[]).filter(function(x){return x.phase===Number(n)})[0];return p?p.name:"Phase "+n}
function dById(arr,id){return (arr||[]).filter(function(x){return x.id===id})[0]||null}
function dDate(ts){try{return ts&&ts.toDate?ts.toDate().toLocaleString("ro-RO"):ts?new Date(ts).toLocaleString("ro-RO"):"—"}catch(e){return "—"}}
function dPlayer(c,id){return (c.players||[]).filter(function(p){return p.id===id})[0]||{id:id,alliance:""}}
function dAgenda(id){return dById(DOM_DATA.agendaDetails,id)}
function dBriefing(alliance,phase){return dById(DOM_DATA.briefings,alliance+"_briefing_phase_"+phase)}
function dLocation(c){return dById(DOM_DATA.locations,c.locationId)}
function dRandomLocation(phase){
 var roll=1+Math.floor(Math.random()*6),matches=(DOM_DATA.locations||[]).filter(function(x){return Number(x.phase)===Number(phase)&&(x.dice||[]).indexOf(roll)>=0});
 if(!matches.length)matches=(DOM_DATA.locations||[]).filter(function(x){return Number(x.phase)===Number(phase)});
 return {roll:roll,location:matches.length?matches[Math.floor(Math.random()*matches.length)]:null};
}
function dAgendaOptions(alliance,phase){
 var b=dBriefing(alliance,phase),ids=b?b.agendaIds||[]:[];
 return ids.map(function(id){return dAgenda(id)}).filter(Boolean);
}
function dRandomAgenda(alliance,phase){
 var options=dAgendaOptions(alliance,phase);
 return options.length?options[Math.floor(Math.random()*options.length)]:null;
}
function dRandomAgendaAssignments(players,phase){
 var out={};
 (players||[]).forEach(function(p){var a=dRandomAgenda(p.alliance,phase);if(a)out[p.id]=a.id;});
 return out;
}
function dRandomForceDispositions(players){
 var options=DOM_DATA.forceDispositions||[],out={};
 (players||[]).forEach(function(p){if(options.length)out[p.id]=options[Math.floor(Math.random()*options.length)].id;});
 return out;
}
function dForceDispositionSelectHtml(player,selected){
 var opts=DOM_DATA.forceDispositions||[];
 return '<label class="opt dom-random-row"><span>'+dEsc(dn(player.id))+' · Force Disposition</span><select data-dom-fd-choice="'+dEsc(player.id)+'">'+opts.map(function(x){return '<option value="'+dEsc(x.id)+'" '+(x.id===selected?'selected':'')+'>'+dEsc(x.nameRo||x.nameEn||x.id)+'</option>'}).join('')+'</select></label>';
}
function dLocationOptions(phase){
 return (DOM_DATA.locations||[]).filter(function(x){return Number(x.phase)===Number(phase)});
}
function dAgendaSelectHtml(player,phase,selected){
 var opts=dAgendaOptions(player.alliance,phase);
 return '<label class="opt dom-random-row"><span>'+dEsc(dn(player.id))+' · '+dEsc(dAllianceName(player.alliance))+'</span><select data-dom-agenda-choice="'+dEsc(player.id)+'"><option value="">Chapter Approved / no Agenda</option>'+opts.map(function(a){return '<option value="'+dEsc(a.id)+'" '+(a.id===selected?'selected':'')+'>'+dEsc(a.name)+'</option>'}).join('')+'</select></label>';
}
function dRenderRandomApproval(c){
 if(!App.isAdmin||c.phaseStatus!=="setup")return "";
 var phase=Number(c.phase||1),locs=dLocationOptions(phase);
 return '<section class="dom-panel dom-random-panel"><div class="dom-section-head"><div><span class="dom-kicker">WARMASTER · RANDOMIZED SETUP</span><h3>Verifică selecțiile înainte de aprobare</h3><p>Selecțiile au fost generate automat. Poți schimba orice rezultat.</p></div><span class="dom-status">Pending approval</span></div>'+
 dnPrevControlHtml(c)+'<label class="opt">Locație de război<select id="domApproveLocation">'+locs.map(function(x){return '<option value="'+dEsc(x.id)+'" '+(x.id===c.locationId?'selected':'')+'>'+dEsc(x.name)+'</option>'}).join('')+'</select></label>'+

 '<h4>Force Dispositions generate pentru jucători</h4><div class="dom-random-grid">'+(c.players||[]).map(function(p){return dForceDispositionSelectHtml(p,(c.forceDispositions||{})[p.id])}).join('')+'</div>'+
 '<h4>Agendas generate pentru jucători</h4><div class="dom-random-grid">'+(c.players||[]).map(function(p){return dAgendaSelectHtml(p,phase,(c.agendaSelections||{})[p.id])}).join('')+'</div>'+
 '<div class="dom-actions"><button id="domRerollSetup" class="ghost">🎲 Regenerează selecțiile</button><button id="domApproveSetup" class="primary">Aprobă și activează faza</button></div>'+
 '<p class="dom-muted">Agendele sunt trase la întâmplare din Briefing-ul fiecărei alianțe pentru faza curentă. Poți schimba orice alegere înainte de aprobare.</p></section>';
}
function dRewardTypeLabel(t){return ({"Battle Honour":"Battle Honour","Battle Skill":"Battle Skill","Relic":"Relic","Path to Conquest":"Path to Conquest"})[t]||t}
function dRewardCardById(type,id){var arr=type==="Battle Honour"?DOM_DATA.battleHonours:type==="Battle Skill"?DOM_DATA.battleSkills:type==="Relic"?DOM_DATA.relics:DOM_DATA.battleHonours;return dById(arr,id)||((DOM_DATA.battleHonours||[]).filter(function(x){return x.id==="path_to_conquest"})[0])}
function dCardConditions(card){
 var out=[];if(card&&card.who)out.push(card.who);
 var lim=card&&card.audit&&card.audit.limitations;if(lim&&lim!=="Fără efect bonus suplimentar indicat pe carte.")out.push(lim);
 if(card&&card.bonus&&typeof card.bonus==="object")Object.keys(card.bonus).forEach(function(k){out.push("Bonus pentru "+k+": "+card.bonus[k])});
 return out.filter(Boolean);
}
function dRewardSnapshot(card,type){return {id:card.id,name:card.name,who:card.who||"",type:type,effect:card.effectRo||card.effect||"",bonusEffect:card.bonusEffectRo||"",loreTextRo:card.loreTextRo||"",conditions:dCardConditions(card),auditStatus:card.sourceAuditStatus||card.audit&&card.audit.status||"not_documented"}}
function dRandomSample(items,count){var a=shuffle(items||[]);return a.slice(0,Math.max(0,Math.min(count,a.length)))}
function dSelectedRewardIds(playerId,type){return DOM_REWARDS.filter(function(r){return r.playerId===playerId&&r.status==="selected"&&(!type||r.category===type)}).map(function(r){return r.selectedCardId})}
function dSelectedUnitUsed(c,playerId,unit,excludeId){var key=String(unit||"").trim().toLowerCase();return !!key&&(DOM_REWARDS.some(function(r){return r.playerId===playerId&&r.status==="selected"&&r.id!==excludeId&&String(r.assignedUnit||"").trim().toLowerCase()===key})||((c.upgrades||{})[playerId]||[]).some(function(u){return String(u.unit||"").trim().toLowerCase()===key}))}
function dLoadBattleLoadouts(c){
 if(DOM_LOADOUT_CAMPAIGN_ID===c.id&&DOM_LOADOUT_UNSUB)return;
 if(DOM_LOADOUT_UNSUB)DOM_LOADOUT_UNSUB();DOM_LOADOUT_CAMPAIGN_ID=c.id;DOM_LOADOUTS=[];
 DOM_LOADOUT_UNSUB=App.db.collection(DOM_COLL).doc(c.id).collection("loadouts").onSnapshot(function(s){DOM_LOADOUTS=s.docs.map(function(d){return Object.assign({id:d.id},d.data())});if(DOM_CURRENT&&DOM_CURRENT.id===c.id)dRenderDetail(DOM_CURRENT);},function(e){console.warn("Dominatus loadouts:",e)});
}
function dLoadRewards(c){
 if(DOM_REWARD_CAMPAIGN_ID===c.id&&DOM_REWARD_UNSUB){dRenderRewardDecks(c);return;}
 if(DOM_REWARD_UNSUB)DOM_REWARD_UNSUB();DOM_REWARD_CAMPAIGN_ID=c.id;
 var q=App.db.collection(DOM_COLL).doc(c.id).collection("rewards");
 if(!App.isAdmin)q=q.where("playerId","==",App.me);
 DOM_REWARD_UNSUB=q.onSnapshot(function(s){DOM_REWARDS=s.docs.map(function(d){return Object.assign({id:d.id},d.data())});if(DOM_CURRENT&&DOM_CURRENT.id===c.id)dRenderDetail(DOM_CURRENT);else dRenderRewardDecks(c);},function(e){var el=document.getElementById("domRewardDecks");if(el)el.innerHTML='<p class="err">Nu pot încărca recompensele: '+dEsc(e.message||e)+'</p>'});
}
function dBattleUpgradeLimit(c){return c.locationId==="titangrave"?Number(DOM_DATA.upgradeRules.titangraveDeploymentLimit||4):Number(DOM_DATA.upgradeRules.battleDeploymentLimit||3)}
function dRewardCardSnapshot(r){var c=(r.candidates||[]).filter(function(x){return x.id===r.selectedCardId})[0]||dRewardCardById(r.category,r.selectedCardId)||{};return {rewardId:r.id,id:c.id||r.selectedCardId,name:c.name||r.selectedCardId,type:r.category,effect:c.effectRo||c.effect||"",bonusEffect:c.bonusEffectRo||"",who:c.who||"",conditions:c.conditions||dCardConditions(c),auditStatus:c.auditStatus||c.sourceAuditStatus||"not_documented"}}
function dPlayerUpgradeInventory(playerId){var rewards=DOM_REWARDS.filter(function(r){return r.playerId===playerId&&r.status==="selected"}).map(dRewardCardSnapshot);return rewards}
function dRenderBattleLoadoutSummary(c,b){
 var rows=DOM_LOADOUTS.filter(function(x){return x.battleId===b.id&&[b.a,b.b].indexOf(x.playerId)>=0});
 if(!rows.length)return '';
 return '<div class="dom-battle-loadout-summary">'+rows.map(function(row){return '<div><b>'+dEsc(dn(row.playerId))+'</b> '+(row.selections||[]).map(function(u){return '<span class="dom-upgrade-chip">'+dEsc(u.name)+' <small>· '+dEsc(u.type)+(u.unit?' · '+dEsc(u.unit):'')+'</small></span>'}).join('')+'</div>'}).join('')+'</div>';
}
function dRenderBattleUpgradePanel(c,b){
 var player=(c.players||[]).filter(function(p){return p.id===App.me})[0];if(!player||[b.a,b.b].indexOf(App.me)<0||b.status==="completed")return "";
 var inventory=dPlayerUpgradeInventory(App.me),limit=dBattleUpgradeLimit(c),saved=((DOM_LOADOUTS.filter(function(x){return x.battleId===b.id&&x.playerId===App.me})[0]||{}).selections||[]),groups={"Battle Honour":[],"Battle Skill":[],"Relic":[],"Path to Conquest":[]};
 inventory.forEach(function(x){if(groups[x.type])groups[x.type].push(x)});
 var choices=Object.keys(groups).map(function(k){return '<optgroup label="'+dEsc(k)+'">'+groups[k].map(function(x){return '<option value="'+dEsc(x.rewardId)+'">'+dEsc(x.name)+'</option>'}).join('')+'</optgroup>'}).join('');
 var rows='';for(var i=0;i<limit;i++){var cur=saved[i]||{};rows+='<div class="dom-loadout-row"><label class="opt">Upgrade '+(i+1)+'<select data-dom-loadout-card="'+dEsc(b.id)+'" data-slot="'+i+'"><option value="">— Nu echipez un upgrade —</option>'+choices+'</select></label><label class="opt">Unitate / model (obligatoriu)<input maxlength="100" data-dom-loadout-unit="'+dEsc(b.id)+'" data-slot="'+i+'" value="'+dEsc(cur.unit||'')+'" placeholder="Ex. Captain in Terminator Armour"></label></div>'}
 var cards=inventory.map(function(x){return '<details class="dom-loadout-card"><summary><b>'+dEsc(x.name)+'</b><span>'+dEsc(x.type)+'</span></summary><p>'+dEsc(x.effect)+'</p>'+(x.bonusEffect?'<p><b>Bonus:</b> '+dEsc(x.bonusEffect)+'</p>':'')+'<div class="dom-card-condition"><b>Condiții de eligibilitate</b><p>'+dEsc((x.conditions||[]).join(' · ')||'Nu sunt documentate în baza de date.')+'</p><small>Audit: '+dEsc(x.auditStatus||'not_documented')+'</small></div></details>'}).join('');
 return '<section class="dom-pre-match-loadout"><div class="dom-section-head"><div><span class="dom-kicker">PRE-BATTLE LOADOUT</span><h4>Upgrade-uri pentru '+dEsc(dn(b.a))+' vs '+dEsc(dn(b.b))+'</h4><p>Alege maximum '+limit+' cărți din colecția ta. Fiecare upgrade trebuie asignat unei unități diferite. Verifică manual ca unitatea să respecte condițiile cărții (de exemplu CHARACTER / fără EPIC HERO).</p></div><span class="dom-status">'+saved.length+'/'+limit+'</span></div>'+(inventory.length?'<div class="dom-loadout-groups"><b>Battle Honours</b><span>'+groups['Battle Honour'].length+'</span><b>Battle Skills</b><span>'+groups['Battle Skill'].length+'</span><b>Relics</b><span>'+groups['Relic'].length+'</span></div><div class="dom-loadout-grid">'+rows+'</div><div class="dom-actions"><button class="primary sm" data-dom-save-loadout="'+dEsc(b.id)+'">Salvează selecția pentru meci</button></div><details class="dom-loadout-library"><summary>Vezi efectele și condițiile tuturor upgrade-urilor disponibile</summary>'+cards+'</details>':'<p class="dom-muted">Nu ai încă upgrade-uri păstrate. După ce alegi cărțile din Rewards, revino aici pentru a le echipa.</p>')+'</section>';
}
async function dSaveBattleLoadout(c,battleId){
 var b=(c.battles||[]).filter(function(x){return x.id===battleId})[0];if(!b||[b.a,b.b].indexOf(App.me)<0||b.status==="completed")return;
 var limit=dBattleUpgradeLimit(c),selected=[],units={};
 document.querySelectorAll('[data-dom-loadout-card="'+battleId+'"]').forEach(function(sel){if(!sel.value)return;var slot=sel.getAttribute('data-slot'),unit=document.querySelector('[data-dom-loadout-unit="'+battleId+'"][data-slot="'+slot+'"]');selected.push({rewardId:sel.value,unit:(unit&&unit.value||'').trim()})});
 if(selected.length>limit){alert('Poți echipa maximum '+limit+' upgrade-uri pentru această bătălie.');return}
 for(var i=0;i<selected.length;i++){
  var item=selected[i],r=DOM_REWARDS.filter(function(x){return x.id===item.rewardId&&x.playerId===App.me&&x.status==='selected'})[0];
  if(!r){alert('Unul dintre upgrade-uri nu mai este disponibil în colecție. Reîncarcă pagina.');return}
  if(!item.unit){alert('Completează unitatea pentru fiecare upgrade selectat.');return}
  var key=item.unit.toLowerCase();if(units[key]){alert('Fiecare upgrade trebuie asignat unei unități diferite.');return}units[key]=true;if(selected.slice(0,i).some(function(x){return x.rewardId===item.rewardId})){alert('Nu poți selecta aceeași carte de două ori.');return}
  var snap=dRewardCardSnapshot(r),conditions=snap.conditions||[];
  selected[i]=Object.assign(snap,{unit:item.unit,conditions:conditions});
 }
 var ref=App.db.collection(DOM_COLL).doc(c.id).collection("loadouts").doc(battleId+"_"+App.me);
 try{await ref.set({battleId:battleId,playerId:App.me,selections:selected,updatedAt:firebase.firestore.FieldValue.serverTimestamp()},{merge:true});if(App.saved)App.saved();}
 catch(e){fail(e)}
}
function dRenderRewardDecks(c){
 var el=document.getElementById("domRewardDecks");if(!el)return;
 var list=DOM_REWARDS.filter(function(r){return App.isAdmin||r.playerId===App.me;});
 if(!list.length){el.innerHTML='<p class="empty">Nu există cărți trase încă. Recompensele vor fi generate automat după validarea bătăliilor și la încheierea fazelor.</p>';return;}
 el.innerHTML=list.sort(function(a,b){return (b.createdAt&&b.createdAt.toMillis?b.createdAt.toMillis():0)-(a.createdAt&&a.createdAt.toMillis?a.createdAt.toMillis():0)}).map(function(r){
  var owner=dPlayer(c,r.playerId),pending=r.status==="pending",selected=r.status==="selected",cards=r.candidates||[];
  var body='';
  if(pending&&r.playerId===App.me&&!App.isAdmin){
   var options=cards.map(function(x){return '<option value="'+dEsc(x.id)+'">'+dEsc(x.name)+'</option>'}).join("");
   var chosen=cards[0]||{},detail='<div class="dom-reward-detail"><b>Efect</b><p>'+dEsc(chosen.effectRo||chosen.effect||"Efect nedocumentat.")+'</p>'+(chosen.bonusEffectRo?'<p><b>Bonus:</b> '+dEsc(chosen.bonusEffectRo)+'</p>':'')+'<div class="dom-card-condition"><b>Condiții de eligibilitate</b><p>'+dEsc(dCardConditions(chosen).join(" · ")||"Nu sunt documentate în baza de date.")+'</p></div></div>';
   body='<div class="dom-reward-choice">'+(cards.length>1?'<label class="opt">Alege cartea pe care o păstrezi<select id="domRewardCard_'+dEsc(r.id)+'">'+options+'</select></label>':'<p class="dom-muted">Cartea trasă: <b>'+dEsc(chosen.name||"—")+'</b></p>')+'<div id="domRewardConditions_'+dEsc(r.id)+'">'+detail+'</div><button class="primary sm" data-dom-keep-reward="'+dEsc(r.id)+'">Păstrează cartea</button></div>';
  }else if(selected){var kept=dRewardCardById(r.category,r.selectedCardId);body='<p class="dom-success">Păstrată: <b>'+dEsc(kept?kept.name:r.selectedCardId)+'</b></p>'+(kept?'<p>'+dEsc(kept.effectRo||kept.effect||'')+'</p><div class="dom-card-condition"><b>Condiții de eligibilitate</b><p>'+dEsc(dCardConditions(kept).join(' · ')||'Nu sunt documentate în baza de date.')+'</p></div>':'');}
  else if(pending&&App.isAdmin){body='<p class="dom-muted">Așteaptă alegerea lui '+dEsc(dn(r.playerId))+'. Cărți disponibile: '+dEsc(cards.map(function(x){return x.name}).join(", "))+'</p>';}
  else if(r.status==="exhausted"){body='<p class="dom-muted">Pachetul nu mai are cărți disponibile pentru această tragere.</p>';}
  return '<article class="dom-reward-card"><div class="dom-battle-top"><span class="dom-kicker">'+dEsc(dRewardTypeLabel(r.category))+' · FAZA '+dEsc(r.phase)+'</span><span class="dom-status '+(selected?'is-active':'')+'">'+(selected?'Păstrată':pending?'Alege o carte':r.status==="exhausted"?'Pachet epuizat':dEsc(r.status||"—"))+'</span></div><b>'+dEsc(dn(r.playerId))+'</b>'+(r.reason?'<p class="dom-muted">'+dEsc(r.reason)+'</p>':'')+body+'</article>';
 }).join("");
 el.querySelectorAll('[data-dom-keep-reward]').forEach(function(b){b.onclick=function(){dKeepReward(c,b.getAttribute('data-dom-keep-reward'))}});
 el.querySelectorAll('select[id^="domRewardCard_"]').forEach(function(sel){sel.onchange=function(){var rid=sel.id.replace("domRewardCard_",""),r=DOM_REWARDS.filter(function(x){return x.id===rid})[0],card=(r&&r.candidates||[]).filter(function(x){return x.id===sel.value})[0],box=document.getElementById("domRewardConditions_"+rid);if(box){var chosen=card||{};box.innerHTML='<div class="dom-reward-detail"><b>Efect</b><p>'+dEsc(chosen.effectRo||chosen.effect||"Efect nedocumentat.")+'</p>'+(chosen.bonusEffectRo?'<p><b>Bonus:</b> '+dEsc(chosen.bonusEffectRo)+'</p>':'')+'<div class="dom-card-condition"><b>Condiții de eligibilitate</b><p>'+dEsc(dCardConditions(chosen).join(' · ')||"Nu sunt documentate în baza de date.")+'</p></div></div>'}}});
}
async function dKeepReward(c,rewardId){
 var r=DOM_REWARDS.filter(function(x){return x.id===rewardId})[0];if(!r||r.playerId!==App.me||r.status!=="pending")return;
 var cardId=(r.candidates||[]).length===1?r.candidates[0].id:(document.getElementById("domRewardCard_"+rewardId)||{}).value;
 var card=(r.candidates||[]).filter(function(x){return x.id===cardId})[0];if(!card){alert("Alege o carte validă.");return;}
 if(dSelectedRewardIds(App.me).indexOf(card.id)>=0||((c.upgrades||{})[App.me]||[]).some(function(u){return u.id===card.id})){alert("Deții deja această carte. Alege altă carte din tragere.");return;}
 try{
  await App.db.collection(DOM_COLL).doc(c.id).collection("rewards").doc(rewardId).update({selectedCardId:card.id,assignedUnit:"",status:"selected",selectedAt:firebase.firestore.FieldValue.serverTimestamp()});
  // Synchronize this player's reward completion onto the campaign match for Home gating.
  if(r.battleId){
   var battle=(c.battles||[]).filter(function(x){return x.id===r.battleId})[0];
   if(battle){
    var all=await App.db.collection(DOM_COLL).doc(c.id).collection("rewards").where("playerId","==",App.me).get();
    var rows=all.docs.map(function(d){return d.data()}).filter(function(x){return x.playerId===App.me&&x.battleId===r.battleId});
    var done=rows.every(function(x){return x.status==="selected"||x.status==="exhausted"});
    if(done){var ref=App.db.collection("matches").doc(dBattleMatchId(c,battle)),snap=await ref.get();if(snap.exists){var m=snap.data()||{},flags=Object.assign({},m.campaignRewardsDone||{});flags[App.me]=true;await ref.update({campaignRewardsDone:flags});}}
   }
  }
 }catch(e){fail(e)}
}
async function dCreateRewardDraw(c,playerId,category,phase,battleId,drawCount,reason){
 var rewardId=(battleId||("phase"+phase))+"_"+playerId+"_"+category.toLowerCase().replace(/[^a-z]+/g,"_");
 var ref=App.db.collection(DOM_COLL).doc(c.id).collection("rewards").doc(rewardId),old=await ref.get();if(old.exists)return;
 var pool=category==="Battle Honour"?(DOM_DATA.battleHonours||[]).filter(function(x){return Number(x.phase)===Number(phase)}):category==="Battle Skill"?(DOM_DATA.battleSkills||[]):category==="Relic"?(DOM_DATA.relics||[]).filter(function(x){return x.alliance===dPlayer(c,playerId).alliance}):[{id:"path_to_conquest",name:"Path to Conquest",who:"Campaign card",effect:"Recompensa finală pentru câștigătorul Phase 3.",effectRo:"Recompensa finală pentru câștigătorul Phase 3."}];
 var allRewards=await App.db.collection(DOM_COLL).doc(c.id).collection("rewards").get(),playerRewards=allRewards.docs.map(function(d){return d.data()}).filter(function(x){return x.playerId===playerId}),held=playerRewards.filter(function(x){return x.status==="selected"}).map(function(x){return x.selectedCardId}),reserved=playerRewards.filter(function(x){return x.status==="pending"}).reduce(function(a,x){return a.concat(x.candidateIds||[])},[]);
 held=held.concat(reserved).concat(((c.upgrades||{})[playerId]||[]).map(function(u){return u.id}));pool=pool.filter(function(x){return held.indexOf(x.id)<0});
 var cards=dRandomSample(pool,drawCount).map(function(x){return dRewardSnapshot(x,category)});
 await ref.set({playerId:playerId,category:category,phase:Number(phase),battleId:battleId||"",candidates:cards,candidateIds:cards.map(function(x){return x.id}),status:cards.length?"pending":"exhausted",reason:reason||"",createdAt:firebase.firestore.FieldValue.serverTimestamp(),selectedCardId:"",assignedUnit:""});
}
async function dCreateBattleRewards(c,b,r,earnedAchievement){
 var phase=Number(b.phase||c.phase||1),winner=r.winner,players=[b.a,b.b];
 for(var i=0;i<players.length;i++){
  var pid=players[i],isWinner=winner===pid,category="";
  if(phase===3){if(isWinner)category="Path to Conquest";}
  else if(winner==="draw"||!isWinner)category="Battle Skill";else category="Battle Honour";
  if(!category)continue;
  var extra=earnedAchievement&&earnedAchievement[pid]&&category!=="Path to Conquest"?1:0;
  var reason=category==="Path to Conquest"?"Recompensa învingătorului din Misiunea finală.":(category==="Battle Honour"?"Învingătorul bătăliei trage un Battle Honour.":winner==="draw"?"Egalitate: ambii jucători primesc un Battle Skill.":"Învinsul primește un Battle Skill: a învățat ceva din înfrângere.");
  if(extra)reason+=" Agenda Achieved: încă o carte trasă; păstrezi una și le returnezi pe celelalte.";
  await dCreateRewardDraw(c,pid,category,phase,b.id,1+extra,reason);
 }
}
async function dCreatePhaseRelicDraws(c){
 var phase=Number(c.phase||1);if(phase>=3)return;
 var reservedByAlliance={},existingRewards=await App.db.collection(DOM_COLL).doc(c.id).collection("rewards").get();
 existingRewards.docs.map(function(d){return d.data()}).filter(function(x){return x.category==="Relic"&&(x.status==="selected"||x.status==="pending")}).forEach(function(x){var a=dPlayer(c,x.playerId).alliance;reservedByAlliance[a]= (reservedByAlliance[a]||[]).concat(x.status==="selected"?[x.selectedCardId]:(x.candidateIds||[]));});
 for(var i=0;i<(c.players||[]).length;i++){
  var p=c.players[i],count=Number((c.agendaAchieved||{})[p.id]||0);if(count<=0)continue;
  var rewardId="phase"+phase+"_relic_"+p.id,ref=App.db.collection(DOM_COLL).doc(c.id).collection("rewards").doc(rewardId),old=await ref.get();if(old.exists){var existing=old.data()||{};reservedByAlliance[p.alliance]=(reservedByAlliance[p.alliance]||[]).concat(existing.status==="selected"?[existing.selectedCardId]:(existing.candidateIds||[]));continue;}
  var held=(reservedByAlliance[p.alliance]||[]).concat((c.players||[]).reduce(function(a,pl){return a.concat(((c.upgrades||{})[pl.id]||[]).filter(function(u){return u.type==="Relic"&&pl.alliance===p.alliance}).map(function(u){return u.id}))},[]));
  var pool=(DOM_DATA.relics||[]).filter(function(x){return x.alliance===p.alliance&&held.indexOf(x.id)<0});
  var cards=dRandomSample(pool,count).map(function(x){return dRewardSnapshot(x,"Relic")});
  reservedByAlliance[p.alliance]=(reservedByAlliance[p.alliance]||[]).concat(cards.map(function(x){return x.id}));
  await ref.set({playerId:p.id,category:"Relic",phase:phase,battleId:"",candidates:cards,candidateIds:cards.map(function(x){return x.id}),status:cards.length?"pending":"exhausted",reason:"Sfârșitul fazei: "+count+" Relic(s) trase pentru "+count+" Agenda Achieved. Păstrezi una și le returnezi pe celelalte.",createdAt:firebase.firestore.FieldValue.serverTimestamp(),selectedCardId:"",assignedUnit:""});
 }
}
function dStatus(s){return ({active:"În desfășurare",completed:"Încheiată",setup:"Configurare"})[s]||s||"—"}
function dCampaignCard(c){
 var loc=dLocation(c),mine=(c.players||[]).some(function(p){return p.id===App.me}),isAdmin=App.isAdmin;
 if(!mine&&!isAdmin)return "";
 return '<article class="dom-campaign-card"><div class="dom-card-top"><span class="dom-kicker">DOMINATUS · 11TH EDITION</span><span class="dom-status '+(c.status==="active"?"is-active":"")+'">'+dStatus(c.status)+'</span></div><h2>'+dEsc(c.name)+'</h2><div class="dom-meta"><span>Faza '+dEsc(c.phase||1)+' / 3 · '+dEsc(dnPhaseName(c.phase||1))+'</span><span>'+dEsc((c.players||[]).length)+' jucători</span><span>'+(c.finale&&c.finale.winner?'Victorie: '+dEsc(dAllianceName(c.finale.winner)):loc?dEsc(loc.name):"Locație în așteptare")+'</span></div><div class="dom-card-actions"><a class="primary" href="dominatus.html?id='+encodeURIComponent(c.id)+'">Deschide campania</a>'+(isAdmin?'<button class="ghost sm" data-dom-delete-campaign="'+dEsc(c.id)+'">Șterge campania</button>':'')+'</div></article>';
}
/* Meciuri rămase de la campanii șterse înainte ca ștergerea să le ia și pe ele.
   Lista campaniilor se citește direct de la server (nu din cache-ul offline), ca să nu fie luate drept orfane meciurile unei campanii încă necitite. */
async function dCheckOrphanMatches(){
 var box=document.getElementById("domOrphans");if(!box||!App.isAdmin||!navigator.onLine)return;
 try{
  var cs=await App.db.collection(DOM_COLL).get({source:"server"}),known={};cs.docs.forEach(function(d){known[d.id]=true});
  var snap=await App.db.collection("matches").where("type","==","campaign").get({source:"server"});
  var orphans=snap.docs.filter(function(d){var cid=(d.data()||{}).campaignId;return cid&&!known[cid]});
  box=document.getElementById("domOrphans");if(!box)return;
  if(!orphans.length){box.innerHTML="";return}
  box.innerHTML='<section class="dom-panel"><b>'+orphans.length+' meciuri rămase de la campanii șterse</b><p class="dom-muted">Apar încă pe Home, deși campania lor nu mai există.</p><div class="dom-admin-actions"><button id="domOrphansDel" class="ghost">Șterge meciurile rămase</button></div></section>';
  document.getElementById("domOrphansDel").onclick=async function(){
   if(!confirm("Ștergi "+orphans.length+" meciuri rămase de la campanii șterse?"))return;
   try{await dDeleteDocsInBatches(orphans.map(function(d){return d.ref}));box.innerHTML="";alert("Meciurile rămase au fost șterse.")}catch(e){fail(e);alert("Nu am putut șterge meciurile: "+(e.message||e))}
  };
 }catch(e){console.warn("Orphan campaign matches:",e)}
}
function dRenderHome(){
 var el=document.getElementById("domApp");
 var visible=DOM_CAMPAIGNS.filter(function(c){return App.isAdmin||(c.players||[]).some(function(p){return p.id===App.me})});
 var h='<div class="dom-section-head"><div><span class="dom-kicker">CAMPAIGN OPERATIONS</span><h2>Campaign Archive</h2><p>Campanii active și istoricul operațiunilor.</p></div>';
 if(App.isAdmin)h+='<button id="domCreateToggle" class="primary">＋ Creează campanie</button>';
 h+='</div>';
 if(App.isAdmin)h+='<section id="domCreatePanel" class="dom-panel" hidden><h3>Campanie nouă</h3><label class="opt">Numele campaniei<input id="domNewName" maxlength="80" placeholder="The War for the Imperium"></label><p class="dom-muted">Selectează participanții și alianța fiecăruia. Liberators și Oppressors sunt obligatorii; Raiders este opțională.</p><div id="domNewPlayers" class="dom-player-picks">'+App.players.filter(function(p){return p.name!=="admin"}).map(function(p){return '<label class="dom-player-pick"><span><input type="checkbox" data-dom-player="'+dEsc(p.name)+'"> <b>'+dEsc(dn(p.name))+'</b><small>'+dEsc(p.army||"Army not set")+' · '+dEsc(p.fd||"")+'</small></span><select data-dom-alliance="'+dEsc(p.name)+'"><option value="liberators">Liberators</option><option value="oppressors">Oppressors</option><option value="raiders">Raiders</option></select></label>'}).join("")+'</div><div class="dom-actions"><button id="domCreate" class="primary">Creează campania</button><button id="domCreateCancel" class="ghost">Anulează</button></div></section>';
 if(App.isAdmin)h+='<div id="domOrphans"></div>';
 h+='<div class="dom-campaign-list">'+(visible.map(dCampaignCard).join("")||'<p class="empty">Nu există campanii disponibile. '+(App.isAdmin?'Creează prima campanie pentru a începe.':'Așteaptă ca Warmaster-ul să te adauge într-o campanie.')+'</p>')+'</div>';
 el.innerHTML=h;
 var toggle=document.getElementById("domCreateToggle");
 if(toggle)toggle.onclick=function(){var p=document.getElementById("domCreatePanel");p.hidden=!p.hidden};
 var cancel=document.getElementById("domCreateCancel");if(cancel)cancel.onclick=function(){document.getElementById("domCreatePanel").hidden=true};
 var create=document.getElementById("domCreate");if(create)create.onclick=dCreateCampaign;
 document.querySelectorAll("[data-dom-delete-campaign]").forEach(function(b){b.onclick=function(){dDeleteCampaign(b.getAttribute("data-dom-delete-campaign"))}});
 dCheckOrphanMatches();
}
async function dDeleteDocsInBatches(refs){
 for(var i=0;i<refs.length;i+=450){var batch=App.db.batch();refs.slice(i,i+450).forEach(function(r){batch.delete(r)});await batch.commit()}
}
async function dDeleteCampaign(campaignId){
 if(!App.isAdmin)return;
 var campaign=(DOM_CAMPAIGNS||[]).filter(function(c){return c.id===campaignId})[0];
 if(!campaign){alert("Campania nu a fost găsită.");return}
 try{
  /* meciurile deschise ale campaniei (orice rundă, active sau încheiate) se șterg și ele, altfel rămân pe Home fără campanie */
  var mq=App.db.collection("matches"),mSnap=await mq.where("campaignId","==",campaignId).get(),mIds={};
  mSnap.docs.forEach(function(d){mIds[d.id]=d.data()||{}});
  (campaign.battles||[]).forEach(function(b){if(b.matchId&&!mIds[b.matchId])mIds[b.matchId]={}});
  var mList=Object.keys(mIds),mDone=mList.filter(function(id){return mIds[id].status==="done"}).length;
  if(!confirm("Ștergi definitiv campania „"+campaign.name+"”?\n\nSe șterg și: "+mList.length+" meciuri ("+(mList.length-mDone)+" în desfășurare, "+mDone+" încheiate), rapoartele, recompensele, upgrade-urile alese și legăturile participanților."))return;
  var root=App.db.collection(DOM_COLL).doc(campaignId),refs=[];
  var reports=await root.collection("reports").get(),rewards=await root.collection("rewards").get(),loadouts=await root.collection("loadouts").get();
  reports.docs.concat(rewards.docs,loadouts.docs).forEach(function(d){refs.push(d.ref)});
  mList.forEach(function(id){refs.push(mq.doc(id))});
  (campaign.players||[]).forEach(function(p){refs.push(App.db.collection("dominatusUsers").doc(p.id).collection("campaigns").doc(campaignId))});
  await dDeleteDocsInBatches(refs);
  await root.delete();
  alert("Campania a fost ștearsă.");
  if(new URLSearchParams(location.search).get("id")===campaignId)location.href="dominatus.html";
 }catch(e){fail(e);alert("Nu am putut șterge campania: "+(e.message||e))}
}
async function dCreateCampaign(){
 var name=(document.getElementById("domNewName").value||"").trim(),checks=[].slice.call(document.querySelectorAll("[data-dom-player]:checked"));
 var players=checks.map(function(x){var id=x.getAttribute("data-dom-player"),p=App.players.filter(function(z){return z.name===id})[0]||{};return {id:id,alliance:document.querySelector('[data-dom-alliance="'+id+'"]').value,army:p.army||"",dets:p.dets||[],fd:p.fd||"",warlordName:p.warlordName||""}});
 var alliances={};players.forEach(function(p){alliances[p.alliance]=true});
 if(!name){alert("Introdu numele campaniei.");return}
 if(players.length<2){alert("Ai nevoie de cel puțin doi jucători.");return}
 if(!alliances.liberators||!alliances.oppressors){alert("Campania necesită cel puțin un jucător Liberators și unul Oppressors.");return}
 var loc=dRandomLocation(1),ref=App.db.collection(DOM_COLL).doc(),agendaSelections=dRandomAgendaAssignments(players,1),forceDispositions=dRandomForceDispositions(players);
 var doc={name:name,status:"setup",createdBy:App.me,createdAt:firebase.firestore.FieldValue.serverTimestamp(),phase:1,phaseStatus:"setup",locationId:loc.location?loc.location.id:"",locationRoll:loc.roll,agendaSelections:agendaSelections,forceDispositions:forceDispositions,players:players,playerIds:players.map(function(p){return p.id}),battles:[],agendaAchieved:{},upgrades:{},phaseHistory:[],notes:"",schemaVersion:1};
 try{var batch=App.db.batch();batch.set(ref,doc);players.forEach(function(p){var access=App.db.collection("dominatusUsers").doc(p.id).collection("campaigns").doc(ref.id);batch.set(access,{campaignId:ref.id,playerId:p.id,campaignName:name,createdAt:firebase.firestore.FieldValue.serverTimestamp()})});await batch.commit();location.href="dominatus.html?id="+ref.id}catch(e){fail(e)}
}
function dRandomAutoOrder(){
 if(Math.random()>=0.30)return null;
 var types=["buff","debuff","mixed"],type=types[Math.floor(Math.random()*types.length)],items=(window.JH_ORDERS||[]).filter(function(x){return x.type===type});
 if(!items.length)return null;
 var item=items[Math.floor(Math.random()*items.length)],rounds=[2,3,4];
 return {orderId:item.id,round:rounds[Math.floor(Math.random()*rounds.length)]};
}
function dShufflePlayers(list){
 var a=(list||[]).slice();
 for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1)),t=a[i];a[i]=a[j];a[j]=t;}
 return a;
}
function dBuildPhaseMatches(c,phase,existing){
 var rounds=Number(phase)===3?1:2,players=(c.players||[]).slice(),used=(existing||[]).filter(function(b){return Number(b.phase)===Number(phase)}),created=[],stamp=Date.now();
 function pairKey(a,b){return [a,b].sort().join("::")}
 var sat={};
 for(var round=1;round<=rounds;round++){
  var pool=dShufflePlayers(players),paired={};
  /* număr impar: stă cine a stat cel mai puțin (nu rămâne pe dinafară mereu același) */
  if(pool.length%2){var least=Math.min.apply(null,pool.map(function(p){return sat[p.id]||0})),cand=pool.filter(function(p){return (sat[p.id]||0)===least}),out=cand[Math.floor(Math.random()*cand.length)];sat[out.id]=(sat[out.id]||0)+1;pool.splice(pool.indexOf(out),1)}
  while(pool.length>1){
   var a=pool.shift(),best=-1,bestScore=-999;
   for(var i=0;i<pool.length;i++){
    var b=pool[i],cross=a.alliance!==b.alliance,repeat=used.concat(created).some(function(x){return pairKey(x.a,x.b)===pairKey(a.id,b.id)});
    var score=(cross?100:0)+(repeat?-1000:0)+Math.random()*20;
    if(score>bestScore){bestScore=score;best=i;}
   }
   var b=pool.splice(best,1)[0],agendaA=(c.agendaSelections||{})[a.id]||"",agendaB=(c.agendaSelections||{})[b.id]||"";
   created.push({id:"auto_p"+phase+"_r"+round+"_"+stamp+"_"+created.length,phase:Number(phase),round:round,a:a.id,b:b.id,agendaA:agendaA,agendaB:agendaB,locationId:c.locationId||"",battleSize:"Strike Force",orders:{a:dRandomAutoOrder(),b:dRandomAutoOrder()},status:"scheduled",generated:true,createdAt:Date.now()});
  }
 }
 return created;
}
async function dGeneratePhaseMatches(c,replaceScheduled){
 var phase=Number(c.phase||1),all=(c.battles||[]).slice();
 if(replaceScheduled)all=all.filter(function(b){return Number(b.phase)!==phase||b.status==="completed"});
 else if(all.some(function(b){return Number(b.phase)===phase})) {alert("Există deja meciuri pentru faza aceasta. Șterge meciurile programate înainte să generezi din nou.");return}
 var fresh=dBuildPhaseMatches(c,phase,all);
 if(!fresh.length){alert("Nu există suficienți jucători pentru a genera meciuri.");return}
 if(!confirm("Generez "+fresh.length+" meciuri pentru Phase "+phase+"?"+(phase===3?" Faza finală va avea o singură rundă.":" Faza va avea două runde, câte un meci per jucător în fiecare rundă.")+(replaceScheduled?" Meciurile programate existente din fază vor fi înlocuite.":"")))return;
 await dUpdateCampaign(c,{battles:all.concat(fresh)});
}
function dCampaignMatchId(c,b){return "camp_"+String(c.id).replace(/[^a-zA-Z0-9_-]/g,"_")+"_"+String(b.id).replace(/[^a-zA-Z0-9_-]/g,"_")}
function dCampaignMatchContext(c,b,rewardRows){
 var loc=dLocation(c),pa=dPlayer(c,b.a),pb=dPlayer(c,b.b),aa=dAgenda(b.agendaA),ab=dAgenda(b.agendaB);
 function agendaInfo(a){return a?{id:a.id,name:a.name,alliance:a.alliance,lore:a.loreTextRo||"",agendaAchieved:a.agendaAchieved||[],primaryMission:a.primaryMission||{}}:null}
 function upgrades(pid){
  var list=(c.upgrades||{})[pid]||[];
  var selected=(rewardRows||[]).filter(function(r){return r.playerId===pid&&r.status==="selected"}).map(function(r){
   var pool=r.category==="Battle Honour"?DOM_DATA.battleHonours:r.category==="Battle Skill"?DOM_DATA.battleSkills:r.category==="Relic"?DOM_DATA.relics:[];
   var card=dById(pool,r.selectedCardId);
   return {id:r.selectedCardId,name:r.selectedCardName||(card&&card.name)||r.selectedCardId,type:r.category,unit:r.assignedUnit||"",effect:card&&(card.effectRo||card.effect)||""};
  });
  return list.map(function(u){return {id:u.id,name:u.name,type:u.type,unit:u.unit||"",effect:u.effectRo||u.effect||""}}).concat(selected);
 }
 return {campaignId:c.id,campaignName:c.name,campaignPhase:Number(b.phase||c.phase||1),campaignRound:Number(b.round||1),campaignBattleId:b.id,campaignLocation:loc?{id:loc.id,name:loc.name,lore:loc.loreTextRo||"",bonus:loc.bonus||{},warZoneRules:loc.warZoneRules||[]}:null,campaignPlayers:{a:{id:pa.id,alliance:pa.alliance,forceDisposition:(c.forceDispositions||{})[pa.id]||pa.fd||"",agenda:agendaInfo(aa),upgrades:upgrades(pa.id)},b:{id:pb.id,alliance:pb.alliance,forceDisposition:(c.forceDispositions||{})[pb.id]||pb.fd||"",agenda:agendaInfo(ab),upgrades:upgrades(pb.id)}},campaignBriefings:(DOM_DATA.briefings||[]).filter(function(x){return Number(x.phase)===Number(b.phase||c.phase)&&[pa.alliance,pb.alliance].indexOf(x.alliance)>=0}).map(function(x){return {id:x.id,alliance:x.alliance,phase:x.phase,lore:dnBrief(x.alliance,x.phase).summary,strategicObjective:dnBrief(x.alliance,x.phase).objective}})};
}

/* Meciul de campanie are un id fix per bătălie (camp_<campanie>_<bătălie>), deci îl poate porni Warmaster-ul
   SAU oricare dintre cei doi jucători, fără dubluri. Jucătorii nu pot scrie în campanie, așa că legătura
   battle.matchId o pune Warmaster-ul (la deschidere sau la validarea raportului); până atunci se folosește id-ul fix.
   Jucătorul își vede doar propriile recompense, deci fiecare își adaugă upgrade-urile lui când deschide meciul. */
function dBattleMatchId(c,b){return (b&&b.matchId)||dCampaignMatchId(c,b)}
async function dStartCampaignMatch(c,battleId){
 var battle=(c.battles||[]).filter(function(x){return x.id===battleId})[0];if(!battle||battle.status==="completed")return;
 var isAdmin=!!App.isAdmin,side=battle.a===App.me?"a":battle.b===App.me?"b":null;
 if(!isAdmin&&!side){alert("Doar cei doi jucători ai bătăliei sau Warmaster-ul pot deschide meciul.");return}
 if(!isAdmin&&c.status!=="active"){alert("Faza nu a fost încă aprobată de Warmaster.");return}
 if(!isAdmin&&Number(battle.round||1)>1){
  var prevOpen=(c.battles||[]).filter(function(x){return Number(x.phase||c.phase||1)===Number(battle.phase||c.phase||1)&&Number(x.round||1)===Number(battle.round)-1&&(x.a===battle.a||x.b===battle.a||x.a===battle.b||x.b===battle.b)&&x.status!=="completed"});
  if(prevOpen.length){alert("Bătălia din runda "+battle.round+" se deschide după ce se încheie meciurile din runda "+(Number(battle.round)-1)+" ale ambilor jucători.");return}
 }
 try{
  var rq=App.db.collection(DOM_COLL).doc(c.id).collection("rewards");
  var rewardSnap=await (isAdmin?rq.get():rq.where("playerId","==",App.me).get());
  var rewardRows=rewardSnap.docs.map(function(d){return d.data()});
  var context=dCampaignMatchContext(c,battle,rewardRows);
  var mid=dBattleMatchId(c,battle),ref=App.db.collection("matches").doc(mid),snap=await ref.get();
  if(snap.exists){
   if(isAdmin){
    await ref.update({campaignContext:context,campaignPhase:Number(battle.phase||c.phase||1),campaignRound:Number(battle.round||1),campaignName:c.name||"",campaignAgendaA:battle.agendaA||"",campaignAgendaB:battle.agendaB||"",campaignOrders:battle.orders||{},campaignOrdersConfigured:true});
    if(!battle.matchId)await dUpdateCampaign(c,{battles:(c.battles||[]).map(function(x){return x.id===battleId?Object.assign({},x,{matchId:mid,status:"in_progress"}):x})});
   }else{
    var up={};up["campaignContext.campaignPlayers."+side+".upgrades"]=context.campaignPlayers[side].upgrades;
    await ref.update(up);
   }
   location.href="match.html?id="+encodeURIComponent(mid);return;
  }
  if(!isAdmin&&!confirm("Pornești meciul de campanie "+dn(battle.a)+" vs "+dn(battle.b)+"?\n\nAdversarul îl va găsi în lista lui de meciuri și pe cardul bătăliei."))return;
  var match=App.newMatch({type:"campaign",a:battle.a,b:battle.b,status:"active",pa:App.snap(battle.a),pb:App.snap(battle.b),campaignId:c.id,campaignBattleId:battle.id,campaignContext:context,campaignPhase:Number(battle.phase||c.phase||1),campaignRound:Number(battle.round||1),campaignName:c.name||"",campaignAgendaA:battle.agendaA||"",campaignAgendaB:battle.agendaB||"",campaignLocationId:battle.locationId||c.locationId||"",campaignLocationName:(dLocation(c)||{}).name||"",campaignBattleSize:battle.battleSize||"Strike Force",campaignUpgradeLimit:dBattleUpgradeLimit(c),campaignOrders:battle.orders||{},campaignOrdersConfigured:true,openedBy:App.me});
  await ref.set(match);
  if(isAdmin)await dUpdateCampaign(c,{battles:(c.battles||[]).map(function(x){return x.id===battleId?Object.assign({},x,{matchId:mid,status:"in_progress"}):x})});
  location.href="match.html?id="+encodeURIComponent(mid);
 }catch(e){fail(e)}
}
async function dDeleteScheduledBattle(c,battleId){
 var target=(c.battles||[]).filter(function(b){return b.id===battleId})[0];
 if(!target||target.status==="completed")return;
 if(!confirm("Ștergi acest meci programat?"))return;
 var matchesRef=App.db.collection("matches");
 var snap=await matchesRef.where("campaignId","==",c.id).get();
 var batch=App.db.batch(),count=0,knownId=target.matchId||"";
 snap.docs.forEach(function(doc){
  var data=doc.data()||{};
  if(doc.id===knownId||data.campaignBattleId===battleId){
   batch.delete(doc.ref);count++;
  }
 });
 if(knownId&&!snap.docs.some(function(doc){return doc.id===knownId;})){
  batch.delete(matchesRef.doc(knownId));count++;
 }
 var battles=(c.battles||[]).filter(function(b){return b.id!==battleId});
 batch.update(App.db.collection(DOM_COLL).doc(c.id),{battles:battles,updatedAt:Date.now()});
 await batch.commit();
 alert("Meciul și documentele asociate au fost șterse.");
}
var DOM_ARMAGEDDON_LAYOUT={
 the_mannheim_gap:{x:24,y:29,short:"Mannheim Gap"},
 volcanus_archipelago:{x:49,y:17,short:"Volcanus Archipelago"},
 the_morpheon_line:{x:75,y:34,short:"Morpheon Line"},
 cerbera_base:{x:48,y:62,short:"Cerbera Base"},
 victorinius_spaceport:{x:19,y:54,short:"Victorinius"},
 blackfire_death_pits:{x:82,y:67,short:"Blackfire Pits"},
 eyes_of_the_emperor_observatory:{x:67,y:18,short:"Eyes of the Emperor"},
 titangrave:{x:76,y:83,short:"Titangrave"},
 hive_acheron_subsprawl:{x:36,y:82,short:"Acheron Subsprawl"}
};
function dMapPhaseRecord(c,phase){
 return (c.phaseHistory||[]).filter(function(x){return Number(x.phase)===Number(phase)})[0]||null;
}
function dMapLocationRecord(c,locationId){
 return (c.phaseHistory||[]).filter(function(x){return x.locationId===locationId})[0]||null;
}
function dMapControlLabel(alliance){
 return alliance?dAllianceName(alliance):"În dispută";
}
function dMapLocationDetail(c,loc){
 if(!loc)return '<p class="arm-map-empty">Selectează un punct strategic de pe hartă.</p>';
 var rec=dMapLocationRecord(c,loc.id),isCurrent=loc.id===c.locationId,phase=Number(loc.phase||0);
 var control=rec?rec.controlAlliance:(isCurrent?"":null);
 var status=rec?("Controlat de "+dMapControlLabel(control)):(isCurrent?"Teatru activ · control în dispută":"Nu a fost selectat în această campanie");
 return '<div class="arm-map-detail-head"><div><span class="dom-kicker">FAZA '+dEsc(phase)+' · LOCAȚIE STRATEGICĂ</span><h3>'+dEsc(loc.name)+'</h3></div><span class="arm-map-control '+(control?'alliance-'+dEsc(control):isCurrent?'is-contested':'is-neutral')+'">'+dEsc(status)+'</span></div>'+
 '<p>'+dEsc(loc.loreTextRo||"")+'</p>'+
 '<div class="arm-map-bonus"><b>'+dEsc(loc.bonus&&loc.bonus.name||"Location Bonus")+'</b><span>'+dEsc(loc.bonus&&loc.bonus.summary||"")+'</span></div>'+
 '<div class="arm-map-rules"><b>War Zone Rules</b><ul>'+(loc.warZoneRules||[]).map(function(r){return '<li><strong>'+dEsc(r.name)+'</strong> — '+dEsc(r.summary)+'</li>'}).join("")+'</ul></div>'+
 (rec?'<small class="arm-map-history">Faza încheiată · '+dEsc(rec.controlMethod||"Control stabilit la finalul fazei")+'</small>':isCurrent?'<small class="arm-map-history">Locația curentă a campaniei · D6 '+dEsc(c.locationRoll||"—")+'</small>':'');
}
function dRenderArmageddonMap(c){
 var locations=DOM_DATA.locations||[],current=c.locationId,LAY=DOM_ARMAGEDDON_LAYOUT;
 var hist=(c.phaseHistory||[]).slice().sort(function(a,b){return Number(a.phase)-Number(b.phase)});
 var route=hist.map(function(x){return x.locationId});if(current&&route.indexOf(current)<0)route.push(current);
 var pts=route.map(function(id){return LAY[id]}).filter(Boolean);
 /* rețea de aprovizionare: fiecare locație legată de cele mai apropiate două */
 var ids=Object.keys(LAY),seen={},web="";
 ids.forEach(function(a){ids.filter(function(b){return b!==a}).sort(function(b1,b2){return dMapDist(LAY[a],LAY[b1])-dMapDist(LAY[a],LAY[b2])}).slice(0,2).forEach(function(b){var k=[a,b].sort().join("|");if(seen[k])return;seen[k]=1;web+='<line x1="'+LAY[a].x+'" y1="'+LAY[a].y+'" x2="'+LAY[b].x+'" y2="'+LAY[b].y+'" vector-effect="non-scaling-stroke"/>'})});
 var line=pts.map(function(p){return p.x+","+p.y}).join(" ");
 var svg='<svg class="arm-map-svg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><g class="arm-web">'+web+'</g>'+
  (pts.length>1?'<polyline class="arm-route-glow" points="'+line+'" vector-effect="non-scaling-stroke"/><polyline class="arm-route" points="'+line+'" vector-effect="non-scaling-stroke"/>':'')+'</svg>';
 var auras="",tally={liberators:0,oppressors:0,raiders:0};
 var pins=locations.map(function(loc,i){
  var xy=LAY[loc.id]||{x:50,y:50,short:loc.name},rec=dMapLocationRecord(c,loc.id),isCurrent=loc.id===current,owner=rec&&rec.controlAlliance;
  if(owner){tally[owner]=(tally[owner]||0)+1;auras+='<span class="arm-map-aura alliance-'+dEsc(owner)+'" style="left:'+xy.x+'%;top:'+xy.y+'%"></span>'}
  var cls=owner?"is-controlled alliance-"+owner:isCurrent?"is-current":"is-available";
  var step=route.indexOf(loc.id);
  return '<button type="button" class="arm-map-pin '+cls+'" data-arm-location="'+dEsc(loc.id)+'" style="left:'+xy.x+'%;top:'+xy.y+'%;--d:'+(0.25+i*0.07).toFixed(2)+'s" aria-label="'+dEsc(loc.name)+'">'+(step>=0?'<span class="arm-map-step">'+(step+1)+'</span>':'<span class="arm-map-pin-dot"></span>')+'<span class="arm-map-pin-label">'+dEsc(xy.short||loc.name)+'</span></button>';
 }).join("");
 var cxy=current&&LAY[current],ping=cxy?'<span class="arm-map-ping" style="left:'+cxy.x+'%;top:'+cxy.y+'%"><i></i><i></i><i></i><b></b></span>':'';
 var selected=dById(locations,current)||locations[0];
 var tallyHtml=["liberators","oppressors","raiders"].map(function(a){return '<span class="alliance-'+a+'"><i></i>'+dEsc(dAllianceName(a))+' <b>'+(tally[a]||0)+'</b></span>'}).join("");
 var timeline=[1,2,3].map(function(ph){var rec=dMapPhaseRecord(c,ph),loc=rec?dById(locations,rec.locationId):null;return '<div class="arm-map-phase '+(Number(c.phase)===ph?'is-current':'')+(rec?' is-done alliance-'+dEsc(rec.controlAlliance||''):'')+'"><span>FAZA '+ph+' · '+dEsc(dnPhaseName(ph).toUpperCase())+'</span><b>'+(loc?dEsc(loc.name):Number(c.phase)===ph&&c.locationId?dEsc(dnLocName(c.locationId)):"Teatru necunoscut")+'</b><small>'+(rec?"Control: "+dEsc(dMapControlLabel(rec.controlAlliance)):(Number(c.phase)===ph?"Activă · în dispută":"Neatinsă"))+'</small></div>'}).join("");
 return '<section class="dom-panel arm-map-section"><div class="dom-section-head"><div><span class="dom-kicker">THEATRE COMMAND · ARMAGEDDON PRIME & SECUNDUS</span><h3>Strategic War Map</h3></div><span class="arm-map-scale">SCHEMATIC · NOT TO SCALE</span></div>'+
 '<p class="arm-map-intro">Urmărește teatrele de operațiuni, locația fazei curente și controlul câștigat la încheierea fiecărei faze. Atinge o locație ca să mărești harta.</p>'+
 '<div class="arm-map-legend"><span><i class="pin-current"></i> Locație activă</span><span><i class="pin-imperium"></i> Liberators</span><span><i class="pin-orks"></i> Oppressors</span><span><i class="pin-raiders"></i> Raiders</span><span><i class="pin-neutral"></i> Nealocat</span><span><i class="pin-route"></i> Drumul campaniei</span></div>'+
 '<div class="arm-map-canvas" id="armMapCanvas"><div class="arm-map-world" id="armMapWorld"><img class="arm-map-art" src="images/armageddon-dominatus-map.jpg" alt="Hartă geografică Armageddon fără marcaje de campanie" loading="lazy">'+svg+auras+ping+pins+'</div>'+
 '<div class="arm-map-sweep" aria-hidden="true"></div><div class="arm-map-grid" aria-hidden="true"></div><div class="arm-map-corners" aria-hidden="true"><i></i><i></i><i></i><i></i></div>'+
 '<div class="arm-map-hud tl">FAZA '+dEsc(c.phase||1)+' / 3 · <b>'+dEsc(current?dnLocName(current):"Teatru necunoscut")+'</b></div>'+
 '<div class="arm-map-hud tr">'+tallyHtml+'</div>'+
 '<div class="arm-map-hud bl" id="armMapCoords">'+dMapCoords(selected)+'</div>'+
 '<button type="button" class="arm-map-zoomout" id="armMapZoomOut" hidden>⤢ Toată harta</button></div>'+
 '<div class="arm-map-detail" id="armMapDetail">'+dMapLocationDetail(c,selected)+'</div>'+
 '<div class="arm-map-phase-history">'+timeline+'</div>'+
 '<p class="arm-map-footnote">Pozițiile pinurilor sunt orientative, pentru navigarea în campanie; harta este o schemă strategică originală, nu o reproducere cartografică oficială Games Workshop.</p></section>';
}
function dMapDist(a,b){var dx=a.x-b.x,dy=(a.y-b.y)*0.67;return dx*dx+dy*dy}
function dMapCoords(loc){var p=loc&&DOM_ARMAGEDDON_LAYOUT[loc.id];return p?'◎ GRID '+(p.x*7.3).toFixed(1)+' · '+(p.y*4.9).toFixed(1)+' · <b>'+dEsc((p.short||loc.name).toUpperCase())+'</b>':''}
/* harta: atingi o locație → zoom pe ea + detalii; „Toată harta” sau atingere pe fundal → înapoi */
function dMapWire(el,c){
 var world=el.querySelector('#armMapWorld'),canvas=el.querySelector('#armMapCanvas'),out=el.querySelector('#armMapZoomOut');if(!world||!canvas)return;
 function unfocus(){el.querySelectorAll('.arm-map-pin.is-focus').forEach(function(x){x.classList.remove('is-focus')})}
 function zoom(id){var p=id&&DOM_ARMAGEDDON_LAYOUT[id],k=p?(canvas.clientWidth<600?2.1:1.7):1;
  if(!p){world.style.transform='';world.style.setProperty('--k',1);canvas.classList.remove('is-zoomed');if(out)out.hidden=true;unfocus();return}
  var h=50/k,cx=Math.max(h,Math.min(100-h,p.x)),cy=Math.max(h,Math.min(100-h,p.y));
  world.style.setProperty('--k',k);world.style.transform='scale('+k+') translate('+(50-cx)+'%,'+(50-cy)+'%)';canvas.classList.add('is-zoomed');if(out)out.hidden=false}
 el.querySelectorAll('[data-arm-location]').forEach(function(pin){pin.onclick=function(e){e.stopPropagation();
  var id=pin.getAttribute('data-arm-location'),mapLoc=dById(DOM_DATA.locations,id),panel=document.getElementById('armMapDetail'),co=document.getElementById('armMapCoords'),wasFocus=pin.classList.contains('is-focus');
  el.querySelectorAll('[data-arm-location]').forEach(function(x){x.classList.toggle('is-selected',x===pin)});
  pin.classList.remove('is-pulse');void pin.offsetWidth;pin.classList.add('is-pulse');
  if(panel){panel.innerHTML=dMapLocationDetail(c,mapLoc);panel.classList.remove('is-swap');void panel.offsetWidth;panel.classList.add('is-swap')}
  if(co)co.innerHTML=dMapCoords(mapLoc);
  if(wasFocus){zoom(null);return}
  zoom(id);unfocus();pin.classList.add('is-focus');
 }});
 if(out)out.onclick=function(e){e.stopPropagation();zoom(null)};
 canvas.addEventListener('click',function(e){if(e.target.closest('[data-arm-location]')||e.target===out)return;zoom(null)});
 var initialPin=c.locationId?el.querySelector('[data-arm-location="'+c.locationId+'"]'):null;if(initialPin)initialPin.classList.add('is-selected');
}
async function dResolvePhaseControl(c,phase){
 var snap=await App.db.collection(DOM_COLL).doc(c.id).collection("rewards").get(),allRows=snap.docs.map(function(x){return x.data()}),isHon=function(cat){return cat==="Battle Honour"||cat==="Path to Conquest"},pending=allRows.filter(function(x){return isHon(x.category)&&Number(x.phase)===Number(phase)&&x.status==="pending"}),rows=allRows.filter(function(x){return isHon(x.category)&&x.status==="selected"});
 if(pending.length){alert("Nu poți încheia faza: "+pending.length+" tragere(i) de Battle Honour / Path to Conquest așteaptă încă alegerea jucătorilor (vezi tab-ul Recompense).");return null}
 var tally={},total={};
 (c.players||[]).forEach(function(p){tally[p.alliance]=tally[p.alliance]||0;total[p.alliance]=total[p.alliance]||0});
 var seen={};
 rows.forEach(function(r){var a=dPlayer(c,r.playerId).alliance;if(!a)return;var key=r.playerId+"|"+r.selectedCardId;if(seen[key])return;seen[key]=true;total[a]=(total[a]||0)+1;if(Number(r.phase)===Number(phase))tally[a]=(tally[a]||0)+1});
 Object.keys(c.upgrades||{}).forEach(function(pid){var a=dPlayer(c,pid).alliance;(c.upgrades[pid]||[]).filter(function(u){return u.type==="Battle Honour"||u.type==="Path to Conquest"}).forEach(function(u){var key=pid+"|"+u.id;if(seen[key])return;seen[key]=true;total[a]=(total[a]||0)+1;if(Number(u.phase||1)===Number(phase))tally[a]=(tally[a]||0)+1})});
 var max=Math.max.apply(null,Object.keys(tally).map(function(a){return tally[a]}).concat([0])),leaders=Object.keys(tally).filter(function(a){return tally[a]===max});
 var method=(Number(phase)===3?"Cele mai multe Path to Conquest în Misiunea finală":"Cele mai multe Battle Honours în faza "+phase);
 if(leaders.length>1){
  var maxTotal=Math.max.apply(null,leaders.map(function(a){return total[a]||0}));leaders=leaders.filter(function(a){return (total[a]||0)===maxTotal});
  if(leaders.length===1)method+=", departajare după totalul campaniei";
  else{
   var choice=prompt("Egalitate și după totalul Battle Honours. Warmaster, scrie alianța care controlează locația:\n"+leaders.join(", "));
   if(!choice||leaders.indexOf(choice.trim().toLowerCase())<0){alert("Nu ai selectat o alianță validă. Faza nu poate fi închisă.");return null}
   leaders=[choice.trim().toLowerCase()];method+=", decizie Warmaster";
  }
 }
 return {controlAlliance:leaders[0]||"",controlMethod:method,controlBattleHonours:tally,totalBattleHonours:total};
}
async function dCleanupOrphanCampaignMatches(c){
 if(!App.isAdmin)return;
 var known={};(c.battles||[]).forEach(function(b){known[b.id]=true;if(b.matchId)known["match:"+b.matchId]=true;});
 var snap=await App.db.collection("matches").where("campaignId","==",c.id).get();
 var batch=App.db.batch(),count=0;
 snap.docs.forEach(function(doc){
  var data=doc.data()||{},battleId=data.campaignBattleId||"";
  if((battleId&&!known[battleId])||(!battleId&&!known["match:"+doc.id])){
   batch.delete(doc.ref);count++;
  }
 });
 if(count)await batch.commit();
}
async function dLoadPlayerWorkflowStatus(c){
 var targets=document.querySelectorAll("[data-dom-workflow-battle]");if(!targets.length)return;
 try{
  var reportSnap=await App.db.collection(DOM_COLL).doc(c.id).collection("reports").where("playerId","==",App.me).get();
  var rewardSnap=await App.db.collection(DOM_COLL).doc(c.id).collection("rewards").where("playerId","==",App.me).get();
  var reports=reportSnap.docs.map(function(d){return Object.assign({id:d.id},d.data())}),rewards=rewardSnap.docs.map(function(d){return Object.assign({id:d.id},d.data())});
  var battles=(c.battles||[]),matchData={};
  await Promise.all(Array.from(targets).map(async function(el){
   var id=el.getAttribute("data-dom-workflow-battle"),battle=battles.filter(function(x){return x.id===id})[0],matchId=battle&&dBattleMatchId(c,battle);
   if(matchId&&!matchData[matchId]){
    try{var snap=await App.db.collection("matches").doc(matchId).get();matchData[matchId]=snap.exists?(snap.data()||{}):null;}
    catch(e){matchData[matchId]={_readError:true};}
   }
   var report=reports.filter(function(r){return r.battleId===id})[0],rows=rewards.filter(function(r){return r.battleId===id});
   var rewardComplete=rows.length>0&&rows.every(function(r){return r.status==="selected"||r.status==="exhausted"});
   var rewardPending=rows.some(function(r){return r.status==="pending"});
   var md=matchId&&matchData[matchId],confirmed=!!(md&&md.campaignWarmasterConfirmed===true);
   var phase=Number(battle&&battle.phase||c.phase||1),winner=battle&&battle.winner,expected=phase<3?(winner==="draw"||winner!==App.me):(winner===App.me);
   var rewardLabel=rewardComplete?"Rewards: complete":rewardPending?"Rewards: alegere în așteptare":!confirmed?"Rewards: în așteptarea validării":!expected?"Rewards: nu se acordă în această bătălie":rows.length?"Rewards: incomplete":"Rewards: neînregistrate";
   var reportLabel=report?(report.status==="approved"||report.status==="merged"?"Raport validat de Warmaster":report.status==="pending"?"Raport trimis · în așteptarea Warmasterului":report.status==="rejected"?"Raport respins":"Raport înregistrat"):"Raport: netrimis";
   var warmasterLabel=confirmed?"Confirmată de Warmaster":md&&md._readError?"Confirmare Warmaster: status indisponibil":"Confirmare Warmaster: în așteptare";
   el.innerHTML='<div class="dom-workflow-lines"><p><b>'+dEsc(rewardLabel)+'</b></p><p><b>'+dEsc(reportLabel)+'</b></p><p><b>'+dEsc(warmasterLabel)+'</b></p></div>';
  }));
 }catch(e){targets.forEach(function(el){el.innerHTML='<p class="dom-muted">Status workflow indisponibil momentan.</p>'});console.warn("Campaign workflow status:",e)}
}
function dRenderDetail(c){
 var main=document.querySelector(".dominatus-main");if(main)main.classList.add("dn-in-campaign");
 var el=document.getElementById("domApp"),isAdmin=App.isAdmin,mine=(c.players||[]).filter(function(p){return p.id===App.me})[0],loc=dLocation(c);
 if(!isAdmin&&!mine){el.innerHTML='<p class="err">Nu faci parte din această campanie.</p>';return}
 if(isAdmin)dCleanupOrphanCampaignMatches(c).catch(function(e){console.warn('Orphan campaign match cleanup:',e)});
 var h='<a class="dom-back" href="dominatus.html">← Toate campaniile</a><section class="dom-hero"><div class="dom-hero-top"><span class="dom-kicker">WAR FOR THE IMPERIUM · DOMINATUS</span><span class="dom-status '+(c.status==="active"?"is-active":"")+'">'+dStatus(c.status)+'</span></div><h2>'+dEsc(c.name)+'</h2><div class="dom-hero-stats"><div><small>FAZA CAMPANIEI</small><b>'+dEsc(c.phase||1)+' / 3</b><span>'+dEsc(dnPhaseName(c.phase||1))+'</span></div><div><small>TEATRUL DE RĂZBOI</small><b>'+(loc?dEsc(loc.name):"Neales")+'</b><span>'+(c.locationRoll?"Zar D6: "+dEsc(c.locationRoll):"Locație în așteptare")+'</span></div><div><small>FORȚE</small><b>'+dEsc((c.players||[]).length)+' jucători</b><span>'+dEsc(Object.keys(c.agendaAchieved||{}).reduce(function(a,k){return a+(c.agendaAchieved[k]||0)},0))+' Agenda Achieved</span></div></div></section>';
 h+=dnOrdersHtml(c)+dnLatestHtml(c);
 h+=dRenderArmageddonMap(c);
 h+=dRenderRandomApproval(c);
 if(!isAdmin&&c.phaseStatus==="setup")h+='<section class="dom-panel"><b>Faza '+dEsc(c.phase||1)+' („'+dEsc(dnPhaseName(c.phase||1))+'”) se pregătește</b><p>Warmaster-ul stabilește teatrul de război și Agendele înainte de activarea fazei.</p>'+dnPrevControlHtml(c)+'</section>';
 if(isAdmin)h+='<section class="dom-panel"><div class="dom-section-head"><div><span class="dom-kicker">WARMASTER CONTROL</span><h3>Administrarea campaniei</h3></div><span class="dom-admin-mark">ADMIN</span></div><div class="dom-admin-actions"><button id="domRollLocation" class="ghost">🎲 Aruncă din nou pentru locație</button><button id="domNextPhase" class="ghost">⚑ Încheie faza</button><button id="domToggleStatus" class="ghost" '+(c.phaseStatus==="setup"?"disabled":"")+'>'+(c.status==="active"?"Închide campania":"Reactivează campania")+'</button><button id="domDeleteCampaignDetail" class="ghost">Șterge campania</button></div><p class="dom-muted">Warmaster este contul Admin existent al JoiHammer. Administrarea Dominatus nu creează un rol global nou.</p></section>';
 if(loc)h+='<section class="dom-location"><div class="dom-section-head"><div><span class="dom-kicker">CURRENT WAR ZONE</span><h3>'+dEsc(loc.name)+'</h3></div><span class="dom-dice">D6 · '+dEsc(c.locationRoll||"—")+'</span></div><p>'+dEsc(loc.loreTextRo||"")+'</p><div class="dom-bonus"><b>'+dEsc(loc.bonus&&loc.bonus.name||"Location bonus")+'</b><span>'+dEsc(loc.bonus&&loc.bonus.summary||"")+'</span></div><h4>War Zone Rules</h4><div class="dom-rule-grid">'+(loc.warZoneRules||[]).map(function(r){return '<article><b>'+dEsc(r.name)+'</b><p>'+dEsc(r.summary)+'</p></article>'}).join("")+'</div></section>';
 h+='<section class="dom-panel"><div class="dom-section-head"><div><span class="dom-kicker">ALLIANCE INTELLIGENCE</span><h3>Briefings & Agendas</h3></div></div>';
 var alliances=[]; (c.players||[]).forEach(function(p){if(alliances.indexOf(p.alliance)<0)alliances.push(p.alliance)});
 alliances.forEach(function(a){var b=dBriefing(a,c.phase||1),ag=dAgendaOptions(a,c.phase||1);if(!b)return;h+='<details class="dom-briefing" '+(mine&&mine.alliance===a?'open':'')+'><summary><b>'+dEsc(dAllianceName(a))+'</b><span>'+ag.length+' Agende · Faza '+dEsc(c.phase||1)+'</span></summary><p class="dom-lore">'+dEsc(dnBrief(a,c.phase||1).summary)+'</p><p class="dom-muted"><b>Obiectiv:</b> '+dEsc(dnBrief(a,c.phase||1).objective)+'</p><div class="dom-agenda-grid">'+ag.map(function(x){return '<article><span class="dom-kicker">AGENDA</span><h4>'+dEsc(x.name)+'</h4><p>'+dEsc(x.loreTextRo||"")+'</p><b>Agenda Achieved</b><ul>'+AG_ACH_HTML(x.agendaAchieved,dEsc)+'</ul><details><summary>Punctaj Primary Mission</summary><ul>'+((x.primaryMission&&x.primaryMission.scoring)||[]).map(function(q){return '<li><b>'+dEsc(q.vp)+' VP'+dEsc(AG_VP_TAG(q))+'</b> · '+dEsc(q.when)+' — '+dEsc(q.condition)+'</li>'}).join("")+'</ul></details>'+AG_HOW_HTML(x.primaryMission,dEsc)+'</article>'}).join("")+'</div><p class="dom-matrix-note">Agenda fiecărui jucător e trasă la întâmplare din Briefing-ul alianței la începutul fazei; Warmaster-ul o poate schimba înainte de aprobare.</p></details>'});
 h+='</section>';
 h+='<section class="dom-panel"><div class="dom-section-head"><div><span class="dom-kicker">BATTLE OPERATIONS</span><h3>Bătălii</h3></div>'+(isAdmin&&c.phaseStatus==="active"?'<div class="dom-actions"><button id="domGeneratePhaseMatches" class="ghost">🎲 Generează meciurile fazei</button><button id="domAddBattle" class="primary">＋ Programează meci</button></div>':'')+'</div>';
 if(isAdmin)h+='<div id="domBattleForm" class="dom-battle-form" hidden><div class="dom-form-grid"><label class="opt">Player A<select id="domBattleA">'+(c.players||[]).map(function(p){return '<option value="'+dEsc(p.id)+'">'+dEsc(dn(p.id))+' · '+dEsc(dAllianceName(p.alliance))+'</option>'}).join("")+'</select></label><label class="opt">Player B<select id="domBattleB">'+(c.players||[]).map(function(p){return '<option value="'+dEsc(p.id)+'">'+dEsc(dn(p.id))+' · '+dEsc(dAllianceName(p.alliance))+'</option>'}).join("")+'</select></label><label class="opt">Agenda A<select id="domAgendaA"></select></label><label class="opt">Agenda B<select id="domAgendaB"></select></label><label class="opt">Battle Size<select id="domBattleSize"><option>Strike Force</option><option>Incursion</option><option>Onslaught</option></select></label></div><div class="dom-order-form"><h4>WARMMASTER&#39;S ORDERS</h4><p class="dom-muted">Alege independent un Order pentru fiecare jucător. Poți lăsa unul sau ambii fără Order.</p><div class="dom-form-grid">'+dOrderSetupHtml('A')+dOrderSetupHtml('B')+'</div></div><p class="dom-muted">Program implicit: 2 battles/player în Phase 1, 2 în Phase 2 și o bătălie finală în Phase 3. Warmaster poate ajusta numărul și dimensiunea în limitele regulilor. Agendele sunt selectate manual pe baza Briefing-ului și a Force Dispositions. Dacă un jucător refuză Agenda, alege „Chapter Approved / no Agenda”.</p><div class="dom-actions"><button id="domSaveBattle" class="primary">Salvează meciul</button><button id="domCancelBattle" class="ghost">Anulează</button></div></div>';
 var battles=c.battles||[];
 function dRoundUnlockedForPlayer(b){
  var round=Number(b.round||1),phase=Number(b.phase||c.phase||1);
  if(isAdmin||round<=1)return true;
  return [b.a,b.b].every(function(player){
   var previous=battles.filter(function(x){
    return Number(x.phase||c.phase||1)===phase&&Number(x.round||1)===round-1&&(x.a===player||x.b===player);
   });
   // cine a stat („liber”) în runda anterioară nu are bătălii acolo, deci nu îl blochează nimic
   return previous.every(function(x){return x.status==="completed"||x.status==="done"});
  });
 }
 h+='<div class="dom-battle-filters" style="display:flex;gap:12px;flex-wrap:wrap;margin:16px 0"><label class="opt">Faza<select id="domBattlePhaseFilter" required>'+[1,2,3].map(function(n){return '<option value="'+n+'"'+(n===Number(c.phase||1)?' selected':'')+'>Faza '+n+' · '+dnPhaseName(n)+'</option>'}).join("")+'</select></label><label class="opt">Runda<select id="domBattleRoundFilter"><option value="all" selected>Toate rundele</option>'+[1,2,3,4,5].map(function(n){return '<option value="'+n+'">Runda '+n+'</option>'}).join("")+'</select></label></div>'+dByeNotes(c)+'<div class="dom-battle-list">'+(battles.map(function(b){
 var pa=dPlayer(c,b.a),pb=dPlayer(c,b.b),aa=dAgenda(b.agendaA),ab=dAgenda(b.agendaB),unlocked=dRoundUnlockedForPlayer(b),locked=!isAdmin&&!unlocked;
 return '<article data-dom-battle-phase="'+Number(b.phase||c.phase||1)+'" data-dom-battle-round="'+Number(b.round||1)+'" class="dom-battle-card '+(locked?'is-round-locked':'')+'"><div class="dom-battle-top"><span class="dom-kicker">FAZA '+dEsc(b.phase)+(b.round?' · RUNDA '+dEsc(b.round):'')+' · '+dEsc(b.battleSize||"Strike Force")+(b.generated?' · AUTO':'')+'</span><span class="dom-status '+(b.status==="completed"?"is-active":"")+'">'+(b.status==="completed"?"Încheiată":locked?"Blocată":b.matchId?"În desfășurare":"Programată")+'</span></div><p class="dn-battle-intro">'+dEsc(dnBattleIntro(c,b))+'</p><div class="dom-versus"><b>'+dEsc(dn(b.a))+'</b><span>VS</span><b>'+dEsc(dn(b.b))+'</b></div><div class="dom-battle-agendas"><span>'+dEsc(aa?aa.name:"Chapter Approved / no Agenda")+'</span><span>'+dEsc(ab?ab.name:"Chapter Approved / no Agenda")+'</span></div>'+(locked?'<p class="dom-round-lock-note">Disponibil după finalizarea tuturor meciurilor participanților din runda '+(Number(b.round||1)-1)+'.</p>':b.matchId?(isAdmin?'<button class="primary sm" data-dom-start-match="'+dEsc(b.id)+'">Sincronizează datele campaniei și deschide</button>':'<button class="primary sm" data-dom-start-match="'+dEsc(b.id)+'">Deschide meciul ↗</button>'):b.status==="completed"?'':isAdmin?'<span class="dom-muted">Meci disponibil pentru inițializare (îl pot porni și jucătorii).</span>':'')+(b.status==="completed"?'<p class="dn-battle-story">'+dnBattleStory(c,b)+'</p>':'')+(b.status==="completed"&&!isAdmin&&mine&&(mine.id===b.a||mine.id===b.b)?'<div class="dom-workflow-status" data-dom-workflow-battle="'+dEsc(b.id)+'"><p class="dom-muted">Se verifică statusul raportului și recompenselor…</p></div>':'')+((!locked&&!b.matchId&&isAdmin&&b.status!=="completed")?'<button class="primary sm" data-dom-start-match="'+dEsc(b.id)+'">Creează și deschide meciul</button>':'')+((!locked&&!b.matchId&&!isAdmin&&mine&&(mine.id===b.a||mine.id===b.b)&&b.status!=="completed")?'<button class="primary sm" data-dom-start-match="'+dEsc(b.id)+'">⚔ Pornește / deschide meciul</button><p class="dom-muted">Oricare dintre voi doi îl poate porni; celălalt intră în același meci.</p>':'')+((!locked&&!b.matchId&&!isAdmin&&mine&&(mine.id===b.a||mine.id===b.b)&&b.status!=="completed")?'<button class="ghost sm" data-dom-report="'+dEsc(b.id)+'">Raportează rezultatul</button>':'')+(isAdmin&&b.status!=="completed"?'<button class="ghost sm" data-dom-delete-battle="'+dEsc(b.id)+'">Șterge meciul</button>':'')+'</article>'
 }).join("")||'<p class="empty">Nu au fost programate meciuri.</p>')+'</div><div id="domReportForm"></div></section>';
 h+='<section class="dom-panel"><div class="dom-section-head"><div><span class="dom-kicker">ORDER OF BATTLE</span><h3>Players & Alliances</h3></div></div><div class="dom-roster">'+(c.players||[]).map(function(p){var achieved=(c.agendaAchieved||{})[p.id]||0,ups=(c.upgrades||{})[p.id]||[],earned=DOM_REWARDS.filter(function(r){return r.playerId===p.id&&r.status==='selected'});return '<article><div><b>'+dEsc(dn(p.id))+'</b><small>'+dEsc(p.army||"Armată neconfigurată")+' · '+dEsc((c.forceDispositions||{})[p.id]||p.fd||"Force Disposition nesetat")+'</small></div><span class="dom-alliance '+dEsc(p.alliance)+'">'+dEsc(dAllianceName(p.alliance))+'</span><span class="dom-count">'+achieved+'/3 Agenda Achieved</span><small>'+(ups.length+earned.length)+' upgrade-uri</small></article>'}).join("")+'</div></section>';
 h+='<section class="dom-panel"><div class="dom-section-head"><div><span class="dom-kicker">STRATEGIC OVERVIEW</span><h3>Alliance Standings</h3></div></div><div class="dom-standings">'+alliances.map(function(a){var members=(c.players||[]).filter(function(p){return p.alliance===a}),ach=members.reduce(function(n,p){return n+((c.agendaAchieved||{})[p.id]||0)},0),honours=members.reduce(function(n,p){return n+(((c.upgrades||{})[p.id]||[]).filter(function(u){return u.type==="Battle Honour"&&Number(u.phase||c.phase)===Number(c.phase)}).length)+DOM_REWARDS.filter(function(r){return r.playerId===p.id&&r.category==="Battle Honour"&&r.status==="selected"&&Number(r.phase)===Number(c.phase)}).length},0);return '<article><b>'+dEsc(dAllianceName(a))+'</b><span>'+ach+' Agenda Achieved</span><span>'+honours+' Battle Honours în faza aceasta</span></article>'}).join("")+'</div><p class="dom-muted">Ascendancy: alianța cu cele mai multe Agenda Achieved în faza curentă. Controlul locației: alianța cu cele mai multe Battle Honours câștigate în fază; egalitățile se rezolvă după totalul campaniei, apoi de Warmaster.</p></section>';
 h+='<section class="dom-panel"><div class="dom-section-head"><div><span class="dom-kicker">CAMPAIGN PROGRESSION</span><h3>Campaign Deck & Rewards</h3></div></div><div id="domRewardDecks"><p class="empty">Se încarcă pachetele de cărți…</p></div>'; 
 (c.players||[]).forEach(function(p){var ups=(c.upgrades||{})[p.id]||[],visibleRewards=DOM_REWARDS.filter(function(r){return r.playerId===p.id&&r.status==='selected'}),earned=(isAdmin||p.id===App.me?visibleRewards:[]).map(function(r){return {name:r.selectedCardName||r.selectedCardId,type:r.category,unit:r.assignedUnit}}),all=ups.concat(earned),hiddenRewards=!isAdmin&&p.id!==App.me;h+='<div class="dom-upgrade-player"><b>'+dEsc(dn(p.id))+'</b><div>'+(all.map(function(u){return '<span class="dom-upgrade-chip">'+dEsc(u.name)+' <small>· '+dEsc(u.type)+(u.unit?' · '+dEsc(u.unit):'')+'</small></span>'}).join("")||(hiddenRewards?'<span class="dom-muted">Recompensele păstrate de acest jucător nu sunt afișate în profilul tău.</span>':'<span class="dom-muted">Încă nu are upgrade-uri.</span>'))+'</div></div>'});
 if(isAdmin)h+='<div class="dom-admin-actions"><button id="domGrantUpgrade" class="ghost">Admin override · acordă manual</button></div><div id="domUpgradeForm" hidden class="dom-battle-form"><div class="dom-form-grid"><label class="opt">Jucător<select id="domUpgradePlayer">'+(c.players||[]).map(function(p){return '<option value="'+dEsc(p.id)+'">'+dEsc(dn(p.id))+'</option>'}).join("")+'</select></label><label class="opt">Categorie<select id="domUpgradeType"><option value="Battle Honour">Battle Honour</option><option value="Battle Skill">Battle Skill</option><option value="Relic">Relic</option><option value="Path to Conquest">Path to Conquest</option></select></label><label class="opt">Carte<select id="domUpgradeCard"></select></label></div><div id="domUpgradeConditions" class="dom-card-condition"><b>Condiții de eligibilitate</b><p>Selectează o carte.</p></div><label class="opt">Unitate / model (opțional)<input id="domUpgradeUnit" maxlength="100" placeholder="Unitatea care primește upgrade-ul"></label><button id="domSaveUpgrade" class="primary">Acordă upgrade</button></div>';
 h+='</section>';
 if(isAdmin)h+='<section class="dom-panel"><div class="dom-section-head"><div><span class="dom-kicker">SUBMITTED BATTLE REPORTS</span><h3>Reports awaiting validation</h3></div></div><div id="domReports"><p class="empty">Se verifică rapoartele…</p></div></section>';
 h+=dnChronicleHtml(c);
 el.innerHTML=h;
 var phaseFilter=document.getElementById("domBattlePhaseFilter"),roundFilter=document.getElementById("domBattleRoundFilter");
 function applyBattleFilters(){var phase=phaseFilter?phaseFilter.value:"1",round=roundFilter?roundFilter.value:"all";document.querySelectorAll("[data-dom-battle-phase]").forEach(function(card){var show=card.getAttribute("data-dom-battle-phase")===phase&&(round==="all"||card.getAttribute("data-dom-battle-round")===round);card.hidden=!show;});
  /* niciun meci pentru filtrul ales → mesaj, nu un panou gol */
  var list=document.querySelector(".dom-battle-list"),cards=document.querySelectorAll("[data-dom-battle-phase]"),vis=[].filter.call(cards,function(x){return !x.hidden}).length,note=document.getElementById("domBattleEmpty");
  if(list&&cards.length){if(!note){note=document.createElement("p");note.id="domBattleEmpty";note.className="empty";list.appendChild(note)}note.textContent="Niciun meci în faza "+phase+(round==="all"?"":", runda "+round)+".";note.hidden=vis>0}}
 if(phaseFilter&&roundFilter){phaseFilter.onchange=function(){roundFilter.value="all";applyBattleFilters();};roundFilter.onchange=applyBattleFilters;applyBattleFilters();}
 dMapWire(el,c);
 /* Compact top navigation; existing campaign sections and controls remain intact. */
 var campaignSections=Array.prototype.slice.call(el.querySelectorAll(':scope > section'));
 campaignSections.forEach(function(sec){
  if(sec.getAttribute('data-dom-tab-panel'))return;
  var t=(sec.innerText||'').toLowerCase(),tab='overview';
  if(sec.classList.contains('arm-map-section'))tab='map';
  else if(sec.id==='domRewardsSection'||t.indexOf('campaign deck')>=0||t.indexOf('campaign progression')>=0)tab='rewards';
  else if(t.indexOf('battle operations')>=0||t.indexOf('battles')>=0||t.indexOf('submitted battle reports')>=0||t.indexOf('pre-battle loadout')>=0)tab='battles';
  else if(t.indexOf('briefings & agendas')>=0||t.indexOf('alliance intelligence')>=0)tab='briefings';
  sec.setAttribute('data-dom-tab-panel',tab);
 });
 var pendingMine=DOM_REWARDS.filter(function(r){return r.playerId===App.me&&r.status==='pending'}).length;
 var pendingAdmin=DOM_REPORTS.filter(function(r){return r.status==='pending'||r.status==='submitted'}).length;
 var setupAction=App.isAdmin&&c.phaseStatus==='setup'?1:0;
 var nav=document.createElement('nav');nav.className='dom-top-tabs';nav.setAttribute('aria-label','Campaign sections');
 var tabs=[['overview','Comandament',setupAction],['chronicle','Cronica',0],['battles','Bătălii',pendingAdmin],['rewards','Recompense',pendingMine],['map','Harta',0],['briefings','Briefing',0]];
 nav.innerHTML=tabs.map(function(x){return '<button type="button" class="dom-top-tab" data-dom-tab="'+x[0]+'">'+x[1]+(x[2]?'<span class="dom-tab-count">'+x[2]+'</span>':'')+'</button>'}).join('');
 var hero=el.querySelector('.dom-hero');if(hero)hero.insertAdjacentElement('afterend',nav);else el.insertBefore(nav,el.firstChild);
 function activateCampaignTab(name){
  campaignSections.forEach(function(sec){sec.hidden=sec.getAttribute('data-dom-tab-panel')!==name});
  nav.querySelectorAll('[data-dom-tab]').forEach(function(b){var active=b.getAttribute('data-dom-tab')===name;b.classList.toggle('is-active',active);b.setAttribute('aria-current',active?'page':'false')});
 }
 nav.querySelectorAll('[data-dom-tab]').forEach(function(b){b.onclick=function(){var name=b.getAttribute('data-dom-tab');activateCampaignTab(name);if(history.replaceState)history.replaceState(null,'','#'+name)}});
 var requested=(location.hash||'').replace('#','');activateCampaignTab(['overview','chronicle','battles','rewards','map','briefings'].indexOf(requested)>=0?requested:'overview');
 el.querySelectorAll('[data-dn-tab]').forEach(function(b){b.onclick=function(){var name=b.getAttribute('data-dn-tab');activateCampaignTab(name);if(history.replaceState)history.replaceState(null,'','#'+name);nav.scrollIntoView({behavior:'smooth',block:'start'})}});
 dLoadRewards(c);
 if(isAdmin){var approve=document.getElementById("domApproveSetup");if(approve)approve.onclick=function(){dApproveRandomSetup(c)};var reroll=document.getElementById("domRerollSetup");if(reroll)reroll.onclick=function(){dRerollRandomSetup(c)};document.getElementById("domRollLocation").onclick=function(){dRollLocation(c)};document.getElementById("domNextPhase").onclick=function(){dAdvancePhase(c)};document.getElementById("domToggleStatus").onclick=function(){dUpdateCampaign(c,{status:c.status==="active"?"completed":"active"})};var delCampaign=document.getElementById("domDeleteCampaignDetail");if(delCampaign)delCampaign.onclick=function(){dDeleteCampaign(c.id)};var addBattle=document.getElementById("domAddBattle");if(addBattle)addBattle.onclick=function(){var f=document.getElementById("domBattleForm");f.hidden=!f.hidden;dRefreshAgendaSelects(c)};var genMatches=document.getElementById("domGeneratePhaseMatches");if(genMatches)genMatches.onclick=function(){dGeneratePhaseMatches(c,false)};document.querySelectorAll("[data-dom-delete-battle]").forEach(function(b){b.onclick=function(){dDeleteScheduledBattle(c,b.getAttribute("data-dom-delete-battle"))}});document.querySelectorAll("[data-dom-start-match]").forEach(function(b){b.onclick=function(){dStartCampaignMatch(c,b.getAttribute("data-dom-start-match"))}});document.getElementById("domCancelBattle").onclick=function(){document.getElementById("domBattleForm").hidden=true};document.getElementById("domBattleA").onchange=function(){dRefreshAgendaSelects(c)};document.getElementById("domBattleB").onchange=function(){dRefreshAgendaSelects(c)};["A","B"].forEach(function(side){document.getElementById("domOrderType"+side).onchange=function(){var sel=document.getElementById("domOrderId"+side);sel.innerHTML=dOrderOptionsHtml(this.value,"")}});document.getElementById("domSaveBattle").onclick=function(){dSaveBattle(c).catch(function(e){alert(e.message||e)})};document.getElementById("domGrantUpgrade").onclick=function(){var f=document.getElementById("domUpgradeForm");f.hidden=!f.hidden;dRefreshUpgradeCards(c)};document.getElementById("domUpgradeType").onchange=function(){dRefreshUpgradeCards(c)};document.getElementById("domUpgradeCard").onchange=function(){dRenderUpgradeConditions(c)};document.getElementById("domSaveUpgrade").onclick=function(){dSaveUpgrade(c)};dLoadReports(c)}
 else {document.querySelectorAll("[data-dom-report]").forEach(function(b){b.onclick=function(){dShowReportForm(c,b.getAttribute("data-dom-report"))}});dMarkMyReports(c);document.querySelectorAll("[data-dom-start-match]").forEach(function(b){b.onclick=function(){dStartCampaignMatch(c,b.getAttribute("data-dom-start-match"))}});dLoadPlayerWorkflowStatus(c)}
}
function dByeNotes(c){
 if(c.phaseStatus!=="active")return "";
 var ph=Number(c.phase||1),bs=(c.battles||[]).filter(function(b){return Number(b.phase)===ph}),rounds=[];
 bs.forEach(function(b){var r=Number(b.round||1);if(rounds.indexOf(r)<0)rounds.push(r)});
 return rounds.sort().map(function(r){var inR=bs.filter(function(b){return Number(b.round||1)===r}),sit=(c.players||[]).filter(function(p){return !inR.some(function(b){return b.a===p.id||b.b===p.id})});return sit.length?'<p class="dn-bye-note">Runda '+r+': <b>'+sit.map(function(p){return dEsc(dn(p.id))}).join(", ")+'</b> '+(sit.length===1?'stă':'stau')+' (număr impar de jucători)'+(App.isAdmin?' – poți programa manual un meci suplimentar.':'.')+'</p>':''}).join("");
}
function dRefreshAgendaSelects(c){
 ["A","B"].forEach(function(side){var who=document.getElementById("domBattle"+side).value,p=dPlayer(c,who),sel=document.getElementById("domAgenda"+side),opts=dAgendaOptions(p.alliance,c.phase||1),suggested=(c.agendaSelections||{})[who];sel.innerHTML='<option value="">Chapter Approved / no Agenda</option>'+opts.map(function(a){return '<option value="'+dEsc(a.id)+'" '+(a.id===suggested?'selected':'')+'>'+dEsc(a.name)+(a.id===suggested?' · Random':'')+'</option>'}).join("")});
}
async function dSaveBattle(c){
 var a=document.getElementById("domBattleA").value,b=document.getElementById("domBattleB").value;
 if(!a||!b||a===b){alert("Alege doi jucători diferiți.");return}
 var battles=(c.battles||[]).slice(),id="battle_"+Date.now();
 battles.push({id:id,phase:Number(c.phase||1),a:a,b:b,agendaA:document.getElementById("domAgendaA").value||"",agendaB:document.getElementById("domAgendaB").value||"",locationId:c.locationId||"",battleSize:document.getElementById("domBattleSize").value||"Strike Force",orders:(function(){var out={};["A","B"].forEach(function(side){var id=document.getElementById("domOrderId"+side).value;if(id){var type=document.getElementById("domOrderType"+side).value,item=(window.JH_ORDERS||[]).filter(function(x){return x.id===id})[0];if(!item||item.type!==type)throw new Error("Categoria Order invalidă pentru Player "+side);out[side.toLowerCase()]={orderId:id,round:Number(document.getElementById("domOrderRound"+side).value)}}});return out})(),status:"scheduled",createdAt:Date.now()});
 if(await dUpdateCampaign(c,{battles:battles})&&App.saved)App.saved();
}
async function dRollLocation(c){
 var r=dRandomLocation(c.phase||1);if(!r.location){alert("Nu există locații definite pentru faza curentă.");return}
 if(window.JHFX){await JHFX.locationRoll(r.roll,r.location.name,dLoreShort(r.location));dMarkLocSeen(c.id,r.location.id,c.phase)}
 if(!confirm("Aruncare D6: "+r.roll+"\nLocație: "+r.location.name+"\nConfirmi?"))return;
 await dUpdateCampaign(c,{locationId:r.location.id,locationRoll:r.roll});
}
async function dRerollRandomSetup(c){
 var phase=Number(c.phase||1),loc=dRandomLocation(phase);
 await dUpdateCampaign(c,{locationId:loc.location?loc.location.id:"",locationRoll:loc.roll,agendaSelections:dRandomAgendaAssignments(c.players,phase),forceDispositions:dRandomForceDispositions(c.players)});
}
async function dApproveRandomSetup(c){
 var locationId=(document.getElementById("domApproveLocation")||{}).value||c.locationId;
 var agendas=Object.assign({},c.agendaSelections||{}),fds=Object.assign({},c.forceDispositions||{});
 document.querySelectorAll("[data-dom-agenda-choice]").forEach(function(x){agendas[x.getAttribute("data-dom-agenda-choice")]=x.value||""});
 document.querySelectorAll("[data-dom-fd-choice]").forEach(function(x){fds[x.getAttribute("data-dom-fd-choice")]=x.value});
 var oldBattles=(c.battles||[]).filter(function(b){return Number(b.phase)!==Number(c.phase)||b.status==="completed"}),generated=dBuildPhaseMatches(Object.assign({},c,{locationId:locationId,agendaSelections:agendas}),Number(c.phase||1),oldBattles);
 await dUpdateCampaign(c,{locationId:locationId,agendaSelections:agendas,forceDispositions:fds,battles:oldBattles.concat(generated),status:"active",phaseStatus:"active",approvedAt:firebase.firestore.FieldValue.serverTimestamp(),approvedBy:App.me});
}
async function dAdvancePhase(c){
 if(c.phaseStatus!=="active"){alert("Aprobă mai întâi configurarea aleatorie a fazei curente.");return}
 var phase=Number(c.phase||1),control=await dResolvePhaseControl(c,phase);if(!control)return;
 var res=dnResolvePhase(c,phase,control),summary=dnResolutionText(c,res);
 var rec=Object.assign({locationId:c.locationId,locationRoll:c.locationRoll,agendaAchieved:Object.assign({},c.agendaAchieved||{}),upgradesByPlayer:Object.keys(c.upgrades||{}).reduce(function(o,k){o[k]=(c.upgrades[k]||[]).filter(function(u){return Number(u.phase||1)===phase}).length;return o},{}),closedAt:Date.now()},res);
 var hist=(c.phaseHistory||[]).filter(function(h){return Number(h.phase)!==phase});hist.push(rec);
 if(phase>=3){
  if(!confirm("Închei Misiunea finală și campania?\n\n"+summary))return;
  if(history.replaceState)history.replaceState(null,"","#chronicle");
  await dUpdateCampaign(c,{status:"completed",phaseStatus:"completed",phaseHistory:hist,finale:dnFinale(c,hist)});return;
 }
 var relicSummary=(c.players||[]).map(function(p){return dn(p.id)+": "+((c.agendaAchieved||{})[p.id]||0)+" Relics de tras"}).join("\n");
 if(!confirm("Închei faza "+phase+" („"+dnPhaseName(phase)+"”) și treci la faza "+(phase+1)+"?\n\n"+summary+"\n\nRelics de tras (după Agenda Achieved):\n"+relicSummary+"\n\nAgenda Achieved din faza curentă se arhivează și se resetează."))return;
 var next=phase+1,r=dRandomLocation(next),agendaSelections=dRandomAgendaAssignments(c.players,next),forceDispositions=dRandomForceDispositions(c.players);
 try{await dCreatePhaseRelicDraws(c);}catch(e){fail(e);return}
 if(history.replaceState)history.replaceState(null,"","#chronicle");
 await dUpdateCampaign(c,{phase:next,phaseStatus:"setup",status:"setup",locationId:r.location?r.location.id:"",locationRoll:r.roll,agendaSelections:agendaSelections,forceDispositions:forceDispositions,phaseHistory:hist,agendaAchieved:{}});
}
async function dUpdateCampaign(c,patch){
 try{await App.db.collection(DOM_COLL).doc(c.id).update(Object.assign(patch,{updatedAt:firebase.firestore.FieldValue.serverTimestamp()}));return true}catch(e){fail(e);return false}
}
/* Jucătorul vede pe cardul bătăliei că raportul lui a plecat; raportul nu se poate retrimite (regulile permit doar crearea lui). */
async function dMarkMyReports(c){
 var btns=document.querySelectorAll("[data-dom-report]");if(!btns.length)return;
 try{
  var snap=await App.db.collection(DOM_COLL).doc(c.id).collection("reports").where("playerId","==",App.me).get(),mine={};
  snap.docs.forEach(function(d){var r=d.data()||{};mine[r.battleId]=r});
  btns.forEach(function(b){var r=mine[b.getAttribute("data-dom-report")];if(!r)return;
   var note=document.createElement("p");note.className="dom-success";
   note.textContent=r.status==="rejected"?"Raportul tău a fost respins de Warmaster. Vorbește cu el pentru corectare.":"Raport trimis ("+r.score+" – "+r.opponentScore+") · așteaptă validarea Warmaster-ului.";
   b.replaceWith(note)});
 }catch(e){console.warn("Rapoartele mele:",e)}
}
function dShowReportForm(c,battleId){
 var b=(c.battles||[]).filter(function(x){return x.id===battleId})[0];if(!b)return;
 var own=App.me===b.a?"a":"b",opp=own==="a"?b.b:b.a;
 document.getElementById("domReportForm").innerHTML='<div class="dom-battle-form"><h4>Raport de luptă · '+dEsc(dn(b.a))+' vs '+dEsc(dn(b.b))+'</h4><div class="dom-form-grid"><label class="opt">Câștigător<select id="domReportWinner"><option value="'+dEsc(b.a)+'">'+dEsc(dn(b.a))+'</option><option value="'+dEsc(b.b)+'">'+dEsc(dn(b.b))+'</option><option value="draw">Egal</option></select></label><label class="opt">VP-urile tale<input id="domReportVP" type="number" min="0" max="100" value="0"></label><label class="opt">VP adversar<input id="domReportOppVP" type="number" min="0" max="100" value="0"></label></div><label class="dom-check"><input id="domReportAchieved" type="checkbox"> Am îndeplinit condiția Agenda Achieved pentru Agenda mea.</label><label class="opt">Note (opțional)<textarea id="domReportNotes" rows="2" maxlength="500"></textarea></label><button id="domSubmitReport" class="primary">Trimite raportul</button></div>';
 document.getElementById("domSubmitReport").onclick=async function(){
  var vp=Number(document.getElementById("domReportVP").value),ovp=Number(document.getElementById("domReportOppVP").value);
  if(vp<0||ovp<0||vp>100||ovp>100){alert("Scorul trebuie să fie între 0 și 100.");return}
  var ref=App.db.collection(DOM_COLL).doc(c.id).collection("reports").doc(battleId+"_"+App.me);
  try{await ref.set({battleId:battleId,playerId:App.me,playerA:b.a,playerB:b.b,opponent:opp,winner:document.getElementById("domReportWinner").value,score:vp,opponentScore:ovp,agendaAchieved:document.getElementById("domReportAchieved").checked,notes:document.getElementById("domReportNotes").value||"",status:"pending",submittedAt:firebase.firestore.FieldValue.serverTimestamp()});document.getElementById("domReportForm").innerHTML='<p class="dom-success">Raport trimis către Warmaster pentru validare.</p>';dMarkMyReports(c)}catch(e){fail(e)}
 };
}
async function dLoadReports(c){
 var el=document.getElementById("domReports");if(!el)return;
 try{
  var snap=await App.db.collection(DOM_COLL).doc(c.id).collection("reports").where("status","==","pending").get();
  DOM_REPORTS=snap.docs.map(function(d){return Object.assign({id:d.id},d.data())});
  var battleTab=document.querySelector('[data-dom-tab="battles"]');if(battleTab){var count=battleTab.querySelector('.dom-tab-count');if(DOM_REPORTS.length){if(!count){count=document.createElement('span');count.className='dom-tab-count';battleTab.appendChild(count)}count.textContent=DOM_REPORTS.length}else if(count)count.remove()}
  el.innerHTML=DOM_REPORTS.map(function(r){var battle=(c.battles||[]).filter(function(x){return x.id===r.battleId})[0]||{},ra=DOM_REPORTS.filter(function(x){return x.battleId===r.battleId&&x.playerId===battle.a})[0],rb=DOM_REPORTS.filter(function(x){return x.battleId===r.battleId&&x.playerId===battle.b})[0];return '<article class="dom-report-card"><b>'+dEsc(dn(r.playerId))+'</b> vs '+dEsc(dn(r.opponent))+'<p>'+dEsc(r.score)+' – '+dEsc(r.opponentScore)+' · Winner: '+dEsc(dn(r.winner))+'</p><p class="dom-muted">'+dEsc(r.notes||"")+'</p><div class="dom-report-achievements"><b>Warmaster validation · Agenda Achieved</b><label class="dom-check"><input type="checkbox" id="domAchievedA_'+dEsc(r.id)+'" '+(ra&&ra.agendaAchieved?'checked':'')+'> '+dEsc(battle.a?dn(battle.a):'Player A')+'</label><label class="dom-check"><input type="checkbox" id="domAchievedB_'+dEsc(r.id)+'" '+(rb&&rb.agendaAchieved?'checked':'')+'> '+dEsc(battle.b?dn(battle.b):'Player B')+'</label></div><button class="primary sm" data-dom-approve="'+dEsc(r.id)+'">Validează raportul și recompensele</button> <button class="ghost sm" data-dom-reject="'+dEsc(r.id)+'">Respinge</button></article>'}).join("")||'<p class="empty">Nu există rapoarte în așteptare.</p>';
  el.querySelectorAll("[data-dom-approve]").forEach(function(b){b.onclick=function(){dApproveReport(c,b.getAttribute("data-dom-approve"))}});
  el.querySelectorAll("[data-dom-reject]").forEach(function(b){b.onclick=function(){dRejectReport(c,b.getAttribute("data-dom-reject"))}});
 }catch(e){el.innerHTML='<p class="err">Nu pot încărca rapoartele: '+dEsc(e.message||e)+'</p>'}
}
async function dApproveReport(c,reportId){
 var r=DOM_REPORTS.filter(function(x){return x.id===reportId})[0];if(!r)return;
 var battles=(c.battles||[]).slice(),idx=battles.findIndex(function(b){return b.id===r.battleId});if(idx<0){alert("Meciul nu mai există.");return}
 var b=Object.assign({},battles[idx]),other=(r.playerId===b.a?b.b:b.a);
 if(b.status==="completed"){alert("Meciul a fost deja validat. Respinge raportul duplicat sau corectează rezultatul ca Warmaster.");return}
 if(!confirm("Validezi raportul "+dn(r.playerId)+" vs "+dn(r.opponent)+"?"))return;
 var achievedA=!!((document.getElementById("domAchievedA_"+reportId)||{}).checked),achievedB=!!((document.getElementById("domAchievedB_"+reportId)||{}).checked);
 if(!document.getElementById("domAchievedA_"+reportId)&&r.playerId===b.a)achievedA=!!r.agendaAchieved;
 if(!document.getElementById("domAchievedB_"+reportId)&&r.playerId===b.b)achievedB=!!r.agendaAchieved;
 b.status="completed";b.winner=r.winner;b.scoreA=r.playerId===b.a?r.score:r.opponentScore;b.scoreB=r.playerId===b.b?r.score:r.opponentScore;b.reports=DOM_REPORTS.filter(function(x){return x.battleId===r.battleId}).map(function(x){return x.playerId});b.completedAt=Date.now();b.agendaAchieved={};b.agendaAchieved[b.a]=achievedA;b.agendaAchieved[b.b]=achievedB;battles[idx]=b;
 var achievements=Object.assign({},c.agendaAchieved||{}),earned={};
 [[b.a,achievedA],[b.b,achievedB]].forEach(function(pair){var pid=pair[0],achieved=pair[1];if(achieved&&(achievements[pid]||0)<3){achievements[pid]=Math.min(3,(achievements[pid]||0)+1);earned[pid]=true;}});
 var updates={battles:battles,agendaAchieved:achievements};
 try{
  if(!b.matchId){try{var mref=App.db.collection("matches").doc(dCampaignMatchId(c,b)),msnap=await mref.get();if(msnap.exists)b.matchId=mref.id}catch(e){}}
  await dCreateBattleRewards(c,b,r,earned);
  await App.db.collection(DOM_COLL).doc(c.id).update(Object.assign(updates,{updatedAt:firebase.firestore.FieldValue.serverTimestamp()}));
  if(b.matchId){await App.db.collection("matches").doc(b.matchId).update({campaignWarmasterConfirmed:true});}
  var reportsToClose=DOM_REPORTS.filter(function(x){return x.battleId===r.battleId});
  await Promise.all(reportsToClose.map(function(x){return App.db.collection(DOM_COLL).doc(c.id).collection("reports").doc(x.id).update({status:x.id===reportId?"approved":"merged",approvedBy:App.me,approvedAt:firebase.firestore.FieldValue.serverTimestamp(),mergedInto:reportId})}));
  alert("Raport validat. Agendas Achieved au fost confirmate pentru ambii jucători, iar cărțile au fost trase automat conform regulilor Dominatus.");
 }catch(e){fail(e)}
}
async function dRejectReport(c,reportId){
 try{await App.db.collection(DOM_COLL).doc(c.id).collection("reports").doc(reportId).update({status:"rejected",reviewedBy:App.me,reviewedAt:firebase.firestore.FieldValue.serverTimestamp()});dLoadReports(c)}catch(e){fail(e)}
}
function dRefreshUpgradeCards(c){
 var type=document.getElementById("domUpgradeType").value,player=document.getElementById("domUpgradePlayer").value,p=dPlayer(c,player),cards=[];
 if(type==="Battle Honour")cards=(DOM_DATA.battleHonours||[]).filter(function(x){return Number(x.phase)===Number(c.phase)});
 else if(type==="Battle Skill")cards=DOM_DATA.battleSkills||[];
 else if(type==="Relic")cards=(DOM_DATA.relics||[]).filter(function(x){return !x.alliance||x.alliance===p.alliance});
 else cards=[{id:"path_to_conquest",name:"Path to Conquest",effect:"Recompensa finală pentru câștigătorul Phase 3."}];
 var sel=document.getElementById("domUpgradeCard");sel.innerHTML=cards.map(function(x){return '<option value="'+dEsc(x.id)+'">'+dEsc(x.name)+'</option>'}).join("");dRenderUpgradeConditions(c);
}
function dRenderUpgradeConditions(c){
 var type=document.getElementById("domUpgradeType").value,id=document.getElementById("domUpgradeCard").value,source=type==="Battle Honour"?DOM_DATA.battleHonours:type==="Battle Skill"?DOM_DATA.battleSkills:type==="Relic"?DOM_DATA.relics:[{id:"path_to_conquest",name:"Path to Conquest",who:"Campaign card",effectRo:"Recompensa finală pentru câștigătorul Phase 3."}],card=dById(source,id),el=document.getElementById("domUpgradeConditions");if(!el)return;
 var cond=dCardConditions(card||{});el.innerHTML='<b>Condiții de eligibilitate</b><p>'+dEsc(cond.join(" · ")||"Nu sunt documentate în baza de date pentru această carte.")+'</p>'+(card&&card.audit&&card.audit.status?'<small>Audit sursă: '+dEsc(card.audit.status)+'</small>':'');
}
async function dSaveUpgrade(c){
 var who=document.getElementById("domUpgradePlayer").value,type=document.getElementById("domUpgradeType").value,id=document.getElementById("domUpgradeCard").value,unit=document.getElementById("domUpgradeUnit").value||"";
 var source=type==="Battle Honour"?DOM_DATA.battleHonours:type==="Battle Skill"?DOM_DATA.battleSkills:type==="Relic"?DOM_DATA.relics:[{id:"path_to_conquest",name:"Path to Conquest",effect:"Recompensa finală."}],card=dById(source,id);if(!card)return;
 var ups=Object.assign({},c.upgrades||{}),arr=(ups[who]||[]).slice();
 if(arr.some(function(x){return x.id===id})||dSelectedRewardIds(who).indexOf(id)>=0){alert("Acest upgrade este deja înregistrat pentru jucător.");return}
 if(unit&&(dSelectedUnitUsed(c,who,unit,"")||arr.some(function(x){return String(x.unit||"").trim().toLowerCase()===unit.trim().toLowerCase()}))){alert("Această unitate are deja un Upgrade.");return}
 if(card.who&&card.who.indexOf("Campaign card")<0&&!unit){alert("Introdu unitatea/modelul care primește Upgrade-ul.");return}
 arr.push({id:id,name:card.name,type:type,effect:card.effectRo||card.effect||"",unit:unit,phase:Number(c.phase||1),grantedAt:Date.now(),grantedBy:App.me});ups[who]=arr;
 try{if(await dUpdateCampaign(c,{upgrades:ups})){document.getElementById("domUpgradeUnit").value="";if(App.saved)App.saved()}}catch(e){fail(e)}
}
function dBindReports(c){
 var q=App.db.collection(DOM_COLL).doc(c.id).collection("reports");
 q.where("playerId","==",App.me).onSnapshot(function(s){},function(){});
}
async function dSyncCampaignAccess(campaignId,data){
 if(!App.isAdmin)return;
 var players=data&&Array.isArray(data.players)?data.players:[];
 for(var i=0;i<players.length;i++){
  var playerId=players[i].id;if(!playerId)continue;
  var ref=App.db.collection("dominatusUsers").doc(playerId).collection("campaigns").doc(campaignId);
  try{var old=await ref.get();if(!old.exists)await ref.set({campaignId:campaignId,playerId:playerId,campaignName:data.name||"",createdAt:firebase.firestore.FieldValue.serverTimestamp()})}catch(e){console.warn("Dominatus access index:",e)}
 }
}
function dLoadCampaigns(){
 var id=new URLSearchParams(location.search).get("id");
 function render(campaigns){
  DOM_CAMPAIGNS=campaigns;DOM_LOADED=true;
  if(id){var c=DOM_CAMPAIGNS.filter(function(x){return x.id===id})[0];if(c&&DOM_CURRENT&&DOM_CURRENT.id===c.id&&document.querySelector("#domReportForm .dom-battle-form")){DOM_CURRENT=c;return}if(c){DOM_CURRENT=c;dRenderDetail(c)}else document.getElementById("domApp").innerHTML='<p class="empty">Campania nu a fost găsită sau nu ai acces. Dacă este o campanie veche, cere Warmaster-ului să deschidă o dată arhiva pentru sincronizarea accesului.</p>'}
  else dRenderHome();
 }
 if(App.isAdmin){
  App.db.collection(DOM_COLL).onSnapshot(function(s){
   var campaigns=s.docs.map(function(d){var data=Object.assign({id:d.id},d.data());dSyncCampaignAccess(d.id,data);return data});
   render(campaigns);
  },function(e){fail(e);document.getElementById("domApp").innerHTML='<p class="err">Nu pot citi campaniile: '+dEsc(e.code||e.message||e)+'</p>'});
  return;
 }
 /* jucătorii văd schimbările pe loc: fiecare campanie la care au acces e urmărită live */
 var subs={},data={},loaded={};
 function rerender(){if(Object.keys(subs).some(function(k){return !loaded[k]}))return;render(Object.keys(data).map(function(k){return data[k]}).filter(Boolean))}
 App.db.collection("dominatusUsers").doc(App.me).collection("campaigns").onSnapshot(function(accessSnap){
  var ids=accessSnap.docs.map(function(a){return a.id});
  Object.keys(subs).forEach(function(k){if(ids.indexOf(k)<0){subs[k]();delete subs[k];delete data[k];delete loaded[k]}});
  ids.forEach(function(cid){if(subs[cid])return;subs[cid]=App.db.collection(DOM_COLL).doc(cid).onSnapshot(function(d){data[cid]=d.exists?Object.assign({id:d.id},d.data()):null;loaded[cid]=true;rerender()},function(e){console.warn("Dominatus campaign read:",e);data[cid]=null;loaded[cid]=true;rerender()})});
  if(!ids.length)render([]);
 },function(e){fail(e);document.getElementById("domApp").innerHTML='<p class="err">Nu pot citi lista de campanii a contului: '+dEsc(e.code||e.message||e)+'</p>'});
}
/* numele afișate (dn) s-au schimbat: se redesenează pagina curentă; nimic înainte de prima încărcare a campaniilor,
   iar formularele deschise (raport, campanie nouă) nu se șterg sub mâna utilizatorului */
var DOM_LOADED=false;
function dOnNamesChanged(){
 if(!DOM_DATA||!DOM_LOADED)return;
 if(new URLSearchParams(location.search).get("id")){if(!DOM_CURRENT||document.querySelector("#domReportForm .dom-battle-form"))return;dRenderDetail(DOM_CURRENT)}
 else{var cp=document.getElementById("domCreatePanel");if(cp&&!cp.hidden)return;dRenderHome()}
}
document.addEventListener("jh-names",dOnNamesChanged);
App.start(function(){
 fetch("data/dominatus.json",{cache:"no-cache"}).then(function(r){if(!r.ok)throw new Error("data/dominatus.json: "+r.status);return r.json()}).then(function(d){DOM_DATA=d;dLoadCampaigns()}).catch(function(e){fail(e);document.getElementById("domApp").innerHTML='<p class="err">Biblioteca Dominatus nu s-a încărcat: '+dEsc(e.message)+'</p>'});
});

/* ===== Animații Dominatus (js/fx.js): teatrul de război nou și cărțile de recompensă trase.
   Ce a văzut deja jucătorul se ține pe telefon, ca animația să apară o singură dată. ===== */
function dLoreShort(loc){var s=String((loc&&(loc.loreTextRo||loc.lore))||"").replace(/\s+/g," ").trim();return s.length>170?s.slice(0,165).replace(/\s+\S*$/,"")+"…":s}
function dMarkLocSeen(cid,locId,phase){try{localStorage.setItem("jh-dloc-"+cid,String(locId)+":"+Number(phase||1))}catch(e){}}
function dDetailFx(c){
  if(!window.JHFX||!c)return;
  /* teatrul de război s-a schimbat de la ultima vizită */
  var loc=dLocation(c);
  if(loc){
    var key="jh-dloc-"+c.id,val=String(loc.id)+":"+Number(c.phase||1),old=null;try{old=localStorage.getItem(key)}catch(e){}
    if(old!==val){dMarkLocSeen(c.id,loc.id,c.phase);if(old!=null&&c.locationRoll)JHFX.locationRoll(c.locationRoll,loc.name,dLoreShort(loc))}
  }
  /* recompense noi trase pentru mine: cărțile se întorc una câte una */
  (DOM_REWARDS||[]).forEach(function(r){
    if(r.playerId!==App.me||r.status!=="pending"||!(r.candidates||[]).length)return;
    var k="jh-drw-"+c.id+"-"+r.id,seen=null;try{seen=localStorage.getItem(k)}catch(e){}
    if(seen)return;try{localStorage.setItem(k,"1")}catch(e){}
    JHFX.rewardCards(["Recompensă",r.category],r.candidates.map(function(x){return {type:r.category,name:x.name||x.id}}));
  });
}
var dRenderDetailBase=dRenderDetail;
dRenderDetail=function(c){dRenderDetailBase(c);try{dDetailFx(c)}catch(e){console.warn("Dominatus FX:",e)}};
