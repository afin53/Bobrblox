import {validate,createLocalPlace} from './studio.js';
import {hasProfanity,filterText} from './profanity.js';
export async function communityCatalog(client){
 if(!client)return [];
 const rows=[];
 for(let from=0;;from+=100){
  const {data,error}=await client.from('boplox_public_places').select('id,name:data->>name,description:data->>description,thumbnail:data->>thumbnail,generatedBy:data->>generatedBy').order('created_at',{ascending:false}).range(from,from+99);
  if(error)throw error;
  rows.push(...data);if(data.length<100)break;
 }
 return rows.map(r=>({id:'community-'+r.id,community:true,uuid:r.id,name:filterText(r.name||'Карта'),description:filterText(r.description||''),generatedBy:filterText(r.generatedBy||''),thumbnail:/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(r.thumbnail||'')?r.thumbnail:'',category:'Спільнота',art:'garden'}));
}
export async function communityWorld(client,id){
 const {data,error}=await client.from('boplox_public_places').select('data').eq('id',id).single();
 if(error)throw error;return createLocalPlace(data.data);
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
