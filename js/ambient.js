/* Elemente „vii” pe pagini, în spiritul servo-skull-ului de pe Home. Fiecare stă pe pagina lui și se poate atinge:
   - Login: două lumânări votive; flacăra se clatină la atingere și se înalță când apeși „Intră”.
   - Meci: un tech-priest apare la începutul fiecărei ture cu o binecuvântare; atins, tămâiază zarurile (fără efect în joc).
   - Stratageme: sigilii de puritate pe stratagemele pe care le-ai folosit des; atins, spune de câte ori.
   - Misiuni (arhiva): un cogitator scrie literă cu literă statistici din meciurile tale; atins, trece la următoarea.
   - Reguli: un servo-heruvim cu pergament; atins, desfășoară un „Știai că…” cu o regulă aleasă la întâmplare.
   - Home: din când în când, un crucișător imperial trece pe cer în spatele titlului.
   - TV: o aquila holografică se rotește lângă clasament; când se schimbă liderul, pâlpâie și arată noul nume.
   La „Animații: Reduse” (sau mișcare redusă pe telefon) elementele stau pe loc sau nu apar deloc. */
var JHAmbient=(function(){
  var RM=!!window.JH_ANIM_REDUCED||(window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches);
  var PAGE=(location.pathname.split("/").pop()||"index.html");
  function T(s){return window.JH_t?JH_t(s):s}
  function E(s){return String(s==null?"":s).replace(/[&<>"]/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}
  function pick(a){return a[Math.floor(Math.random()*a.length)]}
  function mk(tag,cls,html){var e=document.createElement(tag);if(cls)e.className=cls;if(html!=null)e.innerHTML=html;return e}
  /* așteaptă până e cunoscut jucătorul (App.start a terminat autentificarea) */
  function whenMe(cb){var n=0;(function w(){if(window.App&&App.me&&App.db)return cb();if(++n<80)setTimeout(w,250)})()}
  function bubble(host,txt,ms){
    var b=host.querySelector(".amb-bubble");if(!b){b=mk("div","amb-bubble");b.setAttribute("role","status");host.appendChild(b)}
    b.textContent=txt;b.classList.add("on");clearTimeout(b._t);b._t=setTimeout(function(){b.classList.remove("on")},ms||3400);
  }
  /* meciurile încheiate ale jucătorului curent (ca a sau b) */
  function myDone(cb){
    Promise.all(["a","b"].map(function(s){return App.db.collection("matches").where(s,"==",App.me).get().then(function(q){return q.docs.map(function(d){var m=Object.assign({id:d.id},d.data());m._s=s;return m})}).catch(function(){return []})}))
      .then(function(r){cb(r[0].concat(r[1]).filter(function(m){return m.status==="done"}))});
  }
  function msOf(m){var x=m.ts||m.tt||m.n;if(x&&typeof x.toMillis==="function")return x.toMillis();if(x&&x.seconds)return x.seconds*1000;return typeof x==="number"?x:0}

  /* ================= 2. Lumânări pe Login ================= */
  function candles(){
    var L=document.getElementById("login");if(!L||L.querySelector(".amb-candle"))return;
    ["l","r"].forEach(function(s){L.appendChild(mk("div","amb-candle "+s,'<span class="amb-flame"><i></i></span><span class="amb-wax"></span>'))});
    function gust(){if(RM)return;L.classList.remove("amb-gust");void L.offsetWidth;L.classList.add("amb-gust");setTimeout(function(){L.classList.remove("amb-gust")},900)}
    L.addEventListener("pointerdown",function(e){if(!e.target.closest("input,button"))gust()});
    var lb=document.getElementById("lb"),err=document.getElementById("lerr");
    if(lb)lb.addEventListener("click",function(){L.classList.add("amb-rise")});
    if(err)new MutationObserver(function(){if(err.textContent.trim())L.classList.remove("amb-rise")}).observe(err,{childList:true,characterData:true,subtree:true});
  }

  /* ================= 1. Tech-priest la meci ================= */
  var TP_SVG='<svg viewBox="0 0 64 84" aria-hidden="true"><defs><linearGradient id="tpRobe" x1="0" x2="1"><stop offset="0" stop-color="#5c0f0b"/><stop offset=".5" stop-color="#9c1c14"/><stop offset="1" stop-color="#5a0e0a"/></linearGradient><radialGradient id="tpEye"><stop offset="0" stop-color="#d8ffb0"/><stop offset=".5" stop-color="#5fe03a"/><stop offset="1" stop-color="#5fe03a" stop-opacity="0"/></radialGradient></defs>'
    /* toiag cu roată dințată */
    +'<g class="tp-staff"><rect x="51" y="14" width="2.6" height="68" rx="1" fill="#6b5634"/><g transform="translate(52.3 12)"><circle r="7" fill="none" stroke="#c9a24e" stroke-width="2.6" stroke-dasharray="2.6 2"/><circle r="4.2" fill="#2a2013" stroke="#c9a24e" stroke-width="1.4"/><circle r="1.6" fill="#c9a24e"/></g></g>'
    /* roba */
    +'<path d="M32 18 C18 20 13 34 12 48 L6 82 L58 82 L52 48 C51 34 46 20 32 18Z" fill="url(#tpRobe)"/>'
    +'<path d="M32 40 L32 82" stroke="#3a0805" stroke-width="1.2" opacity=".6"/><path d="M12 70 L52 70" stroke="#c9a24e" stroke-width="1.4" opacity=".55"/>'
    /* simbolul Mechanicus pe piept */
    +'<g transform="translate(32 50)"><circle r="6.5" fill="none" stroke="#e8d6a8" stroke-width="1.6" stroke-dasharray="2 1.6"/><circle r="3.6" fill="#e8d6a8"/><path d="M-1.6 -2 h3.2 v4 h-3.2z" fill="#5c0f0b"/></g>'
    /* gluga + fața întunecată + ochii verzi */
    +'<path d="M32 4 C20 4 15 15 15 26 C15 32 19 36 24 38 L40 38 C45 36 49 32 49 26 C49 15 44 4 32 4Z" fill="#7a150f"/>'
    +'<path d="M32 10 C24 10 21 18 21 25 C21 30 25 33 32 33 C39 33 43 30 43 25 C43 18 40 10 32 10Z" fill="#0d0807"/>'
    +'<circle class="tp-eye" cx="27.5" cy="23" r="3.4" fill="url(#tpEye)"/><circle class="tp-eye" cx="36.5" cy="23" r="3.4" fill="url(#tpEye)"/>'
    +'<path d="M26 29 h12 M27 31 h10" stroke="#6b5634" stroke-width="1"/>'
    /* mecadendrit cu clește */
    +'<g class="tp-arm"><path d="M14 46 C6 44 3 36 6 30" fill="none" stroke="#8a8f94" stroke-width="2.6" stroke-linecap="round"/><path d="M6 30 l-3 -5 M6 30 l3 -5" stroke="#c9a24e" stroke-width="2" stroke-linecap="round"/></g>'
    +'</svg>';
  var TP_LINES=["Spiritul mașinii e mulțumit.","Omnissiah veghează asupra acestei ture.","Recit litania preciziei. Țintește bine.","Zarurile au fost uns cu ulei sfânt.","Rugăciunea a 7-a a cogitatorului: nu arunca 1.","Binecuvântez auspexul. Inamicul nu se poate ascunde.","Carnea e slabă. Planul de joc, mai puțin.","Ave Omnissiah. Continuă."];
  var TP_BLESS=["Zarurile sunt binecuvântate. (Fără garanții.)","Tămâia sfântă a fost aplicată. Spiritul zarului e liniștit.","Am cântat cele trei imnuri ale norocului. Restul ține de tine."];
  function techPriest(){
    if(RM)return;
    var el=mk("button","amb-tp",TP_SVG+'<span class="amb-smoke"></span>');el.type="button";el.setAttribute("aria-label",T("Tech-priest"));
    document.body.appendChild(el);
    var hideT=0;
    function show(txt){el.classList.add("on");bubble(el,txt,3600);clearTimeout(hideT);hideT=setTimeout(function(){el.classList.remove("on")},4300)}
    el.addEventListener("click",function(){
      var s=el.querySelector(".amb-smoke");s.innerHTML="";for(var i=0;i<6;i++){var p=mk("i");p.style.setProperty("--dx",(Math.random()*40-20).toFixed(0)+"px");p.style.animationDelay=(i*0.12)+"s";s.appendChild(p)}
      show(T(pick(TP_BLESS)));
    });
    /* tura se schimbă → apare (M e variabila globală din js/match.js) */
    var last=null;
    setInterval(function(){
      var m=window.M;if(!m||m.first==null||m.status==="done"){last=m&&m.turn;return}
      var t=m.turn||0;if(last!=null&&t!==last&&t<10){var r=Math.floor(t/2)+1;show(T("Runda")+" "+r+". "+T(pick(TP_LINES)))}
      last=t;
    },900);
  }

  /* ================= 3. Sigilii de puritate pe Stratageme ================= */
  function seals(){
    var list=document.getElementById("coreStratagemList");if(!list)return;
    whenMe(function(){
      myDone(function(ms){
        var C={};
        ms.forEach(function(m){((m["s"+m._s]||{}).log||[]).forEach(function(e){var l=String(e.l||"");if(e.k==="cp"&&/^Stratagemă: /.test(l)){var n=l.replace(/^Stratagemă: /,"").trim();C[n]=(C[n]||0)+1}})});
        function apply(){
          [].forEach.call(list.querySelectorAll(".core-strat-card"),function(card){
            if(card.querySelector(".amb-seal"))return;var nm=(card.querySelector("summary strong")||{}).textContent||"",n=C[nm.trim()]||0;
            if(n<3)return; /* doar stratagemele folosite des */
            var s=mk("span","amb-seal",'<span class="amb-wax">✠</span><span class="amb-strip">×'+n+'</span>');s.setAttribute("role","button");s.setAttribute("tabindex","0");
            s.setAttribute("aria-label",T("Folosită de")+" "+n+" "+T("ori"));
            s.addEventListener("click",function(e){e.preventDefault();e.stopPropagation();bubble(s,T("Ai folosit-o de")+" "+n+" "+T("ori în meciurile tale."),2600)});
            card.querySelector("summary").appendChild(s);
          });
        }
        apply();new MutationObserver(apply).observe(list,{childList:true});
      });
    });
  }

  /* ================= 4. Cogitator pe Misiuni ================= */
  function cogitator(){
    var main=document.querySelector("main");if(!main||document.querySelector(".amb-cogi"))return;
    var box=mk("button","amb-cogi",'<span class="amb-cogi-head">COGITATOR · ARHIVA TACTICĂ</span><span class="amb-cogi-scr"><span class="amb-cogi-txt"></span><b class="amb-cur">█</b></span>');box.type="button";
    var anchor=main.querySelector(".sub")||main.querySelector("h1");if(anchor)anchor.after(box);else main.prepend(box);
    var txt=box.querySelector(".amb-cogi-txt"),stats=[T("Interoghez arhiva…")],i=0,typing=0;
    function type(s){clearInterval(typing);var k=0;txt.textContent="";if(RM){txt.textContent=s;return}typing=setInterval(function(){txt.textContent=s.slice(0,++k);if(k>=s.length)clearInterval(typing)},28)}
    type(stats[0]);
    box.addEventListener("click",function(){i=(i+1)%stats.length;type(stats[i])});
    whenMe(function(){
      myDone(function(ms){
        var me=App.me,S=[];
        if(!ms.length){stats=["> "+T("Nicio bătălie încheiată în arhivă. Datele așteaptă primul tău sânge.")];i=0;type(stats[0]);return}
        var w=0,d=0,armies={},opp={},best=null,lastWin=null;
        ms.sort(function(a,b){return msOf(b)-msOf(a)});
        ms.forEach(function(m){
          var s=m._s,o=s==="a"?"b":"a",won=m.winner===s,draw=m.winner==="draw";if(won)w++;if(draw)d++;
          var ar=(m["p"+s]||{}).army||(m["p"+s]||{}).patrolName;if(ar)armies[ar]=(armies[ar]||0)+1;
          var on=(m["p"+o]||{}).name||m[o];opp[on]=(opp[on]||0)+1;
          if(won){var mg=0;try{mg=matchVP(m,s)-matchVP(m,o)}catch(e){}if(!best||mg>best.mg)best={mg:mg,on:on};if(!lastWin)lastWin={on:on,t:msOf(m)}}
        });
        var streak=0;for(var k=0;k<ms.length;k++){if(ms[k].winner===ms[k]._s)streak++;else break}
        S.push("> "+T("Bătălii în arhivă")+": "+ms.length+" · "+T("victorii")+": "+w+" · "+T("remize")+": "+d);
        S.push("> "+T("Rată de victorie")+": "+Math.round(w*100/ms.length)+"%");
        if(lastWin)S.push("> "+T("Ultima victorie")+": "+T("contra")+" "+lastWin.on+(lastWin.t?" · "+new Date(lastWin.t).toLocaleDateString(window.JH_LANG==="en"?"en-GB":"ro-RO"):""));
        var fa=Object.keys(armies).sort(function(a,b){return armies[b]-armies[a]})[0];if(fa)S.push("> "+T("Armata preferată")+": "+fa+" ("+armies[fa]+"×)");
        var fo=Object.keys(opp).sort(function(a,b){return opp[b]-opp[a]})[0];if(fo)S.push("> "+T("Adversarul cel mai des")+": "+fo+" ("+opp[fo]+"×)");
        if(best&&best.mg>0)S.push("> "+T("Cea mai mare victorie")+": +"+best.mg+" VP "+T("contra")+" "+best.on);
        if(streak>1)S.push("> "+T("Serie curentă")+": "+streak+" "+T("victorii la rând"));
        stats=S;i=0;type(stats[0]);
      });
    });
  }

  /* ================= 8. Servo-heruvim pe Reguli ================= */
  var CH_SVG='<svg viewBox="0 0 84 72" aria-hidden="true"><defs><radialGradient id="chSkin" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#ffe3cf"/><stop offset=".7" stop-color="#e8b896"/><stop offset="1" stop-color="#b9876a"/></radialGradient><linearGradient id="chWing" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#fbf4e4"/><stop offset="1" stop-color="#c8b48c"/></linearGradient></defs>'
    +'<g class="ch-wing l"><path d="M30 26 C18 10 4 12 2 22 C8 22 6 28 12 28 C8 32 14 36 20 33 C20 37 28 37 31 32Z" fill="url(#chWing)" stroke="#9f8a5e" stroke-width=".8"/><path d="M28 28 C20 22 12 21 6 23 M28 30 C22 27 16 28 12 29" stroke="#9f8a5e" stroke-width=".7" fill="none"/></g>'
    +'<g class="ch-wing r"><path d="M54 26 C66 10 80 12 82 22 C76 22 78 28 72 28 C76 32 70 36 64 33 C64 37 56 37 53 32Z" fill="url(#chWing)" stroke="#9f8a5e" stroke-width=".8"/><path d="M56 28 C64 22 72 21 78 23 M56 30 C62 27 68 28 72 29" stroke="#9f8a5e" stroke-width=".7" fill="none"/></g>'
    /* corp mic + cablu */
    +'<path d="M34 40 C33 50 36 56 42 56 C48 56 51 50 50 40Z" fill="url(#chSkin)"/><path d="M42 56 C42 62 38 64 36 68" stroke="#6b6f74" stroke-width="1.6" fill="none"/>'
    /* capul: obraji, păr creț, ochi augmetic */
    +'<circle cx="42" cy="28" r="13" fill="url(#chSkin)"/>'
    +'<path d="M30 24 C30 14 38 12 42 14 C46 12 54 14 54 24 C51 19 47 18 42 19 C37 18 33 19 30 24Z" fill="#d9b25c"/><circle cx="34" cy="17" r="3" fill="#d9b25c"/><circle cx="42" cy="14" r="3.2" fill="#e3bf6a"/><circle cx="50" cy="17" r="3" fill="#d9b25c"/>'
    +'<circle cx="37" cy="28" r="1.8" fill="#3a2a1d"/><circle cx="47.5" cy="28" r="3.2" fill="#3c3f44" stroke="#c9a24e" stroke-width="1.2"/><circle class="ch-eye" cx="47.5" cy="28" r="1.4" fill="#ff5a3c"/>'
    +'<circle cx="34" cy="33" r="2.4" fill="#f2a38c" opacity=".55"/><circle cx="50" cy="33" r="2.4" fill="#f2a38c" opacity=".45"/><path d="M39 35 Q42 37 45 35" stroke="#8a4c3a" stroke-width="1" fill="none"/>'
    /* pergamentul */
    +'<g class="ch-scroll"><rect x="28" y="44" width="28" height="12" rx="1.5" fill="#efe0b8" stroke="#a98743" stroke-width=".8"/><circle cx="28" cy="50" r="3" fill="#d8c08c" stroke="#a98743" stroke-width=".8"/><circle cx="56" cy="50" r="3" fill="#d8c08c" stroke="#a98743" stroke-width=".8"/><path d="M33 48 h18 M33 51 h14 M33 54 h16" stroke="#8a6d3a" stroke-width=".7"/></g>'
    +'</svg>';
  function cherub(){
    var h1=document.querySelector("main h1");if(!h1||document.querySelector(".amb-cherub")||!window.RULES_DATA)return;
    var head=h1.parentNode,wrap=mk("div","amb-cherub-wrap");h1.parentNode.insertBefore(wrap,h1);wrap.appendChild(h1);
    var c=mk("button","amb-cherub",CH_SVG);c.type="button";c.setAttribute("aria-label",T("Servo-heruvim"));wrap.appendChild(c);
    var card=mk("div","amb-ch-card");card.hidden=true;wrap.after(card);
    c.addEventListener("click",function(){
      var r=pick(RULES_DATA),s=String((r.ro&&r.ro.summary)||"").replace(/\s+/g," ");if(s.length>230)s=s.slice(0,225).replace(/\s+\S*$/,"")+"…";
      card.innerHTML='<small>'+E(T("Știai că…"))+'</small><b>'+E(r.name)+'</b><p>'+E(s)+'</p><a href="#'+encodeURIComponent(r.id)+'">'+E(T("Deschide regula"))+' →</a><button type="button" class="ghost sm amb-ch-x" aria-label="'+E(T("Închide"))+'">✕</button>';
      card.hidden=false;card.classList.remove("open");void card.offsetWidth;card.classList.add("open");c.classList.remove("flap");void c.offsetWidth;c.classList.add("flap");
      card.querySelector(".amb-ch-x").onclick=function(){card.hidden=true};
      card.querySelector("a").addEventListener("click",function(){setTimeout(function(){card.hidden=true},50)});
    });
  }

  /* ================= 7. Nava de pe cerul Home ================= */
  var SHIP_SVG='<svg viewBox="0 0 220 54" aria-hidden="true"><defs><linearGradient id="shHull" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#3b352c"/><stop offset="1" stop-color="#15120e"/></linearGradient><radialGradient id="shEng"><stop offset="0" stop-color="#fff4d0"/><stop offset=".35" stop-color="#ffb347"/><stop offset="1" stop-color="#ff6a1f" stop-opacity="0"/></radialGradient></defs>'
    +'<path d="M4 32 L30 24 L46 22 L52 14 L58 22 L70 22 L76 8 L80 22 L96 22 L100 2 L106 22 L124 22 L130 12 L134 22 L170 22 L182 18 L196 20 L196 42 L182 44 L60 44 L30 40 Z" fill="url(#shHull)" stroke="#5e5444" stroke-width=".8"/>'
    +'<path d="M4 32 L30 30 L196 30" stroke="#6b5f4b" stroke-width=".8" fill="none"/>'
    +'<g fill="#ffcf7a" opacity=".8"><rect x="62" y="33" width="2" height="1.6"/><rect x="72" y="33" width="2" height="1.6"/><rect x="82" y="33" width="2" height="1.6"/><rect x="92" y="33" width="2" height="1.6"/><rect x="112" y="33" width="2" height="1.6"/><rect x="122" y="33" width="2" height="1.6"/><rect x="142" y="33" width="2" height="1.6"/><rect x="152" y="33" width="2" height="1.6"/><rect x="101" y="12" width="1.6" height="2"/></g>'
    +'<g class="sh-eng"><circle cx="204" cy="26" r="9" fill="url(#shEng)"/><circle cx="204" cy="36" r="9" fill="url(#shEng)"/></g>'
    +'</svg>';
  /* cerul înstelat din spatele titlului: stele mici care sclipesc, câteva mai luminoase, o nebuloasă palidă */
  function sky(host){
    if(host.querySelector(".amb-sky"))return;
    var s=mk("div","amb-sky"),h="";
    for(var i=0;i<120;i++){var big=Math.random()<.14,r=big?2.2+Math.random()*1.3:1+Math.random()*1.2;
      h+='<i class="'+(big?"big":"")+'" style="left:'+(Math.random()*100).toFixed(1)+'%;top:'+(Math.random()*100).toFixed(1)+'%;width:'+r.toFixed(1)+'px;height:'+r.toFixed(1)+'px;animation-duration:'+(2+Math.random()*4).toFixed(1)+'s;animation-delay:-'+(Math.random()*6).toFixed(1)+'s;opacity:'+(.55+Math.random()*.45).toFixed(2)+'"></i>'}
    s.innerHTML=h;host.insertBefore(s,host.firstChild);
  }
  function ship(){
    var host=document.querySelector(".command-heading");if(!host||host.querySelector(".amb-ship"))return;
    host.classList.add("has-ship");sky(host);
    if(RM)return;
    function fly(){
      if(document.hidden||!document.body.contains(host)){setTimeout(fly,8000);return}
      var s=mk("div","amb-ship",SHIP_SVG),w=host.clientWidth,dur=15+Math.random()*6,sc=.45+Math.random()*.35;
      s.style.top=(Math.random()*34-6).toFixed(0)+"px";s.style.setProperty("--from",(w+40)+"px");s.style.setProperty("--to",(-240*sc-20)+"px");s.style.setProperty("--sc",sc.toFixed(2));s.style.animationDuration=dur.toFixed(1)+"s";
      host.insertBefore(s,host.firstChild);setTimeout(function(){s.remove()},dur*1000+200);
      setTimeout(fly,(dur+25+Math.random()*25)*1000);
    }
    setTimeout(fly,6000);
  }

  /* ================= 6. Aquila holografică pe TV ================= */
  var AQ_SVG='<svg viewBox="0 0 120 80" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round">'
    +'<path d="M60 30 C54 30 50 36 50 44 C50 54 56 62 60 70 C64 62 70 54 70 44 C70 36 66 30 60 30Z" fill="rgba(120,220,255,.18)"/>'
    +'<path d="M52 30 C46 24 42 20 36 20 C40 16 46 16 50 20 L54 26Z" fill="rgba(120,220,255,.18)"/><path d="M36 20 L30 22 L36 24" /><circle cx="44" cy="20" r="1.3" fill="currentColor"/>'
    +'<path d="M68 30 C74 24 78 20 84 20 C80 16 74 16 70 20 L66 26Z" fill="rgba(120,220,255,.18)"/><path d="M84 20 L90 22 L84 24"/><circle cx="76" cy="20" r="1.3" fill="currentColor"/>'
    +'<path d="M50 36 C40 30 26 26 6 30 C14 34 10 38 18 40 C12 44 20 48 26 46 C24 52 34 52 38 48 C40 54 48 52 50 48Z" fill="rgba(120,220,255,.12)"/>'
    +'<path d="M70 36 C80 30 94 26 114 30 C106 34 110 38 102 40 C108 44 100 48 94 46 C96 52 86 52 82 48 C80 54 72 52 70 48Z" fill="rgba(120,220,255,.12)"/>'
    +'<path d="M14 34 L46 40 M22 42 L48 44 M34 48 L50 46 M106 34 L74 40 M98 42 L72 44 M86 48 L70 46"/>'
    +'<path d="M60 38 L60 62 M55 46 L65 46"/></g></svg>';
  function tvHolo(){
    var h=mk("div","amb-holo",'<div class="amb-holo-eagle">'+AQ_SVG+'</div><div class="amb-holo-base"></div><div class="amb-holo-txt"><small>'+E(T("LIDER"))+'</small><b>—</b></div>');
    document.body.appendChild(h);var lead=null;
    setInterval(function(){
      var TT=window.TT,TMS=window.TMS;if(!TT||TT.status==="registration"||!window.Tourney){h.hidden=true;return}h.hidden=false;
      var n=null;
      try{if((TT.fmt||"elim")==="elim")n=TT.status==="done"?TT.winner:null;else{var st=Tourney.standings(TT,TMS);if(st[0]&&st[0].pts>0&&!(st[1]&&st[1].pts===st[0].pts&&(st[1].vf-st[1].va)===(st[0].vf-st[0].va)))n=st[0].n}}catch(e){}
      if(n!==lead){var first=lead===null&&!h._init;lead=n;h._init=true;h.querySelector("b").textContent=n||"—";
        h.querySelector("small").textContent=TT.status==="done"?T("CAMPION"):T("LIDER");
        if(!first&&!RM){h.classList.remove("glitch");void h.offsetWidth;h.classList.add("glitch");setTimeout(function(){h.classList.remove("glitch")},1600)}}
    },2500);
  }

  function boot(){
    candles();
    if(PAGE==="match.html")techPriest();
    if(PAGE==="stratagems.html")seals();
    if(PAGE==="missions.html")cogitator();
    if(PAGE==="rules.html")cherub();
    if(PAGE==="index.html"||PAGE==="")ship();
    if(PAGE==="tv.html")tvHolo();
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",boot);else boot();
  return {boot:boot};
})();
