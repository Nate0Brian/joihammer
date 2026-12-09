/* Pagina Rules Reference: categorii, căutare, favorite, link direct (rules.html#<id>).
   Datele: js/rules-data.js · componenta comună: js/rules-ui.js */
var active="Toate";
function renderRules(){
  var a=JHRules.search($("q").value||"",active);
  $("count").textContent=a.length+" reguli găsite · "+JHRules.all().length+" fișe";
  var empty=active===JHRules.FAVCAT&&!$("q").value?'<p class="empty">Încă nu ai reguli favorite. Apasă ☆ pe o fișă ca s-o salvezi aici.</p>':'<p class="empty">Nu am găsit reguli pentru căutarea aceasta.</p>';
  $("results").innerHTML=a.length?a.map(JHRules.cardHtml).join(""):empty;
  document.querySelectorAll("#cats button").forEach(function(b){b.classList.toggle("on",b.dataset.cat===active)});
}
function openRule(id){
  var x=JHRules.byId(id);if(!x)return;
  $("ruleModalTitle").textContent=x.name;$("ruleModalMeta").textContent=x.cat+" · "+x.ref;
  $("ruleModalBody").innerHTML=JHRules.detailHtml(x);
  $("ruleModal").hidden=false;document.body.classList.add("modal-open");$("ruleModalClose").focus();
  if(location.hash!=="#"+id)history.replaceState(null,"","#"+id);
}
function closeRule(){
  $("ruleModal").hidden=true;document.body.classList.remove("modal-open");
  if(location.hash)history.replaceState(null,"",location.pathname+location.search);
}
function fromHash(){var id=decodeURIComponent(location.hash.slice(1));if(id&&JHRules.byId(id))openRule(id);else if(!$("ruleModal").hidden)closeRule()}

App.start(function(){
  $("cats").innerHTML=["Toate",JHRules.FAVCAT].concat(JHRules.cats()).map(function(c){return '<button data-cat="'+esc(c)+'">'+esc(c)+'</button>'}).join("");
  $("cats").addEventListener("click",function(e){var b=e.target.closest("button[data-cat]");if(b){active=b.dataset.cat;renderRules()}});
  $("q").addEventListener("input",renderRules);
  function onFav(e){var f=e.target.closest("[data-fav]");if(!f)return false;var id=f.dataset.fav,on=JHRules.toggleFav(id);JHRules.paintStars(document,id,on);if(active===JHRules.FAVCAT&&!on&&$("results").contains(f))renderRules();return true}
  $("results").addEventListener("click",function(e){if(onFav(e))return;var b=e.target.closest("[data-rule]");if(b)openRule(b.dataset.rule)});
  $("results").addEventListener("keydown",function(e){if(e.key==="Enter"&&e.target.matches("[data-rule]"))openRule(e.target.dataset.rule)});
  $("ruleModalBody").addEventListener("click",function(e){if(onFav(e))return;var s=e.target.closest("[data-share]");if(s)JHRules.share(s.dataset.share)});
  $("ruleModalClose").addEventListener("click",closeRule);
  $("ruleModal").addEventListener("click",function(e){if(e.target===$("ruleModal"))closeRule()});
  document.addEventListener("keydown",function(e){if(e.key==="Escape"&&!$("ruleModal").hidden)closeRule()});
  window.addEventListener("hashchange",fromHash);
  renderRules();fromHash();
});
