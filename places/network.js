export function createPlace(){
 return {
  spawn:[0,0,7],ground:{size:100,color:'#91a8bd',grid:'#778da2'},
  parts:[
   {p:[-5,.5,0],s:[3,1,3],c:'#5379bc'},
   {p:[5,.5,0],s:[3,1,3],c:'#53ad9f'},
   {p:[0,1,-8],s:[5,2,2],c:'#7d87bc'}
  ],npcs:[],
  dynamic:{id:'ownership-box',p:[0,3,0],v:[0,0,0],s:[1.5,1.5,1.5],c:'#ffb34d'}
 };
}
