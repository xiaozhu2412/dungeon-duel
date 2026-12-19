const stone=new Image()
stone.src='floor.png'
let tiles,objects=[],shards=[]
function terrain(){
 if(!tiles||stone.naturalWidth&&!tiles.ready){
  tiles=document.createElement('canvas')
  tiles.width=2304;tiles.height=1536
  const ctx=tiles.getContext('2d')
  const box=(x,y,w,h,color)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h)}
  box(0,0,2304,1536,'#344560')
  if(stone.naturalWidth){
   tiles.ready=true
   for(let y=0;y<1536;y+=384)for(let x=0;x<2304;x+=384)ctx.drawImage(stone,x,y,384,384)
  }
  ctx.save();ctx.translate(1152,768)
  box(-2,-138,4,276,'#d6ae762e')
  for(let i=0;i<16;i++){
   ctx.rotate(Math.PI/8)
   box(-4,111,8,21,'#cca36e')
   box(-7,116,14,6,'#f2cc8a')
  }
  ctx.restore()
  for(const [x,y,w,h] of arena.walls){
   box(x-7,y-5,w+14,h+24,'#070c1988')
   box(x,y,w,h+10,'#101422')
   for(let j=y;j<y+h;j+=64)for(let i=x;i<x+w;i+=64){
    const alt=(i+j)%128
    box(i+2,j,60,61,'#26334b')
    box(i+2,j,60,36,alt?'#52637e':'#5b6c89')
    box(i+5,j,54,5,'#97abc0')
    box(i+3,j+5,4,27,'#7489a1')
    box(i+8,j+9,46,20,alt?'#495a75':'#50617a')
    box(i+1,j+32,62,5,'#182137')
    box(i+3,j+38,59,4,'#455476')
    box(i+30,j+39,4,23,'#121a30')
    if((i*7+j*13)%320===0){
     for(let v=0;v<6;v++)box(i+4+v*6,j+25+v%3*4,8,8+v%2*9,v%2?'#395f56':'#527863')
    }
   }
  }
 }
 c.drawImage(tiles,0,0)
}
function syncObjects(list){
 for(let i=0;i<list.length;i++){
  const o=list[i]
  if(o.dead&&!objects[i]?.dead&&objects[i]){
   for(let j=0;j<20;j++){
    const a=j*2.4,r=20+Math.random()*46
    shards.push({x:o.x,y:o.y,dx:Math.cos(a)*r,dy:Math.sin(a)*r,time:performance.now(),kind:o.kind})
   }
  }
 }
 objects=list
}
function scenery(t){
 for(const o of objects){
  const {x,y}=o
  c.save();c.translate(x,y)
  if(o.dead){
   for(let j=0;j<6;j++)rect(Math.cos(j*4)*20,Math.sin(j*4)*10,6,4,o.kind?'#8c5246':'#805636')
   c.restore();continue
  }
  c.fillStyle='#080b19aa';c.beginPath();c.ellipse(1,8,29,11,0,0,7);c.fill()
  if(o.hit)c.translate(Math.sin(t)*3,0)
  if(!o.kind){
   rect(-26,-39,52,52,'#241921')
   rect(-23,-36,46,45,'#824427')
   for(let k=-19;k<20;k+=10){
    rect(k,-33,8,39,'#a96032');rect(k,-29,2,18,'#cf8642')
   }
   for(const j of [-36,-28,3]){
    rect(-23,j,46,6,'#bd7537');rect(-23,j,46,2,'#f2b460')
   }
   for(let j=0;j<10;j++){
    rect(-20+j*4,-1-j*3,7,6,'#603521')
    rect(-20+j*4,-3-j*3,7,4,'#e39b48')
   }
   for(const a of [-22,15])for(const b of [-30,2]){
    rect(a,b,7,7,'#404453');rect(a+1,b,5,3,'#a5b4bd')
   }
  }else{
   rect(-14,-32,28,41,'#361f2a');rect(-20,-23,40,25,'#331d29')
   rect(-16,-22,32,24,'#ac4936');rect(-11,-30,22,36,'#d06d40')
   rect(7,-23,8,24,'#953d32');rect(-14,-36,28,8,'#f09b55')
   rect(-10,-35,20,4,'#462333');rect(-16,-14,32,5,'#ffbd69')
   rect(-11,-23,6,8,'#ffd58b');rect(-9,0,18,5,'#924332')
  }
  c.restore()
 }
 shards=shards.filter(s=>{
  const u=(t-s.time)/530
  if(u>=1)return false
  c.save();c.globalAlpha=1-u*u;c.translate(s.x+s.dx*u,s.y+s.dy*u-20-125*u+145*u*u);c.rotate(u*s.dx/4)
  rect(-4,-3,9,s.kind?7:4,s.kind?'#ff9662':'#ffc16b');c.restore();return true
 })
}
