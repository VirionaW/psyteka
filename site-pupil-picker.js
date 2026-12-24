"use strict";
(function(){
 const api=window.PSY_PUPILS,dom=(tag,text)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;return e;};
 function button(label,fn){const b=dom("button",label);b.type="button";b.className="btn";b.onclick=fn;return b;}
 let dialog=null;
 async function pick(){
  if(dialog)return;
  const bridge=window.PSY_PUPIL_BRIDGE,initial=bridge?.state();if(!initial)return;
  const d=dom("dialog");dialog=d;d.className="psy-pupil-picker";
  const f=dom("form"),msg=dom("p","Загружаем списки…"),mode=dom("select"),group=dom("select"),search=dom("input"),person=dom("select"),actions=dom("div");
  msg.setAttribute("role","status");mode.setAttribute("aria-label","Режим");group.setAttribute("aria-label","Класс");person.setAttribute("aria-label","Ребенок");search.type="search";search.placeholder="Найти ребенка";search.setAttribute("aria-label","Поиск ребенка");
  mode.add(new Option("Один ребенок","one"));mode.add(new Option("Весь класс","class"));mode.value=initial.mode==="class"?"class":"one";
  actions.className="psy-pupil-picker-actions";
  const add=button("Добавить в методику",()=>apply(false)),link=button("Связать текущую запись",()=>apply(true)),cancel=button("Отмена",()=>d.close());add.classList.add("primary");add.disabled=link.disabled=true;
  const manage=dom("a","Управление списками");manage.href="/pupils";manage.target="_blank";manage.rel="noopener noreferrer";
  actions.append(add,link,cancel);f.append(dom("h3","Выбрать ребенка или класс"),msg,mode,group,search,person,actions,manage);d.append(f);document.body.append(d);
  f.onsubmit=e=>e.preventDefault();d.onclose=()=>{d.remove();if(dialog===d)dialog=null;};d.showModal();
  let classes=[],pupils=[];
  function fill(){
   const prev=person.value,whole=mode.value==="class";search.hidden=person.hidden=link.hidden=whole;
   person.replaceChildren(new Option("Выберите ребенка",""));const q=search.value.trim().toLocaleLowerCase("ru");
   pupils.filter(p=>!p.archived&&(!group.value||p.class_id===group.value)&&p.name.toLocaleLowerCase("ru").includes(q)).forEach(p=>{
    const sex=p.sex==="f"?" · Д":p.sex==="m"?" · М":"";
    const option=new Option(p.name+sex+" · "+(classes.find(c=>c.id===p.class_id)?.name||"Без класса"),p.id);
    window.PSY_SCHOOL_ROSTER?.mark(option,p.sex);person.add(option);
   });
   person.value=prev;add.disabled=whole?!group.value:!person.value;link.disabled=!person.value;
  }
  async function apply(attach){
   add.disabled=link.disabled=true;
   try{const whole=mode.value==="class",items=await api.selection(whole?{classId:group.value}:{pupilId:person.value});if(!d.open)return;const result=bridge.apply(items,whole?"class":"one",attach,initial);if(!result.ok)throw Error(result.reason);d.close();}
   catch(e){msg.textContent=e.message;fill();}
  }
  mode.onchange=group.onchange=search.oninput=person.onchange=fill;
  try{[classes,pupils]=await Promise.all([api.classes(),api.pupils()]);if(!d.open)return;group.add(new Option("Все дети / выберите класс",""));classes.forEach(c=>group.add(new Option(c.name,c.id)));msg.textContent="Выберите сохраненный список. Уже введенные ответы не заменяются.";fill();}catch(e){msg.textContent=e.message;}
 }
 let teamInfo;
 function mount(){
  const state=window.PSY_PUPIL_BRIDGE?.state(),host=document.getElementById("modalBody");
  if(!state||!host||!["score","processing"].includes(state.tab)||host.querySelector(".psy-pupil-toolbar"))return;
  const bar=dom("div");bar.className="psy-pupil-toolbar";bar.append(button("Выбрать ребенка / класс",pick));
  const link=dom("a","Дети и классы");link.href="/pupils";link.target="_blank";link.rel="noopener noreferrer";bar.append(link);
  if(state.pupilId){const a=dom("a","Профиль ребенка");a.href="/pupils?"+new URLSearchParams({pupil:state.pupilId});a.target="_blank";a.rel="noopener noreferrer";bar.append(a);}
  if(!["cpSaveBottom","mspssSaveBottom","psySocSaveBottom"].some(id=>{const b=document.getElementById(id);return b&&!b.hidden&&!b.closest("[hidden]");}))bar.append(button(window.PSY_CLOUD?.team?"Сохранить в классе":"Сохранить в профиль",()=>window.PSY_PUPIL_BRIDGE.save()));
  const {team,teamClass}=window.PSY_CLOUD;
  if(team){
   const info=dom("strong","Класс организации");bar.prepend(info);
   bar.querySelectorAll("a").forEach(a=>{const url=new URL(a.href);url.searchParams.set("team",team);if(!url.searchParams.has("pupil"))url.searchParams.set("classId",teamClass);a.href=url.href;});
   (teamInfo??=Promise.all([api.classes(),api.membership()])).then(([classes,m])=>{
    info.textContent=m.name+" · "+(classes[0]?.name||"Класс")+(m.owner||m.rights.get(teamClass)?"":" · Только просмотр");
   }).catch(()=>{info.textContent="Доступ к классу не подтвержден";});
  }
  host.prepend(bar);
 }
 window.addEventListener("psy-processing-view-change",mount);
 window.PSY_PUPIL_PICKER={mount,open:pick};
})();