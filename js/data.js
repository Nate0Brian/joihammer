/* Datele (misiuni, detașamente, Force Disposition) se citesc din folderul data/ la deschiderea aplicației. */
var FDS=[],FDM={},PRI={},SEC=[],SECV={},WD={},DEPLOYS=[],TWISTS={},DET={},DEPIMG={},DEPNOTE={};
var Data={
  ready:null,
  load:function(){
    if(!Data.ready)Data.ready=Promise.all([
      fetch("data/missions.json",{cache:"no-cache"}).then(function(r){if(!r.ok)throw new Error("data/missions.json: "+r.status);return r.json()}),
      fetch("data/detachments.json",{cache:"no-cache"}).then(function(r){if(!r.ok)throw new Error("data/detachments.json: "+r.status);return r.json()})
    ]).then(function(x){
      var m=x[0];
      FDS=m.fds;FDM=m.fdm;PRI=m.primaries;DEPLOYS=m.deployments;TWISTS=m.twists;DEPIMG=m.deployment_images||{};DEPNOTE=m.deployment_notes||{};
      SEC=[];SECV={};WD={};
      m.secondaries.forEach(function(c){
        SEC.push({n:c.n,fx:c.fx,r:c.r});SECV[c.n]={t:c.t||[],f:c.f||[]};if(c.wd)WD[c.n]=c.wd;
      });
      DET=x[1].armies;
    });
    return Data.ready;
  },
  depImg:function(name,cls){
    var p=DEPIMG[name];
    return p?'<button class="depa dep-preview-trigger" type="button" data-dep-preview="'+esc(p)+'" data-dep-title="'+esc(name)+'" aria-label="Mărește harta '+esc(name)+'"><img class="'+(cls||"dep")+'" src="'+esc(p)+'" alt="Harta '+esc(name)+'" loading="lazy"></button>':'';
  },
  armies:function(){return Object.keys(DET).sort()},
  /* detașamentele unei armate (inclusiv cele moștenite, ex. Space Marines pentru capitole) */
  detsOf:function(army){
    var e=DET[army];if(!e)return [];
    var out=e.detachments.map(function(d){return {n:d.n,fd:d.fd,dp:d.dp,src:army}});
    if(e.inherits&&DET[e.inherits])out=out.concat(DET[e.inherits].detachments.map(function(d){return {n:d.n,fd:d.fd,dp:d.dp,src:e.inherits}}));
    return out;
  },
  /* Force Disposition-urile posibile pentru detașamentele alese */
  fdsFor:function(army,dets){
    var all=Data.detsOf(army),seen={},out=[],any=false;
    (dets||[]).forEach(function(n){
      var d=all.filter(function(x){return x.n===n})[0];
      if(!d)return;
      if(!d.fd){any=true;return}
      if(!seen[d.fd]){seen[d.fd]=1;out.push(d.fd)}
    });
    return any?FDS.slice():out;
  }
};

function newPS(){return {mode:"",ready:false,fixed:[],hand:[],used:[],fresh:[],drawT:-1,rd:false,br:false,log:[],cpEdition:"",cpPatrolId:""}}
function sums(ps,k){
  var by={},fin=0;
  (ps.log||[]).forEach(function(e){if(e.k!==k)return;if(e.f)fin+=e.v;else by[e.r]=(by[e.r]||0)+e.v});
  var t=fin;Object.keys(by).forEach(function(r){t+=Math.min(15,Math.max(0,by[r]))});
  return Math.min(45,Math.max(0,t));
}
function roundVP(ps,k,r){var t=0;(ps.log||[]).forEach(function(e){if(e.k===k&&!e.f&&e.r===r)t+=e.v});return t}
function cpOf(ps,side,events){var n=(ps.log||[]).reduce(function(a,e){return a+(e.k==="cp"?e.v:0)},0),list=events||(side&&typeof M!=="undefined"&&M&&Array.isArray(M.cpAuto)?M.cpAuto:[]);if(side)n+=list.reduce(function(a,e){return a+(e.s===side?e.v:0)},0);return n}
function totalPS(ps){return sums(ps,"pri")+sums(ps,"sec")+(ps.br?10:0)}
/* Combat Patrol: amical (type "combat-patrol") sau meci de turneu Combat Patrol (gameMode "combat-patrol"). */
/* id-ul de patrulă („11-current:draydens-lance”) afișat ca nume lizibil, fără să încarce biblioteca mare */
function cpPatrolLabel(k){k=String(k||"");if(!/^1\d-[a-z]+:/.test(k))return k;return k.split(":")[1].split("-").map(function(w){return w.charAt(0).toUpperCase()+w.slice(1)}).join(" ")}
/* numărul mesei la un meci de turneu: id-ul e tid_runda_index, masa = index+1 */
function tableOf(m){if(!m||m.type!=="tournament")return 0;if(m.table)return m.table;var p=String(m.id||"").split("_");var i=parseInt(p[p.length-1],10);return isNaN(i)?0:i+1}
function isCPMatch(m){return !!m&&(m.type==="combat-patrol"||m.gameMode==="combat-patrol")}
function cpVP(ps){return ((ps&&ps.log)||[]).reduce(function(a,e){return a+(e.k==="cpvp"?(Number(e.v)||0):0)},0)}
/* scorul unei părți ("a"/"b") dintr-un meci, indiferent de format */
function matchVP(m,s){var ps=Object.assign(newPS(),m["s"+s]);return isCPMatch(m)?cpVP(ps):totalPS(ps)}

