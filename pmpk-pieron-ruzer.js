"use strict";
/* Пьерон – Рузер. Классическая процедура; геометрическая рабочая таблица Метоларии
   100 символов не совпадает с нормативным оригинальным бланком. */
(function(){
 const NAME="Проба Пьерона – Рузера (рабочий бланк)";
 const SOURCE="https://nsportal.ru/detskiy-sad/psihologiya/2024/12/17/diagnosticheskaya-metodika-perona-ruzera";
 const MINISTRY="https://base.garant.ru/70905338/22224401b0e039240818d7ab87f205e3/";
 const FIGURES=["□","△","○","◇"];
 const seq=Array.from({length:100},(_,i)=>FIGURES[(i*7+Math.floor(i/10)*3+i*i%5)%4]);
 const esc=x=>String(x??"").replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
 const model={age:"",processed:"",errors:"",seconds:"60",notes:"",help:"",corrected:""};
 let tab="portfolio",overlay=null,prevFocus=null;
 function ready(s=model){return /^[5-9]$/.test(s.age)&&s.processed!==""&&Number.isInteger(+s.processed)&&+s.processed>=0&&+s.processed<=100&&s.errors!==""&&Number.isInteger(+s.errors)&&+s.errors>=0&&+s.errors<=+s.processed&&s.seconds!==""&&Number.isInteger(+s.seconds)&&+s.seconds>0&&+s.seconds<=60&&!!s.notes.trim()&&!!s.help}
 function result(){return ready()?{processed:+model.processed,errors:+model.errors,without:+model.processed-+model.errors,seconds:+model.seconds}:null}
 function choices(items,selected){return '<option value="">Выберите</option>'+items.map(([k,v])=>'<option value="'+esc(k)+'"'+(k===selected?" selected":"")+'>'+esc(v)+'</option>').join("")}
 function grid(){return '<div class="pmpk-pieron-grid" role="img" aria-label="100 геометрических фигур без внесенных ответов">'+seq.map(x=>'<span>'+x+'</span>').join("")+'</div>'}
 function portfolio(){return '<section class="pmpk-method-box"><h3>Общие сведения</h3><div class="pmpk-method-facts">'+[
 ["Методика",NAME],["Авторская традиция","Пьерон – Рузер"],["Возраст применения","5-9 лет; 5-7 в ДОУ, 7-9 в школе"],
 ["Материал","100 фигур на бланке Метоларии; 60 секунд"],["Вид","Графическая проба устойчивости внимания"]].map(([k,v])=>'<div><small>'+esc(k)+'</small><strong>'+esc(v)+'</strong></div>').join("")+'</div></section>'+
 '<section class="pmpk-method-box"><h3>Цель</h3><p>Наблюдать темп выполнения простого правила, точность заполнения геометрических фигур и самоконтроль.</p><h3>Ограничения</h3><p>Использована опубликованная процедура Пьерона – Рузера. Геометрическая таблица составлена Метоларией, а не является стандартизированным оригинальным бланком. Оцениваются только фактическое количество просмотренных фигур и ошибок; возрастные нормы, диагностические уровни и коэффициенты концентрации не рассчитываются.</p><p>При нарушениях зрения, моторных ограничениях, непонимании фигуры и знака процедура адаптируется, изменения фиксируются.</p><p><a href="'+SOURCE+'" target="_blank" rel="noopener noreferrer">Описание процедуры</a> · <a href="'+MINISTRY+'" target="_blank" rel="noopener noreferrer">Примерный перечень методик Минобрнауки</a></p></section>';
 }
 function guide(){return '<section class="pmpk-method-box"><div class="pmpk-toolbar"><h3>Методика / руководство</h3><div class="pmpk-actions"><button type="button" class="pmpk-mini" data-pieron-action="print-guide">Без бланка</button><button type="button" class="pmpk-action primary" data-pieron-action="print-combined">С бланком</button></div></div><h4>Назначение</h4><p>Исследование особенностей темпа и точности работы по простому правилу. Возраст этой рабочей формы 5-9 лет.</p><h4>Инструкция ребенку</h4><blockquote>Перед тобой геометрические фигуры. В квадрат ставь плюс, в треугольник – минус, в ромб – точку, в круг ничего не ставь. Двигайся по строкам слева направо. По команде начни, по команде остановись.</blockquote><h4>Процедура</h4><ol><li>Подготовить отпечатанный А4, карандаш и секундомер. Показать ключ на тренировочных фигурах.</li><li>Провести короткую тренировку, убедиться в понимании всех четырех правил.</li><li>Начать регистрацию по сигналу и остановить выполнение ровно через 60 секунд.</li><li>Зарегистрировать число последовательно просмотренных фигур, включая круги, и количество ошибочных или пропущенных отметок.</li><li>Зафиксировать самокоррекцию, пропуск строк, помощь и утомляемость.</li></ol><h4>Ключ</h4><p>□: «+»; △: «-»; ○: без знака; ◇: «·». Круг считается обработанной фигурой, даже если в нем правильно ничего не написано.</p><h4>Обработка и интерпретация</h4><p>Два фактических показателя: количество обработанных фигур за 60 секунд и количество ошибок среди обработанных. Ошибка – неверный знак, лишняя отметка в круге либо отсутствие требуемого знака. Не заменяйте пропуски отсутствием ошибки без просмотра бланка. Не используйте возрастные нормы другой таблицы.</p></section>';
 }
 function blank(){return '<section class="pmpk-method-box"><div class="pmpk-toolbar"><div><h3>Бланк ребенка · А4</h3><p class="pmpk-note">Таблица содержит 100 фигур, без напечатанных правильных ответов. Печатный ключ находится только в протоколе специалиста.</p></div><div class="pmpk-actions"><button class="pmpk-mini" type="button" data-pieron-action="print-child">Печать листа</button><button class="pmpk-mini" type="button" data-pieron-action="print-staff">Протокол специалиста</button><button class="pmpk-action primary" type="button" data-pieron-action="word-blank">Скачать Word</button></div></div>'+grid()+'</section>'}
 function resultHtml(){const res=result();return res?'<div class="pmpk-sourced-result"><h3>Обработано: '+res.processed+' из 100</h3><p>Ошибок: '+res.errors+'. Фигур без ошибок: '+res.without+'. Фактическое время: '+res.seconds+' сек.</p><p>Показатели описывают только данный бланк; диагностический уровень не определяется.</p></div>':'<p class="pmpk-note">Заполните все необходимые поля.</p>'}
 function processing(){const res=result();return '<section class="pmpk-method-box"><h3>Обработка результатов</h3><p class="pmpk-note">Пустое поле не равно нулю. Данные вводятся только после просмотра реального бланка.</p><div class="pmpk-method-fields">'+
 '<label>Возраст *<select data-pieron-field="age">'+choices(Array.from({length:5},(_,i)=>[String(i+5),(i+5)+" лет"]),model.age)+'</select></label>'+
 '<label>Фактическое время, сек. *<input type="number" data-pieron-field="seconds" min="1" max="60" value="'+esc(model.seconds)+'"></label>'+
 '<label>Обработано фигур (0-100) *<input type="number" data-pieron-field="processed" min="0" max="100" value="'+esc(model.processed)+'"></label>'+
 '<label>Ошибок среди обработанных фигур *<input type="number" data-pieron-field="errors" min="0" max="100" value="'+esc(model.errors)+'"></label>'+
 '<label>Помощь *<select data-pieron-field="help">'+choices([["none","Не требовалась"],["repeat","Повторение инструкции"],["demo","Дополнительный показ"],["other","Иная помощь с описанием"]],model.help)+'</select></label></div>'+
 '<label class="pmpk-method-blockfield">Наблюдения и характер ошибок *<textarea rows="4" data-pieron-field="notes">'+esc(model.notes)+'</textarea></label>'+
 '<div data-pieron-result>'+resultHtml()+'</div>'+'</section>'}
 function printContent(kind){
  const title='<h1>'+esc(NAME)+'</h1><p>Возраст 5-9 лет. Бланк Метоларии по процедуре Пьерона – Рузера.</p>';
  const chapter=title+'<h2>Инструкция</h2><p>Слева направо заполните квадраты плюсом, треугольники минусом, ромбы точкой, круги оставьте пустыми.</p><h2>Процедура</h2><p>Проведите тренировку, затем засеките 60 секунд. Подсчитайте обработанные и ошибочно заполненные фигуры. Круг считается обработанным, если оставлен пустым.</p><h2>Ключ и качественный анализ</h2><p>□ +; △ -; ○ пусто; ◇ точка. Оценить соблюдение правила, ошибки, помощь и исправления. Возрастные нормативы к новой таблице не применять.</p><p>Источник: '+SOURCE+'</p>';
  const child='<section class="pieron-child"><h2>Рабочий лист</h2><p>Код: ____________ Дата: ____________</p>'+grid()+'</section>';
  const staff=title+'<h2>Протокол специалиста</h2><p>Код ______ Возраст ______ Дата ______</p><p>Время: ______ секунд. Обработано: ______ фигур. Ошибок: ______.</p><p>Ключ: □ +; △ -; ○ пусто; ◇ точка.</p><p>Ошибки / помощь / самокоррекция: ______________________________________________</p>';
  const res=result();
  if(kind==="guide")return chapter;
  if(kind==="combined")return chapter+'<div class="pieron-newpage"></div>'+child;
  if(kind==="child")return child;
  if(kind==="staff")return staff;
  return title+'<h2>Фактические результаты</h2><p>Возраст: '+esc(model.age)+' лет; время: '+esc(model.seconds)+' секунд.</p><p>Обработано: '+res.processed+'; ошибок: '+res.errors+'; без ошибок: '+res.without+'.</p><p>Наблюдения: '+esc(model.notes)+'</p>';
 }
 function print(kind){if(kind==="report"&&!ready())return;const html='<!doctype html><html lang="ru"><head><meta charset="utf-8"><style>@page{size:A4;margin:15mm}body{font:11pt/1.45 Arial,sans-serif}.pmpk-pieron-grid{display:grid;grid-template-columns:repeat(10,1fr);gap:0;width:165mm;margin:8mm auto 0;border:1px solid #bbb}.pmpk-pieron-grid span{height:15mm;text-align:center;font:27pt/15mm Arial,sans-serif;border:1px solid #ddd}.pieron-newpage{break-before:page;page-break-before:always}.pieron-child h2{font-size:14pt}</style></head><body>'+printContent(kind)+'</body></html>';const w=window.open("","_blank");if(!w){window.alert("Разрешите окно печати");return}w.document.open();w.document.write(html);w.document.close();w.focus();w.setTimeout(()=>w.print(),150)}
 function word(type){
  if(type==="report"&&!ready())return;
  const lines=type==="blank"?[
   NAME,"Бланк специалиста, возраст 5-9 лет","Код __________ Дата __________","Обработано (0-100): ______","Ошибок: ______","Фактическое время: ______ сек",
   "Способ выполнения и помощь: __________________","Ошибки и самокоррекция: __________________","Качественный вывод: __________________"]:
   [NAME,"Отчет специалиста","Возраст: "+model.age+" лет","Обработано: "+model.processed+" из 100",
   "Ошибок: "+model.errors,"Без ошибок: "+(+model.processed-+model.errors),"Время: "+model.seconds+" секунд",
   "Помощь: "+model.help,"Наблюдения: "+model.notes,"Возрастных норм для этой рабочей таблицы нет."];
  window.PSY_PMPK_SOURCED?.downloadLines?.("pmpk-pieron-ruzer-"+type,lines);
 }
 function draw(){if(!overlay)return;const ok=ready();overlay.innerHTML='<section class="pmpk-method-shell" role="dialog" aria-modal="true" aria-labelledby="pieronTitle"><header class="pmpk-method-header"><div><p class="pmpk-method-overline">Детский сад и школа · внимание · 5-9 лет</p><h2 id="pieronTitle">'+NAME+'</h2></div><button type="button" class="pmpk-method-close" data-pieron-action="close" aria-label="Закрыть">×</button></header>'+
 '<div class="pmpk-method-tabs" role="tablist">'+[["portfolio","Портфолио"],["guide","Методика / руководство"],["blank","Бланк"]].map(([k,v])=>'<button role="tab" type="button" data-pieron-tab="'+k+'" aria-selected="'+(tab===k)+'">'+v+'</button>').join("")+'</div>'+
 '<div class="pmpk-method-content">'+(tab==="portfolio"?portfolio():tab==="guide"?guide():tab==="blank"?blank():processing())+'</div>'+
 '<footer class="pmpk-method-footer"><span data-pieron-status class="pmpk-status '+(ok?"is-done":"")+'">'+(ok?"Обработка заполнена":"Обработка не заполнена")+'</span>'+
 (tab==="processing"?'<div class="pmpk-method-right"><button type="button" class="pmpk-mini" data-pieron-action="back">К портфолио</button><button type="button" class="pmpk-mini" data-pieron-action="print-report" '+(!ok?"disabled":"")+'>Печать отчета</button><button type="button" class="pmpk-action primary" data-pieron-action="word-report" '+(!ok?"disabled":"")+'>Word отчет</button></div>':
 '<button type="button" class="pmpk-action primary" data-pieron-action="processing" style="margin-left:auto">Обработка результатов</button>')+'</footer></section>'}
 function open(){if(overlay)return true;prevFocus=document.activeElement;tab="portfolio";overlay=document.createElement("div");overlay.className="pmpk-method-overlay";document.body.appendChild(overlay);document.body.classList.add("pmpk-method-open");draw();document.addEventListener("keydown",escapeKey);overlay.querySelector('[data-pieron-action="close"]')?.focus();return true}
 function close(){if(!overlay)return;overlay.remove();overlay=null;document.body.classList.remove("pmpk-method-open");document.removeEventListener("keydown",escapeKey);if(prevFocus?.isConnected)prevFocus.focus()}
 function escapeKey(e){if(e.key==="Escape"){e.preventDefault();close()}}
 function update(){if(!overlay)return;const ok=ready();const b=overlay.querySelector("[data-pieron-status]");if(b){b.textContent=ok?"Обработка заполнена":"Обработка не заполнена";b.classList.toggle("is-done",ok)}overlay.querySelectorAll('[data-pieron-action="print-report"],[data-pieron-action="word-report"]').forEach(b=>b.disabled=!ok);const summary=overlay.querySelector("[data-pieron-result]");if(summary)summary.innerHTML=resultHtml()}
 function input(e){if(!overlay||!overlay.contains(e.target))return;const k=e.target.dataset.pieronField;if(!Object.prototype.hasOwnProperty.call(model,k))return;model[k]=e.target.value;update()}
 document.addEventListener("input",input);document.addEventListener("change",input);
 document.addEventListener("click",e=>{if(!overlay||!overlay.contains(e.target))return;const b=e.target.closest("button");if(!b)return;if(b.dataset.pieronTab){tab=b.dataset.pieronTab;draw();return}const a=b.dataset.pieronAction;if(a==="close")close();else if(a==="processing"){tab="processing";draw()}else if(a==="back"){tab="portfolio";draw()}else if(a.startsWith("print-"))print(a.slice(6));else if(a.startsWith("word-"))word(a.slice(5))});
 // Public catalog entries are registered before the school and preschool views mount.
 if(!window.PSY_CATALOG?.some(x=>x.name===NAME))window.PSY_CATALOG.push({id:"pmpk-pieron-ruzer-5-9",name:NAME,author:"Пьерон – Рузер; бланк Метоларии",age:"7-9 лет (школа)",theme:"Внимание",format:"Графическая проба",goal:"Темп и точность выполнения правила за 60 секунд.",source:SOURCE});
 window.PSY_PMPK_PIERON={figures:seq,name:NAME,open,has:n=>n===NAME,preschool:[{id:"pmpk-pieron-ruzer-5-9",title:NAME,existing:NAME,verified:true,group:"Диагностика",topic:"Внимание",age:"5-7",format:"Графическая проба",author:"Пьерон – Рузер",goal:"Темп и точность работы по правилу за 60 секунд.",source:SOURCE}],test:{ready:(d)=>ready(d),seq:seq.slice(),count:seq.length,initial:()=>({...model})}};
})();
