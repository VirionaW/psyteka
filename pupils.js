"use strict";
(function(){
 const $=id=>document.getElementById(id),api=window.PSY_PUPILS;
 let classes=[],pupils=[],group="all",selected=null,methodTarget=null,seq=0,busy=false;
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
  $("pProfile").hidden=false;$("pTitle").textContent=p.name;$("pSubtitle").textContent=clsName(p.class_id)+(p.archived?" · архив":"");$("pMethod").disabled=p.archived;
  const host=$("pHistory"),n=++seq;host.textContent="Загружаем историю…";
  try{const items=await api.history(id);if(n!==seq)return;host.replaceChildren();
   if(!items.length)host.textContent="Пока нет связанных сохраненных обследований.";
   items.forEach(r=>{const box=el("div",null,"psy-pupil-history-item");box.append(el("strong",r.method_name),el("small",r.title+" · "+new Date(r.created_at).toLocaleDateString("ru-RU")+(r.calc_mode==="class"?" · класс":" · индивидуально")));const a=el("a","Открыть результат","org-btn");a.href="/library?"+new URLSearchParams({method:r.method_name,assessment:r.id,pupil:id});a.target="_blank";a.rel="noopener noreferrer";box.append(a);host.append(box);});
  }catch(e){if(n===seq)host.textContent="Не удалось загрузить историю: "+e.message;}
 }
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
 window.addEventListener("focus",()=>{if(selected&&!busy)void open(selected);});
 (async()=>{try{await load();$("pWork").hidden=false;say("Личные списки загружены. Для конфиденциальности используйте условные коды.");const id=new URLSearchParams(location.search).get("pupil");if(id)await open(id);}catch(e){say(e.message,true);}})();
})();