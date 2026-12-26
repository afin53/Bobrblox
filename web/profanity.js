// Basic multilingual moderation for public text. Keep ordinary words intact.
const cyrRoots=['хуй','хуя','хуе','хує','хуї','хую','пизд','пізд','пизж','піжд','ебать','ебан','ебл','ебуч','ебал','ебаш','ебат','їбат','їбан','їбл','їбу','бляд','блят','бляц','сука','суки','суки','мудак','мудил','довбойоб','довбоїб','гандон','срака','сраки','пошелнах','пішовнах'];
const enRoots=['fuck','shit','bitch','cunt','motherfuck','asshole','bullshit','dickhead','bastard'];
const latinToCyr={a:'а',c:'с',e:'е',i:'і',o:'о',p:'р',x:'х',y:'у',k:'к',m:'м',t:'т',b:'в',h:'н'};
const cyrToLatin={'а':'a','с':'c','е':'e','і':'i','о':'o','р':'p','х':'x','у':'y','к':'k','м':'m','т':'t','в':'b','н':'h'};
const starts=(word,roots)=>roots.some(root=>word.startsWith(root));
function offending(raw){
 let w=raw.normalize('NFKC').toLowerCase().replace(/[\u200b-\u200f\u2060\ufeff._*\-]/gu,'');
 if(/[а-яіїєґ]/u.test(w)){
  const c=[...w].map(x=>latinToCyr[x]||x).join('');
  if(starts(c,cyrRoots)||starts(c.replace(/^по|^на|^за|^ви|^вы|^до|^про|^пере/u,''),cyrRoots))return true;
 }
 const e=[...w].map(x=>cyrToLatin[x]||x).join('');
 return starts(e,enRoots);
}
export function filterText(value){
 return String(value??'').replace(/[\p{L}\p{N}\u200b-\u200f\u2060\ufeff]+(?:[._*\-]+[\p{L}\p{N}\u200b-\u200f\u2060\ufeff]+)*/gu,word=>offending(word)?'•'.repeat(Math.min(12,[...word].length)):word);
}
export const hasProfanity=value=>filterText(value)!==String(value??'');
