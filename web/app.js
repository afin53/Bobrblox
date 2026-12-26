import {setupTouch} from './touch.js';
import {communityCatalog,communityWorld,getRatings,vote,recordPlay,deleteCommunity} from './community.js';
import {loadStudio,createLocalPlace,studioHTML,bindStudio} from './studio.js';
import {paint} from './art.js';
import {defaults,palette,accessoryNames} from './engine.js';
import {Game} from './game.js';
import {staticApi} from './static-api.js';
import {Cloud,configured,cleanAccessories} from './cloud.js';
import {setupChat} from './chat.js';
import {showCaptcha,captchaToken,resetCaptcha} from './captcha.js';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const paths={
 search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',
 user:'<circle cx="12" cy="8" r="3.5"/><path d="M4.5 21v-2a7.5 7.5 0 0 1 15 0v2"/>',
 home:'<path d="m3 11 9-8 9 8v9h-6v-6H9v6H3z"/>',
 grid:'<rect x="3" y="3" width="8" height="8" rx="2"/><rect x="14" y="3" width="7" height="8" rx="2"/><rect x="3" y="14" width="8" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',
 person:'<rect x="8" y="2" width="8" height="7" rx="2"/><path d="M4 12h16v6h-4v4h-3v-5h-2v5H8v-4H4z"/>',
 studio:'<path d="m8 6-6 6 6 6m8-12 6 6-6 6m-3-15-2 18"/>',
 clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l4 3"/>',
 play:'<path d="M6 3 21 12 6 21z"/>',
 arrow:'<path d="m9 5 7 7-7 7"/>'
};
function icons(root=document){root.querySelectorAll('[data-icon]').forEach(e=>e.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true">'+(paths[e.dataset.icon]||'')+'</svg>');}
icons();
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function read(key,fallback){try{return JSON.parse(localStorage.getItem(key))??fallback;}catch{return fallback;}}
function store(key,val){try{localStorage.setItem(key,JSON.stringify(val));}catch{}}
const cloud=new Cloud();
let accessories={...read('boplox.accessories',{})},pendingPlace=null;
let ratings={},sortMode='popular',localMaps=loadStudio(),places=[],user=null,colors={...defaults,...read('boplox.colors',{})},recent=read('boplox.recent',[]),page='home',clean=[],query='';
async function api(path,data,method='POST'){
 if(globalThis.BOPLOX_STATIC)return staticApi(path,data);
 const res=await fetch('/api/'+path,{method:data===undefined?'GET':method,headers:data===undefined?{}:{'Content-Type':'application/json'},body:data===undefined?undefined:JSON.stringify(data)});
 const out=await res.json();if(!res.ok)throw Error(out.error||'Помилка сервера');return out;
}
function reset(){clean.forEach(fn=>fn());clean=[];$('#main').innerHTML='';}
function drawArt(){document.querySelectorAll('canvas[data-art]').forEach(c=>clean.push(paint(c,c.dataset.art,colors,accessories)));}
const rating=id=>ratings[id]||{likes:0,dislikes:0,mine:0,plays:0};
function cards(list){return '<div class="cards">'+list.map(p=>`<article class="card"><div class="art ${esc(p.art)}">${p.thumbnail?'<img class="mapThumbnail" src="'+esc(p.thumbnail)+'" alt="Обкладинка '+esc(p.name)+'">':'<canvas data-art="'+esc(p.art)+'" aria-label="Ілюстрація '+esc(p.name)+'"></canvas>'}</div><div class="cardBody"><h3>${esc(p.name)}</h3><p>${esc(p.description)}</p><div class="votes"><button data-vote="1" data-id="${esc(p.id)}" aria-pressed="${rating(p.id).mine===1}">👍 ${rating(p.id).likes}</button><button data-vote="-1" data-id="${esc(p.id)}" aria-pressed="${rating(p.id).mine===-1}">👎 ${rating(p.id).dislikes}</button><span>${rating(p.id).plays} ігор</span></div><div class="cardFoot"><span class="pill">${esc(p.category)}</span>${p.generatedBy?'<span class="pill aiPill">AI · '+esc(p.generatedBy)+'</span>':''}<span class="cardCount" data-count="${esc(p.id)}">● 0</span><button class="playMini" data-play="${esc(p.id)}">▶ Грати</button>${p.community&&p.owned?'<button class="deleteGameButton" data-delete-community="'+esc(p.uuid)+'">🗑 Видалити</button>':''}</div></div></article>`).join('')+'</div>';}
function render(){
 reset();$$('.nav').forEach(b=>b.classList.toggle('active',b.dataset.page===page));
 let html='';
 if(page==='home'&&!query){
 html=`<section class="hero"><canvas class="heroArt" data-art="hero"></canvas><div class="heroCopy"><span class="tag">BOPLOX · PREVIEW</span><h1>Ласкаво просимо<br>у Boplox</h1><p>Стрибай, досліджуй і змінюй свого блокового героя.</p><button class="primary" data-play="${esc(places[0]?.id||'')}"><i data-icon="play"></i> Грати зараз</button></div></section>
 <div class="sectionHead"><h2>Рекомендовані ігри</h2><button class="linkButton" data-go="games">Усі ігри <i data-icon="arrow"></i></button></div>`+cards([...places].filter(p=>!p.local).sort((a,b)=>rating(b.id).plays-rating(a.id).plays||rating(b.id).likes-rating(a.id).likes).slice(0,6));
 }else if(query||page==='games'||page==='recent'){
 let list=query?places.filter(p=>(p.name+' '+p.description+' '+p.category).toLowerCase().includes(query)):page==='recent'?recent.map(id=>places.find(p=>p.id===id)).filter(Boolean):places;
 if(!query&&page==='games'&&sortMode==='popular')list=[...list].sort((a,b)=>rating(b.id).plays-rating(a.id).plays||rating(b.id).likes-rating(b.id).dislikes-rating(a.id).likes+rating(a.id).dislikes);
 html=`<h1 class="pageTitle">${query?'Результати пошуку':page==='recent'?'Нещодавні ігри':'Усі ігри'}</h1><p class="pageIntro">${query?'Пошук у доступних плейсах.':page==='recent'?'Плейси, які ти вже запускав.':'Обери плейс і вирушай у світ Boplox.'}</p>`+(!query&&page==='games'?`<div class="sortGames"><button class="secondary ${sortMode==='popular'?'chosen':''}" data-sort="popular">За популярністю</button><button class="secondary ${sortMode==='recent'?'chosen':''}" data-sort="recent">Новіші</button></div>`:'')+(list.length?cards(list):'<div class="empty">Нічого не знайдено.</div>');
 }else if(page==='studio'){
 html=studioHTML(localMaps);
 }else if(page==='avatar'){
 html=`<h1 class="pageTitle">Аватар</h1><p class="pageIntro">Налаштуй кольори частин свого R6-персонажа.</p><div class="avatarLayout"><div class="avatarPreview"><canvas data-art="avatar"></canvas></div><section class="panel"><h2>Кольори персонажа</h2>${Object.entries({head:'Голова',torso:'Тулуб',leftArm:'Ліва рука',rightArm:'Права рука',leftLeg:'Ліва нога',rightLeg:'Права нога',hair:'Колір волосся'}).map(([k,l])=>`<div class="colorRow"><b>${l}</b><div class="swatches">${palette.map(c=>`<button class="swatch ${colors[k]===c?'selected':''}" style="background:${c}" data-part="${k}" data-color="${c}" aria-label="${l}: ${c}" aria-pressed="${colors[k]===c}"></button>`).join('')}</div></div>`).join('')}<h2 class="accessoryTitle">Аксесуари</h2><div class="accessories">${Object.entries(accessoryNames).map(([k,l])=>`<button class="secondary ${accessories[k]?'chosen':''}" data-accessory="${k}" aria-pressed="${!!accessories[k]}">${l}</button>`).join('')}</div><button id="resetColors" class="secondary">Скинути кольори</button></section></div>`;
 }
 $('#main').innerHTML=html;icons($('#main'));drawArt();if(page==='studio')bindStudio(localMaps,updateStudio,cloud.client);updateNetworkUI();
}
async function refreshCommunity(){
 if(!cloud.client)return;
 try{
  const [maps,r]=await Promise.all([communityCatalog(cloud.client),getRatings(cloud.client)]);
  places=[...places.filter(p=>!p.community),...maps];ratings=r;
  if(!game.running&&['home','games','recent'].includes(page))render();
 }catch(e){console.warn('Community:',e.message);}
}
window.addEventListener('boplox-community-change',refreshCommunity);
function updateStudio(list){
 localMaps=list;places=[...places.filter(p=>!p.local),...list.map(m=>({...m,local:true,category:'Studio',art:'lab'}))];render();
}
function go(p){page=p;query='';$('#search').value='';render();window.scrollTo(0,0);}
$$('.nav').forEach(b=>b.onclick=()=>go(b.dataset.page));
$('.brand').onclick=e=>{e.preventDefault();go('home');};
$('#search').oninput=e=>{query=e.target.value.trim().toLowerCase();if(!query)page='home';else page='games';render();};
window.addEventListener('keydown',e=>{if(e.key==='/'&&!['INPUT','TEXTAREA'].includes(document.activeElement.tagName)&&!game.running&&!$('#auth').open){e.preventDefault();$('#search').focus();}});
$('#main').onclick=async e=>{
 let b=e.target.closest('button');if(!b)return;
 if(b.dataset.deleteCommunity){
  if(!confirm('Видалити цю опубліковану гру з каталогу для всіх?'))return;
  b.disabled=true;
  try{await deleteCommunity(cloud.client,b.dataset.deleteCommunity);await refreshCommunity();render();}
  catch(err){alert(err.message||String(err));b.disabled=false;}
  return;
 }
 if(b.dataset.sort){sortMode=b.dataset.sort;render();return;}
 if(b.dataset.vote){
  if(!user){authMode('login');$('#auth').showModal();return;}
  const id=b.dataset.id,value=Number(b.dataset.vote);
  try{await vote(cloud.client,id,rating(id).mine===value?0:value);await refreshCommunity();render();}catch(err){alert(err.message);}
  return;
 }
 if(b.dataset.go)go(b.dataset.go);
 if(b.dataset.play)await launch(b.dataset.play);
 if(b.dataset.accessory){let k=b.dataset.accessory;accessories[k]=!accessories[k];if(accessories[k]&&['cap','crown','headphones','foxEars','horns'].includes(k))for(const other of ['cap','crown','headphones','foxEars','horns'])if(other!==k)accessories[other]=false;if(accessories[k]&&['hairShort','hairSpiky','hairLong','hairCurly'].includes(k))for(const h of ['hairShort','hairSpiky','hairLong','hairCurly'])if(h!==k)accessories[h]=false;if(accessories[k]&&['visor','shades'].includes(k))accessories[k==='visor'?'shades':'visor']=false;if(accessories[k]&&['backpack','bot'].includes(k))accessories[k==='backpack'?'bot':'backpack']=false;await saveColors();render();}
 if(b.dataset.part){colors[b.dataset.part]=b.dataset.color;await saveColors();render();}
 if(b.id==='resetColors'){colors={...defaults};await saveColors();render();}
};
async function saveColors(){
 store('boplox.colors',colors);store('boplox.accessories',accessories);
 if(!user){store('boplox.guestColors',colors);return;}
 try{
  if(configured){await cloud.save(colors,accessories);user.colors=colors;user.accessories=accessories;await cloud.setProfile(user);}
  else await api('profile',{colors});
 }catch(e){alert('Не вдалося зберегти: '+e.message);}
}
const game=new Game($('#gameCanvas'));game.network=cloud;setupTouch(game);
const chat=setupChat(game,cloud);
let handlingBan=false;
cloud.onBan=async until=>{
 if(handlingBan)return;handlingBan=true;
 if(game.running)$('#leave').click();
 try{await cloud.logout();}catch{}
 user=null;accessories={};accountUI();render();
 alert('Доступ заблоковано до '+new Date(until).toLocaleString('uk-UA')+'.');
 handlingBan=false;
};
let launching=false;
async function launch(id){
 const p=places.find(x=>x.id===id);if(!p||launching)return;
 if(configured&&!user){pendingPlace=id;authMode('login');$('#auth').showModal();return;}
 launching=true;
 try{
  if(configured&&!p.local)await cloud.ensureAccess();
  const world=p.community?await communityWorld(cloud.client,p.uuid):p.local?createLocalPlace(p):(await import(p.module)).createPlace();
  $('#gameCanvas').hidden=false;$('#gameHud').hidden=false;$('#gameTitle').textContent=p.name;$('#gameHelp').textContent=world.pulse?'Клік — імпульс · V — захопити мишу · WASD — рух · T — чат':world.football?'WASD — рух · F — удар по м’ячу · T — чат':world.drive?'E — сісти / вийти · WASD — керування · T — чат':world.dynamic?'Клік по помаранчевому блоку — передати володіння й штовхнути · WASD — рух':'WASD — рух · Space — стрибок · V — захопити мишу';$('#pause').hidden=true;
  if(!p.local)await cloud.enter(id,user,world.dynamic);if(!p.local&&user)recordPlay(cloud.client,id);
  document.body.classList.add('playing');$('#playerLabels').hidden=false;game.start(world,colors,accessories);chat.start();updateNetworkUI();recent=[id,...recent.filter(x=>x!==id)].slice(0,20);store('boplox.recent',recent);
 }catch(e){document.body.classList.remove('playing');$('#gameCanvas').hidden=true;$('#gameHud').hidden=true;alert('Не вдалося відкрити плейс: '+e.message);}
 finally{launching=false;}
}
function pause(){if(!game.running)return;game.pause(true);$('#pause').hidden=false;}
game.onMenu=()=>{$('#pause').hidden?pause():resume();};
function resume(){game.pause(false);$('#pause').hidden=true;}
$('#gameMenuButton').onclick=pause;$('#resume').onclick=resume;
$('#leave').onclick=()=>{game.stop();chat.stop();cloud.exit();$('#driveStatus').hidden=true;$('#playerLabels').hidden=true;$('#roster').hidden=true;document.body.classList.remove('playing');$('#pause').hidden=true;$('#gameCanvas').hidden=true;$('#gameHud').hidden=true;render();};
let mode='login';
function authMode(m){
 mode=m;let reg=m==='register';
 $('#authTitle').textContent=reg?'Створити акаунт':'Вхід у Boplox';
 $('#authHint').textContent=configured?'Увійди для спільної гри через Supabase.':reg?'Створи акаунт для збереження аватара.':'Увійди, щоб зберігати свого аватара.';
 $('#authSubmit').textContent=reg?'Зареєструватися':'Увійти';
 $('#authSwitch').textContent=reg?'Уже є акаунт? Увійти':'Створити обліковий запис';
 $('#usernameField').hidden=false;
 $('#authForm [name=username]').required=true;
 $('#emailField').hidden=true;$('#authForm [name=email]').required=false;
 if(globalThis.BOPLOX_STATIC&&!configured)$('#authHint').textContent='Демо-акаунт лише в цьому браузері. Не використовуй справжній пароль.';
 $('#authError').textContent='';$('#authForm [name=password]').autocomplete=reg?'new-password':'current-password';
 resetCaptcha();requestAnimationFrame(()=>showCaptcha().catch(e=>{$('#authError').textContent=e.message;}));
}
function accountUI(){$('#accountName').textContent=user?user.username:'Увійти';}
function acceptUser(u){
 refreshCommunity();
 user=u;colors={...defaults,...u.colors};accessories=cleanAccessories(u.accessories||read('boplox.accessories',{}));accountUI();
 if(configured)cloud.connect(user).catch(e=>console.warn(e.message));
}
$('#account').onclick=async()=>{
 if(user){
  if(confirm('Вийти з акаунта '+user.username+'?')){
   try{if(configured)await cloud.logout();else await api('logout',{});
    user=null;refreshCommunity();colors={...defaults,...read('boplox.guestColors',{})};accessories={};store('boplox.colors',colors);accountUI();render();
   }catch(e){alert(e.message);}
  }return;
 }
 pendingPlace=null;authMode('login');$('#auth').showModal();
};
$('#authClose').onclick=()=>{pendingPlace=null;$('#auth').close();};
$('#authSwitch').onclick=()=>authMode(mode==='login'?'register':'login');
$('#authForm').onsubmit=async e=>{
 e.preventDefault();const f=new FormData(e.target);$('#authSubmit').disabled=true;
 try{
  if(mode==='register')store('boplox.guestColors',colors);
  const args={username:f.get('username'),email:f.get('email'),password:f.get('password'),colors,captchaToken:configured?captchaToken():undefined};
  const out=configured?await cloud.auth(mode,args):await api(mode,args);
  if(out.confirm){$('#authError').textContent='Перевір пошту й підтвердь адресу, потім увійди.';authMode('login');$('#authError').textContent='Перевір пошту й підтвердь адресу, потім увійди.';return;}
  acceptUser(out.user);store('boplox.colors',colors);$('#auth').close();e.target.reset();render();
  let id=pendingPlace;pendingPlace=null;if(id)await launch(id);
 }catch(err){$('#authError').textContent=err.message;}finally{resetCaptcha();$('#authSubmit').disabled=false;}
};
function updateNetworkUI(){
 const online=cloud.status==='online';
 $('#onlineBadge').classList.toggle('connected',online);
 $('#onlineCount').textContent=online?cloud.lobbyPlayers.length+' онлайн':cloud.status==='connecting'&&user?'Підключення…':'Офлайн';
 const active=cloud.lobbyPlayers.filter(p=>p.place);
 const list=$('#liveList');list.replaceChildren();
 if(!active.length){list.textContent=configured?'Ніхто поки не грає':'Supabase не налаштовано';}
 else for(const p of active.slice(0,5)){
  const line=document.createElement('div');line.className='liveItem';
  line.textContent=(p.name||'Player')+' · '+(places.find(x=>x.id===p.place)?.name||p.place);list.append(line);
 }
 document.querySelectorAll('[data-count]').forEach(el=>el.textContent='● '+active.filter(p=>p.place===el.dataset.count).length);
 const members=cloud.members?[...cloud.members.values()]:[];
 $('#roomCount').textContent=cloud.ready?members.length:1;
 const own=$('#ownershipStatus');own.hidden=!game.place?.dynamic||!game.running;
 if(!own.hidden){const owner=cloud.owner===cloud.sid?'ти':cloud.members?.get(cloud.owner)?.name||(configured?'підключення…':'локально');own.textContent='Власник блока · '+owner;}
 const roster=$('#rosterList');roster.replaceChildren();
 for(const p of (members.length?members:[{name:user?.username||'Ти'}])){
  const row=document.createElement('div');row.textContent=p.name||'Player';roster.append(row);
 }
}
cloud.onChange=updateNetworkUI;
$('#rosterButton').onclick=()=>{$('#roster').hidden=!$('#roster').hidden;};
window.addEventListener('keydown',e=>{if(game.running&&e.code==='Tab'){e.preventDefault();$('#roster').hidden=!$('#roster').hidden;}});
async function init(){
 try{
  const out=await api('places');places=out.places;updateStudio(localMaps);
  const u=configured?await cloud.init():(await api('session')).user;
  if(u)acceptUser(u);else refreshCommunity();
 }catch(e){if(e.banned){await cloud.logout();alert(e.message);}console.warn(e.message);if(!places.length){$('#main').innerHTML='<div class="empty">Не вдалося завантажити плейси.</div>';return;}}
 render();
}
init();
