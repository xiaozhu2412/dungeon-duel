const props=require('./props.cjs')
const world=require('./arena')
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
const nests=[[352,355],[1952,1181],[640,610],[1664,926],[1100,245],[1204,1291],[295,990],[2009,546]]
function slime(x,y,type,boss=false){
 const hp=boss?650:[40,70,300][type]
 return {x,y,type,boss,hp,max:hp,shield:0,cd:40,hit:0,slow:0,dead:0,focus:0,warn:0,charge:0}
}
// Find the next walkable tile around walls.
function nextTile(m,p){
 const cell=o=>Math.floor(o.x/64)+36*Math.floor(o.y/64)
 const pos=i=>({x:(i%36+.5)*64,y:(Math.floor(i/36)+.5)*64})
 const start=cell(m),q=[start],prev=new Map([[start,start]])
 for(const i of q){
  if(i===cell(p)){
   let n=i
   while(n!==start&&prev.get(n)!==start)n=prev.get(n)
   return pos(n)
  }
  for(const n of [i+1,i-1,i+36,i-36]){
   const t=pos(n)
   if(!prev.has(n)&&!world.blocked(t.x,t.y,24)){prev.set(n,i);q.push(n)}
  }
 }
 return p
}
module.exports=function monsters(s,hurt,clear){
 s.mobs=nests.slice(0,4).map(([x,y],i)=>slime(x,y,i>>1))
 s.drops=[]
 function pickup(p,d){
  s.sounds.push(['pickup',p.x,p.y])
  s.visuals.push({kind:'pickup',slot:p.slot,x:d.x,y:d.y,item:d.kind})
  if(d.kind==='生命')p.hp=Math.min(p.mage?90:120,p.hp+25)
  else if(d.kind==='护盾')p.shield=Math.min(p.mage?40:30,p.shield+20)
  else p.buffs[d.kind]=d.kind==='加速'?150:d.kind==='狂暴'?180:450
 }
 return function step(){
  const elapsed=5400-s.ticks,stage=Math.floor(elapsed/1800)
  if(elapsed===2700)s.mobs.push(slime(1152,768,2,true))
  if(elapsed%[360,240,150][Math.min(stage,2)]===0&&s.mobs.length<8+stage*3){
   const [x,y]=nests.find(([x,y])=>[...s.frame,...s.mobs].every(p=>dist(p,{x,y})>200))||[]
   if(x)s.mobs.push(slime(x,y,elapsed%720===0?2:Math.random()<.5?1:0))
  }
  const children=[]
  s.mobs=s.mobs.filter(m=>{
   if(m.dead){
    if(m.dead===20){
     s.visuals.push({kind:'burst',x:m.x,y:m.y,type:m.type,boss:m.boss})
     const pool=['生命','护盾','加速','狂暴','多重','范围','吸血','元素','穿透']
     if(m.type===2||Math.random()<.8)s.drops.push({x:m.x,y:m.y,kind:m.boss?'王冠':pool[Math.floor(Math.random()*pool.length)],life:600})
     if(m.type===2)for(const dx of [-42,42])children.push(slime(world.blocked(m.x+dx,m.y,18)?m.x:m.x+dx,m.y,0))
    }
    return --m.dead>0
   }
   for(const k of ['hit','slow','cd','focus'])if(m[k])m[k]--
   const alive=s.frame.filter(p=>!p.dead)
   const p=m.focus&&!s.frame[m.aggro].dead?s.frame[m.aggro]:alive.sort((a,b)=>dist(a,m)-dist(b,m))[0]
   if(m.frozen){m.push=null;m.frozen--;return true}
   if(m.push){
    const k=m.push,r=m.type===2?27:16
    const x=m.x+k.dx,y=m.y+k.dy
    if(!world.blocked(x,m.y,r)&&!props.solid(s.props,x,m.y,r))m.x=x
    if(!world.blocked(m.x,y,r)&&!props.solid(s.props,m.x,y,r))m.y=y
    k.dx*=.8;k.dy*=.8
    if(!--k.left)m.push=null
   }
   if(!p)return true
   const d=dist(m,p),big=m.type===2
   const damage=[9,16,m.boss?32:23][m.type]+stage*3
   function move(a,v){
    const x=m.x+Math.cos(a)*v,y=m.y+Math.sin(a)*v,r=big?27:16
    const box=props.solid(s.props,x,y,r)
    if(box){props.damage(box,m.charge?25:1);return}
    if(!world.blocked(x,m.y,r))m.x=x
    if(!world.blocked(m.x,y,r))m.y=y
   }
   if(m.warn){
    if(!--m.warn){
     m.cd=big?64:52
     if(big){
      for(const v of alive)if(dist(m,v)<m.radius&&clear(m,v))hurt(v,m,damage)
     }else{m.charge=m.type?15:10;m.struck=[]}
    }
   }else if(m.charge){
    m.charge--;move(m.angle,m.type?14:10)
    for(const v of alive)if(dist(m,v)<40&&!m.struck.includes(v.slot)&&clear(m,v)){
     hurt(v,m,damage);m.struck.push(v.slot)
    }
   }else if(d<550||m.focus||m.boss){
    const direct=clear(m,p)
    const goal=direct?p:nextTile(m,p)
    m.angle=Math.atan2(goal.y-m.y,goal.x-m.x)
    m.radius=big?(m.boss?164:128):m.type?210:100
    if(!m.cd&&direct&&d<m.radius)m.warn=big?30:18
    else if(d>38)move(m.angle,(m.slow?.5:1)*(2.1+stage*.5+(m.boss?1.3:0)))
   }
   return true
  }).concat(children)
  s.drops=s.drops.filter(d=>{
   const p=s.frame.find(p=>!p.dead&&dist(p,d)<38&&clear(p,d))
   if(p)pickup(p,d)
   return !p&&--d.life>0
  })
 }
}
