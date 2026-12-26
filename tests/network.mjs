// In-memory Realtime transport test. This does not replace a live Supabase test.
import assert from 'node:assert/strict';
import {webcrypto} from 'node:crypto';
globalThis.crypto=webcrypto;
const {Cloud,stepBody}=await import('../web/cloud.js');
const topics=new Map();
function flush(){return new Promise(r=>setTimeout(r,5));}
function notify(topic){for(const c of topics.get(topic)||[])queueMicrotask(()=>c.fire('presence','sync',{}));}
class Channel{
 constructor(topic,opts){this.topic=topic;this.opts=opts;this.handlers=[];this.key=opts.config.presence.key;}
 on(type,filter,fn){this.handlers.push({type,event:filter.event,fn});return this;}
 fire(type,event,data){for(const h of this.handlers)if(h.type===type&&h.event===event)h.fn(data);}
 subscribe(fn){const group=topics.get(this.topic)||new Set();topics.set(this.topic,group);group.add(this);queueMicrotask(()=>fn('SUBSCRIBED'));return this;}
 async track(data){this.data=structuredClone(data);notify(this.topic);return 'ok';}
 presenceState(){return Object.fromEntries([...(topics.get(this.topic)||[])].filter(c=>c.data).map(c=>[c.key,[c.data]]));}
 async send(msg){for(const c of topics.get(this.topic)||[])if(c!==this||this.opts.config.broadcast?.self)queueMicrotask(()=>c.fire('broadcast',msg.event,{payload:structuredClone(msg.payload)}));return 'ok';}
}
const messages=[];
const client={async rpc(name,args){
 if(name==='boplox_chat_submit'){messages.push({id:String(messages.length),name:'Alice',text:args.p_text});return {data:{status:'ok'}};}
 return {data:null};
},from(){return {select(){return this;},eq(){return this;},order(){return this;},async limit(){return {data:[...messages].reverse()};}};},channel:(t,o)=>new Channel(t,o),async removeChannel(c){topics.get(c.topic)?.delete(c);notify(c.topic);}};
const a=new Cloud(client),b=new Cloud(client);a.sid='a';b.sid='b';a.joined=1;b.joined=2;
const profile=name=>({username:name,colors:{},accessories:{cap:true}});
await a.connect(profile('Alice'));await b.connect(profile('Bob'));await flush();
assert.equal(a.lobbyPlayers.length,2);
const body={p:[0,3,0],v:[0,0,0],s:[1.5,1.5,1.5],c:'#ffb34d'};
await a.enter('network',profile('Alice'));a.initBody(body);await flush();
await b.enter('network',profile('Bob'));b.initBody(body);await flush();
assert.equal(a.host,'a');assert.equal(b.host,'a');assert.equal(b.owner,'a');
let received=null;b.onChat=m=>received=m;
assert.equal((await a.chat('Привіт!')).status,'ok');await b.pollChat();
assert.deepEqual(received,{name:'Alice',text:'Привіт!'});
const game=p=>({pos:p,facing:0,vel:[0,0,0],place:{parts:[]}});
a.tick(.1,game([0,0,5]));b.tick(.1,game([0,0,4]));await flush();
assert(a.peers.has('b'));assert(b.peers.has('a'));
b.claim([0,0,4],[3,9,-4]);await flush();
assert.equal(a.owner,'b');assert.equal(b.owner,'b');
b.tick(.1,game([0,0,4]));await flush();assert.deepEqual(a.body.p,b.body.p);
await b.exit();await flush();assert.equal(a.owner,'a');
const falling={p:[0,2,0],v:[0,-4,0]};for(let i=0;i<100;i++)stepBody(falling,.02,[1,1,1]);
assert(falling.p[1]>=.5);
await a.exit();await a.disconnect();await b.disconnect();
console.log('Presence, movement, ownership transfer, recovery and physics passed.');
