"use strict";
(async function(){
 const qs=s=>document.querySelector(s),page=document.body.dataset.account;
 const identity=window.PSY_IDENTITY?await window.PSY_IDENTITY.ready:null;
 const PROFILE=identity?.profileKey?.()||null,AVATAR=identity?.avatarKey?.()||null,PREF="psy-settings-demo";
 function read(key){if(!key)return {};try{return JSON.parse(localStorage.getItem(key)||"{}")||{}}catch(_){return {}}}
 function save(key,data){if(!key)return false;try{localStorage.setItem(key,JSON.stringify(data));return true}catch(_){return false}}
 const profile=read(PROFILE),preferences=read(PREF);
 const theme=localStorage.getItem("psyteka-theme")||preferences.theme||"light";
 function apply(){document.documentElement.classList.toggle("dark",theme==="dark");document.documentElement.style.fontSize=(Number(preferences.font)||100)+"%";document.documentElement.classList.toggle("reduce-motion",Boolean(preferences.motion))}
 apply();
 function flash(msg){const node=qs("#accountToast");if(node)node.textContent=msg}
 if(page==="profile"){
  const form=qs("#profileForm"),fields={accName:"name",accRole:"role",accRoleOther:"roleOther",accWorkplace:"workplace",accWorkOther:"workOther",accOrganization:"organization"};
  Object.entries(fields).forEach(([id,key])=>{const el=qs("#"+id);if(!el)return;el.value=profile[key]||(id==="accRole"?"Педагог-психолог":id==="accWorkplace"?"Школа":"")});
  const sync=()=>{qs("#roleExtra").hidden=qs("#accRole").value!=="other";qs("#workExtra").hidden=qs("#accWorkplace").value!=="other"};
  qs("#accRole").addEventListener("change",sync);
  qs("#accWorkplace").addEventListener("change",sync);sync();
  if(!PROFILE){qs("#profileForm").querySelectorAll("input,textarea,select,button").forEach(x=>x.disabled=true);flash("Войдите в подтвержденный аккаунт, чтобы редактировать профиль.");}
  const preview=qs("#avatarPreview"),file=qs("#avatarUpload"),remove=qs("#avatarRemove"),edit=qs("#avatarEdit"),status=qs("#avatarStatus");
  const SOURCE=AVATAR?AVATAR+":crop-source":null;
  function drawAvatar(){
   const stored=AVATAR?(localStorage.getItem(AVATAR)||""):"";
   const safe=/^data:image\/(?:jpeg|png|webp);base64,[a-zA-Z0-9+/=]+$/.test(stored);
   preview.textContent="";
   if(safe){const pic=document.createElement("img");pic.src=stored;pic.alt="Моя фотография";preview.appendChild(pic)}
   else preview.textContent=(qs("#accName").value.trim().charAt(0)||"С").toUpperCase();
   remove.hidden=!safe;if(edit)edit.hidden=!safe;
  }
  qs("#accName").addEventListener("input",()=>{if(!(AVATAR&&localStorage.getItem(AVATAR)))drawAvatar()});
  drawAvatar();
  const dialog=qs("#avatarCropDialog"),canvas=qs("#avatarCropCanvas"),zoom=qs("#avatarZoom"),posX=qs("#avatarX"),posY=qs("#avatarY"),error=qs("#avatarCropError");
  let cropImage=null,drag=null,loadId=0;
  function geometry(size){
   const w=cropImage.naturalWidth,h=cropImage.naturalHeight,z=Number(zoom.value);
   const scale=size/Math.min(w,h)*z,dw=w*scale,dh=h*scale;
   return {dw,dh,x:-(dw-size)*Number(posX.value),y:-(dh-size)*Number(posY.value)};
  }
  function paint(target){
   const ctx=target.getContext("2d");if(!ctx||!cropImage)throw Error("Не удалось подготовить фотографию.");
   const g=geometry(target.width);ctx.fillStyle="#fff";ctx.fillRect(0,0,target.width,target.height);ctx.drawImage(cropImage,g.x,g.y,g.dw,g.dh);
  }
  function renderCrop(){
   if(!cropImage)return;
   paint(canvas);const g=geometry(canvas.width);
   posX.disabled=g.dw<=canvas.width+.01;posY.disabled=g.dh<=canvas.height+.01;
   qs("#avatarZoomValue").textContent=Math.round(Number(zoom.value)*100)+"%";
  }
  function resetCrop(){zoom.value="1";posX.value=posY.value="0.5";renderCrop();}
  function openCrop(src,settings){
   const id=++loadId,img=new Image();
   img.onerror=()=>{if(id===loadId)status.textContent="Не удалось открыть изображение."};
   img.onload=()=>{
    if(id!==loadId)return;cropImage=img;error.textContent="";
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
  dialog.addEventListener("close",()=>{cropImage=null;drag=null;file.value="";});
  qs("#avatarCropSave").onclick=()=>{
   if(!cropImage||!AVATAR)return;
   try{
    const target=document.createElement("canvas");target.width=target.height=512;paint(target);
    const encoded=target.toDataURL("image/jpeg",.88);
    localStorage.setItem(AVATAR,encoded);
    // Keep an account-scoped, bounded source for later reframing. A quota
    // failure must not undo the successfully saved avatar.
    if(SOURCE)try{
     localStorage.removeItem(SOURCE);
     const original=document.createElement("canvas"),ratio=Math.min(1,1600/Math.max(cropImage.naturalWidth,cropImage.naturalHeight));
     original.width=Math.max(1,Math.round(cropImage.naturalWidth*ratio));original.height=Math.max(1,Math.round(cropImage.naturalHeight*ratio));
     const ctx=original.getContext("2d");ctx.fillStyle="#fff";ctx.fillRect(0,0,original.width,original.height);ctx.drawImage(cropImage,0,0,original.width,original.height);
     localStorage.setItem(SOURCE,JSON.stringify({src:original.toDataURL("image/jpeg",.86),zoom:Number(zoom.value),x:Number(posX.value),y:Number(posY.value)}));
    }catch(_){}
    dialog.close();drawAvatar();status.textContent="Фотография сохранена в браузере.";window.dispatchEvent(new Event("psy-profile-change"));
   }catch(_){error.textContent="Не удалось сохранить фотографию. Попробуйте другое изображение.";}
  };
  edit?.addEventListener("click",()=>{
   if(!AVATAR)return;let source=null;try{source=SOURCE?JSON.parse(localStorage.getItem(SOURCE)||"null"):null;}catch(_){}
   const raw=source?.src||localStorage.getItem(AVATAR)||"";if(/^data:image\/(?:jpeg|png|webp);base64,[a-zA-Z0-9+/=]+$/.test(raw))openCrop(raw,source);
  });
  file.addEventListener("change",()=>{
   const imageFile=file.files&&file.files[0];if(!imageFile||!AVATAR)return;
   if(!["image/jpeg","image/png","image/webp"].includes(imageFile.type)||imageFile.size>5*1024*1024){status.textContent="Выберите JPG, PNG или WebP размером не более 5 МБ.";file.value="";return}
   const reader=new FileReader(),id=++loadId;
   reader.onerror=()=>{if(id===loadId){status.textContent="Не удалось прочитать изображение.";file.value="";}};
   reader.onload=()=>{if(id===loadId)openCrop(reader.result);};reader.readAsDataURL(imageFile);
  });
  remove.addEventListener("click",()=>{if(AVATAR)localStorage.removeItem(AVATAR);if(SOURCE)localStorage.removeItem(SOURCE);file.value="";drawAvatar();window.dispatchEvent(new Event("psy-profile-change"));status.textContent="Фотография удалена."});
  form.addEventListener("submit",e=>{
   e.preventDefault();
   const data={};
   Object.entries(fields).forEach(([id,key])=>{const el=qs("#"+id);data[key]=el?el.value.trim():""});
   flash(save(PROFILE,data)?"Профиль сохранен на этом устройстве.":"Браузер запретил локальное сохранение.");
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
   try{if(PROFILE)localStorage.removeItem(PROFILE);localStorage.removeItem(PREF);if(AVATAR){localStorage.removeItem(AVATAR);localStorage.removeItem(AVATAR+":crop-source")}}catch(_){}
   dialog.close();flash("Данные демо-профиля и фотография очищены.");
   qs("#accTheme").value=localStorage.getItem("psyteka-theme")||"light";
   qs("#accFont").value="100";qs("#accMotion").checked=false;
  };
 }
})();