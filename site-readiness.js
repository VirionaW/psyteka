"use strict";
/* Development readiness is separate from calculation completion and editorial permissions.
   This is a catalog/UI gate; public static assets are not access-controlled files. */
(function(){
 const labels={red:"В разработке",yellow:"Частично готова",green:"Полностью готова"};
 const privileged=new Set(["owner","shadow","moderator","vip"]);
 const overrides=Object.freeze({}); // Stable method IDs; explicitly reviewed items can be set here.
 const allowed=()=>privileged.has(window.PSY_IDENTITY?.role);
 function status(m){
  if(!m)return "red";
  const studio=window.PSY_CONTENT_OVERRIDES?.methodStatus?.(m);
  if(["red","yellow","green"].includes(studio))return studio;
  if(Object.hasOwn(overrides,m.id))return overrides[m.id];
  return window.PSY_FULL_METHODS?.[m.name]?"yellow":"red";
 }
 function canOpen(m){return status(m)!=="red"||allowed();}
 function dot(container,value,label,before=null){
  if(!container)return;
  let el=Array.from(container.children).find(x=>x.classList.contains("psy-readiness-dot"));
  if(!el){el=document.createElement("span");el.className="psy-readiness-dot";el.setAttribute("role","img");container.insertBefore(el,before);}
  if(el.dataset.readiness!==value)el.dataset.readiness=value;
  const title=label||labels[value];if(el.title!==title){el.title=title;el.setAttribute("aria-label",title);}
 }
 const cardSelector="article.method, .psy-special-program-card, .pmpk-choice";
 const actionSelector="[data-open],[data-preschool-open],[data-special-open],[data-psy-program-open],[data-pmpk-open]";
 function cardStatus(card,action){
  if(card.matches(".preschool-method,.special-method,.psy-special-program-card"))return "red";
  if(card.matches(".pmpk-choice"))return action?"yellow":"red";
  const method=(window.PSY_CATALOG||[]).find(m=>m.id===action?.dataset.open);
  return status(method);
 }
 function refresh(){
  document.querySelectorAll(cardSelector).forEach(card=>{
   const action=card.querySelector(actionSelector),value=cardStatus(card,action);
   if(card.dataset.psyReadiness!==value)card.dataset.psyReadiness=value;
   const title=card.querySelector("h3,h4,.pmpk-choice-title");
   if(title)dot(title,value);else dot(card,value,null,card.firstChild);
   if(!action)return;
   const blocked=value==="red"&&!allowed();
   if(blocked){
    if(!action.hasAttribute("data-psy-readiness-blocked")){
     action.dataset.psyReadinessOriginal=action.textContent;
     action.dataset.psyReadinessBlocked="1";
     action.setAttribute("aria-disabled","true");
     action.textContent=labels.red;
    }
   }else if(action.hasAttribute("data-psy-readiness-blocked")){
    action.textContent=action.dataset.psyReadinessOriginal||"Открыть методику";
    delete action.dataset.psyReadinessOriginal;
    delete action.dataset.psyReadinessBlocked;
    action.removeAttribute("aria-disabled");
   }
  });
  document.querySelectorAll("#sidebar > .navgroup, #additionalTree [data-view=pmpk]").forEach(nav=>{
   const school=nav.dataset.view==="school";
   dot(nav,school?"yellow":"red",school?"Частично готова · в разработке":"В разработке",nav.querySelector(".nav-chevron"));
  });
 }
 document.addEventListener("click",event=>{
  const card=event.target.closest?.(cardSelector);
  if(!card||allowed())return;
  const action=card.querySelector(actionSelector);
  if(cardStatus(card,action)!=="red")return;
  if(event.target.closest("button,a,[role=button]")){
   event.preventDefault();event.stopImmediatePropagation();
  }
 },true);
 function start(){
  refresh();
  const observer=new MutationObserver(refresh);
  const scope=document.querySelector(".main")||document.body;
  observer.observe(scope,{childList:true,subtree:true});
  if(window.PSY_IDENTITY?.ready)window.PSY_IDENTITY.ready.then(refresh,refresh);
 }
 window.PSY_READINESS=Object.freeze({status,canOpen,allowed,refresh});
 if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start,{once:true});else start();
})();
