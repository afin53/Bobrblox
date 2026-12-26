// Only a user with GitHub write access can publish executable modules.
const repo='afin53/Bobrblox';
export async function publishJavaScript({token,name,description,place,engine,thumbnail},request=fetch){
 if(!token?.trim())throw Error('Потрібен GitHub-токен із правом Contents: write.');
 if(!name?.trim()||name.length>40)throw Error('Назва має містити до 40 символів.');
 if(!place?.trim()||place.length>100000||engine.length>100000)throw Error('Перевір розмір JS.');
 const {parse}=await import('./vendor/acorn.mjs');
 function parseModule(src,label){
  try{return parse(src,{ecmaVersion:'latest',sourceType:'module'});}catch(e){throw Error(label+' · '+e.message);}
 }
 const ast=parseModule(place,'Place');
 const exportsPlace=ast.body.some(n=>n.type==='ExportNamedDeclaration'&&
  (n.declaration?.id?.name==='createPlace'||n.specifiers?.some(s=>s.exported?.name==='createPlace')));
 if(!exportsPlace)throw Error('Place має експортувати createPlace.');
 if(engine.trim())parseModule(engine,'Engine');
 if(place.includes('./custom-engine.js')&&!engine.trim())throw Error('Додай код Engine.');
 const id='studio-'+crypto.randomUUID().slice(0,12);
 const module=place.replaceAll('./custom-engine.js','./'+id+'.engine.js');
 async function api(path,method='GET',body){
  const res=await request('https://api.github.com/repos/'+repo+path,{method,headers:{Accept:'application/vnd.github+json',Authorization:'Bearer '+token.trim(),'X-GitHub-Api-Version':'2022-11-28',...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})});
  const data=await res.json();if(!res.ok)throw Error(res.status===401||res.status===403?'GitHub відхилив доступ. Перевір токен і права.':data.message||'Помилка GitHub');return data;
 }
 const ref=await api('/git/ref/heads/main'),commit=await api('/git/commits/'+ref.object.sha);
 const manifest={id,name:name.trim(),description:String(description||'').slice(0,140),category:'Studio',art:'garden',module:'/places/'+id+'.js',order:100};
 if(typeof thumbnail==='string'&&thumbnail.length<500000&&/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(thumbnail))manifest.thumbnail=thumbnail;
 const tree=[{path:'places/'+id+'.js',mode:'100644',type:'blob',content:module},
 {path:'places/'+id+'.place.json',mode:'100644',type:'blob',content:JSON.stringify(manifest,null,2)+'\n'}];
 if(engine.trim())tree.push({path:'places/'+id+'.engine.js',mode:'100644',type:'blob',content:engine});
 const t=await api('/git/trees','POST',{base_tree:commit.tree.sha,tree});
 const c=await api('/git/commits','POST',{message:'Publish Studio place '+id,tree:t.sha,parents:[ref.object.sha]});
 await api('/git/refs/heads/main','PATCH',{sha:c.sha,force:false});
 return 'https://github.com/'+repo+'/commit/'+c.sha;
}
