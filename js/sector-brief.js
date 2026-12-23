/* Briefingul evenimentelor de Sector: un ecran animat care spune ce s-a întâmplat pe hartă.
   Fiecare jucător vede un eveniment o singură dată (ține minte în localStorage ultimul văzut), apoi îl regăsește în știrile Sectorului.
   Tot aici: ecranul „Relicvă capturată”, când o relicvă ajunge la tine.
   Pornit din index.js și sector-page.js cu JHSB.start(); un rând de știri cu data-ev="<id>" redeschide briefingul lui. */
var JHSB=(function(){
  var busy=false;
  function key(k){return "jh-"+k+"-"+(App.me||"")}
  function get(k){try{return Number(localStorage.getItem(key(k)))||0}catch(e){return 0}}
  function set(k,v){try{localStorage.setItem(key(k),String(v))}catch(e){}}
  function reduced(){return document.documentElement.classList.contains("jh-reduced")||!!(window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches)}
  function onSector(){return /sector\.html/.test(location.pathname)}
  function show(html,cls,done){
    var o=document.createElement("div");o.className="evb "+(cls||"");o.setAttribute("role","dialog");o.setAttribute("aria-modal","true");o.setAttribute("aria-label","Eveniment în Sector");
    o.innerHTML='<div class="evb-box"><i class="evb-scan" aria-hidden="true"></i>'+html+'</div>';document.body.appendChild(o);
    var closed=false;
    function close(){if(closed)return;closed=true;document.removeEventListener("keydown",onKey);o.classList.add("out");setTimeout(function(){o.remove();if(done)done()},reduced()?0:260)}
    function onKey(e){if(e.key==="Escape")close()}
    o.addEventListener("click",function(e){if(e.target===o||e.target.closest("[data-evb-x]"))close()});
    document.addEventListener("keydown",onKey);
    var b=o.querySelector("button[data-evb-x]");if(b)try{b.focus({preventScroll:true})}catch(e){}
  }
  /* apropierea hărții de sistemul atins: îl aduce spre centru fără să iasă harta din ramă (rama arată 520 din cei 640 de pixeli pe înălțime) */
  function zoom(S){var s=2.5,VH=520,px=S.x/JHS.W,py=Math.max(0,Math.min(1,(S.y-(JHS.H-VH)/2)/VH)),d=function(p){return Math.max(-(s-1)*(1-p),Math.min((s-1)*p,.5-p))*100};
    return "--zx:"+(px*100).toFixed(1)+"%;--zy:"+(py*100).toFixed(1)+"%;--dx:"+d(px).toFixed(1)+"%;--dy:"+d(py).toFixed(1)+"%"}
  function relBox(id){var r=JHR.BY[id];return r?'<div class="evb-rel rl-'+r.r+'">'+JHR.icon(id,72)+'<div><small><span class="rl-rar">'+JHR.RAR[r.r]+'</span> · <span>'+JHR.CATS[r.c][0]+'</span></small><b>'+esc(r.n)+'</b><p>'+esc(r.l)+'</p></div></div>':''}
  function evHtml(e,R,st){
    var I=JHS.evInfo(e),S=I.sys&&JHS.BY[I.sys];
    return '<div class="evb-k">Transmisie astropatică</div><div class="evb-ic" aria-hidden="true">'+I.ic+'</div><h2 class="evb-t">'+I.title+'</h2>'
      +(S?'<div class="evb-map" style="'+zoom(S)+'">'+JHS.mapSvg(R,{mini:true,sel:S.id,intro:false})+'<span class="evb-sys">'+esc(S.n)+'<small>'+esc(S.k)+'</small></span></div>':'')
      +relBox(I.relic)
      +'<div class="evb-tx">'+I.lines.map(function(l,i){return '<p style="--i:'+i+'">'+l+'</p>'}).join("")+(I.res?'<p class="evb-res" style="--i:'+I.lines.length+'">'+I.res+'</p>':'')+'</div>'
      +'<div class="evb-act"><button type="button" data-evb-x>Am înțeles</button>'+(onSector()?'':'<a class="btn ghost" href="sector.html">Vezi harta</a>')+'</div>';
  }
  function relHtml(o){
    var S=o.sys&&JHS.BY[o.sys];
    return '<div class="evb-k">Relicvă capturată</div><h2 class="evb-t">E a ta, pentru totdeauna</h2>'+relBox(o.id)
      +'<div class="evb-tx"><p style="--i:0"><span>'+(JHR.HOW[o.how]||"Relicvă")+'</span>'+(S?' · <b>'+esc(S.n)+'</b>':'')+'</p></div>'
      +'<div class="evb-act"><button type="button" data-evb-x>Păstrează relicva</button><a class="btn ghost" href="profile.html#relicvar">Deschide Relicvarul</a></div>';
  }
  /* arată pe rând ce n-a văzut încă jucătorul: cel mult ultimele 3 evenimente din ultimele 10 zile + relicvele lui noi */
  function check(R,st){
    if(busy||!App.me||!R)return;var now=Date.now(),sE=get("evseen"),sR=get("relseen"),q=[];
    R.ev.filter(function(e){return e.t>sE&&e.t>now-10*864e5}).slice(-3).forEach(function(e){q.push([evHtml(e,R,st),"t-"+e.type])});
    R.relics.filter(function(o){return o.u===App.me&&!o.arch&&o.t>sR&&o.t>now-30*864e5}).forEach(function(o){q.push([relHtml(o),"won"])});
    if(!q.length)return;
    set("evseen",Math.max(sE,R.ev.length?R.ev[R.ev.length-1].t:0));set("relseen",now);
    busy=true;(function next(){var x=q.shift();if(!x){busy=false;return}show(x[0],x[1],next)})();
  }
  function replay(id){var R=JHS.cur();if(!R||busy)return;var e=R.ev.filter(function(x){return x.id===id})[0];if(!e)return;busy=true;show(evHtml(e,R,JHS.curSt()),"t-"+e.type,function(){busy=false})}
  function start(){JHS.live(check)}
  document.addEventListener("click",function(e){var li=e.target.closest&&e.target.closest("[data-ev]");if(!li||e.target.closest("a.sx-home"))return;replay(li.getAttribute("data-ev"))});
  document.addEventListener("keydown",function(e){if(e.key!=="Enter"&&e.key!==" ")return;var li=e.target.closest&&e.target.closest("li[data-ev]");if(li){e.preventDefault();replay(li.getAttribute("data-ev"))}});
  return {start:start,replay:replay,show:show,evHtml:evHtml};
})();
