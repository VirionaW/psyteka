"use strict";
/* CAP II, Туник, Речь, 2003, с. 21-25, 50-51, 63-64.
   Код ответа 1-4 соответствует колонке, а не баллу.
   В оригинале противоположный ключу ответ получает 1, не 0.
   Не заменять ключ интернет-перепечатками, где пропущен №6 и перепутан №10. */
(function(){
 const NAME="Личностные творческие характеристики",ID="williams-capb-tunik2003";
 const SOURCE="https://psytests.org/trait/capB.html",RUN="https://psytests.org/trait/capB-run.html",BLANK="https://psytests.org/trait/capB-bl.html";
 const BOOK="https://aucentr.ru/wp-content/uploads/2021/05/"+encodeURIComponent("Модифицированные-креативные-тесты-Вильямса")+".pdf";
 const OPT=["В основном верно","Отчасти верно","Нет","Не знаю"];
 const S=[
  {id:"risk",name:"Склонность к риску",yes:[1,21,25,35,36,43,44],no:[5,8,22,29,32,34],max:26,mean:17.0,sd:4.2,desc:"Готовность пробовать неизвестное, выдвигать предположения и защищать собственные идеи, допуская возможность ошибок."},
  {id:"curiosity",name:"Любознательность",yes:[2,3,11,12,19,27,33,37,38,47,49],no:[28],max:24,mean:17.8,sd:3.9,desc:"Интерес к новым сведениям, исследованию предметов и поиску разных объяснений."},
  {id:"complexity",name:"Сложность",yes:[7,10,15,18,26,42,50],no:[4,9,17,24,41,48],max:26,mean:17.2,sd:4.4,desc:"Стремление разбираться в непростых задачах, рассматривать альтернативы и искать нестандартные решения."},
  {id:"imagination",name:"Воображение",yes:[6,13,16,23,30,31,40,45,46],no:[14,20,39],max:24,mean:15.6,sd:4.8,desc:"Склонность создавать мысленные образы, представлять новые ситуации и идеи."}
 ];
 const keys=new Map();S.forEach(s=>{s.yes.forEach(n=>keys.set(n,1));s.no.forEach(n=>keys.set(n,3))});
 if(keys.size!==50||S.reduce((a,s)=>a+s.max,0)!==100)throw Error("CAP II key");
 const valid=v=>v===1||v===2||v===3||v===4||["1","2","3","4"].includes(v);
 const count=a=>Array.from({length:50},(_,i)=>valid(a?.[i])?1:0).reduce((x,y)=>x+y,0);
 const points=(n,v)=>!valid(v)?null:+v===4?-1:+v===keys.get(n)?2:1;
 const round=x=>Math.round(x*100)/100;
 function score(a){
  if(count(a)!==50)return null;
  const scales=S.map(s=>({id:s.id,name:s.name,raw:[...s.yes,...s.no].reduce((t,n)=>t+points(n,a[n-1]),0),min:-s.max/2,max:s.max,mean:s.mean,sd:s.sd,description:s.desc}));
  const raw=scales.reduce((t,s)=>t+s.raw,0);
  return {complete:true,raw,max:100,min:-50,scales,unknown:a.slice(0,50).filter(v=>+v===4).length,caption:"Суммарный сырой балл CAP II",version:"Туник 2003, с. 25, 50"};
 }
 const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const d={id:ID,workflow:"williamsCapB50",calculator:true,author:"Ф. Вильямс (1980); адаптация Е. Е. Туник (2003)",age:"С 5 класса (10-11 лет); нормы 11-16 лет",kind:"Опросник самооценки",count:"50 утверждений, 4 шкалы",goal:"Исследование субъективной выраженности личностных характеристик, связанных с креативностью.",instructions:"Обследуемый самостоятельно оценивает соответствие каждого утверждения своим представлениям о себе. Выбирает один из четырех ответов, без правильных и неправильных вариантов. Жесткого лимита времени нет.",scoring:"Совпадение с ключом: 2 балла; оба прочих содержательных ответа: 1 балл; «Не знаю»: -1 балл. Сумма четырех шкал – общий сырой балл. Пропущенный ответ не заменяется нулем.",interpret:"Результат характеризует самооценку творческих особенностей, а не объективную одаренность. Учитывайте возраст, контекст и другие части батареи CAP. Российские средние и стандартные отклонения получены на выборке 356 детей 11-16 лет.",source:SOURCE,sourceVersion:"Е. Е. Туник, Модифицированные креативные тесты Вильямса, 2003, с. 21-25, 50-51, 63-64",officialBlank:BOOK+"#page=25",questions:Array.from({length:50},(_,i)=>"Утверждение "+(i+1)),options:OPT,scaleLabels:S.map(s=>s.name).concat("Общий балл креативности")};
 window.PSY_FULL_METHODS[NAME]=d;
 const style=document.createElement("style");style.textContent=".psy-capb{display:grid;gap:14px}.psy-capb .capb-answers{display:grid;grid-template-columns:repeat(auto-fit,minmax(64px,1fr));gap:7px}.psy-capb .capb-answers label{display:grid;gap:4px;padding:8px;border:1px solid #d5dfda;border-radius:6px;min-width:0}.psy-capb .capb-answers input{width:100%;min-width:0;text-align:center;padding:6px;box-sizing:border-box}.psy-capb .capb-answers .missing{border-color:#d6a36a}.psy-capb .capb-actions,.psy-capb .capb-legend{display:flex;flex-wrap:wrap;gap:8px;align-items:center}.psy-capb .capb-panel{padding:12px;border:1px solid #d5dfda;border-radius:10px;min-width:0}.psy-capb .capb-panel h3{margin-top:0}.psy-capb .capb-state{color:#a65a16;font-weight:600}.psy-capb .capb-state.ready{color:#267448}.psy-capb table,.capb-table{border-collapse:collapse;width:100%;font-size:14px}.psy-capb td,.psy-capb th,.capb-table td,.capb-table th{border:1px solid #d5dfda;padding:7px;text-align:left}.psy-capb .capb-scroll{overflow:auto}.psy-capb .capb-progress{height:5px;background:#dfe7e2;border-radius:4px;overflow:hidden}.psy-capb .capb-progress i{height:100%;display:block;background:#448365}.psy-capb .capb-legend span{font-size:13px;border:1px solid #d5dfda;padding:5px 8px;border-radius:5px}.psy-capb textarea{width:100%;box-sizing:border-box}.psy-capb .capb-table td:first-child{min-width:135px}.psy-capb .capb-actions .btn{white-space:normal}@media(max-width:500px){.psy-capb .capb-answers{grid-template-columns:repeat(5,minmax(0,1fr))}.psy-capb .capb-answers label{padding:4px}.psy-capb .capb-legend{gap:4px}}";style.textContent+=".psy-capb .capb-input-modes{display:flex;flex-wrap:wrap;gap:7px;align-items:center}.psy-capb .capb-answers.words{grid-template-columns:repeat(auto-fit,minmax(145px,1fr))}.psy-capb .capb-answers.words input{text-align:left}.psy-capb .capb-answers input[aria-invalid=true]{border:1px solid #a34a24}@media(max-width:500px){.psy-capb .capb-answers.words{grid-template-columns:repeat(2,minmax(0,1fr))}}";document.head.append(style);
 const link=(url,label)=>'<a target="_blank" rel="noopener noreferrer" href="'+esc(url)+'">'+esc(label)+'</a>';
 function blankHtml(){
  const header='<th>№</th><th>Да</th><th>Отчасти</th><th>Нет</th><th>Не знаю</th>';
  const cells=n=>'<td>'+n+'</td><td></td><td></td><td></td><td></td>';
  return '<h3>Лист ответов</h3><p>Фамилия, имя _____________________________________</p><p>Дата _____________ Класс ______ Возраст ______</p><p>Отметьте один ответ в каждой строке.</p><table class="capb-table"><thead><tr>'+header+header+'</tr></thead><tbody>'+Array.from({length:25},(_,i)=>'<tr>'+cells(i+1)+cells(i+26)+'</tr>').join("")+'</tbody></table>';
 }
 function guideHtml(){
  return '<h3>Назначение и условия</h3><p>'+esc(d.goal)+' '+esc(d.age)+'. Ориентировочная продолжительность 20-30 минут.</p><h3>Инструкция</h3><p>'+esc(d.instructions)+' Для дословного предъявления используйте '+link(BOOK+"#page=22","руководство, с. 21")+' или '+link(RUN,"инструкцию к онлайн-форме")+'.</p><h3>Порядок работы</h3><p>Предъявите оригинальные 50 утверждений в неизменном порядке. Заполните лист ответов. Проверьте отсутствие пропусков. Переносите номера колонок 1-4, не баллы.</p><h3>Ключ и подсчет</h3><p>'+esc(d.scoring)+'</p><table class="capb-table"><thead><tr><th>Шкала</th><th>Пункты «Да»</th><th>Пункты «Нет»</th><th>Максимум</th></tr></thead><tbody>'+S.map(s=>'<tr><td>'+s.name+'</td><td>'+s.yes.join(", ")+'</td><td>'+s.no.join(", ")+'</td><td>'+s.max+'</td></tr>').join("")+'</tbody></table><h3>Интерпретация</h3>'+S.map(s=>'<p><b>'+s.name+':</b> '+s.desc+'</p>').join("")+'<p>'+esc(d.interpret)+'</p><p>Источник: '+link(BOOK,"Е. Е. Туник. Модифицированные креативные тесты Вильямса. СПб.: Речь, 2003")+', с. 25, 50-51, 63-64.</p>';
 }
 function instruction(){return '<div class="psy-common-guide-head"><h3>Методика и руководство</h3><div class="psy-common-guide-actions"><button type="button" class="btn" data-capb-print="guide">Без бланка</button><button type="button" class="btn primary" data-capb-print="both">С бланком</button></div></div>'+guideHtml()}
 function materials(){return '<div class="psy-common-guide-head"><h3>Бланк</h3><button type="button" class="btn primary" data-capb-print="blank">Посмотреть и распечатать</button></div><p>Регистрационный лист на 50 ответов. Оригинальные утверждения: '+link(BLANK,"просмотр на PsyTests")+'; '+link(BOOK+"#page=23","печатный первоисточник, с. 22-24")+'.</p>'+blankHtml()}
 function processing(){return '<h3>Правила обработки</h3><p>'+esc(d.scoring)+'</p><p>'+esc(d.interpret)+'</p>'}
 function printPage(title,html){
  const win=window.open("","_blank");if(!win){alert("Разрешите открытие окна предпросмотра.");return}
  win.opener=null;
  win.document.write('<!doctype html><html lang="ru"><meta charset="utf-8"><title>'+esc(title)+'</title><style>@page{size:A4;margin:14mm}body{font:12pt Arial,sans-serif;max-width:180mm;margin:20px auto;color:#111}h1{font-size:18pt}h3{font-size:13pt}table{border-collapse:collapse;width:100%;font-size:10pt}th,td{border:1px solid #333;padding:4px;text-align:left;min-height:16px}td{height:17px}tr{break-inside:avoid}.pagebreak{break-before:page}button{padding:8px 16px}@media print{body{margin:0}button{display:none}} </style><body><button onclick="window.print()">Печать</button><h1>'+esc(title)+'</h1>'+html+'</body></html>');win.document.close();
 }
 // Delegated only for our three preview controls; no global print override.
 document.addEventListener("click",e=>{const el=e.target.closest?.("[data-capb-print]");if(!el)return;const t=el.dataset.capbPrint;printPage(t==="blank"?"Лист ответов":NAME,t==="blank"?blankHtml():guideHtml()+(t==="both"?'<div class="pagebreak">'+blankHtml()+'</div>':""))});
 function norm(a,b,c){return round((a-b)/c)}
 const knownAge=row=>row.ageYears!==""&&row.ageYears!=null&&Number(row.ageYears)>=11&&Number(row.ageYears)<=16;
 function result(row){
  const z=score(row.answers);if(!z)return '<p class="capb-state" role="status">Заполнено '+count(row.answers)+' из 50</p><p>Для расчета требуются все ответы.</p>';
  const showNorm=knownAge(row);
  return '<p class="capb-state ready" role="status">Результат рассчитан</p><h3>Общий балл креативности: '+z.raw+' из 100</h3><div class="capb-scroll"><table class="capb-table"><thead><tr><th>Шкала</th><th>Балл</th><th>Максимум</th>'+(showNorm?'<th>Среднее выборки</th><th>z</th>':'')+'<th>Содержание показателя</th></tr></thead><tbody>'+z.scales.map(s=>'<tr><td>'+s.name+'</td><td>'+s.raw+'</td><td>'+s.max+'</td>'+(showNorm?'<td>'+s.mean.toFixed(1).replace(".",",")+'</td><td>'+norm(s.raw,s.mean,s.sd)+'</td>':'')+'<td>'+esc(s.description)+'</td></tr>').join("")+'<tr><th>Итого</th><th>'+z.raw+'</th><th>100</th>'+(showNorm?'<td>67,6</td><td>'+norm(z.raw,67.6,16)+'</td>':'')+'<td></td></tr></tbody></table></div><p>Ответов «Не знаю»: '+z.unknown+'. '+(showNorm?'Сопоставление с российской выборкой 11-16 лет (n = 356). z – отклонение от среднего в стандартных отклонениях.':'Для сопоставления с нормами укажите возраст 11-16 лет.')+'</p><p>'+esc(d.interpret)+'</p>';
 }
 // Display encoding is independent of the stored canonical 1-4 answer codes.
 const WORDS=["Да","Может быть","Нет","Не знаю"];
 const MODES=[["words","Словами"],["zero","Цифрами 0-3"],["one","Цифрами 1-4"]];
 let entryMode="words";
 function decode(v,mode){
  const t=String(v??"").trim().toLocaleLowerCase("ru").replace(/\s+/g," ");
  if(!t)return null;
  if(mode==="zero")return /^[0-3]$/.test(t)?Number(t)+1:null;
  if(mode==="one")return /^[1-4]$/.test(t)?Number(t):null;
  const aliases=[["да","в основном верно","верно"],["может быть","отчасти верно","отчасти","частично верно"],["нет"],["не знаю"]];
  const i=aliases.findIndex(a=>a.includes(t));return i<0?null:i+1;
 }
 function encode(v,mode){
  if(!valid(v))return "";
  return mode==="words"?WORDS[Number(v)-1]:String(Number(v)-(mode==="zero"?1:0));
 }
 function legend(mode){
  return WORDS.map((v,i)=>'<span><b>'+esc(mode==="words"?v:String(i+(mode==="one"?1:0)))+'</b>'+(mode==="words"?"":" "+esc(v))+'</span>').join("");
 }
 function answerFields(a,mode){
  return Array.from({length:50},(_,i)=>'<label class="'+(valid(a[i])?"":"missing")+'"><span>№ '+(i+1)+'</span><input type="text" '+(mode==="words"?'list="capbWordOptions" autocomplete="off" placeholder="Ответ"':'inputmode="numeric" maxlength="1" autocomplete="off" placeholder="'+(mode==="zero"?"0-3":"1-4")+'"')+' data-capb-answer="'+i+'" aria-label="Ответ '+(i+1)+'" value="'+esc(encode(a[i],mode))+'"></label>').join("");
 }
 function parsePaste(text,mode){
  const t=String(text??"").trim();if(!t)return null;
  let parts;
  if(mode==="words")parts=t.split(/[;\t,\r\n]+/).map(x=>x.trim()).filter(Boolean);
  else {const raw=t.replace(/[\s,;]+/g,"");if(!/^\d+$/.test(raw))return null;parts=[...raw];}
  const out=parts.map(x=>decode(x,mode));return out.length&&out.every(x=>x!==null)?out:null;
 }
 const groupHeader=["Участник",...S.map(s=>s.name),"Общий балл","Не знаю"];
 function group(rows){return '<div class="capb-scroll"><table><thead><tr>'+groupHeader.map(x=>'<th>'+esc(x)+'</th>').join("")+'</tr></thead><tbody>'+rows.map((r,i)=>{const z=score(r.answers);return '<tr><td>'+esc(r.name||"Участник "+(i+1))+'</td>'+S.map((_,j)=>'<td>'+(z?.scales[j].raw??"–")+'</td>').join("")+'<td>'+(z?.raw??"–")+'</td><td>'+(z?.unknown??"–")+'</td></tr>'}).join("")+'</tbody></table></div>'}
 function calculator(d,ctx){
  const r=ctx.rows[ctx.rowIndex],a=r.answers||[];
  return '<section class="psy-capb" id="psyCapB"><div class="calc-mode"><button type="button" class="btn '+(ctx.calcMode==="one"?"primary":"")+'" data-cmode="one">Один участник</button><button type="button" class="btn '+(ctx.calcMode==="class"?"primary":"")+'" data-cmode="class">Группа / класс</button></div>'+
   (ctx.calcMode==="class"?'<div class="group-tools"><label>Участник<select id="participantSelect">'+ctx.rows.map((x,i)=>'<option value="'+i+'" '+(i===ctx.rowIndex?"selected":"")+'>'+(i+1)+'. '+esc(x.name||"Участник")+'</option>').join("")+'</select></label><label>Имя или код<input id="participantName" value="'+esc(r.name||"")+'"></label><button type="button" class="btn" id="addParticipant">Добавить</button></div><div class="capb-actions"><label>Список класса<textarea id="capbRoster" rows="3" placeholder="По одному имени в строке"></textarea></label><button type="button" class="btn" id="capbAddRoster">Добавить список</button></div>':'<label>Имя или код<input id="capbName" value="'+esc(r.name||"")+'"></label>')+
   '<label>Возраст (лет, необязательно)<input id="capbAge" type="number" min="5" max="17" step="1" value="'+esc(r.ageYears??"")+'"></label><p>Переносите ответы из '+link(BLANK,"бланка с утверждениями")+' или '+link(BOOK+"#page=23","первоисточника")+'.</p><div class="capb-input-modes" role="group" aria-label="Формат ввода ответов">'+MODES.map(([id,label])=>'<button type="button" class="btn '+(id===entryMode?"primary":"")+'" data-capb-mode="'+id+'" aria-pressed="'+(id===entryMode)+'">'+label+'</button>').join("")+'</div><p>Формат ввода не влияет на подсчет. «Может быть» соответствует ответу «Отчасти верно».</p><div class="capb-legend" id="capbLegend">'+legend(entryMode)+'</div><div class="capb-panel"><div class="capb-actions"><b id="capbCount">'+count(a)+' / 50</b><button type="button" class="btn" id="capbMissing">К пропуску</button></div><div class="capb-progress"><i id="capbProgress" style="width:'+count(a)*2+'%"></i></div><datalist id="capbWordOptions">'+WORDS.map(v=>'<option value="'+esc(v)+'"></option>').join("")+'</datalist><div class="capb-answers '+(entryMode==="words"?"words":"")+'" id="capbFields">'+answerFields(a,entryMode)+'</div></div>'+
   '<div class="capb-actions"><button type="button" class="btn" id="capbCopy">Копировать ответы</button><button type="button" class="btn" id="capbPaste">Вставить ответы</button><button type="button" class="btn" id="capbReset">Очистить ответы</button></div><div id="capbResult" class="capb-panel">'+result(r)+'</div><div class="capb-actions"><button type="button" class="btn primary" id="capbSave">Сохранить в профиль</button><button type="button" class="btn" id="capbReport">Отчет / печать</button>'+(ctx.calcMode==="class"?'<button type="button" class="btn" id="capbCsv">Скачать CSV</button><button type="button" class="btn" id="nextParticipant">Следующий участник</button>':'')+'</div><p id="capbNotice" role="status"></p>'+(ctx.calcMode==="class"?'<div class="capb-panel"><h3>Результаты класса</h3><div id="capbGroup">'+group(ctx.rows)+'</div></div>':'')+'</section>';
 }
 let copied=null;
 function bind(d,ctx){
  const root=document.querySelector("#psyCapB");if(!root)return;
  const $=s=>root.querySelector(s),r=ctx.rows[ctx.rowIndex];r.answers||=[];
  let fields=[...root.querySelectorAll("[data-capb-answer]")];const notice=t=>$("#capbNotice").textContent=t;
  function refresh(dirty=true){
   const n=count(r.answers);$("#capbCount").textContent=n+" / 50";$("#capbProgress").style.width=n*2+"%";$("#capbResult").innerHTML=result(r);
   if($("#capbGroup"))$("#capbGroup").innerHTML=group(ctx.rows);
   $("#capbSave").disabled=!ctx.rows.some(x=>score(x.answers));$("#capbReport").disabled=ctx.calcMode==="class"?!ctx.rows.some(x=>score(x.answers)):!score(r.answers);
   if(dirty)window.dispatchEvent(new Event("psy-assessment-dirty"));
  }
  function fillInputs(){
   fields.forEach((f,i)=>{f.value=encode(r.answers[i],entryMode);f.removeAttribute("aria-invalid");f.closest("label")?.classList.toggle("missing",!valid(r.answers[i]))});refresh();
  }
  function bindFields(){
   fields=[...root.querySelectorAll("[data-capb-answer]")];
   fields.forEach((f,i)=>{
    f.oninput=()=>{
     const v=decode(f.value,entryMode);
     r.answers[i]=v??"";
     const invalid=v===null&&f.value.trim()!=="";
     f.setAttribute("aria-invalid",String(invalid));
     f.closest("label")?.classList.toggle("missing",v===null);
     if(entryMode!=="words"&&invalid)f.value="";
     refresh();
     if(entryMode!=="words"&&v!==null)fields[i+1]?.focus();
    };
    f.onchange=()=>{
     const v=decode(f.value,entryMode);
     if(v===null&&f.value.trim()!==""){notice("Ответ № "+(i+1)+" не распознан. Выберите один из четырех вариантов.");return}
     f.value=encode(v,entryMode);
    };
    f.onkeydown=e=>{
     if(e.key==="Enter"&&entryMode==="words"&&decode(f.value,entryMode)!==null){e.preventDefault();f.value=encode(r.answers[i],entryMode);fields[i+1]?.focus()}
    };
    f.onpaste=e=>{
     const t=e.clipboardData?.getData("text")||"",data=parsePaste(t,entryMode);
     if(!data||data.length<2||i+data.length>50)return;
     e.preventDefault();data.forEach((v,j)=>r.answers[i+j]=v);fillInputs();
    };
   });
  }
  bindFields();
  root.querySelectorAll("[data-capb-mode]").forEach(b=>b.onclick=()=>{
   const next=b.dataset.capbMode;if(!MODES.some(x=>x[0]===next)||next===entryMode)return;
   entryMode=next;
   root.querySelectorAll("[data-capb-mode]").forEach(el=>{el.classList.toggle("primary",el.dataset.capbMode===next);el.setAttribute("aria-pressed",String(el.dataset.capbMode===next))});
   $("#capbLegend").innerHTML=legend(next);
   $("#capbFields").classList.toggle("words",next==="words");
   $("#capbFields").innerHTML=answerFields(r.answers,next);
   bindFields();refresh(false);notice("Формат ввода изменен. Введенные ответы сохранены.");
  });
  $("#capbMissing").onclick=()=>fields.find((f,i)=>!valid(r.answers[i]))?.focus();
  $("#capbName")?.addEventListener("input",e=>{r.name=e.target.value;refresh()});
  $("#participantName")?.addEventListener("input",e=>{r.name=e.target.value;refresh()});
  $("#capbAge").oninput=e=>{const v=e.target.value;r.ageYears=v!==""&&Number.isInteger(+v)&&+v>=5&&+v<=17?+v:"";refresh()};
  $("#capbAddRoster")?.addEventListener("click",()=>{const names=$("#capbRoster").value.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);if(names.length)ctx.onBulkAdd?.(names)});
  $("#capbCopy").onclick=()=>{copied=Array.from({length:50},(_,i)=>valid(r.answers[i])?Number(r.answers[i]):"");notice("Ответы скопированы без имени участника.")};
  $("#capbPaste").onclick=()=>{if(!copied){notice("Сначала скопируйте ответы.");return}if(count(r.answers)&&!confirm("Заменить ответы выбранного участника?"))return;r.answers=copied.slice();fillInputs();notice("Ответы вставлены.")};
  $("#capbReset").onclick=()=>{if(confirm("Очистить ответы только выбранного участника?")){r.answers=[];fillInputs()}};
  $("#capbSave").onclick=()=>ctx.onSave?.();
  $("#capbReport").onclick=()=>printPage(NAME,ctx.calcMode==="class"?group(ctx.rows):'<p>Участник: '+esc(r.name||"")+'</p>'+result(r));
  $("#capbCsv")?.addEventListener("click",()=>{const q=x=>'"'+(typeof x==="number"?String(x):String(x??"").replace(/^\s*[=+\-@]/,"'$&")).replace(/"/g,'""')+'"';const data=[groupHeader,...ctx.rows.map((r,i)=>{const z=score(r.answers);return [r.name||"Участник "+(i+1),...S.map((_,j)=>z?.scales[j].raw??""),z?.raw??"",z?.unknown??""]})].map(row=>row.map(q).join(";")).join("\r\n");const url=URL.createObjectURL(new Blob(["\uFEFF"+data],{type:"text/csv;charset=utf-8"}));const a=document.createElement("a");a.href=url;a.download="williams-capb.csv";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)});
  refresh(false);
 }
 window.PSY_CAPB={score,points,count,calculator,bind,instruction,materials,processing,encode,decode,parsePaste};
})();