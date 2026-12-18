"use strict";
(()=>{
 // Geometry is in PDF points. Use a single A4 drawing for the portfolio,
 // browser print and offline PDF. No pupil details ever enter the document.
 const NS="http://www.w3.org/2000/svg",font='"Times New Roman",Times,"Liberation Serif",serif';
 const measure=document.createElement("canvas").getContext("2d");
 const clean=x=>String(x??"").replace(/\s+/g," ").replace(/ё/g,"е").replace(/Ё/g,"Е").replace(/—/g,"–").replace(/(\d)–(?=\d)/g,"$1-").replace(/(?:Это )?[Нн]е является диагнозом\.?$/,"").trim();
 const range=n=>Array.from({length:n},(_,i)=>i);
 const all=(root,sel)=>[...root.querySelectorAll(sel)];
 const node=(name,attrs={})=>{const el=document.createElementNS(NS,name);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);return el};
 function wrap(s,w,size,bold=false){
  measure.font=(bold?"bold ":"")+size+"px "+font;
  const lines=[];let line="";
  for(let word of clean(s).split(" ")){
   if(line&&measure.measureText(line+" "+word).width>w){lines.push(line);line=""}
   while(word.length>1&&measure.measureText(word).width>w){
    let n=word.length-1;while(n>1&&measure.measureText(word.slice(0,n)).width>w)n--;
    lines.push(word.slice(0,n));word=word.slice(n);
   }
   line+=line?" "+word:word;
  }
  lines.push(line);return lines;
 }
 class Paper{
  constructor(title,landscape=false){
   this.title=clean(title);this.landscape=landscape;this.pages=[];
   this.w=landscape?841.89:595.28;this.h=landscape?595.28:841.89;this.margin=33;
   this.width=this.w-2*this.margin;this.end=this.h-39;this.add();
  }
  add(){
   this.svg=node("svg",{viewBox:"0 0 "+this.w+" "+this.h,width:this.w,height:this.h,class:"school-page",role:"group","aria-label":this.title});
   this.pages.push(this.svg);this.y=32;
   this.svg.append(node("rect",{x:0,y:0,width:this.w,height:this.h,fill:"white"}));
  }
  finish(){
   if(this.pages.length>1)this.pages.forEach((s,i)=>{
    this.svg=s;this.text(this.w/2,this.h-19,(i+1)+" / "+this.pages.length,10,false,"middle");
   });
   return this;
  }
  text(x,y,value,size=12,bold=false,anchor="start",fill="#151b18"){
   if(!clean(value))return;
   const t=node("text",{x,y,"font-family":font,"font-size":size,"font-weight":bold?700:400,"text-anchor":anchor,fill});
   t.textContent=clean(value);this.svg.append(t);
  }
  box(x,y,w,h,fill="none"){this.svg.append(node("rect",{x,y,width:w,height:h,fill,stroke:"#414d46","stroke-width":.68}))}
  line(x,y,x2,y2,stroke="#384a41",weight=.7){this.svg.append(node("line",{x1:x,y1:y,x2,y2,stroke,"stroke-width":weight}))}
  picture(original,x,y,w,h){
   if(!original)throw Error("Нет изображения задания");
   const s=original.cloneNode(true);s.removeAttribute("style");s.removeAttribute("class");
   for(const [key,value] of Object.entries({x,y,width:w,height:h}))s.setAttribute(key,value);
   this.svg.append(s);
  }
  space(height){if(this.y+height>this.end)this.add()}
  para(s,size=13,bold=false,gap=7,center=false){
   if(!clean(s))return;
   const lines=wrap(s,this.width-2,size,bold),h=size*1.22;
   this.space(Math.min(2,lines.length)*h);
   for(const line of lines){this.space(h);this.text(center?this.w/2:this.margin,this.y+size,line,size,bold,center?"middle":"start");this.y+=h}
   this.y+=gap;
  }
  heading(sub=""){
   const neutral=this.child&&/тревож|депресс|суицид|психических состояни|агресс|агрессив|склонност|буллинг|травл|СДВГ|ADHD|Ковач|Виктим|PHQ-|SCARED|GAD-7|CES-DC|SMFQ|SNAP-IV|BPAQ|Vanderbilt/i.test(this.title);
   this.para(neutral?"Бланк участника":this.title,16,true,sub?3:9,true);
   if(sub)this.para(sub,12,true,8,true);
  }
  section(title,value){
   if(!clean(value))return;
   this.space(65);this.para(title,14,true,3);this.para(value);
  }
  fields(){
   this.para("ФИО ____________________________________________    Класс __________",13,false,6);
   this.svg.lastElementChild.setAttribute("data-identity","");
   this.para("Возраст __________    Дата _______________________",13,false,9);
  }
  intro(s,sub){
   this.prompt=clean(s);
   this.heading(sub);this.fields();
   this.para(s,12.5,false,10);
  }
  table(header,data,widths,options={}){
   const {size=12,min=21,align=1,shade=true,pad=5}=options;
   const total=widths.reduce((sum,w)=>sum+w,0),ws=widths.map(w=>w*this.width/total);
   const layout=(row,head=false)=>{
    const cells=ws.map((w,i)=>wrap(row[i],w-7,size,head));
    const height=Math.max(head?size+9:min,...cells.map(lines=>lines.length*size*1.16+pad));
    return {cells,height,head};
   };
   const draw=({cells,height,head})=>{
    let x=this.margin;
    cells.forEach((lines,i)=>{
     const w=ws[i],left=!head&&align===i;
     this.box(x,this.y,w,height,head&&shade?"#edf3ef":"none");
     lines.forEach((s,j)=>this.text(x+(left?3.5:w/2),this.y+height/2+(j-(lines.length-1)/2)*size*1.16+size*.33,s,size,head,left?"start":"middle"));
     x+=w;
    });
    this.y+=height;
   };
   const top=layout(header,true),rows=data.map(row=>layout(row));
   this.space(top.height+(rows[0]?.height||0));draw(top);
   for(const row of rows){if(this.y+row.height>this.end){this.add();draw(top)}draw(row)}
   this.y+=9;
  }
 }
 // This function also runs in the independent preview after the library closes.
 function preview(){
  const pick=id=>document.getElementById(id);
  const button=pick("pdf"),print=pick("print"),include=pick("include"),baseName=document.title;
  const copies=pick("copies"),fields=pick("sheet-options"),identity=pick("identity"),status=pick("summary");
  const pages=[...document.querySelectorAll("body>svg.school-page")];
  const guides=pages.filter(p=>p.classList.contains("guide-page"));
  const blanks=pages.filter(p=>!p.classList.contains("guide-page"));
  const names=blanks.flatMap(p=>[...p.querySelectorAll("[data-identity]")]).map(el=>[el,el.textContent]);
  let busy=false,ready=true,sequence=[];
  function refresh(){
   const show=!!blanks.length&&(!include||include.checked);
   fields.hidden=!show;
   const code=show&&identity.value==="code",n=show?copies.valueAsNumber:0;
   ready=!show||copies.checkValidity();
   copies.setAttribute("aria-invalid",String(!ready));
   for(const [el,text] of names)el.textContent=code?text.replace(/^ФИО _{4}/,"Код ____"):text;
   for(const page of blanks)page.style.display=show?"block":"none";
   sequence=[...guides];
   if(ready)for(let i=0;i<n;i++)sequence.push(...blanks);
   const detail=show&&ready?((guides.length?"1 руководство + ":"")+n+" × "+blanks.length+" стр."):"";
   const total=sequence.length;
   status.textContent=ready?(n>1?detail+" · Всего "+total+" стр.":"А4 · "+total+" стр. · Масштаб 100%"):"Введите целое число от 1 до "+copies.max;
   pick("repeat").hidden=!(ready&&n>1);
   pick("repeat").textContent="Показан один образец. В PDF и на печати будет "+n+" экз. бланка.";
   document.title=baseName+(show&&guides.length?" с бланком":"")+(n>1&&ready?" · "+n+" экз.":"")+(code?" · код":"");
   button.disabled=print.disabled=busy||!ready;
   for(const el of [identity,copies,include])if(el)el.disabled=busy;
  }
  refresh();include?.addEventListener("change",refresh);
  copies.addEventListener("input",refresh);
  identity.addEventListener("change",refresh);
  print.onclick=()=>{if(ready)window.print()};
  // The repeated sheets exist only in the print layout. SVG use references
  // keep long class sets small and retain native text and line geometry.
  const removeCopies=()=>document.querySelectorAll(".print-copy").forEach(s=>s.remove());
  window.addEventListener("beforeprint",()=>{
   removeCopies();refresh();
   if(!ready||sequence.length<=pages.length)return;
   const out=document.createDocumentFragment(),ns="http://www.w3.org/2000/svg";
   for(const original of sequence.slice(pages.length)){
    const sheet=original.cloneNode(false);sheet.classList.add("print-copy");
    sheet.removeAttribute("id");
    const use=document.createElementNS(ns,"use");
    use.setAttribute("href","#"+original.firstElementChild.id);
    sheet.append(use);out.append(sheet);
   }
   document.body.append(out);
  });
  window.addEventListener("afterprint",removeCopies);
  async function image(page){
   const uri=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(page)],{type:"image/svg+xml;charset=utf-8"}));
   try{
    const img=new Image();img.src=uri;await img.decode();
    const canvas=document.createElement("canvas"),box=page.viewBox.baseVal;
    canvas.width=Math.round(box.width*3.5);canvas.height=Math.round(box.height*3.5);
    canvas.getContext("2d").drawImage(img,0,0,canvas.width,canvas.height);
    const jpeg=await new Promise(resolve=>canvas.toBlob(resolve,"image/jpeg",.97));
    if(!jpeg)throw Error();
    const result={jpeg,w:canvas.width,h:canvas.height};canvas.width=canvas.height=1;
    return result;
   }finally{URL.revokeObjectURL(uri)}
  }
  async function file(svgs){
   const bytes=[],positions=[0];let length=0;
   const write=part=>{bytes.push(part);length+=typeof part==="string"?part.length:part.size};
   const start=n=>{positions[n]=length;write(n+" 0 obj\n")};
   write("%PDF-1.4\n");start(1);write("<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");
   start(2);write("<< /Type /Pages /Count "+svgs.length+" /Kids ["+svgs.map((_,i)=>(i+3)+" 0 R").join(" ")+"] >>\nendobj\n");
   // Every PDF page has a separate page object. The image stream and
   // instructions for an identical blank are encoded just once per file.
   const resources=new Map();
   for(const [i,page] of svgs.entries()){
    const n=i+3,{width:w,height:h}=page.viewBox.baseVal;
    if(!resources.has(page))resources.set(page,svgs.length+3+resources.size*2);
    const ref=resources.get(page);
    start(n);write("<< /Type /Page /Parent 2 0 R /MediaBox [0 0 "+w+" "+h+"] /Resources << /XObject << /Im "+ref+" 0 R >> >> /Contents "+(ref+1)+" 0 R >>\nendobj\n");
   }
   for(const [page,n] of resources){
    const {width:w,height:h}=page.viewBox.baseVal;
    const {jpeg,w:iw,h:ih}=await image(page);
    start(n);write("<< /Type /XObject /Subtype /Image /ColorSpace /DeviceRGB /Width "+iw+" /Height "+ih+" /BitsPerComponent 8 /Filter /DCTDecode /Length "+jpeg.size+" >>\nstream\n");
    write(jpeg);write("\nendstream\nendobj\n");
    const cmd="q "+w+" 0 0 "+h+" 0 0 cm /Im Do Q\n";
    start(n+1);write("<< /Length "+cmd.length+" >>\nstream\n"+cmd+"endstream\nendobj\n");
   }
   const xref=length;write("xref\n0 "+positions.length+"\n0000000000 65535 f \n");
   for(const p of positions.slice(1))write(String(p).padStart(10,"0")+" 00000 n \n");
   write("trailer\n<< /Size "+positions.length+" /Root 1 0 R >>\nstartxref\n"+xref+"\n%%EOF\n");
   return new Blob(bytes,{type:"application/pdf"});
  }
  button.onclick=async()=>{
   if(busy||!ready)return;
   busy=true;refresh();button.textContent="Подготовка PDF…";
   let failed=false;
   try{
    const a=document.createElement("a");a.href=URL.createObjectURL(await file(sequence));
    a.download=document.title.replace(/[\\/:*?"<>|]+/g," ").slice(0,148)+".pdf";
    document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000);
   }catch{failed=true}
   finally{
    busy=false;refresh();button.textContent="Скачать PDF";
    if(failed)status.textContent="Не удалось собрать PDF. Нажмите «Распечатать» и выберите сохранение в PDF.";
   }
  };
 }
 function openPrint(paper,label){
  const doc=document.implementation.createHTMLDocument(paper.title+" – "+label);
  const orient=paper.landscape?"landscape":"portrait";
  const style=doc.createElement("style");
  style.textContent=`*{box-sizing:border-box}[hidden]{display:none!important}
   body{margin:0;background:#edf3ef;color:#143f30;font:16px/1.35 system-ui,sans-serif}
   header{position:sticky;z-index:2;top:0;padding:13px max(10px,env(safe-area-inset-left));background:white;border-bottom:1px solid #cfe2d7}
   .actions,#sheet-options,label{display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:10px}
   label{gap:7px}button,input,select{font:inherit;accent-color:#126445}
   input:not([type=checkbox]),select,button{padding:9px 13px;border:1px solid #aac9b9;border-radius:9px;background:white;color:#134933;min-height:43px}
   input[type=number]{width:85px}input[type=checkbox]{height:20px;width:20px;margin:0}
   label:has(input[type=checkbox]){background:#edf6f1;border-radius:9px;padding:10px 12px}
   button{font-weight:600;cursor:pointer;border-color:#1a684c}button:disabled{opacity:.55;cursor:default}
   #pdf{background:#146245;color:white}#pdf:hover{background:#134a38}#print:hover{background:#edf7f0}
   :focus-visible{outline:3px solid #86bc9b;outline-offset:2px}
   input[aria-invalid=true]{border-color:#ac392b!important}header:has(input[aria-invalid=true]) output{color:#973823}
   .info{display:flex;align-items:center;justify-content:center;gap:4px 12px;flex-wrap:wrap;margin-top:8px;font-size:14px;color:#466557;text-align:center}
   output{font-weight:600}svg.school-page{display:block;width:min(96%, ${paper.landscape?1100:810}px);height:auto;margin:18px auto;background:white;box-shadow:0 3px 22px #143a2322}
   @media(max-width:600px){header{padding:9px 7px}.actions,#sheet-options{gap:7px}.actions{font-size:15px}#sheet-options{flex-basis:100%}input[type=number]{width:72px}button,select,input[type=number],label:has(input[type=checkbox]){padding:8px!important;min-height:40px!important}select,input{font-size:16px}.info{font-size:13px}.info span{max-width:330px}}
   @media(max-height:500px){header{position:static}}
   @page{size:A4 ${orient};margin:0}
   @media print{body{background:white}header{display:none}svg.school-page{margin:0;width:${paper.landscape?"296.9mm":"209.9mm"};height:${paper.landscape?"209.9mm":"296.9mm"};box-shadow:none;page-break-inside:avoid;break-inside:avoid}svg.school-page+svg.school-page{page-break-before:always;break-before:page}}`;
  doc.head.append(style);
  doc.documentElement.lang="ru";
  doc.body.innerHTML='<header><div class="actions"><button id="pdf">Скачать PDF</button><button id="print">Распечатать</button>'+
   (paper.blank?'<label><input id="include" type="checkbox">С бланком</label>':'')+
   '<div id="sheet-options" hidden><label>Бланков <input id="copies" type="number" inputmode="numeric" min="1" max="300" step="1" value="1" required></label>'+
   '<select aria-label="Поле участника" id="identity"><option value="name">ФИО</option><option value="code">Код участника</option></select></div></div>'+
   '<div class="info"><output aria-live="polite" id="summary"></output><span hidden id="repeat"></span></div></header>';
  const append=(sheet,guide,hidden)=>{
   for(const original of sheet.pages){
    const copy=doc.importNode(original,true);
    // Reference the drawing group, not the outer SVG. Nesting the SVG
    // would apply the CSS millimeter dimensions a second time on paper.
    const drawing=doc.createElementNS(NS,"g");
    drawing.id="paper-"+doc.querySelectorAll("body>svg").length;
    drawing.append(...copy.childNodes);copy.append(drawing);
    if(guide)copy.classList.add("guide-page");
    if(hidden){copy.classList.add("extra-sheet");copy.style.display="none"}
    doc.body.append(copy);
   }
  };
  append(paper,label==="Руководство",false);
  if(paper.blank)append(paper.blank,false,true);
  const script=doc.createElement("script");script.textContent="("+preview.toString()+")();";doc.body.append(script);
  const url=URL.createObjectURL(new Blob(['<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">',doc.head.innerHTML,"</head>",doc.body.outerHTML,"</html>"],{type:"text/html;charset=utf-8"}));
  const a=document.createElement("a");a.href=url;a.rel="noopener noreferrer";a.target="_blank";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),120000);
 }

 const registration=new Set(["phillips58","williamsCapB50","luskanova","scared41","smfq","phq4","snap26","verifiedSix","cdi-27","vanderbilt"]);
 const protocols=new Set(["luria10x5","digitSpanPsy","dynamicPraxisLuria","luscherHub"]);
 function key(d,m){
  if(d.workflow==="semester2026")return d.id;
  if(d.workflow==="diagnostic03")return m.name.includes("Vanderbilt")?"vanderbilt":"rosenberg";
  if(d.methodType==="sociometry")return "socio";
  return d.workflow||m.id;
 }
 const spoken={
  williamsCapB50:"Прочитай каждое утверждение и отметь один ответ в соответствующей строке. Выбери «Да», «Может быть» (отчасти верно), «Нет» или «Не знаю».",
  luskanova:"Я задам тебе вопросы о школе. Для каждого вопроса выбери один из трех ответов и обведи его.",
  familySocio110:"Нарисуй внутри большого круга себя и членов своей семьи в виде кружков. Подпиши каждый кружок.",
  mspss:"Прочитай каждое утверждение и отметь в его строке одну цифру от 1 до 7 в зависимости от того, насколько ты с ним согласен.",
  schulte5:"Как можно быстрее найди, покажи и назови по порядку все числа от 1 до 25. Старайся не ошибаться.",
  bourdon30:"Смотри на буквы слева направо, строка за строкой. Обводи А, зачеркивай С и К. По сигналу «Черта!» отметь место, где остановился, и сразу продолжай. По сигналу «Стоп!» закончи работу.",
  objectClass16:"Разложи карточки на четыре группы. В каждой группе предметы должны подходить друг другу. Придумай название каждой группе и объясни свой выбор.",
  storycards:"Разложи картинки по порядку, от начала до конца истории. Расскажи, что произошло.",
  elkonin4:"Поставь карандаш на точку. Слушай, в какую сторону и на сколько клеток провести линию. Каждый раз начинай там, где закончилась предыдущая линия. По моей просьбе продолжи узор самостоятельно.",
  "cdi-27":"Прочитай каждую группу из трех утверждений в опроснике. Отметь номер одного утверждения, которое лучше всего описывает твое самочувствие за последние две недели.",
  "eysenck-40":"Отметь один ответ для каждого утверждения. 0 – не подходит, 1 – бывает иногда, 2 – бывает часто.",
  "lazarus-wcq50":"Вспомни трудную ситуацию и отметь, как часто ты действовал каждым способом. 0 – никогда, 1 – редко, 2 – иногда, 3 – часто.",
  "razuvaeva-osr29":"Прочитай каждое утверждение. Если согласен, отметь «Да», если не согласен, отметь «Нет».",
  orekhovaHouses8:"Выбери самый приятный цвет, раскрась первый прямоугольник и отложи карандаш. Продолжай, пока не закончится дорожка. Для домиков снова возьми все карандаши. Слушай задание и выбирай для каждого домика подходящий цвет. Цвета можно повторять.",
  luscherHub:"Выбери самый приятный для тебя цвет сейчас. Продолжай выбирать из оставшихся карточек, пока они не закончатся.",
  vanderbilt:"По каждому пункту выберите одну оценку. Для частоты проявлений используйте значения от 0 до 3, для успешности выполнения – отдельную шкалу от 1 до 5."
 };
 const supplies={
  "Адаптация-0":"Белая бумага А4, простой и цветные карандаши.",
  schoolDrawingL:"Лист А4 и цветные карандаши.",
  "Семья-0":"Чистый лист А4 и простой карандаш.",
  kfdBurns72:"Белый лист А4, простой карандаш и ластик.",
  cormanFamily:"Чистый лист А4 и простой карандаш.",
  familySocio110:"Бланк с кругом диаметром 110 мм и простой карандаш. Печатайте в масштабе 100%.",
  colorRelations8:"Комплект из восьми цветовых карточек, список понятий, лист для записи порядка выбора.",
  dembo7:"Бланк с семью линиями по 100 мм, карандаш, миллиметровая линейка. Масштаб печати 100%.",
  ladder7:"Лесенка из семи ступеней и карандаш.",
  schulte5:"Пять отдельных листов с таблицами 5 × 5, секундомер и протокол.",
  bourdon30:"Буквенная таблица 30 × 30, карандаш и секундомер.",
  elkonin4:"Лист в клетку с четырьмя начальными точками и простой карандаш. Масштаб печати 100%.",
  objectClass16:"16 вырезанных карточек, свободное место для раскладки и протокол.",
  storycards:"Два комплекта по четыре вырезанные картинки. Предъявляйте по одной серии.",
  pairedAssoc20:"Два списка по десять пар слов из руководства и лист для ответов.",
  digitSpanPsy:"Протокол с прямыми и обратными рядами. Расположите его вне поля зрения ребенка.",
  orekhovaHouses8:"Бланк с восемью прямоугольниками и двадцатью домиками. Восемь одинаковых по типу цветных карандашей – синий, красный, желтый, зеленый, фиолетовый, серый, коричневый и черный.",
  luscherHub:"Оригинальный комплект карточек выбранной редакции, протокол и ручка. Цвета экрана и принтера могут отличаться от эталонных."
 };
 function instruction(k,d,state,form){
  if(d.forms?.length>1)return formsPrompt(d);
  if(k==="cdi-27"&&form==="letter")return spoken[k].replace("номер одного утверждения","букву одного утверждения (А, Б или В)");
  if(k==="lazarus-wcq50"&&form==="one")return "Вспомни трудную ситуацию и отметь, как часто ты действовал каждым способом. 1 – никогда, 2 – редко, 3 – иногда, 4 – часто.";
  if(k==="socio")return d.instructions.replace(/^Рабочая форма с шестью вопросами\. /,"");
  if(k==="scared41")return form==="parent"?"Оцените, насколько каждое утверждение описывает вашего ребенка за последние три месяца. Отметьте один ответ в строке.":"Подумай, как ты чувствовал себя в последние три месяца. Для каждого утверждения отметь один ответ в строке.";
  if(k==="smfq"&&form==="parent")return "Оцените, как ребенок чувствовал себя в последние две недели. Выберите один ответ в каждой строке.";
  if(["kfdBurns72","cormanFamily"].includes(k))return d.instructions.match(/«([^»]+)»/)?.[1];
  return spoken[k]||state.instruction||d.instructions;
 }
 function sectionText(root,regex){
  let h=all(root,"h3,h4").find(e=>regex.test(clean(e.textContent))),out=[];
  for(let n=h?.nextElementSibling;n&&!/^H[234]$/.test(n.tagName);n=n.nextElementSibling)out.push(clean(n.textContent));
  return out.join(" ");
 }
 function guide(p,c){
  const {d,k,card,words,state,root}=c;
  if(k==="schoolScales")return window.PSY_SCHOOL_SCALES.guide(p,d,card,state.goal);
  p.heading(c.edition);p.para(card.author,13,true,3);
  p.para([card.age,card.quantity].filter(Boolean).join("   ·   "),13,false,12);
  p.section("Цель",k==="socio"?d.goal:state.goal||d.goal||card.summary);
  p.section("Материалы",k==="phillips58"?"Опросник, лист ответов и ручка. Текст вопросов – akbash.uralschool.ru/file/download?id=2358, с. 4-6.":supplies[k]||(registration.has(k)?"Оригинальный опросник выбранной редакции, лист ответов и ручка. Нумерацию ответов сверяйте с этой редакцией.":""));
  if(k==="orekhovaHouses8"){
   p.section("Инструкция ребенку",words);
   for(const h of all(root,"h3").filter(h=>/^Задание [123]/.test(h.textContent))){
    p.section(h.textContent,sectionText(root,new RegExp("^Задание "+h.textContent.match(/\d/)[0])).replace(/; /g,", "));
   }
   p.section("Разбор результатов","Сопоставьте цвета в парах «счастье и горе», «справедливость и обида», «дружба и ссора», «доброта и злоба», «скука и восхищение». Сравните их с цветами домиков школьных ситуаций. Запишите объяснение ребенка для последнего домика и уточните смысл повторяющихся выборов.");
   return;
  }
  p.section(["snap26","scared41","smfq","vanderbilt"].includes(k)||d.forms?.length?"Инструкция для заполнения":"Инструкция участнику",words);
  if(d.forms?.length>1&&d.id==="morosanova-ssp-family"&&c.form!=="3"){
   p.section("Обработка","Сверьте число пунктов и редакцию на бланке. Используйте ключ выбранной формы ССПМ. Встроенный расчет доступен только для ССПМ-2020.");
   return;
  }
  if(k==="luscherHub"){
   p.section("Проведение",sectionText(root,/^Проведение восьми/));
   p.section("Запись и интерпретация","Запишите обе последовательности отдельно. Сопоставьте позиции первого и второго выбора, отметьте устойчивые предпочтения и изменения. Для разбора используйте ключ именно той редакции, по которой проведена проба. Полная форма требует отдельных таблиц.");
   return;
  }
  if(scoringGuide(p,c))return;
  if(clean(d.instructions)!==clean(words)&&!/^(Прочитай|Представь|Нарисуй|Посмотри|Отметь|Слушай|Вспомни|Оцени|Пожалуйста|Мы поговорим)/i.test(d.instructions||""))p.section("Проведение",d.instructions);
  if(k==="luria10x5")p.section("Слова для предъявления",d.words.join(", ")+".");
  if(k==="elkonin4")for(const stage of window.PSY_ELKONIN.stages||[])if(stage.moves)p.para(stage.name+" · "+stage.moves.join("   "),12);
  if(k==="pairedAssoc20")for(const g of window.PSY_PAIRED_ASSOC.GROUPS||[])if(g.items)p.section(g.title,g.items.map(row=>row.join(" – ")).join(", "));
  p.section("Обработка",d.scoring);
  p.section("Интерпретация",d.interpret);
 }
 // The compact guide and the scoring screen use the same item lists.
 // Keep the key and scale mappings on the specialist's page only.
 function scoringGuide(p,{k,form,d}){
  const ph=window.PSY_PHILLIPS,semester=window.PSY_SEMESTER_2026;
  function scaleTable(scales,weight){
   p.table(["Шкала","Номера пунктов","Макс."],scales.map(s=>[s.name,s.q.join(", "),s.q.length*weight]),[194,286,48],{size:11.5,min:22,align:0});
  }
  if(k==="phillips58"){
   const yes=ph.key.flatMap((v,i)=>v==="yes"?[i+1]:[]);
   p.section("Проведение","Предъявите все 58 вопросов по порядку. Ученик отмечает один ответ в каждой строке. Перед подсчетом проверьте, все ли ответы отмечены.");
   p.section("Ключ","«Да» – "+yes.join(", ")+". «Нет» – остальные пункты. За каждое несовпадение с ключом начислите 1 балл. Пропущенный ответ оставьте пустым. Для полного протокола общая сумма составляет от 0 до 58 баллов.");
   scaleTable(ph.scales,1);
   p.section("Интерпретация","Для каждой шкалы разделите число несовпадений на ее максимум и умножьте на 100. Более 50% – повышенное значение, более 75% – высокое. Для общего показателя это 30-43 и 44-58 баллов соответственно. Пункты шкал пересекаются, поэтому общий балл считайте по всем 58 ответам один раз.");
   return true;
  }
  if(k==="eysenck-40"){
   const ver=semester.methods.find(x=>x.id===k).versions.find(x=>x.id===form);
   p.section("Проведение","Проверьте порядок пунктов по бланку. "+(form==="block"?"В версии 1 каждая следующая десятка пунктов относится к новой шкале.":"В версии 2 шкалы чередуются через каждые четыре пункта.")+" Введите по одному значению от 0 до 2 для каждого из 40 утверждений.");
   p.section("Подсчет","Сложите ответы отдельно по каждой шкале. Пропуски оставьте пустыми. Единой суммы по четырем шкалам нет.");
   scaleTable(ver.scales,2);
   p.section("Интерпретация","По каждой шкале более высокая сумма означает, что участник чаще отмечал соответствующие состояния. Сайт показывает три интервала – 0-7, 8-14, 15-20 баллов. Для сравнения с возрастной группой нужны нормы выбранной редакции.");
   return true;
  }
  if(k==="lazarus-wcq50"){
   const scales=semester.methods.find(x=>x.id===k).scales;
   p.section("Как внести ответы",form==="one"?"Выберите формат 1-4 и введите числа с листа. Сайт сам вычитает единицу. При ручном подсчете переведите каждое значение в баллы 0-3 перед суммированием.":"Выберите формат 0-3. Перенесите числа с бланка без сдвига. Пропущенный ответ оставьте пустым.");
   p.section("Подсчет","Для каждой стратегии сложите баллы указанных пунктов. У шкал разная длина. Для расчета нужны ответы на все 50 пунктов.");
   scaleTable(scales,3);
   p.section("Интерпретация","Чем больше сумма по шкале, тем чаще участник прибегает к этой стратегии. Сопоставляйте сырые баллы с максимумом своей шкалы. Для Т-баллов укажите пол и фактический возраст. В используемых таблицах первая группа – 14-20 лет. Т* для 12-13 лет обозначает сравнение со старшей группой.");
   return true;
  }
  if(k==="cdi-27"){
   p.section("Проведение","Используйте оригинальную форму CDI из 27 пунктов. Перед началом убедитесь, что порядок утверждений в тройках совпадает с выбранной редакцией.");
   p.section("Как внести ответы", "Для этого листа выберите «"+(form==="letter"?"Буквы А, Б, В":"Номера 1-3")+"». Позиция утверждения и его балл могут различаться. При несовпадении порядка используйте ключ своего издания и введите готовые баллы 0-2.");
   p.section("Подсчет и интерпретация","Сложите баллы всех 27 пунктов. Диапазон суммы – 0-54. Пропуски оставляйте пустыми. Для перевода в стандартные баллы сверяйте форму, возраст и пол с нормативной таблицей. Приближенные значения требуют проверки по руководству.");
   return true;
  }
  if(k==="williamsCapB50"){
   p.section("Ввод ответов","Переносите ответы в порядке пунктов 1-50. Одну и ту же отметку можно внести словами или цифрой в выбранном формате.");
   p.table(["Отметка на бланке","Ввод 0-3","Ввод 1-4"],[["Да",0,1],["Может быть",1,2],["Нет",2,3],["Не знаю",3,4]],[272,128,128],{align:0});
   p.section("Обработка","Сверьте каждую отметку с ключом Туник (2003, с. 25, 50). Совпадение дает 2 балла, другой содержательный ответ – 1 балл, «Не знаю» – минус 1 балл. Пропуск оставляйте пустым. Суммы считают по четырем шкалам и по опроснику в целом.");
   p.section("Интерпретация",d.interpret);
   return true;
  }
  return false;
 }
 function legend(p,values,offset=0){
  p.para(values.map((s,i)=>(i+offset)+" – "+clean(s).replace(/^\d+\s*[-–]\s*/,"")).join("  ·  "),11.5,false,9);
 }
 function register(p,n,labels,nCols=2,start=1,reserve=0){
  const height=Math.ceil(n/nCols),ws=[n>=100?39:28,...labels.map(t=>Math.max(28,clean(t).length*6+10))];
  const rows=range(height).map(i=>range(nCols).flatMap(j=>[j*height+i<n?j*height+i+start:"",...labels.map(()=>"")]));
  p.table(range(nCols).flatMap(()=>["№",...labels]),rows,range(nCols).flatMap(()=>ws),{align:-1,min:Math.min(33,Math.max(18,Math.floor((p.end-p.y-30-reserve)/height)))});
 }
 function questionnaire(p,c){
  const {d,k,root,form}=c;
  const labels=d.answerLabels||d.options||[];
  let items=d.questions,options;
  if(k==="luskanova"){
   p.table(["№","Первый ответ","Второй ответ","Третий ответ"],d.items.map((row,i)=>[i+1,...row.options]),[26,167,167,167],{align:-1,min:35});
   return;
  }
  if(k==="vanderbilt"){
   const n=form==="teacher"?35:47;
   p.para("Частота проявлений",13,true,4);legend(p,d.options);
   register(p,n,[0,1,2,3],3,1,203);
   p.para("Успешность выполнения по шкале оригинала",13,true,5);register(p,8,[1,2,3,4,5],2,n+1);
   return;
  }
  if(k==="phillips58"){register(p,58,["Да","Нет"]);return}
  if(k==="cdi-27"){register(p,27,form==="letter"?["А","Б","В"]:[1,2,3]);return}
  if(k==="williamsCapB50"){register(p,50,["Да","Может быть","Нет","Не знаю"]);return}
  if(registration.has(k)){
   const first=k==="verifiedSix"?1:0;
   legend(p,labels,first);
   register(p,items.length,range(labels.length).map(n=>n+first),items.length>16?2:1);return;
  }
  if(["razuvaeva-osr29","mspss","eysenck-40","lazarus-wcq50"].includes(k)){
   const count=items.length;
   items=all(root,"table tbody tr").slice(0,count).map(tr=>clean(tr.cells[1]?.textContent));
   if(k==="eysenck-40"&&form==="block")items=window.PSY_SEMESTER_2026.blockQuestions;
   if(items.length!==count||items.some(s=>!s||/^Пункт \d+$/.test(s)))throw Error("Текст пунктов не найден");
   if(k==="mspss"){
    options=[1,2,3,4,5,6,7];
    legend(p,["совсем не согласен","не согласен","скорее не согласен","ни согласен, ни не согласен","скорее согласен","согласен","полностью согласен"],1);
   }else if(k==="lazarus-wcq50"){options=form==="one"?[1,2,3,4]:[0,1,2,3];p.para("Оказавшись в трудной ситуации, я…",13,true)}
   else if(k==="eysenck-40")options=[0,1,2];
   else options=["Да","Нет"];
  }else{
   options=range(labels.length);legend(p,labels);
  }
  const compact=items.length>24;
  const size=k==='eysenck-40'?10.8:compact?11.5:12.5;
  const w=options.length===2?34:options.length>5?25:29;
  p.table(["№","Утверждение",...options],items.map((s,i)=>[i+1,s,...options.map(()=>"")]),[24,p.width-24-options.length*w,...options.map(()=>w)],{size,min:k==='eysenck-40'?15:compact?17:items.length>=20?25:34,pad:k==='eysenck-40'?2:compact?3:6});
 }

 function blank(p,c){
  const {d,k,root,words,edition}=c,reg=registration.has(k),prot=protocols.has(k);
  if(k==="schoolScales")return window.PSY_SCHOOL_SCALES.blank(p,d,register);
  const label=reg?"Лист ответов к оригинальному опроснику":prot?"Протокол специалиста":"";
  p.intro(words,[edition,label].filter(Boolean).join(" · "));
  const x=p.margin,w=p.width,Q=d.questions,mm=72/25.4;
  switch(k){
   case "Адаптация-0":case "schoolDrawingL":case "Семья-0":case "kfdBurns72":case "cormanFamily":return;
   case "familySocio110":
    p.svg.append(node("circle",{cx:p.w/2,cy:(p.y+p.end)/2,r:55*mm,stroke:"#222",fill:"none","stroke-width":1}));return;
   case "ladder7":
    for(const i of range(7)){
     const a=x+18+70*i,b=p.y+425-52*i;
     p.line(a,b,a+70,b,"#111",1.5);if(i)p.line(a,b,a,b+52,"#111",1.5);
    }return;
   case "dembo7":
    Q.forEach((s,i)=>{
     const cx=x+(i+.5)*w/7,t=p.y+102,b=t+100*mm;
     p.line(cx,t,cx,b);
     for(const y of [t,b,(t+b)/2])p.line(cx-4,y,cx+4,y);
     wrap(s.replace(" (тренировочная)",""),w/7-3,11).forEach((a,j)=>p.text(cx,t-43+j*13,a,11,false,"middle"));
    });return;
   case "colorRelations8":
    p.table(["№","Понятие","Цвет"],Q.map((q,i)=>[i+1,q,""]),[30,230,200],{min:33});
    p.para("Расположи цвета по порядку, начиная с самого приятного.",12);
    p.table(range(8).map(i=>i+1),[[]],range(8).map(()=>1),{min:39});return;
   case "motivationInterview":
    p.table(["№","Вопрос","Ответ"],Q.map((s,i)=>[i+1,s,""]),[25,229,274],{min:71});return;
   case "socio":{
    const questions=all(root,".psy-socio-print-q,.psy-b5-print-q,.psy-bully-blank-q");
    if(!questions.length)throw Error("Нет вопросов выбранной формы");
    questions.forEach(q=>{
     const entries=all(q,"p").filter(n=>/_+/.test(n.textContent));
     const hint=all(q,"p").find(n=>!/_+/.test(n.textContent)&&!n.querySelector("small"))?.textContent||"";
     p.space(95);p.para(q.querySelector("b,strong").textContent,12.5,true,3);
     if(hint)p.para(hint.split(/ Если назван| Дополнительный| Ответ отражает| Результат –/)[0],11.5,false,3);
     const n=entries.length||3;
     const cols=n>3?3:n;
     for(let i=0;i<n;i++){
      const left=x+i%cols*w/cols;
      const other=entries[i]?.textContent.startsWith("Другие");
      if(other){p.text(x,p.y+16,"Другие",12);p.line(x+47,p.y+17,x+w-9,p.y+17);p.y+=24;continue}
      p.text(left,p.y+16,(i+1)+".",12);
      p.line(left+16,p.y+17,left+w/cols-9,p.y+17);
      if(i%cols===cols-1||i===n-1)p.y+=24;
     }
     p.y+=10;
    });
    if(window.PSY_SOCIO_VARIANTS.getVariant()==="bullying-sna-five"){
     p.space(75);p.para("По желанию. Что бы ты хотел(а) изменить в отношениях в классе?",12.5,true);
     for(const i of [1,2])p.line(x,p.y+23*i,x+w,p.y+23*i);
    }return;
   }
   case "schulte5":
    d.tables.forEach((t,i)=>{
     if(i){p.add();p.intro(words,edition)}
     p.para("Таблица "+(i+1),14,true,20,true);
     const top=p.y+20;
     t.numbers.forEach((v,j)=>{
      const left=x+j%5*w/5,y=top+Math.floor(j/5)*w/5;
      p.box(left,y,w/5,w/5);p.text(left+w/10,y+w/10+11,v,34,false,"middle");
     });
    });return;
   case "bourdon30":{
    const grid=window.PSY_BOURDON.grid,h=(p.end-p.y)/30;
    for(let i=0;i<30;i++){
     p.text(x,p.y+14,String(i+1).padStart(2,"0"),10,false,"start","#525b56");
     for(let j=0;j<30;j++)p.text(x+22+(j+.5)*(w-22)/30,p.y+14,grid[i*30+j],13,false,"middle");
     p.y+=h;
    }return;
   }
   case "luria10x5":
    p.table(["Проба",...d.words],["1","2","3","4","5","Отсрочка"].map(a=>[a]),[72,...range(10).map(()=>45)],{size:11.5,min:41,align:-1});
    p.para("Промежуток до отсроченной пробы __________ мин.      Не проводилась □",12);
    p.para("Повторные и посторонние слова, поведение ребенка",13,true);
    range(5).forEach(i=>p.line(x,p.y+25+31*i,x+w,p.y+25+31*i));return;
   case "digitSpanPsy":
    p.table(["Порядок","Ряд","Ответ","Замечания"],window.PSY_DIGIT_SPAN.SERIES.map(s=>[s.direction==="f"?"Прямой":"Обратный",s.digits.split("").join(" ")]),[88,125,155,160],{min:22,align:-1});return;
   case "pairedAssoc20":
    p.table(["№","Серия 1","Второе слово","Серия 2","Второе слово"],range(10).map(i=>[i+1,Q[i],"",Q[i+10],""]),[25,95,160,91,157],{min:44});return;
   case "simpleAnalogies12":
    window.PSY_ANALOGIES.TASKS.forEach((t,i)=>{
     p.space(48);p.para((i+1)+". "+t.question,13,true,2);
     p.para(t.options.map((s,j)=>"АБВГ"[j]+") "+s).join("     /     "),12.5,false,12);
    });return;
   case "dynamicPraxisLuria":
    p.table(["Рука","Цикл","Последовательность движений","Ошибки, помощь"],["Правая","Левая"].flatMap(hand=>range(3).map(i=>[hand,i+1])),[70,45,215,198],{min:65,align:-1});return;
   case "objectClass16":case "storycards":{
    const story=k==="storycards",n=story?4:6,h=story?260:202;
    all(root,"svg").forEach((s,i)=>{
     if(i&&i%n===0){p.add();p.intro(words,edition)}
     const left=x+i%2*w/2,top=p.y+Math.floor(i%n/2)*h;
     p.box(left,top,w/2,h);p.picture(s,left+10,top+9,w/2-20,h-36);
     p.text(left+w/4,top+h-10,story?"Серия "+(1+Math.floor(i/n))+" · "+"ABCD"[i%4]:"C"+String(i+1).padStart(2,"0"),12,true,"middle");
    });return;
   }
   case "fresh06":{
    const list=all(root,"tbody tr").map(row=>row.cells[1].textContent);
    p.table(["№","Слово","Группа","№","Слово","Группа"],range(10).map(i=>[i+1,list[i],"",11+i,list[i+10],""]),[25,140,80,25,140,80],{min:27,align:-1});
    p.table(["Группа","Название","Объяснение"],range(5).map(i=>[i+1]),[58,180,290],{min:43});return;
   }
   case "odd4verbal":
    p.table(["№","Подчеркни лишнее слово","Объясни выбор"],Q.map((s,i)=>[i+1,s,""]),[26,235,267],{min:48});return;
   case "elkonin4":
    p.picture(root.querySelector("svg"),(p.w-180*mm)/2,p.y+4,180*mm,195*mm);return;
   case "orekhovaHouses8":{
    p.para("1. Цветовая дорожка",14,true,8);
    for(let j=0;j<8;j++){p.box(x+j*w/8,p.y,w/8,56);p.text(x+(j+.5)*w/8,p.y+70,j+1,11,false,"middle")}
    p.y+=90;
    const houses=all(root,".or-house svg,svg[aria-label^=Домик]");
    for(let i=0;i<2;i++){
     p.para((i+2)+". Домики",14,true,3);
     for(let j=0;j<10;j++){
      const left=x+j%5*w/5,top=p.y+Math.floor(j/5)*115;
      p.picture(houses[10*i+j],left+4,top,w/5-8,96);
      p.text(left+w/10,top+108,j+1,12,false,"middle");
     }
     p.y+=234;
    }return;
   }
   case "luscherHub":
    p.para("Восемь цветов. Порядок выбора",13,true);
    p.table(["Ряд",1,2,3,4,5,6,7,8],[[1],[2]],[65,...range(8).map(()=>50)],{min:30});
    p.para("Полная форма. Заполняйте только для выбранного комплекта",13,true);
    p.table(["Таблица","Последовательность"],["Серая","Восемь цветов","Четыре основных цвета","Синяя","Зеленая","Красная","Желтая"].map(s=>[s]),[175,350],{align:0,min:33});
    p.para("Фигуры. Предпочтения ____________________ Отвержения ____________________",12);return;
   default:questionnaire(p,c);
  }
 }

 const variants={
  vanderbilt:[["parent","Родитель · 55 пунктов"],["teacher","Учитель · 43 пункта"]],
  snap26:[["parent","Родитель"],["teacher","Учитель"]],
  smfq:[["child","Ребенок"],["parent","Родитель"]],
  "cdi-27":[["position","Номера 1-3"],["letter","Буквы А, Б, В"]],
  "lazarus-wcq50":[["zero","Ответы 0-3"],["one","Ответы 1-4"]],
  "eysenck-40":[["interleaved","Версия 2 · Чередование шкал"],["block","Версия 1 · По блокам"]]
 };
 const chosen=new Map(),entryPreferences=new Map();
 // Explicit paper choices may preselect an empty row. A populated row keeps
 // the saved key, including older rows without an explicit version field.
 function selectEntry(d,mode,people){
  if(!["cdi-27","eysenck-40","lazarus-wcq50"].includes(d?.id))return;
  entryPreferences.set(d.id,mode);
  if(d.id==="eysenck-40"&&people)applyEmpty(d,people,mode);
 }
 function applyEmpty(d,people,mode){
  const field=d.id==="eysenck-40"?"eysenckVersion":"cdiInputMode";
  for(const person of people){
   if(person.attendance==="absent"||person.answers?.some(x=>x!=null&&x!==""))continue;
   if(person[field]!==mode)person[field]=mode;
  }
 }
 function prepareEntry(d,people){
  const mode=entryPreferences.get(d?.id);
  if(!mode)return;
  if(d.id==="lazarus-wcq50"){
   const api=window.PSY_SCHOOL_711_UI;
   if(api?.getWCQInputMode()!==mode)api?.setWCQInputMode(mode);
   return;
  }
  if(d.id==="eysenck-40"||d.id==="cdi-27")applyEmpty(d,people,mode);
 }
 function paperChoice(m,k){
  if(k==="lazarus-wcq50")return entryPreferences.get(k)||window.PSY_SCHOOL_711_UI?.getWCQInputMode()||"zero";
  if(k==="eysenck-40"||k==="cdi-27"){
   const value=entryPreferences.get(k);
   if(value&&value!=="score")return value;
  }
  return chosen.get(m.id)||variants[k]?.[0][0]||referenceChoices[k]?.[0][0];
 }
 function variant(body,m,k,repaint){
  const options=variants[k]||referenceChoices[k];if(!options)return;
  const label=document.createElement("label"),select=document.createElement("select");
  label.className="school-variant";label.dataset.psyPresentationOnly="true";
  label.append("Вариант ",select);
  for(const [id,title] of options)select.append(new Option(title,id));
  select.value=paperChoice(m,k)||options[0][0];
  select.onchange=()=>{
   chosen.set(m.id,select.value);
   selectEntry({id:k},select.value);
   repaint();
  };
  body.prepend(label);
 }
 function display(body,btn,build,guideMode,summary){
  const doc=document.createElement("div"),more=document.createElement("details");
  doc.className="school-document";doc.dataset.psyPresentationOnly="true";
  more.className="school-more";
  const toggle=document.createElement("summary");toggle.textContent=summary;
  more.append(toggle);
  const controls=all(body,":scope > .psy-socio-version-picker,:scope > .psy-guide-versions");
  for(const ch of [...body.childNodes])if(!controls.includes(ch))more.append(ch);
  body.append(doc,more);enableZoom(doc);
  const download=btn.cloneNode(false);btn.replaceWith(download);
  download.textContent=guideMode?"Скачать":"Скачать бланк";download.disabled=false;
  const render=()=>{
   if(!doc.isConnected)return;
   try{
    const paper=build(more).finish();
    doc.replaceChildren(...paper.pages);
    download.disabled=false;download.onclick=()=>{
     if(paper.attach&&!paper.blank){
      try{paper.blank=paper.attach()}catch(err){console.warn("Отдельный бланк недоступен",err)}
     }
     openPrint(paper,guideMode?"Руководство":"Бланк");
    };
   }catch(e){
    console.warn("Не удалось подготовить лист",e);
    doc.replaceChildren("Предпросмотр недоступен. Ниже открыты исходные материалы.");
    more.open=true;download.disabled=true;more.hidden=false;
   }
  };
  return render;
 }
 function mount(m,d,body,state){
  const btn=document.getElementById("psyTabDownload");
  if(!btn||!state||btn.disabled)return;
  const k=key(d,m),isGuide=state.tab==="instruction";
  const card=window.PSY_SCHOOL_CARDS.compose(m,d,window.PSY_PORTFOLIO_EDITS?.[m.name]||{},window.PSY_GUIDE_STANDARD);
  const multi=d.forms?.length>1;
  if(!isGuide&&k==="cdi-27"&&!entryPreferences.has(k))selectEntry(d,"position");
  if(multi)variants[k+"-"+m.id]=d.forms.map((f,i)=>[String(i),f.label.split(" · ")[0]]);
  const variantKey=multi?k+"-"+m.id:k;
  const title=clean(document.querySelector("#modalTitle").textContent)||card.title;
  const socio=k==="socio"?window.PSY_SOCIO_VARIANTS:null;
  if(socio){
   d=socio.details(d);
   const id=socio.getVariant();
   card.quantity=d.count;
   card.author=id==="bullying-sna-five"?d.author:id==="positive3"||id==="vika6"?"Групповая форма для класса":card.author;
  }
  const render=display(body,btn,root=>{
   const form=paperChoice(m,variantKey)||window.PSY_GUIDE_STANDARD.choice(m.name)?.id;
   const edition=variants[variantKey]?.find(row=>row[0]===form)?.[1]||
    (k==="scared41"?(form==="parent"?"Родитель":"Ребенок"):k==="socio"?({"positive6":"Форма 1 · 6 вопросов","positive3":"Форма 2 · 3 вопроса","vika6":"Форма 3 · 6 вопросов","relations6":"Форма 4 · 6 вопросов","bullying-sna-five":"Форма 5 · 5 вопросов"})[socio.getVariant()]:k==="gad7"?"Рабочая форма Метоларии":"");
   const words=instruction(k,d,state,form);
   const meta=multi?{...card,quantity:(d.id==="morosanova-ssp-family"?[46,52,35,28][form]+" пунктов":(Number(form)<2?"4 предложения":"18 предложений"))}:card;
   const versionMeta=k==="eysenck-40"&&form==="block"?{...meta,author:"Г. Айзенк"}:meta;
   const p=new Paper(title,k==="dembo7"),c={card:versionMeta,d,k,words,state,root,form,edition};
   const makeBlank=(sheet,source)=>{
    if(!protocols.has(k))sheet.child=true;
    if(multi)formsSheet(sheet,d,Number(form));else blank(sheet,{...c,root:source});
   };
   if(isGuide){
    guide(p,c);
    p.attach=()=>{
     const sheet=new Paper(title,k==="dembo7"),tmp=document.createElement("template");
     tmp.innerHTML=viewMaterials(m);makeBlank(sheet,tmp.content);return sheet.finish();
    };
   }else makeBlank(p,root);
   return p;
  },isGuide,isGuide?"Подробное руководство и источники":"Исходные материалы");
  state.repaint=render;
  variant(body,m,variantKey,render);
  if(k==="schoolScales"){
   const note=document.createElement("div");note.className="school-file-note";note.dataset.psyPresentationOnly="true";
   const a=document.createElement("a");a.href=d.source;a.target="_blank";a.rel="noopener noreferrer";a.textContent="Открыть авторский опросник ↗";
   if(!isGuide)note.append("Лист для записи ответов. Вопросы и инструкция находятся в приложении к статье. ");
   note.append(a);body.querySelector(".school-zoom").before(note);
  }
  if((!isGuide&&(registration.has(k)||protocols.has(k)||k==="gad7"))||k==="phillips58"){
   const note=document.createElement("div");note.className="school-file-note";note.dataset.psyPresentationOnly="true";
   note.textContent=k==="phillips58"?"Лист рассчитан на 58 ответов. Текст вопросов на с. 4-6. ":
    k==="cdi-27"?"Для проведения нужен оригинальный опросник CDI. В PDF включен лист для записи ответов.":
    k==="gad7"?"Для стандартизированного обследования используйте утвержденный перевод. На листе рабочие формулировки Метоларии.":
    k==="luscherHub"?"Для проведения нужен оригинальный набор цветовых карточек. На листе записывают последовательность выбора.":
    protocols.has(k)?"Лист для специалиста. Во время проведения держите его вне поля зрения ребенка.":
    "Это лист ответов. Текст заданий берите из оригинала выбранной формы.";
   const src=d.forms?.[0]?.url||window.PSY_SCHOOL_METHODS.source(m,d.source||m.source);
   if(/^https?:\/\//.test(src||"")){
    const a=document.createElement("a");a.href=k==="phillips58"?d.source:k==="williamsCapB50"?"https://psytests.org/trait/capB-bl.html":window.PSY_GUIDE_STANDARD.choice(m.name)?.source||src;a.target="_blank";a.rel="noopener noreferrer";a.textContent=k==="phillips58"?"Открыть 58 вопросов ↗":k==="williamsCapB50"?"Открыть 50 утверждений ↗":"Открыть источник ↗";note.append(" ",a);
   }
   if(multi){
    const select=body.querySelector(".school-variant select"),a=note.querySelector("a");
    const update=()=>{if(a)a.href=d.forms[Number(select.value)].url};
    select.addEventListener("change",update);update();
   }
   body.querySelector(".school-zoom").before(note);
  }
  // Legacy sheets use their own order, formatting and old print actions.
  // Keep the new handout as the sole answer sheet for these workflows.
  if(!isGuide&&["phillips58","eysenck-40","cdi-27","lazarus-wcq50"].includes(k)){
   const more=body.querySelector("details.school-more");
   if(more)more.hidden=true;
  }
  render();
 }
 function specialBlank(p,m){
  const id=m.id;
  if(id.startsWith("pmpk-compare")){
   p.intro("Я назову два понятия. Сначала скажи, чем они похожи, а потом чем отличаются.","Протокол специалиста");
   p.table(["№","Понятия","Сходство","Различие"],window.PSY_PMPK_SOURCED.pairs.map((t,i)=>[i+1,t.join(" – ")]),[24,150,175,179],{size:11.5,min:24});
  }else if(id.startsWith("pmpk-pieron")){
   p.intro("В квадрат ставь плюс, в треугольник – минус, в ромб – точку. Круг оставляй пустым. Двигайся слева направо по строкам. Начинай и заканчивай по команде.");
   window.PSY_PMPK_PIERON.figures.forEach((f,i)=>{
    const x=p.margin+(i%10+.5)*p.width/10,y=p.y+36+Math.floor(i/10)*56;
    const attr={fill:"none",stroke:"#111","stroke-width":1.2};
    if(f==="○")p.svg.append(node("circle",{cx:x,cy:y,r:17,...attr}));
    else if(f==="□")p.svg.append(node("rect",{x:x-16,y:y-16,width:32,height:32,...attr}));
    else p.svg.append(node("path",{d:"M "+x+" "+(y-19)+(f==="△"?" l 19 34 h -38 Z":" l 18 19 l -18 19 l -18 -19 Z"),...attr}));
   });
  }else if(id.startsWith("pmpk-ivanova")){
   p.intro("Рассмотри фигурки. Разложи те, которые подходят друг к другу. После этого попробуй разложить их по-другому.","Протокол специалиста · Два комплекта по 24 карточки");
   p.table(["Этап","Решение и объяснение","Подсказки и реакция"],["Ориентировка","Первая группировка","Вторая группировка","Третья группировка","Перенос","Вывод"].map(s=>[s]),[122,210,196],{min:86,align:0});
  }else{
   p.intro("Я буду называть пословицы. Объясни, что каждая пословица означает, какую общую мысль она выражает.");
   p.table(["№","Пословица","Объяснение"],window.PSY_PMPK_PROVERBS.phrases.map((s,i)=>[i+1,s]),[25,210,293],{min:63});
  }
 }
 function special(m){
  const overlay=all(document,".pmpk-method-overlay").at(-1);
  if(!overlay||overlay.classList.contains("school-special"))return;
  overlay.classList.add("school-special");
  const card=window.PSY_SCHOOL_CARDS.compose(m,null,{},window.PSY_GUIDE_STANDARD);
  function paint(){
   const nav=overlay.querySelector(".pmpk-method-tabs"),body=overlay.querySelector(".pmpk-method-content");
   if(!nav||!body||body.querySelector(".school-document"))return;
   const button=nav.querySelector('[aria-selected="true"]');
   const tab=Object.entries(button?.dataset||{}).find(([key])=>key.endsWith("Tab"))?.[1];
   if(tab==="portfolio"){
    const label=body.querySelector(".pmpk-method-facts strong");if(!label)return;
    const a=document.createElement("a");a.className="school-title-link";a.textContent=label.textContent;
    a.href="/library.html?area=school&method="+encodeURIComponent(m.name)+"&tab=instruction";
    a.onclick=e=>{e.preventDefault();all(nav,"[role=tab]")[1].click()};label.replaceChildren(a);
    const ext=body.querySelector("a[href^='http']");
    if(ext)ext.href=window.PSY_SCHOOL_METHODS.source(m,ext.href);
    return;
   }
   if(!["guide","blank"].includes(tab))return;
   const btn=document.createElement("button");btn.type="button";btn.className="btn primary school-special-download";nav.append(btn);
   const read=tab==="guide";
   const render=display(body,btn,root=>{
    const p=new Paper(card.title);
    if(read){
     p.heading();p.para(card.author,13,true,4);p.para(card.age+" · "+card.quantity);
     for(const h of all(root,"h4")){
      const label=clean(h.textContent);
      const next=h.nextElementSibling;
      if(next&&!/источник|литература/i.test(label))p.section(label,next.innerText||next.textContent.replace(/([.?!])(?=[А-Я])/g,"$1 "));
     }
     p.attach=()=>{const sheet=new Paper(card.title);specialBlank(sheet,m);return sheet.finish()};
    }else specialBlank(p,m);
    return p;
   },read,read?"Подробное руководство и источники":"Дополнительные бланки и стимулы");
   render();
   if(!read&&m.id.startsWith("pmpk-ivanova")){
    const buttons=all(body,".pmpk-toolbar button").filter(b=>/24 карточки/.test(b.textContent));
    body.prepend(...buttons);
   }
  }
  new MutationObserver(paint).observe(overlay,{childList:true});
  paint();
  const requested=new URLSearchParams(location.search);
  if(requested.get("tab")==="instruction"&&requested.get("method")===m.name)overlay.querySelectorAll(".pmpk-method-tabs [role=tab]")[1]?.click();
 }
 // Reference-only entries keep their existing readiness and never acquire a calculator.
 // Page numbers and response positions refer to the displayed edition.
 // They are never used as scoring keys or copied into a pupil's record.
 const referenceChoices={
  "Агрессия-4":[["98","98 пунктов"],["108","108 пунктов"]],
  "Мотивация-3":[["30","30 предложений"],["40","40 предложений"]]
 };
 function recordAnswers(p,count,options,columns,how,edition=""){
  p.intro(how,[edition,"Лист ответов к оригинальному бланку"].filter(Boolean).join(" · "));
  register(p,count,options,columns);return p;
 }
 function editorialSheet(p,code,edition){
  const yes="Если согласен с утверждением, отметь «Да». Если не согласен, отметь «Нет». В каждой строке выбери один ответ.";
  const num=n=>range(n).map(i=>i+1);
  switch(code){
   case "Адаптация-6":return recordAnswers(p,101,["Номер ответа"],4,"Последовательно прочитай описания. Впиши номер выбранного ответа из своего опросника для каждого утверждения. Используй нумерацию своей формы.");
   case "Тревожность-0":return recordAnswers(p,40,["Ответ"],2,"Прочитай каждую ситуацию. Оцени, насколько она вызывает у тебя беспокойство. Впиши обозначение выбранного ответа по шкале на твоем бланке.");
   case "Тревожность-3":return recordAnswers(p,53,["Да","Нет"],3,"Для каждого утверждения отметь «Да», если оно подходит тебе, или «Нет», если не подходит.");
   case "Самооценка-4":
    p.intro("Впишите критерий и номера карточек в полученном порядке. Для каждого нового критерия используйте отдельную строку.","Протокол специалиста · Ранжирование десяти карточек");
    p.table(["Критерий",...num(10)],range(12).map(()=>[]),[138,...range(10).map(()=>39)],{min:35});return p;
   case "Настроение-0":case "Настроение-3":
    recordAnswers(p,9,[0,1,2,3],1,"Вспомни последние две недели. Отметь, как часто тебя беспокоило каждое из описанных состояний. 0 – ни разу, 1 – несколько дней, 2 – больше половины дней, 3 – почти каждый день.","Основные вопросы");
    p.para("Дополнительные вопросы заполни на оригинальном бланке.",12);return p;
   case "Настроение-1":return recordAnswers(p,20,["1","2","3","4"],1,"Вспомни последнюю неделю. Для каждого утверждения отметь один из четырех вариантов в порядке, указанном в опроснике, от первого до четвертого.");
   case "Мониторинг риска-1":return recordAnswers(p,16,["1","2","3","4","5"],1,"Для каждого пункта выбери один из пяти вариантов по порядку в анкете. Отметь его номер. Отвечай самостоятельно.","Две шкалы · 16 пунктов");
   case "Общение-0":
    p.intro("Запишите ответы в порядке следования пунктов анкеты. Сохраните все отмеченные варианты и дословные пояснения к ним.","Протокол специалиста · Полная форма");
    p.table(["№","Ответы и пояснения","№","Ответы и пояснения"],range(20).map(i=>[i+1,"",i+21,""]),[30,234,30,234],{min:30});return p;
   case "СДВГ-3":
    p.intro("Отметьте, кто заполняет форму. Внесите выбранные оценки в том порядке, в котором они расположены в вашей версии. После каждого блока отдельно запишите влияние проявлений на повседневную деятельность.","Протокол специалиста");
    p.para("Форма ____________________   Кто заполнял _________________________");
    p.table(["Позиция в блоке","Невнимательность","Гиперактивность и импульсивность"],num(9).map(i=>[i]),[120,165,243],{min:29});
    p.para("Влияние на повседневную деятельность по каждой группе",12,true);
    p.table(["Показатель","1","2","3","4","5","6"],[["Блок 1"],["Блок 2"]],[110,65,65,65,65,65,65],{min:36});return p;
   case "Агрессия-0":case "Агрессия-5":return recordAnswers(p,29,num(5),2,"Оцени, насколько каждое утверждение похоже на тебя. Отметь номер одной из пяти позиций в порядке, указанном в опроснике.");
   case "Агрессия-1":return recordAnswers(p,75,["Да","Нет"],3,yes);
   case "Агрессия-4":return recordAnswers(p,Number(edition),["Ответ"],4,"Отметь ответы в том же порядке и теми же обозначениями, что в твоем опроснике.",edition+" пунктов");
   case "Семья-4":return recordAnswers(p,61,["Да","Нет"],3,"Отвечайте о том ребенке, чьи данные указаны на листе. Если согласны с утверждением, отметьте «Да», если не согласны – «Нет».");
   case "Семья-5":return recordAnswers(p,60,num(5),2,"Для каждого пункта выберите один из пяти вариантов по порядку на вашем бланке. Отметьте выбранную позицию в соответствующей строке.");
   case "Семья-6":return recordAnswers(p,115,num(4),4,"Последовательно оцените утверждения. Укажите номер варианта в порядке оригинала, от полного согласия (1) до полного несогласия (4).");
   case "Семья-7":case "Мотивация-3":{
    const n=Number(edition)||60;
    p.intro("Прочитай начало каждого предложения и закончи его своими словами. В строке с таким же номером запиши свое продолжение.",n+" предложений");
    const count=Math.ceil(n/2);
    p.table(["№","Продолжение","№","Продолжение"],range(count).map(i=>[i+1,"",i+count+1,""]),[25,239,25,239],{min:Math.floor((p.end-p.y-30)/count)});return p;
   }
   case "Мотивация-0":return recordAnswers(p,12,num(4),1,"Отметь по одному ответу в строке. 1 – да, 2 – скорее да, 3 – скорее нет, 4 – нет.");
   case "professional-motivation-opm-2017":return recordAnswers(p,20,["Выбранный ответ"],1,"Оцените каждое основание своей профессиональной деятельности. Впишите обозначение ответа из используемой версии опросника.");
   case "uwes9-russian-lovakov-2017":return recordAnswers(p,9,range(7),1,"Как часто у вас возникают описанные в опроснике переживания на работе? 0 – никогда, 1 – почти никогда, 2 – редко, 3 – иногда, 4 – часто, 5 – почти всегда, 6 – постоянно.");
   default:return null;
  }
 }
 function formsPrompt(d){
  return d.id==="morosanova-ssp-family"?"Отметьте номер ответа на каждое утверждение. Используйте порядок вариантов из выбранной формы.":"Прочитай начало каждого предложения. Выбери продолжения по инструкции в твоей анкете. Рядом с номером запиши буквы выбранных ответов.";
 }
 function formsSheet(p,d,index){
  const form=d.forms[index],isSSP=d.id==="morosanova-ssp-family";
  if(isSSP){
   const n=[46,52,35,28][index];
   return recordAnswers(p,n,range(index===3?5:4).map(i=>i+1),2,formsPrompt(d),form.label.split(" · ")[0]);
  }
  const n=index<2?4:18;
  p.intro(formsPrompt(d),form.label+" · Лист ответов к оригинальному бланку");
  p.table(["№","Буквы выбранных ответов"],range(n).map(i=>[i+1]),[55,473],{min:n===4?65:32});return p;
 }
 function reference(m,tab,body){
  const api=window.PSY_SCHOOL_METHODS,entry=api.briefs[m.id];
  if(!entry)return;
  const guideTab=tab==="instruction",o=window.PSY_PORTFOLIO_EDITS?.[m.name]||{};
  const card=window.PSY_SCHOOL_CARDS.compose(m,null,o,window.PSY_GUIDE_STANDARD);
  const title=clean(document.querySelector("#modalTitle").textContent)||card.title;
  const source=api.source(m,o.source||m.source);
  const link=document.createElement("a");link.href=source;link.rel="noopener noreferrer";link.target="_blank";
  link.textContent="Открыть источник ↗";
  const note=document.createElement("div");note.className="school-file-note";
  document.getElementById("psyTabDownload")?.remove();
  const btn=document.createElement("button");btn.type="button";btn.id="psyTabDownload";btn.className="btn psy-tab-download";
  document.querySelector("#methodTabs").append(btn);
  const doc=document.createElement("div");doc.className="school-document";
  body.replaceChildren(note,doc);
  function protocol(){
   const p=new Paper(title),code=m.id;
   const records={
    "Тревожность-4":[12,"Ситуация","Настроение героя","Объяснение ребенка"],
    "Агрессия-2":[24,"Сцена","Реплика персонажа","Уточнения"],
    "Агрессия-3":[10,"Карточка","Дословные ответы","Наблюдения"],
    "Мотивация-2":[18,"Рисунок","Номера выбранных высказываний","Примечания"],
    "ПМПК-1":[9,"Образец","Выполнение","Наблюдения"],
    "ПМПК-2":[18,"Образец","Время и решение","Помощь, исправления"],
    "ПМПК-3":[7,"Субтест","Выполнено, верно","Ошибки, пропуски"],
    "ПМПК-4":[6,"Субтест","Выполнено, верно","Ошибки, пропуски"]
   };
   if(code==="Адаптация-3"){
    p.intro("Рассмотри рисунок дерева. Найди человечка, который больше всего похож на тебя сейчас. Запиши его номер. Затем выбери, на чьем месте ты хотел бы оказаться, и запиши второй номер.","Лист ответов к рисунку дерева");
    p.table(["Выбор","Номер фигуры","Почему ты выбрал эту фигуру?"],[["Я сейчас"],["Я хочу быть"]],[112,98,318],{min:114,align:0});return p;
   }
   if(code==="teacher-innovation-readiness-slastenin"){
    p.intro("Оцените каждый показатель оригинальной карты по пятибалльной шкале. В соответствующей строке отметьте один вариант.","Лист ответов к карте из 30 показателей");
    register(p,30,[1,2,3,4,5]);return p;
   }
   if(!records[code]){
    p.child=!["Самооценка-4","Общение-0","СДВГ-3"].includes(code);
    const edition=chosen.get(code)||referenceChoices[code]?.[0][0];
    return editorialSheet(p,code,edition);
   }
   const [n,...labels]=records[code];
   p.intro(entry[0],"Протокол специалиста · Для работы с оригинальным комплектом");
   p.table(labels,range(n).map(i=>[i+1]),[70,235,223],{min:Math.min(88,Math.floor((p.end-p.y-44)/n)),align:-1});
   return p;
  }
  if(referenceChoices[m.id])variant(body,m,m.id,()=>reference(m,tab,body));
  const sheet=protocol()?.finish();
  let paper=sheet;
  if(guideTab){
   paper=new Paper(title);paper.heading("Краткая памятка для специалиста");
   const version=referenceChoices[m.id]?.find(x=>x[0]===(chosen.get(m.id)||referenceChoices[m.id][0][0]));
   paper.para(card.author,13,true,3);paper.para([card.age,version?.[1]||card.quantity].filter(Boolean).join(" · "));
   paper.section("Цель",window.PSY_CONTENT_OVERRIDES?.display?.(m,"goal",o.goal||card.summary)||card.summary);
   if(sheet?.prompt&&sheet.prompt!==clean(entry[0]))paper.section("Как заполнить лист",sheet.prompt);
   paper.section("Проведение",entry[0]);paper.section("Разбор результатов",entry[1]);
   if(o.indicators?.length)paper.section("Показатели",o.indicators.join(". ")+".");
   paper.finish();paper.blank=sheet;
  }
  note.append(guideTab?"Для проведения понадобится оригинальная форма. ":sheet?"Для работы с этим листом нужен оригинальный комплект. ":"В библиотеке нет проверенного бланка этой редакции. Для проведения используйте оригинальную форму. ",link);
  if(!paper){btn.remove();return}
  doc.append(...paper.pages);enableZoom(doc);
  btn.textContent=guideTab?"Скачать":"Скачать бланк";btn.onclick=()=>openPrint(paper,guideTab?"Руководство":"Бланк");
 }
 function enableZoom(doc){
  const btn=document.createElement("button");btn.type="button";btn.className="school-zoom";
  btn.dataset.psyPresentationOnly="true";btn.textContent="Увеличить лист";btn.setAttribute("aria-pressed","false");
  btn.onclick=()=>{
   const enlarged=doc.classList.toggle("enlarged");
   btn.textContent=enlarged?"По ширине экрана":"Увеличить лист";btn.setAttribute("aria-pressed",String(enlarged));
   doc.scrollLeft=0;
  };
  doc.before(btn);
 }

 window.PSY_SCHOOL_PAGES={mount,special,reference,selectEntry,prepareEntry};
})();
