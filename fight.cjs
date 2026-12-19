const props=require('./props.cjs')
const world=require('./arena')
const dist=(a,b)=>Math.hypot(b.x-a.x,b.y-a.y)
function clear(a,b){
 const n=Math.ceil(dist(a,b)/6)
 for(let i=1;i<=n;i++)if(world.blocked(a.x+(b.x-a.x)*i/n,a.y+(b.y-a.y)*i/n))return false
 return true
}
function spawn(p,i){
 const mage=p.hero==='法师'
 Object.assign(p,{mage,x:i?2080:224,y:i?1312:224,face:i?1:-1,input:[0,0],walk:false,
 hp:mage?90:120,shield:mage?40:30,cd:[0,0,0,0],dead:0,frozen:0,slow:0,spin:0,hit:0,rest:0,swing:0,guard:45,aim:i?Math.PI:0})
}
function applyDamage(v,p,n){
 if(v.dead||v.guard)return
 if(v.prop)return props.damage(v,n)
 if(p.buffs){
  if(p.buffs.王冠)n=Math.round(n*1.5)
  if(p.buffs.吸血&&!p.dead)p.hp=Math.min(p.mage?90:120,p.hp+3)
  if(p.buffs.元素){if(p.mage)v.slow=45;else{v.burn=60;v.owner=p.slot}}
  if(v.type!==undefined){v.focus=120;v.aggro=p.slot}
 }
 v.hit=9;v.damage=n;v.rest=0
 v.hp=Math.max(0,v.hp-Math.max(0,n-v.shield))
 v.shield=Math.max(0,v.shield-n)
 if(!v.hp){v.dead=v.type===undefined?150:20;v.spin=0;v.walk=false;v.burn=0;if(v.type===undefined&&p.buffs)p.score++}
}
module.exports=players=>{
 players.forEach((p,i)=>{
  spawn(p,i)
  Object.assign(p,{score:0,slot:i,buffs:{},deaths:0,slimes:0,pvpDamage:0,dash:null,burn:0,again:false})
 })
 const controls=[{},{}],state={frame:players,props:props.place(),fx:[],ticks:5400}
 function hurt(v,p,n){
  if(v.dead||v.guard)return
  const before=v.hp+v.shield
  applyDamage(v,p,n)
  if(!v.prop){
   const attacker=players[p.slot]
   if(v.type===undefined){
    if(attacker)attacker.pvpDamage+=before-v.hp-v.shield
    if(v.dead)v.deaths++
   }else if(v.dead&&attacker)attacker.slimes++
   else if(attacker&&!v.boss&&!v.frozen&&Number.isFinite(p.x)){
    const angle=Math.atan2(v.y-p.y,v.x-p.x)
    const speed=(v.type===2?2:5)*Math.min(1,n/20)
    v.push={dx:Math.cos(angle)*speed,dy:Math.sin(angle)*speed,left:5}
   }
  }
  if(!v.prop)state.sounds.push([v.dead?'death':'hit',v.x,v.y])
 }
 const stepMonsters=require("./monsters.cjs")(state,hurt,clear)
 function control(i,m){
  const a=controls[i]
  if(m.use===true)a.use=true
  if(Number.isFinite(m.angle))a.angle=m.angle
  if(Number.isFinite(m.range))a.range=Math.max(0,Math.min(450,m.range))
  if(typeof m.fire==='boolean'){a.fire=m.fire;if(m.fire)a.tap=true}
  if([1,2,3].includes(m.skill))a.skill=m.skill
 }
 function tick(){
  if(!state.ticks)return state
  state.ticks--;state.sounds=[];state.visuals=[]
  for(const v of [...players,...state.mobs])if(v.burn&&!v.dead&&--v.burn%15===0){
   const owner=players[v.owner]
   hurt(v,{slot:owner.slot,buffs:{},get score(){return owner.score},set score(n){owner.score=n}},3)
  }
  players.forEach((p,i)=>{
   const a=controls[i],v=players[1-i]
   const skill=a.skill,fire=a.fire||a.tap
   const use=a.use;a.use=false;a.skill=null;a.tap=false
   for(const k in p.buffs)if(!--p.buffs[k])delete p.buffs[k]
   if(p.dead){if(!--p.dead)spawn(p,i);return}
   for(const k of ['hit','guard','spin','slow','swing'])if(p[k])p[k]--
   p.cd=p.cd.map(n=>Math.max(0,n-1))
   if(p.frozen){p.frozen--;p.walk=false;return}
   if(p.mage&&++p.rest>120&&p.rest%6===0)p.shield=Math.min(40,p.shield+1)
   world.step(p,(x,y,r)=>props.solid(state.props,x,y,r))
   if(use){
    const o=state.props.filter(o=>!o.dead&&dist(o,p)<=88&&clear(p,o)).sort((a,b)=>dist(a,p)-dist(b,p))[0]
    if(o)props.damage(o,25)
   }
   p.aim=a.angle??p.aim
   const x=Math.cos(p.aim),y=Math.sin(p.aim)
   p.face=x>0?-1:1
   const enemies=[v,...state.mobs,...state.props].filter(e=>!e.dead)
   const reachable=(e,r)=>dist(p,e)<=r*(p.buffs.范围?1.35:1)&&clear(p,e)
   const shoot=(a,kind)=>state.fx.push({i,x:p.x,y:p.y,xs:18*Math.cos(a),ys:18*Math.sin(a),life:32,kind})
   const cast=skill&&!p.cd[skill]?skill:fire&&!p.cd[0]?0:-1
   if(cast>=0){
    const names=p.mage?['orb','blink','ice','circle']:['blade','dash','spin','wave']
    state.sounds.push([names[cast],p.x,p.y])
    p.guard=0
    p.cd[cast]=[p.mage?11:p.hp<36?8:12,p.mage?120:90,180,450][cast]
    if(!cast&&p.buffs.狂暴)p.cd[0]=Math.ceil(p.cd[0]/1.4)
    p.swing=7;p.cast=cast;p.direction=p.aim
    if(cast===1){
     const hit=new Set();p.dash={x:p.x,y:p.y,t:state.ticks}
     for(let j=0;j<38;j++){
      if(world.blocked(p.x+x*5,p.y+y*5,16))break
      const obstacle=props.solid(state.props,p.x+x*5,p.y+y*5,16)
      if(obstacle){
       if(p.mage)break
       props.damage(obstacle,28)
      }
      p.x+=x*5;p.y+=y*5
      if(!p.mage)for(const e of enemies)if(!hit.has(e)&&reachable(e,46)){hurt(e,p,28);hit.add(e)}
     }
     if(p.mage)for(const side of [-1,1]){
      state.fx.push({kind:'seeker',i,side,x:p.x,y:p.y,xs:0,ys:0,life:90})
     }
    }else if(!p.mage&&cast===0){
     if(p.buffs.多重)shoot(p.aim,"wave")
     for(const v of enemies)if(reachable(v,108)&&(v.x-p.x)*x+(v.y-p.y)*y>=dist(p,v)*.35)hurt(v,p,25)
    }else if(!p.mage&&cast===2)p.spin=36
    else{
     if(!cast&&p.buffs.多重)for(const da of [-.25,.25])shoot(p.aim+da,"orb")
     const zone=p.mage&&cast===3
     const r=zone?a.range??250:0
     const b={i,x:p.x+x*r,y:p.y+y*r,xs:x*18,ys:y*18,life:zone?90:32,kind:zone?'zone':cast===2?'ice':cast===3?'wave':'orb'}
     if(zone&&!clear(p,b)){
      b.x=p.x;b.y=p.y
      for(let d=4;d<=r;d+=4){
       if(world.blocked(p.x+x*d,p.y+y*d))break
       b.x=p.x+x*d;b.y=p.y+y*d
      }
     }
     state.fx.push(b)
    }
   }
   if(p.spin&&p.spin%9===0)for(const e of enemies)if(reachable(e,114))hurt(e,p,12)
  })
  state.fx=state.fx.filter(b=>{
   const v=players[1-b.i],p=players[b.i]
   const enemies=[v,...state.mobs,...state.props].filter(e=>!e.dead)
   if(b.kind==='seeker'){
    const valid=e=>!e.dead&&!e.guard&&dist(b,e)<=540&&clear(b,e)
    const target=valid(v)?v:state.mobs.filter(valid).sort((a,c)=>dist(a,b)-dist(c,b))[0]
    if(!b.launched&&(b.life>81||!target)){
     if(p.dead)return false
     const angle=(90-b.life)*.25
     const next={x:p.x+Math.cos(angle)*b.side*42,y:p.y+Math.sin(angle)*b.side*42}
     Object.assign(b,clear(p,next)?next:{x:p.x,y:p.y})
    }else{
     if(!target)return false
     b.launched=true
     const d=Math.max(1,dist(b,target))
     b.xs=13*(target.x-b.x)/d;b.ys=13*(target.y-b.y)/d
     b.x+=b.xs;b.y+=b.ys
     if(v.spin&&dist(b,v)<114)return false
     if(dist(b,target)<23){hurt(target,p,12);return false}
    }
   }else if(b.kind==='zone'){
    for(const v of enemies)
    if(b.life%15===0&&dist(v,b)<116&&clear(b,v))hurt(v,p,13)
   }else{
    for(let j=0;j<3;j++){
     b.x+=b.xs/3;b.y+=b.ys/3
     if(world.blocked(b.x,b.y))return false
     if(v.spin&&dist(v,b)<114)return false
     for(const e of enemies){
      if(e.dead||dist(e,b)>=(b.kind==='wave'?52:p.buffs.范围?44:29))continue
      if(!b.hits)Object.defineProperty(b,'hits',{value:new Set()})
      if(b.hits.has(e))continue
      b.hits.add(e)
      const v=e
      if(b.kind==='ice'&&!v.guard&&!v.prop){
       v.frozen=60;v.walk=false;v.swing=0
       if(v.type!==undefined){v.warn=0;v.charge=0;v.cd=18}
      }
      hurt(v,p,b.kind==='wave'?55:b.kind==='ice'?23:15)
      if(!p.buffs.穿透)return false
     }
    }
   }
   return --b.life>0
  })
  props.update(state)
  stepMonsters()
  return state
 }
 return {tick,control}
}
