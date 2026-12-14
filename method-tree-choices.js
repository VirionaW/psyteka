"use strict";
(function(){
 const NAME="Дерево (Человечки на дереве)", SOURCE="https://psyjournals.ru/journals/bppe/archive/2017_n1/Dontsov_Dontsov", LICENSE="https://www.pipwilson.com/p/blob-tree.html";
 const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const number=v=>v!==""&&v!=null&&Number.isInteger(Number(v))&&Number(v)>=1&&Number(v)<=21?Number(v):null;
 const color=v=>/^#[0-9a-f]{6}$/i.test(String(v))?String(v):"";
 const roles=a=>{try{const items=JSON.parse(a?.[3]||"[]");return Array.isArray(items)?items.filter(x=>x&&number(x.n)&&typeof x.label==="string").slice(0,21).map(x=>({n:number(x.n),label:x.label.slice(0,80),color:color(x.color)})):[]}catch{return []}};
 const mode=a=>a?.[0]==="family"?"family":"single";
 function score(a){
  const actual=number(a?.[1]),desired=number(a?.[2]),family=roles(a);
  if(actual===null&&desired===null&&!family.length)return null;
  return {mode:mode(a),actual,desired,family,caption:"Регистрация выбора и обозначений, без нормативной оценки"};
 }
 const d=window.PSY_FULL_METHODS[NAME]||{};
 Object.assign(d,{workflow:"treeChoices21",calculator:true,graphic:"drawing",
  count:"21 фигура; один или два выбора, дополнительная беседа",
  kind:"Проективная графическая беседа",
  goal:"Регистрация самоописания ребенка и желаемой позиции; дополнительный режим для обсуждения значимых людей.",
  instructions:"В исходной процедуре ребенок рассматривает рисунок и выбирает фигуру, которая напоминает его сейчас, а затем фигуру, на которую хотел бы быть похожим. Для регистрации одного ответа второй выбор можно оставить пустым. Семейные обозначения и цвета – отдельный дополнительный формат беседы, не стандартизированная версия теста.",
  scoring:"Запишите номера фигур, пояснения ребенка и выбранные им цвета. Номера являются идентификаторами фигур, а не баллами.",
  interpret:"По одному выбору, цвету или расположению фигуры нельзя установить уровень адаптации, семейный конфликт или диагноз. Значение выбора уточняется в беседе и сопоставляется с другими данными.",
  source:SOURCE,questions:["Выбранная фигура","Желаемая фигура","Обозначения значимых людей"],scaleLabels:["Реальная позиция","Желаемая позиция","Дополнительная беседа"]});
 window.PSY_FULL_METHODS[NAME]=d;
 const TREE_IMAGE="assets/tree-source.webp?v=20261214scan1";
 // Regions follow the supplied full drawing, 686 × 681. They are hit areas, not redrawn stimuli.
 const REGIONS={
 "1": [
  169,
  502,
  "143,507 151,500 157,505 171,491 180,492 185,499 183,512 182,539 185,554 193,576 197,591 193,603 185,600 179,587 173,576 172,590 169,602 164,605 160,599 161,580 157,563 155,549 149,534 147,521"
 ],
 "2": [
  288,
  536,
  "278,541 289,539 297,544 308,557 319,566 329,575 334,587 329,592 315,591 321,603 324,615 323,622 331,626 326,632 306,631 302,626 306,612 302,605 294,618 303,625 300,631 290,631 282,625 288,613 295,598 285,581 273,565 271,552"
 ],
 "3": [
  337,
  482,
  "304,482 310,485 322,506 326,516 326,503 332,497 340,497 347,503 350,512 355,513 361,507 366,504 370,509 369,516 363,522 356,525 356,547 360,560 366,574 370,587 368,595 363,598 357,594 357,583 351,569 344,560 337,558 331,559 329,566 336,580 333,588 328,588 323,578 316,563 317,554 321,548 322,536 315,519 307,503 303,490"
 ],
 "4": [
  444,
  523,
  "434,528 440,525 446,525 453,531 455,542 455,549 467,556 475,566 478,572 474,574 467,570 452,561 451,580 451,605 455,618 467,627 465,633 458,632 445,625 443,612 440,588 431,603 425,615 421,624 411,625 402,623 406,615 416,603 421,590 424,573 430,557 414,561 409,565 405,561 407,556 419,551 431,542"
 ],
 "5": [
  514,
  601,
  "484,615 497,611 499,604 506,601 514,601 521,605 528,614 538,615 548,612 565,611 581,609 597,607 607,607 609,613 606,618 586,619 569,623 553,626 539,628 534,633 522,634 501,632 488,630 481,625 480,620"
 ],
 "6": [
  258,
  408,
  "260,411 268,411 274,415 276,427 285,426 298,418 307,410 313,409 314,413 308,420 293,432 281,444 270,464 264,482 257,496 258,501 254,503 245,500 245,488 250,475 241,481 233,490 226,492 216,490 215,484 219,479 227,479 236,468 239,454 239,443 237,437 240,430 247,425 252,415"
 ],
 "7": [
  361,
  371,
  "351,378 357,373 365,374 372,379 373,385 369,394 371,402 373,415 371,424 365,428 351,430 343,436 335,447 327,451 323,448 329,444 336,430 341,422 344,411 340,408 333,409 327,414 323,411 324,403 333,398 350,392 351,385"
 ],
 "8": [
  587,
  359,
  "580,363 586,361 593,363 597,370 601,380 605,397 605,410 601,414 598,413 598,426 600,433 596,436 591,432 588,427 587,435 580,437 578,431 579,416 572,414 568,408 568,396 571,381 575,371"
 ],
 "9": [
  553,
  487,
  "543,493 550,488 558,489 565,496 568,508 575,519 587,530 602,537 616,542 619,549 615,558 608,558 600,551 590,546 594,558 599,565 597,573 591,578 586,573 583,564 572,554 566,544 560,536 553,537 545,533 537,529 533,523 532,518 537,513 540,514 544,516 550,514 545,508 540,507 540,501"
 ],
 "10": [
  287,
  236,
  "278,239 286,237 293,239 298,246 299,254 308,263 319,270 326,271 332,270 334,275 329,281 320,283 307,279 300,273 302,292 304,305 310,317 323,318 326,322 321,325 310,326 301,323 295,318 291,303 288,300 284,312 282,321 276,325 266,325 262,321 270,316 272,306 273,291 273,272 264,275 254,279 244,280 239,276 241,271 251,269 261,263 272,257 276,249"
 ],
 "11": [
  420,
  278,
  "414,283 420,281 426,284 430,292 430,301 434,304 434,315 427,325 427,335 428,344 426,352 419,362 412,367 409,364 413,354 414,340 408,334 404,338 403,349 397,356 395,358 392,354 396,345 397,332 393,329 388,330 393,323 398,315 403,306 410,299 411,290"
 ],
 "12": [
  453,
  281,
  "446,285 453,284 460,286 466,291 470,299 473,300 476,304 473,312 469,316 474,326 479,332 477,336 467,338 458,338 457,350 457,361 453,373 448,374 445,369 448,356 447,341 440,333 436,336 435,347 435,360 430,368 425,367 428,359 430,345 429,335 431,322 432,308 436,299 440,291"
 ],
 "13": [
  560,
  263,
  "552,268 558,266 565,268 571,275 574,282 579,281 584,286 586,295 583,301 587,308 584,314 578,316 578,329 582,333 580,343 574,348 574,352 569,354 564,350 566,338 562,329 561,326 557,331 556,342 553,350 548,350 546,347 550,339 550,326 548,315 545,310 542,304 543,297 548,293 547,285 548,276"
 ],
 "14": [
  142,
  202,
  "115,276 118,270 127,263 130,257 129,249 124,239 126,231 131,230 135,234 140,248 145,250 149,246 153,244 159,248 158,233 165,221 169,214 166,207 168,203 174,202 179,209 179,219 173,231 174,243 177,240 180,232 185,230 191,230 196,224 199,221 201,224 200,233 192,239 184,243 182,253 173,263 161,270 149,277 135,284 127,287 119,284 115,281"
 ],
 "15": [
  342,
  144,
  "337,148 344,146 352,147 357,151 356,160 358,164 365,165 373,159 377,151 378,145 383,142 386,146 384,156 377,167 366,174 352,177 351,192 347,207 346,223 350,229 347,235 341,236 335,230 333,220 334,203 335,194 328,191 324,195 324,211 321,221 315,233 311,234 307,230 313,218 318,203 319,190 316,187 311,189 312,175 314,171 307,170 304,166 305,161 309,158 316,160 320,162 327,161 331,153"
 ],
 "16": [
  456,
  178,
  "450,181 456,179 463,180 466,186 467,195 474,194 479,196 479,201 475,204 467,204 469,218 468,230 471,241 475,245 470,249 461,248 457,242 457,229 454,228 451,239 451,248 445,250 438,248 440,242 441,229 443,213 443,205 436,205 431,202 432,198 438,195 445,195 447,186"
 ],
 "17": [
  455,
  144,
  "445,149 453,146 461,146 465,151 469,163 473,171 477,177 479,191 477,195 481,198 479,204 475,205 479,213 481,218 477,222 471,221 467,213 467,204 467,195 466,185 463,180 456,178 450,181 447,186 445,195 443,205 444,213 440,221 433,222 430,219 435,212 437,205 431,205 426,201 429,197 432,194 433,184 438,174 441,165 441,157"
 ],
 "18": [
  506,
  159,
  "500,163 507,160 514,162 519,169 521,177 532,178 545,176 557,172 566,171 565,177 557,181 542,185 523,189 521,204 520,225 523,238 520,242 514,241 509,235 507,218 504,215 502,229 501,240 496,243 491,241 492,231 493,212 493,195 489,192 482,193 478,192 477,187 483,181 493,180 494,172"
 ],
 "19": [
  137,
  116,
  "99,120 108,117 119,119 130,124 145,126 162,125 178,124 186,127 190,136 195,137 198,144 195,149 199,153 195,158 186,155 178,154 170,158 161,166 154,173 153,184 149,188 146,183 146,172 150,158 146,155 142,167 141,181 137,186 133,182 131,168 128,160 126,168 128,179 123,185 119,181 117,168 117,156 111,154 107,148 100,142 97,141 96,132"
 ],
 "20": [
  326,
  49,
  "319,52 327,50 335,52 339,60 342,69 350,78 354,84 351,90 355,96 353,100 347,100 345,93 343,87 345,109 352,121 347,124 337,124 333,120 331,108 328,103 325,106 322,120 319,124 309,123 308,120 311,110 313,94 309,96 306,93 307,87 304,83 306,78 312,71 313,61 315,55"
 ],
 "21": [
  570,
  52,
  "565,55 572,54 578,58 583,67 582,73 585,77 588,81 587,85 583,87 584,100 590,109 589,115 581,117 575,113 572,105 570,94 568,94 568,109 563,117 555,117 552,114 557,107 561,94 561,87 555,84 553,79 556,74 560,72 560,64"
 ]
};
 const palettes=[["Красный","#e05252"],["Оранжевый","#e99441"],["Желтый","#e4c63c"],["Зеленый","#55a56c"],["Голубой","#77a5d9"],["Синий","#4a69bc"],["Фиолетовый","#a17ac9"],["Розовый","#e78cae"],["Коричневый","#986649"],["Серый","#898989"],["Черный","#252525"],["Белый","#ffffff"]];
 const style=document.createElement("style");
 style.textContent=".psy-tree{display:grid;gap:14px}.psy-tree .tree-switch,.psy-tree .tree-actions,.psy-tree .tree-numbers,.psy-tree .tree-colors{display:flex;flex-wrap:wrap;gap:8px;align-items:center}.psy-tree .tree-panel{border:1px solid #d5dfda;border-radius:12px;padding:14px;min-width:0}.psy-tree label{display:grid;gap:5px}.psy-tree [hidden]{display:none!important}.psy-tree .tree-inline-label{position:absolute;z-index:3;transform:translate(-50%,calc(-100% - 17px));width:120px;max-width:45%;background:#fff;border:1px solid #54836d;border-radius:6px;padding:4px 6px;font-size:13px;box-shadow:0 2px 6px #0002}.psy-tree input:not([type=color]),.psy-tree select,.psy-tree textarea{max-width:100%;min-width:0}.psy-tree .tree-stage{position:relative;max-width:650px;margin:auto;isolation:isolate}.psy-tree .tree-stage img{width:100%;height:auto;display:block}.psy-tree .tree-stage canvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}.psy-tree .tree-point{position:absolute;transform:translate(-50%,-50%);border:2px solid #fff;box-shadow:0 0 0 1px #52645d;background:#fff;color:#23372c;border-radius:50%;min-width:25px;height:25px;padding:0;cursor:pointer;font-size:12px;font-weight:bold}.psy-tree .tree-point[aria-pressed=true]{outline:3px solid #276b4f}.psy-tree .tree-point span{position:absolute;bottom:calc(100% + 4px);left:50%;transform:translateX(-50%);background:#fff;color:#17231c;padding:2px 6px;border-radius:5px;max-width:140px;overflow-wrap:anywhere;white-space:normal;width:max-content;box-shadow:0 1px 5px #0003;pointer-events:none}.psy-tree .tree-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:12px}.psy-tree .tree-swatch{width:30px;height:30px;border:1px solid #64716b;border-radius:50%;cursor:pointer}.psy-tree .tree-swatch[aria-pressed=true]{outline:3px solid #276b4f;outline-offset:2px}.psy-tree table{width:100%;border-collapse:collapse}.psy-tree td,.psy-tree th{padding:7px;border-bottom:1px solid #d5dfda;text-align:left}.psy-tree .tree-numbers button{min-width:35px}.psy-tree .tree-scroll{overflow:auto}.psy-tree .tree-dot{display:inline-block;width:14px;height:14px;border:1px solid #888;border-radius:50%;vertical-align:middle}";
 style.textContent+=".psy-tree .tree-workspace{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(210px,1fr);gap:14px;align-items:start}.psy-tree .tree-stage{width:100%;aspect-ratio:686/681;background:#fff}.psy-tree .tree-stage img{width:100%;height:100%;object-fit:contain;user-select:none;pointer-events:none}.psy-tree .tree-regions{position:absolute;inset:0;width:100%;height:100%;mix-blend-mode:multiply;overflow:visible}.psy-tree .tree-figure{cursor:pointer;pointer-events:all;stroke:transparent;stroke-width:1.6;stroke-linejoin:round;outline:none}.psy-tree .tree-figure:hover,.psy-tree .tree-figure:focus-visible{stroke:#315b94;stroke-width:2.5}.psy-tree .tree-figure[aria-pressed=true]{stroke:#28664b;stroke-width:2.6}.psy-tree .tree-inline-label{transform:translate(-50%,-100%);box-sizing:border-box;z-index:5;width:130px;max-width:45%;font-size:13px}.psy-tree .tree-label{position:absolute;transform:translate(-50%,-100%);z-index:2;max-width:35%;width:max-content;padding:3px 6px;border-radius:6px;line-height:1.2;color:#23372c;background:#fff;border:1px solid #d5dfda;overflow-wrap:anywhere;box-shadow:0 1px 5px #0002;pointer-events:none;font-size:12px}.psy-tree .tree-entry-note{margin:0 0 8px;color:#52645d}.psy-tree .tree-stage-note{margin:8px 0 0;color:#52645d;font-size:13px}.psy-tree #treeEntry{display:grid;gap:12px}.psy-tree .tree-numbers button{padding:7px;min-width:32px}.psy-tree .tree-figure[aria-pressed=true]:focus-visible{stroke:#315b94}@media(max-width:720px){.psy-tree .tree-workspace{grid-template-columns:minmax(0,1fr)}.psy-tree .tree-inline-label{font-size:12px;width:105px}.psy-tree .tree-label{font-size:10px;padding:2px 4px}}";
 document.head.append(style);
 function instruction(){return '<h3>Проведение и регистрация</h3><p>'+esc(d.instructions)+'</p><h3>Обработка и ограничения</h3><p>'+esc(d.scoring)+' '+esc(d.interpret)+'</p><p><a target="_blank" rel="noopener noreferrer" href="'+SOURCE+'">Методическое описание</a> · <a target="_blank" rel="noopener noreferrer" href="'+LICENSE+'">Условия использования изображения</a></p>'}
 function materials(){return '<h3>Стимульный бланк</h3><p>Рисунок с 21 пронумерованной фигурой. Для обработки номера уже привязаны к этому изображению.</p><img src="'+TREE_IMAGE+'" alt="Дерево с 21 фигурой" style="display:block;width:min(100%,600px);margin:auto"><p><a href="'+LICENSE+'" target="_blank" rel="noopener noreferrer">Информация правообладателя</a></p>'}
 function processing(){return '<h3>Регистрация результатов</h3><p>'+esc(d.scoring)+' '+esc(d.interpret)+'</p>'}
 function result(a){const s=score(a);if(!s)return '<p>Выбор еще не зарегистрирован.</p>';
  const entries=s.family.map(x=>'<tr><td>'+x.n+'</td><td>'+esc(x.label||"Без подписи")+'</td><td><span class="tree-dot" style="background:'+x.color+'"></span> '+esc(palettes.find(p=>p[1]===x.color)?.[0]||x.color||"Не выбран")+'</td></tr>').join("");
  return '<p>Реальная позиция: <b>'+(s.actual??"Не указана")+'</b> · Желаемая: <b>'+(s.desired??"Не указана")+'</b></p>'+(entries?'<div class="tree-scroll"><table><thead><tr><th>Фигура</th><th>Подпись</th><th>Цвет</th></tr></thead><tbody>'+entries+'</tbody></table></div>':"");
 }
 function calculator(d,ctx){
  const row=ctx.rows[ctx.rowIndex],a=row.answers||[];
  return '<section class="psy-tree" id="psyTree"><div class="calc-mode"><button type="button" class="btn '+(ctx.calcMode==="one"?"primary":"")+'" data-cmode="one">Один ребенок</button><button type="button" class="btn '+(ctx.calcMode==="class"?"primary":"")+'" data-cmode="class">Класс / группа</button></div>'+
   (ctx.calcMode==="class"?'<div class="group-tools"><label>Ребенок<select id="participantSelect">'+ctx.rows.map((r,i)=>'<option value="'+i+'" '+(i===ctx.rowIndex?"selected":"")+'>'+(i+1)+'. '+esc(r.name||"Участник")+'</option>').join("")+'</select></label><label>Код участника<input id="participantName" value="'+esc(row.name||"")+'"></label><button class="btn" type="button" id="addParticipant">Добавить</button></div>':'<label>Код участника<input data-tree-name value="'+esc(row.name||"")+'"></label>')+
   '<div class="tree-switch"><button type="button" class="btn" data-tree-mode="single">Выбор человечка</button><button type="button" class="btn" data-tree-mode="family">Люди и цвета</button></div>'+
   '<div class="tree-workspace"><div class="tree-panel"><div id="treeStage"></div><p id="treeHint" class="tree-stage-note" role="status" aria-live="polite"></p></div><div class="tree-panel" id="treeEntry"></div></div><label>Пояснения ребенка и наблюдения<textarea id="treeNotes" rows="3">'+esc(row.treeNotes||"")+'</textarea></label>'+
   '<div class="tree-panel"><h3>Результат</h3><div id="treeResult">'+result(a)+'</div><p>Номера не являются баллами. Семейные роли и цвета фиксируются отдельно.</p></div>'+
   '<div class="tree-actions"><button type="button" class="btn" id="treeCopy">Копировать ответы</button><button type="button" class="btn" id="treePaste">Вставить ответы</button><button type="button" class="btn" id="treeReset">Очистить запись</button><button type="button" class="btn primary" id="treeSave">Сохранить в профиль</button></div>'+
   (ctx.calcMode==="class"?'<div class="tree-panel"><h3>Сводка класса</h3><div id="treeGroup"></div></div>':"")+'</section>';
 }
 let copied=null;
 function bind(d,ctx){
  const root=document.getElementById("psyTree");if(!root)return;
  const row=ctx.rows[ctx.rowIndex];row.answers||=[];
  const a=row.answers,$=s=>root.querySelector(s);
  let selected=mode(a)==="family"?(roles(a)[0]?.n||null):number(a[1]),target=1;
  const update=(save=true)=>{ $("#treeResult").innerHTML=result(a); if($("#treeGroup"))$("#treeGroup").innerHTML='<div class="tree-scroll"><table><thead><tr><th>Участник</th><th>Сейчас</th><th>Желаемое</th><th>Люди и цвета</th></tr></thead><tbody>'+ctx.rows.map((r,i)=>{const s=score(r.answers);return '<tr><td>'+esc(r.name||"Участник "+(i+1))+'</td><td>'+(s?.actual??"–")+'</td><td>'+(s?.desired??"–")+'</td><td>'+esc(s?.family.map(x=>x.label+" № "+x.n+" ("+(palettes.find(p=>p[1]===x.color)?.[0]||x.color||"цвет не выбран")+")").join("; ")||"–")+'</td></tr>'}).join("")+'</tbody></table></div>';
   if(save)window.PSY_DRAFTS?.flush?.();
  };
  function choose(n){if(!number(n))return;selected=Number(n);if(mode(a)==="single")a[target]=selected;render();update();}
  function setRole(patch,redraw=true){if(!number(selected))return;let list=roles(a);let old=list.find(x=>x.n===selected)||{n:selected,label:"",color:""};list=list.filter(x=>x.n!==selected);list.push({...old,...patch});a[3]=JSON.stringify(list.sort((x,y)=>x.n-y.n));update();if(redraw)drawMap();}
  function drawMap(){
   const stage=$("#treeStage"),family=mode(a)==="family",list=roles(a),current=family?selected:number(a[target]);
   const order=[1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,17,16,18,19,20,21];
   const place=n=>{const [x,y]=REGIONS[n];return "left:"+x/686*100+"%;top:"+y/681*100+"%"};
   stage.innerHTML='<div class="tree-stage"><img alt="Дерево с пронумерованными человечками" draggable="false" width="686" height="681" src="'+TREE_IMAGE+'"><svg class="tree-regions" viewBox="0 0 686 681" aria-label="21 интерактивная фигура">'+order.map(n=>{
    const item=list.find(x=>x.n===n),active=current===n;
    const fill=family?(item?.color||"transparent"):(active?"#79bc99":"transparent");
    return '<polygon class="tree-figure" points="'+REGIONS[n][2]+'" fill="'+fill+'" fill-opacity="'+(fill==="transparent"?0:.75)+'" data-tree-point="'+n+'" tabindex="0" role="button" aria-label="Человечек '+n+'" aria-pressed="'+active+'"><title>Человечек '+n+'</title></polygon>';
   }).join("")+'</svg>'+
   (family?list.filter(x=>x.label&&x.n!==selected).map(x=>'<span class="tree-label" style="'+place(x.n)+'">'+esc(x.label)+'</span>').join(""):"")+
   (family&&number(selected)?'<input class="tree-inline-label" id="treeInlineLabel" aria-label="Подпись над фигурой '+selected+'" maxlength="80" placeholder="Например, папа" value="'+esc(list.find(x=>x.n===selected)?.label||"")+'" style="'+place(selected)+'">':"")+'</div>';
   const img=stage.querySelector("img");img.onerror=()=>{$("#treeHint").textContent="Не удалось загрузить рисунок. Номер можно ввести вручную."};
   const inline=stage.querySelector("#treeInlineLabel");if(inline)inline.oninput=e=>{setRole({label:e.target.value},false);const field=$("#treeRole");if(field)field.value=e.target.value};
   stage.querySelectorAll("[data-tree-point]").forEach(el=>{
    const activate=()=>{const n=Number(el.dataset.treePoint);choose(n);if(mode(a)==="family")$("#treeInlineLabel")?.focus({preventScroll:true});else stage.querySelector('[data-tree-point="'+n+'"]')?.focus({preventScroll:true})};
    el.addEventListener("click",activate);el.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();activate()}});
   });
  }
  function render(){
   const family=mode(a)==="family",entry=$("#treeEntry"),item=roles(a).find(x=>x.n===selected);
   root.querySelectorAll("[data-tree-mode]").forEach(b=>{b.classList.toggle("primary",b.dataset.treeMode===mode(a));b.setAttribute("aria-pressed",b.dataset.treeMode===mode(a))});
   entry.innerHTML=(!family?'<div class="tree-switch"><button type="button" class="btn '+(target===1?"primary":"")+'" data-tree-target="1">Сейчас</button><button type="button" class="btn '+(target===2?"primary":"")+'" data-tree-target="2">Желаемое (необязательно)</button></div><label>Номер человечка<input id="treeNumber" type="number" min="1" max="21" step="1" value="'+(number(a[target])??"")+'"></label>':'<label>Номер человечка<input id="treeNumber" type="number" min="1" max="21" step="1" value="'+(selected??"")+'"></label>')+
    '<div class="tree-numbers">'+Array.from({length:21},(_,i)=>'<button type="button" class="btn '+((family?selected:number(a[target]))===i+1?"primary":"")+'" data-tree-number="'+(i+1)+'">'+(i+1)+'</button>').join("")+'</div>'+
    (family&&number(selected)?'<label>Подпись над фигурой<input id="treeRole" maxlength="80" placeholder="Например, папа" value="'+esc(item?.label||"")+'"></label><label>Цвет фигуры</label><div class="tree-colors">'+palettes.map(([name,v])=>'<button type="button" class="tree-swatch" title="'+name+'" aria-label="'+name+'" aria-pressed="'+(item?.color===v)+'" data-tree-color="'+v+'" style="background:'+v+'"></button>').join("")+'<input id="treeCustomColor" type="color" aria-label="Другой цвет" value="'+(color(item?.color)||"#77a5d9")+'"></div><button type="button" class="btn" id="treeRemoveRole">Удалить обозначение фигуры</button>':family?'<p class="tree-entry-note">Нажмите на человечка или введите номер, затем укажите подпись и цвет.</p>':'');
   entry.querySelectorAll("[data-tree-target]").forEach(b=>b.onclick=()=>{target=Number(b.dataset.treeTarget);render()});
   entry.querySelectorAll("[data-tree-number]").forEach(b=>b.onclick=()=>choose(b.dataset.treeNumber));
   $("#treeNumber").oninput=e=>{const n=number(e.target.value);if(!family){a[target]=n??"";if(n)selected=n;update();drawMap();entry.querySelectorAll("[data-tree-number]").forEach(b=>b.classList.toggle("primary",Number(b.dataset.treeNumber)===n));} };
   $("#treeNumber").onchange=e=>{const n=number(e.target.value);if(n)choose(n);else if(!family){a[target]="";render();update()}else render()};
   if(family&&number(selected)){$("#treeRole").oninput=e=>setRole({label:e.target.value});entry.querySelectorAll("[data-tree-color]").forEach(b=>b.onclick=()=>{setRole({color:b.dataset.treeColor});render()});$("#treeCustomColor").oninput=e=>{setRole({color:color(e.target.value)});entry.querySelectorAll("[data-tree-color]").forEach(b=>b.setAttribute("aria-pressed",b.dataset.treeColor===e.target.value))};$("#treeRemoveRole").onclick=()=>{a[3]=JSON.stringify(roles(a).filter(x=>x.n!==selected));render();update()}}
   drawMap();$("#treeHint").textContent=family?"Нажмите на фигуру, чтобы указать подпись и цвет.":"Нажмите на человечка или введите его номер.";
  }
  root.querySelectorAll("[data-tree-mode]").forEach(b=>b.onclick=()=>{a[0]=b.dataset.treeMode;selected=mode(a)==="family"?(roles(a)[0]?.n||null):number(a[target]);render();update()});
  $("#treeNotes").oninput=e=>{row.treeNotes=e.target.value;update()};
  root.querySelector("[data-tree-name]")?.addEventListener("input",e=>{row.name=e.target.value;update()});
  $("#participantName")?.addEventListener("input",e=>{row.name=e.target.value;update()});
  $("#treeCopy").onclick=()=>{copied={answers:a.slice(),notes:row.treeNotes||""};$("#treeHint").textContent="Ответы скопированы без кода участника."};
  $("#treePaste").onclick=()=>{if(!copied){$("#treeHint").textContent="Сначала скопируйте ответы.";return}if(score(a)&&!confirm("Заменить ответы выбранного ребенка?"))return;a.splice(0,a.length,...copied.answers);row.treeNotes=copied.notes;$("#treeNotes").value=row.treeNotes;selected=mode(a)==="family"?(roles(a)[0]?.n||null):number(a[target]);render();update()};
  $("#treeReset").onclick=()=>{if(!confirm("Очистить только ответы выбранного ребенка?"))return;a.splice(0);row.treeNotes="";$("#treeNotes").value="";selected=null;target=1;render();update()};
  $("#treeSave").onclick=()=>{if(!ctx.rows.some(r=>score(r.answers))){$("#treeHint").textContent="Сначала зарегистрируйте выбор.";return}ctx.onSave?.()};
  render();update(false);
 }
 window.PSY_TREE_CHOICES={calculator,bind,score,instruction,materials,processing};
})();