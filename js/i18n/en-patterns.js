/* EN — texte compuse. JH_EN_RX: șir întreg; JH_EN_RXI: în interiorul textului, după dicționar */
JH_EN_RX([
  [/^Salvat. Ceilalți te văd acum ca „(.+)”.$/, "Saved. Others now see you as “$1”."],
  [/^Runda (\d+) din (\d+)$/i, "Round $1 of $2"],
  [/^Runda (\d+)$/i, "Round $1"],
  [/^Tura (\d+)$/i, "Turn $1"],
  [/^Faza (\d+)$/i, "Phase $1"],
  [/^Masa (\d+)$/i, "Table $1"],
  [/^(.+) câștigă bătălia\.$/, "$1 wins the battle."],
  [/^▶ Tura lui (.+)$/, "▶ $1's turn"],
  [/^Niciun meci în faza (\d+), runda (\d+)\.$/, "No matches in phase $1, round $2."],
  [/^Niciun meci în faza (\d+)\.$/, "No matches in phase $1."],
  [/^(.+) a tras (\d+) cărți$/, "$1 drew $2 cards"],
  [/^(.+) a tras 1 carte$/, "$1 drew 1 card"],
  [/^BINE AI VENIT, (.+)$/, "WELCOME, $1"],
  [/^⇄ Schimbă pe (.+)$/, "⇄ Switch to $1"],
  [/^Username sau parolă greșită\. \((.+)\)$/, "Wrong username or password. ($1)"],
  [/^▲ (.+) \+(\d+) VP · Masa (\d+)$/, "▲ $1 +$2 VP · Table $3"],
  [/^⚔ Masa (\d+): (.+) a început$/, "⚔ Table $1: $2 has started"],
  [/^✓ Masa (\d+) încheiată: remiză (.+)$/, "✓ Table $1 finished: draw $2"],
  [/^✓ Masa (\d+) încheiată: (.+) câștigă (.+)$/, "✓ Table $1 finished: $2 wins $3"],
  [/^⚔ (.+) a folosit (.+)$/, "⚔ $1 used $2"],
  [/^⏳ (\d+) minute rămase în rundă$/, "⏳ $1 minutes left in the round"],
  [/^Offline · (\d+) în așteptare$/, "Offline · $1 pending"],
  [/^Invitație de la (.+)$/, "Invitation from $1"],
  [/^(Amical|Turneu|Combat Patrol|Dominatus) · deschide ca să accepți$/, function(m,k){return window.JH_t(k)+" · open to accept"}],
  [/^(Amical|Turneu|Combat Patrol|Dominatus) · (.+) vs (.+)$/, function(m,k,a,b){return window.JH_t(k)+" · "+a+" vs "+b}],
  [/^(\d+)–(\d+) · (Amical|Turneu|Combat Patrol|Dominatus)$/, function(m,a,b,k){return a+"–"+b+" · "+window.JH_t(k)}],
  [/^(.+) a acceptat invitația$/, "$1 accepted your invitation"],
  [/^(.+) a refuzat invitația$/, "$1 declined your invitation"],
  [/^(.+) vs (.+) · Runda (\d+)$/, "$1 vs $2 · Round $3"],
  [/^(.+) a propus scorul final$/, "$1 proposed the final score"],
  [/^Remiză cu (.+)$/, "Draw with $1"],
  [/^Ai câștigat vs (.+)$/, "You won vs $1"],
  [/^Ai pierdut vs (.+)$/, "You lost vs $1"],
  [/^Runda (\d+) a început$/, "Round $1 has started"],
  [/^Turneul (.*) s-a încheiat$/, "Tournament $1 has ended"],
  [/^Câștigă (.+)$/, "Winner: $1"],
  [/^acum (\d+) min$/, "$1 min ago"],
  [/^acum (\d+) h$/, "$1 h ago"],
  [/^până la (\d+), fiecare pe altă unitate$/, "up to $1, each on a different unit"],
  [/^Ce fac cărțile din colecția ta \((\d+)\)$/, "What the cards in your collection do ($1)"],
  [/^Se așteaptă alegerile lui (.+)\.$/, "Waiting for $1's choices."],
  [/^Adversar: (.+)$/, "Opponent: $1"],
  [/^(.*)· alege încă$/, "$1· still choosing"],
  [/^(.*)· ✓ salvat$/, "$1· ✓ saved"],
  [/^(\d+) reguli găsite · (\d+) fișe$/, "$1 rules found · $2 cards"],
  [/^(.+) · (\d+) unități( · .+)?$/, function(m,a,n,b){return a+" · "+n+(n==="1"?" unit":" units")+(b||"")}],
  [/^(\d+) patrule · ✓ = verificat cu sursa oficială · ☆ pune patrula ta prima în listă$/, "$1 patrols · ✓ = checked against the official source · ☆ puts your patrol at the top of the list"],
  [/^·\s*(\d+%) victorii în (\d+) meciuri$/, "· $1 wins in $2 matches"],
  [/^Forma \(ultimele (\d+), cel mai recent primul\)$/, "Form (last $1, most recent first)"],
  [/^Sursă: Warhammer 40,000 Core Rules · (.+)\. Rezumat explicativ; textul oficial are prioritate\.$/, "Source: Warhammer 40,000 Core Rules · $1. Explanatory summary; the official text takes precedence."],
  [/^(Bazele|Atac|Fazele turei|Teren & obiective|Stratageme & acțiuni|Avansat|Abilități|Meme Protocols) · (.+)$/, function(m,c,r){return window.JH_t(c)+" · "+r}]
]);
JH_EN_RXI([
  [/(\d+) din (\d+)/g, "$1 of $2"],
  [/\bMasa (\d+)/g, "Table $1"],
  [/\bRunda (\d+)/g, "Round $1"],
  [/\bTura (\d+)/g, "Turn $1"],
  [/\bFaza (\d+)/g, "Phase $1"],
  [/^Mărește /, "Enlarge "],
  [/, mai jos.$/, ", below."],
  [/, folosit (\d+)/g, ", spent $1"],
  [/ · timp jucat /g, " · time played "],
  [/ · timp /g, " · time "],
  [/(?<![\p{L}])Primar (\d+)/gu, "Primary $1"],
  [/(?<![\p{L}])Secundar (\d+)/gu, "Secondary $1"],
  [/CP câștigat (\d+)/g, "CP gained $1"],
  [/\bZar D6\b/g, "D6 roll"],
  [/(?<![\p{L}])SAU(?![\p{L}])/gu, "OR"],
  [/(?<![\p{L}])sau(?![\p{L}])/gu, "or"],
  [/(?<![\p{L}])și(?![\p{L}])/gu, "and"],
  [/\bupgrade-uri\b/g, "upgrades"],
  [/Cărți disponibile:/g, "Available cards:"],
  [/\(fără home\)/g, "(excluding home)"],
  [/(?<![\p{L}])fără(?![\p{L}])/gu, "without"],
  [/ \/ obiectiv(?![\p{L}])/gu, " / objective"],
  [/ · cumulativ(?![\p{L}])/gu, " · cumulative"],
  [/ cu banner(?![\p{L}])/gu, " with banner"],
  [/ stratageme(?![\p{L}])/gu, " stratagems"],
  [/Folosește −(\d+) CP/g, "Use −$1 CP"],
  [/mai multe objectives decât adversarul/g, "more objectives than the opponent"],
  [/home-ul adversarului/g, "the opponent's home"],
  [/ e consecrated\b/g, " is consecrated"],
  [/(?<![\p{L}])controlezi(?![\p{L}])/gu, "you control"],
  [/(?<![\p{L}])Controlezi(?![\p{L}])/gu, "You control"]
]);
/* v43: Sector, Codex, ELO, onoruri, analiza cogitatorului, Meciul lunii, bătălii cu mai mulți jucători, mentor */
(function(){
  var LUNI={ianuarie:"January",februarie:"February",martie:"March",aprilie:"April",mai:"May",iunie:"June",iulie:"July",august:"August",septembrie:"September",octombrie:"October",noiembrie:"November",decembrie:"December"};
  function mo(s){return s.replace(/^(\S+)/,function(w){return LUNI[w]||w})}
  var ROLE={Atacator:"Attacker",Defender:"Defender"},ORD={primul:"first","al doilea":"second"};
  JH_EN_RX([
    [/^Pagina (\d+) \/ (\d+)$/, "Page $1 / $2"],
    [/^· (\d+)V (\d+)E (\d+)Î · (\d+) (sistem|sisteme)$/, function(_,w,d,l,n){return "· "+w+"W "+d+"D "+l+"L · "+n+(n==="1"?" system":" systems")}],
    [/^(\d+) (sistem|sisteme)$/, function(_,n){return n+(n==="1"?" system":" systems")}],
    [/^domină cu (\d+) (sistem|sisteme)$/, function(_,n){return "dominates with "+n+(n==="1"?" system":" systems")}],
    [/^Sezonul (\d+) · (\d+) din (\d+) sisteme cucerite$/, "Season $1 · $2 of $3 systems conquered"],
    [/^Sezonul (\d+) · (\d+) \/ (\d+) sisteme cucerite$/, "Season $1 · $2 / $3 systems conquered"],
    [/^Sezonul (\d+)$/, "Season $1"],
    [/^👑 (.+) · (\d+) sisteme$/, "👑 $1 · $2 systems"],
    [/^(.+), stăpânit de (.+)$/, "$1, held by $2"],
    [/^Heraldica (.+)$/, "$1's heraldry"],
    [/^din (azi|ieri|acum (\d+) zile)$/, function(_,a,n){return a==="azi"?"since today":a==="ieri"?"since yesterday":"for "+n+" days"}],
    [/^acum (\d+) zile$/, "$1 days ago"],
    [/^azi$/, "today"],[/^ieri$/, "yesterday"],
    [/^Meciuri ignorate: (\d+)$/, "Ignored matches: $1"],
    [/^Modificări manuale: (\d+)$/, "Manual changes: $1"],
    [/^🔄 Pornește sezonul (\d+)$/, "🔄 Start season $1"],
    [/^Toate sistemele devin libere; clasamentul sezonului (\d+) se păstrează în „Sezoanele trecute”\. Meciurile vechi rămân în ELO și statistici\.$/, "All systems become free; the standings of season $1 are kept under “Past seasons”. Old matches stay in ELO and statistics."],
    [/^Bătălie 2 contra 2: câștigă echipa (\S+) \((.+)\)\.$/, "2 vs 2 battle: team $1 wins ($2)."],
    [/^Încheiată · câștigă echipa (\S+)$/, "Finished · team $1 wins"],
    [/^Încheiată · câștigă (.+)$/, "Finished · $1 wins"],
    [/^Încheiată · remiză$/, "Finished · draw"],
    [/^Votează meciul lunii (\S+ \d{4})$/, function(_,m){return "Vote for the match of the month: "+mo(m)}],
    [/^Votul e deschis toată luna (\S+ \d{4})\. Poți să-l schimbi oricând\.$/, function(_,m){return "Voting is open all of "+mo(m)+". You can change it any time."}],
    [/^⭐ Meciul lunii · (\S+ \d{4})$/, function(_,m){return "⭐ Match of the month · "+mo(m)}],
    [/^Meciul lunii (\S+ \d{4}):$/, function(_,m){return "Match of the month "+mo(m)+":"}],
    [/^🏆 Meciul lunii (\S+ \d{4})$/, function(_,m){return "🏆 Match of the month "+mo(m)}],
    [/^Ratingul pornește de la 1200 și se schimbă după fiecare meci încheiat: câștigi mai mult când bați pe cineva mai bun\. Victoria cu sub 35% șanse e o surpriză \(\+25%\)\. Cine îl învinge pe liderul clasamentului încasează recompensa \(\+(\d+)\)\. Cifra mică: schimbarea din ultimele 5 meciuri\.$/, "Rating starts at 1200 and changes after every finished match: you gain more when you beat someone stronger. A win with under 35% odds is an upset (+25%). Whoever beats the leaderboard leader claims the bounty (+$1). Small number: change over the last 5 matches."],
    [/^Locul (\d+) din (\d+)$/, "Place $1 of $2"],
    [/^Locul (\d+) din (\d+) · 🎯 ai recompensă pe cap$/, "Place $1 of $2 · 🎯 you have a bounty on your head"],
    [/^Cel mai bun: (\d+)$/, "Best: $1"],
    [/^Ca (Atacator|Defender) ai (\d+)% victorii, ca (Atacator|Defender) doar (\d+)%\.$/, function(_,a,x,b,y){return "As "+ROLE[a]+" you win "+x+"%, as "+ROLE[b]+" only "+y+"%."}],
    [/^Cu (.+) ai cele mai bune rezultate: (\d+)% victorii din (\d+) meciuri\.$/, "With $1 you get your best results: $2% wins out of $3 matches."],
    [/^Câștigi (\d+)% din meciuri când joci (primul|al doilea), față de (\d+)% (primul|al doilea)\.$/, function(_,a,p,b,q){return "You win "+a+"% of matches when you go "+ORD[p]+", compared to "+b+"% going "+ORD[q]+"."}],
    [/^(.+) te-a învins de (\d+) ori din (\d+) meciuri\.$/, "$1 has beaten you $2 times out of $3 matches."],
    [/^Când pierzi, pierzi la doar ([\d.]+) VP în medie: meciuri strânse\.$/, "When you lose, you lose by only $1 VP on average: close matches."],
    [/^Victoriile tale sunt categorice: \+([\d.]+) VP în medie\.$/, "Your wins are decisive: +$1 VP on average."],
    [/^În rundele 4–5 pierzi în medie ([\d.]+) VP față de adversari\.$/, "In rounds 4–5 you lose $1 VP on average against your opponents."],
    [/^În rundele 4–5 câștigi în medie ([\d.]+) VP în plus față de adversari\.$/, "In rounds 4–5 you gain $1 VP more than your opponents on average."],
    [/^Cogitatorul are nevoie de cel puțin 3 bătălii încheiate ca să tragă concluzii \(acum: (\d+)\)\.$/, "The cogitator needs at least 3 finished battles to draw conclusions (now: $1)."],
    [/^Stilul tău e echilibrat: cogitatorul nu găsește încă tipare clare în cele (\d+) bătălii\.$/, "Your style is balanced: the cogitator can't find clear patterns yet in your $1 battles."],
    [/^Culorile și simbolurile tradiționale ale armatei (.+)\. Apar lângă numele tău în meciuri, în clasament, pe TV și în Codex\.$/, "The traditional colours and symbols of the $1 army. They appear next to your name in matches, in the standings, on the TV and in the Codex."],
    [/^(.+) · (\d+) (bătălie|bătălii)$/, function(_,n,k){return n+" · "+k+(k==="1"?" battle":" battles")}],
    [/^(✓ )?(\d+)\/3 bătălii$/, "$1$2/3 battles"],
    [/^(\d+) (bătălie|bătălii)$/, function(_,k){return k+(k==="1"?" battle":" battles")}],
    [/^(\d+) (meci|meciuri)$/, function(_,k){return k+(k==="1"?" match":" matches")}],
    [/^Runda (\d+)\/5$/, "Round $1/5"],
    [/^ELO (\d+) · șansele tale (\d+)%$/, "ELO $1 · your odds $2%"]
  ]);
})();
JH_EN_RX([[/^✠ (.+) ✠$/, function(m,n){return n==="Sectorul JoiHammer"?"✠ The JoiHammer Sector ✠":m}]]);

