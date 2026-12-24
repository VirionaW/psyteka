"use strict";
/* Book-index tabs for the account's saved results of the currently opened method.
   The tabs live beside (not inside) the processing modal. No pupil data is stored here. */
(function(){
 const modal=document.getElementById("modal");
 if(!modal)return;
 const notebook=document.createElement("aside");
 notebook.className="psy-result-notebook";
 notebook.hidden=true;
 notebook.setAttribute("aria-label","Сохраненные результаты этой методики");
 const heading=document.createElement("div");
 heading.className="psy-result-notebook-head";
 const back=document.createElement("button");
 back.type="button";
 back.className="psy-result-notebook-back";
 back.textContent="← Чистый бланк";
 back.hidden=true;
 back.setAttribute("aria-label","Вернуться к чистому бланку обработки");
 const title=document.createElement("strong");
 title.textContent=window.PSY_CLOUD?.team?"Результаты класса":"Мои результаты";
 const sub=document.createElement("span");
 sub.className="psy-result-notebook-sub";
 const toggle=document.createElement("button");
 toggle.type="button";
 toggle.className="psy-result-notebook-toggle";
 toggle.textContent="Скрыть";
 toggle.title="Скрыть список сохранений";
 toggle.setAttribute("aria-label","Скрыть список сохраненных результатов");
 toggle.setAttribute("aria-expanded","true");
 heading.append(toggle,title,sub);
 const list=document.createElement("nav");
 list.className="psy-result-notebook-tabs";
 list.setAttribute("aria-label","Переключить сохраненный результат");
 const message=document.createElement("p");
 message.className="psy-result-notebook-empty";
 notebook.append(heading,list,message);
 document.body.append(notebook);
 // Put the return button in the top of the portfolio/processing window, not
 // in the left gutter where the tabs may be partially off-screen.
 const modalHead=modal.querySelector(".modalhead");
 if(modalHead)modalHead.insertBefore(back,modal.querySelector("#closeModal")||null);
 else heading.prepend(back);

 let records=[],cachedMethod="",loadPromise=null,requestId=0,loading=false,error="",collapsed=false,removing=new Set();
 toggle.addEventListener("click",()=>{
  collapsed=!collapsed;
  toggle.textContent=collapsed?"Показать":"Скрыть";
  toggle.title=collapsed?"Показать сохраненные результаты":"Скрыть список сохранений";
  toggle.setAttribute("aria-label",toggle.title);
  toggle.setAttribute("aria-expanded",String(!collapsed));
  notebook.classList.toggle("is-collapsed",collapsed);
  position();
 });
 const getState=()=>window.PSY_PROCESSING_NOTEBOOK?.getState?.()||null;
 back.addEventListener("click",()=>{
  const controller=window.PSY_PROCESSING_NOTEBOOK;
  if(!controller?.openBlank)return;
  const changed=controller.openBlank();
  if(changed)render();
 });
 // Keep the result bookmarks outside the unchanged modal. When the left
 // gutter is too narrow for readable bookmarks, give them their own row inside
 // the dialog rather than covering the assessment or disappearing off-screen.
 function position(){
  if(notebook.hidden||modal.hidden)return;
  const rect=modal.getBoundingClientRect();
  const viewportWidth=document.documentElement.clientWidth;
  const viewportHeight=document.documentElement.clientHeight;
  const gutter=Math.max(0,Math.floor(rect.left)-6);
  const inline=gutter<112||rect.right>viewportWidth+1;
  if(inline&&!notebook.classList.contains("is-inline")){
   notebook.classList.add("is-inline");
   const anchor=Array.from(modal.children).find(x=>x.classList.contains("method-tabs"))
    ||modal.querySelector(".modalbody")||modal.querySelector(".modalfoot");
   if(anchor&&anchor.parentElement===modal)modal.insertBefore(notebook,anchor);
   else modal.appendChild(notebook);
  }else if(!inline&&notebook.classList.contains("is-inline")){
   notebook.classList.remove("is-inline");
   document.body.appendChild(notebook);
  }
  if(inline){
   notebook.classList.remove("is-compact");
   notebook.style.width="100%";
   notebook.style.left="";
   notebook.style.top="";
   notebook.style.maxHeight="";
   return;
  }
  const width=collapsed?Math.min(68,gutter):Math.min(228,gutter);
  notebook.classList.toggle("is-compact",!collapsed&&width<170);
  notebook.style.width=width+"px";
  notebook.style.left=Math.round(rect.left-width)+"px";
  const top=Math.max(8,Math.min(Math.round(rect.top+Math.min(100,Math.max(50,rect.height*.09))),viewportHeight-110));
  notebook.style.top=top+"px";
  notebook.style.maxHeight=Math.max(90,Math.min(Math.floor(rect.bottom)-top-8,viewportHeight-top-12))+"px";
 }
 function render(){
  const state=getState();
  const visible=!!state?.visible&&(state.tab==="score"||state.tab==="processing");
  if(!visible){notebook.hidden=true;back.hidden=true;modal.classList.remove("psy-notebook-open");return}
  modal.classList.add("psy-notebook-open");
  notebook.hidden=false;
  notebook.classList.toggle("is-collapsed",collapsed);
  back.hidden=false;
  sub.textContent=state.mode==="class"?"Групповые":"Индивидуальные";
  list.replaceChildren();
  message.hidden=true;
  const shown=records.filter(x=>x.calcMode===state.mode)
   .sort((a,b)=>String(a.title||"").localeCompare(String(b.title||""),"ru"));
  if(loading){message.textContent="Загружаем записи…";message.hidden=false}
  else if(error){message.textContent=error;message.hidden=false}
  else if(!shown.length){message.textContent="Пока нет сохраненных результатов";message.hidden=false}
  shown.forEach((item,index)=>{
   const entry=document.createElement("div");
   entry.className="psy-result-notebook-entry";
   entry.dataset.index=String(index%6);
   const b=document.createElement("button");
   b.type="button";
   b.className="psy-result-notebook-tab";
   b.dataset.index=String(index%6);
   b.title=item.title||"Сохраненный результат";
   b.setAttribute("aria-label","Открыть результат: "+(item.title||"Без названия"));
   b.setAttribute("aria-current",String(state.assessmentId===item.id));
   if(state.assessmentId===item.id)b.classList.add("is-current");
   const text=document.createElement("span");
   text.className="psy-result-notebook-title";
   text.textContent=item.title||"Без названия";
   const time=document.createElement("small");
   time.textContent=item.updated_at?new Intl.DateTimeFormat("ru-RU",{day:"numeric",month:"short"}).format(new Date(item.updated_at)):"";
   b.append(text,time);
   b.addEventListener("click",async()=>{
    if(getState()?.assessmentId===item.id)return;
    b.disabled=true;
    try{
     const ok=await window.PSY_PROCESSING_NOTEBOOK.openSaved(item.id);
     if(ok)render();
    }catch(e){message.textContent="Не удалось открыть: "+(e?.message||"ошибка загрузки");message.hidden=false}
    finally{b.disabled=false}
   });
   const del=document.createElement("button");
   del.type="button";
   del.className="psy-result-notebook-delete";
   del.textContent="×";
   del.title="Удалить сохранение";
   del.setAttribute("aria-label","Удалить сохранение: "+(item.title||"Без названия"));
   del.disabled=removing.has(item.id);
   del.addEventListener("click",async()=>{
    if(removing.has(item.id))return;
    if(!confirm("Переместить «"+(item.title||"Без названия")+"» в корзину рабочей зоны? Общие копии в папках организации останутся доступны."))return;
    const cloud=window.PSY_CLOUD;
    if(!cloud?.deleteAssessment){message.textContent="Удаление недоступно: войдите в профиль.";message.hidden=false;return;}
    removing.add(item.id);del.disabled=true;b.disabled=true;
    try{
     await cloud.deleteAssessment(item.id,item.updated_at);
     window.PSY_PROCESSING_NOTEBOOK?.detachDeleted?.(item.id);
     records=records.filter(x=>x.id!==item.id);
     render();
    }catch(e){
     message.textContent="Не удалось удалить сохранение: "+(e?.message||"ошибка подключения");
     message.hidden=false;
     b.disabled=false;del.disabled=false;
    }finally{removing.delete(item.id)}
   });
   entry.append(b,del);
   list.append(entry);
  });
  requestAnimationFrame(position);
 }
 async function refresh(force){
  const state=getState();
  if(!state?.methodName)return;
  if(!force&&cachedMethod===state.methodName){render();return}
  const target=state.methodName,seq=++requestId;
  cachedMethod=target;records=[];loading=true;error="";render();
  try{
   const cloud=window.PSY_CLOUD;
   if(!cloud){error="Для записей нужен вход в профиль";return}
   const result=await cloud.listAssessments({methodName:target});
   if(seq!==requestId)return;
   records=Array.isArray(result)?result:[];error="";
  }catch(e){if(seq===requestId)error=/Войдите/i.test(e?.message||"")?"Войдите в профиль, чтобы увидеть записи":"Не удалось загрузить записи"}
  finally{if(seq===requestId){loading=false;render()}}
 }
 window.addEventListener("psy-processing-view-change",()=>{
  const state=getState();
  if(!state?.visible||!["score","processing"].includes(state.tab)){render();return}
  refresh(false);
 });
 window.addEventListener("psy-assessment-saved",()=>{cachedMethod="";refresh(true)});
 window.addEventListener("resize",()=>requestAnimationFrame(position),{passive:true});
 try{new ResizeObserver(()=>requestAnimationFrame(position)).observe(modal)}catch(_){}
 const oldModalHidden=()=>{if(modal.hidden)render()};
 new MutationObserver(oldModalHidden).observe(modal,{attributes:true,attributeFilter:["hidden"]});
})();
