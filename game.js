function startGame({players,me},send){
 const canvas=document.createElement('canvas'),c=canvas.getContext('2d')
 canvas.style='position:fixed;inset:0;width:100%;height:100%;background:#090d18'
 document.body.append(canvas);document.body.style.overflow="hidden"
 const art=Array.from({length:4},(_,i)=>Array.from({length:i?6:7},(_,j)=>{
  const img=new Image();img.src='s'+i+j+'.png';return img
 }))
 let target=structuredClone(players),id,last=performance.now(),cx=players[me].x,cy=players[me].y
 const keys=new Set(), controller=new AbortController()
const action=[5,12,6,3,2].map((n,i)=>Array.from({length:n},(_,j)=>{
 const img=new Image();img.src="a"+i+"_"+j+".png";return img
}))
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
 if(e.code==="KeyF"&&!e.repeat)send({use:true})
 if(skill>0&&!e.repeat)aim({skill})
})
function arc(x,y,r,color,start=0,end=7,width=4){
 c.beginPath();c.strokeStyle=color;c.lineWidth=width;c.arc(x,y,r,start,end);c.stroke()
}
const frost=new Image(),slash=new Image(),trails=[],bursts=[]
frost.src=window.frostURL||'frost.png'
slash.src=window.slashURL||'slash.png'
let monsters=[],loot=[]
const frames=window.slimeData?.map(row=>row.map(seq=>seq.map(([src,box])=>{
 const img=new Image();img.src=src;return {img,box}
})))
function whirlwind(x,y,t){
 c.save();c.globalCompositeOperation='lighter'
 for(let j=0;j<135;j++){
  const u=(j%45)/45,a=t*.027+(j/45|0)*2.094-u*2.65
  const r=108-u*28+Math.sin(5*j+t*.016)*8
  const px=x+Math.cos(a)*r,py=y-16+Math.sin(a)*r*.82
  c.globalAlpha=1-u
  if(j%3===0)glow(px,py,25,'#a4420b')
  const size=9-u*6
  rect(px,py,size,size,j%3?'#ff8628':'#fffac0')
  rect(px+Math.cos(a)*u*46,py+Math.sin(a)*u*40,4,4,'#ffce4a')
 }
 c.restore()
}
function drawMonsters(t){
 c.save();c.textAlign='center';c.font='bold 16px sans-serif'
 for(const d of loot){
  const y=d.y+Math.sin(t/200)*4
  glow(d.x,y,40,'#ffd579aa')
  rect(d.x-10,y-10,20,20,'#463434')
  rect(d.x-7,y-7,14,14,d.kind==='生命'?'#ff6067':d.kind==='护盾'?'#6fd6ff':'#ffe488')
  c.fillStyle='#ffefbf';c.fillText(d.kind,d.x,y-20)
 }
 for(const m of monsters){
  const {x,y,type,boss}=m
  if(m.warn&&!m.dead){
   c.save();c.translate(x,y);c.rotate(m.angle)
   c.fillStyle='#ff413c55'
   if(type===2){arc(0,0,m.radius,'#ff604b');c.fill()}
   else{rect(0,-29,m.radius,58,'#ff443c65');rect(0,-2,m.radius,4,'#ffb563')}
   c.restore()
  }
  const seq=frames?.[type][m.dead?3:m.hit?2:m.charge?1:0]
  if(!seq)continue
  const index=m.dead?Math.floor((20-m.dead)*seq.length/20):Math.floor(t/110)%seq.length
  const {img,box}=seq[index]
  if(!img.naturalWidth||!box)continue
  const [l,b,r,h]=box,k=boss?.32:type===2?.20:.39
  const width=(r-l)*k,height=(h-b)*k
  const rise=m.dead||m.warn?0:Math.abs(Math.sin(t/160+x*.001))*8
  c.save();c.translate(x,y)
  c.fillStyle='#0a0a2177';c.beginPath();c.ellipse(0,1,width*.43,9,0,0,7);c.fill()
  if(Math.cos(m.angle||0)>0)c.scale(-1,1)
  if(m.hit>5)c.filter='brightness(2)'
  c.drawImage(img,l,b,r-l,h-b,-width/2,-height-rise,width,height)
  c.restore()
  if(m.dead)continue
  const top=y-(boss?125:type===2?84:54),w=boss?138:56
  rect(x-w/2,top,w,6,'#251a27');rect(x-w/2,top,w*m.hp/m.max,5,boss?'#ffcc52':'#fb666d')
  if(boss||m.hit||m.warn){
   c.fillStyle='#fff2b8';c.fillText(m.hit?'-'+m.damage:m.warn?'！':'史莱姆之王',x,top-7)
  }
 }
 c.restore()
}

