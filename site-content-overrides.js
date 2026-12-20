"use strict";
/* Persistent public presentation overrides.
   These settings never rewrite method IDs, question arrays, scoring keys,
   age-version routing or saved assessment snapshots. */
(function(){
 const HOME={
  "home:hero:lead":".hero-copy > p",
  "home:sections:lead":"#sections .section-head > p",
  "home:inside:heading":"#inside .psy-preview-wrap > div:first-child h2",
  "home:inside:lead":"#inside .psy-preview-wrap > div:first-child p",
  "home:mission:heading":"#about .psy-mission-copy > h2",
  "home:mission:lead":"#about .psy-mission-copy > p.large-text"
 };
 const METHOD_FIELDS=new Set(["name","author","type","age","count","summary","goal","indicators"]);
 const STUDIO_SETTINGS_KEY="owner:studio:catalog_settings";
 const CUSTOM_KEY="owner:studio:custom_methods";
 const studioDefaults={cardMin:300,cardHeight:300,radius:18,gap:18,imageSize:82,titleSize:17,padding:18,buttonAlign:"stretch"};
 const originalHome=new Map(),originalSources=new WeakMap();
 let applied=new Map(),loadFailed=false,customIds=new Set();

 function getClient(){
  const cfg=window.PSY_AUTH_CONFIG||{};
  if(!/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/i.test(cfg.url||"")||
   !/^sb_publishable_[A-Za-z0-9_-]+$/.test(cfg.publishableKey||"")||
   !window.supabase?.createClient)return null;
  return window.PSY_AUTH_CLIENT||(window.PSY_AUTH_CLIENT=window.supabase.createClient(cfg.url,cfg.publishableKey,{
   auth:{flowType:"pkce",persistSession:true,autoRefreshToken:true,detectSessionInUrl:false}
  }));
 }
 function methodKey(m,field){
  if(!m||!METHOD_FIELDS.has(field))return "";
  return "method:"+encodeURIComponent(String(m.id||""))+":"+field;
 }
 const metaKey=m=>"method:"+encodeURIComponent(String(m?.id||""))+":studio";
 function get(m,field){
  const k=methodKey(m,field);
  return k&&applied.has(k)?applied.get(k):null;
 }
 function raw(k){return applied.has(k)?applied.get(k):null}
 function json(k,fallback){
  const value=raw(k);
  if(typeof value!=="string"||!value.trim())return fallback;
  try{return JSON.parse(value)}catch(_){return fallback}
 }
 function display(m,field,fallback){return get(m,field)??fallback??""}
 function indicators(m,fallback){
  const changed=get(m,"indicators");
  return changed===null?fallback:String(changed).split(/\r?\n/).map(x=>x.trim()).filter(Boolean).slice(0,60);
 }
 function methodMeta(m){
  const value=json(metaKey(m),{});
  return value&&typeof value==="object"&&!Array.isArray(value)?value:{};
 }
 function methodStatus(m){
  const value=methodMeta(m).status;
  return ["red","yellow","green"].includes(value)?value:"";
 }
 function methodScales(m){
  const value=methodMeta(m).scales;
  return Array.isArray(value)?value.filter(s=>s&&typeof s.name==="string"&&Number.isFinite(Number(s.min))&&Number.isFinite(Number(s.max))&&Number(s.max)>Number(s.min)).map(s=>({
   name:String(s.name),min:Number(s.min),max:Number(s.max),
   ranges:Array.isArray(s.ranges)?s.ranges.filter(r=>r&&Number.isFinite(Number(r.from))&&Number.isFinite(Number(r.to))&&Number(r.to)>=Number(r.from)).map(r=>({
    from:Number(r.from),to:Number(r.to),color:String(r.color||"neutral"),title:String(r.title||"")
   })):[]
  })):[];
 }
 function methodImage(m){
  const meta=methodMeta(m);
  if(meta.imageMode==="placeholder")return {mode:"placeholder",url:""};
  if(meta.imageMode==="custom"&&typeof meta.image==="string"&&/^https:\/\//i.test(meta.image))return {mode:"custom",url:meta.image};
  return {mode:"default",url:""};
 }
 function customMethods(){
  const data=json(CUSTOM_KEY,[]);
  return Array.isArray(data)?data.filter(x=>x&&x.id&&x.name):[];
 }
 function studioSettings(){
  const data=json(STUDIO_SETTINGS_KEY,{});
  return data&&typeof data==="object"&&!Array.isArray(data)?{...studioDefaults,...data}:{...studioDefaults};
 }
 function applyStudioSettings(){
  const s=studioSettings(),root=document.documentElement;
  const n=(v,min,max,base)=>Math.max(min,Math.min(max,Number(v)||base));
  root.style.setProperty("--psy-studio-card-min",n(s.cardMin,220,520,studioDefaults.cardMin)+"px");
  root.style.setProperty("--psy-studio-card-height",n(s.cardHeight,220,560,studioDefaults.cardHeight)+"px");
  root.style.setProperty("--psy-studio-card-radius",n(s.radius,0,40,studioDefaults.radius)+"px");
  root.style.setProperty("--psy-studio-card-gap",n(s.gap,4,40,studioDefaults.gap)+"px");
  root.style.setProperty("--psy-studio-card-image",n(s.imageSize,42,130,studioDefaults.imageSize)+"px");
  root.style.setProperty("--psy-studio-card-title",n(s.titleSize,13,26,studioDefaults.titleSize)+"px");
  root.style.setProperty("--psy-studio-card-padding",n(s.padding,10,34,studioDefaults.padding)+"px");
  const map={left:"flex-start",center:"center",right:"flex-end",stretch:"stretch"};
  root.style.setProperty("--psy-studio-card-action",map[s.buttonAlign]||"stretch");
  root.style.setProperty("--psy-studio-action-width",s.buttonAlign==="stretch"?"100%":"auto");
 }
 function applyCustomMethods(){
  if(!Array.isArray(window.PSY_CATALOG))return;
  const list=customMethods();customIds=new Set(list.map(x=>String(x.id)));
  for(const item of list){
   const at=window.PSY_CATALOG.findIndex(x=>String(x.id)===String(item.id));
   if(at>=0)Object.assign(window.PSY_CATALOG[at],item,{psyOwnerCustom:true});
   else window.PSY_CATALOG.push({...item,psyOwnerCustom:true});
  }
  for(const m of window.PSY_CATALOG){
   if(!originalSources.has(m))originalSources.set(m,m.source||"");
   const meta=methodMeta(m);
   if(Object.prototype.hasOwnProperty.call(meta,"source"))m.source=typeof meta.source==="string"?meta.source:"";
   else m.source=originalSources.get(m)||"";
  }
 }
 function syncCategoryOptions(){
  const select=document.getElementById("category");
  if(!select||!Array.isArray(window.PSY_CATALOG))return;
  const present=new Set(Array.from(select.options).map(o=>o.value));
  const values=[...new Set(window.PSY_CATALOG.map(x=>x.theme).filter(Boolean))].sort((a,b)=>a.localeCompare(b,"ru"));
  for(const value of values)if(!present.has(value))select.add(new Option(value,value));
 }

 function applyPortfolioDOM(m,body){
  if(!m||!body)return;
  const modal=document.getElementById("modal");
  const heading=modal?.querySelector("#modalTitle");
  if(heading){
   const cardTitle=window.PSY_SCHOOL_CARDS?.compose?.(m,window.PSY_FULL_METHODS?.[m.name],window.PSY_PORTFOLIO_EDITS?.[m.name]||{},window.PSY_GUIDE_STANDARD)?.title||m.name;
   heading.textContent=display(m,"name",cardTitle);
  }
  const edits=["name","author","type","age","count","goal","indicators"].filter(field=>get(m,field)!==null);
  const labels={name:/^(Методика|Программа|Материал)$/i,author:/^(Автор|Разработчик|Составитель)$/i,
   type:/^Вид$/i,age:/^(Возраст|Целевая аудитория)$/i,count:/^Количество вопросов \/ заданий$/i};
  const rows=Array.from(body.querySelectorAll(".psy-profile-row"));
  for(const row of rows){
   const label=row.querySelector("strong")?.textContent?.trim()||"",span=row.querySelector("span");
   if(!span)continue;
   for(const [field,pattern] of Object.entries(labels))if(pattern.test(label)&&get(m,field)!==null)span.textContent=get(m,field);
  }
  const goal=body.querySelector(".psy-profile-description");
  if(goal&&get(m,"goal")!==null)goal.textContent=get(m,"goal");
  const indicatorsBox=body.querySelector(".psy-profile-indicators");
  if(indicatorsBox&&get(m,"indicators")!==null){
   indicatorsBox.replaceChildren();
   for(const indicator of indicators(m,[])){
    const item=document.createElement("div");item.className="psy-profile-indicator";
    const span=document.createElement("span");span.textContent=indicator;item.append(span);indicatorsBox.append(item);
   }
  }
  if(!rows.length){
   const shown=edits.filter(x=>x!=="name"&&x!=="indicators");
   if(shown.length){
    let panel=body.querySelector(".psy-owner-published-fields");
    if(!panel){panel=document.createElement("section");panel.className="psy-owner-published-fields";body.prepend(panel)}
    panel.replaceChildren();
    const h=document.createElement("h3");h.textContent="Обновленные сведения";panel.append(h);
    const captions={author:"Автор",type:"Вид",age:"Возраст",count:"Количество заданий",goal:"Цель"};
    for(const field of shown){
     const p=document.createElement("p"),bold=document.createElement("strong");bold.textContent=captions[field]+": ";
     p.append(bold,document.createTextNode(get(m,field)));panel.append(p);
    }
   }
  }
 }
 function wrapComposer(){
  const composer=window.PSY_SCHOOL_CARDS;
  if(!composer?.compose||composer.compose.__psyContentWrapped)return;
  const original=composer.compose;
  const wrapped=function(m,...args){
   const result=original.call(this,m,...args)||{};
   for(const [field,source] of [["author","author"],["type","type"],["age","age"],["count","quantity"],["summary","summary"]]){
    const value=get(m,field);
    if(value!==null)result[source]=field==="summary"?String(value).slice(0,500):value;
   }
   const normalized=composer.formatDisplay?.(m,result,true)||result;
   if(get(m,"author")===null)normalized.author=result.author;
   if(get(m,"age")===null)for(const k of ["age","ageNote","ageSource","ageBasis","confirmedAge"])normalized[k]=result[k];
   if(get(m,"count")===null)normalized.quantity=result.quantity;
   return normalized;
  };
  wrapped.__psyContentWrapped=true;composer.compose=wrapped;
 }
 function apply(){
  for(const [k,selector] of Object.entries(HOME)){
   const node=document.querySelector(selector);if(!node)continue;
   if(!originalHome.has(k))originalHome.set(k,node.textContent);
   node.textContent=applied.has(k)?applied.get(k):originalHome.get(k);
  }
  applyStudioSettings();applyCustomMethods();wrapComposer();syncCategoryOptions();
  if(typeof window.PSY_RENDER_CATALOG==="function")window.PSY_RENDER_CATALOG();
  window.PSY_REFRESH_METHOD_OVERVIEW?.();
  window.PSY_READINESS?.refresh?.();
  requestAnimationFrame(()=>window.PSY_ART?.decorate?.());
 }
 async function load(){
  const client=getClient();if(!client)return;
  try{
   const {data,error}=await client.from("psy_site_content_live").select("content_key,content_value");
   if(error)throw error;
   applied=new Map((data||[]).filter(x=>x.content_value!==null&&typeof x.content_value==="string").map(x=>[x.content_key,x.content_value]));
   loadFailed=false;apply();
  }catch(_){loadFailed=true}
 }
 window.PSY_CONTENT_OVERRIDES={
  load,apply,get,raw,json,display,indicators,methodKey,applyPortfolioDOM,
  methodMeta,methodStatus,methodScales,methodImage,customMethods,studioSettings,
  isCustom:m=>customIds.has(String(m?.id||"")),
  get failed(){return loadFailed}
 };
 void load();
})();