/* v44: dashboard admin */
JH_EN_RX([
  [/^(\d+) admini$/, "$1 admins"],
  [/^(\d+) (jucători|admini)$/, function(_,n,w){return n+(w==="admini"?" admins":" players")}],
  [/^În desfășurare de (\d+) zile$/, "In progress for $1 days"],
  [/^Invitație fără răspuns de (\d+) zile$/, "Invitation unanswered for $1 days"],
  [/^(\d+) din (\d+) meciuri$/, "$1 of $2 matches"],
  [/^🗑 Șterge selecția \((\d+)\)$/, "🗑 Delete selection ($1)"],
  [/^Arată mai multe \((\d+)\)$/, "Show more ($1)"],
  [/^acum (\d+) min$/, "$1 min ago"],[/^acum (\d+) h$/, "$1 h ago"],
  [/^Ștergi definitiv (\d+) meciuri\?$/, "Permanently delete $1 matches?"],
  [/^Meciul e încheiat: dispare și din ELO, onoruri, Sector și Codex\.$/, "The match is finished: it also disappears from ELO, honours, the Sector and the Codex."],
  [/^(\d+) dintre ele sunt încheiate: dispar și din ELO, onoruri, Sector și Codex\.$/, "$1 of them are finished: they also disappear from ELO, honours, the Sector and the Codex."],
  [/^(\d+) meciuri șterse\.$/, "$1 matches deleted."],
  [/^Ștergi turneul „(.+)” și toate cele (\d+) meciuri ale lui\?$/, "Delete the tournament “$1” and all its $2 matches?"],
  [/^Resetezi toate voturile pentru Meciul lunii (.+)\?$/, "Reset all votes for the Match of the month $1?"],
  [/^Face parte din turneul „(.+)”\. Șterge turneul din tab-ul Competiții\.$/, "It belongs to the tournament “$1”. Delete the tournament from the Competitions tab."],
  [/^Parola nouă pentru (.+) \(minim 6 caractere\):$/, "New password for $1 (at least 6 characters):"],
  [/^(\d+) (vot|voturi)$/, function(_,n){return n+(n==="1"?" vote":" votes")}],
  [/^Versiunea aplicației: (.+)$/, "App version: $1"]
]);
JH_EN_RX([
  [/^(\d+) deschis$/, "$1 open"],[/^(\d+) deschise$/, "$1 open"],
  [/^ultimul: acum (\d+) zile$/, "last: $1 days ago"],[/^ultimul: acum (\d+) h$/, "last: $1 h ago"],[/^ultimul: acum (\d+) min$/, "last: $1 min ago"],[/^ultimul: ieri$/, "last: yesterday"],
  [/^mentor: (.+)$/, "mentor: $1"],[/^ELO (\d+)$/, "ELO $1"],[/^faza: (.+)$/, "phase: $1"],[/^conduce: (.+)$/, "leading: $1"]
]);
/* v44: undo în meci */
JH_EN_RX([
  [/^⏭ Tura lui (.+) s-a încheiat$/, "⏭ $1’s turn ended"],[/^făcută de (.+)$/, "by $1"],
  [/^([+−-]?\d+) VP primar$/, "$1 Primary VP"],[/^([+−-]?\d+) VP secundar$/, "$1 Secondary VP"],
  [/^Scoți doar această acțiune a lui (.+)\?$/, "Remove only this action of $1?"],
  [/^Întorci (.+) la momentul dinainte de:$/, "Rewind $1 to just before:"],
  [/^Se anulează și cele (\d+) acțiuni ale lui de după:$/, "This also undoes their $1 later actions:"],
  [/^Întorci meciul la momentul dinainte de sfârșitul turei din Runda (\d+)\?$/, "Rewind the match to just before the end of turn in Round $1?"],
  [/^Se anulează toate acțiunile ambilor jucători făcute după acel moment, iar meciul revine la tura respectivă\.$/, "All actions of both players after that moment are undone and the match goes back to that turn."]
]);

