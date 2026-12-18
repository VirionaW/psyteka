"use strict";
// Review suggestions only at import. Never infer from an archived result, a
// profile identifier or a partial name typed into a running assessment.
(()=>{
 const words=s=>new Set(s.split(/\s+/));
 const male=words("александр алексей алан альберт амир анатолий андрей антон аркадий артур арсен арсений артем артемий ахмед богдан борис вадим валентин валерий василий виктор виталий владимир владислав владлен всеволод вячеслав геннадий георгий герман глеб гордей григорий давид даниил данил данила данис денис дмитрий егор евгений евсей елисей ефим захар иван игнат игнатий игорь илья имран исмаил иосиф камиль карим кирилл клим константин лев леонид лука макар максим марат марк мартин матвей мирон мирослав михаил назар никита николай олег осип павел петр платон прохор рамин рафаэль роберт родион роман ростислав руслан рустам савва савелий святослав семен сергей станислав степан тагир тимофей тимур тихон федор филипп яков ян ярослав");
 const female=words("аврора агата агния аделина аида айгуль аксинья александра алена алина алиса алия алла альбина амина анастасия ангелина анжелика анна антонина арина арсения ася божена богдана валентина валерия варвара василиса вера вероника виктория виолетта виталина владислава галина дарина дарья диана ева евгения екатерина елена елизавета есения жанна злата зоя ирина инна ия карина каролина кира кристина ксения лариса лейла лилия любовь людмила майя маргарита марина мария марья марьяна милана милена мирослава мия надежда наталия наталья нелли нина олеся ольга полина регина роза светлана серафима снежана софия софья стефания таисия тамара татьяна ульяна эвелина элина эмилия юлия яна ярослава");
 const ambiguous=words("саша женя валя влада влад слава шура ники саня лера ади рома николь тори алекс женечка сашенька");
 const normalize=s=>String(s||"").toLocaleLowerCase("ru").replace(/ё/g,"е").trim().replace(/\s+/g," ");
 function suggest(name){
  const s=normalize(name).replace(/^\d+[.)]\s*/,"");
  if(!/^[а-я]+(?:[ -][а-я]+){0,3}$/.test(s))return "";
  const parts=s.split(" ");
  if(parts.some(x=>ambiguous.has(x)))return "";
  const known=parts.filter(p=>male.has(p)||female.has(p));
  if(known.length!==1)return "";
  const pick=male.has(known[0])?"m":"f";
  // A contradictory surname or patronymic cancels a suggestion. Never use
  // a surname alone for gender and never resolve initials, codes or nicknames.
  for(const p of parts.filter(p=>p!==known[0])){
   if(pick==="m"&&/(?:ова|ева|ина|ская|цкая|овна|евна|ична)$/.test(p))return "";
   if(pick==="f"&&/(?:ов|ев|ин|ский|цкий|ович|евич|ич)$/.test(p))return "";
  }
  return pick;
 }
 const mark=(node,sex)=>{node.dataset.rosterSex=sex==="m"||sex==="f"?sex:"unknown";};
 function addOptions(node,sex){
  node.replaceChildren(new Option("Не указан",""),new Option("Девочка","f"),new Option("Мальчик","m"));
  node.value=sex||"";mark(node,node.value);
 }
 const previews=new WeakMap();
 function mount(input){
  if(!input||previews.has(input))return;
  const panel=document.createElement("section"),note=document.createElement("small"),list=document.createElement("div");
  panel.className="school-roster-review";panel.hidden=true;list.className="school-roster-people";
  panel.append(note,list);input.after(panel);
  const items=new Map();previews.set(input,items);
  function paint(){
   const names=input.value.split(input.id==="psyRosterCodes"?/[\n;,]+/:input.id==="psyB5Names"?/[\n;]+/:/\r?\n/).map(x=>x.trim()).filter(Boolean).slice(0,300);
   const previous=new Map(items);items.clear();list.replaceChildren();panel.hidden=!names.length;
   note.textContent="Проверьте пол перед добавлением. Серым отмечены дети, для которых нужен ручной выбор.";
   const counts=new Map();
   for(const name of names){
    const norm=normalize(name),ordinal=counts.get(norm)||0;counts.set(norm,ordinal+1);
    const key=norm+"#"+ordinal,select=document.createElement("select"),label=document.createElement("label");
    const sex=previous.has(key)?previous.get(key):suggest(name);
    addOptions(select,sex);items.set(key,sex);mark(label,sex);
    select.setAttribute("aria-label","Пол · "+name);
    select.onchange=()=>{items.set(key,select.value);mark(label,select.value);mark(select,select.value)};
    label.append(document.createTextNode(name),select);list.append(label);
   }
  }
  input.addEventListener("input",paint);paint();
 }
 const bulk="#cpBulkNames,#school711Bulk,#mspssBulkNames,#schulteBulkNames,#capbRoster,#psySocAddNames,#psyBullyRoster,#psyB5Names,#psyVikaNames,#psyThreeNames,#psyRosterCodes";
 function reviewed(name,input,ordinal=0){
  const value=previews.get(input)?.get(normalize(name)+"#"+ordinal);
  return value==="m"||value==="f"?value:null;
 }
 function fields(name){
  const sex=reviewed(name,document.querySelector("#modalBody :is("+bulk+")"));
  return sex?{sex}:{};
 }
 function activate(body,people,index,selectRow,d){
  body.querySelectorAll(bulk).forEach(mount);
  const selectors=body.querySelectorAll("select:is(#cpBottomPerson,#school711BottomPerson,#phBottomPerson,#participantSelect,#psyUniversalParticipantSelect,#psyThreeBottom,#psySocBottomPerson,#psySocPerson,#psyBullyPerson,#psyVikaPerson,#psyB5Person,#psyThreePerson,#psyMultiSelectChild,.psy-ph-bottom-chooser select)");
  selectors.forEach(s=>s.classList.add("school-picker"));
  if(!people.length||!people.some(r=>r.name?.trim()))return;
  const nav=document.createElement("div"),select=document.createElement("select"),label=document.createElement("label");
  const cp=window.PSY_MATCH_MSPSS?.supports(d);
  const number=cp?(d.workflow==="phillips58"?58:d.questions.length):d?.workflow==="williamsCapB50"?50:d?.workflow==="schoolScales"?d.n:d?.workflow==="mspss"?12:0;
  const count=r=>cp?window.PSY_MATCH_MSPSS.done(d,r.answers):d?.workflow==="williamsCapB50"?window.PSY_CAPB.count(r.answers):
   (r.answers||[]).slice(0,number).filter(v=>v!=null&&v!=="").length;
  function title(r,i,name=r.name){
   const sex=r.sex==="m"?"М":r.sex==="f"?"Д":"";
   const status=r.attendance==="absent"?" · отсутствует":number?" · "+count(r)+"/"+number:"";
   return (i+1)+". "+(name||"Участник")+(sex?" ("+sex+")":"")+status;
  }
  nav.className="school-quick-person";select.id="schoolCurrentPupil";select.className="school-picker";
  select.setAttribute("aria-label","Список детей");
  people.forEach((r,i)=>{
   const option=new Option(title(r,i),String(i));
   mark(option,r.sex);select.add(option);
   const button=body.querySelector('[data-cp-person="'+i+'"],[data-711-person="'+i+'"],[data-mspss-person="'+i+'"],[data-schulte-person="'+i+'"]');
   if(button)mark(button,r.sex);
  });
  select.value=String(index);select.onchange=()=>{const i=Number(select.value);if(people[i]&&i!==index)selectRow(i)};
  label.htmlFor=select.id;label.textContent="Список детей";
  nav.append(label,select);
  const tabs=document.getElementById("methodTabs");
  if(tabs)tabs.append(nav);else body.prepend(nav);
  const field=body.querySelector("#cpCurrentName,#school711Name,#participantName,#mspssCurrentName,#schulteCurrentName");
  const student=people[index];
  if(!student)return;
  const updateTitle=()=>{
   const opt=select.options[index];
   if(opt)opt.textContent=title(student,index,field?field.value:student.name);
  };
  field?.addEventListener("input",updateTitle);
  if(!number||student.attendance==="absent")return;
  const button=document.createElement("button");
  const missing=()=>[...body.querySelectorAll("input[data-cp-answer]:not(:disabled)")].find(el=>!el.value.trim());
  if(cp){
   button.type="button";button.className="school-next-gap";
   button.onclick=()=>{
    const field=missing();
    if(!field)return;
    field.focus({preventScroll:true});
    field.scrollIntoView({block:"center",inline:"nearest",behavior:"instant"});
   };
   nav.append(button);
  }
  const sync=()=>{
   if(!nav.isConnected)return;
   updateTitle();
   if(!cp)return;
   const field=missing();
   button.hidden=!field;
   button.textContent="К пропуску";
   button.dataset.progress=count(student)+"/"+number;
   if(field)button.title="Пункт "+(Number(field.dataset.cpAnswer)+1);
  };
  // Watch this entry only. The content node is replaced on every pupil
  // switch, so no handlers are retained on the shared modal or document.
  const entry=body.querySelector("#cpProgress,#school711Progress,.sch-scale-entry .psy-six-state,#psyCapB .capb-state,.psy-mspss-progress");
  if(entry&&cp)new MutationObserver(sync).observe(entry,{childList:true,characterData:true,subtree:true});
  if(!cp){
   const panel=body.querySelector(".sch-scale-entry,#psyCapB,.psy-mspss-workspace,.psy-mspss-grid");
   if(panel){
    let frame=0;
    const schedule=()=>{if(!frame)frame=requestAnimationFrame(()=>{frame=0;sync()})};
    for(const evt of ["change","input","paste","keydown","click"])panel.addEventListener(evt,schedule);
   }
  }
  sync();
 }
 window.PSY_SCHOOL_ROSTER={suggest,activate,fields,mount,mark,reviewed,addOptions};
})();
