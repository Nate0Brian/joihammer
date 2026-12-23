/* JoiHammer — mini-jocul „Ultima redută”.
   Aperi un sistem din Sector cu escuada armatei tale împotriva valurilor unei armate inamice.
   Fiecare rundă urmează secvența de atac din reguli: lovire, rănire (tabela S vs T), salvare (cu AP și invulnerabilă).
   Ai Command Points și trei Core Stratagems, iar sub jumătate de efectiv dai test de Battle-shock.
   După fiecare val respins alegi: ții poziția (mai multe puncte) sau te retragi cu ce ai strâns. Dacă reduta cade, pierzi tot.
   Motorul (RD.E) nu atinge pagina, ca să poată fi simulat și echilibrat separat. */
var RD=(function(){
  var L=JHA.L;
  /* armatele inamice: câte 4 unități, de la carne de tun la monstru. a/bs/s/ap/d = atacul lor asupra ta. */
  var FOES={
    orks:{g:"xenos",n:["Orkii","the Orks"],ic:"🪓",units:[
      {u:"Gretchin",n:12,w:1,t:2,sv:7,a:1,bs:4,s:2,ap:0,d:1,pts:2},
      {u:"Boyz",n:10,w:1,t:5,sv:5,a:3,bs:3,s:4,ap:1,d:1,pts:5},
      {u:"Nobz",n:5,w:2,t:5,sv:4,a:4,bs:3,s:5,ap:1,d:2,pts:14},
      {u:"Deff Dread",n:1,w:8,t:9,sv:2,a:6,bs:3,s:10,ap:2,d:3,pts:110,mon:1}]},
    tyranids:{g:"xenos",n:["Tyranizii","the Tyranids"],ic:"🦂",units:[
      {u:"Hormagaunts",n:12,w:1,t:3,sv:5,a:3,bs:4,s:3,ap:1,d:1,pts:3},
      {u:"Genestealers",n:6,w:2,t:4,sv:5,inv:5,a:4,bs:2,s:4,ap:2,d:1,pts:12},
      {u:"Tyranid Warriors",n:3,w:3,t:5,sv:4,a:5,bs:3,s:5,ap:1,d:1,pts:26},
      {u:"Carnifex",n:1,w:8,t:9,sv:2,a:6,bs:4,s:9,ap:2,d:3,pts:110,mon:1}]},
    necrons:{g:"xenos",n:["Necronii","the Necrons"],ic:"💀",units:[
      {u:"Scarab Swarms",n:4,w:4,t:2,sv:6,a:6,bs:5,s:2,ap:0,d:1,pts:8},
      {u:"Necron Warriors",n:10,w:1,t:4,sv:4,a:2,bs:4,s:4,ap:0,d:1,pts:5},
      {u:"Immortals",n:5,w:1,t:5,sv:3,a:3,bs:3,s:5,ap:2,d:1,pts:12},
      {u:"Canoptek Doomstalker",n:1,w:12,t:8,sv:3,inv:4,a:4,bs:3,s:12,ap:3,d:3,pts:120,mon:1}]},
    chaos:{g:"chaos",n:["Legiunile Haosului","the Chaos Legions"],ic:"🔥",units:[
      {u:"Cultist Mob",n:10,w:1,t:3,sv:6,a:1,bs:4,s:3,ap:0,d:1,pts:3},
      {u:"Legionaries",n:5,w:2,t:4,sv:3,a:2,bs:3,s:4,ap:1,d:1,pts:12},
      {u:"Khorne Berzerkers",n:5,w:2,t:5,sv:3,a:4,bs:3,s:5,ap:1,d:1,pts:16},
      {u:"Helbrute",n:1,w:8,t:9,sv:2,a:5,bs:3,s:12,ap:2,d:3,pts:110,mon:1}]},
    imperium:{g:"imp",n:["Imperiul","the Imperium"],ic:"🦅",units:[
      {u:"Cadian Shock Troops",n:10,w:1,t:3,sv:5,a:2,bs:4,s:3,ap:0,d:1,pts:4},
      {u:"Battle Sisters",n:10,w:1,t:3,sv:3,a:2,bs:3,s:4,ap:0,d:1,pts:6},
      {u:"Intercessors",n:5,w:2,t:4,sv:3,a:2,bs:3,s:4,ap:1,d:1,pts:12},
      {u:"Redemptor Dreadnought",n:1,w:12,t:10,sv:2,a:6,bs:3,s:7,ap:1,d:2,pts:130,mon:1}]}
  };
  var PATTERN=[0,1,0,2,3,1,2,1,2,3];
  var STRATS=[
    {k:"reroll",n:"Command Re-roll",t:["Reiei toate zarurile ratate la lovire în runda asta.","Re-roll all your failed hit rolls this round."]},
    {k:"grenade",n:"Grenade",t:["Înainte de atac dai 6 zaruri: fiecare 4+ e o rană mortală.","Before attacking roll 6 dice: each 4+ is a mortal wound."]},
    {k:"ground",n:"Go to Ground",t:["+1 la salvările tale în runda asta.","+1 to your saves this round."]}
  ];

  /* ---------------- motorul ---------------- */
  var E={cfg:{scale:0.6,grow:0.13,hv:1,mon:0.5}};
  E.alive=function(x){return Math.max(0,Math.ceil(x.hp/x.w))};
  E.foeFor=function(arch,rng){var ks=Object.keys(FOES).filter(function(k){return FOES[k].g!==arch.g&&k!==arch.id});return ks[Math.floor(rng()*ks.length)]};
  E.makeFoe=function(fk,wave){
    var tier=PATTERN[(wave-1)%10],d=FOES[fk].units[tier],f=Object.assign({},d);
    f.n=d.mon?1+Math.floor((wave-1)/10):Math.max(2,Math.round(d.n*E.cfg.scale*(1+E.cfg.grow*(wave-1))));
    f.hp=f.hpMax=f.n*f.w;f.tier=tier;return f;
  };
  E.newRun=function(arch,rng,fk){
    var st={arch:arch,rng:rng,you:Object.assign({},arch),fk:fk||E.foeFor(arch,rng),wave:0,cleared:0,score:0,cp:0,shocked:false,over:false,foe:null,next:null};
    st.you.hp=st.you.hpMax=arch.n*arch.w;st.next=E.makeFoe(st.fk,1);return st;
  };
  function d6(st){return 1+Math.floor(st.rng()*6)}
  function roll(st,n){var a=[];for(var i=0;i<n;i++)a.push(d6(st));return a}
  function cnt(a,need){var c=0;a.forEach(function(v){if(need<=6&&v>=need)c++});return c}
  /* începe valul următor: +1 CP și, sub jumătate de efectiv, test de Battle-shock */
  E.startWave=function(st){
    st.wave++;st.cp++;st.foe=st.next;st.next=null;st.shocked=false;var ev=[];
    if(st.you.hp*2<=st.you.hpMax){var dd=roll(st,2),ok=dd[0]+dd[1]>=st.you.ld;st.shocked=!ok;ev.push({k:"shock",dice:dd,need:st.you.ld,ok:ok})}
    return ev;
  };
  /* un atac complet; întoarce pașii (pentru afișare) și scade rănile apărătorului */
  function attack(st,unit,def,side,o,hv){
    var steps=[],tr=side==="you"?unit.tr:null,att=hv?Object.assign({},unit,hv):unit,n=hv?(E.alive(unit)?hv.a*E.cfg.hv:0):Math.max(1,Math.round(E.alive(unit)*unit.a*(side==="foe"&&unit.mon?E.cfg.mon:1)));if(!n||def.hp<=0)return steps;
    if(side==="you")steps.push({side:side,k:"wp",name:hv?hv.n:unit.wp,n:n,hv:!!hv});
    var hd=roll(st,n),rr=[];
    hd.forEach(function(v,i){if(v<att.bs&&((tr==="oath"&&v===1)||(side==="you"&&o.reroll))){hd[i]=d6(st);rr.push(i)}});
    var hits=0,auto=0;hd.forEach(function(v){if(v>=att.bs){hits++;if(v===6&&tr==="sustained")hits++;if(v===6&&tr==="lethal"){hits--;auto++}}});
    steps.push({side:side,k:"hit",need:att.bs,dice:hd,rr:rr,n:hits+auto,sus:tr==="sustained",leth:auto});
    if(!hits&&!auto)return steps;
    var wn=JHA.woundNeed(att.s,def.t);if(tr==="poison"&&!def.mon&&wn>3)wn=3;
    var wd=roll(st,hits),w=cnt(wd,wn)+auto;
    steps.push({side:side,k:"wound",need:wn,dice:wd,n:w,s:att.s,t:def.t,auto:auto,poison:tr==="poison"&&!def.mon});
    if(!w)return steps;
    var sn=JHA.saveNeed(def.sv,att.ap,def.inv);if(side==="foe"&&o.ground)sn=Math.max(2,sn-1);
    var sd=roll(st,w),saved=cnt(sd,sn);
    if(side==="foe"&&st.you.tr==="faith"&&saved<w&&!o._faith){saved++;o._faith=1;var fth=1}
    var un=w-saved,faith=!!fth;
    steps.push({side:side,k:"save",need:sn,dice:sd,n:un,faith:faith,inv:!!(def.inv&&def.inv===sn),ground:side==="foe"&&o.ground});
    var dmg=un*att.d;
    if(dmg&&side==="foe"&&st.you.tr==="fnp6"){var fd=roll(st,dmg),ig=cnt(fd,6);steps.push({side:side,k:"fnp",need:6,dice:fd,n:ig});dmg-=ig}
    var before=E.alive(def);def.hp=Math.max(0,def.hp-dmg);
    steps.push({side:side,k:"sum",lost:before-E.alive(def),dmg:dmg});
    return steps;
  }
  /* o rundă: (grenadă) → atacul tău → atacul lor. o = stratagemele alese {reroll,grenade,ground} */
  E.round=function(st,o){
    o=o||{};var steps=[],f=st.foe,y=st.you,fa=E.alive(f);
    ["reroll","grenade","ground"].forEach(function(k){if(o[k]){if(st.shocked||st.cp<1){o[k]=false}else st.cp--}});
    if(o.grenade){var gd=roll(st,6),mw=cnt(gd,4),b=E.alive(f);f.hp=Math.max(0,f.hp-mw);steps.push({side:"you",k:"gren",need:4,dice:gd,n:mw},{side:"you",k:"sum",lost:b-E.alive(f),dmg:mw,mortal:1})}
    if(f.hp>0)steps=steps.concat(attack(st,y,f,"you",o));
    if(f.hp>0&&y.hv)steps=steps.concat(attack(st,y,f,"you",o,y.hv));
    var killed=fa-E.alive(f);st.score+=killed*f.pts;
    if(f.hp>0)steps=steps.concat(attack(st,f,y,"foe",o));
    var res={steps:steps,killed:killed,cleared:false,fell:false,bonus:0,regen:0};
    if(y.hp<=0){st.over=true;res.fell=true;return res}
    if(f.hp<=0){
      res.cleared=true;st.cleared=st.wave;res.bonus=20*st.wave;st.score+=res.bonus;
      if(y.tr==="regen"&&y.hp<y.hpMax){var r=1+Math.floor(st.rng()*3);r=Math.min(r,y.hpMax-y.hp);y.hp+=r;res.regen=r}
      st.next=E.makeFoe(st.fk,st.wave+1);
    }
    return res;
  };

  /* ---------------- interfața ---------------- */
  function sg(n){return n+"+"}
  function statsYou(y){return "T"+y.t+" · Sv "+sg(y.sv)+(y.inv?" · Inv "+sg(y.inv):"")+" · W"+y.w+" · Ld "+sg(y.ld)+"<br>"+esc(y.wp)+": "+sg(y.bs)+" · A"+y.a+" · S"+y.s+" · AP"+(y.ap?"-"+y.ap:"0")+" · D"+y.d+(y.hv?"<br>"+esc(y.hv.n)+": A"+y.hv.a+" · S"+y.hv.s+" · AP-"+y.hv.ap+" · D"+y.hv.d:"")}
  function statsFoe(f){return "T"+f.t+" · Sv "+(f.sv>6?"–":sg(f.sv))+(f.inv?" · Inv "+sg(f.inv):"")+" · W"+f.w+" <span>|</span> A"+f.a+" · "+sg(f.bs)+" · S"+f.s+" · AP"+(f.ap?"-"+f.ap:"0")+" · D"+f.d}
  function bar(x,cls){var p=Math.max(0,Math.round(100*x.hp/x.hpMax));return '<span class="ag-hp '+cls+'"><i style="width:'+p+'%"></i></span>'}
  function stepHtml(s,st,i){
    var y=st.you,f=st.foe,me=s.side==="you",lab,res,dice=s.dice?JHA.diceHtml(s.dice,s.need,{rr:s.rr}):"";
    if(s.k==="shock"){lab="Battle-shock · "+L("test de","test,")+" Leadership "+sg(s.need);res=s.ok?L("Trecut. Escuada ține.","Passed. The squad holds."):L("Ratat. Fără stratageme în valul ăsta.","Failed. No stratagems this wave.");dice=JHA.diceHtml(s.dice,7)+'<b class="ag-sum2">= '+(s.dice[0]+s.dice[1])+'</b>';return row("shock "+(s.ok?"good":"bad"),lab,dice,res,i)}
    if(s.k==="gren"){return row("you","Grenade · "+L("răni mortale pe","mortal wounds on")+" 4+",dice,s.n+" "+L(s.n===1?"rană mortală":"răni mortale",s.n===1?"mortal wound":"mortal wounds"),i)}
    if(s.k==="wp"){return '<p class="ag-wp'+(s.hv?" hv":"")+'" style="--i:'+i+'">'+(s.hv?L("Arma grea","Heavy weapon"):L("Armele escuadei","Squad weapons"))+": <b>"+esc(s.name)+"</b> · "+s.n+" "+L(s.n===1?"atac":"atacuri",s.n===1?"attack":"attacks")+"</p>"}
    if(s.k==="hit"){lab=(me?L("Lovești pe","You hit on"):L("Inamicul lovește pe","The enemy hits on"))+" "+sg(s.need);res=s.n+" "+L(s.n===1?"lovitură":"lovituri",s.n===1?"hit":"hits")+(s.rr&&s.rr.length?" · "+s.rr.length+" "+L("reluate","re-rolled"):"")+(s.leth?" · "+s.leth+" Lethal":"")}
    else if(s.k==="wound"){lab=(me?L("Rănești pe","You wound on"):L("Te rănește pe","They wound on"))+" "+sg(s.need)+' <small>S'+s.s+" vs T"+s.t+(s.poison?" · Anti-Infantry":"")+'</small>';res=s.n+" "+L(s.n===1?"rană":"răni",s.n===1?"wound":"wounds")+(s.auto?" ("+s.auto+" "+L("automate","automatic")+")":"")}
    else if(s.k==="save"){lab=(s.need>6?(me?L("Inamicul nu are salvare","The enemy gets no save"):L("Nu ai salvare","You get no save")):(me?L("Inamicul salvează pe","The enemy saves on"):L("Salvezi pe","You save on"))+" "+sg(s.need))+(s.inv?" <small>"+L("invulnerabilă","invulnerable")+"</small>":"")+(s.ground?" <small>Go to Ground</small>":"");res=s.n+" "+L(s.n===1?"trece":"trec",s.n===1?"gets through":"get through")+(s.faith?" · Acts of Faith":"")}
    else if(s.k==="fnp"){lab="Feel No Pain 6+";res=s.n+" "+L(s.n===1?"rană ignorată":"răni ignorate",s.n===1?"wound ignored":"wounds ignored")}
    else if(s.k==="sum"){var who=me?f.u:y.name;return '<p class="ag-sum '+(me?"you":"foe")+(s.lost?"":" nil")+'" style="--i:'+i+'">'+(s.lost?(me?L("Doborâți","Destroyed"):L("Pierzi","You lose"))+": <b>"+s.lost+" × "+esc(who)+"</b>":(s.dmg?L("Răni fără pierderi.","Wounds, no losses."):L("Nicio pierdere.","No losses.")))+'</p>'}
    return row(s.side,lab,dice,res,i);
  }
  function row(cls,lab,dice,res,i){return '<div class="ag-step '+cls+'" style="--i:'+i+'"><span class="ag-sl">'+lab+'</span>'+dice+'<b class="ag-sr">'+res+'</b></div>'}

  function start(el,api){
    var rng=Math.random,st=E.newRun(api.arch,rng),sys=(window.JHS&&JHS.SYS||[["","Kethris"]]),place=sys[Math.floor(Math.random()*sys.length)][1];
    var foeN=FOES[st.fk],o={},busy=false,fresh=false,phase="fight",tray="",last=null,red=!!window.JH_ANIM_REDUCED;
    function scene(){
      var y=st.you,f=phase==="hold"?st.next:st.foe,tr=JHA.traitOf(y);
      var h='<div class="ag-top"><div><b>'+L("Ultima redută","The Last Redoubt")+'</b><small>'+esc(place)+" · "+L("atacă","under attack by")+" "+L(foeN.n[0],foeN.n[1])+'</small></div><button class="ghost sm" data-rd="quit" aria-label="'+L("Închide","Close")+'">✕</button></div>'
        +'<div class="ag-bar"><span><small>'+L("Val","Wave")+'</small><b>'+Math.max(1,st.wave)+'</b></span><span><small>'+L("Scor","Score")+'</small><b>'+st.score+'</b></span><span class="cp"><small>CP</small><b>'+st.cp+'</b></span></div>'
        +'<div class="ag-vs"><div class="ag-side you"><small>'+L("Reduta ta","Your redoubt")+'</small><b>'+E.alive(y)+" × "+esc(y.name)+'</b>'+bar(y,"you")+'<em>'+statsYou(y)+'</em>'+(tr?'<i>'+esc(tr.n)+": "+tr.t+'</i>':'')+(st.shocked&&phase==="fight"?'<i class="bad">Battle-shocked</i>':'')+'</div>'
        +'<div class="ag-side foe"><small>'+(phase==="hold"?L("Auspex · valul următor","Auspex · next wave"):L("Valul","Wave")+" "+st.wave)+'</small><b>'+foeN.ic+" "+E.alive(f)+" × "+esc(f.u)+'</b>'+bar(f,"foe")+'<em>'+statsFoe(f)+'</em></div></div>'
        ;
      var trayH='<div class="ag-tray" id="rdTray">'+tray+'</div>'+'<details class="ag-prof"><summary>'+L("Profiluri și stratageme","Profiles and stratagems")+'</summary><p><b>'+esc(y.name)+'</b><br>'+statsYou(y)+(tr?'<br>'+esc(tr.n)+": "+tr.t:'')+'</p><p><b>'+esc(f.u)+'</b><br>'+statsFoe(f)+'</p>'+STRATS.map(function(s){return '<p><b>'+s.n+'</b> (1 CP): '+L(s.t[0],s.t[1])+'</p>'}).join("")+'</details>';
      if(phase==="fight"){
        h+='<div class="ag-strats">'+STRATS.map(function(s){var dis=st.shocked||(st.cp<1&&!o[s.k]);return '<button class="ag-strat'+(o[s.k]?" on":"")+'" data-rd="s-'+s.k+'"'+(dis?" disabled":"")+'><b>'+s.n+' <span>1 CP</span></b><small>'+L(s.t[0],s.t[1])+'</small></button>'}).join("")+'</div>'
          +'<div class="ag-act"><button class="primary big" data-rd="fire">'+L("Foc!","Fire!")+'</button></div>';
      }else if(phase==="hold"){
        h+='<div class="ag-act two"><button class="primary big" data-rd="hold">'+L("Ține poziția","Hold the line")+'<small>'+L("Valul","Wave")+" "+(st.wave+1)+" · +"+(20*(st.wave+1))+" "+L("la respingere","for repelling it")+'</small></button><button class="ghost big" data-rd="retreat">'+L("Retragere","Fall back")+'<small>'+L("Păstrezi","You keep")+" "+st.score+'</small></button></div>';
      }
      var still=!fresh;fresh=false;el.classList.toggle("ag-still",still);
      el.innerHTML=h+trayH;
      if(still)el.querySelectorAll(".ag-step,.ad,.ag-note,.ag-wp,.ag-sum,.xp-door").forEach(function(x){x.style.animation="none"});
      if(busy)el.querySelectorAll("button:not([data-rd=quit])").forEach(function(b){b.disabled=true});
    }
    function wait(n,fn){busy=true;fresh=true;scene();setTimeout(function(){busy=false;fn()},red?0:Math.min(5200,420*n+500))}
    function beginWave(){
      var ev=E.startWave(st);phase="fight";o={};
      tray='<p class="ag-note">'+L("Valul","Wave")+" "+st.wave+": <b>"+E.alive(st.foe)+" × "+esc(st.foe.u)+"</b> "+L("se apropie de redută.","close in on the redoubt.")+" +1 CP</p>"+ev.map(function(s,i){return stepHtml(s,st,i)}).join("");
      fresh=true;scene();
    }
    function fire(){
      var used=Object.assign({},o),r=E.round(st,used);o={};
      tray=r.steps.map(function(s,i){return stepHtml(s,st,i)}).join("");
      if(r.fell){wait(r.steps.length,function(){api.end(0,{w:st.cleared,a:st.arch.army},L("Reduta a căzut","The redoubt has fallen"),[esc(place)+" "+L("e pierdut în valul","is lost in wave")+" "+st.wave+".",L("Ai respins","You repelled")+" "+st.cleared+" "+L(st.cleared===1?"val":"valuri",st.cleared===1?"wave":"waves")+", "+L("dar punctele strânse se pierd.","but the points you gathered are lost.")])});return}
      if(r.cleared){wait(r.steps.length,function(){phase="hold";tray+='<p class="ag-note good">'+L("Val respins!","Wave repelled!")+" +"+r.bonus+(r.regen?" · "+esc(JHA.traitOf(st.you).n)+": +"+r.regen+" "+L(r.regen===1?"rană":"răni",r.regen===1?"wound":"wounds"):"")+'</p>';scene()});return}
      wait(r.steps.length,function(){scene()});
    }
    el.addEventListener("click",function(e){
      var b=e.target.closest("[data-rd]");if(!b||b.disabled)return;var k=b.getAttribute("data-rd");
      if(k==="quit"){if(st.wave<2||confirm(L("Renunți la bătălie? Scorul se pierde.","Give up the battle? The score is lost.")))api.quit();return}
      if(busy)return;
      if(k.indexOf("s-")===0){var s=k.slice(2);if(o[s]){o[s]=false;st.cp++}else if(st.cp>0){o[s]=true;st.cp--}scene();return}
      if(k==="fire"){["reroll","grenade","ground"].forEach(function(s){if(o[s])st.cp++});fire();return}
      if(k==="hold"){beginWave();return}
      if(k==="retreat"){api.end(st.score,{w:st.cleared,a:st.arch.army},L("Retragere în ordine","Orderly withdrawal"),[L("Ai ținut","You held")+" "+esc(place)+" "+st.cleared+" "+L(st.cleared===1?"val":"valuri",st.cleared===1?"wave":"waves")+" "+L("și ai plecat cu gloria întreagă.","and left with your glory intact.")]);return}
    });
    beginWave();
  }

  JHA.reg({id:"reduta",icon:"🛡️",
    name:L("Ultima redută","The Last Redoubt"),
    tag:L("Ține un sistem al Sectorului val după val. Te retragi la timp sau pierzi tot.","Hold a Sector system wave after wave. Fall back in time or lose it all."),
    detail:function(d){return (d.a?d.a+" · ":"")+L("val","wave")+" "+(d.w||0)},
    how:[
      L("Lupți cu escuada armatei din profilul tău, împotriva unei armate inamice alese la întâmplare.","You fight with the squad of your profile army, against an enemy army picked at random."),
      L("Fiecare rundă e secvența de atac din reguli: lovire, rănire (Forță contra Rezistență), salvare cu AP.","Each round is the attack sequence from the rules: hit, wound (Strength versus Toughness), save with AP."),
      L("Primești 1 CP la fiecare val. Îl cheltui pe Command Re-roll, Grenade sau Go to Ground.","You gain 1 CP each wave. Spend it on Command Re-roll, Grenade or Go to Ground."),
      L("Sub jumătate de efectiv dai test de Battle-shock. Dacă îl ratezi, n-ai stratageme în valul acela.","Below half strength you take a Battle-shock test. Fail it and you have no stratagems that wave."),
      L("După fiecare val respins alegi: ții poziția sau te retragi cu scorul. Dacă reduta cade, scorul se pierde.","After each wave you repel, choose: hold the line or fall back with your score. If the redoubt falls, the score is lost.")],
    start:start});
  return {E:E,FOES:FOES,stepHtml:stepHtml};
})();
