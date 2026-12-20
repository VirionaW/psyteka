"use strict";
(function(){
 // Каждая картинка привязана только к одной конкретной методике.
 // Цифра справа - позиция в отдельном атласе 20 проверенных соответствий.
 const methodIndex=new Map([
  ["Опросник Басса - Дарки",0],
  ["Самооценка Дембо – Рубинштейн",1],
  ["Рисунок семьи",2],
  ["Тест школьной тревожности",3],
  ["Лесенка",4],
  ["Оценка школьной мотивации",5],
  ["Корректурная проба Бурдона - Анфимова",6],
  ["Таблицы Шульте",7],
  ["Заучивание 10 слов",8],
  ["Стандартные прогрессивные матрицы Равена",9],
  ["Социометрическое исследование класса",10],
  ["Графический диктант",11],
  ["Последовательные картинки",12],
  ["Кубики Косса",13],
  ["Тест руки (Hand Test)",14],
  ["Методика классификации предметов",15],
  ["Тест зрительно-моторной интеграции Бендер",16],
  ["Шкала самооценки Розенберга (RSES)",17],
  ["Сильные стороны и трудности (SDQ)",18],
  ["Рисуночный тест фрустрации",19]
 ]);
 // Отдельные 19 иллюстраций из второго архива - только для соответствующих пунктов панели.
 const topicIndex=new Map([
  ["Адаптация",0],["Тревожность",1],["Самооценка",2],["Семья",3],
  ["Внимание",4],["СДВГ",5],["Настроение",6],["Агрессия",7],
  ["Общение",8],["Мотивация",9],["Мониторинг риска",10],["ПМПК",11]
 ]);
 const areaIndex=new Map([
  ["preschool",12],["school",13],["adults",14],["special",15],
  ["documents",16],["spt",17],["prevention",18]
 ]);
 function sprite(kind,number){
  const rows=4,cols=5;
  if(number<0||number>=((kind==="method")?20:19))return null;
  const el=document.createElement("span");
  el.className="psy-picture psy-picture-"+kind;
  el.setAttribute("aria-hidden","true");
  el.style.setProperty("--art-x",(number%cols)/(cols-1)*100+"%");
  el.style.setProperty("--art-y",Math.floor(number/cols)/(rows-1)*100+"%");
  return el;
 }
 function drawCards(){
  document.querySelectorAll("#catalog article.method").forEach(card=>{
   if(card.dataset.psyArtReady==="1")return;
   card.dataset.psyArtReady="1";
   const name=card.querySelector("h3")?.textContent?.trim()||"";
   const icon=card.querySelector(".glyph");
   if(!icon)return;
   const methodId=card.querySelector("[data-open]")?.dataset.open||"";
   const method=(window.PSY_CATALOG||[]).find(m=>String(m.id)===String(methodId));
   const studioImage=window.PSY_CONTENT_OVERRIDES?.methodImage?.(method)||{mode:"default",url:""};
   const placeholder=()=>{
    icon.replaceChildren();
    icon.className="glyph psy-studio-placeholder";
    const square=document.createElement("span");square.className="psy-studio-empty-square";square.setAttribute("aria-hidden","true");
    icon.append(square);card.classList.add("psy-no-art");card.classList.remove("psy-has-art");
    card.dataset.psyStudioImage="placeholder";
   };
   if(studioImage.mode==="custom"&&studioImage.url){
    const img=document.createElement("img");img.className="method-art-personal";img.src=studioImage.url;img.alt="";
    icon.replaceChildren(img);card.classList.add("psy-has-art");card.classList.remove("psy-no-art");
    card.dataset.psyStudioImage="custom";return;
   }
   if(studioImage.mode==="placeholder"){placeholder();return;}
   // Новые миниатюры 61-100 создаются в каталоге до этого скрипта.
   // Не удаляем их и не подменяем старым атласом.
   if(icon.querySelector(".method-art-tile, .method-art-personal")){
    card.classList.add("psy-has-art");
    card.classList.remove("psy-no-art");
    return;
   }
   const sourceName=method?.name||name;
   const index=methodIndex.get(sourceName);
   if(index===undefined){
    placeholder();
    return;
   }
   icon.replaceChildren(sprite("method",index));
   icon.classList.add("psy-art-glyph");
   card.classList.add("psy-has-art");
   card.classList.remove("psy-no-art");
  });
 }

 function drawSidebar(){
  // Панель разделов намеренно текстовая. Иллюстрации сохраняются только в карточках методик.
  const panel=document.querySelector(".sidebar");
  if(!panel)return;
  panel.querySelectorAll(".navicon, .psy-art-topic, .info-link > span[aria-hidden='true']").forEach(el=>el.remove());
 }
 function draw(){drawSidebar();drawCards();}
 window.PSY_ART={matchingMethods:methodIndex.size,panelPictures:0,decorate:draw};
 draw();
 const list=document.getElementById("catalog"),topics=document.getElementById("topics");
 if(list)new MutationObserver(drawCards).observe(list,{childList:true});
 if(topics)new MutationObserver(drawSidebar).observe(topics,{childList:true});
 if(new URLSearchParams(location.search).get("area")==="spt"){
  const tree=document.getElementById("informationGroup"),button=document.querySelector('[data-section="informationGroup"]');
  if(tree)tree.hidden=false;
  if(button)button.setAttribute("aria-expanded","true");
 }
})();
