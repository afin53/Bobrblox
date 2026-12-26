import {TURNSTILE_SITE_KEY} from './auth-config.js';
let loading,widget=null,token='';
function load(){
 if(window.turnstile)return Promise.resolve(window.turnstile);
 return loading ||= new Promise((resolve,reject)=>{
  const script=document.createElement('script');
  script.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
  script.onload=()=>resolve(window.turnstile);script.onerror=()=>{loading=null;script.remove();reject(Error('Не вдалося завантажити CAPTCHA.'));};
  document.head.append(script);
 });
}
export async function showCaptcha(){
 const el=document.querySelector('#captchaBox');el.hidden=!TURNSTILE_SITE_KEY;
 if(!TURNSTILE_SITE_KEY)return;
 const api=await load();if(widget!==null)return;
 widget=api.render(el,{sitekey:TURNSTILE_SITE_KEY,theme:'dark',language:'uk',
  callback:value=>{token=value;},'expired-callback':()=>{token='';},'error-callback':()=>{token='';}});
}
export function captchaToken(){
 if(TURNSTILE_SITE_KEY&&!token)throw Error('Спочатку пройди CAPTCHA.');
 return token||undefined;
}
export function resetCaptcha(){token='';if(widget!==null)window.turnstile?.reset(widget);}