function blink(a,b){
 const now=performance.now()
 for(let j=0;j<(b.mage?65:144);j++){
  const r=j/(b.mage?64:143)
  trails.push({mage:b.mage,x:a.x+(b.x-a.x)*r,y:a.y+(b.y-a.y)*r-26,
   dx:Math.random()*64-32,dy:Math.random()*86-52,
   size:(b.mage?3:6)+Math.random()*6,start:now+r*75,life:(b.mage?250:570)+Math.random()*220})
 }
}
function swordWave(b,f,alpha=1){
 if(!slash.naturalWidth)return
 c.save()
 c.translate(b.x,b.y-18)
 c.rotate(Math.atan2(b.ys,b.xs)+.75)
 c.globalAlpha=alpha
 c.globalCompositeOperation='lighter'
 glow(0,0,80,'#2273ca88')
 c.drawImage(slash,(f%5)*136,Math.floor(f/5)*104,136,104,-160,-116,272,208)
 c.restore()
}
function drawShots(){
 const now=performance.now()
 c.save();c.globalCompositeOperation='lighter'
 for(let j=trails.length-1;j>=0;j--){
  const s=trails[j],u=(now-s.start)/s.life
  if(u>=1){trails.splice(j,1);continue}
  if(u<0)continue
  c.globalAlpha=1-u*u
  const x=s.x+s.dx*u,y=s.y+s.dy*u
  glow(x,y,21,s.mage?'#6050aa':'#9c4416')
  rect(x,y,s.size*(1-u),s.size*(1-u),s.mage?(j%2?'#b18aff':'#74efff'):(j%2?'#ff9830':'#fff6a9'))
 }
 c.restore()
 for(let j=bursts.length-1;j>=0;j--){
  const b=bursts[j],age=now-b.time
  if(age>=360){bursts.splice(j,1);continue}
  swordWave(b,5+Math.floor(age/36),1-age/420)
 }
 for(const b of effects){
  if(b.kind==='zone'){
   glow(b.x,b.y,116,'#af66ff99');arc(b.x,b.y,116,'#ac87ff')
   arc(b.x,b.y,95,'#ac87ff',b.life/8,b.life/8+5)
  }else if(b.kind==='ice'&&frost.naturalWidth){
   c.save();c.translate(b.x,b.y);c.rotate(now/230)
   c.globalCompositeOperation='screen'
   c.beginPath();c.arc(0,0,36,0,7);c.clip()
   c.drawImage(frost,-41,-40,80,78);c.restore()
  }else if(b.kind==='wave'){
   swordWave(b,1+Math.floor((32-b.life)/3)%4)
  }else{glow(b.x,b.y,42,'#d8acff');arc(b.x,b.y,7,'white',0,7,6)}
 }
}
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
 c.fillStyle='#ffdc8a'
 c.fillText(Object.entries(p.buffs||{}).map(([name,n])=>name+' '+Math.ceil(n/30)+'s').join('   '),w/2,h-102)
 if(monsters.some(m=>m.boss&&!m.dead))c.fillText('史莱姆之王 · 中央祭坛',w/2,94)
 if(!p.dead&&objects.some(o=>!o.dead&&Math.hypot(o.x-p.x,o.y-p.y)<=88)){
   c.fillStyle='#ffeac5';c.fillText('F  打碎',w/2,h-135)
 }
 if(p.dead||!ticks){
  rect(0,h/2-52,w,104,'#101627ec');c.fillStyle='white';c.font='bold 30px sans-serif'
  const d=p.score-players[1-me].score
  c.fillText(ticks?Math.ceil(p.dead/30)+' 秒后复活':(d===0?'平局':d>0?'胜利':'落败')+'   ·   Esc 返回主页',w/2,h/2+10)
 }
}
 function input(e){
  if(e.type==='blur')keys.clear()
  else{
   if(e.repeat)return
   if(e.code==='Escape')return location.assign('/')
   if(!/^Key[WASD]$/.test(e.code))return
   e.preventDefault()
   keys[e.type==='keydown'?'add':'delete'](e.code)
  }
  send({input:[keys.has('KeyD')-keys.has('KeyA'),keys.has('KeyS')-keys.has('KeyW')]})
 }
 for(const evt of ['keydown','keyup','blur'])window.addEventListener(evt,input,{signal:controller.signal})
 document.activeElement.blur()
 function rect(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h)}
 function glow(x,y,r,color){
  const g=c.createRadialGradient(x,y,0,x,y,r)
  g.addColorStop(0,color);g.addColorStop(1,'transparent')
  rect(x-r,y-r,2*r,2*r,g)
 }
 function draw(t){
  const dt=Math.min(.1,(t-last)/1000);last=t
  const h=800,w=Math.round(h*innerWidth/innerHeight)
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;c.imageSmoothingEnabled=false}
  players.forEach((p,i)=>{
   for(const k of ['x','y'])p[k]+=(target[i][k]-p[k])*(1-Math.exp(-30*dt))
   Object.assign(p,target[i],{x:p.x,y:p.y})
  })
  const p=players[me]
  cx+=(p.x-cx)*(1-Math.exp(-10*dt));cy+=(p.y-cy)*(1-Math.exp(-10*dt))
  const left=Math.round(Math.max(0,Math.min(2304-w,cx-w/2))),top=Math.round(Math.max(0,Math.min(1536-h,cy-h/2)))
  originX=left;originY=top
  if(mx!==null&&t-lastAim>50&&ticks){aim();lastAim=t}
  c.save();c.translate(-left,-top)
  rect(left,top,w,h,'#090d18')
  terrain()
  c.strokeStyle='#c29762';c.lineWidth=5
  for(const r of [90,105,140]){c.beginPath();c.arc(1152,768,r,0,7);c.stroke()}
  c.save();c.translate(1152,768);c.rotate(Math.PI/4);c.strokeRect(-62,-62,124,124);c.restore()
  // Clip active light and other players to the first wall on each ray.
  rect(left,top,w,h,'#060a1b88')
  c.save();c.beginPath()
  for(let i=0;i<512;i++){
   const a=i*Math.PI/256,dx=Math.cos(a),dy=Math.sin(a)
   let r=0
   while(r<550&&!arena.blocked(p.x+r*dx,p.y+r*dy))r+=6
   c.lineTo(p.x+dx*r,p.y+dy*r)
  }
  c.closePath();c.clip()
  c.globalCompositeOperation='lighter'
  glow(p.x,p.y,600,'#28324b')
  c.globalCompositeOperation='source-over'
  for(const [x,y] of arena.lights)glow(x,y+22,200+12*Math.sin(t/90+x),'#ffa343aa')
  function sprite(v,i){
   if(v.dead)return
   const set=art[(v.hero==='法师'?2:0)+Number(!!v.walk)]
   const img=set[Math.floor(t/(v.walk?90:165))%set.length]
   const x=Math.round(v.x),y=Math.round(v.y)
   c.fillStyle='#090a1c99';c.beginPath();c.ellipse(x,y,28,9,0,0,7);c.fill()
   if(v.guard)arc(x,y-28,41,"#9eeaff")
   if(v.spin)whirlwind(x,y,t)
   if(v.swing&&!v.mage&&v.cast===0)arc(x,y,99,"#ffe6af",v.direction-1.2,v.direction+1.2,8)
   c.save();if(v.hit>5)c.filter="brightness(3)"
   c.translate(x,y);c.scale(v.face,1)
      const pose=v.hit?action[v.mage?4:3][Math.floor((9-v.hit)*(v.mage?2:3)/9)]:v.mage&&v.swing?action[2][Math.min(5,7-v.swing)]:null
   if(pose?.naturalWidth){
    if(v.mage)c.drawImage(pose,0,0,400,360,-59,-74,100,90)
    else c.drawImage(pose,372,332,280,260,-34,-65,70,65)
   }else if(img.naturalWidth)c.drawImage(img,v.hero==='法师'?108:380,v.hero==='法师'?36:v.walk?340:332,260,260,-32,-65,65,65)
   c.restore()
   if(!v.mage&&(v.spin||v.swing&&v.cast===0)){
    const blade=v.spin?action[1][Math.floor((36-v.spin)*1.75)%12]:action[0][Math.min(4,7-v.swing)]
    c.save();c.translate(x,y-26)
    if(!v.spin)c.rotate(v.direction-Math.PI)
    if(blade.naturalWidth)c.drawImage(blade,-128,-128,256,256)
    c.restore()
   }
   c.textAlign='center';c.font='bold 17px sans-serif';c.lineWidth=4;c.strokeStyle='#121728';c.strokeText(v.name,x,y-75)
   c.fillStyle=i===me?'#ffe699':'#ff9480';c.fillText(v.name,x,y-75)
   if(v.hit){c.fillStyle="#ff947f";c.fillText("-"+v.damage,x,y-124+v.hit*3)}
  }
  scenery(t);drawMonsters(t);drawShots();sprite(players[1-me],1-me);c.restore()
  for(const [x,y] of arena.lights){
   glow(x,y,55+Math.sin(t/130)*6,'#ff89228f')
   for(let j=0;j<4;j++){
    const a=(t/21+j*8+x)%34
    rect(x+Math.sin(j*6+a/8+x)*8,y-10-a,3,3,'#ffbf5a')
   }
   rect(x-5,y,10,20,'#6f4533');rect(x-8,y-10,16,17,'#f67f38');rect(x-4,y-14+Math.floor(Math.sin(t/100+x)*4),8,16,'#ffef92')
  }
  sprite(p,me);c.restore()
  if(p.cd)hud(w,h,p)
  id=requestAnimationFrame(draw)
 }
 id=requestAnimationFrame(draw)
 function update(state){
  state.frame.forEach((v,i)=>{
   const prev=target[i]
   if(v.dash&&v.dash.t!==prev.dash?.t)blink(v.dash,v)
   if(v.mage)return
   const old=effects.find(b=>b.kind==='wave'&&b.i===i)
   const active=state.fx.some(b=>b.kind==='wave'&&b.i===i)
   if(!active&&(old||v.cd[3]>prev.cd[3])){
    const angle=v.direction
    const hit=old||{x:v.x,y:v.y,xs:18*Math.cos(angle),ys:18*Math.sin(angle)}
    bursts.push({...hit,time:performance.now()})
   }
  })
  syncObjects(state.props||[]);monsters=state.mobs||[];loot=state.drops||[];target=state.frame;effects=state.fx;ticks=state.ticks
 }
 return {update,stop(){cancelAnimationFrame(id);controller.abort();canvas.remove();document.body.style.overflow=""}}
}





