import assert from 'node:assert/strict';
import {createLocalPlace,validate,example,masterPrompt,megaObbyJSON} from '../web/studio.js';
import {avatar,defaults} from '../web/engine.js';
const world=createLocalPlace({...example,baseplates:[{p:[5,0,5],size:[6,4],c:'#88aa77'}],
 clouds:[{p:[2,12,3],scale:2}],viewDistance:24,
 gui:{title:'Сад',text:'Привіт',buttons:[{label:'Дзвін',type:'sound',sound:'bell'}]},
 rules:[{type:'sound',p:[0,0,0],radius:2,sound:'bell'},{type:'message',p:[0,0,0],radius:2,text:'Привіт'}]});
assert.equal(world.clouds[0].scale,2);assert.equal(world.parts.length,3);
assert.equal(world.gui.buttons[0].sound,'bell');assert.equal(world.viewDistance,24);
let sounds=0;const game={pos:[0,0,0],vel:[0,0,0],playSound:()=>sounds++};
world.onUpdate(.1,game);world.onUpdate(.1,game);assert.equal(sounds,1);assert.equal(world.status,'Привіт');
game.pos=[10,0,10];world.onUpdate(.1,game);game.pos=[0,0,0];world.onUpdate(.1,game);assert.equal(sounds,2);
assert(masterPrompt.includes('baseplates'));assert(masterPrompt.includes('gui.panels'));assert(masterPrompt.includes('bottom-center'));
const multi=validate({...example,gui:{panels:[{title:'HUD',position:'top-right',offsetX:-12,offsetY:24,width:300},{title:'Menu',position:'center'}]}});
assert.equal(multi.gui.panels.length,2);assert.equal(multi.gui.panels[0].position,'top-right');assert.equal(multi.gui.panels[0].offsetX,-12);
const mega=validate(megaObbyJSON());assert.equal(mega.parts.length,177);assert.equal(mega.rules.length,9);assert.equal(mega.gui.panels.length,2);
assert(avatar([0,0,0],defaults,0,0,{hairCurly:true}).length>avatar([0,0,0]).length);
assert.equal(validate({...example,viewDistance:1000}).viewDistance,100);
console.log('Studio extras and hair validated.');
