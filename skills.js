const frost=new Image(),slash=new Image(),trails=[],bursts=[]
frost.src=window.frostURL||'frost.png'
slash.src=window.slashURL||'slash.png'
function blink(a,b){
 const now=performance.now()
 for(let j=0;j<65;j++){
  const r=j/64
  trails.push({mage:b.mage,x:a.x+(b.x-a.x)*r,y:a.y+(b.y-a.y)*r-26,
   dx:Math.random()*36-18,dy:Math.random()*60-36,
   size:3+Math.random()*6,start:now+r*75,life:250+Math.random()*220})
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
  c.globalAlpha=1-u
  const x=s.x+s.dx*u,y=s.y+s.dy*u
  glow(x,y,17,s.mage?'#6050aa':'#9c4416')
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
