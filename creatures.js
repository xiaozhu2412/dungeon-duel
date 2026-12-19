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
