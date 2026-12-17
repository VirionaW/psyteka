"use strict";
/* Demo controls are independent of any assessment or saved record. */
(function(){
 const $=(s,p=document)=>p.querySelector(s),all=(s,p=document)=>Array.from(p.querySelectorAll(s));
 const el=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!=null)n.textContent=txt;return n};
 const clean=x=>String(x??"").trim(),hide=n=>n?.classList.add("psy-portfolio-legacy-hidden");
 const isQuestionnaire=(m,d)=>/опросник|анкета/i.test([m?.format,d?.kind].join(" "))||["phillips58","gad7","phq4","who5","smfq","luskanova","scared41","snap26","williamsCapB50"].includes(d?.workflow);
 const neutral=(name,max,min=0)=>({name,min,max});
 function definitions(d){
  if(!d)return [];
  switch(d.workflow){
   case "phillips58":return (d.scales||[]).map(s=>({name:s.name,min:0,max:s.q.length,band:v=>{const p=v/s.q.length*100;return p>75?["red","Высокий"]:p>50?["yellow","Повышенный"]:["green","Не повышенный"]}}));
   case "gad7":return [neutral("Выраженность тревожных симптомов",21)];
   case "phq4":return [neutral("Тревожные проявления",6),neutral("Депрессивные проявления",6),neutral("Общий показатель",12)];
   case "who5":return [neutral("Психологическое благополучие",25)];
   case "smfq":return [neutral("Выраженность симптомов сниженного настроения",26)];
   case "luskanova":return [{name:"Уровень школьной мотивации",min:0,max:30,band:v=>v>=25?["green","Высокая"]:v>=20?["green","Хорошая"]:v>=15?["yellow","Положительное отношение к школе"]:v>=10?["yellow","Сниженная"]:["red","Очень низкая"]}];
   case "williamsCapB50":return [neutral("Склонность к риску",26,-13),neutral("Любознательность",24,-12),neutral("Сложность",26,-13),neutral("Воображение",24,-12)];
   default:return (Array.isArray(d.scales)?d.scales:[]).filter(s=>s&&typeof s.name==="string"&&Number.isFinite(s.min)&&Number.isFinite(s.max)&&s.max>s.min).map(s=>neutral(s.name,s.max,s.min));
  }
 }
 function overview(m,d,body){
  const grid=$(".psy-profile-indicators",body);if(!grid)return;
  grid.classList.add("psy-indicator-list");
  const defs=definitions(d),items=all(".psy-profile-indicator",grid);
  if(!defs.length)return;
  const norm=s=>clean(s).toLowerCase().replace(/ё/g,"е").replace(/[^а-яa-z0-9]/g,"");
  let added=0;
  items.forEach((item,i)=>{
   const label=$("span",item);if(!label)return;
   const byName=defs.find(s=>norm(s.name)===norm(label.textContent));
   const s=byName||((d.workflow==="phillips58"||defs.length===1)&&items.length===defs.length?defs[i]:null);
   if(!s||!Number.isFinite(s.max)||s.max<=s.min)return;
   item.classList.add("psy-demo-scale");
   const controls=el("label","psy-demo-controls");
   const input=el("input");input.type="range";input.min=String(s.min);input.max=String(s.max);input.step="1";input.value=String(Math.max(s.min,Math.min(0,s.max)));input.setAttribute("aria-label",label.textContent);
   const output=el("output","psy-demo-score"),level=el("small","psy-demo-level");
   const update=()=>{const v=Number(input.value),p=(v-s.min)/(s.max-s.min)*100,band=s.band?s.band(v):["neutral",""];controls.dataset.band=band[0];input.style.setProperty("--psy-fill",p+"%");output.textContent=v+" / "+s.max;level.textContent=band[1];input.setAttribute("aria-valuetext",output.textContent+(band[1]?", "+band[1]:""))};
   input.addEventListener("input",update);controls.append(input,output,level);item.append(controls);update();added++;
  });
  if(added)grid.append(el("small","psy-demo-note","Демонстрационные шкалы. Баллы не сохраняются в результатах обследований."));
 }
 function clearDownload(){document.getElementById("psyTabDownload")?.remove();}
 function download(m,d,tab,body,print){
  clearDownload();const nav=document.getElementById("methodTabs");if(!nav||!d||!["instruction","materials"].includes(tab))return;
  const blank=tab==="materials",btn=el("button","btn psy-tab-download",blank?"Скачать бланк":"Скачать");btn.id="psyTabDownload";btn.type="button";
  if(window.PSY_GUIDE_STANDARD?.selectionUnsupported(m.name)){btn.disabled=true;btn.title="Для выбранной версии файл не подключен";}
  btn.addEventListener("click",()=>{
   const url=blank?(d.answerFile||d.studentFile||d.childFile||d.specialistFile):d.guideFile;
   if(typeof url==="string"&&/^(?:\/?downloads\/|phillips-print\.html)/i.test(url)){
    const a=el("a");a.href=url;
    if(/\.(docx?|pdf|xlsx?|odt)(?:$|\?)/i.test(url))a.download="";else {a.target="_blank";a.rel="noopener noreferrer";}
    document.body.append(a);a.click();a.remove();return;
   }
   print(blank?"blank":"guide");
  });nav.append(btn);
 }
 function metadata(m,d,body){
  const o=window.PSY_PORTFOLIO_EDITS?.[m.name]||{},copy=window.PSY_CONTENT_OVERRIDES;
  const author=clean(copy?.display?.(m,"author",o.author||d?.author||m.author)??(o.author||d?.author||m.author));
  const title=clean(document.getElementById("modalTitle")?.textContent)||m.name;
  const meta=el("section","psy-guide-metadata");meta.dataset.psyPresentationOnly="true";
  meta.append(el("h3","psy-guide-title",title));
  if(author){const p=el("p");p.append(el("strong",null,"Автор: "),document.createTextNode(author));meta.append(p)}
  const years=author.match(/\b(?:19|20)\d{2}\b/g)||[];
  const year=clean(d?.year||o.year||(years.length===1&&!/права|публикация|адаптац|редакци/i.test(author)?years[0]:""));
  if(year){const p=el("p");p.append(el("strong",null,"Год: "),document.createTextNode(year));meta.append(p)}
  body.prepend(meta);return meta;
 }
 function section(body,title,value){
  if(!clean(value))return null;
  const wrap=el("section","psy-guide-new-section");wrap.dataset.psyPresentationOnly="true";
  wrap.append(el("h3",null,title),el(title==="Инструкция"?"blockquote":"p",title==="Инструкция"?"kid-instruction":null,value));
  body.append(wrap);return wrap;
 }
 function guide(m,d,body){
  const meta=metadata(m,d,body),questionnaire=isQuestionnaire(m,d);
  for(const h of all("h2,h3,h4",body)){
   const t=clean(h.textContent);
   if(/^Методика\s*(?:и|\/)\s*руководство$/i.test(t))hide(h);
   if(questionnaire&&/^Порядок проведения(?: для психолога)?$/i.test(t)){hide(h);const n=h.nextElementSibling;if(n&&n.matches("ol,ul"))hide(n);}
   if(/^Инструкция (?:для чтения|для участника|для ученика|участнику|обследуемому)/i.test(t))h.textContent="Инструкция";
  }
  const headings=()=>all("h2,h3,h4",body).filter(h=>!h.closest(".psy-portfolio-legacy-hidden")).map(h=>clean(h.textContent));
  if(!headings().some(t=>/^Цель/i.test(t))&&clean(d?.goal)){const goal=section(body,"Цель",d.goal);meta.after(goal);}
  if(!headings().some(t=>/^Инструкция/i.test(t))&&clean(d?.instructions)){
   const ins=section(body,"Инструкция",d.instructions);
   const goal=all(".psy-guide-new-section",body).find(x=>$("h3",x)?.textContent==="Цель");
   (goal||meta).after(ins);
  }
  if(!headings().some(t=>/^Ключ|^Подсчет|^Обработка результатов/i.test(t))&&d?.scoring){
   if(d.workflow==="phillips58"&&window.PSY_PHILLIPS){
    const yes=window.PSY_PHILLIPS.key.map((v,i)=>v==="yes"?i+1:null).filter(Boolean);
    section(body,"Ключ","Ответ «Да»: "+yes.join(", ")+". Ответ «Нет»: все остальные пункты.");
    section(body,"Подсчет",d.scoring);
    const wrap=el("section","psy-guide-new-section");wrap.dataset.psyPresentationOnly="true";
    const table=el("table","questions-table"),header=table.createTHead().insertRow();
    ["Шкала","Номера вопросов","Максимум"].forEach(t=>header.append(el("th",null,t)));
    const tbody=table.createTBody();d.scales.forEach(s=>{const row=tbody.insertRow();[s.name,s.q.join(", "),s.q.length].forEach(t=>row.append(el("td",null,t)))});
    wrap.append(table);body.append(wrap);
   }else section(body,"Ключ и подсчет",d.scoring);
  }
  if(!headings().some(t=>/^Интерпретация/i.test(t))&&d?.interpret)section(body,"Интерпретация",d.interpret);
 }
 function materials(m,d,body){
  const instruction=clean(d?.instructions);
  if(isQuestionnaire(m,d)&&instruction&&!$(".kid-instruction,.blank-instruction,.psy-guide-spoken",body)){
   const wrap=section(body,"Инструкция",instruction);if(wrap)body.prepend(wrap);
  }
  if(d?.workflow==="phillips58"){
   for(const p of all("p",body))if(/Бланк для регистрации ответов по 58 пунктам/i.test(p.textContent))hide(p);
   const wrap=el("section","psy-guide-new-section psy-ph-response-sheet");wrap.dataset.psyPresentationOnly="true";
   const table=el("table","questions-table"),head=table.createTHead().insertRow();["№","Да","Нет","№","Да","Нет"].forEach(x=>head.append(el("th",null,x)));
   const tb=table.createTBody();for(let i=1;i<=29;i++){const tr=tb.insertRow();[i,"","",i+29,"",""].forEach(x=>tr.append(el("td",null,x)))}wrap.append(table);body.append(wrap);
   const source=el("a",null,"Полный опросник");source.href=d.source;source.target="_blank";source.rel="noopener noreferrer";const p=el("p");p.append(source);wrap.append(p);
  }
  for(const p of all("p,blockquote",body)){
   const t=clean(p.textContent);
   if(/^(Краткая тема не заменяет текст вопроса\.?|Для обследования используйте полную проверенную редакцию\.?|Прочитай каждый вопрос в полном опроснике и отметь [«"]Да[»"] или [«"]Нет[»"]\.?)$/i.test(t)){
    if(instruction&&p.matches("blockquote")&&p.textContent!==instruction)p.textContent=instruction;else hide(p);
   }
  }
 }
 function render(m,d,tab,body,print){
  clearDownload();if(tab==="overview"){overview(m,d,body);return;}
  if(!["instruction","materials"].includes(tab))return;
  if(window.PSY_GUIDE_STANDARD?.selectionUnsupported(m.name)){download(m,d,tab,body,print);return;}
  if(tab==="instruction")guide(m,d,body);else materials(m,d,body);
  for(const n of all("button,a",body)){
   const t=clean(n.textContent);
   if(/^(С бланком|Без бланка|Открыть бланк|Распечатать А4|Посмотреть и распечатать|Скачать Word|Скачать бланк(?: для ученика)?|Скачать методику(?: · Word)?)$/i.test(t)||/^(Методика и ключ · Word|Бланк ученика · А4)$/i.test(t))hide(n);
  }
  download(m,d,tab,body,print);
 }
 window.PSY_PORTFOLIO_REFRESH={render,clearDownload};
})();