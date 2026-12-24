"use strict";
(function(){
 const $=id=>document.getElementById(id);
 const api=window.PSY_PUPILS,team=window.PSY_CLOUD.team;
 let rows=[],classes=[],people=[],csv=[],version=0;
 function options(id,values){
  const el=$(id),current=el.value;
  el.replaceChildren(...values.map(([k,label])=>new Option(label,k)));
  if(values.some(([k])=>String(k)===current))el.value=current;
 }
 function academicYear(date){
  const d=new Date(date);return d.getFullYear()-Number(d.getMonth()<8);
 }
 function draw(){
  const year=$("monYear").value,grade=$("monGrade").value,method=$("monMethod").value;
  const filtered=rows.filter(x=>(!year||String(x.year)===year)&&(!method||x.method===method));
  const table=document.createElement("table"),body=table.createTBody();
  csv=[];
  function append(values,header=false,link=""){
   const tr=header?table.createTHead().insertRow():body.insertRow();
   csv.push(values);
   values.forEach((value,i)=>{
    const cell=document.createElement(header?"th":"td");
    if(!i&&link){
     const a=document.createElement("a");a.href=link;a.textContent=value;cell.append(a);
    }else cell.textContent=value;
    tr.append(cell);
   });
  }
  append(["Класс","В списке","С записями","С расчетом","Охват","Записей","Без расчета"],true);
  const summed=[0,0,0];
  for(const c of classes){
   if(grade&&String(c.grade)!==grade)continue;
   const roster=people.filter(p=>p.class_id===c.id);
   const ids=new Set(roster.map(p=>p.id)),matched=filtered.filter(r=>ids.has(r.id)&&(!team||r.classId===c.id));
   const tested=new Set(matched.map(x=>x.id)),scored=new Set(matched.filter(x=>x.scored).map(x=>x.id));
   const counts=[roster.length,tested.size,scored.size,new Set(matched.map(x=>x.source)).size];
   summed.forEach((n,i)=>summed[i]+=counts[i]);
   const label=c.name+(c.school_year?" · "+c.school_year+"-"+(c.school_year+1):"");
   append([label,...counts.slice(0,3),percent(scored.size,roster.length),counts[3],roster.filter(p=>!scored.has(p.id)).map(p=>p.name).join(", ")],
    false,"/pupils?"+new URLSearchParams({classId:c.id,...(team?{team}:{})}));
  }
  function percent(n,d){return d?Math.round(n*100/d)+"%":"–"}
  const [size,withRows,withScore]=summed;
  $("monStatus").textContent="Классов и групп: "+(csv.length-1)+". В списках: "+size+". С записями: "+withRows+". С расчетом: "+withScore+". Охват: "+percent(withScore,size)+".";
  $("monTable").replaceChildren(table);$("monCsv").disabled=csv.length<2;
 }
 async function load(){
  const token=++version;
  $("monStatus").textContent="Собираем сводку…";$("monTable").replaceChildren();$("monCsv").disabled=true;
  const controls=["monYear","monGrade","monMethod"].map($);controls.forEach(c=>c.disabled=true);
  try{
   const [groups,pupils]=await Promise.all([api.classes(),api.pupils()]);
   const active=pupils.filter(p=>!p.archived&&p.class_id);
   const data=[];
   await window.PSY_CLOUD.requireAssessmentAccount();
   for(let n=0;;n+=500){
    if(token!==version)return;
    const page=await window.PSY_IDENTITY.client.rpc("psy_workspace_coverage",{team_id:team}).range(n,n+499);
    if(page.error)throw page.error;
    for(const a of page.data)data.push({id:a.pupil_id,source:a.source,year:academicYear(a.created_at),classId:a.class_id,
      method:a.method_name+(a.variant?" · "+a.variant:""),scored:a.scored});
    if(page.data.length<500)break;
   }
   if(token!==version)return;
   classes=groups.filter(c=>!c.archived);people=active;rows=data;
   options("monYear",[["","Все учебные годы"],...[...new Set(rows.map(r=>r.year))].sort((a,b)=>b-a).map(y=>[y,y+"-"+(y+1)])]);
   options("monGrade",[["","Все параллели"],...[...new Set(classes.map(c=>c.grade).filter(Boolean))].sort((a,b)=>a-b).map(n=>[n,"Параллель "+n])]);
   options("monMethod",[["","Все методики"],...[...new Set(rows.map(r=>r.method))].sort((a,b)=>a.localeCompare(b,"ru")).map(m=>[m,m])]);
   controls.forEach(c=>{c.disabled=false;c.onchange=draw;});draw();
  }catch(e){if(token===version)$("monStatus").textContent="Не удалось собрать полную сводку. "+e.message;}
 }
 $("monRefresh").onclick=load;
 $("monCsv").onclick=()=>{
  const quote=x=>'"'+(/^[=+@-]/.test(String(x).trimStart())?"'":"")+String(x).replaceAll('"','""')+'"';
  const content=csv.map(r=>r.map(quote).join(";")).join("\r\n");
  const a=document.createElement("a");a.href=URL.createObjectURL(new Blob(["\ufeff",content],{type:"text/csv;charset=utf-8"}));
  a.download="Сводка по классам.csv";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
 };
 window.PSY_SUMMARY={load};
})();
