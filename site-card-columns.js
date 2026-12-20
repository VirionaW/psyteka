"use strict";
(function(){
 const root=document.getElementById("psyCardColumns");
 if(!root)return;
 const key="psy:library:card-columns";
 const buttons=Array.from(root.querySelectorAll("[data-cols]"));
 function clamp(value){const n=Number(value);return [1,2,3,4].includes(n)?n:3}
 function apply(value){
  const n=clamp(value);
  document.documentElement.style.setProperty("--psy-user-card-columns",String(n));
  document.documentElement.dataset.psyCardColumns=String(n);
  buttons.forEach(b=>{const on=Number(b.dataset.cols)===n;b.classList.toggle("is-active",on);b.setAttribute("aria-pressed",String(on))});
  try{localStorage.setItem(key,String(n))}catch(_){}
 }
 let saved=3;try{saved=clamp(localStorage.getItem(key)||3)}catch(_){}
 apply(saved);
 buttons.forEach(b=>b.addEventListener("click",()=>apply(b.dataset.cols)));
})();