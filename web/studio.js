// Studio stores validated declarative places in this browser. It never executes uploaded code.
const KEY='boplox.studio.v1';
const color=(v,f)=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v)?v:f;
const vec=(v,f,limit=48)=>Array.isArray(v)&&v.length===3&&v.every(n=>Number.isFinite(n)&&Math.abs(n)<=limit)?[...v]:[...f];
const shapes=['box','bevel','round','prism'];
const image=v=>typeof v==='string'&&v.length<500000&&/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(v)?v:'';
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const example={
 name:'Моя карта',description:'Мій блоковий світ',spawn:[0,0,8],ground:'#83ad72',
 parts:[{p:[0,.5,0],s:[4,1,4],c:'#5b9df4',shape:'bevel'},
  {p:[-5,.75,0],s:[1.5,1.5,1.5],c:'#ef6a64',shape:'prism'}],
 rules:[{type:'collect',p:[0,1.4,0],radius:1.6}]
};
export function validate(raw){
 if(!raw||typeof raw!=='object'||typeof raw.name!=='string'||!raw.name.trim()||!Array.isArray(raw.parts))throw Error('Потрібні name і масив parts.');
 if(raw.parts.length>250)throw Error('Максимум 250 частин.');
 const parts=raw.parts.map(b=>{
  if(!b||!Array.isArray(b.s)||b.s.length!==3||!b.s.every(n=>Number.isFinite(n)&&n>=.05&&n<=50))throw Error('Некоректний розмір частини.');
  return {p:vec(b.p,[0,0,0]),s:[...b.s],c:color(b.c,'#879cc6'),shape:shapes.includes(b.shape)?b.shape:'box',decor:!!b.decor,damage:!!b.damage};
 });
 const rules=(Array.isArray(raw.rules)?raw.rules:[]).slice(0,50).filter(r=>r&&['collect','checkpoint','teleport','sit','sound','message'].includes(r.type)).map(r=>({
  type:r.type,p:vec(r.p,[0,0,0]),to:vec(r.to,[0,0,0]),sound:['click','chime','bell','pop','jump'].includes(r.sound)?r.sound:'chime',text:String(r.text||'').slice(0,120),yaw:Number.isFinite(r.yaw)?r.yaw:0,radius:Math.max(.5,Math.min(5,Number(r.radius)||1.5))
 }));
 const baseplates=(Array.isArray(raw.baseplates)?raw.baseplates:[]).slice(0,12).filter(b=>b&&Array.isArray(b.size)&&b.size.length===2&&b.size.every(n=>Number.isFinite(n)&&n>=1&&n<=50)).map(b=>({p:vec(b.p,[0,0,0]),size:[...b.size],c:color(b.c,'#83ad72')}));
 const clouds=Array.isArray(raw.clouds)?raw.clouds.slice(0,24).filter(Boolean).map(b=>({p:vec(b.p,[0,12,0]),scale:Math.max(.5,Math.min(4,Number(b.scale)||1)),c:color(b.c,'#e4f2ff')})):null;
 const guiPanel=g=>({
  title:String(g?.title||'').slice(0,50),text:String(g?.text||'').slice(0,180),
  position:['top-left','top-center','top-right','center-left','center','center-right','bottom-left','bottom-center','bottom-right'].includes(g?.position)?g.position:'top-left',
  offsetX:Number.isFinite(g?.offsetX)?Math.max(-500,Math.min(500,g.offsetX)):0,
  offsetY:Number.isFinite(g?.offsetY)?Math.max(-500,Math.min(500,g.offsetY)):0,
  width:Number.isFinite(g?.width)?Math.max(140,Math.min(520,g.width)):260,
  buttons:(Array.isArray(g?.buttons)?g.buttons:[]).slice(0,4).filter(b=>b&&['sound','teleport'].includes(b.type)).map(b=>({label:String(b.label||'Дія').slice(0,24),type:b.type,sound:['click','chime','bell','pop','jump'].includes(b.sound)?b.sound:'chime',to:vec(b.to,[0,0,0])}))
 });
 const gui=raw.gui&&typeof raw.gui==='object'?{
  ...guiPanel(raw.gui),
  panels:Array.isArray(raw.gui.panels)?raw.gui.panels.slice(0,8).map(guiPanel):[]
 }:null;
 const viewDistance=Number.isFinite(raw.viewDistance)?Math.max(12,Math.min(100,raw.viewDistance)):null;
 return {name:raw.name.trim().slice(0,40),description:String(raw.description||'Карта Studio').slice(0,140),generatedBy:String(raw.generatedBy||'').trim().slice(0,40),spawn:vec(raw.spawn,[0,0,8]),ground:color(raw.ground,'#83ad72'),parts,rules,baseplates,clouds,gui,viewDistance,thumbnail:image(raw.thumbnail)};
}
export function loadStudio(){
 try{return JSON.parse(localStorage.getItem(KEY)||'[]').filter(x=>typeof x.id==='string'&&x.id.startsWith('local-')).map(x=>({...validate(x),id:x.id}));}catch{return [];}
}
function persist(list){localStorage.setItem(KEY,JSON.stringify(list));}
export function createLocalPlace(raw){
 const m=validate(raw),parts=m.parts.map(b=>({...b,p:[...b.p],s:[...b.s]}));
 for(const b of m.baseplates)parts.push({p:[b.p[0],b.p[1]-.05,b.p[2]],s:[b.size[0],.1,b.size[1]],c:b.c,shape:'box'});
 const rules=m.rules.map(r=>({...r,used:false}));
 for(const r of rules)if(r.type==='collect')parts.push({p:[...r.p],s:[.55,.8,.55],c:'#f6c945',shape:'prism',decor:true,rule:r});
 let spawn=[...m.spawn],cool=0,count=0;
 return {spawn:[...spawn],clouds:m.clouds,gui:m.gui,viewDistance:m.viewDistance,seats:rules.filter(r=>r.type==='sit').map(r=>({p:r.p,yaw:r.yaw,radius:r.radius})),ground:{size:100,color:m.ground,grid:'#769f69'},parts,npcs:[],
  onUpdate(dt,g){
   cool=Math.max(0,cool-dt);let message='';
   for(const r of rules){
    const near=Math.hypot(g.pos[0]-r.p[0],g.pos[1]+.6-r.p[1],g.pos[2]-r.p[2])<=r.radius;
    if(!near){r.inside=false;continue;}
    if(r.type==='sound'&&!r.inside)g.playSound?.(r.sound);
    r.inside=true;
    if(r.type==='message')message=r.text;
    if(r.type==='collect'&&!r.used){r.used=true;count++;const b=parts.find(b=>b.rule===r);if(b)b.hidden=true;}
    if(r.type==='checkpoint'){spawn=[...r.p];this.spawn=[...spawn];}
    if(r.type==='teleport'&&!cool){g.pos=[...r.to];g.vel=[0,0,0];cool=1;}
   }
   if(g.pos[1]<-10){g.pos=[...spawn];g.vel=[0,0,0];}
   const total=rules.filter(r=>r.type==='collect').length;
   this.status=message||(total?'Предмети · '+count+' / '+total:'');
  }
 };
}
const guide=`Координати p і spawn мають порядок [x,y,z], s — повні розміри. Земля на y=0, межі від -49 до 49. До 250 частин. shape може бути box, bevel, round або prism. c — HEX. decor=true вимикає колізію, damage=true завдає шкоди. Правила collect, checkpoint, teleport і sit мають p та radius. Для teleport додай to. Для sit p — позиція ніг на землі, yaw — напрямок у радіанах, висота сидіння лавки приблизно 0,85. Поруч із лавкою гравець натискає E. Для checkpoint p — позиція ніг після відродження. Створи чіткий спавн, маршрут, деталізацію й гармонійні кольори.`;
export const masterPrompt=`Створи оригінальну карту Boplox Studio. Поверни лише валідний JSON без Markdown за прикладом:
${JSON.stringify(example,null,2)}
${guide}
Додатково підтримуються baseplates [{p:[x,y,z],size:[ширина,глибина],c:'#83ad72'}], clouds [{p:[x,y,z],scale:1,c:'#e4f2ff'}], viewDistance від 12 до 100. Правила sound і message мають p, radius та sound або text. Звуки click, chime, bell, pop, jump. gui може містити до 8 незалежних панелей у будь-яких місцях екрана гри. Використовуй gui.panels: [{title,text,position,offsetX,offsetY,width,buttons}]. position — одне з top-left, top-center, top-right, center-left, center, center-right, bottom-left, bottom-center, bottom-right. offsetX та offsetY — зсув у пікселях від обраного місця (-500..500), width — ширина 140..520. Кожна панель може мати власний title, text і до 4 кнопок [{label,type:'sound',sound:'chime'}] або {label,type:'teleport',to:[x,y,z]}. Можна створювати HUD, підказки, лічильники, меню, кнопки та інформаційні панелі в різних кутах і по центру екрана. Не використовуй HTML або JavaScript: лише ці JSON-елементи. Максимум 12 baseplates, 24 clouds.`;
export const jsPrompt=`Створи оригінальну карту Boplox для публікації JavaScript. Поверни два окремі блоки коду Place і Engine. Place має експортувати синхронну функцію createPlace(), що повертає об'єкт світу. Використай import {createWorld} from './custom-engine.js' і return createWorld(). Engine може імпортувати {createLocalPlace} from '../web/studio.js' та експортувати createWorld(). createLocalPlace приймає JSON-опис із name, description, spawn, ground, parts, rules. Додаткову логіку реалізуй через onEnter(game) та onUpdate(dt,game), зберігаючи базовий onUpdate. game.pos і game.vel — масиви [x,y,z], game.grounded — стан на землі. this.status показує текст. Доступні також npcs з p, color, radius та accessories. Не використовуй зовнішні бібліотеки, мережеві запити, DOM чи секрети.
${guide}
Переконайся, що обидва модулі мають коректний синтаксис. Не вигадуй API рушія. Перевір напрямок лавок і колізії.`;
export function megaObbyJSON(){
 const parts=[],rules=[],route=[],colors=['#58c7b4','#6c9ded','#a18ae8','#e99964','#e8c85c','#ef6a75'];
 const rows=10,cols=12,spacing=7.3;
 for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
  const step=row*cols+(row%2?cols-1-col:col);
  const x=-40+(row%2?cols-1-col:col)*spacing,z=-40+row*8.7,y=1+Math.floor(step/10)*.48;
  route.push({x,y,z});
  parts.push({p:[x,y-.35,z],s:[4.7,.7,4.7],c:colors[Math.floor(step/10)%colors.length],shape:'bevel'});
  if(step%5===2&&step<119)parts.push({p:[x,y+.55,z],s:[.55,1.1,3.3],c:'#f4a45f',shape:'round'});
  if(step%12===0||step===119){
   for(const dx of [-1.8,1.8])parts.push({p:[x+dx,y+1.05,z],s:[.24,2.1,.24],c:'#f6df82',decor:true});
   parts.push({p:[x,y+2.05,z],s:[3.9,.24,.24],c:'#f6df82',decor:true});
  }
  if(step>0&&step%12===0)rules.push({type:'checkpoint',p:[x,y+.2,z],radius:2.3});
 }
 return {
  name:'MEGA OBBY: 120 платформ',
  description:'Величезне оббі з 10 зонами, перешкодами та чекпойнтами.',
  spawn:[route[0].x,route[0].y+.42,route[0].z],ground:'#26364d',parts,rules,
  gui:{panels:[
   {title:'MEGA OBBY',text:'120 платформ · 10 зон · дійди до фінішу!',position:'top-left',width:260},
   {title:'Керування',text:'WASD — рух · Space — стрибок · E — дія',position:'bottom-center',width:300}
  ]}
 };
}
export function studioHTML(list){
 return `<h1 class="pageTitle">Boplox Studio</h1><p class="pageIntro">Створюй карти з JSON, додавай обкладинки та тестуй їх у цьому браузері.</p>
 <section class="panel studioPanel"><h2>Промпт для нейромережі</h2><p>Скопіюй промпт, встав у нейромережу та перенеси отриманий JSON у редактор.</p><div class="studioActions"><button id="copyPrompt" class="primary">Скопіювати промпт</button><button id="loadMegaObby" class="secondary">Завантажити величезне оббі</button></div></section>
 <section class="panel studioPanel"><h2>Редактор карти</h2><label>Імпортувати JSON <input id="studioFile" type="file" accept=".json,application/json"></label>
 <label>Нейромережа, що згенерувала JSON <input id="studioModel" maxlength="40" placeholder="Наприклад, ChatGPT, Gemini, Claude"></label>
 <label>Код карти JSON <textarea id="studioCode" spellcheck="false">${esc(JSON.stringify(example,null,2))}</textarea></label>
 <label>Обкладинка PNG, JPEG або WebP <input id="studioImage" type="file" accept="image/png,image/jpeg,image/webp"></label>
 <img id="studioPreview" class="studioPreview" hidden alt="Обкладинка карти">
 <div class="studioActions"><button id="studioSave" class="primary">Зберегти карту</button><button id="studioExport" class="secondary">Експорт JSON</button><button id="studioNew" class="secondary">Новий шаблон</button></div><p id="studioMsg" role="status"></p></section>
 <section class="panel studioPanel"><h2>Опублікувати для всіх</h2>
 <p>JSON-карти з'являються в каталозі спільноти після публікації. Увійди в Boplox.</p>
 <label class="checkLabel"><input id="jsMode" type="checkbox"> JavaScript · публікація в GitHub</label>
 <div id="jsFields" hidden>
 <p>JS виконується у браузерах усіх гравців. Публікуй лише перевірений код. Потрібен доступ на запис до репозиторію.</p>
 <label>Назва карти <input id="pubName" maxlength="40"></label>
 <label>Опис <input id="pubDesc" maxlength="140"></label>
 <label>Place.js <textarea id="jsPlace" spellcheck="false">import {createWorld} from './custom-engine.js';
export function createPlace(){return createWorld();}</textarea></label>
 <label>Engine.js <textarea id="jsEngine" spellcheck="false">import {createLocalPlace} from '../web/studio.js';
export function createWorld(){return createLocalPlace(${esc(JSON.stringify(example,null,2))});}</textarea></label>
 <label>GitHub fine-grained token <input id="pubToken" type="password" autocomplete="off" placeholder="Contents: read and write"></label>
 <p>Токен надсилається тільки до GitHub API та не зберігається. <a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener noreferrer">Створити токен</a> з доступом до Bobrblox.</p></div>
 <button id="publishMap" class="primary">Опублікувати карту</button><p id="publishMsg" role="status"></p></section>
 <section class="panel studioPanel"><h2>Мої карти на цьому пристрої</h2>${list.length?list.map(m=>`<div class="studioRow"><b>${esc(m.name)}</b><button class="secondary" data-edit="${esc(m.id)}">Редагувати</button><button class="secondary" data-delete="${esc(m.id)}">Видалити</button></div>`).join(''):'<p>Поки немає локальних карт.</p>'}</section>
 <section class="panel studioPanel"><h2>Мої опубліковані ігри</h2><p>Ці ігри збережені в Supabase і видимі іншим гравцям. Кнопка «Видалити» прибирає гру з каталогу для всіх.</p><button id="refreshMyGames" class="secondary">Оновити список ігор</button><div id="myCommunityGames"><p>Завантаження твоїх ігор…</p></div></section>
 <p class="pageIntro">Чернетки залишаються в цьому браузері. Опубліковані ігри можна видалити з каталогу спільноти.</p>`;
}
export function bindStudio(list,onChange,client){
 const $=s=>document.querySelector(s),code=$('#studioCode'),msg=$('#studioMsg'),preview=$('#studioPreview');
 let editing=null,thumb='';
 const show=t=>{thumb=t;preview.hidden=!t;if(t)preview.src=t;else preview.removeAttribute('src');};
 const read=()=>{const m=validate(JSON.parse(code.value));m.generatedBy=$('#studioModel').value.trim().slice(0,40);m.thumbnail=thumb||m.thumbnail;return m;};
 const fail=e=>{msg.textContent=e.message||String(e);};
 const loadPublished=async()=>{
  const box=$('#myCommunityGames');if(!box)return;
  if(!client){box.textContent='Supabase не налаштовано.';return;}
  try{
   const {myCommunityCatalog}=await import('./community.js');
   const maps=await myCommunityCatalog(client);
   box.replaceChildren();
   if(!maps.length){box.textContent='Ти ще не публікував ігор.';return;}
   for(const m of maps){
    const row=document.createElement('div');row.className='studioRow';
    const title=document.createElement('b');title.textContent=m.name;row.append(title);
    const date=document.createElement('span');date.className='muted';date.textContent=new Date(m.created_at).toLocaleDateString('uk-UA');row.append(date);
    const del=document.createElement('button');del.className='secondary';del.textContent='Видалити';del.dataset.communityDelete=m.id;row.append(del);
    box.append(row);
   }
  }catch(e){box.textContent=e.message||'Не вдалося завантажити ігри.';}
 };
 loadPublished();

 $('#copyPrompt').onclick=async()=>{try{await navigator.clipboard.writeText($('#jsMode').checked?jsPrompt:masterPrompt);msg.textContent='Промпт скопійовано.';}catch{window.prompt('Скопіюй промпт',$('#jsMode').checked?jsPrompt:masterPrompt);msg.textContent='Промпт доступний для копіювання.';}};
 $('#loadMegaObby').onclick=()=>{
  code.value=JSON.stringify(megaObbyJSON(),null,2);
  $('#studioModel').value='Boplox Studio';
  editing=null;show('');msg.textContent='Величезне оббі завантажено в редактор. Можеш змінити JSON, протестувати й опублікувати.';
  code.scrollIntoView({behavior:'smooth',block:'center'});
 };
 $('#refreshMyGames').onclick=loadPublished;
 $('#jsMode').onchange=()=>{$('#jsFields').hidden=!$('#jsMode').checked;};
 $('#myCommunityGames').onclick=async e=>{
  const b=e.target.closest('[data-community-delete]');if(!b)return;
  if(!confirm('Видалити цю опубліковану гру з каталогу для всіх?'))return;
  b.disabled=true;
  try{
   const {deleteCommunity}=await import('./community.js');
   await deleteCommunity(client,b.dataset.communityDelete);
   await loadPublished();
   window.dispatchEvent(new Event('boplox-community-change'));
  }catch(err){alert(err.message||String(err));b.disabled=false;}
 };
 $('#publishMap').onclick=async()=>{
  const button=$('#publishMap'),out=$('#publishMsg');button.disabled=true;out.textContent='Публікація…';
  try{
   if($('#jsMode').checked){
    const token=$('#pubToken').value;$('#pubToken').value='';
    const {publishJavaScript}=await import('./github-publish.js');
    const url=await publishJavaScript({token,name:$('#pubName').value,description:$('#pubDesc').value,place:$('#jsPlace').value,engine:$('#jsEngine').value,thumbnail:thumb});
    out.textContent='Commit створено. GitHub Pages оновиться після збірки. ';
    const link=document.createElement('a');link.href=url;link.textContent='Переглянути commit';link.target='_blank';link.rel='noopener';out.append(link);
   }else{
    const {publishCommunity}=await import('./community.js');const {Cloud,configured}=await import('./cloud.js');
    if(!configured)throw Error('Supabase не налаштовано.');
    const cloud=new Cloud();await publishCommunity(cloud.client,read());
    out.textContent='Карту опубліковано в каталозі спільноти.';window.dispatchEvent(new Event('boplox-community-change'));
   }
  }catch(e){out.textContent=e.message||String(e);}finally{button.disabled=false;}
 };
 $('#studioFile').onchange=async e=>{try{const f=e.target.files[0];if(!f)return;if(f.size>1000000)throw Error('JSON завеликий.');const m=validate(JSON.parse(await f.text()));code.value=JSON.stringify(m,null,2);$('#studioModel').value=m.generatedBy||'';show(m.thumbnail);editing=null;msg.textContent='JSON імпортовано.';}catch(e){fail(e);}};
 $('#studioImage').onchange=async e=>{try{
  const f=e.target.files[0];if(!f)return;if(!['image/png','image/jpeg','image/webp'].includes(f.type)||f.size>8000000)throw Error('Обери PNG, JPEG або WebP до 8 МБ.');
  const bmp=await createImageBitmap(f),c=document.createElement('canvas');c.width=640;c.height=360;
  const ctx=c.getContext('2d'),scale=Math.max(640/bmp.width,360/bmp.height);
  ctx.drawImage(bmp,(640-bmp.width*scale)/2,(360-bmp.height*scale)/2,bmp.width*scale,bmp.height*scale);bmp.close();
  show(c.toDataURL('image/jpeg',.78));msg.textContent='Обкладинка готова.';
 }catch(e){fail(e);}};
 $('#studioSave').onclick=()=>{try{
  const m=read(),id=editing||'local-'+crypto.randomUUID(),next=list.filter(x=>x.id!==id);next.push({...m,id});persist(next);onChange(next);
 }catch(e){fail(e);}};
 $('#studioExport').onclick=()=>{try{
  const m=read(),url=URL.createObjectURL(new Blob([JSON.stringify(m,null,2)],{type:'application/json'})),a=document.createElement('a');
  a.href=url;a.download='boplox-map.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 }catch(e){fail(e);}};
 $('#studioNew').onclick=()=>{editing=null;code.value=JSON.stringify(example,null,2);$('#studioModel').value='';show('');msg.textContent='Новий шаблон.';};
 document.querySelectorAll('[data-edit]').forEach(b=>b.onclick=()=>{const m=list.find(x=>x.id===b.dataset.edit);if(!m)return;editing=m.id;code.value=JSON.stringify(m,null,2);$('#studioModel').value=m.generatedBy||'';show(m.thumbnail);msg.textContent='Редагування карти.';code.scrollIntoView({behavior:'smooth'});});
 document.querySelectorAll('[data-delete]').forEach(b=>b.onclick=()=>{try{if(!confirm('Видалити локальну карту?'))return;const next=list.filter(x=>x.id!==b.dataset.delete);persist(next);onChange(next);}catch(e){fail(e);}});
}
