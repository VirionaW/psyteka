"use strict";
const C=window.PSY_CATALOG||[];
const $=s=>document.querySelector(s);
const escapeHTML=s=>String(s??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const topics=['Адаптация','Тревожность','Самооценка','Творчество','Семья','Внимание','Память','Мышление','Нейропсихология','СДВГ','Настроение','Агрессия','Общение','Мотивация','Мониторинг риска','ПМПК','Программы'];
const icons={'Адаптация':'⌂','Тревожность':'☁','Самооценка':'☺','Творчество':'✦','Семья':'♧','Внимание':'◎','Память':'▦','Мышление':'◇','Нейропсихология':'↔','СДВГ':'✳','Настроение':'◡','Агрессия':'ϟ','Общение':'▣','Мотивация':'✿','Мониторинг риска':'❧','ПМПК':'◇','Программы':'▤'};
const state={view:'school',topic:'',query:'',category:'',format:'',group:''};
const schoolGroups=[['','Все'],['diagnostics','Диагностика'],['correction','Коррекционная работа'],['parents','Работа с родителями'],['teachers','Работа с учителями']];
function schoolGroupMatches(m){
 const isProgram=m.theme==='Программы';
 const parentNames=new Set(['Опросник родительского отношения','Опросник взаимодействия родитель - ребенок (ВРР)','PARI','Воспитываем вместе: проблемы, поиски решения','SNAP-IV-26','Vanderbilt Assessment Scales','Conners Rating Scales','ADHD Rating Scale-5','BRIEF-2','Сильные стороны и трудности (SDQ)','SCARED']);
 const teacherNames=new Set(['SNAP-IV-26','Vanderbilt Assessment Scales','Conners Rating Scales','ADHD Rating Scale-5','BRIEF-2','Сильные стороны и трудности (SDQ)']);
 return !state.group||(state.group==='diagnostics'&&!isProgram)||(state.group==='correction'&&isProgram)||(state.group==='parents'&&parentNames.has(m.name))||(state.group==='teachers'&&teacherNames.has(m.name));
}
function schoolHeading(){return state.topic||schoolGroups.find(([id])=>id===state.group&&id)?.[1]||'Школьные материалы';}
const schoolRestore=window.PSY_LIBRARY_RELOAD&&window.PSY_LIBRARY_SNAPSHOT?.area==='school'
 ?window.PSY_LIBRARY_SNAPSHOT.school:null;
if(schoolRestore){
 for(const k of ['topic','query','category','format','group']){
  if(typeof schoolRestore[k]==='string')state[k]=schoolRestore[k];
 }
}
window.PSY_LIBRARY_CARD_STATE=state;
$('#topics').innerHTML=schoolGroups.map(([id,label])=>'<button class="topic-btn'+(!id?' topic-all':'')+'" type="button" data-school-group="'+id+'"'+(!id?' id="showAllMaterials"':'')+'>'+label+'</button>').join('');
// Keep the filter itself stationary while the list below changes.
function preserveCatalogFilter(control,update){
 const main=document.querySelector('main.main');
 const scrolling=document.scrollingElement;
 const top=control.getBoundingClientRect().top;
 const windowY=scrolling?.scrollTop||window.scrollY||0;
 const mainY=main?.scrollTop||0;
 update();
 if(!control.isConnected)return;
 // A shorter result list can clamp scrolling; restore only as far as the
 // document allows, then keep the filter visible without jumping to the hero.
 if(main&&main.scrollTop!==mainY)main.scrollTop=mainY;
 if(scrolling&&scrolling.scrollTop!==windowY)scrolling.scrollTop=windowY;
 const shift=control.getBoundingClientRect().top-top;
 if(Math.abs(shift)>1){
  if(main&&main.scrollHeight>main.clientHeight+1&&getComputedStyle(main).overflowY.match(/auto|scroll/))main.scrollTop+=shift;
  else if(scrolling)scrolling.scrollTop+=shift;
 }
}
function sortedDirections(items){return [...new Set(items.filter(Boolean))].sort((a,b)=>a.localeCompare(b,'ru',{sensitivity:'base'}));}
function syncDirectionOptions(select,items,value){
 const directions=sortedDirections(items);
 const existing=Array.from(select.options).slice(1).map(o=>o.value);
 if(existing.length!==directions.length||existing.some((v,i)=>v!==directions[i])){
  select.replaceChildren(new Option('Все направления',''),...directions.map(t=>new Option(t,t)));
 }
 if(select.value!==value)select.value=value;
}
$('#category').innerHTML+=sortedDirections(C.map(x=>x.theme)).map(t=>'<option value="'+escapeHTML(t)+'">'+escapeHTML(t)+'</option>').join('');
if(schoolRestore){
 $('#search').value=state.query;
 $('#category').value=state.category;
 $('#format').value=state.format;
}
function theme(isDark){document.documentElement.classList.toggle('dark',isDark);try{localStorage.setItem('psyteka-theme',isDark?'dark':'light')}catch{}$('#themeIcon').innerHTML=isDark?'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M19.1 4.9l-1.4 1.4M6.3 17.7l-1.4 1.4"/>':'<path d="M20.5 14.2A8.6 8.6 0 0 1 9.8 3.5 9 9 0 1 0 20.5 14.2Z"/>';$('#themeLabel').textContent=isDark?'Светлая тема':'Темная тема'}
$('#themeBtn').onclick=()=>theme(!document.documentElement.classList.contains('dark'));
try{theme(localStorage.getItem('psyteka-theme')==='dark')}catch{theme(false)}
function render(){
 const out=C.filter(m=>{
  const card=window.PSY_SCHOOL_CARDS?.compose(m,window.PSY_FULL_METHODS?.[m.name],window.PSY_PORTFOLIO_EDITS?.[m.name]||{},window.PSY_GUIDE_STANDARD)||{};
  const hay=[m.name,m.author,m.theme,m.goal,card.author,card.type,card.age,card.quantity,card.summary].join(' ').toLowerCase();
  return schoolGroupMatches(m)&&(!state.topic||m.theme===state.topic)&&(!state.category||m.theme===state.category)&&(!state.query||hay.includes(state.query.toLowerCase()))&&(!state.format||window.PSY_SCHOOL_CARDS?.classify(m,window.PSY_FULL_METHODS?.[m.name],window.PSY_PORTFOLIO_EDITS?.[m.name]||{},window.PSY_GUIDE_STANDARD)===state.format);
 });
 $('#resultCount').textContent='Найдено: '+out.length;
 $('#listHeading').textContent=schoolHeading();
 $('#catalog').innerHTML=out.length?out.map(m=>{
  const details=window.PSY_SCHOOL_CARDS?.compose(m,window.PSY_FULL_METHODS?.[m.name],window.PSY_PORTFOLIO_EDITS?.[m.name]||{},window.PSY_GUIDE_STANDARD)||{};
  const tags=[{value:details.type||m.format},{value:details.age||'',note:details.ageNote},{value:details.quantity||''}].filter(t=>t.value);
  const author=details.author||m.author||'';
  const description=details.summary||m.goal||'';
  const psyKind=window.PSY_SCHOOL_CARDS?.classify(m,window.PSY_FULL_METHODS?.[m.name],window.PSY_PORTFOLIO_EDITS?.[m.name]||{},window.PSY_GUIDE_STANDARD)||"other";return '<article class="method" data-method-kind="'+escapeHTML(psyKind)+'"><div class="head"><div class="glyph" aria-hidden="true">'+(icons[m.theme]||'▤')+'</div><div><h3>'+escapeHTML(m.name)+'</h3><small class="method-card-author">'+escapeHTML(author)+'</small></div></div><div class="tags">'+tags.map(t=>'<span class="tag"'+(t.note?' title="'+escapeHTML(t.note)+'"':'')+'>'+escapeHTML(t.value)+'</span>').join('')+'</div><p class="method-card-summary">'+escapeHTML(description)+'</p><div class="actions"><button type="button" class="btn primary" data-open="'+escapeHTML(m.id)+'">Открыть методику</button></div></article>';
 }).join(''):'<p>По этим фильтрам ничего не найдено.</p>';
 document.querySelectorAll('[data-open]').forEach(b=>b.onclick=()=>openMethod(C.find(m=>m.id===b.dataset.open)));
}
document.querySelectorAll('[data-school-group]').forEach(b=>b.onclick=()=>{
 state.group=b.dataset.schoolGroup;state.topic='';state.query='';state.category='';state.format='';
 $('#search').value='';$('#category').value='';$('#format').value='';
 selectView('school');highlight();render();document.querySelector('.main')?.scrollTo?.({top:0});
});
$('#search').oninput=e=>{state.query=e.target.value;preserveCatalogFilter(e.target,render)};$('#category').onchange=e=>{state.category=e.target.value;state.topic='';preserveCatalogFilter(e.target,render);highlight()};$('#format').onchange=e=>{state.format=e.target.value;preserveCatalogFilter(e.target,render);highlight()};
document.querySelectorAll('[data-topic]').forEach(b=>b.onclick=()=>{state.topic=b.dataset.topic;state.category='';$('#category').value='';selectView('school');highlight();render();document.querySelector('.main').scrollTo?.({top:0})});
document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>{
 if((b.dataset.view==='school'||b.dataset.view==='preschool'||b.dataset.view==='special')&&state.view===b.dataset.view){
  const tree=$(b.dataset.view==='preschool'?'#preschoolTree':b.dataset.view==='special'?'#specialTree':'#schoolTree');tree.hidden=!tree.hidden;
  b.setAttribute('aria-expanded',String(!tree.hidden));return;
 }
 state.topic='';selectView(b.dataset.view);highlight();
 if(b.dataset.view==='school'){$('#schoolTree').hidden=false;b.setAttribute('aria-expanded','true');}
  if(b.dataset.view==='preschool'){$('#preschoolTree').hidden=false;b.setAttribute('aria-expanded','true');}
  if(b.dataset.view==='special'){$('#specialTree').hidden=false;b.setAttribute('aria-expanded','true');}
});
document.querySelectorAll('[data-section]').forEach(b=>b.onclick=()=>{
 const child=document.getElementById(b.dataset.section);if(!child)return;
 if(b.dataset.view==='information'){state.topic='';selectView('information');highlight();}
 child.hidden=!child.hidden;b.setAttribute('aria-expanded',String(!child.hidden));
});
function highlight(){document.querySelectorAll('.navgroup,.topic-btn').forEach(b=>b.classList.toggle('active',b.hasAttribute('data-school-group')?state.view==='school'&&state.group===b.dataset.schoolGroup:b.dataset.view===state.view||(!!b.dataset.topic&&b.dataset.topic===state.topic)))}
function selectView(view){state.view=view;$('#schoolView').hidden=view!=='school';$('#resourceView').hidden=view==='school'||view==='pmpk'||view==='preschool'||view==='special';$('#preschoolView').hidden=view!=='preschool';$('#specialView').hidden=view!=='special';$('#pmpkView').hidden=view!=='pmpk';/* При выборе материала мобильное меню остается открытым до явного закрытия. */if(view==='school'){render();return}if(view==='pmpk'||view==='preschool'||view==='special')return;const content={
preschool:['Детский сад','Материалы для наблюдения, игровой деятельности, адаптации и развития детей дошкольного возраста.',[['Адаптация в детском саду','Маршруты сопровождения детей дошкольного возраста.'],['Познавательная и игровая деятельность','Наблюдение за игрой, общением и развитием.']]],
adults:['Взрослые','Раздел для работы с родителями, педагогами и другими взрослыми.',[['Консультирование','Материалы для профессиональной беседы.'],['Профилактика выгорания','Инструменты и программы после проверки версий.']]],
documents:['Документация','Рабочие документы, образцы и рекомендации для психологической службы.',[['Характеристики','Психологические характеристики и правила оформления.'],['Согласия','Письменные заявления и согласия на психологическую помощь.'],['Журналы','Учет консультаций, запросов и диагностики.'],['ППк и ПМПК','Заключения, протоколы, представления и сопровождение.'],['Аналитические справки','Обезличенная аналитика по классам.']]],
spt:['Социально-психологическое тестирование (СПТ)','Порядок проведения и информирование родителей с учетом действующей региональной организации процесса.',[['Организация СПТ','Нормативная база, возрастные условия и сопровождение.'],['Согласия','Формы определяются применимым порядком и утвержденными документами.'],['Интерпретация результатов','Данные СПТ конфиденциальны, результаты нельзя использовать как диагноз.']]],
information:['Информация','Справочные разделы, сведения о проекте и подсказки по работе с материалами.',[['О проекте','Для кого создана Метолария.'],['Как пользоваться','Навигация по методикам, материалы, ключи и бланки.'],['Обзор тестирований','СПТ, МГР и другие школьные процедуры.']]],
special:['ОВЗ и особые образовательные потребности','Материалы сопровождения обучающихся с учетом индивидуальных особенностей и рекомендаций специалистов.',[['РАС','Визуальные опоры и социальное взаимодействие.'],['СДВГ','Организация среды и поддержка внимания.'],['ЗПР','Темп, инструкции и доступность заданий.'],['Индивидуальный маршрут','План сопровождения и оценка динамики.']]]
};let [title,lead,cards]=content[view]||content.documents;$('#resourceTitle').textContent=title;$('#resourceLead').textContent=lead;$('#resourceCards').innerHTML=cards.map(([n,t])=>'<div class="resource-card"><h3>'+escapeHTML(n)+'</h3><p>'+escapeHTML(t)+'</p></div>').join('')}
function openMethod(m){if(!m)return;if(window.PSY_READINESS&&!window.PSY_READINESS.canOpen(m))return false;window.PSY_ACTIVE_METHOD_ID=m.id;const details=window.PSY_SCHOOL_CARDS?.compose(m,window.PSY_FULL_METHODS?.[m.name],window.PSY_PORTFOLIO_EDITS?.[m.name]||{},window.PSY_GUIDE_STANDARD)||{};const copy=window.PSY_CONTENT_OVERRIDES;const shownName=copy?.display?.(m,'name',m.name)||m.name;const author=copy?.display?.(m,'author',details.author||m.author||'')??(details.author||m.author||'');const goal=copy?.display?.(m,'goal',m.goal||'')??(m.goal||'');const age=copy?.display?.(m,'age',details.age||m.age||'')??(details.age||m.age||'');const type=copy?.display?.(m,'type',details.type||m.format||'')??(details.type||m.format||'');$('#modalTitle').textContent=shownName;$('#modalAuthor').textContent=author;$('#modalBody').innerHTML='<h3>Цель</h3><p class="psy-profile-description">'+escapeHTML(goal)+'</p><h3>Возраст</h3><p>'+escapeHTML(age)+'</p><h3>Вид материала</h3><p>'+escapeHTML(type)+'</p><div class="notice">Это карточка публичного каталога, а не полный текст теста. Правила проведения, точные ключи и возрастные нормы следует сверять с конкретным изданием. Полные диагностические комплекты с ограничениями распространения здесь не публикуются.</div>';copy?.applyPortfolioDOM?.(m,$('#modalBody'));$('#sourceLink').hidden=!m.source;if(m.source)$('#sourceLink').href=m.source;$('#modal').hidden=false;$('#shade').hidden=false;$('#closeModal').focus()}
function closeModal(){
 $('#modal').hidden=true;$('#shade').hidden=true;
 // A closed portfolio is not a deep link. Leaving ?method / ?assessment
 // causes the saved method to reopen on every page refresh.
 try{
  const url=new URL(location.href);
  const hadMethod=url.searchParams.has('method')||url.searchParams.has('assessment');
  if(hadMethod){
   url.searchParams.delete('method');
   url.searchParams.delete('assessment');
   const area=document.body.dataset.area;
   if(!url.searchParams.has('area')&&!/^\/library\/[^/]+\/?$/.test(url.pathname)&&['school','preschool','adults','special','documents','spt','prevention','information','pmpk'].includes(area)){
    url.searchParams.set('area',area);
   }
   history.replaceState(history.state,'',url.pathname+url.search+url.hash);
  }
 }catch(_){}
}window.PSY_RENDER_CATALOG=render;$('#closeModal').onclick=closeModal;$('#closeFooter').onclick=closeModal;$('#shade').onclick=closeModal;document.addEventListener('keydown',e=>{if(e.key==='Escape')closeModal()});$('#menuBtn').onclick=()=>$('#sidebar').classList.toggle('open');render();highlight();
