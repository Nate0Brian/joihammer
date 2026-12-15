/* Încoronarea campionului (tv.html): ceremonie pe tot ecranul la finalul turneului.
   JHCrown.play({title, places:[{u, sub}], extra:[html]}) — places[0] e campionul. Se închide la atingere / Esc / după butonul AVE IMPERATOR.
   Cu animații reduse: podiumul apare direct, fără confetti. */
var JHCrown=(function(){
  var el=null,raf=0;
  function reduced(){return !!(window.JH_ANIM_REDUCED||(window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches))}
  function close(){if(!el)return;cancelAnimationFrame(raf);el.classList.add("cr-out");var x=el;el=null;setTimeout(function(){x.remove()},500);document.removeEventListener("keydown",key)}
  function key(e){if(e.key==="Escape")close()}
  function confetti(cv){
    var ctx=cv.getContext("2d"),W,H,P=[],cols=["#d2aa4f","#f4d27a","#b3262c","#e8dcbc","#ffffff"],t0=performance.now();
    function size(){W=cv.width=cv.offsetWidth*(window.devicePixelRatio||1);H=cv.height=cv.offsetHeight*(window.devicePixelRatio||1)}
    size();window.addEventListener("resize",size);
    for(var i=0;i<190;i++)P.push({x:Math.random()*W,y:-Math.random()*H*.9,vx:(Math.random()-.5)*1.4,vy:1.2+Math.random()*2.4,r:4+Math.random()*7,a:Math.random()*6.3,va:(Math.random()-.5)*.25,c:cols[i%cols.length],s:Math.random()<.3});
    (function tick(now){
      var el2=now-t0;ctx.clearRect(0,0,W,H);
      P.forEach(function(p){p.x+=p.vx+Math.sin((now/600)+p.a)*.6;p.y+=p.vy*(window.devicePixelRatio||1);p.a+=p.va;if(p.y>H+20&&el2<5200){p.y=-20;p.x=Math.random()*W}
        ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.a);ctx.fillStyle=p.c;ctx.globalAlpha=Math.max(0,Math.min(1,(9000-el2)/2000));
        if(p.s){ctx.beginPath();ctx.arc(0,0,p.r*.45,0,6.3);ctx.fill()}else ctx.fillRect(-p.r/2,-p.r/4,p.r,p.r/2);ctx.restore()});
      if(el2<9000&&el)raf=requestAnimationFrame(tick);
    })(t0);
  }
  function her(u,sz){return window.JHH?JHH.of(u,sz):""}
  function play(o){
    if(el)close();
    var pl=(o.places||[]).filter(function(p){return p&&p.u}),champ=pl[0];if(!champ)return;
    var order=pl.length>=3?[pl[1],pl[0],pl[2]]:pl.length===2?[pl[1],pl[0]]:[pl[0]],medal=["🥈","👑","🥉"];
    el=document.createElement("div");el.className="cr"+(reduced()?" cr-still":"");el.setAttribute("role","dialog");el.setAttribute("aria-label","Încoronarea campionului");
    el.innerHTML='<canvas class="cr-cf"></canvas><div class="cr-rays"></div>'
      +'<div class="cr-in"><div class="cr-kick">'+esc(o.title||"")+'</div><div class="cr-decree">PRIN VOIA ÎMPĂRATULUI</div>'
      +'<div class="cr-champ"><div class="cr-crown" aria-hidden="true"><svg viewBox="0 0 64 40"><path d="M4 34L8 10l12 12L32 2l12 20 12-12 4 24Z" fill="#d2aa4f" stroke="#7a5a18" stroke-width="2"/><circle cx="8" cy="9" r="3.5" fill="#b3262c"/><circle cx="32" cy="3" r="3.5" fill="#b3262c"/><circle cx="56" cy="9" r="3.5" fill="#b3262c"/><rect x="4" y="32" width="56" height="6" rx="2" fill="#a9842f"/></svg></div>'+her(champ.u,150)+'</div>'
      +'<div class="cr-name">'+esc(dn(champ.u))+'</div><div class="cr-title">Campionul turneului</div>'
      +'<div class="cr-pod">'+order.map(function(p){var i=pl.indexOf(p);return '<div class="cr-step cr-s'+(i+1)+'"><div class="cr-ph">'+her(p.u,i===0?64:48)+'<b>'+esc(dn(p.u))+'</b><small>'+esc(p.sub||"")+'</small></div><div class="cr-block"><span>'+(i===0?medal[1]:i===1?medal[0]:medal[2])+'</span>'+(i+1)+'</div></div>'}).join("")+'</div>'
      +((o.extra||[]).length?'<div class="cr-extra">'+o.extra.join(" · ")+'</div>':'')
      +'<button type="button" class="cr-ave">AVE IMPERATOR</button></div>';
    document.body.appendChild(el);
    el.addEventListener("click",function(e){if(e.target.closest(".cr-ave")||!e.target.closest(".cr-in"))close()});
    document.addEventListener("keydown",key);
    if(!reduced())confetti(el.querySelector(".cr-cf"));
    setTimeout(function(){var b=el&&el.querySelector(".cr-ave");if(b)b.focus()},400);
  }
  return {play:play,close:close};
})();
