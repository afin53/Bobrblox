import {hasProfanity} from './profanity.js';
// GitHub Pages demo storage. Accounts exist only in this browser.
const defaults={head:'#f6c945',torso:'#5b9df4',leftArm:'#f6c945',rightArm:'#f6c945',leftLeg:'#34435a',rightLeg:'#34435a',hair:'#53372d'};
const read=()=>{try{return JSON.parse(localStorage.getItem('boplox.demoUsers')||'{}');}catch{return {};}};
const write=u=>localStorage.setItem('boplox.demoUsers',JSON.stringify(u));
const visible=u=>u?{username:u.username,colors:u.colors}:null;
const hex=a=>Array.from(new Uint8Array(a),x=>x.toString(16).padStart(2,'0')).join('');
const bytes=s=>new Uint8Array(s.match(/../g).map(x=>parseInt(x,16)));
async function hash(password,salt){
 if(!crypto.subtle)throw Error('Потрібне HTTPS або localhost.');
 const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(password),'PBKDF2',false,['deriveBits']);
 return hex(await crypto.subtle.deriveBits({name:'PBKDF2',salt:bytes(salt),iterations:600000,hash:'SHA-256'},key,256));
}
export async function staticApi(path,data){
 if(path==='places'){
  const r=await fetch(new URL('../places/catalog.json',import.meta.url));
  if(!r.ok)throw Error('Каталог плейсів недоступний');
  const places=await r.json();
  return {places:places.map(p=>({...p,module:new URL('..'+p.module,import.meta.url).href,thumbnail:p.thumbnail?.startsWith('data:')?p.thumbnail:p.thumbnail?new URL('..'+p.thumbnail,import.meta.url).href:undefined}))};
 }
 const users=read(),session=sessionStorage.getItem('boplox.demoSession');
 if(path==='session')return {user:visible(users[session])};
 if(path==='logout'){sessionStorage.removeItem('boplox.demoSession');return {ok:true};}
 if(path==='profile'){
  if(!session||!users[session])throw Error('Увійди в акаунт');
  users[session].colors={...defaults,...data.colors};write(users);return {ok:true};
 }
 if(!['login','register'].includes(path))throw Error('Невідомий запит');
 const username=String(data.username||''),password=String(data.password||''),key=username.toLowerCase();
 if(!/^[A-Za-z0-9_А-Яа-яІіЇїЄєҐґ]{3,20}$/.test(username)||['__proto__','constructor','prototype'].includes(key))throw Error('Нік має містити 3–20 літер, цифр або _.');
 if(path==='register'&&hasProfanity(username))throw Error('Обери інший логін без образливих слів.');
 if(password.length<8||password.length>128)throw Error('Пароль має містити 8–128 символів.');
 if(path==='register'){
  if(Object.hasOwn(users,key))throw Error('Цей нік уже зайнятий у цьому браузері.');
  const salt=hex(crypto.getRandomValues(new Uint8Array(16)));
  users[key]={username,salt,password:await hash(password,salt),colors:{...defaults,...data.colors}};write(users);
 }else{
  const u=Object.hasOwn(users,key)?users[key]:null;
  if(!u||await hash(password,u.salt)!==u.password)throw Error('Неправильний нік або пароль.');
 }
 sessionStorage.setItem('boplox.demoSession',key);
 return {user:visible(users[key])};
}
