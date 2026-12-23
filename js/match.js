var mid=new URLSearchParams(location.search).get("id"),M=null,openS={},CPMATCH=null,cpModalTab="core",CM_REWARDS=[],CM_REWARD_READY=false,CM_REWARD_LOADING="",campaignOrdersEditorOpen=false;
var CP_ARM_DB=window.CP_ARMAMENTARIUM||null;
function cpArmRows(){return CPPatrols.rows()}
function cpArmSelection(r){return CPPatrols.selection(r)}
function cpPatrolList(ed){
 if(CP_ARM_DB&&(ed==="10"||ed==="11"))return CPPatrols.list(ed);
 if(!CPMATCH)return[];
 if(ed==="11")return (CPMATCH.factions||[]).filter(function(f){return !!f.url11}).map(function(f){return{id:f.id,name:f.patrol11Name,group:f.group,url:f.url11,sourceFaction:f.name}}).concat(CPMATCH.patrols11_extra||[]);
 return (CPMATCH.factions||[]).filter(function(f){return f.edition10Available!==false}).map(function(f){return{id:f.id,name:f.name,group:f.group,url:f.pdf10,sourceFaction:f.name}})
}
function cpEditionFor(s){var ps=PS(s);return ps.cpEdition||""}
function cpEditionsMatch(){return true}
function cpPatrolFor(s){var ps=PS(s),ed=cpEditionFor(s);if(!ed)return null;var arr=cpPatrolList(ed),found=arr.filter(function(x){return x.selectionId===ps.cpPatrolId||x.id===ps.cpPatrolId})[0];if(found)return found;/* Compatibility with matches saved before the Armamentarium IDs were added. */if(CPMATCH&&ps.cpPatrolId){var faction=(CPMATCH.factions||[]).filter(function(f){return f.id===ps.cpPatrolId})[0];if(faction&&CP_ARM_DB){var rows=cpArmRows().filter(function(r){return r.faction===faction.name&&(ed==='10'?r.category==='10-original':r.category==='11-current')});if(rows.length){var preferred=ed==='11'?(faction.patrol11Name||''):faction.name;var hit=rows.filter(function(r){return (r.displayName||r.name).toLowerCase().indexOf(preferred.toLowerCase())>=0})[0]||rows[0];return cpArmSelection(hit)}}}return null}
function cpOwnSide(){if(!M)return null;if(App.me===M.a)return"a";if(App.me===M.b)return"b";return null}
function cpSource(s){var p=cpPatrolFor(s);return p&&p.url?p.url:""}
function matchScore(ps){return isCPMatch(M)?cpVP(ps):totalPS(ps)}
function cpModalOpen(id){var x=$(id);if(x){x.hidden=false;document.body.classList.add("modal-open")}}
function cpModalClose(id){var x=$(id);if(x)x.hidden=true;document.body.classList.remove("modal-open")}
function cpSetTab(tab){cpModalTab=tab;var core=$("cpCoreStratPanel"),patrol=$("cpPatrolStratPanel");if(core)core.hidden=tab!=="core";if(patrol)patrol.hidden=tab!=="patrol";document.querySelectorAll("[data-cp-tab]").forEach(function(b){b.classList.toggle("on",b.getAttribute("data-cp-tab")===tab)})}
function cpRecordFor(side){
 if(!M)return null;
 var patrol=cpPatrolFor(side),ps=PS(side),rec=null;
 if(patrol&&patrol.record)rec=Object.assign({},patrol.record);
 if(!rec&&window.CP_CONTENT&&CP_CONTENT.patrols){
  rec=CP_CONTENT.patrols[(ps.cpEdition||'')+":"+ps.cpPatrolId]||null;
 }
 if(!rec&&patrol)rec={edition:patrol.sourceEdition||Number(ps.cpEdition),id:patrol.id,name:patrol.name,sourceFaction:patrol.sourceFaction||patrol.group,rules:patrol.record&&patrol.record.rules||[],units:patrol.record&&patrol.record.units||[]};
 if(!rec)return null;
 /* Merge the legacy verified Combat Patrol content with Armamentarium records.
    Armamentarium may contain unit datasheets but omit Army Rule / enhancements. */
 /* fișele noi (js/cp-sheets.js) fac îmbinarea corect, pe patrulă — nu pe facțiune (evită ca patrulele aceleiași facțiuni să-și ia regulile una alteia) */
 var viaJH=!!(window.JHCP&&rec.category&&rec.id&&window.CP_ARMAMENTARIUM&&CP_ARMAMENTARIUM.patrols&&CP_ARMAMENTARIUM.patrols[rec.category+":"+rec.id]);
 if(viaJH)rec=JHCP.record(rec.category+":"+rec.id);
 if(!viaJH&&patrol&&rec.category&&window.CP_CONTENT&&CP_CONTENT.patrols){
  var legacyList=Object.keys(CP_CONTENT.patrols).map(function(k){return CP_CONTENT.patrols[k]});
  var legacy=legacyList.filter(function(x){
   return Number(x.edition)===Number(ps.cpEdition)&&
    ((x.sourceFaction&&x.sourceFaction===(patrol.sourceFaction||patrol.group))||
     (x.id&&x.id===patrol.id));
  })[0];
  if(legacy){
   rec.rules=rec.rules||[];
   function hasRule(type,name){return rec.rules.some(function(x){return x.type===type&&x.name===name})}
   (legacy.armyRules||[]).forEach(function(x){
    if(!hasRule("Army Rule",x.name))rec.rules.push({type:"Army Rule",name:x.name,characteristics:{Description:x.text||x.description||""}});
   });
   (legacy.detachmentRules||[]).forEach(function(x){
    if(!hasRule("Detachment",x.name))rec.rules.push({type:"Detachment",name:x.name,characteristics:{Description:x.text||x.description||""}});
   });
   (legacy.enhancements||[]).forEach(function(x){
    if(!hasRule("Enhancement",x.name))rec.rules.push({type:"Enhancement",name:x.name,characteristics:{Restriction:x.unit||"",Effect:x.text||x.description||""}});
   });
   if(!rec.mission&&legacy.mission)rec.mission=legacy.mission;
  }
 }
 if(!viaJH&&!rec.mission&&window.CP_CONTENT&&CP_CONTENT.patrols){
  var candidates=Object.keys(CP_CONTENT.patrols).map(function(k){return CP_CONTENT.patrols[k]});
  var mr=candidates.filter(function(x){return x.sourceFaction=== (patrol&&patrol.sourceFaction) && x.mission && x.edition===Number(ps.cpEdition)})[0];
  if(mr)rec.mission=mr.mission;
 }
 if(!rec.mission){
  rec.mission={name:"Contested Ground — misiune comunitară",summary:"Misiune fan-made de rezervă pentru patrulele fără misiune documentată. Nu este o misiune oficială Games Workshop.",scoring:[
   "La sfârșitul fiecărei Command phase, din Battle Round 2: primești 5 VP dacă controlezi cel puțin un obiectiv.",
   "La sfârșitul fiecărei Command phase, din Battle Round 2: primești încă 5 VP dacă controlezi mai multe obiective decât adversarul."
  ],fanMade:true};
 }
 var secondaries=(rec.rules||[]).filter(function(x){return x.type==="Secondary Objective"});
 if(!secondaries.length){
  rec.rules=(rec.rules||[]).concat([
   {name:"Secure the Field",type:"Secondary Objective",characteristics:{Description:"Fan-made: la sfârșitul turei tale, primești 2 VP dacă controlezi un obiectiv din zona neutră. Maximum 10 VP pe bătălie."}},
   {name:"Break Their Lines",type:"Secondary Objective",characteristics:{Description:"Fan-made: la sfârșitul turei tale, primești 2 VP dacă o unitate a armatei tale se află în zona de desfășurare adversă. Maximum 10 VP pe bătălie."}}
  ]);
 }
 return rec;
}
function cpArmProfiles(rec,type){return (rec&&rec.rules||[]).filter(function(x){return x.type===type})}
function cpSelectedEnhancement(side,rec){var ps=PS(side),items=cpArmProfiles(rec,"Enhancement");return items.filter(function(x){return x.name===ps.cpEnhancementId})[0]||null}
function cpEnhancementOptions(rec){
 var direct=cpArmProfiles(rec,"Enhancement");if(direct.length)return direct.map(function(x){var c=x.characteristics||{};return{name:x.name,characteristics:{Restriction:c.Restriction||"",Effect:c.Effect||""}}});
 var out=[];(rec&&rec.units||[]).forEach(function(u){(u.profiles||[]).forEach(function(p){if(p.type!=="Abilities"||p.name.indexOf("Enhancement:")!==0)return;var raw=String((p.characteristics||{}).Description||""),base=raw,marker="(Default enhancement; may be replaced with ",at=raw.indexOf(marker),defaultName=p.name.replace(/^Enhancement:\s*/,"").replace(/\s*\(Warlord\)\s*$/,"");if(at>=0)base=raw.slice(0,at).trim();var restriction=u.name+" (Warlord)";out.push({name:defaultName,characteristics:{Restriction:restriction,Effect:base}});if(at>=0){var tail=raw.slice(at+marker.length).replace(/\)\s*$/,"").trim(),colon=tail.indexOf(":");if(colon>0){out.push({name:tail.slice(0,colon).trim(),characteristics:{Restriction:restriction,Effect:tail.slice(colon+1).trim()}})}}})});return out;
}
function cpNativeStratHtml(items){return (items||[]).map(function(x){return '<details class="core-strat-card"><summary><span class="core-strat-summary-main"><strong>'+esc(x.name)+'</strong><small>'+esc(x.phase||'Combat Patrol')+'</small></span><span class="core-strat-cp">'+x.cp+' CP</span><span class="core-strat-chevron">＋</span></summary><div class="core-strat-details"><div class="core-strat-field"><b>WHEN</b><p>'+esc(x.when)+'</p></div><div class="core-strat-field"><b>TARGET</b><p>'+esc(x.target)+'</p></div><div class="core-strat-field"><b>EFFECT</b><p>'+esc(x.effect)+'</p></div></div></details>'}).join('')||'<p class="empty">Nu există stratageme locale verificate pentru această patrulă.</p>'}
function cpOpenPatrolModal(kind){var side=cpOwnSide();if(!side){alert("Doar participanții la meci pot vedea regulile propriei patrule.");return}var patrol=cpPatrolFor(side),rec=cpRecordFor(side);if(!patrol){alert("Alege mai întâi Combat Patrol-ul tău.");return}var edition=cpEditionFor(side)||"11",label=patrol.name+" · "+edition+"th Edition"+(patrol.fallback?" (fallback din 10th)":"");if(kind==="strat"){$("stratModalTitle").textContent="Stratagems · "+label;$ ("stratModalDesc").textContent="Core Stratagems eligibile + stratagemele exclusiv ale patrulei tale.";$ ("cpPatrolStratLabel").textContent="Combat Patrol propriu: "+label;var coreSource=typeof CORE_STRATAGEMS!=="undefined"?CORE_STRATAGEMS:[];var coreCount=renderCoreStratagems($("matchCoreStratagemList"),$("matchStratQ").value,coreSource);if(!coreCount&&coreSource.length===0)$("matchCoreStratagemList").innerHTML='<p class="cp-status">Biblioteca Core Stratagems nu s-a încărcat. Reîncarcă pagina și încearcă din nou.</p>';$ ("cpPatrolStratPanel").innerHTML='<div id="cpPatrolNativeStrats" class="match-strat-list">'+(rec&&rec.category?cpArmProfiles(rec,'Stratagem').map(function(x){var c=x.characteristics||{};return '<details class="core-strat-card"><summary><span class="core-strat-summary-main"><strong>'+esc(x.name)+'</strong><small>Combat Patrol</small></span><span class="core-strat-cp">'+esc(c.CP||'')+'</span></summary><div class="core-strat-details"><div class="core-strat-field"><b>WHEN</b><p>'+esc(c.When||'')+'</p></div><div class="core-strat-field"><b>TARGET</b><p>'+esc(c.Target||'')+'</p></div><div class="core-strat-field"><b>EFFECT</b><p>'+esc(c.Effect||'')+'</p></div></div></details>'}).join(''):cpNativeStratHtml(rec&&rec.stratagems))+'</div>'; $("cpCoreRulesFrame")&&($("cpCoreRulesFrame").hidden=true);$("cpStratTabs").hidden=false;$("cpCoreStratPanel").hidden=false;cpSetTab("core");cpModalOpen("coreStratagemModal");return}
 var modal=kind==="data"?"patrolDatasheetModal":"patrolMissionModal",title=kind==="data"?"patrolDatasheetTitle":"patrolMissionTitle",desc=kind==="data"?"patrolDatasheetDesc":"patrolMissionDesc",body=kind==="data"?"patrolDatasheetBody":"patrolMissionBody";$(title).textContent=(kind==="data"?"Datasheets & Army Rules · ":"Mission · ")+label;$(desc).textContent=kind==="data"?"Conținutul local al patrulei tale.":"Misiunea și scoring-ul propriu patrulei tale.";$(body).innerHTML=kind==="data"?cpNativeRecordHtml(rec):cpNativeMissionHtml(rec);cpModalOpen(modal)}
