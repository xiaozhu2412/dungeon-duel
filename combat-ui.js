let effects=[],ticks=5400,mx=null,my=0,originX=0,originY=0,lastAim=0
canvas.style.cursor='crosshair'
function aim(extra={}){
 const p=players[me]
 const dx=mx===null?p.face*-100:mx*canvas.width/innerWidth+originX-p.x
 const dy=mx===null?0:my*canvas.height/innerHeight+originY-p.y
 send({angle:Math.atan2(dy,dx),range:Math.hypot(dx,dy),...extra})
}
function listen(type,fn){window.addEventListener(type,fn,{signal:controller.signal})}
listen('mousemove',e=>{mx=e.clientX;my=e.clientY})
listen('mousedown',e=>{if(!e.button){mx=e.clientX;my=e.clientY;aim({fire:true})}})
listen('mouseup',e=>{if(!e.button)send({fire:false})})
listen('blur',()=>send({fire:false}))
listen('keydown',e=>{
 const skill=['','KeyQ','KeyE','KeyR'].indexOf(e.code)
 if(skill>0&&!e.repeat)aim({skill})
})
function arc(x,y,r,color,start=0,end=7,width=4){
 c.beginPath();c.strokeStyle=color;c.lineWidth=width;c.arc(x,y,r,start,end);c.stroke()
}
function drawShots(){
 for(const b of effects){
  const color={wave:'#ffd679',ice:'#58e5ff',orb:'#d8acff',zone:'#ac87ff'}[b.kind]
  if(b.kind==='zone'){
   glow(b.x,b.y,116,'#af66ff99');arc(b.x,b.y,116,color)
   arc(b.x,b.y,95,color,b.life/8,b.life/8+5)
  }else{
   glow(b.x,b.y,42,color)
   if(b.kind==='wave'){const a=Math.atan2(b.ys,b.xs);arc(b.x,b.y,42,color,a-1.3,a+1.3,9)}
   else arc(b.x,b.y,7,'white',0,7,6)
  }
 }
}
function hud(w,h,p){
 c.font='bold 18px sans-serif';c.textAlign='left';c.fillStyle='white'
 rect(16,16,268,78,'#101627eb')
 for(let i=0;i<Math.ceil(p.hp/10);i++){
  const x=28+i*20
  for(const [j,row] of ['01010','11111','11111','01110','00100'].entries())
   for(let k=0;k<5;k++)if(row[k]==='1')rect(x+k*3,31+j*3,3,3,'#ff596a')
 }
 for(let i=0;i<Math.ceil(p.shield/10);i++){
  const x=30+i*21
  rect(x,59,15,12,'#6dcfff');rect(x+4,71,7,4,'#6dcfff');rect(x+2,61,10,3,'white')
 }
 c.fillStyle='#fff';c.fillText(p.hp+' / '+p.shield,156,74)
 c.textAlign='center'
 const sec=Math.ceil(ticks/30)
 rect(w/2-105,16,210,50,'#101627eb');c.fillStyle='#ffe2ad'
 c.fillText(p.score+'     '+Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0')+'     '+players[1-me].score,w/2,48)
 c.fillText('Esc 退出',w-65,45)
 const labels=p.mage?['魔法球','闪现','冰霜','魔法阵']:['挥剑','突进','旋风斩','剑气']
 labels.forEach((label,i)=>{
  const x=w/2-220+i*111
  rect(x,h-84,104,68,'#101627ee')
  rect(x,h-84,104,4,p.cd[i]?'#637080':'#ffce79')
  c.fillStyle='#fff';c.fillText(['左键','Q','E','R'][i],x+52,h-57)
  c.fillStyle='#ffce79';c.fillText(p.cd[i]&&i?(p.cd[i]/30).toFixed(1)+'s':label,x+52,h-30)
 })
 if(p.dead||!ticks){
  rect(0,h/2-52,w,104,'#101627ec');c.fillStyle='white';c.font='bold 30px sans-serif'
  const d=p.score-players[1-me].score
  c.fillText(ticks?Math.ceil(p.dead/30)+' 秒后复活':(d===0?'平局':d>0?'胜利':'落败')+'   ·   Esc 返回主页',w/2,h/2+10)
 }
}
