/* Heraldică JoiHammer: fiecare armată are forma ei de scut, paletele ei tradiționale și simboluri desenate în stilul facțiunii.
   Simbolurile sunt desene originale (nu logo-uri oficiale), toate SVG vectorial, fără imagini încărcate.
   Salvată în players/{u}.her = {p: index paletă, s: cheie simbol, d: diviziune}. Fără alegere -> heraldica implicită a armatei. */
var JHH=(function(){
  var uid=0;
  function cog(n,ro,ri,cx,cy,hole){var d="",st=Math.PI*2/n,i,a,p=[];for(i=0;i<n;i++){a=i*st-Math.PI/2;
      [[a-st*.22,ri],[a-st*.14,ro],[a+st*.14,ro],[a+st*.22,ri],[a+st*.5,ri]].forEach(function(q){p.push((cx+Math.cos(q[0])*q[1]).toFixed(1)+" "+(cy+Math.sin(q[0])*q[1]).toFixed(1))})}
    d="M"+p.join("L")+"Z";if(hole)d+="M"+(cx+hole)+" "+cy+"a"+hole+" "+hole+" 0 1 0 -"+(hole*2)+" 0a"+hole+" "+hole+" 0 1 0 "+(hole*2)+" 0Z";return d}
  function star8(cx,cy,r){var d="",i,a,b,c;for(i=0;i<8;i++){a=i*Math.PI/4-Math.PI/2;b=a+.16;c=a-.16;
      d+="M"+(cx+Math.cos(b)*5).toFixed(1)+" "+(cy+Math.sin(b)*5).toFixed(1)+"L"+(cx+Math.cos(b)*(r-8)).toFixed(1)+" "+(cy+Math.sin(b)*(r-8)).toFixed(1)+"L"+(cx+Math.cos(a+.3)*(r-8)).toFixed(1)+" "+(cy+Math.sin(a+.3)*(r-8)).toFixed(1)+"L"+(cx+Math.cos(a)*r).toFixed(1)+" "+(cy+Math.sin(a)*r).toFixed(1)+"L"+(cx+Math.cos(a-.3)*(r-8)).toFixed(1)+" "+(cy+Math.sin(a-.3)*(r-8)).toFixed(1)+"L"+(cx+Math.cos(c)*(r-8)).toFixed(1)+" "+(cy+Math.sin(c)*(r-8)).toFixed(1)+"L"+(cx+Math.cos(c)*5).toFixed(1)+" "+(cy+Math.sin(c)*5).toFixed(1)+"Z"}
    return d+"M"+(cx+9)+" "+cy+"a9 9 0 1 0 -18 0a9 9 0 1 0 18 0ZM"+(cx+4)+" "+cy+"a4 4 0 1 1 -8 0a4 4 0 1 1 8 0Z"}
  function circ(cx,cy,r){return "M"+(cx+r)+" "+cy+"a"+r+" "+r+" 0 1 0 -"+(2*r)+" 0a"+r+" "+r+" 0 1 0 "+(2*r)+" 0Z"}
  var SKULL="M50 36c-11 0-19 7-19 18 0 6 3 10 7 12v8h5v-4h4v4h6v-4h4v4h5v-8c4-2 7-6 7-12 0-11-8-18-19-18Z"+circ(43,53,5)+circ(57,53,5)+"M50 59l-3 6h6Z";
  /* simbolurile: [nume afișat, path(uri) evenodd] */
  var SYM={
    skull:["Craniu",SKULL],
    aquila:["Acvilă",'M50 46l-5 4-19-9 5 7-11-2 7 6-9 1 9 6-4 3 13 1 10 6 4-4 4 4 10-6 13-1-4-3 9-6-9-1 7-6-11 2 5-7-19 9ZM46 64h8l-1 18h-6Z'+circ(44,42,4)+circ(56,42,4)],
    sword:["Sabie","M48 32h4v38h-4ZM36 66h28v5H36ZM47 71h6v11h-6ZM50 26l3 6h-6Z"+circ(50,85,3)],
    cross:["Cruce","M43 32h14l-2 16 16-2v14l-16-2 2 16H43l2-16-16 2V46l16 2Z"],
    drop:["Picătura sfântă","M50 32c8 12 14 20 14 30a14 14 0 0 1-28 0c0-10 6-18 14-30ZM24 48l12 6-2 6-12-4ZM76 48l-12 6 2 6 12-4Z"],
    wingsword:["Sabie înaripată","M48 28h4v40h-4ZM40 64h20v5H40ZM47 69h6v12h-6ZM46 44c-6-6-14-8-22-6 6 2 9 5 10 9-4-2-8-1-11 1 5 1 8 3 9 6-3 0-5 1-7 3 8 1 15-2 21-8ZM54 44c6-6 14-8 22-6-6 2-9 5-10 9 4-2 8-1 11 1-5 1-8 3-9 6 3 0 5 1 7 3-8 1-15-2-21-8Z"],
    wolf:["Lup","M32 34l12 12h12l12-12-2 20 7 8-11 5-4 12-8 6-8-6-4-12-11-5 7-8Z"+"M40 56l7 3-1 3-7-2ZM60 56l-7 3 1 3 7-2Z"],
    bolt:["Fulger","M57 28L37 62h11l-7 28 24-38H53l9-24Z"],
    fist:["Pumn","M36 50h28v18c0 9-6 15-14 15s-14-6-14-15ZM36 39h6v13h-6ZM43 34h6v18h-6ZM50 34h6v18h-6ZM57 38h7v14h-7Z"],
    raven:["Corb","M50 36l5 7 19-4-11 10 12 3-15 5 7 7-13-2-4 13-4-13-13 2 7-7-15-5 12-3-11-10 19 4Z"],
    flame:["Flacără","M50 28c4 11 15 15 15 30a15 15 0 0 1-30 0c0-7 3-11 7-13 0 7 3 9 5 9-2-9 1-17 3-26Z"],
    gear:["Roată dințată",cog(12,22,17,50,58,8)],
    ultima:["Omega inversat","M31 36h14v5c-5 6-7 12-5 20 2 6 5 10 10 10s8-4 10-10c2-8 0-14-5-20v-5h14v8h-5c5 6 7 13 5 21-3 12-10 18-19 18s-16-6-19-18c-2-8 0-15 5-21h-5Z"],
    fleur:["Floare de crin","M50 28c7 8 9 17 4 28h-8c-5-11-3-20 4-28ZM45 56c-8-9-17-7-17 1 0 6 6 9 11 6-2 5 1 9 7 6ZM55 56c8-9 17-7 17 1 0 6-6 9-11 6 2 5-1 9-7 6ZM38 60h24v5H38ZM47 65h6v18h-6Z"],
    spear:["Suliță","M50 26l6 14-3 2v40h-6V42l-3-2ZM44 70h12v4H44ZM45 50c-7-4-14-3-19 1 5 0 8 2 9 4-3 0-6 1-8 3 7 1 13-1 18-5ZM55 50c7-4 14-3 19 1-5 0-8 2-9 4 3 0 6 1 8 3-7 1-13-1-18-5Z"],
    inq:["Sigiliul Inchiziției","M38 32h24v7h-8v38h8v7H38v-7h8V39h-8Z"+"M50 51c-6 0-9 3-9 8 0 3 2 5 4 6v4h10v-4c2-1 4-3 4-6 0-5-3-8-9-8Z"],
    tower:["Turn","M35 40h7v-7h6v7h4v-7h6v7h7v13l-4 4v25H39V57l-4-4ZM46 82v-11a4 4 0 0 1 8 0v11Z"],
    lances:["Lănci încrucișate","M30 30l4-2 38 50-4 3ZM70 30l-4-2-38 50 4 3ZM28 26l8 2-2 6ZM72 26l-8 2 2 6ZM40 74h20v5H40Z"],
    star8:["Steaua haosului",star8(50,58,26)],
    horns:["Craniu cu coarne",SKULL+"M30 28c1 11 7 16 14 16l-2 5c-9 0-15-7-12-21ZM70 28c-1 11-7 16-14 16l2 5c9 0 15-7 12-21Z"],
    eye:["Ochiul",'M24 60c8-13 17-18 26-18s18 5 26 18c-8 13-17 18-26 18s-18-5-26-18Z'+circ(50,60,8)+'M48 28h4v10h-4ZM34 32l4-2 4 9-4 2ZM66 32l-4-2-4 9 4 2Z'],
    trefoil:["Trefla ciumei",circ(50,46,10)+circ(50,46,4)+circ(39,65,10)+circ(39,65,4)+circ(61,65,10)+circ(61,65,4)],
    spiral:["Sigiliul excesului","M50 32c12 0 20 8 20 18s-8 16-16 16c-6 0-10-4-10-9s4-8 8-8v6c-2 0-3 1-3 2 0 2 2 4 5 4 5 0 10-4 10-10 0-7-6-13-14-13-10 0-18 8-18 20 0 10 6 18 14 22l-4 4c-10-4-16-14-16-26 0-14 10-26 24-26Z"],
    orkskull:["Craniu orkesc","M31 40l9-9h20l9 9v15l-4 4v9l-6-4-3 7-3-6-3 6-3-6-3 7-6-4v-9l-4-4ZM37 46l11 4-2 5-9-2ZM63 46l-11 4 2 5 9-2Z"],
    choppas:["Choppa încrucișate","M30 34l6-4 30 42-4 3ZM70 34l-6-4-30 42 4 3ZM24 30c4-8 14-10 18-4l-8 10c-4-4-8-4-10-6ZM76 30c-4-8-14-10-18-4l8 10c4-4 8-4 10-6Z"],
    glyph:["Glifă de război","M50 28l20 24H59l9 30-18-19-18 19 9-30H30Z"],
    rune:["Rună","M50 28c5 10 5 22 0 32-5-10-5-22 0-32ZM50 64c10-6 18-4 22 4-8-2-14 0-22 8ZM50 64c-10-6-18-4-22 4 8-2 14 0 22 8ZM48 70h4v16h-4Z"],
    gem:["Piatra sufletului","M50 28l17 28-17 30-17-30ZM50 38l-9 18 9 18Z"],
    thorn:["Ghimpe","M50 26l6 19 11-7-6 13 11 4-13 2 4 15-13-11-13 11 4-15-13-2 11-4-6-13 11 7Z"],
    dynasty:["Glifă dinastică",circ(50,40,10)+circ(50,40,5)+"M36 54h28v5H36ZM47 59h6v25h-6ZM38 64h6v14h-6ZM56 64h6v14h-6Z"],
    scarab:["Scarabeu","M50 38c9 0 15 7 15 18s-6 22-15 22-15-11-15-22 6-18 15-18ZM49 40v36h2V40ZM40 34l6 6-2 2-6-6ZM60 34l-6 6 2 2 6-6ZM28 52h8v3h-8ZM64 52h8v3h-8ZM28 64h8v3h-8ZM64 64h8v3h-8Z"],
    claw:["Gheare","M33 32c11 8 13 25 9 48-2-17-7-31-9-48ZM50 28c8 11 8 29 2 54-1-19-4-37-2-54ZM67 32c-2 17-7 31-9 48-4-23-2-40 9-48Z"],
    maw:["Fălci",circ(50,58,24)+circ(50,58,16)+"M50 42l-3 8h6ZM50 74l-3-8h6ZM34 58l8-3v6ZM66 58l-8-3v6ZM39 47l7 3-4 4ZM61 47l-7 3 4 4ZM39 69l7-3-4-4ZM61 69l-7-3 4-4Z"],
    wyrm:["Wyrm-ul cultului",circ(50,58,7)+"M50 51c0-10 6-18 16-19-6 5-8 11-8 19ZM57 58c10 0 18 6 19 16-5-6-11-8-19-8ZM50 65c0 10-6 18-16 19 6-5 8-11 8-19ZM43 58c-10 0-18-6-19-16 5 6 11 8 19 8Z"],
    sept:["Sept",circ(50,58,25)+circ(50,58,20)+"M50 44a14 14 0 0 1 0 28 10 10 0 0 0 0-28ZM28 56h12v4H28Z"],
    hexrune:["Rună de clan","M44 30h12v15l11-7v13l-11 7v26H44V58l-11-7V38l11 7Z"],
    anvil:["Nicovală","M28 46h44c0 7-7 11-14 11v8h7v7H35v-7h7v-8c-8 0-14-4-14-11ZM28 39h11v7H28Z"],
    cogskull:["Craniu-roată",cog(10,24,19,50,58,14)+"M50 49c-6 0-9 3-9 8 0 3 2 5 4 6v4h10v-4c2-1 4-3 4-6 0-5-3-8-9-8Z"]
  };
  /* formele scuturilor (viewBox 0 0 100 120) */
  var SHAPE={
    imp:"M10 8H90V55C90 85 70 102 50 112 30 102 10 85 10 55Z",
    knight:"M8 10H40L50 18 60 10H92V58C92 88 72 104 50 114 28 104 8 88 8 58Z",
    titan:"M8 22V8H24V16H42V6H58V16H76V8H92V60C92 90 72 106 50 114 28 106 8 90 8 60Z",
    ork:"M8 12L30 6 52 13 74 4 92 14 88 60 94 84 60 114 44 104 12 110 16 70Z",
    eldar:"M50 4C80 20 94 50 80 86 72 104 60 112 50 116 40 112 28 104 20 86 6 50 20 20 50 4Z",
    necron:"M50 4L86 22 80 96 50 116 20 96 14 22Z",
    nid:"M50 6C72 6 92 18 92 40 92 58 80 62 84 80 88 98 66 114 50 114 34 114 12 98 16 80 20 62 8 58 8 40 8 18 28 6 50 6Z",
    chaos:"M50 2L60 16 90 10 84 40 96 56 82 72 84 104 56 100 50 118 44 100 16 104 18 72 4 56 16 40 10 10 40 16Z",
    tau:"M50 8C76 8 92 24 92 48V70C92 94 74 110 50 112 26 110 8 94 8 70V48C8 24 24 8 50 8Z",
    hex:"M50 4L92 28V84L50 116 8 84V28Z",
    mech:cog(14,50,44,50,60,0)
  };
  /* stilul de ramă: grosime, ornament */
  var FRAME={imp:"laurel",knight:"laurel",titan:"rivet",ork:"rivet",eldar:"glow",necron:"glow",nid:"vein",chaos:"spike",tau:"clean",hex:"rivet",mech:"rivet"};
  var DIVS={plain:"Plin",pale:"Despicat",fess:"Tăiat",quarterly:"Sfertuit",bend:"Diagonal",chevron:"Chevron",checky:"Carouri",flames:"Flăcări"};
  /* pal: [câmp, diviziune, ramă, simbol, nume] */
  function A(shape,pals,syms,divs){return {shape:shape,pals:pals,syms:syms,divs:divs}}
  var IMPD=["plain","pale","quarterly","chevron","fess"],G="#c9a24a",S="#b6bcc4",BZ="#a0662f",BN="#e8dcbc";
  var ARMY={
    "Space Marines":A("imp",[["#1f3f8a","#b3262c",G,BN,"Crimson Fists"],["#2c2c30","#c9c9c9",S,"#e9e9e9","Capitol negru"],["#6e1a1a","#d9b25a",G,BN,"Capitol stacojiu"],["#2e5d3a","#cfa84a",G,BN,"Capitol smarald"],["#5b6470","#1d1d22",S,"#d9d9d9","Capitol de fier"]],["skull","aquila","sword","fist","ultima","gear"],IMPD),
    "Ultramarines":A("imp",[["#1d4fa3","#d9a93a",G,BN,"Albastru de Macragge"],["#1d4fa3","#e8e2d0",G,"#f4ecd6","Veteran"],["#163b7a","#2a2a2e",G,G,"Garda de onoare"],["#1d4fa3","#b3262c",G,BN,"Căpitan"]],["ultima","aquila","skull","sword"],IMPD),
    "Blood Angels":A("imp",[["#8e1b1b","#d4a640",G,BN,"Roșu sangvinian"],["#1b1b1f","#8e1b1b",G,"#c92a2a","Compania morții"],["#d4a640","#8e1b1b","#e9d18a","#8e1b1b","Garda sangviniană"],["#8e1b1b","#1b1b1f",G,"#f0e6d0","Veteran"]],["drop","wingsword","skull","aquila"],IMPD),
    "Dark Angels":A("imp",[["#1d3b28","#e8dcbc",BN,BN,"Verde întunecat"],["#e8dcbc","#8e1b1b","#7a1717","#8e1b1b","Aripa morții"],["#1b1b1f","#2b4a35",S,"#e8dcbc","Aripa corbului"],["#1d3b28","#8e1b1b",G,BN,"Cerc interior"]],["wingsword","sword","skull","aquila"],IMPD),
    "Space Wolves":A("imp",[["#5a7088","#d9c79a",G,"#e8e2d0","Gri de Fenris"],["#3f5266","#b3262c",S,"#e8e2d0","Garda lupului"],["#5a7088","#1b1b1f",G,"#e8e2d0","Gheara cenușie"],["#e8e2d0","#5a7088",G,"#3f5266","Lup alb"]],["wolf","bolt","skull","sword"],IMPD),
    "Black Templars":A("imp",[["#141416","#e8e2d6",S,"#f2eee6","Negru și alb"],["#141416","#8e1b1b",S,"#f2eee6","Cruciada"],["#e8e2d6","#141416","#2a2a2e","#141416","Campion al Împăratului"]],["cross","sword","skull","aquila"],IMPD),
    "Deathwatch":A("imp",[["#141416","#9ea6ae",S,"#dfe3e6","Negru de veghe"],["#141416","#1d4fa3",S,"#dfe3e6","Kill team"],["#141416","#8e1b1b",S,"#dfe3e6","Veteran"]],["inq","skull","sword","aquila"],IMPD),
    "Iron Hands":A("imp",[["#141416","#9ea6ae",S,"#e9e9e9","Negru de Medusa"],["#2a2a2e","#5b6470",S,"#c9cdd2","Clan Raukaan"],["#141416","#a0662f",S,"#d9d9d9","Iron Father"]],["gear","fist","skull","cogskull"],IMPD),
    "Imperial Fists":A("imp",[["#e2b524","#1b1b1f","#2a2a2e","#1b1b1f","Galben de Dorn"],["#e2b524","#b3262c","#2a2a2e","#1b1b1f","Veteran"],["#1b1b1f","#e2b524",G,"#e2b524","Garda pumnului"]],["fist","tower","skull","aquila"],IMPD),
    "Raven Guard":A("imp",[["#141416","#e8e2d6",S,"#f2eee6","Umbra corbului"],["#1d1d22","#3a3f46",S,"#c9c9c9","Vânătorul tăcut"],["#141416","#8e1b1b",S,"#f2eee6","Veteran"]],["raven","sword","skull","aquila"],IMPD),
    "Salamanders":A("imp",[["#1f5e32","#141416",G,"#e2722a","Verde de Nocturne"],["#1f5e32","#e2722a",G,"#141416","Forjă"],["#141416","#1f5e32",G,"#e2722a","Veteran"]],["flame","fist","skull","gear"],IMPD),
    "White Scars":A("imp",[["#ecebe6","#b3262c","#2a2a2e","#b3262c","Alb de Chogoris"],["#ecebe6","#141416","#2a2a2e","#141416","Vânătorul stepei"],["#b3262c","#ecebe6",G,"#ecebe6","Khan"]],["bolt","sword","skull","aquila"],IMPD),
    "Grey Knights":A("imp",[["#9ea6ae","#1d4fa3",S,"#f2eee6","Argint de Titan"],["#9ea6ae","#8e1b1b",S,"#f2eee6","Purgator"],["#5b6470","#d9b25a",G,"#f2eee6","Mare maestru"]],["sword","inq","skull","aquila"],IMPD),
    "Adepta Sororitas":A("imp",[["#1b1b1f","#8e1b1b",G,"#f2eee6","Martira noastră"],["#3a3f46","#e8e2d6",G,"#f2eee6","Inima vitează"],["#7c1018","#e8e2d6",G,"#f2eee6","Trandafirul sângeriu"],["#151518","#d9b25a",G,"#d9b25a","Potirul de abanos"]],["fleur","skull","cross","aquila"],IMPD),
    "Adeptus Custodes":A("imp",[["#c9a24a","#8e1b1b","#e9d18a","#8e1b1b","Aur de Terra"],["#c9a24a","#141416","#e9d18a","#141416","Garda tăcută"],["#141416","#c9a24a",G,"#c9a24a","Umbra Împăratului"]],["spear","aquila","skull","sword"],IMPD),
    "Astra Militarum":A("imp",[["#4a5233","#b8a46a",BZ,"#e3d7b0","Cadian"],["#7a6a48","#3a3f46",BZ,"#e3d7b0","Deșert"],["#3a3f46","#8e1b1b",S,"#e3d7b0","Regimentul de oțel"],["#2b3a52","#9ea6ae",S,"#e3d7b0","Iarnă"]],["aquila","skull","sword","tower"],IMPD),
    "Imperial Agents":A("imp",[["#141416","#8e1b1b",S,"#f2eee6","Ordo Hereticus"],["#141416","#2e5d3a",S,"#f2eee6","Ordo Xenos"],["#141416","#5b6470",S,"#f2eee6","Ordo Malleus"]],["inq","skull","aquila","sword"],IMPD),
    "Adeptus Mechanicus":A("mech",[["#8e1b1b","#d9d9d9",BZ,"#e8dcbc","Marte"],["#2a2a2e","#a0662f",BZ,"#e8dcbc","Lucius"],["#e8e2d6","#8e1b1b",BZ,"#8e1b1b","Metalica"],["#2e5d3a","#d9d9d9",BZ,"#e8dcbc","Graia"]],["cogskull","gear","skull"],["plain","pale","quarterly","checky"]),
    "Imperial Knights":A("knight",[["#1d4fa3","#e2b524",G,BN,"Casa Terryn"],["#8e1b1b","#e8e2d6",G,BN,"Casa Griffith"],["#2e5d3a","#e2b524",G,BN,"Casa Hawkshroud"],["#e2b524","#141416",G,"#141416","Casa Cadmus"]],["tower","lances","aquila","skull"],["plain","pale","quarterly","checky","chevron"]),
    "Adeptus Titanicus":A("titan",[["#8e1b1b","#141416",G,BN,"Legio stacojiu"],["#141416","#e2b524",G,BN,"Legio de oțel"],["#1d4fa3","#e8e2d6",G,BN,"Legio albastru"]],["skull","fist","tower","gear"],["plain","pale","checky","flames","chevron"]),
    "Chaos Space Marines":A("chaos",[["#141416","#b3262c","#8a6a2a","#c9a24a","Legiunea neagră"],["#2c2c30","#8a6a2a","#8a6a2a","#b3262c","Pact sângeros"],["#3a1d4a","#c9a24a","#8a6a2a","#e8dcbc","Legiune trădătoare"],["#5b6470","#141416","#8a6a2a","#b3262c","Fier și sânge"]],["star8","horns","skull"],["plain","pale","bend","quarterly"]),
    "World Eaters":A("chaos",[["#8e1b1b","#d9b25a","#8a6a2a","#e8dcbc","Sângele zeului"],["#8e1b1b","#141416","#8a6a2a","#e8dcbc","Arena"],["#141416","#8e1b1b","#8a6a2a","#c92a2a","Măcelarul"]],["horns","skull","star8"],["plain","pale","bend","chevron"]),
    "Death Guard":A("chaos",[["#6b7046","#8a7a4a","#6b5a2a","#e0d8a8","Putreziciunea"],["#8a7a4a","#3f4a2a","#6b5a2a","#e0d8a8","Ciuma"],["#3f4a2a","#9a8a52","#6b5a2a","#c8d06a","Mlaștina"]],["trefoil","horns","skull"],["plain","pale","bend"]),
    "Thousand Sons":A("chaos",[["#1d4fa3","#d9b25a",G,"#e9d18a","Albastru de Prospero"],["#163b7a","#141416",G,"#e9d18a","Vrăjitor"],["#d9b25a","#1d4fa3","#e9d18a","#1d4fa3","Rubric"]],["eye","star8","skull"],["plain","pale","chevron","fess"]),
    "Emperor's Children":A("chaos",[["#8a3a8a","#d9b25a",G,"#f0d8f0","Purpuriu regal"],["#d9a0c8","#2a2a2e",G,"#2a2a2e","Excesul"],["#141416","#8a3a8a",G,"#f0d8f0","Desfătarea"]],["spiral","star8","skull"],["plain","pale","bend","quarterly"]),
    "Chaos Daemons":A("chaos",[["#8e1b1b","#141416","#8a6a2a","#e8dcbc","Zeul sângelui"],["#1d4fa3","#d9b25a",G,"#e9d18a","Schimbătorul"],["#6b7046","#3f4a2a","#6b5a2a","#e0d8a8","Bunicul"],["#8a3a8a","#d9a0c8",G,"#f0d8f0","Prințul plăcerii"]],["star8","horns","eye","trefoil","spiral"],["plain","pale","bend","quarterly"]),
    "Chaos Knights":A("knight",[["#141416","#8e1b1b","#8a6a2a","#c9a24a","Casa tiranului"],["#2c2c30","#c9a24a","#8a6a2a","#b3262c","Iconoclast"],["#3a1d4a","#141416","#8a6a2a","#e8dcbc","Infernal"]],["star8","horns","lances"],["plain","pale","checky","bend"]),
    "Titanicus Traitoris":A("titan",[["#141416","#8e1b1b","#8a6a2a","#c9a24a","Legio trădător"],["#8e1b1b","#141416","#8a6a2a","#e8dcbc","Legio al sângelui"],["#3a1d4a","#c9a24a","#8a6a2a","#e8dcbc","Legio al vrăjilor"]],["star8","horns","skull"],["plain","pale","checky","flames"]),
    "Orks":A("ork",[["#3e6b2a","#b3262c","#6b6f74","#e8dcbc","Roșu merge mai repede"],["#e2b524","#141416","#6b6f74","#141416","Lună rea"],["#1d3f8a","#e8e2d6","#6b6f74","#e8dcbc","Deathskulls"],["#141416","#e8e2d6","#6b6f74","#e8dcbc","Goffs"],["#3e6b2a","#e2722a","#6b6f74","#141416","Evil Sunz"]],["orkskull","choppas","glyph"],["plain","checky","flames","bend","pale"]),
    "Aeldari":A("eldar",[["#e2b524","#1d4fa3","#e8dcbc","#1d4fa3","Iyanden"],["#1d4f8a","#e8e2d6","#e8dcbc","#e8e2d6","Ulthwé albastru"],["#141416","#e8e2d6","#d9b25a","#e8e2d6","Ulthwé"],["#8e1b1b","#e8e2d6","#e8dcbc","#e8e2d6","Saim-Hann"],["#2e7a6a","#e8e2d6","#e8dcbc","#e8e2d6","Alaitoc"]],["rune","gem","spear"],["plain","pale","bend","chevron"]),
    "Drukhari":A("eldar",[["#141416","#2e7a6a","#5b6470","#7ad0b8","Kabala"],["#3a1d4a","#8e1b1b","#5b6470","#e8dcbc","Cultul Wych"],["#141416","#8e1b1b","#5b6470","#c92a2a","Spinii"]],["thorn","gem","rune"],["plain","pale","bend"]),
    "Necrons":A("necron",[["#2a2a2e","#5b6470","#9ea6ae","#4ade80","Sautekh"],["#2a2a2e","#8e1b1b","#9ea6ae","#4ade80","Mephrit"],["#141416","#c9a24a",G,"#4ade80","Szarekhan"],["#3a3f46","#1d4fa3","#9ea6ae","#7ad0f0","Nihilakh"]],["dynasty","scarab","eye"],["plain","pale","fess","chevron"]),
    "Tyranids":A("nid",[["#8a3a5a","#e8dcbc","#3a1d4a","#e8dcbc","Behemoth"],["#3a1d4a","#e8dcbc","#1d1d22","#e8dcbc","Kraken"],["#2e5d3a","#e2b524","#1d1d22","#e8dcbc","Leviathan"],["#8e1b1b","#e8dcbc","#3a1d4a","#e8dcbc","Gorgon"]],["claw","maw"],["plain","pale","bend"]),
    "Genestealer Cults":A("nid",[["#3a1d4a","#5a7088","#8a6a2a","#e8dcbc","Cultul ascuns"],["#5a7088","#3a1d4a","#8a6a2a","#e8dcbc","Mineri"],["#6b6f74","#8e1b1b","#8a6a2a","#e8dcbc","Revolta"]],["wyrm","claw","maw"],["plain","pale","bend"]),
    "T'au Empire":A("tau",[["#d9b97a","#b3262c","#e8e2d6","#b3262c","T'au sept"],["#e8e2d6","#1d4fa3","#9ea6ae","#1d4fa3","Vior'la"],["#2b3a52","#e8e2d6","#9ea6ae","#e8e2d6","Farsight"],["#7a6a48","#e8e2d6","#9ea6ae","#e8e2d6","Sa'cea"]],["sept","gem"],["plain","pale","fess","chevron"]),
    "Leagues of Votann":A("hex",[["#e2722a","#2a2a2e",BZ,"#e8dcbc","Liga de foc"],["#5b6470","#e2b524",G,"#e2b524","Trans-Hyperian"],["#1d4f8a","#e2b524",G,"#e8dcbc","Liga albastră"],["#141416","#b3262c",BZ,"#e2b524","Kronus"]],["hexrune","anvil","gear"],["plain","pale","quarterly","chevron"])
  };
  var DEF=A("imp",[["#3a3f46","#c9a24a",G,BN,"Imperium"],["#1b1b1f","#8e1b1b",G,BN,"Neutru"]],["skull","aquila","sword","gear"],IMPD);
  function army(a){return ARMY[a]||DEF}
  function norm(a,her){var A0=army(a),h=her||{};return {p:Math.max(0,Math.min(A0.pals.length-1,Number(h.p)||0)),s:A0.syms.indexOf(h.s)>=0?h.s:A0.syms[0],d:A0.divs.indexOf(h.d)>=0?h.d:A0.divs[0]}}
  function divShapes(d,c){
    switch(d){
      case "pale":return '<rect x="50" y="0" width="50" height="120" fill="'+c+'"/>';
      case "fess":return '<rect x="0" y="60" width="100" height="60" fill="'+c+'"/>';
      case "quarterly":return '<rect x="50" y="0" width="50" height="60" fill="'+c+'"/><rect x="0" y="60" width="50" height="60" fill="'+c+'"/>';
      case "bend":return '<path d="M0 0H30L100 84V120H70L0 36Z" fill="'+c+'"/>';
      case "chevron":return '<path d="M0 70L50 34 100 70V96L50 60 0 96Z" fill="'+c+'"/>';
      case "checky":var s="",x,y;for(y=0;y<6;y++)for(x=0;x<5;x++)if((x+y)%2)s+='<rect x="'+x*20+'" y="'+y*20+'" width="20" height="20" fill="'+c+'"/>';return s;
      case "flames":return '<path d="M0 120V86C8 92 12 78 10 66 18 74 22 86 20 96 26 84 30 72 28 58 38 70 40 84 38 94 44 82 48 70 50 52 54 70 58 82 62 94 60 84 62 70 72 58 70 72 74 84 80 96 78 86 82 74 90 66 88 78 92 92 100 86V120Z" fill="'+c+'"/>';
    }return "";
  }
  function frame(sh,fr,trim,sym){
    var p=SHAPE[sh],o='<path d="'+p+'" fill="none" stroke="'+trim+'" stroke-width="6" stroke-linejoin="round"/>';
    if(fr==="glow")o+='<path d="'+p+'" fill="none" stroke="'+sym+'" stroke-width="1.6" opacity=".85" transform="translate(50 60) scale(.86) translate(-50 -60)"/>';
    else if(fr==="laurel")o+='<path d="'+p+'" fill="none" stroke="#000" stroke-opacity=".35" stroke-width="1.2" transform="translate(50 60) scale(.9) translate(-50 -60)"/>';
    else if(fr==="spike")o+='<path d="'+p+'" fill="none" stroke="#b3262c" stroke-opacity=".55" stroke-width="1.4" transform="translate(50 60) scale(.88) translate(-50 -60)"/>';
    else if(fr==="vein")o+='<path d="M50 10C46 40 54 80 50 110M20 40C34 52 30 80 40 100M80 40C66 52 70 80 60 100" fill="none" stroke="'+trim+'" stroke-opacity=".35" stroke-width="1.5"/>';
    else if(fr==="rivet"){var pts=sh==="ork"?[[16,18],[84,20],[14,100],[86,84],[50,14]]:sh==="hex"?[[50,12],[84,32],[84,80],[16,80],[16,32]]:[[18,20],[82,20],[22,78],[78,78]];pts.forEach(function(q){o+='<circle cx="'+q[0]+'" cy="'+q[1]+'" r="2.6" fill="'+trim+'"/>'})}
    return o;
  }
  /* SVG-ul heraldicii. opts: {size, cls, title} */
  function svg(a,her,opts){
    opts=opts||{};var A0=army(a),h=norm(a,her),pal=A0.pals[h.p],id="jhh"+(++uid),sz=opts.size||28,sh=A0.shape;
    return '<svg class="jhh '+(opts.cls||"")+'" data-fam="'+sh+'" viewBox="0 0 100 120" width="'+Math.round(sz*100/120)+'" height="'+sz+'" role="img" aria-label="'+esc(opts.title||("Heraldica "+(a||"")))+'">'
      +'<defs><clipPath id="'+id+'c"><path d="'+SHAPE[sh]+'"/></clipPath><linearGradient id="'+id+'g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".28"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".35"/></linearGradient></defs>'
      +'<g clip-path="url(#'+id+'c)"><rect width="100" height="120" fill="'+pal[0]+'"/>'+divShapes(h.d,pal[1])
      +'<path class="jhh-sym" d="'+SYM[h.s][1]+'" fill="'+pal[3]+'" fill-rule="evenodd" stroke="#000" stroke-opacity=".35" stroke-width="1"/>'
      +'<rect width="100" height="120" fill="url(#'+id+'g)"/></g>'+frame(sh,FRAME[sh],pal[2],pal[3])+'</svg>';
  }
  function player(u){return (typeof App!=="undefined"&&App.players||[]).filter(function(p){return p.name===u})[0]||null}
  /* heraldica unui jucător (după armata și alegerea lui); army opțional suprascrie armata (ex. snapshot-ul din meci) */
  function of(u,size,cls,armyOverride){var p=player(u);return svg(armyOverride||(p&&p.army)||"",p&&p.her,{size:size,cls:cls,title:"Heraldica "+dn(u)})}
  /* editorul din profil: randare + evenimente; onSave(her) */
  function picker(el,a,her,onSave){
    var A0=army(a),cur=norm(a,her);
    function draw(){
      var pal=A0.pals[cur.p];
      el.innerHTML='<div class="hp"><div class="hp-prev"><div class="hp-shield" id="hpShield">'+svg(a,cur,{size:150,cls:"hp-big"})+'</div><b class="hp-name">'+esc(pal[4])+'</b><small>'+esc(SYM[cur.s][0])+' · '+esc(DIVS[cur.d])+'</small></div>'
        +'<div class="hp-opts"><h3>Culorile armatei</h3><div class="hp-row" data-k="p">'+A0.pals.map(function(p,i){return '<button type="button" class="hp-pal'+(i===cur.p?" on":"")+'" data-v="'+i+'" title="'+esc(p[4])+'"><span style="background:linear-gradient(135deg,'+p[0]+' 0 50%,'+p[1]+' 50% 100%);border-color:'+p[2]+'"><i style="background:'+p[3]+'"></i></span><em>'+esc(p[4])+'</em></button>'}).join("")+'</div>'
        +'<h3>Simbolul</h3><div class="hp-row" data-k="s">'+A0.syms.map(function(s){return '<button type="button" class="hp-sym'+(s===cur.s?" on":"")+'" data-v="'+s+'" title="'+esc(SYM[s][0])+'">'+svg(a,{p:cur.p,s:s,d:"plain"},{size:44})+'</button>'}).join("")+'</div>'
        +'<h3>Împărțirea scutului</h3><div class="hp-row" data-k="d">'+A0.divs.map(function(d){return '<button type="button" class="hp-div'+(d===cur.d?" on":"")+'" data-v="'+d+'" title="'+esc(DIVS[d])+'">'+svg(a,{p:cur.p,s:cur.s,d:d},{size:40})+'<em>'+esc(DIVS[d])+'</em></button>'}).join("")+'</div>'
        +'<button type="button" class="hp-save" id="hpSave">Sfințește heraldica</button></div></div>';
    }
    draw();
    el.onclick=function(e){
      var b=e.target.closest("button[data-v]");
      if(b){var k=b.parentNode.getAttribute("data-k"),v=b.getAttribute("data-v");cur[k]=k==="p"?Number(v):v;draw();var s=el.querySelector("#hpShield");if(s){s.classList.remove("forge");void s.offsetWidth;s.classList.add("forge")}return}
      if(e.target.closest("#hpSave"))onSave({p:cur.p,s:cur.s,d:cur.d});
    };
  }
  return {svg:svg,of:of,picker:picker,army:army,norm:norm,SYM:SYM,ARMY:ARMY,palette:function(a,her){var A0=army(a);return A0.pals[norm(a,her).p]}};
})();
