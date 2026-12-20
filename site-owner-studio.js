"use strict";
/* Metolaria owner studio.
   Uses the existing versioned public-content table and storage. It never rewrites
   assessment answers, scoring keys or saved pupil results. */
(async function(){
 const OWNER_KEY="owner:studio:catalog_settings";
 const CUSTOM_KEY="owner:studio:custom_methods";
 const BUCKET="psy-method-assets";
 const identity=window.PSY_IDENTITY;
 try{await Promise.resolve(identity?.ready)}catch(_){}
 if(!identity?.user?.email_confirmed_at||identity.role!=="owner")return;
 const client=identity.client||window.PSY_AUTH_CLIENT;
 if(!client)return;

 const defaults={cardHeight:300,radius:18,gap:18,imageSize:82,titleSize:17,padding:18,buttonAlign:"stretch",colorDrawing:"#c85f5f",colorProjective:"#b56b75",colorQuestionnaire:"#398a67",colorTest:"#4d8fb5",colorInterview:"#a27b3f",colorSociometry:"#8066ad",colorProgram:"#5f7f91"};
 const tones=["green","lightgreen","yellow","orange","red","neutral"];
 let live=new Map(),settings={...defaults},current=null,currentMeta={},pendingImage=null,customIds=new Set();

 const el=(tag,cls,txt)=>{
  const n=document.createElement(tag);
  if(cls)n.className=cls;
  if(txt!==undefined)n.textContent=txt;
  return n;
 };
 const safeJSON=(value,fallback)=>{
  try{return value?JSON.parse(value):fallback}catch(_){return fallback}
 };
 const key=(id,field)=>"method:"+encodeURIComponent(String(id))+":"+field;
 const metaKey=id=>"method:"+encodeURIComponent(String(id))+":studio";
 const slug=value=>String(value||"method").toLowerCase().replace(/ё/g,"е").replace(/[^a-zа-я0-9]+/gi,"-").replace(/^-+|-+$/g,"").slice(0,42)||"method";
 const cleanUrl=value=>{
  const v=String(value||"").trim();
  if(!v)return "";
  try{const u=new URL(v,location.origin);return u.protocol==="https:"?u.href:""}catch(_){return ""}
 };
 const tell=(node,msg,error=false)=>{
  if(!node)return;
  node.textContent=msg||"";
  node.classList.toggle("is-error",!!error);
 };
 async function refreshLive(){
  const {data,error}=await client.from("psy_site_content_live").select("content_key,content_value");
  if(error)throw error;
  live=new Map((data||[]).map(x=>[x.content_key,x.content_value]));
  settings={...defaults,...safeJSON(live.get(OWNER_KEY),{})};
  const customs=safeJSON(live.get(CUSTOM_KEY),[]);
  customIds=new Set(Array.isArray(customs)?customs.map(x=>String(x.id)) : []);
  if(Array.isArray(customs)&&Array.isArray(window.PSY_CATALOG)){
   for(const item of customs){
    if(!item||!item.id||!item.name)continue;
    const at=window.PSY_CATALOG.findIndex(x=>String(x.id)===String(item.id));
    if(at>=0)Object.assign(window.PSY_CATALOG[at],item,{psyOwnerCustom:true});
    else window.PSY_CATALOG.push({...item,psyOwnerCustom:true});
   }
  }
  applySettings(settings);
 }
 async function publishRows(rows){
  const payload=rows.map(row=>({content_key:row[0],content_value:row[1]}));
  const {error}=await client.from("psy_site_content_versions").insert(payload);
  if(error)throw error;
  await refreshLive();
  try{await window.PSY_CONTENT_OVERRIDES?.load?.()}catch(_){}
  window.PSY_READINESS?.refresh?.();
  window.PSY_RENDER_CATALOG?.();
 }
 function applySettings(value){
  const s={...defaults,...value};
  const root=document.documentElement;
  root.style.setProperty("--psy-studio-card-height",Math.max(220,Math.min(560,Number(s.cardHeight)||defaults.cardHeight))+"px");
  root.style.setProperty("--psy-studio-card-radius",Math.max(0,Math.min(40,Number(s.radius)||0))+"px");
  root.style.setProperty("--psy-studio-card-gap",Math.max(4,Math.min(40,Number(s.gap)||defaults.gap))+"px");
  root.style.setProperty("--psy-studio-card-image",Math.max(42,Math.min(130,Number(s.imageSize)||defaults.imageSize))+"px");
  root.style.setProperty("--psy-studio-card-title",Math.max(13,Math.min(26,Number(s.titleSize)||defaults.titleSize))+"px");
  root.style.setProperty("--psy-studio-card-padding",Math.max(10,Math.min(34,Number(s.padding)||defaults.padding))+"px");
  const map={left:"flex-start",center:"center",right:"flex-end",stretch:"stretch"};
  root.style.setProperty("--psy-studio-card-action",map[s.buttonAlign]||"stretch");
  root.style.setProperty("--psy-studio-action-width",s.buttonAlign==="stretch"?"100%":"auto");
  [["drawing","colorDrawing"],["projective","colorProjective"],["questionnaire","colorQuestionnaire"],["test","colorTest"],["interview","colorInterview"],["sociometry","colorSociometry"],["program","colorProgram"]].forEach(([kind,name])=>root.style.setProperty("--psy-kind-"+kind,s[name]||defaults[name]));
 }

 const launch=el("button","psy-owner-studio-launch","✎ Панель");
 launch.type="button";launch.setAttribute("aria-controls","psyOwnerStudio");launch.setAttribute("aria-expanded","false");
 const panel=el("aside","psy-owner-studio");panel.id="psyOwnerStudio";panel.hidden=true;
 panel.innerHTML=
  '<div class="psy-owner-studio-head"><div><strong>Панель Метоларии</strong><small>Ручное управление сайтом · только владелец</small></div><button class="psy-owner-studio-close" type="button" aria-label="Закрыть">×</button></div>'+
  '<div class="psy-owner-studio-tabs" role="tablist"><button type="button" data-studio-tab="design" aria-pressed="true">Дизайн</button><button type="button" data-studio-tab="method" aria-pressed="false">Методика</button><button type="button" data-studio-tab="new" aria-pressed="false">＋ Новая</button></div>'+
  '<div class="psy-owner-studio-body">'+
   '<section class="psy-owner-studio-section" data-studio-section="design">'+
    '<h3>Все карточки сразу</h3><p>Эти настройки применяются ко всему школьному каталогу, а не к одной карточке.</p>'+

    '<label>Минимальная высота карточки<div class="psy-studio-range-row"><input type="range" min="220" max="560" step="10" data-setting="cardHeight"><output></output></div></label>'+
    '<label>Скругление углов<div class="psy-studio-range-row"><input type="range" min="0" max="40" step="1" data-setting="radius"><output></output></div></label>'+
    '<label>Расстояние между карточками<div class="psy-studio-range-row"><input type="range" min="4" max="40" step="1" data-setting="gap"><output></output></div></label>'+
    '<label>Размер картинки<div class="psy-studio-range-row"><input type="range" min="42" max="130" step="2" data-setting="imageSize"><output></output></div></label>'+
    '<label>Размер названия<div class="psy-studio-range-row"><input type="range" min="13" max="26" step="1" data-setting="titleSize"><output></output></div></label>'+
    '<label>Внутренний отступ<div class="psy-studio-range-row"><input type="range" min="10" max="34" step="1" data-setting="padding"><output></output></div></label>'+
    '<label>Кнопка на карточке<select data-setting="buttonAlign"><option value="stretch">На всю ширину</option><option value="left">Слева</option><option value="center">По центру</option><option value="right">Справа</option></select></label>'+
    '<div class="psy-studio-divider"></div><h4>Цвета по виду методики</h4><p>Цвет применяется автоматически к карточке, плашкам и кнопке. Новая методика тоже получит цвет своего вида.</p>'+
    '<div class="psy-studio-color-grid"><label>Рисуночные<input type="color" data-setting="colorDrawing"></label><label>Проективные<input type="color" data-setting="colorProjective"></label><label>Опросники и анкеты<input type="color" data-setting="colorQuestionnaire"></label><label>Пробы и тесты<input type="color" data-setting="colorTest"></label><label>Беседы и наблюдение<input type="color" data-setting="colorInterview"></label><label>Социометрия<input type="color" data-setting="colorSociometry"></label><label>Программы и подборки<input type="color" data-setting="colorProgram"></label></div>'+
    '<div class="psy-studio-actions"><button class="psy-studio-btn psy-studio-primary" type="button" id="psyStudioSaveDesign">Сохранить для сайта</button><button class="psy-studio-btn" type="button" id="psyStudioResetDesign">Исходные размеры</button></div><p class="psy-studio-status" id="psyStudioDesignStatus"></p>'+
   '</section>'+
   '<section class="psy-owner-studio-section" data-studio-section="method" hidden>'+
    '<h3>Карточка и портфолио</h3><p id="psyStudioMethodHint"></p>'+
    '<label>Найти методику<input type="search" id="psyStudioMethodSearch" placeholder="Название или автор"></label>'+
    '<label>Методика<select id="psyStudioMethodSelect"></select></label>'+
    '<div class="psy-studio-grid2"><label>Название<input id="psyStudioName"></label><label>Автор<input id="psyStudioAuthor"></label></div>'+
    '<div class="psy-studio-grid2"><label>Вид<input id="psyStudioType"></label><label>Возраст<input id="psyStudioAge"></label></div>'+
    '<label>Количество вопросов / заданий<input id="psyStudioCount"></label>'+
    '<label>Описание карточки<textarea id="psyStudioSummary"></textarea></label>'+
    '<label>Цель в портфолио<textarea id="psyStudioGoal"></textarea></label>'+
    '<div class="psy-studio-grid2"><label>Статус<select id="psyStudioStatus"><option value="red">Красный · в разработке</option><option value="yellow">Желтый · частично готова</option><option value="green">Зеленый · полностью готова</option></select></label><label>Ссылка на источник<input type="url" id="psyStudioSource" placeholder="https://..."></label></div>'+
    '<div class="psy-studio-divider"></div><h4>Картинка карточки</h4>'+
    '<div class="psy-studio-preview" id="psyStudioImagePreview"><span>Исходная картинка или пустой квадрат</span></div>'+
    '<label>Загрузить JPG, PNG или WebP<input type="file" id="psyStudioImageFile" accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"></label>'+
    '<div class="psy-studio-actions"><button class="psy-studio-btn" type="button" id="psyStudioImageDefault">Исходная</button><button class="psy-studio-btn" type="button" id="psyStudioImageNone">Без картинки</button></div>'+
    '<div class="psy-studio-divider"></div><div class="psy-studio-scale-head"><h4>Шкалы</h4><button class="psy-studio-btn" type="button" id="psyStudioAddScale">＋ Шкала</button></div><p>Название, минимум, максимум и при необходимости цветные уровни. Они используются в портфолио, но сами по себе не меняют формулу подсчета.</p><div id="psyStudioScales"></div>'+
    '<div class="psy-studio-divider"></div><h4>Файлы методики</h4><div class="psy-studio-file-row"><label>Что загружаем<select id="psyStudioAssetKind"><option value="guide">Методика / руководство</option><option value="combined">Руководство + бланк</option><option value="blank">Бланк</option><option value="questionnaire">Полный опросник</option></select></label><label>PDF или DOCX<input type="file" id="psyStudioAssetFile" accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"></label></div><button class="psy-studio-btn" type="button" id="psyStudioUploadAsset">Прикрепить файл</button>'+
    '<div class="psy-studio-divider"></div><div class="psy-studio-actions"><button class="psy-studio-btn psy-studio-primary" type="button" id="psyStudioSaveMethod">Сохранить методику</button><button class="psy-studio-btn" type="button" id="psyStudioOpenMethod">Открыть портфолио</button><button class="psy-studio-btn" type="button" id="psyStudioEditLayout">Двигать блоки портфолио</button></div><p class="psy-studio-status" id="psyStudioMethodStatus"></p>'+
   '</section>'+
   '<section class="psy-owner-studio-section" data-studio-section="new" hidden>'+
    '<h3>Добавить карточку методики</h3><p>Создается новая карточка. После сохранения ее можно выбрать во вкладке «Методика» и заполнить портфолио, шкалы, картинку и файлы.</p>'+
    '<label>Название<input id="psyStudioNewName"></label>'+
    '<div class="psy-studio-grid2"><label>Автор<input id="psyStudioNewAuthor"></label><label>Направление<input id="psyStudioNewTheme" placeholder="Например, Тревожность"></label></div>'+
    '<div class="psy-studio-grid2"><label>Вид<input id="psyStudioNewType" value="Опросник"></label><label>Возраст<input id="psyStudioNewAge"></label></div>'+
    '<label>Количество<input id="psyStudioNewCount"></label><label>Краткое описание<textarea id="psyStudioNewSummary"></textarea></label><label>Цель<textarea id="psyStudioNewGoal"></textarea></label>'+
    '<button class="psy-studio-btn psy-studio-primary" type="button" id="psyStudioCreateMethod">Создать карточку</button><p class="psy-studio-status" id="psyStudioNewStatus"></p>'+
   '</section>'+
  '</div>';
 document.body.append(launch,panel);

 const q=id=>panel.querySelector("#"+id);
 const sections=Array.from(panel.querySelectorAll("[data-studio-section]"));
 const tabButtons=Array.from(panel.querySelectorAll("[data-studio-tab]"));
 function switchTab(name){
  tabButtons.forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.studioTab===name)));
  sections.forEach(s=>s.hidden=s.dataset.studioSection!==name);
 }
 launch.addEventListener("click",()=>{panel.hidden=false;launch.setAttribute("aria-expanded","true");});
 panel.querySelector(".psy-owner-studio-close").addEventListener("click",()=>{panel.hidden=true;launch.setAttribute("aria-expanded","false");});
 tabButtons.forEach(b=>b.addEventListener("click",()=>switchTab(b.dataset.studioTab)));

 const designStatus=q("psyStudioDesignStatus");
 const settingInputs=Array.from(panel.querySelectorAll("[data-setting]"));
 function fillSettings(){
  settingInputs.forEach(input=>{
   const name=input.dataset.setting;
   input.value=settings[name]??defaults[name];
   const out=input.parentElement?.querySelector("output");
   if(out)out.value=String(input.value)+(name==="radius"||name==="gap"||name==="imageSize"||name==="titleSize"||name==="padding"||name==="cardHeight"?" px":"");
  });
 }
 function collectSettings(){
  const out={...settings};
  settingInputs.forEach(input=>{out[input.dataset.setting]=input.type==="range"?Number(input.value):input.value});
  return out;
 }
 settingInputs.forEach(input=>input.addEventListener("input",()=>{
  const out=input.parentElement?.querySelector("output");
  if(out)out.value=String(input.value)+" px";
  settings=collectSettings();applySettings(settings);
 }));
 q("psyStudioSaveDesign").addEventListener("click",async()=>{
  tell(designStatus,"Сохраняем...");
  try{settings=collectSettings();await publishRows([[OWNER_KEY,JSON.stringify(settings)]]);tell(designStatus,"Оформление опубликовано для всего каталога.");}
  catch(e){tell(designStatus,"Не удалось сохранить: "+(e?.message||"ошибка"),true)}
 });
 q("psyStudioResetDesign").addEventListener("click",()=>{
  settings={...defaults};fillSettings();applySettings(settings);tell(designStatus,"Показаны исходные размеры. Нажмите «Сохранить», чтобы опубликовать.");
 });

 const search=q("psyStudioMethodSearch"),select=q("psyStudioMethodSelect"),methodStatus=q("psyStudioMethodStatus");
 const fields={
  name:q("psyStudioName"),author:q("psyStudioAuthor"),type:q("psyStudioType"),age:q("psyStudioAge"),count:q("psyStudioCount"),
  summary:q("psyStudioSummary"),goal:q("psyStudioGoal"),status:q("psyStudioStatus"),source:q("psyStudioSource")
 };
 const imagePreview=q("psyStudioImagePreview"),imageFile=q("psyStudioImageFile"),scalesRoot=q("psyStudioScales");
 function catalog(){return Array.isArray(window.PSY_CATALOG)?window.PSY_CATALOG:[]}
 function details(m){
  const d=window.PSY_FULL_METHODS?.[m?.name]||{};
  const p=window.PSY_PORTFOLIO_EDITS?.[m?.name]||{};
  return window.PSY_SCHOOL_CARDS?.compose?.(m,d,p,window.PSY_GUIDE_STANDARD)||{};
 }
 function shown(m,f,fallback){
  const v=live.get(key(m.id,f));
  return typeof v==="string"?v:(fallback??"");
 }
 function metaFor(m){return safeJSON(live.get(metaKey(m.id)),{})||{}}
 function deriveScales(m){
  const d=window.PSY_FULL_METHODS?.[m?.name]||{};
  if(!Array.isArray(d.scales))return [];
  return d.scales.map(s=>{
   let max=Number.isFinite(s.max)?Number(s.max):Array.isArray(s.q)?s.q.length:Array.isArray(s.items)?s.items.length:0;
   let min=Number.isFinite(s.min)?Number(s.min):0;
   return {name:String(s.name||"Шкала"),min,max,ranges:[]};
  }).filter(s=>s.max>s.min);
 }
 function refillMethods(){
  const list=catalog(),query=search.value.trim().toLocaleLowerCase("ru"),before=select.value;
  select.replaceChildren();
  list.filter(m=>[m.name,m.author,m.theme].join(" ").toLocaleLowerCase("ru").includes(query)).forEach(m=>{
   const option=new Option(m.name,String(m.id));select.add(option);
  });
  if(Array.from(select.options).some(o=>o.value===before))select.value=before;
  if(!select.value&&select.options.length)select.selectedIndex=0;
  loadMethod();
 }
 function renderImage(){
  imagePreview.replaceChildren();
  const mode=currentMeta.imageMode||"default";
  if(mode==="custom"&&currentMeta.image){
   const img=el("img");img.src=currentMeta.image;img.alt="Предпросмотр";imagePreview.append(img);
  }else if(mode==="placeholder"){
   imagePreview.append(el("span",null,"Пустой квадрат"));
  }else imagePreview.append(el("span",null,"Исходная картинка, если она есть"));
 }
 function makeLevel(level={}){
  const row=el("div","psy-studio-level");
  const from=el("input");from.type="number";from.className="psy-level-from";from.value=level.from??0;from.title="От";
  const to=el("input");to.type="number";to.className="psy-level-to";to.value=level.to??0;to.title="До";
  const tone=el("select");tone.className="psy-level-tone";
  tones.forEach(x=>tone.add(new Option(x,x)));tone.value=level.color||"neutral";
  const title=el("input");title.type="text";title.className="psy-level-title";title.placeholder="Название уровня";title.value=level.title||"";
  const del=el("button","psy-studio-mini","×");del.type="button";del.title="Удалить уровень";del.addEventListener("click",()=>row.remove());
  row.append(from,to,tone,title,del);return row;
 }
 function makeScale(scale={name:"Новая шкала",min:0,max:10,ranges:[]}){
  const box=el("div","psy-studio-scale");
  const head=el("div","psy-studio-scale-head"),strong=el("strong",null,scale.name||"Шкала"),del=el("button","psy-studio-mini","×");
  del.type="button";del.title="Удалить шкалу";del.addEventListener("click",()=>box.remove());head.append(strong,del);
  const grid=el("div","psy-studio-grid3");
  const nameLabel=el("label",null,"Название"),name=el("input");name.className="psy-scale-name";name.value=scale.name||"";nameLabel.append(name);
  const minLabel=el("label",null,"Мин."),min=el("input");min.type="number";min.className="psy-scale-min";min.value=Number.isFinite(scale.min)?scale.min:0;minLabel.append(min);
  const maxLabel=el("label",null,"Макс."),max=el("input");max.type="number";max.className="psy-scale-max";max.value=Number.isFinite(scale.max)?scale.max:10;maxLabel.append(max);
  grid.append(nameLabel,minLabel,maxLabel);
  const levels=el("div","psy-studio-scale-levels");(scale.ranges||[]).forEach(x=>levels.append(makeLevel(x)));
  const add=el("button","psy-studio-btn","＋ Уровень");add.type="button";add.addEventListener("click",()=>levels.append(makeLevel({from:Number(min.value)||0,to:Number(max.value)||0,color:"neutral",title:""})));
  box.append(head,grid,levels,add);name.addEventListener("input",()=>strong.textContent=name.value||"Шкала");
  return box;
 }
 function renderScales(scales){
  scalesRoot.replaceChildren();(scales||[]).forEach(s=>scalesRoot.append(makeScale(s)));
 }
 function collectScales(){
  return Array.from(scalesRoot.querySelectorAll(".psy-studio-scale")).map(box=>{
   const min=Number(box.querySelector(".psy-scale-min").value),max=Number(box.querySelector(".psy-scale-max").value);
   const ranges=Array.from(box.querySelectorAll(".psy-studio-level")).map(row=>({
    from:Number(row.querySelector(".psy-level-from").value),to:Number(row.querySelector(".psy-level-to").value),
    color:row.querySelector(".psy-level-tone").value,title:row.querySelector(".psy-level-title").value.trim()
   })).filter(x=>Number.isFinite(x.from)&&Number.isFinite(x.to)&&x.to>=x.from);
   return {name:box.querySelector(".psy-scale-name").value.trim(),min,max,ranges};
  }).filter(s=>s.name&&Number.isFinite(s.min)&&Number.isFinite(s.max)&&s.max>s.min);
 }
 function loadMethod(){
  current=catalog().find(m=>String(m.id)===String(select.value))||null;
  pendingImage=null;imageFile.value="";
  if(!current){
   q("psyStudioMethodHint").textContent="На этой странице каталог методик не загружен. Откройте библиотеку.";
   Object.values(fields).forEach(x=>x.disabled=true);renderScales([]);return;
  }
  Object.values(fields).forEach(x=>x.disabled=false);
  const card=details(current);
  fields.name.value=shown(current,"name",current.name);
  fields.author.value=shown(current,"author",card.author||current.author||"");
  fields.type.value=shown(current,"type",card.type||current.format||"");
  fields.age.value=shown(current,"age",card.age||current.age||"");
  fields.count.value=shown(current,"count",card.quantity||current.count||"");
  fields.summary.value=shown(current,"summary",card.summary||current.goal||"");
  fields.goal.value=shown(current,"goal",window.PSY_PORTFOLIO_EDITS?.[current.name]?.goal||window.PSY_FULL_METHODS?.[current.name]?.goal||current.goal||"");
  currentMeta=metaFor(current);
  fields.status.value=currentMeta.status||window.PSY_READINESS?.status?.(current)||"red";
  fields.source.value=currentMeta.source||current.source||"";
  renderImage();renderScales(Array.isArray(currentMeta.scales)?currentMeta.scales:deriveScales(current));
  q("psyStudioMethodHint").textContent=customIds.has(String(current.id))?"Карточка создана вручную в панели.":"Стабильный ID: "+current.id;
  tell(methodStatus,"");
 }
 search.addEventListener("input",refillMethods);select.addEventListener("change",loadMethod);
 q("psyStudioAddScale").addEventListener("click",()=>scalesRoot.append(makeScale()));
 imageFile.addEventListener("change",()=>{
  const file=imageFile.files?.[0];pendingImage=file||null;
  if(!file)return renderImage();
  const url=URL.createObjectURL(file);imagePreview.replaceChildren();const img=el("img");img.src=url;img.alt="Предпросмотр новой картинки";img.onload=()=>setTimeout(()=>URL.revokeObjectURL(url),5000);imagePreview.append(img);
 });
 q("psyStudioImageDefault").addEventListener("click",()=>{pendingImage=null;imageFile.value="";currentMeta.imageMode="default";currentMeta.image="";renderImage();});
 q("psyStudioImageNone").addEventListener("click",()=>{pendingImage=null;imageFile.value="";currentMeta.imageMode="placeholder";currentMeta.image="";renderImage();});
 async function uploadImage(file,m){
  if(!file)return "";
  if(file.size<1||file.size>5*1024*1024)throw new Error("Картинка должна быть не больше 5 МБ.");
  const byMime={"image/jpeg":"jpg","image/png":"png","image/webp":"webp"};
  const ext=byMime[file.type]||file.name.split(".").pop().toLowerCase();
  if(!["jpg","jpeg","png","webp"].includes(ext))throw new Error("Разрешены JPG, PNG и WebP.");
  const path="method-images/"+slug(m.id)+"/"+Date.now().toString(36)+"-"+crypto.randomUUID().replace(/-/g,"").slice(0,12)+"."+ext.replace("jpeg","jpg");
  const {error}=await client.storage.from(BUCKET).upload(path,file,{upsert:false,contentType:file.type||"image/"+ext});
  if(error)throw error;
  return client.storage.from(BUCKET).getPublicUrl(path).data?.publicUrl||"";
 }
 q("psyStudioSaveMethod").addEventListener("click",async()=>{
  if(!current)return;
  tell(methodStatus,"Сохраняем...");
  const saveButton=q("psyStudioSaveMethod");saveButton.disabled=true;
  try{
   if(fields.source.value.trim()&&!cleanUrl(fields.source.value))throw new Error("Ссылка должна начинаться с https://");
   if(pendingImage){
    currentMeta.image=await uploadImage(pendingImage,current);
    currentMeta.imageMode="custom";pendingImage=null;imageFile.value="";
   }
   const scales=collectScales();
   currentMeta={...currentMeta,status:fields.status.value,source:cleanUrl(fields.source.value),scales,updatedAt:new Date().toISOString()};
   const rows=[
    [key(current.id,"name"),fields.name.value.trim()],
    [key(current.id,"author"),fields.author.value.trim()],
    [key(current.id,"type"),fields.type.value.trim()],
    [key(current.id,"age"),fields.age.value.trim()],
    [key(current.id,"count"),fields.count.value.trim()],
    [key(current.id,"summary"),fields.summary.value.trim()],
    [key(current.id,"goal"),fields.goal.value.trim()],
    [key(current.id,"indicators"),scales.map(x=>x.name).join("\n")],
    [metaKey(current.id),JSON.stringify(currentMeta)]
   ];
   await publishRows(rows);renderImage();tell(methodStatus,"Сохранено и опубликовано. Карточка, портфолио, статус и шкалы обновлены.");
  }catch(e){tell(methodStatus,"Не удалось сохранить: "+(e?.message||"ошибка"),true)}
  finally{saveButton.disabled=false}
 });
 q("psyStudioOpenMethod").addEventListener("click",()=>{
  if(!current)return;
  const button=document.querySelector('[data-open="'+CSS.escape(String(current.id))+'"]');
  if(button){panel.hidden=true;launch.setAttribute("aria-expanded","false");button.click();return}
  location.href="/library.html?method="+encodeURIComponent(current.id);
 });
 q("psyStudioEditLayout").addEventListener("click",()=>{
  const button=document.getElementById("psyMethodEdit");
  if(button&&!button.hidden&&!button.disabled){panel.hidden=true;launch.setAttribute("aria-expanded","false");button.click();}
  else tell(methodStatus,"Сначала откройте портфолио выбранной методики. В нем кнопка «Редактировать» двигает безопасные блоки.",true);
 });

 q("psyStudioUploadAsset").addEventListener("click",async()=>{
  if(!current)return;
  const file=q("psyStudioAssetFile").files?.[0],kind=q("psyStudioAssetKind").value;
  if(!file){tell(methodStatus,"Выберите PDF или DOCX.",true);return}
  const ext=file.name.split(".").pop().toLowerCase();
  if(!["pdf","docx"].includes(ext)||file.size<1||file.size>10*1024*1024){tell(methodStatus,"Нужен PDF или DOCX до 10 МБ.",true);return}
  const button=q("psyStudioUploadAsset");button.disabled=true;tell(methodStatus,"Загружаем файл...");
  try{
   const mime=ext==="pdf"?"application/pdf":"application/vnd.openxmlformats-officedocument.wordprocessingml.document";
   const path="method-assets/"+slug(current.id)+"/"+kind+"/"+Date.now().toString(36)+"-"+crypto.randomUUID().replace(/-/g,"").slice(0,12)+"."+ext;
   const {error:up}=await client.storage.from(BUCKET).upload(path,file,{upsert:false,contentType:mime});if(up)throw up;
   const {error:ins}=await client.from("psy_method_asset_versions").insert({method_id:String(current.id),kind,file_path:path,file_name:file.name.slice(0,250)});if(ins)throw ins;
   q("psyStudioAssetFile").value="";tell(methodStatus,"Файл прикреплен и опубликован для этой методики.");
  }catch(e){tell(methodStatus,"Не удалось прикрепить файл: "+(e?.message||"ошибка"),true)}
  finally{button.disabled=false}
 });

 const newStatus=q("psyStudioNewStatus");
 q("psyStudioCreateMethod").addEventListener("click",async()=>{
  const name=q("psyStudioNewName").value.trim();
  if(!name){tell(newStatus,"Введите название.",true);return}
  const existing=safeJSON(live.get(CUSTOM_KEY),[]);const list=Array.isArray(existing)?existing:[];
  const id="manual-"+slug(name)+"-"+Date.now().toString(36).slice(-5);
  const item={
   id,name,theme:q("psyStudioNewTheme").value.trim()||"Другое",
   author:q("psyStudioNewAuthor").value.trim(),age:q("psyStudioNewAge").value.trim(),
   format:q("psyStudioNewType").value.trim()||"Опросник",count:q("psyStudioNewCount").value.trim(),
   goal:q("psyStudioNewGoal").value.trim()||q("psyStudioNewSummary").value.trim(),
   summary:q("psyStudioNewSummary").value.trim(),source:"",psyOwnerCustom:true
  };
  const button=q("psyStudioCreateMethod");button.disabled=true;tell(newStatus,"Создаем...");
  try{
   await publishRows([[CUSTOM_KEY,JSON.stringify([...list,item])],[metaKey(id),JSON.stringify({status:"red",imageMode:"placeholder",scales:[]})]]);
   ["psyStudioNewName","psyStudioNewAuthor","psyStudioNewTheme","psyStudioNewAge","psyStudioNewCount","psyStudioNewSummary","psyStudioNewGoal"].forEach(x=>q(x).value="");
   search.value="";refillMethods();select.value=id;loadMethod();switchTab("method");tell(methodStatus,"Новая карточка создана. Теперь можно заполнить ее полностью.");
  }catch(e){tell(newStatus,"Не удалось создать карточку: "+(e?.message||"ошибка"),true)}
  finally{button.disabled=false}
 });

 try{
  await refreshLive();fillSettings();refillMethods();
 }catch(e){
  fillSettings();refillMethods();tell(designStatus,"Панель открыта, но облачные настройки пока не загрузились: "+(e?.message||"ошибка"),true);
 }
})();
