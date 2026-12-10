/* Servo-skull pe Home: plutește pe o orbită lentă lângă titlu, din când în când scanează cu ochiul roșu.
   Atins: scanează și spune o replică scurtă. Se oprește când aplicația nu e vizibilă; la „mișcare redusă” stă pe loc. */
var JHServo=(function(){
  var RM=!!window.JH_ANIM_REDUCED||(window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches);
  var SVG='<svg viewBox="0 0 80 80" aria-hidden="true"><defs><radialGradient id="svBone" cx="38%" cy="30%" r="75%"><stop offset="0" stop-color="#f6ecd3"/><stop offset=".55" stop-color="#cdb88e"/><stop offset="1" stop-color="#6e5a3c"/></radialGradient><linearGradient id="svBrass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f0d496"/><stop offset=".45" stop-color="#b08a4e"/><stop offset="1" stop-color="#5a4424"/></linearGradient><linearGradient id="svIron" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8d8a82"/><stop offset=".5" stop-color="#4b4842"/><stop offset="1" stop-color="#23211e"/></linearGradient><radialGradient id="svEye" cx="45%" cy="45%" r="55%"><stop offset="0" stop-color="#fff3dc"/><stop offset=".3" stop-color="#ff6a40"/><stop offset=".75" stop-color="#c0200f"/><stop offset="1" stop-color="#4a0905"/></radialGradient><radialGradient id="svGlow" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="rgba(255,190,100,.95)"/><stop offset=".45" stop-color="rgba(255,140,60,.45)"/><stop offset="1" stop-color="rgba(255,140,60,0)"/></radialGradient></defs><path d="M52 11 L61 1" stroke="url(#svIron)" stroke-width="1.8" stroke-linecap="round"/><path d="M55.5 7.2 L59 8.6" stroke="#5a4424" stroke-width="1.2"/><circle cx="61.3" cy="1.2" r="1.7" fill="#ffb27a" class="sv-tip"/><g class="sv-cable a"><path d="M31 64 C27 68 26 72 23 76" stroke="url(#svIron)" stroke-width="2.4" fill="none" stroke-linecap="round"/><circle cx="28.2" cy="67.5" r="1.4" fill="#b08a4e"/><circle cx="25.4" cy="72.2" r="1.3" fill="#b08a4e"/><path d="M23 76 l-2.6 2.6 M23 76 l1 3.4" stroke="#8d8a82" stroke-width="1.3" stroke-linecap="round"/></g><g class="sv-cable b"><path d="M45 64 C49 68 50 72 53 76" stroke="url(#svIron)" stroke-width="2.4" fill="none" stroke-linecap="round"/><circle cx="47.8" cy="67.5" r="1.4" fill="#b08a4e"/><circle cx="50.6" cy="72.2" r="1.3" fill="#b08a4e"/><path d="M53 76 l2.4 3.6" stroke="#d9d4c6" stroke-width="1" stroke-linecap="round"/></g><path d="M38 6C24 6 15 15 15 28c0 7 2 11 5 14l1 6c0 3 2 5 5 5h24c3 0 5-2 5-5l1-6c3-3 5-7 5-14 0-13-9-22-23-22z" fill="url(#svBone)" stroke="#3b2d1a" stroke-width="1"/><path d="M16 30c1 6 3 10 6 12l-1-8c-2-1-4-2-5-4z" fill="rgba(60,40,20,.35)"/><path d="M60 30c-1 6-3 10-6 12l1-8c2-1 4-2 5-4z" fill="rgba(60,40,20,.35)"/><path d="M22 40c3 1 6 1 9-1M54 40c-3 1-6 1-9-1" stroke="rgba(60,40,20,.5)" stroke-width=".9" fill="none"/><path d="M27 10l2 4-2 3 2 3" stroke="rgba(40,26,12,.6)" stroke-width=".8" fill="none"/><path d="M16.4 21C24 16.6 52 16.6 59.6 21L59.2 25.4C52 21.2 24 21.2 16.8 25.4z" fill="url(#svBrass)" stroke="#3b2d1a" stroke-width=".7"/><circle cx="22" cy="21.2" r=".95" fill="#3b2d1a"/><circle cx="30" cy="20" r=".95" fill="#3b2d1a"/><circle cx="38" cy="19.6" r=".95" fill="#3b2d1a"/><circle cx="46" cy="20" r=".95" fill="#3b2d1a"/><circle cx="54" cy="21.2" r=".95" fill="#3b2d1a"/><path d="M20 31c0-5 5-7 9-6s6 4 5 8-5 5-9 4-5-3-5-6z" fill="#120b06"/><circle cx="27" cy="31.5" r="1.1" fill="#ff5a3c" opacity=".55"/><path d="M55 27c4-2 6-6 5-11" stroke="url(#svIron)" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M56.6 25.6l1.6 1.4M58.6 22.6l1.8.8M59.6 19.2l1.9.2" stroke="#b08a4e" stroke-width=".7"/><circle cx="47" cy="31" r="9.6" fill="url(#svBrass)" stroke="#3b2d1a" stroke-width=".9"/><circle cx="47" cy="31" r="7" fill="#1e1710" stroke="#5a4424" stroke-width="1"/><circle cx="47" cy="31" r="5.1" fill="url(#svEye)" class="sv-eye"/><circle cx="45.4" cy="29.4" r="1.3" fill="#fff6e4" opacity=".9"/><circle cx="38.6" cy="31" r=".8" fill="#3b2d1a"/><circle cx="55.4" cy="31" r=".8" fill="#3b2d1a"/><circle cx="47" cy="22.6" r=".8" fill="#3b2d1a"/><path d="M38 36c-2 2-3 5-2 7l2-1 2 1c1-2 0-5-2-7z" fill="#1a1109"/><path d="M26.5 47.2h23l-.6 5.6H27.1z" fill="#1a1109"/><path d="M27.4 47.4h2.5v3.1c0 .9-.5 1.3-1.25 1.3s-1.25-.4-1.25-1.3z" fill="#eadfc2" stroke="#3b2d1a" stroke-width=".45"/><path d="M30.4 47.4h2.5v3.6999999999999997c0 .9-.5 1.3-1.25 1.3s-1.25-.4-1.25-1.3z" fill="#eadfc2" stroke="#3b2d1a" stroke-width=".45"/><path d="M33.4 47.4h2.5v4.1c0 .9-.5 1.3-1.25 1.3s-1.25-.4-1.25-1.3z" fill="#eadfc2" stroke="#3b2d1a" stroke-width=".45"/><path d="M36.6 47.4h2.5v4.300000000000001c0 .9-.5 1.3-1.25 1.3s-1.25-.4-1.25-1.3z" fill="#eadfc2" stroke="#3b2d1a" stroke-width=".45"/><path d="M39.8 47.4h2.5v4.300000000000001c0 .9-.5 1.3-1.25 1.3s-1.25-.4-1.25-1.3z" fill="#eadfc2" stroke="#3b2d1a" stroke-width=".45"/><path d="M43 47.4h2.5v4.1c0 .9-.5 1.3-1.25 1.3s-1.25-.4-1.25-1.3z" fill="#eadfc2" stroke="#3b2d1a" stroke-width=".45"/><path d="M46 47.4h2.5v3.4999999999999996c0 .9-.5 1.3-1.25 1.3s-1.25-.4-1.25-1.3z" fill="#eadfc2" stroke="#3b2d1a" stroke-width=".45"/><path d="M25 53h26l-2 7c-3 2-17 2-22 0z" fill="url(#svIron)" stroke="#1d1b18" stroke-width=".8"/><circle cx="28.5" cy="56" r="1" fill="#b08a4e"/><circle cx="47.5" cy="56" r="1" fill="#b08a4e"/><path d="M31 57.5h14" stroke="#1d1b18" stroke-width=".7"/><path d="M29 61h18l-3 5H32z" fill="url(#svBrass)" stroke="#3b2d1a" stroke-width=".7"/><path d="M33 62.8h10M34 64.6h8" stroke="#3b2d1a" stroke-width=".6"/><ellipse cx="38" cy="68.5" rx="13" ry="4.2" fill="url(#svGlow)" class="sv-grav"/><g class="sv-seal"><path d="M14.4 41.5l-1.6 12 3.2-.6z" fill="#e8d9b0" stroke="#8a7650" stroke-width=".4"/><path d="M17.4 41.8l1 9.6 2.4-1.6z" fill="#ddcc9e" stroke="#8a7650" stroke-width=".4"/><path d="M13.6 45h2.4M13.4 47.4h2.2M18.2 45.2l1.6-.4" stroke="#6a5a3a" stroke-width=".35"/><circle cx="16" cy="40" r="3.6" fill="#8e1b12" stroke="#4e0d08" stroke-width=".6"/><circle cx="16" cy="40" r="1.6" fill="none" stroke="#c0453a" stroke-width=".5"/></g></svg>';
  var LINES=["Ave Imperator. Sistemele de comandă sunt operaționale.","Scanez câmpul de luptă… niciun eretic detectat. Deocamdată.","Zarurile sunt binecuvântate. Nu garantez rezultatul.","Amintire: vopseaua uscată e o virtute.","Raport: moralul trupelor e ridicat.","Spiritul-mașină al aplicației vă salută.","Recalibrez auspexul. Țineți poziția."];
  var el,bub,raf=0,t0=0,phase=Math.random()*Math.PI*2,lastX=null,scanT=0,bubT=0,host,face=0,faceT=0;
  function say(txt){
    if(!bub)return;
    bub.textContent=window.JH_t?JH_t(txt):txt;
    bub.classList.add("on");clearTimeout(bubT);bubT=setTimeout(function(){bub.classList.remove("on")},3200);
  }
  function scan(){if(!el)return;el.classList.remove("scan");void el.offsetWidth;el.classList.add("scan");clearTimeout(scanT);scanT=setTimeout(function(){el.classList.remove("scan")},1700)}
  function frame(now){
    raf=requestAnimationFrame(frame);
    if(!t0)t0=now;
    var w=host.clientWidth,t=(now-t0)/1000*0.35+phase;
    /* orbită eliptică în jumătatea dreaptă a titlului; scara și opacitatea dau senzația de adâncime */
    var depth=Math.sin(t),cx=w*0.74,rx=Math.max(40,w*0.2),x=cx+Math.cos(t)*rx,y=26+depth*12+Math.sin(now/600)*3;
    var s=0.82+0.18*(depth+1)/2;
    /* întoarcerea: când își schimbă direcția, se rotește treptat în jurul axei verticale (0° = spre dreapta, 180° = spre stânga) */
    if(lastX!=null&&Math.abs(x-lastX)>0.04)faceT=x<lastX?180:0;lastX=x;
    face+=(faceT-face)*0.07;
    el.style.transform="translate("+(x-29).toFixed(1)+"px,"+(y-29).toFixed(1)+"px) scale("+s.toFixed(3)+")";
    el.style.opacity=(0.55+0.45*(depth+1)/2).toFixed(2);
    el.firstChild.style.transform="rotateY("+face.toFixed(1)+"deg) rotate("+(Math.sin(now/900)*4).toFixed(1)+"deg)";
    el.style.zIndex=depth>0?"2":"0";el.style.filter=depth>0?"":"brightness(.7)";
    bub.style.transform="translate("+Math.min(Math.max(x-90,0),w-180).toFixed(1)+"px,"+(y+30).toFixed(1)+"px)";
  }
  function start(){if(RM||raf||document.hidden)return;t0=0;raf=requestAnimationFrame(frame)}
  function stop(){if(raf)cancelAnimationFrame(raf);raf=0}
  function init(){
    host=document.querySelector(".command-heading");if(!host||el)return;
    host.classList.add("has-servo");
    el=document.createElement("button");el.type="button";el.className="servo-skull";el.setAttribute("aria-label",window.JH_t?JH_t("Servo-skull"):"Servo-skull");
    el.innerHTML='<span class="sv-body">'+SVG+'<span class="sv-beam"></span></span>';
    bub=document.createElement("div");bub.className="servo-bubble";bub.setAttribute("role","status");
    host.appendChild(el);host.appendChild(bub);
    if(RM){el.style.transform="translate("+(host.clientWidth*0.8-30)+"px,0)";bub.style.transform="translate("+Math.max(host.clientWidth-200,0)+"px,40px)"}
    el.addEventListener("click",function(){scan();say(LINES[Math.floor(Math.random()*LINES.length)])});
    document.addEventListener("visibilitychange",function(){document.hidden?stop():start()});
    /* scanare spontană, rar */
    setInterval(function(){if(!document.hidden&&Math.random()<0.5)scan()},9000);
    start();
  }
  /* ---------- servo-skull mic pe celelalte pagini: stă într-un colț și ține minte pe unde ai fost ---------- */
  var PAGES={"rules.html":"Reguli","stratagems.html":"Stratageme","tournaments.html":"Turnee","watch.html":"Meciuri live","missions.html":"Misiuni","stats.html":"Clasament","dominatus.html":"Dominatus","profile.html":"Profil","friendly.html":"Meci amical","combat-patrol.html":"Combat Patrol","army-stats.html":"Statistici armate","admin.html":"Admin","index.html":"Home"};
  function T(s){return window.JH_t?JH_t(s):s}
  function ago(ms){var en=window.JH_LANG==="en",m=Math.round(ms/60000),h=Math.round(m/60),d=Math.round(h/24);
    if(m<2)return en?"a minute ago":"acum un minut";if(m<60)return en?m+" minutes ago":"acum "+m+" minute";
    if(h<24)return en?h+(h===1?" hour ago":" hours ago"):"acum "+h+(h===1?" oră":" ore");return en?d+(d===1?" day ago":" days ago"):"acum "+d+(d===1?" zi":" zile")}
  function visits(){
    var page=(location.pathname.split("/").pop()||"index.html"),V={};try{V=JSON.parse(localStorage.getItem("jh-visits"))||{}}catch(e){}
    var prev=V._last||"",rec=V[page]||{n:0,t:0},before=rec.t;rec.n++;rec.t=Date.now();V[page]=rec;V._last=page;
    try{localStorage.setItem("jh-visits",JSON.stringify(V))}catch(e){}
    return {page:page,n:rec.n,before:before,prev:prev,V:V};
  }
  function mini(){
    var page=(location.pathname.split("/").pop()||"index.html");
    if(!PAGES[page]||page==="index.html"||document.querySelector(".servo-mini"))return;
    var v=visits(),name=T(PAGES[page]);
    var m=document.createElement("button");m.type="button";m.className="servo-skull servo-mini";m.setAttribute("aria-label",T("Servo-skull"));
    m.innerHTML='<span class="sv-body">'+SVG+'<span class="sv-beam"></span></span>';
    var b=document.createElement("div");b.className="servo-bubble servo-mini-bubble";b.setAttribute("role","status");
    /* ascuns până când stilurile lui sunt aplicate (altfel apare o clipă ca un buton mare, nestilizat) */
    m.style.visibility="hidden";b.style.visibility="hidden";
    document.body.appendChild(m);document.body.appendChild(b);
    (function chk(n){if(getComputedStyle(m).position==="fixed"){m.style.visibility="";b.style.visibility="";return}if(n<200)setTimeout(function(){chk(n+1)},50)})(0);
    var bt=0;function speak(s){b.textContent=s;b.classList.add("on");clearTimeout(bt);bt=setTimeout(function(){b.classList.remove("on")},3600)}
    function sc(){m.classList.remove("scan");void m.offsetWidth;m.classList.add("scan");setTimeout(function(){m.classList.remove("scan")},1700)}
    function line(){
      var L=[];
      L.push(T("Vizita numărul")+" "+v.n+" "+T("pe pagina")+" "+name+".");
      if(v.before)L.push(T("Ultima dată ai fost aici")+" "+ago(Date.now()-v.before)+".");
      if(v.prev&&v.prev!==page&&PAGES[v.prev])L.push(T("Ai venit de la")+" "+T(PAGES[v.prev])+". "+T("Notez în registru."));
      var top=Object.keys(v.V).filter(function(k){return PAGES[k]}).sort(function(a,c){return v.V[c].n-v.V[a].n})[0];
      if(top&&v.V[top].n>2)L.push(T("Pagina ta preferată")+": "+T(PAGES[top])+" ("+v.V[top].n+"×).");
      if(v.n>=3)L.push(T("Te-ai întors la")+" "+name+". "+T("Din nou."));
      L.push(T("Datele sunt salvate. Omnissiah vede tot."));
      return L[Math.floor(Math.random()*L.length)];
    }
    m.addEventListener("click",function(){sc();speak(line())});
    /* la intrare, uneori comentează singur */
    if(v.n>=3&&Math.random()<0.45)setTimeout(function(){sc();speak(T("Te-ai întors la")+" "+name+". "+T("Din nou."))},1600);
    else if(Math.random()<0.25)setTimeout(function(){sc()},2500);
    setInterval(function(){if(!document.hidden&&Math.random()<0.35)sc()},11000);
  }
  return {init:init,mini:mini,SVG:SVG};
})();
document.addEventListener("DOMContentLoaded",function(){JHServo.mini()});
if(document.readyState!=="loading")JHServo.mini();
