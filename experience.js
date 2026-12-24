
"use strict";
const DETAILS=window.PSY_FULL_METHODS||{};
let methodNow=null, tabNow="overview", calcMode="one", rowIndex=0;
let lastRenderedScoreStudent=null;
let nextStudentFocusMode=null;
let rows=[{name:"",answers:[]}];
let modeSnapshots={one:[{name:"",answers:[]}],class:[{name:"",answers:[]}]};
let modeIndices={one:0,class:0};
let copiedAssessmentAnswers=null;
const methodSessions={};
/* Independent class rosters for all sociometry questionnaires. */
const SOCIO_VARIANTS=["positive6","relations6","vika6","bullying-sna-five","positive3"];
const SOCIO_FIELDS={positive6:"socioChoices",relations6:"bullyResponses",vika6:"socioVikaAnswers","bullying-sna-five":"bullyFiveResponses",positive3:"socioThreeAnswers"};
let socioBanks={},socioActive="positive6";
const isSocioMethod=()=>DETAILS[methodNow?.name]?.methodType==="sociometry";
function socHasValue(x){
 if(Array.isArray(x))return x.some(socHasValue);
 if(x&&typeof x==="object")return Object.values(x).some(socHasValue);
 return x!==null&&x!==undefined&&x!==""&&x!==false;
}
function socStoreActive(){
 if(!isSocioMethod()||calcMode!=="class")return;
 socioBanks[socioActive]={rows,index:rowIndex};
}
function socSnapshot(){
 socStoreActive();
 return {active:socioActive,banks:Object.fromEntries(Object.entries(socioBanks)
  .filter(([name,v])=>SOCIO_VARIANTS.includes(name)&&Array.isArray(v?.rows))
  .map(([name,v])=>[name,{rows:v.rows,index:v.index||0}]))};
}
function socRestore(persisted){
 if(!isSocioMethod())return;
 const sourceRows=calcMode==="class"?rows:modeSnapshots.class;
 const incoming=Array.isArray(sourceRows)&&sourceRows.length?sourceRows:[{name:"",answers:[]}],banks={};
 const fromRow=incoming.find(r=>SOCIO_VARIANTS.includes(r?.socioVariant))?.socioVariant||"positive6";
 if(persisted?.banks&&typeof persisted.banks==="object")for(const name of SOCIO_VARIANTS){
  const bank=persisted.banks[name];
  if(Array.isArray(bank?.rows)&&bank.rows.length)
   banks[name]={rows:bank.rows,index:Math.max(0,Math.min(bank.rows.length-1,Number(bank.index)||0))};
 }
 if(!persisted?.banks&&!banks[fromRow])banks[fromRow]={rows:incoming,index:Math.max(0,Math.min(incoming.length-1,rowIndex||0))};
 if(!persisted?.banks)for(const name of SOCIO_VARIANTS){
  if(banks[name])continue;
  if(incoming.some(r=>socHasValue(r?.[SOCIO_FIELDS[name]])||
    (name==="bullying-sna-five"&&String(r?.bullyFiveOpenAnswer||"").trim())))
   banks[name]={rows:incoming.map(r=>({...r,socioVariant:name})),index:Math.max(0,Math.min(incoming.length-1,rowIndex||0))};
 }
 socioBanks=banks;
 socioActive=SOCIO_VARIANTS.includes(persisted?.active)?persisted.active:fromRow;
 if(!socioBanks[socioActive])
  socioBanks[socioActive]={rows:[{name:"",answers:[],socioVariant:socioActive}],index:0};
 modeSnapshots.class=socioBanks[socioActive].rows;
 modeIndices.class=socioBanks[socioActive].index;
 if(calcMode==="class"){
  rows=modeSnapshots.class;rowIndex=modeIndices.class;
 }
}
function socSwitch(name){
 if(!isSocioMethod()||!SOCIO_VARIANTS.includes(name))return false;
 socStoreActive();
 if(!socioBanks[name])socioBanks[name]={rows:[{name:"",answers:[],socioVariant:name}],index:0};
 socioActive=name;
 if(calcMode==="class"){
  rows=socioBanks[name].rows;rowIndex=socioBanks[name].index;
  modeSnapshots.class=rows;modeIndices.class=rowIndex;
 }
 // Never substitute a class roster while browsing single-pupil/instruction mode.
 window.PSY_SOCIO_VARIANTS?.setVariant(name,rows);
 window.dispatchEvent(new Event("psy-assessment-dirty"));
 return true;
}