function cpProfileTable(profile){
 var labels={M:"Mișcare",T:"Rezistență",Sv:"Salvare",W:"Răni",Ld:"Leadership",OC:"Control obiective",Inv:"Salvare invulnerabilă"};
 var vals={};String(profile||"").split(/[·|,;]/).forEach(function(part){var m=part.trim().match(/^(M|T|Sv|W|Ld|OC|Inv|InSv)\s*[: ]\s*(.+)$/i);if(m){var k=m[1].toLowerCase();vals[k]=m[2].trim()}});
 var order=["M","T","Sv","W","Ld","OC","Inv"],cells=order.filter(function(k){return vals[k.toLowerCase()]||vals[k.toLowerCase()==="inv"?"insv":k.toLowerCase()]});
 if(!cells.length)return '<p class="cp-profile-fallback"><b>Profil:</b> '+esc(profile||"Date de profil indisponibile")+'</p>';
 return '<div class="cp-table-wrap"><table class="cp-data-table cp-profile-table"><thead><tr>'+cells.map(function(k){return'<th>'+k+'</th>'}).join('')+'</tr></thead><tbody><tr>'+cells.map(function(k){return'<td>'+esc(vals[k.toLowerCase()]||vals[k.toLowerCase()==="inv"?"insv":k.toLowerCase()])+'</td>'}).join('')+'</tr></tbody></table><div class="cp-profile-key">'+cells.map(function(k){return'<span><b>'+k+'</b> '+labels[k]+'</span>'}).join('')+'</div></div>';
}
function cpWeaponTable(weapons){
 if(!weapons||!weapons.length)return '<p class="cp-muted">Nu sunt listate arme pentru această unitate.</p>';
 var rows=weapons.map(function(raw){
  var txt=String(raw||"").trim(),parts=txt.split(/[—–:]/),name=parts.shift().trim(),stats=parts.join(" ").trim();
  var kw="";if(stats.indexOf(";")>=0){var z=stats.split(";");stats=z.shift().trim();kw=z.join(";").trim()}
  var vals={range:"—",a:"—",skill:"—",s:"—",ap:"—",d:"—"};
  var m=stats.match(/^(Melee|[\d.]+\s*["”]?)\s*,?\s*(.*)$/i);if(m){vals.range=m[1];stats=m[2]}
  var patterns=[["a",/(?:^|,\s*)(?:A|AD)\s*([0-9dD+]+(?:\s*[-+]\s*[0-9dD]+)?)/i],["skill",/(?:^|,\s*)(BS|WS)\s*([0-9+]+|—)/i],["s",/(?:^|,\s*)S\s*([0-9+]+)/i],["ap",/(?:^|,\s*)AP\s*([0-9+-]+)/i],["d",/(?:^|,\s*)D(?:D)?\s*([0-9dD+]+)/i]];
  patterns.forEach(function(pair){var x=stats.match(pair[1]);if(x)vals[pair[0]]=pair[0]==="skill"?x[1]+" "+x[2]:x[1]});
  var known=stats.match(/\b(Torrent|Rapid Fire\s*\d*|Assault|Heavy|Pistol|Blast|Lethal Hits|Sustained Hits\s*\d*|Anti-[^,;]+)/gi);if(known)kw=[kw].concat(known).filter(Boolean).join(", ");
  return '<tr><th scope="row">'+esc(name)+'</th><td>'+esc(vals.range)+'</td><td>'+esc(vals.a)+'</td><td>'+esc(vals.skill)+'</td><td>'+esc(vals.s)+'</td><td>'+esc(vals.ap)+'</td><td>'+esc(vals.d)+'</td></tr>'+(kw?'<tr class="cp-weapon-keywords"><td colspan="7"><b>Reguli armă:</b> '+esc(kw)+'</td></tr>':'');
 }).join('');
 return '<div class="cp-table-wrap"><table class="cp-data-table cp-weapon-table"><thead><tr><th>Armă</th><th>Rază</th><th>A</th><th>BS/WS</th><th>S</th><th>AP</th><th>D</th></tr></thead><tbody>'+rows+'</tbody></table></div>';
}
function cpAbilityHtml(abilities){
 if(!abilities||!abilities.length)return '<p class="cp-muted">Nu sunt listate abilități suplimentare.</p>';
 return '<div class="cp-abilities">'+abilities.map(function(a){var t=String(a||""),i=t.indexOf(":");return'<div class="cp-ability"><b>'+esc(i>0?t.slice(0,i).trim():"Abilitate")+'</b><p>'+esc(i>0?t.slice(i+1).trim():t)+'</p></div>'}).join('')+'</div>';
}

function cpRuleDescriptionHtml(value){
 var raw=String(value==null?'':value).replace(/\s+/g,' ').trim();
 if(!raw)return '';
 /* Split long official descriptions into readable sentence-sized paragraphs. */
 var parts=raw.match(/[^.!?]+(?:[.!?]+(?=\s|$)|$)/g)||[raw];
 var terms=['ASTRA MILITARUM','OFFICER','COMMAND phase','BATTLE-SHOCKED','TRANSPORT','Battle-shocked','Battle Round','Move characteristic','Weapon Skill characteristic','Ballistic Skill characteristic','Attacks characteristic','Rapid Fire','within 6"'];
 function emphasize(text){
  var out=esc(text);
  terms.forEach(function(term){
   var safe=term.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
   out=out.replace(new RegExp('('+safe+')','gi'),'<strong>$1</strong>');
  });
  return out;
 }
 return '<div class="cp-rule-description">'+parts.map(function(part){
  var sentence=part.trim();
  return sentence?'<p>'+emphasize(sentence)+'</p>':'';
 }).join('')+'</div>';
}

function cpArmamentariumRecordHtml(r){
 if(!r)return '<p class="cp-status">Datele acestei patrule nu sunt disponibile local.</p>';
 var h='',rules=r.rules||[];
 /* Army Rules and detachment rules are grouped and displayed as readable cards.
    Stratagems live in the Stratagems tab; secondary objectives live in mission scoring. */
 function normType(x){return String(x&&x.type||'').toLowerCase().replace(/[_-]+/g,' ').trim()}
 var army=rules.filter(function(x){var t=normType(x);return t==='army rule'||t==='army rules'});
 var detach=rules.filter(function(x){var t=normType(x);return t==='detachment'||t==='detachment rule'||t==='detachment rules'});
 var enhancements=rules.filter(function(x){var t=normType(x);return t==='enhancement'||t==='enhancements'});
 function ruleSection(title,items,kind){
  if(!items.length)return;
  h+='<section class="cp-rule-section '+kind+'"><h3 class="cp-rule-section-title">'+title+'</h3>';
  items.forEach(function(x){
   var c=x.characteristics||{};
   if(!Object.keys(c).length&&(x.text||x.description))c={Description:x.text||x.description};
   h+='<article class="cp-content-card cp-rule-card"><h4>'+esc(x.name)+'</h4>';
   Object.keys(c).forEach(function(k){
    var value=c[k];
    if(value===null||value===undefined||String(value).trim()==='')return;
    h+='<div class="cp-rule-field"><b>'+esc(k)+'</b>'+(String(k).toLowerCase()==='description'?cpRuleDescriptionHtml(value):'<p>'+esc(value)+'</p>')+'</div>';
   });
   h+='</article>';
  });
  h+='</section>';
 }
 ruleSection('REGULA ARMATEI',army,'cp-army-rule-group');
 ruleSection('REGULILE DETACHMENT-ULUI',detach,'cp-detachment-rule-group');
 ruleSection('ENHANCEMENTS',enhancements,'cp-enhancement-rule-group');
 (r.units||[]).forEach(function(u){
  h+='<article class="cp-content-card cp-unit-card"><h3>'+esc(u.name)+' <span>'+esc(u.models==null?'':u.models)+' modele</span></h3>';
  var unit=(u.profiles||[]).filter(function(p){return p.type==='Unit'}),weapons=(u.profiles||[]).filter(function(p){return p.type==='Ranged Weapons'||p.type==='Melee Weapons'}),abilities=(u.profiles||[]).filter(function(p){return p.type==='Abilities'&&p.name.indexOf('Enhancement:')!==0});
  unit.forEach(function(p){var c=p.characteristics||{},keys=['M','T','SV','W','LD','OC'];h+='<p class="cp-note"><b>'+esc(p.name)+'</b></p><div class="cp-table-wrap"><table class="cp-data-table cp-profile-table"><thead><tr>'+keys.map(function(k){return'<th>'+k+'</th>'}).join('')+'</tr></thead><tbody><tr>'+keys.map(function(k){return'<td>'+esc(c[k]||'—')+'</td>'}).join('')+'</tr></tbody></table><div class="cp-profile-key"><span><b>M</b> Mișcare</span><span><b>T</b> Toughness / Rezistență</span><span><b>SV</b> Salvare</span><span><b>W</b> Răni</span><span><b>LD</b> Leadership</span><span><b>OC</b> Control obiective</span></div></div>'});
  if(weapons.length){h+='<h4>Arme</h4><div class="cp-table-wrap"><table class="cp-data-table cp-weapon-table"><thead><tr><th>Armă</th><th>Rază</th><th>A</th><th>BS/WS</th><th>S</th><th>AP</th><th>D</th><th>Reguli</th></tr></thead><tbody>'+weapons.map(function(p){var c=p.characteristics||{};return'<tr><th>'+esc(p.name)+'</th><td>'+esc(c.Range||'—')+'</td><td>'+esc(c.A||'—')+'</td><td>'+esc(c.BS||c.WS||'—')+'</td><td>'+esc(c.S||'—')+'</td><td>'+esc(c.AP||'—')+'</td><td>'+esc(c.D||'—')+'</td><td>'+esc(c.Keywords||'—')+'</td></tr>'}).join('')+'</tbody></table></div>'}
  if(abilities.length){h+='<h4>Abilități</h4>'+abilities.map(function(p){var c=p.characteristics||{};return'<div class="cp-ability"><b>'+esc(p.name)+'</b><p>'+esc(c.Description||'')+'</p></div>'}).join('')}
  if(u.keywords&&u.keywords.length)h+='<p class="cp-keywords"><b>Keywords:</b> '+esc(u.keywords.join(', '))+'</p>';
  if(u.wargear&&u.wargear.length)h+='<details><summary>Echipament fix</summary>'+u.wargear.map(function(w){return'<p>'+esc(w.name)+'</p>'}).join('')+'</details>';
  h+='</article>';
 });
 return h||'<p class="empty">Nu există reguli de armată sau datasheets în înregistrarea locală.</p>';
}
function cpNativeRecordHtml(r){if(r&&r.units&&r.category&&window.JHCP)return '<div class="cps-wrap">'+JHCP.rulesHtml(r)+'<h3 class="cps-h">Unități</h3>'+JHCP.unitsHtml(r)+'</div>';if(r&&r.units&&r.category)return cpArmamentariumRecordHtml(r);
 if(!r)return '<p class="cp-status">Nu avem încă date locale verificate pentru patrula selectată. Nu afișăm linkuri externe și nu inventăm conținut.</p>';
 var h='';
 (r.armyRules||[]).forEach(function(x){h+='<article class="cp-content-card"><h3>Regula armatei · '+esc(x.name)+'</h3><p>'+esc(x.text)+'</p></article>'});
 (r.detachmentRules||[]).forEach(function(x){h+='<article class="cp-content-card"><h3>Regula patrulei · '+esc(x.name)+'</h3><p>'+esc(x.text)+'</p></article>'});
 (r.enhancements||[]).forEach(function(x){h+='<article class="cp-content-card"><h3>Îmbunătățire · '+esc(x.name)+'</h3><small>Unitate: '+esc(x.unit)+'</small><p>'+esc(x.text)+'</p></article>'});
 if(r.roster&&r.roster.length){h+='<article class="cp-content-card"><h3>Componența patrulei</h3><ul class="cp-roster">'+r.roster.map(function(x){return'<li><span>'+esc(x[0])+'</span><b>'+esc(x[1])+' modele</b></li>'}).join('')+'</ul></article>'}
 if(r.status&&r.status.indexOf('datasheets-incomplete')>=0)h+='<p class="cp-status">Fișe de unitate în curs de completare: profilurile și armele nu sunt încă verificate integral pentru această patrulă.</p>';
 (r.units||[]).forEach(function(x){h+='<article class="cp-content-card cp-unit-card"><h3>'+esc(x.name)+' <span>'+esc(x.models)+' modele</span></h3><h4>Profilul unității</h4>'+cpProfileTable(x.profile)+'<h4>Arme</h4>'+cpWeaponTable(x.weapons)+'<h4>Abilități</h4>'+cpAbilityHtml(x.abilities)+(x.keywords&&x.keywords.length?'<p class="cp-keywords"><b>Etichete:</b> '+esc(x.keywords.join(", "))+'</p>':'')+(x.factionKeywords&&x.factionKeywords.length?'<p class="cp-keywords"><b>Etichete de facțiune:</b> '+esc(x.factionKeywords.join(", "))+'</p>':'')+'</article>'});
 return h||'<p class="empty">Nu există fișe locale pentru această patrulă.</p>';
}
function cpNativeMissionHtml(r){
 if(!r||!r.mission)return '<p class="cp-status">Misiunea acestei patrule nu este încă disponibilă în biblioteca locală.</p>';
 var m=r.mission,h='<article class="cp-content-card cp-mission-card"><h3>'+esc(m.name)+'</h3><p>'+esc(m.summary||"Descrierea misiunii nu este disponibilă.")+'</p>';
 if(m.scoring&&m.scoring.length){h+='<h4>Condiții de punctare</h4><ol class="cp-mission-scoring">'+m.scoring.map(function(x){return'<li>'+esc(x)+'</li>'}).join('')+'</ol>'}else h+='<p class="cp-status">Condițiile de punctare nu sunt încă verificate.</p>';
 if(m.actions&&m.actions.length){h+='<h4>Acțiuni</h4>'+m.actions.map(function(x){return'<section class="cp-mission-action"><h4>'+esc(x.name)+'</h4><dl><dt>Momentul începerii</dt><dd>'+esc(x.starts||"Nespecificat")+'</dd><dt>Unitate eligibilă</dt><dd>'+esc(x.unit||"Nespecificată")+'</dd><dt>Limită</dt><dd>'+esc(x.limit||"Nespecificată")+'</dd><dt>Momentul finalizării</dt><dd>'+esc(x.completes||"Nespecificat")+'</dd><dt>Efect</dt><dd>'+esc(x.effect||"Nespecificat")+'</dd></dl></section>'}).join('')}
 h+='</article>';return h;
}
function cpSideSetupHtml(s){var ps=PS(s),mine=own(s),live=M.status==="active",ed=cpEditionFor(s),arr=ed?cpPatrolList(ed):[],selected=cpPatrolFor(s),other=PS(s==="a"?"b":"a"),h='<section class="side setup"><h2>'+esc(dn(P(s).name))+(App.me===M[s]?' <small>(tu)</small>':'')+(ps.ready?' <small class="ok">✓ confirmat</small>':'')+'</h2><div class="info">Combat Patrol · '+(ed?ed+'th Edition':'ediție nealeasă')+'</div>';
 if(mine&&live&&!ps.ready){if(M.cpLocked){h+='<div class="banner cpx-locked">Patrula ta de turneu: <b>'+esc(selected?selected.name:'—')+'</b><div class="legend">Aleasă la înscrierea în turneu și folosită în toate meciurile. Poți alege doar Enhancement-ul.</div></div>'}else{h+='<label class="opt">'+cpStep(1)+'Ediția<select data-act="cpEdition" data-s="'+s+'"><option value="">Selectează ediția…</option><option value="11"'+(ed==="11"?' selected':'')+'>11th Edition</option><option value="10"'+(ed==="10"?' selected':'')+'>10th Edition</option></select></label>';if(ed){var originals=arr.filter(function(p){return p.category==='10-original'}),newer=arr.filter(function(p){return p.category==='10-new'}),current=arr.filter(function(p){return p.category==='11-current'}),opts='';function option(p){return'<option value="'+esc(p.selectionId||p.id)+'"'+((p.selectionId===ps.cpPatrolId||p.id===ps.cpPatrolId)?' selected':'')+'>'+esc(p.name)+' · '+esc(p.sourceFaction||p.group)+(p.fallback?' · fallback 10th':'')+'</option>'}if(ed==='10'){opts+='<optgroup label="10TH EDITION — COMBAT PATROL-URI ORIGINALE">'+originals.map(option).join('')+'</optgroup><optgroup label="10TH EDITION — COMBAT PATROL-URI NOI (LANSĂRI ULTERIOARE)">'+newer.map(option).join('')+'</optgroup>'}else{opts+='<optgroup label="11TH EDITION — COMBAT PATROL-URI ACTUALE">'+current.map(option).join('')+'</optgroup><optgroup label="ALTERNATIVE DIN 10TH EDITION (FALLBACK)">'+arr.filter(function(p){return p.fallback}).map(option).join('')+'</optgroup>'}var guide="<div class=\"cp-patrol-section-guide\">";if(ed==="10"){guide+="<div class=\"cp-patrol-section cp-original\"><b>10TH EDITION</b><span>Combat Patrol-uri originale</span><em>"+originals.length+" patrule</em></div><div class=\"cp-patrol-section cp-new\"><b>10TH EDITION</b><span>Combat Patrol-uri lansate ulterior</span><em>"+newer.length+" patrule</em></div>"}else{guide+="<div class=\"cp-patrol-section cp-current\"><b>11TH EDITION</b><span>Combat Patrol-uri actuale</span><em>"+current.length+" patrule</em></div><div class=\"cp-patrol-section cp-fallback\"><b>ALTERNATIVE</b><span>Patrule din 10th Edition (fallback)</span><em>"+arr.filter(function(p){return p.fallback}).length+" patrule</em></div>"}guide+="</div>";var selectedLabel=selected?(selected.name+' · '+(selected.sourceFaction||selected.group)):'Selectează Combat Patrol-ul…';function patrolChoices(list,cls,title){if(!list.length)return'';return'<div class="cp-patrol-choice-group '+cls+'"><div class="cp-patrol-choice-heading">'+title+'</div>'+list.map(function(p){var val=p.selectionId||p.id,checked=(val===ps.cpPatrolId)?' checked':'';return'<label class="cp-patrol-choice"><input type="radio" name="cpPatrolChoice'+s+'" data-act="cpPatrol" data-s="'+s+'" value="'+esc(val)+'"'+checked+'><span>'+esc(p.name)+' <small>· '+esc(p.sourceFaction||p.group)+'</small></span></label>'}).join('')+'</div>'}var choiceGroups=ed==='10'?patrolChoices(originals,'cp-original','10TH EDITION · ORIGINALE')+patrolChoices(newer,'cp-new','10TH EDITION · LANSATE ULTERIOR'):patrolChoices(current,'cp-current','11TH EDITION · CURENTE')+patrolChoices(arr.filter(function(p){return p.fallback}),'cp-fallback','ALTERNATIVE · 10TH EDITION');h+='<div class="opt cp-patrol-picker"><span class="cp-patrol-label">'+cpStep(2)+'Combat Patrol-ul</span><details class="cp-patrol-dropdown"><summary>'+esc(selectedLabel)+'</summary><div class="cp-patrol-options"><input type="search" class="cp-patrol-q" placeholder="Caută patrula sau facțiunea…" autocomplete="off">'+choiceGroups+'</div></details></div>'}}
 if(selected){h+='<div class="cp-mission-summary"><b>'+esc(selected.name)+'</b><p class="legend">'+esc(selected.sourceFaction||selected.group)+' · '+esc(selected.category==='11-current'?'Datasheets native 11th Edition':selected.category==='10-new'?'Fallback: Combat Patrol nou din 10th Edition':selected.category==='10-original'?'Combat Patrol original din 10th Edition':'')+'</p>'+(window.JHCP&&selected.selectionId?'<button type="button" class="sm ghost" data-cp-preview="'+esc(selected.selectionId)+'">📄 Vezi fișa</button>':'')+'</div>';var selectedRec=cpRecordFor(s),enh=cpEnhancementOptions(selectedRec);if(enh.length){h+='<label class="opt">'+cpStep(3)+'Enhancement (maximum unul)<select data-act="cpEnhancement" data-s="'+s+'"><option value="">Fără Enhancement</option>'+enh.map(function(x){return'<option value="'+esc(x.name)+'"'+(ps.cpEnhancementId===x.name?' selected':'')+'>'+esc(x.name)+' · '+esc((x.characteristics||{}).Restriction||'Fără restricție listată')+'</option>'}).join('')+'</select></label>';var chosen=cpSelectedEnhancement(s,selectedRec);if(chosen)h+='<p class="legend"><b>'+esc(chosen.name)+':</b> '+esc((chosen.characteristics||{}).Effect||'')+'</p>'}h+=cpSecPickHtml(s,selectedRec)}
 h+='<div class="vpb">'+B("ready",s,M.cpLocked?"Sunt gata":"Confirmă Combat Patrol-ul",'',!selected||cpSecMissing(s))+'</div>'+(selected&&cpSecMissing(s)?'<div class="legend">Alege misiunea secundară ca să poți confirma.</div>':'')+(M.cpLocked?'':'<div class="legend">Fiecare jucător își alege independent ediția și patrula. Pot fi folosite ediții diferite (10th vs 11th).</div>');
 }else{h+='<div class="info">Combat Patrol ales: <b>'+esc(selected?selected.name:"Încă nu a ales")+'</b></div>';if(selected&&mine&&live)h+='<div class="vpb">'+B("unready",s,M.cpLocked?"Schimbă Enhancement-ul":"Schimbă Combat Patrol-ul",'',false,"ghost")+'</div>'}
 return h+'</section>'}


function rd(){return M.turn>=10?5:Math.floor(M.turn/2)+1}
function actS(){if(M.first==null||M.turn>=10)return null;return M.turn%2===0?M.first:(M.first==="a"?"b":"a")}
function own(s){return App.isAdmin||App.me===M[s]}
function P(s){return M[s==="a"?"pa":"pb"]}
function PS(s){return M[s==="a"?"sa":"sb"]}
function upd(o){SYNC.pending++;SYNC.err=null;syncPaint();return App.db.collection("matches").doc(mid).update(o).then(function(){SYNC.pending=Math.max(0,SYNC.pending-1);syncPaint()},function(e){SYNC.pending=Math.max(0,SYNC.pending-1);SYNC.err=String(e&&(e.message||e.code)||e);syncPaint();fail(e)})}
/* indicator de sincronizare: verde = salvat, galben = se salvează, roșu = offline / eroare */
var SYNC={pending:0,err:null,open:0};
function syncState(){var on=navigator.onLine!==false;if(SYNC.err)return {k:"err",t:"Eroare la salvare",d:SYNC.err};if(!on)return {k:"off",t:"Offline"+(SYNC.pending?" · "+SYNC.pending+" în așteptare":""),d:"Modificările se trimit automat când revine internetul."};if(SYNC.pending)return {k:"sv",t:"Se salvează…",d:""};return {k:"ok",t:"Salvat",d:""}}
function syncPaint(){var el=$("jhSync");if(!el)return;var st=syncState(),txt=window.JH_t?JH_t(st.t):st.t;el.className="jh-sync is-"+st.k+(SYNC.open>Date.now()||st.k!=="ok"?" is-open":"");el.title=txt+(st.d?" — "+st.d:"");var lb=el.querySelector("span");if(lb&&lb.textContent!==txt)lb.textContent=txt}
window.addEventListener("online",syncPaint);window.addEventListener("offline",syncPaint);
document.addEventListener("click",function(e){var el=e.target.closest&&e.target.closest("#jhSync");if(!el)return;var st=syncState();if(st.k==="err"){alert(st.t+": "+st.d);SYNC.err=null}SYNC.open=Date.now()+3000;syncPaint();setTimeout(syncPaint,3100)});
function cpBalance(ps,s,events){var base=(ps.log||[]).reduce(function(a,e){return a+(e.k==="cp"?e.v:0)},0);return base+(events||M.cpAuto||[]).reduce(function(a,e){return a+(e.s===s?e.v:0)},0)}
function cpEvent(events,s,v,k,label,ps,targetRound,targetTurn){var current=cpBalance(ps,s,events),amount=v>0?Math.min(v,Math.max(0,25-current)):v;if(!amount)return;events.push({s:s,v:amount,k:k,l:label,r:targetRound,t:targetTurn,at:Date.now()})}
function awardCommandCP(events,players,roundStart,targetRound,targetTurn){["a","b"].forEach(function(s){cpEvent(events,s,1,"cp_base","CP de bază – Command Phase",players[s],targetRound,targetTurn);if(M&&!isCPMatch(M)&&roundStart&&players[s]&&players[s].warlordExtraCP)cpEvent(events,s,1,"cp_warlord","CP Warlord – Battle Round",players[s],targetRound,targetTurn)})}
function saveTurnEnd(){var ref=App.db.collection("matches").doc(mid);return App.db.runTransaction(function(tx){return tx.get(ref).then(function(doc){if(!doc.exists)throw new Error("Meciul nu există.");var d=doc.data();if(d.status!=="active"||d.first==null||d.turn>=10)throw new Error("Meciul nu mai este într-o tură activă.");var oldTurn=d.turn||0,oldTs=d.ts||0,tt=Object.assign({},d.tt||{}),cur=oldTurn%2===0?d.first:(d.first==="a"?"b":"a");if(oldTs)tt[cur]=(tt[cur]||0)+Math.max(0,Date.now()-oldTs);var events=(d.cpAuto||[]).slice(),players={a:d.pa||{},b:d.pb||{}},next=oldTurn+1;M=Object.assign({},M,d);awardCommandCP(events,players,next%2===0,Math.floor(next/2)+1,next);tx.update(ref,{turn:next,ts:Date.now(),tt:tt,cpAuto:events,turnUndo:{turn:oldTurn,ts:oldTs,tt:d.tt||{},cpAuto:d.cpAuto||[],savedAt:Date.now(),by:App.me||""},th:(d.th||[]).concat([{at:Date.now(),by:App.me||"",from:oldTurn,b:{turn:oldTurn,ts:oldTs,tt:d.tt||{},cpAuto:d.cpAuto||[]}}]).slice(-12)})})}) .catch(fail)}
function undoTurn(){var ref=App.db.collection("matches").doc(mid);return App.db.runTransaction(function(tx){return tx.get(ref).then(function(doc){if(!doc.exists)throw new Error("Meciul nu există.");var d=doc.data(),u=d.turnUndo;if(!u)throw new Error("Nu există o tură de anulat.");tx.update(ref,{turn:u.turn,ts:Date.now(),tt:u.tt||{},cpAuto:u.cpAuto||[],turnUndo:firebase.firestore.FieldValue.delete(),th:(d.th||[]).slice(0,-1)})})}).catch(fail)}
function saveS(s){var o={};o[s==="a"?"sa":"sb"]=PS(s);if(M&&M.turnUndo)o.turnUndo=firebase.firestore.FieldValue.delete();upd(o)}
function buzz(ms){try{if(navigator.vibrate)navigator.vibrate(ms)}catch(e){}}
function logAdd(ps,k,v,l,f){buzz(18);ps.log.push({k:k,v:v,l:String(l).slice(0,60),r:rd(),f:!!f,t:M.turn,id:Math.random().toString(36).slice(2,9)})}
function mut(s,fn){var ps=PS(s),rec=!!(M&&M.first!=null&&M.status==="active"),bb=rec?psBare(ps):null,bl=rec?(ps.log||[]).slice():null;fn(ps);if(rec)try{histPush(ps,bb,bl)}catch(e){showErr(e)}try{render()}catch(e){showErr(e)}try{saveS(s)}catch(e){showErr(e)}}
/* ===== Undo =====
   Înainte de fiecare acțiune din joc (după start), starea jucătorului se salvează în ps.hist (ultimele 50).
   Istoricul (log) nu se copiază întreg: de regulă doar se adaugă intrări, așa că ținem doar lungimea de dinainte (ln);
   când o acțiune scoate intrări (ex. corecție admin), se ține tot istoricul de dinainte (L).
   Undo = pune la loc starea de dinainte, deci cărțile, CP-ul și VP-ul revin exact. Datele stau în sa/sb: regulile Firestore existente le acoperă. */
var UNDO_MAX=50,REDO=null;
function psBare(ps){var o={};Object.keys(ps).forEach(function(k){if(k!=="hist"&&k!=="log")o[k]=ps[k]});return JSON.parse(JSON.stringify(o))}
function logPrefix(a,b){if(b.length<a.length)return false;for(var i=0;i<a.length;i++)if(JSON.stringify(a[i])!==JSON.stringify(b[i]))return false;return true}
var HK={pri:"VP primar",sec:"VP secundar",cp:"CP",cpvp:"VP"};
function entSeg(e){return [(e.v>0?"+":"")+e.v+" "+(HK[e.k]||"VP"),String(e.l||"")]}
/* descrierea acțiunii, în bucăți (fiecare se afișează în span propriu, ca traducerea EN să le prindă) */
function histDesc(b,a){
  var p=[],bl=b.log||[],al=a.log||[];
  if(logPrefix(bl,al))al.slice(bl.length).forEach(function(e){p=p.concat(entSeg(e))});
  else{var gone=bl.filter(function(e){var j=JSON.stringify(e);return !al.some(function(x){return JSON.stringify(x)===j})});gone.forEach(function(e){p.push("Scos din istoric:");p=p.concat(entSeg(e))});if(!gone.length)p.push("Istoric modificat")}
  var txt=p.join(" "),bh=b.hand||[],ah=a.hand||[];
  var out=bh.filter(function(n){return ah.indexOf(n)<0&&txt.indexOf(n)<0}),drawn=ah.filter(function(n){return bh.indexOf(n)<0});
  if(out.length){p.push("Carte scoasă din mână:");p.push(out.join(", "))}
  if(drawn.length){p.push(drawn.length===1?"Carte trasă:":"Cărți trase:");p.push(drawn.join(", "))}
  if(a.mode!==b.mode){p.push("Mod secundare:");p.push(a.mode==="F"?"Fixed":"Tactical")}
  if(JSON.stringify(a.fixed||[])!==JSON.stringify(b.fixed||[])){p.push("Secundare fixe:");p.push((a.fixed||[]).join(", ")||"—")}
  if(!!a.br!==!!b.br)p.push(a.br?"Armată pictată: +10 VP":"Armată pictată: scoasă");
  return p.length?p:["Modificare"];
}
function histPush(ps,bb,bl){
  var ab=psBare(ps),same=JSON.stringify(ab)===JSON.stringify(bb),pre=logPrefix(bl,ps.log||[]);
  if(same&&pre&&ps.log.length===bl.length)return;
  var e={at:Date.now(),by:App.me||"",t:M.turn||0,r:rd(),d:histDesc(Object.assign({},bb,{log:bl}),ps),b:bb};
  if(pre)e.ln=bl.length;else e.L=bl;
  if(pre&&same){var add=ps.log.slice(bl.length);if(add.length&&add.every(function(x){return x.id}))e.ids=add.map(function(x){return x.id})}
  ps.hist=(ps.hist||[]).concat([e]).slice(-UNDO_MAX);
}
/* un pas înapoi: starea de dinaintea ultimei acțiuni din istoric */
function histUndoStep(ps){var h=(ps.hist||[]).slice(),e=h.pop();if(!e)return null;var o=JSON.parse(JSON.stringify(e.b));o.log=e.L?JSON.parse(JSON.stringify(e.L)):(ps.log||[]).slice(0,e.ln);o.hist=h;return o}
/* ce anulează butonul ↶ pentru utilizatorul curent:
   - sfârșitul de tură, dacă e ultimul lucru făcut (orice acțiune de după îl blochează) și l-a dat el (sau e admin);
   - altfel ultima lui acțiune din tura curentă; adminul anulează ultima acțiune a jucătorului afișat, din orice tură */
function undoTarget(){
  if(!M||M.status!=="active"||M.first==null)return null;
  var u=M.turnUndo;
  if(u){if(App.isAdmin||u.by===App.me||(!u.by&&(App.me===M.a||App.me===M.b)))return {k:"turn",d:["Sfârșitul turei","Runda "+(Math.floor((u.turn||0)/2)+1)]};return null}
  var sides=App.isAdmin?[cpViewSide()]:["a","b"].filter(function(x){return App.me===M[x]});
  for(var i=0;i<sides.length;i++){var h=PS(sides[i]).hist||[],e=h[h.length-1];if(e&&(App.isAdmin||(e.by===App.me&&e.t===M.turn)))return {k:"act",s:sides[i],e:e,d:e.d}}
  return null;
}
function segHtml(d){return (d||[]).map(function(x){return '<span>'+esc(x)+'</span>'}).join(" ")}
function undoBtnHtml(){var t=undoTarget();if(!t)return "";return '<button type="button" class="cpx-undo" data-act="undo" title="Anulează ultima acțiune"><span class="cpx-undo-ic" aria-hidden="true">↶</span><span class="cpx-undo-tx"><small>Anulează acțiunea</small><b>'+segHtml(t.d)+'</b></span></button>'}
function undoToast(d,canRedo){
  var t=$("jhUndoT");if(!t){t=document.createElement("div");t.id="jhUndoT";t.className="jh-undo-toast";t.setAttribute("role","status");document.body.appendChild(t);
    t.addEventListener("click",function(e){if(e.target.closest("[data-redo]"))doRedo()})}
  t.innerHTML='<span class="jh-undo-msg"><span>↶ Anulat:</span> '+segHtml(d)+'</span>'+(canRedo?'<button type="button" class="sm" data-redo>Refă</button>':'');
  t.classList.remove("on");void t.offsetWidth;t.classList.add("on");clearTimeout(undoToast.k);undoToast.k=setTimeout(function(){t.classList.remove("on");REDO=null},7000);
}
function doUndo(){
  var tg=undoTarget();if(!tg)return;buzz(25);
  if(tg.k==="turn"){REDO=null;undoTurn();undoToast(tg.d,false);return}
  var s=tg.s,k=s==="a"?"sa":"sb",cur=PS(s),after=JSON.parse(JSON.stringify(cur)),prev=histUndoStep(cur);if(!prev)return;
  M[k]=Object.assign(newPS(),prev);REDO={s:s,state:after,n:(prev.hist||[]).length,d:tg.d};
  try{render()}catch(e){showErr(e)}saveS(s);undoToast(tg.d,true);
}
function doRedo(){
  var x=REDO;REDO=null;var t=$("jhUndoT");if(t)t.classList.remove("on");
  if(!x||!M||M.status!=="active"||(PS(x.s).hist||[]).length!==x.n)return;
  M[x.s==="a"?"sa":"sb"]=Object.assign(newPS(),x.state);try{render()}catch(e){showErr(e)}saveS(x.s);
}
/* ===== Jurnalul meciului (doar admin) ===== */
function adminLogHtml(){
  if(!App.isAdmin||M.first==null||M.status!=="active")return "";
  var rows=[];["a","b"].forEach(function(s){(PS(s).hist||[]).forEach(function(e,i){rows.push({s:s,i:i,e:e})})});
  (M.th||[]).forEach(function(e,i){rows.push({s:"",i:i,e:e,turn:true})});
  rows.sort(function(x,y){return (y.e.at||0)-(x.e.at||0)});
  function hm(t){var d=new Date(t||0);return ("0"+d.getHours()).slice(-2)+":"+("0"+d.getMinutes()).slice(-2)}
  var list=rows.map(function(x,n){var e=x.e,who=e.by?dn(e.by):"—";
    if(x.turn)return '<div class="alog-row alog-turn" style="--i:'+Math.min(n,15)+'"><div class="alog-meta">'+hm(e.at)+' · <span>Runda '+(Math.floor((e.from||0)/2)+1)+'</span> · '+esc(who)+'</div><div class="alog-d"><span>⏭ Tura lui '+esc(dn(P((e.from||0)%2===0?M.first:(M.first==="a"?"b":"a")).name))+' s-a încheiat</span></div><div class="alog-act">'+B("arw","","↶ Întoarce meciul aici",' data-v="t" data-i="'+x.i+'"',false,"ghost")+'</div></div>';
    var side=dn(P(x.s).name);
    return '<div class="alog-row'+(e.rv?' rv':'')+'" style="--i:'+Math.min(n,15)+'"><div class="alog-meta">'+hm(e.at)+' · <span>Runda '+(e.r||1)+'</span> · <b>'+esc(side)+'</b>'+(e.by&&e.by!==M[x.s]?' · <span>făcută de '+esc(who)+'</span>':'')+'</div><div class="alog-d">'+segHtml(e.d)+(e.rv?' <em>(scos de admin)</em>':'')+'</div>'
      +'<div class="alog-act">'+(e.ids&&!e.rv?B("arm",x.s,"Scoate doar asta",' data-i="'+x.i+'"',false,"ghost"):'')+B("arw",x.s,"↶ Întoarce jucătorul aici",' data-i="'+x.i+'"',false,"ghost")+'</div></div>'}).join("");
  return '<details class="cpx-alog" data-k="alog"'+(openS.alog?' open':'')+'><summary>📜 Jurnalul meciului <span class="ad-pill">'+rows.length+'</span></summary><p class="legend">Toate acțiunile ambilor jucători, cele mai noi sus. „Scoate doar asta” elimină doar punctele sau CP-ul acelei acțiuni. „Întoarce jucătorul aici” readuce jucătorul exact cum era înainte de acțiune și anulează și ce a făcut el după. Adversarul nu e afectat.</p>'+(list||'<p class="empty">Încă nicio acțiune înregistrată.</p>')+'</details>';
}
document.addEventListener("toggle",function(e){var d=e.target;if(d&&d.classList&&d.classList.contains("cpx-alog"))openS.alog=d.open},true);
function adminRemoveOnly(s,i){
  var e=(PS(s).hist||[])[i];if(!e||!e.ids||e.rv)return;
  var t=JSON.parse(JSON.stringify(PS(s))),n0=t.log.length;t.log=t.log.filter(function(x){return e.ids.indexOf(x.id)<0});
  if(t.log.length===n0){alert("Intrarea nu mai există în istoric.");return}
  var neg=cpOf(t,s)<0;if(isCPMatch(M))neg=neg||cpVP(t)<0;else["pri","sec"].forEach(function(k){for(var q=1;q<=5;q++)if(roundVP(t,k,q)<0)neg=true});
  if(neg){alert("Nu se poate scoate: CP-ul sau VP-ul ar deveni negativ. Scoate mai întâi cheltuielile sau scăderile de după.");return}
  if(!confirm("Scoți doar această acțiune a lui "+dn(P(s).name)+"?\n\n"+e.d.join(" ")+"\n\nRestul meciului rămâne neschimbat."))return;
  mut(s,function(ps){ps.log=ps.log.filter(function(x){return e.ids.indexOf(x.id)<0});if(ps.hist[i])ps.hist[i].rv=1});
}
function adminRewindSide(s,i){
  var h=PS(s).hist||[],e=h[i];if(!e)return;var later=h.slice(i+1);
  if(!confirm("Întorci "+dn(P(s).name)+" la momentul dinainte de:\n\n"+e.d.join(" ")+(later.length?"\n\nSe anulează și cele "+later.length+" acțiuni ale lui de după:\n"+later.slice(0,10).map(function(x){return "• "+x.d.join(" ")}).join("\n")+(later.length>10?"\n…":""):"")+"\n\nAdversarul nu e afectat."))return;
  var cur=JSON.parse(JSON.stringify(PS(s)));while(cur&&(cur.hist||[]).length>i)cur=histUndoStep(cur);if(!cur)return;
  M[s==="a"?"sa":"sb"]=Object.assign(newPS(),cur);try{render()}catch(x){showErr(x)}saveS(s);
}
function adminRewindTurn(i){
  var te=(M.th||[])[i];if(!te||!te.b)return;
  if(!confirm("Întorci meciul la momentul dinainte de sfârșitul turei din Runda "+(Math.floor((te.from||0)/2)+1)+"?\n\nSe anulează toate acțiunile ambilor jucători făcute după acel moment, iar meciul revine la tura respectivă."))return;
  var o={};["a","b"].forEach(function(s){var cur=JSON.parse(JSON.stringify(PS(s))),h=cur.hist||[],k=-1;for(var j=0;j<h.length;j++)if((h[j].at||0)>(te.at||0)){k=j;break}if(k>=0)while(cur&&(cur.hist||[]).length>k)cur=histUndoStep(cur);o[s==="a"?"sa":"sb"]=cur});
  o.turn=te.b.turn;o.ts=Date.now();o.tt=te.b.tt||{};o.cpAuto=te.b.cpAuto||[];o.th=(M.th||[]).slice(0,i);o.turnUndo=firebase.firestore.FieldValue.delete();upd(o);
}
/* eroare vizibilă pe ecran (ca să o putem vedea și pe telefon) */
function showErr(e){console.error(e);var m=String(e&&(e.message||e)||e).slice(0,220),t=$("jhErr");if(!t){t=document.createElement("div");t.id="jhErr";t.className="jh-err";t.onclick=function(){t.classList.remove("on")};document.body.appendChild(t)}t.textContent="⚠ "+m;t.classList.add("on");clearTimeout(showErr.tm);showErr.tm=setTimeout(function(){t.classList.remove("on")},9000)}
window.addEventListener("error",function(ev){if(ev&&ev.error)showErr(ev.error)});
window.addEventListener("unhandledrejection",function(ev){showErr(ev&&ev.reason||"Promise respins")});
function deckOf(ps){return SEC.map(function(c){return c.n}).filter(function(n){return ps.hand.indexOf(n)<0&&ps.used.indexOf(n)<0})}
function cardOf(n){return SEC.filter(function(c){return c.n===n})[0]}
function rm(a,n){var i=a.indexOf(n);if(i>=0)a.splice(i,1)}
function baseOf(s){
  var me=P(s),op=P(s==="a"?"b":"a");
  return FDM[me.fd][FDS.indexOf(op.fd)];
}
function primOf(s){return M.twist==="Scrambled Communications"?baseOf(s==="a"?"b":"a"):baseOf(s)}
function B(act,s,label,extra,dis,cls){
  return '<button class="sm'+(cls?' '+cls:'')+'" data-act="'+act+'"'+(s?' data-s="'+s+'"':'')+(extra||'')+(dis?' disabled':'')+'>'+label+'</button>';
}
function tag(L){return misTag(L)}
function fixedSum(ps,n){return ps.log.reduce(function(a,e){return a+(e.k==="sec"&&e.l===n?e.v:0)},0)}
function cardHtml(c){return '<b class="t" data-card="'+esc(c.n)+'">'+esc(c.n)+'</b><ul>'+c.r.map(function(x){return '<li>'+esc(x)+'</li>'}).join("")+'</ul>'}

function fdNorm(x){return String(x||"").toLowerCase().replace(/[^a-z]/g,"")}
/* Force Disposition stabilit în campanie (ex. „take_and_hold”) -> numele din listă („Take and Hold”) */
function campaignFdFor(s){var c=M&&M.campaignContext,p=c&&c.campaignPlayers&&c.campaignPlayers[s],id=p&&p.forceDisposition;if(!id)return null;var pl=P(s),fo=Data.fdsFor(pl.army,pl.dets);return fo.filter(function(f){return fdNorm(f)===fdNorm(id)})[0]||null}
function fdLabel(id){if(!id)return "—";var all=(typeof FDS!=="undefined"&&FDS)||[];return all.filter(function(f){return fdNorm(f)===fdNorm(id)})[0]||String(id).replace(/_/g," ").replace(/\b\w/g,function(c){return c.toUpperCase()})}
function campaignSideLoadout(s){return M?(M[s==="a"?"campaignLoadoutA":"campaignLoadoutB"]||null):null}
function campaignLoadoutLimit(){return Number(M&&M.campaignUpgradeLimit)||3}
function campaignRewardCard(r){var card=(r.candidates||[]).filter(function(x){return x.id===r.selectedCardId})[0]||{};var cond=card.who?[card.who]:[];if(card.audit&&card.audit.limitations&&card.audit.limitations!=="Fără efect bonus suplimentar indicat pe carte.")cond.push(card.audit.limitations);return {rewardId:r.id,id:r.selectedCardId,name:card.name||r.selectedCardId,type:r.category,effect:card.effectRo||card.effect||"",bonusEffect:card.bonusEffectRo||"",conditions:card.conditions||cond,auditStatus:card.sourceAuditStatus||card.audit&&card.audit.status||"not_documented"}}
function loadCampaignRewards(){if(!M||M.type!=="campaign"||!M.campaignId||CM_REWARD_LOADING===M.campaignId)return;CM_REWARD_LOADING=M.campaignId;CM_REWARD_READY=false;App.db.collection("dominatusCampaigns").doc(M.campaignId).collection("rewards").where("playerId","==",App.me).onSnapshot(function(s){CM_REWARDS=s.docs.map(function(d){return Object.assign({id:d.id},d.data())}).filter(function(r){return r.status==="selected"}).map(campaignRewardCard);CM_REWARD_READY=true;if(M&&M.first==null)render()},function(e){console.warn("Campaign rewards unavailable",e);CM_REWARD_READY=true;if(M&&M.first==null)render()})}
function campaignUpgradeSetupHtml(s){if(!M||M.type!=="campaign"||App.me!==M[s])return "";var saved=campaignSideLoadout(s),limit=campaignLoadoutLimit(),groups={"Battle Honour":[],"Battle Skill":[],"Relic":[],"Path to Conquest":[]};CM_REWARDS.forEach(function(x){if(groups[x.type])groups[x.type].push(x)});var rows="";var dr=CM_DRAFT[s]||{};function at(i){return dr[i]||saved&&saved[i]||{}}for(var i=0;i<limit;i++){var cur=at(i);var opts=Object.keys(groups).map(function(k){return '<optgroup label="'+esc(k)+'">'+groups[k].map(function(x){return '<option value="'+esc(x.rewardId)+'" '+(x.rewardId===cur.rewardId?'selected':'')+'>'+esc(x.name)+'</option>'}).join('')+'</optgroup>'}).join('');var shown=i===0||!!at(i-1).rewardId;rows+='<div class="campaign-upgrade-row'+(cur.rewardId?'':' empty')+'"'+(shown?'':' hidden')+'><select aria-label="Upgrade '+(i+1)+'" data-campaign-upgrade-card="'+s+'" data-slot="'+i+'"><option value="">'+(i===0?'+ Adaugă un upgrade':'+ Încă un upgrade')+'</option>'+opts+'</select><input class="unit" aria-label="Unitate / model" maxlength="100" data-campaign-upgrade-unit="'+s+'" data-slot="'+i+'" value="'+esc(cur.unit||'')+'" placeholder="Pe ce unitate? Ex. Canoness"></div>'}
 var cards=CM_REWARDS.map(function(x){return '<details class="campaign-upgrade-card"><summary><b>'+esc(x.name)+'</b><span>'+esc(x.type)+'</span></summary><p>'+esc(x.effect)+'</p>'+(x.bonusEffect?'<p><b>Bonus:</b> '+esc(x.bonusEffect)+'</p>':'')+'<div class="campaign-upgrade-conditions"><b>Condiții / eligibilitate</b><p>'+esc((x.conditions||[]).join(' · ')||'Nu sunt documentate în sursa disponibilă.')+'</p><small>Audit: '+esc(x.auditStatus||'not_documented')+'</small></div></details>'}).join('');
 return '<section class="campaign-match-upgrades cm-up"><h3>Upgrade-uri de campanie <small>până la '+limit+', fiecare pe altă unitate</small></h3>'+(CM_REWARD_READY?(CM_REWARDS.length?'<div class="campaign-match-upgrade-grid">'+rows+'</div><details class="campaign-match-upgrade-library"><summary>Ce fac cărțile din colecția ta ('+CM_REWARDS.length+')</summary>'+cards+'</details>':'<p class="legend">Nu ai upgrade-uri în colecție. Poți salva alegerea fără ele.</p>'):'<p class="legend">Se încarcă recompensele campaniei…</p>')+'</section>'}
function saveCampaignUpgrades(s){if(!M||M.type!=="campaign"||App.me!==M[s]||M.first!=null)return;var chosen=campaignCollectLoadout(s),field=s==='a'?'campaignLoadoutA':'campaignLoadoutB',patch={};patch[field]=chosen;App.db.collection('matches').doc(mid).update(patch).catch(fail)}
function campaignCollectLoadout(s){var chosen=[],usedUnits={},usedCards={},limit=campaignLoadoutLimit();document.querySelectorAll('[data-campaign-upgrade-card="'+s+'"]').forEach(function(sel){if(!sel.value)return;var slot=sel.getAttribute('data-slot'),unitEl=document.querySelector('[data-campaign-upgrade-unit="'+s+'"][data-slot="'+slot+'"]'),unit=(unitEl&&unitEl.value||'').trim(),card=CM_REWARDS.filter(function(x){return x.rewardId===sel.value})[0];if(!card)throw new Error('Cartea selectată nu mai este disponibilă.');if(!unit)throw new Error('Completează unitatea pentru fiecare upgrade ales.');var uk=unit.toLowerCase();if(usedUnits[uk])throw new Error('Fiecare upgrade trebuie atribuit unei unități diferite.');if(usedCards[card.rewardId])throw new Error('Nu poți selecta aceeași carte de două ori.');usedUnits[uk]=true;usedCards[card.rewardId]=true;chosen.push(Object.assign({},card,{unit:unit}))});if(chosen.length>limit)throw new Error('Limita este de '+limit+' upgrade-uri.');return chosen}
/* rândurile de upgrade: următorul slot apare doar după ce l-ai ales pe cel curent */
/* alegerile nesalvate rămân la reîmprospătarea ecranului */
var CM_DRAFT={};
document.addEventListener("input",function(e){var el=e.target;if(!el.getAttribute)return;var s=el.getAttribute("data-campaign-upgrade-card")||el.getAttribute("data-campaign-upgrade-unit");if(!s)return;var i=el.getAttribute("data-slot"),d=CM_DRAFT[s]=CM_DRAFT[s]||{},saved=campaignSideLoadout(s)||[],cur=d[i]||Object.assign({},saved[i]||{});if(el.hasAttribute("data-campaign-upgrade-card"))cur.rewardId=el.value;else cur.unit=el.value;d[i]=cur});
function cpNorm(x){return String(x||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"")}
document.addEventListener("input",function(e){var q=e.target;if(!q.classList||!q.classList.contains("cp-patrol-q"))return;var w=cpNorm(q.value).split(/\s+/).filter(Boolean),box=q.closest(".cp-patrol-options");
  box.querySelectorAll(".cp-patrol-choice").forEach(function(l){var t=cpNorm(l.textContent);l.hidden=!w.every(function(x){return t.indexOf(x)>=0})});
  box.querySelectorAll(".cp-patrol-choice-group").forEach(function(g){g.hidden=!g.querySelector(".cp-patrol-choice:not([hidden])")})});
/* ecranul rămâne aprins cât timp joci un meci (Wake Lock); se reia după ce revii în aplicație */
var WAKE=null;
function wakeWanted(){return !!(M&&M.status==="active"&&M.first!=null&&M.turn<10&&(App.me===M.a||App.me===M.b)&&document.visibilityState==="visible")}
function wakeSync(){if(!("wakeLock" in navigator))return;if(wakeWanted()){if(!WAKE){WAKE="req";navigator.wakeLock.request("screen").then(function(l){WAKE=l;l.addEventListener("release",function(){WAKE=null})},function(){WAKE=null})}}else if(WAKE&&WAKE!=="req"){WAKE.release().catch(function(){});WAKE=null}}
document.addEventListener("visibilitychange",wakeSync);setInterval(wakeSync,5000);
document.addEventListener("change",function(e){var sel=e.target.closest&&e.target.closest("[data-campaign-upgrade-card]");if(!sel)return;var row=sel.closest(".campaign-upgrade-row");row.classList.toggle("empty",!sel.value);if(sel.value){var nx=row.nextElementSibling;if(nx)nx.hidden=false;var u=row.querySelector("input");if(u&&!u.value)u.focus()}});
function campaignUpgradesSummary(s){var list=campaignSideLoadout(s);if(!Array.isArray(list)||!list.length)return '';return '<div class="match-campaign-upgrades"><b>Campaign upgrades</b>'+list.map(function(x){return '<div class="match-campaign-upgrade"><strong>'+esc(x.name)+'</strong><span>'+esc(x.type)+' · '+esc(x.unit)+'</span><small>'+esc(x.effect||'')+'</small></div>'}).join('')+'</div>'}
/* înainte de start: tot ce alege un jucător e sus, într-un singur card, cu butonul de salvare */
function setupHtml(s){
  var ps=PS(s),pl=P(s),mine=own(s),live=M.status==="active";
  var cfd=M.type==="campaign"&&!ps.ready?campaignFdFor(s):null;if(cfd)pl=Object.assign({},pl,{fd:cfd});
  var fo=Data.fdsFor(pl.army,pl.dets),fdOk=fo.indexOf(pl.fd)>=0;
  var okFix=fdOk&&(ps.mode==="T"||(ps.mode==="F"&&ps.fixed.length===2));
  var pn=primOf(s),pr=PRI[pn];
  var h='<section class="side setup"><h2>'+esc(dn(pl.name))+(App.me===M[s]?' <small>(tu)</small>':'')+(M.atk?' <span class="role">'+(M.atk===s?'Atacator':'Defender')+'</span>':'')+(ps.ready?' <span class="ok">✓ salvat</span>':'')+'</h2><div class="info">'+esc([pl.army,pl.det].filter(Boolean).join(" · ")||"Armata nu e aleasă")+'</div>';
  if(mine&&live&&!ps.ready){
    if(!fo.length)h+='<div class="legend">Alege armata și detașamentul în <a href="profile.html">Profil</a>; se preiau automat aici.</div>';
    else if(cfd)h+='<div class="info">Force Disposition: <b>'+esc(cfd)+'</b> <small>(din campanie)</small></div>';
    else h+='<label class="opt">Force Disposition <select data-act="fd" data-s="'+s+'">'+(fdOk?'':'<option value="">Alege…</option>')+fo.map(function(f){return '<option'+(f===pl.fd?' selected':'')+'>'+f+'</option>'}).join("")+'</select></label>';
    if(M.type==="campaign")h+=campaignPrimaryHtml(s,true);
    else{
      h+='<div class="info">Misiune primară: <b>'+esc(pn)+'</b></div>';
      h+='<details class="mis" data-k="pr'+s+'"'+(openS["pr"+s]?' open':'')+'><summary>Regulile misiunii</summary>'+(pr.a?'<div class="act">'+esc(pr.a)+'</div>':'')+'<ul>'+pr.r.map(function(l){var L=parseLine(l);return '<li><span class="tag mtag">'+tag(L)+'</span> '+esc(L.text)+'</li>'}).join("")+'</ul></details>';
    }
    h+='<label class="opt">Secundare <select data-act="mode" data-s="'+s+'"><option value=""'+(ps.mode?'':' selected')+'>Alege…</option><option value="T"'+(ps.mode==="T"?" selected":"")+'>Tactical (tragi cărți)</option><option value="F"'+(ps.mode==="F"?" selected":"")+'>Fixed (2 cărți fixe)</option></select></label>';
    if(ps.mode==="F")h+='<div class="vpb">'+SEC.filter(function(c){return c.fx}).map(function(c){return '<label class="opt"><input type="checkbox" data-act="fix" data-s="'+s+'" data-n="'+esc(c.n)+'"'+(ps.fixed.indexOf(c.n)>=0?' checked':'')+'> '+esc(c.n)+'</label>'}).join("")+'</div>';
    if(M.type==="campaign")h+=campaignUpgradeSetupHtml(s);
    h+='<div class="vpb">'+B("ready",s,"Salvează alegerea",'',!okFix)+'</div>';
    if(!okFix)h+='<div class="legend">'+(!fdOk?'Alege un Force Disposition permis de detașamentele tale.':!ps.mode?'Alege tipul de secundare.':'Alege exact 2 cărți Fixed.')+'</div>';
  }else{
    h+='<div class="info">Force Disposition: <b>'+(fdOk?esc(pl.fd):'neales')+'</b></div>'+(M.type==="campaign"?campaignPrimaryHtml(s,false):'<div class="info">Misiune primară: <b>'+esc(pn)+'</b></div>');
    h+=ps.ready?'<div class="info">Secundare: <b>'+(ps.mode==="T"?"Tactical":"Fixed – "+esc(ps.fixed.join(", ")))+'</b></div>':'<div class="info">Încă nu a salvat alegerile.</div>';
    if(ps.ready&&mine&&live)h+='<div class="vpb">'+B("unready",s,"Schimbă alegerea","",false,"ghost")+'</div>';
  }
  return h+'</section>';
}

/* Dominatus înainte de start: întâi ce ai de făcut, apoi adversarul și briefing-ul (închise) */
function campaignSetupHtml(first,second,bn){
  var player=App.me===M.a||App.me===M.b,mineOk=!!PS(first).ready,oppOk=!!PS(second).ready,roleOk=!!M.atk,done=[mineOk,roleOk,oppOk].filter(Boolean).length;
  var next=!mineOk?(player?"Alege secundarele și upgrade-urile, apoi Salvează alegerea.":"Se așteaptă alegerile lui "+dn(P(first).name)+"."):!roleOk?"Stabiliți rolurile: câștigătorul zarului alege.":!oppOk?"Se așteaptă alegerile lui "+dn(P(second).name)+".":"Totul e gata: alegeți cine începe.";
  var ag=campaignAgendaFor(second);
  return '<div class="cm-prog"><div class="cm-prog-h"><b>Pregătire meci</b><span>'+done+' / 3</span></div><div class="cm-prog-bar">'+[mineOk,roleOk,oppOk].map(function(x){return '<i'+(x?' class="on"':'')+'></i>'}).join('')+'</div><p>'+esc(next)+'</p></div>'+
    '<div class="cm-me">'+setupHtml(first)+'</div>'+bn+
    '<details class="cm-fold" data-k="cmopp"'+(openS.cmopp?' open':'')+'><summary><b>Adversar: '+esc(dn(P(second).name))+'</b><span>'+esc(ag?ag.name:"")+(oppOk?' · ✓ salvat':' · alege încă')+'</span></summary>'+setupHtml(second)+'</details>'+
    '<details class="cm-fold" data-k="cmbrief"'+(openS.cmbrief?' open':'')+'><summary><b>Briefing campanie</b><span>poveste, War Zone Rules, alianțe</span></summary>'+campaignMatchHtml(M,true)+'</details>';
}
var SIDE_PARTS={};
function sideHtml(s){
  var ps=PS(s),pl=P(s),started=M.first!=null,ended=M.turn>=10,a=actS(),mine=own(s),live=M.status==="active",r=rd(),cp=cpOf(ps,s),capP={t:sums(ps,"pri")>=45,r:roundVP(ps,"pri",r)>=15},capS={t:sums(ps,"sec")>=45,r:roundVP(ps,"sec",r)>=15};
  var h='<section class="side"><h2>'+esc(dn(pl.name))+(App.me===M[s]?' <small>(tu)</small>':'')+(M.atk?' <span class="role">'+(M.atk===s?'Atacator':'Defender')+'</span>':'')+'</h2><div class="info">'+esc([pl.army,pl.det].filter(Boolean).join(" · "))+'</div>';
  if(M.type==="campaign")h+=campaignUpgradesSummary(s);
  var fo=Data.fdsFor(pl.army,pl.dets),fdOk=fo.indexOf(pl.fd)>=0;
  if(!started&&mine&&live){
    if(!fo.length)h+='<div class="legend">Nu ai ales armata și detașamentul. Alege-le în <a href="profile.html">Profil</a>; se preiau automat aici.</div>';
    else h+='<label class="opt">Force Disposition <select data-act="fd" data-s="'+s+'"'+(ps.ready?' disabled':'')+'>'+(fdOk?'':'<option value="">Alege…</option>')+fo.map(function(f){return '<option'+(f===pl.fd?' selected':'')+'>'+f+'</option>'}).join("")+'</select></label><div class="legend">Poți alege doar dintre Force Disposition-urile detașamentelor tale.</div>';
  }else h+='<div class="info">Force Disposition: <b>'+(fdOk||started?esc(pl.fd):'neales')+'</b></div>';

  if(started)h+='<div class="info">Timp jucat: <b>'+fmtT((M.tt&&M.tt[s])||0)+'</b></div>';
  /* Active campaign upgrades are shown once, above each player's score. */
  if(M.type==="campaign"&&M.campaignContext&&M.campaignContext.campaignPlayers&&M.campaignContext.campaignPlayers[s]){
    var campaignUpgrades=M.campaignContext.campaignPlayers[s].upgrades||[];
    h+='<div class="match-campaign-upgrades"><div class="match-campaign-upgrades-title">Active Campaign Upgrades</div>'+
      (campaignUpgrades.length?campaignUpgrades.map(function(u){return '<div class="match-campaign-upgrade"><b>'+esc(u.name||u.id||"Upgrade")+'</b><span>'+esc(u.type||"")+(u.unit?' · '+esc(u.unit):'')+'</span>'+(u.effect?'<small>'+esc(u.effect)+'</small>':'')+'</div>'}).join(''):'<div class="legend">No active campaign upgrades.</div>')+'</div>';
  }
  if(M.type==="campaign"&&M.status==="done"&&M.campaignId&&(!M.campaignRewardsDone||!M.campaignRewardsDone[App.me])){h+='<a class="campaign-pick-upgrades" href="dominatus.html?id='+encodeURIComponent(M.campaignId)+'#rewards">Open campaign reward selection →</a>';}
  h+='<div class="board"><div><span>Primar</span><b>'+sums(ps,"pri")+'</b></div><div><span>Secundar</span><b>'+sums(ps,"sec")+'</b></div><div><span>Pictată</span><b>'+(ps.br?10:0)+'</b></div><div class="bt"><span>Total VP</span><b>'+totalPS(ps)+'</b></div></div>';
  h+='<div class="cpbox'+(mine&&live?'':' ro')+'">'+(mine&&live?B("cp",s,"−",' data-v="-1" aria-label="Scade CP"',cp<=0):'')+'<div class="cpnum"><span>CP</span><b>'+cp+'</b></div>'+(mine&&live?B("cp",s,"+",' data-v="1" aria-label="Adaugă CP"',false):'')+'</div>';
  h+='<div class="legend">Pe runde (max 15): primar '+[1,2,3,4,5].map(function(i){return roundVP(ps,"pri",i)}).join(" / ")+' · secundar '+[1,2,3,4,5].map(function(i){return roundVP(ps,"sec",i)}).join(" / ")+'</div>';
  if(capP.t||capP.r||capS.t||capS.r)h+='<div class="legend">'+(capP.t?'Primar: maxim 45 VP atins. ':capP.r?'Primar: 15/15 VP în runda curentă. ':'')+(capS.t?'Secundar: maxim 45 VP atins. ':capS.r?'Secundar: 15/15 VP în runda curentă. ':'')+'Se pot doar scădea puncte.</div>';
  h+='<div class="vpb">'+B("man",s,"−1 VP primar",' data-k="pri" data-v="-1"',!(mine&&live&&started)||roundVP(ps,"pri",r)<=0,"ghost")+B("man",s,"+1 VP primar",' data-k="pri" data-v="1"',!(mine&&live&&started)||capP.t||capP.r,"ghost")+B("man",s,"−1 VP secundar",' data-k="sec" data-v="-1"',!(mine&&live&&started)||roundVP(ps,"sec",r)<=0,"ghost")+B("man",s,"+1 VP secundar",' data-k="sec" data-v="1"',!(mine&&live&&started)||capS.t||capS.r,"ghost")+'</div>';
  h+='<label class="opt" style="margin-top:8px"><input type="checkbox" data-act="br" data-s="'+s+'"'+(ps.br?' checked':'')+(mine&&live?'':' disabled')+'> Armată pictată (+10 VP)</label>';

  var _info=h;h='';
  /* primară */
  var pn=primOf(s),pr=PRI[pn];
  h+='<h3>Misiune primară: '+esc(pn)+'</h3><div class="mis">'+(pr.a?'<div class="act"><b>Cum funcționează</b><span>'+esc(pr.a)+'</span></div>':'')+pr.r.map(function(line,i){
    var L=parseLine(line),now=live&&started&&((L.w==="F"&&ended)||(L.w!=="F"&&!ended&&(a===s||L.any)&&r>=L.min&&r<=L.max)),ok=mine&&now&&!(capP.t||(L.w!=="F"&&capP.r));
    return '<div class="ln mln'+(now?' now':'')+'"><div class="mln-h"><span class="tag mtag">'+tag(L)+'</span>'+(now?'<span class="mln-now">Acum</span>':'')+'</div><div class="mln-t">'+esc(L.text)+'</div><div class="vpb">'+L.v.map(function(v){return B("pv",s,'+'+v+' VP',' data-i="'+i+'" data-v="'+v+'"',!ok)}).join("")+'</div></div>';
  }).join("")+'</div>'+misGlossHtml();

  var _pri=h;h='';
  /* secundare */
  h+='<h3>Misiuni secundare'+(ps.mode&&started?' ('+(ps.mode==="T"?"Tactical":"Fixed")+')':'')+'</h3>'+(M.atk&&started?'<div class="legend">Pachetul de secundare al '+(M.atk===s?'Atacatorului':'Defender-ului')+' (cărțile sunt identice în ambele pachete).</div>':'');
  if(!started){
    var okFix=fdOk&&(ps.mode==="T"||(ps.mode==="F"&&ps.fixed.length===2));
    if(mine&&live&&!ps.ready){
      h+='<div class="legend">Alege tipul de secundare înainte de start.</div><select data-act="mode" data-s="'+s+'"><option value=""'+(ps.mode?'':' selected')+'>Alege…</option><option value="T"'+(ps.mode==="T"?" selected":"")+'>Tactical (tragi cărți)</option><option value="F"'+(ps.mode==="F"?" selected":"")+'>Fixed (2 cărți fixe)</option></select>';
      if(ps.mode==="F")h+='<div class="vpb">'+SEC.filter(function(c){return c.fx}).map(function(c){return '<label class="opt"><input type="checkbox" data-act="fix" data-s="'+s+'" data-n="'+esc(c.n)+'"'+(ps.fixed.indexOf(c.n)>=0?' checked':'')+'> '+esc(c.n)+'</label>'}).join("")+'</div><div class="legend">Alege exact 2 cărți Fixed.</div>';
      h+='<div class="vpb">'+B("ready",s,"Confirmă alegerea",'',!okFix)+'</div>'+(fdOk?'':'<div class="legend">Ca să confirmi, ai nevoie de un Force Disposition permis de detașamentele tale.</div>');
    }else{
      h+=ps.ready?'<div class="info">Alegere confirmată: <b>'+(ps.mode==="T"?"Tactical":"Fixed – "+esc(ps.fixed.join(", ")))+'</b></div>':'<div class="info">Încă nu a ales.</div>';
      if(ps.ready&&mine&&live)h+='<div class="vpb">'+B("unready",s,"Schimbă alegerea","",false,"ghost")+'</div>';
    }
  }else if(ps.mode==="F"){
    h+=ps.fixed.map(function(n){
      var c=cardOf(n),used=fixedSum(ps,n);
      return '<div class="mis">'+cardHtml(c)+'<div class="legend">Acumulat: '+used+' / 20 VP (Fixed nu se aruncă)</div><div class="vpb">'+SECV[n].f.map(function(v){return B("sv",s,'+'+v+' VP',' data-n="'+esc(n)+'" data-v="'+v+'"',!(mine&&live&&started&&used+v<=20&&!capS.t&&!capS.r))}).join("")+'</div></div>';
    }).join("")||'<div class="legend">Nicio carte Fixed aleasă.</div>';
  }else{
    var deck=deckOf(ps),canDraw=mine&&live&&started&&!ended&&a===s&&ps.drawT!==M.turn&&deck.length>0;
    var why=!started?"Alege mai întâi cine începe.":ended?"Bătălia s-a încheiat.":a!==s?"Tragi doar la începutul propriei ture.":ps.drawT===M.turn?"Ai tras deja în tura aceasta.":deck.length?"":"Pachetul e gol.";
    h+='<div class="vpb">'+B("draw",s,"Trage 2 cărți (faza Command)","",!canDraw)+'</div><div class="legend">'+why+' Pachet: '+deck.length+' cărți.</div>';
    h+=ps.hand.map(function(n){
      var c=cardOf(n),w=WD[n],myT=mine&&live&&started&&!ended&&a===s;
      var canW=w&&myT&&ps.fresh.indexOf(n)>=0&&ps.drawT===M.turn&&(!w.o||ps.hand.indexOf(w.o)>=0)&&(!w.r1||r===1);
      return '<div class="mis">'+cardHtml(c)+'<div class="vpb">'+SECV[n].t.map(function(v){return B("sv",s,'+'+v+' VP îndeplinită',' data-n="'+esc(n)+'" data-v="'+v+'"',!(mine&&live&&started&&!capS.t&&!capS.r))}).join("")
        +B("toss",s,"Aruncă (+1 CP)",' data-n="'+esc(n)+'"',!myT,"ghost")
        +B("mull",s,"Re-trage (1 CP, o dată)",' data-n="'+esc(n)+'"',!(myT&&ps.drawT===M.turn&&!ps.rd&&cp>=1),"ghost")
        +(w?B("wd",s,"Re-trage („când e trasă”)",' data-n="'+esc(n)+'"',!canW,"ghost"):'')+'</div></div>';
    }).join("")||'<div class="legend">Nicio carte activă.</div>';
  }

  if(started)h+=misGlossHtml();
  var _sec=h;h='';
  h+='<details data-k="log'+s+'"'+(openS["log"+s]?' open':'')+'><summary>Istoric ('+(ps.log.length+(M.cpAuto||[]).filter(function(e){return e.s===s}).length)+')</summary>'+(ps.log.concat((M.cpAuto||[]).filter(function(e){return e.s===s}).map(function(e){return {k:"cp",v:e.v,l:e.l,r:e.r,auto:true}}))).map(function(e,i){
    return '<div class="lg">R'+e.r+' · '+(e.k==="cp"?"CP":e.k==="pri"?"Primar":"Secundar")+' '+(e.v>0?"+":"")+e.v+' · '+esc(e.l)+(App.isAdmin&&live&&!e.auto?' '+B("rm",s,"×",' data-i="'+i+'"',false,"ghost"):e.auto?' <small>(automat)</small>':'')+'</div>';
  }).reverse().join("")+'</details></section>';
  SIDE_PARTS[s]={info:_info.replace(/^<section class="side">/,''),pri:_pri,sec:_sec,log:h.replace(/<\/section>$/,'')};
  return _info+_pri+_sec+h;
}

function cpMissionScoreButtons(record,s,enabled){
 var m=record&&record.mission;if(!m)return '';
 var out='<div class="cp-mission-inline"><h4>Primary Objectives</h4>';
 var lines=Array.isArray(m.scoring)?m.scoring:[];
 if(lines.length){out+='<ul>';lines.forEach(function(line,i){
  var safe=String(line||''),nums=[],rx=/(\d+)\s*VP\b/gi,match;
  while((match=rx.exec(safe))!==null)nums.push(+match[1]);
  out+='<li><span>'+esc(safe)+'</span><div class="cp-mission-awards">'+(nums.length?nums.map(function(n){return enabled?'<button type="button" data-act="cpvp" data-s="'+s+'" data-v="'+n+'" data-n="'+esc(safe.replace(/"/g,'&quot;'))+'">+'+n+' VP</button>':'<span>+'+n+' VP</span>'}).join(''):(enabled?'<button type="button" data-act="cpvp" data-s="'+s+'" data-v="1" data-n="'+esc(safe.replace(/"/g,'&quot;'))+'">+1 VP</button>':''))+'</div></li>';
 });out+='</ul>';}else out+='<p class="legend">Nu există condiții Primary structurate pentru această patrulă. Poți introduce punctajul manual.</p>';
 out+='</div>';
 var secondaries=cpArmProfiles(record,'Secondary Objective');
 if(secondaries.length){out+='<div class="cp-mission-inline cp-secondary"><h4>Secondary Objectives</h4><ul>'+secondaries.map(function(x){var c=x.characteristics||{},desc=c.Description||c.Effect||c.Rule||Object.keys(c).map(function(k){return k+': '+c[k]}).join(' · ');var isAct=cpActiveSec(record,PS(s))===x;return '<li'+(isAct?' class="is-active"':'')+'><b>'+esc(x.name)+'</b>'+(c.Type?' <small>'+esc(c.Type)+'</small>':'')+(isAct?' <span class="cpx-obj-tag">activă</span>':'')+'<p>'+esc(desc)+'</p></li>'}).join('')+'</ul></div>';}
 else out+='<div class="cp-mission-inline cp-secondary"><h4>Secondary Objectives</h4><p class="legend">Nu există Secondary Objectives specifice în catalog pentru această patrulă. Poți înregistra manual punctele dacă regulile folosite la masă permit.</p></div>';
 if(record.status&&(record.status.indexOf('partial')>=0||record.status.indexOf('incomplete')>=0))out+='<p class="cp-status">Unele condiții sau fișe ale acestei patrule sunt încă în curs de verificare.</p>';
 return out;
}
function cpSideGameHtml(s){var ps=PS(s),pl=P(s),mine=own(s),live=M.status==="active",started=M.first!=null,ended=M.turn>=10,patrol=cpPatrolFor(s),cp=cpOf(ps,s),score=(ps.log||[]).filter(function(e){return e.k==="cpvp"}).reduce(function(a,e){return a+e.v},0),h='<section class="side"><h2>'+esc(dn(pl.name))+(App.me===M[s]?' <small>(tu)</small>':'')+'</h2><div class="info">'+esc(patrol?patrol.name:"Combat Patrol neales")+' · '+(cpEditionFor(s)||"?")+'th Edition</div><div class="board"><div class="bt"><span>Mission VP</span><b>'+score+'</b></div><div><span>Battle Round</span><b>'+rd()+'/5</b></div></div><div class="cpbox'+(mine&&live?'':' ro')+'">'+(mine&&live?B("cp",s,"−",' data-v="-1" aria-label="Scade CP"',cp<=0):'')+'<div class="cpnum"><span>CP</span><b>'+cp+'</b></div>'+(mine&&live?B("cp",s,"+",' data-v="1" aria-label="Adaugă CP"',false):'')+'</div>';
 h+='<div class="cp-score-entry"><input type="text" maxlength="90" placeholder="Obiectiv: Primary / Secondary / Mission Rule" data-cp-reason="'+s+'" '+(!mine||!live||!started||ended?'disabled':'')+'><button type="button" data-act="cpvp" data-s="'+s+'" data-v="1" '+(!mine||!live||!started||ended?'disabled':'')+'>+1 VP</button><button type="button" class="ghost" data-act="cpvp" data-s="'+s+'" data-v="-1" '+(!mine||!live||!started||ended||score<=0?'disabled':'')+'>−1 VP</button></div>';
 h+='<div class="legend">Înregistrează separat VP pentru Primary, Secondary și reguli de misiune. Fiecare apăsare este salvată în jurnal cu runda curentă.</div>';
 if(patrol){var rec=cpRecordFor(s),chosen=cpSelectedEnhancement(s,rec);h+='<div class="cp-mission-summary"><b>Misiune · '+esc(rec&&rec.mission?rec.mission.name:patrol.name)+'</b><p class="legend">'+esc(rec&&rec.mission&&rec.mission.summary||"Misiunea patrulei selectate.")+'</p>'+cpMissionScoreButtons(rec,s,mine&&live&&started&&!ended)+'</div>';if(patrol.fallback)h+='<p class="legend">Fallback automat: nu există date native 11th pentru această facțiune; este folosită cea mai nouă patrulă disponibilă din 10th.</p>';if(chosen)h+='<div class="cp-mission-summary"><b>Enhancement ales · '+esc(chosen.name)+'</b><p>'+esc((chosen.characteristics||{}).Restriction||'')+'</p><p>'+esc((chosen.characteristics||{}).Effect||'')+'</p></div>';}
 h+='<details><summary>Istoric ('+(ps.log.length+(M.cpAuto||[]).filter(function(e){return e.s===s}).length)+')</summary>'+(ps.log.concat((M.cpAuto||[]).filter(function(e){return e.s===s}).map(function(e){return{k:"cp",v:e.v,l:e.l,r:e.r}}))).map(function(e){return'<div class="lg">R'+e.r+' · '+(e.k==="cp"?"CP":e.k==="cpvp"?"Mission VP":"")+' '+(e.v>0?"+":"")+e.v+' · '+esc(e.l)+'</div>'}).reverse().join("")+'</details></section>';return h}

function fmtT(ms){
  var s=Math.max(0,Math.floor(ms/1000)),h=Math.floor(s/3600),m=Math.floor(s%3600/60),x=s%60;
  return (h?h+":"+(m<10?"0":""):"")+m+":"+(x<10?"0":"")+x;
}
function cumul(ps){
  var out=[],t=0;
  for(var r=1;r<=5;r++){t+=Math.min(15,Math.max(0,roundVP(ps,"pri",r)))+Math.min(15,Math.max(0,roundVP(ps,"sec",r)));out.push(t)}
  out.push(totalPS(ps));
  return out;
}
function chart(ca,cb){
  var W=320,H=150,px=30,py=14,mx=Math.max(10,Math.max.apply(null,ca.concat(cb))),L=["R1","R2","R3","R4","R5","Final"];
  function X(i){return px+i*(W-px-12)/5}
  function Y(v){return H-22-(v/mx)*(H-22-py)}
  function line(c,col){return '<polyline fill="none" stroke-width="3" style="stroke:'+col+'" points="'+c.map(function(v,i){return X(i)+","+Y(v)}).join(" ")+'"/>'+c.map(function(v,i){return '<circle cx="'+X(i)+'" cy="'+Y(v)+'" r="3.5" style="fill:'+col+'"/>'}).join("")}
  return '<svg class="chart" viewBox="0 0 '+W+' '+H+'" role="img" aria-label="VP cumulat pe runde"><line x1="'+px+'" y1="'+Y(0)+'" x2="'+(W-12)+'" y2="'+Y(0)+'" style="stroke:var(--line)"/>'
    +L.map(function(l,i){return '<text x="'+X(i)+'" y="'+(H-6)+'" text-anchor="middle" font-size="11" style="fill:var(--muted)">'+l+'</text>'}).join("")
    +'<text x="2" y="'+(py+4)+'" font-size="11" style="fill:var(--muted)">'+mx+'</text>'+line(ca,"var(--brass)")+line(cb,"var(--blood)")+'</svg>';
}
function summaryHtml(){
  var m=M,na=esc(dn(m.pa.name)),nb=esc(dn(m.pb.name));
  if(isCPMatch(m)){
    function csum(ps){return (ps.log||[]).filter(function(e){return e.k==="cpvp"}).reduce(function(a,e){return a+e.v},0)}
    return '<section class="summ"><h2>Combat Patrol · Rezumat</h2><div class="tblw"><table class="tbl"><tr><th>Jucător</th><th>Combat Patrol</th><th>Mission VP</th><th>CP</th></tr><tr><td>'+na+'</td><td>'+esc(cpPatrolFor("a")?cpPatrolFor("a").name:"—")+'</td><td>'+csum(m.sa)+'</td><td>'+cpOf(m.sa,"a")+'</td></tr><tr><td>'+nb+'</td><td>'+esc(cpPatrolFor("b")?cpPatrolFor("b").name:"—")+'</td><td>'+csum(m.sb)+'</td><td>'+cpOf(m.sb,"b")+'</td></tr></table></div></section>';
  }
  var h='<section class="summ"><h2>Rezumat</h2>'+chart(cumul(m.sa),cumul(m.sb))+'<div class="legend"><span style="color:var(--brass)">■</span> '+na+' · <span style="color:var(--blood)">■</span> '+nb+' · VP cumulat pe runde</div>';
  h+='<div class="tblw"><table class="tbl"><tr><th></th><th>Jucător</th>'+[1,2,3,4,5].map(function(i){return '<th>R'+i+'</th>'}).join("")+'<th>F</th><th>+10</th><th>Total</th></tr>';
  ["a","b"].forEach(function(s){
    var ps=m["s"+s],fin=ps.log.reduce(function(a,e){return a+(e.f?e.v:0)},0);
    h+='<tr><td>'+(m.atk?(m.atk===s?"A":"D"):"")+'</td><td>'+esc(dn(m["p"+s].name))+'</td>'+[1,2,3,4,5].map(function(i){return '<td>'+(Math.min(15,Math.max(0,roundVP(ps,"pri",i)))+Math.min(15,Math.max(0,roundVP(ps,"sec",i))))+'</td>'}).join("")+'<td>'+fin+'</td><td>'+(ps.br?10:0)+'</td><td><b>'+totalPS(ps)+'</b></td></tr>';
  });
  h+='</table></div>';
  ["a","b"].forEach(function(s){
    var ps=m["s"+s],gain=0,spent=0;
    ps.log.forEach(function(e){if(e.k==="cp"){if(e.v>0)gain+=e.v;else spent-=e.v}});(m.cpAuto||[]).forEach(function(e){if(e.s===s){if(e.v>0)gain+=e.v;else spent-=e.v}});
    var top=ps.log.filter(function(e){return e.k!=="cp"&&e.v>0}).sort(function(x,y){return y.v-x.v}).slice(0,3);
    h+='<div class="info"><b>'+esc(dn(m["p"+s].name))+'</b> · Primar '+sums(ps,"pri")+' · Secundar '+sums(ps,"sec")+' · CP câștigat '+gain+', folosit '+spent+(m.tt&&m.tt[s]?' · timp jucat '+fmtT(m.tt[s]):'')
      +(top.length?'<div class="wev">Cele mai mari punctaje: '+top.map(function(e){return '+'+e.v+' '+(e.k==="pri"?"Primar":"Secundar")+' (R'+e.r+')'}).join(", ")+'</div>':'')+'</div>';
  });
  if(m.atk)h+='<div class="info">Atacator: <b>'+esc(dn(m["p"+m.atk].name))+'</b> · Defender: <b>'+esc(dn(m["p"+(m.atk==="a"?"b":"a")].name))+'</b></div>';
  return h+'</section>';
}

function campaignOrderTypeLabel(t){return t==="buff"?"BUFF":t==="debuff"?"DEBUFF":"MIXED"}
function campaignOrderAllianceLabel(value){return ({liberators:"Liberators",oppressors:"Oppressors",raiders:"Raiders"})[String(value||"").toLowerCase()]||String(value||"").trim()}
function campaignOrderAlliance(side){
 var player=side==="a"?M.pa:M.pb,ctx=M&&M.campaignContext||{},cp=ctx.campaignPlayers&&ctx.campaignPlayers[side],alliance=(cp&&cp.alliance)||(player&&player.alliance)||"";
 if(!alliance&&Array.isArray(ctx.players)){var found=ctx.players.filter(function(x){return x.id===(player&&player.name)} )[0];alliance=found&&found.alliance||""}
 return campaignOrderAllianceLabel(alliance)
}
function campaignOrdersHtml(){
 if(!M||M.type!=="campaign")return "";
 var orders=M.campaignOrders||{},round=rd(),editorOpen=campaignOrdersEditorOpen||!M.campaignOrdersConfigured,h='<section class="campaign-match-upgrades campaign-orders-panel"><div class="campaign-match-upgrades-head"><div><b>DOMINATUS · WARMASTER ORDERS</b><h3>Orders</h3><p>Fiecare ordin afectează doar jucătorul desemnat și numai în Battle Round-ul selectat.</p></div></div>';
 ["a","b"].forEach(function(side){
  var player=side==="a"?M.pa:M.pb,name=player&&player.name?player.name:(side==="a"?M.a:M.b),alliance=campaignOrderAlliance(side),o=orders[side],item=o&&jhOrderById(o.orderId),label=alliance||"";
  h+='<div class="campaign-order-player"><div class="campaign-order-player-head"><strong>'+esc(name||'—')+'</strong>'+(label?'<span>'+esc(label)+'</span>':'')+'</div>';
  h+='<div class="campaign-order-current">'+(item?'<span class="campaign-order-type '+esc(item.type)+'">'+campaignOrderTypeLabel(item.type)+'</span><b>'+esc(item.name)+'</b><p>'+esc(item.effect)+'</p><small class="campaign-order-state">'+(Number(o.round)===round?'ACTIVE NOW':Number(o.round)<round?'COMPLETED':'UPCOMING')+' · BATTLE ROUND '+esc(o.round)+' · '+esc(campaignOrderTimingLabel(o.timing||'round-start'))+'</small>':'<span class="campaign-order-none">No Order assigned</span>')+'</div>';
  if(App.isAdmin&&!M.first&&M.status==="active"&&editorOpen){
   h+='<div class="campaign-order-editor"><div class="campaign-order-editor-title">Assign Order to '+esc(name||'player')+(label?' · '+esc(label):'')+'</div><div class="campaign-order-round"><label>Active Battle Round<select data-order-round="'+side+'">'+[1,2,3,4,5].map(function(n){return '<option value="'+n+'" '+(Number(o&&o.round||1)===n?'selected':'')+'>Battle Round '+n+'</option>'}).join('')+'</select></label></div>'+'<div class="campaign-order-timing"><label>Apply Order During<select data-order-timing="'+side+'">'+[['round-start','Start of Battle Round'],['command','Command Phase'],['movement','Movement Phase'],['shooting','Shooting Phase'],['charge','Charge Phase'],['fight','Fight Phase'],['round-end','End of Battle Round']].map(function(t){return '<option value="'+t[0]+'" '+((o&&o.timing||'round-start')===t[0]?'selected':'')+'>'+t[1]+'</option>'}).join('')+'</select></label></div>';
   h+='<div class="campaign-order-catalog"><label class="campaign-order-choice campaign-order-none-choice '+(!item?'selected':'')+'"><input type="radio" name="campaign-order-'+side+'" data-order-id="'+side+'" value="" '+(!item?'checked':'')+'><span><b>No Order</b><small>Acest jucător nu primește niciun efect în acest meci.</small></span></label>';
   ["buff","debuff","mixed"].forEach(function(type){var items=JH_ORDERS.filter(function(x){return x.type===type});h+='<div class="campaign-order-category '+type+'"><div class="campaign-order-category-title">'+campaignOrderTypeLabel(type)+'</div><div class="campaign-order-options">'+items.map(function(x){return '<label class="campaign-order-choice '+type+' '+(item&&item.id===x.id?'selected':'')+'"><input type="radio" name="campaign-order-'+side+'" data-order-id="'+side+'" value="'+esc(x.id)+'" '+(item&&item.id===x.id?'checked':'')+'><span class="campaign-order-choice-content"><span class="campaign-order-choice-top"><b>'+esc(x.name)+'</b><em class="campaign-order-type '+type+'">'+campaignOrderTypeLabel(type)+'</em></span><small class="campaign-order-effect-label">EFFECT</small><span class="campaign-order-effect">'+esc(x.effect)+'</span><small class="campaign-order-duration">Duration: selected Battle Round only</small></span></label>'}).join('')+'</div></div>'});
   h+='</div></div>';
  }
  h+='</div>';
 });
 if(App.isAdmin&&!M.first&&M.status==="active")h+=editorOpen?'<button class="sm campaign-orders-save" data-act="campaign-orders-save">Save Orders</button>':(M.campaignOrdersConfigured?'<button class="sm campaign-orders-edit" data-act="campaign-orders-edit">Edit Orders</button>':'');
 return h+'</section>';
}
function saveCampaignOrders(){
 if(!M||M.type!=="campaign"||!App.isAdmin||M.first!=null)return;
 var out={};["a","b"].forEach(function(side){var chosen=document.querySelector('input[name="campaign-order-'+side+'"]:checked'),id=chosen?chosen.value:"";if(!id)return;var item=jhOrderById(id),round=document.querySelector('[data-order-round="'+side+'"]');if(!item)throw new Error("Order invalid pentru "+dn(side==="a"?M.pa.name:M.pb.name)+".");var timing=document.querySelector('[data-order-timing="'+side+'"]');out[side]={orderId:id,round:Number(round&&round.value||1),timing:timing&&timing.value||'round-start'}});
 App.db.collection("matches").doc(mid).update({campaignOrders:out,campaignOrdersConfigured:true}).then(function(){campaignOrdersEditorOpen=false;render()}).catch(fail)
}

function campaignOrderTimingLabel(t){return ({'round-start':'Start of Battle Round','command':'Command Phase','movement':'Movement Phase','shooting':'Shooting Phase','charge':'Charge Phase','fight':'Fight Phase','round-end':'End of Battle Round'})[t]||'Start of Battle Round'}
function campaignOrdersForMatch(){if(!M||M.type!=='campaign')return[];var all=M.campaignOrders||{},out=[];['a','b'].forEach(function(side){var player=side==='a'?M.pa:M.pb,o=all[side],item=o&&jhOrderById(o.orderId);if(item)out.push({side:side,player:player&&player.name||'',alliance:campaignOrderAlliance(side),item:item,round:Number(o.round||1),timing:o.timing||'round-start'})});return out}
function campaignOrderStatus(o){var r=rd();if(!M||M.first==null)return 'UPCOMING';if(M.status==='done'||M.status==='cancelled'||M.turn>=10)return 'COMPLETED';if(r>o.round)return 'COMPLETED';if(r<o.round)return 'UPCOMING';return 'ACTIVE THIS ROUND'}
function campaignOrdersModalHtml(){var list=campaignOrdersForMatch();if(!list.length)return '<div class="orders-modal-empty">No Warmaster Orders assigned to this match.</div>';return list.map(function(o){var status=campaignOrderStatus(o),active=status==='ACTIVE THIS ROUND';return '<article class="orders-modal-card '+esc(o.item.type)+' '+(active?'active':'')+'"><small>'+esc(o.player)+(o.alliance?' · '+esc(o.alliance):'')+'</small><div class="campaign-order-choice-top"><h3>'+esc(o.item.name)+'</h3><em class="campaign-order-type '+esc(o.item.type)+'">'+campaignOrderTypeLabel(o.item.type)+'</em></div><p>'+esc(o.item.effect)+'</p><div class="orders-modal-meta"><span>Battle Round '+o.round+'</span><span>'+esc(campaignOrderTimingLabel(o.timing))+'</span><span>'+status+'</span></div>'+(active?'<div class="campaign-order-state">✦ CHECK THIS ORDER NOW · APPLY DURING '+esc(campaignOrderTimingLabel(o.timing).toUpperCase())+'</div>':'')+'</article>'}).join('')}
function refreshCampaignOrdersModal(){var body=$('campaignOrdersModalBody');if(body)body.innerHTML=campaignOrdersModalHtml()}

/* Agenda în română: condițiile Agenda Achieved („any” = oricare, „all” = toate), pregătirea, definițiile și acțiunile Primary Mission. */
function AG_ACH_HTML(list,E){return (list||[]).map(function(q){var any=q.any||[],all=q.all||[];return '<li>'+(any.length?any.map(E).join(' <i>sau</i> '):'')+(all.length?(any.length?' · ':'')+all.map(E).join(' <i>și</i> '):'')+'</li>'}).join('')}
function AG_HOW_HTML(pm,E){pm=pm||{};var h='';
 if(pm.setup)h+='<p><b>Pregătire:</b> '+E(pm.setup)+'</p>';
 if(pm.definition)h+='<p><b>Definiție:</b> '+E(pm.definition)+'</p>';
 if(pm.scoringNote)h+='<p><b>Notă:</b> '+E(pm.scoringNote)+'</p>';
 (pm.actions||[]).forEach(function(a){h+='<div class="ag-action"><b>Acțiune · '+E(a.name||'')+'</b><ul>'+(a.starts?'<li><span>Începe:</span> '+E(a.starts)+'</li>':'')+(a.units?'<li><span>Cine:</span> '+E(a.units)+'</li>':'')+(a.limit?'<li><span>Limită:</span> '+E(a.limit)+'</li>':'')+(a.completes?'<li><span>Se completează:</span> '+E(a.completes)+'</li>':'')+(a.effect?'<li><span>Efect:</span> '+E(a.effect)+'</li>':'')+'</ul></div>'});
 return h?'<details class="ag-how"><summary>Cum se joacă Agenda</summary>'+h+'</details>':'';}
function AG_VP_TAG(q){return (q.per?' / '+({objective:'obiectiv',marker:'marker','terrain area':'terrain area'}[q.per]||q.per):'')+(q.cumulative?' · cumulativ':'')+(q.bannerMultiplier?' · ×'+q.bannerMultiplier+' cu banner':'')}
function campaignAgendaFor(side){var c=M&&M.campaignContext,p=c&&c.campaignPlayers&&c.campaignPlayers[side];return p&&p.agenda||null}
function campaignPrimaryHtml(side,setup){
 var agenda=campaignAgendaFor(side),scoring=agenda&&agenda.primaryMission&&agenda.primaryMission.scoring||[],mine=own(side),started=M.first!=null,live=M.status==="active",current=actS();
 if(!agenda)return '<div class="mis"><b>Primary Mission</b><p class="legend">Chapter Approved / fără Agenda.</p></div>';
 var h='<div class="mis campaign-primary-score"><b>'+esc(agenda.name)+' · Primary Mission</b>';
 if(agenda.lore)h+='<p class="campaign-primary-lore">'+esc(agenda.lore)+'</p>';
 h+='<ul>';
 scoring.forEach(function(rule,i){var vp=Number(rule.vp)||0,can=!setup&&mine&&live&&started&&current===side&&vp>0;h+='<li><span class="tag">'+esc(rule.when||'Moment de scoring')+'</span> '+esc(rule.condition)+' <b>('+vp+' VP'+esc(AG_VP_TAG(rule))+')</b>'+(can?'<div class="vpb">'+B('campaignPv',side,'+'+vp+' VP',' data-i="'+i+'" data-v="'+vp+'"')+'</div>':'')+'</li>'});
 h+='</ul>'+((agenda.agendaAchieved||[]).length?'<div class="campaign-achieved"><b>Agenda Achieved</b><ul>'+AG_ACH_HTML(agenda.agendaAchieved,esc)+'</ul></div>':'')+AG_HOW_HTML(agenda.primaryMission,esc)+'<div class="legend">Punctele se înregistrează în scorul Primar al meciului. Respectă momentul de scoring indicat de Agenda.</div></div>';return h;
}
function campaignMissionHtml(agenda){
 if(!agenda)return '<p class="legend">Chapter Approved / fără Agenda.</p>';
 var achieved=agenda.agendaAchieved||[];
 return '<div class="campaign-agenda"><h4>'+esc(agenda.name)+'</h4>'+(agenda.lore?'<p>'+esc(agenda.lore)+'</p>':'')+
 (achieved.length?'<div class="campaign-achieved"><b>Agenda Achieved</b><ul>'+AG_ACH_HTML(achieved,esc)+'</ul></div>':'')+'</div>';
}
function campaignMatchHtml(m,brief){
 var campaignStyle='<style>.campaign-match-panel{margin:18px 0;padding:18px;border:1px solid var(--line,#66553a);border-radius:16px;background:rgba(45,35,25,.32)}.campaign-match-title,.campaign-player-head{display:flex;justify-content:space-between;align-items:center;gap:12px}.campaign-match-title h2{margin:5px 0}.campaign-kicker{letter-spacing:.18em;color:var(--brass,#c5a15a);font-size:11px;font-weight:700}.campaign-location-lore,.campaign-player p,.campaign-briefing-card p{color:var(--muted,#aaa)}.campaign-warzone,.campaign-location-bonus,.campaign-briefings,.campaign-players-grid{margin-top:14px}.campaign-briefing-grid,.campaign-players-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px}.campaign-briefing-card,.campaign-player{padding:14px;border:1px solid var(--line,#66553a);border-radius:12px}.campaign-agenda{margin-top:12px;padding-top:10px;border-top:1px solid rgba(190,160,100,.25)}.campaign-agenda h4{margin:4px 0}.campaign-primary,.campaign-achieved,.campaign-upgrades{margin-top:10px}.campaign-primary ul,.campaign-achieved ul,.campaign-warzone ul{padding-left:20px}.campaign-report-action{margin-top:14px}.campaign-report-action small{display:block;color:var(--muted,#aaa)}</style>';
 var c=m.campaignContext;if(!c)return '<section class="campaign-match-panel"><b>Dominatus Campaign Match</b><p class="legend">Detaliile campaniei nu sunt disponibile în acest document. Deschide campania pentru informații.</p><a class="button" href="dominatus.html?id='+encodeURIComponent(m.campaignId||"")+'">Deschide campania</a></section>';
 var loc=c.campaignLocation||{},players=c.campaignPlayers||{},mine=App.me===m.a?"a":App.me===m.b?"b":null,phase=c.campaignPhase||m.campaignPhase||1;
 function playerCard(side){
  var p=players[side]||{},up=p.upgrades||[];
  return '<article class="campaign-player"><div class="campaign-player-head"><b>'+esc(p.id||m[side])+'</b><span>'+esc(p.alliance||"")+'</span></div><small>Force Disposition: '+esc(fdLabel(p.forceDisposition))+'</small>'+campaignMissionHtml(p.agenda)+
  (up.length?'<div class="campaign-upgrades"><b>Campaign Upgrades</b>'+up.map(function(u){return '<div><strong>'+esc(u.name)+'</strong> · '+esc(u.type)+(u.unit?' · '+esc(u.unit):'')+(u.effect?'<p>'+esc(u.effect)+'</p>':'')+'</div>'}).join('')+'</div>':'<p class="legend">Niciun Upgrade înregistrat pentru acest jucător.</p>')+'</article>';
 }
 var achievedControl=mine?'<label class="campaign-achieved-check"><input type="checkbox" id="campaignAgendaAchieved"> Am îndeplinit condiția Agenda Achieved pentru Agenda mea.</label>':'';
 var submitted=!!((m.campaignReportSubmitted||{})[App.me]);
 var reportButton=m.status==="done"&&mine?(submitted?'<div class="campaign-report-action"><b>Raport trimis · Așteaptă validarea Warmaster-ului</b></div>':'<div class="campaign-report-action"><button type="button" class="primary" data-act="campaignReport">Trimite raportul către Warmaster</button><small>Trimite scorul final și confirmarea Agenda Achieved în arhiva campaniei.</small></div>'):'';
 var rules=(loc.warZoneRules||[]).map(function(r){return '<li><b>'+esc(r.name)+'</b> — '+esc(r.summary)+'</li>'}).join('');
 var allianceLabels={liberators:'Liberators',oppressors:'Oppressors',raiders:'Raiders'};
 var briefs=(c.campaignBriefings||[]).map(function(b){return '<article class="campaign-briefing-card"><b>'+esc(allianceLabels[b.alliance]||b.alliance)+'</b><span>Phase '+esc(b.phase||phase)+'</span>'+(b.lore?'<p>'+esc(b.lore)+'</p>':'')+(b.strategicObjective?'<small><strong>Strategic Objective:</strong> '+esc(b.strategicObjective)+'</small>':'')+'</article>'}).join('');
 return campaignStyle+'<section class="campaign-match-panel"><div class="campaign-match-title"><div><span class="campaign-kicker">DOMINATUS · CAMPAIGN OPERATIONS</span><h2>'+esc(c.campaignName||m.campaignName||"Campaign")+'</h2><p>Phase '+esc(phase)+' · Round '+esc(c.campaignRound||m.campaignRound||1)+' · '+esc(loc.name||"Theatre of War")+'</p></div><a href="dominatus.html?id='+encodeURIComponent(m.campaignId)+'">Campaign HQ ↗</a></div>'+
 (loc.lore?'<p class="campaign-location-lore">'+esc(loc.lore)+'</p>':'')+
 (loc.bonus&&loc.bonus.name?'<div class="campaign-location-bonus"><b>'+esc(loc.bonus.name)+'</b> · '+esc(loc.bonus.summary||"")+'</div>':'')+
 (rules?'<div class="campaign-warzone"><b>War Zone Rules</b><ul>'+rules+'</ul></div>':'')+
 '<div class="campaign-briefings"><b>Alliance Briefings</b><div class="campaign-briefing-grid">'+briefs+'</div></div>'+(brief?'':'<div class="campaign-players-grid">'+playerCard("a")+playerCard("b")+'</div>'+achievedControl+reportButton)+'</section>';
}

async function submitCampaignReport(){
 if(!M||!M.campaignId||!M.campaignBattleId)return;
 var side=App.me===M.a?"a":App.me===M.b?"b":null;if(!side){alert("Doar participanții pot trimite raportul.");return}
 if(M.status!=="done"){alert("Raportul poate fi trimis după confirmarea scorului final.");return}
 var ref=App.db.collection("dominatusCampaigns").doc(M.campaignId).collection("reports").doc(M.campaignBattleId+"_"+App.me);
 try{
  var old=await ref.get();if(old.exists){alert("Ai trimis deja raportul pentru acest meci.");return}
  var own=side==="a"?(M.fta||0):(M.ftb||0),opp=side==="a"?(M.ftb||0):(M.fta||0),winner=M.winner==="draw"?"draw":M[M.winner];
  var achieved=!!(document.getElementById("campaignAgendaAchieved")||{}).checked;
  await ref.set({battleId:M.campaignBattleId,matchId:mid,playerId:App.me,playerA:M.a,playerB:M.b,opponent:side==="a"?M.b:M.a,winner:winner,score:own,opponentScore:opp,agendaAchieved:achieved,notes:"Raport generat din Campaign Match.",status:"pending",submittedAt:firebase.firestore.FieldValue.serverTimestamp()});
  var flags=Object.assign({},M.campaignReportSubmitted||{});flags[App.me]=true;await App.db.collection("matches").doc(mid).update({campaignReportSubmitted:flags});
  alert("Raport trimis către Warmaster pentru validare.");
 }catch(e){fail(e)}
}

/* ---------- Combat Patrol în joc: tablă de scor fixă, taburi, bară de acțiuni ---------- */
var cpTab="",cpView=null;
function cpViewSide(){var o=cpOwnSide();return cpView||o||"a"}
function cpCanSwitch(){var o=cpOwnSide();return App.isAdmin||!o}
function cpRoundVP(ps,r){return (ps.log||[]).reduce(function(a,e){return a+(e.k==="cpvp"&&e.r===r?e.v:0)},0)}
function cpRoundsHtml(ps){var cur=M.turn>=10?6:rd();return '<div class="cpx-rounds">'+[1,2,3,4,5].map(function(r){return '<span class="'+(r===cur?'cur':'')+'"><small>R'+r+'</small><b>'+cpRoundVP(ps,r)+'</b></span>'}).join("")+'</div>'}
function cpBoardSide(s){var ps=PS(s),act=M.status==="active"&&actS()===s,cp=isCPMatch(M);return '<div class="cpx-p cpx-'+s+(act?' act':'')+'"><span class="cpx-name" role="button" tabindex="0" data-prof="'+esc(M[s])+'">'+(act?'▶ ':'')+(window.JHH?JHH.of(M[s],22,"cpx-her",P(s).army):"")+esc(dn(P(s).name))+(App.me===M[s]?' <small>(tu)</small>':'')+'</span><span class="cpx-vp">'+matchScore(ps)+'<small> VP</small></span><span class="cpx-cp">'+cpOf(ps,s)+' CP'+(cp?'':' · <small>P '+sums(ps,"pri")+' · S '+sums(ps,"sec")+(ps.br?' · +10':'')+'</small>')+'</span>'+(!cp&&M.atk?'<span class="cpx-role">'+(M.atk===s?'Atacator':'Defender')+'</span>':'')+'</div>'}
/* turneu: numărul mesei + runda, și timer-ul rundei pornit de admin (din documentul turneului) */
var TOUR=null,TOUR_SUB=null;
function tourExtra(m){var tb=tableOf(m);return (tb?' · <b>Masa '+tb+'</b>':'')+(m.ri!=null?' · Runda '+(m.ri+1):'')}
function watchTour(){
  if(!M||M.type!=="tournament"||!M.tid||TOUR_SUB===M.tid)return;TOUR_SUB=M.tid;
  App.db.collection("tournaments").doc(M.tid).onSnapshot(function(d){TOUR=d.exists?d.data():null;var c=$("cpxRt");if(c||tourLeft()!==null||(TOUR&&TOUR.fairPlay===false&&document.querySelector(".cpx-fp")))render()},function(){});
}
function tourLeft(){if(!TOUR||!M||M.status==="done"||!TOUR.timer||!TOUR.rounds||TOUR.timer.ri!==M.ri||TOUR.timer.ri!==TOUR.rounds.length-1)return null;return TOUR.timer.end-Date.now()}
function tourTimerHtml(){var l=tourLeft();if(l===null)return "";return '<span class="cpx-rt'+(l<=0?' over':l<15*60000?' warn':'')+'" id="cpxRt" data-end="'+TOUR.timer.end+'">⏱ '+fmtLeftM(l)+'</span>'}
function fmtLeftM(ms){if(ms<=0)return "timp expirat";var s=Math.floor(ms/1000),h=Math.floor(s/3600),mm=Math.floor(s%3600/60),x=s%60;return (h?h+":"+(mm<10?"0":""):"")+mm+":"+(x<10?"0":"")+x}
/* alertă: vibrație + mesaj în pagină (+ notificare de browser dacă aplicația e în fundal și notificările sunt permise) */
function alertMe(title,body,quiet){
  if(!quiet)try{if(navigator.vibrate)navigator.vibrate([180,90,180])}catch(e){}
  if(document.hidden&&"Notification" in window&&Notification.permission==="granted")App.notify(title,body);
  var t=$("jhToast");if(!t){t=document.createElement("div");t.id="jhToast";t.className="jh-toast";t.setAttribute("role","status");document.body.appendChild(t)}
  t.innerHTML='<b>'+esc(title)+'</b> '+esc(body);t.classList.add("on");clearTimeout(alertMe.tm);alertMe.tm=setTimeout(function(){t.classList.remove("on")},4500);
}
function turnAlert(prev){
  if(!prev||!M)return;var me=cpOwnSide();if(!me)return;
  function act(x){if(x.status!=="active"||x.first==null||x.turn>=10)return null;return x.turn%2===0?x.first:(x.first==="a"?"b":"a")}
  if(act(M)===me&&act(prev)!==me&&prev.turn!==M.turn)alertMe("E tura ta","Runda "+rd()+" · "+dn(P(me==="a"?"b":"a").name)+" și-a terminat tura.");
  if(M.status==="confirm"&&prev.status!=="confirm"&&M.pBy&&M.pBy!==me)alertMe("Scor propus",dn(P(M.pBy).name)+" a propus scorul final. Confirmă sau contestă.");
}
/* Stratageme folosite din listă: butonul „Folosește” de pe fiecare stratagemă (Core / Combat Patrol) plătește costul din CP-ul jucătorului.
   Se înregistrează ca intrare CP „Stratagemă: <nume>” în istoricul lui, deci se poate anula din „Ultima … Anulează” în aceeași tură. */
function stratUseState(){
  var s=cpOwnSide();
  if(!M||!s)return {ok:false,why:"Doar jucătorii din meci pot folosi stratageme."};
  if(M.status!=="active"||M.first==null||M.turn>=10)return {ok:false,s:s,why:"Stratagemele se plătesc în timpul bătăliei (după ce s-a ales cine începe)."};
  return {ok:true,s:s};
}
function stratUsedThisTurn(s,name){return (PS(s).log||[]).filter(function(e){return e.k==="cp"&&e.t===M.turn&&e.l===("Stratagemă: "+name).slice(0,60)}).length}
/* de câte ori a folosit jucătorul stratagema în meciul ăsta (toate turele) */
function stratUsedMatch(s,name){var l=("Stratagemă: "+name).slice(0,60);return (PS(s).log||[]).filter(function(e){return e.k==="cp"&&e.l===l}).length}
/* sigiliul de puritate cu contorul pe meciul curent, lângă numele stratagemei */
function stratSeal(card,s,name){
  var nm=card.querySelector("summary strong");if(!nm)return;
  var n=s?stratUsedMatch(s,name):0,seal=card.querySelector(".strat-seal");
  if(!n){if(seal)seal.remove();return}
  if(!seal){seal=document.createElement("span");seal.className="strat-seal";seal.innerHTML='<i aria-hidden="true">✠</i><b></b>';nm.insertAdjacentElement("afterend",seal)}
  var txt="×"+n,b=seal.querySelector("b");
  if(b.textContent!==txt){var grew=b.textContent!=="";b.textContent=txt;seal.title=window.JH_LANG==="en"?"Used "+n+(n===1?" time":" times")+" in this match":(n===1?"Folosită o dată":"Folosită de "+n+" ori")+" în meciul ăsta";
    seal.classList.remove("pop");if(grew||n===1){void seal.offsetWidth;seal.classList.add("pop")}}
}
var STRAT_DECORATING=false,STRAT_OBS=null;
function decorateStrats(){
  var modal=$("coreStratagemModal");if(!modal||!M||STRAT_DECORATING)return;
  STRAT_DECORATING=true;
  try{
    var st=stratUseState(),bal=st.s?cpOf(PS(st.s),st.s):0,info=$("stratCpInfo");
    if(!info){var d=$("stratModalDesc");if(d){info=document.createElement("div");info.id="stratCpInfo";info.className="strat-cp-info";d.parentNode.insertBefore(info,d.nextSibling)}}
    if(info){var ih=st.s?(st.ok?'Ai <b>'+bal+' CP</b> · apasă „Folosește” pe stratagema jucată și CP-ul se scade automat.':esc(st.why)):'';if(info.hidden!==!st.s)info.hidden=!st.s;if(info.innerHTML!==ih)info.innerHTML=ih}
    [].forEach.call(modal.querySelectorAll("details.core-strat-card"),function(card){
      var c=card.querySelector(".core-strat-cp"),m=c&&String(c.textContent).match(/\d+/),cost=m?parseInt(m[0],10):null;
      var nm=card.querySelector("summary strong"),name=nm?nm.textContent.trim():"",b=card.querySelector(".strat-use");
      if(name)stratSeal(card,st.s,name);
      if(!st.ok||cost==null||!name){if(b)b.remove();return}
      if(!b){b=document.createElement("button");b.type="button";b.className="sm strat-use";var sum=card.querySelector("summary");sum.insertBefore(b,sum.querySelector(".core-strat-chevron"))}
      var used=stratUsedThisTurn(st.s,name);
      if(b.getAttribute("data-strat")!==name)b.setAttribute("data-strat",name);if(b.getAttribute("data-cost")!==String(cost))b.setAttribute("data-cost",cost);
      b.disabled=bal<cost;b.title=bal<cost?"CP insuficient: ai "+bal+" CP":"Plătește "+cost+" CP pentru "+name;
      var bt=(used?"✓ ":"")+"Folosește −"+cost+" CP";if(b.textContent!==bt)b.textContent=bt;
      b.classList.toggle("used",!!used);
    });
  }finally{if(STRAT_OBS)STRAT_OBS.takeRecords();STRAT_DECORATING=false}
}
function useStrat(name,cost){
  var st=stratUseState();if(!st.ok){alert(st.why);return}
  var s=st.s,bal=cpOf(PS(s),s);
  if(bal<cost){alertMe("CP insuficient","Ai "+bal+" CP, iar "+name+" costă "+cost+" CP.",true);return}
  mut(s,function(ps){logAdd(ps,"cp",-cost,"Stratagemă: "+name)});
  requestAnimationFrame(function(){try{render()}catch(e){showErr(e)}});
  alertMe("Stratagemă folosită",name+" · −"+cost+" CP · îți rămân "+(bal-cost)+" CP. (Se poate anula cu ↶ din bara de jos.)",true);
  decorateStrats();
}
/* Fair Play: la finalul unui meci de turneu fiecare jucător votează adversarul (fpa = votul lui a, fpb = votul lui b) */
function fairPlayHtml(){
  var s=cpOwnSide();if(!s||M.type!=="tournament"||M.status!=="done"||(TOUR&&TOUR.fairPlay===false))return "";
  var on=!!M["fp"+s],o=s==="a"?"b":"a";
  return '<div class="cpx-fp"><span>🤝 '+esc(dn(P(o).name))+' a fost un adversar fair-play?</span>'+B("fp","",on?"✓ Votat Fair Play":"Votează Fair Play","",false,on?"":"ghost")+'</div>';
}
/* admin: scorul final dintr-un meci jucat pe hârtie */
function paperHtml(){
  if(!App.isAdmin||M.status==="done")return "";
  return '<div class="cpx-paper"><b>Scor de pe hârtie</b><div class="cpt-add"><label class="sub">'+esc(dn(P("a").name))+' <input type="number" id="paperA" min="0" max="200" value="'+matchScore(M.sa)+'"></label><label class="sub">'+esc(dn(P("b").name))+' <input type="number" id="paperB" min="0" max="200" value="'+matchScore(M.sb)+'"></label>'+B("paper","","Salvează scorul final","",false,"ghost")+'</div><div class="legend">Diferența față de scorul din aplicație se adaugă ca „Corecție admin”, iar meciul se încheie cu acest rezultat.</div></div>';
}
function cpBoardHtml(){
  var m=M,a=actS(),mid=m.status!=="active"?(m.status==="done"?"Încheiat":"Se confirmă scorul"):(m.turn>=10?"Bătălia s-a încheiat":"Runda "+rd()+"/5<br><small><span class=\"cpx-turn\">tura lui "+esc(dn(P(a).name))+' · </span><span class="timer" id="tmr" data-ts="'+(m.ts||0)+'"></span></small>');
  mid+=tourTimerHtml();
  var first=cpOwnSide()==="b"?"b":"a",second=first==="a"?"b":"a";
  return '<div class="cpx-board" id="cpxBoard"><button type="button" class="jh-sync" id="jhSync" aria-label="Stare salvare"><i></i><span></span></button><div class="cpx-sides">'+cpBoardSide(first)+'<div class="cpx-mid">'+mid+'</div>'+cpBoardSide(second)+'</div>'
    +'<div class="cpx-tools">'+cpToolsHtml()+'</div></div>';
}
function cpToolsHtml(){
  var h='<button type="button" class="sm ghost" data-act="tool-strat">⚔ Stratageme</button>';
  if(isCPMatch(M))h+='<button type="button" class="sm ghost" data-act="tool-data">▤ Fișe</button>';
  h+='<button type="button" class="sm ghost" data-act="tool-rules">📖 Reguli</button>';
  if(M.deploy)h+='<button type="button" class="sm ghost dep-preview-trigger" data-dep-preview="'+esc(DEPIMG[M.deploy]||"")+'" data-dep-title="'+esc(M.deploy)+'">▦ '+esc(M.deploy)+'</button>';
  if(M.type==="campaign"){var act=campaignOrdersForMatch().filter(function(o){return campaignOrderStatus(o)==="ACTIVE THIS ROUND"}).length;h+='<button type="button" class="sm ghost'+(act?' cpx-alert':'')+'" data-act="tool-orders">✦ Orders'+(act?' · '+act+' activ':'')+'</button>'}
  return h;
}
function cpTabList(){
  var vs=cpViewSide(),own=cpOwnSide(),other=vs==="a"?"b":"a",oppL=own&&vs===own?"Adversar":esc(dn(P(other).name));
  if(isCPMatch(M))return [["score","Scor"],["mission","Misiune"],["opp",oppL],["log","Istoric"]];
  var t=[["pri","Primar"],["sec","Secundare"],["opp",oppL],["log","Istoric"],["info","Detalii"]];
  if(M.type==="campaign")t.push(["camp","Campanie"]);
  return t;
}
function cpTabsHtml(){
  var vs=cpViewSide(),other=vs==="a"?"b":"a",tabs=cpTabList();
  if(!tabs.some(function(t){return t[0]===cpTab}))cpTab=tabs[0][0];
  return '<div class="cpx-tabs" role="tablist">'+tabs.map(function(t){return '<button type="button" role="tab" aria-selected="'+(cpTab===t[0])+'" class="sm'+(cpTab===t[0]?' on':' ghost')+'" data-act="cpTab" data-v="'+t[0]+'">'+t[1]+'</button>'}).join("")
    +(cpCanSwitch()?'<button type="button" class="sm ghost cpx-switch" data-act="cpView" title="Schimbă jucătorul afișat">⇄ '+esc(dn(P(other).name))+'</button>':'')+'</div>';
}
function cpVPNums(text){var t=String(text||""),nums=[],rx=/(\d+)\s*VP\b/gi,x;while((x=rx.exec(t))!==null){if(/(max(imum)?|maxim|up to|până la|total)\s*(of\s*)?$/i.test(t.slice(Math.max(0,x.index-14),x.index)))continue;if(nums.indexOf(+x[1])<0)nums.push(+x[1])}return nums.sort(function(a,b){return a-b})}
function cpSecText(x){var c=x&&x.characteristics||{};return c.Effect||c.Description||c.Rule||""}
/* secundara activă: cea aleasă de jucător, altfel „Default” (sau singura existentă) */
function cpActiveSec(rec,ps){var all=cpArmProfiles(rec,"Secondary Objective");if(!all.length)return null;var pick=all.filter(function(x){return x.name===ps.cpSec})[0];return pick||all.filter(function(x){return (x.characteristics||{}).Type==="Default"})[0]||all[0]}
/* număr de pas în pregătire; la turneu patrula e fixată, deci pașii încep de la Enhancement */
function cpStep(n){return '<span class="cp-step">'+(M&&M.cpLocked?n-2:n)+'</span>'}
function cpSecMissing(s){var all=cpArmProfiles(cpRecordFor(s),"Secondary Objective");return all.length>1&&!all.some(function(x){return x.name===PS(s).cpSec})}
function cpSecPickHtml(s,rec){var all=cpArmProfiles(rec,"Secondary Objective"),ps=PS(s);if(all.length<2)return '';
  return '<div class="cp-sec-pick"><div class="cp-patrol-choice-heading">'+cpStep(4)+'Misiunea secundară (una singură, pentru tot meciul)</div>'+all.map(function(x){var typ=(x.characteristics||{}).Type;return '<label class="cp-sec-opt"><input type="radio" name="cpSecPick'+s+'" data-act="cpSecPick" data-s="'+s+'" value="'+esc(x.name)+'"'+(ps.cpSec===x.name?' checked':'')+'><span><b>'+esc(x.name)+'</b>'+(typ&&typ!=="Only"?' <span class="cpx-obj-tag">'+esc(typ)+'</span>':'')+'<br><small>'+esc(cpSecText(x))+'</small></span></label>'}).join('')+'</div>'}
function cpSecScored(ps){return (ps.log||[]).some(function(e){return e.k==="cpvp"&&/^Secondary:/.test(e.l||"")})}
function cpAwardBtns(s,nums,label,enabled){return nums.map(function(n){return enabled?'<button type="button" class="sm" data-act="cpvp" data-s="'+s+'" data-v="'+n+'" data-n="'+esc(label.slice(0,60))+'">+'+n+' VP</button>':'<span>+'+n+' VP</span>'}).join("")}
function cpScoreLines(rec,s,enabled){
  var ps=PS(s),m=rec&&rec.mission,lines=m&&Array.isArray(m.scoring)?m.scoring:[],h="";
  /* primară */
  h+='<div class="cpx-obj cpx-obj-pri"><div class="cpx-obj-head"><span class="cpx-obj-kind">Misiune primară</span><b>'+esc(m&&m.name||"Misiunea patrulei")+'</b></div>';
  if(lines.length)h+='<ul class="cpx-score-list">'+lines.map(function(line){var t=String(line||""),nums=cpVPNums(t);if(!nums.length)nums=[1];return '<li><span class="cpx-line" title="'+esc(t)+'">'+esc(t)+'</span><span class="cpx-awards">'+cpAwardBtns(s,nums,t,enabled)+'</span></li>'}).join("")+'</ul>';
  else h+='<p class="legend">Misiunea nu are condiții de punctaj structurate. Folosește punctajul manual de mai jos.</p>';
  h+='</div>';
  /* secundară */
  var all=cpArmProfiles(rec,"Secondary Objective"),act=cpActiveSec(rec,ps);
  h+='<div class="cpx-obj cpx-obj-sec"><div class="cpx-obj-head"><span class="cpx-obj-kind">Misiune secundară</span>';
  if(!act){h+='<b>—</b></div><p class="legend">Patrula nu are Secondary Objectives în catalog. Dacă la masă folosiți una, punctează manual mai jos.</p></div>';return h}
  var typ=(act.characteristics||{}).Type,txt=cpSecText(act),nums=cpVPNums(txt);if(!nums.length)nums=[1];
  h+='<b>'+esc(act.name)+'</b>'+(typ&&typ!=="Only"?'<span class="cpx-obj-tag">'+esc(typ)+'</span>':'')+'</div>';
  h+='<p class="cpx-obj-text">'+esc(txt)+'</p><div class="cpx-awards cpx-awards-sec">'+cpAwardBtns(s,nums,"Secondary: "+act.name,enabled)+'</div>';
  if(all.length>1)h+='<p class="legend">Aleasă înainte de meci; nu se mai poate schimba.</p>';
  h+='</div>';
  return h;
}
/* se poate anula ultima intrare doar în tura în care a fost făcută și doar dacă nu a mutat cărți (aruncare / re-tragere) */
function cpUndoable(s){
  var ps=PS(s),e=(ps.log||[]).slice(-1)[0];
  if(!e||!own(s)||M.status!=="active"||e.t!==M.turn)return false;
  if(e.k==="cp"&&/^(CP Tactical discard|Re-trage)/.test(e.l||""))return false;
  if(e.k==="sec"&&ps.mode==="T"&&ps.used.indexOf(e.l)<0)return false;
  var tmp={log:ps.log.slice(0,-1)};
  return cpOf(tmp,s)>=0&&cpVP(tmp)>=0;
}
function cpLastHtml(s){
  var ps=PS(s),e=(ps.log||[]).slice(-1)[0];
  if(!e)return "";
  var kind=e.k==="cp"?"CP":e.k==="pri"?"VP primar":e.k==="sec"?"VP secundar":"VP";
  return '<div class="cpx-last"><span>Ultima: <b>'+(e.v>0?"+":"")+e.v+' '+kind+'</b> · R'+e.r+' · '+esc(e.l)+'</span>'+'</div>';
}
function cpLogHtml(s){
  var ps=PS(s),rows=(ps.log||[]).concat((M.cpAuto||[]).filter(function(e){return e.s===s}).map(function(e){return {k:"cp",v:e.v,l:e.l,r:e.r,t:e.t}}));
  rows.sort(function(x,y){return (x.t||0)-(y.t||0)});
  return rows.length?'<div class="cpx-log">'+rows.reverse().map(function(e){return '<div class="lg">R'+e.r+' · <b>'+(e.v>0?"+":"")+e.v+' '+(e.k==="cp"?"CP":"VP")+'</b> · '+esc(e.l)+'</div>'}).join("")+'</div>':'<p class="empty">Încă nimic înregistrat.</p>';
}
function cpPatrolLine(s){var p=cpPatrolFor(s),rec=cpRecordFor(s),enh=cpSelectedEnhancement(s,rec);return '<div class="info">'+esc(p?p.name:"Combat Patrol neales")+' · '+(cpEditionFor(s)||"?")+'th Edition'+(enh?' · Enhancement: <b>'+esc(enh.name)+'</b>':'')+'</div>'}
function gOppHtml(s){
  var ps=PS(s),pl=P(s),started=M.first!=null,h='<h3 class="cpx-h">'+esc(dn(pl.name))+(M.atk?' <span class="role">'+(M.atk===s?'Atacator':'Defender')+'</span>':'')+'</h3>';
  h+='<div class="info">'+[esc(pl.army||""),esc(pl.det||""),'FD: <b>'+esc(pl.fd||"—")+'</b>'].filter(Boolean).join(" · ")+'</div>';
  h+='<div class="cpx-stats"><span><small>Total</small><b>'+totalPS(ps)+'</b></span><span><small>Primar</small><b>'+sums(ps,"pri")+'</b></span><span><small>Secundar</small><b>'+sums(ps,"sec")+'</b></span><span><small>CP</small><b>'+cpOf(ps,s)+'</b></span></div>';
  h+='<div class="info">Primar: <b>'+esc(M.type==="campaign"&&campaignAgendaFor(s)?campaignAgendaFor(s).name:primOf(s))+'</b></div>';
  if(started)h+='<div class="info">'+(ps.mode==="F"?'Fixed: <b>'+esc(ps.fixed.join(", "))+'</b>':'Tactical în mână: <b>'+esc(ps.hand.join(", ")||"—")+'</b>')+'</div>';
  h+=cpLastHtml(s);
  return h;
}
function gTabBody(){
  var s=cpViewSide(),other=s==="a"?"b":"a",h="";
  sideHtml("a");sideHtml("b");
  var parts=SIDE_PARTS[s];
  if(cpCanSwitch()&&cpTab!=="opp"&&cpTab!=="camp")h+='<div class="legend">Afișat: <b>'+esc(dn(P(s).name))+'</b></div>';
  if(cpTab==="pri"){
    h+=cpLastHtml(s);
    if(M.type==="campaign"&&campaignAgendaFor(s))h+=campaignPrimaryHtml(s,false)+'<details class="cpx-more-info"><summary>Misiunea primară Chapter Approved</summary>'+parts.pri+'</details>';
    else h+=parts.pri;
  }else if(cpTab==="sec"){h+=cpLastHtml(s)+parts.sec}
  else if(cpTab==="opp"){h+=gOppHtml(other)}
  else if(cpTab==="log"){h+=parts.log.replace('<details data-k=','<details open data-k=')}
  else if(cpTab==="camp"){h+=M.status==="done"?'<div class="legend">Detaliile campaniei și raportul către Warmaster sunt deasupra taburilor.</div>':campaignMatchHtml(M)}
  else{h+=parts.info}
  return '<section class="cpx-panel gx-'+cpTab+'">'+h+'</section>';
}
function cpTabBody(){
  if(!isCPMatch(M))return gTabBody();
  var s=cpViewSide(),other=s==="a"?"b":"a",ps=PS(s),live=M.status==="active",started=M.first!=null,ended=M.turn>=10,can=own(s)&&live&&started&&!ended,rec=cpRecordFor(s),h="";
  if(cpTab==="score"){
    if(cpCanSwitch())h+='<div class="legend">Afișat: <b>'+esc(dn(P(s).name))+'</b></div>';
    h+=cpRoundsHtml(ps)+cpLastHtml(s);
    h+=rec?cpScoreLines(rec,s,can):'<p class="legend">Alege mai întâi Combat Patrol-ul.</p>';
    h+='<div class="cp-score-entry cpx-manual"><input type="text" maxlength="90" placeholder="Alt motiv (ex: Mission Rule)" data-cp-reason="'+s+'" '+(can?'':'disabled')+'><button type="button" class="sm" data-act="cpvp" data-s="'+s+'" data-v="1" '+(can?'':'disabled')+'>+1 VP</button><button type="button" class="sm ghost" data-act="cpvp" data-s="'+s+'" data-v="-1" '+(can&&cpVP(ps)>0?'':'disabled')+'>−1 VP</button></div>';
  }else if(cpTab==="mission"){
    h+=cpPatrolLine(s);
    if(rec){var chosen=cpSelectedEnhancement(s,rec),pt0=cpPatrolFor(s);h+='<div class="cp-mission-summary"><b>Misiune · '+esc(rec.mission?rec.mission.name:(pt0?pt0.name:""))+'</b><p class="legend">'+esc(rec.mission&&rec.mission.summary||"Misiunea patrulei selectate.")+'</p>'+cpMissionScoreButtons(rec,s,false)+'</div>';if(chosen)h+='<div class="cp-mission-summary"><b>Enhancement · '+esc(chosen.name)+'</b><p>'+esc((chosen.characteristics||{}).Restriction||'')+'</p><p>'+esc((chosen.characteristics||{}).Effect||'')+'</p></div>'}
    var pt=cpPatrolFor(s);if(pt&&pt.fallback)h+='<p class="legend">Fallback automat: nu există date native 11th pentru această facțiune; este folosită cea mai nouă patrulă disponibilă din 10th.</p>';
    h+='<div class="vpb"><button type="button" class="sm ghost" data-act="tool-data">▤ Fișe și reguli de armată</button></div>';
  }else if(cpTab==="opp"){
    var ops=PS(other);
    h+='<h3 class="cpx-h">'+esc(dn(P(other).name))+'</h3>'+cpPatrolLine(other)+'<div class="cpx-stats"><span><small>VP</small><b>'+cpVP(ops)+'</b></span><span><small>CP</small><b>'+cpOf(ops,other)+'</b></span></div>'+cpRoundsHtml(ops)+cpLastHtml(other);
    var orec=cpRecordFor(other);if(orec&&orec.mission)h+='<details class="cpx-more-info"><summary>Misiunea lui '+esc(dn(P(other).name))+'</summary>'+cpMissionScoreButtons(orec,other,false)+'</details>';
    h+='<details class="cpx-more-info"><summary>Istoricul lui '+esc(dn(P(other).name))+'</summary>'+cpLogHtml(other)+'</details>';
  }else{
    h+=cpLogHtml(s);
  }
  return '<section class="cpx-panel">'+h+'</section>';
}
function cpBarHtml(){
  var m=M,s=cpViewSide(),live=m.status==="active",ended=m.turn>=10,a=actS(),player=App.me===m.a||App.me===m.b;
  if(!live)return "";
  var cp=cpOf(PS(s),s),h='<div class="cpx-bar">'+undoBtnHtml();
  if(own(s))h+='<div class="cpx-cpctl">'+B("cp",s,"−",' data-v="-1" aria-label="Scade CP"',cp<=0,"ghost")+'<span><small>CP</small><b>'+cp+'</b></span>'+B("cp",s,"+",' data-v="1" aria-label="Adaugă CP"',false,"ghost")+'</div>';
  if(!ended)h+=B("end","","Termină tura","",!(App.isAdmin||App.me===m[a]),"cpx-primary");
  else h+=(player?B("propose","","Propune scorul final","",false,"cpx-primary"):'')+(App.isAdmin?B("finish","","Încheie (admin)","",false,"ghost"):'');
  return h+'</div>';
}
function cpStatusHtml(){
  var m=M,h="";
  if(m.status==="done")h='Câștigător: <b>'+(m.winner==="draw"?'remiză':esc(dn(m.winner==="a"?m.pa.name:m.pb.name)))+'</b>'+(m.wo?(m.retired?' (retragere)':' (neprezentare)'):'')+(m.early?' (încheiat anticipat)':'')+(App.isAdmin?'<div class="vpb" style="justify-content:center">'+B("reopen","","Redeschide meciul","",false,"ghost")+'</div>':'');
  else if(m.status==="confirm"){
    var pn=esc(dn(m["p"+m.pBy].name)),res=m.pw==="draw"?'remiză':'câștigă <b>'+esc(dn(m["p"+m.pw].name))+'</b>',other=m.pBy==="a"?"b":"a";
    h='<div>'+pn+' propune '+(m.early?'încheierea anticipată cu scorul':'scorul final')+' <b>'+m.pta+' – '+m.ptb+'</b>, '+res+'.</div>';
    if(App.isAdmin||App.me===m[other])h+='<div class="vpb" style="justify-content:center">'+B("confirm","","Confirmă scorul")+B("contest","","Contestă","",false,"ghost")+'</div>';
    else h+='<div class="legend">Se așteaptă confirmarea adversarului.</div><div class="vpb" style="justify-content:center">'+B("withdraw","","Retrage propunerea","",false,"ghost")+'</div>';
  }else if(m.turn>=10)h=isCPMatch(m)?'Bătălia s-a încheiat. Verifică punctajul, apoi propune scorul final din bara de jos.':'Bătălia s-a încheiat. Adaugă punctele „Final bătălie” (F) din tabul Primar, apoi propune scorul final din bara de jos.';
  return h?'<div class="banner cpx-status">'+h+'</div>':'';
}
function cpMoreHtml(){
  var m=M,fr=(m.type==="combat-patrol"||m.type==="friendly")&&m.status==="active"&&(App.isAdmin||App.me===m.a||App.me===m.b),h="";
  if(fr)h+='<div class="vpb">'+B("early","","Oprește jocul cu scorul curent",'',false,"ghost")+B("cancel","",m.type==="friendly"?"Anulează meciul":"Anulează jocul complet",'',false,"ghost")+'</div><div class="legend">Oprirea propune scorul curent adversarului; devine final după confirmare. Anularea nu înregistrează rezultatul.</div>';
  if(App.isAdmin&&m.status==="active"&&m.turn<10)h+='<div class="vpb">'+B("finish","","Încheie direct (admin)","",false,"ghost")+'</div>';
  h+=paperHtml();
  if(App.isAdmin)h+='<div class="vpb">'+B("del","","Șterge meciul","",false,"ghost")+'</div>';
  return h?'<details class="cpx-more"><summary>⋯ Mai multe opțiuni</summary>'+h+'</details>':'';
}
function cpGameHtml(){
  return cpBoardHtml()+cpStatusHtml()+fairPlayHtml()+(M.type==="campaign"&&M.status==="done"?campaignMatchHtml(M):'')+(M.status==="done"?'<details class="cpx-more-info"><summary>Rezumatul meciului</summary>'+summaryHtml()+'</details>':'')+cpTabsHtml()+cpTabBody()+adminLogHtml()+cpMoreHtml()+cpBarHtml();
}

function render(){
  var m=M,started=m.first!=null,ended=m.turn>=10,a=actS(),live=m.status==="active";
  ["sa","sb"].forEach(function(k){m[k]=Object.assign(newPS(),m[k])});
  var rdy=!!(m.sa.ready&&m.sb.ready),roleOk=!!m.atk,na=esc(dn(m.pa.name)),nb=esc(dn(m.pb.name));
  var la='<span class="pp-lnk" role="button" tabindex="0" data-prof="'+esc(m.a)+'">'+na+'</span>',lb='<span class="pp-lnk" role="button" tabindex="0" data-prof="'+esc(m.b)+'">'+nb+'</span>';
  var h='<h1>'+la+' <span class="vs">vs</span> '+lb+'</h1>';
  var isCP=isCPMatch(m),cpPlay=started&&m.status!=="invited"&&m.status!=="declined"&&m.status!=="cancelled";
  if(cpPlay&&!isCP)h='<h1 class="cpx-title">'+la+' <span class="vs">vs</span> '+lb+'</h1>';
  if(isCP)h='<h1 class="'+(cpPlay?'cpx-title':'')+'">'+la+' <span class="vs">vs</span> '+lb+'</h1><div class="info">'+(m.type==="tournament"?"Turneu Combat Patrol"+tourExtra(m):"Combat Patrol · amical")+'</div>';
  else if(cpPlay)h+='<div class="info cpx-sub">'+(m.type==="tournament"?"Meci de turneu"+tourExtra(m):m.type==="campaign"?"Dominatus · Phase "+esc(m.campaignPhase||"—")+(m.campaignLocationName?" · "+esc(m.campaignLocationName):""):"Meci amical")+(m.twist?' · Twist: <b>'+esc(m.twist)+'</b>':'')+'</div>'+(m.twist&&TWISTS[m.twist]?'<details class="cpx-twist" data-k="twist"'+(openS.twist?' open':'')+'><summary>Ce face twist-ul</summary><div class="legend">'+esc(TWISTS[m.twist])+'</div></details>':'');
  else h+='<div class="depbar"><div class="info">'+(m.type==="tournament"?"Meci de turneu"+tourExtra(m):m.type==="campaign"?"Dominatus · Phase "+esc(m.campaignPhase||"—")+(m.campaignLocationName?" · "+esc(m.campaignLocationName):""):"Meci amical")+(m.deploy?' · Deployment: <b>'+esc(m.deploy)+'</b>'+(DEPNOTE[m.deploy]?'<br><small>'+esc(DEPNOTE[m.deploy])+'</small>':''):'')+(m.twist?' · Twist: <b>'+esc(m.twist)+'</b> – '+esc(TWISTS[m.twist]):'')+'</div>'+(m.deploy?Data.depImg(m.deploy):'')+'</div>';
  if(m.type==="campaign"&&!cpPlay&&!(m.status==="active"&&!started))h+=campaignMatchHtml(m);
  if(m.status==="invited"){
    h+='<div class="banner">'+(isCP?"Invitație Combat Patrol în așteptare.":"Invitație în așteptare.")+(App.me===m.b?'<div class="vpb" style="justify-content:center">'+B("acc","","Acceptă","")+B("dec","","Refuză","",false,"ghost")+'</div>':' Așteaptă răspunsul lui '+esc(dn(m.b))+'.'+(App.me===m.a?'<div class="vpb" style="justify-content:center">'+B("dec","","Anulează invitația","",false,"ghost")+'</div>':''))+'</div>';
    $("box").innerHTML=h;return;
  }
  if(m.status==="declined"||m.status==="cancelled"){$("box").innerHTML=h+'<div class="banner">'+(m.status==="cancelled"?"Meciul a fost anulat.":"Invitația a fost refuzată sau anulată.")+'</div>';return}

  if(window.JHE&&m.type!=="campaign"&&((m.status==="active"&&!started)||m.status==="done"))h+=JHE.matchHtml(m,render);
  var head=h;
  if(cpPlay){cpRender(head);return}
  h='<div class="banner">'+(started||m.status!=="active"?'<div class="bigsc">'+matchScore(m.sa)+' – '+matchScore(m.sb)+'</div>':'');
  if(m.status==="done"){
    h+=(m.winner==="draw"?'Remiză':'Câștigător: <b>'+esc(dn(m.winner==="a"?m.pa.name:m.pb.name))+'</b>'+(m.wo?(m.retired?' (retragere)':' (neprezentare)'):'')+(m.early?' (încheiat anticipat)':''))+(App.isAdmin?'<div class="vpb" style="justify-content:center">'+B("reopen","","Redeschide meciul","",false,"ghost")+'</div>':'');
  }else if(m.status==="confirm"){
    var pn=esc(dn(m["p"+m.pBy].name)),res=m.pw==="draw"?'remiză':'câștigă <b>'+esc(dn(m["p"+m.pw].name))+'</b>',other=m.pBy==="a"?"b":"a";
    h+='<div>'+pn+' propune '+(m.early?'încheierea anticipată cu scorul':'scorul final')+' <b>'+m.pta+' – '+m.ptb+'</b>, '+res+'.</div>';
    if(App.isAdmin||App.me===m[other])h+='<div class="vpb" style="justify-content:center">'+B("confirm","","Confirmă scorul")+B("contest","","Contestă","",false,"ghost")+'</div>';
    else h+='<div class="legend">Se așteaptă confirmarea adversarului.</div><div class="vpb" style="justify-content:center">'+B("withdraw","","Retrage propunerea","",false,"ghost")+'</div>';
  }else if(!started){
    var oth=m.atk==="a"?"b":"a";
    h+='<div class="steps"><div><b>1. Rolul</b> (câștigătorul zarului alege)<div class="vpb">'
      +(m.atk?'Atacator: <b>'+esc(dn(m["p"+m.atk].name))+'</b> · Defender: <b>'+esc(dn(m["p"+oth].name))+'</b> '+B("atk","","Inversează",' data-v="'+oth+'"',false,"ghost"):B("atk","",na+" atacator",' data-v="a"')+B("atk","",nb+" atacator",' data-v="b"'))
      +'</div>'+(m.atk?'<div class="legend">Defender-ul își așază primul unitățile, iar Atacatorul începe redeployment-ul.</div>':'')+'</div>'
      +'<div><b>2. Alegerile</b> (salvate de fiecare jucător în cardul lui): '+na+(m.sa.ready?' ✓':' …')+' · '+nb+(m.sb.ready?' ✓':' …')+'</div>'
      +'<div><b>3. Cine joacă prima tură</b> (zar, câștigătorul decide)<div class="vpb">'+B("first","",na,' data-v="a"',!(rdy&&roleOk))+B("first","",nb,' data-v="b"',!(rdy&&roleOk))+B("first","","Zar random",' data-v="rand"',!(rdy&&roleOk),"ghost")+'</div></div></div>';
  }else if(!ended){
    var an=m[a];
    h+='Runda <b>'+rd()+'</b> din 5 · Tura lui <b>'+esc(dn(P(a).name))+'</b> · <span class="timer" id="tmr" data-ts="'+(m.ts||0)+'"></span><div class="vpb" style="justify-content:center">'+B("end","","Termină tura",'',!(App.isAdmin||App.me===an))+B("back","","Undo End Turn","",!m.turnUndo,"ghost")+'</div>';
  }else{
    h+=(m.type==="combat-patrol"?"Bătălia Combat Patrol s-a încheiat. Propune scorul final.":"Bătălia s-a încheiat. Adaugă punctele „Final bătălie” (F), apoi propune scorul final.")+'<div class="vpb" style="justify-content:center">'+((App.me===m.a||App.me===m.b)?B("propose","","Propune scorul final",""):'')+(App.isAdmin?B("finish","","Încheie direct (admin)","",false,"ghost"):'')+B("back","","Undo End Turn","",!m.turnUndo,"ghost")+'</div>';
  }
  var fr=(m.type==="friendly"||m.type==="combat-patrol")&&m.status==="active"&&(App.isAdmin||App.me===m.a||App.me===m.b);
  if(fr){var cpGame=m.type==="combat-patrol";h+='<div class="vpb" style="justify-content:center">'+B("early","",cpGame?"Oprește jocul cu scorul curent":"Încheie cu scorul de acum",'',!started,"ghost")+B("cancel","",cpGame?"Anulează jocul complet":"Anulează meciul",'',false,"ghost")+'</div><div class="legend">'+(cpGame?'Poți opri partida după ce a început: scorul curent este propus adversarului și devine final după confirmare. Anularea marchează partida ca anulată și nu o înregistrează ca rezultat.':'Încheierea anticipată propune scorul actual și cere confirmarea adversarului. Anularea nu se numără în statistici.')+'</div>';}
  h+='</div>';
  var bn=h;h=head;
  var first=App.me===m.b?"b":"a",second=first==="a"?"b":"a",pre=!started&&m.status==="active";
  var sd='<div class="sides">'+(pre?(isCP?cpSideSetupHtml(first)+cpSideSetupHtml(second):setupHtml(first)+setupHtml(second)):(isCP?cpSideGameHtml(first)+cpSideGameHtml(second):sideHtml(first)+sideHtml(second)))+'</div>';
  if(pre&&m.type==="campaign")h+=campaignSetupHtml(first,second,bn);
  else h+=pre?sd+bn:bn+(m.status==="done"?summaryHtml():'')+sd;
  if(App.isAdmin)h+='<p style="margin-top:24px">'+B("del","","Șterge meciul","",false,"ghost")+'</p>';
  $("box").innerHTML=h;
  $("matchTools").style.display="";
  var ownSide=cpOwnSide(),ownPatrol=ownSide&&cpPatrolFor(ownSide);
  $("openCoreStratagems").textContent=isCP?"⚔ Stratagems":"⚔ Core Stratagems";
  $("openPatrolDatasheets").hidden=!isCP;
  var ordersBtn=$("openCampaignOrders"),campaignMatch=m.type==="campaign",activeOrders=campaignOrdersForMatch().filter(function(o){return campaignOrderStatus(o)==="ACTIVE THIS ROUND"});ordersBtn.hidden=!campaignMatch;ordersBtn.classList.toggle("has-active",activeOrders.length>0);ordersBtn.textContent=activeOrders.length?"✦ Orders · "+activeOrders.length+" ACTIVE":"✦ Orders";
  if(!$("campaignOrdersModal").hidden)refreshCampaignOrdersModal();
  $("matchToolsHint").textContent=isCP?(ownPatrol?"Core + "+ownPatrol.name:"Alege-ți Combat Patrol-ul pentru a încărca regulile."):"Referință rapidă · fără să părăsești meciul";
  [].forEach.call(document.querySelectorAll("details[data-k]"),function(d){d.addEventListener("toggle",function(){openS[d.getAttribute("data-k")]=d.open})});
  fxNotify();
}

/* animații (js/fx.js): rezumatul stării după fiecare randare; FX compară cu cel anterior */
function fxNotify(){if(!window.JHFX||!M||!M.pa||!M.pb)return;try{JHFX.match(fxState())}catch(e){console.warn(e)}}
function fxState(){var m=M,st=m.first!=null;function side(s){var ps=PS(s),lg=ps.log||[],pri=null;
    if(isCPMatch(m)){try{var rec=cpRecordFor(s),mi=rec&&rec.mission;if(mi)pri={name:mi.name||"",lines:(Array.isArray(mi.scoring)?mi.scoring:[]).map(function(x){return String(x||"").slice(0,60)})}}catch(e){}}
    return {vp:matchScore(ps),cp:cpOf(ps,s),hand:(ps.hand||[]).slice(),logN:lg.length,last:lg[lg.length-1]||null,pri:pri}}
  return {id:m.id,first:m.first,roll:m.roll||null,turn:m.turn||0,status:m.status,winner:m.winner,round:st?rd():0,act:st&&m.turn<10?actS():null,me:App.me,ids:{a:m.a,b:m.b},names:{a:dn(m.pa.name),b:dn(m.pb.name)},a:side("a"),b:side("b"),
    cardInfo:function(n){var c=cardOf(n);return c&&c.r&&c.r.length?c.r[0]:""}}}
/* randare compactă pentru Combat Patrol după start; păstrează textul scris în câmpul de motiv */
function cpRender(head){
  var keep={};[].forEach.call(document.querySelectorAll("[data-cp-reason]"),function(x){keep[x.getAttribute("data-cp-reason")]=x.value});
  var focused=document.activeElement&&document.activeElement.getAttribute&&document.activeElement.getAttribute("data-cp-reason");
  $("box").innerHTML=head+cpGameHtml();
  [].forEach.call(document.querySelectorAll("[data-cp-reason]"),function(x){var k=x.getAttribute("data-cp-reason");if(keep[k])x.value=keep[k];if(focused===k&&!x.disabled)x.focus()});
  $("matchTools").style.display="none";
  $("openCoreStratagems").textContent=isCPMatch(M)?"⚔ Stratagems":"⚔ Core Stratagems";
  $("openPatrolDatasheets").hidden=!isCPMatch(M);syncPaint();
  if(!$("campaignOrdersModal").hidden)refreshCampaignOrdersModal();
  [].forEach.call(document.querySelectorAll("details[data-k]"),function(d){d.addEventListener("toggle",function(){openS[d.getAttribute("data-k")]=d.open})});
  fxNotify();
}
/* înainte de start, profilul de armată/detașamente se preia în meci (fără să pierzi alegerile deja făcute) */
function syncProfile(){
  if(!M||M.first!=null||M.status!=="active")return;
  ["a","b"].forEach(function(s){
    if(App.me!==M[s]||PS(s).ready)return;
    var cur=App.players.filter(function(x){return x.name===M[s]})[0];if(!cur)return;
    var old=P(s),opts=Data.fdsFor(cur.army,cur.dets),fd=opts.indexOf(old.fd)>=0?old.fd:(opts.indexOf(cur.fd)>=0?cur.fd:old.fd);
    if(old.army===cur.army&&JSON.stringify(old.dets||[])===JSON.stringify(cur.dets||[])&&old.fd===fd&&old.warlordName===(cur.warlordName||"")&&!!old.warlordExtraCP===!!cur.warlordExtraCP)return;
    var o={};o[s==="a"?"pa":"pb"]=Object.assign({},old,{army:cur.army,det:cur.det,dets:cur.dets,fd:fd,warlordName:cur.warlordName||"",warlordExtraCP:!!cur.warlordExtraCP});upd(o);
  });
}
function afterDone(){if(M.type==="tournament"&&M.tid)Tourney.tryAdvance(M.tid).catch(fail)}
function verdict(){
  var ta=matchScore(M.sa),tb=matchScore(M.sb),w=ta>tb?"a":(tb>ta?"b":"draw");
  if(w==="draw"&&M.type==="tournament"&&(M.fmt||"elim")==="elim")w=confirm("Egalitate "+ta+"–"+tb+". "+dn(M.pa.name)+" trece mai departe? OK = "+dn(M.pa.name)+", Anulează = "+dn(M.pb.name))?"a":"b";
  return {ta:ta,tb:tb,w:w};
}

function go(a,el){
  var s=el.getAttribute("data-s"),n=el.getAttribute("data-n"),v=+el.getAttribute("data-v"),i=+el.getAttribute("data-i");
  if(a==="cpTab"){cpTab=el.getAttribute("data-v");render();return}
  if(a==="cpView"){cpView=cpViewSide()==="a"?"b":"a";render();return}
  if(a==="tool-strat"){$("openCoreStratagems").click();return}
  if(a==="tool-data"){$("openPatrolDatasheets").click();return}
  if(a==="tool-rules"){JHRulesSheet.open();return}
  if(a==="cpUndo"){if(!cpUndoable(s))return;mut(s,function(ps){var e=ps.log.pop();if(e.k==="sec"&&ps.mode==="T"&&ps.used.indexOf(e.l)>=0){rm(ps.used,e.l);ps.hand.push(e.l)}});return}
  if(a==="tool-orders"){$("openCampaignOrders").click();return}
  if(a==="fp"){var fs=cpOwnSide();if(!fs||M.status!=="done"||(TOUR&&TOUR.fairPlay===false))return;var fo={};fo["fp"+fs]=!M["fp"+fs];upd(fo);return}
  if(a==="paper"){
    if(!App.isAdmin)return;
    var va=parseInt(($("paperA")||{}).value,10),vb=parseInt(($("paperB")||{}).value,10);
    if(isNaN(va)||isNaN(vb)||va<0||vb<0){alert("Introdu scorul ambilor jucători.");return}
    var w=va>vb?"a":vb>va?"b":"draw";
    if(w==="draw"&&M.type==="tournament"&&(M.fmt||"elim")==="elim")w=confirm("Egalitate "+va+"–"+vb+". "+dn(M.pa.name)+" trece mai departe? OK = "+dn(M.pa.name)+", Anulează = "+dn(M.pb.name))?"a":"b";
    if(!confirm("Închei meciul cu scorul "+va+" – "+vb+"?"))return;
    var kk=isCPMatch(M)?"cpvp":"pri",pa=JSON.parse(JSON.stringify(PS("a"))),pb=JSON.parse(JSON.stringify(PS("b")));
    [[pa,va],[pb,vb]].forEach(function(x){var d=x[1]-matchScore(x[0]);if(d)x[0].log.push({k:kk,v:d,l:"Corecție admin · scor de pe hârtie",r:rd(),f:false,t:M.turn||0})});
    upd({sa:pa,sb:pb,status:"done",doneAt:Date.now(),winner:w,fta:va,ftb:vb,paper:true}).then(afterDone);return;
  }
  if(a==="campaign-upgrades-save"){try{saveCampaignUpgrades(s)}catch(e){alert(e.message||e)}return}
  if(a==="campaign-orders-save"){try{saveCampaignOrders()}catch(e){alert(e.message||e)}return}
  if(a==="campaign-orders-edit"){campaignOrdersEditorOpen=true;render();return}
  if(a==="campaignReport"){submitCampaignReport();return}
  if(a==="campaignPv"){
    if(!M||M.type!=="campaign"||!own(s)||M.status!=="active"||M.first==null||actS()!==s||v<=0)return;
    mut(s,function(ps){logAdd(ps,"pri",v,"Campaign Primary Mission · "+(campaignAgendaFor(s)&&campaignAgendaFor(s).name||"Agenda")+" · "+i)});
    return;
  }
  if(a==="acc"){upd({status:"active",pa:App.snapOr(M.a,M.pa),pb:App.snapOr(M.b,M.pb)});return}
  if(a==="dec"){upd({status:"declined"});return}
  if(a==="ready"){if(isCPMatch(M)&&(!PS(s).cpEdition||!PS(s).cpPatrolId||cpSecMissing(s)))return;if(M.type==="campaign"){var lo;try{lo=campaignCollectLoadout(s)}catch(e){alert(e.message||e);return}var co={};co[s==="a"?"campaignLoadoutA":"campaignLoadoutB"]=lo;var cf=campaignFdFor(s);if(cf)co[s==="a"?"pa":"pb"]=Object.assign({},P(s),{fd:cf});upd(co)}mut(s,function(ps){ps.ready=true});if(App.saved)App.saved();return}
  if(a==="unready"){mut(s,function(ps){ps.ready=false});return}
  if(a==="cpvp"){var reason=document.querySelector('[data-cp-reason="'+s+'"]'),label=n||reason&&reason.value.trim()||"Punctaj misiune";if(v<0){var bal=(PS(s).log||[]).filter(function(e){return e.k==="cpvp"}).reduce(function(t,e){return t+e.v},0);if(bal<=0)return}mut(s,function(ps){logAdd(ps,"cpvp",v,label)});return}
  if(a==="atk"){upd({atk:el.getAttribute("data-v")});return}
  if(a==="first"){if(!(M.sa.ready&&M.sb.ready&&M.atk))return;/* „Zar random”: câte un D6 pentru fiecare jucător, la egalitate se aruncă din nou; zarurile se salvează în meci ca toți să vadă aceleași valori */var isRand=el.getAttribute("data-v")==="rand",roll=null,chosen=el.getAttribute("data-v");if(isRand){var ra,rb;do{ra=1+Math.floor(Math.random()*6);rb=1+Math.floor(Math.random()*6)}while(ra===rb);roll={a:ra,b:rb};chosen=ra>rb?"a":"b"}var ref=App.db.collection("matches").doc(mid);App.db.runTransaction(function(tx){return tx.get(ref).then(function(doc){var d=doc.data();if(!doc.exists||d.first!=null||d.status!=="active")return;var events=(d.cpAuto||[]).slice();M=Object.assign({},M,d);awardCommandCP(events,{a:d.pa||{},b:d.pb||{}},true,1,0);tx.update(ref,{first:chosen,roll:roll,ts:Date.now(),cpAuto:events,turnUndo:null})})}).catch(fail);return}
  if(a==="end"){buzz([30,40,30]);saveTurnEnd();return}
  if(a==="back"){undoTurn();return}
  if(a==="undo"){doUndo();return}
  if(a==="arm"){if(App.isAdmin)adminRemoveOnly(s,i);return}
  if(a==="arw"){if(!App.isAdmin)return;if(el.getAttribute("data-v")==="t")adminRewindTurn(i);else adminRewindSide(s,i);return}
  if(a==="reopen"){upd({status:"active",winner:null,pw:null,pBy:null});return}
  if(a==="del"){if(confirm("Ștergi meciul definitiv?"))App.db.collection("matches").doc(mid).delete().then(function(){location.href="index.html"}).catch(fail);return}
  if(a==="finish"){var f=verdict();upd({status:"done",doneAt:Date.now(),winner:f.w,fta:f.ta,ftb:f.tb}).then(afterDone);return}
  if(a==="propose"){var q=verdict();upd({status:"confirm",pw:q.w,pBy:App.me===M.b?"b":"a",pta:q.ta,ptb:q.tb});return}
  if(a==="confirm"){upd({status:"done",doneAt:Date.now(),winner:M.pw,fta:M.pta,ftb:M.ptb}).then(afterDone);return}
  if(a==="contest"||a==="withdraw"){upd({status:"active",pw:null,pBy:null,early:false});return}
  if(a==="cancel"){if(confirm(isCPMatch(M)?"Anulezi complet partida Combat Patrol? Nu va fi înregistrată ca rezultat.":"Anulezi meciul? Nu se va număra în statistici și dispare din Live."))upd({status:"cancelled",pw:null,pBy:null,early:false});return}
  if(a==="early"){var e=verdict();if(confirm("Oprești jocul cu scorul curent ("+e.ta+" – "+e.tb+")? Adversarul trebuie să confirme scorul."))upd({status:"confirm",pw:e.w,pBy:App.me===M.b?"b":"a",pta:e.ta,ptb:e.tb,early:true});return}
  if(a==="pv"){var pn=primOf(s),L=parseLine(PRI[pn].r[i]);mut(s,function(ps){logAdd(ps,"pri",v,pn+" – "+L.text.slice(0,45),L.w==="F")});return}
  if(a==="sv"){mut(s,function(ps){logAdd(ps,"sec",v,n);if(ps.mode==="T"){rm(ps.hand,n);rm(ps.fresh,n);ps.used.push(n)}});return}
  if(a==="toss"){mut(s,function(ps){var amount=Math.min(1,Math.max(0,25-cpBalance(ps,s)));if(amount)logAdd(ps,"cp",amount,"CP Tactical discard: "+n);rm(ps.hand,n);rm(ps.fresh,n);ps.used.push(n)});return}
  if(a==="mull"){mut(s,function(ps){
    logAdd(ps,"cp",-1,"Re-trage: "+n);rm(ps.hand,n);rm(ps.fresh,n);ps.used.push(n);ps.rd=true;
    var d=shuffle(deckOf(ps));if(d.length){ps.hand.push(d[0]);ps.fresh.push(d[0])}
  });return}
  if(a==="wd"){
    var w=WD[n];if(w.ask&&!confirm(w.ask))return;
    mut(s,function(ps){
      rm(ps.hand,n);rm(ps.fresh,n);if(!w.b)ps.used.push(n);
      var d=shuffle(deckOf(ps).filter(function(x){return x!==n}));
      if(d.length){ps.hand.push(d[0]);ps.fresh.push(d[0])}
    });return;
  }
  if(a==="draw"){mut(s,function(ps){var d=shuffle(deckOf(ps));ps.fresh=[];for(var k=0;k<2&&k<d.length;k++){ps.hand.push(d[k]);ps.fresh.push(d[k])}ps.drawT=M.turn});return}
  if(a==="rm"){
    if(!App.isAdmin)return;
    var t=JSON.parse(JSON.stringify(PS(s)));t.log.splice(i,1);
    var neg=cpOf(t,s)<0;["pri","sec"].forEach(function(k){for(var q=1;q<=5;q++)if(roundVP(t,k,q)<0)neg=true});
    if(neg){alert("Nu se poate șterge: CP-ul sau VP-ul unei runde ar deveni negativ. Șterge mai întâi scăderile de după.");return}
    mut(s,function(ps){ps.log.splice(i,1)});return;
  }
  if(a==="cp"){var bal=cpOf(PS(s),s),amount=v>0?Math.min(v,Math.max(0,25-bal)):v;if(amount<0&&bal+amount<0)return;if(!amount)return;mut(s,function(ps){logAdd(ps,"cp",amount,amount>0?"CP manual":"CP cheltuit manual")});return}
  if(a==="man"){var k=el.getAttribute("data-k");if(v<0&&roundVP(PS(s),k,rd())+v<0)return;mut(s,function(ps){logAdd(ps,k,v,"manual")});return}
}

function onChange(el){
  var a=el.getAttribute("data-act"),s=el.getAttribute("data-s");
  if(a==="br")mut(s,function(ps){ps.br=el.checked});
  if((a==="cpPatrol"||a==="cpEdition")&&M.cpLocked)return;
  if(a==="cpPatrol"){if(cpPatrolList(cpEditionFor(s)).some(function(p){return p.selectionId===el.value||p.id===el.value}))mut(s,function(ps){ps.cpPatrolId=el.value;ps.cpEnhancementId="";ps.cpSec="";ps.ready=false})}
  if(a==="cpEdition"){if(["10","11"].indexOf(el.value)>=0)mut(s,function(ps){ps.cpEdition=el.value;ps.cpPatrolId="";ps.cpEnhancementId="";ps.cpSec="";ps.ready=false})}
  if(a==="cpSecPick"){if(!isCPMatch(M)||M.first!=null||PS(s).ready||!own(s))return;if(cpArmProfiles(cpRecordFor(s),"Secondary Objective").some(function(x){return x.name===el.value}))mut(s,function(ps){ps.cpSec=el.value});return}
  if(a==="cpEnhancement"){var rec=cpRecordFor(s),allowed=cpEnhancementOptions(rec).map(function(x){return x.name});if(!el.value||allowed.indexOf(el.value)>=0)mut(s,function(ps){ps.cpEnhancementId=el.value||""})}
  if(a==="mode")mut(s,function(ps){ps.mode=el.value;if(el.value!=="F")ps.fixed=[]});
  if(a==="fd"){if(!el.value||Data.fdsFor(P(s).army,P(s).dets).indexOf(el.value)<0)return;var o={};o[s==="a"?"pa":"pb"]=Object.assign({},P(s),{fd:el.value});upd(o)}
  if(a==="fix"){
    var n=el.getAttribute("data-n"),ps=PS(s);
    if(el.checked&&ps.fixed.length>=2){el.checked=false;return}
    mut(s,function(ps){if(el.checked)ps.fixed.push(n);else rm(ps.fixed,n)});
  }
}

App.start(function(){
  var stratModal=$("coreStratagemModal"),stratSearch=$("matchStratQ"),stratList=$("matchCoreStratagemList");
  function closeStratagems(){cpModalClose("coreStratagemModal");}
  function openStratagems(){if(!stratModal)return;if(isCPMatch(M))cpOpenPatrolModal("strat");else{stratModal.hidden=false;$("cpStratTabs").hidden=true;$("cpPatrolStratPanel").hidden=true;$("matchCoreStratagemList").hidden=false;$("matchStratQ").hidden=false;$("stratModalTitle").textContent="Core Stratagems";$("stratModalDesc").textContent="Core Rules reference";renderCoreStratagems(stratList,stratSearch.value)}}
  $("openCoreStratagems").addEventListener("click",openStratagems);
  $("openCampaignOrders").addEventListener("click",function(){refreshCampaignOrdersModal();cpModalOpen("campaignOrdersModal")});
  $("closeCampaignOrders").addEventListener("click",function(){cpModalClose("campaignOrdersModal")});
  $("campaignOrdersModal").addEventListener("click",function(e){if(e.target===this)cpModalClose("campaignOrdersModal")});
  $("openPatrolDatasheets").addEventListener("click",function(){cpOpenPatrolModal("data")});
  $("openRules").addEventListener("click",function(){JHRulesSheet.open()});
  $("closeCoreStratagems").addEventListener("click",closeStratagems);
  stratModal.addEventListener("click",function(e){
    var u=e.target.closest(".strat-use");
    if(u){e.preventDefault();e.stopPropagation();if(!u.disabled)useStrat(u.getAttribute("data-strat"),parseInt(u.getAttribute("data-cost"),10));return}
    if(e.target===stratModal)closeStratagems();
  });
  if(window.MutationObserver){STRAT_OBS=new MutationObserver(function(){if(!STRAT_DECORATING)decorateStrats()});STRAT_OBS.observe(stratModal,{childList:true,subtree:true})}
  document.querySelectorAll("[data-cp-tab]").forEach(function(b){b.addEventListener("click",function(){cpSetTab(this.getAttribute("data-cp-tab"))})});
  document.querySelectorAll("[data-close-modal]").forEach(function(b){b.addEventListener("click",function(){cpModalClose(this.getAttribute("data-close-modal"))})});
  ["patrolDatasheetModal"].forEach(function(id){var x=$(id);x.addEventListener("click",function(e){if(e.target===x)cpModalClose(id)})});
  stratSearch.addEventListener("input",function(){if(isCPMatch(M)){var ed=cpOwnSide()?cpEditionFor(cpOwnSide()):"";if(ed==="11")renderCoreStratagems(stratList,stratSearch.value,CORE_STRATAGEMS.filter(function(x){return ["Explosives","Crushing Impact","Rapid Ingress"].indexOf(x.name)<0}));}else renderCoreStratagems(stratList,stratSearch.value)});
  document.addEventListener("keydown",function(e){if(e.key==="Escape"){closeStratagems();cpModalClose("campaignOrdersModal");cpModalClose("patrolDatasheetModal");cpModalClose("patrolMissionModal")}});
  App.onPlayers=syncProfile;
  document.addEventListener("jh-names",function(){if(M)try{render()}catch(e){showErr(e)}});

  setInterval(function(){var e=$("tmr");if(e){var ts=+e.getAttribute("data-ts");e.textContent=ts?fmtT(Date.now()-ts):""}var rt=$("cpxRt");if(rt){var l=+rt.getAttribute("data-end")-Date.now();rt.textContent="⏱ "+fmtLeftM(l);rt.classList.toggle("warn",l>0&&l<15*60000);rt.classList.toggle("over",l<=0)}},1000);
  fetch("data/combat-patrol.json",{cache:"no-cache"}).then(function(r){if(!r.ok)throw new Error("Nu pot încărca biblioteca Combat Patrol.");return r.json()}).catch(function(e){console.warn(e);CPMATCH={factions:[],patrols11_extra:[],sources:{}}}).then(function(data){if(data)CPMATCH=data;App.db.collection("matches").doc(mid).onSnapshot(function(d){
    if(!d.exists){$("box").innerHTML='<p class="err">Meciul nu există.</p>';return}
    var prevM=M;M=Object.assign({id:d.id,cpAuto:[]},d.data());if(!Array.isArray(M.cpAuto))M.cpAuto=[];
    try{turnAlert(prevM);watchTour()}catch(e){showErr(e)}
    setTimeout(function(){try{var sm=$("coreStratagemModal");if(sm&&!sm.hidden)decorateStrats()}catch(e){showErr(e)}},0);
    try{if(M.type==="campaign")loadCampaignRewards();render()}catch(e){showErr(e)}
    try{syncProfile()}catch(e){showErr(e)}
  },fail)}).catch(fail);
  $("box").addEventListener("click",function(e){var mission=e.target.closest("[data-open-own-mission]");if(mission){cpOpenPatrolModal("mission");return}var el=e.target.closest("button[data-act]");if(el&&!el.disabled&&M)go(el.getAttribute("data-act"),el)});
  $("box").addEventListener("change",function(e){if(M&&e.target.getAttribute("data-act"))onChange(e.target)});
});
