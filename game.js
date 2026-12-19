// Decode once during the lobby. A progressive image can have dimensions before its pixels are ready.
const dungeonStone=new Image()
let stoneReady=false
dungeonStone.onload=()=>{stoneReady=true}
dungeonStone.src='floor.png'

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
listen('mousemove',e=>{if(sound.pausedInput)return;mx=e.clientX;my=e.clientY})
listen('mousedown',e=>{if(!sound.pausedInput&&e.target===canvas&&!e.button){mx=e.clientX;my=e.clientY;aim({fire:true})}})
listen('mouseup',e=>{if(!e.button)send({fire:false})})
listen('blur',()=>send({fire:false}))
listen('keydown',e=>{
 if(sound.pausedInput)return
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
  const rise=m.dead||m.warn||m.frozen?0:Math.abs(Math.sin(t/160+x*.001))*8
  c.save();c.translate(x,y)
  c.fillStyle='#0a0a2177';c.beginPath();c.ellipse(0,1,width*.43,9,0,0,7);c.fill()
  if(Math.cos(m.angle||0)>0)c.scale(-1,1)
  if(m.hit>5)c.filter='brightness(2)'
  c.drawImage(img,l,b,r-l,h-b,-width/2,-height-rise,width,height)
  c.restore()
  if(m.dead)continue
  const top=y-(boss?125:type===2?84:54),w=boss?138:56
  rect(x-w/2,top,w,6,'#251a27');rect(x-w/2,top,w*m.hp/m.max,5,boss?'#ffcc52':'#fb666d')
  if(m.frozen)icePrison(m,width/2+6,height+12)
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
function icePrison(v,r,h){
 c.save();c.translate(v.x,v.y)
 glow(0,-h/2,h,'#51eaff80')
 for(let j=-2;j<=2;j++){
  const x=j*r*.4,y=-h*(1-Math.abs(j)*.16)
  c.fillStyle='#89eaff70';c.strokeStyle='#cefaff';c.lineWidth=2
  c.beginPath();c.moveTo(x-r*.23,2);c.lineTo(x*1.15-r*.22,y+13)
  c.lineTo(x*1.24,y);c.lineTo(x*1.15+r*.22,y+13);c.lineTo(x+r*.23,2)
  c.fill();c.stroke()
 }
 c.fillStyle='#14243d';c.fillRect(-35,6,70,20)
 c.font='bold 14px sans-serif';c.textAlign='center';c.fillStyle='#adfaff'
 c.fillText('冻结 '+(Math.ceil(v.frozen/3)/10).toFixed(1)+'s',0,21)
 c.restore()
}
function magicCircle(b){
 const t=(90-b.life)/30
 c.save();c.translate(b.x,b.y);c.globalCompositeOperation='lighter'
 glow(0,0,116,'#7228d588')
 arc(0,0,116,'#ac87ff');arc(0,0,96,'#a196ff',0,7,2)
 for(let j=0;j<6;j++){
  const a=t+j*Math.PI/3
  arc(0,0,105,'#e1c1ff',a,a+.7,3)
  c.save();c.rotate(-a);c.fillStyle='#9786ff';c.fillRect(-2,-96,4,16)
  if(j<3){c.rotate(Math.PI/4);c.strokeStyle='#8b58e8';c.lineWidth=1.5;c.strokeRect(-63,-63,126,126)}
  c.restore()
 }
 for(let j=0;j<84;j++){
  const u=(t*1.25+j*.618)%1,a=j*2.4+t*(j%2?1:-1)
  const r=j%3?106-16*u:30+65*u
  const x=r*Math.cos(a),y=r*Math.sin(a)-u*46
  c.globalAlpha=Math.sin(Math.PI*u)
  glow(x,y,13,'#975cff')
  rect(x-2,y-2,4,5,j%2?'#93eaff':'#ffe4ff')
  if(!(j%7))rect(x-5,y,10,2,'#ffeaff')
 }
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
   magicCircle(b)
  }else if(b.kind==='seeker'){
   c.save();c.translate(b.x,b.y-28);c.globalCompositeOperation='lighter'
   const color=b.side>0?'#48cbff':'#bd75ff'
   for(let k=1;k<9;k++){
    c.globalAlpha=1-k/9
    rect(-b.xs*k*.45-2,-b.ys*k*.45+Math.sin(now/65+k)*4,5,5,color)
   }
   c.globalAlpha=1;glow(0,0,27,color);c.rotate(now/230*b.side)
   rect(-6,-6,12,12,'#fffaff');arc(0,0,12,color,0,4.6,2);c.restore()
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
const stone=dungeonStone
let tiles,objects=[],shards=[]
function terrain(){
 if(!tiles||stoneReady&&!tiles.ready){
  tiles=document.createElement('canvas')
  tiles.width=2304;tiles.height=1536
  const ctx=tiles.getContext('2d')
  const box=(x,y,w,h,color)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h)}
  box(0,0,2304,1536,'#344560')
  if(!stoneReady){
   for(let y=0;y<1536;y+=64)for(let x=-32*(y/64%2);x<2304;x+=64){
    box(x,y,64,64,'#131f30')
    box(x+2,y+2,60,60,'#35465b')
    box(x+4,y+2,56,3,'#54647b')
   }
  }
  if(stoneReady){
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
   // Keep decorative pennants on the wall opposite the torch.
   if(w>=128&&w<1500){
    const bx=x+w-34,by=y+h-49
    const blue=bx>1152
    box(bx-23,by-3,46,7,'#1d1520')
    box(bx-22,by-3,44,3,'#e2ae6b')
    for(let i=-5;i<=5;i++){
     const len=56-Math.abs(i)*3
     box(bx+i*3-1,by+2,3,len,'#261e2b')
     box(bx+i*3-1,by+1,3,len-4,Math.abs(i)===5?'#eab766':blue?(i%3?'#396aab':'#294a84'):(i%3?'#b63b43':'#8c263b'))
    }
    for(let i=-3;i<=3;i++){
     const offset=(3-Math.abs(i))*3
     for(const sign of [-1,1])box(bx+offset*sign-1,by+20+i*4,3,5,'#ffda89')
    }
   }
   if(h>=192)for(let k=0;k<9;k++){
    const sx=x+16+(k%2)*3,sy=y+34+k*10
    box(sx,sy,10,14,'#111824')
    box(sx+2,sy+1,6,11,'#748098')
    box(sx+4,sy+3,3,7,'#192338')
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

let showStats=false,votes=[false,false],shake=0,freezeUntil=0,notice='',noticeUntil=0
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
const fallen=['knight','mage'].map(name=>{
 const img=new Image();img.src=name+'-down.png';return img
})
function visible(a,b){
 const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)
 if(d>550||a.dead||b.dead)return false
 for(let n=0;n<d;n+=5)if(arena.blocked(a.x+dx*n/d,a.y+dy*n/d))return false
 return true
}
function mapHUD(w,h,p){
 c.save()
 const unit=w<1000?4:5,mw=36*unit,mh=24*unit
 c.translate(w-mw-20,Math.max(74,58*800/innerHeight))
 rect(-4,-4,mw+8,mh+34,'#0b1223eb')
 for(const wall of arena.walls)rect(...wall.map(n=>n*unit/64),'#586983')
 c.strokeStyle='#98bdcd77';c.lineWidth=1
 c.strokeRect(originX*unit/64,originY*unit/64,Math.min(w,2304)*unit/64,Math.min(h,1536)*unit/64)
 arc(mw/2,mh/2,9,'#d7a55f',0,7,2)
 function mark(v,s,color){
  const x=Math.round(v.x*unit/64),y=Math.round(v.y*unit/64)
  rect(x-s-1,y-s-1,s*2+2,s*2+2,'#131929')
  rect(x-s,y-s,s*2,s*2,color)
 }
 for(const d of loot)if(visible(p,d))mark(d,2,'#8affaf')
 for(const m of monsters)if(visible(p,m))mark(m,m.boss?5:2,'#c392ff')
 const other=players[1-me]
 if(visible(p,other))mark(other,4,'#ff525d')
 mark(p,4,p.dead?'#aaa':'#ffde72')
 c.font='bold 15px sans-serif';c.fillStyle='#c5d8f9'
 c.fillText('Tab  查看战绩',mw/2,mh+20)
 c.restore()
}
const particles=[]
let finishAt=0,kingAt=0,kingHp=0
const cooldowns=Array.from({length:4},()=>({total:0,time:0}))
const icons=[
 ['........##','.......###','......###.','.....###..','..#.###...','..####....','...##.....','..#.##....','.#...#....','#.........'],
 ['..........','...#..#...','....#..#..','.....#..#.','######..##','######..##','.....#..#.','....#..#..','...#..#...','..........'],
 ['..######..','.##....##.','##..##..##','#..#..#..#','#.#.##.#.#','..#.##.#.#','...#..#..#','.#..###.##','..##...##.','....####..'],
 ['....##....','.....##...','......##..','......###.','..##..###.','...##.###.','...##.##..','..##.##...','....##....','..##......'],
 ['......#...','.....###..','..###.#...','.#####....','##..###...','##.####...','.#####..#.','..###..###','........#.','..........'],
 ['..#.......','.###...#..','..#....#..','......###.','....######','......###.','..#....#..','#####..#..','.###......','..#.......'],
 ['....##....','.#..##..#.','..#.##.#..','...####...','##########','##########','...####...','..#.##.#..','.#..##..#.','....##....'],
 ['...####...','.##.##.##.','.#..##..#.','#..####..#','###.##.###','###.##.###','#..####..#','.#..##..#.','.##.##.##.','...####...']
]
function skillBar(w,h,p,labels){
 const now=performance.now()
 c.save();c.translate(w/2,h-54);c.scale(Math.min(1,w/560),1)
 labels.forEach((label,i)=>{
  const x=i*128-251,lit=p.mage?'#85e2ff':'#ffd078'
  const remaining=Math.max(0,p.cd[i]-(now-cooldowns[i].time)/1000*30)
  const fraction=remaining/Math.max(1,cooldowns[i].total)
  rect(x,-40,118,78,'#0a1020f5')
  rect(x+2,-38,114,74,'#1e2b43')
  rect(x+5,-35,108,68,'#10192ceb')
  const ix=x+12,iy=-15
  if(!p.cd[i])glow(ix+15,0,29,p.mage?'#3073ba88':'#bd4e1988')
  icons[i+(p.mage?4:0)].forEach((row,y)=>{
   for(let j=0;j<10;j++)if(row[j]==='#')rect(ix+3*j,iy+3*y,3,3,y<3?'white':lit)
  })
  if(fraction){
   rect(x+3,-37,45,70,'#080b1699')
   c.beginPath();c.moveTo(ix+15,0)
   c.arc(ix+15,0,22,-Math.PI/2,Math.PI*(fraction*2-.5))
   c.fillStyle='#070d1cd0';c.fill()
  }
  rect(x+3,31,112*(1-fraction),4,lit)
  c.font='bold 16px sans-serif';c.fillStyle='#fff'
  c.fillText(['左键','Q','E','R'][i],x+79,-12)
  c.fillStyle=lit;c.fillText(p.cd[i]&&i?(Math.max(.1,remaining/30)).toFixed(1)+'s':label,x+79,16)
 })
 c.restore()
}
function drawParticles(t){
 for(let i=particles.length-1;i>=0;i--){
  const f=particles[i],age=Math.max(0,t-f.at),pickup=f.kind==='pickup'
  const u=age/(pickup?920:f.boss?960:580)
  if(u>=1){particles.splice(i,1);continue}
  c.save();c.globalAlpha=Math.min(1,(1-u)*3)
  if(pickup){
   const p=players[f.slot],k=Math.min(1,u*3)
   const x=f.x+(p.x-f.x)*k,y=f.y+(p.y-f.y)*k-40*k
   const color=f.item==='生命'?'#ff8583':f.item==='护盾'?'#75e2ff':'#ffdd78'
   if(!reduced)for(let j=0;j<14;j++){
    const a=j*Math.PI/7+u*4,r=12+u*38
    rect(x+r*Math.cos(a),y+r*Math.sin(a)-u*32,5,5,color)
   }
   c.font='bold 17px sans-serif';c.textAlign='center';c.fillStyle=color
   c.strokeStyle='#151523';c.lineWidth=4
   c.strokeText('+ '+f.item,x,y-58-u*24);c.fillText('+ '+f.item,x,y-58-u*24)
  }else if(!reduced){
   const color=f.boss?'#ffce65':['#56cdff','#ff6360','#b881ff'][f.type]
   for(let j=0;j<(f.boss?68:24);j++){
    const a=j*2.4,r=(40+j%7*9)*(f.type===2?1.65:1)
    const x=f.x+Math.cos(a)*r*u,y=f.y-20+Math.sin(a)*r*u*.45-156*u*(1-u)
    const size=3+(j%7)*(1-u)
    rect(x,y,size,size,j%5?color:'#ffffff')
   }
  }
  c.restore()
 }
}
function kingBar(w,t){
 const king=monsters.find(m=>m.boss&&!m.dead)
 if(!king){
  if(ticks>2700&&ticks<=2850){
   c.fillStyle='#ffdc89';c.fillText('中央祭坛将在 '+Math.ceil((ticks-2700)/30)+' 秒后开启',w/2,114)
  }
  return
 }
 const age=Math.max(0,t-kingAt),width=Math.min(w-120,432),x=(w-width)/2
 c.save();c.translate(x,104)
 rect(-5,-30,width+10,53,'#100f20ed')
 c.font='bold 16px sans-serif';c.fillStyle='#ffe3a1';c.textAlign='left'
 c.fillText('◆  史莱姆之王',7,-9)
 c.textAlign='right';c.fillText(king.hp+' / '+king.max,width-7,-9)
 rect(0,0,width,16,'#50253e')
 kingHp=Math.max(king.hp,kingHp-king.max*.004)
 rect(0,0,width*kingHp/king.max,16,'#ffbf5f')
 rect(0,0,width*king.hp/king.max,16,'#cf3658')
 rect(0,0,width*king.hp/king.max,4,'#ff8290')
 for(let j=1;j<10;j++)rect(width*j/10,0,2,16,'#3b1b38')
 if(age<2300){
  c.globalAlpha=Math.min(1,age/170,(2300-age)/450)
  const y=61
  glow(width/2,y,136,'#ff62174d')
  rect(width/2-148,y-22,296,42,'#1d1021ed')
  c.textAlign='center';c.font='bold 20px sans-serif';c.fillStyle='#ffcf7e'
  c.fillText('中央祭坛  ·  首领降临',width/2,y+7)
 }
 c.restore()
}
function resultFx(w,h,diff){
 const age=Math.max(0,performance.now()-finishAt)
 const u=reduced?1:Math.min(1,age/430)
 rect(0,0,w,h,'rgba(5,9,22,'+u*.62+')')
 const color=diff>0?'#ffcf65':diff<0?'#ff795c':'#8ecfff'
 if(!reduced&&age<3400){
  for(let j=0;j<100;j++){
   const q=(age-j*9)/2460
   if(q<0||q>1)continue
   const x=w*((j*.618)%1)+Math.sin(q*7+j)*30
   const y=diff<0?h*(1-q):h*q
   rect(x,y,3+j%4,6+j%7,j%3?color:'#fff8cf')
  }
 }
 c.translate(0,(1-u)*36)
 return color
}
function scoreboard(w,h){
 c.save()
 const resultColor=ticks?"#f6c678":resultFx(w,h,players[me].score-players[1-me].score)
 c.translate(w/2,h/2);c.scale(Math.min(1,w/750),Math.min(1,w/750))
 rect(-345,-148,690,296,'#10192bfa')
 rect(-345,-148,690,4,resultColor)
 const diff=players[me].score-players[1-me].score
 c.textAlign='center';c.fillStyle=resultColor;c.font='bold 28px sans-serif'
 c.fillText(ticks?'本局战绩':diff===0?'平局':diff>0?'胜利':'落败',0,-98)
 const columns=[-231,-90,4,87,172,276]
 c.font='bold 16px sans-serif';c.fillStyle='#acc0de'
 ;['玩家','职业','击杀','死亡','史莱姆','对战伤害'].forEach((v,i)=>c.fillText(v,columns[i],-51))
 ;[players[me],players[1-me]].forEach((v,i)=>{
  rect(-324,-34+i*55,648,51,i?'#29283d':'#23374a')
  c.fillStyle=i?'#ffa9a3':'#ffda82';c.font='bold 19px sans-serif'
  ;[v.name,v.hero,v.score,v.deaths,v.slimes,v.pvpDamage].forEach((value,j)=>c.fillText(value??0,columns[j],-2+i*55,158))
 })
 c.fillStyle='#f0f5ff';c.font='bold 17px sans-serif'
 const prompt=votes[me]?'等待对方确认  ·  Enter 取消':votes[1-me]?'对方邀请再战  ·  Enter 接受':'Enter 再来一局'
 c.fillText(ticks?'松开 Tab 返回战斗':prompt+'     /     Esc 菜单',0,116)
 c.restore()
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
 mapHUD(w,h,p)
 const sec=Math.ceil(ticks/30)
 rect(w/2-105,16,210,50,'#101627eb');c.fillStyle='#ffe2ad'
 c.fillText(p.score+'     '+Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0')+'     '+players[1-me].score,w/2,48)

 const labels=p.mage?['魔法球','闪现','冰冻','魔法阵']:['挥剑','突进','旋风斩','剑气']
 skillBar(w,h,p,labels)
 c.fillStyle='#ffdc8a'
 c.fillText(Object.entries(p.buffs||{}).map(([name,n])=>name+' '+Math.ceil(n/30)+'s').join('   '),w/2,h-102)
 kingBar(w,performance.now())
 if(!p.dead&&objects.some(o=>!o.dead&&Math.hypot(o.x-p.x,o.y-p.y)<=88)){
   c.fillStyle='#ffeac5';c.fillText('F  打碎',w/2,h-135)
 }
 if(!ticks||showStats)scoreboard(w,h)
 else if(p.dead||performance.now()<noticeUntil){
  const y=monsters.some(m=>m.boss&&!m.dead)?226:p.dead?150:132
  rect(w/2-180,y-30,360,44,'#101627ec')
  c.font='bold 20px sans-serif';c.fillStyle='#ffe1a3'
  c.fillText(p.dead?Math.ceil(p.dead/30)+' 秒后复活':notice,w/2,y,342)
 }
}
 sound.inGame(()=>{
  showStats=false
  keys.clear()
  send({input:[0,0],fire:false})
 })
 function input(e){
  if(sound.pausedInput)return
  if(e.code==='Tab'){e.preventDefault();showStats=e.type==='keydown';return}
  if(!ticks&&e.code==='Enter'&&e.type==='keydown'&&!e.repeat){
   e.preventDefault();send({again:!votes[me]});return
  }
  if(e.type==='blur'){keys.clear();showStats=false}
  else{
   if(e.repeat)return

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
  if(t<freezeUntil){id=requestAnimationFrame(draw);return}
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
  if(!sound.pausedInput&&mx!==null&&t-lastAim>50&&ticks){aim();lastAim=t}
  shake=Math.max(0,shake-dt*36)
  c.save();c.translate(-left+Math.round(Math.sin(t*.14)*shake),-top+Math.round(Math.cos(t*.17)*shake))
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
  const activeBoss=monsters.some(m=>m.boss&&!m.dead)
  if(activeBoss||ticks>2700&&ticks<=3000){
   const pulse=Math.sin(t/135)
   glow(1152,768,200+12*pulse,'#ff502688')
   if(activeBoss&&!reduced&&t-kingAt<1700){
    const age=Math.max(0,t-kingAt)/1700
    c.save();c.globalCompositeOperation='lighter'
    c.globalAlpha=1-age
    for(let i=0;i<38;i++){
     const a=i*2.4,r=72+45*Math.sin(i)
     const x=1152+Math.cos(a)*r,y=768+Math.sin(a)*r*.6-age*(90+13*(i%11))
     glow(x,y,18,'#ef621b');rect(x-2,y-5,5,11,'#ffe799')
    }
    arc(1152,768,45+age*180,'#ffce7b',0,7,6)
    c.restore()
   }
   for(let j=0;j<8;j++){
    const a=j*Math.PI/4+t*.0006
    arc(1152,768,134+4*pulse,'#ffcf75',a,a+.45,4)
   }
  }
  function sprite(v,i){
   if(v.dead){
    const img=fallen[Number(v.mage)]
    if(img.naturalWidth){
     if(v.mage)c.drawImage(img,112,80,260,220,v.x-32,v.y-41,65,55)
     else c.drawImage(img,100,99,69,44,v.x-34,v.y-32,69,44)
    }
    return
   }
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
   if(v.frozen)icePrison(v,34,70)
   if(v.hit){c.fillStyle="#ff947f";c.fillText("-"+v.damage,x,y-124+v.hit*3)}
  }
  scenery(t);drawMonsters(t);drawShots();drawParticles(t);sprite(players[1-me],1-me);c.restore()
  for(const [x,y] of arena.lights){
   glow(x,y,55+Math.sin(t/130)*6,'#ff89228f')
   for(let j=0;j<4;j++){
    const a=(t/21+j*8+x)%34
    rect(x+Math.sin(j*6+a/8+x)*8,y-10-a,3,3,'#ffbf5a')
   }
   rect(x-6,y,12,20,'#30212a');rect(x-3,y,6,16,'#a56237')
   rect(x-12,y-3,24,7,'#252333');rect(x-10,y-3,20,3,'#e19c4c')
   const flicker=Math.sin(t/88+x+y)
   rect(x-10,y-16,20,13,'#dc5228')
   rect(x-6,y-22,12,17,'#ff9629')
   rect(x-3+Math.round(flicker*4),y-25+Math.round(flicker*4),6,12,'#ff9e32')
   rect(x-4,y-15,8,12,'#fff5a9')
  }
  sprite(p,me);c.restore()
  if(p.cd)hud(w,h,p)
  id=requestAnimationFrame(draw)
 }
 id=requestAnimationFrame(draw)
 function update(state){
  sound.frame(state,me)
  const local=state.frame[me],oldSelf=target[me],now=performance.now()
  if(!state.ticks&&ticks)finishAt=now
  const king=state.mobs?.find(m=>m.boss&&!m.dead)
  if(king&&!monsters.some(m=>m.boss&&!m.dead)){
   kingAt=now;kingHp=king.hp
   if(!reduced)shake=5
  }
  for(const f of state.visuals||[])particles.push({...f,at:now})
  local.cd.forEach((n,i)=>{
   if(n>oldSelf.cd[i])cooldowns[i].total=n
   cooldowns[i].time=now
  })
  if(!reduced&&local.hit>oldSelf.hit)shake=5
  if(!reduced&&local.swing>oldSelf.swing&&local.cast===3)shake=3
  if(local.score>oldSelf.score){
   notice='击败了 '+state.frame[1-me].name;noticeUntil=now+1500
   if(!reduced){freezeUntil=now+65;shake=6}
  }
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
 return {update,votes(next){votes=next},stop(){sound.inGame(null);cancelAnimationFrame(id);controller.abort();canvas.remove();document.body.style.overflow=""}}
}





