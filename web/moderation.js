let device;
export function deviceId(){
 if(device)return device;
 try{device=localStorage.getItem('boplox.device');if(!device){device=crypto.randomUUID();localStorage.setItem('boplox.device',device);}}
 catch{device=crypto.randomUUID();}
 return device;
}
export function banMessage(until){
 return 'Доступ заблоковано до '+new Date(until).toLocaleString('uk-UA')+'.';
}
export async function access(client){
 if(!client)return null;
 const {data,error}=await client.rpc('boplox_access',{p_device:deviceId()});
 if(error)throw Error('Не вдалося перевірити доступ. Спробуй пізніше.');
 return data||null;
}
