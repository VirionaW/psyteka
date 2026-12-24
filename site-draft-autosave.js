"use strict";
/* Account-only draft sync. Never overwrite a newer draft by merely opening a
   historical saved assessment. Keep restoration deliberate and verifiable. */
(function(){
 const modal=document.getElementById("modal");
 if(!modal)return;
 const queue=new Map(),saved=new Map(),prompted=new Set(),retained=new Map(),observed=new Map(),touched=new Set(),pending=new Map();
 // Emergency copies are kept only in the open tab, not persistent localStorage.
 const owner=()=>window.PSY_CLOUD?.getAccountId?.()||window.PSY_IDENTITY?.user?.id||null;
 let timer=null,checking=null;
 const bridge=()=>window.PSY_DRAFT_BRIDGE;
 const state=()=>window.PSY_PROCESSING_NOTEBOOK?.getState?.();
 const isEditable=()=>{const s=state();return s?.visible&&["score","processing"].includes(s.tab);};
 function status(message,failed){
  if(window.PSY_CLOUD?.team)message=message.replace(/в профиле/g,"в классе организации").replace(/в профиль/g,"в классе организации").replace(/из профиля/g,"из класса организации");
  if(modal.hidden)return;
  let n=modal.querySelector("#psyDraftStatus");
  if(!n){n=document.createElement("small");n.id="psyDraftStatus";n.setAttribute("role","status");
   n.style.cssText="display:inline-block;padding:4px 7px;font:12px/1.4 system-ui;max-width:460px";
   (modal.querySelector("#modalAuthor")||modal.querySelector(".modalhead"))?.append(n);
  }
  n.textContent=message;n.style.color=failed?"#a04424":"#557460";
 }
 function filled(s){
  const banks=Object.values(s?.sociometryVariants?.banks||{}).flatMap(v=>Array.isArray(v?.rows)?v.rows:[]);
  return [...(s?.rows||[]),...banks].some(r=>String(r?.name||"").trim()||
   Array.isArray(r?.answers)&&r.answers.some(v=>v!==""&&v!=null)||
   Object.keys(r||{}).some(k=>!["name","answers","ageYears","sex","schoolGrade","ageManual","attendance",
    "socioVariant","socioId","bullyId"].includes(k)&&r[k]!=null&&JSON.stringify(r[k])!=="{}"&&JSON.stringify(r[k])!=="[]"));
 }
 function take(){try{const d=bridge()?.get?.();return d&&filled(d.snapshot)?d:null}catch(_){return null}}
 const keyOf=d=>d.methodName+"::"+d.snapshot.calcMode;
 // Supabase stores jsonb and may reorder object keys. Compare values, not key order.
 const canonical=value=>Array.isArray(value)?value.map(canonical):
  value&&typeof value==="object"?Object.fromEntries(Object.keys(value).sort().map(k=>[k,canonical(value[k])])):value;
 const equalRows=(a,b)=>JSON.stringify(canonical({rows:a?.rows||[],sociometryVariants:a?.sociometryVariants||null}))===
  JSON.stringify(canonical({rows:b?.rows||[],sociometryVariants:b?.sociometryVariants||null}));
 const rosterKey=d=>keyOf(d)+"::"+JSON.stringify((d.snapshot.rows||[]).map(r=>r?.pupilId?"id:"+r.pupilId:String(r?.name||"").trim().toLocaleLowerCase("ru")).sort());
 const answerCount=s=>(s?.rows||[]).reduce((n,r)=>n+(r.answers||[]).filter(v=>v!==null&&v!==undefined&&v!=="").length,0);
 function hold(d){
  if(!d||!filled(d.snapshot))return;
  const id=rosterKey(d),old=retained.get(id);
  if(old&&old.owner&&old.owner!==owner())return;
  if(old&&answerCount(old.draft.snapshot)>answerCount(d.snapshot))return;
  retained.set(id,{draft:JSON.parse(JSON.stringify(d)),owner:owner()||old?.owner||null,at:Date.now()});
 }
 function release(d){
  const k=rosterKey(d),old=retained.get(k);
  if(old&&equalRows(old.draft.snapshot,d.snapshot))retained.delete(k);
 }
 function localRecovery(){
  const s=state(),current=bridge()?.get?.()?.snapshot,account=owner();
  return [...retained.values()].filter(x=>x.draft.methodName===s?.methodName&&x.draft.snapshot.calcMode===s?.mode&&(!x.owner||x.owner===account)&&!equalRows(current,x.draft.snapshot)).sort((a,b)=>b.at-a.at);
 }
 function refreshLocalRecovery(){
  let b=modal.querySelector("#psyDraftLocalRecover");
  if(!b){
   b=document.createElement("button");b.type="button";b.id="psyDraftLocalRecover";b.textContent="Вернуть данные из этой вкладки";b.className="btn";
   b.onclick=()=>{
    const options=localRecovery();if(!options.length)return;
    const dialog=document.createElement("dialog");dialog.className="psy-save-assessment-dialog";
    const note=document.createElement("p");note.textContent="Выберите копию по времени и числу ответов. Текущие данные останутся в памяти вкладки.";dialog.append(note);
    options.forEach(x=>{
     const choose=document.createElement("button");choose.type="button";choose.className="btn";
     choose.textContent=new Date(x.at).toLocaleTimeString("ru-RU")+" · "+(x.draft.snapshot.rows||[]).length+" участников · "+answerCount(x.draft.snapshot)+" ответов";
     choose.onclick=()=>{
      if(!localRecovery().includes(x))return;
      hold(take());if(bridge()?.restore?.(x.draft))status("Данные из вкладки восстановлены. Проверьте класс и сохраните отдельно в профиль.",true);
      dialog.close();refreshLocalRecovery();
     };dialog.append(choose);
    });
    const cancel=document.createElement("button");cancel.type="button";cancel.textContent="Отмена";cancel.onclick=()=>dialog.close();dialog.append(cancel);
    dialog.addEventListener("close",()=>dialog.remove(),{once:true});document.body.append(dialog);dialog.showModal();
   };
   (modal.querySelector("#modalAuthor")||modal.querySelector(".modalhead"))?.append(b);
  }
  b.style.display=isEditable()&&localRecovery().length?"":"none";
 }
 function recoveryControl(){
  let button=modal.querySelector("#psyDraftRecover");
  if(!button){
   button=document.createElement("button");button.type="button";button.id="psyDraftRecover";
   button.textContent="Открыть черновик";
   button.style.cssText="display:none;margin:4px 8px 4px 0;border:1px solid #a4c5ae;background:transparent;color:inherit;border-radius:8px;padding:7px 10px;font:600 12px system-ui;cursor:pointer";
   button.onclick=async()=>{
    const s=state(),cloud=window.PSY_CLOUD;
    if(!s?.methodName||!cloud?.getDraft)return;
    button.disabled=true;
    try{
     const draft=await cloud.getDraft(s.methodName,s.mode);
     if(!draft){status("Для этого режима сохранённый черновик не найден.",true);return;}
     const current=bridge()?.get?.()?.snapshot;
     if(equalRows(current,draft.snapshot)){
      status("Черновик уже открыт. Все ответы совпадают с облачной копией.",false);return;
     }
     const now=state();
     if(!now?.visible||now.methodName!==s.methodName||now.mode!==s.mode||now.assessmentId!==s.assessmentId)return;
     if(!confirm("Открыть облачный черновик? Участников: "+(draft.snapshot.rows?.length||0)+", заполненных ответов: "+answerCount(draft.snapshot)+". Проверьте класс. Текущие данные останутся в памяти этой вкладки."))return;
     hold(take());
     if(bridge()?.restore?.({methodName:s.methodName,snapshot:draft.snapshot})){
      refreshLocalRecovery();
      saved.set(keyOf({methodName:s.methodName,snapshot:draft.snapshot}),JSON.stringify(draft.snapshot));
      status("Облачный черновик открыт. Проверьте ответы и сохраните результат в профиль.",false);
     }
    }catch(e){status("Не удалось открыть черновик: "+String(e?.message||"ошибка подключения"),true)}
    finally{button.disabled=false;}
   };
   (modal.querySelector("#modalAuthor")||modal.querySelector(".modalhead"))?.append(button);
  }
  return button;
 }
 async function showRecovery(){
  const s=state(),cloud=window.PSY_CLOUD;
  const btn=recoveryControl();
  btn.style.display="none";
  refreshLocalRecovery();
  if(!isEditable()||!cloud?.getDraft)return;
  const key=s.methodName+"::"+s.mode;
  if(checking===key)return;
  checking=key;
  try{
   const draft=await cloud.getDraft(s.methodName,s.mode);
   if(state()?.methodName!==s.methodName||state()?.mode!==s.mode)return;
   if(draft&&!equalRows(bridge()?.get?.()?.snapshot,draft.snapshot)){
    btn.style.display="";
    btn.title="Посмотреть автосохранённую копию обследования в профиле. Заменяет текущий экран только с подтверждением.";
   }
  }catch(_){}
  finally{checking=null}
 }
 function markPending(d){pending.set(rosterKey(d),d);hold(d);}
 function acknowledge(d){
  release(d);const k=rosterKey(d),previous=pending.get(k);
  if(previous&&equalRows(previous.snapshot,d.snapshot))pending.delete(k);
 }
 function observeEdit(explicit=false){
  if(!isEditable()||state()?.assessmentId)return false;
  const d=bridge()?.get?.();if(!d)return false;
  const k=keyOf(d),previous=observed.get(k);
  observed.set(k,d.snapshot);
  if((explicit||previous&&!equalRows(previous,d.snapshot))&&filled(d.snapshot)){
   touched.add(k);markPending(d);
  }
  return touched.has(k);
 }
 function flush(){
  clearTimeout(timer);timer=null;
  const s=state();
  if(!isEditable())return;
  // Opening/clicking an older saved result must NEVER replace a newer cloud draft.
  if(s?.assessmentId)return;
  const draft=take(),cloud=window.PSY_CLOUD;
  if(!draft||!cloud?.upsertDraft)return;
  if(!observeEdit()&&!touched.has(keyOf(draft)))return;
  const key=keyOf(draft),raw=JSON.stringify(draft.snapshot);
  if(saved.get(key)===raw){acknowledge(draft);touched.delete(key);return;}
  markPending(draft);
  const next=(queue.get(key)||Promise.resolve()).catch(()=>{}).then(async()=>{
   await cloud.upsertDraft(draft);
   // Round-trip verification: do not claim that data are saved if reading them
   // back fails or the stored answers don't match the submitted snapshot.
   if(cloud.getDraft){
    const check=await cloud.getDraft(draft.methodName,draft.snapshot.calcMode);
    if(!check||!equalRows(check.snapshot,draft.snapshot))throw Error("Контрольная проверка данных в облаке не прошла");
   }
   saved.set(key,raw);
   acknowledge(draft);if(equalRows(observed.get(key),draft.snapshot))touched.delete(key);refreshLocalRecovery();
   if(state()?.methodName===draft.methodName&&state()?.mode===draft.snapshot.calcMode){
    status("Черновик сохранён в профиле и проверен · "+new Date().toLocaleTimeString("ru-RU",{hour:"2-digit",minute:"2-digit"}),false);
   }
   window.dispatchEvent(new Event("psy-draft-saved"));
  }).catch(e=>{
   if(state()?.methodName===draft.methodName)
    status("Черновик НЕ подтвержден в облаке: "+String(e?.message||"ошибка")+". Не закрывайте вкладку. Повторите сохранение в профиль.",true);
   refreshLocalRecovery();
  });
  queue.set(key,next);
 }
 function schedule(explicit=false){
  if(!observeEdit(explicit))return;
  clearTimeout(timer);timer=setTimeout(flush,850);
 }
 async function restore(){
  const s=state(),cloud=window.PSY_CLOUD;
  if(!isEditable()||!cloud?.getDraft)return;
  // Show a manual recovery path even when the pupil roster is already populated
  // or the user is viewing an older explicitly saved assessment.
  void showRecovery();
  if(s.assessmentId)return;
  const current=bridge()?.get?.()?.snapshot;
  if(filled(current))return;
  const q=new URLSearchParams(location.search);
  const forced=q.get("method")===s.methodName&&["one","class"].includes(q.get("draft"));
  const mode=forced?q.get("draft"):s.mode,key=s.methodName+"::"+mode;
  if(prompted.has(key))return;prompted.add(key);
  try{
   const draft=await cloud.getDraft(s.methodName,mode);
   if(!draft||!isEditable()||state()?.methodName!==s.methodName||state()?.mode!==s.mode||state()?.assessmentId)return;
   if(filled(bridge()?.get?.()?.snapshot))return;
   if(confirm("Восстановить облачный черновик? Участников: "+(draft.snapshot.rows?.length||0)+", ответов: "+answerCount(draft.snapshot)+". Проверьте класс.")){
    if(bridge()?.restore?.({methodName:s.methodName,snapshot:draft.snapshot})){
     saved.set(key,JSON.stringify(draft.snapshot));
     status("Черновик восстановлен из профиля.",false);
    }
   }
  }catch(_){}
 }
 document.addEventListener("input",e=>{if(e.target?.closest?.("#modal"))setTimeout(()=>schedule(),0)},true);
 document.addEventListener("change",e=>{if(e.target?.closest?.("#modal"))setTimeout(schedule,0)},true);
 document.addEventListener("click",e=>{
  if(e.target?.closest?.("#modal button")){const d=bridge()?.get?.();if(d&&isEditable()&&!observed.has(keyOf(d)))observed.set(keyOf(d),d.snapshot);setTimeout(()=>schedule(),0);}
 },true);
 window.addEventListener("psy-processing-view-change",()=>{if(isEditable()){const d=bridge()?.get?.();if(d&&!observed.has(keyOf(d)))observed.set(keyOf(d),d.snapshot);}setTimeout(restore,0)});
 window.addEventListener("psy-assessment-dirty",()=>{
  if(state()?.assessmentId){
   status("Есть несохранённые изменения в результате. Нажмите «Сохранить результат в профиль». Черновик отдельно не перезаписывается.",true);
  }else schedule(true);
 });
 window.addEventListener("psy-assessment-saved",event=>{
  const verified=event.detail?.verifiedSnapshot,methodName=event.detail?.methodName;
  if(verified&&methodName){
   const d={methodName,snapshot:verified};acknowledge(d);
   if(equalRows(observed.get(keyOf(d)),verified))touched.delete(keyOf(d));
  }
  refreshLocalRecovery();
  status("Результат сохранен в профиле, ответы проверены чтением из облака.",false);
 });
 document.addEventListener("click",e=>{if(e.target?.closest?.("#closeModal,#closeFooter,#shade"))flush();},true);
 window.addEventListener("beforeunload",event=>{
  observeEdit();
  if(!pending.size)return;
  event.preventDefault();event.returnValue="";
 });
 document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="hidden")flush()});
 window.addEventListener("pagehide",flush);
 window.PSY_DRAFTS={flush,restore,showRecovery};
})();