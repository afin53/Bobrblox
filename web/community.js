import {validate,createLocalPlace} from './studio.js';
import {hasProfanity,filterText} from './profanity.js';
export async function communityCatalog(client){
 if(!client)return [];
 const rows=[];
 for(let from=0;;from+=100){
  const {data,error}=await client.from('boplox_public_places').select('id,user_id,name:data->>name,description:data->>description,thumbnail:data->>thumbnail,generatedBy:data->>generatedBy').order('created_at',{ascending:false}).range(from,from+99);
  if(error)throw error;
  rows.push(...data);if(data.length<100)break;
 }
 const {data:{user}}=await client.auth.getUser();
 return rows.map(r=>({id:'community-'+r.id,community:true,uuid:r.id,owned:!!user&&r.user_id===user.id,name:filterText(r.name||'Карта'),description:filterText(r.description||''),generatedBy:filterText(r.generatedBy||''),thumbnail:/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(r.thumbnail||'')?r.thumbnail:'',category:'Спільнота',art:'garden'}));
}
export async function communityWorld(client,id){
 const {data,error}=await client.from('boplox_public_places').select('data').eq('id',id).single();
 if(error)throw error;return createLocalPlace(data.data);
}
export async function myCommunityCatalog(client){
 if(!client)return [];
 const {data:{user},error:authError}=await client.auth.getUser();
 if(authError||!user)throw Error('Спочатку увійди в акаунт.');
 const {data,error}=await client.from('boplox_public_places')
  .select('id,name:data->>name,description:data->>description,thumbnail:data->>thumbnail,generatedBy:data->>generatedBy,created_at')
  .eq('user_id',user.id).order('created_at',{ascending:false});
 if(error)throw error;
 return data.map(r=>({id:r.id,name:filterText(r.name||'Карта'),description:filterText(r.description||''),generatedBy:filterText(r.generatedBy||''),created_at:r.created_at}));
}
export async function deleteCommunity(client,id){
 if(!client)throw Error('Supabase недоступний.');
 if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(id)))throw Error('Некоректний ID карти.');
 const {data:{user},error:authError}=await client.auth.getUser();
 if(authError||!user)throw Error('Спочатку увійди в акаунт.');
 const {data,error}=await client.from('boplox_public_places').delete().eq('id',id).eq('user_id',user.id).select('id').maybeSingle();
 if(error)throw error;
 if(!data)throw Error('Карту не знайдено або вона належить іншому користувачу.');
}
export async function publishCommunity(client,raw){
 if(!client)throw Error('Supabase недоступний.');
 const m=validate(raw);if(hasProfanity(m.name)||hasProfanity(m.description))throw Error('Зміни образливі слова в назві або описі.');
 const {data:{user},error:authError}=await client.auth.getUser();if(authError||!user)throw Error('Спочатку увійди в акаунт.');
 const {error}=await client.from('boplox_public_places').insert({data:m});
 if(error)throw Error(error.message);
}
export async function getRatings(client){
 if(!client)return {};
 const {data,error}=await client.rpc('boplox_ratings');if(error)throw error;
 return Object.fromEntries(data.map(r=>[r.game_id,{likes:Number(r.likes),dislikes:Number(r.dislikes),mine:r.mine,plays:Number(r.plays)}]));
}
export async function vote(client,id,value){
 const {error}=await client.rpc('boplox_vote',{p_game_id:id,p_value:value});if(error)throw Error(error.message);
}
export function recordPlay(client,id){if(client)client.rpc('boplox_play',{p_game_id:id}).then(()=>{}).catch(()=>{});}