let activeSavedAssessmentId=null,activeSavedAssessmentTitle="";
/* Export names must follow the user's saved assessment title, not an internal English identifier. */
window.PSY_REPORT_FILENAME=(fallback,mode)=>{
 const source=String(activeSavedAssessmentTitle||"").trim();
 if(!source)return fallback;
 const extension=String(fallback||"").match(/\.[a-z0-9]+$/i)?.[0]||".docx";
 const name=source.replace(/[\\/:*?"<>|\u0000-\u001f]/g," ").replace(/\s+/g," ").trim().slice(0,110);
 return (name+(mode==="analysis"?" – аналитическая справка":""))+extension;
};
let savedModeRecords={one:{id:null,title:"",baseline:null},class:{id:null,title:"",baseline:null}};
let assessmentSaveDialogOpen=false;
/* Fixed save action for all sociometry variants with confirmed cloud persistence. */
function syncSocSaveFooter(){
 const button=document.getElementById("psySocSaveBottom");
 if(!button)return;
 const baseline=savedModeRecords[calcMode]?.baseline;
 const bankBaseline=savedModeRecords[calcMode]?.socioBaseline;
 const unchanged=Boolean(activeSavedAssessmentId&&(
  isSocioMethod()&&calcMode==="class"?
   bankBaseline!=null&&JSON.stringify(socSnapshot())===bankBaseline:
   baseline!=null&&JSON.stringify(rows)===baseline));
 button.textContent=unchanged?"Сохранено ✓":activeSavedAssessmentId?"Сохранить изменения":"Сохранить в профиль";
 button.classList.toggle("psy-is-saved",unchanged);
 button.disabled=unchanged;
}
async function saveCurrentAssessment(){
 const cloud=window.PSY_CLOUD;
 if(!methodNow||!cloud){alert("Войдите в аккаунт для облачного сохранения.");return}
 if(assessmentSaveDialogOpen)return;
 assessmentSaveDialogOpen=true;
 const originalMethod=methodNow.name,originalMode=calcMode;
 let stableId=activeSavedAssessmentId||null;
 const dialog=document.createElement("dialog");dialog.className="psy-save-assessment-dialog";
 const form=document.createElement("form"),h=document.createElement("h3"),description=document.createElement("p"),label=document.createElement("label"),name=document.createElement("input"),actions=document.createElement("div"),cancel=document.createElement("button"),submit=document.createElement("button");
 h.textContent="Сохранить результат";
 description.textContent="Результат появится в рабочей зоне. При выборе класса совпадающие имена будут связаны с профилями детей.";
 const classLabel=document.createElement("label"),classSelect=document.createElement("select");classLabel.textContent="Класс";classSelect.add(new Option("Без дополнительной привязки",""));classLabel.append(classSelect);
 label.textContent="Название";name.type="text";name.required=true;name.maxLength=120;
 name.value=activeSavedAssessmentTitle||((calcMode==="class"?"Класс – ":"Участник – ")+methodNow.name);
 cancel.type="button";cancel.textContent="Отмена";submit.type="submit";submit.textContent=stableId?"Сохранить изменения":"Сохранить в профиль";submit.className="btn primary";
 actions.className="psy-save-assessment-actions";label.append(name);actions.append(cancel,submit);
 if(cloud.team){
  h.textContent="Сохранить в классе организации";
  description.textContent="Результат будет доступен руководителю и сотрудникам, которым назначен этот класс.";
  submit.textContent=stableId?"Сохранить изменения":"Сохранить в классе";
  classLabel.hidden=true;
 }
 form.append(h,description,label,classLabel,actions);dialog.append(form);document.body.append(dialog);
 const close=()=>{if(dialog.open)dialog.close();dialog.remove();assessmentSaveDialogOpen=false};
 cancel.onclick=close;
 form.onsubmit=async e=>{
  e.preventDefault();
  if(submit.disabled||!name.value.trim())return;
  if(!methodNow||methodNow.name!==originalMethod||calcMode!==originalMode){
   description.textContent="Методика или режим изменились. Закройте окно и откройте сохранение заново.";return;
  }
  submit.disabled=true;submit.textContent="Сохранение…";
  try{
   // The same ID survives a timeout or a second click: retrying cannot create another record.
   if(!stableId){
    if(!globalThis.crypto?.getRandomValues)throw Error("Ваш браузер не поддерживает безопасное создание идентификатора. Обновите браузер.");
    stableId=typeof crypto.randomUUID==="function"?crypto.randomUUID():
     "10000000-1000-4000-8000-100000000000".replace(/[018]/g,n=>(Number(n)^crypto.getRandomValues(new Uint8Array(1))[0]&(15>>Number(n)/4)).toString(16));
   }
   const title=name.value.trim();
   if(classSelect.value){const api=window.PSY_PUPILS;if(!api)throw Error("Список классов недоступен.");const original={rows, ...(isSocioMethod()&&originalMode==="class"?{sociometryVariants:socSnapshot()}: {})};const linked=await api.linkSnapshot(original,classSelect.value);if(!methodNow||methodNow.name!==originalMethod||calcMode!==originalMode)throw Error("Методика изменилась.");if(!confirm("Связать с выбранным классом участников: "+linked.count+"? Ответы останутся прежними.")){submit.disabled=false;submit.textContent="Сохранить";return;}rows=linked.snapshot.rows;modeSnapshots[calcMode]=rows;if(linked.snapshot.sociometryVariants)socRestore(linked.snapshot.sociometryVariants);}

   const linkedRows=[...rows,...(isSocioMethod()?Object.values(socioBanks).flatMap(b=>b.rows||[]):[])];
   if(linkedRows.some(r=>r.pupilId&&String(r.name||"").trim()!==String(r.pupilNameAtSelection||"").trim()))throw Error("Имя связанного ребенка изменено. Верните исходное имя в строке или создайте новую запись, чтобы не смешать результаты.");
   const snapshotRows=rows.map(r=>({...r,answers:Array.isArray(r.answers)?r.answers.slice():[]}));
   const baseline=JSON.stringify(snapshotRows);
   const socSaved=isSocioMethod()&&originalMode==="class"?JSON.parse(JSON.stringify(socSnapshot())):null;
   const socioBaseline=socSaved?JSON.stringify(socSaved):null;
   const detail=DETAILS[originalMethod];
   const snapshot={calcMode:originalMode,rowIndex,rows:snapshotRows,
    ...(socSaved?{sociometryVariants:socSaved}:{}),
    scoreArchive:{savedAt:new Date().toISOString(),workflow:detail?.workflow||"",
     results:snapshotRows.map(r=>{
      try{
       const value=detail?.workflow==="semester2026"
        ?window.PSY_SEMESTER_2026.score(detail,r.answers||[],r)
        :detail?getScores(detail,r.answers||[]):null;
       return value?JSON.parse(JSON.stringify(value)):null;
      }catch(_){return null}
     })}};
   const args={id:stableId,title,methodName:originalMethod,snapshot};
   let data;
   try{data=await cloud.saveAssessment(args)}
   catch(err){
    if(!/fetch|network|timeout|failed to fetch|load failed|соединен|сеть|недоступн/i.test(String(err?.message||"")))throw err;
    submit.textContent="Повторяем сохранение…";
    data=await cloud.saveAssessment(args);
   }
   // Confirm the exact pupil rows can be read back from the same account.
   // A successful write acknowledgement alone must not imply the answers survived.
   const stored=await cloud.getAssessment(data.id);
   const normalize=value=>Array.isArray(value)?value.map(normalize):
    value&&typeof value==="object"?Object.fromEntries(Object.keys(value).sort().map(k=>[k,normalize(value[k])])):value;
   const expected=normalize(JSON.parse(JSON.stringify(snapshotRows)));
   const actual=normalize(stored?.snapshot?.rows||[]);
   if(stored?.method_name!==originalMethod||JSON.stringify(actual)!==JSON.stringify(expected)||
   (socSaved&&JSON.stringify(normalize(stored?.snapshot?.sociometryVariants||null))!==JSON.stringify(normalize(socSaved))))
    throw Error("Контрольная проверка сохраненных ответов не прошла. Запись не подтверждена.");
   if(methodNow?.name===originalMethod&&calcMode===originalMode){
    activeSavedAssessmentId=data.id;activeSavedAssessmentTitle=title;
    savedModeRecords[originalMode]={id:data.id,title,baseline,socioBaseline};
   }
   close();
   syncSocSaveFooter();
   window.dispatchEvent(new CustomEvent("psy-assessment-saved",{detail:{id:data.id,methodName:originalMethod,calcMode:originalMode,verifiedSnapshot:snapshot}}));
   const btn=document.getElementById("cpSaveBottom")||document.getElementById("mspssSaveBottom");
   if(btn){
    const current=JSON.stringify(rows)===baseline;
    btn.textContent=current?"Сохранено ✓":"Сохранить изменения";
    btn.classList.toggle("psy-is-saved",current);
   }
  }catch(err){
   description.textContent="Не удалось сохранить: "+String(err?.message||"Проверьте подключение и повторите попытку.")+
    " Повторение не создаст вторую запись.";
   submit.disabled=false;submit.textContent="Повторить сохранение";
  }
 };
 dialog.addEventListener("close",()=>{assessmentSaveDialogOpen=false;dialog.remove()},{once:true});
 dialog.showModal();name.focus();name.select();
 if(!cloud.team&&window.PSY_PUPILS){classSelect.disabled=true;Promise.all([window.PSY_PUPILS.classes(),window.PSY_PUPILS.pupils()]).then(([classes,people])=>{if(!dialog.open)return;classes.forEach(c=>classSelect.add(new Option(c.name,c.id)));const ids=new Set(rows.filter(r=>r.pupilId).map(r=>people.find(p=>p.id===r.pupilId)?.class_id).filter(Boolean));if(ids.size===1)classSelect.value=[...ids][0];}).catch(()=>{if(dialog.open)description.textContent="Списки классов не загрузились. Можно сохранить без новой привязки.";}).finally(()=>{classSelect.disabled=false;});}
}

const categoryIcons={
"Тревожность":'<path d="M8 18c-2-6 3-10 8-9 5-5 13 0 12 5 9 1 11 16-1 17H11C1 31 0 21 8 18z"/><path d="M13 22h3m3 0h3"/>',
"Адаптация":'<path d="M6 20 20 8l14 12v15H6z"/><path d="M16 35V24h8v11"/>',
"Самооценка":'<circle cx="20" cy="20" r="14"/><path d="M14 17v2m12-2v2M13 25q7 7 14 0"/>',
"Настроение":'<path d="M20 6c8 0 14 6 14 14s-6 14-14 14S6 28 6 20 12 6 20 6z"/><path d="M14 17v2m12-2v2m-12 8h12"/>',
"Семья":'<circle cx="12" cy="14" r="5"/><circle cx="28" cy="14" r="5"/><circle cx="20" cy="25" r="4"/><path d="M3 33v-6q1-8 9-8m25 14v-6q-1-8-9-8m-15 16v-3q0-8 7-8t7 8v3"/>',
"Внимание":'<circle cx="20" cy="20" r="15"/><circle cx="20" cy="20" r="8"/><circle cx="20" cy="20" r="2"/>',
"Память":'<rect x="7" y="7" width="25" height="27" rx="3"/><path d="M13 14h13M13 21h13M13 28h9"/>',
"Мышление":'<circle cx="12" cy="15" r="5"/><circle cx="28" cy="15" r="5"/><circle cx="20" cy="30" r="5"/><path d="M16 18l3 7m5-7-3 7M17 15h6"/>',
"Нейропсихология":'<path d="M20 7q-13-6-14 8v10q0 8 13 8M20 7q13-6 14 8v10q0 8-13 8M20 7v26M10 17h8M22 23h9"/>',
"СДВГ":'<circle cx="17" cy="11" r="4"/><path d="M17 16v9m0-5-10 7m10-5 10 4m-10-1-5 11m5-11 7 11m3-27q9 4 0 9m5 3q7 4-1 8"/>',
"Агрессия":'<path d="m20 4 5 11 11 5-11 5-5 11-5-11-11-5 11-5z"/>',
"Общение":'<path d="M5 9h21v16H14l-7 6v-6H5z"/><path d="M22 14h13v16h-8l-5 5v-5"/>',
"Мотивация":'<path d="M18 4 10 22h10l-2 14 14-20H21z"/>',
"Мониторинг риска":'<path d="M20 5 33 11v10q0 10-13 15Q7 31 7 21V11z"/><path d="m13 20 5 5 10-11"/>',
"ПМПК":'<rect x="6" y="16" width="9" height="19" rx="2"/><rect x="16" y="5" width="9" height="30" rx="2"/><rect x="26" y="11" width="9" height="24" rx="2"/>',
"Программы":'<path d="M7 6h21v29H7z"/><path d="M13 13h9m-9 7h9m-9 7h7"/>'
};
const METHOD_ART_APPROVED_1120=new Map([["ADHD Rating Scale-5",0],["BRIEF-2",1],["Buss-Perry Aggression Questionnaire",2],["Методика диагностики склонности к отклоняющемуся поведению",3],["Опросник агрессии детей и подростков (BPAQ, адаптация)",4],["Рисунок семьи в концепции Л. Кормана",5],["PARI",6],["Методика незаконченных предложений",7],["Тест цветовых отношений",8],["Опросник ролей жертвы и агрессора в ситуации буллинга",9]]);
const METHOD_ART_USER=new Map([["Проективная методика для диагностики школьной тревожности",3],["Piers-Harris Children Self-Concept Scale",4],["Косвенное измерение системы самооценок (КИСС)",5],["PHQ-A - опросник депрессивных симптомов подростков",6],["Reynolds Adolescent Depression Scale (RADS-2)",7],["Краткий опросник PHQ-4",8],["Опросник суицидальных рисков",9],["Conners Rating Scales",10]]);
const METHOD_ART_INDEX=new Map(["Школа зверей","Что мне нравится в школе","Дерево (Человечки на дереве)","Шкала личностной тревожности","GAD-7 - краткая шкала тревожных симптомов","Coopersmith Self-Esteem Inventory","PHQ-9 - опросник депрессивных симптомов","SNAP-IV-26","Кинетический рисунок семьи","Опросник родительского отношения","Шкала явной тревожности для детей (CMAS)","Краткий опросник настроения (SMFQ)","CES-DC","Опросник готовности подростков к самостоятельной жизни","Шкала воспринимаемой социальной поддержки (MSPSS)","Опросник социально-эмоциональных навыков","Исследование мотивационной сферы","Опросник «Субъектная позиция»","Групповой интеллектуальный тест (ГИТ)","SCARED","RCADS-47","Индекс хорошего самочувствия WHO-5","Семейная социограмма","Опросник взаимодействия родитель - ребенок (ВРР)","Школьный тест умственного развития (ШТУР)","Социально-психологическая адаптация","Vanderbilt Assessment Scales","МД-решетка Шмальта","Опросник ролей в ситуации школьного буллинга"].map((n,i)=>[n,i]));
function artForMethod(m){
if(window.PSY_SIX_ART?.[m.name])return window.PSY_SIX_ART[m.name];
if(m.name==="Простые аналогии (словесно-логическое мышление)"||m.name==="Парные ассоциации (смысловая и механическая память)"){
 const analog=m.name.startsWith("Простые");
 return '<svg class="psy-peer-illustration" viewBox="0 0 100 100" role="img" aria-label="'+(analog?'Связанные логические пары':'Связанные пары слов')+'" xmlns="http://www.w3.org/2000/svg"><rect x="1" y="1" width="98" height="98" rx="20" fill="#f6faf7" stroke="#b5d9cf"/>'+
 (analog?'<path d="M26 27L48 27M52 70L76 70M26 27L27 69M72 27L74 69" stroke="#8db8ad" stroke-width="3" stroke-linecap="round" stroke-dasharray="4 4"/><path d="M40 48h20m-7-7 7 7-7 7" fill="none" stroke="#5d9ba0" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><circle cx="23" cy="27" r="12" fill="#f1c965"/><circle cx="74" cy="27" r="12" fill="#8cbcca"/><circle cx="26" cy="71" r="12" fill="#8fcbad"/><circle cx="74" cy="71" r="12" fill="#d0a4d9"/><circle cx="23" cy="27" r="4" fill="#fff"/><circle cx="74" cy="27" r="4" fill="#fff"/><circle cx="26" cy="71" r="4" fill="#fff"/><circle cx="74" cy="71" r="4" fill="#fff"/>':'<path d="M25 27Q47 8 70 28M26 69Q49 88 75 68M23 29Q11 50 24 69M74 30Q89 48 74 70" fill="none" stroke="#8dbcb2" stroke-width="3" stroke-dasharray="4 4" stroke-linecap="round"/><rect x="10" y="18" width="29" height="25" rx="10" fill="#eac96b"/><rect x="60" y="18" width="29" height="25" rx="10" fill="#95c3d0"/><rect x="10" y="58" width="29" height="25" rx="10" fill="#a1d3bc"/><rect x="60" y="58" width="29" height="25" rx="10" fill="#c9acd5"/><path d="M18 30h13M68 30h13M18 70h13M68 70h13" stroke="white" stroke-width="3" stroke-linecap="round"/><circle cx="50" cy="50" r="10" fill="#f8faf9" stroke="#7bab9a" stroke-width="2"/><path d="m46 50 3 3 6-6" fill="none" stroke="#508e6c" stroke-width="2.4" stroke-linecap="round"/>')+'</svg>';
}
const verified=METHOD_ART_APPROVED_1120.get(m.name);if(verified!==undefined){const x=(verified%5)/4*100;const y=Math.floor(verified/5)*100;return '<span class="method-art-tile psy-new-batch-1120" role="img" aria-label="Иллюстрация к '+escapeHTML(m.name)+'" style="background-position:'+x.toFixed(4)+'% '+y.toFixed(4)+'%"></span>'}const uploaded=METHOD_ART_USER.get(m.name);if(uploaded!==undefined){const file='assets/psyteka-custom-'+String(uploaded).padStart(2,'0')+'.webp?v=20261025userart1';return '<img class="method-art-personal" src="'+file+'" alt="Иллюстрация к '+escapeHTML(m.name)+'" loading="lazy" decoding="async">'}const i=METHOD_ART_INDEX.get(m.name);if(i===undefined)return iconSvg(m.theme);const x=i%8/7*100,y=Math.floor(i/8)/4*100;return '<span class="method-art-tile" role="img" aria-label="Иллюстрация к '+escapeHTML(m.name)+'" style="background-position:'+x.toFixed(4)+'% '+y.toFixed(4)+'%"></span>'}
function iconSvg(theme){return '<svg viewBox="0 0 40 40" role="img" aria-label="'+escapeHTML(theme)+'" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">'+(categoryIcons[theme]||categoryIcons["ПМПК"])+'</svg>'}
function render(){
 const filtered=C.filter(m=>{const card=window.PSY_SCHOOL_CARDS?.compose(m,DETAILS[m.name],window.PSY_PORTFOLIO_EDITS?.[m.name]||{},window.PSY_GUIDE_STANDARD);const type=card?.type||m.format;const hay=[m.name,card?.author||m.author,m.theme,DETAILS[m.name]?.workflow==="schoolScales"?DETAILS[m.name].origin:"",card?.summary||m.goal,type].join(" ").toLowerCase();return schoolGroupMatches(m)&&(!state.topic||m.theme===state.topic)&&(!state.category||m.theme===state.category)&&(!state.query||hay.includes(state.query.toLowerCase()))&&(!state.format||window.PSY_SCHOOL_CARDS?.classify(m,DETAILS[m.name],window.PSY_PORTFOLIO_EDITS?.[m.name]||{},window.PSY_GUIDE_STANDARD)===state.format)});
 const limited=window.PSY_SCHOOL_METHODS?.restricted(state,schoolGroupMatches,DETAILS,escapeHTML)||[];
 $("#resultCount").textContent="Найдено: "+(filtered.length+limited.length);
 $("#listHeading").textContent=schoolHeading();
 $("#catalog").innerHTML=filtered.map(m=>{
 const d=DETAILS[m.name],card=window.PSY_SCHOOL_CARDS?.compose(m,d,window.PSY_PORTFOLIO_EDITS?.[m.name]||{},window.PSY_GUIDE_STANDARD);
 const age=card?card.age:(window.PSY_GUIDE_STANDARD?.cardAge(m.name,d,m)||d?.age||m.age||'');
 const description=card?.summary||profileGoal(m,d,window.PSY_PORTFOLIO_EDITS?.[m.name]||{})||m.summary||m.goal||'';
 const kind=d?.workflow==='diagnostic03'?'scale':d?.special==='memory10'?'memory':d?.special==='odd4'?'cognitive':(d?.graphic==='drawing'||d?.graphic==='sociogram')?'drawing':(d?.graphic==='dictation'||d?.graphic==='schulte'||d?.graphic==='dembo'||d?.graphic==='ladder')?'graphic':(d?.calculator?'scale':'other');
 const copy=window.PSY_CONTENT_OVERRIDES;
 const visibleName=copy?.display?.(m,'name',card?.title||m.name)||card?.title||m.name;
 const author=(card?card.author:(d?.author||m.author||''));
 const matchMSPSS=['simpleAnalogies12','pairedAssoc20','schulte5'].includes(d?.workflow);
 const credited=author&&!/сведения об авторе уточняются|автор(?: версии)? не установлен|неизвестно|нужно уточнить/i.test(author)?'<p class="method-card-author">'+escapeHTML(author)+'</p>':'';
 const count=card?card.quantity:(d?.count||m.count||'');
 const countTag=count&&!/неизвестно|уточняется|нужно уточнить|не установлено/i.test(count)?'<span class="tag">'+escapeHTML(count)+'</span>':'';
 const ageTag=age?'<span class="tag"'+(card?.ageNote?' title="'+escapeHTML(card.ageNote)+'"':'')+'>'+escapeHTML(age)+'</span>':'';
 const typeTag=card?.type||m.format||'Методика';
 return '<article class="method'+(matchMSPSS?' psy-mspss-card':'')+'" data-kind="'+kind+'"><div class="head"><div class="glyph">'+artForMethod(m)+'</div><div><h3>'+escapeHTML(visibleName)+'</h3>'+credited+'</div></div><div class="tags"><span class="tag">'+escapeHTML(typeTag)+'</span>'+ageTag+countTag+'</div><p class="method-card-summary">'+escapeHTML(description)+'</p><div class="actions"><button class="btn primary" data-open="'+escapeHTML(m.id)+'">Открыть методику</button>'+'</div></article>';
 }).join("")+limited.join("") || '<p>Не найдено материалов по выбранным параметрам.</p>';
 document.querySelectorAll('[data-open]').forEach(b=>b.onclick=()=>openMethod(C.find(m=>m.id===b.dataset.open)));

}
window.PSY_RENDER_CATALOG=render;
function enhanceMethodView(tab,html){
 const d=DETAILS[methodNow?.name];
 if(!d||typeof html!=='string')return html;
 if(tab==='instruction'&&!html.includes('Без бланка')&&!html.includes('С бланком')){
  const hasWrittenGuide=!!(d.instructions||d.guideFile||d.goal);
  if(hasWrittenGuide){
   const directGuide=typeof d.guideFile==='string'&&d.guideFile.startsWith('downloads/')&&d.guideFile.endsWith('.html');
   const directCombined=typeof d.guideWithBlankFile==='string'&&d.guideWithBlankFile.startsWith('downloads/')&&d.guideWithBlankFile.endsWith('.html');
   const buttons='<div class="psy-common-guide-head"><h3>Методика и руководство</h3><div class="psy-common-guide-actions">'+
    (directGuide?'<a class="btn" href="'+escapeHTML(d.guideFile)+'" target="_blank" rel="noopener noreferrer">Без бланка</a>':
     '<button type="button" class="btn" data-generic-print="guide">Без бланка</button>')+
    (directCombined?'<a class="btn primary" href="'+escapeHTML(d.guideWithBlankFile)+'" target="_blank" rel="noopener noreferrer">С бланком</a>':
      d.answerFile||d.studentFile||d.childFile||d.questions?.length||d.graphic||(d.ssp2020Scales&&String(rows[rowIndex]?.sixVersion)==='3')?
      '<button type="button" class="btn primary" data-generic-print="combined">С бланком</button>':'')+
    '</div></div>';
   return buttons+html;
  }
 }
 if(tab==='materials'){
  const file=d.answerFile||d.studentFile||d.childFile||d.specialistFile;
  const containsFileLinks=html.includes('Посмотреть и распечатать')||html.includes('Скачать Word');
  if(!containsFileLinks){
   const controls='<div class="psy-common-guide-head"><h3>Бланк</h3><div class="psy-common-guide-actions">'+
    (typeof file==='string'&&/^downloads\/[a-z0-9_.-]+$/i.test(file)?
      '<a class="btn primary" href="'+escapeHTML(file)+'" target="_blank" rel="noopener noreferrer">Открыть бланк</a>':
      '<button class="btn primary" type="button" data-generic-print="blank">Распечатать А4</button>')+
    '</div></div>';
   return controls+html;
  }
 }
 return html;
}
/* Copy only answer values, not student metadata. Clipboard stays in current browser session. */
/* WCQ clipboard: in-memory only; never delete or overwrite class records on paste. */
let copiedWCQClass=null;
function bindWCQCopyControls(d){
 const current=rows[rowIndex],entry=document.querySelector("#modal .psy-mspss-entry");
 if(!current||!entry)return;
 const hasAnswers=r=>Array.isArray(r?.answers)&&r.answers.some(v=>v!==null&&v!==undefined&&v!=="");
 const named=r=>String(r?.name||"").trim();
 const classRows=()=>rows.filter(r=>named(r)||hasAnswers(r));
 const cloneRow=r=>({name:named(r),answers:(r.answers||[]).slice(),attendance:r.attendance==="absent"?"absent":"present",schoolGrade:r.schoolGrade??null,ageYears:r.ageYears??null,ageManual:!!r.ageManual,sex:["m","f"].includes(r.sex)?r.sex:""});
 const makeToolbar=()=>{const box=document.createElement("div");box.className="psy-answer-copy-toolbar";const info=document.createElement("span");info.className="psy-copy-status";info.setAttribute("role","status");return {box,info}};
 const button=(label,handler)=>{const el=document.createElement("button");el.type="button";el.className="btn";el.textContent=label;el.onclick=handler;return el};
 const addModeSwitch=toolbar=>{
  const api=window.PSY_SCHOOL_711_UI;
  const raw=api?.getWCQMode?.()==="raw";
  const toggle=button(raw?"Показать Т-баллы / проценты":"Показать сырые баллы",()=>{
   if(typeof api?.setWCQMode==="function"){
    api.setWCQMode(raw?"standard":"raw");setTab("score");
   }else{
    const fallback=document.querySelector('[data-wcq-view="'+(raw?"standard":"raw")+'"]');
    if(fallback){fallback.click();return;}
    toolbar.info.textContent="Обновление обработки еще не загружено. Ответы не изменены.";
   }
  });
  toggle.classList.add("primary");toggle.style.display="inline-flex";
  toolbar.box.prepend(toggle);
 };
 const one=makeToolbar();
 const compatible=()=>copiedAssessmentAnswers?.key===d.id&&copiedAssessmentAnswers.version==="default"&&copiedAssessmentAnswers.sourceRow!==current;
 const copy=button("Копировать ответы участника",()=>{
  if(!hasAnswers(current))return;
  copiedAssessmentAnswers={key:d.id,version:"default",answers:current.answers.slice(),source:named(current)||"участник",sourceRow:current};
  one.info.textContent="Ответы скопированы. Можно вставить в другом режиме или протоколе.";refresh();
 });
 const paste=button("Вставить ответы участника",()=>{
  if(!compatible())return;
  if(current.attendance==="absent"){one.info.textContent="Сначала отметьте участника присутствующим.";return;}
  if(hasAnswers(current)&&!confirm("Заменить ответы только у "+(named(current)||"текущего участника")+"?"))return;
  current.answers=copiedAssessmentAnswers.answers.slice();
  window.dispatchEvent(new Event("psy-assessment-dirty"));setTab("score");
 });
 one.box.append(copy,paste,one.info);
 addModeSwitch(one);
 const anchor=entry.querySelector(".psy-711-advance")||entry.querySelector("#school711Result");
 if(anchor)anchor.before(one.box);else entry.append(one.box);
 let classCopy=null,classPaste=null;
 if(calcMode==="class"){
  const all=makeToolbar();
  classCopy=button("Копировать весь класс",()=>{
   const source=classRows();if(!source.length)return;
   copiedWCQClass={sourceRows:rows,records:source.map(cloneRow)};
   all.info.textContent="Скопировано участников: "+source.length+". Данные доступны в этой вкладке.";refresh();
  });
  classPaste=button("Вставить весь класс",()=>{
   if(!copiedWCQClass||copiedWCQClass.sourceRows===rows)return;
   const norm=r=>named(r).toLocaleLowerCase("ru");
   const existing=new Set(rows.map(norm).filter(Boolean));
   const incoming=copiedWCQClass.records.filter(r=>{const key=norm(r);if(key&&existing.has(key))return false;if(key)existing.add(key);return true});
   if(!incoming.length){all.info.textContent="Все участники уже есть. Существующие ответы сохранены.";return}
   if(!confirm("Добавить "+incoming.length+" участников из скопированного класса? Существующие записи не будут изменены."))return;
   const empty=rows.length===1&&!named(rows[0])&&!hasAnswers(rows[0])&&rows[0].attendance!=="absent";
   if(empty)rows.splice(0,1);
   const first=rows.length;rows.push(...incoming.map(cloneRow));rowIndex=first;modeIndices.class=first;
   window.dispatchEvent(new Event("psy-assessment-dirty"));setTab("score");
  });
  all.box.append(classCopy,classPaste,all.info);
  addModeSwitch(all);
  const group=document.getElementById("school711Group");if(group)group.before(all.box);
 }
 function refresh(){copy.disabled=!hasAnswers(current);paste.disabled=!compatible()||current.attendance==="absent";if(classCopy)classCopy.disabled=!classRows().length;if(classPaste)classPaste.disabled=!copiedWCQClass||copiedWCQClass.sourceRows===rows;}
 entry.addEventListener("input",refresh);refresh();
}
function bindAnswerCopyControls(){
 if(tabNow!=="score"||!methodNow)return;
 const d=DETAILS[methodNow.name];
 if(d?.id==="lazarus-wcq50"){bindWCQCopyControls(d);return;}
 if(!window.PSY_MATCH_MSPSS?.supports(d)||calcMode!=="class")return;
 const current=rows[rowIndex],entry=document.querySelector("#modal .psy-mspss-entry");
 if(!current||!entry)return;
 const key=d.id||d.workflow||methodNow.name,version=current.eysenckVersion||"default";
 const box=document.createElement("div");box.className="psy-answer-copy-toolbar";
 const copy=document.createElement("button"),paste=document.createElement("button"),info=document.createElement("span");
 copy.type="button";paste.type="button";copy.className="btn psy-answer-copy";paste.className="btn psy-answer-paste";
 copy.textContent="Копировать";paste.textContent="Вставить";
 copy.title="Копировать ответы без имени, возраста и пола";
 paste.title="Вставить ранее скопированные ответы";
 copy.disabled=rows.length<2||!(current.answers||[]).some(v=>v!==null&&v!==undefined&&v!=="");
 paste.disabled=!copiedAssessmentAnswers||copiedAssessmentAnswers.key!==key||copiedAssessmentAnswers.version!==version||copiedAssessmentAnswers.sourceRow===current||!entry.querySelector("input[data-cp-answer]:not(:disabled)");
 paste.hidden=!copiedAssessmentAnswers||copiedAssessmentAnswers.key!==key||copiedAssessmentAnswers.version!==version||copiedAssessmentAnswers.sourceRow===current;
 info.className="psy-copy-status";info.setAttribute("role","status");
 if(!paste.hidden)info.textContent="Из: "+copiedAssessmentAnswers.source;
 copy.onclick=()=>{
  copiedAssessmentAnswers={key,version,answers:(current.answers||[]).slice(),source:current.name||"участник "+(rowIndex+1),sourceRow:current};
  paste.hidden=true;info.textContent="Ответы скопированы. Перейдите к другому участнику.";
 };
 paste.onclick=()=>{
  const buf=copiedAssessmentAnswers;
  if(!buf||buf.key!==key||buf.version!==version||buf.sourceRow===current||!entry.querySelector("input[data-cp-answer]:not(:disabled)"))return;
  if((current.answers||[]).some(v=>v!==null&&v!==undefined&&v!=="")&&!confirm("Заменить ответы у "+(current.name||"участника")+"?"))return;
  current.answers=buf.answers.slice();setTab("score");
 };
 box.append(copy,paste,info);
 entry.addEventListener("input",event=>{
  if(!event.target.matches?.("input[data-cp-answer]"))return;
  copy.disabled=rows.length<2||!(current.answers||[]).some(v=>v!==null&&v!==undefined&&v!=="");
 });
 const actions=entry.querySelector(".psy-cp-next-actions");
 if(actions){const next=actions.querySelector("#cpNext");if(next)actions.insertBefore(box,next);else actions.append(box);}
 else entry.querySelector(".psy-cp-grid")?.insertAdjacentElement("afterend",box);
}
/* Sociometry has its own question containers, followed by long class reports.
   Put navigation before those reports, reusing the actual variant's roster and
   selection handler rather than copying or modifying any assessment data. */
function bindSociometryBottomChooser(body){
 const top=body.querySelector("#psySocPerson,#psyBullyPerson,#psyVikaPerson,#psyB5Person,#psyThreePerson");
 if(!top||!top.options.length)return;
 // The three-question form already provides this exact navigation.
 if(body.querySelector("#psyThreeBottom,#psySocBottomPerson"))return;
 const existing=body.querySelector(".psy-universal-bottom-nav");
 if(existing)existing.remove();
 const box=document.createElement("nav");box.className="psy-universal-bottom-nav";
 box.setAttribute("aria-label","Переключение учеников после ответов");
 const label=document.createElement("label");label.textContent="Выбрать ученика";
 const select=top.cloneNode(true);select.id="psySocBottomPerson";
 select.removeAttribute("name");select.setAttribute("aria-label","Выбрать ученика после ответов");
 select.value=top.value;label.append(select);box.append(label);
 const absenceField={psySocPerson:"socioAbsent",psyBullyPerson:"bullyAbsent",psyVikaPerson:"socioVikaAbsent",psyB5Person:"bullyFiveAbsent",psyThreePerson:"socioThreeAbsent"}[top.id];
 const eligible=Array.from(top.options).map(o=>Number(o.value)).filter(i=>Number.isInteger(i)&&rows[i]?.name?.trim()&&!rows[i][absenceField]);
 const nextIndex=eligible.find(i=>i>rowIndex);
 const candidate=nextIndex===undefined?eligible.find(i=>i!==rowIndex):nextIndex;
 const choose=value=>{
  const i=Number(value);if(!Number.isInteger(i)||i<0||i>=rows.length||i===rowIndex)return;
  // The original selector handles all variant-specific selection state.
  const method=methodNow,variant=socioActive;
  top.value=String(i);top.dispatchEvent(new Event("change",{bubbles:true}));
  requestAnimationFrame(()=>{
   if(methodNow!==method||socioActive!==variant||rowIndex!==i||tabNow!=="score")return;
   const field=body.querySelector(".psy-socio-questions input:not(:disabled),.psy-socio-questions select:not(:disabled),.psy-bully-questions input:not(:disabled),.psy-b5-questions input:not(:disabled)");
   const target=field||body.querySelector("#psySocBottomPerson");
   if(target){target.scrollIntoView({block:"center"});target.focus({preventScroll:true});}
  });
 };
 select.addEventListener("change",()=>choose(select.value));
 const next=document.createElement("button");next.type="button";next.className="btn primary";next.textContent="Следующий ученик";
 next.disabled=candidate===undefined;next.addEventListener("click",()=>{if(candidate!==undefined)choose(candidate);});box.append(next);
 // The SNA questionnaire ends with an optional free-text answer.
 const end=body.querySelector(".psy-b5-open")||body.querySelector(".psy-socio-questions,.psy-bully-questions,.psy-b5-questions");
 if(end){end.insertAdjacentElement("afterend",box);return;}
 const report=body.querySelector(".psy-socio-results,.psy-bully-report,.psy-b5-results");
 if(report){report.insertAdjacentElement("beforebegin",box);return;}
 const blank=body.querySelector(".psy-socio-absent-panel,.psy-bully-empty");
 if(blank)blank.insertAdjacentElement("afterend",box);else body.append(box);
}
/* Shared bottom class chooser for methods without their own Phillips-style selector.
   Uses the existing rows, never copies or resets the chosen child's answers. */
function bindBottomParticipantChooser(){
 if(tabNow!=="score"||calcMode!=="class"||!rows.length)return;
 const body=document.getElementById("modalBody");
 if(!body)return;
 if(isSocioMethod()){bindSociometryBottomChooser(body);return;}
 if(body.querySelector("#cpBottomPerson,#school711BottomPerson,#phBottomPerson,.psy-ph-bottom-nav select,.psy-universal-bottom-nav"))return;
 const box=document.createElement("nav");
 box.className="psy-universal-bottom-nav";
 box.setAttribute("aria-label","Переключение участников после заполнения");
 const label=document.createElement("label");
 label.textContent="Выбрать ученика";
 const select=document.createElement("select");
 select.setAttribute("aria-label","Выбрать ученика без прокрутки вверх");
 rows.forEach((person,i)=>{
  const option=document.createElement("option");
  option.value=String(i);
  option.textContent=(i+1)+". "+(person.name||"Участник "+(i+1))+
    (person.attendance==="absent"?" (отсутствует)":"");
  option.selected=i===rowIndex;
  select.append(option);
 });
 label.append(select);box.append(label);
 select.addEventListener("change",()=>{
  const i=Number(select.value);
  if(!Number.isInteger(i)||i<0||i>=rows.length||i===rowIndex)return;
  rowIndex=i;modeIndices[calcMode]=i;
  setTab("score");
  document.getElementById("psyUniversalParticipantSelect")?.focus({preventScroll:true});
 });
 select.id="psyUniversalParticipantSelect";
 const existingNext=body.querySelector("#nextParticipant,#cpNext,#school711Next,#phNext,#psyNextChild");
 if(rows.length>1&&!existingNext){
  const next=document.createElement("button");
  next.type="button";next.className="btn primary";
  next.textContent="Следующий участник →";
  next.addEventListener("click",()=>{
   const candidate=rows.findIndex((person,i)=>i>rowIndex&&person.attendance!=="absent");
   if(candidate<0)return;
   rowIndex=candidate;modeIndices[calcMode]=candidate;setTab("score");
  });
  next.disabled=!rows.some((person,i)=>i>rowIndex&&person.attendance!=="absent");
  box.append(next);
 }
 const grids=body.querySelectorAll(".psy-mspss-grid,.psy-ph-grid,.psy-semester-grid,.psy-711-grid,.psy-cp-grid,.dictation-score-grid,.score-grid,.diagnostic-grid,.answers-grid,table.psy-score-table");
 const last=grids.length?grids[grids.length-1]:null;
 if(last&&last.parentElement)last.insertAdjacentElement("afterend",box);
 else{
  const results=body.querySelector("#semesterResult,#phResult,#cpResult,#school711Result,.score-section,.results-table");
  if(results&&results.parentElement)results.insertAdjacentElement("beforebegin",box);
  else body.append(box);
 }
}
function setTab(name){
 if(name!=="overview"&&window.PSY_PORTFOLIO_VISUAL?.canLeave?.()===false)return;
 document.querySelector("#methodTabs .school-quick-person")?.remove();
 const previousTab=tabNow;
 const school=window.PSY_CATALOG.includes(methodNow)&&state.view==="school";
 $("#modal").classList.toggle("school-method",school);
 const studentKey=name==="score"&&methodNow?methodNow.name+"|"+calcMode+"|"+rowIndex:null;
 const studentChanged=calcMode==="class"&&name==="score"&&studentKey!==lastRenderedScoreStudent;
 const pendingStudentFocus=studentChanged?nextStudentFocusMode:null;
 nextStudentFocusMode=null;
 const preserveScroll=previousTab===name&&(name==="score"||name==="processing")&&!studentChanged;
 const previousScroll=preserveScroll?($("#modalBody")?.scrollTop||0):0;
 if((name==="score"||name==="processing")&&window.PSY_GUIDE_STANDARD?.selectionUnsupported(methodNow?.name))name="instruction";
 tabNow=name;
 document.querySelectorAll(".modal-tab").forEach(x=>{x.classList.toggle("active",x.dataset.tab===name);x.setAttribute("aria-selected",String(x.dataset.tab===name))});
 const body=$("#modalBody");
 window.PSY_METHOD_TAB_EDITOR?.reset?.();
 delete body.dataset.psyTabTicket;
 window.PSY_PORTFOLIO_REFRESH?.invalidate?.(body);
 const mainTab=['overview','instruction','materials'].includes(name);
 document.getElementById('modal')?.classList.toggle('psy-main-tabs',mainTab);
 window.PSY_PORTFOLIO_VISUAL?.syncHeader?.();
 if(!methodNow){return}
 if(school&&["instruction","materials"].includes(name)&&!DETAILS[methodNow.name]&&window.PSY_SCHOOL_METHODS?.briefs[methodNow.id]){
  window.PSY_PORTFOLIO_REFRESH?.clearDownload();
  body.classList.remove("psy-portfolio-shared");
  window.PSY_SCHOOL_PAGES.reference(methodNow,name,body);body.scrollTop=0;return;
 }
 const variantUI=window.PSY_SOCIO_VARIANTS?.name===methodNow.name?window.PSY_SOCIO_VARIANTS:null;
 variantUI?.activate(rows);
 if(school&&name==="score")window.PSY_SCHOOL_PAGES?.prepareEntry?.(DETAILS[methodNow.name],rows);
 body.innerHTML=name==="overview"?viewOverview(methodNow):
 name==="instruction"?viewInstruction(methodNow):
 name==="materials"?viewMaterials(methodNow):
 name==="processing"?viewProcessing(methodNow):viewCalculator(methodNow);
 if(name==='instruction'||name==='materials')body.innerHTML=enhanceMethodView(name,body.innerHTML);
 if(name==='materials'&&window.PSY_GUIDE_STANDARD?.selectionUnsupported(methodNow.name)){
   body.innerHTML='<div class="notice">Для выбранной возрастной версии в Метоларии нет проверенного бланка или стимулов. Не используйте материалы другой редакции. Откройте вкладку «Методика / руководство» и перейдите к опубликованному источнику.</div>';
 }
 if(variantUI&&name!=="overview")body.insertAdjacentHTML("afterbegin",variantUI.controls());
 if(name==='instruction'&&window.PSY_GUIDE_STANDARD){
   if(!['phillips58','semester2026','mspss','orekhovaHouses8','luscherHub'].includes(DETAILS[methodNow.name]?.workflow))body.innerHTML=window.PSY_GUIDE_STANDARD.supplement(methodNow.name,DETAILS[methodNow.name],methodNow,body.innerHTML);
   window.PSY_GUIDE_STANDARD.bind(()=>setTab('instruction'));
 }
 if(name==="overview")window.PSY_CONTENT_OVERRIDES?.applyPortfolioDOM?.(methodNow,body);
 if(mainTab){
  const d=DETAILS[methodNow.name],o=window.PSY_PORTFOLIO_EDITS?.[methodNow.name]||{};
  const goal=profileText(window.PSY_CONTENT_OVERRIDES?.display?.(methodNow,"goal",profileGoal(methodNow,d,o))??profileGoal(methodNow,d,o));
  const options={goal};
  if(name==="instruction"||name==="materials")options.overviewMarkup=viewOverview(methodNow);
  if((name==="instruction"||name==="materials")&&!window.PSY_GUIDE_STANDARD?.selectionUnsupported(methodNow.name))options.guideMarkup=viewInstruction(methodNow);
  window.PSY_PORTFOLIO_REFRESH?.render(methodNow,d,name,body,printMaterial,options);
  if(school&&name==="overview")window.PSY_SCHOOL_METHODS?.link(methodNow,body);
 }
 else {body.classList.remove("psy-portfolio-shared");window.PSY_PORTFOLIO_REFRESH?.clearDownload();}
 if(name==="overview")void window.PSY_PORTFOLIO_VISUAL?.onRender?.(methodNow,body);
 if((name==="instruction"||name==="materials")&&methodNow)
   void window.PSY_METHOD_TAB_EDITOR?.mount?.(methodNow,name,body);
 body.scrollTop=preserveScroll?previousScroll:0;
 const bottom=$("#bottomProcessing");
 if(bottom){
  const insideProcessing=name==="score"||name==="processing";
  bottom.textContent=insideProcessing?"← Вернуться к портфолио":"Обработка результатов →";
  bottom.classList.toggle("primary",!insideProcessing||methodNow&&['mspss','simpleAnalogies12','pairedAssoc20'].includes(DETAILS[methodNow.name]?.workflow));
  const socioSave=document.getElementById("psySocSaveBottom");
   if(socioSave){socioSave.hidden=!(insideProcessing&&calcMode==="class");if(!socioSave.hidden)syncSocSaveFooter();}
   const right=document.querySelector('#modal .psy-mspss-footer-right');if(right)right.hidden=!insideProcessing;
  const reset=document.getElementById('mspssResetBottom');if(reset)reset.hidden=!insideProcessing;const save=document.getElementById('mspssSaveBottom');if(save)save.hidden=!insideProcessing;
   const back=document.getElementById('mspssBack');if(back)back.hidden=!insideProcessing;
   const report=document.getElementById('mspssReportBottom');if(report){
    report.hidden=!insideProcessing;
    const d=DETAILS[methodNow.name];
    const eligible=calcMode==='class'
      ?rows.some(p=>p.name?.trim()||window.PSY_MSPSS.score(d,p.answers))
      :!!window.PSY_MSPSS.score(d,rows[rowIndex]?.answers);
    report.disabled=!insideProcessing||!eligible;
    report.textContent=calcMode==='class'?'Скачать отчет класса':'Скачать отчет участника';
    report.classList.toggle('psy-mspss-waiting',!eligible);
   }
   if(methodNow&&DETAILS[methodNow.name]?.workflow==='mspss')bottom.hidden=insideProcessing;
   if(window.PSY_MATCH_MSPSS?.supports(DETAILS[methodNow?.name])){
    bottom.hidden=insideProcessing;
    const back=document.getElementById("cpBack");if(back)back.hidden=!insideProcessing;
    const report=document.getElementById("cpReportBottom");
    if(report){
     report.hidden=!insideProcessing;
     const d=DETAILS[methodNow.name];
     const eligible=calcMode==="class"?rows.some(x=>!!window.PSY_MATCH_MSPSS.scoring(d,x)):!!window.PSY_MATCH_MSPSS.scoring(d,rows[rowIndex]);
     report.disabled=!eligible;report.classList.toggle("psy-mspss-waiting",!eligible);
     report.textContent=calcMode==="class"?"Скачать отчет класса · Word":"Скачать отчет участника · Word";
    }
    const analytic=document.getElementById("cpAnalyticBottom");
    if(analytic){const d=DETAILS[methodNow.name];const eligible=calcMode==="class"&&rows.some(x=>!!window.PSY_MATCH_MSPSS.scoring(d,x));analytic.hidden=!insideProcessing||calcMode!=="class";analytic.disabled=!eligible;analytic.classList.toggle("psy-mspss-waiting",!eligible);}
    const reset=document.getElementById("cpResetBottom");if(reset)reset.hidden=!insideProcessing;const save=document.getElementById("cpSaveBottom");if(save)save.hidden=!insideProcessing;
   }
   if(methodNow&&DETAILS[methodNow.name]?.workflow==='simpleAnalogies12'){
     bottom.hidden=insideProcessing;
     const back=document.getElementById('anaBack');if(back)back.hidden=!insideProcessing;
     const report=document.getElementById('anaReportBottom');if(report){report.hidden=!insideProcessing;report.disabled=calcMode==='class'?!rows.some(r=>window.PSY_ANALOGIES.valid(r.answers)):!window.PSY_ANALOGIES.valid(rows[rowIndex]?.answers);report.textContent=calcMode==='class'?'Скачать отчет класса':'Скачать отчет участника';}
     const reset=document.getElementById('anaResetBottom');if(reset)reset.hidden=!insideProcessing;
   }
   if(methodNow&&DETAILS[methodNow.name]?.workflow==='luria10x5'){
    bottom.hidden=insideProcessing;
    const back=document.getElementById('luriaBack');if(back)back.hidden=!insideProcessing;
    const controls=['luriaReportBottom','luriaResetBottom','luriaFooterStatus'];controls.forEach(id=>{const el=document.getElementById(id);if(el)el.hidden=!insideProcessing;});
   }
   const unsupportedVersion=window.PSY_GUIDE_STANDARD?.selectionUnsupported(methodNow?.name);
   bottom.disabled=Boolean(unsupportedVersion);
   bottom.title=unsupportedVersion?"Обработка не поддерживается для выбранной возрастной версии":"";
   if(methodNow&&DETAILS[methodNow.name]?.workflow==='schulte5'){
    bottom.hidden=insideProcessing;
    const back=document.getElementById('schulteBack');if(back)back.hidden=!insideProcessing;
    const report=document.getElementById('schulteReportBottom');if(report){
     report.hidden=!insideProcessing;
     report.textContent=calcMode==='class'?'Скачать отчёт класса':'Скачать отчёт участника';
     report.disabled=calcMode==='class'?!rows.some(p=>window.PSY_SCHULTE.score(DETAILS[methodNow.name],p.answers)):!window.PSY_SCHULTE.score(DETAILS[methodNow.name],rows[rowIndex]?.answers);
    }
    const reset=document.getElementById('schulteResetBottom');if(reset)reset.hidden=!insideProcessing;
   }
 }
 const quickEntryContext={tab:name,calcMode,rows,rowIndex,rerender:()=>setTab("score"),selectRow:i=>{rowIndex=i;modeIndices[calcMode]=i;setTab("score");const el=document.querySelector('.psy-semester-grid select:not(:disabled), .psy-ph-grid select:not(:disabled)');if(el)el.focus();}};
 if(!window.PSY_MATCH_MSPSS?.supports(DETAILS[methodNow.name]))window.PSY_CLASS_ENTRY_2026?.enhance(DETAILS[methodNow.name],quickEntryContext);
 bindControls();
 // Existing method handlers are bound first; remove duplicated deep-page save controls.
 if(DETAILS[methodNow?.name]?.methodType==="sociometry" && document.getElementById("psySocSaveBottom")?.hidden===false){
  body.querySelectorAll("#psySocSave,#psyBullySave,#psyVikaSave,#psyB5Save").forEach(button=>button.remove());
 }
 if(variantUI)body.querySelectorAll("[data-socio-variant]").forEach(button=>button.addEventListener("click",()=>{
  const next=button.dataset.socioVariant;
  if(next===variantUI.getVariant())return;
  if(!socSwitch(next))variantUI.setVariant(next,rows);
  window.PSY_DRAFTS?.flush?.();
  setTab(tabNow);
 }));
 bindAnswerCopyControls();
 if(!window.PSY_MATCH_MSPSS?.supports(DETAILS[methodNow.name]))window.PSY_CLASS_ENTRY_2026?.bind(DETAILS[methodNow.name],quickEntryContext);
 bindBottomParticipantChooser();
 if(school&&name==="score"&&calcMode==="class"){
  window.PSY_SCHOOL_ROSTER.activate(body,rows,rowIndex,i=>{
   if(i<0||i>=rows.length||tabNow!=="score")return;
   const own=body.querySelector("#psySocPerson,#psyBullyPerson,#psyVikaPerson,#psyB5Person,#psyThreePerson");
   if(own&&Array.from(own.options).some(o=>o.value===String(i))){
    own.value=String(i);own.dispatchEvent(new Event("change",{bubbles:true}));return;
   }
   rowIndex=i;modeIndices.class=i;setTab("score");
  },DETAILS[methodNow.name]);
  if(preserveScroll)body.scrollTop=previousScroll;
 }
 window.PSY_MULTI_METHOD?.mount?.();
 if(DETAILS[methodNow?.name]?.workflow==='semester2026')window.PSY_SEMESTER_2026.syncFooter(DETAILS[methodNow.name],rows,rowIndex);
 if(DETAILS[methodNow?.name]?.workflow==='preschoolSheet')window.PSY_PRESCHOOL.updateFooter(DETAILS[methodNow.name],mainTab);
 if(DETAILS[methodNow?.name]?.workflow==='specialSheet')window.PSY_SPECIAL.updateFooter(DETAILS[methodNow.name],mainTab);
 if(DETAILS[methodNow?.name]?.workflow==='specialToolkit')window.PSY_SPECIAL_TOOLKIT.updateFooter(DETAILS[methodNow.name],mainTab);
 document.querySelectorAll('[data-generic-print]').forEach(button=>button.addEventListener('click',()=>printMaterial(button.dataset.genericPrint)));
 if(name==='score'&&window.PSY_MATCH_MSPSS?.supports(DETAILS[methodNow.name])){
  const inputs=[...document.querySelectorAll("input[data-cp-answer]:not(:disabled)")];
  const input=inputs.find(x=>x.value==="")||inputs[0];if(input)input.focus({preventScroll:true});
 }
 if(name==='score'&&['semester2026','phillips58'].includes(DETAILS[methodNow.name]?.workflow)&&!window.PSY_MATCH_MSPSS?.supports(DETAILS[methodNow.name])){
  const inputs=[...document.querySelectorAll('.psy-semester-grid select:not(:disabled), .psy-ph-grid select:not(:disabled)')];
  const input=inputs.find(x=>x.value==='')||inputs[0];if(input)input.focus({preventScroll:true});
 }
 if(name==="score")lastRenderedScoreStudent=studentKey;
 if(studentChanged){
  // If the previous child's sex was just selected, show the next child's sex
  // controls instead of scrolling into question 1. Otherwise focus question 1.
  const d=DETAILS[methodNow.name];
  const missingGender=['cdi-27','lazarus-wcq50'].includes(d?.id)&&!['f','m'].includes(rows[rowIndex]?.sex);
  const sexField=body.querySelector('[data-711-sex="f"]:not(:disabled),[data-cp-sex="f"]:not(:disabled),#cdiSex:not(:disabled)');
  const first=body.querySelector('[data-711-answer="0"]:not(:disabled),[data-cp-answer="0"]:not(:disabled),[data-ph-answer="0"]:not(:disabled),[data-sanswer="0"]:not(:disabled),input[data-mspss="0"]:not(:disabled),.answer-input[data-n="0"]:not(:disabled)');
  const fallback=body.querySelector('#school711Age:not(:disabled),#cdiAge:not(:disabled),#cpAge:not(:disabled),#school711Grade:not(:disabled),[data-711-sex]:not(:disabled),[data-cp-sex]:not(:disabled)');
  const wantGender=missingGender||(pendingStudentFocus==="gender"&&!!sexField);
  const field=(wantGender?sexField:null)||first||fallback;
  if(field){
   try{
    // modalBody, not window, is the scroll container.
    const view=body.getBoundingClientRect(),point=field.getBoundingClientRect();
    body.scrollTop=Math.max(0,body.scrollTop+point.top-view.top-30-(body.querySelector(".school-quick-person")?.offsetHeight||0));
    field.focus({preventScroll:true});
    if(field===first&&typeof first.select==="function")first.select();
   }catch(_){field.focus({preventScroll:true})}
  }
 }
 updateLuriaFooter();
 window.dispatchEvent(new CustomEvent("psy-processing-view-change",{detail:{methodName:methodNow.name,tab:tabNow,mode:calcMode}}));
}

function updateLuriaFooter(){
 if(!methodNow||DETAILS[methodNow.name]?.workflow!=='luria10x5')return;
 const ok=window.PSY_LURIA.status(rows,calcMode,rowIndex);
 const badge=document.getElementById('luriaFooterStatus');
 if(badge){badge.classList.toggle('is-ready',ok);badge.classList.toggle('is-waiting',!ok);badge.textContent=ok?'Данные заполнены':'Требуется заполнение';}
 const button=document.getElementById('luriaReportBottom');if(button){button.disabled=!ok;button.textContent=calcMode==='class'?'Скачать отчет группы':'Скачать отчет участника';}
}

const PORTFOLIO_FIELDS={
 "Методика классификации предметов":{title:"Наблюдаемые показатели",items:["Распределение 16 предметных карточек","Группировка в четыре категории","Объединение категорий в две","Объяснения и помощь специалиста"]},
 "Что мне нравится в школе":{title:"Показатели и наблюдения",items:["Соответствие школьной теме","Категория сюжета (0/10/20/30)","Цвет, детали и композиция","Объяснения ребенка"]},
 "Рисунок семьи в концепции Л. Кормана":{title:"Качественные направления",items:["Состав и сюжет изображения","Композиция и графические особенности","Представляемая семья","Объяснения ребенка"]},
 "Кинетический рисунок семьи":{title:"Области качественного анализа",items:["Состав семьи и отдельные фигуры","Действия и взаимодействия","Композиция и стиль","Предметы и символы","Объяснения и ход рисунка"]},
 "Заучивание 10 слов":{title:"Показатели памяти",items:["Первая и пятая пробы","Кривая запоминания по пяти пробам","Отсроченное воспроизведение через 60 минут","Посторонние слова и повторы"]},
 "Семейная социограмма":{title:"Критерии качественного наблюдения",items:["Состав изображенной семьи","Размеры кружков","Взаимное расположение","Дистанция между ними","Дословные пояснения"]},
 "Таблицы Шульте":{title:"Показатели внимания",items:["Время пяти таблиц","Эффективность работы (ЭР)","Врабатываемость (ВР)","Психическая устойчивость (ПУ)","Ошибки и динамика"]},
 "Лесенка":{title:"Области наблюдения",items:["Самооценка ребенка","Желаемый образ Я","Представление об оценках взрослых","Объяснения выбора и реакция"]},
 "Самооценка Дембо – Рубинштейн":{title:"Шкалы и показатели",items:["Самооценка по 6 шкалам","Уровень притязаний по 6 шкалам","Расхождение между ними"]},
 "Графический диктант":{title:"Шкалы и показатели",items:["Выполнение по диктовке","Самостоятельное продолжение","Суммарный показатель 0-16"]},
 "Последовательные картинки":{title:"Что оценивает специалист",items:["Установление последовательности","Причинно-следственные связи","Связность рассказа","Самостоятельность и помощь"]},
 "Корректурная проба Бурдона - Анфимова":{title:"Показатели внимания",items:["Темп выполнения","Пропуски целевых букв","Ошибочные отметки","Поминутная динамика"]},
 "Краткий опросник настроения (SMFQ)":{title:"Основной показатель",items:["Суммарная выраженность симптомов за две недели (13 пунктов)"]},
 "Оценка школьной мотивации":{title:"Основной показатель",items:["Уровень школьной мотивации · 10 вопросов"]},
 "GAD-7 - краткая шкала тревожных симптомов":{title:"Основной показатель",items:["Выраженность тревожных симптомов (7 пунктов)"]},
 "Краткий опросник PHQ-4":{title:"Шкалы и показатели",items:["Тревожные симптомы (GAD-2)","Депрессивные симптомы (PHQ-2)","Общий показатель дистресса"]},
 "Шкала личностной тревожности":{title:"Шкалы тревожности",items:["Школьная","Самооценочная","Межличностная","Магическая"]},
 "Шкала самооценки Розенберга (RSES)":{title:"Основной показатель",items:["Общая самооценка"]},
 "Школа зверей":{title:"Области беседы",items:["Представления о школе","Персонажи и их взаимодействие","Объяснение рисунка ребенком"]},
 "Что мне нравится в школе":{title:"Области беседы",items:["Значимые школьные ситуации","Отношение к изображенному","Слова ребенка о рисунке"]},
 "Дерево (Человечки на дереве)":{title:"Области беседы",items:["Выбранная фигура","Объяснение выбора","Переживания и контекст ситуации"]},
 "Рисунок семьи":{title:"Области наблюдения",items:["Сюжет и состав изображения","Пояснения ребенка","Взаимодействие персонажей"]},
 "Кинетический рисунок семьи":{title:"Области наблюдения",items:["Действия членов семьи","Сюжет взаимодействия","Пояснения ребенка"]},
 "Семейная социограмма":{title:"Области беседы",items:["Расположение членов семьи","Объяснение размеров и расстояний","Субъективное восприятие отношений"]},
 "Шкала воспринимаемой социальной поддержки (MSPSS)":{title:"Шкалы поддержки",items:["Семья","Друзья","Значимый другой"]},
 "Сильные стороны и трудности (SDQ)":{title:"Шкалы",items:["Эмоциональные симптомы","Проблемы поведения","Гиперактивность / невнимательность","Отношения со сверстниками","Просоциальное поведение"]},
 "SNAP-IV-26":{title:"Шкалы наблюдения",items:["Невнимательность","Гиперактивность / импульсивность","Оппозиционное поведение"]},
 "Заучивание 10 слов":{title:"Показатели",items:["Непосредственное воспроизведение","Динамика пяти предъявлений","Отсроченное воспроизведение","Ошибки и повторы"]},
 "Таблицы Шульте":{title:"Показатели",items:["Время выполнения","Ошибки","Динамика по таблицам"]},
 "Лесенка":{title:"Показатели беседы",items:["Положение себя на ступени","Обоснование выбора","Предполагаемая оценка взрослых"]},
 "Самооценка Дембо – Рубинштейн":{title:"Показатели",items:["Самооценка","Уровень притязаний","Расхождение между показателями"]},
 "Социометрическое исследование класса":{title:"Показатели",items:["Полученные выборы","Взаимные выборы","Матрица взаимоотношений"]},
 "Тест школьной тревожности":{title:"Факторы тревожности",items:["Общая тревожность в школе","Социальный стресс","Фрустрация потребности в успехе","Страх самовыражения","Страх проверки знаний","Страх не соответствовать ожиданиям","Низкая физиологическая сопротивляемость стрессу","Проблемы и страхи в отношениях с учителями"]},
 "Индекс хорошего самочувствия WHO-5":{title:"Основной показатель",items:["Субъективное психологическое благополучие"]}
};
function portfolioIndicators(m,d){
 const manual=PORTFOLIO_FIELDS[m.name];
 if(Array.isArray(d?.scales)&&d.scales.length){
  const names=d.scales.map(x=>typeof x==="string"?x:x?.name).filter(x=>typeof x==="string"&&x.trim());
  if(names.length)return {title:manual?.title||"Шкалы и показатели",items:names};
 }
 if(manual)return manual;
 if(Array.isArray(d?.indicators)&&d.indicators.length)return {title:'Показатели',items:d.indicators};
 if(Array.isArray(d?.groups)&&d.groups.length){
  const names=d.groups.map(x=>x?.name||x).filter(x=>typeof x==="string"&&x.trim());
  if(names.length)return {title:"Шкалы и показатели",items:names};
 }
 if(d?.graphic==="drawing"||/рисуночн/i.test(m.format||""))return {title:"Области наблюдения",items:["Содержание изображения","Объяснения ребенка","Контекст проведения"]};
 if(d?.graphic==="dictation")return {title:"Показатели",items:["Выполнение по инструкции","Самостоятельное продолжение","Ошибки"]};
 return {title:"Шкалы и показатели",items:[]};
}
function profileText(value){
 return String(value??"").replace(/[Ёё]/g,"е").replace(/[—–]/g,"-").replace(/\s+/g," ").trim();
}
function profileGoal(m,d,o){
 if(o.goal)return o.goal;
 if(d?.goal)return d.goal;
 const catalogGoal=m.goal||"";
 if(catalogGoal&&!/^(Изучение направления:|Коррекционная или профилактическая работа|Оценка отдельных познавательных функций)/i.test(catalogGoal))return catalogGoal;
 return m.summary||"";
}
function viewOverview(m){
 if(DETAILS[m.name]?.workflow==='specialToolkit')return window.PSY_SPECIAL_TOOLKIT.portfolio(DETAILS[m.name]);
 if(DETAILS[m.name]?.workflow==='specialSheet')return window.PSY_SPECIAL.portfolio(DETAILS[m.name],m);
 if(DETAILS[m.name]?.workflow==='preschoolSheet'&&DETAILS[m.name].portfolioFilled)return window.PSY_PRESCHOOL.portfolio(DETAILS[m.name]);
 const d=(window.PSY_SOCIO_VARIANTS?.name===m.name?window.PSY_SOCIO_VARIANTS.details(DETAILS[m.name]):DETAILS[m.name])||{},
       o=window.PSY_PORTFOLIO_EDITS?.[m.name]||{};
 const copy=window.PSY_CONTENT_OVERRIDES;
 const shown=(field,fallback)=>copy?.display?.(m,field,fallback)??fallback;
 const author=profileText(shown("author",o.author||d.author||m.author||""));
 const verifiedAuthor=author&&!/сведения об авторе уточняются/i.test(author)?author:"Автор не установлен";
 const card=state.view==="school"&&window.PSY_CATALOG.includes(m)?window.PSY_SCHOOL_CARDS?.compose(m,d,o,window.PSY_GUIDE_STANDARD):null;
 const age=card?.age||profileText(shown("age",d.workflow==="orekhovaHouses8"?(d.age||m.age||""):window.PSY_GUIDE_STANDARD?.age(m.name,DETAILS[m.name],m)||o.age||d.age||m.age||""));
 const kind=card?.type||profileText(shown("type",o.kind||d.kind||m.format||""));
 const count=card?.quantity||profileText(shown("count",o.count||d.count||m.count||""));
 const name=profileText(shown("name",window.PSY_SCHOOL_CARDS?.compose?.(m,d,o,window.PSY_GUIDE_STANDARD)?.title||m.name));
 const isProgram=m.theme==="Программы";
 const isRegister=isProgram&&/реестр/i.test(kind);
 const fields=[
   [isRegister?"Материал":isProgram?"Программа":"Методика",name],
   [isRegister?"Составитель":isProgram?"Разработчик":"Автор",verifiedAuthor],
   [isProgram?"Целевая аудитория":"Возраст",age],
   ["Вид",kind]
 ];
 if(count&&count!=="Не уточнено")fields.push(["Количество вопросов / заданий",count]);
 const fieldHtml=fields.filter(([,v])=>!!v).map(([label,value])=>'<div class="psy-profile-row"><strong>'+escapeHTML(label)+'</strong><span>'+escapeHTML(value)+'</span></div>').join("");
 const description=profileText(shown("goal",profileGoal(m,d,o)));
 const indicators=portfolioIndicators(m,d);
 const rawIndicators=copy?.indicators?.(m,Array.isArray(o.indicators)?o.indicators:indicators.items) || (Array.isArray(o.indicators)?o.indicators:indicators.items);
 const items=[...new Set((rawIndicators||[]).map(profileText).filter(Boolean))];
 const indicatorHtml=items.length?'<h3>'+escapeHTML(profileText(o.indicatorsTitle||indicators.title||"Шкалы и показатели"))+'</h3><div class="psy-profile-indicators">'+items.map((t,i)=>'<div class="psy-profile-indicator" data-profile-index="'+i+'"><span>'+escapeHTML(t)+'</span></div>').join("")+'</div>':"";
 const goalHtml=description?'<h3>'+(m.theme==="Программы"?"Цель программы":d.goal||o.goal?"Цель методики":"Назначение материала")+'</h3><p class="psy-profile-description">'+escapeHTML(description)+'</p>':"";
 const originalSource=profileText(o.source||d.source||m.source||"");
 const source=card&&window.PSY_SCHOOL_METHODS?window.PSY_SCHOOL_METHODS.source(m,originalSource):originalSource;
 const sourceHtml=/^https?:\/\/[^\s]+$/i.test(source)?'<h3>'+(card?'Источник':'Первоисточник')+'</h3><p class="psy-profile-source"><a href="'+escapeHTML(source)+'" target="_blank" rel="noopener noreferrer">'+(card?'Открыть материал':'Открыть первоисточник')+' ↗</a></p>':"";
 const packLinks='';
 let scoringScale='';
 return '<section class="psy-portfolio-reference psy-portfolio-unified"><h3>Общие сведения</h3><div class="psy-profile-lines">'+fieldHtml+'</div>'+(!card&&(d.id==='cdi-27'||d.workflow==='phillips58')?indicatorHtml+goalHtml:goalHtml+indicatorHtml+scoringScale)+sourceHtml+packLinks+'</section>';
}

function viewInstruction(m){
 if(DETAILS[m.name]?.workflow==='schoolScales')return window.PSY_SCHOOL_SCALES.instruction(DETAILS[m.name]);
 if(DETAILS[m.name]?.workflow==='luscherHub')return window.PSY_LUSCHER_PORTFOLIO.guide();
 if(DETAILS[m.name]?.workflow==='orekhovaHouses8')return window.PSY_OREKHOVA_PORTFOLIO.guide();
 if(DETAILS[m.name]?.workflow==='semester2026')return window.PSY_SEMESTER_2026.instruction(DETAILS[m.name]);
  if(DETAILS[m.name]?.workflow==='verifiedSix')return window.PSY_REQUESTED_SIX.instruction(DETAILS[m.name]);
 if(DETAILS[m.name]?.workflow==='specialToolkit')return window.PSY_SPECIAL_TOOLKIT.instruction(DETAILS[m.name]);
 if(DETAILS[m.name]?.workflow==='specialSheet')return window.PSY_SPECIAL.instruction(DETAILS[m.name]);
 if(DETAILS[m.name]?.workflow==='preschoolSheet')return window.PSY_PRESCHOOL.instruction(DETAILS[m.name]);
 if(DETAILS[m.name]?.workflow==='simpleAnalogies12')return window.PSY_ANALOGIES.instruction(DETAILS[m.name]);
 if(DETAILS[m.name]?.workflow==='pairedAssoc20')return window.PSY_PAIRED_ASSOC.instruction(DETAILS[m.name]);
 if(DETAILS[m.name]?.workflow==='digitSpanPsy')return window.PSY_DIGIT_SPAN.instruction(DETAILS[m.name]);
 if(DETAILS[m.name]?.workflow==='dynamicPraxisLuria')return window.PSY_DYNAMIC_PRAXIS.instruction(DETAILS[m.name]);
 if(DETAILS[m.name]?.workflow==='colorRelations8')return window.PSY_COLOR_RELATIONS.instruction(DETAILS[m.name]);
 if(DETAILS[m.name]?.workflow==='independentLiving12')return window.PSY_INDEPENDENT_LIVING.instruction(DETAILS[m.name]);
 if(DETAILS[m.name]?.workflow==='motivationInterview')return window.PSY_MOTIVATION_INTERVIEW.instruction(DETAILS[m.name]);
 if(DETAILS[m.name]?.workflow==='schoolAdaptObserve')return window.PSY_SCHOOL_ADAPT.instruction(DETAILS[m.name]);
 const d=DETAILS[m.name];
 if(d?.workflow==='objectClass16')return window.PSY_OBJECT_CLASSIFY.instruction(d);
 if(d?.workflow==='schoolDrawingL')return window.PSY_SCHOOL_DRAWING.instruction(d);
 if(d?.workflow==='cormanFamily')return window.PSY_CORMAN.instruction(d);
 if(d?.workflow==='kfdBurns72')return window.PSY_KFD.instruction(d);
 if(d?.workflow==='luria10x5')return window.PSY_LURIA.instruction(d);
 if(d?.workflow==='familySocio110')return window.PSY_FAMILY_SOCIO.instruction(d);
 if(d?.workflow==='schulte5')return window.PSY_SCHULTE.instruction(d);
 if(d?.workflow==='williamsCapB50')return window.PSY_CAPB.instruction(d);
 if(d?.workflow==='ladder7')return window.PSY_LADDER.instruction(d);
 if(d?.workflow==='dembo7')return window.PSY_DEMBO.instruction(d);
 if(d?.workflow==='elkonin4')return window.PSY_ELKONIN.instruction(d);
 if(d?.workflow==='storycards')return window.PSY_STORYCARDS.instruction(d);
 if(d?.workflow==='bourdon30')return window.PSY_BOURDON.instructions(d);
 if(d?.workflow==='selwork2026')return window.PSY_SEL_SKILLS.instruction(d);
  if(d?.workflow==='mspss')return window.PSY_MSPSS.instruction(d);
 if(d?.workflow==='gad7')return window.PSY_GAD7.instruction(d);
 if(d?.workflow==='odd4verbal')return window.PSY_ODD4.instruction(d);
 if(d?.workflow==='phq4')return window.PSY_PHQ4.instruction(d);
 if(d?.workflow==='who5')return window.PSY_WHO5.instruction(d);
 if(d?.workflow==='scared41')return window.PSY_SCARED41.instruction(d);
 if(d?.workflow==='phillips58')return window.PSY_PHILLIPS.instruction(d);
 if(d?.workflow==='snap26')return window.PSY_SNAP26.instruction(d);
  if(d?.workflow==='smfq')return window.PSY_SMFQ.instruction(d);
 if(d?.workflow==='luskanova')return window.PSY_LUSKANOVA.instruction(d);
 if(d?.workflow==='fresh06')return window.PSY_NEW_METHODS.instruction(d);
  if(!d)return '<div class="notice">Полный текст руководства для данной версии пока не подтвержден. Используйте проверенный первоисточник, а не описание карточки вместо инструкции.</div>';
 return '<div class="psy-common-guide-head"><h3>Методика и руководство</h3><div class="psy-common-guide-actions">'+
 (d.guideFile?.startsWith('downloads/')&&d.guideFile?.endsWith('.html')?
 '<a class="btn" href="'+escapeHTML(d.guideFile)+'" target="_blank" rel="noopener noreferrer">Без бланка</a>':
 '<button type="button" class="btn" data-generic-print="guide">Без бланка</button>')+
 (d.guideWithBlankFile?.startsWith('downloads/')&&d.guideWithBlankFile?.endsWith('.html')?
 '<a class="btn primary" href="'+escapeHTML(d.guideWithBlankFile)+'" target="_blank" rel="noopener noreferrer">С бланком</a>':
 '<button type="button" class="btn primary" data-generic-print="combined">С бланком</button>')+
 '</div></div>'+'<h3>Инструкция для участника</h3><blockquote class="kid-instruction">'+escapeHTML(d.instructions)+'</blockquote><h3>Порядок проведения для психолога</h3><ol><li>Проверьте соответствие возраста и цели.</li><li>Объясните добровольность и порядок работы.</li><li>Предъявите стимульный материал без подсказок.</li><li>Зафиксируйте ответы, длительность и существенные наблюдения.</li><li>Проводите интерпретацию в пределах применимых методических норм.</li></ol>'+(d.graphic==='dictation'?dictationCommands(d):'')+(d.special?window.PSY_BATCH02.extraInstructions(d):'')+(d.workflow==='diagnostic'?window.PSY_DIAGNOSTICS.instructions(d):'')+(d.workflow==='diagnostic03'?window.PSY_DIAG03.instructions(d):'');
}
function ladderSvg(){let s='<svg width="500" height="250" viewBox="0 0 500 250" aria-label="Лестница из семи ступеней"><path d="M16 224 H485" stroke="#42765c" stroke-width="3"/>';for(let i=0;i<7;i++){let h=23*(i+1);s+='<rect x="'+(50+i*59)+'" y="'+(224-h)+'" width="56" height="'+h+'" fill="'+(i%2?'#b4dbb9':'#d8ecd7')+'" stroke="#41795c" stroke-width="2"/><text x="'+(77+i*59)+'" y="'+(216-h)+'" text-anchor="middle" font-size="15" fill="#28553f">'+(i+1)+'</text>'}return s+'</svg>'}
const schulteNumbers=[4,17,9,22,1,13,6,25,12,19,24,15,2,7,11,8,20,14,5,23,3,18,10,21,16];

function demboSvg(){const labels=["Здоровье","Ум","Характер","Авторитет","Умения","Внешность","Уверенность"];let q='<svg viewBox="0 0 770 390" role="img" aria-label="Семь шкал самооценки">';labels.forEach((name,i)=>{let x=60+i*105;q+='<line x1="'+x+'" y1="42" x2="'+x+'" y2="310" stroke="#3b7657" stroke-width="3"/><path d="M'+(x-7)+' 42h14 M'+(x-7)+' 310h14" stroke="#3b7657" stroke-width="2"/><text x="'+x+'" y="338" fill="#305b44" font-size="14" text-anchor="middle">'+name+'</text>';});return q+'</svg>'}
function sociogramSvg(){return '<svg viewBox="0 0 510 470" role="img" aria-label="Пустой круг для семейной социограммы"><circle cx="255" cy="235" r="196" fill="none" stroke="#4c8c6a" stroke-width="3"/></svg>'}


function dictationCommands(d){
 const names={'↑':'вверх','↓':'вниз','←':'влево','→':'вправо'};
 const txt=m=>m.slice(1)+' '+names[m[0]];
 return '<h3>Маршрут диктовки · только для психолога</h3><p>Первый узор тренировочный. Диктуйте по одной команде с паузами; затем дайте около 1-2 минут на самостоятельное продолжение. Для трех следующих узоров не исправляйте линии во время выполнения.</p>'+
 d.patterns.map(p=>'<div class="dictation-script"><h4>'+escapeHTML(p.title)+'</h4><p>'+p.moves.map(x=>escapeHTML(txt(x))).join(' → ')+'</p></div>').join('');
}
function dictationGridSvg(i){
 return '<svg viewBox="0 0 760 148" role="img" aria-label="Пустой лист в клетку, стартовая точка"><defs><pattern id="psygrid'+i+'" width="18" height="18" patternUnits="userSpaceOnUse"><path d="M18 0H0V18" fill="none" stroke="#cad8d3" stroke-width="1"/></pattern></defs><rect x="10" y="4" width="738" height="140" fill="url(#psygrid'+i+')" stroke="#b9cdc4"/><circle cx="64" cy="94" r="5" fill="#192f2b"/></svg>';
}
function dictationPaper(d){
 return '<div class="stimulus-paper dictation-paper"><p>Проводите линию от точки, слушая команды. После диктовки продолжайте узор сами.</p>'+d.patterns.map((p,i)=>'<section class="dictation-grid"><h4>Узор '+(i+1)+(i===0?' · тренировка':'')+'</h4>'+dictationGridSvg(i)+'</section>').join('')+'</div>';
}
function dictationLevel(n){
 return n<=3?'Низкий':n<=6?'Ниже среднего':n<=10?'Средний':n<=13?'Выше среднего':'Высокий';
}
function viewDictationCalculator(d){
 if(!rows.length)rows=[{name:"",answers:[]}];
 if(rowIndex>=rows.length)rowIndex=0;
 const r=rows[rowIndex];
 let h='<div class="calc-mode"><button class="btn '+(calcMode==='one'?'primary':'')+'" data-cmode="one">Один участник</button><button class="btn '+(calcMode==='class'?'primary':'')+'" data-cmode="class">Группа / класс</button></div>';
 if(calcMode==='class')h+='<div class="group-tools"><label>Участник <select id="participantSelect">'+rows.map((x,i)=>'<option value="'+i+'" '+(i===rowIndex?'selected':'')+'>'+(i+1)+'. '+escapeHTML(x.name||'Участник '+(i+1))+'</option>').join('')+'</select></label><label>Имя или код <input id="participantName" value="'+escapeHTML(r.name)+'" placeholder="Необязательно"></label><button class="btn" id="addParticipant">Добавить</button></div>';
 h+='<p class="privacy-inline">Оценки вносятся вручную специалистом после проверки бумажного бланка. Данные остаются в этом браузере до закрытия страницы и не отправляются на сервер.</p>';
 h+='<div class="dictation-score-grid"><div><b>Узор</b><b>Под диктовку</b><b>Самостоятельно</b></div>';
 for(let j=0;j<3;j++){
  h+='<div><strong>Узор '+(j+2)+'</strong>';
  for(let k=0;k<2;k++){
   const idx=j*2+k,v=r.answers[idx];
   h+='<select class="dict-score-select" data-dict-n="'+idx+'" aria-label="Узор '+(j+2)+', '+(k===0?'диктовка':'самостоятельное продолжение')+'"><option value="">–</option>'+[0,1,2,3,4].map(n=>'<option value="'+n+'" '+(String(v)===String(n)?'selected':'')+'>'+n+'</option>').join('')+'</select>';
  }
  h+='</div>';
 }
 h+='</div>';
 const z=getScores(d,r.answers);
 h+='<div class="score-section"><h3>Итог обработки</h3>'+(z?'<b class="dictation-total">'+z.raw+' / 16</b><p>Уровень по указанной схеме: <strong>'+dictationLevel(z.raw)+'</strong></p><p>Вычисление: (минимум + максимум трех оценок диктовки) + (минимум + максимум трех оценок продолжения).</p>':'<p>Укажите все шесть оценок от 0 до 4 – три за работу по инструкции и три за самостоятельное продолжение.</p>')+'<p class="privacy-inline">Показатель выполнения пробы не является диагнозом и не заменяет комплексного обследования.</p></div>';
 if(calcMode==='class')h+='<div class="class-actions"><button class="btn primary" id="nextParticipant">Следующий участник</button><button class="btn" id="exportGroup">Скачать CSV для Excel</button></div><h3>Результаты группы</h3><div class="results-table"><table><thead><tr><th>Участник</th><th>Итог / 16</th></tr></thead><tbody>'+rows.map((x,i)=>{const z=getScores(d,x.answers);return '<tr><td>'+escapeHTML(x.name||'Участник '+(i+1))+'</td><td>'+(z?z.raw+' · '+dictationLevel(z.raw):'–')+'</td></tr>'}).join('')+'</tbody></table></div>';
 return h+'<div class="class-actions"><button class="btn" id="resetParticipant">Очистить оценки участника</button></div>';
}

function materials(m,blank){
 if(['digitSpanPsy','dynamicPraxisLuria'].includes(DETAILS[m.name]?.workflow))return window[DETAILS[m.name].workflow==='digitSpanPsy'?'PSY_DIGIT_SPAN':'PSY_DYNAMIC_PRAXIS'].materials(DETAILS[m.name]);
 const d=DETAILS[m.name];
 if(d?.workflow==='objectClass16')return window.PSY_OBJECT_CLASSIFY.materials(d);
 if(d?.workflow==='schoolDrawingL')return window.PSY_SCHOOL_DRAWING.materials(d);
 if(d?.workflow==='cormanFamily')return window.PSY_CORMAN.materials(d);
 if(d?.workflow==='kfdBurns72')return window.PSY_KFD.materials(d);
 if(d?.workflow==='luria10x5')return window.PSY_LURIA.materials(d);
 if(d?.workflow==='familySocio110')return window.PSY_FAMILY_SOCIO.materials(d);
 if(d?.workflow==='schulte5')return window.PSY_SCHULTE.materials(d);
 if(!d)return '<p>Полный материал доступен только у правообладателя.</p>';
 if(d.special)return window.PSY_BATCH02.materials(d,blank);
 if(d.workflow==='williamsCapB50')return window.PSY_CAPB.materials(d);
 if(d.workflow==='ladder7')return window.PSY_LADDER.materials(d);
 if(d.workflow==='dembo7')return window.PSY_DEMBO.materials(d);
 if(d.workflow==='elkonin4')return window.PSY_ELKONIN.materials(d);
 if(d.workflow==='storycards')return window.PSY_STORYCARDS.materials(d);
 if(d.workflow==='bourdon30')return window.PSY_BOURDON.materials(d);
 if(d.workflow==='selwork2026')return window.PSY_SEL_SKILLS.materials(d);
  if(d.workflow==='mspss')return window.PSY_MSPSS.materials(d);
 if(d.workflow==='gad7')return window.PSY_GAD7.materials(d);
 if(d.workflow==='odd4verbal')return window.PSY_ODD4.materials(d);
 if(d.workflow==='phq4')return window.PSY_PHQ4.materials(d);
 if(d.workflow==='who5')return window.PSY_WHO5.materials(d);
 if(d.workflow==='scared41')return window.PSY_SCARED41.materials(d);
 if(d.workflow==='phillips58')return window.PSY_PHILLIPS.materials(d);
 if(d.workflow==='snap26')return window.PSY_SNAP26.materials(d);
  if(d.workflow==='smfq')return window.PSY_SMFQ.materials(d);
 if(d.workflow==='luskanova')return window.PSY_LUSKANOVA.materials(d);
 if(d.workflow==='fresh06')return window.PSY_NEW_METHODS.materials(d,blank);
  if(d.workflow==='diagnostic04')return window.PSY_DIAG04.materials(d,blank);
  if(d.workflow==='diagnostic')return window.PSY_DIAGNOSTICS.materials(d,blank);
 if(d.workflow==='diagnostic03')return window.PSY_DIAG03.materials(d,blank);
 if(d.graphic==='dembo')return '<div class="stimulus-paper"><h3>Отметь свое нынешнее и желаемое положение</h3>'+demboSvg()+'</div>';
 if(d.graphic==='sociogram')return '<div class="stimulus-paper"><h3>Размести членов семьи внутри круга</h3>'+sociogramSvg()+'</div>';
 if(d.graphic==='ladder')return '<div class="stimulus-paper"><h3>Задание</h3>'+ladderSvg()+'</div>';
 if(d.graphic==='dictation')return dictationPaper(d);
 if(d.graphic==='schulte')return '<div class="stimulus-paper"><h3>Найди числа от 1 до 25 по порядку</h3><div class="schulte-grid">'+schulteNumbers.map(n=>'<div>'+n+'</div>').join('')+'</div></div>';
 if(d.graphic==='drawing')return '<div class="stimulus-paper drawing"><div class="drawing-instruction">'+escapeHTML(d.instructions)+'</div><div class="drawing-space"></div></div>';
 if(Array.isArray(d.questions)&&d.questions.length){
  return '<div class="blank-instruction">'+escapeHTML(d.instructions)+'</div><div class="scale-options">'+d.options.map((x,i)=>'<span><b>'+i+'</b> '+escapeHTML(x)+'</span>').join('')+'</div><table class="questions-table"><thead><tr><th>№</th><th>Утверждение</th><th>Ответ</th></tr></thead><tbody>'+d.questions.map((q,i)=>'<tr><td>'+(i+1)+'</td><td>'+escapeHTML(q)+'</td><td class="blank-cell">'+(blank?'_____':d.options.map((_,k)=>k).join(' / '))+'</td></tr>').join('')+'</tbody></table>';
 }
 return '<ul>'+d.questions.map(q=>'<li>'+escapeHTML(q)+'</li>').join('')+'</ul>';
}
function viewMaterials(m){
 if(DETAILS[m.name]?.workflow==='schoolScales')return window.PSY_SCHOOL_SCALES.materials(DETAILS[m.name]);
 if(DETAILS[m.name]?.workflow==='luscherHub')return window.PSY_LUSCHER_PORTFOLIO.materials();
 if(DETAILS[m.name]?.workflow==='orekhovaHouses8')return window.PSY_OREKHOVA_PORTFOLIO.materials();
 if(DETAILS[m.name]?.workflow==='semester2026')return window.PSY_SEMESTER_2026.materials(DETAILS[m.name]);
 if(DETAILS[m.name]?.workflow==='verifiedSix')return window.PSY_REQUESTED_SIX.materials(DETAILS[m.name]);
 if(DETAILS[m.name]?.workflow==='specialToolkit')return window.PSY_SPECIAL_TOOLKIT.materials(DETAILS[m.name]);
 if(DETAILS[m.name]?.workflow==='specialSheet')return window.PSY_SPECIAL.materials(DETAILS[m.name]);
 if(DETAILS[m.name]?.workflow==='preschoolSheet')return window.PSY_PRESCHOOL.materials(DETAILS[m.name]);
 if(DETAILS[m.name]?.workflow==='simpleAnalogies12')return window.PSY_ANALOGIES.materials(DETAILS[m.name]);
 if(DETAILS[m.name]?.workflow==='pairedAssoc20')return window.PSY_PAIRED_ASSOC.materials(DETAILS[m.name]);
 if(DETAILS[m.name]?.workflow==='digitSpanPsy')return window.PSY_DIGIT_SPAN.materials(DETAILS[m.name]);
 if(DETAILS[m.name]?.workflow==='dynamicPraxisLuria')return window.PSY_DYNAMIC_PRAXIS.materials(DETAILS[m.name]);
 if(DETAILS[m.name]?.workflow==='colorRelations8')return window.PSY_COLOR_RELATIONS.materials(DETAILS[m.name]);
 if(DETAILS[m.name]?.workflow==='independentLiving12')return window.PSY_INDEPENDENT_LIVING.materials(DETAILS[m.name]);
 if(DETAILS[m.name]?.workflow==='motivationInterview')return window.PSY_MOTIVATION_INTERVIEW.materials(DETAILS[m.name]);
 if(DETAILS[m.name]?.workflow==='schoolAdaptObserve')return window.PSY_SCHOOL_ADAPT.materials(DETAILS[m.name]);
 const d=DETAILS[m.name];if(d?.workflow==='objectClass16')return window.PSY_OBJECT_CLASSIFY.materials(d);if(d?.workflow==='schoolDrawingL')return window.PSY_SCHOOL_DRAWING.materials(d);if(d?.workflow==='cormanFamily')return window.PSY_CORMAN.materials(d);if(d?.workflow==='kfdBurns72')return window.PSY_KFD.materials(d);if(d?.workflow==='luria10x5')return window.PSY_LURIA.materials(d);if(d?.workflow==='familySocio110')return window.PSY_FAMILY_SOCIO.materials(d);if(d?.workflow==='schulte5')return window.PSY_SCHULTE.materials(d);if(d?.workflow==='williamsCapB50')return window.PSY_CAPB.materials(d);if(d?.workflow==='ladder7')return window.PSY_LADDER.materials(d);
 if(d?.workflow==='dembo7')return window.PSY_DEMBO.materials(d);
 if(d?.workflow==='elkonin4')return window.PSY_ELKONIN.materials(d);
 if(d?.workflow==='storycards')return window.PSY_STORYCARDS.materials(d);
 if(d?.workflow==='bourdon30')return window.PSY_BOURDON.materials(d);
 if(d?.workflow==='selwork2026')return window.PSY_SEL_SKILLS.materials(d);
  if(d?.workflow==='mspss')return window.PSY_MSPSS.materials(d);
 if(d?.workflow==='gad7')return window.PSY_GAD7.materials(d);
 if(d?.workflow==='odd4verbal')return window.PSY_ODD4.materials(d);
 if(d?.workflow==='phq4')return window.PSY_PHQ4.materials(d);
 if(d?.workflow==='who5')return window.PSY_WHO5.materials(d);
 if(d?.workflow==='scared41')return window.PSY_SCARED41.materials(d);
 if(d?.workflow==='phillips58')return window.PSY_PHILLIPS.materials(d);
 if(d?.workflow==='snap26')return window.PSY_SNAP26.materials(d);
  if(d?.workflow==='smfq')return window.PSY_SMFQ.materials(d);
 if(d?.workflow==='luskanova')return window.PSY_LUSKANOVA.materials(d);
 if(d?.workflow==='fresh06')return window.PSY_NEW_METHODS.materials(d,false);
  if(!d)return '<div class="notice">Проверенный авторский бланк этой методики пока не добавлен. Применять карточку как готовую форму нельзя.</div>';
 return '<h3>Стимульный материал и бланк</h3>'+materials(m,false)+(d.questions?.length && d.graphic ? '<h3>Протокол беседы</h3><table class="questions-table"><thead><tr><th>№</th><th>Вопрос психолога</th><th>Ответ / наблюдение</th></tr></thead><tbody>'+d.questions.map((q,i)=>'<tr><td>'+(i+1)+'</td><td>'+escapeHTML(q)+'</td><td>________________</td></tr>').join('')+'</tbody></table>':"");
}
function viewProcessing(m){
 if(DETAILS[m.name]?.workflow==='schoolScales')return window.PSY_SCHOOL_SCALES.instruction(DETAILS[m.name]);
 if(DETAILS[m.name]?.workflow==='semester2026')return window.PSY_SEMESTER_2026.processing(DETAILS[m.name]);
 if(DETAILS[m.name]?.workflow==='verifiedSix')return window.PSY_REQUESTED_SIX.processing(DETAILS[m.name]);
 if(DETAILS[m.name]?.workflow==='specialToolkit')return window.PSY_SPECIAL_TOOLKIT.calculator(DETAILS[m.name]);
 if(DETAILS[m.name]?.workflow==='specialSheet')return window.PSY_SPECIAL.calculator(DETAILS[m.name]);
 if(DETAILS[m.name]?.workflow==='preschoolSheet')return window.PSY_PRESCHOOL.calculator(DETAILS[m.name]);
 if(DETAILS[m.name]?.workflow==='simpleAnalogies12')return window.PSY_ANALOGIES.processing(DETAILS[m.name]);
 if(DETAILS[m.name]?.workflow==='pairedAssoc20')return window.PSY_PAIRED_ASSOC.processing(DETAILS[m.name]);
 if(DETAILS[m.name]?.workflow==='digitSpanPsy')return window.PSY_DIGIT_SPAN.processing(DETAILS[m.name]);
 if(DETAILS[m.name]?.workflow==='dynamicPraxisLuria')return window.PSY_DYNAMIC_PRAXIS.processing(DETAILS[m.name]);
 if(DETAILS[m.name]?.workflow==='colorRelations8')return window.PSY_COLOR_RELATIONS.processing(DETAILS[m.name]);
 if(DETAILS[m.name]?.workflow==='independentLiving12')return window.PSY_INDEPENDENT_LIVING.processing(DETAILS[m.name]);
 if(DETAILS[m.name]?.workflow==='motivationInterview')return window.PSY_MOTIVATION_INTERVIEW.processing(DETAILS[m.name]);
 if(DETAILS[m.name]?.workflow==='schoolAdaptObserve')return window.PSY_SCHOOL_ADAPT.processing(DETAILS[m.name]);
 const d=DETAILS[m.name];if(d?.workflow==='objectClass16')return window.PSY_OBJECT_CLASSIFY.processing(d);if(d?.workflow==='schoolDrawingL')return window.PSY_SCHOOL_DRAWING.processing(d);if(d?.workflow==='cormanFamily')return window.PSY_CORMAN.processing(d);if(d?.workflow==='kfdBurns72')return window.PSY_KFD.processing(d);if(d?.workflow==='luria10x5')return window.PSY_LURIA.processing(d);if(d?.workflow==='familySocio110')return window.PSY_FAMILY_SOCIO.processing(d);if(d?.workflow==='schulte5')return window.PSY_SCHULTE.processing(d);if(!d)return '<div class="notice">Подтвержденный ключ и обработка выбранной версии пока не добавлены. Диагностические результаты здесь не рассчитываются.</div>';
 if(d.workflow==='williamsCapB50')return window.PSY_CAPB.processing(d);
 if(d.workflow==='ladder7')return window.PSY_LADDER.processing(d);
 if(d.workflow==='dembo7')return window.PSY_DEMBO.processing(d);
 if(d.workflow==='elkonin4')return window.PSY_ELKONIN.processing(d);
 if(d.workflow==='storycards')return window.PSY_STORYCARDS.processing(d);
 if(d.workflow==='bourdon30')return window.PSY_BOURDON.processing(d);
 if(d.workflow==='selwork2026')return window.PSY_SEL_SKILLS.processing(d);
  if(d.workflow==='mspss')return window.PSY_MSPSS.processing(d);
 if(d.workflow==='gad7')return window.PSY_GAD7.processing(d);
 if(d.workflow==='odd4verbal')return window.PSY_ODD4.processing(d);
 if(d.workflow==='phq4')return window.PSY_PHQ4.processing(d);
 if(d.workflow==='who5')return window.PSY_WHO5.processing(d);
 if(d.workflow==='scared41')return window.PSY_SCARED41.processing(d);
 if(d.workflow==='phillips58')return window.PSY_PHILLIPS.processing(d);
 if(d.workflow==='snap26')return window.PSY_SNAP26.processing(d);
  if(d.workflow==='smfq')return window.PSY_SMFQ.processing(d);
 if(d.workflow==='luskanova')return window.PSY_LUSKANOVA.processing(d);
 if(d.workflow==='fresh06')return window.PSY_NEW_METHODS.processing(d);
  if(d.workflow==='diagnostic04')return window.PSY_DIAG04.processing(d);
  if(d.workflow==='diagnostic')return window.PSY_DIAGNOSTICS.processing(d);
 if(d.workflow==='diagnostic03')return window.PSY_DIAG03.processing(d);
 return '<h3>Подсчет / фиксация</h3><p>'+escapeHTML(d.scoring)+'</p><h3>Интерпретация</h3><p>'+escapeHTML(d.interpret)+'</p>'+(d.source?'<p>Источник: <a target="_blank" rel="noopener noreferrer" href="'+escapeHTML(d.source)+'">'+escapeHTML(d.source)+'</a></p>':'');
}
function getScores(d,answers){
 if(d?.workflow==='schoolScales')return window.PSY_SCHOOL_SCALES.score(d,answers);
 if(d?.workflow==='semester2026')return window.PSY_SEMESTER_2026.score(d,answers,rows[rowIndex]);
 if(d?.workflow==='verifiedSix')return window.PSY_REQUESTED_SIX.score(d,answers);
 if(d?.workflow==='objectClass16')return window.PSY_OBJECT_CLASSIFY.score(d,answers);
 if(d?.workflow==='schoolDrawingL')return window.PSY_SCHOOL_DRAWING.score(d,answers);
 if(d?.workflow==='cormanFamily')return window.PSY_CORMAN.score(d,answers);
 if(d?.workflow==='kfdBurns72')return window.PSY_KFD.score(d,answers);
 if(d?.workflow==='luria10x5')return window.PSY_LURIA.score(d,answers);
 if(d?.workflow==='familySocio110')return window.PSY_FAMILY_SOCIO.score(d,answers);
 if(d?.workflow==='schulte5')return window.PSY_SCHULTE.score(d,answers);
 if(d?.workflow==='williamsCapB50')return window.PSY_CAPB.score(answers);
 if(d.workflow==='ladder7')return window.PSY_LADDER.scan(answers);
 if(d.workflow==='dembo7')return window.PSY_DEMBO.score(d,answers);
 if(d.workflow==='elkonin4')return window.PSY_ELKONIN.score(answers);
 if(d.workflow==='storycards')return window.PSY_STORYCARDS.score(d,answers);
 if(d.workflow==='bourdon30')return window.PSY_BOURDON.score(d,answers);
 if(d.workflow==='selwork2026')return window.PSY_SEL_SKILLS.score(d,answers);
  if(d.workflow==='mspss')return window.PSY_MSPSS.score(d,answers);
 if(d.workflow==='gad7')return window.PSY_GAD7.score(d,answers);
 if(d.workflow==='odd4verbal')return window.PSY_ODD4.score(d,answers);
 if(d.workflow==='phq4')return window.PSY_PHQ4.score(d,answers);
 if(d.workflow==='who5')return window.PSY_WHO5.score(d,answers);
 if(d.workflow==='scared41')return window.PSY_SCARED41.score(d,answers);
 if(d.workflow==='phillips58')return window.PSY_PHILLIPS.score(d,answers);
 if(d.workflow==='snap26')return window.PSY_SNAP26.score(d,answers);
  if(d.workflow==='smfq')return window.PSY_SMFQ.score(d,answers);
 if(d.workflow==='luskanova')return window.PSY_LUSKANOVA.score(d,answers);
 if(d.workflow==='fresh06')return window.PSY_NEW_METHODS.score(d,answers);
  if(d.workflow==='diagnostic04')return window.PSY_DIAG04.score(d,answers);
  if(d.workflow==='diagnostic03')return window.PSY_DIAG03.score(d,{answers});
 if(d.workflow==='diagnostic')return window.PSY_DIAGNOSTICS.score(d,answers);
 if(d.special)return window.PSY_BATCH02.score(d,answers);
 if(d.graphic==='dictation'){
  if(!Array.isArray(answers)||Array.from({length:6},(_,i)=>answers[i]).some(v=>v==null||v===''||![0,1,2,3,4].includes(Number(v))))return null;
  const x=answers.slice(0,6).map(Number);
  const a=[x[0],x[2],x[4]],b=[x[1],x[3],x[5]];
  return {raw:Math.min(...a)+Math.max(...a)+Math.min(...b)+Math.max(...b),index:null,max:16,caption:'Суммарный балл'};
 }
 const n=d.questions.length;if(answers.length<n || answers.some((v,i)=>i<n && (v==null || v==="")))return null;
 const nums=answers.slice(0,n).map(Number);
 if(d.reversed) nums.forEach((v,i)=>{if(d.reversed.includes(i))nums[i]=(d.options.length-1)-v});
 const raw=nums.reduce((a,b)=>a+b,0);
 if(d.options.length===6) return {raw,index:raw*4,max:25,caption:'Индекс благополучия 0-100'};
 return {raw,index:null,max:n*(d.options.length-1),caption:'Сырая сумма'};
}
function viewCalculator(m){
 if(DETAILS[m.name]?.workflow==='schoolScales')return window.PSY_SCHOOL_SCALES.calculator(DETAILS[m.name],{rows,rowIndex,calcMode});
 const wcq=DETAILS[m.name],wcqUI=window.PSY_SCHOOL_711_UI;
 if(wcq?.id==="lazarus-wcq50"&&wcqUI?.calculator&&wcqUI?.mountWCQInputMode)return wcqUI.calculator(wcq,{rows,rowIndex,calcMode});
 if(DETAILS[m.name]?.workflow==='semester2026')return window.PSY_SEMESTER_2026.calculator(DETAILS[m.name],{rows,rowIndex,calcMode});
 if(DETAILS[m.name]?.workflow==='verifiedSix')return window.PSY_REQUESTED_SIX.calculator(DETAILS[m.name],{rows,rowIndex,calcMode});
 if(DETAILS[m.name]?.workflow==='specialToolkit')return window.PSY_SPECIAL_TOOLKIT.calculator(DETAILS[m.name]);
 if(DETAILS[m.name]?.workflow==='specialSheet')return window.PSY_SPECIAL.calculator(DETAILS[m.name]);
 if(DETAILS[m.name]?.workflow==='preschoolSheet')return window.PSY_PRESCHOOL.calculator(DETAILS[m.name]);
 if(DETAILS[m.name]?.workflow==='simpleAnalogies12')return window.PSY_ANALOGIES.calculator(DETAILS[m.name],{rows,rowIndex,calcMode});
 if(DETAILS[m.name]?.workflow==='pairedAssoc20')return window.PSY_PAIRED_ASSOC.calculator(DETAILS[m.name],{rows,rowIndex,calcMode});
 if(DETAILS[m.name]?.workflow==='digitSpanPsy')return window.PSY_DIGIT_SPAN.calculator(DETAILS[m.name],{rows,rowIndex,calcMode});
 if(DETAILS[m.name]?.workflow==='dynamicPraxisLuria')return window.PSY_DYNAMIC_PRAXIS.calculator(DETAILS[m.name],{rows,rowIndex,calcMode});
 if(DETAILS[m.name]?.workflow==='colorRelations8')return window.PSY_COLOR_RELATIONS.calculator(DETAILS[m.name],{rows,rowIndex,calcMode});
 if(DETAILS[m.name]?.workflow==='independentLiving12')return window.PSY_INDEPENDENT_LIVING.calculator(DETAILS[m.name],{rows,rowIndex,calcMode});
 if(DETAILS[m.name]?.workflow==='motivationInterview')return window.PSY_MOTIVATION_INTERVIEW.calculator(DETAILS[m.name],{rows,rowIndex,calcMode});
 if(DETAILS[m.name]?.workflow==='schoolAdaptObserve')return window.PSY_SCHOOL_ADAPT.calculator(DETAILS[m.name],{rows,rowIndex,calcMode});
 const d=DETAILS[m.name];
 if(d?.workflow==='objectClass16')return window.PSY_OBJECT_CLASSIFY.calculator(d,{rows,rowIndex,calcMode});
 if(d?.workflow==='schoolDrawingL')return window.PSY_SCHOOL_DRAWING.calculator(d,{rows,rowIndex,calcMode});
 if(d?.workflow==='cormanFamily')return window.PSY_CORMAN.calculator(d,{rows,rowIndex,calcMode});
 if(d?.workflow==='kfdBurns72')return window.PSY_KFD.calculator(d,{rows,rowIndex,calcMode});
 if(d?.workflow==='luria10x5')return window.PSY_LURIA.calculator(d,{rows,rowIndex,calcMode});
 if(d?.workflow==='familySocio110')return window.PSY_FAMILY_SOCIO.calculator(d,{rows,rowIndex,calcMode});
 if(d?.workflow==='schulte5')return window.PSY_SCHULTE.calculator(d,{rows,rowIndex,calcMode});
 if(d?.workflow==='williamsCapB50')return window.PSY_CAPB.calculator(d,{rows,rowIndex,calcMode});
 if(d?.workflow==='ladder7')return window.PSY_LADDER.calculator(d,{rows,rowIndex,calcMode});
 if(d?.workflow==='dembo7')return window.PSY_DEMBO.calculator(d,{rows,rowIndex,calcMode});
 if(d?.workflow==='elkonin4')return window.PSY_ELKONIN.calculator(d,{rows,rowIndex,calcMode});
 if(d?.workflow==='storycards')return window.PSY_STORYCARDS.calculator(d,{rows,rowIndex,calcMode});
 if(d?.workflow==='bourdon30')return window.PSY_BOURDON.calculator(d,{rows,rowIndex,calcMode});
 if(d?.workflow==='selwork2026')return window.PSY_SEL_SKILLS.calculator(d,{rows,rowIndex,calcMode});
  if(d?.workflow==='mspss')return window.PSY_MSPSS.calculator(d,{rows,rowIndex,calcMode});
 if(d?.workflow==='gad7')return window.PSY_GAD7.calculator(d,{rows,rowIndex,calcMode});
 if(d?.workflow==='odd4verbal')return window.PSY_ODD4.calculator(d,{rows,rowIndex,calcMode});
 if(d?.workflow==='phq4')return window.PSY_PHQ4.calculator(d,{rows,rowIndex,calcMode});
 if(d?.workflow==='who5')return window.PSY_WHO5.calculator(d,{rows,rowIndex,calcMode});
 if(d?.workflow==='scared41')return window.PSY_SCARED41.calculator(d,{rows,rowIndex,calcMode});
 if(d?.workflow==='phillips58')return window.PSY_PHILLIPS.calculator(d,{rows,rowIndex,calcMode});
 if(d?.workflow==='snap26')return window.PSY_SNAP26.calculator(d,{rows,rowIndex,calcMode});
  if(d?.workflow==='smfq')return window.PSY_SMFQ.calculator(d,{rows,rowIndex,calcMode});
 if(d?.workflow==='luskanova')return window.PSY_LUSKANOVA.calculator(d,{rows,rowIndex,calcMode});
 if(d?.workflow==='fresh06')return window.PSY_NEW_METHODS.calculator(d,{rows,rowIndex,calcMode});
  if(d?.workflow==='diagnostic04')return window.PSY_DIAG04.calculator(d,{rows,rowIndex,calcMode});
  if(d?.workflow==='diagnostic03')return window.PSY_DIAG03.calculator(d,{rows,rowIndex,calcMode});
 if(d?.workflow==='diagnostic')return window.PSY_DIAGNOSTICS.calculator(d,{rows,rowIndex,calcMode});
 if(d?.special)return window.PSY_BATCH02.calculator(d,{rows,rowIndex,calcMode,getScores});
 if(d?.graphic==='dictation')return viewDictationCalculator(d);
 if(!d?.calculator)return '<p>У этой методики нет онлайн-подсчета. Используйте качественное наблюдение и руководство выбранной версии.</p>';
 if(!rows.length) rows=[{name:"",answers:[]}]; if(rowIndex>=rows.length)rowIndex=0;
 const r=rows[rowIndex],count=d.questions.length;
 let head='<div class="calc-mode"><button class="btn '+(calcMode==='one'?'primary':'')+'" data-cmode="one">Один участник</button><button class="btn '+(calcMode==='class'?'primary':'')+'" data-cmode="class">Группа / класс</button></div>';
 if(calcMode==='class')head+='<div class="group-tools"><label>Участник <select id="participantSelect">'+rows.map((x,i)=>'<option value="'+i+'" '+(i===rowIndex?'selected':'')+'>'+(i+1)+'. '+escapeHTML(x.name||'Участник '+(i+1))+'</option>').join('')+'</select></label><label>Имя (необязательно)<input id="participantName" placeholder="Имя или номер" value="'+escapeHTML(r.name)+'"></label><button class="btn" id="addParticipant">Добавить</button></div><div class="privacy-inline">ФИО не отправляются на сервер и не сохраняются автоматически. При закрытии страницы несохраненные результаты будут потеряны.</div>';
 else head+='<div class="privacy-inline">Подсчет выполняется в браузере. Ответы не отправляются на сервер и не сохраняются между сеансами.</div>';
 const answered=r.answers.filter(x=>x!==''&&x!=null).length;
 let qhtml='<div class="answer-progress"><b>'+answered+' из '+count+'</b><span>Заполнено</span><button class="btn btn-small" id="jumpMissing">К пропуску</button></div><div class="answer-progress-track"><span style="width:'+(100*answered/count)+'%"></span></div><div class="answer-grid">'+d.questions.map((q,i)=>'<label class="answer-card '+(r.answers[i]==null||r.answers[i]===''?'missing':'done')+'" data-q="'+i+'"><strong>'+(i+1)+'. '+escapeHTML(q)+'</strong><input class="answer-input" type="text" inputmode="numeric" maxlength="1" aria-label="Ответ на вопрос '+(i+1)+'" data-n="'+i+'" value="'+escapeHTML(r.answers[i]??'')+'" placeholder="0-'+(d.options.length-1)+'"></label>').join('')+'</div>';
 const result=getScores(d,r.answers);
 let results='<div class="score-section" id="scoreSection"><h3>Результат</h3>';
 if(!result)results+='<p>Заполни все ответы, чтобы увидеть баллы. Незаполненные поля подсвечены.</p>';
 else{let pct=100*result.raw/result.max;results+='<div class="score-bar-line"><b>'+result.raw+' из '+result.max+'</b><div class="visual-scale"><span style="width:'+pct+'%"></span></div><p>'+escapeHTML(result.caption)+(result.index==null?'':' · '+result.index+' из 100')+'</p></div><div class="notice">'+escapeHTML(d.interpret)+'</div>';}
 results+='</div>';
 if(calcMode==='class'){
 results+='<div class="class-actions"><button class="btn primary" id="nextParticipant">Следующий участник</button><button class="btn" id="exportGroup">Скачать CSV для Excel</button></div><h3>Результаты группы</h3><div class="results-table"><table><thead><tr><th>Участник</th><th>Сумма</th>'+(d.options.length===6?'<th>Индекс</th>':'')+'</tr></thead><tbody>'+rows.map((x,i)=>{const z=getScores(d,x.answers);return '<tr><td>'+escapeHTML(x.name||'Участник '+(i+1))+'</td><td>'+(z?z.raw:'–')+'</td>'+(d.options.length===6?'<td>'+(z?z.index:'–')+'</td>':'')+'</tr>'}).join('')+'</tbody></table></div>';
 }
 return head+'<div class="notice">Ответы вводятся цифрами от 0 до '+(d.options.length-1)+'. После ввода курсор переходит к следующему полю.</div>'+qhtml+results+'<div class="class-actions"><button class="btn" id="resetParticipant">Сбросить ответы участника</button></div>';
}
function bindControls(){
 if(DETAILS[methodNow?.name]?.workflow==='semester2026'&&!window.PSY_MATCH_MSPSS?.supports(DETAILS[methodNow.name]))window.PSY_SEMESTER_2026.bind(DETAILS[methodNow.name],{rows,rowIndex,calcMode,rerender:()=>setTab('score')});
 if(DETAILS[methodNow?.name]?.workflow==='verifiedSix')window.PSY_REQUESTED_SIX.bind(DETAILS[methodNow.name],{rows,rowIndex,calcMode});
 if(DETAILS[methodNow?.name]?.workflow==='specialToolkit'){window.PSY_SPECIAL_TOOLKIT.bind(DETAILS[methodNow.name]);return;}
 if(DETAILS[methodNow?.name]?.workflow==='specialSheet'){window.PSY_SPECIAL.bind(DETAILS[methodNow.name]);return;}
 if(DETAILS[methodNow?.name]?.workflow==='preschoolSheet'){window.PSY_PRESCHOOL.bind(DETAILS[methodNow.name]);return;}
 if(DETAILS[methodNow.name]?.workflow==='simpleAnalogies12')window.PSY_ANALOGIES.bind(DETAILS[methodNow.name],{rows,rowIndex,calcMode,
 onSelect:i=>{rowIndex=i;modeIndices.class=i;setTab('score');},
 onBulkAdd:names=>{
   if(rows.length===1&&!rows[0].name?.trim()&&!window.PSY_ANALOGIES.count(rows[0].answers))rows.splice(0,1);
   let first=-1;
   for(const name of names)if(!rows.some(r=>r.name?.trim().toLocaleLowerCase('ru')===name.trim().toLocaleLowerCase('ru'))){if(first<0)first=rows.length;rows.push({name:name.trim(),...window.PSY_SCHOOL_ROSTER.fields(name.trim()),answers:[]});}
   if(!rows.length)rows.push({name:'',answers:[]});
   rowIndex=first>=0?first:Math.max(0,rows.length-1);modeIndices.class=rowIndex;setTab('score');
 },
 onSort:names=>{
   if(names?.length){if(rows.length===1&&!rows[0].name?.trim()&&!window.PSY_ANALOGIES.count(rows[0].answers))rows.splice(0,1);
     for(const name of names)if(name&&!rows.some(r=>r.name?.trim().toLocaleLowerCase('ru')===name.trim().toLocaleLowerCase('ru')))rows.push({name:name.trim(),...window.PSY_SCHOOL_ROSTER.fields(name.trim()),answers:[]});}
   if(!rows.length)rows.push({name:'',answers:[]});
   const current=rows[rowIndex];rows.sort((a,b)=>(a.name||'').localeCompare(b.name||'','ru',{sensitivity:'base'}));
   rowIndex=names?.length?0:Math.max(0,rows.indexOf(current));modeIndices.class=rowIndex;setTab('score');
 },
 onDelete:i=>{rows.splice(i,1);if(!rows.length)rows.push({name:'',answers:[]});rowIndex=Math.min(rowIndex,rows.length-1);modeIndices.class=rowIndex;setTab('score');},
 onDeleteAll:()=>{rows.splice(0,rows.length,{name:'',answers:[]});rowIndex=0;modeIndices.class=0;setTab('score');},
 onNext:()=>{if(rowIndex>=rows.length-1)return;rowIndex++;modeIndices.class=rowIndex;setTab('score');}
});
 if(DETAILS[methodNow.name]?.workflow==='pairedAssoc20')window.PSY_PAIRED_ASSOC.bind(DETAILS[methodNow.name],{rows,rowIndex,calcMode});
 if(DETAILS[methodNow.name]?.workflow==='digitSpanPsy')window.PSY_DIGIT_SPAN.bind(DETAILS[methodNow.name],{rows,rowIndex,calcMode});
 if(DETAILS[methodNow.name]?.workflow==='dynamicPraxisLuria')window.PSY_DYNAMIC_PRAXIS.bind(DETAILS[methodNow.name],{rows,rowIndex,calcMode});
 if(DETAILS[methodNow.name]?.workflow==='colorRelations8')window.PSY_COLOR_RELATIONS.bind(DETAILS[methodNow.name],{rows,rowIndex,calcMode});
 if(DETAILS[methodNow.name]?.workflow==='independentLiving12')window.PSY_INDEPENDENT_LIVING.bind(DETAILS[methodNow.name],{rows,rowIndex,calcMode});
 if(DETAILS[methodNow.name]?.workflow==='motivationInterview')window.PSY_MOTIVATION_INTERVIEW.bind(DETAILS[methodNow.name],{rows,rowIndex,calcMode});
 if(DETAILS[methodNow.name]?.workflow==='schoolAdaptObserve')window.PSY_SCHOOL_ADAPT.bind(DETAILS[methodNow.name],{rows,rowIndex,calcMode});
 const d=DETAILS[methodNow.name];
 if(window.PSY_MATCH_MSPSS?.supports(d)){
  const go=(i,focusMode=null)=>{
   if(!Number.isInteger(i)||i<0||i>=rows.length)return;
   nextStudentFocusMode=focusMode;
   rowIndex=i;modeIndices.class=i;setTab('score');
  };
  const addNames=names=>{
   if(!names?.length)return;
   const grade=(d.id==='cdi-27'||window.PSY_SCHOOL_711_UI?.supports(d))?rows.find(x=>Number(x.schoolGrade)>=1&&Number(x.schoolGrade)<=11)?.schoolGrade:null;
   const cdiFormat=d.id==="cdi-27"?rows.find(x=>["score","position","letter"].includes(x.cdiInputMode))?.cdiInputMode:null;
   const razFormat=d.id==="razuvaeva-osr29"?rows.find(x=>x.razuvaevaKey==="method-six")?.razuvaevaKey:null;
   if(rows.length===1&&!rows[0].name?.trim()&&!window.PSY_MATCH_MSPSS.done(d,rows[0].answers))rows.splice(0,1);
   let first=-1;
   for(const name of names){
    const trimmed=String(name).trim();if(!trimmed)continue;
    if(!rows.some(x=>x.name?.trim().toLocaleLowerCase('ru')===trimmed.toLocaleLowerCase('ru'))){
     if(first<0)first=rows.length;
     rows.push({name:trimmed,...window.PSY_SCHOOL_ROSTER.fields(trimmed),answers:[],attendance:"present",...(grade?{schoolGrade:Number(grade),ageYears:Number(grade)+6,ageManual:false}:{} ),...(cdiFormat?{cdiInputMode:cdiFormat,cdiInputModeInherited:true}:{}),...(razFormat?{razuvaevaKey:razFormat}:{})});
    }
   }
   if(!rows.length)rows.push({name:"",answers:[]});
   return first;
  };
  const bindMatched=d.id==="lazarus-wcq50"&&window.PSY_SCHOOL_711_UI?.mountWCQInputMode&&window.PSY_SCHOOL_711_UI?.bind
   ?window.PSY_SCHOOL_711_UI.bind:window.PSY_MATCH_MSPSS.bind;
  bindMatched(d,{
   rows,rowIndex,calcMode,tab:tabNow,
   onRender:()=>setTab('score'),
   onSelect:i=>{rows.genderNote="";go(i);},
   onGenderAssigned:button=>{
    // Keep the pupil, the control and its screen position, even on a long list.
    const before=button.getBoundingClientRect().top;
    const field=button.hasAttribute("data-cp-sex")?"data-cp-sex":"data-711-sex";
    const side=document.querySelector(".psy-mspss-person-list")?.scrollTop||0;
    rows.genderNote="";
    setTab("score");
    const host=$("#modalBody"),fresh=host.querySelector("["+field+'="'+rows[rowIndex].sex+'"]');
    if(fresh){
     host.scrollTop+=fresh.getBoundingClientRect().top-before;
     fresh.focus({preventScroll:true});
    }
    const list=host.querySelector(".psy-mspss-person-list");if(list)list.scrollTop=side;
    markAssessmentEdited();
   },
   onBulkAdd:names=>{const first=addNames(names);go(first>=0?first:Math.min(rowIndex,rows.length-1));},
   onSort:names=>{
    const first=addNames(names),current=first>=0?rows[first]:rows[rowIndex];
    rows.sort((a,b)=>(a.name||"").localeCompare(b.name||"","ru",{sensitivity:"base"}));
    go(Math.max(0,rows.indexOf(current)));
   },
   onDelete:i=>{
    rows.splice(i,1);if(!rows.length)rows.push({name:"",answers:[]});
    go(Math.max(0,Math.min(rowIndex>i?rowIndex-1:rowIndex,rows.length-1)));
   },
   onDeleteAll:()=>{rows.splice(0,rows.length,{name:"",answers:[]});go(0);},
   onNext:()=>{
    if(d.workflow==="phillips58"||window.PSY_SCHOOL_711_UI?.supports(d)){
     for(let step=1;step<rows.length;step++){const i=(rowIndex+step)%rows.length;if(rows[i].attendance!=="absent"){go(i);return;}}
     return;
    }
    let next=rowIndex+1;
    while(next<rows.length&&rows[next].attendance==="absent")next++;
    if(next<rows.length)go(next);
   },
   onAbsentNext:()=>{
    if(d.workflow==="phillips58"||window.PSY_SCHOOL_711_UI?.supports(d)){
     for(let step=1;step<rows.length;step++){const i=(rowIndex+step)%rows.length;if(rows[i].attendance!=="absent"){go(i);return;}}
     setTab('score');return;
    }
    let next=rowIndex+1;
    while(next<rows.length&&rows[next].attendance==="absent")next++;
    if(next<rows.length)go(next);else setTab('score');
   }
  });
 }
 if(d?.workflow==='objectClass16')window.PSY_OBJECT_CLASSIFY.bind(d,{rows,rowIndex,calcMode});
 if(d?.workflow==='schoolDrawingL')window.PSY_SCHOOL_DRAWING.bind(d,{rows,rowIndex,calcMode});
 if(d?.workflow==='cormanFamily')window.PSY_CORMAN.bind(d,{rows,rowIndex,calcMode});
 if(d?.workflow==='kfdBurns72')window.PSY_KFD.bind(d,{rows,rowIndex,calcMode});
 if(d?.workflow==='luria10x5')window.PSY_LURIA.bind(d,{rows,rowIndex,calcMode,onChange:updateLuriaFooter});
 if(d?.workflow==='familySocio110')window.PSY_FAMILY_SOCIO.bind(d,{rows,rowIndex,calcMode});
 if(d?.workflow==='schulte5')window.PSY_SCHULTE.bind(d,{rows,rowIndex,calcMode,
   onSelect:i=>{rowIndex=i;modeIndices.class=i;setTab('score');},
   onBulkAdd:names=>{
    if(rows.length===1&&!rows[0].name?.trim()&&!window.PSY_SCHULTE.done(rows[0].answers))rows.splice(0,1);
    let first=-1;
    for(const name of names){
     if(!rows.some(x=>x.name?.trim().toLocaleLowerCase('ru')===name.trim().toLocaleLowerCase('ru'))){
      if(first<0)first=rows.length;
      rows.push({name:name.trim(),...window.PSY_SCHOOL_ROSTER.fields(name.trim()),answers:[]});
     }
    }
    if(!rows.length)rows.push({name:'',answers:[]});
    rowIndex=first>=0?first:Math.max(0,rows.length-1);
    modeIndices.class=rowIndex;setTab('score');
   },
   onSort:names=>{
    if(names?.length){
     if(rows.length===1&&!rows[0].name?.trim()&&!window.PSY_SCHULTE.done(rows[0].answers))rows.splice(0,1);
     for(const name of names)if(!rows.some(x=>x.name?.trim().toLocaleLowerCase('ru')===name.trim().toLocaleLowerCase('ru')))rows.push({name:name.trim(),...window.PSY_SCHOOL_ROSTER.fields(name.trim()),answers:[]});
    }
    if(!rows.length)rows.push({name:'',answers:[]});
    const current=rows[rowIndex];
    rows.sort((a,b)=>(a.name||'').localeCompare(b.name||'','ru',{sensitivity:'base'}));
    rowIndex=names?.length?0:Math.max(0,rows.indexOf(current));
    modeIndices.class=rowIndex;setTab('score');
   },
   onDelete:i=>{
    rows.splice(i,1);if(!rows.length)rows.push({name:'',answers:[]});
    rowIndex=Math.max(0,Math.min(rowIndex>i?rowIndex-1:rowIndex,rows.length-1));
    modeIndices.class=rowIndex;setTab('score');
   },
   onDeleteAll:()=>{rows.splice(0,rows.length,{name:'',answers:[]});rowIndex=0;modeIndices.class=0;setTab('score');},
   onNext:()=>{if(rowIndex>=rows.length-1)return;rowIndex++;modeIndices.class=rowIndex;setTab('score');}
  });
 if(d?.workflow==='williamsCapB50'||d?.workflow==='schoolScales')
  (d.workflow==='schoolScales'?window.PSY_SCHOOL_SCALES:window.PSY_CAPB).bind(d,{rows,rowIndex,calcMode,onSave:saveCurrentAssessment,onBulkAdd:names=>{
  const normalized=x=>String(x||"").trim().toLocaleLowerCase("ru");
  let first=-1;
  for(const name of names){const value=String(name||"").trim().slice(0,120);if(!value||rows.some(r=>normalized(r.name)===normalized(value))||rows.length>=300)continue;
   let ix=rows.findIndex(r=>!r.pupilId&&!r.name?.trim()&&!r.answers?.some(v=>v!==null&&v!==undefined&&v!==""));
   if(ix<0){rows.push({name:value,...window.PSY_SCHOOL_ROSTER.fields(value),answers:[]});ix=rows.length-1}else Object.assign(rows[ix],{name:value},window.PSY_SCHOOL_ROSTER.fields(value));
   if(first<0)first=ix;
  }
  if(first>=0){rowIndex=first;modeIndices.class=first;setTab("score");window.dispatchEvent(new Event("psy-assessment-dirty"))}
 }});
 if(d?.workflow==='ladder7')window.PSY_LADDER.bind(d,{rows,rowIndex,calcMode});
 if(d?.workflow==='dembo7')window.PSY_DEMBO.bind(d,{rows,rowIndex,calcMode});
 if(d?.workflow==='elkonin4')window.PSY_ELKONIN.bind(d,{rows,rowIndex,calcMode});
 if(d?.workflow==='storycards')window.PSY_STORYCARDS.bind(d,{rows,rowIndex,calcMode});
 if(d?.workflow==='bourdon30')window.PSY_BOURDON.bind(d,{rows,rowIndex,calcMode});
 if(d?.workflow==='selwork2026')window.PSY_SEL_SKILLS.bind(d,{rows,rowIndex,calcMode});
  if(d?.workflow==='mspss')window.PSY_MSPSS.bind(d,{rows,rowIndex,calcMode,
    onSelect:i=>{rowIndex=i;modeIndices.class=i;setTab('score');document.querySelector('input[data-mspss="0"]')?.focus();},
    onBulkAdd:names=>{
      if(!names?.length)return;
      if(rows.length===1&&!rows[0].name?.trim()&&!window.PSY_MSPSS.done(rows[0].answers))rows.splice(0,1);
      let first=-1;
      for(const name of names){
       if(!rows.some(x=>x.name?.trim().toLocaleLowerCase('ru')===name.trim().toLocaleLowerCase('ru'))){if(first<0)first=rows.length;rows.push({name:name.trim(),...window.PSY_SCHOOL_ROSTER.fields(name.trim()),answers:[]});}
      }
      if(!rows.length)rows.push({name:'',answers:[]});
      rowIndex=first>=0?first:Math.max(0,rows.length-1);modeIndices.class=rowIndex;setTab('score');
    },
    onSort:names=>{
      if(names?.length){
       if(rows.length===1&&!rows[0].name?.trim()&&!window.PSY_MSPSS.done(rows[0].answers))rows.splice(0,1);
       for(const name of names){if(!rows.some(x=>x.name?.trim().toLocaleLowerCase('ru')===name.trim().toLocaleLowerCase('ru')))rows.push({name:name.trim(),...window.PSY_SCHOOL_ROSTER.fields(name.trim()),answers:[]});}
      }
      if(!rows.length)rows.push({name:'',answers:[]});
      const current=rows[rowIndex];
      rows.sort((a,b)=>(a.name||'').localeCompare(b.name||'','ru',{sensitivity:'base'}));
      rowIndex=names?.length?0:Math.max(0,rows.indexOf(current));modeIndices.class=rowIndex;setTab('score');
    },
    onDelete:i=>{
      rows.splice(i,1);
      if(!rows.length)rows.push({name:'',answers:[]});
      rowIndex=Math.max(0,Math.min(rowIndex>i?rowIndex-1:rowIndex,rows.length-1));
      modeIndices.class=rowIndex;setTab('score');
    },
    onDeleteAll:()=>{rows.splice(0,rows.length,{name:'',answers:[]});rowIndex=0;modeIndices.class=0;setTab('score');},
    onNext:()=>{if(rowIndex>=rows.length-1)return;rowIndex++;modeIndices.class=rowIndex;setTab('score');document.querySelector('input[data-mspss="0"]')?.focus();}
  });
  if(d?.workflow==='smfq')window.PSY_SMFQ.bind(d,{rows,rowIndex,calcMode});
 if(d?.workflow==='luskanova')window.PSY_LUSKANOVA.bind(d,{rows,rowIndex,calcMode});
 if(d?.workflow==='fresh06')window.PSY_NEW_METHODS.bind(d,{rows,rowIndex,calcMode,onSave:saveCurrentAssessment,
   onSelect:i=>{
    if(!Number.isInteger(i)||i<0||i>=rows.length)return;
    rowIndex=i;modeIndices.class=i;setTab('score');
   },
   onBulkAdd:names=>{
    const oldQuestions=rows.find(r=>Array.isArray(r.socioQuestions))?.socioQuestions;
    const oldVariant=rows.find(r=>r?.socioVariant)?.socioVariant;
    if(rows.length===1&&!rows[0].name?.trim()&&!rows[0].socioChoices?.some(x=>x?.some(Boolean)))rows.splice(0,1);
    let first=-1;
    const known=new Set(rows.map(r=>String(r.name||'').trim().toLocaleLowerCase('ru')));
    for(const name of names){
     const value=String(name||'').trim().slice(0,120),key=value.toLocaleLowerCase('ru');
     if(!value||known.has(key))continue;
     known.add(key);
     if(first<0)first=rows.length;
     rows.push({name:value,...window.PSY_SCHOOL_ROSTER.fields(value),answers:[],...(oldQuestions?{socioQuestions:oldQuestions.slice()}:{} ),
      ...(oldVariant?{socioVariant:oldVariant}:{})});
    }
    if(!rows.length)rows.push({name:'',answers:[]});
    rowIndex=first>=0?first:Math.min(rowIndex,rows.length-1);
    modeIndices.class=rowIndex;setTab('score');
   },
   onNext:()=>{
    const kind=DETAILS[methodNow.name]?.methodType;
    const eligible=r=>r.name?.trim()&&(
     kind==='sociometry'?!r.socioAbsent:kind==='bullying-sociometry'?!r.bullyAbsent:true);
    const next=rows.findIndex((r,i)=>i>rowIndex&&eligible(r));
    const first=rows.findIndex(eligible);
    if(next<0&&first<0)return;
    rowIndex=next<0?first:next;modeIndices.class=rowIndex;setTab('score');
   }
  });
  if(d?.workflow==='diagnostic04')window.PSY_DIAG04.bind(d,{rows,rowIndex,calcMode});
  if(d?.workflow==='diagnostic03')window.PSY_DIAG03.bind(d,{rows,rowIndex,calcMode},()=>setTab('score'));
 if(d?.workflow==='diagnostic')window.PSY_DIAGNOSTICS.bind(d,{rows,rowIndex,calcMode});
 if(d?.special)window.PSY_BATCH02.bind(d,{rows,rowIndex,calcMode,getScores});
 document.querySelectorAll('.dict-score-select').forEach(el=>el.addEventListener('change',()=>{rows[rowIndex].answers[+el.dataset.dictN]=el.value;setTab('score')}));

 document.querySelectorAll('[data-cmode]').forEach(b=>b.onclick=()=>{
 modeSnapshots[calcMode]=rows;modeIndices[calcMode]=rowIndex;
 const nextMode=b.dataset.cmode;
 if(nextMode===calcMode)return;
 const carriedSociometryVariant=window.PSY_SOCIO_VARIANTS?.name===methodNow.name
  ?window.PSY_SOCIO_VARIANTS.getVariant():null;
 socStoreActive();
 savedModeRecords[calcMode]={...savedModeRecords[calcMode],id:activeSavedAssessmentId,title:activeSavedAssessmentTitle};
 window.PSY_DRAFTS?.flush?.();calcMode=nextMode;rows=modeSnapshots[calcMode];rowIndex=modeIndices[calcMode]||0;
 if(carriedSociometryVariant){
  if(calcMode==="class"&&socioBanks[socioActive]){
   rows=socioBanks[socioActive].rows;rowIndex=socioBanks[socioActive].index;
  }
  window.PSY_SOCIO_VARIANTS.setVariant(carriedSociometryVariant,rows);
 }
 activeSavedAssessmentId=savedModeRecords[calcMode]?.id||null;
 activeSavedAssessmentTitle=savedModeRecords[calcMode]?.title||"";
 setTab("score");
});
 $("#participantSelect")?.addEventListener('change',e=>{rowIndex=+e.target.value;setTab("score")});
 $("#participantName")?.addEventListener('input',e=>{rows[rowIndex].name=e.target.value;const sel=$("#participantSelect");sel.options[rowIndex].text=(rowIndex+1)+'. '+(e.target.value||'Участник '+(rowIndex+1))});
 $("#addParticipant")?.addEventListener('click',()=>{rows.push({name:"",answers:[]});rowIndex=rows.length-1;setTab("score")});
 document.querySelectorAll('.answer-input').forEach(inp=>{inp.addEventListener('input',e=>{
   let val=e.target.value.replace(/[^0-9]/g,'');
   if(val!==''&&Number(val)>=d.options.length)val='';
   e.target.value=val;rows[rowIndex].answers[+inp.dataset.n]=val;
   const inputs=[...document.querySelectorAll('.answer-input')];if(val&&+inp.dataset.n<inputs.length-1)inputs[+inp.dataset.n+1].focus();
   // Update live outcome without recreating input focus.
   const all=rows[rowIndex].answers,n=d.questions.length;const done=all.filter(x=>x!==''&&x!=null).length;
   const ap=$('.answer-progress b'),progress=$('.answer-progress-track span');if(ap)ap.textContent=done+' из '+n;if(progress)progress.style.width=(100*done/n)+'%';
   inp.closest('.answer-card')?.classList.toggle('missing',!val);
   const rr=getScores(d,all),sec=$('#scoreSection'); if(sec)sec.innerHTML=rr?'<h3>Результат</h3><div class="score-bar-line"><b>'+rr.raw+' из '+rr.max+'</b><div class="visual-scale"><span style="width:'+(100*rr.raw/rr.max)+'%"></span></div><p>'+escapeHTML(rr.caption)+(rr.index==null?'':' · '+rr.index+' из 100')+'</p></div><div class="notice">'+escapeHTML(d.interpret)+'</div>':'<h3>Результат</h3><p>Заполни все ответы, чтобы увидеть баллы.</p>';
   if(calcMode==='class') updateGroupTable(d);
 })});
 $("#jumpMissing")?.addEventListener('click',()=>{let input=[...document.querySelectorAll('.answer-input')].find(x=>!x.value);(input||document.querySelector('.answer-input'))?.focus()});
 $("#nextParticipant")?.addEventListener('click',()=>{if(rowIndex>=rows.length-1)rows.push({name:"",answers:[]});rowIndex++;setTab("score");$('.answer-input')?.focus()});
 $("#resetParticipant")?.addEventListener('click',()=>{if(confirm('Очистить ответы выбранного участника?')){const current=rows[rowIndex];current.answers=[];if(d.workflow==='storycards')current.storyDetails=[{},{}];if(d.workflow==='ladder7')current.ladderNotes={};if(d.workflow==='familySocio110')current.socioNotes={};if(d.workflow==='luria10x5')current.luriaNotes=[];if(d.workflow==='kfdBurns72')current.kfdNotes={};if(d.workflow==='cormanFamily')current.cormanNotes={};if(d.workflow==='schoolDrawingL')current.schoolDrawingNotes={};if(d.workflow==='objectClass16')current.objectClassNotes={};if(d.workflow==='diagnostic03'&&d.diagnosticType==='vanderbilt'){current.answerSets ||= {};current.answerSets[current.variant||'parent']=current.answers;}setTab('score')}});
 $("#exportGroup")?.addEventListener('click',()=>exportGroup(d));
}
function updateGroupTable(d){
 const table=$('.results-table tbody');if(!table)return;
 if(d.graphic==='dictation'){table.innerHTML=rows.map((x,i)=>{const z=getScores(d,x.answers);return '<tr><td>'+escapeHTML(x.name||'Участник '+(i+1))+'</td><td>'+(z?z.raw:'–')+'</td></tr>'}).join('');return;}

 table.innerHTML=rows.map((x,i)=>{const z=getScores(d,x.answers);return '<tr><td>'+escapeHTML(x.name||'Участник '+(i+1))+'</td><td>'+(z?z.raw:'–')+'</td>'+(d.options.length===6?'<td>'+(z?z.index:'–')+'</td>':'')+'</tr>'}).join('');
}
function exportGroup(d){
 if(d.workflow==='diagnostic03'){window.PSY_DIAG03.download(window.PSY_DIAG03.csv(d,rows),(d.diagnosticType==='rses'?'RSES':'Vanderbilt')+'_класс.csv','text/csv;charset=utf-8');return;}
 if(d.workflow==='diagnostic'){window.PSY_DIAGNOSTICS.download(window.PSY_DIAGNOSTICS.csv(d,rows),(d.scales?'SCARED':'WHO5')+'_класс.csv','text/csv;charset=utf-8');return;}
 if(d.special)return window.PSY_BATCH02.exportGroup(d,rows);
 const safe=s=>{let x=String(s||'');if(/^[\s]*[=+\-@]/.test(x))x="'"+x;return '"'+x.replace(/"/g,'""')+'"'};
 if(d.graphic==='dictation'){
  const head=['Участник','Узор 2 диктовка','Узор 2 самостоятельно','Узор 3 диктовка','Узор 3 самостоятельно','Узор 4 диктовка','Узор 4 самостоятельно','Итог /16'];
  const data=[head,...rows.map((x,i)=>[x.name||'Участник '+(i+1),...Array.from({length:6},(_,k)=>x.answers[k]??''),getScores(d,x.answers)?.raw??''])];
  const blob=new Blob(['\uFEFF'+data.map(row=>row.map(safe).join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'});
  const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='Метолария_Графический_диктант.csv';a.click();URL.revokeObjectURL(url);return;
 }
 let data=[['Участник','Сырая сумма',...(d.options.length===6?['Индекс']:[])]];
 rows.forEach((r,i)=>{let z=getScores(d,r.answers);data.push([r.name||'Участник '+(i+1),z?.raw??'',...(d.options.length===6?[z?.index??'']:[])])});
 const csv='\uFEFF'+data.map(row=>row.map(safe).join(';')).join('\r\n');
 const blob=new Blob([csv],{type:'text/csv;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='Метолария_результаты.csv';a.click();URL.revokeObjectURL(url);
}
function makePrintPage(d,blank,combined=false){
 if(d?.workflow==='semester2026')return window.PSY_SEMESTER_2026.printPage(d,blank,combined);
 if(d?.workflow==='verifiedSix')return window.PSY_REQUESTED_SIX.printPage(d,blank,combined,rows[rowIndex]);
 const css='@page{size:A4 portrait;margin:15mm}*{box-sizing:border-box}body{font:11pt/1.45 Arial,sans-serif;color:#233a2f}h1{font-size:19pt;margin:0 0 9px}h2{font-size:13pt;margin:20px 0 7px}p{margin:8px 0}table{border-collapse:collapse;width:100%;table-layout:fixed}td,th{border:1px solid #8da998;padding:7px;vertical-align:top;font-size:9pt;overflow-wrap:anywhere}tr{break-inside:avoid}svg{max-width:100%;height:auto}.drawing-space{min-height:500px;border:1px solid #9eb9a7}.print-student{break-before:page;page-break-before:always}.print-note{font-size:9pt;color:#526b5d}button,.actions,.toolbar,.print-links{display:none!important}';
 const head='<html lang="ru"><head><meta charset="utf-8"><title>'+escapeHTML(methodNow?.name||'Материалы специалиста')+'</title><style>'+css+'</style></head><body>';
 const instruction=String(d.instructions||'');
 const guide='<article><h1>'+escapeHTML(methodNow?.name||'Методика')+'</h1>'+
  '<p>'+escapeHTML(d.author||'')+'</p>'+
  (d.age?'<p>Возраст: '+escapeHTML(d.age)+'</p>':'')+
  (d.goal?'<h2>Цель</h2><p>'+escapeHTML(d.goal)+'</p>':'')+
  (instruction?'<h2>Инструкция</h2><p>'+escapeHTML(instruction)+'</p>':'')+
  (d.scoring?'<h2>Правила регистрации и подсчета</h2><p>'+escapeHTML(d.scoring)+'</p>':'')+
  (d.interpret?'<h2>Интерпретация и ограничения</h2><p>'+escapeHTML(d.interpret)+'</p>':'')+
  '<p class="print-note">Предъявляемые стимульные материалы в самостоятельное руководство не включены.</p></article>';
 const blankHtml='<section class="print-student">'+materials(methodNow,true)+'</section>';
 return head+(blank?blankHtml:guide)+(combined?blankHtml:'')+'</body></html>';
}
function printMaterial(blank){
 if(DETAILS[methodNow?.name]?.workflow==='luscherHub'){window.PSY_LUSCHER_PORTFOLIO.print(blank);return;}
 if(DETAILS[methodNow?.name]?.workflow==='orekhovaHouses8'){window.PSY_OREKHOVA_PORTFOLIO.print(blank);return;}
 if(DETAILS[methodNow?.name]?.workflow==='specialToolkit'){window.PSY_SPECIAL_TOOLKIT.print(DETAILS[methodNow.name],blank);return;}
 if(DETAILS[methodNow?.name]?.workflow==='specialSheet'){window.PSY_SPECIAL.print(DETAILS[methodNow.name],blank);return;}
 if(DETAILS[methodNow?.name]?.workflow==='preschoolSheet'){window.PSY_PRESCHOOL.print(DETAILS[methodNow.name],blank);return;}
 const d=DETAILS[methodNow?.name];if(!d)return;
 if(d.workflow==="phillips58"){
  const kind=blank==="combined"?"combined":blank===true||blank==="blank"?"blank":"guide";
  window.open("phillips-print.html?kind="+kind,"_blank","noopener,noreferrer");
  return;
 }
 if(['colorRelations8','digitSpanPsy','dynamicPraxisLuria','simpleAnalogies12','pairedAssoc20'].includes(d.workflow)){window.open(blank?d.answerFile:d.guideFile,'_blank','noopener');return;}
 const html=makePrintPage(d,blank===true||blank==='blank',blank==='combined');
 let f=document.getElementById('psyPrint');if(f)f.remove();
 f=document.createElement('iframe');f.id='psyPrint';f.title='Печать материала';f.style='position:fixed;right:0;bottom:0;width:0;height:0;border:0';document.body.appendChild(f);
 f.onload=()=>{try{f.contentWindow.focus();f.contentWindow.print()}catch(e){alert('В этом браузере печать недоступна.')}};
 f.contentDocument.open();f.contentDocument.write(html);f.contentDocument.close();
}
function saveMethodHTML(){
 const d=DETAILS[methodNow?.name];if(!d)return;
 if(['colorRelations8','digitSpanPsy','dynamicPraxisLuria','simpleAnalogies12','pairedAssoc20'].includes(d.workflow)){window.open(d.guideFile,'_blank','noopener');return;}
 const data='<!doctype html>'+makePrintPage(d,false),url=URL.createObjectURL(new Blob([data],{type:'text/html;charset=utf-8'}));
 const a=document.createElement('a');a.href=url;a.download=methodNow.name.replace(/[\\/:*?"<>|]+/g,'_')+'.html';a.click();URL.revokeObjectURL(url);
}
function openMethod(m){
 if(!m)return;
 if(window.PSY_READINESS&&!window.PSY_READINESS.canOpen(m))return false;
 if(window.PSY_PMPK_SOURCED?.has?.(m.name)){window.PSY_PMPK_SOURCED.open(m.name);if(state.view==="school"&&window.PSY_CATALOG.includes(m))window.PSY_SCHOOL_PAGES?.special?.(m);return;}
 if(window.PSY_PMPK_PIERON?.has?.(m.name)){window.PSY_PMPK_PIERON.open();if(state.view==="school"&&window.PSY_CATALOG.includes(m))window.PSY_SCHOOL_PAGES?.special?.(m);return;}
 if(window.PSY_PMPK_OBJECT56?.catalog?.some(x=>x.title===m.name)){const item=window.PSY_PMPK_OBJECT56.catalog.find(x=>x.title===m.name);window.PSY_PMPK_OBJECT56.open(item.object56Id);return;}
 if(window.PSY_PMPK_IVANOVA?.has?.(m.name)){window.PSY_PMPK_IVANOVA.open();if(state.view==="school"&&window.PSY_CATALOG.includes(m))window.PSY_SCHOOL_PAGES?.special?.(m);return;}
 if(window.PSY_PMPK_PROVERBS?.has?.(m.name)){window.PSY_PMPK_PROVERBS.open();if(state.view==="school"&&window.PSY_CATALOG.includes(m))window.PSY_SCHOOL_PAGES?.special?.(m);return;}
 if(methodNow?.name){socStoreActive();window.PSY_DRAFTS?.flush?.();methodSessions[methodNow.name]={rows,modeSnapshots,modeIndices,calcMode,rowIndex,savedModeRecords,socioBanks,socioActive}};
 methodNow=m;tabNow='overview';activeSavedAssessmentId=null;activeSavedAssessmentTitle='';
 // Public copy editor references a stable ID; the user-facing name may change.
 window.PSY_ACTIVE_METHOD_ID=m.id;
 window.PSY_REFRESH_METHOD_OVERVIEW=()=>{if(methodNow&&tabNow==="overview")setTab("overview");};
 const saved=methodSessions[m.name];
 calcMode=saved?.calcMode||'one';
 modeSnapshots=saved?.modeSnapshots||{one:[{name:"",answers:[]}],class:[{name:"",answers:[]}]};
 modeIndices=saved?.modeIndices||{one:0,class:0};
 rows=saved?.rows||modeSnapshots[calcMode];rowIndex=saved?.rowIndex||0;
 savedModeRecords=saved?.savedModeRecords||{one:{id:null,title:"",baseline:null},class:{id:null,title:"",baseline:null}};
 if(DETAILS[m.name]?.methodType==="sociometry")socRestore(saved?.socioBanks?{active:saved.socioActive,banks:saved.socioBanks}:null);
 else {socioBanks={};socioActive="positive6";}
 activeSavedAssessmentId=savedModeRecords[calcMode]?.id||null;
 activeSavedAssessmentTitle=savedModeRecords[calcMode]?.title||"";
 const d=DETAILS[m.name];const displayTitle=window.PSY_SCHOOL_CARDS?.compose?.(m,d,window.PSY_PORTFOLIO_EDITS?.[m.name]||{},window.PSY_GUIDE_STANDARD)?.title||m.name;$('#modalTitle').textContent=window.PSY_CONTENT_OVERRIDES?.display?.(m,'name',displayTitle)||displayTitle;$('#modalAuthor').textContent='';
 $('#modalBody').innerHTML='';
 const header=$('#modal').querySelector('.modalhead');
 let old=$('#methodTabs');if(old)old.remove();
 $('#modal').classList.toggle('school-scale',d?.workflow==='schoolScales');
 $('#modal').classList.toggle('psy-six-current',d?.workflow==='verifiedSix');
 const preschoolPilot=d?.workflow==='preschoolSheet';
 const specialPilot=d?.workflow==='specialSheet'||d?.workflow==='specialToolkit';
 $('#modal').classList.toggle('psy-preschool-current',preschoolPilot);
 $('#modal').classList.toggle('psy-special-current',specialPilot);
 const mspssPilot=d?.workflow==='mspss';
 const cpPilot=!!window.PSY_MATCH_MSPSS?.supports(d);
 const schultePilot=d?.workflow==='schulte5';
  const sociometryPilot=d?.methodType==='sociometry';
 const luriaPilot=d?.workflow==='luria10x5';
 const analogyPilot=d?.workflow==='simpleAnalogies12';
 $('#modal').classList.toggle('psy-schulte-example',schultePilot);
 $('#modal').classList.toggle('psy-luria-mode',luriaPilot);
 const matchMSPSS=['simpleAnalogies12','pairedAssoc20'].includes(d?.workflow);
 $('#modal').classList.toggle('psy-mspss-example',mspssPilot||matchMSPSS||cpPilot);
 const tabs=[['overview','Портфолио'],['instruction','Методика / руководство'],['materials','Бланк']];
 if(!d&&state.view==="school"&&window.PSY_CATALOG.includes(m)&&!window.PSY_SCHOOL_METHODS?.briefs[m.id])tabs.length=1;
 // MSPSS: processing is reached using the original green bottom action.
 header.insertAdjacentHTML('afterend','<nav class="method-tabs" id="methodTabs">'+tabs.map(([key,title])=>'<button class="modal-tab" data-tab="'+key+'">'+title+'</button>').join('')+'</nav>');
 document.querySelectorAll('.modal-tab').forEach(b=>b.onclick=()=>setTab(b.dataset.tab));
 const footer=$('#modal').querySelector('.modalfoot');
 footer.hidden=!d;
 footer.innerHTML=specialPilot?'<div class="psy-special-shared-footer"><span id="specialFooterStatus" class="psy-special-footer-state pending">Требуется заполнение</span><button type="button" class="btn primary psy-bottom-processing" id="bottomProcessing">Обработка результатов</button></div>':preschoolPilot?'<div class="psy-preschool-shared-footer"><span id="preschoolFooterStatus" class="psy-preschool-footer-state pending">Требуется заполнение</span><button type="button" class="btn primary psy-bottom-processing" id="bottomProcessing">Обработка результатов</button></div>':luriaPilot?'<div class="psy-luria-footer"><button type="button" class="btn primary psy-bottom-processing" id="bottomProcessing">Обработка результатов</button><button type="button" class="btn" id="luriaBack" hidden>Вернуться к портфолио</button><div class="psy-luria-footer-right"><span class="psy-luria-status is-waiting" id="luriaFooterStatus" hidden>Требуется заполнение</span><button type="button" class="btn" id="luriaReportBottom" disabled hidden>Скачать отчет участника</button><button type="button" class="btn" id="luriaResetBottom" hidden>Очистить ответы</button></div></div>':analogyPilot?'<div class="psy-analogies-footer"><button type="button" class="btn primary psy-bottom-processing" id="bottomProcessing">Обработка результатов</button><button type="button" class="btn psy-analogies-back" id="anaBack" hidden>Вернуться к портфолио</button><div class="psy-analogies-footer-right"><button type="button" class="btn psy-analogies-report" id="anaReportBottom" disabled hidden>Скачать отчет участника</button><button type="button" class="btn psy-analogies-reset" id="anaResetBottom" hidden>Очистить ответы</button></div></div>':schultePilot?'<div class="psy-schulte-footer"><button type="button" class="btn primary psy-bottom-processing" id="bottomProcessing">Обработка результатов →</button><button type="button" class="btn psy-schulte-back" id="schulteBack" hidden>← Вернуться к портфолио</button><div class="psy-schulte-footer-right"><button type="button" class="btn psy-schulte-report" id="schulteReportBottom" disabled hidden>Скачать отчёт участника</button><button type="button" class="btn psy-schulte-reset" id="schulteResetBottom" hidden>Очистить ответы</button></div></div>':cpPilot?'<div class="psy-mspss-footer"><button class="btn primary psy-bottom-processing" id="bottomProcessing">Обработка результатов →</button><button class="btn psy-mspss-return" id="cpBack" hidden>← Вернуться к портфолио</button><div class="psy-mspss-footer-right"><button class="btn psy-mspss-report" id="cpReportBottom" disabled hidden>Скачать отчет · Word</button><button type="button" class="btn psy-mspss-report" id="cpAnalyticBottom" disabled hidden>Аналитическая справка · Word</button><button class="btn psy-mspss-save" id="cpSaveBottom" hidden>Сохранить результат</button><button class="btn psy-mspss-reset" id="cpResetBottom" hidden>Очистить ответы</button></div></div>':matchMSPSS?'<div class="psy-mspss-footer"><button class="btn primary psy-bottom-processing" id="bottomProcessing">Обработка результатов →</button></div>':mspssPilot?'<div class="psy-mspss-footer"><button class="btn primary psy-bottom-processing" id="bottomProcessing">Обработка результатов →</button><button class="btn psy-mspss-return" id="mspssBack" hidden>← Вернуться к портфолио</button><div class="psy-mspss-footer-right"><button class="btn psy-mspss-report" id="mspssReportBottom" disabled hidden>Скачать отчет участника</button><button class="btn psy-mspss-save" id="mspssSaveBottom" hidden>Сохранить результат</button><button class="btn psy-mspss-reset" id="mspssResetBottom" hidden>Очистить ответы</button></div></div>':sociometryPilot?'<div class="psy-standard-footer psy-sociometry-sticky-footer"><button type="button" class="btn primary psy-sociometry-save-bottom" id="psySocSaveBottom" hidden>Сохранить в профиль</button><button type="button" class="btn primary psy-bottom-processing" id="bottomProcessing">Обработка результатов</button></div>':'<div class="psy-standard-footer">'+(d?'<button type="button" class="btn primary psy-bottom-processing" id="bottomProcessing">Обработка результатов</button>':'')+'</div>';
 // Schulte has exactly one primary action in the overview.
 // Anchor it to the right edge of the modal footer, independently of flex/grid
 // styles that may have been introduced by shared modal themes.
 if(schultePilot){
  footer.style.setProperty('position','relative','important');
  footer.style.setProperty('width','100%','important');
  const action=footer.querySelector('#bottomProcessing');
  if(action){
   for(const [property,value] of [
    ['position','absolute'],['right','24px'],['left','auto'],['top','auto'],
    ['bottom','10px'],['margin-left','0'],['margin-right','0'],
    ['transform','none']
   ])action.style.setProperty(property,value,'important');
  }
 }
 if(d?.workflow==='semester2026'&&!cpPilot){
  const standard=footer.querySelector('.psy-standard-footer');
  if(standard){standard.classList.add('psy-semester-footer');standard.insertAdjacentHTML('afterbegin','<span class="psy-semester-status is-pending" id="semesterFooterStatus">Ответы не заполнены полностью</span>');}
 }
 if(d?.guideFile&&d?.answerFile&&d?.processingFile){const buttons=footer.querySelector('#methodButtons');if(buttons)buttons.insertAdjacentHTML('afterbegin','<a class="btn" href="'+escapeHTML(d.guideFile)+'" target="_blank" rel="noopener noreferrer">Руководство А4</a><a class="btn" href="'+escapeHTML(d.answerFile)+'" target="_blank" rel="noopener noreferrer">Бланк А4</a><a class="btn" href="'+escapeHTML(d.processingFile)+'" target="_blank" rel="noopener noreferrer">Обработка А4</a>'+(d.stimulusFile?'<a class="btn" href="'+escapeHTML(d.stimulusFile)+'" target="_blank" rel="noopener noreferrer">Стимулы А4</a>':''));}
 if(d?.workflow==='storycards'||d?.workflow==='ladder7'||d?.workflow==='schulte5'||d?.workflow==='familySocio110'||d?.workflow==='luria10x5'){const link=[...footer.querySelectorAll('a')].find(a=>a.textContent.includes('Первоисточник'));if(link||d?.workflow==='kfdBurns72'){link.href=d.source;link.textContent=d.workflow==='ladder7'?'Опубликованное руководство PDF ↗':'Методическое описание ↗';}}
 if(sociometryPilot)document.getElementById("psySocSaveBottom").onclick=saveCurrentAssessment;
  if(d)$('#bottomProcessing').onclick=()=>d.workflow==='luscherHub'?window.location.assign('luscher-tests.html'):d.workflow==='orekhovaHouses8'?window.location.assign('orekhova-houses.html'):setTab(tabNow==='score'||tabNow==='processing'?'overview':d.calculator?'score':'processing');
 if(analogyPilot){$('#anaBack').onclick=()=>setTab('overview');}
 if(luriaPilot){
  $('#luriaBack').onclick=()=>setTab('overview');
  $('#luriaReportBottom').onclick=()=>window.PSY_LURIA.report(d,rows,calcMode,rowIndex);
  $('#luriaResetBottom').onclick=()=>{if(!confirm('Очистить результаты выбранного участника?'))return;rows[rowIndex].answers=[];rows[rowIndex].luriaNotes=[];setTab('score');};
 }
 if(schultePilot){
  $('#schulteBack').onclick=()=>setTab('overview');
  $('#schulteReportBottom').onclick=()=>window.PSY_SCHULTE.report(d,rows,calcMode,rowIndex);
  $('#schulteResetBottom').onclick=()=>{if(!confirm('Очистить результаты выбранного участника?'))return;rows[rowIndex].answers=[];setTab('score');};
 }
 if(cpPilot){
  $('#cpBack').onclick=()=>setTab('overview');
  $('#cpReportBottom').onclick=()=>window.PSY_MATCH_MSPSS.report(d,rows,calcMode,rowIndex);$('#cpAnalyticBottom').onclick=()=>window.PSY_MATCH_MSPSS.report(d,rows,'analysis',rowIndex);$('#cpSaveBottom').onclick=saveCurrentAssessment;
  $('#cpResetBottom').onclick=()=>{if(!confirm('Очистить ответы выбранного участника?'))return;rows[rowIndex].answers=[];setTab('score');};
 }
 if(mspssPilot){$('#mspssSaveBottom').onclick=saveCurrentAssessment;}
  if(mspssPilot){$('#mspssBack').onclick=()=>setTab('overview');$('#mspssReportBottom').onclick=()=>calcMode==='class'?window.PSY_MSPSS.openClassReport(rows):window.PSY_MSPSS.openReport(rows[rowIndex]);$('#mspssResetBottom').onclick=()=>{if(!confirm('Очистить ответы выбранного участника?'))return;rows[rowIndex].answers=[];setTab('score');document.querySelector('input[data-mspss]')?.focus();};}

 $('#modal').hidden=false;$('#shade').hidden=false;setTab('overview');
}
window.openMethod=openMethod;

/* Private bridge for the multi-method examination workspace.
   The original per-method snapshots, scoring keys and archived results remain unchanged. */
window.PSY_MULTI_METHOD_BRIDGE={
 methods:()=>window.PSY_CATALOG||[],
 current:()=>methodNow?{
  id:methodNow.id,name:methodNow.name,mode:calcMode,tab:tabNow,
  participant:rows[rowIndex]?.name||"",pupilId:rows[rowIndex]?.pupilId||null,rowIndex
 }:null,
 peek:(id,mode="one")=>{
  const m=(window.PSY_CATALOG||[]).find(x=>x.id===id);
  if(!m)return null;
  const source=methodNow?.id===id?modeSnapshots:methodSessions[m.name]?.modeSnapshots;
  const active=methodNow?.id===id&&calcMode===mode?rows:source?.[mode];
  const d=DETAILS[m.name]||{};
  const questions=Array.isArray(d.questions)&&d.questions.length?d.questions.length:
   d.workflow==="phillips58"?58:d.id==="cdi-27"?27:d.id==="eysenck-40"?40:
   d.id==="lazarus-wcq50"?50:d.id==="razuvaeva-osr29"?29:null;
  return {method:m,rows:Array.isArray(active)?active:[],questions};
 },
 open:(id,{mode="one",participant="",pupilId=null,sex=null,schoolGrade=null,score=true}={})=>{
  const m=(window.PSY_CATALOG||[]).find(x=>x.id===id);
  if(!m||window.PSY_READINESS&&!window.PSY_READINESS.canOpen(m))return {ok:false,reason:"Методика недоступна"};
  if(methodNow?.id!==id){
   const ok=openMethod(m);
   if(ok===false||methodNow?.id!==id)return {ok:false,reason:"Открытие этой методики выполняется отдельно"};
  }
  if(mode!=="one"&&mode!=="class")mode="one";
  if(calcMode!==mode){
   modeSnapshots[calcMode]=rows;modeIndices[calcMode]=rowIndex;
   calcMode=mode;
   rows=modeSnapshots[mode]||[{name:"",answers:[]}];
   modeSnapshots[mode]=rows;rowIndex=modeIndices[mode]||0;
  }
  if(pupilId&&mode==="class"){
   const label=String(participant||"").trim().slice(0,120);
   let ix=rows.findIndex(r=>r.pupilId===pupilId);
   if(ix<0){
    // Identical names may belong to different pupils. Never attach a pupil
    // to an already filled, unlinked row just by matching the display name.
    const normalized=x=>String(x||"").trim().toLocaleLowerCase("ru");
    if(label&&rows.some(r=>normalized(r.name)===normalized(label)&&r.pupilId!==pupilId&&
      (r.pupilId||(r.answers||[]).some(a=>a!==null&&a!==undefined&&a!==""))))
     return {ok:false,reason:"В списке уже есть запись с таким именем. Уточните ребенка и свяжите прежние ответы вручную, чтобы не смешать результаты."};
    ix=rows.findIndex(r=>!r.pupilId&&!String(r.name||"").trim()&&!(r.answers||[]).some(a=>a!==null&&a!==undefined&&a!==""));
    const meta={name:label,pupilId,pupilNameAtSelection:label,...(sex?{sex}:{}),...(schoolGrade?{schoolGrade}:{})};
    if(ix<0){rows.push({...meta,answers:[]});ix=rows.length-1}
    else Object.assign(rows[ix],meta);
   }
   rowIndex=ix;modeSnapshots[mode]=rows;modeIndices[mode]=ix;
   setTab(score?"score":"overview");
   window.dispatchEvent(new Event("psy-assessment-dirty"));
   return {ok:true};
  }
  const label=String(participant||"").trim().slice(0,120);
  if(!rows.length)rows.push({name:"",answers:[]});
  if(label){
   if(mode==="class"){
    const normalized=x=>String(x||"").trim().toLocaleLowerCase("ru");
    let ix=rows.findIndex(x=>normalized(x.name)===normalized(label));
    if(ix<0){
     ix=rows.findIndex(x=>!String(x.name||"").trim()&&!(x.answers||[]).some(a=>a!==null&&a!==undefined&&a!==""));
     if(ix<0){rows.push({name:label,answers:[]});ix=rows.length-1}
     else rows[ix].name=label;
    }
    rowIndex=ix;
   }else{
    const selected=rows[0];
    const other=String(selected.name||"").trim();
    if(other&&other.toLocaleLowerCase("ru")!==label.toLocaleLowerCase("ru")){
     return {ok:false,reason:"Здесь уже записан другой участник: "+other+". Выберите отдельную запись, чтобы не смешать результаты."};
    }
    if(!other)selected.name=label;
    rowIndex=0;
   }
  }else if(mode==="one")rowIndex=0;
  modeSnapshots[mode]=rows;modeIndices[mode]=rowIndex;
  if(score)setTab("score");
  else setTab("overview");
  return {ok:true};
 }
};

/* Stable pupil identifiers travel with row snapshots. */
window.PSY_PUPIL_BRIDGE={
 state:()=>methodNow?{method:methodNow.id,mode:calcMode,tab:tabNow,rowIndex,pupilId:rows[rowIndex]?.pupilId||null}:null,
 save:()=>saveCurrentAssessment(),
 apply:(incoming,mode,attach=false,expected=null)=>{
  const fail=reason=>({ok:false,reason});
  if(!methodNow||!DETAILS[methodNow.name]||window.PSY_GUIDE_STANDARD?.selectionUnsupported(methodNow.name))return fail("Для этой версии методики обработка недоступна.");
  if(expected&&(expected.method!==methodNow.id||expected.mode!==calcMode||expected.rowIndex!==rowIndex))return fail("Текущая запись изменилась. Откройте выбор заново.");
  if(!Array.isArray(incoming)||!incoming.length||incoming.length>300)return fail("Нет участников для переноса.");
  const dirty=r=>Object.entries(r||{}).some(([k,v])=>k==="answers"?Array.isArray(v)&&v.some(a=>a!==null&&a!==undefined&&a!==""):k==="name"?Boolean(String(v||"").trim()):!["schoolGrade","attendance","ageYears","sex","socioId","bullyId","socioVariant"].includes(k)&&v!=null&&JSON.stringify(v)!=="[]"&&JSON.stringify(v)!=="{}"&&v!=="");
  const normalize=s=>String(s||"").trim().toLocaleLowerCase("ru");
  if(attach){
   if(incoming.length!==1||!rows[rowIndex]||!normalize(rows[rowIndex].name))return fail("Сначала выберите заполненную строку ребенка.");
   const p=incoming[0],r=rows[rowIndex];
   if(r.pupilId&&r.pupilId!==p.pupilId)return fail("Эта строка уже относится к другому профилю.");
   if(normalize(r.name)!==normalize(p.name))return fail("Имя в текущей строке не совпадает с выбранным профилем.");
   if(rows.some((x,i)=>i!==rowIndex&&x.pupilId===p.pupilId))return fail("Этот ребенок уже связан с другой строкой.");
   if(!confirm("Связать текущую строку с выбранным профилем? Ответы останутся прежними. После этого сохраните результат."))return fail("Связывание отменено.");
   r.pupilId=p.pupilId;r.pupilNameAtSelection=r.name;if(!r.sex&&p.sex)r.sex=p.sex;
   setTab("score");window.dispatchEvent(new Event("psy-assessment-dirty"));return {ok:true};
  }
  if(mode!=="one"&&mode!=="class")return fail("Неверный режим.");
  const target=mode===calcMode?rows:modeSnapshots[mode]||[];
  const saved=savedModeRecords[mode]||{};
  if(target.length===incoming.length&&target.every((r,i)=>r.pupilId===incoming[i].pupilId)){
   if(!saved.id)target.forEach((r,i)=>{if(!r.sex&&incoming[i].sex&&!r.answers?.some(x=>x!=null&&x!==""))r.sex=incoming[i].sex;});
   if(mode!==calcMode){modeSnapshots[calcMode]=rows;modeIndices[calcMode]=rowIndex;calcMode=mode;rows=target;rowIndex=modeIndices[mode]||0;activeSavedAssessmentId=saved.id||null;activeSavedAssessmentTitle=saved.title||"";}
   setTab("score");return {ok:true};
  }
  // Existing named results may be replaced in the working view only when
  // their saved snapshot is unchanged; unsaved answers are never discarded.
  const bankDirty=isSocioMethod()&&mode==="class"&&Object.values(socioBanks).some(b=>b.rows?.some(dirty));
  const unchanged=saved.id&&saved.baseline===JSON.stringify(target)&&(!bankDirty||(calcMode==="class"&&saved.socioBaseline===JSON.stringify(socSnapshot())));
  if((target.some(dirty)||bankDirty)&&!unchanged)return fail("В этой методике уже есть список или ответы. Сначала сохраните текущий результат отдельно. Ничего не заменено.");
  window.PSY_DRAFTS?.flush?.();
  modeSnapshots[calcMode]=rows;modeIndices[calcMode]=rowIndex;
  calcMode=mode;rows=incoming.map(r=>({...r,answers:[]}));rowIndex=0;
  if(isSocioMethod()&&mode==="class"){socioBanks={};socRestore({active:socioActive,banks:{[socioActive]:{rows,index:0}}});}
  modeSnapshots[mode]=rows;modeIndices[mode]=0;
  savedModeRecords[mode]={id:null,title:"",baseline:null,socioBaseline:null};
  activeSavedAssessmentId=null;activeSavedAssessmentTitle="";
  methodSessions[methodNow.name]={rows,modeSnapshots,modeIndices,calcMode,rowIndex,savedModeRecords,socioBanks,socioActive};
  try{const u=new URL(location.href);if(u.searchParams.has("assessment")){u.searchParams.delete("assessment");history.replaceState(history.state,"",u.pathname+u.search+u.hash);}}catch(_){}
  setTab("score");window.dispatchEvent(new Event("psy-assessment-dirty"));window.dispatchEvent(new CustomEvent("psy-pupil-selected",{detail:{mode}}));return {ok:true};
 }
};

// Shared read/write bridge for private, version-tolerant drafts.
window.PSY_DRAFT_BRIDGE={
 get:()=>methodNow?{methodName:methodNow.name,snapshot:{
  calcMode,rowIndex,rows:JSON.parse(JSON.stringify(rows)),
  ...(isSocioMethod()?{sociometryVariants:JSON.parse(JSON.stringify(socSnapshot()))}:{})
 }}:null,
 restore:({methodName,snapshot})=>{
  if(!methodNow||methodNow.name!==methodName||!snapshot||!["one","class"].includes(snapshot.calcMode))return false;
  calcMode=snapshot.calcMode;rows=JSON.parse(JSON.stringify(snapshot.rows||[]));
  if(!rows.length)rows=[{name:"",answers:[]}];
  rowIndex=Math.max(0,Math.min(rows.length-1,snapshot.rowIndex||0));
  modeSnapshots[calcMode]=rows;modeIndices[calcMode]=rowIndex;
  if(isSocioMethod())socRestore(snapshot.sociometryVariants);
  activeSavedAssessmentId=null;activeSavedAssessmentTitle="";
  savedModeRecords[calcMode]={id:null,title:"",baseline:null};
  methodSessions[methodName]={rows,modeSnapshots,modeIndices,calcMode,rowIndex,savedModeRecords};
  setTab("score");
  return true;
 }
};
window.PSY_PROCESSING_NOTEBOOK={
 // Deleting an archive must never clear the current form or its unsaved answers.
 // Detach its ID so a later save creates a NEW archive rather than updating a deleted row.
 detachDeleted:(id)=>{
  if(activeSavedAssessmentId!==id)return false;
  activeSavedAssessmentId=null;activeSavedAssessmentTitle="";
  if(savedModeRecords[calcMode]?.id===id){
   savedModeRecords[calcMode]={id:null,title:"",baseline:null,socioBaseline:null};
  }
  if(methodNow?.name&&methodSessions[methodNow.name]){
   methodSessions[methodNow.name].savedModeRecords=savedModeRecords;
  }
  try{
   const u=new URL(location.href);
   if(u.searchParams.get("assessment")===id){
    u.searchParams.delete("assessment");
    history.replaceState(history.state,"",u.pathname+u.search+u.hash);
   }
  }catch(_){}
  window.dispatchEvent(new Event("psy-assessment-dirty"));
  return true;
 },
 getState:()=>({
  methodName:methodNow?.name||"",tab:tabNow,mode:calcMode,
  assessmentId:activeSavedAssessmentId,assessmentTitle:activeSavedAssessmentTitle,
  visible:!!methodNow&&!document.getElementById("modal")?.hidden
 }),
 openSaved:async(id)=>{
  if(!methodNow||!window.PSY_CLOUD)throw Error("Выберите методику и войдите в профиль.");
  const data=await window.PSY_CLOUD.getAssessment(id);
  if(data.method_name!==methodNow.name)throw Error("Сохраненный результат относится к другой методике.");
  if(data.snapshot.calcMode!==calcMode)throw Error("Режим сохранения не соответствует выбранному режиму обработки.");
  const baseline=savedModeRecords[calcMode]?.baseline;
  const edited=baseline!==null&&baseline!==undefined?JSON.stringify(rows)!==baseline:rows.some(r=>r.name?.trim()||(r.answers||[]).some(v=>v!==""&&v!==null&&v!==undefined));
  if(activeSavedAssessmentId!==id&&edited){
   if(!confirm("Открыть сохраненный результат? Несохраненные изменения текущей обработки будут потеряны."))return false;
  }
  modeSnapshots[calcMode]=rows;
  modeIndices[calcMode]=rowIndex;
  activeSavedAssessmentId=data.id;activeSavedAssessmentTitle=data.title;
  window.PSY_DRAFTS?.flush?.();rows=data.snapshot.rows.length?data.snapshot.rows:[{name:"",answers:[]}];
  rowIndex=Math.max(0,Math.min(rows.length-1,data.snapshot.rowIndex||0));
  if(isSocioMethod())socRestore(data.snapshot.sociometryVariants);
  savedModeRecords[calcMode]={id:data.id,title:data.title,baseline:JSON.stringify(rows),
    socioBaseline:isSocioMethod()?JSON.stringify(socSnapshot()):null};
  modeSnapshots[calcMode]=rows;modeIndices[calcMode]=rowIndex;
  methodSessions[methodNow.name]={rows,modeSnapshots,modeIndices,calcMode,rowIndex,savedModeRecords};
  try{
   const u=new URL(location.href);
   if(u.searchParams.has("method")){
    u.searchParams.set("assessment",data.id);
    history.replaceState(history.state,"",u.pathname+u.search+u.hash);
   }
  }catch(_){}
  setTab(tabNow==="processing"?"processing":"score");
  return true;
 },
 openBlank:()=>{
  if(!methodNow||!["score","processing"].includes(tabNow))return false;
  const saved=savedModeRecords[calcMode]||{};
  const hasEnteredData=rows.some(r=>r.name?.trim()||(r.answers||[]).some(v=>v!==""&&v!==null&&v!==undefined));
  const changed=saved.baseline!==null&&saved.baseline!==undefined
   ?JSON.stringify(rows)!==saved.baseline:hasEnteredData;
  if(changed&&!confirm("Вернуться к чистому бланку? Несохраненные изменения текущей обработки будут потеряны. Сохраненные в профиле результаты останутся."))return false;
  window.PSY_DRAFTS?.flush?.();rows=[{name:"",answers:[]}];
  rowIndex=0;
  if(isSocioMethod()){socioBanks={};socRestore({active:socioActive,banks:{}});}
  modeSnapshots[calcMode]=rows;
  modeIndices[calcMode]=0;
  savedModeRecords[calcMode]={id:null,title:"",baseline:null};
  activeSavedAssessmentId=null;
  activeSavedAssessmentTitle="";
  methodSessions[methodNow.name]={rows,modeSnapshots,modeIndices,calcMode,rowIndex,savedModeRecords};
  try{
   const u=new URL(location.href);
   if(u.searchParams.has("assessment")){
    u.searchParams.delete("assessment");
    history.replaceState(history.state,"",u.pathname+u.search+u.hash);
   }
  }catch(_){}
  setTab(tabNow==="processing"?"processing":"score");
  return true;
 }
};
render();
/* Direct links from favorites, folders and saved assessments must open a method, not only the library. */
let requestedMethodOpened=false;
function resolveMethodByName(value){
 const normalize=s=>String(s||"").normalize("NFKC").toLocaleLowerCase("ru").replace(/ё/g,"е").replace(/[^\p{L}\p{N}]+/gu," ").trim();
 const requested=normalize(value);
 return C.find(m=>m.name===value)||C.find(m=>normalize(m.name)===requested)||null;
}
async function openRequestedLibraryMethod(){
 await window.PSY_IDENTITY?.ready;
 const q=new URLSearchParams(location.search),name=q.get("method"),assessment=q.get("assessment");
 if(!name)return;
 const found=resolveMethodByName(name);
 if(!found){
  const search=document.querySelector("#search");
  if(search){search.value=name;state.query=name;render()}
  return;
 }
 if(window.PSY_READINESS&&!window.PSY_READINESS.canOpen(found))return;
 if(!requestedMethodOpened||document.querySelector("#modal")?.hidden){openMethod(found);requestedMethodOpened=true;}
 if(!assessment){
  if(q.has("pupil")||q.has("classId")){
   try{
    if(methodNow?.id!==found.id||!window.PSY_PUPIL_BRIDGE||!window.PSY_PUPILS)throw Error("Эта методика пока не подключена к общему выбору детей.");
    const incoming=await window.PSY_PUPILS.selection({pupilId:q.get("pupil"),classId:q.get("classId")});
    const result=window.PSY_PUPIL_BRIDGE.apply(incoming,q.has("classId")?"class":"one");
    if(!result.ok)throw Error(result.reason);
   }catch(e){alert(e.message);}
   return;
  }
  if(q.get("tab")==="instruction"&&methodNow===found&&(DETAILS[found.name]||window.PSY_SCHOOL_METHODS?.briefs[found.id])&&state.view==="school")setTab("instruction");
  const draftMode=q.get("draft");
  if(["one","class"].includes(draftMode)){
   calcMode=draftMode;rows=modeSnapshots[draftMode];rowIndex=modeIndices[draftMode]||0;
   setTab("score");
  }
  return;
 }
 try{
  const cloud=window.PSY_CLOUD;
  if(!cloud)throw Error("Облачное хранилище не загружено");
  const data=await cloud.getAssessment(assessment);
  if(!data||data.method_name!==found.name)throw Error("Методика не совпадает с сохраненной");
  activeSavedAssessmentId=data.id;activeSavedAssessmentTitle=data.title;
  calcMode=data.snapshot.calcMode;rows=data.snapshot.rows.length?data.snapshot.rows:[{name:"",answers:[]}];
  rowIndex=Math.max(0,Math.min(rows.length-1,data.snapshot.rowIndex));
  if(isSocioMethod())socRestore(data.snapshot.sociometryVariants);
  const requestedPupil=q.get("pupil");
  if(requestedPupil){
   let ix=rows.findIndex(r=>r.pupilId===requestedPupil);
   if(ix<0&&isSocioMethod()&&calcMode==="class"){
    const bank=Object.entries(socioBanks).find(([,b])=>b.rows?.some(r=>r.pupilId===requestedPupil));
    if(bank){socioActive=bank[0];rows=bank[1].rows;ix=rows.findIndex(r=>r.pupilId===requestedPupil);}
   }
   if(ix>=0)rowIndex=ix;else alert("В этом сохранении не найдена связанная строка ребенка.");
  }
  savedModeRecords[calcMode]={id:data.id,title:data.title,baseline:JSON.stringify(rows),
    socioBaseline:isSocioMethod()?JSON.stringify(socSnapshot()):null};
  modeSnapshots[calcMode]=rows;modeIndices[calcMode]=rowIndex;
  methodSessions[found.name]={rows,modeSnapshots,modeIndices,calcMode,rowIndex,savedModeRecords};
  setTab("score");
 }catch(e){alert("Не удалось открыть сохраненное обследование: "+e.message)}
}
if(document.readyState==="complete")openRequestedLibraryMethod();
else window.addEventListener("load",openRequestedLibraryMethod,{once:true});
window.addEventListener("psy-assessment-dirty",()=>{
 syncSocSaveFooter();
 const save=document.getElementById("cpSaveBottom")||document.getElementById("mspssSaveBottom");
 if(!save)return;
 save.textContent=activeSavedAssessmentId?"Сохранить изменения":"Сохранить результат";
 save.classList.remove("psy-is-saved");
});
/* Refresh the fixed sociometry save when a legacy free-text field changes. */
for(const type of ["input","change"])document.addEventListener(type,e=>{
 if(DETAILS[methodNow?.name]?.methodType==="sociometry"&&e.target.closest?.("#modal .modalbody"))
  syncSocSaveFooter();
});
/* After any student answer or class detail changes, a previous cloud save is no longer current. */
const markAssessmentEdited=()=>window.dispatchEvent(new Event("psy-assessment-dirty"));
document.addEventListener("input",e=>{
 if(e.target.closest?.("#modal .psy-mspss-calculator"))markAssessmentEdited();
},true);
document.addEventListener("change",e=>{
 if(e.target.closest?.("#modal .psy-mspss-calculator"))markAssessmentEdited();
},true);
document.addEventListener("click",e=>{
 if(e.target.closest?.("#modal [data-cp-sex],#modal #cpAbsent,#modal #cpAddNames,#modal #cpSort,#modal [data-cp-delete],#modal #cpDeleteAll"))markAssessmentEdited();
},true);