/* v44: sweep de traduceri */
JH_EN_RX([
  [/^(.+) · deschide ca să accepți$/, function(_,k){return (window.JH_t?JH_t(k):k)+" · open it to accept"}],
  [/^⏳ (\d+) minute rămase în rundă$/, "⏳ $1 minutes left in the round"],
  [/^Niciun meci în faza (.+?)(?:, runda (.+))?\.$/, function(_,f,r){return "No matches in phase "+f+(r?", round "+r:"")+"."}],
  [/^Raport trimis \((.+)\) · așteaptă validarea Warmaster-ului\.$/, "Report sent ($1) · awaiting the Warmaster's validation."],
  [/^Se așteaptă alegerile lui (.+)\.$/, "Waiting for $1's choices."],
  [/^(\S+) victorii în (\d+) meciuri$/, "$1 wins in $2 matches"],
  [/^Turneul „(.+)” a fost creat – înscrierea e deschisă\.$/, "Tournament “$1” created – registration is open."],
  [/^Turneul „(.+)” a fost creat\.$/, "Tournament “$1” created."],
  [/^Turneul (.+) a început$/, "Tournament $1 has started"],[/^Turneul (.+) s-a încheiat$/, "Tournament $1 has ended"],[/^Câștigă (.+)$/, "$1 wins"],
  [/^acum (\d+) minute$/, "$1 minutes ago"],[/^acum (\d+) ore$/, "$1 hours ago"],[/^acum 1 oră$/, "1 hour ago"],[/^acum (\d+) zi$/, "$1 day ago"],[/^acum (\d+) zile$/, "$1 days ago"],
  [/^Egalitate (.+)\. (.+) trece mai departe\? OK = (.+), Anulează = (.+)$/, "Tie $1. Does $2 go through? OK = $3, Cancel = $4"],
  [/^Ștergi definitiv campania „(.+)”\?$/, "Permanently delete the campaign “$1”?"],
  [/^Se șterg și: (\d+) meciuri \((\d+) în desfășurare, (\d+) încheiate\), rapoartele, recompensele, upgrade-urile alese și legăturile participanților\.$/, "This also deletes: $1 matches ($2 in progress, $3 finished), the reports, rewards, chosen upgrades and the participants' links."],
  [/^Nu am putut șterge meciurile: (.+)$/, "Couldn't delete the matches: $1"],
  [/^(\d+) patrule · ✓ = verificat cu sursa oficială · ☆ pune patrula ta prima în listă$/, "$1 patrols · ✓ = checked against the official source · ☆ puts your patrol first in the list"],
  [/^(\d+) meciuri eligibile în filtru · (\d+) patrule\.$/, "$1 eligible matches in the filter · $2 patrols."],
  [/^(\d+) meciuri eligibile în filtru · (\d+) facțiuni · (\d+) combinații facțiune\/detachment\.$/, "$1 eligible matches in the filter · $2 factions · $3 faction/detachment combinations."],
  [/^Pagina (\d+) \/ (\d+)$/, "Page $1 / $2"],
  [/^(.+) a tras (\d+) (carte|cărți)$/, function(_,n,c){return n+" drew "+c+(c==="1"?" card":" cards")}],
  [/^BINE AI VENIT, (.+)$/, "WELCOME, $1"],
  [/^Culorile și simbolurile tradiționale ale armatei (.+)\. Apar lângă numele tău în meciuri, în clasament, pe TV și în Codex\.$/, "The traditional colours and symbols of the $1 army. They appear next to your name in matches, the leaderboard, on TV and in the Codex."],
  [/^Salvat\. Ceilalți te văd acum ca „(.+)”\.$/, "Saved. Others now see you as “$1”."],
  [/^(\d+) reguli găsite · (\d+) fișe$/, "$1 rules found · $2 entries"],
  [/^până la (\d+), fiecare pe altă unitate$/, "up to $1, each on a different unit"],
  [/^Ce fac cărțile din colecția ta \((\d+)\)$/, "What the cards in your collection do ($1)"],
  [/^· Primar (\d+) · Secundar (\d+) · CP câștigat (\d+), folosit (\d+)(?: · timp jucat (.+))?$/, function(_,p,s,g,u,t){return "· Primary "+p+" · Secondary "+s+" · CP gained "+g+", spent "+u+(t?" · time played "+t:"")}],
  [/^Sursă: Warhammer 40,000 Core Rules · (.+)\. Rezumat explicativ; textul oficial are prioritate\.$/, "Source: Warhammer 40,000 Core Rules · $1. Explanatory summary; the official text takes precedence."]
]);
JH_EN_RX([[/^acum (\d{3,4})$/, "now $1"],[/^acum$/, "just now"],[/^Activitate recentă$/, "Recent activity"]]);
JH_EN_RX([[/^Casa ([A-Z][\w']+)$/, "House $1"],[/^(.+) · (Plin|Despicat|Sfertuit|Diagonal|Chevron|Carouri)$/, function(_,a,b){var T={Plin:"Plain",Despicat:"Per pale",Sfertuit:"Quartered",Diagonal:"Per bend",Chevron:"Chevron",Carouri:"Checky"};return (window.JH_t?JH_t(a):a)+" · "+T[b]}]]);
JH_EN_RX([[/^din Runda (\d)$/, "from Round $1"],[/^Rundele (\d)–(\d)$/, "Rounds $1–$2"]]);
JH_EN_RX([[/^Când e trasă: dacă «(.+)» e activă, poți trage o carte nouă și amesteca aceasta înapoi în pachet\.$/, "When drawn: if «$1» is active, you can draw a new card and shuffle this one back into the deck."],
[/^Când e trasă: în runda 1 poți trage o carte nouă și amesteca aceasta înapoi în pachet\.$/, "When drawn: in round 1 you can draw a new card and shuffle this one back into the deck."],
[/^Când e trasă: o poți arunca și trage alta dacă – (.+)$/, function(_,q){return "When drawn: you can discard it and draw another if – "+(window.JH_t?JH_t(q):q)}]]);

/* v46 */
JH_EN_RX([
  [/^(\d+) victorie$/, "$1 win"],[/^(\d+) victorii$/, "$1 wins"],
  [/^(\d+) remiză$/, "$1 draw"],[/^(\d+) remize$/, "$1 draws"],
  [/^(\d+) înfrângere$/, "$1 loss"],[/^(\d+) înfrângeri$/, "$1 losses"],
  [/^(\d+) onoare$/, "$1 honour"],[/^(\d+) onoruri$/, "$1 honours"],
  [/^(\d+)V · (\d+)E · (\d+)Î$/, "$1W · $2D · $3L"],
  [/^(.+ · )?3–4 jucători · (\d\d\.\d\d\.\d{4})$/, function(m,a,d){return (a||"")+"3–4 players · "+d}],
  [/^(\d+) invitații$/, "$1 invitations"],
  [/^vs (.+) · Masa (\d+)$/, "vs $1 · Table $2"],
  [/^Mai ai (\d+) meci în desfășurare, mai jos\.$/, "You have $1 more match in progress, below."],
  [/^Mai ai (\d+) meciuri în desfășurare, mai jos\.$/, "You have $1 more matches in progress, below."]
]);

/* v47 */
JH_EN_RX([
  [/^din (\d+)$/, "of $1"],
  [/^din (\d+)\. O relicvă are un singur stăpân, pentru totdeauna\.$/, "of $1. A relic has a single owner, forever."],
  [/^Evenimente anulate: (\d+)$/, "Cancelled events: $1"],
  [/^Scrie efectele \((\d+) completate din (\d+)\)$/, "Write the effects ($1 of $2 filled in)"],
  [/^Runda (\d+) \/ 5$/, "Round $1 / 5"],
  [/^și încă (\d+)$/, "and $1 more"],
  [/^(\d+) victorii din (\d+)$/, "$1 wins out of $2"],
  [/^(.+) · Sezonul (\d+)$/, "$1 · Season $2"]
]);
