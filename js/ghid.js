/* ghid.html: broșura „Ce poate JoiHammer”. Capitole cu toate funcțiile aplicației și link direct spre fiecare. */
var GHID=[
  {i:"⚔️",t:"La masa de joc",d:"Tot ce îți trebuie în timpul unei bătălii.",L:[
    ["🤝","Joc nou","Un singur loc pentru orice joc: 2 jucători sau 3–4, Warhammer 40K sau Combat Patrol. Aplicația ține VP, CP și runda pentru fiecare, cu undo pentru orice greșeală, și îți sugerează adversari pe măsura ta.","friendly.html"],
    ["🔥","Bătălii cu 3–4 jucători","Free-for-all sau 2 contra 2. Fiecare își trece punctele în cardul lui, ordinea se trage la zar, CP-ul vine singur la fiecare tură.","multi.html"],
    ["🛡️","Combat Patrol","Potrivire automată a patrulelor și meciuri cu fișele patrulei la îndemână.","combat-patrol.html"],
    ["🎓","Modul ucenic","Un ghid care te ia fază cu fază prin tura ta, cu regula completă la un tap. Pornește singur în primele 3 bătălii; îl controlezi din Profil › Sistem.","profile.html"],
    ["📖","Reguli","Regulile de bază în română, căutabile, cu favorite. Se deschid și direct din meci.","rules.html"],
    ["⚡","Stratageme","Stratagemele de bază, cu costul și momentul în care se folosesc.","stratagems.html"],
    ["🎯","Misiuni","Misiunile primare și secundare, cu ce se punctează și când.","missions.html"]
  ]},
  {i:"🏆",t:"Competiție",d:"Pentru cei care vor să știe cine e cel mai bun.",L:[
    ["🏟️","Turnee","Turnee elvețiene sau eliminatorii, cu perechi generate automat și clasament live.","tournaments.html"],
    ["📺","Ecranul de turneu","Clasamentul pe televizor, cu încoronarea campionului la final.","tv.html"],
    ["🕹️","Mini-jocuri","Ultima redută, Expediția și Zbor prin Warp: jocuri scurte cu armata ta, în lumea 40k. Înainte de fiecare vezi tabela de scoruri a grupului.","arcade.html"],
    ["🖥️","Ecranul serii de joc","Pentru televizorul din magazin într-o seară obișnuită: scoruri live, harta Sectorului și clasamentul, rotite automat.","seara.html"],
    ["👁️","Live","Urmărești o bătălie în desfășurare, tură cu tură.","watch.html"],
    ["📈","Clasament și ELO","Fiecare victorie mută ratingul în funcție de cât de greu era adversarul. Șansele apar înainte de meci, iar surprizele și doborârea liderului aduc bonus.","stats.html"],
    ["📊","Performanța armatelor","Ce armate câștigă, contra cui și cât de des sunt jucate.","army-stats.html"],
    ["🗺️","Campania Dominatus","O campanie narativă pe hartă, cu ordine, recompense și meciuri generate automat.","dominatus.html"]
  ]},
  {i:"🌌",t:"Legenda grupului",d:"Lucrurile care rămân după ce se strâng miniaturile.",L:[
    ["🪐","Sectorul JoiHammer","O hartă galactică permanentă. Fiecare victorie cucerește un sistem de la cel învins. Adminul pornește sezoane noi.","sector.html"],
    ["🌀","Evenimentele Sectorului","Din când în când harta se schimbă singură: furtuni warp, răzvrătiri, invazii xenos, cruciade. Fiecare eveniment vine cu un briefing animat.","sector.html"],
    ["💠","Relicve și Relicvar","60 de relicve unice de capturat în Sector. Cele luate rămân ale tale pentru totdeauna și apar în Relicvarul din profil.","profile.html#relicvar"],
    ["📜","Codexul grupului","Cartea grupului: cronica marilor momente și câte o pagină pentru fiecare comandant.","codex.html"],
    ["⭐","Meciul lunii","Votați cea mai tare bătălie a lunii trecute. Câștigătoarea intră în Codex.","index.html#motmSec"],
    ["🎖️","Onoruri","14 onoruri câștigate pe câmpul de luptă: de la Primul sânge la Mentor.","profile.html"],
    ["🧠","Analiza cogitatorului","Punctele tale tari și slabe, adversarii incomozi și armata cu care joci cel mai bine.","profile.html"]
  ]},
  {i:"🛡️",t:"Identitatea ta",d:"Cum te vede restul grupului.",L:[
    ["👥","Profilele jucătorilor","Atinge numele unui jucător, în meci sau în clasament, ca să-i vezi armata, ratingul, onorurile și cum stați față în față.","players.html"],
    ["⚜️","Heraldică","Un blazon în spiritul armatei tale, cu simbol, culori și diviziune la alegere. Apare peste tot lângă numele tău.","profile.html"],
    ["🪖","Forțe și misiuni","Armata, warlord-ul și misiunile preferate, gata completate când pornești un meci.","profile.html"],
    ["🤝","Mentor","Alegi un jucător cu experiență care să te ajute. El primește onoare când tu joci.","profile.html"],
    ["🔔","Notificări","Invitații, rezultate de confirmat și turnee noi, într-un singur loc.","index.html"],
    ["📱","Aplicație pe telefon","Instalează JoiHammer pe ecranul principal: pornește ca o aplicație și merge și cu semnal slab.","profile.html"]
  ]}
];
App.start(function(){
  var h='<div class="gx-hero"><div class="gx-orn">✠</div><h1>Ce poate JoiHammer</h1><p>Tot ce face aplicația grupului, pe scurt. Atinge un card ca să-l deschizi.</p><nav class="gx-toc">'+GHID.map(function(c,i){return '<a href="#gx'+i+'">'+c.i+' '+esc(c.t)+'</a>'}).join("")+'</nav></div>';
  GHID.forEach(function(c,i){
    h+='<section class="gx-ch" id="gx'+i+'"><div class="gx-cht"><span>'+c.i+'</span><div><h2>'+esc(c.t)+'</h2><p>'+esc(c.d)+'</p></div></div><div class="gx-grid">'
      +c.L.map(function(x,j){return '<a class="gx-card gx-rv" style="--j:'+j+'" href="'+x[3]+'"><span class="gx-ic">'+x[0]+'</span><b>'+esc(x[1])+'</b><p>'+esc(x[2])+'</p><em>Deschide →</em></a>'}).join("")+'</div></section>';
  });
  h+='<p class="gx-end">✠ Pentru Împărat, și pentru joia următoare. ✠</p>';
  $("gx").innerHTML=h;
  var cards=document.querySelectorAll(".gx-rv");
  if(!("IntersectionObserver" in window)||document.documentElement.classList.contains("jh-reduced")){[].forEach.call(cards,function(c){c.classList.add("on")});return}
  var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add("on");io.unobserve(e.target)}})},{threshold:.12});
  [].forEach.call(cards,function(c){io.observe(c)});
});
