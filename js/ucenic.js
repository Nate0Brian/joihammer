/* Modul ucenic (match.html): un ghid care îl ia pe un jucător nou de mână prin bătălie, fază cu fază.
   Pornit automat pentru cine are sub 3 bătălii încheiate; se poate opri / porni din butonul 🎓 sau din Profil › Sistem.
   Nu modifică meciul: doar citește starea (M) și arată ce urmează, cu link spre regula completă. */
var JHUcenic=(function(){
  var KEY="jh-ucenic",el=null,btn=null,step=0,ctxKey=null,open=true;
  function pref(){try{return localStorage.getItem(KEY)}catch(e){return null}}
  function setPref(v){try{localStorage.setItem(KEY,v)}catch(e){}}
  var SETUP=[
    {t:"Pregătirea bătăliei",b:"Bine ai venit pe câmpul de luptă! Întâi fiecare își alege armata sau patrula și misiunea în cardul lui, apoi apasă butonul de salvare. Aplicația ține scorul pentru amândoi.",r:"armies-units-models"},
    {t:"Atacator și Defender",b:"Câștigătorul unui zar alege cine e Atacator. Defender-ul își alege zona și își așază primul o unitate, apoi alternați până sunt toate pe masă. Uită-te la harta de deployment din meci.",r:"set-up"},
    {t:"Cine începe",b:"Când amândoi sunteți gata, aruncați zarul pentru prima tură (sau apăsați „Zar random”). Cine câștigă decide cine începe. Gata: bătălia are 5 runde, fiecare cu câte o tură pentru fiecare jucător.",r:"battle-round"}
  ];
  var MINE=[
    {t:"Faza de comandă",b:"Începe tura ta. Amândoi primiți 1 CP (aplicația îl adaugă singură). Unitățile tale reduse sub jumătate dau un test de Battle-shock. Verifică ce îți cer misiunile în tura asta.",r:"command-phase"},
    {t:"Faza de mișcare",b:"Mută unitățile pe rând, fiecare până la valoarea M din fișă. Poți face Advance pentru distanță în plus, dar de obicei nu mai tragi și nu mai faci charge cu ea. O unitate în luptă poate doar să se retragă (Fall Back).",r:"movement-phase"},
    {t:"Faza de tragere",b:"Alege o unitate, apoi o țintă pe care o vede și care e în raza armei. Zarurile merg mereu în aceeași ordine: lovește (BS) → rănește (Strength contra Toughness) → adversarul salvează (Save minus AP) → aplici damage-ul.",r:"attack-sequence"},
    {t:"Faza de asalt",b:"O unitate aflată la cel mult 12\" de un inamic poate declara charge: arunci 2D6 și trebuie să ajungi în contact (engagement). Dacă reușești, lovești prima în faza de luptă.",r:"charge-phase"},
    {t:"Faza de luptă",b:"Unitățile în contact se apropie (pile in), lovesc cu armele de corp la corp, apoi se consolidează. Unitățile care au făcut charge luptă primele.",r:"fight-phase"},
    {t:"Sfârșitul turei",b:"Punctează: trece VP-urile pentru obiective și misiunile secundare cu butoanele din cardul tău. Abia apoi apasă „Termină tura”. Dacă ai greșit, există „Undo”.",r:"turn-structure"}
  ];
  var THEIRS=[
    {t:"E tura adversarului",b:"Acum mută și trage adversarul. Tu arunci salvările pentru unitățile tale. Fii atent la ce face: îți poate da ocazia unei stratageme de reacție.",r:"save-rolls"},
    {t:"Reacții cu CP",b:"Stratagemele costă CP și se folosesc în momente precise. De exemplu Fire Overwatch: la finalul mișcării adversarului tragi cu o unitate în el. Le găsești la butonul „Stratageme”.",r:"fire-overwatch"}
  ];
  var END=[{t:"Ultimele puncte",b:"Bătălia s-a terminat. Adăugați punctele de final (dacă misiunea are), apoi unul dintre voi propune scorul final și celălalt îl confirmă.",r:"turn-structure"}];
  var DONE=[{t:"Prima ta bătălie e în arhive!",b:"Felicitări! Rezultatul a intrat în clasament și în ELO-ul tău. Dacă vrei pe cineva care să te ajute în primele meciuri, alege un mentor în Profil › Identitate. Mentorul primește onoruri când joci.",r:null}];
  function mySide(){if(typeof M==="undefined"||!M)return null;return M.a===App.me?"a":M.b===App.me?"b":null}
  function ctx(){
    if(typeof M==="undefined"||!M)return null;var s=mySide();if(!s)return null;
    if(M.status==="done")return {k:"done:"+M.id,L:DONE};
    if(M.status!=="active"&&M.status!=="confirm")return null;
    if(M.first==null)return {k:"setup:"+M.id,L:SETUP};
    if(M.turn>=10||M.status==="confirm")return {k:"end:"+M.id,L:END};
    var a=actS(),r=rd();return a===s?{k:"mine:"+M.id+":"+M.turn,L:MINE,r:r}:{k:"theirs:"+M.id+":"+M.turn,L:THEIRS,r:r};
  }
  function on(){var p=pref();if(p==="on")return true;if(p==="off")return false;return window.JHE&&JHE.state().ready&&JHE.games(App.me)<3}
  function paint(){
    var c=ctx();
    if(!btn&&c){btn=document.createElement("button");btn.type="button";btn.className="uc-btn";btn.setAttribute("aria-label","Modul ucenic");btn.innerHTML="🎓";btn.onclick=function(){if(!on()){setPref("on");open=true}else open=!open;paint()};document.body.appendChild(btn)}
    if(btn)btn.hidden=!c;
    if(!c||!on()||!open){if(el)el.hidden=true;if(btn)btn.classList.toggle("off",!on());return}
    btn.classList.remove("off");
    if(c.k!==ctxKey){ctxKey=c.k;step=0;try{var sv=sessionStorage.getItem("uc:"+c.k);if(sv)step=Number(sv)||0}catch(e){}}
    step=Math.max(0,Math.min(c.L.length-1,step));var S=c.L[step];
    if(!el){el=document.createElement("aside");el.className="uc";el.setAttribute("aria-live","polite");document.body.appendChild(el);
      el.addEventListener("click",function(e){var b=e.target.closest("[data-uc]");if(!b)return;var a=b.getAttribute("data-uc");
        if(a==="next")step++;if(a==="prev")step--;if(a==="hide")open=false;if(a==="off"){setPref("off");open=false}
        if(a==="rule"){var id=b.getAttribute("data-r");if(window.JHRulesSheet&&JHRulesSheet.openRule)JHRulesSheet.openRule(id);else location.href="rules.html#"+id;return}
        try{sessionStorage.setItem("uc:"+ctxKey,String(step))}catch(x){}paint()})}
    el.hidden=false;
    el.innerHTML='<div class="uc-h"><span>🎓 Modul ucenic'+(c.r?' · Runda '+c.r:'')+'</span><button type="button" class="uc-x" data-uc="hide" aria-label="Ascunde ghidul">✕</button></div>'
      +'<div class="uc-steps">'+c.L.map(function(x,i){return '<i class="'+(i<step?"done":i===step?"cur":"")+'"></i>'}).join("")+'</div>'
      +'<div class="uc-b" key="'+step+'"><b>'+esc(S.t)+'</b><p>'+esc(S.b)+'</p></div>'
      +'<div class="uc-f"><button type="button" class="sm ghost" data-uc="prev"'+(step?"":" disabled")+'>◀</button>'+(S.r?'<button type="button" class="sm ghost" data-uc="rule" data-r="'+S.r+'">📖 Regula</button>':'')+(step<c.L.length-1?'<button type="button" class="sm" data-uc="next">'+(c.L===MINE?"Faza următoare":"Mai departe")+' ▶</button>':'<button type="button" class="sm ghost" data-uc="off">Nu mai am nevoie</button>')+'</div>';
    var b2=el.querySelector(".uc-b");if(b2){b2.classList.remove("in");void b2.offsetWidth;b2.classList.add("in")}
  }
  var lastSig="";
  setInterval(function(){if(typeof M==="undefined"||!M||!App.me)return;if(window.JHE&&App.db&&!JHE.state().loading)JHE.whenReady(function(){lastSig=""});var sig=[M.id,M.status,M.first,M.turn,on()].join("|");if(sig!==lastSig){lastSig=sig;paint()}},700);
  return {paint:paint,pref:pref,setPref:setPref};
})();
