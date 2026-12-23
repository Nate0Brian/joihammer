/* JoiHammer — mini-jocul „Expediția”.
   Conduci o echipă de abordaj a armatei tale printr-un Space Hulk, cameră cu cameră, după arheotech.
   La fiecare intersecție alegi una din trei uși după citirea auspexului; prada contează doar dacă apuci să te extragi.
   Epava devine tot mai instabilă: de la un punct încolo, la fiecare ușă poate sări înapoi în warp cu tot cu tine.
   Luptele folosesc aceeași secvență de atac ca Ultima redută (lovire, rănire, salvare); rândurile de zaruri le desenează RD.stepHtml,
   deci arcade-reduta.js trebuie încărcat înainte. Echipa are aceleași valori la toate armatele, ca tabela de scoruri să fie dreaptă. */
var XP=(function(){
  var L=JHA.L;
  var TEAM={n:5,bs:3,a:2,s:4,ap:1,t:4,sv:3,ws:4};
  var HULKS=[["Ecoul Tăcerii","Echo of Silence"],["Povara Stelelor","Burden of Stars"],["Catedrala Rătăcită","The Lost Cathedral"],["Foamea Veche","The Old Hunger"],["Cenușa lui Varn","Ashes of Varn"],["Judecata Oarbă","Blind Judgement"],["Ultimul Pelerin","The Last Pilgrim"],["Coroana de Rugină","Crown of Rust"]];
  var HINT={
    bio:{ic:"🧬",n:["Semnal biologic","Life signs"],t:["Ceva viu. De obicei ostil.","Something alive. Usually hostile."],p:{enemy:75,supply:15,empty:10}},
    nrg:{ic:"⚡",n:["Semnătură energetică","Energy signature"],t:["Tehnologie activă: pradă sau capcană.","Live technology: loot or a trap."],p:{cache:42,trap:30,terminal:16,vault:12}},
    quiet:{ic:"🌑",n:["Liniște","Silence"],t:["Nimic pe auspex. Poate chiar nimic.","Nothing on the auspex. Maybe truly nothing."],p:{supply:32,cache:25,empty:18,ambush:25}},
    warp:{ic:"🌀",n:["Ecou din warp","Warp echo"],t:["Risc mare, pradă mare.","High risk, high reward."],p:{vault:36,daemon:36,surge:28}}
  };
  /* inamicii din epavă: n0 modele la suprafață, +1 la fiecare „per” camere în adâncime */
  var FOE={
    stealers:{u:"Genestealers",ic:"🦂",n0:2,per:3,max:6,w:1,t:4,sv:5,inv:5,a:2,bs:3,s:4,ap:2,pts:16},
    orks:{u:"Ork Lootas",ic:"🪓",n0:3,per:3,max:7,w:1,t:5,sv:5,a:2,bs:5,s:5,ap:1,pts:10},
    pox:{u:"Poxwalkers",ic:"🧟",n0:4,per:2,max:10,w:1,t:4,sv:7,a:1,bs:4,s:3,ap:0,pts:6},
    scarabs:{u:"Canoptek Scarabs",ic:"🪲",n0:4,per:2,max:9,w:1,t:2,sv:6,a:2,bs:5,s:2,ap:0,pts:6},
    daemon:{u:"Bloodletters",ic:"👹",n0:2,per:3,max:5,w:1,t:4,sv:7,inv:5,a:2,bs:3,s:5,ap:2,pts:22}
  };
  var UNIT={marines:"Intercessors",custodes:"Custodian Guard",sisters:"Battle Sisters",mech:"Skitarii Rangers",guard:"Kasrkin",agents:"Inquisitorial Agents",knight:"Sacristan Armsmen",militia:["Miliția sectorului","Sector militia"],csm:"Legionaries",dg:"Plague Marines",tsons:"Rubric Marines",weaters:"Khorne Berzerkers",echildren:"Noise Marines",daemons:"Bloodletters",cknight:"Dark Mechanicum thralls",aeldari:"Dire Avengers",drukhari:"Kabalite Warriors",gsc:"Neophyte Hybrids",necrons:"Immortals",orks:"Kommandos",tau:"Pathfinders",tyranids:"Genestealers",votann:"Hearthkyn Warriors"};

  /* ---------------- motorul ---------------- */
  var E={};
  function d6(st){return 1+Math.floor(st.rng()*6)}
  function rnd(st,a,b){return a+Math.floor(st.rng()*(b-a+1))}
  function roll(st,n){var a=[];for(var i=0;i<n;i++)a.push(d6(st));return a}
  function cnt(a,need){var c=0;a.forEach(function(v){if(need<=6&&v>=need)c++});return c}
  function pick(st,p){var ks=Object.keys(p),tot=0,r;ks.forEach(function(k){tot+=p[k]});r=st.rng()*tot;for(var i=0;i<ks.length;i++){r-=p[ks[i]];if(r<0)return ks[i]}return ks[0]}
  E.mult=function(st){return 1+0.15*st.depth};
  E.risk=function(st){return Math.max(0,Math.min(6,st.inst-6))};
  E.newRun=function(rng){return {rng:rng,f:TEAM.n,ammo:6,auspex:2,loot:0,depth:0,inst:0,kills:0,doors:null,room:null,over:false}};
  /* trei uși: fiecare are o citire de auspex și, ascuns, camera din spatele ei */
  E.junction=function(st){
    var w={bio:34,nrg:30,quiet:26,warp:6+3*Math.min(st.depth,8)};st.doors=[];
    for(var i=0;i<3;i++){var h=pick(st,w);st.doors.push({h:h,r:pick(st,HINT[h].p),seen:false})}
    st.room=null;return st.doors;
  };
  E.scan=function(st){if(st.auspex<1)return false;st.auspex--;st.doors.forEach(function(d){d.seen=true});return true};
  function foe(st,k){var d=FOE[k],n=Math.min(d.max,d.n0+Math.floor(st.depth/d.per));var f=Object.assign({k:k},d);f.n=n;f.hp=f.hpMax=n*d.w;return f}
  /* intri pe o ușă: întâi verificarea de salt în warp, apoi camera */
  E.enter=function(st,i){
    var d=st.doors[i],risk=E.risk(st),jump=null;
    if(risk>0){var v=d6(st);jump={die:v,risk:risk,ok:v>risk};if(!jump.ok){st.over=true;st.lost="warp";return {jump:jump}}}
    st.depth++;st.inst++;var m=E.mult(st),r={k:d.r,jump:jump};
    if(d.r==="cache"){r.gain=Math.round(rnd(st,20,40)*m);st.loot+=r.gain}
    else if(d.r==="vault"){r.gain=Math.round(rnd(st,90,140)*m);st.loot+=r.gain}
    else if(d.r==="supply"){var o=["ammo","auspex"];if(st.f<TEAM.n)o.push("medic","medic");r.sub=o[Math.floor(st.rng()*o.length)];if(r.sub==="ammo")st.ammo+=2;else if(r.sub==="auspex")st.auspex++;else st.f++}
    else if(d.r==="surge"){st.inst+=2}
    else if(d.r==="trap"){r.sub=st.rng()<0.5?"breach":"turret";if(r.sub==="breach"){r.die=d6(st);r.ok=r.die>=3;if(!r.ok)st.f--}else r.wait=true}
    else if(d.r==="terminal"){r.wait=true}
    else if(d.r==="enemy"||d.r==="ambush"||d.r==="daemon"){
      var ks=d.r==="daemon"?["daemon"]:["stealers","orks","pox","scarabs"];r.foe=foe(st,ks[Math.floor(st.rng()*ks.length)]);r.wait=true;r.fight=true;
      if(d.r==="ambush")r.steps=strike(st,r.foe);
    }
    st.room=r;if(st.f<=0){st.over=true;st.lost="dead"}
    return r;
  };
  function strike(st,f){ /* inamicul atacă echipa */
    var steps=[],n=f.hp*f.a;if(!n)return steps;
    var hd=roll(st,n),h=cnt(hd,f.bs);steps.push({side:"foe",k:"hit",need:f.bs,dice:hd,n:h});if(!h)return steps;
    var wn=JHA.woundNeed(f.s,TEAM.t),wd=roll(st,h),w=cnt(wd,wn);steps.push({side:"foe",k:"wound",need:wn,dice:wd,n:w,s:f.s,t:TEAM.t});if(!w)return steps;
    var sn=JHA.saveNeed(TEAM.sv,f.ap),sd=roll(st,w),un=w-cnt(sd,sn),lost=Math.min(st.f,un);st.f-=lost;
    steps.push({side:"foe",k:"save",need:sn,dice:sd,n:un},{side:"foe",k:"sum",lost:lost,dmg:un});return steps;
  }
  function assault(st,f,melee){ /* echipa atacă */
    var steps=[],n=st.f*TEAM.a,bs=melee?TEAM.ws:TEAM.bs,ap=melee?0:TEAM.ap;
    var hd=roll(st,n),h=cnt(hd,bs);steps.push({side:"you",k:"hit",need:bs,dice:hd,n:h});if(!h)return steps;
    var wn=JHA.woundNeed(TEAM.s,f.t),wd=roll(st,h),w=cnt(wd,wn);steps.push({side:"you",k:"wound",need:wn,dice:wd,n:w,s:TEAM.s,t:f.t});if(!w)return steps;
    var sn=JHA.saveNeed(f.sv,ap,f.inv),sd=roll(st,w),un=w-cnt(sd,sn),lost=Math.min(f.hp,un);f.hp-=lost;st.kills+=lost;
    steps.push({side:"you",k:"save",need:sn,dice:sd,n:un,inv:!!(f.inv&&f.inv===sn)},{side:"you",k:"sum",lost:lost,dmg:un});return steps;
  }
  /* o rundă de luptă: mode = shoot (1 muniție), melee, flee */
  E.fight=function(st,mode){
    var r=st.room,f=r.foe,steps=[],res={steps:steps};
    if(mode==="flee"){steps.push.apply(steps,strike(st,f));st.inst++;r.wait=false;r.fled=true}
    else{
      if(mode==="shoot"){if(st.ammo<1)return null;st.ammo--}
      steps.push.apply(steps,assault(st,f,mode==="melee"));
      if(f.hp>0)steps.push.apply(steps,strike(st,f));
      if(f.hp<=0){r.wait=false;r.won=true;res.gain=Math.round(f.pts*f.n*E.mult(st));st.loot+=res.gain}
    }
    if(st.f<=0){st.over=true;st.lost="dead"}
    return res;
  };
  /* alegerile din camerele fără luptă */
  E.choose=function(st,k){
    var r=st.room,res={k:k};
    if(r.k==="trap"){if(k==="ammo"){if(st.ammo<1)return null;st.ammo--;res.ok=true}else{res.die=d6(st);res.ok=res.die>=4;if(!res.ok)st.f--}}
    else if(r.k==="terminal"){if(k==="field"){st.inst=Math.max(0,st.inst-2)}else{st.auspex++;res.gain=Math.round(15*E.mult(st));st.loot+=res.gain}}
    r.wait=false;r.done=res;if(st.f<=0){st.over=true;st.lost="dead"}
    return res;
  };

  /* ---------------- interfața ---------------- */
  function start(el,api){
    var st=E.newRun(Math.random),hk=HULKS[Math.floor(Math.random()*HULKS.length)],hulk=L(hk[0],hk[1]);
    var un=UNIT[api.arch.id]||UNIT.militia,unit=typeof un==="string"?un:L(un[0],un[1]);
    var names={you:{name:unit},foe:{u:""}},view="door",tray="",note="",busy=false,fresh=false,red=!!window.JH_ANIM_REDUCED;
    function pips(n,max,ch){var h="";for(var i=0;i<max;i++)h+='<i class="'+(i<n?"on":"")+'">'+ch+'</i>';return '<span class="xp-pips">'+h+'</span>'}
    function steps(a,off){return a.map(function(s,i){return RD.stepHtml(s,names,(off||0)+i)}).join("")}
    function head(){
      var risk=E.risk(st),pct=Math.min(100,Math.round(100*st.inst/12));
      return '<div class="ag-top"><div><b>'+L("Expediția","The Expedition")+'</b><small>Space Hulk „'+esc(hulk)+'” · '+esc(unit)+'</small></div><button class="ghost sm" data-xp="quit" aria-label="'+L("Închide","Close")+'">✕</button></div>'
        +'<div class="ag-bar four"><span><small>'+L("Echipă","Team")+'</small>'+pips(st.f,TEAM.n,"●")+'</span><span><small>'+L("Muniție","Ammo")+'</small><b>'+st.ammo+'</b></span><span><small>Auspex</small><b>'+st.auspex+'</b></span><span class="cp"><small>'+L("Pradă","Loot")+'</small><b>'+st.loot+'</b></span></div>'
        +'<div class="xp-warp'+(risk?" hot":"")+'"><span><small>'+L("Instabilitate warp","Warp instability")+" · "+L("camera","room")+" "+st.depth+'</small><i><b style="width:'+pct+'%"></b></i></span><em>'+(risk?L("Risc de salt la următoarea ușă","Jump risk at the next door")+": <b>"+risk+" "+L("din","in")+" 6</b>":L("Epava e stabilă deocamdată.","The hulk is stable for now."))+'</em></div>';
    }
    function draw(){
      var h=head()+(note?'<div class="ag-tray slim">'+note+'</div>':""),r=st.room;
      if(view==="door"){
        h+='<p class="xp-q">'+L("Trei uși. Auspexul citește:","Three doors. The auspex reads:")+'</p><div class="xp-doors">'+st.doors.map(function(d,i){var hh=HINT[d.h];
          return '<button class="xp-door k-'+d.h+'" data-xp="d-'+i+'" style="--i:'+i+'"><span class="xp-di" aria-hidden="true">'+hh.ic+'</span><b>'+L(hh.n[0],hh.n[1])+'</b><small>'+(d.seen?'<u>'+roomName(d.r)+'</u>':L(hh.t[0],hh.t[1]))+'</small></button>'}).join("")+'</div>'
          +'<div class="ag-act two"><button class="ghost big" data-xp="scan"'+(st.auspex<1||st.doors[0].seen?" disabled":"")+'>'+L("Scanează ușile","Scan the doors")+'<small>'+L("1 încărcătură de auspex","1 auspex charge")+'</small></button><button class="primary big" data-xp="out"'+(st.depth<1?" disabled":"")+'>'+L("Extragere","Extract")+'<small>'+L("Păstrezi","You keep")+" "+st.loot+'</small></button></div>';
      }else if(view==="room"&&r&&r.wait){
        if(r.fight){var f=r.foe;
          h+='<div class="ag-side foe solo"><small>'+L("Contact","Contact")+'</small><b>'+f.ic+" "+f.hp+" × "+esc(f.u)+'</b><em>T'+f.t+" · Sv "+(f.sv>6?"–":f.sv+"+")+(f.inv?" · Inv "+f.inv+"+":"")+" <span>|</span> A"+f.a+" · "+f.bs+"+ · S"+f.s+" · AP"+(f.ap?"-"+f.ap:"0")+'</em></div>'
            +'<div class="ag-act three"><button class="primary big" data-xp="shoot"'+(st.ammo<1?" disabled":"")+'>'+L("Trage","Shoot")+'<small>'+L("1 muniție","1 ammo")+" · 3+ · AP-1</small></button><button class=\"ghost big\" data-xp=\"melee\">"+L("Corp la corp","Melee")+'<small>'+L("fără muniție","no ammo")+" · 4+ · AP0</small></button><button class=\"ghost big\" data-xp=\"flee\">"+L("Retragere","Fall back")+'<small>'+L("te lovesc o dată","they strike once")+'</small></button></div>';
        }else if(r.k==="trap"){
          h+='<div class="ag-act two"><button class="primary big" data-xp="c-ammo"'+(st.ammo<1?" disabled":"")+'>'+L("Distruge turela","Destroy the turret")+'<small>'+L("1 muniție, fără risc","1 ammo, no risk")+'</small></button><button class="ghost big" data-xp="c-run">'+L("Fugi pe lângă ea","Run past it")+'<small>'+L("pe 4+ scapi toți","on 4+ everyone makes it")+'</small></button></div>';
        }else if(r.k==="terminal"){
          h+='<div class="ag-act two"><button class="primary big" data-xp="c-field">'+L("Stabilizează câmpul Geller","Stabilise the Geller field")+'<small>−2 '+L("instabilitate","instability")+'</small></button><button class="ghost big" data-xp="c-data">'+L("Descarcă schemele","Download the schematics")+'<small>+1 auspex · +'+Math.round(15*E.mult(st))+" "+L("pradă","loot")+'</small></button></div>';
        }
      }else{
        h+='<div class="ag-act"><button class="primary big" data-xp="next">'+L("Mai departe","Onward")+'</button></div>';
      }
      var still=!fresh;fresh=false;el.classList.toggle("ag-still",still);
      el.innerHTML=h+(tray?'<div class="ag-tray" id="xpTray">'+tray+'</div>':"");
      if(still)el.querySelectorAll(".ag-step,.ad,.ag-note,.ag-wp,.ag-sum,.xp-door").forEach(function(x){x.style.animation="none"});
      if(busy)el.querySelectorAll("button:not([data-xp=quit])").forEach(function(b){b.disabled=true});
    }
    function roomName(k){return ({cache:L("Ladă de arheotech","Archeotech cache"),vault:L("Seif cu relicve","Relic vault"),supply:L("Provizii","Supplies"),empty:L("Coridor gol","Empty corridor"),trap:L("Capcană","Trap"),terminal:L("Terminal de cogitator","Cogitator terminal"),surge:L("Val de warp","Warp surge"),enemy:L("Inamici","Hostiles"),ambush:L("Ambuscadă","Ambush"),daemon:L("Demoni","Daemons")})[k]}
    function say(cls,html){return '<p class="ag-note '+(cls||"")+'">'+html+'</p>'}
    function wait(n,fn){busy=true;fresh=true;draw();setTimeout(function(){busy=false;fn()},red||!n?0:Math.min(4600,420*n+450))}
    function lose(){
      var warp=st.lost==="warp";
      api.end(0,{r:st.depth,a:api.arch.army},warp?L("Înghițiți de warp","Swallowed by the warp"):L("Echipa e pierdută","The team is lost"),[warp?"„"+esc(hulk)+"” "+L("a sărit înapoi în warp cu echipa la bord.","jumped back into the warp with the team aboard."):L("Nimeni nu s-a mai întors de pe","No one came back from")+" „"+esc(hulk)+"”.",L("Prada rămasă la bord se pierde.","The loot left aboard is lost.")]);
    }
    function junction(){E.junction(st);view="door";fresh=true;draw()}
    function enter(i){
      var r=E.enter(st,i),n=0;tray="";note="";
      if(r.jump){note+='<div class="ag-step '+(r.jump.ok?"good":"bad")+' shock" style="--i:0"><span class="ag-sl">'+L("Salt în warp pe","Warp jump on")+" 1–"+r.jump.risk+'</span>'+JHA.diceHtml([r.jump.die],r.jump.risk+1)+'<b class="ag-sr">'+(r.jump.ok?L("Epava ține.","The hulk holds."):L("Epava sare!","The hulk jumps!"))+'</b></div>';n=2}
      if(st.over&&st.lost==="warp"){view="wait";wait(3,lose);return}
      var m=roomName(r.k);
      if(r.k==="cache")note+=say("good","<b>"+m+".</b> "+L("Echipa încarcă tot ce poate duce.","The team loads all it can carry.")+" +"+r.gain);
      else if(r.k==="vault")note+=say("good","<b>"+m+".</b> "+L("Un fragment STC, sigilat de zece mii de ani.","An STC fragment, sealed for ten thousand years.")+" +"+r.gain);
      else if(r.k==="supply")note+=say("good","<b>"+m+".</b> "+(r.sub==="ammo"?L("O ladă de muniție intactă: +2 muniție.","An intact ammo crate: +2 ammo."):r.sub==="auspex"?L("O celulă de energie pentru auspex: +1 încărcătură.","A power cell for the auspex: +1 charge."):L("Un luptător rătăcit se alătură echipei: +1.","A lost fighter rejoins the team: +1.")));
      else if(r.k==="empty")note+=say("","<b>"+m+".</b> "+L("Doar ecouri și rugină.","Only echoes and rust."));
      else if(r.k==="surge")note+=say("bad","<b>"+m+".</b> "+L("Pereții pulsează. Instabilitate +2.","The walls pulse. Instability +2."));
      else if(r.k==="trap"&&r.sub==="breach"){note+=say("bad","<b>"+L("Breșă în carenă","Hull breach")+".</b> "+L("Vidul trage de echipă. Pe 3+ se țin toți.","The void pulls at the team. On 3+ everyone holds on."));tray='<div class="ag-step '+(r.ok?"good":"bad")+' shock" style="--i:1"><span class="ag-sl">'+L("Test pe","Test on")+' 3+</span>'+JHA.diceHtml([r.die],3)+'<b class="ag-sr">'+(r.ok?L("Toți rezistă.","Everyone holds."):L("Pierzi un luptător.","You lose a fighter."))+'</b></div>';n+=2}
      else if(r.k==="trap")note+=say("bad","<b>"+L("Turelă de apărare","Defence turret")+".</b> "+L("Un servitor ruginit încă păzește coridorul.","A rusted servitor still guards the corridor."));
      else if(r.k==="terminal")note+=say("","<b>"+m+".</b> "+L("Spiritul mașinii încă răspunde. Ai timp pentru o singură rugă.","The machine spirit still answers. You have time for a single rite."));
      else if(r.fight){names.foe.u=r.foe.u;note+=say("bad","<b>"+(r.k==="ambush"?L("Ambuscadă!","Ambush!"):r.k==="daemon"?L("Ruptură în văl!","A tear in the veil!"):L("Contact!","Contact!"))+"</b> "+r.foe.n+" × "+esc(r.foe.u)+(r.k==="ambush"?" "+L("lovesc primii.","strike first."):"."));if(r.steps){tray=steps(r.steps,1);n+=r.steps.length}}
      view="room";
      if(st.over){wait(n+1,lose);return}
      if(n)wait(n,draw);else{fresh=true;draw()}
    }
    function fight(mode){
      var r=E.fight(st,mode);if(!r)return;note="";tray=steps(r.steps);
      wait(r.steps.length,function(){
        if(st.over){lose();return}
        if(st.room.won)note=say("good",L("Cameră curățată.","Room cleared.")+" +"+r.gain+" "+L("pradă","loot"));
        else if(st.room.fled)note=say("",L("Echipa se retrage și sigilează ușa. Instabilitate +1.","The team falls back and seals the door. Instability +1."));
        draw();
      });
    }
    function choose(k){
      var r=E.choose(st,k);if(!r)return;tray="";
      if(st.room.k==="trap"){if(k==="ammo")note=say("good",L("Turela e făcută bucăți.","The turret is blown apart."));else{note="";tray='<div class="ag-step '+(r.ok?"good":"bad")+' shock" style="--i:0"><span class="ag-sl">'+L("Test pe","Test on")+' 4+</span>'+JHA.diceHtml([r.die],4)+'<b class="ag-sr">'+(r.ok?L("Treceți toți.","Everyone gets past."):L("Pierzi un luptător.","You lose a fighter."))+'</b></div>'}}
      else note=say("good",k==="field"?L("Câmpul Geller se întărește. Instabilitate −2.","The Geller field strengthens. Instability −2."):L("Schemele sunt copiate.","The schematics are copied.")+" +"+r.gain);
      if(st.over){wait(2,lose);return}
      fresh=true;draw();
    }
    el.addEventListener("click",function(e){
      var b=e.target.closest("[data-xp]");if(!b||b.disabled)return;var k=b.getAttribute("data-xp");
      if(k==="quit"){if(st.depth<2||confirm(L("Abandonezi expediția? Prada se pierde.","Abandon the expedition? The loot is lost.")))api.quit();return}
      if(busy)return;
      if(k.indexOf("d-")===0){enter(+k.slice(2));return}
      if(k==="scan"){if(E.scan(st))draw();return}
      if(k==="out"){api.end(st.loot,{r:st.depth,a:api.arch.army},L("Extragere reușită","Extraction complete"),[L("Echipa se teleportează de pe","The team teleports off")+" „"+esc(hulk)+"” "+L("după","after")+" "+st.depth+" "+L(st.depth===1?"cameră":"camere",st.depth===1?"room":"rooms")+", "+L("cu","with")+" "+st.f+" "+L(st.f===1?"luptător":"luptători",st.f===1?"fighter":"fighters")+"."]);return}
      if(k==="shoot"||k==="melee"||k==="flee"){fight(k);return}
      if(k.indexOf("c-")===0){choose(k.slice(2));return}
      if(k==="next"){tray="";note="";junction();return}
    });
    note=say("",L("Teleportare reușită la bordul","Teleport successful aboard")+" „"+esc(hulk)+"”. "+L("Epava nu stă mult în spațiul real.","The hulk won't stay in realspace for long."));
    junction();
  }

  JHA.reg({id:"exped",icon:"🔦",
    name:L("Expediția","The Expedition"),
    tag:L("Abordaj pe un Space Hulk, după arheotech. Ieși la timp sau rămâi în warp.","Board a Space Hulk for archeotech. Get out in time or stay in the warp."),
    detail:function(d){return (d.a?d.a+" · ":"")+(d.r||0)+" "+L("camere","rooms")},
    how:[
      L("Conduci o echipă de abordaj de 5 luptători ai armatei tale. La fiecare intersecție alegi una din trei uși.","You lead a 5-strong boarding team from your army. At each junction you pick one of three doors."),
      L("Auspexul îți spune doar ce fel de semnal e în spatele ușii. O scanare (ai două) arată exact ce e acolo.","The auspex only tells you what kind of signal is behind a door. A scan (you have two) shows exactly what's there."),
      L("În lupte alegi: tragi (costă muniție, lovești mai bine), lupți corp la corp sau te retragi.","In fights you choose: shoot (costs ammo, hits better), fight in melee or fall back."),
      L("Cu fiecare cameră epava devine mai instabilă și prada mai valoroasă. De la un punct, fiecare ușă poate fi ultima.","With every room the hulk grows more unstable and the loot more valuable. Past a point, every door may be the last."),
      L("Scorul e prada cu care te extragi. Dacă echipa moare sau epava sare în warp, pierzi tot.","Your score is the loot you extract with. If the team dies or the hulk jumps into the warp, you lose it all.")],
    start:start});
  return {E:E};
})();
