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
 const pupils=()=>list("psy_pupils","id,class_id,name,archived");
 async function addClass(name,grade){
  const {c,uid}=await ctx();return checked(c.from("psy_pupil_classes").insert({user_id:uid,name,grade:grade||null}).select("id").single());
 }
 async function addPupils(names,classId){
  const {c,uid}=await ctx();return checked(c.from("psy_pupils").insert(names.map(name=>({user_id:uid,name,class_id:classId||null}))).select("id"));
 }
 async function edit(id,changes){
  const {c,uid}=await ctx();return checked(c.from("psy_pupils").update(changes).eq("user_id",uid).eq("id",id).select("id").single());
 }
 async function selection({pupilId,classId}){
  if(!pupilId&&!classId)throw Error("Выберите ребенка или класс.");
  const {c,uid}=await ctx();let q=c.from("psy_pupils").select("id,name,class_id").eq("user_id",uid).eq("archived",false);
  q=pupilId?q.eq("id",pupilId):q.eq("class_id",classId);
  const items=await checked(q.order("name").order("id").limit(301));
  if(!items.length||items.length>300)throw Error("В списке должно быть от 1 до 300 активных детей.");
  const grades=new Map((await classes()).map(x=>[x.id,x.grade]));
  return items.map(x=>({pupilId:x.id,pupilNameAtSelection:x.name,name:x.name,answers:[],...(grades.get(x.class_id)?{schoolGrade:grades.get(x.class_id)}:{})}));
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
 window.PSY_PUPILS=Object.freeze({classes,pupils,addClass,addPupils,edit,selection,history,workspaces,createWorkspace,scopeHistory,assessment});
})();