export function setupTouch(game){
 const root=document.querySelector('#touchPad'),stick=document.querySelector('#stick'),knob=document.querySelector('#stickKnob'),toggle=document.querySelector('#touchToggle');
 const capable=navigator.maxTouchPoints>0||matchMedia('(any-pointer: coarse)').matches;
 if(!capable)return;
 document.body.classList.add('touchCapable','touchControls');toggle.hidden=false;
 game.touchKeys=new Set();let pointer=null;
 const reset=()=>{pointer=null;game.touchKeys.clear();knob.style.transform='translate(0,0)';};
 const move=e=>{
  const r=stick.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2,max=r.width*.31,mag=Math.hypot(x,y),k=mag>max?max/mag:1;
  knob.style.transform='translate('+x*k+'px,'+y*k+'px)';game.touchKeys.clear();
  if(mag<r.width*.10)return;
  if(x>max*.38)game.touchKeys.add('KeyD');if(x<-max*.38)game.touchKeys.add('KeyA');
  if(y>max*.38)game.touchKeys.add('KeyS');if(y<-max*.38)game.touchKeys.add('KeyW');
 };
 stick.addEventListener('pointerdown',e=>{if(!game.running||game.paused||pointer!==null)return;e.preventDefault();pointer=e.pointerId;stick.setPointerCapture(pointer);move(e);});
 stick.addEventListener('pointermove',e=>{if(e.pointerId===pointer)move(e);});
 for(const ev of ['pointerup','pointercancel','lostpointercapture'])stick.addEventListener(ev,e=>{if(e.pointerId===pointer)reset();});
 document.querySelector('#touchJump').onclick=()=>{if(game.running&&!game.paused)game.jump=true;};
 document.querySelector('#touchUse').onclick=()=>{if(game.running&&!game.paused)game.interact();};
 document.querySelector('#touchAction').onclick=()=>{if(game.running&&!game.paused){game.football?.kick();game.arena?.fire();}};
 toggle.onclick=()=>{document.body.classList.toggle('touchControls');reset();};
 window.addEventListener('blur',reset);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)reset();});
 root.addEventListener('contextmenu',e=>e.preventDefault());
 game.resetTouch=reset;
}
