"use strict";
/* Combined examination: only the layout lives here. Answers and calculations
   remain in their original method sessions and private cloud drafts. */
(function(){
 const modal=document.getElementById("modal");if(!modal)return;
 const api=()=>window.PSY_MULTI_METHOD_BRIDGE,cloud=()=>window.PSY_CLOUD;
 const esc=x=>String(x??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const norm=x=>String(x||"").trim().toLocaleLowerCase("ru");
 const blank=()=>({id:null,updated_at:null,title:"Комплексное обследование",participant:"",pupilId:null,mode:"one",methods:[],columns:[],notes:{},split:false,dirty:false});
 let state=blank(),active=false,picker=false,settings=false,busy=false,loading=false,sequence=0,savedPerson="",savedPupilId=null,pendingPerson=null;
 const caseCache=new Map();
 const find=id=>api()?.methods()?.find(m=>m.id===id);
 const allowed=id=>!!find(id)&&(!window.PSY_READINESS||window.PSY_READINESS.canOpen(find(id)));
 const label=id=>{const m=find(id);return m?(window.PSY_SCHOOL_CARDS?.compose?.(m,window.PSY_FULL_METHODS?.[m.name],window.PSY_PORTFOLIO_EDITS?.[m.name]||{},window.PSY_GUIDE_STANDARD)?.title||m.name):String(id)};
 const addColumn=id=>{if(!state.columns.some(c=>c.id===id))state.columns.push({id,title:"",visible:true,custom:false})};
 const current=()=>api()?.current();
 function prepare(){
  const m=current();if(!m||modal.hidden)return false;
  if(!state.methods.includes(m.id)){if(!loading)state=blank();state.methods.push(m.id);addColumn(m.id);state.participant=m.participant||"";state.pupilId=m.pupilId||null;state.mode=m.mode||"one";}
  return true;
 }
 function status(msg,error=false){const el=modal.querySelector("#psyMultiStatus");if(el){el.textContent=msg;el.dataset.error=error?"true":"false";}}
 function mark(){state.dirty=true;const el=modal.querySelector("#psyMultiSave");if(el)el.textContent="Сохранить набор *";}
 function ensurePlus(){
  let plus=modal.querySelector("#psyMultiPlus"),head=modal.querySelector(".modalhead");
  if(head&&!plus){plus=document.createElement("button");plus.type="button";plus.id="psyMultiPlus";plus.className="psy-multi-plus";plus.innerHTML='<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>';plus.title="Добавить еще методику";plus.setAttribute("aria-label","Добавить еще методику");}
  if(head&&plus){const x=head.querySelector(".psy-star-trigger")||head.querySelector("#closeModal,.close");if(x)head.insertBefore(plus,x);else head.append(plus);}
 if(head&&plus){
  let work=head.querySelector("#psyMultiWorkspace");
  if(!work){work=document.createElement("button");work.type="button";work.id="psyMultiWorkspace";work.className="psy-multi-workspace";work.title="Открыть рабочую зону";work.setAttribute("aria-label","Открыть рабочую зону");work.innerHTML='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="6" width="18" height="15" rx="2"/><path d="M8 6V3h8v3M3 11h18M10 11v3h4v-3"/></svg><span>Рабочая зона</span>';head.insertBefore(work,plus);}
  work.hidden=!current()?.id||!allowed(current().id);work.setAttribute("aria-pressed",String(active&&state.methods.includes(current()?.id)));
 }
 }
 function shell(){
  ensurePlus();
  let bar=modal.querySelector("#psyMultiBar");
  if(!bar){bar=document.createElement("section");bar.id="psyMultiBar";bar.className="psy-multi-bar";}
  const tabs=modal.querySelector("#methodTabs");
  if(tabs)tabs.insertAdjacentElement("afterend",bar);
  return bar;
 }
 function renderBar(){
  const bar=shell();if(!bar)return;
  const chips=state.methods.map(id=>'<span class="psy-multi-chip"><button type="button" class="'+(current()?.id===id?'chosen':'')+'" data-multi-open="'+esc(id)+'" title="Открыть обработку">'+esc(label(id))+'</button>'+(state.methods.length>1?'<button type="button" class="psy-multi-remove" data-multi-remove="'+esc(id)+'" title="Убрать из набора (ответы сохранятся)" aria-label="Убрать методику">×</button>':'')+'</span>').join("");
  const names=(api()?.peek(current()?.id,"class")?.rows||[]).filter(r=>String(r.name||"").trim()).filter((r,i,rows)=>rows.findIndex(x=>r.pupilId?x.pupilId===r.pupilId:!x.pupilId&&norm(x.name)===norm(r.name))===i);
  bar.innerHTML='<strong>Методики обследования</strong><div class="psy-multi-chips">'+chips+'<button type="button" data-multi-picker="1" class="psy-multi-add">+ Добавить</button></div>'+
   '<div class="psy-multi-fields"><label>Название набора<input id="psyMultiTitle" maxlength="120" autocomplete="off" value="'+esc(state.title)+'"></label>'+
   '<label>Участник (имя или код)<input id="psyMultiPerson" maxlength="120" autocomplete="off" placeholder="Например, У-01" value="'+esc(state.participant)+'"></label>'+
   '<label>Режим<select id="psyMultiMode"><option value="one"'+(state.mode==="one"?' selected':'')+'>Один участник</option><option value="class"'+(state.mode==="class"?' selected':'')+'>Группа / класс</option></select></label>'+
   (state.mode==="class"&&names.length?'<label>Ученик из класса<select id="psyMultiSelectChild"><option value="">Выбрать ученика</option>'+names.map(n=>'<option value="'+esc(n.pupilId||n.name)+'" data-pupil-name="'+esc(n.name)+'" data-pupil-id="'+esc(n.pupilId||"")+'"'+((n.pupilId&&n.pupilId===state.pupilId)||(!state.pupilId&&norm(n.name)===norm(state.participant))?' selected':'')+'>'+esc(n.name)+'</option>').join("")+'</select></label>':'')+
   '<button type="button" data-multi-pick-pupil="1">Из списка детей</button><button type="button" data-multi-apply="1">Выбрать</button><button type="button" data-multi-from-form="1">Из формы</button>'+
   '<button type="button" data-multi-new-case="1">Новый набор</button><button type="button" id="psyMultiSave" data-multi-save="1" class="psy-multi-save">'+(busy?'Сохранение...':state.dirty?'Сохранить набор *':'Сохранить набор')+'</button></div>'+
   '<div class="psy-multi-work-actions"><a href="/report-builder" target="_blank" rel="noopener">Объединить результаты (Word)</a></div><small>Ответы хранятся отдельно в каждой методике. Набор объединяет их в одной рабочей области.</small><p id="psyMultiStatus" role="status" aria-live="polite"></p>';
 }
 function showPicker(visible=!picker){
  picker=visible;let pop=modal.querySelector("#psyMultiPicker");
  if(!visible){pop?.remove();return;}
  if(!pop){pop=document.createElement("div");pop.id="psyMultiPicker";pop.className="psy-multi-picker";pop.setAttribute("role","dialog");pop.setAttribute("aria-label","Добавить методику");pop.innerHTML='<div><strong>Добавить методику</strong><button type="button" data-multi-close="1" aria-label="Закрыть">×</button></div><input id="psyMultiSearch" type="search" placeholder="Название, автор или направление" aria-label="Поиск"><section id="psyMultiOptions"></section>';modal.append(pop);}
  renderOptions();pop.querySelector("#psyMultiSearch")?.focus();
 }
 function renderOptions(){
  const pop=modal.querySelector("#psyMultiPicker");if(!pop)return;
  const q=norm(pop.querySelector("#psyMultiSearch")?.value||"");
  const methods=(api()?.methods()||[]).filter(m=>!state.methods.includes(m.id)&&norm([m.name,m.author,m.theme].join(" ")).includes(q)).slice(0,100);
  pop.querySelector("#psyMultiOptions").innerHTML=methods.map(m=>'<button type="button" data-multi-add="'+esc(m.id)+'" '+(!allowed(m.id)?'disabled title="Методика недоступна"':'')+'><strong>'+esc(label(m.id))+'</strong><small>'+esc(m.author||m.theme||"")+'</small></button>').join("")||'<p>Ничего не найдено</p>';
 }
 let openSequence=0;
 async function open(id,score=true){
  const token=++openSequence,mode=state.mode,pupilId=state.pupilId;
  if(pupilId&&mode==="one"){
   try{
    const incoming=await window.PSY_PUPILS.selection({pupilId});
    if(token!==openSequence||state.pupilId!==pupilId||state.mode!==mode)return;
    const opened=api()?.open(id,{mode,participant:"",score:false});
    if(!opened?.ok)throw Error(opened?.reason||"Не удалось открыть методику");
    const result=window.PSY_PUPIL_BRIDGE.apply(incoming,"one");
    if(!result.ok)throw Error(result.reason);
    if(!score)api()?.open(id,{mode,participant:"",score:false});
    mount();
   }catch(e){mount();status(e.message,true);}
   return;
  }
  const res=api()?.open(id,{mode,participant:state.participant,pupilId,score});
  mount();
  if(!res?.ok)status(res?.reason||"Не удалось открыть методику",true);
 }
 function add(id){
  if(!allowed(id)||state.methods.includes(id))return;
  if(state.methods.length>=16){status("Не более 16 методик в одном наборе",true);return;}
  active=true;state.methods.push(id);addColumn(id);mark();showPicker(false);open(id,true);
 }
 function remove(id){
  if(state.methods.length<2||!state.methods.includes(id))return;
  if(!confirm("Убрать методику из набора? Ответы и результаты методики не будут удалены."))return;
  state.methods=state.methods.filter(x=>x!==id);state.columns=state.columns.filter(c=>c.id!==id);delete state.notes[id];mark();
  if(current()?.id===id)open(state.methods[0],true);else mount();
 }
 function newCase(label="",confirmed=false){
  if(!confirmed&&state.dirty&&!confirm("Настройки таблицы не сохранены. Создать новый набор без них? Исходные ответы методик не будут удалены."))return;
  const methods=[...state.methods];state=blank();state.methods=methods;methods.forEach(addColumn);
  state.participant=label;state.dirty=true;savedPerson="";savedPupilId=null;
  const url=new URL(location.href);url.searchParams.delete("workspace");
  history.replaceState(history.state,"",url.pathname+url.search+url.hash);
  mount();status("Новый набор создан. Предыдущие ответы методик не удалены.");
 }
 function calculated(id){
  const found=api()?.peek(id,state.mode),rows=found?.rows||[];
  const row=state.pupilId?rows.find(r=>r.pupilId===state.pupilId):rows.find(r=>norm(r.name)&&norm(r.name)===norm(state.participant))||
    (state.mode==="one"&&rows.length===1&&!rows[0].name?rows[0]:null);
  const d=window.PSY_FULL_METHODS?.[found?.method?.name];
  const scorer=window.PSY_MATCH_MSPSS;
  if(row&&d?.workflow==="williamsCapB50")return window.PSY_CAPB?.score(row.answers)||null;
  if(!row||!d||!scorer?.supports?.(d))return null;
  try{const z=scorer.scoring(d,row);return z?.complete?z:null;}catch(_){return null;}
 }
 function calculatedHtml(id){
  const z=calculated(id),d=window.PSY_FULL_METHODS?.[find(id)?.name];
  if(!z)return "";
  let main="Расчет выполнен";
  if(d?.workflow==="williamsCapB50"&&Number.isFinite(z.raw))main="Общий балл креативности: "+z.raw+" из 100";
  if(d?.id==="cdi-27"&&Number.isFinite(z.raw))main="Сырой балл: "+z.raw+" из 54";
  else if(d?.workflow==="phillips58"&&Number.isFinite(z.percent))main="Школьная тревожность: "+Math.round(z.percent)+"%";
  else if(d?.id==="razuvaeva-osr29"&&Number.isFinite(z.overallScore))main="Сумма ответов: "+z.overallScore+" из 29";
  const scales=Array.isArray(z.scales)?z.scales.filter(s=>Number.isFinite(s.raw)):[];
  return '<div class="psy-multi-calculated">'+esc(main)+'</div>'+
    (scales.length?'<details><summary>Баллы по шкалам</summary><ul>'+
      scales.slice(0,12).map(x=>'<li>'+esc(x.name||"Шкала")+': '+esc(x.raw)+(Number.isFinite(x.max)?' / '+esc(x.max):'')+'</li>').join("")+'</ul></details>':"");
 }

 function personKey(name,id){
  return id?"pupil:"+id: norm(name)?"label:"+norm(name):"";
 }
 function changeParticipant(name,id=null,mode=state.mode){
  const nextName=String(name||"").trim().slice(0,120),nextId=id||null;
  const before=personKey(state.participant,state.pupilId),after=personKey(nextName,nextId);
  if(before!==after){
   if(before)caseCache.set(before,JSON.parse(JSON.stringify(state)));
   const previous=state,copy=after&&caseCache.get(after);
   if(copy)state=JSON.parse(JSON.stringify(copy));
   else{
    state=blank();state.title=previous.title;
    state.methods=previous.methods.slice();
    state.columns=previous.columns.map(c=>({...c}));
    state.split=previous.split;
    state.dirty=true;
   }
   const url=new URL(location.href);
   if(state.id)url.searchParams.set("workspace",state.id);else url.searchParams.delete("workspace");
   history.replaceState(history.state,"",url.pathname+url.search+url.hash);
  }
  state.participant=nextName;state.pupilId=nextId;
  state.mode=mode==="class"?"class":"one";
  pendingPerson=null;
  if(before!==after)mark();
  mount();
 }
 function report(id){
  const m=api()?.peek(id,state.mode),people=m?.rows||[];
  let row=state.pupilId?people.find(r=>r.pupilId===state.pupilId):people.find(r=>norm(r.name)&&norm(r.name)===norm(state.participant));
  if(!row&&!state.pupilId&&state.mode==="one"&&people.length===1&&!people[0].name)row=people[0];
  if(!row&&!state.pupilId&&!state.participant&&current()?.id===id)row=people[current()?.rowIndex||0];
  const count=(Array.isArray(row?.answers)?row.answers:[]).filter(x=>x!==null&&x!==undefined&&x!=="").length;
  return {count,total:m?.questions||null};
 }
 const visible=()=>state.columns.filter(c=>c.visible!==false&&(c.custom||state.methods.includes(c.id)));
 const value=id=>typeof state.notes[id]==="string"?state.notes[id]:"";
 function cell(c){
  let top="";
  if(!c.custom){const r=report(c.id);top='<div class="psy-multi-result">Ответов: '+r.count+(r.total?" из "+r.total:"")+'</div>'+calculatedHtml(c.id)+'<button type="button" class="psy-multi-link" data-multi-open="'+esc(c.id)+'">Открыть обработку</button>';}
  return top+'<textarea data-multi-note="'+esc(c.id)+'" maxlength="5000" rows="2" placeholder="'+(c.custom?'Значение':'Комментарий специалиста')+'" aria-label="Комментарий к колонке '+esc(c.title||label(c.id))+'">'+esc(value(c.id))+'</textarea>';
 }
 function table(){
  const cols=visible();if(!cols.length)return '<p>Все колонки скрыты. Верните их через настройки.</p>';
  const person=esc(state.participant||"Не выбран");
  if(state.split)return '<div class="psy-multi-split">'+cols.map(c=>'<div><h4>'+esc(c.title||label(c.id))+'</h4><table><thead><tr><th>Участник</th><th>'+esc(c.title||label(c.id))+'</th></tr></thead><tbody><tr><td>'+person+'</td><td>'+cell(c)+'</td></tr></tbody></table></div>').join("")+'</div>';
  return '<div class="psy-multi-scroll"><table><thead><tr><th>Участник</th>'+cols.map(c=>'<th>'+esc(c.title||label(c.id))+'</th>').join("")+'</tr></thead><tbody><tr><td>'+person+'</td>'+cols.map(c=>'<td>'+cell(c)+'</td>').join("")+'</tr></tbody></table></div>';
 }
 function settingsHtml(){
  if(!settings)return "";
  return '<div class="psy-multi-settings"><strong>Редактирование колонок</strong><small>Скрытие колонки не затрагивает ответы.</small>'+state.columns.map((c,i)=>'<div><label><input type="checkbox" data-multi-visible="'+esc(c.id)+'"'+(c.visible!==false?' checked':'')+'> Показать</label><input type="text" data-multi-title="'+esc(c.id)+'" maxlength="100" value="'+esc(c.title||label(c.id))+'" aria-label="Название столбца"><button type="button" data-multi-left="'+esc(c.id)+'"'+(i===0?' disabled':'')+'>←</button><button type="button" data-multi-right="'+esc(c.id)+'"'+(i===state.columns.length-1?' disabled':'')+'>→</button>'+(c.custom?'<button type="button" data-multi-delete="'+esc(c.id)+'">×</button>':'')+'</div>').join("")+'</div>';
 }
 function renderTable(){
  const body=modal.querySelector("#modalBody");if(!body)return;
  let section=body.querySelector("#psyMultiTable");
  if(state.methods.length<2||!["score","processing"].includes(current()?.tab)){section?.remove();return;}
  if(!section){section=document.createElement("section");section.id="psyMultiTable";section.className="psy-multi-table";body.append(section);}
  if(document.activeElement?.matches?.("#psyMultiTable textarea[data-multi-note]"))return;
  section.innerHTML='<header><h3>Сводная таблица обследования</h3><p>Объединение результатов выбранных методик. Исходные ответы не меняются.</p></header>'+
   '<nav><button type="button" data-multi-settings="1">'+(settings?'Скрыть настройки':'Настроить колонки')+'</button><button type="button" data-multi-split="1">'+(state.split?'Общая таблица':'Отдельные таблицы')+'</button><button type="button" data-multi-new="1">+ Колонка</button><button type="button" data-multi-export="1">Скачать CSV</button></nav>'+
   settingsHtml()+table()+'<small>Подсчеты и интерпретации выполняются внутри соответствующих методик. Текст в колонках специалист редактирует самостоятельно.</small>';
 }
 function clearWorkspaceUI(){
  modal.querySelector("#psyMultiBar")?.remove();
  modal.querySelector("#psyMultiTable")?.remove();
 }
 function mount(){
  const m=current();
  if(!m||modal.hidden){clearWorkspaceUI();return;}
  ensurePlus();
  if(active&&!state.methods.includes(m.id)){if(!loading){active=false;showPicker(false);}clearWorkspaceUI();return;}
  if(!active||!["score","processing"].includes(m.tab)){clearWorkspaceUI();return;}
  renderBar();renderTable();
 }
 function beginWorkspace(){
 const m=current();if(!m||modal.hidden||!allowed(m.id))return;
 if(!active&&state.methods.length&&!state.methods.includes(m.id)){
  if(state.dirty&&!confirm("Настройки предыдущего набора не сохранены. Открыть новый набор? Ответы методик не будут удалены."))return;
  state=blank();settings=false;
 }
 if(!prepare())return;
 active=true;showPicker(false);
 if(["score","processing"].includes(m.tab)){mount();return;}
 if(typeof setTab==="function")setTab("score");
 mount();
}
function beginPicker(){
  if(picker){showPicker(false);return;}
  const m=current();if(!m||modal.hidden)return;
  // A normal method opening must never create or show a workspace.
  // Seed the workspace only after an explicit click on the header plus.
  if(!active&&!state.id&&state.methods.length<2)state=blank();
  if(!prepare())return;
  if(state.methods.length>1||state.id){active=true;mount();}
  showPicker(true);
 }
 if(typeof MutationObserver!=="undefined"){
  new MutationObserver(()=>{
   if(modal.hidden){active=false;showPicker(false);clearWorkspaceUI();}
  }).observe(modal,{attributes:true,attributeFilter:["hidden"]});
 }
 async function save(){
  if(busy)return;
  if(!cloud()?.saveMultiWorkspace){status("Не удалось подключиться к личному кабинету",true);return;}
  busy=true;modal.querySelector("#psyMultiSave").textContent="Сохранение...";
  window.PSY_DRAFTS?.flush?.();
  const data={id:state.id,updated_at:state.updated_at,title:state.title,participant_ref:state.participant,mode:state.mode,method_ids:[...state.methods],layout:{columns:state.columns.map(x=>({...x})),notes:{...state.notes},split:state.split,pupilId:state.pupilId}};
  try{
   const saved=await cloud().saveMultiWorkspace(data);
   state.id=saved.id;state.updated_at=saved.updated_at;state.dirty=false;savedPerson=state.participant;savedPupilId=state.pupilId;
   const url=new URL(location.href);url.searchParams.set("workspace",saved.id);history.replaceState(history.state,"",url.pathname+url.search+url.hash);
   status("Набор сохранен в кабинете. Ответы методик хранятся отдельно.");
  }catch(e){status("Ошибка сохранения: "+String(e.message||"нет подключения"),true);}
  finally{busy=false;const btn=modal.querySelector("#psyMultiSave");if(btn)btn.textContent=state.dirty?"Сохранить набор *":"Сохранить набор";}
 }
 function csv(x){let t=String(x??"");if(/^[=+@-]/.test(t.trimStart()))t="'"+t;return '"'+t.replace(/"/g,'""')+'"';}
 function exportValue(c){
  if(c.custom)return value(c.id);
  const z=calculated(c.id),d=window.PSY_FULL_METHODS?.[find(c.id)?.name],r=report(c.id);
  const pieces=["Заполнено: "+r.count+(r.total?" из "+r.total:"")];
  if(z){
   if(d?.id==="cdi-27"&&Number.isFinite(z.raw))pieces.push("Сырой балл: "+z.raw);
   else if(d?.workflow==="phillips58"&&Number.isFinite(z.percent))pieces.push("Школьная тревожность: "+Math.round(z.percent)+"%");
   else if(d?.id==="razuvaeva-osr29"&&Number.isFinite(z.overallScore))pieces.push("Сумма: "+z.overallScore);
   if(Array.isArray(z.scales))for(const scale of z.scales.slice(0,12))
    if(Number.isFinite(scale.raw))pieces.push(String(scale.name||"Шкала")+": "+scale.raw+(Number.isFinite(scale.max)?"/"+scale.max:""));
  }
  if(value(c.id))pieces.push("Комментарий: "+value(c.id));
  return pieces.join("; ");
 }
 function exportCsv(){
  const cols=visible();if(!cols.length){status("Нет видимых колонок",true);return;}
  const headings=["Участник",...cols.map(c=>c.title||label(c.id)),"Число внесенных ответов"].map(csv).join(";");
  const body=[state.participant,...cols.map(exportValue),cols.filter(c=>!c.custom).map(c=>label(c.id)+": "+report(c.id).count).join("; ")].map(csv).join(";");
  const blob=new Blob(["\ufeff",headings,"\r\n",body,"\r\n"],{type:"text/csv;charset=utf-8"});
  const link=document.createElement("a"),uri=URL.createObjectURL(blob);link.href=uri;link.download="metolaria_multi_methods.csv";document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(uri),1200);
 }
 function move(id,delta){const i=state.columns.findIndex(c=>c.id===id),j=i+delta;if(i<0||j<0||j>=state.columns.length)return;[state.columns[i],state.columns[j]]=[state.columns[j],state.columns[i]];mark();renderTable();}
 modal.addEventListener("click",event=>{
  const b=event.target.closest("#psyMultiWorkspace,#psyMultiPlus,[data-multi-picker],[data-multi-close],[data-multi-add],[data-multi-open],[data-multi-remove],[data-multi-apply],[data-multi-from-form],[data-multi-pick-pupil],[data-multi-save],[data-multi-new-case],[data-multi-settings],[data-multi-split],[data-multi-new],[data-multi-left],[data-multi-right],[data-multi-delete],[data-multi-export]");
  if(!b)return;
  if(b.id==="psyMultiWorkspace")beginWorkspace();
  else if(b.id==="psyMultiPlus")beginPicker();
  else if(b.dataset.multiPicker!==undefined&&active)showPicker();
  else if(b.dataset.multiClose!==undefined)showPicker(false);
  else if(b.dataset.multiAdd)add(b.dataset.multiAdd);
  else if(b.dataset.multiOpen)open(b.dataset.multiOpen,true);
  else if(b.dataset.multiRemove)remove(b.dataset.multiRemove);
  else if(b.dataset.multiApply!==undefined){const c=current();if(c)open(c.id,true);}
  else if(b.dataset.multiPickPupil!==undefined){if(window.PSY_PUPIL_PICKER?.open)void window.PSY_PUPIL_PICKER.open();else status("Список детей пока недоступен. Проверьте вход в кабинет.",true);}
  else if(b.dataset.multiFromForm!==undefined){const c=current();if(c?.participant){changeParticipant(c.participant,c.pupilId||null,c.mode);}else status("В открытой форме участник пока не выбран",true);}
  else if(b.dataset.multiSave!==undefined)void save();
  else if(b.dataset.multiNewCase!==undefined)newCase();
  else if(b.dataset.multiSettings!==undefined){settings=!settings;renderTable();}
  else if(b.dataset.multiSplit!==undefined){state.split=!state.split;mark();renderTable();}
  else if(b.dataset.multiNew!==undefined){const id="custom:"+(++sequence)+"-"+Math.random().toString(36).slice(2,8);state.columns.push({id,title:"Дополнительная колонка",visible:true,custom:true});settings=true;mark();renderTable();}
  else if(b.dataset.multiLeft)move(b.dataset.multiLeft,-1);
  else if(b.dataset.multiRight)move(b.dataset.multiRight,1);
  else if(b.dataset.multiDelete){state.columns=state.columns.filter(c=>c.id!==b.dataset.multiDelete);delete state.notes[b.dataset.multiDelete];mark();renderTable();}
  else if(b.dataset.multiExport!==undefined)exportCsv();
 });
 modal.addEventListener("input",event=>{
  const el=event.target;
  if(el.id==="psyMultiSearch")renderOptions();
  else if(el.id==="psyMultiTitle"){state.title=el.value.slice(0,120);mark();}
  else if(el.id==="psyMultiPerson"){pendingPerson=el.value.trim().slice(0,120);}
  else if(el.dataset.multiNote!==undefined){state.notes[el.dataset.multiNote]=el.value;mark();}
  else if(el.dataset.multiTitle!==undefined){const c=state.columns.find(x=>x.id===el.dataset.multiTitle);if(c){c.title=el.value.slice(0,100);mark();}}
 });
 modal.addEventListener("change",event=>{
  const el=event.target;
  if(el.id==="psyMultiMode"){state.mode=el.value==="class"?"class":"one";mark();const c=current();if(c)open(c.id,true);}
  else if(el.id==="psyMultiSelectChild"){
   const option=el.selectedOptions?.[0],name=String(option?.dataset?.pupilName||"").trim(),id=option?.dataset?.pupilId||null;
   if(!name)return;
   changeParticipant(name,id,"class");
   const c=current();if(c)void open(c.id,true);
  }
  else if(el.id==="psyMultiPerson"){
   if(pendingPerson!==null)changeParticipant(pendingPerson,null,state.mode);
   else renderTable();
  }
  else if(el.dataset.multiVisible!==undefined){const c=state.columns.find(x=>x.id===el.dataset.multiVisible);if(c){c.visible=el.checked;mark();renderTable();}}
  else if(el.dataset.multiTitle!==undefined)renderTable();
 });
 modal.addEventListener("keydown",event=>{if(event.key==="Escape"&&picker){event.stopPropagation();showPicker(false);}});
 document.addEventListener("pointerdown",event=>{if(picker&&!event.target.closest("#psyMultiPicker,#psyMultiPlus,[data-multi-picker]"))showPicker(false);},true);
 async function restore(saved){
  if(!saved||!Array.isArray(saved.method_ids))return;
  loading=true;active=true;state=blank();state.id=saved.id;state.updated_at=saved.updated_at;
  state.title=String(saved.title||state.title).slice(0,120);state.participant=String(saved.participant_ref||"").slice(0,120);state.mode=saved.mode==="class"?"class":"one";state.pupilId=typeof saved.layout?.pupilId==="string"?saved.layout.pupilId:null;
  state.methods=[...new Set(saved.method_ids.filter(allowed))].slice(0,16);
  state.columns=(Array.isArray(saved.layout?.columns)?saved.layout.columns:[]).filter(c=>c&&typeof c.id==="string"&&(c.custom||state.methods.includes(c.id))).map(c=>({id:c.id,title:String(c.title||"").slice(0,100),visible:c.visible!==false,custom:!!c.custom}));
  state.notes=saved.layout?.notes&&typeof saved.layout.notes==="object"&&!Array.isArray(saved.layout.notes)?{...saved.layout.notes}:{};
  state.split=!!saved.layout?.split;state.dirty=false;savedPerson=state.participant;savedPupilId=state.pupilId;
  state.methods.forEach(addColumn);
  if(state.methods.length){await open(state.methods[0],true);}else active=false;
  loading=false;mount();
  status("Набор загружен из кабинета. Ответы открывайте из облачных черновиков методик.");
 }
 async function start(){
  const params=new URLSearchParams(location.search),id=params.get("workspace");
  if(id){
   try{if(!cloud()?.getMultiWorkspace)throw Error("Нет подключения к кабинету");await cloud().ready;await restore(await cloud().getMultiWorkspace(id));}
   catch(e){mount();status("Набор не загружен: "+String(e.message||"ошибка"),true);}
  }else if(params.get("multi")==="1"){
   const m=(api()?.methods()||[]).find(x=>allowed(x.id));if(m){api()?.open(m.id,{score:false});mount();beginPicker();}
  }
 }
 window.addEventListener("psy-pupil-selected",event=>{
  const c=current();if(!active||!c||!state.methods.includes(c.id)||!c.pupilId||!["one","class"].includes(event.detail?.mode))return;
  if(state.pupilId===c.pupilId&&state.mode===event.detail.mode)return;
  changeParticipant(c.participant,c.pupilId,event.detail.mode);
 });
 window.PSY_MULTI_METHOD={mount,restore};
 if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",()=>void start(),{once:true});else void start();
})();