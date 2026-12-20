"use strict";
/* Owner navigation and owner-only global studio. Authorization remains server/RLS
   controlled; loading the panel is only a UI affordance. */
(async function(){
 const link=document.getElementById("psyOwnerNav");
 if(link)link.hidden=true;
 const config=window.PSY_AUTH_CONFIG||{};
 if(!/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/i.test(config.url||"")||
  !/^sb_publishable_[A-Za-z0-9_-]+$/.test(config.publishableKey||"")||
  !window.supabase?.createClient)return;

 function loadStudio(){
  if(document.querySelector('script[data-psy-owner-studio]'))return;
  if(!document.querySelector('link[data-psy-owner-studio],link[href*="site-owner-studio.css"]')){
   const css=document.createElement("link");
   css.rel="stylesheet";css.href="/site-owner-studio.css?v=20261220studio1";css.dataset.psyOwnerStudio="1";
   document.head.append(css);
  }
  const script=document.createElement("script");
  script.src="/site-owner-studio.js?v=20261220studio1";script.defer=true;script.dataset.psyOwnerStudio="1";
  document.head.append(script);
 }
 function applyRole(user,role){
  const confirmed=!!user?.email_confirmed_at;
  if(link)link.hidden=!(confirmed&&["owner","shadow"].includes(role));
  if(confirmed&&role==="owner")loadStudio();
 }
 try{
  const identity=window.PSY_IDENTITY;
  if(identity?.client&&identity.ready){
   await identity.ready;
   applyRole(identity.user,identity.role);
   return;
  }
  const client=window.PSY_AUTH_CLIENT||(window.PSY_AUTH_CLIENT=window.supabase.createClient(config.url,config.publishableKey,{
   auth:{flowType:"pkce",persistSession:true,autoRefreshToken:true,detectSessionInUrl:false},
   global:{fetch:config.apiFetch}
  }));
  const {data,error}=await client.auth.getUser();
  if(error||!data?.user||data.user.is_anonymous||!data.user.email_confirmed_at)return;
  const {data:permissions,error:readError}=await client.from("psy_account_roles")
   .select("role").eq("user_id",data.user.id).maybeSingle();
  if(!readError)applyRole(data.user,permissions?.role);
 }catch(_){if(link)link.hidden=true}
})();
