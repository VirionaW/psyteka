"use strict";
(function(){
 const NAME="Дерево (Человечки на дереве)", SOURCE="https://psyjournals.ru/journals/bppe/archive/2017_n1/Dontsov_Dontsov", LICENSE="https://www.pipwilson.com/p/blob-tree.html";
 const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const number=v=>v!==""&&v!=null&&Number.isInteger(Number(v))&&Number(v)>=1&&Number(v)<=21?Number(v):null;
 const color=v=>/^#[0-9a-f]{6}$/i.test(String(v))?String(v):"#77a5d9";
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
 const template={url:"",points:{},width:0,height:0,image:null};
 const palettes=[["Красный","#e05252"],["Оранжевый","#e99441"],["Желтый","#e4c63c"],["Зеленый","#55a56c"],["Голубой","#77a5d9"],["Синий","#4a69bc"],["Фиолетовый","#a17ac9"],["Розовый","#e78cae"],["Коричневый","#986649"],["Серый","#898989"],["Черный","#252525"],["Белый","#ffffff"]];
 const style=document.createElement("style");
 style.textContent=".psy-tree{display:grid;gap:14px}.psy-tree .tree-switch,.psy-tree .tree-actions,.psy-tree .tree-numbers,.psy-tree .tree-colors{display:flex;flex-wrap:wrap;gap:8px;align-items:center}.psy-tree .tree-panel{border:1px solid #d5dfda;border-radius:12px;padding:14px;min-width:0}.psy-tree label{display:grid;gap:5px}.psy-tree [hidden]{display:none!important}.psy-tree .tree-inline-label{position:absolute;z-index:3;transform:translate(-50%,calc(-100% - 17px));width:120px;max-width:45%;background:#fff;border:1px solid #54836d;border-radius:6px;padding:4px 6px;font-size:13px;box-shadow:0 2px 6px #0002}.psy-tree input:not([type=color]),.psy-tree select,.psy-tree textarea{max-width:100%;min-width:0}.psy-tree .tree-stage{position:relative;max-width:650px;margin:auto;isolation:isolate}.psy-tree .tree-stage img{width:100%;height:auto;display:block}.psy-tree .tree-stage canvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}.psy-tree .tree-point{position:absolute;transform:translate(-50%,-50%);border:2px solid #fff;box-shadow:0 0 0 1px #52645d;background:#fff;color:#23372c;border-radius:50%;min-width:25px;height:25px;padding:0;cursor:pointer;font-size:12px;font-weight:bold}.psy-tree .tree-point[aria-pressed=true]{outline:3px solid #276b4f}.psy-tree .tree-point span{position:absolute;bottom:calc(100% + 4px);left:50%;transform:translateX(-50%);background:#fff;color:#17231c;padding:2px 6px;border-radius:5px;max-width:140px;overflow-wrap:anywhere;white-space:normal;width:max-content;box-shadow:0 1px 5px #0003;pointer-events:none}.psy-tree .tree-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:12px}.psy-tree .tree-swatch{width:30px;height:30px;border:1px solid #64716b;border-radius:50%;cursor:pointer}.psy-tree .tree-swatch[aria-pressed=true]{outline:3px solid #276b4f;outline-offset:2px}.psy-tree table{width:100%;border-collapse:collapse}.psy-tree td,.psy-tree th{padding:7px;border-bottom:1px solid #d5dfda;text-align:left}.psy-tree .tree-numbers button{min-width:35px}.psy-tree .tree-scroll{overflow:auto}.psy-tree .tree-dot{display:inline-block;width:14px;height:14px;border:1px solid #888;border-radius:50%;vertical-align:middle}";
 document.head.append(style);
 function instruction(){return '<h3>Проведение и регистрация</h3><p>'+esc(d.instructions)+'</p><h3>Обработка и ограничения</h3><p>'+esc(d.scoring)+' '+esc(d.interpret)+'</p><p><a target="_blank" rel="noopener noreferrer" href="'+SOURCE+'">Методическое описание</a> · <a target="_blank" rel="noopener noreferrer" href="'+LICENSE+'">Условия использования изображения</a></p>'}
 function materials(){return '<h3>Стимульный бланк</h3><p>Используйте разрешенный оригинальный рисунок выбранной редакции. Для обработки можно открыть собственный чистый бланк PNG или JPEG; изображение остается в этой вкладке браузера и не отправляется на сервер. Нумерацию специалиста нужно сверить с бумажным ключом.</p><p><a href="'+LICENSE+'" target="_blank" rel="noopener noreferrer">Информация правообладателя</a></p>'}
 function processing(){return '<h3>Регистрация результатов</h3><p>'+esc(d.scoring)+' '+esc(d.interpret)+'</p>'}
 function result(a){const s=score(a);if(!s)return '<p>Выбор еще не зарегистрирован.</p>';
  const entries=s.family.map(x=>'<tr><td>'+x.n+'</td><td>'+esc(x.label||"Без подписи")+'</td><td><span class="tree-dot" style="background:'+x.color+'"></span> '+esc(palettes.find(p=>p[1]===x.color)?.[0]||x.color)+'</td></tr>').join("");
  return '<p>Реальная позиция: <b>'+(s.actual??"Не указана")+'</b> · Желаемая: <b>'+(s.desired??"Не указана")+'</b></p>'+(entries?'<div class="tree-scroll"><table><thead><tr><th>Фигура</th><th>Подпись</th><th>Цвет</th></tr></thead><tbody>'+entries+'</tbody></table></div>':"");
 }
 function calculator(d,ctx){
  const row=ctx.rows[ctx.rowIndex],a=row.answers||[];
  return '<section class="psy-tree" id="psyTree"><div class="calc-mode"><button type="button" class="btn '+(ctx.calcMode==="one"?"primary":"")+'" data-cmode="one">Один ребенок</button><button type="button" class="btn '+(ctx.calcMode==="class"?"primary":"")+'" data-cmode="class">Класс / группа</button></div>'+
   (ctx.calcMode==="class"?'<div class="group-tools"><label>Ребенок<select id="participantSelect">'+ctx.rows.map((r,i)=>'<option value="'+i+'" '+(i===ctx.rowIndex?"selected":"")+'>'+(i+1)+'. '+esc(r.name||"Участник")+'</option>').join("")+'</select></label><label>Код участника<input id="participantName" value="'+esc(row.name||"")+'"></label><button class="btn" type="button" id="addParticipant">Добавить</button></div>':'<label>Код участника<input data-tree-name value="'+esc(row.name||"")+'"></label>')+
   '<div class="tree-switch"><button type="button" class="btn" data-tree-mode="single">Выбор человечка</button><button type="button" class="btn" data-tree-mode="family">Люди и цвета</button></div>'+
   '<div class="tree-panel"><label>Открыть разрешенный чистый бланк (PNG, JPEG)<input type="file" id="treeImage" accept="image/png,image/jpeg"></label><div id="treeMapTools"></div><div id="treeStage"></div><p id="treeHint" role="status"></p></div>'+
   '<div class="tree-panel" id="treeEntry"></div><label>Пояснения ребенка и наблюдения<textarea id="treeNotes" rows="3">'+esc(row.treeNotes||"")+'</textarea></label>'+
   '<div class="tree-panel"><h3>Результат</h3><div id="treeResult">'+result(a)+'</div><p>Номера не являются баллами. Семейные роли и цвета фиксируются отдельно.</p></div>'+
   '<div class="tree-actions"><button type="button" class="btn" id="treeCopy">Копировать ответы</button><button type="button" class="btn" id="treePaste">Вставить ответы</button><button type="button" class="btn" id="treeReset">Очистить запись</button><button type="button" class="btn primary" id="treeSave">Сохранить в профиль</button></div>'+
   (ctx.calcMode==="class"?'<div class="tree-panel"><h3>Сводка класса</h3><div id="treeGroup"></div></div>':"")+'</section>';
 }
 let copied=null;
 function bind(d,ctx){
  const root=document.getElementById("psyTree");if(!root)return;
  const row=ctx.rows[ctx.rowIndex];row.answers||=[];
  const a=row.answers,$=s=>root.querySelector(s);
  let selected=number(a[1])||1,target=1,mapping=false;
  const update=()=>{ $("#treeResult").innerHTML=result(a); if($("#treeGroup"))$("#treeGroup").innerHTML='<div class="tree-scroll"><table><thead><tr><th>Участник</th><th>Сейчас</th><th>Желаемое</th><th>Люди и цвета</th></tr></thead><tbody>'+ctx.rows.map((r,i)=>{const s=score(r.answers);return '<tr><td>'+esc(r.name||"Участник "+(i+1))+'</td><td>'+(s?.actual??"–")+'</td><td>'+(s?.desired??"–")+'</td><td>'+esc(s?.family.map(x=>x.label+" № "+x.n+" ("+(palettes.find(p=>p[1]===x.color)?.[0]||x.color)+")").join("; ")||"–")+'</td></tr>'}).join("")+'</tbody></table></div>';
   window.PSY_DRAFTS?.flush?.();
  };
  function choose(n){if(!number(n))return;selected=Number(n);if(mode(a)==="single")a[target]=selected;render();update();}
  function setRole(patch,redraw=true){let list=roles(a);let old=list.find(x=>x.n===selected)||{n:selected,label:"",color:"#77a5d9"};list=list.filter(x=>x.n!==selected);list.push({...old,...patch});a[3]=JSON.stringify(list.sort((x,y)=>x.n-y.n));update();if(redraw)drawMap();}
  function drawMap(){
   const stage=$("#treeStage");if(!template.url){stage.innerHTML="<p>Можно ввести номер без изображения или открыть собственный бланк.</p>";return}
   const list=roles(a);
   stage.innerHTML='<div class="tree-stage"><img alt="Рабочий рисунок дерева" draggable="false" src="'+esc(template.url)+'"><canvas aria-hidden="true"></canvas>'+Object.entries(template.points).map(([n,p])=>{
    const item=list.find(x=>x.n===Number(n));const family=mode(a)==="family";const active=family?selected===Number(n):number(a[target])===Number(n);
    return '<button type="button" class="tree-point" data-tree-point="'+n+'" aria-label="Фигура '+n+'" aria-pressed="'+active+'" style="left:'+p.x*100+'%;top:'+p.y*100+'%;'+(family&&item?'background:'+item.color+';color:'+(item.color==="#ffffff"?"#222":"#111")+';':"")+'">'+n+(family&&item?.label&&!active?'<span>'+esc(item.label)+'</span>':"")+'</button>';
   }).join("")+(mode(a)==="family"&&template.points[selected]&&!mapping?'<input class="tree-inline-label" id="treeInlineLabel" aria-label="Подпись над фигурой '+selected+'" maxlength="80" placeholder="Например, папа" value="'+esc(list.find(x=>x.n===selected)?.label||"")+'" style="left:'+template.points[selected].x*100+'%;top:'+template.points[selected].y*100+'%">':"")+'</div>';
   const inline=stage.querySelector("#treeInlineLabel");if(inline)inline.oninput=e=>{setRole({label:e.target.value},false);const field=$("#treeRole");if(field)field.value=e.target.value};
   const img=stage.querySelector("img"),cv=stage.querySelector("canvas");
   function tint(){
    if(!img.complete||!img.naturalWidth||mode(a)!=="family")return;
    const w=Math.min(img.naturalWidth,900),h=Math.round(img.naturalHeight*w/img.naturalWidth);cv.width=w;cv.height=h;
    const c=cv.getContext("2d");if(!c)return;
    try{c.drawImage(img,0,0,w,h);const source=c.getImageData(0,0,w,h),out=c.createImageData(w,h),pix=source.data;
     for(const item of list){const p=template.points[item.n];if(!p)continue;const x=Math.min(w-1,Math.floor(p.x*w)),y=Math.min(h-1,Math.floor(p.y*h));const start=y*w+x,open=i=>pix[i*4]>145&&pix[i*4+1]>145&&pix[i*4+2]>145;
      if(!open(start))continue;const visited=new Uint8Array(w*h),queue=[start];visited[start]=1;let spill=false;
      for(let j=0;j<queue.length;j++){const v=queue[j],xx=v%w,yy=Math.floor(v/w);if(queue.length>w*h*.035||xx===0||yy===0||xx===w-1||yy===h-1){spill=true;break}
       for(const next of [v-1,v+1,v-w,v+w])if(!visited[next]&&open(next)){visited[next]=1;queue.push(next)}}
      if(spill)continue;const rgb=[1,3,5].map(i=>parseInt(item.color.slice(i,i+2),16));for(const v of queue){out.data.set([...rgb,160],v*4)}
     }c.clearRect(0,0,w,h);c.putImageData(out,0,0);
    }catch{c.clearRect(0,0,w,h)}
   }
   img.addEventListener("load",tint);tint();
   img.onclick=e=>{if(!mapping){$("#treeHint").textContent="Для новой фигуры сначала включите настройку номера.";return}const n=number($("#treeMapNumber").value);if(!n)return;const rect=img.getBoundingClientRect();template.points[n]={x:Math.max(0,Math.min(.999,(e.clientX-rect.left)/rect.width)),y:Math.max(0,Math.min(.999,(e.clientY-rect.top)/rect.height))};$("#treeMapNumber").value=Math.min(21,n+1);drawMap();$("#treeHint").textContent="Фигура "+n+" привязана к рисунку."};
   stage.querySelectorAll("[data-tree-point]").forEach(b=>b.onclick=()=>{if(mapping){$("#treeMapNumber").value=b.dataset.treePoint;$("#treeHint").textContent="Нажмите на новое положение этой фигуры на рисунке."}else {choose(b.dataset.treePoint);if(mode(a)==="family")$("#treeInlineLabel")?.focus()}});
  }
  function render(){
   const family=mode(a)==="family",entry=$("#treeEntry"),item=roles(a).find(x=>x.n===selected);
   root.querySelectorAll("[data-tree-mode]").forEach(b=>{b.classList.toggle("primary",b.dataset.treeMode===mode(a));b.setAttribute("aria-pressed",b.dataset.treeMode===mode(a))});
   entry.innerHTML=(!family?'<div class="tree-switch"><button type="button" class="btn '+(target===1?"primary":"")+'" data-tree-target="1">Сейчас</button><button type="button" class="btn '+(target===2?"primary":"")+'" data-tree-target="2">Желаемое (необязательно)</button></div><label>Номер человечка<input id="treeNumber" type="number" min="1" max="21" step="1" value="'+(number(a[target])??"")+'"></label>':'<label>Номер человечка<input id="treeNumber" type="number" min="1" max="21" step="1" value="'+selected+'"></label>')+
    '<div class="tree-numbers">'+Array.from({length:21},(_,i)=>'<button type="button" class="btn '+((family?selected:number(a[target]))===i+1?"primary":"")+'" data-tree-number="'+(i+1)+'">'+(i+1)+'</button>').join("")+'</div>'+
    (family?'<label>Подпись над фигурой<input id="treeRole" maxlength="80" placeholder="Например, папа" value="'+esc(item?.label||"")+'"></label><label>Цвет фигуры</label><div class="tree-colors">'+palettes.map(([name,v])=>'<button type="button" class="tree-swatch" title="'+name+'" aria-label="'+name+'" aria-pressed="'+(item?.color===v)+'" data-tree-color="'+v+'" style="background:'+v+'"></button>').join("")+'<input id="treeCustomColor" type="color" aria-label="Другой цвет" value="'+color(item?.color)+'"></div><button type="button" class="btn" id="treeRemoveRole">Удалить обозначение фигуры</button>':'');
   entry.querySelectorAll("[data-tree-target]").forEach(b=>b.onclick=()=>{target=Number(b.dataset.treeTarget);render()});
   entry.querySelectorAll("[data-tree-number]").forEach(b=>b.onclick=()=>choose(b.dataset.treeNumber));
   $("#treeNumber").oninput=e=>{const n=number(e.target.value);if(!family){a[target]=n??"";if(n)selected=n;update();drawMap();entry.querySelectorAll("[data-tree-number]").forEach(b=>b.classList.toggle("primary",Number(b.dataset.treeNumber)===n));} };
   $("#treeNumber").onchange=e=>{const n=number(e.target.value);if(n)choose(n);else if(!family){a[target]="";render();update()}else render()};
   if(family){$("#treeRole").oninput=e=>setRole({label:e.target.value});entry.querySelectorAll("[data-tree-color]").forEach(b=>b.onclick=()=>{setRole({color:b.dataset.treeColor});render()});$("#treeCustomColor").oninput=e=>setRole({color:color(e.target.value)});$("#treeRemoveRole").onclick=()=>{a[3]=JSON.stringify(roles(a).filter(x=>x.n!==selected));render();update()}}
   drawMap();
  }
  $("#treeMapTools").innerHTML='<div class="tree-actions"><button type="button" class="btn" id="treeMapToggle">Настроить номера на рисунке</button><label id="treeMapLabel" hidden>Номер для привязки<input type="number" id="treeMapNumber" min="1" max="21" value="1"></label></div>';
  $("#treeMapToggle").onclick=()=>{if(!template.url){$("#treeHint").textContent="Сначала откройте бланк.";return}mapping=!mapping;$("#treeMapLabel").hidden=!mapping;$("#treeMapToggle").textContent=mapping?"Завершить настройку":"Настроить номера на рисунке";$("#treeHint").textContent=mapping?"Выберите номер и нажмите внутри фигуры на рисунке. Следующий номер подставится автоматически.":"Нажимайте на привязанные фигуры для выбора.";drawMap()};
  $("#treeImage").onchange=e=>{const f=e.target.files?.[0];if(!f)return;if(!["image/png","image/jpeg"].includes(f.type)||f.size>12*1024*1024){$("#treeHint").textContent="Выберите PNG или JPEG до 12 МБ.";return}if(template.url)URL.revokeObjectURL(template.url);template.url=URL.createObjectURL(f);template.points={};mapping=false;$("#treeMapLabel").hidden=true;$("#treeMapToggle").textContent="Настроить номера на рисунке";$("#treeHint").textContent="Привяжите номера к фигурам на своем бланке.";drawMap()};
  root.querySelectorAll("[data-tree-mode]").forEach(b=>b.onclick=()=>{a[0]=b.dataset.treeMode;render();update()});
  $("#treeNotes").oninput=e=>{row.treeNotes=e.target.value;update()};
  root.querySelector("[data-tree-name]")?.addEventListener("input",e=>{row.name=e.target.value;update()});
  $("#participantName")?.addEventListener("input",e=>{row.name=e.target.value;update()});
  $("#treeCopy").onclick=()=>{copied={answers:a.slice(),notes:row.treeNotes||""};$("#treeHint").textContent="Ответы скопированы без кода участника."};
  $("#treePaste").onclick=()=>{if(!copied){$("#treeHint").textContent="Сначала скопируйте ответы.";return}if(score(a)&&!confirm("Заменить ответы выбранного ребенка?"))return;a.splice(0,a.length,...copied.answers);row.treeNotes=copied.notes;$("#treeNotes").value=row.treeNotes;render();update()};
  $("#treeReset").onclick=()=>{if(!confirm("Очистить только ответы выбранного ребенка?"))return;a.splice(0);row.treeNotes="";$("#treeNotes").value="";render();update()};
  $("#treeSave").onclick=()=>{if(!ctx.rows.some(r=>score(r.answers))){$("#treeHint").textContent="Сначала зарегистрируйте выбор.";return}ctx.onSave?.()};
  render();
 }
 window.PSY_TREE_CHOICES={calculator,bind,score,instruction,materials,processing};
})();