/* Componenta comună pentru reguli: căutare, fișe compacte, favorite, link direct.
   Folosită de rules.html (pagina completă) și de match.html (panoul „Reguli” din meci).
   Datele vin din js/rules-data.js (RULES_DATA); textele sunt în română, traducerea EN o face i18n.js. */
window.JHRules=(function(){
  var FAVK="jh-rulefav",IDX=null;
  var CATS=["Bazele","Atac","Fazele turei","Teren & obiective","Stratageme & acțiuni","Avansat","Abilități","Meme Protocols"];
  var FAVCAT="★ Favorite";
  function e(s){return String(s==null?"":s).replace(/[&<>"]/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}
  function t(s){return window.JH_t?window.JH_t(s):s}
  function all(){return window.RULES_DATA||[]}
  function byId(id){var a=all();for(var i=0;i<a.length;i++)if(a[i].id===id)return a[i];return null}
  function favs(){try{return JSON.parse(localStorage.getItem(FAVK))||[]}catch(x){return []}}
  function isFav(id){return favs().indexOf(id)>=0}
  function toggleFav(id){var f=favs(),on=f.indexOf(id)<0;f=f.filter(function(x){return x!==id});if(on)f.unshift(id);try{localStorage.setItem(FAVK,JSON.stringify(f))}catch(x){}return on}
  function cats(){var have={};all().forEach(function(r){have[r.cat]=1});return CATS.filter(function(c){return have[c]}).concat(Object.keys(have).filter(function(c){return CATS.indexOf(c)<0}))}
  /* căutare fără diacritice, în RO + EN + cuvinte-cheie; toate cuvintele căutate trebuie să apară */
  function norm(s){return String(s||"").toLocaleLowerCase("ro").normalize("NFD").replace(/[̀-ͯ]/g,"")}
  function index(){
    if(IDX)return IDX;IDX={};
    all().forEach(function(r){
      var ro=r.ro||{},parts=[r.name,r.ref,(r.tags||[]).join(" "),ro.summary,ro.example,ro.howto,ro.pitfalls];
      var head=norm(r.name+" "+(r.tags||[]).join(" ")+" "+t(r.name));
      IDX[r.id]={head:head,body:norm(parts.join(" ")+" "+parts.map(t).join(" "))};
    });return IDX;
  }
  function search(q,cat){
    var ix=index(),words=norm(q).split(/\s+/).filter(Boolean),fav=favs();
    var list=all().filter(function(r){
      if(cat===FAVCAT){if(fav.indexOf(r.id)<0)return false}else if(cat&&cat!=="Toate"&&r.cat!==cat)return false;
      return words.every(function(w){return ix[r.id].body.indexOf(w)>=0});
    });
    if(words.length)list=list.map(function(r,i){var h=ix[r.id].head,s=0;words.forEach(function(w){if(h.indexOf(w)===0)s+=3;else if(h.indexOf(w)>=0)s+=2});return {r:r,s:s,i:i}}).sort(function(a,b){return b.s-a.s||a.i-b.i}).map(function(x){return x.r});
    else if(cat===FAVCAT)list.sort(function(a,b){return fav.indexOf(a.id)-fav.indexOf(b.id)});
    return list;
  }
  function cardHtml(r){
    var f=isFav(r.id);
    return '<article class="jr-card" tabindex="0" data-rule="'+e(r.id)+'"><div class="jr-card-main"><div class="jr-meta">'+e(r.cat)+' · '+e(r.ref)+'</div><h3>'+e(r.name)+'</h3><p>'+e((r.ro||{}).summary)+'</p></div>'+
      '<button type="button" class="jr-star'+(f?' on':'')+'" data-fav="'+e(r.id)+'" aria-pressed="'+f+'" aria-label="Favorite">'+(f?'★':'☆')+'</button></article>';
  }
  function sec(h,txt,cls){return txt?'<section'+(cls?' class="'+cls+'"':'')+'><h4>'+h+'</h4><p>'+e(txt)+'</p></section>':''}
  function detailHtml(r){
    var ro=r.ro||{},f=isFav(r.id);
    return '<div class="jr-actions"><button type="button" class="sm ghost jr-favbtn'+(f?' on':'')+'" data-fav="'+e(r.id)+'">'+(f?'★ În favorite':'☆ Adaugă la favorite')+'</button><button type="button" class="sm ghost" data-share="'+e(r.id)+'">🔗 Trimite link</button></div>'+
      sec("Regula pe scurt",ro.summary)+sec("Exemplu",ro.example)+sec("Cum o aplici la masă",ro.howto)+sec("Excepții și greșeli frecvente",ro.pitfalls,"jr-warn")+
      '<p class="jr-source">'+(r.cat==="Meme Protocols"?'Regulă de casă, neoficială.':'Sursă: Warhammer 40,000 Core Rules · '+e(r.ref)+'. Rezumat explicativ; textul oficial are prioritate.')+'</p>';
  }
  function link(id){return location.origin+location.pathname.replace(/[^\/]*$/,"")+"rules.html#"+id}
  function share(id){
    var r=byId(id),u=link(id);
    if(navigator.share)return navigator.share({title:r?t(r.name):"JoiHammer",url:u}).catch(function(){});
    var done=function(){App&&App.nToast?App.nToast({ic:"🔗",t:"Link copiat",b:u,u:u}):alert(t("Link copiat")+": "+u)};
    if(navigator.clipboard)navigator.clipboard.writeText(u).then(done,function(){prompt("Link",u)});else prompt("Link",u);
  }
  function paintStars(root,id,on){
    root.querySelectorAll('[data-fav="'+id+'"]').forEach(function(b){
      b.classList.toggle("on",on);b.setAttribute("aria-pressed",on);
      b.textContent=b.classList.contains("jr-favbtn")?(on?"★ În favorite":"☆ Adaugă la favorite"):(on?"★":"☆");
    });
  }
  return {all:all,byId:byId,cats:cats,FAVCAT:FAVCAT,favs:favs,isFav:isFav,toggleFav:toggleFav,search:search,cardHtml:cardHtml,detailHtml:detailHtml,share:share,paintStars:paintStars,reindex:function(){IDX=null}};
})();

/* Panoul „Reguli” din meci: se încarcă la prima apăsare (datele regulilor nu încetinesc ecranul de meci). */
window.JHRulesSheet=(function(){
  var QUICK=[["cover","Cover"],["charge","Charge"],["fight","Fight"],["battle-shock","Battle-shock"],["objective","Obiective"],["deep strike","Deep Strike"],["stratagem","Stratageme"]];
  var st={q:"",open:null},el=null;
  function e(s){return String(s==null?"":s).replace(/[&<>"]/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}
  function ensureData(cb){
    if(window.RULES_DATA)return cb();
    var s=document.createElement("script");s.src="js/rules-data.js";s.onload=cb;s.onerror=function(){alert("Regulile nu s-au putut încărca.")};document.head.appendChild(s);
  }
  function build(){
    el=document.createElement("div");el.className="jr-sheet";el.hidden=true;
    el.innerHTML='<div class="jr-sheet-panel" role="dialog" aria-modal="true" aria-label="Reguli"><div class="jr-sheet-head"><button type="button" class="jr-back" hidden aria-label="Înapoi">‹</button><input type="search" class="jr-q" placeholder="Caută o regulă: cover, charge, lethal hits…"><button type="button" class="jr-x" aria-label="Închide">×</button></div><div class="jr-sheet-body"></div></div>';
    document.body.appendChild(el);
    var q=el.querySelector(".jr-q");
    q.addEventListener("input",function(){st.q=q.value;st.open=null;paint()});
    el.addEventListener("click",function(ev){
      if(ev.target===el||ev.target.closest(".jr-x"))return close();
      if(ev.target.closest(".jr-back")){st.open=null;return paint()}
      var f=ev.target.closest("[data-fav]");if(f){var id=f.dataset.fav,on=JHRules.toggleFav(id);JHRules.paintStars(el,id,on);return}
      var sh=ev.target.closest("[data-share]");if(sh)return JHRules.share(sh.dataset.share);
      var qk=ev.target.closest("[data-quick]");if(qk){st.q=qk.dataset.quick;q.value=st.q;return paint()}
      var c=ev.target.closest("[data-rule]");if(c){st.open=c.dataset.rule;paint();el.querySelector(".jr-sheet-body").scrollTop=0}
    });
    el.addEventListener("keydown",function(ev){if(ev.key==="Enter"){var c=ev.target.closest&&ev.target.closest("[data-rule]");if(c){st.open=c.dataset.rule;paint()}}});
    document.addEventListener("keydown",function(ev){if(ev.key==="Escape"&&!el.hidden){if(st.open){st.open=null;paint()}else close()}});
  }
  function paint(){
    var body=el.querySelector(".jr-sheet-body"),back=el.querySelector(".jr-back");
    back.hidden=!st.open;
    if(st.open){var r=JHRules.byId(st.open);body.innerHTML='<div class="jr-meta">'+e(r.cat)+' · '+e(r.ref)+'</div><h2 class="jr-title">'+e(r.name)+'</h2>'+JHRules.detailHtml(r);return}
    var h="";
    if(!st.q){
      var fv=JHRules.favs().map(JHRules.byId).filter(Boolean);
      h+='<div class="jr-quick">'+QUICK.map(function(x){return '<button type="button" class="sm ghost" data-quick="'+e(x[0])+'">'+e(x[1])+'</button>'}).join("")+'</div>';
      h+=fv.length?'<h4 class="jr-h">★ Favorite</h4>'+fv.map(JHRules.cardHtml).join(""):'<p class="jr-hint">Apasă ☆ pe o regulă ca s-o ai aici, la îndemână, în fiecare meci.</p>';
    }else{
      var res=JHRules.search(st.q,"Toate");
      h+=res.length?res.slice(0,40).map(JHRules.cardHtml).join(""):'<p class="empty">Nu am găsit reguli pentru căutarea aceasta.</p>';
    }
    body.innerHTML=h;
  }
  function open(q){
    ensureData(function(){
      if(!el)build();
      st.q=q||"";st.open=null;el.querySelector(".jr-q").value=st.q;paint();
      document.body.appendChild(el);el.hidden=false;document.body.classList.add("modal-open");
      if(!matchMedia("(pointer:coarse)").matches)el.querySelector(".jr-q").focus();
    });
  }
  function close(){if(el){el.hidden=true;if(!document.querySelector(".strat-modal:not([hidden]),.modal:not([hidden]),[role=dialog]:not([hidden]):not(.jr-sheet-panel)"))document.body.classList.remove("modal-open")}}
  /* deschide direct o regulă (ex. keyword de armă din fișele Combat Patrol); fără potrivire → căutare */
  function openRule(id,fallbackQ){
    ensureData(function(){
      if(!el)build();
      var r=JHRules.byId(id);
      st.q=r?"":(fallbackQ||String(id).replace(/-/g," "));st.open=r?id:null;el.querySelector(".jr-q").value=st.q;paint();
      document.body.appendChild(el);el.hidden=false;document.body.classList.add("modal-open");
    });
  }
  return {open:open,openRule:openRule,close:close};
})();
