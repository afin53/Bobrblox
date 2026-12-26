import assert from 'node:assert/strict';
import {filterText,hasProfanity} from '../web/profanity.js';
import {avatar,defaults,accessoryNames} from '../web/engine.js';
import {cleanAccessories} from '../web/cloud.js';
for(const word of ['хуй','піздець','сука','fuck','SHIT','хyй','х.у.й','ху\u200bй','ебать','довбойоб']){
 assert(hasProfanity(word),word);
 assert(!filterText(word).includes(word),word);
}
for(const phrase of ['Привіт, команда!','меблі та хліб','Scunthorpe','класна гра','Player_123']){
 assert.equal(filterText(phrase),phrase);
}
assert.equal(filterText('Привіт, fuck!'),'Привіт, ••••!');
for(const key of ['foxEars','horns','shades','armor','tail','bot']){
 assert(accessoryNames[key]);assert(cleanAccessories({[key]:true})[key]);
 assert(avatar([0,0,0],defaults,0,0,{[key]:true}).length>avatar([0,0,0]).length);
}
console.log('Language filtering and new accessories passed.');
