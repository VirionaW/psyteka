"use strict";
(function(){
 const identity=window.PSY_IDENTITY;
 let owner=null;
 async function ctx(){
  await identity?.ready;
  const u=identity?.user,c=identity?.client;
  if(!u||u.is_anonymous||!c)throw Error("Войдите в личный аккаунт.");
  owner=owner||u.id;
  const {data,error}=await c.auth.getUser();
  if(error||data?.user?.id!==owner||data.user.is_anonymous)throw Error("Не удалось подтвердить исходный аккаунт.");
  return {c,uid:owner};
 }
 async function checked(q){const {data,error}=await q;if(error)throw error;return data;}
 async function list(t,fields){
  const {c,uid}=await ctx(),out=[];
  for(let n=0;;n+=500){
   const part=await checked(c.from(t).select(fields).eq("user_id",uid).order("name").order("id").range(n,n+499));
   out.push(...part);if(part.length<500)return out;
  }
 }
 const classes=()=>list("psy_pupil_classes","id,name,grade");
 const pupils=()=>list("psy_pupils","id,class_id,name,archived,sex");
 async function addClass(name,grade){
  const {c,uid}=await ctx();return checked(c.from("psy_pupil_classes").insert({user_id:uid,name,grade:grade||null}).select("id").single());
 }
 async function addPupils(names,classId,sexes=[]){
  const {c,uid}=await ctx();return checked(c.from("psy_pupils").insert(names.map((name,i)=>({user_id:uid,name,class_id:classId||null,sex:sexes[i]||null}))).select("id"));
 }
 async function edit(id,changes){
  const {c,uid}=await ctx();return checked(c.from("psy_pupils").update(changes).eq("user_id",uid).eq("id",id).select("id").single());
 }
 async function selection({pupilId,classId}){
  if(!pupilId&&!classId)throw Error("Выберите ребенка или класс.");
  const {c,uid}=await ctx();let q=c.from("psy_pupils").select("id,name,class_id,sex").eq("user_id",uid).eq("archived",false);
  q=pupilId?q.eq("id",pupilId):q.eq("class_id",classId);
  const items=await checked(q.order("name").order("id").limit(301));
  if(!items.length||items.length>300)throw Error("В списке должно быть от 1 до 300 активных детей.");
  const grades=new Map((await classes()).map(x=>[x.id,x.grade]));
  return items.map(x=>({pupilId:x.id,pupilNameAtSelection:x.name,name:x.name,answers:[],...(x.sex?{sex:x.sex}:{}),...(grades.get(x.class_id)?{schoolGrade:grades.get(x.class_id)}:{})}));
 }
 async function history(id){
  const {c}=await ctx(),out=[];
  for(let n=0;;n+=500){const part=await checked(c.rpc("psy_pupil_history",{p_pupil_id:id}).range(n,n+499));out.push(...part);if(part.length<500)return out;}
 }
 async function workspaces(id){
  const {c,uid}=await ctx(),out=[];
  for(let n=0;;n+=100){
   const part=await checked(c.from("psy_multi_method_workspaces").select("id,title,method_ids,updated_at,layout,mode").eq("user_id",uid).eq("layout->>pupilId",id).order("updated_at",{ascending:false}).order("id").range(n,n+99));
   out.push(...part);if(part.length<100)return out;
  }
 }
 async function createWorkspace(id,title,ids){
  const {c,uid}=await ctx();
  const person=await checked(c.from("psy_pupils").select("id,name,archived").eq("user_id",uid).eq("id",id).single());
  if(person.archived)throw Error("Профиль в архиве.");
  const catalog=new Set((window.PSY_CATALOG||[]).map(m=>m.id));
  const methods=[...new Set(ids)].filter(x=>catalog.has(x));
  title=String(title||"").trim().slice(0,120);
  if(!title||!methods.length||methods.length>16)throw Error("Укажите название и выберите от 1 до 16 методик.");
  return checked(c.from("psy_multi_method_workspaces").insert({user_id:uid,title,participant_ref:person.name,mode:"one",method_ids:methods,layout:{pupilId:person.id,columns:methods.map(id=>({id,title:"",visible:true,custom:false})),notes:{},split:false}}).select("id").single());
 }
 async function scopeHistory({pupilId,classId}){
  const persons=(await pupils()).filter(p=>pupilId?p.id===pupilId:classId&&p.class_id===classId);
  if(pupilId&&!persons.length)throw Error("Профиль не найден.");
  const found=new Map();
  for(let i=0;i<persons.length;i+=6){
   const part=await Promise.all(persons.slice(i,i+6).map(p=>history(p.id)));
   part.flat().forEach(x=>found.set(x.id,x));
  }
  return {persons,items:[...found.values()].sort((a,b)=>String(b.updated_at).localeCompare(String(a.updated_at)))};
 }
 async function assessment(id){
  const {c,uid}=await ctx();
  return checked(c.from("psy_saved_assessments").select("id,title,method_name,created_at,updated_at,snapshot").eq("user_id",uid).eq("id",id).single());
 }
 // Link only unique, exact roster matches; never replace answers or infer identities.
 async function linkSnapshot(snapshot,classId,pupilId=null){
  const people=(await pupils()).filter(p=>pupilId?p.id===pupilId:classId&&p.class_id===classId);
  if(!people.length)throw Error("В выбранном списке нет детей.");
  const byId=new Map(people.map(p=>[p.id,p])),norm=s=>String(s||"").trim().replace(/\s+/g," ").toLocaleLowerCase("ru");
  const byName=new Map();for(const p of people){const k=norm(p.name);byName.set(k,[...(byName.get(k)||[]),p]);}
  const copy=JSON.parse(JSON.stringify(snapshot)),linked=new Set(),unmatched=new Set();
  const mapRows=rows=>{const used=new Set();for(const r of rows||[]){const key=norm(r.name);if(!key&&!r.pupilId)continue;
   if(pupilId&&!r.pupilId&&!(byName.get(key)||[]).length)continue;
   if(pupilId&&r.pupilId&&r.pupilId!==pupilId)continue;
   const matches=r.pupilId?(byId.has(r.pupilId)?[byId.get(r.pupilId)]:[]):(byName.get(key)||[]);
   if(matches.length!==1||used.has(matches[0].id)||(!r.pupilId&&matches[0].archived)){unmatched.add(r.name||"Без имени");continue;}
   const person=matches[0];used.add(person.id);linked.add(person.id);
   if(!r.pupilId){r.pupilId=person.id;r.pupilNameAtSelection=r.name;}
  }};
  mapRows(copy.rows);for(const b of Object.values(copy.sociometryVariants?.banks||{}))mapRows(b.rows);
  if(unmatched.size)throw Error("Не удалось однозначно связать "+unmatched.size+" строк. Проверьте имена и класс. Ничего не изменено.");
  if(!linked.size)throw Error("Совпадающих участников не найдено. Ничего не изменено.");
  return {snapshot:copy,count:linked.size};
 }
 async function attachAssessment(id,classId,pupilId=null){
  const before=await assessment(id),linked=await linkSnapshot(before.snapshot,classId,pupilId);
  if(!confirm("Связать сохранение с профилями: "+linked.count+"? Ответы и расчет останутся прежними."))return false;
  const {c,uid}=await ctx();
  const updated=await checked(c.from("psy_saved_assessments").update({snapshot:linked.snapshot,updated_at:new Date().toISOString()}).eq("user_id",uid).eq("id",id).eq("updated_at",before.updated_at).select("id").maybeSingle());
  if(!updated)throw Error("Сохранение изменилось в другой вкладке. Откройте его заново.");
  return true;
 }
 window.PSY_PUPILS=Object.freeze({classes,pupils,addClass,addPupils,edit,selection,history,workspaces,createWorkspace,scopeHistory,assessment,linkSnapshot,attachAssessment});
})();