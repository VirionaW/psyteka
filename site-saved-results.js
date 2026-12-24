"use strict";
(function(){
 const list=document.getElementById("psyResultsList");if(!list)return;
 const cloud=window.PSY_CLOUD;
 const search=document.getElementById("savedQuery"),filter=document.getElementById("savedFilter"),team=cloud?.team;
 const teamLink=x=>team?"&"+new URLSearchParams({team,teamClass:x.class_id}):"";
 function applyFilter(){
  if(!search)return;
  let count=0;
  const needle=search.value.toLocaleLowerCase("ru").trim();
  document.querySelectorAll("#psySavedResults .psy-saved-entry").forEach(row=>{
   row.hidden=!row.querySelector(".psy-saved-info").textContent.toLocaleLowerCase("ru").includes(needle);
   if(!row.hidden)count++;
  });
  document.getElementById("savedCount").textContent="Найдено: "+count;
 }
 if(search){search.oninput=applyFilter;filter.onchange=()=>void refresh();}
 let targetPupil=null;
 let refreshToken=0;
 window.addEventListener("psy-saved-results-open",e=>{targetPupil=e.detail?.pupilId||null;if(filter&&targetPupil)filter.value="named";void refresh();});
 function text(node,value){node.textContent=value}
 const make=(tag,klass)=>{const n=document.createElement(tag);if(klass)n.className=klass;return n};

 const multiList=document.getElementById("psyMultiSavedWorkspaces");
 async function renderMultiWorkspaces(){
  if(!multiList||team)return;
  if(!cloud?.listMultiWorkspaces){multiList.textContent="Хранилище наборов пока недоступно.";return;}
  multiList.textContent="Загрузка наборов...";
  try{
   const items=await cloud.listMultiWorkspaces();
   multiList.replaceChildren();
   if(!items.length){multiList.textContent="Наборов пока нет. Создайте первый набор в рабочей зоне.";return;}
   for(const item of items){
    const row=make("div","psy-saved-entry"),desc=make("div","psy-saved-info"),
      title=make("strong"),meta=make("span"),actions=make("div","psy-saved-actions");
    text(title,item.title||"Комплексное обследование");
    const count=Array.isArray(item.method_ids)?item.method_ids.length:0;
    text(meta,"Методик: "+count+" · "+(item.participant_ref?"Участник: "+item.participant_ref+" · ":"")+
      new Date(item.updated_at).toLocaleDateString("ru-RU"));
    desc.append(title,meta);
    const open=make("a","site-btn");open.href="library.html?area=school&workspace="+encodeURIComponent(item.id);
    text(open,"Продолжить");
    const del=make("button","psy-saved-delete");del.type="button";text(del,"Удалить набор");
    del.onclick=async()=>{
      if(!confirm("Удалить только набор «"+item.title+"»? Ответы, черновики и отдельные сохраненные результаты останутся."))return;
      del.disabled=true;
      try{await cloud.deleteMultiWorkspace(item.id);await renderMultiWorkspaces();}
      catch(e){alert("Не удалось удалить набор: "+e.message);del.disabled=false;}
    };
    actions.append(open,del);row.append(desc,actions);multiList.append(row);
   }
  }catch(e){multiList.textContent="Не удалось загрузить наборы: "+String(e.message||"ошибка подключения");}
 }
 async function refresh(){
  const token=++refreshToken,selectedPupil=targetPupil;
  if(!cloud){text(list,"Облачное хранилище недоступно.");return}
  text(list,"Загрузка сохраненных обследований…");
  const kind=filter?.value||"",trash=kind==="trash";
  if(multiList){
   multiList.closest("section").hidden=!!team||!!kind;
   if(!kind&&!team)await renderMultiWorkspaces();else multiList.replaceChildren();
  }
  try{
   const [data,drafts,classes,role]=await Promise.all([
    kind==="draft"?[]:cloud.listAssessments({trash}),kind&&kind!=="draft"?[]:cloud.listDrafts(),
    team?window.PSY_PUPILS.classes():[],team?window.PSY_PUPILS.membership():null
   ]);
   const prefix=x=>team?(classes.find(c=>c.id===x.class_id)?.name||"Класс")+" · ":"";
   const writable=x=>!team||role.owner||role.rights.get(x.class_id);
   if(token!==refreshToken)return;list.replaceChildren();
   if(!data.length&&!drafts.length){text(list,trash?"Корзина пуста.":"Записей пока нет.");applyFilter();return}
   if(drafts.length){
    const head=make("h3");text(head,"Автосохраненные черновики");list.append(head);
    for(const draft of drafts){
     const row=make("div","psy-saved-entry"),desc=make("div","psy-saved-info"),
      title=make("strong"),meta=make("span"),actions=make("div","psy-saved-actions");
     text(title,prefix(draft)+draft.method_name);text(meta,(draft.calc_mode==="class"?"Группа / класс":"Один участник")+" · "+new Date(draft.updated_at).toLocaleString("ru-RU"));
     desc.append(title,meta);
     const open=make("a","site-btn");
     const standalone=draft.method_name==="Домики Ореховой (рабочий протокол)"?"orekhova-houses.html"
       :draft.method_name==="Тест Люшера (рабочий протокол)"?"luscher-tests.html":null;
     open.href=standalone?standalone+"?draft=one":
       "library.html?area=school&method="+encodeURIComponent(draft.method_name)+"&draft="+encodeURIComponent(draft.calc_mode);
     if(team)open.href+=teamLink(draft);text(open,"Продолжить");
     const del=make("button","psy-saved-delete");del.type="button";text(del,"Удалить черновик");
     del.onclick=async()=>{
      if(!confirm("Удалить черновик? Именные сохраненные результаты не затронуты."))return;
      del.disabled=true;
      try{await cloud.deleteDraft(draft.method_name,draft.calc_mode,draft.class_id);await refresh()}
      catch(e){alert("Не удалось удалить черновик: "+e.message);del.disabled=false}
     };
     actions.append(open,del);row.append(desc,actions);list.append(row);
    }
   }
   if(data.length){const head=make("h3");text(head,trash?"Корзина результатов":"Сохраненные результаты");list.append(head)}
   for(const item of data){
    const row=make("div","psy-saved-entry"),desc=make("div","psy-saved-info"),title=make("strong"),meta=make("span"),actions=make("div","psy-saved-actions");
    text(title,prefix(item)+item.title);text(meta,item.method_name+" · "+new Date(item.updated_at).toLocaleDateString("ru-RU"));
    desc.append(title,meta);
    if(trash){
     if(writable(item)){
      const restore=make("button","site-btn");text(restore,"Восстановить");
      restore.onclick=async()=>{restore.disabled=true;try{await cloud.restoreAssessment(item.id,item.updated_at);await refresh()}catch(e){alert(e.message);restore.disabled=false;}};
      actions.append(restore);
     }
     row.append(desc,actions);list.append(row);continue;
    }
    const open=make("a","site-btn");open.href="library.html?area=school&method="+encodeURIComponent(item.method_name)+"&assessment="+encodeURIComponent(item.id)+teamLink(item);text(open,"Открыть");
    const preview=make("button","site-btn");preview.type="button";text(preview,"Просмотреть");
    preview.onclick=async()=>{
     preview.disabled=true;
     try{
      const saved=await cloud.getAssessment(item.id);
      const dialog=make("dialog","psy-assessment-preview");
      dialog.style.cssText="width:min(800px,96vw);max-height:88vh;overflow:auto;border:1px solid #a9c4b5;border-radius:16px;padding:23px;background:var(--card,#fff);color:var(--ink,#233a2f)";
      const heading=make("h2");text(heading,saved.title);
      const subtitle=make("p");text(subtitle,saved.method_name+" · "+(saved.snapshot.calcMode==="class"?"Группа / класс":"Индивидуальная обработка"));
      const hint=make("p");text(hint,"Архив ответов, сохраненный независимо от изменений каталога. Для интерпретации используйте версию методики, по которой проводилось обследование.");
      dialog.append(heading,subtitle,hint);
      saved.snapshot.rows.forEach((record,index)=>{
       const section=make("section"),head=make("h3"),body=make("pre");
       text(head,record.name||"Участник "+(index+1));
       body.style.cssText="white-space:pre-wrap;overflow-wrap:anywhere;max-width:100%;padding:12px;border:1px solid #d8e5db;border-radius:10px";
       const answers=Array.isArray(record.answers)?record.answers.map((v,i)=>v!==""&&v!=null?(i+1)+": "+String(v):null).filter(Boolean):[];
       const meta=Object.fromEntries(Object.entries(record).filter(([k])=>k!=="name"&&k!=="answers"));
       const storedScore=saved.snapshot.scoreArchive?.results?.[index];
       const scoreLabel=storedScore?"\nЗафиксированный при сохранении расчет: "+JSON.stringify(storedScore,null,2):"";
       text(body,(answers.length?"Ответы: "+answers.join("; "):"Ответы не заполнены")+
        scoreLabel+(Object.keys(meta).length?"\nДополнительные данные: "+JSON.stringify(meta,null,2):""));
       section.append(head,body);dialog.append(section);
      });
      const close=make("button","site-btn");close.type="button";text(close,"Закрыть");
      close.onclick=()=>dialog.close();
      dialog.append(close);document.body.append(dialog);
      dialog.addEventListener("close",()=>dialog.remove(),{once:true});
      dialog.showModal();
     }catch(e){alert("Не удалось открыть архив: "+e.message)}
     finally{preview.disabled=false}
    };
    const del=make("button","psy-saved-delete");del.type="button";text(del,"В корзину");
    del.onclick=async()=>{
     if(!confirm("Переместить «"+item.title+"» в корзину? Ранее переданные в общие папки копии останутся доступны."))return;
     del.disabled=true;try{await cloud.deleteAssessment(item.id,item.updated_at);await refresh()}catch(e){alert("Не удалось удалить: "+e.message);del.disabled=false}
    };
    const merge=make("a","site-btn");
    merge.href="/report-builder?assessment="+encodeURIComponent(item.id);
    text(merge,"В общий документ");
    const attach=make("button","site-btn");attach.type="button";text(attach,selectedPupil?"Добавить ребенку":"Связать с классом");attach.onclick=async()=>{attach.disabled=true;try{const api=window.PSY_PUPILS;if(!api)throw Error("Рабочая зона недоступна.");if(selectedPupil){if(await api.attachAssessment(item.id,null,selectedPupil))alert("Результат связан с профилем ребенка.");return;}const classes=await api.classes();const dialog=make("dialog","org-dialog"),heading=make("h2"),select=make("select","org-input"),apply=make("button","org-btn"),cancel=make("button","org-btn"),status=make("p");text(heading,"Выберите класс");select.add(new Option("Выберите класс",""));classes.forEach(c=>select.add(new Option(c.name,c.id)));text(apply,"Связать");text(cancel,"Отмена");apply.type=cancel.type="button";cancel.onclick=()=>dialog.close();apply.onclick=async()=>{if(!select.value)return;apply.disabled=true;try{if(await api.attachAssessment(item.id,select.value)){dialog.close();alert("Результаты связаны с классом.");}}catch(e){text(status,e.message);}finally{apply.disabled=false;}};dialog.append(heading,select,apply,cancel,status);dialog.addEventListener("close",()=>dialog.remove(),{once:true});document.body.append(dialog);dialog.showModal();}catch(e){alert(e.message)}finally{attach.disabled=false;}};
    actions.append(open,preview);if(!team)actions.append(merge,attach);if(writable(item))actions.append(del);
    row.append(desc,actions);list.append(row);
   }
   applyFilter();
  }catch(e){if(token===refreshToken)text(list,"Не удалось загрузить результаты. "+e.message)}
 }
 if(!document.getElementById("psySavedResults")?.hidden)Promise.resolve(cloud?.ready).then(refresh);
 window.addEventListener("psy-person-workspace-open",()=>void renderMultiWorkspaces());
 window.addEventListener("focus",()=>{if(!document.getElementById("psySavedResults")?.hidden)refresh();else if(!document.getElementById("psyWorkspace")?.hidden)renderMultiWorkspaces()});
})();
