"use strict";
(function(){
 const $=id=>document.getElementById(id),api=window.PSY_PUPILS;
 let classes=[],pupils=[],group="all",selected=null,methodTarget=null,seq=0,busy=false;
 const roster=window.PSY_SCHOOL_ROSTER;
 roster.mount($("pNames"));
 $("pEditSex").onchange=()=>roster.mark($("pEditSex"),$("pEditSex").value);
 const query=new URLSearchParams(location.search);
 function zone(view,target=null){$("pPersonalContent").hidden=false;$("pPersonalZone").setAttribute("aria-expanded","true");$("pRosterContent").hidden=view==="archive";$("psySavedResults").hidden=view!=="archive";$("pRosterTab").setAttribute("aria-pressed",String(view!=="archive"));$("pArchiveTab").setAttribute("aria-pressed",String(view==="archive"));if(view==="archive")window.dispatchEvent(new CustomEvent("psy-saved-results-open",{detail:{pupilId:target}}));else void init();}
 $("pPersonalZone").onclick=()=>zone("roster");$("pRosterTab").onclick=()=>zone("roster");$("pArchiveTab").onclick=()=>zone("archive");
 $("pPersonAttach").onclick=()=>zone("archive",selected);
 let workspaceSeq=0,workspacePerson=null,chosenMethods=new Set(),preferredMethod=query.get("methodId");
 let resultScope=null,resultToken=0,resultRows=[],resultFilter="";
 const el=(tag,text,cls)=>{const x=document.createElement(tag);if(text!=null)x.textContent=text;if(cls)x.className=cls;return x;};
 const btn=(label,fn)=>{const b=el("button",label,"org-btn");b.type="button";b.onclick=fn;return b;};
 const say=(s,error=false)=>{$("pStatus").hidden=!s;$("pStatus").textContent=s;$("pStatus").dataset.error=String(error);};
 const norm=s=>String(s||"").trim().toLocaleLowerCase("ru");
 const clsName=id=>classes.find(c=>c.id===id)?.name||"Без класса";
 function fill(s,v){s.replaceChildren(new Option("Без класса",""));classes.forEach(c=>s.add(new Option(c.name,c.id)));s.value=v||"";}
 async function run(fn){if(busy)return;busy=true;try{await fn();}catch(e){say("Не удалось выполнить действие: "+e.message,true);}finally{busy=false;}}
 function render(){
  const groups=$("pClasses");groups.replaceChildren();
  [["all","Все дети"],["none","Без класса"],...classes.map(c=>[c.id,c.name])].forEach(([id,label])=>{
   const n=pupils.filter(p=>!p.archived&&(id==="all"||id==="none"&&!p.class_id||p.class_id===id)).length;
   const b=btn(label+" · "+n,()=>{group=id;selected=null;$("pProfile").hidden=true;clearResults();render();if(classes.some(c=>c.id===id))void showResults({classId:id});});b.setAttribute("aria-pressed",String(group===id));groups.append(b);
  });
  const visible=pupils.filter(p=>($("pArchived").checked||!p.archived)&&(group==="all"||group==="none"&&!p.class_id||p.class_id===group)&&norm(p.name).includes(norm($("pSearch").value)));
  $("pListTitle").textContent=(group==="all"?"Все дети":group==="none"?"Без класса":clsName(group))+" · "+visible.length;
  $("pClassMethod").hidden=!classes.some(c=>c.id===group)||!pupils.some(p=>p.class_id===group&&!p.archived);$("pClassResults").hidden=!classes.some(c=>c.id===group);
  fill($("pAddClass"),classes.some(c=>c.id===group)?group:$("pAddClass").value);
  $("pList").replaceChildren();
  visible.forEach(p=>{const b=btn(p.name+(p.sex==="f"?" · Д":p.sex==="m"?" · М":"")+(p.archived?" · архив":""),()=>open(p.id));b.setAttribute("aria-pressed",String(selected===p.id));roster.mark(b,p.sex);$("pList").append(b);});
  if(!visible.length)$("pList").textContent="В списке пока нет детей.";
 }
 async function load(){[classes,pupils]=await Promise.all([api.classes(),api.pupils()]);render();}
 async function open(id){
  const p=pupils.find(x=>x.id===id);if(!p)return;if(selected!==id)clearResults();selected=id;render();$("pPersonWord").href="/report-builder?"+new URLSearchParams({pupil:id});
  $("pProfile").hidden=false;$("pTitle").textContent=p.name;void showResults({pupilId:id});$("pSubtitle").textContent=clsName(p.class_id)+(p.sex==="f"?" · Девочка":p.sex==="m"?" · Мальчик":" · Пол не указан")+(p.archived?" · архив":"");$("pMethod").disabled=p.archived;$("pNewWorkspace").disabled=p.archived;
  if(query.get("work")==="1"&&$("pPersonWorkspace").hidden){$("pPersonWorkspace").hidden=false;$("pWorkToggle").setAttribute("aria-expanded","true");}
  if(!$("pPersonWorkspace").hidden)void renderWorkspaces(id);
  const host=$("pHistory"),n=++seq;host.textContent="Загружаем историю…";
  try{const items=await api.history(id);if(n!==seq)return;host.replaceChildren();
   if(!items.length)host.textContent="Пока нет связанных сохраненных обследований.";
   items.forEach(r=>{const box=el("div",null,"psy-pupil-history-item");box.append(el("strong",r.method_name),el("small",r.title+" · "+new Date(r.created_at).toLocaleDateString("ru-RU")+(r.calc_mode==="class"?" · класс":" · индивидуально")));const a=el("a","Открыть результат","org-btn");a.href="/library?"+new URLSearchParams({method:r.method_name,assessment:r.id,pupil:id});a.target="_blank";a.rel="noopener noreferrer";box.append(a,btn("Показать результат",()=>showResults({pupilId:id},r.method_name)));host.append(box);});
  }catch(e){if(n===seq)host.textContent="Не удалось загрузить историю: "+e.message;}
 }
 async function renderWorkspaces(id){
  const host=$("pWorkspaces"),token=++workspaceSeq;host.textContent="Загружаем наборы…";
  try{
   const items=await api.workspaces(id);if(token!==workspaceSeq||selected!==id)return;host.replaceChildren();
   if(!items.length)host.textContent="У этого человека пока нет наборов обследований.";
   items.forEach(w=>{
    const row=el("div",null,"psy-pupil-history-item");
    const names=(w.method_ids||[]).map(id=>(window.PSY_CATALOG||[]).find(m=>m.id===id)?.name||"Методика");
    const link=el("a","Открыть обработку набора","org-btn");
    link.href="/library?"+new URLSearchParams({workspace:w.id,workspacePupil:id});link.target="_blank";link.rel="noopener noreferrer";
    row.append(el("strong",w.title),el("small",names.join(", ")),link);host.append(row);
   });
  }catch(e){if(token===workspaceSeq&&selected===id)host.textContent="Не удалось загрузить наборы: "+e.message;}
 }
 function clearResults(){resultToken++;resultScope=null;resultRows=[];$("pResults").hidden=true;$("pResultSummary").hidden=true;}
 function summarize(score){
  if(score==null)return "Расчет не зафиксирован";
  if(typeof score!=="object")return String(score);
  const fields={raw:"Балл",total:"Общий балл",overallScore:"Общий балл",score:"Балл",percent:"Процент",index:"Индекс",level:"Уровень",caption:"Интерпретация",interpretation:"Интерпретация"};
  const parts=Object.entries(fields).filter(([k])=>["number","string"].includes(typeof score[k])).map(([k,label])=>label+": "+score[k]+(k==="percent"?"%":""));
  if(Array.isArray(score.scales))score.scales.forEach(s=>{if(!s||typeof s!=="object")return;const value=s.raw??s.score??s.total??s.percent??s.value;const label=s.name||s.label||s.title;if(label!=null&&["string","number"].includes(typeof value))parts.push(label+": "+value+(s.raw==null&&s.score==null&&s.total==null&&s.percent!=null?"%":""));});
  return parts.length?parts.join("; "):JSON.stringify(score);
 }
 function extractRows(source,persons){
  const names=new Map(persons.map(p=>[p.id,p.name])),snapshot=source.snapshot||{},result=[];
  const add=(rows,scores,variant="")=>(rows||[]).forEach((r,i)=>{
   if(!names.has(r?.pupilId))return;
   result.push({id:source.id,pupilId:r.pupilId,name:names.get(r.pupilId),method:source.method_name,title:source.title,date:source.updated_at||source.created_at,variant,score:summarize(scores?.[i]),archivedScore:scores?.[i]??null});
  });
  const banks=snapshot.sociometryVariants?.banks;
  if(banks&&typeof banks==="object"&&Object.keys(banks).length){
   Object.entries(banks).forEach(([variant,bank])=>add(bank.rows,variant===snapshot.sociometryVariants.active?snapshot.scoreArchive?.results:[],variant));
  }else add(snapshot.rows,snapshot.scoreArchive?.results);
  return result;
 }
 function metrics(z){
  const out={};if(!z||typeof z!=="object")return out;
  const fields={raw:"Балл",total:"Общий балл",overallScore:"Общий балл",score:"Балл",percent:"Процент",index:"Индекс",level:"Уровень",caption:"Интерпретация",interpretation:"Интерпретация"};
  for(const [k,label] of Object.entries(fields))if(["number","string"].includes(typeof z[k]))out[label]=z[k]+(k==="percent"?"%":"");
  if(Array.isArray(z.scales))for(const s of z.scales){if(!s||typeof s!=="object")continue;const label=s.name||s.label||s.title;const value=s.raw??s.score??s.total??s.percent??s.value;if(label&&["number","string"].includes(typeof value))out[String(label)]=String(value)+(s.raw==null&&s.score==null&&s.total==null&&s.percent!=null?"%":"");}
  return out;
 }
 const currentResults=()=>resultRows.filter(r=>!resultFilter||r.method===resultFilter);
 function tableData(rows){
  const columns=resultFilter?[...new Set(rows.flatMap(r=>Object.keys(metrics(r.archivedScore))))]:[];
  const variant=rows.some(r=>r.variant),fallback=!columns.length||rows.some(r=>r.archivedScore==null||!Object.keys(metrics(r.archivedScore)).length);
  return {headers:["Участник",...(!resultFilter?["Методика"]:[]),"Дата",...(variant?["Вариант"]:[]),...columns,...(fallback?["Результат"]:[])],values:r=>[r.name,...(!resultFilter?[r.method]:[]),new Date(r.date).toLocaleDateString("ru-RU"),...(variant?[r.variant||""]:[]),...columns.map(k=>metrics(r.archivedScore)[k]??""),...(fallback?[Object.keys(metrics(r.archivedScore)).length&&columns.length?"":r.score]:[])]};
 }
 function paintResults(){
  const host=$("pResultsTable"),rows=currentResults();host.replaceChildren();
  $("pResultsCsv").disabled=!rows.length;$("pResultsWord").hidden=!rows.length;$("pResultSummary").hidden=!rows.length;
  $("pFoundMethods").querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.method===resultFilter)));
  if(rows.length){const count=new Set(rows.map(r=>r.pupilId)).size,scored=rows.filter(r=>r.score!=="Расчет не зафиксирован").length;$("pResultSummaryText").textContent=(resultFilter?resultFilter+". ":"")+"Участников с сохраненными записями: "+count+". Записей с зафиксированным расчетом: "+scored+" из "+rows.length+".";if(resultFilter){const levels=new Map();for(const r of rows){const level=r.archivedScore?.level;if(typeof level==="string"&&level.trim())levels.set(level,(levels.get(level)||0)+1);}if(levels.size)$("pResultSummaryText").textContent+=" Распределение сохраненных уровней: "+[...levels].map(([level,n])=>level+" – "+n).join("; ")+".";}}
  if(resultScope){const q=new URLSearchParams(resultScope.pupilId?{pupil:resultScope.pupilId}:{classId:resultScope.classId});if(resultFilter)q.set("method",resultFilter);$("pResultsWord").href="/report-builder?"+q;}
  if(!rows.length){host.textContent="Нет связанных результатов по выбранным параметрам.";return;}
  const table=el("table"),head=el("thead"),tr=el("tr");
  const view=tableData(rows);[...view.headers,""].forEach(x=>tr.append(el("th",x)));head.append(tr);table.append(head);
  const body=el("tbody");rows.forEach(r=>{
   const line=el("tr");view.values(r).forEach((x,i)=>{const cell=el("td");if(i===0&&!resultScope?.pupilId){const link=el("button",x,"psy-person-link");link.type="button";link.onclick=()=>void open(r.pupilId);cell.append(link);}else cell.textContent=x;line.append(cell);});
   const cell=el("td"),a=el("a","Открыть","org-btn");a.href="/library?"+new URLSearchParams({method:r.method,assessment:r.id,pupil:r.pupilId});a.target="_blank";a.rel="noopener noreferrer";cell.append(a);line.append(cell);body.append(line);
  });table.append(body);host.append(table);
 }
 async function showResults(scope,method=""){
  resultScope=scope;resultFilter=method;const token=++resultToken;resultRows=[];
  $("pResults").hidden=false;$("pResultsTitle").textContent=scope.pupilId?"Результаты: "+(pupils.find(p=>p.id===scope.pupilId)?.name||"Ребенок"):"Результаты класса "+clsName(scope.classId);
  $("pResultsStatus").textContent="Загружаем сохраненные обследования…";$("pResultsTable").replaceChildren();$("pFoundMethods").replaceChildren();$("pResultSummary").hidden=true;$("pResultsCsv").disabled=true;$("pResultsWord").hidden=true;
  try{
   const data=await api.scopeHistory(scope);if(token!==resultToken)return;
   const rows=[],failed=[];
   for(let i=0;i<data.items.length;i+=5){
    const part=await Promise.allSettled(data.items.slice(i,i+5).map(x=>api.assessment(x.id)));if(token!==resultToken)return;
    part.forEach(x=>{if(x.status==="fulfilled")rows.push(...extractRows(x.value,data.persons));else failed.push(x.reason);});
   }
   resultRows=rows;const methods=[...new Set(rows.map(r=>r.method))].sort((a,b)=>a.localeCompare(b,"ru"));
   $("pResultsMethod").replaceChildren(new Option("Все методики",""),...methods.map(m=>new Option(m,m)));
   if(!methods.includes(resultFilter))resultFilter=methods[0]||"";$("pResultsMethod").value=resultFilter;
   const cards=$("pFoundMethods");for(const m of methods){const count=new Set(rows.filter(r=>r.method===m).map(r=>r.pupilId)).size;const b=btn(m+" · "+count,()=>{resultFilter=m;$("pResultsMethod").value=m;paintResults();});b.dataset.method=m;cards.append(b);}if(methods.length>1){const b=btn("Все методики",()=>{resultFilter="";$("pResultsMethod").value="";paintResults();});b.dataset.method="";cards.append(b);}
   $("pResultsStatus").textContent=methods.length?"Найдены результаты по методикам: "+methods.length+(failed.length?". Не загружено сохранений: "+failed.length:""):"Связанных результатов пока нет. Старые обследования можно привязать во вкладке «Мои результаты и черновики».";
   paintResults();
  }catch(e){if(token===resultToken)$("pResultsStatus").textContent="Не удалось загрузить результаты: "+e.message;}
 }
 function csvCell(v){let s=String(v??"");if(/^[=+@-]/.test(s.trimStart()))s="'"+s;return '"'+s.replace(/"/g,'""')+'"';}
 $("pResultsMethod").onchange=e=>{resultFilter=e.target.value;paintResults();};
 $("pResultsRefresh").onclick=()=>{if(resultScope)void showResults(resultScope,resultFilter);};
 $("pClassResults").onclick=()=>void showResults({classId:group});
 $("pPersonResults").onclick=()=>{if(selected)void showResults({pupilId:selected});};
 $("pResultsCsv").onclick=()=>{
  const rows=currentResults();if(!rows.length)return;
  const view=tableData(rows),lines=[view.headers,...rows.map(view.values)].map(r=>r.map(csvCell).join(";")).join("\r\n");
  const url=URL.createObjectURL(new Blob(["\ufeff",lines],{type:"text/csv;charset=utf-8"}));const a=el("a");a.href=url;a.download="Результаты обследований.csv";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
 };
 function renderWorkspaceOptions(){
  const q=norm($("pWorkspaceSearch").value),host=$("pWorkspaceOptions");host.replaceChildren();
  (window.PSY_CATALOG||[]).filter(m=>norm(m.name+" "+(m.author||"")).includes(q)).sort((a,b)=>a.name.localeCompare(b.name,"ru")).forEach(m=>{
   const label=el("label",null,"psy-workspace-choice"),check=el("input");check.type="checkbox";check.checked=chosenMethods.has(m.id);
   check.onchange=()=>{if(check.checked&&chosenMethods.size>=16){check.checked=false;return;}if(check.checked)chosenMethods.add(m.id);else chosenMethods.delete(m.id);$("pWorkspaceCount").textContent="Выбрано: "+chosenMethods.size+" из 16";$("pWorkspaceCreate").disabled=!chosenMethods.size;};
   label.append(check,document.createTextNode(m.name));host.append(label);
  });
  if(!host.children.length)host.textContent="Методики не найдены.";
  $("pWorkspaceCount").textContent="Выбрано: "+chosenMethods.size+" из 16";$("pWorkspaceCreate").disabled=!chosenMethods.size;
 }
 $("pWorkToggle").onclick=()=>{const panel=$("pPersonWorkspace");panel.hidden=!panel.hidden;$("pWorkToggle").setAttribute("aria-expanded",String(!panel.hidden));if(!panel.hidden&&selected)void renderWorkspaces(selected);};
 $("pNewWorkspace").onclick=()=>{const p=pupils.find(x=>x.id===selected&&!x.archived);if(!p)return;workspacePerson=p.id;chosenMethods=new Set((window.PSY_CATALOG||[]).some(m=>m.id===preferredMethod)?[preferredMethod]:[]);preferredMethod=null;$("pWorkspaceName").value="Комплексное обследование";$("pWorkspaceSearch").value="";renderWorkspaceOptions();$("pWorkspaceDialog").showModal();};
 $("pWorkspaceSearch").oninput=renderWorkspaceOptions;
 $("pWorkspaceCancel").onclick=()=>$("pWorkspaceDialog").close();
 $("pWorkspaceForm").onsubmit=e=>{e.preventDefault();const id=workspacePerson,title=$("pWorkspaceName").value,ids=[...chosenMethods];if(!id||selected!==id||!ids.length)return;run(async()=>{await api.createWorkspace(id,title,ids);$("pWorkspaceDialog").close();if(selected===id)await renderWorkspaces(id);say("Набор создан в профиле человека.");});};
 function renderMethods(){
  const q=norm($("pMethodSearch").value),host=$("pMethods");host.replaceChildren();
  (window.PSY_CATALOG||[]).filter(m=>norm(m.name+" "+(m.author||"")).includes(q)).slice(0,100).forEach(m=>{const a=el("a",m.name,"org-btn");a.href="/library?"+new URLSearchParams({method:m.name,...methodTarget});a.target="_blank";a.rel="noopener noreferrer";host.append(a);});
  if(!host.children.length)host.textContent="Методики не найдены.";
 }
 function method(target){methodTarget=target;$("pMethodSearch").value="";renderMethods();$("pMethodDialog").showModal();}
 for(let i=1;i<=12;i++)$("pGrade").add(new Option(String(i),String(i)));
 $("pClassForm").onsubmit=e=>{e.preventDefault();run(async()=>{const name=$("pClassName").value.trim();if(!name)throw Error("Укажите название.");const c=await api.addClass(name,Number($("pGrade").value)||null);group=c.id;$("pClassForm").reset();await load();say("Класс создан.");});};
 $("pAddForm").onsubmit=e=>{e.preventDefault();run(async()=>{
  const names=$("pNames").value.split(/\r?\n/).map(x=>x.trim()).filter(Boolean),cid=$("pAddClass").value||null;
  if(!names.length||names.length>300||names.some(n=>n.length>120))throw Error("Укажите от 1 до 300 имен или кодов (до 120 символов).");
  const seen=new Set(pupils.filter(p=>p.class_id===cid).map(p=>norm(p.name)));let duplicate=0;
  names.forEach(n=>{if(seen.has(norm(n)))duplicate++;seen.add(norm(n));});
  if(duplicate&&!confirm("Совпадающих имен: "+duplicate+". Создать отдельные профили?"))return;
  const occurrences=new Map(),sexes=names.map(name=>{
   const key=norm(name).replace(/ё/g,"е").replace(/\s+/g," "),index=occurrences.get(key)||0;
   occurrences.set(key,index+1);return roster.reviewed(name,$("pNames"),index);
  });
  await api.addPupils(names,cid,sexes);$("pNames").value="";$("pNames").dispatchEvent(new Event("input"));group=cid||"none";await load();say("Сохранено профилей: "+names.length+".");
 });};
 $("pSearch").oninput=render;$("pArchived").onchange=render;
 $("pEdit").onclick=()=>{const p=pupils.find(x=>x.id===selected);if(!p)return;$("pEditName").value=p.name;roster.addOptions($("pEditSex"),p.sex);fill($("pEditClass"),p.class_id);$("pEditArchived").checked=p.archived;$("pEditDialog").showModal();};
 $("pEditCancel").onclick=()=>$("pEditDialog").close();
 $("pEditForm").onsubmit=e=>{e.preventDefault();run(async()=>{const name=$("pEditName").value.trim();if(!name)throw Error("Укажите имя.");await api.edit(selected,{name,sex:$("pEditSex").value||null,class_id:$("pEditClass").value||null,archived:$("pEditArchived").checked});$("pEditDialog").close();await load();await open(selected);say("Профиль обновлен.");});};
 $("pClassMethod").onclick=()=>method({classId:group});$("pMethod").onclick=()=>method({pupil:selected});
 $("pMethodSearch").oninput=renderMethods;$("pMethodClose").onclick=()=>$("pMethodDialog").close();
 window.addEventListener("focus",()=>{if(!$("pRosterContent").hidden&&!$("pPersonalContent").hidden&&!busy){if(selected)void open(selected);else if(classes.some(c=>c.id===group))void showResults({classId:group},resultFilter);}});
 let initialized=false;
 async function init(){
  if(initialized)return;initialized=true;
  try{await load();$("pWork").hidden=false;say("");const id=query.get("pupil"),cid=query.get("classId");if(id){const p=pupils.find(x=>x.id===id);if(p){group=p.class_id||"none";await open(id);}}else if(cid&&classes.some(c=>c.id===cid)){group=cid;render();void showResults({classId:cid});}}catch(e){initialized=false;say(e.message,true);}
 }
 if($("psyWorkspace")){
  window.addEventListener("psy-person-workspace-open",()=>void init());
  if(!$("psyWorkspace").hidden)void init();
 }else if(location.hash==="#psySavedResults")zone("archive");else if(query.has("pupil")||query.has("classId")||query.has("work"))zone("roster");
})();