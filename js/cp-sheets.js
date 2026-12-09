/* Fișele Combat Patrol, comune pentru biblioteca (combat-patrol.html) și pentru meci (match.html):
   reguli de armată / detașament / enhancements, datasheets compacte, stratageme, misiune.
   Keyword-urile armelor și abilitățile de bază deschid regula lor din panoul de reguli (js/rules-ui.js). */
window.JHCP=(function(){
  var CAT={"11":"11-current","10new":"10-new","10":"10-original"};
  var GROUPS=["Imperium","Chaos","Xenos"];
  function e(s){return String(s==null?"":s).replace(/[&<>"]/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}
  function arm(){return (window.CP_ARMAMENTARIUM||{}).patrols||{}}
  function shortName(r){var n=r.displayName||r.name||"",m=n.match(/\(([^)]+)\)\s*$/);return m?m[1]:n}
  function list(ed){
    var cat=CAT[ed]||ed,P=arm();
    return Object.keys(P).filter(function(k){return P[k].category===cat}).map(function(k){var r=P[k];return {key:k,id:r.id,name:shortName(r),faction:r.faction||"",group:r.group||"Xenos",units:(r.units||[]).length,fd:fdOf(r),verify:r.verify||null}})
      .sort(function(a,b){return GROUPS.indexOf(a.group)-GROUPS.indexOf(b.group)||a.faction.localeCompare(b.faction)||a.name.localeCompare(b.name)});
  }
  function fdOf(r){var d=(r.rules||[]).filter(function(x){return x.type==="Detachment"})[0];return d&&d.characteristics&&d.characteristics["Force Disposition"]||""}
  /* înregistrarea completă: datasheets din Armamentarium + regulile vechi verificate (army rule, detașament, enhancements, misiune) din CP_CONTENT */
  function record(key){
    var src=arm()[key];if(!src)return null;
    var r=JSON.parse(JSON.stringify(src));r.key=key;r.rules=r.rules||[];
    var C=(window.CP_CONTENT||{}).patrols||{},ed=Number(r.edition);
    /* potrivire exactă (id sau, la ediția 11, numele patrulei) → tot conținutul; doar aceeași facțiune → numai Army Rule (enhancements/misiunea țin de patrulă) */
    var L=Object.keys(C).map(function(k){return C[k]}).filter(function(x){return Number(x.edition)===ed});
    var legacy=L.filter(function(x){return x.id===r.id||(ed===11&&x.sourceFaction===r.faction&&shortName(r)===x.name)})[0];
    var fac=legacy?null:L.filter(function(x){return x.sourceFaction&&x.sourceFaction===r.faction&&(x.armyRules||[]).length})[0];
    if(fac)legacy={armyRules:fac.armyRules};
    if(legacy){
      var has=function(t,n){return r.rules.some(function(x){return x.type===t&&x.name===n})};
      (legacy.armyRules||[]).forEach(function(x){if(!has("Army Rule",x.name))r.rules.push({type:"Army Rule",name:x.name,characteristics:{Description:x.text||""}})});
      (legacy.detachmentRules||[]).forEach(function(x){if(!has("Detachment",x.name))r.rules.push({type:"Detachment",name:x.name,characteristics:{Rule:x.text||""}})});
      (legacy.enhancements||[]).forEach(function(x){if(!has("Enhancement",x.name))r.rules.push({type:"Enhancement",name:x.name,characteristics:{Restriction:x.unit||"",Effect:x.text||""}})});
      if(!r.mission&&legacy.mission)r.mission=legacy.mission;
    }
    /* ediția 10: patrulele noi n-au Army Rule în date — regula de facțiune e aceeași, o luăm din patrula originală a facțiunii */
    if(!r.rules.some(function(x){return x.type==="Army Rule"})){
      var P=arm();Object.keys(P).some(function(k){var o=P[k];if(o===src||o.faction!==r.faction||String(o.edition)!==String(r.edition))return false;
        var ar=(o.rules||[]).filter(function(x){return x.type==="Army Rule"});ar.forEach(function(x){r.rules.unshift(JSON.parse(JSON.stringify(x)))});return ar.length>0});
    }
    var arN=r.rules.filter(function(x){return x.type==="Army Rule"}).map(function(x){return slug(x.name)}),seen={},cnt={};
    (r.units||[]).forEach(function(u){cnt[u.name]=(cnt[u.name]||0)+1});
    (r.units||[]).forEach(function(u){var n=(seen[u.name]=(seen[u.name]||0)+1);u.__a="u-"+slug(u.name)+(n>1?"-"+n:"");u.__t=cnt[u.name]>1?u.name+" ("+n+")":u.name;u.__ar=arN});
    return r;
  }
  /* ---- legătura cu regulile ---- */
  var RULE_ALIAS={"psychic":"psychic-weapon","scouts":"scouts","leader":"leader"};
  function ruleIdFor(kw){
    var base=String(kw||"").replace(/\[|\]/g,"").trim();
    if(/^anti-/i.test(base))return "anti";
    base=base.replace(/\s+[0-9D+"”-]+.*$/,"").replace(/\s+X$/i,"").trim();
    var id=base.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
    return RULE_ALIAS[id]||id;
  }
  var KNOWN=null;
  function known(id){
    if(window.RULES_DATA){if(!KNOWN){KNOWN={};RULES_DATA.forEach(function(r){KNOWN[r.id]=1})}return !!KNOWN[id]}
    return /^(anti|assault|blast|cleave|close-quarters|deadly-demise|deep-strike|devastating-wounds|extra-attacks|feel-no-pain|fights-first|firing-deck|hazardous|heavy|hover|ignores-cover|indirect-fire|infiltrators|lance|leader|lethal-hits|lone-operative|melta|one-shot|pistol|precision|psychic-weapon|rapid-fire|scouts|stealth|support|super-heavy-walker|sustained-hits|torrent|twin-linked)$/.test(id);
  }
  function kwChip(kw){var id=ruleIdFor(kw);return known(id)?'<button type="button" class="cpk" data-rule-id="'+e(id)+'">'+e(kw)+'</button>':'<span class="cpk plain">'+e(kw)+'</span>'}
  function text(t){return e(String(t||"").replace(/([a-z0-9)\]”"])\.([A-Z■])/g,"$1. $2").replace(/\s*■\s*/g,"\n• ").replace(/^\n/,"").trim())}
  /* ---- datasheet ---- */
  var STAT=["M","T","SV","W","LD","OC"];
  function statLine(p){var c=p.characteristics||{};return '<div class="cps-stats">'+STAT.map(function(k){return '<div><b>'+k+'</b>'+e(c[k]||c[k.charAt(0)+k.slice(1).toLowerCase()]||"—")+'</div>'}).join("")+'</div>'}
  function weaponRow(p){
    var c=p.characteristics||{},melee=p.type==="Melee Weapons",parts=[];
    if(!melee)parts.push(c.Range||"—");
    function st(k,v){v=String(v||"—");return k+(/^[A-Za-z]/.test(v)?" ":"")+v}
    parts.push(st("A",c.A),(melee?"WS ":"BS ")+(c.WS||c.BS||"—"),st("S",c.S),st("AP",c.AP),st("D",c.D));
    var kws=String(c.Keywords||"").split(/\s*,\s*/).filter(function(x){return x&&x!=="-"});
    return '<div class="cps-wpn"><div class="cps-wpn-h"><b>'+e(p.name)+'</b><span>'+e(parts.join(" · "))+'</span></div>'+(kws.length?'<div class="cps-kws">'+kws.map(kwChip).join("")+'</div>':'')+'</div>';
  }
  function slug(s){return String(s||"").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"")}
  function unitHtml(u,all){
    var P=u.profiles||[],stats=P.filter(function(p){return p.type==="Unit"}),
      rng=P.filter(function(p){return p.type==="Ranged Weapons"}),mel=P.filter(function(p){return p.type==="Melee Weapons"}),
      ab=P.filter(function(p){return p.type==="Abilities"}),chips=[],long=[],lead=null,enh=[];
    ab.forEach(function(p){
      var d=String((p.characteristics||{}).Description||"").trim(),n=p.name;
      if(/^invulnerable save/i.test(n)){chips.push('<span class="cpk inv">Invuln '+e(d)+'</span>');return}
      if(/^enhancement:/i.test(n)){enh.push(p);return}
      if(/^leader$/i.test(n)){lead=d;return}
      var id=ruleIdFor(n);
      if(known(id)&&d.length<40){chips.push('<button type="button" class="cpk" data-rule-id="'+e(id)+'">'+e(n+(d&&!/^[A-Z ]+$/.test(d)&&d!==n?" "+d:""))+'</button>');return}
      if(!d&&(u.__ar||[]).indexOf(slug(n))>=0){chips.push('<button type="button" class="cpk" data-jump="r-'+e(slug(n))+'" title="Army Rule">'+e(n)+' ↗</button>');return}
      if(!d){chips.push('<span class="cpk plain">'+e(n)+'</span>');return}
      long.push(p);
    });
    var h='<article class="cps-unit" id="'+e(u.__a||"u-"+slug(u.name))+'"><header><h3>'+e(u.__t||u.name)+'</h3><span>'+e(u.models==null?"":u.models)+' '+(u.models===1?'model':'modele')+'</span></header>';
    stats.forEach(function(p){h+=(stats.length>1?'<div class="cps-sub">'+e(p.name)+'</div>':'')+statLine(p)});
    if(chips.length)h+='<div class="cps-kws">'+chips.join("")+'</div>';
    if(rng.length)h+='<div class="cps-sec">Arme ranged</div>'+rng.map(weaponRow).join("");
    if(mel.length)h+='<div class="cps-sec">Arme melee</div>'+mel.map(weaponRow).join("");
    if(long.length)h+='<details class="cps-det"><summary>Abilități ('+long.length+')</summary>'+long.map(function(p){return '<div class="cps-ab"><b>'+e(p.name)+'</b><p>'+text((p.characteristics||{}).Description)+'</p></div>'}).join("")+'</details>';
    if(enh.length)h+=enh.map(function(p){return '<div class="cps-ab cps-enh"><b>'+e(p.name)+'</b><p>'+text((p.characteristics||{}).Description)+'</p></div>'}).join("");
    if(lead){
      /* formate: „…following units: ■ A ■ B” sau „…attached to: A, B.” */
      var tail=lead.indexOf("■")>=0?lead.slice(lead.indexOf("■")):lead.slice(lead.lastIndexOf(":")+1);
      var targets=tail.split(/■|,|\s+or\s+/).map(function(t){return t.replace(/\.\s*$/,"").trim()}).filter(Boolean);
      var links=targets.map(function(t){var T=t.toUpperCase(),m=(all||[]).filter(function(x){var N=String(x.name).toUpperCase();return x!==u&&(T.indexOf(N)>=0||N.indexOf(T)>=0)})[0];
        return m?'<button type="button" class="cps-jump" data-jump="'+e(m.__a||"u-"+slug(m.name))+'">'+e(m.name)+' →</button>':'<span>'+e(t)+'</span>'});
      h+='<div class="cps-lead"><button type="button" class="cpk" data-rule-id="leader">Leader</button> Poate conduce: '+(links.join(", ")||e(lead))+'</div>';
    }
    if((u.keywords||[]).length)h+='<p class="cps-kwline">'+e(u.keywords.join(" · "))+'</p>';
    if((u.wargear||[]).length)h+='<details class="cps-det"><summary>Echipament</summary>'+u.wargear.map(function(w){return '<p>'+e(w.name)+'</p>'}).join("")+'</details>';
    return h+'</article>';
  }
  /* ---- reguli ---- */
  function ruleCard(x){
    var c=x.characteristics||{},meta=[];
    if(c.DP)meta.push(c.DP);if(c["Force Disposition"])meta.push(c["Force Disposition"]);
    var body=Object.keys(c).filter(function(k){return k!=="DP"&&k!=="Force Disposition"&&String(c[k]||"").trim()}).map(function(k){return (k==="Description"||k==="Rule"?'':'<b class="cps-k">'+e(k)+'</b>')+'<p>'+text(c[k])+'</p>'}).join("");
    return '<article class="cps-rule" id="r-'+e(slug(x.name))+'"><header><h3>'+e(x.name)+'</h3>'+(meta.length?'<span>'+e(meta.join(" · "))+'</span>':'')+'</header>'+body+'</article>';
  }
  function rulesHtml(r){
    var R=r.rules||[],h="";
    [["Composition","Alegerea unităților"],["Army Rule","Regula armatei"],["Detachment","Detașament"],["Enhancement","Enhancements"],["Secondary Objective","Obiective secundare"]].forEach(function(t){
      var items=R.filter(function(x){return x.type===t[0]});if(items.length)h+='<h4 class="cps-h">'+t[1]+'</h4>'+items.map(ruleCard).join("");
    });
    return h||'<p class="empty">Nu există reguli locale pentru această patrulă.</p>';
  }
  function timing(when){var w=String(when||"").toLowerCase();if(/opponent|enemy|adversar|inamic/.test(w))return ["opp","Tura adversarului"];if(/any phase|either player|either turn|oricare|orice fază/.test(w))return ["any","Oricare tură"];return ["you","Tura ta"]}
  function stratsHtml(r){
    var S=(r.rules||[]).filter(function(x){return x.type==="Stratagem"});
    return S.map(function(x){var c=x.characteristics||{},t=timing(c.When||c.WHEN);
      return '<article class="cps-strat t-'+t[0]+'"><header><h3>'+e(x.name)+'</h3><span class="cps-cp">'+e(c.CP||"?")+' CP</span></header><div class="cps-pill">'+t[1]+'</div>'+
        (c.When?'<p><b>WHEN</b> '+text(c.When)+'</p>':'')+(c.Target?'<p><b>TARGET</b> '+text(c.Target)+'</p>':'')+(c.Effect?'<p><b>EFFECT</b> '+text(c.Effect)+'</p>':'')+(c.Restrictions?'<p><b>RESTRICTIONS</b> '+text(c.Restrictions)+'</p>':'')+'</article>'}).join("")||'<p class="empty">Nu există stratageme locale pentru această patrulă.</p>';
  }
  function missionHtml(r){
    var m=r.mission;
    if(!m){
      var sec=(r.rules||[]).filter(function(x){return x.type==="Secondary Objective"});
      if(String(r.edition)==="10")return '<p class="cps-kwline">În ediția 10, misiunea primară se alege din pachetul de misiuni Combat Patrol și e aceeași pentru ambele patrule; în aplicație, meciul folosește misiunea de rezervă. Patrula ta aduce obiectivele secundare de mai jos.</p>'+(sec.length?'<h4 class="cps-h">Obiective secundare</h4>'+sec.map(ruleCard).join(""):'');
      return '<p class="empty">Misiunea acestei patrule nu este disponibilă local.</p>';
    }
    return '<article class="cps-rule"><header><h3>'+e(m.name)+'</h3>'+(m.status==="fan-made-fallback"||m.fanMade?'<span>neoficială</span>':'')+'</header>'+(m.summary?'<p>'+text(m.summary)+'</p>':'')+(m.missionRule?'<b class="cps-k">Mission rule</b><p>'+text(m.missionRule)+'</p>':'')+
      (m.scoring||[]).map(function(x){return '<p>• '+text(x)+'</p>'}).join("")+(m.deployment?'<b class="cps-k">Deployment</b><p>'+text(m.deployment)+'</p>':'')+(m.note?'<p class="cps-kwline">'+text(m.note)+'</p>':'')+'</article>';
  }
  function unitsHtml(r){var U=r.units||[];return U.length?'<div class="cps-jumps">'+U.map(function(u){return '<button type="button" class="sm ghost" data-jump="'+e(u.__a||"u-"+slug(u.name))+'">'+e(u.__t||u.name)+'</button>'}).join("")+'</div>'+U.map(function(u){return unitHtml(u,U)}).join(""):'<p class="empty">Nu există datasheets locale pentru această patrulă.</p>'}
  var TABS=[["rules","Reguli"],["units","Unități"],["strats","Stratageme"],["mission","Misiune"]];
  function tabsHtml(cur){return '<div class="cps-tabs" role="tablist">'+TABS.map(function(t){return '<button type="button" role="tab" data-cps-tab="'+t[0]+'" class="'+(t[0]===cur?'on':'')+'" aria-selected="'+(t[0]===cur)+'">'+t[1]+'</button>'}).join("")+'</div>'}
  function bodyHtml(r,tab){return tab==="units"?unitsHtml(r):tab==="strats"?stratsHtml(r):tab==="mission"?missionHtml(r):rulesHtml(r)}
  /* previzualizare fișă (la alegerea patrulei în turneu / meci): panou lateral cu aceleași tab-uri ca în bibliotecă */
  var PV=null,PVK=null;
  function preview(key,tab){
    var r=record(key);if(!r)return;PVK=key;
    if(!PV){PV=document.createElement("div");PV.className="jr-sheet cps-pv";PV.hidden=true;
      PV.innerHTML='<div class="jr-sheet-panel" role="dialog" aria-modal="true"><div class="jr-sheet-head"><b class="cps-pv-t"></b><button type="button" class="jr-x" aria-label="Închide">×</button></div><div class="jr-sheet-body"></div></div>';
      document.body.appendChild(PV);
      PV.addEventListener("click",function(ev){
        if(ev.target===PV||ev.target.closest(".jr-x")){PV.hidden=true;if(!document.querySelector(".strat-modal:not([hidden])"))document.body.classList.remove("modal-open");return}
        var tb=ev.target.closest("[data-cps-tab]");if(tb){ev.stopPropagation();preview(PVK,tb.getAttribute("data-cps-tab"))}
      });
      document.addEventListener("keydown",function(ev){if(ev.key==="Escape"&&PV&&!PV.hidden)PV.querySelector(".jr-x").click()});
    }
    tab=tab||"units";
    PV.querySelector(".cps-pv-t").textContent=shortName(r)+" · "+(r.faction||"");
    var b=PV.querySelector(".jr-sheet-body");b.innerHTML='<div class="cps-wrap">'+tabsHtml(tab)+bodyHtml(r,tab)+'</div>';b.scrollTop=0;
    PV.hidden=false;document.body.classList.add("modal-open");
  }
  /* clicuri comune: keyword → regulă, salt la unitate */
  document.addEventListener("click",function(ev){
    var pv=ev.target.closest&&ev.target.closest("[data-cp-preview]");
    if(pv){ev.preventDefault();ev.stopPropagation();preview(pv.getAttribute("data-cp-preview"));return}
    var k=ev.target.closest&&ev.target.closest("[data-rule-id]");
    if(k&&window.JHRulesSheet){ev.preventDefault();JHRulesSheet.openRule(k.getAttribute("data-rule-id"));return}
    var j=ev.target.closest&&ev.target.closest("[data-jump]");
    if(j){var id=j.getAttribute("data-jump"),t=document.getElementById(id),tab=(j.closest(".jr-sheet-body")||document).querySelector('[data-cps-tab="rules"]');
      if(!t&&id.indexOf("r-")===0&&tab){tab.click();t=document.getElementById(id)}
      if(t){t.scrollIntoView({behavior:"smooth",block:"start"});t.classList.add("cps-flash");setTimeout(function(){t.classList.remove("cps-flash")},1200)}}
  });
  return {preview:preview,CAT:CAT,GROUPS:GROUPS,list:list,record:record,shortName:shortName,unitHtml:unitHtml,unitsHtml:unitsHtml,rulesHtml:rulesHtml,stratsHtml:stratsHtml,missionHtml:missionHtml,tabsHtml:tabsHtml,bodyHtml:bodyHtml,TABS:TABS};
})();
