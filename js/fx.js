/* JoiHammer FX — animații declanșate de schimbări de stare.
   - JHFX.match(state): meciul îi trimite după fiecare render un rezumat; aici se compară cu cel anterior
     (început de bătălie, rundă/tură nouă, cărți trase, VP/CP, stratageme, final).
   - login: jar animat, sigiliu, „acces acordat”.
   Textele sunt în română; în modul EN le traduce js/i18n.js. */
var JHFX=(function(){
  var RM=window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches;
  var last=null,queue=Promise.resolve();
  function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
  function mk(tag,cls,html){var e=document.createElement(tag);if(cls)e.className=cls;if(html!=null)e.innerHTML=html;return e}
  function layer(){var l=document.getElementById("fxLayer");if(!l){l=mk("div");l.id="fxLayer";document.body.appendChild(l)}return l}
  function wait(ms){return new Promise(function(r){setTimeout(r,ms)})}

  /* ecran întreg, se închide singur sau la atingere; rulează pe rând */
  function overlay(html,cls,ms){
    var job=function(){return new Promise(function(done){
      var o=mk("div","fx-ov "+(cls||""),html+'<div class="fx-skip">Atinge pentru a continua</div>');
      document.body.appendChild(o);
      var closed=false,t=setTimeout(close,RM?Math.min(ms,1200):ms);
      function close(){if(closed)return;closed=true;clearTimeout(t);o.classList.add("out");setTimeout(function(){o.remove();done()},RM?0:330)}
      o.addEventListener("click",close);
    })};
    queue=queue.then(job,job);return queue;
  }
  function band(big,small,cls){
    var job=function(){var b=mk("div","fx-band "+(cls||""),'<b>'+big+'</b>'+(small?'<small>'+small+'</small>':''));document.body.appendChild(b);return wait(RM?900:1900).then(function(){b.remove()})};
    queue=queue.then(job,job);return queue;
  }
  function toast(html,cls){var t=mk("div","fx-toast "+(cls||""),html);document.body.appendChild(t);setTimeout(function(){t.remove()},2500)}
  function centerOf(el){var r=el.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2,ok:r.width>0&&r.bottom>0&&r.top<innerHeight}}
  function pop(el,text,cls){if(!el)return;var c=centerOf(el);if(!c.ok)return;var p=mk("div","fx-pop "+(cls||""),esc(text));p.style.left=c.x+"px";p.style.top=c.y+"px";layer().appendChild(p);setTimeout(function(){p.remove()},1400)}
  function bump(el){if(!el)return;el.classList.remove("fx-bump");void el.offsetWidth;el.classList.add("fx-bump");setTimeout(function(){el.classList.remove("fx-bump")},600)}
  function sparks(x,y,n,colors,spread){
    if(RM)return;var L=layer();colors=colors||["#ffd98a","#fff1c4","#e2a84a"];
    for(var i=0;i<n;i++){var s=mk("i","fx-spark"),a=Math.random()*Math.PI*2,d=(spread||70)*(.35+Math.random());
      s.style.left=x+"px";s.style.top=y+"px";s.style.setProperty("--dx",Math.cos(a)*d+"px");s.style.setProperty("--dy",Math.sin(a)*d-(spread||70)*.3+"px");
      s.style.setProperty("--c",colors[i%colors.length]);s.style.setProperty("--t",(.6+Math.random()*.7)+"s");L.appendChild(s);(function(s){setTimeout(function(){s.remove()},1400)})(s)}
  }
  function burst(n){if(RM)return;for(var k=0;k<(n||4);k++)(function(k){setTimeout(function(){sparks(innerWidth*(.2+Math.random()*.6),innerHeight*(.25+Math.random()*.4),26,null,160)},k*260)})(k)}

  /* ---------- meci ---------- */
  function battleStart(S){
    var f=S.first==="a"||S.first==="b"?S.first:(S.act||"a"),first=S.names[f],R=S.roll;
    var h='<div class="fx-kicker">BĂTĂLIA ÎNCEPE</div><div class="fx-vs"><div class="fx-name l">'+esc(S.names.a)+'</div><div class="fx-x">VS</div><div class="fx-name r">'+esc(S.names.b)+'</div></div>';
    /* zarul real din meci (Zar random): câte un zar pe jucător; cel mare vine în prim-plan, celălalt se stinge */
    if(R&&R.a&&R.b){
      h+='<div class="fx-duel">'+["a","b"].map(function(s){return '<div class="fx-dl '+s+' '+(s===f?'win':'lose')+'"><div class="fx-die">'+Number(R[s])+'</div><small>'+esc(S.names[s])+'</small></div>'}).join("")+'</div>'
        +'<div class="fx-first fx-first-duel">Prima tură<br><b>'+esc(first)+'</b></div>'
        +'<div class="fx-begin fx-begin-duel">BATTLE ROUND 1</div>';
      return overlay(h,"start",6200);
    }
    /* primul jucător ales manual (zarul dat pe masă): fără zar inventat */
    h+='<div class="fx-dice"><div class="fx-first">Prima tură<br><b>'+esc(first)+'</b></div></div>'
      +'<div class="fx-begin">BATTLE ROUND 1</div>';
    return overlay(h,"start",4200);
  }
  function cardReveal(names,info){
    var h='<div class="fx-cardtitle">Cărți trase</div><div class="fx-cards">'+names.slice(0,3).map(function(n){var d=info&&info(n);
      return '<div class="fx-card"><div class="back">✠</div><div class="front"><small>SECUNDARĂ TACTICĂ</small><b>'+esc(n)+'</b>'+(d?'<p>'+esc(d)+'</p>':'')+'</div></div>'}).join("")+'</div>';
    return overlay(h,"cards",3400);
  }
  function victory(S){
    var me=S.me,w=S.winner,res,cls,title;
    if(w==="draw"){title="REMIZĂ";cls="draw"}
    else if(me&&S.ids[w]===me){title="VICTORIE";cls="win"}
    else if(me&&(S.ids.a===me||S.ids.b===me)){title="ÎNFRÂNGERE";cls="loss"}
    else{title="VICTORIE";cls="win"}
    res=w==="draw"?"Nimeni nu cedează terenul.":(cls==="loss"?esc(S.names[w])+" câștigă bătălia.":esc(S.names[w])+" câștigă bătălia.");
    var h=(cls==="win"?'<div class="fx-rays"></div>':'')+'<div class="fx-result '+cls+'">'+title+'</div>'
      +'<div class="fx-score"><span><b data-count="'+S.a.vp+'">0</b><small>'+esc(S.names.a)+'</small></span><i>–</i><span><b data-count="'+S.b.vp+'">0</b><small>'+esc(S.names.b)+'</small></span></div>'
      +'<div class="fx-result-sub">'+res+'</div>';
    var p=overlay(h,cls==="win"?"win":"",6500);
    setTimeout(function(){document.querySelectorAll(".fx-score b[data-count]").forEach(function(b){countUp(b,+b.getAttribute("data-count"),1100)});if(cls==="win")burst(6)},700);
    return p;
  }
  function countUp(el,to,ms){if(RM){el.textContent=to;return}var t0=performance.now();(function step(t){var k=Math.min(1,(t-t0)/ms);el.textContent=Math.round(to*(1-Math.pow(1-k,3)));if(k<1)requestAnimationFrame(step)})(t0)}
  function vpTarget(s){return document.querySelector(".cpx-"+s+" .cpx-vp")||document.querySelector(".bigsc")}
  function cpTarget(s,own){return (own&&document.querySelector(".cpx-cpctl b"))||document.querySelector(".cpx-"+s+" .cpx-cp")}

  function match(S){
    if(!S)return;
    var L=last;last=S;
    if(!L||L.id!==S.id)return;
    var me=S.me,sides=["a","b"];
    if(L.first==null&&S.first!=null){battleStart(S)}
    else if(S.turn<10&&S.round>L.round&&S.turn>L.turn){band("BATTLE ROUND "+S.round,"tura lui "+esc(S.names[S.act]))}
    else if(S.turn<10&&S.turn>L.turn&&S.act){var mine=me&&S.ids[S.act]===me;toast(mine?"▶ Tura ta":"▶ Tura lui "+esc(S.names[S.act]),mine?"me":"")}
    if(L.turn<10&&S.turn>=10&&S.status==="active")band("BĂTĂLIA S-A ÎNCHEIAT","propune scorul final","red");
    if(L.status!=="done"&&S.status==="done")victory(S);
    sides.forEach(function(s){
      var a=L[s],b=S[s],own=me&&S.ids[s]===me;
      if(b.vp!==a.vp&&S.status!=="done"){var d=b.vp-a.vp,t=vpTarget(s);pop(t,(d>0?"+":"")+d+" VP",d<0?"neg":"");bump(t);if(d>0&&t){var c=centerOf(t);if(c.ok)sparks(c.x,c.y,10+Math.min(20,d*2))}}
      if(b.cp!==a.cp){var dc=b.cp-a.cp,tc=cpTarget(s,own);pop(tc,(dc>0?"+":"")+dc+" CP","cp");bump(tc)}
      var fresh=b.hand.filter(function(n){return a.hand.indexOf(n)<0});
      if(fresh.length){
        if(own)cardReveal(fresh,S.cardInfo);else toast(esc(S.names[s])+" a tras "+fresh.length+(fresh.length===1?" carte":" cărți"));
        setTimeout(function(){document.querySelectorAll(".mis .t").forEach(function(t){if(fresh.indexOf(t.getAttribute("data-card")||t.textContent)>=0)t.closest(".mis").classList.add("fx-new")})},50);
      }
      if(b.logN>a.logN&&b.last&&b.last.k==="cp"&&/^Stratagem/.test(b.last.l||""))toast("⚔ "+esc(String(b.last.l).replace(/^Stratagemă:\s*/,"")),"strat");
    });
  }

  /* ---------- login ---------- */
  var emb=null;
  function embers(on){
    if(RM)return;
    var c=document.getElementById("fxEmbers");
    if(on&&!c){c=mk("canvas");c.id="fxEmbers";document.body.insertBefore(c,document.body.firstChild)}
    document.body.classList.toggle("fx-login",!!on);
    if(!on){if(emb){cancelAnimationFrame(emb.raf);emb=null}return}
    if(emb)return;
    var ctx=c.getContext("2d"),P=[],dpr=Math.min(2,window.devicePixelRatio||1);
    function size(){c.width=innerWidth*dpr;c.height=innerHeight*dpr;c.style.width=innerWidth+"px";c.style.height=innerHeight+"px"}
    size();addEventListener("resize",size);
    function spawn(y){return {x:Math.random()*c.width,y:y==null?c.height+10:y,r:(Math.random()*1.8+.5)*dpr,vy:-(Math.random()*.6+.25)*dpr,vx:(Math.random()-.5)*.3*dpr,a:Math.random()*.6+.3,w:Math.random()*Math.PI*2,h:Math.random()<.2?18:35}}
    for(var i=0;i<70;i++)P.push(spawn(Math.random()*c.height));
    emb={raf:0};
    (function frame(){
      ctx.clearRect(0,0,c.width,c.height);
      var g=ctx.createRadialGradient(c.width/2,c.height*1.05,0,c.width/2,c.height*1.05,c.height*.8);g.addColorStop(0,"rgba(140,70,20,.20)");g.addColorStop(1,"rgba(0,0,0,0)");ctx.fillStyle=g;ctx.fillRect(0,0,c.width,c.height);
      P.forEach(function(p,i){p.w+=.03;p.x+=p.vx+Math.sin(p.w)*.35*dpr;p.y+=p.vy;var fade=Math.min(1,p.y/(c.height*.35));
        ctx.beginPath();ctx.fillStyle="hsla("+p.h+",95%,62%,"+(p.a*fade)+")";ctx.shadowColor="hsla("+p.h+",100%,55%,.9)";ctx.shadowBlur=8*dpr;ctx.arc(p.x,p.y,p.r,0,Math.PI*2);ctx.fill();
        if(p.y<-10)P[i]=spawn()});
      ctx.shadowBlur=0;
      if(emb)emb.raf=requestAnimationFrame(frame);
    })();
  }
  function initLogin(){
    var L=document.getElementById("login");if(!L)return;
    if(!L.querySelector(".fx-seal")){var s=mk("div","fx-seal","✠");s.setAttribute("aria-hidden","true");L.insertBefore(s,L.querySelector(".sub")||L.firstChild)}
    function sync(){embers(!L.classList.contains("hidden"))}
    new MutationObserver(sync).observe(L,{attributes:true,attributeFilter:["class"]});sync();
    var err=document.getElementById("lerr");
    if(err)new MutationObserver(function(){if(err.textContent.trim()){L.classList.remove("fx-shake");void L.offsetWidth;L.classList.add("fx-shake")}}).observe(err,{childList:true,characterData:true,subtree:true});
  }
  function accessGranted(name){
    return overlay('<div class="fx-scan"></div><div class="fx-access">ACCES ACORDAT</div><small>BINE AI VENIT, '+esc(String(name||"").toUpperCase())+'</small>',"access",1500);
  }
  document.addEventListener("DOMContentLoaded",initLogin);
  /* navigare între pagini: conținutul se estompează scurt înainte de a pleca */
  if(!RM){
    document.addEventListener("click",function(e){
      if(e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
      var a=e.target.closest&&e.target.closest("a[href]");if(!a||a.target&&a.target!=="_self"||a.hasAttribute("download"))return;
      var u;try{u=new URL(a.href,location.href)}catch(x){return}
      if(u.origin!==location.origin||!/\.html$|\/$/.test(u.pathname))return;
      if(u.pathname===location.pathname&&u.search===location.search)return;
      e.preventDefault();document.documentElement.classList.add("fx-leave");
      setTimeout(function(){location.href=u.href},170);
    });
    window.addEventListener("pageshow",function(){document.documentElement.classList.remove("fx-leave")});
  }

  return {match:match,overlay:overlay,band:band,toast:toast,pop:pop,bump:bump,sparks:sparks,burst:burst,accessGranted:accessGranted,cardReveal:cardReveal,_reset:function(){last=null}};
})();
