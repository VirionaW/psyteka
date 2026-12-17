"use strict";
/* Verified account role on profile. UI only; all moderator changes are still
   authorized on the server in manage-user-roles Edge Function. */
(async function(){
 const root=document.getElementById("psyAccountAccess");
 if(!root)return;
 const hint=document.getElementById("psyAccountHint");
 const email=document.getElementById("psyAccountEmail");
 const roleBadge=document.getElementById("psyRoleBadge");
 const manage=document.getElementById("psyOwnerManage");
 const security=document.getElementById("psyOwnerSecurity");
 const accountMfa=document.getElementById("psyAccountMfa");
 const mfaStatus=document.getElementById("psyMfaStatus"),emailStatus=document.getElementById("psyEmailStatus");
 const editor=document.getElementById("psyOwnerEditor");
 const devReview=document.getElementById("psyDevReview");
 const ownerNote=document.getElementById("psyAccountOwnerHint");
 const login=document.getElementById("psyAccountLogin");
 const signOut=document.getElementById("psyAccountSignOut");
 const config=window.PSY_AUTH_CONFIG||{};
 login.href=config.registrationEnabled===true?"index.html?home=1&entry=1":"register.html?test=1";
 login.textContent=config.registrationEnabled===true?"Войти или зарегистрироваться":"Проверить вход по почте";
 function message(t){hint.textContent=t;}
 function hidePrivate(){
  manage.hidden=true;security.hidden=true;if(editor)editor.hidden=true;if(devReview)devReview.hidden=true;if(accountMfa)accountMfa.hidden=true;if(emailStatus)emailStatus.hidden=true;if(mfaStatus)mfaStatus.textContent="Войдите в аккаунт, чтобы проверить защиту.";ownerNote.hidden=true;email.hidden=true;roleBadge.hidden=true;signOut.hidden=true;login.hidden=false;
  const reveal=document.getElementById("psyEmailReveal");if(reveal)reveal.hidden=true;
 }
 if(!/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/i.test(config.url||"")||
    !/^sb_publishable_[A-Za-z0-9_-]+$/.test(config.publishableKey||"")||
    !window.supabase?.createClient){
  hidePrivate();message("Аккаунт временно недоступен.");return;
 }
 const client=window.PSY_AUTH_CLIENT||(window.PSY_AUTH_CLIENT=window.supabase.createClient(config.url,config.publishableKey,{
  auth:{flowType:"pkce",persistSession:true,autoRefreshToken:true,detectSessionInUrl:false},
  global:{fetch:config.apiFetch}
 }));
 try{
  const {data,error}=await client.auth.getUser();
  const user=data?.user;
  const policy=window.PSY_AUTH_PROTECTION;
  const protectedReady=!error&&user&&!user.is_anonymous&&(!policy||
   await policy.keepSession(client,user));
  if(protectedReady&&policy&&await policy.secondFactorNeeded(client)){
   hidePrivate();location.replace(policy.challengeUrl("profile.html"));return;
  }
  if(!protectedReady||!user.email_confirmed_at){
   hidePrivate();message("Чтобы управлять аккаунтом и модераторами, войдите с подтвержденной почтой.");return;
  }
  const {data:roleData,error:roleError}=await client.from("psy_account_roles")
    .select("role").eq("user_id",user.id).maybeSingle();
  if(roleError)throw roleError;
  const role=["owner","shadow","moderator","vip"].includes(roleData?.role)?roleData.role:"participant";
  // Contact values are private by default; the reveal button controls
  // display of this signed-in user's own email, never the directory.
  const realEmail=user.email||"";
  const maskedEmail="Электронная почта скрыта";
  email.textContent=maskedEmail||"Почта подтверждена";email.hidden=false;if(emailStatus)emailStatus.hidden=false;
  const reveal=document.getElementById("psyEmailReveal");
  if(reveal){let visible=false;
   reveal.hidden=!realEmail;
   reveal.addEventListener("click",()=>{
    visible=!visible;email.textContent=visible?realEmail:maskedEmail;
    reveal.textContent=visible?"Скрыть почту":"Показать почту";
    reveal.setAttribute("aria-pressed",String(visible));
   });
  }
  roleBadge.textContent=role==="owner"?"👑 Владелец":role==="shadow"?"Тень":role==="moderator"?"Модератор":role==="vip"?"VIP":"Участник";
  roleBadge.className="psy-role-badge "+role;roleBadge.hidden=false;
  login.hidden=true;signOut.hidden=false;
  async function refreshMfa(){
   if(!accountMfa||!mfaStatus)return;
   try{
    const {data,error}=await client.auth.mfa.listFactors();if(error)throw error;
    const count=(data?.totp||[]).filter(f=>f.status==="verified").length;
    mfaStatus.textContent=count?"Подключено аутентификаторов: "+count+".":"Не подключена";
    accountMfa.textContent=count?"Управлять":"Подключить";
    accountMfa.hidden=false;
   }catch(_){mfaStatus.textContent="Не удалось проверить состояние защиты.";accountMfa.textContent="Открыть настройки";accountMfa.hidden=false;}
  }
  void refreshMfa();
  window.addEventListener("focus",()=>{if(!document.getElementById("psySecurity")?.hidden)void refreshMfa();});
  if(editor)editor.hidden=!["owner","shadow","moderator"].includes(role);
  if(devReview)devReview.hidden=!["owner","shadow","moderator"].includes(role);
  if(role==="owner"||role==="shadow"){
   manage.hidden=false;security.hidden=false;ownerNote.hidden=false;
   message(role==="shadow"?"Вы вошли как Тень. Управление пользователями защищено кодом «Вендиго».":"Вы вошли как Владелец. Управление пользователями защищено кодом «Вендиго».");
  }else if(role==="vip"){
   message("Вы вошли как VIP. Все доступные материалы и разделы открыты без права редактирования сайта.");
  }else if(role==="moderator"){
   message("Вы вошли как Модератор. Назначение других модераторов доступно только Владельцу.");
  }else{
   message("Вы вошли как Участник. Ваш адрес электронной почты подтвержден.");
  }
  signOut.addEventListener("click",async()=>{
   signOut.disabled=true;
   try{
    const {error:logoutError}=await client.auth.signOut({scope:"local"});
    if(logoutError)throw logoutError;
    hidePrivate();message("Вы вышли из аккаунта.");
    try{sessionStorage.removeItem("psy-intended-destination");sessionStorage.removeItem("psy-demo-entry");}catch(_){}
    location.replace("index.html?home=1&entry=1");
    // Сбрасываем номер телефона в интерфейсе без изменения данных в Supabase.
    const phone=document.getElementById("profilePhone"),save=document.getElementById("savePhoneBtn");
    if(phone){phone.value="";phone.disabled=true;}
    if(save)save.disabled=true;
    const phoneStatus=document.getElementById("phoneStatus");
    if(phoneStatus)phoneStatus.textContent="Чтобы открыть номер, войдите в аккаунт.";
   }catch(_){message("Не удалось выйти из аккаунта. Попробуйте еще раз.");}
   finally{signOut.disabled=false;}
  });
 }catch(_){
  hidePrivate();message("Не удалось проверить роль аккаунта. Повторите попытку позже.");
 }
})();
