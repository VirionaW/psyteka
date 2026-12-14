"use strict";
/* Account-scoped sync. Never put pupil assessments in localStorage. */
(function(){
 const identity=window.PSY_IDENTITY;
 let user=null,client=null,queue=Promise.resolve(),loading=true,dirtyPending=false;
 // Pin the account that opened this tab; do not transfer unsaved pupil data
 // to another account. The server still verifies identity and RLS.
 let originalAccountId=null,accountCheck=null;
 const sessionAtOpen=Promise.resolve().then(async()=>{
  const auth=identity?.client?.auth;if(!auth)return;
  const {data,error}=await auth.getSession();
  if(!error)originalAccountId=data?.session?.user?.id||null;
 }).catch(()=>{});
 async function requireAssessmentAccount(){
  await ready;
  if(accountCheck)return accountCheck;
  accountCheck=(async()=>{
   client=identity?.client||client;
   if(!client)throw Error("Сервис авторизации не загрузился. Не закрывайте вкладку с ответами.");
   await sessionAtOpen;
   const expected=user?.id||identity?.user?.id||originalAccountId;
   const {data,error}=await client.auth.getSession();
   if(error)throw Error("Не удалось проверить сессию: "+String(error.message||"ошибка подключения"));
   const currentId=data?.session?.user?.id;
   if(!currentId)throw Error("Не удалось подтвердить сессию. Проверьте профиль в новой вкладке, не закрывая ответы.");
   if(!expected||expected!==currentId)throw Error("Исходный аккаунт вкладки не подтвержден или изменился. Сохранение остановлено для защиты данных.");
   if(!user){
    const checked=await client.auth.getUser();
    if(checked.error)throw Error("Не удалось подтвердить аккаунт: "+String(checked.error.message||"ошибка подключения"));
    const verified=checked.data?.user;
    if(!verified||verified.is_anonymous||verified.id!==expected)throw Error("Не удалось подтвердить исходный аккаунт.");
    const policy=window.PSY_AUTH_PROTECTION;
    if(policy&&!(await policy.keepSession(client,verified)))throw Error("Срок действия сессии закончился.");
    if(policy&&await policy.secondFactorNeeded(client))throw Error("Требуется подтверждение второго фактора в профиле.");
    user=verified;
   }
   return user;
  })();
  try{return await accountCheck}finally{accountCheck=null;}
 }
 const blank=()=>({favorites:[],folders:[]});
 const key=()=>user?"psy-collections-v1:"+user.id:null;
 const pendingKey=()=>user?"psy-collections-pending-v1:"+user.id:null;
 const isPending=()=>{try{return !!(pendingKey()&&localStorage.getItem(pendingKey()))}catch(_){return false}};
 const setPending=flag=>{try{if(!pendingKey())return;if(flag)localStorage.setItem(pendingKey(),"1");else localStorage.removeItem(pendingKey())}catch(_){}};
 const mergeUnsent=(cloud,local)=>{
  const cloudData=normalize(cloud),localData=normalize(local),folders=cloudData.folders.slice();
  for(const f of localData.folders){
   const old=folders.find(x=>x.id===f.id);
   if(old){old.methods=[...new Set([...old.methods,...f.methods])];old.name=f.name;old.color=f.color;old.description=f.description}
   else folders.push(f);
  }
  return normalize({favorites:[...new Set([...cloudData.favorites,...localData.favorites])],folders});
 };
 const normalize=d=>({
  favorites:Array.isArray(d?.favorites)?[...new Set(d.favorites.filter(x=>typeof x==="string").map(x=>x.slice(0,220)))]:[],
  folders:Array.isArray(d?.folders)?d.folders.filter(f=>f&&typeof f.name==="string").map(f=>({
   id:String(f.id||""),name:f.name.slice(0,80),color:String(f.color||"#4b997b"),
   description:String(f.description||"").slice(0,250),
   methods:Array.isArray(f.methods)?[...new Set(f.methods.filter(x=>typeof x==="string"))]:[]
  })):[]
 });
 function readLocal(){try{return normalize(JSON.parse(localStorage.getItem(key())||"null"))}catch(_){return blank()}}
 function putLocal(data){try{if(key())localStorage.setItem(key(),JSON.stringify(normalize(data)))}catch(_){}}
 function message(value){
  window.dispatchEvent(new CustomEvent("psy-cloud-state",{detail:{message:value}}));
  if(!document.body)return;
  let node=document.getElementById("psyCloudNotice");
  if(!node){node=document.createElement("div");node.id="psyCloudNotice";node.className="psy-cloud-notice";node.setAttribute("role","alert");document.body.append(node)}
  node.textContent=value;node.hidden=false;
 }
 const ready=Promise.resolve(identity?.ready).then(async()=>{
  user=identity?.user||null;client=identity?.client||null;
  if(!user||!client){loading=false;return false}
  dirtyPending=dirtyPending||isPending();
  const {data,error}=await client.from("psy_user_collections").select("data").eq("user_id",user.id).maybeSingle();
  if(error){message("Избранное не синхронизировано: "+error.message);loading=false;return false}
  if(data?.data){
   if(dirtyPending){
    const recovered=mergeUnsent(data.data,readLocal());
    const write=await client.from("psy_user_collections").upsert({user_id:user.id,data:recovered,updated_at:new Date().toISOString()});
    if(write.error)message("Подборки остались на этом устройстве, облачное восстановление не выполнено: "+write.error.message);
    else{putLocal(recovered);dirtyPending=false;setPending(false)}
   }else putLocal(data.data);
  }else{
   const local=readLocal();
   if(local.favorites.length||local.folders.length){
    const write=await client.from("psy_user_collections").upsert({user_id:user.id,data:local,updated_at:new Date().toISOString()});
    if(write.error){dirtyPending=true;setPending(true);message("Не удалось перенести подборки на сервер: "+write.error.message)}
    else{dirtyPending=false;setPending(false)}
   }
  }
  loading=false;
  window.dispatchEvent(new CustomEvent("psy-collections-synced"));
  return true;
 }).catch(e=>{loading=false;message("Ошибка облачного подключения: "+e.message);return false});
 const saveCollections=d=>{
  const copy=normalize(d);
  dirtyPending=true;putLocal(copy);setPending(true);
  queue=queue.catch(()=>{}).then(async()=>{
   await ready;
   if(!client||!user)throw Error("Для синхронизации нужен вход в аккаунт");
   const {error}=await client.from("psy_user_collections").upsert({user_id:user.id,data:copy,updated_at:new Date().toISOString()});
   if(error)throw error;
   dirtyPending=false;setPending(false);putLocal(copy);
   window.dispatchEvent(new CustomEvent("psy-collections-synced"));
  }).catch(e=>{message("Папки сохранены на этом устройстве, но облачная синхронизация не удалась: "+e.message);throw e});
  return queue;
 };
 function validSnapshot(snapshot){
  if(!snapshot||!["one","class"].includes(snapshot.calcMode))throw Error("Неверный режим");
  if(!Array.isArray(snapshot.rows)||snapshot.rows.length>300)throw Error("В одном сохранении допускается не более 300 участников");
  // Preserve workflow-specific notes, answer sets and variants. The previous
  // reducer discarded these fields when saving, losing diagnostic data.
  const serialized=JSON.stringify(snapshot.rows);
  if(!serialized||serialized.length>850000)throw Error("Слишком большой объем результатов");
  const rows=JSON.parse(serialized).map(r=>{
   if(!r||typeof r!=="object"||Array.isArray(r))throw Error("Неверная запись участника");
   r.name=String(r.name||"").slice(0,120);
   r.answers=Array.isArray(r.answers)?r.answers.slice(0,500):[];
   return r;
  });
  // Keep a read-only record of the calculation at save time, independent
  // of later changes to keys, norms or method rendering.
  let scoreArchive=null;
  if(snapshot.scoreArchive&&typeof snapshot.scoreArchive==="object"){
   const raw=JSON.stringify(snapshot.scoreArchive);
   if(raw.length<=100000)scoreArchive=JSON.parse(raw);
  }
  /* Preserve separate class rosters for each sociometry questionnaire. */
  let sociometryVariants=null;
  if(snapshot.sociometryVariants?.banks&&typeof snapshot.sociometryVariants.banks==="object"){
   const allowed=["positive6","relations6","vika6","bullying-sna-five","positive3"],banks={};
   for(const key of allowed){
    const b=snapshot.sociometryVariants.banks[key];
    if(!b)continue;
    if(!Array.isArray(b.rows)||b.rows.length>300)
     throw Error("Неверный список учеников варианта социометрии");
    const raw=JSON.stringify(b.rows);
    if(!raw||raw.length>850000)throw Error("Слишком большой объем данных социометрии");
    const bankRows=JSON.parse(raw).map(r=>{
     if(!r||typeof r!=="object"||Array.isArray(r))throw Error("Неверная запись участника");
     // Do not add or drop fields: byte-for-byte round-trip of all answer banks
     // must match the source before the UI can mark a cloud save as verified.
     if(String(r.name||"").length>120)throw Error("Слишком длинное имя ученика");
     if(Array.isArray(r.answers)&&r.answers.length>500)throw Error("Слишком много ответов ученика");
     return r;
    });
    banks[key]={rows:bankRows,index:Math.max(0,Math.min(Math.max(0,bankRows.length-1),Number(b.index)||0))};
   }
   sociometryVariants={active:allowed.includes(snapshot.sociometryVariants.active)?
      snapshot.sociometryVariants.active:"positive6",banks};
  }
  return {calcMode:snapshot.calcMode,rows,rowIndex:Math.min(rows.length-1,Math.max(0,Number(snapshot.rowIndex)||0)),
   ...(scoreArchive?{scoreArchive}:{}),...(sociometryVariants?{sociometryVariants}:{})};
 }
 async function saveAssessment({id=null,title,methodName,snapshot}){
  await requireAssessmentAccount();
  title=String(title||"").trim().slice(0,120);methodName=String(methodName||"").trim().slice(0,220);
  if(!title||!methodName)throw Error("Укажите название обследования");
  const checked=validSnapshot(snapshot);
  // Postgres checks the UTF-8 byte length of jsonb, not JavaScript character count.
  // Leave a margin for jsonb's normalized serialization. Never truncate a pupil's answers.
  const bytes=new TextEncoder().encode(JSON.stringify(checked)).length;
  if(bytes>920000)throw Error("Превышен размер облачного сохранения. Разделите обследование на несколько групп и повторите попытку.");
  const payload={user_id:user.id,title,method_name:methodName,snapshot:checked,updated_at:new Date().toISOString()};
  if(id)payload.id=id;
  const {data,error}=await client.from("psy_saved_assessments")
   .upsert(payload,{onConflict:"id"}).select("id,title").single();
  if(error)throw error;
  return data;
 }
 async function listAssessments(options){
  await requireAssessmentAccount();
  const methodName=typeof options?.methodName==="string"?options.methodName.trim().slice(0,220):"";
  let q=client.from("psy_saved_assessments")
   .select(methodName?"id,title,method_name,updated_at,created_at,snapshot":"id,title,method_name,updated_at,created_at")
   .eq("user_id",user.id);
  if(methodName)q=q.eq("method_name",methodName);
  const {data,error}=await q.order("updated_at",{ascending:false}).limit(methodName?150:150);
  if(error)throw error;
  // Notebook needs the mode only. Never put pupils' answers in the list.
  return methodName?(data||[]).map(x=>({id:x.id,title:x.title,method_name:x.method_name,
   updated_at:x.updated_at,created_at:x.created_at,calcMode:x.snapshot?.calcMode==="class"?"class":"one"})):data||[];
 }
 async function getAssessment(id){
  await requireAssessmentAccount();
  if(!/^[0-9a-f]{8}-[0-9a-f-]{27,}$/i.test(String(id)))throw Error("Неверный идентификатор");
  const {data,error}=await client.from("psy_saved_assessments").select("id,title,method_name,snapshot").eq("user_id",user.id).eq("id",id).single();
  if(error)throw error;return {...data,snapshot:validSnapshot(data.snapshot)};
 }
 async function deleteAssessment(id){
  await requireAssessmentAccount();
  const {error}=await client.from("psy_saved_assessments").delete().eq("user_id",user.id).eq("id",id);
  if(error)throw error;
 }
 function assertDraftRoster(previous,next){
  const key=r=>r?.pupilId?"id:"+r.pupilId:"name:"+String(r?.name||"").trim().toLocaleLowerCase("ru");
  const count=r=>(r?.answers||[]).filter(v=>v!==null&&v!==undefined&&v!=="").length;
  const remaining=(next.rows||[]).slice();
  for(const person of previous?.rows||[]){
   const name=key(person);if(name==="name:"&&!count(person))continue;
   const index=remaining.findIndex(r=>key(r)===name);
   if(index<0)throw Error("В облачном черновике другой список участников. Сохраните текущий класс отдельным результатом в профиль. Старый черновик не перезаписан.");
   const candidate=remaining.splice(index,1)[0];
   if(count(candidate)<count(person))throw Error("В облачном черновике больше заполненных ответов. Автоперезапись остановлена; сохраните текущие данные отдельно.");
  }
 }
 // Drafts are independent of manually saved assessments. Autosave cannot
 // overwrite or delete a named result, even if the method changes later.
 async function upsertDraft({methodName,snapshot}){
  await requireAssessmentAccount();
  methodName=String(methodName||"").trim().slice(0,220);
  if(!methodName)throw Error("Не выбрана методика");
  const safe=validSnapshot(snapshot);
  const owner=user.id,mode=safe.calcMode,table=()=>client.from("psy_assessment_drafts");
  const prior=await table().select("snapshot,updated_at").eq("user_id",owner).eq("method_name",methodName).eq("calc_mode",mode).maybeSingle();
  if(prior.error)throw prior.error;
  if(prior.data&&(mode==="class"||prior.data.snapshot?.rows?.some(r=>r.pupilId)||safe.rows.some(r=>r.pupilId)))assertDraftRoster(prior.data.snapshot,safe);
  const updated_at=new Date().toISOString();
  if(prior.data){
   const write=await table().update({snapshot:safe,updated_at}).eq("user_id",owner).eq("method_name",methodName).eq("calc_mode",mode)
    .eq("updated_at",prior.data.updated_at).select("updated_at").maybeSingle();
   if(write.error)throw write.error;
   if(!write.data)throw Error("Черновик изменился в другой вкладке. Автоматическая перезапись остановлена.");
  }else{
   const write=await table().insert({user_id:owner,method_name:methodName,calc_mode:mode,snapshot:safe,updated_at});
   if(write.error)throw write.error;
  }
 }
 async function listDrafts(){
  await requireAssessmentAccount();
  const {data,error}=await client.from("psy_assessment_drafts")
   .select("method_name,calc_mode,updated_at").eq("user_id",user.id)
   .order("updated_at",{ascending:false}).limit(250);
  if(error)throw error;return data||[];
 }
 async function getDraft(methodName,mode){
  await requireAssessmentAccount();
  if(!["one","class"].includes(mode))throw Error("Неверный режим");
  const {data,error}=await client.from("psy_assessment_drafts")
   .select("method_name,calc_mode,snapshot,updated_at").eq("user_id",user.id)
   .eq("method_name",String(methodName||"")).eq("calc_mode",mode).maybeSingle();
  if(error)throw error;return data?{...data,snapshot:validSnapshot(data.snapshot)}:null;
 }
 async function deleteDraft(methodName,mode){
  await requireAssessmentAccount();
  if(!["one","class"].includes(mode))throw Error("Неверный режим");
  const {error}=await client.from("psy_assessment_drafts").delete()
   .eq("user_id",user.id).eq("method_name",String(methodName||"")).eq("calc_mode",mode);
  if(error)throw error;
 }

 // Combined workspaces contain method IDs and table presentation, not answer snapshots.
 const multiTable=()=>client.from("psy_multi_method_workspaces");
 const multiIdOk=value=>/^[0-9a-f]{8}-[0-9a-f-]{27,}$/i.test(String(value||""));
 async function listMultiWorkspaces(){
  await requireAssessmentAccount();
  const {data,error}=await multiTable().select("id,title,participant_ref,mode,method_ids,layout,created_at,updated_at")
   .eq("user_id",user.id).order("updated_at",{ascending:false}).limit(100);
  if(error)throw error;
  return data||[];
 }
 async function getMultiWorkspace(id){
  await requireAssessmentAccount();
  if(!multiIdOk(id))throw Error("Неверный идентификатор набора");
  const {data,error}=await multiTable().select("id,title,participant_ref,mode,method_ids,layout,created_at,updated_at")
   .eq("user_id",user.id).eq("id",id).single();
  if(error)throw error;
  return data;
 }
 async function saveMultiWorkspace(input){
  await requireAssessmentAccount();
  const title=String(input?.title||"").trim().slice(0,120);
  const participant_ref=String(input?.participant_ref||"").trim().slice(0,120);
  const mode=input?.mode==="class"?"class":"one";
  const method_ids=[...new Set((Array.isArray(input?.method_ids)?input.method_ids:[])
   .filter(x=>typeof x==="string"&&x.length<=160))].slice(0,16);
  const layout=input?.layout&&typeof input.layout==="object"&&!Array.isArray(input.layout)?input.layout:{};
  if(!title||!method_ids.length)throw Error("Укажите название и хотя бы одну методику");
  if(new TextEncoder().encode(JSON.stringify(layout)).length>110000)
   throw Error("Слишком большой объем настроек таблицы");
  const payload={title,participant_ref,mode,method_ids,layout,updated_at:new Date().toISOString()};
  if(input.id){
   if(!multiIdOk(input.id)||!input.updated_at)throw Error("Неизвестная версия набора. Обновите список в кабинете.");
   const {data,error}=await multiTable().update(payload).eq("user_id",user.id)
    .eq("id",input.id).eq("updated_at",input.updated_at)
    .select("id,title,participant_ref,mode,method_ids,layout,updated_at").maybeSingle();
   if(error)throw error;
   if(!data)throw Error("Набор изменился в другой вкладке. Ваши настройки не были перезаписаны.");
   return data;
  }
  const {data,error}=await multiTable().insert({...payload,user_id:user.id})
   .select("id,title,participant_ref,mode,method_ids,layout,updated_at").single();
  if(error)throw error;
  return data;
 }
 async function deleteMultiWorkspace(id){
  await requireAssessmentAccount();
  if(!multiIdOk(id))throw Error("Неверный идентификатор набора");
  const {error}=await multiTable().delete().eq("user_id",user.id).eq("id",id);
  if(error)throw error;
 }
 window.PSY_CLOUD={ready,saveCollections,saveAssessment,listAssessments,getAssessment,deleteAssessment,
  upsertDraft,listDrafts,getDraft,deleteDraft,listMultiWorkspaces,getMultiWorkspace,saveMultiWorkspace,deleteMultiWorkspace,readCollections:readLocal,isReady:()=>!loading,getAccountId:()=>user?.id||identity?.user?.id||originalAccountId||null};
})();