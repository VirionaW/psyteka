"use strict";
(function(){
 const $=id=>document.getElementById(id),api=window.PSY_PUPILS;
 let classes=[],pupils=[],group="all",selected=null,methodTarget=null,seq=0,busy=false;
 const query=new URLSearchParams(location.search);
 let workspaceSeq=0,workspacePerson=null,chosenMethods=new Set(),preferredMethod=query.get("methodId");
 const el=(tag,text,cls)=>{const x=document.createElement(tag);if(text!=null)x.textContent=text;if(cls)x.className=cls;return x;};
 const btn=(label,fn)=>{const b=el("button",label,"org-btn");b.type="button";b.onclick=fn;return b;};
 const say=(s,error=false)=>{$("pStatus").textContent=s;$("pStatus").dataset.error=String(error);};
 const norm=s=>String(s||"").trim().toLocaleLowerCase("ru");
 const clsName=id=>classes.find(c=>c.id===id)?.name||"Без класса";
 function fill(s,v){s.replaceChildren(new Option("Без класса",""));classes.forEach(c=>s.add(new Option(c.name,c.id)));s.value=v||"";}
 async function run(fn){if(busy)return;busy=true;try{await fn();}catch(e){say("Не удалось выполнить действие: "+e.message,true);}finally{busy=false;}}
 function render(){
  const groups=$("pClasses");groups.replaceChildren();
  [["all","Все дети"],["none","Без класса"],...classes.map(c=>[c.id,c.name])].forEach(([id,label])=>{
   const n=pupils.filter(p=>!p.archived&&(id==="all"||id==="none"&&!p.class_id||p.class_id===id)).length;
   const b=btn(label+" · "+n,()=>{group=id;render();});b.setAttribute("aria-pressed",String(group===id));groups.append(b);
  });
  const visible=pupils.filter(p=>($("pArchived").checked||!p.archived)&&(group==="all"||group==="none"&&!p.class_id||p.class_id===group)&&norm(p.name).includes(norm($("pSearch").value)));
  $("pListTitle").textContent=(group==="all"?"Все дети":group==="none"?"Без класса":clsName(group))+" · "+visible.length;
  $("pClassMethod").hidden=!classes.some(c=>c.id===group)||!pupils.some(p=>p.class_id===group&&!p.archived);
  fill($("pAddClass"),classes.some(c=>c.id===group)?group:$("pAddClass").value);
  $("pList").replaceChildren();
  visible.forEach(p=>{const b=btn(p.name+(p.archived?" · архив":""),()=>open(p.id));b.setAttribute("aria-pressed",String(selected===p.id));$("pList").append(b);});
  if(!visible.length)$("pList").textContent="В списке пока нет детей.";
 }
 async function load(){[classes,pupils]=await Promise.all([api.classes(),api.pupils()]);render();}
 async function open(id){
  const p=pupils.find(x=>x.id===id);if(!p)return;selected=id;render();
  $("pProfile").hidden=false;$("pTitle").textContent=p.name;$("pSubtitle").textContent=clsName(p.class_id)+(p.archived?" · архив":"");$("pMethod").disabled=p.archived;$("pNewWorkspace").disabled=p.archived;
  if(query.get("work")==="1"&&$("pPersonWorkspace").hidden){$("pPersonWorkspace").hidden=false;$("pWorkToggle").setAttribute("aria-expanded","true");}
  if(!$("pPersonWorkspace").hidden)void renderWorkspaces(id);
  const host=$("pHistory"),n=++seq;host.textContent="Загружаем историю…";
  try{const items=await api.history(id);if(n!==seq)return;host.replaceChildren();
   if(!items.length)host.textContent="Пока нет связанных сохраненных обследований.";
   items.forEach(r=>{const box=el("div",null,"psy-pupil-history-item");box.append(el("strong",r.method_name),el("small",r.title+" · "+new Date(r.created_at).toLocaleDateString("ru-RU")+(r.calc_mode==="class"?" · класс":" · индивидуально")));const a=el("a","Открыть результат","org-btn");a.href="/library?"+new URLSearchParams({method:r.method_name,assessment:r.id,pupil:id});a.target="_blank";a.rel="noopener noreferrer";box.append(a);host.append(box);});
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
  await api.addPupils(names,cid);$("pNames").value="";group=cid||"none";await load();say("Сохранено профилей: "+names.length+".");
 });};
 $("pSearch").oninput=render;$("pArchived").onchange=render;
 $("pEdit").onclick=()=>{const p=pupils.find(x=>x.id===selected);if(!p)return;$("pEditName").value=p.name;fill($("pEditClass"),p.class_id);$("pEditArchived").checked=p.archived;$("pEditDialog").showModal();};
 $("pEditCancel").onclick=()=>$("pEditDialog").close();
 $("pEditForm").onsubmit=e=>{e.preventDefault();run(async()=>{const name=$("pEditName").value.trim();if(!name)throw Error("Укажите имя.");await api.edit(selected,{name,class_id:$("pEditClass").value||null,archived:$("pEditArchived").checked});$("pEditDialog").close();await load();await open(selected);say("Профиль обновлен.");});};
 $("pClassMethod").onclick=()=>method({classId:group});$("pMethod").onclick=()=>method({pupil:selected});
 $("pMethodSearch").oninput=renderMethods;$("pMethodClose").onclick=()=>$("pMethodDialog").close();
 window.addEventListener("focus",()=>{if(selected&&!busy&&!$("psyWorkspace")?.hidden)void open(selected);});
 let initialized=false;
 async function init(){
  if(initialized)return;initialized=true;
  try{await load();$("pWork").hidden=false;say("Личные списки загружены. Для конфиденциальности используйте условные коды.");const id=query.get("pupil");if(id)await open(id);}catch(e){initialized=false;say(e.message,true);}
 }
 if($("psyWorkspace")){
  window.addEventListener("psy-person-workspace-open",()=>void init());
  if(!$("psyWorkspace").hidden)void init();
 }else void init();
})();