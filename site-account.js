"use strict";
(async function(){
 const qs=s=>document.querySelector(s),page=document.body.dataset.account;
 const identity=window.PSY_IDENTITY?await window.PSY_IDENTITY.ready:null;
 const PROFILE=identity?.profileKey?.()||null,AVATAR=identity?.avatarKey?.()||null,PREF="psy-settings-demo";
 function read(key){if(!key)return {};try{return JSON.parse(localStorage.getItem(key)||"{}")||{}}catch(_){return {}}}
 function save(key,data){if(!key)return false;try{localStorage.setItem(key,JSON.stringify(data));return true}catch(_){return false}}
 // Original photos stay on this device, in account-scoped IndexedDB.
 async function avatarSource(action,key,value){
  if(!key||!window.indexedDB)throw Error("Хранилище исходных фотографий недоступно");
  const db=await new Promise((resolve,reject)=>{const req=indexedDB.open("psy-avatar-originals-v1",1);req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains("photos"))req.result.createObjectStore("photos");};req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);req.onblocked=()=>reject(Error("Хранилище занято"));});
  try{return await new Promise((resolve,reject)=>{const tx=db.transaction("photos",action==="get"?"readonly":"readwrite"),store=tx.objectStore("photos");const req=action==="get"?store.get(key):action==="delete"?store.delete(key):store.put(value,key);tx.oncomplete=()=>resolve(req.result);tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error||Error("Операция отменена"));});}finally{db.close();}
 }
 const profile=read(PROFILE),preferences=read(PREF);
 const theme=localStorage.getItem("psyteka-theme")||preferences.theme||"light";
 function apply(){document.documentElement.classList.toggle("dark",theme==="dark");document.documentElement.style.fontSize=(Number(preferences.font)||100)+"%";document.documentElement.classList.toggle("reduce-motion",Boolean(preferences.motion))}
 apply();
 function flash(msg){const node=qs("#accountToast");if(node)node.textContent=msg}
 if(page==="profile"){
  const form=qs("#profileForm"),fields={accSurname:"surname",accFirstName:"firstName",accPatronymic:"patronymic",accBirthDate:"birthDate",accCity:"city",accRole:"role",accRoleOther:"roleOther",accWorkplace:"workplace",accWorkOther:"workOther",accOrganization:"organization",accAdditionalWork:"additionalWork"};
  Object.entries(fields).forEach(([id,key])=>{const el=qs("#"+id);if(!el)return;el.value=profile[key]||(id==="accRole"?"Педагог-психолог":id==="accWorkplace"?"Школа":"")});
  if(!profile.firstName&&typeof profile.name==="string"&&profile.name.trim())qs("#accFirstName").value=profile.name.trim().slice(0,80);
  const sync=()=>{qs("#roleExtra").hidden=qs("#accRole").value!=="other";qs("#workExtra").hidden=qs("#accWorkplace").value!=="other"};
  qs("#accRole").addEventListener("change",sync);
  qs("#accWorkplace").addEventListener("change",sync);sync();
  const birth=qs("#accBirthDate"),age=qs("#accAge"),today=new Date();
  const isoDate=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-");
  birth.max=isoDate(today);birth.min="1900-01-01";
  function ageFromDate(){const parts=birth.value.split("-").map(Number);if(parts.length!==3||!birth.validity.valid){age.value="";return;}let years=today.getFullYear()-parts[0];if(today.getMonth()+1<parts[1]||(today.getMonth()+1===parts[1]&&today.getDate()<parts[2]))years--;age.value=years>=0?String(years):"";}
  birth.addEventListener("input",ageFromDate);birth.addEventListener("change",ageFromDate);ageFromDate();
  const extraSelect=qs("#accAdditionalRole"),extraInput=qs("#accAdditionalOther"),extraHost=qs("#accRolesList");
  let extraRoles=[...new Set((Array.isArray(profile.additionalRoles)?profile.additionalRoles:[]).filter(x=>typeof x==="string"&&x.trim()).map(x=>x.slice(0,70)))].slice(0,20);
  function primaryRole(){return qs("#accRole").value==="other"?qs("#accRoleOther").value.trim():qs("#accRole").value;}
  function renderRoles(){extraHost.replaceChildren();extraRoles.forEach((role,i)=>{const chip=document.createElement("span");chip.className="psy-role-chip";chip.textContent=role;const b=document.createElement("button");b.type="button";b.textContent="×";b.setAttribute("aria-label","Убрать должность: "+role);b.disabled=!PROFILE;b.onclick=()=>{extraRoles.splice(i,1);renderRoles();};chip.append(b);extraHost.append(chip);});}
  extraSelect.onchange=()=>{qs("#accAdditionalOtherWrap").hidden=extraSelect.value!=="other";};
  qs("#accAddRole").onclick=()=>{const role=(extraSelect.value==="other"?extraInput.value:extraSelect.value).trim();if(!role)return;if(role===primaryRole()||extraRoles.includes(role)){flash("Эта должность уже указана.");return;}if(extraRoles.length>=20){flash("Можно добавить до 20 дополнительных должностей.");return;}extraRoles.push(role);extraSelect.value="";extraInput.value="";qs("#accAdditionalOtherWrap").hidden=true;renderRoles();};
  renderRoles();
  if(!PROFILE){qs("#profileForm").querySelectorAll("input,textarea,select,button").forEach(x=>x.disabled=true);flash("Войдите в подтвержденный аккаунт, чтобы редактировать профиль.");}
  const preview=qs("#avatarPreview"),file=qs("#avatarUpload"),remove=qs("#avatarRemove"),edit=qs("#avatarEdit"),status=qs("#avatarStatus");
  const SOURCE=AVATAR?AVATAR+":crop-source":null;
  function drawAvatar(){
   const stored=AVATAR?(localStorage.getItem(AVATAR)||""):"";
   const safe=/^data:image\/(?:jpeg|png|webp);base64,[a-zA-Z0-9+/=]+$/.test(stored);
   preview.textContent="";
   if(safe){const pic=document.createElement("img");pic.src=stored;pic.alt="Моя фотография";preview.appendChild(pic)}
   else preview.textContent=(qs("#accFirstName").value.trim().charAt(0)||"С").toUpperCase();
   remove.hidden=!safe;if(edit)edit.hidden=!safe;
  }
  qs("#accFirstName").addEventListener("input",()=>{if(!(AVATAR&&localStorage.getItem(AVATAR)))drawAvatar()});
  drawAvatar();
  window.PSY_INSTITUTIONS?.mount?.();
  const dialog=qs("#avatarCropDialog"),canvas=qs("#avatarCropCanvas"),zoom=qs("#avatarZoom"),posX=qs("#avatarX"),posY=qs("#avatarY"),error=qs("#avatarCropError");
  let cropImage=null,cropSource=null,drag=null,loadId=0,cropBusy=false;
  function geometry(size){
   const w=cropImage.naturalWidth,h=cropImage.naturalHeight,z=Number(zoom.value);
   const scale=size/Math.min(w,h)*z,dw=w*scale,dh=h*scale;
   return {dw,dh,x:-(dw-size)*Number(posX.value),y:-(dh-size)*Number(posY.value)};
  }
  function paint(target){
   const ctx=target.getContext("2d");if(!ctx||!cropImage)throw Error("Не удалось подготовить фотографию.");
   const g=geometry(target.width);ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high";ctx.fillStyle="#fff";ctx.fillRect(0,0,target.width,target.height);ctx.drawImage(cropImage,g.x,g.y,g.dw,g.dh);
  }
  function renderCrop(){
   if(!cropImage)return;
   paint(canvas);const g=geometry(canvas.width);
   posX.disabled=g.dw<=canvas.width+.01;posY.disabled=g.dh<=canvas.height+.01;
   qs("#avatarZoomValue").textContent=Math.round(Number(zoom.value)*100)+"%";const available=Math.floor(Math.min(cropImage.naturalWidth,cropImage.naturalHeight)/Number(zoom.value));qs("#avatarCropQuality").textContent=available<400?"Низкое разрешение выбранной области ("+available+" × "+available+" пикселей). Для четкости выберите исходную фотографию или уменьшите масштаб.":"";
  }
  function resetCrop(){zoom.value="1";posX.value=posY.value="0.5";renderCrop();}
  function openCrop(src,settings){
   const id=++loadId,img=new Image();
   img.onerror=()=>{if(id===loadId)status.textContent="Не удалось открыть изображение."};
   img.onload=()=>{
    if(id!==loadId)return;cropImage=img;cropSource=src;error.textContent="";
    zoom.value=String(settings?.zoom??1);posX.value=String(settings?.x??.5);posY.value=String(settings?.y??.5);
    try{renderCrop();if(!dialog.open)dialog.showModal();}catch(e){status.textContent=e.message;}
   };
   img.src=src;
  }
  [zoom,posX,posY].forEach(input=>input.addEventListener("input",renderCrop));
  canvas.addEventListener("pointerdown",e=>{
   if(!cropImage||e.button!==0)return;e.preventDefault();const rect=canvas.getBoundingClientRect();
   drag={id:e.pointerId,x:e.clientX,y:e.clientY,px:Number(posX.value),py:Number(posY.value),ratio:canvas.width/rect.width};canvas.setPointerCapture(e.pointerId);
  });
  const clamp=x=>Math.min(1,Math.max(0,x));
  canvas.addEventListener("pointermove",e=>{
   if(!drag||drag.id!==e.pointerId||!cropImage)return;const g=geometry(canvas.width);
   if(g.dw>canvas.width+.01)posX.value=String(clamp(drag.px-(e.clientX-drag.x)*drag.ratio/(g.dw-canvas.width)));
   if(g.dh>canvas.height+.01)posY.value=String(clamp(drag.py-(e.clientY-drag.y)*drag.ratio/(g.dh-canvas.height)));
   renderCrop();
  });
  for(const name of ["pointerup","pointercancel","lostpointercapture"])canvas.addEventListener(name,()=>{drag=null;});
  qs("#avatarCropReset").onclick=resetCrop;
  qs("#avatarCropCancel").onclick=()=>dialog.close();
  dialog.addEventListener("cancel",e=>{if(cropBusy)e.preventDefault();});
  dialog.addEventListener("close",()=>{cropImage=null;cropSource=null;drag=null;file.value="";});
  qs("#avatarCropSave").onclick=async()=>{
   if(!cropImage||!AVATAR||cropBusy)return;
   cropBusy=true;qs("#avatarCropSave").disabled=qs("#avatarCropCancel").disabled=true;
   try{
    const target=document.createElement("canvas");const native=Math.floor(Math.min(cropImage.naturalWidth,cropImage.naturalHeight)/Number(zoom.value));target.width=target.height=Math.max(1,Math.min(1024,native));paint(target);
    const encoded=target.toDataURL("image/jpeg",.96);
    const original={src:cropSource,zoom:Number(zoom.value),x:Number(posX.value),y:Number(posY.value),avatar:encoded};
    localStorage.setItem(AVATAR,encoded);
    let sourceSaved=false;
    try{await avatarSource("put",SOURCE,original);sourceSaved=true;if(SOURCE)localStorage.removeItem(SOURCE);}catch(_){try{if(SOURCE)localStorage.removeItem(SOURCE);}catch(__){}}
    dialog.close();drawAvatar();status.textContent=sourceSaved?"Фотография сохранена. Исходник доступен для повторной обрезки.":"Фотография сохранена, но исходник не удалось сохранить. Для повторной обрезки выберите оригинал.";window.dispatchEvent(new Event("psy-profile-change"));
   }catch(_){error.textContent="Не удалось сохранить фотографию. Попробуйте другое изображение.";}
   finally{cropBusy=false;qs("#avatarCropSave").disabled=qs("#avatarCropCancel").disabled=false;}
  };
  edit?.addEventListener("click",async()=>{
   if(!AVATAR)return;const request=++loadId,stored=localStorage.getItem(AVATAR)||"";let source=null;
   try{const item=await avatarSource("get",SOURCE);if(item?.avatar===stored)source=item;}catch(_){}
   if(request!==loadId)return;
   if(!source)try{source=SOURCE?JSON.parse(localStorage.getItem(SOURCE)||"null"):null;}catch(_){}
   const raw=source?.src||stored;if(/^data:image\/(?:jpeg|png|webp);base64,[a-zA-Z0-9+/=]+$/.test(raw))openCrop(raw,source);
  });
  file.addEventListener("change",()=>{
   const imageFile=file.files&&file.files[0];if(!imageFile||!AVATAR)return;
   if(!["image/jpeg","image/png","image/webp"].includes(imageFile.type)||imageFile.size>5*1024*1024){status.textContent="Выберите JPG, PNG или WebP размером не более 5 МБ.";file.value="";return}
   const reader=new FileReader(),id=++loadId;
   reader.onerror=()=>{if(id===loadId){status.textContent="Не удалось прочитать изображение.";file.value="";}};
   reader.onload=()=>{if(id===loadId)openCrop(reader.result);};reader.readAsDataURL(imageFile);
  });
  remove.addEventListener("click",()=>{if(AVATAR)localStorage.removeItem(AVATAR);if(SOURCE){localStorage.removeItem(SOURCE);void avatarSource("delete",SOURCE).catch(()=>{});}file.value="";drawAvatar();window.dispatchEvent(new Event("psy-profile-change"));status.textContent="Фотография удалена."});
  form.addEventListener("submit",e=>{
   e.preventDefault();
   const data={};
   Object.entries(fields).forEach(([id,key])=>{const el=qs("#"+id);data[key]=el?el.value.trim():""});
   data.name=data.firstName;
   data.additionalRoles=extraRoles.filter(r=>r!==primaryRole());
   flash(save(PROFILE,{...profile,...data})?"Профиль сохранен на этом устройстве.":"Браузер запретил локальное сохранение.");
   drawAvatar();window.dispatchEvent(new Event("psy-profile-change"));
  });
 }else if(page==="settings"){
  const current=localStorage.getItem("psyteka-theme")||preferences.theme||"light";
  qs("#accTheme").value=current;
  qs("#accFont").value=String(preferences.font||100);
  qs("#accMotion").checked=Boolean(preferences.motion);
  qs("#settingsForm").addEventListener("submit",e=>{
   e.preventDefault();
   const next={theme:qs("#accTheme").value,font:qs("#accFont").value,motion:qs("#accMotion").checked};
   if(save(PREF,next)){
    try{localStorage.setItem("psyteka-theme",next.theme)}catch(_){}
    document.documentElement.classList.toggle("dark",next.theme==="dark");
    preferences.font=next.font;preferences.motion=next.motion;applyFont();
    flash("Настройки сохранены.");
   }else flash("Не удалось сохранить настройки.");
  });
  function applyFont(){document.documentElement.style.fontSize=(Number(preferences.font)||100)+"%";document.documentElement.classList.toggle("reduce-motion",!!preferences.motion)}
  const dialog=qs("#confirmReset");
  qs("#resetAccount").onclick=()=>dialog.showModal();
  qs("#cancelReset").onclick=()=>dialog.close();
  qs("#approveReset").onclick=()=>{
   try{if(PROFILE)localStorage.removeItem(PROFILE);localStorage.removeItem(PREF);if(AVATAR){localStorage.removeItem(AVATAR);localStorage.removeItem(AVATAR+":crop-source");void avatarSource("delete",AVATAR+":crop-source").catch(()=>{})}}catch(_){}
   dialog.close();flash("Данные демо-профиля и фотография очищены.");
   qs("#accTheme").value=localStorage.getItem("psyteka-theme")||"light";
   qs("#accFont").value="100";qs("#accMotion").checked=false;
  };
 }
})();