"use strict";
/* Demo controls are independent of any assessment or saved record. */
(function(){
 const $=(s,p=document)=>p.querySelector(s),all=(s,p=document)=>Array.from(p.querySelectorAll(s));
 const el=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!=null)n.textContent=txt;return n};
 const clean=x=>String(x??"").trim(),hide=n=>n?.classList.add("psy-portfolio-legacy-hidden");
 const isQuestionnaire=(m,d)=>/опросник|анкета/i.test([m?.format,d?.kind].join(" "))||["phillips58","gad7","phq4","who5","smfq","luskanova","scared41","snap26","williamsCapB50"].includes(d?.workflow);
 const neutral=(name,max,min=0)=>({name,min,max});
 const range=(from,to,color,title)=>({from,to,color,title});
 const scale=(name,max,ranges,min=0)=>({name,min,max,ranges:ranges.filter(r=>r.to>=r.from)});
 function definitions(d){
  if(!d)return [];
  switch(d.workflow){
   case "phillips58":return (d.scales||[]).map(s=>{
    const max=s.q.length,a=Math.floor(max/2),b=Math.floor(max*3/4);
    return scale(s.name,max,[range(0,a,"green","Не повышенный"),range(a+1,b,"yellow","Повышенный"),range(b+1,max,"red","Высокий")]);
   });
   case "luskanova":return [scale("Уровень школьной мотивации",30,[
    range(0,9,"red","Очень низкая"),range(10,14,"orange","Сниженная"),range(15,19,"yellow","Положительное отношение к школе"),range(20,24,"lightgreen","Хорошая"),range(25,30,"green","Высокая")
   ])];
   case "gad7":return [neutral("Выраженность тревожных симптомов",21)];
   case "phq4":return [neutral("Тревожные проявления",6),neutral("Депрессивные проявления",6),neutral("Общий показатель",12)];
   case "who5":return [neutral("Психологическое благополучие",25)];
   case "smfq":return [neutral("Выраженность симптомов сниженного настроения",26)];
   case "scared41":return (d.scales||[]).map(s=>neutral(s.name,s.q.length*2));
   case "snap26":return (d.scales||[]).map(s=>neutral(s.name,s.max));
   case "mspss":return (d.scales||[]).map(s=>neutral(s.name,s.items.length*7,s.items.length));
   case "williamsCapB50":return [neutral("Склонность к риску",26,-13),neutral("Любознательность",24,-12),neutral("Сложность",26,-13),neutral("Воображение",24,-12)];
   case "semester2026":{
    const method=window.PSY_SEMESTER_2026?.methods?.find(x=>x.id===d.id);
    if(d.id==="cdi-27")return [neutral("Общий показатель депрессии",54),...(window.PSY_CDI_NORMS_2026?.scales||[]).map(s=>neutral(s.name,s.q.length*2))];
    if(method&&["eysenck-40","lazarus-wcq50"].includes(d.id))return (method.versions?.[0]?.scales||method.scales||[]).map(s=>neutral(s.name,s.q.length*method.max));
    return [];
   }
   default:return (Array.isArray(d.scales)?d.scales:[]).filter(s=>s&&typeof s.name==="string"&&Number.isInteger(s.min)&&Number.isInteger(s.max)&&s.max>s.min).map(s=>neutral(s.name,s.max,s.min));
  }
 }
 const number=n=>String(n).replace(".",",");
 const rangeText=r=>r.from===r.to?number(r.from):number(r.from)+"-"+number(r.to);
 function makeScale(s,label){
  const controls=el("div","psy-demo-controls");
  const visual=el("div","psy-scale-visual"),track=el("div","psy-scale-track");
  const input=el("input");input.type="range";input.min=String(s.min);input.max=String(s.max);input.step="1";input.value=String(Math.max(s.min,Math.min(0,s.max)));input.setAttribute("aria-label",label);
  const marker=el("div","psy-scale-marker");marker.setAttribute("aria-hidden","true");
  const bands=Array.isArray(s.ranges)&&s.ranges.length?s.ranges:[range(s.min,s.max,"neutral","")];
  const total=s.max-s.min+1;
  const labels=el("div","psy-scale-ticks"),legend=el("div","psy-scale-legend");
  bands.forEach(b=>{
   const segment=el("div","psy-scale-segment");segment.dataset.tone=b.color;segment.style.flex=String(b.to-b.from+1);track.append(segment);
   if(b.title){
    const tick=el("div","psy-scale-tick",rangeText(b));tick.style.flex=String(b.to-b.from+1);labels.append(tick);
    const entry=el("div","psy-scale-legend-entry");entry.dataset.tone=b.color;
    const swatch=el("i","psy-scale-swatch");swatch.setAttribute("aria-hidden","true");
    entry.append(swatch,el("b",null,rangeText(b)),document.createTextNode(" "+b.title));legend.append(entry);
   }
  });
  if(!s.ranges?.length){
   const ticks=[...new Set([s.min,...[.25,.5,.75].map(x=>Math.round(s.min+(s.max-s.min)*x)),s.max])];
   labels.classList.add("psy-scale-neutral-ticks");
   ticks.forEach(v=>{const t=el("div","psy-scale-neutral-tick",number(v));t.style.left=((v-s.min+.5)/total*100)+"%";labels.append(t)});
  }
  visual.style.setProperty("--psy-score-cell",(100/total)+"%");
  const hit=el("div","psy-scale-hit");hit.append(track,marker,input);visual.append(hit,labels);
  if(legend.childElementCount)visual.append(legend);
  const result=el("div","psy-scale-result"),output=el("output","psy-demo-score"),level=el("small","psy-demo-level");result.append(output,level);
  const update=()=>{
   const v=Number(input.value),band=bands.find(b=>v>=b.from&&v<=b.to)||bands[0];
   controls.dataset.band=band.color;
   hit.style.setProperty("--psy-pos",((v-s.min+.5)/total*100)+"%");
   output.textContent=number(v)+" / "+number(s.max);level.textContent=band.title;
   input.setAttribute("aria-valuetext",output.textContent+(band.title?", "+band.title:""));
  };
  input.addEventListener("input",update);controls.append(visual,result);update();return controls;
 }
 function overview(m,d,body){
  const grid=$(".psy-profile-indicators",body);if(!grid)return;
  grid.classList.add("psy-indicator-list");
  const defs=definitions(d),items=all(".psy-profile-indicator",grid);
  if(!defs.length)return;
  const norm=s=>clean(s).toLowerCase().replace(/ё/g,"е").replace(/[^а-яa-z0-9]/g,"");
  const byOrder=["phillips58","scared41","snap26","phq4","mspss","williamsCapB50"].includes(d?.workflow);
  let added=0;
  items.forEach((item,i)=>{
   const label=$("span",item);if(!label)return;
   const byName=defs.find(s=>norm(s.name)===norm(label.textContent));
   const s=byName||((byOrder||defs.length===1)&&items.length===defs.length?defs[i]:null);
   if(!s||!Number.isInteger(s.min)||!Number.isInteger(s.max)||s.max<=s.min)return;
   item.classList.add("psy-demo-scale");
   item.append(makeScale(s,label.textContent));added++;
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
  clearDownload();body.classList.toggle("psy-portfolio-shared",["overview","instruction","materials"].includes(tab));if(tab==="overview"){overview(m,d,body);return;}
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