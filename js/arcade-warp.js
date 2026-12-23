/* JoiHammer — mini-jocul „Zbor prin Warp”.
   Ești Navigatorul unei nave a armatei tale și o treci prin warp de la un sistem al Sectorului la altul.
   Joc de reflexe, în timp real, desenat pe canvas: cârmești cu degetul (sau cu săgețile), ferești furtunile warp, epavele și demonii.
   Lumina Astronomicanului e culoarul auriu: cât stai în ea, multiplicatorul de scor crește. Câmpul Geller ține trei lovituri.
   Spre deosebire de celelalte două jocuri, aici scorul strâns până la final se păstrează. Nava are aceleași valori la toate armatele. */
var WP=(function(){
  var L=JHA.L;
  var SHIP={marines:"Strike Cruiser",custodes:"Custodes Battleship",sisters:"Sororitas Frigate",mech:"Ark Mechanicus",guard:"Lunar-class Cruiser",agents:"Inquisitorial Black Ship",knight:"Knight Lander",militia:"Sector Patrol Frigate",csm:"Slaughter-class Cruiser",dg:"Plague Ship",tsons:"Silver Tower",weaters:"Skull Barge",echildren:"Pleasure Barge",daemons:"Daemon Ship",cknight:"Infernal Lander",aeldari:"Wraithship",drukhari:"Torture-class Cruiser",gsc:"Stolen Hauler",necrons:"Shroud-class Cruiser",orks:"Kill Kroozer",tau:"Protector-class Cruiser",tyranids:"Hive Ship",votann:"Hold Ship"};
  var LOOK={imp:["gothic","#e2c88a"],chaos:["spike","#d0524a"],aeldari:["sleek","#7fe3c4"],drukhari:["sleek","#b08cff"],tau:["sleek","#ffd27a"],necrons:["crescent","#8cff7a"],tyranids:["bio","#d58ae0"],orks:["brute","#a9c552"],votann:["brute","#e0a25c"],gsc:["brute","#c58ad0"]};
  var W=360;

  function start(el,api){
    var a=api.arch,look=LOOK[a.id]||LOOK[a.g]||LOOK.imp,ship=SHIP[a.id]||SHIP.militia;
    var sys=(window.JHS&&JHS.SYS||[["","Kethris"],["","Varn"],["","Drusk"]]).map(function(s){return s[1]}).sort(function(){return Math.random()-0.5});
    var cssW=Math.min(el.clientWidth||360,440),cssH=Math.max(340,Math.min(cssW*1.5,window.innerHeight-250)),H=Math.round(W*cssH/cssW),dpr=Math.min(2,window.devicePixelRatio||1);
    el.innerHTML='<div class="ag-top"><div><b>'+L("Zbor prin Warp","Warp Flight")+'</b><small id="wpLeg"></small></div><button class="ghost sm" id="wpQuit" aria-label="'+L("Închide","Close")+'">✕</button></div>'
      +'<div class="ag-bar four"><span><small>'+L("Câmp Geller","Geller field")+'</small><span class="xp-pips" id="wpGf"></span></span><span><small>'+L("Ani-lumină","Light-years")+'</small><b id="wpLy">0</b></span><span><small>'+L("Lumină","Light")+'</small><b id="wpMu">×1</b></span><span class="cp"><small>'+L("Scor","Score")+'</small><b id="wpSc">0</b></span></div>'
      +'<div class="wp-wrap" style="width:'+cssW+'px;height:'+cssH+'px"><canvas id="wpCv" width="'+Math.round(W*dpr)+'" height="'+Math.round(H*dpr)+'" style="width:'+cssW+'px;height:'+cssH+'px"></canvas></div>';
    var cv=el.querySelector("#wpCv"),c=cv.getContext("2d"),q=function(id){return el.querySelector(id)};
    var S={t:0,off:0,dist:0,score:0,mult:1,charge:0,lit:false,outB:0,warp:1,wnow:1,psp:0,dir:0,pops:[],gf:3,inv:0,x:W/2,tx:W/2,y:H-78,objs:[],spawn:1.4,cellT:12,leg:0,legAt:300,banner:null,dead:0,over:false,kdir:0,hud:0,shake:0};
    var stars=[],neb=[];for(var i=0;i<46;i++)stars.push({x:Math.random()*W,y:Math.random()*H,l:6+Math.random()*22,v:0.7+Math.random()*0.9});
    for(i=0;i<6;i++)neb.push({x:Math.random()*W,y:Math.random()*H,r:80+Math.random()*110,h:Math.random()<0.5?"176,70,220":"230,60,130",v:0.12+Math.random()*0.2});
    function legTxt(){q("#wpLeg").textContent=sys[S.leg%sys.length]+" → "+sys[(S.leg+1)%sys.length]+" · "+ship}
    function hud(){var g="";for(var i=0;i<3;i++)g+='<i class="'+(i<S.gf?"on":"")+'">●</i>';q("#wpGf").innerHTML=g;q("#wpLy").textContent=Math.floor(S.dist);q("#wpMu").textContent="×"+S.mult;q("#wpMu").parentNode.classList.toggle("lit",S.lit);q("#wpSc").textContent=Math.floor(S.score)}
    /* viteza: crește repede până la VMAX, apoi mai lent, fără plafon — un zbor lung se termină sigur */
    var V0=180,VC=0.03,VMAX=820,VC2=0.004,LANE=185,UC=(VMAX-V0)/VC,P1=Math.random()*6.283,P2=Math.random()*6.283;
    function ph(u){return u<UC?(LANE/VC)*Math.log(1+VC*u/V0):(LANE/VC)*Math.log(VMAX/V0)+(LANE/VC2)*Math.log(1+VC2*(u-UC)/VMAX)}
    function beamX(y){var p=ph(S.off-y);return W/2+92*Math.sin(p/215)+42*Math.sin(p/97+1.3)}
    function beamHW(){return Math.max(46,68-S.t*0.2)}
    /* curenții warp: viteza de bază e împinsă și frânată lin, altfel la fiecare zbor (două unde cu faze aleatoare); primele secunde rămân liniștite */
    function flow(){var a=Math.min(1,S.t/8);return 1+a*(0.2*Math.sin(S.t*0.571+P1)+0.13*Math.sin(S.t*1.337+P2))}
    function speed(){return (S.off<UC?V0+VC*S.off:VMAX+VC2*(S.off-UC))*flow()}
    function spawn(){
      var r=Math.random(),o;
      if(S.t>12&&r<(S.outB>2?0.5:0.24))o={k:"daemon",r:13,x:20+Math.random()*(W-40),vx:0,vy:1.15};
      else if(r<0.62)o={k:"storm",r:24+Math.random()*16,x:30+Math.random()*(W-60),vx:(Math.random()-0.5)*24,vy:0.92};
      else o={k:"wreck",r:13+Math.random()*8,x:18+Math.random()*(W-36),vx:0,vy:1,seed:Math.random()*6};
      o.y=-o.r-10;o.rot=Math.random()*6;S.objs.push(o);
    }
    function hit(){
      if(S.inv>0||S.over)return;S.gf--;S.inv=1.6;S.shake=0.35;S.mult=Math.max(1,S.mult-2);S.charge=0;
      if(S.gf<=0){S.over=true;S.dead=0.001}
    }
    function step(dt){
      if(S.over){S.dead+=dt;return}
      S.t+=dt;var sp=speed();S.off+=sp*dt;
      if(S.kdir)S.tx=Math.max(14,Math.min(W-14,S.tx+S.kdir*330*dt));
      S.x+=(S.tx-S.x)*Math.min(1,dt*12);if(S.inv>0)S.inv-=dt;if(S.shake>0)S.shake-=dt;
      /* lumina Astronomicanului */
      var inb=Math.abs(S.x-beamX(S.y))<=beamHW();S.lit=inb;
      if(inb){S.outB=0;if(S.mult<5){S.charge+=dt/1.6;if(S.charge>=1){S.mult++;S.charge=0;S.pops.push({t:1.1,s:"×"+S.mult,x:S.x,y:S.y-34})}}else S.charge=1}
      else{S.outB+=dt;if(S.outB>0.5){S.charge-=dt/1.3;if(S.charge<0){if(S.mult>1){S.mult--;S.charge=0.99}else S.charge=0}}}
      var wl=Math.max(1,1+Math.floor((sp-V0)/60));S.dir=sp>S.psp+0.4?1:sp<S.psp-0.4?-1:0;S.psp=sp;S.wnow=wl;if(wl>S.warp){S.warp=wl;S.pops.push({t:1.6,s:L("VITEZĂ WARP ","WARP SPEED ")+wl,x:W/2,y:H*0.2,big:1})}
      for(var pi=S.pops.length-1;pi>=0;pi--){S.pops[pi].t-=dt;S.pops[pi].y-=18*dt;if(S.pops[pi].t<=0)S.pops.splice(pi,1)}
      var ly=sp*dt/20;S.dist+=ly;S.score+=ly*S.mult;
      /* popasuri: fiecare sistem depășit dă un bonus */
      if(S.dist>=S.legAt){S.leg++;var bonus=100*S.leg;S.score+=bonus;S.legAt+=300+40*S.leg;S.banner={t:2.6,a:sys[S.leg%sys.length],b:"+"+bonus};legTxt()}
      if(S.banner){S.banner.t-=dt;if(S.banner.t<=0)S.banner=null}
      S.spawn-=dt;if(S.spawn<=0){spawn();S.spawn=Math.max(115,175-S.t*0.7)/sp*(0.8+Math.random()*0.4)}
      S.cellT-=dt;if(S.cellT<=0){S.cellT=13+Math.random()*6;if(S.gf<3)S.objs.push({k:"cell",r:11,x:Math.max(20,Math.min(W-20,beamX(-20))),y:-20,vx:0,vy:1,rot:0})}
      for(var i=S.objs.length-1;i>=0;i--){var o=S.objs[i];
        if(o.k==="daemon"){var dv=95+0.1*sp;o.vx+=Math.sign(S.x-o.x)*(70+0.12*sp)*dt;o.vx=Math.max(-dv,Math.min(dv,o.vx))}
        if(o.k==="cell")o.x+=(beamX(o.y)-o.x)*Math.min(1,dt*3);
        o.x+=o.vx*dt;o.y+=o.vy*sp*dt;o.rot+=dt*(o.k==="storm"?1.6:0.7);
        if(o.y>H+60){S.objs.splice(i,1);continue}
        var dx=o.x-S.x,dy=o.y-S.y,rr=o.r*(o.k==="storm"?0.78:0.9)+11;
        if(dx*dx+dy*dy<rr*rr){
          if(o.k==="cell"){S.gf=Math.min(3,S.gf+1);S.objs.splice(i,1);S.banner={t:1.4,a:L("Câmp Geller refăcut","Geller field restored"),b:""}}
          else{hit();if(o.k!=="storm")S.objs.splice(i,1)}
        }
      }
      S.hud-=dt;if(S.hud<=0){S.hud=0.15;hud()}
    }
    function shipPath(kind){
      c.beginPath();
      if(kind==="gothic"){c.moveTo(0,-20);c.lineTo(5,-8);c.lineTo(6,4);c.lineTo(12,12);c.lineTo(6,14);c.lineTo(4,19);c.lineTo(-4,19);c.lineTo(-6,14);c.lineTo(-12,12);c.lineTo(-6,4);c.lineTo(-5,-8)}
      else if(kind==="spike"){c.moveTo(0,-21);c.lineTo(4,-9);c.lineTo(13,-12);c.lineTo(8,2);c.lineTo(15,13);c.lineTo(5,11);c.lineTo(3,19);c.lineTo(-3,19);c.lineTo(-5,11);c.lineTo(-15,13);c.lineTo(-8,2);c.lineTo(-13,-12);c.lineTo(-4,-9)}
      else if(kind==="sleek"){c.moveTo(0,-22);c.quadraticCurveTo(9,-2,4,18);c.lineTo(15,8);c.lineTo(3,10);c.lineTo(0,20);c.lineTo(-3,10);c.lineTo(-15,8);c.lineTo(-4,18);c.quadraticCurveTo(-9,-2,0,-22)}
      else if(kind==="crescent"){c.moveTo(0,-8);c.quadraticCurveTo(18,-14,15,14);c.quadraticCurveTo(8,2,0,4);c.quadraticCurveTo(-8,2,-15,14);c.quadraticCurveTo(-18,-14,0,-8)}
      else if(kind==="bio"){c.moveTo(0,-20);c.bezierCurveTo(13,-12,11,8,5,12);c.lineTo(8,20);c.lineTo(2,14);c.lineTo(0,21);c.lineTo(-2,14);c.lineTo(-8,20);c.lineTo(-5,12);c.bezierCurveTo(-11,8,-13,-12,0,-20)}
      else{c.moveTo(-4,-19);c.lineTo(4,-19);c.lineTo(7,-8);c.lineTo(13,-6);c.lineTo(13,10);c.lineTo(7,12);c.lineTo(7,19);c.lineTo(-7,19);c.lineTo(-7,12);c.lineTo(-13,10);c.lineTo(-13,-6);c.lineTo(-7,-8)}
      c.closePath();
    }
    function draw(){
      c.setTransform(dpr,0,0,dpr,0,0);
      var g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,"#07040f");g.addColorStop(1,"#1c0b2c");c.fillStyle=g;c.fillRect(0,0,W,H);
      if(S.shake>0)c.translate((Math.random()-0.5)*7,(Math.random()-0.5)*7);
      var sp=speed(),i,o;
      for(i=0;i<neb.length;i++){o=neb[i];var ny=((o.y+S.off*o.v)%(H+2*o.r))-o.r;g=c.createRadialGradient(o.x,ny,0,o.x,ny,o.r);g.addColorStop(0,"rgba("+o.h+",.2)");g.addColorStop(1,"rgba("+o.h+",0)");c.fillStyle=g;c.fillRect(o.x-o.r,ny-o.r,2*o.r,2*o.r)}
      c.strokeStyle="rgba(200,170,255,"+Math.min(0.7,0.3+sp/1500)+")";c.lineWidth=1;c.beginPath();
      for(i=0;i<stars.length;i++){o=stars[i];var sy=(o.y+S.off*o.v)%H;c.moveTo(o.x,sy);c.lineTo(o.x,sy+Math.min(150,o.l*(sp/230)*(sp/230)))}c.stroke();
      /* Astronomicanul */
      var hw=beamHW(),y;c.beginPath();for(y=-20;y<=H+20;y+=18)c.lineTo(beamX(y)-hw,y);for(y=H+20;y>=-20;y-=18)c.lineTo(beamX(y)+hw,y);c.closePath();
      g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,"rgba(255,215,120,"+(S.lit?".4":".24")+")");g.addColorStop(1,"rgba(255,200,90,"+(S.lit?".2":".09")+")");c.fillStyle=g;c.fill();
      c.strokeStyle="rgba(255,225,150,.5)";c.lineWidth=1.5;c.beginPath();for(y=-20;y<=H+20;y+=18)c.lineTo(beamX(y),y);c.stroke();
      /* obstacole */
      for(i=0;i<S.objs.length;i++){o=S.objs[i];c.save();c.translate(o.x,o.y);
        if(o.k==="storm"){g=c.createRadialGradient(0,0,2,0,0,o.r);g.addColorStop(0,"rgba(255,120,220,.95)");g.addColorStop(0.5,"rgba(150,50,210,.7)");g.addColorStop(1,"rgba(90,20,160,0)");c.fillStyle=g;c.beginPath();c.arc(0,0,o.r,0,6.3);c.fill();c.rotate(o.rot);c.strokeStyle="rgba(255,190,245,.75)";c.lineWidth=2;for(var k=0;k<3;k++){c.beginPath();c.arc(0,0,o.r*(0.35+0.2*k),k*2.1,k*2.1+2.3);c.stroke()}}
        else if(o.k==="wreck"){c.rotate(o.rot);c.fillStyle="#5d5a66";c.strokeStyle="#a6a2b3";c.lineWidth=1.5;c.beginPath();for(k=0;k<7;k++){var ang=k/7*6.283,rad=o.r*(0.7+0.3*Math.sin(o.seed+k*2.4));c.lineTo(Math.cos(ang)*rad,Math.sin(ang)*rad)}c.closePath();c.fill();c.stroke();c.fillStyle="#2c2a33";c.fillRect(-o.r*0.3,-o.r*0.15,o.r*0.5,o.r*0.3)}
        else if(o.k==="daemon"){c.shadowColor="#ff4030";c.shadowBlur=14;c.fillStyle="#b3201c";c.beginPath();c.moveTo(-12,-14);c.lineTo(-6,-5);c.lineTo(6,-5);c.lineTo(12,-14);c.lineTo(10,4);c.lineTo(0,15);c.lineTo(-10,4);c.closePath();c.fill();c.shadowBlur=0;c.fillStyle="#ffe04a";c.beginPath();c.arc(-4,1,2.2,0,6.3);c.arc(4,1,2.2,0,6.3);c.fill()}
        else{c.rotate(S.t*2);c.shadowColor="#6ff";c.shadowBlur=14;c.strokeStyle="#9ff";c.lineWidth=2;c.fillStyle="rgba(80,230,255,.35)";c.beginPath();c.moveTo(0,-o.r);c.lineTo(o.r,0);c.lineTo(0,o.r);c.lineTo(-o.r,0);c.closePath();c.fill();c.stroke();c.shadowBlur=0}
        c.restore()}
      /* nava și câmpul Geller */
      if(!S.over||S.dead<0.25){
        c.save();c.translate(S.x,S.y);c.rotate(Math.max(-0.35,Math.min(0.35,(S.tx-S.x)/60)));
        c.fillStyle="rgba(255,170,80,.8)";c.beginPath();c.moveTo(-4,18);c.lineTo(0,26+Math.random()*8);c.lineTo(4,18);c.fill();
        c.shadowColor=look[1];c.shadowBlur=12;c.fillStyle=look[1];c.strokeStyle="#17130d";c.lineWidth=1.2;shipPath(look[0]);c.fill();c.shadowBlur=0;c.stroke();
        c.fillStyle="rgba(20,16,10,.65)";c.fillRect(-1.5,-10,3,18);
        if(S.lit||S.mult>1){c.strokeStyle="rgba(255,214,120,.28)";c.lineWidth=3;c.beginPath();c.arc(0,0,31,0,6.3);c.stroke();c.strokeStyle="#ffd978";c.beginPath();c.arc(0,0,31,-1.571,-1.571+6.283*Math.max(0,Math.min(1,S.charge)));c.stroke()}
        if(S.gf>0&&!(S.inv>0&&Math.floor(S.inv*14)%2)){c.strokeStyle="rgba(120,235,255,"+(0.25+0.22*S.gf)+")";c.lineWidth=1.5+S.gf*0.5;c.beginPath();c.arc(0,0,25,0,6.3);c.stroke()}
        c.restore();
      }
      if(S.over){var p=Math.min(1,S.dead/0.9);g=c.createRadialGradient(S.x,S.y,0,S.x,S.y,30+p*240);g.addColorStop(0,"rgba(255,255,255,"+(1-p)+")");g.addColorStop(0.4,"rgba(255,120,220,"+(0.8*(1-p))+")");g.addColorStop(1,"rgba(120,30,200,0)");c.fillStyle=g;c.fillRect(0,0,W,H)}
      c.textAlign="center";
      for(i=0;i<S.pops.length;i++){o=S.pops[i];c.fillStyle="rgba(255,226,140,"+Math.min(1,o.t*1.6)+")";c.font=o.big?"800 17px Cinzel,Georgia,serif":"800 18px ui-monospace,Consolas,monospace";c.fillText(o.s,o.x,o.y)}
      c.textAlign="left";c.font="700 11px ui-monospace,Consolas,monospace";c.fillStyle="rgba(220,200,255,.75)";c.fillText("WARP "+S.wnow+(S.dir>0?" ▲":S.dir<0?" ▼":""),10,18);c.textAlign="center";
      if(S.banner){var al=Math.min(1,S.banner.t*2);c.fillStyle="rgba(255,226,166,"+al+")";c.font="800 20px Cinzel,Georgia,serif";c.fillText(S.banner.a,W/2,H*0.3);if(S.banner.b){c.font="700 15px ui-monospace,Consolas,monospace";c.fillStyle="rgba(164,242,138,"+al+")";c.fillText(S.banner.b,W/2,H*0.3+24)}}
      if(S.t<3.6&&!S.over){c.fillStyle="rgba(255,255,255,"+Math.min(1,(3.6-S.t))+")";c.font="600 14px 'Source Sans 3',system-ui,sans-serif";c.fillText(L("Trage cu degetul ca să cârmești.","Drag to steer."),W/2,H*0.5);c.fillText(L("Rămâi în lumina Astronomicanului.","Stay in the light of the Astronomican."),W/2,H*0.5+20)}
    }
    var last=0,raf=0,stopped=false,paused=false;
    function frame(ts){
      if(stopped)return;if(!cv.isConnected){stop();return}
      var dt=Math.min(0.05,(ts-last)/1000||0);last=ts;
      if(!paused){step(dt);draw()}
      if(S.over&&S.dead>1){finish();return}
      raf=requestAnimationFrame(frame);
    }
    function ptr(e){var r=cv.getBoundingClientRect();S.tx=Math.max(14,Math.min(W-14,(e.clientX-r.left)/r.width*W));e.preventDefault()}
    function key(e){var d=e.key==="ArrowLeft"||e.key==="a"?-1:e.key==="ArrowRight"||e.key==="d"?1:0;if(!d)return;if(e.type==="keydown")S.kdir=d;else if(S.kdir===d)S.kdir=0;e.preventDefault()}
    function vis(){paused=document.hidden;last=performance.now()}
    function stop(){stopped=true;cancelAnimationFrame(raf);document.removeEventListener("keydown",key);document.removeEventListener("keyup",key);document.removeEventListener("visibilitychange",vis)}
    function finish(){
      stop();var from=sys[S.leg%sys.length],to=sys[(S.leg+1)%sys.length],ly=Math.floor(S.dist);
      api.end(Math.floor(S.score),{a:a.army,s:S.leg,ly:ly},L("Câmpul Geller a cedat","The Geller field has failed"),[esc(ship)+" "+L("s-a pierdut în warp între","was lost in the warp between")+" "+esc(from)+" "+L("și","and")+" "+esc(to)+".",ly+" "+L("ani-lumină","light-years")+" · "+S.leg+" "+L(S.leg===1?"sistem depășit":"sisteme depășite",S.leg===1?"system passed":"systems passed")]);
    }
    cv.addEventListener("pointerdown",function(e){try{cv.setPointerCapture(e.pointerId)}catch(x){}ptr(e)});
    cv.addEventListener("pointermove",function(e){if(e.pointerType==="mouse"||e.buttons||e.pressure>0)ptr(e)});
    document.addEventListener("keydown",key);document.addEventListener("keyup",key);document.addEventListener("visibilitychange",vis);
    q("#wpQuit").addEventListener("click",function(){paused=true;if(S.t<8||confirm(L("Abandonezi zborul? Scorul se pierde.","Abandon the flight? The score is lost."))){stop();api.quit()}else{paused=false;last=performance.now()}});
    legTxt();hud();
    /* pentru teste: starea jocului */
    start._s=S;start._step=step;start._draw=draw;start._beamX=beamX;
    raf=requestAnimationFrame(function(ts){last=ts;frame(ts)});
  }

  JHA.reg({id:"warp",icon:"🌀",
    name:L("Zbor prin Warp","Warp Flight"),
    tag:L("Ești Navigatorul. Urmează lumina Astronomicanului printre furtuni și demoni.","You are the Navigator. Follow the light of the Astronomican through storms and daemons."),
    detail:function(d){return (d.a?d.a+" · ":"")+(d.ly||0)+" "+L("ani-lumină","light-years")},
    how:[
      L("Treci nava armatei tale prin warp, de la un sistem al Sectorului la altul. Cârmești trăgând cu degetul pe ecran sau cu săgețile.","Take your army's ship through the warp, from one Sector system to the next. Steer by dragging on the screen or with the arrow keys."),
      L("Culoarul auriu e lumina Astronomicanului. Cât stai în el, inelul din jurul navei se umple și multiplicatorul de scor urcă până la ×5. În afara lui scade treptat.","The golden lane is the light of the Astronomican. While you stay in it, the ring around your ship fills and the score multiplier climbs up to ×5. Outside it, it slowly drops."),
      L("Ferește furtunile warp, epavele și demonii. Demonii te urmăresc și apar mai des când ești în afara luminii.","Avoid warp storms, wrecks and daemons. Daemons chase you and appear more often when you're outside the light."),
      L("Nava accelerează pe măsură ce avansezi, iar curenții warp o împing sau o frânează din când în când. Câmpul Geller ține trei lovituri, iar o lovitură te costă și două trepte de multiplicator. Cristalele albastre refac o încărcătură.","The ship speeds up the further you go, and warp currents push or slow it now and then. The Geller field takes three hits, and a hit also costs two multiplier steps. Blue crystals restore one charge."),
      L("Fiecare sistem depășit dă un bonus. Aici scorul strâns până la final se păstrează.","Every system you pass gives a bonus. Here the score you built up by the end is kept.")],
    start:start});
  return {start:start};
})();
