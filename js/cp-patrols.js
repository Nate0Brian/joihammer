/* Lista de Combat Patrol-uri din Armamentarium (window.CP_ARMAMENTARIUM), comună pentru meci și turnee.
   Ediția "11" = patrulele actuale + fallback din 10th pentru facțiunile fără patrulă 11th.
   Ediția "10" = patrulele originale + cele lansate ulterior în 10th. */
var CPPatrols={
  rows:function(){var db=window.CP_ARMAMENTARIUM;return db&&db.patrols?Object.keys(db.patrols).map(function(k){return db.patrols[k]}):[]},
  selection:function(r){return {id:r.id,selectionId:r.category+":"+r.id,name:r.displayName||r.name,group:r.group,sourceFaction:r.faction,armamentarium:true,category:r.category,sourceEdition:r.edition,editionLabel:r.category==="11-current"?"11th Edition":"10th Edition",fallback:r.category!=="11-current",record:r}},
  list:function(ed){
    var rows=CPPatrols.rows();if(!rows.length)return [];
    if(ed==="10")return rows.filter(function(r){return r.category==="10-original"||r.category==="10-new"}).map(CPPatrols.selection);
    if(ed!=="11")return [];
    var current=rows.filter(function(r){return r.category==="11-current"}),factions={},fallback={};
    current.forEach(function(r){factions[r.faction]=true});
    rows.filter(function(r){return r.category==="10-new"}).forEach(function(r){fallback[r.faction]=r});
    rows.filter(function(r){return r.category==="10-original"}).forEach(function(r){if(!fallback[r.faction])fallback[r.faction]=r});
    var list=current.map(CPPatrols.selection);
    Object.keys(fallback).forEach(function(f){if(!factions[f])list.push(CPPatrols.selection(fallback[f]))});
    return list;
  },
  find:function(ed,id){return CPPatrols.list(ed).filter(function(p){return p.selectionId===id||p.id===id})[0]||null},
  /* <select> cu patrulele unei ediții, grupate */
  optionsHtml:function(ed,selected){
    var arr=CPPatrols.list(ed);
    function opt(p){var v=p.selectionId||p.id;return '<option value="'+esc(v)+'"'+(v===selected?' selected':'')+'>'+esc(p.name)+' · '+esc(p.sourceFaction||p.group)+'</option>'}
    function grp(label,list){return list.length?'<optgroup label="'+esc(label)+'">'+list.map(opt).join("")+'</optgroup>':''}
    if(ed==="10")return grp("10th Edition · originale",arr.filter(function(p){return p.category==="10-original"}))+grp("10th Edition · lansate ulterior",arr.filter(function(p){return p.category==="10-new"}));
    return grp("11th Edition · actuale",arr.filter(function(p){return p.category==="11-current"}))+grp("Alternative din 10th Edition",arr.filter(function(p){return p.fallback}));
  }
};
