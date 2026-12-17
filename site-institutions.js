"use strict";
(function(){
 // Local directory of public institution names. No personal data or searches
 // leave the browser. Source: municipal resolution 5189, 13 Aug 2026.
 const directory={"хабаровск":{"city":"Хабаровск","source":"https://docs.cntd.ru/document/408439304","date":"13.08.2026","entries":[["МБОУ кадетская школа № 1 имени Ф. Ф. Ушакова","Кадетская школа"],["МАОУ СОШ № 1 имени В. П. Чкалова","Школа"],["МБОУ СОШ № 1 имени С. В. Орлова","Школа"],["МБОУ гимназия № 1","Гимназия"],["МБОУ СОШ № 2 п. Березовка","Школа"],["МАОУ гимназия № 3","Гимназия"],["МАОУ гимназия № 4","Гимназия"],["МБОУ гимназия № 5","Гимназия"],["МБОУ СОШ № 6","Школа"],["МАОУ гимназия № 6","Гимназия"],["МБОУ гимназия № 7","Гимназия"],["МБОУ гимназия № 8","Гимназия"],["МБОУ СОШ № 9","Школа"],["МАОУ СШ № 10 имени Э. Д. Норполова","Школа"],["МБОУ СОШ № 12","Школа"],["МАОУ СШ № 13","Школа"],["МБОУ № 14","Школа"],["МБОУ СОШ № 15","Школа"],["МБОУ СОШ № 16","Школа"],["МАОУ СШ № 19","Школа"],["МБОУ СШ № 23","Школа"],["МБОУ СОШ № 24 имени Д. Желудкова","Школа"],["МАОУ СШ № 26 имени Р. Н. Филипова","Школа"],["МАОУ СШ № 27","Школа"],["МБОУ СОШ № 29","Школа"],["МБОУ СОШ № 30","Школа"],["МБОУ СОШ № 32","Школа"],["МАОУ СШ № 33","Школа"],["МАОУ СШ № 35","Школа"],["МБОУ СОШ № 38","Школа"],["МБОУ СОШ № 39","Школа"],["МАОУ СШ № 40 имени Г. К. Жукова","Школа"],["МБОУ СОШ № 43","Школа"],["МБОУ СОШ № 44","Школа"],["МБОУ СОШ № 46","Школа"],["МАОУ СШ № 47","Школа"],["МБОУ СШ № 49 имени героев-даманцев","Школа"],["МАОУ СШ № 51","Школа"],["МБОУ СОШ № 52","Школа"],["МБОУ СОШ № 56","Школа"],["МАОУ СШ № 58","Школа"],["МБОУ СОШ № 62","Школа"],["МАОУ СШ № 66","Школа"],["МБОУ СОШ № 67","Школа"],["МБОУ СОШ № 68","Школа"],["МБОУ СОШ № 70","Школа"],["МБОУ СОШ № 72","Школа"],["МБОУ СШ № 76 имени А. А. Есягина","Школа"],["МАОУ СОШ № 77","Школа"],["МАОУ СШ с УИОП № 80","Школа"],["МБОУ СШ № 83","Школа"],["МБОУ СОШ № 85","Школа"],["МБОУ Средняя школа № 87","Школа"],["МАОУ «Школа МЧС»","Школа"],["МАОУ «Экономическая гимназия»","Гимназия"],["МАОУ СШ «Успех»","Школа"],["МБОУ лицей «РИТМ»","Лицей"],["МБОУ лицей «Вектор»","Лицей"],["МАОУ лицей «Ступени»","Лицей"],["МАОУ лицей «Звездный»","Лицей"],["МАОУ «Математический лицей»","Лицей"],["МБОУ «Правовой лицей»","Лицей"],["МАОУ «Академический лицей им. Таранца А. В.»","Лицей"],["МАОУ «ЛИТ»","Лицей"],["МАОУ «Военно-морской лицей»","Лицей"],["МАОУ «Политехнический лицей»","Лицей"],["МАОУ «МПЛ»","Лицей"],["МБОУ «Волочаевский лицей»","Лицей"],["МАОУ НОШ «Открытие»","Начальная школа"],["МАОУ НОШ «Первые шаги»","Начальная школа"],["МАДОУ Детский сад № 1","Детский сад"],["МАДОУ Детский сад № 2","Детский сад"],["МБДОУ Детский сад № 3","Детский сад"],["МАДОУ Детский сад № 4","Детский сад"],["МАДОУ Детский сад № 5","Детский сад"],["МАДОУ Детский сад № 7","Детский сад"],["МАДОУ Детский сад № 9","Детский сад"],["МАДОУ Детский сад № 13","Детский сад"],["МАДОУ Детский сад № 14","Детский сад"],["МАДОУ Детский сад № 15","Детский сад"],["МАДОУ Детский сад № 17","Детский сад"],["МБДОУ Детский сад № 18","Детский сад"],["МАДОУ Детский сад № 19","Детский сад"],["МАДОУ Детский сад № 20","Детский сад"],["МАДОУ Детский сад № 23","Детский сад"],["МАДОУ Детский сад № 24 «Теремок»","Детский сад"],["МАДОУ Детский сад № 25","Детский сад"],["МАДОУ Детский сад № 26","Детский сад"],["МАДОУ Детский сад № 27","Детский сад"],["МАДОУ Детский сад № 29","Детский сад"],["МАДОУ Детский сад № 30","Детский сад"],["МАДОУ Детский сад № 32 «Росинка»","Детский сад"],["МАДОУ Детский сад № 33","Детский сад"],["МАДОУ Детский сад № 34","Детский сад"],["МАДОУ Детский сад № 36","Детский сад"],["МАДОУ Детский сад № 38","Детский сад"],["МАДОУ Детский сад № 40","Детский сад"],["МАДОУ Детский сад № 41","Детский сад"],["МАДОУ Детский сад № 48","Детский сад"],["МАДОУ Детский сад № 49","Детский сад комбинированного вида"],["МАДОУ Детский сад № 50","Детский сад"],["МАДОУ Детский сад № 51","Детский сад"],["МАДОУ Детский сад № 57","Детский сад"],["МАДОУ Детский сад № 62","Детский сад"],["МАДОУ Детский сад № 71","Детский сад"],["МАДОУ Детский сад № 75","Детский сад"],["МАДОУ Детский сад № 77","Детский сад комбинированного вида"],["МАДОУ Детский сад № 78","Детский сад"],["МАДОУ Детский сад № 80","Детский сад"],["МАДОУ Детский сад № 82","Детский сад"],["МАДОУ Детский сад № 83","Детский сад"],["МАДОУ Детский сад № 90","Детский сад"],["МАДОУ Детский сад № 100","Детский сад"],["МАДОУ Детский сад № 104","Детский сад"],["МАДОУ Детский сад № 106","Детский сад"],["МАДОУ Детский сад № 107","Детский сад"],["МАДОУ Детский сад № 111","Детский сад"],["МБДОУ Детский сад № 122","Детский сад"],["МБДОУ Детский сад № 126","Детский сад"],["МАДОУ Детский сад № 128","Детский сад"],["МАДОУ Детский сад № 133","Детский сад"],["МАДОУ Детский сад № 137","Детский сад"],["МАДОУ Детский сад № 138","Детский сад"],["МАДОУ Детский сад № 140","Детский сад"],["МАДОУ Детский сад № 143","Детский сад"],["МАДОУ «Березка»","Детский сад"]]}};
 const norm=s=>String(s||"").toLocaleLowerCase("ru").replace(/ё/g,"е").replace(/[^а-яa-z0-9]+/g," ").trim();
 const cityKey=s=>norm(s).replace(/^(?:г|город)\s+/,"").trim();
 const schoolTypes=new Set(["Школа","Основная общеобразовательная школа","Средняя общеобразовательная школа"]);
 const preTypes=new Set(["Детский сад"]);
 function get(city,type,query=""){
  const data=directory[cityKey(city)];if(!data)return {data:null,total:0,items:[]};
  const items=data.entries.filter(([name,kind])=>schoolTypes.has(type)?["Школа","Гимназия","Лицей","Начальная школа","Кадетская школа"].includes(kind):preTypes.has(type)?kind.startsWith("Детский сад"):kind===type);
  const tokens=norm(query).split(" ").filter(Boolean);
  const search=([name,kind])=>{const words=norm(name+" "+kind+" "+(/(?:^|\s)(?:СОШ|СШ|НОШ)(?:\s|$)/u.test(name)?"школа общеобразовательная средняя":""));return tokens.every(t=>/^\d+$/.test(t)?words.split(" ").some(w=>/^\d+$/.test(w)&&w.startsWith(t)):words.includes(t));};
  const numberQuery=tokens.find(t=>/^\d+$/.test(t));
  const matchingNumber=name=>numberQuery?(norm(name).split(" ").find(w=>/^\d+$/.test(w)&&w.startsWith(numberQuery))||""):"";
  const sorted=items.filter(search).sort((a,b)=>{
   if(numberQuery){const x=matchingNumber(a[0]),y=matchingNumber(b[0]);const rank=Number(x!==numberQuery)-Number(y!==numberQuery);if(rank)return rank;const n=Number(x)-Number(y);if(n)return n;}
   return a[0].localeCompare(b[0],"ru",{numeric:true});
  });
  return {data,total:items.length,items:sorted};
 }
 function mount(){
  const $=id=>document.getElementById(id);
  const input=$("accOrganization"),city=$("accCity"),type=$("accWorkplace"),host=$("accOrgOptions"),toggle=$("accOrgOpen"),status=$("accOrgStatus"),source=$("accOrgSource"),root=$("accOrgLookup");
  if(!input||!city||!type||!host||!toggle||!status||!source||!root)return;
  let active=-1,items=[];
  function close(){host.hidden=true;input.setAttribute("aria-expanded","false");toggle.setAttribute("aria-expanded","false");input.removeAttribute("aria-activedescendant");active=-1;}
  function highlight(i){active=i;[...host.children].forEach((el,j)=>el.setAttribute("aria-selected",String(j===i)));if(i>=0){input.setAttribute("aria-activedescendant","psyOrgOption"+i);host.children[i]?.scrollIntoView({block:"nearest"});}else input.removeAttribute("aria-activedescendant");}
  function choose(i){if(!items[i])return;input.value=items[i][0];input.dispatchEvent(new Event("change",{bubbles:true}));close();input.focus({preventScroll:true});}
  function render(show=false,all=false){
   const result=get(city.value,type.value,all?"":input.value);items=result.items;active=-1;input.removeAttribute("aria-activedescendant");host.replaceChildren();
   source.hidden=!result.data;if(result.data)source.href=result.data.source;
   status.textContent=!city.value.trim()?"Сначала укажите город.":!result.data?"Справочник для этого города еще не подключен. Название можно ввести вручную.":!result.total?"Для этого типа учреждения в справочнике пока нет записей. Можно ввести название вручную.":!items.length?"Совпадений нет. Можно ввести название вручную.":"В справочнике: "+result.total+". Начните вводить название или номер либо откройте весь список.";
   if(!show||!items.length||input.disabled){close();return;}
   items.forEach(([name,kind],i)=>{const option=document.createElement("div");option.id="psyOrgOption"+i;option.className="psy-org-option";option.setAttribute("role","option");option.setAttribute("aria-selected","false");const title=document.createElement("strong"),sub=document.createElement("small");title.textContent=name;sub.textContent=kind+" · "+result.data.city;option.append(title,sub);option.addEventListener("pointerdown",e=>e.preventDefault());option.addEventListener("click",()=>choose(i));host.append(option);});
   host.hidden=false;input.setAttribute("aria-expanded","true");toggle.setAttribute("aria-expanded","true");
  }
  input.addEventListener("input",()=>render(true));
  input.addEventListener("focus",()=>render(true));
  toggle.addEventListener("click",()=>{if(!host.hidden){close();return;}input.focus({preventScroll:true});render(true,true);});
  [city,type].forEach(el=>el.addEventListener("change",()=>render(false)));
  city.addEventListener("input",()=>render(false));
  input.addEventListener("keydown",e=>{
   if(e.key==="Escape"){close();return;}
   if(e.key==="Tab"){close();return;}
   if(e.key==="ArrowDown"||e.key==="ArrowUp"){e.preventDefault();if(host.hidden)render(true,true);if(!items.length)return;highlight(e.key==="ArrowDown"?(active+1)%items.length:(active<0?items.length-1:(active-1+items.length)%items.length));}
   else if(e.key==="Enter"&&!host.hidden&&active>=0){e.preventDefault();choose(active);}
  });
  document.addEventListener("pointerdown",e=>{if(!root.contains(e.target))close();});
  root.addEventListener("focusout",e=>{if(!root.contains(e.relatedTarget))close();});
  render(false);
 }
 window.PSY_INSTITUTIONS=Object.freeze({mount,get});
})();