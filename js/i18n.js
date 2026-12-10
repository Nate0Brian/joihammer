/* JoiHammer i18n — engleză (implicit) / română.
   Aplicația e scrisă în română; în modul EN textul afișat e tradus la runtime
   (noduri text + atribute + alert/confirm/prompt), deci logica aplicației rămâne neatinsă.
   Se încarcă în <head>, înaintea celorlalte scripturi. */
(function(){
  var KEY="jh-lang",L="en";
  try{L=localStorage.getItem(KEY)==="ro"?"ro":"en"}catch(e){}
  window.JH_LANG=L;
  /* preferința „Animații reduse” din Profil (jh-anim=reduced): oprește animațiile pe tot site-ul, ca setarea de sistem „mișcare redusă” */
  try{window.JH_ANIM_REDUCED=localStorage.getItem("jh-anim")==="reduced"}catch(e){window.JH_ANIM_REDUCED=false}
  if(window.JH_ANIM_REDUCED)document.documentElement.classList.add("jh-reduced");
  /* meniul de jos de pe telefon: dacă a rămas strâns, pagina pornește direct cu el strâns (vezi App.navAuto în common.js) */
  try{if(localStorage.getItem("jh-nav")==="collapsed")document.documentElement.classList.add("jh-nav-col")}catch(e){}
  window.JH_setAnim=function(reduced){try{if(reduced)localStorage.setItem("jh-anim","reduced");else localStorage.removeItem("jh-anim")}catch(e){}location.reload()};
  document.documentElement.lang=L;
  window.JH_setLang=function(l){try{localStorage.setItem(KEY,l==="ro"?"ro":"en")}catch(e){}location.reload()};
  window.JH_t=function(s){return s};
  /* butonul EN | RO (nav + login) */
  window.JH_langToggleHtml=function(cls){
    return '<span class="lang-switch '+(cls||'')+'" data-no-i18n>'+
      '<button type="button" class="'+(L==="en"?"on":"")+'" onclick="JH_setLang(\'en\')" aria-label="English">EN</button>'+
      '<button type="button" class="'+(L==="ro"?"on":"")+'" onclick="JH_setLang(\'ro\')" aria-label="Română">RO</button></span>';
  };
  var D=Object.create(null),RX=[],RXI=[],cache=new Map(),phraseRe=null,phraseMap=null,prefixKeys=[];
  window.JH_EN_ADD=function(o){for(var k in o)if(o[k])D[norm(k)]=o[k];cache.clear();phraseRe=null};
  window.JH_EN_RX=function(list){RX=RX.concat(list);cache.clear()};
  window.JH_EN_RXI=function(list){RXI=RXI.concat(list);cache.clear()};
  if(L!=="en")return;

  /* dicționarele, după pagină */
  var page=(location.pathname.split("/").pop()||"index.html").replace(/\?.*$/,"")||"index.html";
  var areas=["ui","match","cp"];
  if(/^(rules|match)/.test(page))areas.push("rules");
  if(/^(dominatus|match|index)/.test(page))areas.push("dominatus","dominatus-data");
  var base=(document.currentScript&&document.currentScript.src||"js/i18n.js").replace(/i18n\.js(\?.*)?$/,"");
  areas.concat(["patterns"]).forEach(function(a){document.write('<script src="'+base+'i18n/en-'+a+'.js"><\/script>')});

  function norm(s){return String(s).replace(/[\s ]+/g," ").trim()}
  function esc(s){return s.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")}
  function buildPhrases(){
    phraseMap=Object.create(null);
    var ks=Object.keys(D).filter(function(k){return k.length>=4&&k.length<=80&&/\p{L}/u.test(k)}).sort(function(a,b){return b.length-a.length});
    ks.forEach(function(k){phraseMap[k.toLowerCase()]=D[k]});
    prefixKeys=Object.keys(D).sort();
    phraseRe=ks.length?new RegExp("(?<![\\p{L}\\p{N}])(?:"+ks.map(esc).join("|")+")(?![\\p{L}\\p{N}])","giu"):/$^/;
  }
  function capLike(src,out){return /^\p{Lu}/u.test(src)&&/^\p{Ll}/u.test(out)?out.charAt(0).toUpperCase()+out.slice(1):out}
  function trCore(c){
    if(D[c]!==undefined)return D[c];
    for(var i=0;i<RX.length;i++){var m=c.match(RX[i][0]);if(m&&m[0]===c){var r=RX[i][1];return typeof r==="function"?r.apply(null,m):c.replace(RX[i][0],r)}}
    if(!phraseRe)buildPhrases();
    /* etichete salvate trunchiate în istoricul meciului („… dacă a”): caută cheia care începe cu fragmentul */
    var cuts=[0],re=/(^|\s)[·–]\s/g,mm;while((mm=re.exec(c)))cuts.push(mm.index+mm[0].length);
    for(var ci=0;ci<cuts.length;ci++){
      var p=c.slice(cuts[ci]);if(p.length<15)continue;
      var t=D[p];
      if(t===undefined){var lo=0,hi=prefixKeys.length;while(lo<hi){var mid=(lo+hi)>>1;if(prefixKeys[mid]<p)lo=mid+1;else hi=mid}
        var k=prefixKeys[lo];if(k&&k.indexOf(p)===0){t=D[k];if(t.length>p.length+8)t=t.slice(0,p.length+5).replace(/\s+\S*$/,"")+"…"}}
      if(t!==undefined){c=c.slice(0,cuts[ci])+t;break}
    }
    var out=c.replace(phraseRe,function(w){var t=phraseMap[w.toLowerCase()];return t===undefined?w:capLike(w,t)});
    for(var j=0;j<RXI.length;j++)out=out.replace(RXI[j][0],RXI[j][1]);
    return out;
  }
  function tr(s){
    if(s==null)return s;s=String(s);
    if(!/\p{L}/u.test(s))return s;
    if(cache.has(s))return cache.get(s);
    var lead=s.match(/^[\s ]*/)[0],trail=s.slice(lead.length).match(/[\s ]*$/)[0];
    var core=norm(s),out=s;
    if(core){var t=trCore(core);if(t!==core)out=lead+t+trail}
    if(cache.size>20000)cache.clear();
    cache.set(s,out);return out;
  }
  window.JH_t=tr;

  var SKIP={SCRIPT:1,STYLE:1,TEXTAREA:1,NOSCRIPT:1,CODE:1};
  var ATTRS=["placeholder","title","aria-label","alt"];
  var last=new WeakMap(),lastA=new WeakMap();
  function setA(el,a,v){var t=tr(v);if(t===v)return;var m=lastA.get(el);if(!m){m={};lastA.set(el,m)}m[a]=t;el.setAttribute(a,t)}
  function seenA(el,a,v){var m=lastA.get(el);return !!m&&m[a]===v}
  function skipEl(el){
    for(var e=el;e&&e.nodeType===1;e=e.parentNode){if(SKIP[e.tagName]||e.hasAttribute("data-no-i18n")||e.isContentEditable)return true}
    return false;
  }
  function doText(n){
    var v=n.nodeValue;if(!v||last.get(n)===v)return;
    if(n.parentNode&&skipEl(n.parentNode))return;
    var t=tr(v);last.set(n,t);if(t!==v)n.nodeValue=t;
  }
  function doAttrs(el){
    for(var i=0;i<ATTRS.length;i++){var a=ATTRS[i],v=el.getAttribute(a);if(v&&!seenA(el,a,v))setA(el,a,v)}
    if(el.tagName==="INPUT"&&/^(button|submit|reset)$/i.test(el.type)&&el.value){var tv=tr(el.value);if(tv!==el.value)el.value=tv}
  }
  function walk(root){
    if(root.nodeType===3){doText(root);return}
    if(root.nodeType!==1&&root.nodeType!==9&&root.nodeType!==11)return;
    if(root.nodeType===1){if(skipEl(root))return;doAttrs(root)}
    var w=document.createTreeWalker(root,5,{acceptNode:function(n){if(n.nodeType===1&&(SKIP[n.tagName]||n.hasAttribute("data-no-i18n")))return 2;return 1}}),n;
    while((n=w.nextNode())){if(n.nodeType===3)doText(n);else doAttrs(n)}
  }
  var mo=new MutationObserver(function(recs){
    for(var i=0;i<recs.length;i++){var r=recs[i];
      if(r.type==="childList"){for(var j=0;j<r.addedNodes.length;j++)walk(r.addedNodes[j])}
      else if(r.type==="characterData")doText(r.target);
      else if(r.type==="attributes"&&r.target.nodeType===1&&!skipEl(r.target)){var a=r.attributeName,v=r.target.getAttribute(a);if(v&&!seenA(r.target,a,v))setA(r.target,a,v)}
    }
  });
  mo.observe(document.documentElement,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:ATTRS});
  document.addEventListener("DOMContentLoaded",function(){walk(document.documentElement);document.title=tr(document.title)});

  /* dialoguri native */
  function lines(s){return s==null?s:String(s).split("\n").map(tr).join("\n")}
  var A=window.alert,C=window.confirm,P=window.prompt;
  window.alert=function(m){return A.call(window,lines(m))};
  window.confirm=function(m){return C.call(window,lines(m))};
  window.prompt=function(m,d){return P.call(window,lines(m),d)};
})();
