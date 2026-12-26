import {filterText} from './profanity.js';
export function setupChat(game,cloud){
 const $=s=>document.querySelector(s),panel=$('#chatPanel'),toggle=$('#chatToggle'),input=$('#chatInput'),log=$('#chatLog');
 const close=()=>{panel.hidden=true;input.blur();game.keys.clear();};
 const open=()=>{if(!game.running)return;panel.hidden=false;game.keys.clear();input.focus();};
 const add=({name,text})=>{
  const row=document.createElement('div'),label=document.createElement('b'),message=document.createElement('span');
  label.textContent=filterText(name)+': ';message.textContent=filterText(text);row.append(label,message);log.append(row);
  while(log.children.length>40)log.firstChild.remove();log.scrollTop=log.scrollHeight;
 };
 cloud.onChat=add;
 toggle.onclick=()=>panel.hidden?open():close();$('#chatClose').onclick=close;
 input.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape'){e.preventDefault();close();}});
 input.addEventListener('keyup',e=>e.stopPropagation());
 window.addEventListener('keydown',e=>{
  if(!game.running||e.target?.matches?.('input,textarea'))return;
  if(e.code==='KeyT'||e.code==='Enter'){e.preventDefault();open();}
 });
 $('#chatForm').onsubmit=e=>{
  e.preventDefault();const text=input.value.trim();if(!text)return;
  if(cloud.chat(text)){input.value='';$('#chatHint').textContent='';}
  else $('#chatHint').textContent=cloud.ready?'Зачекай секунду перед наступним повідомленням.':'Чат доступний після підключення до плейсу.';
 };
 return {
  start(){log.replaceChildren();input.value='';$('#chatHint').textContent='';toggle.hidden=false;close();},
  stop(){toggle.hidden=true;close();}
 };
}
