/* Sectorul JoiHammer: harta galactică permanentă a grupului.
   Proprietarii sistemelor se calculează din meciurile încheiate (în ordine cronologică, din sezonul curent):
   câștigătorul cucerește un sistem de la cel învins (întâi pe front, lângă teritoriul lui), remiza nu schimbă nimic.
   Free-for-all: câștigătorul ia un sistem de la ultimul clasat. 2 contra 2: fiecare câștigător ia câte un sistem de la un învins.
   Adminul controlează sectorul prin documentul sector/state: {name, season, seasonStart, overrides:[{t,sys,owner}], ignore:[matchId], history:[...]}. */
var JHS=(function(){
  var SYS=[
    ["varn","Varn","Lume-fortăreață",120,110],["ossuar","Ossuar Prime","Lume-mormânt",250,70],["kethris","Kethris","Lume-forjă",380,130],["morvane","Morvane","Lume-stup",520,80],["halcyon","Odihna lui Halcyon","Lume-altar",660,120],["drusk","Drusk","Lume moartă",800,70],["ilium","Ilium Secundus","Lume agricolă",920,150],
    ["calvarion","Calvarion","Lume-cetate",80,250],["nyx","Nyx Tertius","Gigant gazos",210,215],["sarthis","Sarthis","Lume-junglă",330,280],["gorvane","Gorvane","Lume-deșert",470,230],["pyrr","Pyrr","Lume vulcanică",600,270],["velmor","Velmor","Lume-oceanică",730,220],["astrakhan","Poarta Astrakhan","Stație de warp",870,290],
    ["tessaly","Tessaly","Lume-grădină",140,390],["corvanis","Corvanis","Lume-închisoare",270,350],["umbra","Umbra Majoris","Nebuloasă întunecată",410,400],["kharak","Kharak","Lume-minieră",540,370],["seraphis","Seraphis","Lume-catedrală",680,410],["dunmoor","Dunmoor","Lume mlăștinoasă",810,380],["ixion","Ixion","Lume-forjă",940,440],
    ["valdris","Valdris","Lume-stup",90,520],["mortane","Abisul Mortane","Lume-mormânt",230,500],["eresh","Eresh","Lume de gheață",360,550],["thule","Thule","Lume-fortăreață",500,510],["cindral","Cindral","Lume de cenușă",640,560],["voxhollow","Vox Hollow","Releu astropatic",770,520],["ashkar","Ashkar","Lume barbară",900,580]
  ];
  var W=1000,H=640,BY={};SYS.forEach(function(s){var jx=(hash(s[0])%37)-18,jy=(hash(s[0]+"y")%31)-15;BY[s[0]]={id:s[0],n:s[1],k:s[2],x:Math.max(60,Math.min(W-60,s[3]+jx)),y:Math.max(60,Math.min(H-50,s[4]+jy))}});
  /* rutele: fiecare sistem cu cei mai apropiați 3 vecini (simetric) */
  var ADJ={},LANES=[];(function(){var ids=SYS.map(function(s){return s[0]});ids.forEach(function(a){ADJ[a]=ADJ[a]||{}});ids.forEach(function(a){var A=BY[a];ids.filter(function(b){return b!==a}).sort(function(p,q){return d2(A,BY[p])-d2(A,BY[q])}).slice(0,3).forEach(function(b){ADJ[a][b]=1;ADJ[b]=ADJ[b]||{};ADJ[b][a]=1})});var seen={};ids.forEach(function(a){Object.keys(ADJ[a]).forEach(function(b){var k=a<b?a+"|"+b:b+"|"+a;if(!seen[k]){seen[k]=1;LANES.push([a,b])}})})})();
  function d2(a,b){return (a.x-b.x)*(a.x-b.x)+(a.y-b.y)*(a.y-b.y)}
  function hash(s){var h=2166136261;s=String(s);for(var i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return (h>>>0)}
  function pick(list,seed){return list.length?list.slice().sort().map(function(x){return x})[hash(seed)%list.length]:null}
  /* calculul proprietarilor */
  function compute(matches,multi,st){
    st=st||{};var t0=Number(st.seasonStart||0),ign={},own={},since={},news=[];(st.ignore||[]).forEach(function(i){ign[i]=1});
    var ev=[];
    (matches||[]).forEach(function(m){if(m.status==="done"&&!m.wo&&!ign[m.id]&&(m.winner==="a"||m.winner==="b")&&m.a&&m.b&&m.a!==m.b){var t=Number(m.doneAt||m.n||0);if(t>=t0)ev.push({t:t,id:m.id,pairs:[[m.winner==="a"?m.a:m.b,m.winner==="a"?m.b:m.a]],type:m.type})}});
    (multi||[]).forEach(function(m){if(m.status!=="done"||ign[m.id]||!m.winner||m.winner==="draw")return;var t=Number(m.doneAt||m.n||0);if(t<t0)return;var pairs=[];
      if(m.mode==="teams"){var W1=m.players.filter(function(u){return (m.teams||{})[u]===m.winner}),L1=m.players.filter(function(u){return (m.teams||{})[u]!==m.winner});W1.forEach(function(w,i){if(L1[i])pairs.push([w,L1[i]])})}
      else{var tot=function(u){return ((m.vp||{})[u]||[]).reduce(function(a,x){return a+(Number(x)||0)},0)},last=m.players.slice().sort(function(x,y){return tot(x)-tot(y)})[0];if(last&&last!==m.winner)pairs.push([m.winner,last])}
      ev.push({t:t,id:m.id,pairs:pairs,type:"multi"})});
    (st.overrides||[]).forEach(function(o){if(BY[o.sys]&&Number(o.t||0)>=t0)ev.push({t:Number(o.t||0),ov:o})});
    ev.sort(function(x,y){return x.t-y.t});
    function terr(u){return Object.keys(own).filter(function(s){return own[s]===u})}
    function free(){return SYS.map(function(s){return s[0]}).filter(function(s){return !own[s]})}
    ev.forEach(function(e){
      if(e.ov){var prev=own[e.ov.sys]||null;if(e.ov.owner)own[e.ov.sys]=e.ov.owner;else delete own[e.ov.sys];since[e.ov.sys]=e.t;news.push({t:e.t,sys:e.ov.sys,w:e.ov.owner||null,l:prev,admin:true});return}
      e.pairs.forEach(function(p,pi){
        var w=p[0],l=p[1],mine=terr(w),seed=e.id+":"+pi,front={},target=null;
        mine.forEach(function(s){Object.keys(ADJ[s]).forEach(function(n){if(own[n]!==w)front[n]=1})});
        var fr=Object.keys(front),lf=fr.filter(function(s){return own[s]===l}),ff=fr.filter(function(s){return !own[s]}),lo=terr(l),fs=free();
        if(!mine.length){target=lo.length&&fs.length<4?pick(lo,seed):pick(fs.length?fs:lo,seed)}
        else target=pick(lf,seed)||pick(lo,seed)||pick(ff,seed)||pick(fs,seed);
        if(!target)return;var prev=own[target]||null;own[target]=w;since[target]=e.t;news.push({t:e.t,sys:target,w:w,l:prev,mid:e.id,vs:l,type:e.type});
      });
    });
    var cnt={};Object.keys(own).forEach(function(s){cnt[own[s]]=(cnt[own[s]]||0)+1});
    var rank=Object.keys(cnt).sort(function(a,b){return cnt[b]-cnt[a]});
    return {own:own,since:since,news:news.reverse(),cnt:cnt,rank:rank,total:SYS.length};
  }
  function col(u){if(!u)return "#3a3f46";var p=(App.players||[]).filter(function(x){return x.name===u})[0];return window.JHH?JHH.palette(p&&p.army,p&&p.her)[0]:"#8a6a1f"}
  function col2(u){var p=(App.players||[]).filter(function(x){return x.name===u})[0];return window.JHH?JHH.palette(p&&p.army,p&&p.her)[2]:"#d2aa4f"}
  /* culoarea vizibilă pe fundalul întunecat: cea mai luminoasă dintre câmp și bordură, deschisă dacă e prea închisă */
  function hex(h){h=String(h||"#000").replace("#","");if(h.length===3)h=h.replace(/./g,"  /* aspectul fiecărui tip de lume  /* aspectul fiecărui tip de lume");var n=parseInt(h,16)||0;return [(n>>16)&255,(n>>8)&255,n&255]}
  function lum(h){var c=hex(h);return c[0]*.299+c[1]*.587+c[2]*.114}
  function vis(u){var a=col(u),b=col2(u),c=lum(a)>=lum(b)?a:b;if(lum(c)<90){var v=hex(c).map(function(x){return Math.min(255,Math.round(x+(255-x)*.5))});c="rgb("+v.join(",")+")"}return c}
  /* aspectul fiecărui tip de lume: [culoare luminată, culoare umbră, atmosferă, rază, textură] */
  var LOOK={
    "Lume-fortăreață":["#a9b0b8","#2c3138","#9fb4c8",19,"lights"],"Lume-cetate":["#b8ad98","#3a342a","#d8c8a0",19,"lights"],
    "Lume-mormânt":["#7f9a7c","#1d2a20","#7dffb0",18,"glyph"],"Lume-forjă":["#d9773a","#3b160a","#ffb070",20,"lava"],
    "Lume-stup":["#a39684","#2e2820","#c8b090",21,"lights"],"Lume-altar":["#e8d49a","#5a4620","#fff0c0",18,"lights"],"Lume-catedrală":["#ead9a8","#5a4a26","#fff3c8",19,"lights"],
    "Lume moartă":["#8a8580","#222","#999",15,"crater"],"Lume agricolă":["#a8bf5a","#2d3a14","#d8f0a0",18,"bands2"],
    "Gigant gazos":["#d9b27a","#4a3018","#f0d0a0",27,"bands"],"Lume-junglă":["#3f9a4a","#0f2a14","#9ff0a0",18,"swirl"],
    "Lume-deșert":["#dcae62","#4a3010","#ffd8a0",17,"bands2"],"Lume vulcanică":["#6a2a1a","#140605","#ff6a2a",17,"lava"],
    "Lume-oceanică":["#3a86d0","#081c3a","#9fd0ff",19,"swirl"],"Lume-grădină":["#5fb07a","#123020","#b0ffd0",18,"swirl"],
    "Lume-închisoare":["#6a7080","#181a22","#8890a8",16,"lights"],"Lume-minieră":["#a0704a","#2a1608","#d0a070",16,"crater"],
    "Lume mlăștinoasă":["#7a8a44","#1c220c","#c0d080",17,"swirl"],"Lume de gheață":["#e4f2fa","#3a5a70","#e0f6ff",18,"ice"],
    "Lume de cenușă":["#9a928a","#2a2420","#c0b0a0",16,"crater"],"Lume barbară":["#7f9a50","#1e2810","#c8e0a0",18,"swirl"],
    "Stație de warp":["#b08cff","#2a1a4a","#c8a0ff",13,"station"],"Releu astropatic":["#f0d080","#4a3410","#ffe0a0",13,"station"],
    "Nebuloasă întunecată":["#ff9a6a","#300","#ff7a4a",9,"dwarf"]
  };
  function look(k){return LOOK[k]||["#999","#222","#ccc",17,""]}
  /* harta SVG în stil hartă de navigație imperială. opts: {mini, sel, recent:ms, title} */
  var uid=0;
  function mapSvg(R,opts){
    opts=opts||{};var id="sx"+(++uid),now=Date.now(),rec=opts.recent||7*864e5,mini=!!opts.mini,h='',defs='';
    /* nebuloase: zgomot fractal colorat, așezat cu măști radiale */
    function neb(n,seed,freq,col,cx,cy,r,op){
      defs+='<filter id="'+id+'f'+n+'" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="'+freq+'" numOctaves="'+(mini?3:5)+'" seed="'+seed+'"/><feColorMatrix values="0 0 0 0 '+col[0]+' 0 0 0 0 '+col[1]+' 0 0 0 0 '+col[2]+' 0 0 0 1.6 -0.55"/></filter>'
        +'<radialGradient id="'+id+'m'+n+'" cx="'+cx+'" cy="'+cy+'" r="'+r+'"><stop offset="0" stop-color="#fff" stop-opacity="'+op+'"/><stop offset=".6" stop-color="#fff" stop-opacity="'+(op*.4)+'"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient><mask id="'+id+'k'+n+'"><rect width="'+W+'" height="'+H+'" fill="url(#'+id+'m'+n+')"/></mask>';
      return '<rect width="'+W+'" height="'+H+'" filter="url(#'+id+'f'+n+')" mask="url(#'+id+'k'+n+')"/>';
    }
    var bg='<rect width="'+W+'" height="'+H+'" fill="#04050a"/>'
      +'<rect width="'+W+'" height="'+H+'" fill="url(#'+id+'core)"/>'
      +neb(1,7,.0042,[.55,.18,.75],"18%","30%","55%",1)
      +neb(2,23,.0055,[.75,.16,.12],"88%","80%","45%",.95)
      +neb(3,41,.0038,[.16,.38,.75],"62%","42%","55%",.8)
      +neb(4,59,.009,[.9,.72,.45],"95%","8%","35%",.7);
    defs+='<radialGradient id="'+id+'core" cx="100%" cy="0%" r="75%"><stop offset="0" stop-color="#ffe2a8" stop-opacity=".55"/><stop offset=".25" stop-color="#c8783a" stop-opacity=".18"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>'
      +'<radialGradient id="'+id+'sh" cx="32%" cy="30%" r="78%"><stop offset="0" stop-color="#fff" stop-opacity=".35"/><stop offset=".35" stop-color="#fff" stop-opacity="0"/><stop offset=".62" stop-color="#000" stop-opacity=".15"/><stop offset="1" stop-color="#000" stop-opacity=".92"/></radialGradient>'
      +'<radialGradient id="'+id+'gl"><stop offset="0" stop-color="#fff" stop-opacity="1"/><stop offset=".2" stop-color="#fff" stop-opacity=".5"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>'
      +'<linearGradient id="'+id+'bd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".18" stop-color="#5a3010" stop-opacity=".5"/><stop offset=".3" stop-color="#fff" stop-opacity=".25"/><stop offset=".45" stop-color="#5a3010" stop-opacity=".55"/><stop offset=".55" stop-color="#fff" stop-opacity=".15"/><stop offset=".7" stop-color="#4a2808" stop-opacity=".5"/><stop offset=".85" stop-color="#fff" stop-opacity=".2"/><stop offset="1" stop-color="#000" stop-opacity="0"/></linearGradient>'
      +'<linearGradient id="'+id+'b2" x1="0" y1="0" x2=".3" y2="1"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset=".35" stop-color="#000" stop-opacity=".22"/><stop offset=".5" stop-color="#fff" stop-opacity=".12"/><stop offset=".7" stop-color="#000" stop-opacity=".2"/><stop offset="1" stop-color="#000" stop-opacity="0"/></linearGradient>'
      +'<filter id="'+id+'ter" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="'+(mini?14:22)+'"/></filter>'
      +'<filter id="'+id+'sw"><feTurbulence type="fractalNoise" baseFrequency=".09" numOctaves="2" seed="3"/><feDisplacementMap in="SourceGraphic" scale="6"/></filter>';
    Object.keys(LOOK).forEach(function(k,i){var L=LOOK[k];defs+='<radialGradient id="'+id+'p'+i+'" cx="35%" cy="32%" r="75%"><stop offset="0" stop-color="'+L[0]+'"/><stop offset="1" stop-color="'+L[1]+'"/></radialGradient><radialGradient id="'+id+'a'+i+'"><stop offset=".78" stop-color="'+L[2]+'" stop-opacity="0"/><stop offset=".86" stop-color="'+L[2]+'" stop-opacity=".55"/><stop offset="1" stop-color="'+L[2]+'" stop-opacity="0"/></radialGradient>'});
    var KI={};Object.keys(LOOK).forEach(function(k,i){KI[k]=i});
    /* stele: puncte fine + câteva stele mari cu raze */
    var st='',nS=mini?70:240;for(var i=0;i<nS;i++){var hx=hash("s"+i),x=hx%W,y=(hx>>>10)%H,big=i%23===0,r=big?1.6:(((hx>>>20)%4)*.28+.3),c=["#fff","#cfe0ff","#ffe8c8","#fff4e0"][(hx>>>4)%4];
      st+=big&&!mini?'<g transform="translate('+x+' '+y+')" class="sx-star" style="--d:'+((hx%60)/10)+'s"><circle r="7" fill="url(#'+id+'gl)" opacity=".5"/><path d="M-9 0H9M0-9V9" stroke="'+c+'" stroke-width=".6" opacity=".7"/><circle r="1.4" fill="'+c+'"/></g>'
        :'<circle cx="'+x+'" cy="'+y+'" r="'+r.toFixed(2)+'" fill="'+c+'" opacity="'+(.35+((hx>>>8)%60)/100).toFixed(2)+'"'+(i%7===0?' class="sx-star" style="--d:'+((hx%50)/10)+'s"':'')+'/>'}
    /* teritorii: aură difuză în culoarea stăpânului */
    var ter='';Object.keys(R.own).forEach(function(sid){var S=BY[sid];ter+='<circle cx="'+S.x+'" cy="'+S.y+'" r="'+(mini?70:78)+'" fill="'+vis(R.own[sid])+'" opacity=".42"/>'});
    /* rute warp ușor curbate */
    var lanes=LANES.map(function(l){var A=BY[l[0]],B=BY[l[1]],mx=(A.x+B.x)/2,my=(A.y+B.y)/2,dx=B.x-A.x,dy=B.y-A.y,sg=hash(l[0]+l[1])%2?1:-1,cx=mx-dy*.14*sg,cy=my+dx*.14*sg,o1=R.own[l[0]],same=o1&&o1===R.own[l[1]];
      return '<path d="M'+A.x+' '+A.y+'Q'+cx.toFixed(1)+' '+cy.toFixed(1)+' '+B.x+' '+B.y+'"'+(same?' class="own" stroke="'+vis(o1)+'"':'')+'/>'}).join("");
    /* HUD imperial: grilă de coordonate, rame, cartuș, scală */
    var hud='';
    if(!mini){var g='';for(var gx=125;gx<W;gx+=125)g+='<path d="M'+gx+' 0V'+H+'"/>';for(var gy=128;gy<H;gy+=128)g+='<path d="M0 '+gy+'H'+W+'"/>';
      var tk='';["I","II","III","IV","V","VI","VII","VIII"].forEach(function(t,i){tk+='<text x="'+(62+i*125)+'" y="22">'+t+'</text>'});["A","B","C","D","E"].forEach(function(t,i){tk+='<text x="16" y="'+(70+i*128)+'">'+t+'</text>'});
      var cb=function(x,y,sx,sy){return '<path d="M'+x+' '+(y+sy*34)+'V'+y+'H'+(x+sx*34)+'"/><circle cx="'+(x+sx*6)+'" cy="'+(y+sy*6)+'" r="2.2"/>'};
      hud='<g class="sx-grid">'+g+'</g><g class="sx-tick">'+tk+'</g>'
        +'<g class="sx-frame"><rect x="6" y="6" width="'+(W-12)+'" height="'+(H-12)+'" rx="4"/>'+cb(6,6,1,1)+cb(W-6,6,-1,1)+cb(6,H-6,1,-1)+cb(W-6,H-6,-1,-1)+'</g>'
        +'<g class="sx-cart" transform="translate(330 14)"><path d="M0 0H340L352 12L340 24H0L-12 12Z"/><text x="170" y="17" text-anchor="middle">✠ '+esc(opts.title||"Sectorul JoiHammer")+' ✠</text></g>'
        +'<g class="sx-note" transform="translate(905 600)"><path d="M-60 0H60M-60-5V5M0-3V3M60-5V5"/><text y="-9" text-anchor="middle">10 ani-lumină</text></g>'
        +'<g class="sx-note" transform="translate(940 40)"><text text-anchor="end" x="0" y="0">Spre Terra ✠ →</text></g>'
        +'<g class="sx-note warp" transform="translate(905 545)"><text text-anchor="middle">Furtuna warp</text></g>'
        +'<g class="sx-note warp" transform="translate(140 175)"><text text-anchor="middle">Nebuloasa Lacrimilor</text></g>';}
    /* planetele */
    var pl=SYS.map(function(s0,i){var S=BY[s0[0]],L=look(S.k),ki=KI[S.k],r=Math.round(L[3]*(mini?1.05:1)),o=R.own[S.id],fresh=o&&R.since[S.id]&&now-R.since[S.id]<rec,c=o?vis(o):null,tx=L[4],hs=hash(S.id),body='';
      if(tx==="station"){body='<circle r="'+(r+9)+'" fill="url(#'+id+'gl)" opacity=".35" style="color:'+L[2]+'"/><circle class="sx-rot" r="'+(r+3)+'" fill="none" stroke="'+L[0]+'" stroke-width="2.2" stroke-dasharray="6 3"/><path d="M0 '+(-r-6)+'V'+(r+6)+'M'+(-r-6)+' 0H'+(r+6)+'" stroke="'+L[0]+'" stroke-width="2"/><rect x="-6" y="-6" width="12" height="12" transform="rotate(45)" fill="url(#'+id+'p'+ki+')" stroke="#fff3" /><circle r="2.4" fill="#fff"/>'}
      else if(tx==="dwarf"){body='<circle r="40" fill="#120608" opacity=".85" filter="url(#'+id+'sw)"/><circle r="26" fill="#2a0a10" opacity=".6"/><circle r="'+(r+10)+'" fill="url(#'+id+'gl)" opacity=".7"/><circle r="'+r+'" fill="url(#'+id+'p'+ki+')"/>'}
      else{body='<circle r="'+(r+6)+'" fill="url(#'+id+'a'+ki+')"/><circle r="'+r+'" fill="url(#'+id+'p'+ki+')"/>';
        if(tx==="bands")body+='<circle r="'+r+'" fill="url(#'+id+'bd)" transform="rotate(-14)"/><ellipse rx="'+(r*1.75)+'" ry="'+(r*.38)+'" fill="none" stroke="#e8d0a0" stroke-opacity=".55" stroke-width="2.4" transform="rotate(-14)"/>';
        if(tx==="bands2")body+='<circle r="'+r+'" fill="url(#'+id+'b2)"/>';
        if(tx==="swirl")body+='<g filter="url(#'+id+'sw)" opacity=".55"><ellipse cx="'+(-r*.2)+'" cy="'+(-r*.25)+'" rx="'+(r*.55)+'" ry="'+(r*.22)+'" fill="#fff" opacity=".5"/><ellipse cx="'+(r*.25)+'" cy="'+(r*.3)+'" rx="'+(r*.45)+'" ry="'+(r*.15)+'" fill="#fff" opacity=".35"/></g>';
        if(tx==="ice")body+='<ellipse cy="'+(-r*.72)+'" rx="'+(r*.6)+'" ry="'+(r*.28)+'" fill="#fff" opacity=".8"/>';
        if(tx==="crater"){for(var c2=0;c2<4;c2++){var hh=hash(S.id+c2);body+='<circle cx="'+((hh%(r))-r/2)+'" cy="'+(((hh>>>8)%r)-r/2)+'" r="'+(1.5+(hh>>>16)%3)+'" fill="#000" opacity=".25"/>'}}
        if(tx==="glyph")body+='<path d="M'+(-r*.5)+' 0H'+(r*.5)+'M0 '+(-r*.5)+'V'+(r*.5)+'" stroke="#7dffb0" stroke-opacity=".5" stroke-width="1.2"/>';
        body+='<circle r="'+r+'" fill="url(#'+id+'sh)"/>';
        if(tx==="lights"||tx==="lava"){var lc=tx==="lava"?"#ff7a2a":"#ffd27a";for(var q=0;q<(tx==="lava"?7:9);q++){var hq=hash(S.id+"l"+q),ang=.15+((hq%100)/100)*1.35,dd=r*(.25+((hq>>>8)%60)/100);body+='<circle cx="'+(Math.cos(ang)*dd).toFixed(1)+'" cy="'+(Math.sin(ang)*dd).toFixed(1)+'" r="'+(tx==="lava"?1.3:.9)+'" fill="'+lc+'" opacity=".9"/>'}}
      }
      if(!mini&&tx!=="station"&&tx!=="dwarf"&&hs%3===0)body+='<g class="sx-moon" style="--t:'+(8+hs%9)+'s;--o:'+(hs%360)+'deg"><circle cx="'+(r+(tx==="bands"?20:8))+'" r="'+(1.6+(hs>>>5)%2)+'" fill="#d8d2c4"/></g>';
      var own='';if(o){var rr=r+(tx==="bands"?14:9);own='<ellipse class="sx-orb" rx="'+(rr*1.15)+'" ry="'+(rr*.42)+'" fill="none" stroke="'+c+'" stroke-width="2.4" transform="rotate(-18)"/>'
        +'<g class="sx-ban" transform="translate('+(r*.55)+' '+(-r*.7)+')"><path d="M0 0V-26" stroke="#d8c080" stroke-width="1.6"/><path d="M0-26H17L13-20.5L17-15H0Z" fill="'+col(o)+'" stroke="'+c+'" stroke-width="1.2"/><circle cy="-27.5" r="1.8" fill="#f2d27a"/></g>'}
      var ret=opts.sel===S.id?'<g class="sx-ret"><path d="M-'+(r+14)+' -'+(r+4)+'V-'+(r+14)+'H-'+(r+4)+'M'+(r+4)+' -'+(r+14)+'H'+(r+14)+'V-'+(r+4)+'M'+(r+14)+' '+(r+4)+'V'+(r+14)+'H'+(r+4)+'M-'+(r+4)+' '+(r+14)+'H-'+(r+14)+'V'+(r+4)+'"/></g>':'';
      return '<g class="sx-s'+(o?" own":"")+(fresh?" fresh":"")+(opts.sel===S.id?" sel":"")+'" data-sys="'+S.id+'" style="--i:'+i+'" transform="translate('+S.x+' '+S.y+')" tabindex="0" role="button" aria-label="'+esc(S.n)+(o?", stăpânit de "+esc(dn(o)):", liber")+'">'
        +'<circle r="'+(r+16)+'" fill="transparent"/>'+(fresh?'<circle class="sx-pulse" r="'+(r+8)+'" fill="none" stroke="'+c+'" stroke-width="2"/>':'')+'<g class="sx-pb">'+body+'</g>'+own+ret
        +(mini?'':'<text class="sx-nm" y="'+(r+(tx==="dwarf"?30:21))+'" text-anchor="middle">'+esc(S.n)+'</text>'+(o?'<text class="sx-on" y="'+(r+(tx==="dwarf"?43:34))+'" text-anchor="middle" fill="'+c+'">'+esc(dn(o))+'</text>':''))+'</g>'}).join("");
    h='<svg class="sx-map'+(mini?" mini":"")+(opts.intro===false?"":" intro")+'" viewBox="0 0 '+W+' '+H+'" role="img" aria-label="Harta Sectorului JoiHammer" preserveAspectRatio="xMidYMid slice"><defs>'+defs+'</defs>'
      +bg+'<g class="sx-stars">'+st+'</g><g filter="url(#'+id+'ter)">'+ter+'</g>'+hud+'<g class="sx-lanes">'+lanes+'</g><g class="sx-sys">'+pl+'</g>'
      +'<linearGradient id="'+id+'scan" x1="0" x2="1"><stop offset="0" stop-color="#e8c46a" stop-opacity="0"/><stop offset=".85" stop-color="#e8c46a" stop-opacity=".10"/><stop offset="1" stop-color="#fff2c0" stop-opacity=".35"/></linearGradient><rect class="sx-scan" x="-220" width="220" height="'+H+'" fill="url(#'+id+'scan)" pointer-events="none"/>'
      +'<rect width="'+W+'" height="'+H+'" fill="url(#'+id+'vig)" pointer-events="none"/><radialGradient id="'+id+'vig" cx="50%" cy="50%" r="72%"><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".7"/></radialGradient></svg>';
    return h;
  }
  function legendHtml(R,n){
    if(!R.rank.length)return '<p class="empty">Sectorul e încă liber: prima victorie cucerește primul sistem.</p>';
    return '<div class="sx-leg">'+R.rank.slice(0,n||99).map(function(u,i){return '<div class="sx-lg'+(i===0?" lead":"")+'" style="--i:'+i+'">'+(window.JHH?JHH.of(u,28):"")+'<b>'+esc(dn(u))+'</b><span><i style="background:'+vis(u)+'"></i>'+R.cnt[u]+' '+(R.cnt[u]===1?"sistem":"sisteme")+'</span></div>'}).join("")+'</div>';
  }
  function ago(t){var d=Math.floor((Date.now()-t)/864e5);return d<=0?"azi":d===1?"ieri":"acum "+d+" zile"}
  function newsHtml(R,n){
    var L=R.news.slice(0,n||12);if(!L.length)return '<p class="empty">Nicio știre de pe front încă.</p>';
    return '<ul class="sx-news">'+L.map(function(e,i){var S=BY[e.sys];return '<li style="--i:'+i+'"><span class="sx-dot" style="background:'+vis(e.w)+'"></span><span>'+(e.admin?'⚙ <b>'+esc(S.n)+'</b> → '+(e.w?esc(dn(e.w)):'—')+' <small>(admin)</small>':'<b>'+esc(dn(e.w))+'</b> a '+(e.l?'smuls <b>'+esc(S.n)+'</b> de la '+esc(dn(e.l)):'cucerit <b>'+esc(S.n)+'</b>')+(e.type==="multi"?' într-o bătălie cu mai mulți jucători':''))+' <small>'+ago(e.t)+'</small></span></li>'}).join("")+'</ul>';
  }
  /* Home: mini-hartă + lider + ultimele știri */
  function homeMount(el,sec){
    var ST=null,ok=false;
    function paint(){if(!ok)return;var s=JHE.state(),R=compute(s.matches,s.multi,ST);sec.hidden=false;
      el.innerHTML='<a class="sx-home" href="sector.html"><div class="sx-hm">'+mapSvg(R,{mini:true,title:(ST&&ST.name)})+'</div><div class="sx-hi"><b>'+esc((ST&&ST.name)||"Sectorul JoiHammer")+'</b><small>Sezonul '+((ST&&ST.season)||1)+' · '+Object.keys(R.own).length+' / '+R.total+' sisteme cucerite</small>'+(R.rank[0]?'<span class="sx-hl">'+(window.JHH?JHH.of(R.rank[0],24):"")+'<span><b>'+esc(dn(R.rank[0]))+'</b> domină cu '+R.cnt[R.rank[0]]+' '+(R.cnt[R.rank[0]]===1?"sistem":"sisteme")+'</span></span>':'')+newsHtml(R,2)+'<em>Deschide harta →</em></div></a>'}
    App.db.collection("sector").doc("state").onSnapshot(function(d){ST=d.exists?d.data():{};paint()},function(){ST={};paint()});
    JHE.whenReady(function(){ok=true;paint()});
    document.addEventListener("jh-names",paint);
  }
  return {vis:vis,SYS:SYS,BY:BY,ADJ:ADJ,compute:compute,mapSvg:mapSvg,legendHtml:legendHtml,newsHtml:newsHtml,homeMount:homeMount,col:col,ago:ago};
})();
