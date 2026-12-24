"use strict";
(function(){
 const $=id=>document.getElementById(id),api=window.PSY_PUPILS;
 let classes=[],pupils=[],group="all",selected=null,methodTarget=null,seq=0,busy=false;
 const roster=window.PSY_SCHOOL_ROSTER;
 roster.mount($("pNames"));
 $("pEditSex").onchange=()=>roster.mark($("pEditSex"),$("pEditSex").value);
 const query=new URLSearchParams(location.search);
 const {team}=window.PSY_CLOUD;
 let membership={owner:!team,rights:new Map()};
 const writable=id=>membership.owner||membership.rights.get(id)===true;
 const route=(path,params,cid)=>path+"?"+new URLSearchParams({...params,...(team?{team,...(cid?{teamClass:cid}:{})}:{})});
 const yearNow=()=>new Date().getFullYear()-(new Date().getMonth()<8?1:0);
 $("pSchoolYear").value=yearNow();
 if(team){
  $("zoneChoice").hidden=true;$("backTeam").hidden=false;$("backTeam").href="/organization?"+new URLSearchParams({organization:team});
  $("zoneHeading").textContent="Классы организации";
  $("zoneHint").textContent="Проверяем доступ…";
  $("pWorkToggle").hidden=$("pPersonAttach").hidden=true;
  $("pNotesLabel").textContent="Заметки для специалистов этого класса";
 }
 function zone(view,target=null){
  $("pPersonalContent").hidden=false;$("pPersonalZone").setAttribute("aria-expanded","true");
  for(const [key,tab,content] of [["roster","pRosterTab","pRosterContent"],["archive","pArchiveTab","psySavedResults"],["monitor","pMonitorTab","pMonitor"]]){
   $(content).hidden=key!==view;$(tab).setAttribute("aria-pressed",String(key===view));
  }
  if(view==="archive")window.dispatchEvent(new CustomEvent("psy-saved-results-open",{detail:{pupilId:target}}));
  else if(view==="monitor")void window.PSY_SUMMARY.load();
  else void init();
 }
 $("pMonitorTab").onclick=()=>zone("monitor");
 $("pPersonalZone").onclick=()=>zone("roster");$("pRosterTab").onclick=()=>zone("roster");$("pArchiveTab").onclick=()=>zone("archive");
 $("pPersonAttach").onclick=()=>zone("archive",selected);
 let workspaceSeq=0,workspacePerson=null,chosenMethods=new Set(),preferredMethod=query.get("methodId");
 let resultPartial=false,resultScope=null,resultToken=0,resultRows=[],resultFilter="";
 const el=(tag,text,cls)=>{const x=document.createElement(tag);if(text!=null)x.textContent=text;if(cls)x.className=cls;return x;};
 const btn=(label,fn)=>{const b=el("button",label,"org-btn");b.type="button";b.onclick=fn;return b;};
 const say=(s,error=false)=>{$("pStatus").hidden=!s;$("pStatus").textContent=s;$("pStatus").dataset.error=String(error);};
 const norm=s=>String(s||"").trim().toLocaleLowerCase("ru");
 const clsName=id=>classes.find(c=>c.id===id)?.name||"Без класса";
 function fill(s,v){s.replaceChildren();
  if(!team)s.add(new Option("Без класса",""));
  classes.filter(c=>c.id===v||(!c.archived&&writable(c.id))).forEach(c=>s.add(new Option(c.name,c.id)));
  if([...s.options].some(o=>o.value===(v||"")))s.value=v||"";}
 async function run(fn){if(busy)return;busy=true;try{await fn();}catch(e){
   const msg="Не удалось выполнить действие. "+e.message;
   if($("pEditDialog").open)$("pEditMessage").textContent=msg;
   else if($("pClassDialog").open)$("pClassError").textContent=msg;
   else say(msg,true);
  }finally{busy=false;}}
 function render(){
  const groups=$("pClasses");groups.replaceChildren();
  const available=classes.filter(c=>!c.archived||$("pClassArchive").checked);
  const shown=new Set(available.map(c=>c.id));
  const options=[["all","Все дети"],...(!team?[["none","Без класса"]]:[]),...available.map(c=>[c.id,c.name+(c.archived?" · архив":"")])];
  for(const [id,label] of options){
   const n=pupils.filter(p=>!p.archived&&(id==="all"?(!p.class_id||shown.has(p.class_id)):id==="none"?!p.class_id:p.class_id===id)).length;
   const b=btn(label+" · "+n,()=>chooseClass(id));b.setAttribute("aria-pressed",String(group===id));groups.append(b);
  }
  const current=classes.find(c=>c.id===group);
  $("pClassForm").closest("details").hidden=!membership.owner;
  $("pClassEdit").hidden=!current||!membership.owner;
  $("pAddForm").closest("details").hidden=!!current?.archived||(team&&!available.some(c=>!c.archived&&writable(c.id)))||!!(current&&!writable(group));
  $("pClassInfo").textContent=current?[current.school_year?current.school_year+"-"+(current.school_year+1):"",current.grade?"Параллель "+current.grade:"",current.archived?"Архив":"",team?(writable(group)?"Можно редактировать":"Только просмотр"):""].filter(Boolean).join(" · "):"";
  const visible=pupils.filter(p=>($("pArchived").checked||!p.archived)&&(!p.class_id||shown.has(p.class_id))&&(group==="all"||group==="none"&&!p.class_id||p.class_id===group)&&norm(p.name).includes(norm($("pSearch").value)));
  $("pListTitle").textContent=(group==="all"?"Все дети":group==="none"?"Без класса":clsName(group))+" · "+visible.length;
  $("pClassMethod").hidden=!writable(group)||current?.archived||!classes.some(c=>c.id===group)||!pupils.some(p=>p.class_id===group&&!p.archived);$("pClassResults").hidden=!classes.some(c=>c.id===group);
  fill($("pAddClass"),current&&writable(group)?group:null);
  $("pList").replaceChildren();
  visible.forEach(p=>{const b=btn(p.name+(group==="all"&&p.class_id?" · "+clsName(p.class_id):"")+(p.sex==="f"?" · Д":p.sex==="m"?" · М":"")+(p.archived?" · архив":""),()=>{void open(p.id);$("pProfile").scrollIntoView({block:"nearest"});});b.setAttribute("aria-pressed",String(selected===p.id));roster.mark(b,p.sex);$("pList").append(b);});
  if(!visible.length)$("pList").textContent="В списке пока нет детей.";
 }
 function chooseClass(id){
  group=id;selected=null;seq++;$("pProfile").hidden=true;clearResults();$("pSearch").value="";render();
  if(classes.some(c=>c.id===id))void showResults({classId:id});
 }
 $("pClassArchive").onchange=()=>chooseClass("all");
 async function load(){
  [classes,pupils,membership]=await Promise.all([api.classes(),api.pupils(),api.membership()]);
  if(team){
   $("zoneHeading").textContent=membership.name;
   $("zoneHint").textContent=membership.owner?"Создавайте классы здесь. Доступ для коллег можно настроить в кабинете организации.":classes.length?"Здесь видны назначенные вам классы.":"Руководитель пока не назначил вам классы.";
  }
  if(selected&&!pupils.some(p=>p.id===selected)){selected=null;$("pProfile").hidden=true;clearResults();}
  render();
 }
 function profileAge(value){
  if(!value)return "";
  const d=new Date(value+"T00:00:00"),now=new Date();
  const age=now.getFullYear()-d.getFullYear()-Number(now.getMonth()<d.getMonth()||now.getMonth()===d.getMonth()&&now.getDate()<d.getDate());
  const unit={one:"год",few:"года",many:"лет"}[new Intl.PluralRules("ru").select(age)];
  return " · "+d.toLocaleDateString("ru-RU")+" · "+age+" "+unit;
 }
 async function open(id){
  const p=pupils.find(x=>x.id===id);if(!p)return;if(selected!==id)clearResults();const method=selected===id&&resultScope?.pupilId?resultFilter:"";selected=id;render();$("pPersonWord").href=route("/report-builder",{pupil:id});
  $("pProfile").hidden=false;$("pTitle").textContent=p.name;void showResults({pupilId:id},method);$("pSubtitle").textContent=clsName(p.class_id)+(p.sex==="f"?" · Девочка":p.sex==="m"?" · Мальчик":" · Пол не указан")+(p.archived?" · архив":"");$("pMethod").disabled=p.archived;$("pNewWorkspace").disabled=p.archived;
  $("pSubtitle").textContent+=profileAge(p.birth_date);
  $("pEdit").hidden=$("pMethod").hidden=!writable(p.class_id);
  $("pMethod").disabled=p.archived||!!classes.find(c=>c.id===p.class_id)?.archived;
  $("pNote").hidden=true;$("pNote").textContent="";
  if(!team&&query.get("work")==="1"&&$("pPersonWorkspace").hidden){$("pPersonWorkspace").hidden=false;$("pWorkToggle").setAttribute("aria-expanded","true");}
  if(!$("pPersonWorkspace").hidden)void renderWorkspaces(id);
  const host=$("pHistory"),n=++seq;host.textContent="Загружаем историю…";
  api.notes(id).then(x=>{if(n===seq){$("pNote").textContent=x.notes;$("pNote").hidden=!x.notes;}}).catch(()=>{if(n===seq)say("Не удалось загрузить заметки.",true);});
  try{const items=await api.history(id);if(n!==seq)return;host.replaceChildren();
   if(!items.length)host.textContent="Пока нет связанных сохраненных обследований.";
   items.forEach(r=>{const box=el("div",null,"psy-pupil-history-item");box.append(el("strong",r.method_name),el("small",r.title+" · "+new Date(r.created_at).toLocaleDateString("ru-RU")+(r.calc_mode==="class"?" · класс":" · индивидуально")));const a=el("a","Открыть результат","org-btn");a.href=route("/library",{method:r.method_name,assessment:r.id,pupil:id},r.class_id);a.target="_blank";a.rel="noopener noreferrer";box.append(a,btn("Показать результат",()=>showResults({pupilId:id},r.method_name)));host.append(box);});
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
   const score=r.attendance==="absent"||scores?.[i]?.complete===false?null:(scores?.[i]??null);
   result.push({id:source.id,pupilId:r.pupilId,name:names.get(r.pupilId),method:source.method_name,title:source.title,classId:source.class_id,date:source.created_at||source.updated_at,variant,score:summarize(score),archivedScore:score});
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
 function resultYear(r){
  const d=new Date(r.date);return d.getFullYear()-Number(d.getMonth()<8);
 }
 const currentResults=()=>resultRows.filter(r=>(!resultFilter||r.method===resultFilter)&&
  (!$("pResultsYear").value||String(resultYear(r))===$("pResultsYear").value));
 $("pResultsYear").onchange=paintResults;
 function tableData(rows){
  const columns=resultFilter?[...new Set(rows.flatMap(r=>Object.keys(metrics(r.archivedScore))))]:[];
  const variant=rows.some(r=>r.variant),fallback=!columns.length||rows.some(r=>r.archivedScore==null||!Object.keys(metrics(r.archivedScore)).length);
  return {headers:["Участник",...(!resultFilter?["Методика"]:[]),"Сохранение","Дата",...(variant?["Вариант"]:[]),...columns,...(fallback?["Результат"]:[])],values:r=>[r.name,...(!resultFilter?[r.method]:[]),r.title,new Date(r.date).toLocaleDateString("ru-RU"),...(variant?[r.variant||""]:[]),...columns.map(k=>metrics(r.archivedScore)[k]??""),...(fallback?[Object.keys(metrics(r.archivedScore)).length&&columns.length?"":r.score]:[])]};
 }
 function paintResults(){
  const host=$("pResultsTable"),rows=currentResults();host.replaceChildren();
  $("pResultsCsv").disabled=$("pResultsWord").hidden=$("pResultSummary").hidden=!rows.length||resultPartial;
  $("pFoundMethods").querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.method===resultFilter)));
  if(rows.length){const count=new Set(rows.map(r=>r.pupilId)).size,scored=rows.filter(r=>r.score!=="Расчет не зафиксирован").length;$("pResultSummaryText").textContent=(resultFilter?resultFilter+". ":"")+"Участников с сохраненными записями: "+count+". Записей с зафиксированным расчетом: "+scored+" из "+rows.length+".";if(resultFilter){const levels=new Map();for(const r of rows){const level=r.archivedScore?.level;if(typeof level==="string"&&level.trim())levels.set(level,(levels.get(level)||0)+1);}if(levels.size)$("pResultSummaryText").textContent+=" Распределение сохраненных уровней: "+[...levels].map(([level,n])=>level+" – "+n).join("; ")+".";}}
  if(resultScope){const q=new URLSearchParams(resultScope.pupilId?{pupil:resultScope.pupilId}:{classId:resultScope.classId});if(resultFilter)q.set("method",resultFilter);if(team)q.set("team",team);if($("pResultsYear").value)q.set("year",$("pResultsYear").value);$("pResultsWord").href="/report-builder?"+q;}
  if(!rows.length){host.textContent="Нет связанных результатов по выбранным параметрам.";return;}
  const table=el("table"),head=el("thead"),tr=el("tr");
  const view=tableData(rows);[...view.headers,""].forEach(x=>tr.append(el("th",x)));head.append(tr);table.append(head);
  const body=el("tbody");rows.forEach(r=>{
   const line=el("tr");view.values(r).forEach((x,i)=>{const cell=el("td");if(i===0&&!resultScope?.pupilId){const link=el("button",x,"psy-person-link");link.type="button";link.onclick=()=>{void open(r.pupilId);$("pProfile").scrollIntoView({block:"start"});};cell.append(link);}else cell.textContent=x;line.append(cell);});
   const cell=el("td"),a=el("a","Открыть","org-btn");a.href=route("/library",{method:r.method,assessment:r.id,pupil:r.pupilId},r.classId);a.target="_blank";a.rel="noopener noreferrer";cell.append(a);line.append(cell);body.append(line);
  });table.append(body);host.append(table);
 }
 async function showResults(scope,method=""){
  const sameScope=resultScope&&scope.pupilId===resultScope.pupilId&&scope.classId===resultScope.classId;
  const previousYear=sameScope?$("pResultsYear").value:"";
  $("pResultsYear").hidden=true;$("pResultsYear").replaceChildren();
  resultPartial=false;resultScope=scope;resultFilter=method;const token=++resultToken;resultRows=[];
  $("pResults").hidden=false;$("pResultsTitle").textContent=scope.pupilId?"Результаты: "+(pupils.find(p=>p.id===scope.pupilId)?.name||"Ребенок"):"Результаты класса "+clsName(scope.classId);
  $("pResultsStatus").textContent="Загружаем сохраненные обследования…";$("pResultsTable").replaceChildren();$("pFoundMethods").replaceChildren();$("pResultSummary").hidden=true;$("pResultsCsv").disabled=true;$("pResultsWord").hidden=true;
  try{
   const data=await api.scopeHistory(scope);if(token!==resultToken)return;
   const rows=[],failed=[];
   for(let i=0;i<data.items.length;i+=5){
    const part=await Promise.allSettled(data.items.slice(i,i+5).map(x=>api.assessment(x.id)));if(token!==resultToken)return;
    part.forEach(x=>{if(x.status==="fulfilled")rows.push(...extractRows(x.value,data.persons));else failed.push(x.reason);});
   }
   const years=[...new Set(rows.map(resultYear))].sort((a,b)=>b-a);
   $("pResultsYear").replaceChildren(new Option("Все учебные годы",""),...years.map(y=>new Option(y+"-"+(y+1),y)));
   if(previousYear&&years.includes(Number(previousYear)))$("pResultsYear").value=previousYear;
   $("pResultsYear").hidden=years.length<2;
   resultRows=rows;const methods=[...new Set(rows.map(r=>r.method))].sort((a,b)=>a.localeCompare(b,"ru"));
   $("pResultsMethod").replaceChildren(new Option("Все методики",""),...methods.map(m=>new Option(m,m)));
   if(!methods.includes(resultFilter))resultFilter=methods.length===1?methods[0]:"";$("pResultsMethod").value=resultFilter;
   const cards=$("pFoundMethods");for(const m of methods){const count=new Set(rows.filter(r=>r.method===m).map(r=>r.pupilId)).size;const b=btn(m+" · "+count,()=>{resultFilter=m;$("pResultsMethod").value=m;paintResults();});b.dataset.method=m;cards.append(b);}if(methods.length>1){const b=btn("Все методики",()=>{resultFilter="";$("pResultsMethod").value="";paintResults();});b.dataset.method="";cards.append(b);}
   $("pResultsStatus").textContent=methods.length?"Найдены результаты по методикам: "+methods.length+(failed.length?". Не загружено сохранений: "+failed.length:""):"Связанных результатов пока нет. ";
   if(failed.length&&!methods.length)$("pResultsStatus").textContent="Не удалось загрузить обследования. Нажмите «Обновить».";
   resultPartial=failed.length>0;paintResults();
  }catch(e){if(token===resultToken)$("pResultsStatus").textContent="Не удалось загрузить результаты: "+e.message;}
 }
 function csvCell(v){let s=String(v??"");if(/^[=+@-]/.test(s.trimStart()))s="'"+s;return '"'+s.replace(/"/g,'""')+'"';}
 $("pResultsMethod").onchange=e=>{resultFilter=e.target.value;paintResults();};
 $("pResultsRefresh").onclick=()=>{if(resultScope)void showResults(resultScope,resultFilter);};
 $("pClassResults").onclick=()=>{void showResults({classId:group});$("pResults").scrollIntoView({block:"start"});};
 $("pPersonResults").onclick=()=>{if(selected)void showResults({pupilId:selected});};
 $("pResultsCsv").onclick=()=>{
  const rows=currentResults();if(resultPartial||!rows.length)return;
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
  (window.PSY_CATALOG||[]).filter(m=>norm(m.name+" "+(m.author||"")).includes(q)).forEach(m=>{const a=el("a",m.name,"org-btn");a.href=route("/library",{method:m.name,...methodTarget},methodTarget.classId||pupils.find(p=>p.id===methodTarget.pupil)?.class_id);a.target="_blank";a.rel="noopener noreferrer";host.append(a);});
  if(!host.children.length)host.textContent="Методики не найдены.";
 }
 function method(target){methodTarget=target;$("pMethodSearch").value="";renderMethods();$("pMethodDialog").showModal();}
 for(let i=1;i<=12;i++)$("pGrade").add(new Option(String(i),String(i)));
 $("pLevel").innerHTML=$("pGrade").innerHTML;
 let editingClass,editingPerson;
 $("pClassEdit").onclick=()=>{
  const c=editingClass=classes.find(c=>c.id===group);if(!c)return;
  $("pRename").value=c.name;$("pLevel").value=c.grade||"";$("pYear").value=c.school_year||yearNow();
  $("pArchiveClass").checked=c.archived;$("pClassError").textContent="";$("pPromote").disabled=false;
  $("pClassDialog").showModal();
 };
 $("pPromote").onclick=()=>{
  const before=Number($("pLevel").value),after=before+1;
  if(before&&before<12){
   $("pLevel").value=after;
   $("pRename").value=$("pRename").value.replace(/^\d+(?!\d)/,s=>Number(s)===before?String(after):s);
  }
  $("pYear").value=Number($("pYear").value||yearNow())+1;$("pPromote").disabled=true;
 };
 $("pClassCancel").onclick=()=>$("pClassDialog").close();
 $("pClassEditor").onsubmit=e=>{e.preventDefault();run(async()=>{
  const c=editingClass,name=$("pRename").value.trim(),archived=$("pArchiveClass").checked;
  if(!name)throw Error("Укажите название.");
  await api.edit(c.id,{name,archived,grade:Number($("pLevel").value)||null,school_year:Number($("pYear").value)||null},c.revision,"classes");
  $("pClassDialog").close();if(archived)$("pClassArchive").checked=true;
  await load();chooseClass(c.id);say("Изменения сохранены.");
 });};
 $("pClassForm").onsubmit=e=>{e.preventDefault();run(async()=>{const name=$("pClassName").value.trim();if(!name)throw Error("Укажите название.");const c=await api.addClass(name,Number($("pGrade").value)||null,Number($("pSchoolYear").value)||null);$("pClassForm").reset();$("pSchoolYear").value=yearNow();await load();chooseClass(c.id);say("Класс создан.");});};
 $("pAddForm").onsubmit=e=>{e.preventDefault();run(async()=>{
  const names=$("pNames").value.split(/\r?\n/).map(x=>x.trim()).filter(Boolean),cid=$("pAddClass").value||null;
  if(team&&!cid)throw Error("Выберите класс организации.");
  if(!names.length||names.length>300||names.some(n=>n.length>120))throw Error("Укажите от 1 до 300 имен или кодов (до 120 символов).");
  const seen=new Set(pupils.filter(p=>p.class_id===cid).map(p=>norm(p.name)));let duplicate=0;
  names.forEach(n=>{if(seen.has(norm(n)))duplicate++;seen.add(norm(n));});
  if(duplicate&&!confirm("Совпадающих имен: "+duplicate+". Создать отдельные профили?"))return;
  const occurrences=new Map(),sexes=names.map(name=>{
   const key=norm(name).replace(/ё/g,"е").replace(/\s+/g," "),index=occurrences.get(key)||0;
   occurrences.set(key,index+1);return roster.reviewed(name,$("pNames"),index);
  });
  await api.addPupils(names,cid,sexes);$("pNames").value="";$("pNames").dispatchEvent(new Event("input"));await load();chooseClass(cid||"none");say("Сохранено профилей: "+names.length+".");
 });};
 $("pSearch").oninput=render;$("pArchived").onchange=render;
 $("pEdit").onclick=()=>run(async()=>{
  const p=pupils.find(x=>x.id===selected);if(!p)return;
  const detail=await api.notes(p.id);if(selected!==p.id)return;
  if(detail.revision!==p.revision)throw Error("Профиль изменился. Обновите список.");
  editingPerson=p;$("pEditName").value=p.name;roster.addOptions($("pEditSex"),p.sex);fill($("pEditClass"),p.class_id);
  $("pNotes").value=detail.notes;$("pBirth").value=p.birth_date||"";$("pBirth").max=new Date().toLocaleDateString("sv-SE");
  $("pEditMessage").textContent="";$("pEditArchived").checked=p.archived;$("pEditDialog").showModal();
 });
 $("pEditCancel").onclick=()=>$("pEditDialog").close();
 $("pEditForm").onsubmit=e=>{e.preventDefault();run(async()=>{
  const p=editingPerson,name=$("pEditName").value.trim(),class_id=$("pEditClass").value||null;
  if(!name)throw Error("Укажите имя.");
  if(team&&class_id!==p.class_id&&!confirm("Профиль и заметки будут доступны специалистам нового класса. Прошлые обследования останутся в прежнем классе. Перевести ребенка?"))return;
  await api.edit(p.id,{name,sex:$("pEditSex").value||null,class_id,archived:$("pEditArchived").checked,birth_date:$("pBirth").value||null,notes:$("pNotes").value},p.revision);
  $("pEditDialog").close();group=class_id||"none";$("pSearch").value="";await load();await open(p.id);say("Профиль обновлен.");
 });};
 $("pClassMethod").onclick=()=>method({classId:group});$("pMethod").onclick=()=>method({pupil:selected});
 $("pMethodSearch").oninput=renderMethods;$("pMethodClose").onclick=()=>$("pMethodDialog").close();
 window.addEventListener("focus",async()=>{
  if($("pRosterContent").hidden||$("pPersonalContent").hidden||busy||document.querySelector("dialog[open]"))return;
  if(team&&initialized){
   try{
    await load();
    if(!["all","none"].includes(group)&&!classes.some(c=>c.id===group))chooseClass("all");
   }catch(e){
    seq++;clearResults();$("pWork").hidden=true;initialized=false;
    say("Доступ к организации не подтвержден. Обновите страницу.",true);return;
   }
  }
  if(selected&&resultScope?.pupilId)void open(selected);
  else if(classes.some(c=>c.id===group))void showResults({classId:group},resultFilter);
 });
 let initialized=false;
 async function init(){
  if(initialized)return;initialized=true;
  try{await load();$("pWork").hidden=false;say("");const id=query.get("pupil"),cid=query.get("classId");if(id){const p=pupils.find(x=>x.id===id);if(p){group=p.class_id||"none";if(classes.find(c=>c.id===group)?.archived)$("pClassArchive").checked=true;await open(id);}}else if(cid&&classes.some(c=>c.id===cid)){if(classes.find(c=>c.id===cid)?.archived)$("pClassArchive").checked=true;chooseClass(cid);}}catch(e){initialized=false;say(e.message,true);}
 }
 if($("psyWorkspace")){
  window.addEventListener("psy-person-workspace-open",()=>void init());
  if(!$("psyWorkspace").hidden)void init();
 }else if(location.hash==="#summary")zone("monitor");else if(location.hash==="#psySavedResults")zone("archive");else if(team||location.hash==="#roster"||query.has("pupil")||query.has("classId")||query.has("work"))zone("roster");
})();