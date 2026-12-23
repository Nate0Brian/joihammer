var MS=[],QS=new URLSearchParams(location.search),WANT_OPP=QS.get("opp")||"";
function drawForm(){
  var cur=$("opp").value;
  $("opp").innerHTML='<option value="">Alege adversarul…</option>'+App.players.filter(function(p){return p.name!==App.me}).sort(function(x,y){return dn(x.name).localeCompare(dn(y.name),"ro",{sensitivity:"base"})}).map(function(p){return '<option value="'+esc(p.name)+'">'+esc(dn(p.name))+'</option>'}).join("");
  if(cur)$("opp").value=cur;
  /* venit din profilul unui jucător („Provoacă la un meci”): adversarul e deja ales */
  else if(WANT_OPP){$("opp").value=WANT_OPP;if($("opp").value===WANT_OPP)WANT_OPP=""}
  drawSug();
}
/* adversari propuși (ELO apropiat, de mult nejucați); atingerea alege adversarul */
function drawSug(){
  if(!window.JHE||App.isAdmin||!$("sug"))return;
  if(!JHE.state().ready){JHE.whenReady(drawSug);return}
  var h=JHE.suggestHtml(App.me);$("sugW").hidden=!h;$("sug").innerHTML=h;
  var cur=$("opp").value;[].forEach.call(document.querySelectorAll(".elo-sg"),function(b){b.classList.toggle("on",b.getAttribute("data-opp")===cur)});
}
function drawList(ms){
  MS=ms;
  var inv=ms.filter(function(m){return m.status==="invited"});
  $("list").innerHTML=inv.length?inv.map(function(m){
    return m.b===App.me
      ?'<div class="card"><b>'+esc(dn(m.a))+'</b> te invită la un meci '+(m.type==="combat-patrol"?'Combat Patrol':'Warhammer 40K')+'.<div class="vpb"><button class="sm" data-act="acc" data-id="'+m.id+'">Acceptă</button><button class="sm ghost" data-act="dec" data-id="'+m.id+'">Refuză</button></div></div>'
      :'<div class="card">Invitație '+(m.type==="combat-patrol"?'Combat Patrol ':'')+'trimisă lui <b>'+esc(dn(m.b))+'</b>, în așteptare.<div class="vpb"><button class="sm ghost" data-act="dec" data-id="'+m.id+'">Anulează</button></div></div>';
  }).join(""):'<p class="empty">Nicio invitație în așteptare.</p>';
}
function send(){
  if(App.isAdmin)return;
  var opp=$("opp").value;if(!opp){$("st").textContent="Alege un adversar.";return}
  var fg=document.querySelector('input[name="fg"]:checked'),cp=!!fg&&fg.value==="cp";
  /* Combat Patrol: același document ca invitația din pagina Combat Patrol */
  var m=cp?App.newMatch({type:"combat-patrol",a:App.me,b:opp,status:"invited",pa:App.snap(App.me),pb:App.snap(opp),sa:newPS(),sb:newPS()})
         :App.newMatch({type:"friendly",a:App.me,b:opp,status:"invited",pa:App.snap(App.me),pb:App.snap(opp)});
  if(!cp&&$("tw").checked)m.twist=pick(Object.keys(TWISTS));
  App.db.collection("matches").add(m).then(function(){$("st").textContent="Invitație "+(cp?"Combat Patrol ":"")+"trimisă lui "+dn(opp)+"."}).catch(fail);
}
App.start(function(){
  /* adminii nu joacă: văd doar invitațiile, nu pot trimite */
  if(App.isAdmin){$("fform").style.display="none";$("fsub").textContent="Ești admin: nu joci meciuri. Aici vezi doar invitațiile în așteptare.";}
  App.onPlayers=drawForm;App.watchMatches(drawList);
  /* nume afișate schimbate: redesenează lista de adversari și invitațiile */
  document.addEventListener("jh-names",function(){drawForm();if(MS.length)drawList(MS)});
  $("send").onclick=send;
  $("sug").addEventListener("click",function(e){var b=e.target.closest(".elo-sg");if(!b)return;$("opp").value=b.getAttribute("data-opp");drawSug();$("opp").classList.remove("pick-flash");void $("opp").offsetWidth;$("opp").classList.add("pick-flash")});
  $("opp").addEventListener("change",drawSug);
  /* pasul 1: la 3–4 jucători formularul continuă în pagina bătăliilor cu mai mulți jucători, cu jocul deja ales */
  [].forEach.call(document.querySelectorAll('input[name="fn"]'),function(r){r.onchange=function(){if(this.value!=="m")return;var g=document.querySelector('input[name="fg"]:checked');location.href="multi.html?game="+(g&&g.value==="cp"?"cp":"40k")}});
  window.addEventListener("pageshow",function(){var r=document.querySelector('input[name="fn"][value="2"]');if(r)r.checked=true});
  if(QS.get("game")==="cp"){var rc=document.querySelector('input[name="fg"][value="cp"]');if(rc){rc.checked=true;$("twl").hidden=true;$("send").textContent="Trimite invitația Combat Patrol"}}
  [].forEach.call(document.querySelectorAll('input[name="fg"]'),function(r){r.onchange=function(){$("twl").hidden=this.value==="cp";$("send").textContent=this.value==="cp"?"Trimite invitația Combat Patrol":"Trimite invitația"}});
  $("list").addEventListener("click",function(e){
    var el=e.target.closest("button[data-act]");if(!el)return;
    var m=MS.filter(function(x){return x.id===el.getAttribute("data-id")})[0];if(!m)return;
    var ref=App.db.collection("matches").doc(m.id);
    if(el.getAttribute("data-act")==="acc")ref.update({status:"active",pa:App.snapOr(m.a,m.pa),pb:App.snapOr(m.b,m.pb)}).then(function(){location.href="match.html?id="+m.id}).catch(fail);
    else ref.update({status:"declined"}).catch(fail);
  });
});
