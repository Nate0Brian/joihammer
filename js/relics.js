/* Relicvele Sectorului: catalogul (60 de piese unice), desenele lor (SVG desenat în cod, fără imagini) și Relicvarul.
   O relicvă are un singur stăpân, pentru totdeauna. Cine o deține se calculează în js/sector.js (evenimentele Sectorului),
   deci aici nu se scrie nimic în Firestore.
   Categorii: w arme · a armuri · t tehnologie străveche · s sacre și stindarde · x artefacte xenos · r trofee de război
   Rarități: c comună · r rară · l legendară */
var JHR=(function(){
  var CATS={w:["Arme","#c9d1d9","#e8b04a"],a:["Armuri","#c2ab80","#8fb7d9"],t:["Tehnologie străveche","#7fd6c2","#f2d27a"],s:["Sacre și stindarde","#f0e2b8","#d0554a"],x:["Artefacte xenos","#8de07a","#d98bff"],r:["Trofee de război","#e0b070","#ef6a55"]};
  var RAR={c:"Comună",r:"Rară",l:"Legendară"};
  var HOW={relic:"Relicvă descoperită",siege:"Comoara asediată",hulk:"Space Hulk în derivă",trader:"Negustorul rătăcitor"};
  /* [id, nume, raritate, desen, poveste] */
  var LIST=[
    ["w01","Sabia Jurământului Frânt","c","swordb","O lamă ruptă la jumătate de un jurământ încălcat. Taie și acum mai bine decât multe lame întregi."],
    ["w02","Bolterul Ultimului Străjer","c","bolter","Găsit la un post de pază pe care nimeni nu l-a părăsit vreodată."],
    ["w03","Toporul Marelui Vânător","c","axe","Fiecare crestătură de pe coadă e o fiară care n-a mai apucat dimineața."],
    ["w04","Pumnalul din Abis","c","dagger","Scos din întunericul Abisului Mortane. Nu reflectă nicio lumină."],
    ["w05","Pistolul Căpitanului Fără Navă","c","pistol","Singurul lucru salvat dintr-un crucișător pierdut în warp."],
    ["w06","Lancea Zorilor","r","lance","Se spune că vârful ei strălucește cu o oră înaintea răsăritului."],
    ["w07","Gheara Fulgerului","r","claw","O mănușă de luptă care încă trosnește de energie după zece mii de ani."],
    ["w08","Sabia-Lanț „Cântecul Roșu”","r","chain","Dinții ei n-au fost schimbați niciodată. Nici n-a fost nevoie."],
    ["w09","Ciocanul de Joi","l","hammer","Relicva grupului. Lovește o singură dată pe săptămână, dar nimeni nu uită lovitura."],
    ["w10","Lama Primului Cuceritor","l","great","Purtată de cel dintâi stăpân al sectorului. Numele lui s-a șters, tăișul nu."],
    ["a01","Coiful Mareșalului Tăcut","c","helm","Mareșalul n-a dat niciun ordin cu voce tare. Oamenii lui știau ce au de făcut."],
    ["a02","Scutul Furtunii","c","shield","A oprit o lovitură care ar fi despicat un tanc. Urma se vede și azi."],
    ["a03","Mantia de Cenușă","c","cloak","Țesută din cenușa unei lumi arse, ca nimeni să nu uite de ce luptă."],
    ["a04","Masca Fără Chip","c","mask","Cine o poartă nu mai e recunoscut de nimeni, nici măcar de ai lui."],
    ["a05","Mănușa de Fier a Castelanului","c","gaunt","A ținut închisă poarta unei cetăți timp de patruzeci de zile."],
    ["a06","Platoșa celor O Mie de Cicatrici","r","cuirass","Nicio lovitură n-a trecut de ea. Toate au lăsat însă câte un semn."],
    ["a07","Rozariul de Oțel","r","amulet","Un câmp de forță mic cât o palmă, purtat la gât de un preot de front."],
    ["a08","Umărarul Paznicului de Poartă","r","pauld","Singura piesă rămasă din armura celui care a ținut singur un pod."],
    ["a09","Coroana de Fier a Sectorului","l","crown","Nu o primește nimeni în dar. Se ia de pe câmpul de luptă."],
    ["a10","Aura Nebiruitului","l","halo","Un halou de fier care n-a căzut niciodată odată cu purtătorul lui."],
    ["t01","Cogitatorul care Nu Minte","c","cogit","Răspunde la orice întrebare cu adevărul. Puțini mai au curaj să-l întrebe."],
    ["t02","Servo-craniul Primului Cronicar","c","skull","A notat fiecare bătălie a sectorului și încă mai plutește în căutarea următoarei."],
    ["t03","Cheia Porții Astrakhan","c","key","Deschide o ușă pe care nimeni n-a mai găsit-o."],
    ["t04","Auspexul Orb","c","auspex","Nu mai arată nimic pe ecran. Vibrează însă când se apropie dușmanul."],
    ["t05","Lampa care Nu se Stinge","c","lamp","Arde din Epoca Întunecată a Tehnologiei și nimeni nu știe cu ce."],
    ["t06","Harta Stelară a lui Halcyon","r","starmap","Arată rute de warp care n-au fost încă descoperite."],
    ["t07","Inima unei Mașini Adormite","r","engine","Bate o dată pe zi. Tech-preoții se roagă să nu se trezească."],
    ["t08","Busola Warp","r","compass","Nu arată nordul. Arată locul unde vei avea cea mai mare nevoie să fii."],
    ["t09","Fragmentul STC","l","chip","O bucată dintr-un tipar de construcție standard. Lumi întregi s-au războit pentru mai puțin."],
    ["t10","Ochiul Zeului-Mașină","l","eyecog","Un senzor străvechi care vede prin ziduri, prin minciuni și prin timp."],
    ["s01","Pecetea Martirului","c","seal","Ceara e încă moale, deși martirul a căzut acum trei mii de ani."],
    ["s02","Cartea Numelor Uitate","c","book","Cuprinde numele tuturor celor căzuți pentru sector. Ultimele pagini sunt goale."],
    ["s03","Osul Sfântului Fără Nume","c","bone","Nimeni nu mai știe al cui a fost. Minunile se întâmplă oricum."],
    ["s04","Clopotul din Seraphis","c","bell","Bate singur când sectorul e în primejdie."],
    ["s05","Lumânarea Veghei","c","candle","Aprinsă înaintea fiecărei bătălii de cineva care nu se mai întoarce s-o stingă."],
    ["s06","Stindardul Primei Cuceriri","r","banner","A fluturat deasupra primului sistem cucerit din sector."],
    ["s07","Potirul Legământului","r","chalice","Din el au băut comandanții care au jurat să nu se retragă niciodată."],
    ["s08","Cădelnița Pelerinului","r","censer","Fumul ei a binecuvântat arme pe o sută de lumi."],
    ["s09","Lacrima Împăratului","l","tear","Un cristal limpede despre care se spune că a căzut de pe Tronul de Aur."],
    ["s10","Aripile de Aur ale Sectorului","l","wings","Stema sub care s-au adunat odată toate armatele sectorului."],
    ["x01","Piatra Cântătoare","c","gem","Cântă încet noaptea, într-o limbă pe care n-o mai vorbește nimeni."],
    ["x02","Glifa Dinastiei Adormite","c","glyph","Strălucește verde din ce în ce mai tare. Ceva se trezește."],
    ["x03","Colțul Marii Bestii","c","fang","Mare cât un braț de om. Bestia mai avea încă patruzeci."],
    ["x04","Totemul Hoardei","c","totem","Cioplit grosolan și vopsit în roșu, ca să meargă mai repede."],
    ["x05","Solzul Devoratorului","c","scale","Tare ca ceramita și cald la atingere, chiar și acum."],
    ["x06","Masca Dansatorului de Umbre","r","mask2","Își schimbă expresia când nu te uiți la ea."],
    ["x07","Cubul Enigmei","r","cube","Are șase fețe și niciuna nu arată la fel de două ori."],
    ["x08","Sceptrul Stăpânului de Nisip","r","staff","Poruncea odată legiunilor de metal îngropate sub dune."],
    ["x09","Inima de Cristal a Lumii Pierdute","l","crystal","Tot ce a rămas dintr-o planetă care nu mai apare pe nicio hartă."],
    ["x10","Sfera Timpului Oprit","l","orb","Înăuntrul ei, o singură clipă durează de zece mii de ani."],
    ["r01","Steagul Capturat de la Varn","c","flag","Luat de pe zidurile lumii-fortăreață. E rupt, ars și păzit cu mândrie."],
    ["r02","Medalia Ultimei Redute","c","medal","S-au bătut o sută de bucăți. Aceasta e singura care s-a întors."],
    ["r03","Plăcuța Regimentului Pierdut","c","tag","Numărul regimentului a fost ras. Soldatul n-a fost uitat."],
    ["r04","Cornul de Război","c","horn","Sunetul lui se aude peste tot câmpul de luptă și puțin dincolo de el."],
    ["r05","Zarul Norocos al Veteranului","c","die","Dă șase când contează. Veteranul n-a spus nimănui cum."],
    ["r06","Craniul Căpeteniei","r","hskull","Căpetenia a jurat că nu va fi învinsă niciodată. S-a înșelat o singură dată."],
    ["r07","Laurii Campionului","r","laurel","Frunzele sunt de bronz, ca victoria să nu se ofilească."],
    ["r08","Jurnalul Generalului Ars","r","scroll","Jumătate din pagini au ars. Cealaltă jumătate a câștigat trei campanii."],
    ["r09","Tronul de Campanie al Guvernatorului","l","throne","Greu, incomod și cărat pe fiecare front. Guvernatorul nu stătea niciodată în picioare."],
    ["r10","Cupa Joilor Fără Sfârșit","l","cup","Trofeul tuturor serilor de joi care au fost și al celor care vor mai fi."]
  ];
  var BY={},CAT=LIST.map(function(x){var o={id:x[0],n:x[1],r:x[2],g:x[3],l:x[4],c:x[0].charAt(0)};BY[o.id]=o;return o});
  function P(d,c){return '<path'+(c?' class="'+c+'"':'')+' d="'+d+'"/>'}
  function C(x,y,r,c){return '<circle'+(c?' class="'+c+'"':'')+' cx="'+x+'" cy="'+y+'" r="'+r+'"/>'}
  /* desenele: 48×48; fără clasă = culoarea categoriei, a = accent, k = umbră, l / la = doar contur */
  var SK="M12 20c0-8 5-14 12-14s12 6 12 14c0 5-2 8-5 10v6H17v-6c-3-2-5-5-5-10z";
  var G={
    swordb:P("M21 28l1-15 3 3 2-6v18z")+P("M15 28h18v3H15z","a")+P("M22 31h4v9h-4z")+C(24,42,2.6,"a"),
    bolter:P("M7 17h27v9H7z")+P("M34 19h8v5h-8z","k")+P("M15 26h7v11h-7z","a")+P("M26 26h5l2 9h-5z")+P("M11 14h7v3h-7z","a"),
    axe:P("M23 5h2v39h-2z","a")+P("M25 9c8 0 13 5 13 11s-5 9-13 8z")+P("M23 12l-8 4 8 5z")+P("M27 13c5 1 8 4 8 7","la"),
    dagger:P("M24 3l4 21h-8z")+P("M17 24h14v3H17z","a")+P("M22 27h4v11h-4z")+P("M24 38l3 3-3 3-3-3z","a")+P("M24 8v14","lk"),
    pistol:P("M7 15h29v8H7z")+P("M36 17h6v4h-6z","k")+P("M9 23h9l-2 15H8z","a")+P("M20 23c0 5 5 5 5 0","l")+P("M10 12h6v3h-6z","a"),
    lance:P("M23 14h2v31h-2z","a")+P("M24 1l5 13H19z")+P("M25 17l13 3-13 5z","a")+P("M24 4v8","lk"),
    claw:P("M14 27h20v14H14z")+P("M16 27L13 5l6 22zM22 27l2-24 3 24zM30 27l5-22-1 22z","a")+P("M14 36h20","lk"),
    chain:P("M20 4h8v24h-8z")+P("M28 5l3 2-3 2 3 2-3 2 3 2-3 2 3 2-3 2 3 2-3 2M20 5l-3 2 3 2-3 2 3 2-3 2 3 2-3 2 3 2-3 2 3 2","la")+P("M15 28h18v4H15z","a")+P("M21 32h6v11h-6z"),
    hammer:P("M9 7h30v13H9z")+P("M9 11h30v2H9zM9 15h30v1.5H9z","k")+P("M22 20h4v24h-4z","a")+C(24,13.5,3.2,"a"),
    great:P("M21 1h6v28l-3 4-3-4z")+P("M9 30h30l-3 4H12z","a")+P("M22 34h4v8h-4z")+C(24,44,2.6,"a")+P("M24 4v22","lk"),
    helm:P("M12 27c0-10 5-18 12-18s12 8 12 18v11H12z")+P("M16 24h16v5H16z","k")+P("M23 3h2v7h-2z","a")+P("M22 29h4v9h-4z","a"),
    shield:P("M24 4l15 5v13c0 10-7 17-15 22-8-5-15-12-15-22V9z")+P("M22 11h4v26h-4zM13 19h22v4H13z","a"),
    cloak:P("M18 6h12l8 37H10z")+C(24,9,3.2,"a")+P("M20 14l-4 28M24 13v30M28 14l4 28","lk"),
    mask:P("M12 9h24v15c0 9-5 16-12 18-7-2-12-9-12-18z")+P("M16 19h6v3.5h-6zM26 19h6v3.5h-6z","k")+P("M24 26v7","lk"),
    gaunt:P("M16 22h16v20H16z")+P("M16 22V10h3.2v12zM20.3 22V6h3.2v16zM24.6 22V6h3.2v16zM28.9 22V10H32v12z")+P("M14 35h20v4H14z","a")+P("M16 27h16","lk"),
    cuirass:P("M12 8l8 3h8l8-3v14l-4 21H16l-4-21z")+P("M17 17l6 4M26 26l6-3M19 31l6 3M27 15l4 3","la")+P("M24 11v32","lk"),
    amulet:P("M11 5c0 13 26 13 26 0","la")+P("M24 16l9 11-9 16-9-16z")+C(24,28,3.6,"a"),
    pauld:P("M5 32c0-13 8-22 19-22s19 9 19 22H31c0-5-2-8-7-8s-7 3-7 8z")+P("M9 30c1-9 7-15 15-15","la")+C(13,28,1.6,"k")+C(35,28,1.6,"k")+C(24,15,1.6,"k"),
    crown:P("M8 34L6 13l9 10 9-16 9 16 9-10-2 21z")+P("M8 36h32v5H8z","a")+C(24,27,2.6,"a")+C(15,29,1.8,"a")+C(33,29,1.8,"a"),
    halo:'<circle class="l" cx="24" cy="24" r="12" style="stroke-width:3.4"/>'+P("M24 1v8M24 39v8M1 24h8M39 24h8M7.7 7.7l5.7 5.7M34.6 34.6l5.7 5.7M40.3 7.7l-5.7 5.7M13.4 34.6l-5.7 5.7","la")+C(24,24,4,"a"),
    cogit:P("M7 7h34v25H7z")+P("M11 11h26v17H11z","k")+P("M14 16h12M14 20h18M14 24h8","la")+P("M20 32h8v6h-8zM13 38h22v3H13z","a"),
    skull:P(SK)+C(19,21,3.6,"k")+C(29,21,3.6,"k")+P("M24 26l-2 4h4z","k")+P("M21 36v-4M24 36v-4M27 36v-4","lk")+P("M35 9l6-6","la")+C(42,3,2,"a"),
    key:'<circle class="l" cx="15" cy="15" r="8" style="stroke-width:4"/>'+P("M20 23l3-3 19 19-3 3-4-4-3 3-3-3 3-3z")+C(15,15,2.4,"a"),
    auspex:P("M12 5h24v38H12z")+C(24,18,8.5,"k")+P("M24 18l6-6","la")+'<circle class="la" cx="24" cy="18" r="4.5"/>'+P("M16 32h6v3h-6zM26 32h6v3h-6zM16 37h16v2H16z","a"),
    lamp:P("M18 18h12l4 21H14z")+P("M20 10h8v8h-8z","a")+P("M18 10c0-8 12-8 12 0","la")+P("M24 22c3.5 4 3.5 9 0 12-3.5-3-3.5-8 0-12z","a")+P("M12 39h24v4H12z"),
    starmap:'<circle class="l" cx="24" cy="24" r="19" style="stroke-width:2.6"/>'+P("M12 18l9 4 5-9 8 11-6 9-11-3z","la")+C(12,18,2.4)+C(21,22,2)+C(26,13,2.6,"a")+C(34,24,2.2)+C(28,33,2.4)+C(17,30,2),
    engine:P("M24 43C10 33 5 25 5 17a9.5 9.5 0 0 1 19-2 9.5 9.5 0 0 1 19 2c0 8-5 16-19 26z")+C(24,22,6.5,"k")+C(24,22,3,"a")+P("M24 12v4M24 28v4M14 22h4M30 22h4","la"),
    compass:'<circle class="l" cx="24" cy="24" r="19" style="stroke-width:3"/>'+P("M24 8l5 16-5 16-5-16z")+P("M24 8l5 16H19z","a")+C(24,24,2,"k"),
    chip:P("M12 12h24v24H12z")+P("M17 5v7M24 5v7M31 5v7M17 36v7M24 36v7M31 36v7M5 17h7M5 24h7M5 31h7M36 17h7M36 24h7M36 31h7","la")+P("M18 18h12v12H18z","a")+P("M21 21h6v6h-6z","k"),
    eyecog:P("M21 2h6v6h-6zM21 40h6v6h-6zM2 21h6v6H2zM40 21h6v6h-6zM7 10l4-4 5 5-4 4zM37 6l4 4-5 5-4-4zM7 38l5-5 4 4-5 5zM36 33l5 5-4 4-5-5z")+'<circle class="l" cx="24" cy="24" r="15" style="stroke-width:3.4"/>'+P("M11 24c5-8 21-8 26 0-5 8-21 8-26 0z","a")+C(24,24,4.2,"k"),
    seal:P("M17 23l-4 21 6-5 3 5 2-19zM31 23l4 21-6-5-3 5-2-19z","a")+C(24,16,12)+C(24,16,6.5,"k")+P("M24 12v8M20 16h8","la"),
    book:P("M6 9h15c3 0 3 3 3 3v29s0-3-3-3H6zM42 9H27c-3 0-3 3-3 3v29s0-3 3-3h15z")+P("M10 16h9M10 21h9M10 26h7M29 16h9M29 21h9M31 26h7","lk")+P("M22 4h4v9l-2-2-2 2z","a"),
    bone:P("M11 9a4.5 4.5 0 0 1 7.5 4.5L34.500 29.500A4.5 4.5 0 1 1 39 37a4.5 4.5 0 1 1-7.500 2.500L15.500 23.500A4.5 4.5 0 1 1 9 16.500 4.500 4.500 0 0 1 11 9z")+P("M19 19l10 10","lk"),
    bell:P("M24 7c8 0 11 8 11 18l4 8H9l4-8c0-10 3-18 11-18z")+P("M21.500 2h5v5h-5z","a")+C(24,38,3.8,"a")+P("M13 27h22","lk"),
    candle:P("M19 21h10v21H19z")+P("M24 3c5.500 6 5.500 11 0 16-5.500-5-5.500-10 0-16z","a")+P("M13 42h22v3H13z")+P("M24 19v3","lk")+P("M19 26c3 2 3 5 0 7","lk"),
    banner:P("M9 3h3v42H9z","a")+P("M12 7h28l-6 10 6 10H12z")+C(22,17,4.5,"a")+P("M8 3h5","la"),
    chalice:P("M11 5h26c0 13-5 19-13 19S11 18 11 5z")+P("M22 24h4v12h-4z")+P("M14 36h20l3 7H11z")+C(24,13,3.4,"a")+P("M11 8h26","lk"),
    censer:P("M24 3L13 22M24 3l11 19M24 3v17","la")+P("M11 22h26c0 11-5 17-13 17s-13-6-13-17z")+P("M15 28h18","lk")+C(24,42,2.5,"a")+P("M19 12c-3-3 2-5 0-8M30 13c3-3-2-5 0-8","la"),
    tear:P("M24 3c8 12 14 20 14 27a14 14 0 0 1-28 0c0-7 6-15 14-27z")+P("M17 30a7 7 0 0 0 7 7","la")+C(29,24,2.2,"a"),
    wings:P("M21 16C12 9 5 10 1 17c5 0 8 2 10 5-3 0-5 1-7 3 6 0 9 3 11 8 2-2 4-3 6-3zM27 16c9-7 16-6 20 1-5 0-8 2-10 5 3 0 5 1 7 3-6 0-9 3-11 8-2-2-4-3-6-3z")+P("M24 6l5 11-5 26-5-26z","a")+C(24,17,2.4,"k"),
    gem:P("M14 12h20l9 11-19 21L5 23z")+P("M14 12l10 32 10-32M5 23h38M14 12l5 11M34 12l-5 11","lk")+P("M19 23h10l-5 12z","a"),
    glyph:'<circle class="l" cx="24" cy="24" r="19" style="stroke-width:2.6"/>'+P("M24 6v36M13 14h22M16 34h16M13 14l-3 8M35 14l3 8","la")+C(24,24,5.5)+C(24,24,2.2,"k"),
    fang:P("M15 5c13 2 20 11 17 38C21 35 13 22 15 5z")+P("M15 5c7 1 12 4 15 9l-13 3c-2-4-2-8-2-12z","a")+P("M21 20c3 6 6 11 9 15","lk"),
    totem:P("M16 3h16v13H16zM12 16h24v12H12zM16 28h16v17H16z")+P("M19 8h4v4h-4zM25 8h4v4h-4zM16 20h5v4h-5zM27 20h5v4h-5zM20 33h8v3h-8z","k")+P("M12 16h24M16 28h16","la"),
    scale:P("M24 3c10 6 17 17 15 29L24 45 9 32C7 20 14 9 24 3z")+P("M24 9v32M15 21c6 4 12 4 18 0M13 29c7 4 15 4 22 0","lk")+P("M24 3c4 3 7 6 9 10l-9 3-9-3c2-4 5-7 9-10z","a"),
    mask2:P("M7 13c11-6 23-6 34 0-1 15-7 25-17 30C14 38 8 28 7 13z")+P("M13 19l9 2-7 5zM35 19l-9 2 7 5z","k")+P("M24 29l3.500 5-3.500 5-3.500-5z","a")+P("M24 9v14","la"),
    cube:P("M24 3l17 9.500v21L24 43 7 33.500v-21z")+P("M7 12.500L24 22l17-9.500M24 22v21","lk")+P("M24 9l8 4.500-8 4.500-8-4.500z","a"),
    staff:P("M23 16h2v29h-2z")+'<circle class="l" cx="24" cy="10" r="7" style="stroke-width:3.4"/>'+C(24,10,3,"a")+P("M17 20h14v3.500H17z","a")+P("M20 44h8","la"),
    crystal:P("M24 1l11 15-11 31-11-31z")+P("M13 16h22M24 1v46","lk")+P("M7 25l5 11-7 4zM41 25l-5 11 7 4z","a")+P("M24 1l5 15h-10z","a"),
    orb:C(24,21,14.500)+'<ellipse class="la" cx="24" cy="21" rx="21" ry="6"/>'+P("M16 39h16l3 6H13z","a")+C(19,16,3.2,"a")+P("M22 35h4v4h-4z"),
    flag:P("M8 3h3v42H8z","a")+P("M11 7h30l-5 5 5 5-6 3 5 5H11z")+P("M17 12l5 9M27 11l3 6","lk")+C(9.500,3,2.2,"a"),
    medal:P("M15 3h18l-5 17h-8z","a")+C(24,32,12)+P("M24 24l2.300 5.300 5.700.400-4.400 3.700 1.400 5.600L24 36l-5 3 1.400-5.600L16 29.700l5.700-.400z","k")+P("M20 3l2 17M28 3l-2 17","lk"),
    tag:P("M14 5h20a4 4 0 0 1 4 4v30a4 4 0 0 1-4 4H14a4 4 0 0 1-4-4V9a4 4 0 0 1 4-4z")+C(24,11.500,2.800,"k")+P("M16 21h16M16 27h16M16 33h10","lk")+P("M24 9c0-6 12-8 16-4","la"),
    horn:P("M5 13c15 0 29 6 35 23l-9 4C27 28 18 22 5 22z")+P("M31 40l9-4 3 5-9 4z","a")+P("M5 13v9","la")+P("M16 15l-2 8M25 19l-4 8","lk"),
    die:P("M13 9h22a4 4 0 0 1 4 4v22a4 4 0 0 1-4 4H13a4 4 0 0 1-4-4V13a4 4 0 0 1 4-4z")+C(17,17,2.600,"k")+C(31,17,2.600,"k")+C(17,31,2.600,"k")+C(31,31,2.600,"k")+C(17,24,2.600,"k")+C(31,24,2.600,"k"),
    hskull:P("M11 19C5 17 2 11 3 4c3 5 6 7 11 8zM37 19c6-2 9-8 8-15-3 5-6 7-11 8z","a")+P("M13 22c0-8 4-13 11-13s11 5 11 13c0 5-2 8-5 10v6H18v-6c-3-2-5-5-5-10z")+C(19.500,22,3.400,"k")+C(28.500,22,3.400,"k")+P("M24 27l-2 4h4z","k")+P("M22 38v-4M26 38v-4","lk"),
    laurel:P("M22 43C9 39 5 27 9 9c2 5 3 6 6 8-3 1-4 3-5 6 3 0 5 1 7 3-3 1-4 3-4 6 3-1 5 0 7 2-2 1-3 3-2 5 2 0 3 1 4 4zM26 43c13-4 17-16 13-34-2 5-3 6-6 8 3 1 4 3 5 6-3 0-5 1-7 3 3 1 4 3 4 6-3-1-5 0-7 2 2 1 3 3 2 5-2 0-3 1-4 4z")+P("M24 18l2 4.300 4.600.400-3.500 3 1.100 4.600L24 27.800l-4.200 2.500 1.100-4.600-3.500-3 4.600-.400z","a"),
    scroll:P("M12 6h24v32H12z")+P("M9 38h30a3.500 3.500 0 0 1 0 7H9a3.500 3.500 0 0 1 0-7zM9 2h30a3.500 3.500 0 0 1 0 7H9a3.500 3.500 0 0 1 0-7z","a")+P("M17 15h14M17 20h14M17 25h9","lk")+P("M36 26c-5 1-7 5-6 12h6z","k"),
    throne:P("M14 3h20v26H14z")+P("M9 28h30v7H9z")+P("M11 35h5v10h-5zM32 35h5v10h-5z")+P("M7 19h7v9H7zM34 19h7v9h-7z","a")+C(24,12,4.200,"a")+P("M14 3l-3-2v8M34 3l3-2v8","la"),
    cup:P("M14 5h20v9c0 9-4 15-10 15S14 23 14 14z")+P("M14 8H7c0 7 3 10 8 11M34 8h7c0 7-3 10-8 11","la")+P("M22 29h4v7h-4z")+P("M14 36h20v7H14z","a")+P("M24 10l1.700 3.600 3.900.400-2.900 2.600.900 3.900L24 18.500l-3.600 2 .900-3.900-2.900-2.600 3.900-.400z","a")
  };
  var uid=0;
  /* desenul unei relicve, cu rama rarității */
  function icon(id,size){
    var r=BY[id];if(!r)return "";var c=CATS[r.c],k="rl"+(++uid),fr;
    if(r.r==="l"){var pts="";for(var i=0;i<16;i++){var a=i*Math.PI/8-Math.PI/2,rr=i%2?24:31;pts+=(32+Math.cos(a)*rr).toFixed(1)+","+(32+Math.sin(a)*rr).toFixed(1)+" "}
      fr='<g class="rl-rays"><polygon points="'+pts+'" fill="url(#'+k+'g)" stroke="#f6d98a" stroke-width="1.4"/></g><circle cx="32" cy="32" r="22.500" fill="#1a1408" stroke="#f6d98a" stroke-width="1.6"/>'}
    else if(r.r==="r")fr='<path d="M20 3h24l17 17v24L44 61H20L3 44V20z" fill="url(#'+k+'g)" stroke="#a9c8e8" stroke-width="1.6"/><path d="M21.500 7h21L57 21.500v21L42.500 57h-21L7 42.500v-21z" fill="none" stroke="#a9c8e8" stroke-opacity=".35"/>';
    else fr='<circle cx="32" cy="32" r="29" fill="url(#'+k+'g)" stroke="#9a7b4a" stroke-width="1.6"/><circle cx="32" cy="32" r="25.500" fill="none" stroke="#9a7b4a" stroke-opacity=".4"/>';
    var g0=r.r==="l"?"#7a5a16":r.r==="r"?"#22364c":"#2c241a",g1=r.r==="l"?"#2b1f08":r.r==="r"?"#0f1822":"#14110d",sc=r.r==="l"?.72:.82,off=(64-48*sc)/2;
    return '<svg class="rl-ic rl-'+r.r+'" viewBox="0 0 64 64" width="'+(size||56)+'" height="'+(size||56)+'" role="img" aria-label="'+esc(r.n)+'" style="--m:'+c[1]+';--a:'+c[2]+'"><defs><radialGradient id="'+k+'g" cx="50%" cy="38%" r="70%"><stop offset="0" stop-color="'+g0+'"/><stop offset="1" stop-color="'+g1+'"/></radialGradient></defs>'+fr+'<g class="rl-g" transform="translate('+off+' '+off+') scale('+sc+')">'+(G[r.g]||"")+'</g></svg>';
  }
  function date(t){if(!t)return "";var d=new Date(t);return String(d.getDate()).padStart(2,"0")+"."+String(d.getMonth()+1).padStart(2,"0")+"."+d.getFullYear()}
  function fxOf(st,id){var f=st&&st.relFx;return f&&f.on&&f.t&&f.t[id]?String(f.t[id]):""}
  /* cartonașul unei relicve; o = {id,u,t,sys,how} */
  function card(o,st,i){
    var r=BY[o.id];if(!r)return "";var S=o.sys&&window.JHS&&JHS.BY[o.sys],fx=fxOf(st,o.id);
    return '<article class="rl-card rl-'+r.r+'" style="--i:'+(i||0)+'">'+icon(o.id,64)+'<div class="rl-tx"><small><span class="rl-rar">'+RAR[r.r]+'</span> · <span>'+CATS[r.c][0]+'</span></small><b>'+esc(r.n)+'</b><p>'+esc(r.l)+'</p>'
      +(fx?'<p class="rl-fx"><span>Efect</span> '+esc(fx)+'</p>':'')
      +(o.t?'<em><span>'+(HOW[o.how]||"Relicvă")+'</span>'+(S?' · '+esc(S.n):'')+' · '+date(o.t)+'</em>':'')+'</div></article>';
  }
  /* Relicvarul unui jucător: doar relicvele lui + câte are din toate. opts: {st, self, compact} */
  function invHtml(R,u,opts){
    opts=opts||{};var L=((R&&R.relics)||[]).filter(function(o){return o.u===u}).sort(function(a,b){return b.t-a.t}),n=L.length,tot=CAT.length;
    var head='<div class="rl-head"><b>Relicvar</b><span class="rl-cnt"><b>'+n+'</b> din '+tot+'</span></div>';
    if(!R)return '<section class="rl-inv">'+head+'<p class="sub">Cogitatorul adună arhivele…</p></section>';
    if(opts.compact)return '<section class="rl-inv compact">'+head+(n?'<div class="rl-strip">'+L.slice(0,8).map(function(o,i){var r=BY[o.id];return '<span class="rl-chip rl-'+r.r+'" style="--i:'+i+'" title="'+esc(r.n)+'">'+icon(o.id,40)+'<small>'+esc(r.n)+'</small></span>'}).join("")+(n>8?'<span class="rl-more">+'+(n-8)+'</span>':'')+'</div>':'<p class="pp-none">Nicio relicvă capturată încă.</p>')+'</section>';
    return '<section class="rl-inv">'+head+(n?'<div class="rl-grid">'+L.map(function(o,i){return card(o,opts.st,i)}).join("")+'</div>'
      :'<p class="empty">'+(opts.self?'Nu ai capturat încă nicio relicvă. Relicvele apar pe harta Sectorului, odată cu evenimentele.':'Nicio relicvă capturată încă.')+'</p>')
      +(opts.self?'<p class="legend">O relicvă capturată rămâne a ta pentru totdeauna. <a href="sector.html">Vezi harta Sectorului →</a></p>':'')+'</section>';
  }
  return {CAT:CAT,BY:BY,CATS:CATS,RAR:RAR,HOW:HOW,icon:icon,card:card,invHtml:invHtml,fxOf:fxOf,date:date};
})();
