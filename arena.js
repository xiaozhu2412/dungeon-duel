const arena=(()=>{
 const walls=[],lights=[]
 function block(x,y,w,h){walls.push([x*64,y*64,w*64,h*64])}
 block(0,0,36,1);block(0,23,36,1);block(0,1,1,22);block(35,1,1,22)
 for(const [x,y,w,h] of [[7,1,2,5],[4,7,5,1],[11,4,4,2],[12,9,1,6],[16,7,4,1],[3,11,4,2],[9,16,2,2],[6,18,2,3],[15,2,1,1]]){
  block(x,y,w,h);block(36-x-w,24-y-h,w,h)
 }
 for(const [x,y,w,h] of walls)if(y<1408)for(let i=0;i<w;i+=320)lights.push([x+i+32,y+h-22])
 function blocked(x,y,r=0){return walls.some(([a,b,w,h])=>x+r>=a&&x-r<a+w&&y+r>=b&&y-r<b+h)}
 function step(p,solid=()=>false){
  const [x,y]=p.input,k=(p.hero==='剑士'?220:200)*(p.buffs?.加速?1.3:1)*(p.slow ? .55 : 1)/30/Math.max(1,Math.hypot(x,y))
  const ox=p.x,oy=p.y
  if(!blocked(p.x+x*k,p.y,16)&&!solid(p.x+x*k,p.y,16))p.x+=x*k
  if(!blocked(p.x,p.y+y*k,16)&&!solid(p.x,p.y+y*k,16))p.y+=y*k
  if(x)p.face=-x
  p.walk=ox!==p.x||oy!==p.y
 }
 return {walls,lights,blocked,step}
})()
if(typeof module!=='undefined')module.exports=arena