/* „T R1–2 · 2VP: text” -> {w, min, max, text, v[]} */
function parseLine(s){
  var m=s.match(/^([TCF])(?: (\(orice tură\)|R(\d)(?:–(\d))?(\+)?))? · (.*)$/);
  if(!m)return {w:"T",min:1,max:5,text:s,v:[]};
  var w=m[1],min=w==="C"?2:1,max=5;
  if(m[3]){min=+m[3];max=m[4]?+m[4]:(m[5]?5:min)}
  var vs=[],seen={};
  (m[6].match(/\d+(?= ?VP)/g)||[]).forEach(function(x){if(!seen[x]){seen[x]=1;vs.push(+x)}});
  return {w:w,min:min,max:max,text:m[6],v:vs,any:m[2]==="(orice tură)"};
}
/* eticheta „când se punctează” a unui rând de misiune primară: <b>momentul</b><i>rundele</i> */
function misTag(L){
  var when=L.w==="F"?"La finalul bătăliei":L.any?"La finalul oricărei ture":L.w==="C"?"La finalul Command phase-ului tău":"La finalul turei tale";
  var r=L.w==="F"?"":(L.min===1&&L.max===5)?"în fiecare rundă":L.min===L.max?"Runda "+L.min:L.max===5?"din Runda "+L.min:"Rundele "+L.min+"–"+L.max;
  return '<b>'+when+'</b>'+(r?'<i>'+r+'</i>':'');
}
/* glosarul termenilor folosiți în misiuni */
function misGlossHtml(open){
  var G=[["Obiectiv de acasă","Obiectivul din deployment zone-ul unui jucător. „Al tău” e cel din zona ta; „al adversarului” e cel din zona lui."],
    ["Obiectiv central","Obiectivul (sau obiectivele) din mijlocul câmpului."],
    ["Obiectiv de expansion","Obiectivele din No Man’s Land care nu sunt centrale."],
    ["No Man’s Land","Partea de câmp care nu aparține niciunui deployment zone."],
    ["Teritoriul tău","Jumătatea de câmp de partea ta, cea care conține deployment zone-ul tău."],
    ["În raza unui obiectiv","La cel mult 3\" pe orizontală și 5\" pe verticală de markerul obiectivului."],
    ["Controlezi un obiectiv","Suma OC a modelelor tale aflate în raza lui e mai mare decât a adversarului. Unitățile Battle-shocked au OC 0."],
    ["Complet în (wholly within)","Toate modelele unității se află în zona respectivă."],
    ["Fixed / Tactical","Fixed: alegi 2 secundare la început și le păstrezi tot meciul. Tactical: tragi 2 cărți la începutul fiecărei ture și le schimbi pe parcurs."]];
  return '<details class="mis-gl"'+(open?' open':'')+'><summary>📘 Ce înseamnă termenii</summary><dl>'+G.map(function(g){return '<dt>'+g[0]+'</dt><dd>'+g[1]+'</dd>'}).join("")+'</dl></details>';
}


/* Preview pentru hărțile deployment: modal în aplicație, fără tab/pagină nouă. */
(function(){
  if(window.__jhDeploymentPreviewBound)return;window.__jhDeploymentPreviewBound=true;
  var modal=null;
  function close(){if(!modal)return;modal.hidden=true;document.body.classList.remove("modal-open");var img=modal.querySelector("img");if(img)img.removeAttribute("src");}
  function open(src,title){
    if(!modal){
      modal=document.createElement("div");modal.className="dep-preview-modal";modal.hidden=true;modal.innerHTML='<div class="dep-preview-panel" role="dialog" aria-modal="true" aria-labelledby="depPreviewTitle"><div class="dep-preview-head"><strong id="depPreviewTitle"></strong><button type="button" class="ghost dep-preview-close" aria-label="Închide harta">✕</button></div><img alt="Hartă deployment"></div>';
      document.body.appendChild(modal);
      modal.addEventListener("click",function(e){if(e.target===modal||e.target.closest(".dep-preview-close"))close()});
    }
    modal.querySelector("#depPreviewTitle").textContent=title||"Deployment";
    modal.querySelector("img").src=src;modal.hidden=false;document.body.classList.add("modal-open");
    modal.querySelector(".dep-preview-close").focus();
  }
  document.addEventListener("click",function(e){var b=e.target.closest("[data-dep-preview]");if(b){e.preventDefault();open(b.getAttribute("data-dep-preview"),b.getAttribute("data-dep-title"));}});
  document.addEventListener("keydown",function(e){if(e.key==="Escape"&&modal&&!modal.hidden)close()});
})();
