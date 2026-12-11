var sec,ADMINS=[];
/* asAdmin: cont de admin suplimentar (arbitru). Nu primește profil de jucător; dreptul de admin vine din admins/{email}.
   La resetarea parolei se creează un cont Firebase nou (email cu .v+1), deci documentul admins se mută pe emailul nou. */
async function makeAccount(u,p,reset,asAdmin){
  var db=App.db,d=await db.collection("logins").doc(u).get(),old=d.exists?d.data():null,v=old?(old.v||1)+1:1;
  if(old&&!reset)throw {message:"Userul există deja. Folosește „Resetează parola”."};
  if(old)asAdmin=!!old.admin;
  if(!old&&asAdmin){var pd=await db.collection("players").doc(u).get();if(pd.exists)throw {message:"Există deja un jucător cu acest nume. Alege alt username pentru admin."}}
  if(!sec)sec=firebase.initializeApp(CFG,"sec");
  var email=u+"."+v+DOM,sa=sec.auth();
  await sa.createUserWithEmailAndPassword(email,p);await sa.signOut();
  if(asAdmin){
    await db.collection("admins").doc(email).set({u:u});
    if(old&&old.email&&old.email!==email)await db.collection("admins").doc(old.email).delete();
    await db.collection("logins").doc(u).set({email:email,v:v,admin:true});
  }else{
    await db.collection("logins").doc(u).set({email:email,v:v});
    if(!old)await db.collection("players").doc(u).set({army:"",det:"",fd:FDS[0]});
  }
}
async function removeAdmin(u){
  if(u===App.me){alert("Nu îți poți șterge propriul cont de admin.");return}
  if(!confirm("Ștergi adminul "+u+"? Nu se va mai putea loga și pierde drepturile de admin."))return;
  try{
    /* emailul se citește proaspăt: după o resetare de parolă lista din pagină poate avea emailul vechi */
    var d=await App.db.collection("logins").doc(u).get(),email=d.exists?(d.data()||{}).email:"";
    var b=App.db.batch();
    if(email)b.delete(App.db.collection("admins").doc(email));
    b.delete(App.db.collection("logins").doc(u));
    await b.commit();
    $("amsg").textContent="Adminul "+u+" a fost șters.";
    loadAdmins();
  }catch(e){alert(nice(e))}
}
async function removeUser(p){
  var db=App.db,mq=db.collection("matches"),docs={};
  try{
    var s1=await mq.where("a","==",p).get(),s2=await mq.where("b","==",p).get();
    [s1,s2].forEach(function(s){s.docs.forEach(function(d){docs[d.id]=d})});
    var open=Object.keys(docs).filter(function(id){return ["invited","active","confirm"].indexOf(docs[id].data().status)>=0});
    var tw=open.filter(function(id){return docs[id].data().type==="tournament"&&docs[id].data().status!=="invited"}).length;
    if(!confirm("Ștergi jucătorul "+p+"? Nu se va mai putea loga.\n\nSe închid automat "+open.length+" meciuri deschise: meciurile de turneu ("+tw+") se dau câștigate adversarului (neprezentare), restul se anulează. Scorurile deja încheiate rămân."))return;
    var tids={},ops=[];
    open.forEach(function(id){
      var m=docs[id].data(),ref=mq.doc(id);
      if(m.status!=="invited"&&m.type==="tournament"){ops.push({type:"update",ref:ref,data:{status:"done",winner:m.a===p?"b":"a",wo:true,pw:null,pBy:null}});if(m.tid)tids[m.tid]=1}
      else ops.push({type:"update",ref:ref,data:{status:"cancelled"}});
    });
    var ts=await db.collection("tournaments").get();
    ts.docs.forEach(function(d){var t=d.data();if(t.status!=="done"&&t.players.indexOf(p)>=0){ops.push({type:"update",ref:d.ref,data:{out:firebase.firestore.FieldValue.arrayUnion(p)}});tids[d.id]=1}});
    ops.push({type:"delete",ref:db.collection("logins").doc(p)});
    ops.push({type:"delete",ref:db.collection("players").doc(p)});
    while(ops.length){
      var batch=db.batch(),part=ops.splice(0,400);
      part.forEach(function(op){if(op.type==="delete")batch.delete(op.ref);else batch.update(op.ref,op.data)});
      await batch.commit();
    }
    for(var tid in tids){try{await Tourney.tryAdvance(tid)}catch(e){fail(e)}}
    $("amsg").textContent="Jucătorul "+p+" a fost șters; "+open.length+" meciuri închise.";
  }catch(e){alert(nice(e))}
}
async function loadAdmins(){
  try{
    var s=await App.db.collection("logins").where("admin","==",true).get();
    ADMINS=s.docs.map(function(d){return {u:d.id,email:(d.data()||{}).email||""}}).sort(function(a,b){return a.u<b.u?-1:1});
  }catch(e){ADMINS=[];failAt("logins — lista adminilor",e)}
  drawAdmins();
}
function drawAdmins(){
  var h='<div class="pl"><div style="flex:1"><b>admin</b><small>Contul principal (nu se poate șterge)</small></div></div>';
  h+=ADMINS.map(function(a){
    return '<div class="pl"><div style="flex:1"><b>'+esc(a.u)+'</b><small>'+(a.u===App.me?'Tu':'Admin')+'</small></div><div class="row"><button class="ghost sm" data-act="rpw" data-p="'+esc(a.u)+'">Resetează parola</button>'+(a.u!==App.me?'<button class="ghost sm" data-act="rma" data-p="'+esc(a.u)+'">Șterge</button>':'')+'</div></div>';
  }).join("");
  $("alist").innerHTML=h;
}
function draw(){
  $("plist").innerHTML=App.players.map(function(p){
    var d=(App.DN||{})[p.name];return '<div class="pl"><div style="flex:1"><b>'+esc(d||p.name)+'</b>'+(d?'<span class="adm-user">username: '+esc(p.name)+'</span>':'')+'<small>'+esc([p.army,p.det,p.fd].filter(Boolean).join(" · "))+'</small></div><div class="row"><button class="ghost sm" data-act="rpw" data-p="'+esc(p.name)+'">Resetează parola</button><button class="ghost sm" data-act="rmp" data-p="'+esc(p.name)+'">Șterge</button></div></div>';
  }).join("")||'<p class="empty">Niciun jucător.</p>';
}
App.start(function(){
  if(!App.isAdmin){location.href="index.html";return}
  App.onPlayers=draw;
  loadAdmins();
  $("nb").onclick=async function(){
    var u=$("nu").value.trim().toLowerCase().replace(/[^a-z0-9_]/g,""),p=$("np").value,adm=$("nadm").checked;$("amsg").textContent="";
    if(!u||u==="admin"){$("amsg").textContent="Username: litere mici, cifre sau _, diferit de „admin”.";return}
    try{
      await makeAccount(u,p,false,adm);
      $("nu").value="";$("np").value="";$("nadm").checked=false;
      $("amsg").textContent=(adm?"Admin creat: ":"Utilizator creat: ")+u;
      if(adm)loadAdmins();
    }catch(e){$("amsg").textContent=nice(e)}
  };
  async function onList(e){
    var el=e.target.closest("button[data-act]");if(!el)return;
    var a=el.getAttribute("data-act"),p=el.getAttribute("data-p");
    if(a==="rpw"){var np=prompt("Parola nouă pentru "+p+" (minim 6 caractere):");if(!np)return;try{await makeAccount(p,np,true);alert("Parola lui "+p+" a fost schimbată.");loadAdmins()}catch(x){alert(nice(x))}}
    if(a==="rmp")removeUser(p);
    if(a==="rma")removeAdmin(p);
  }
  $("plist").addEventListener("click",onList);
  $("alist").addEventListener("click",onList);
});
