const assert=require('node:assert/strict')
const WS=require('ws')
const create=require('./fight.cjs')
const a={hero:'剑士'},b={hero:'法师'}
const fight=create([a,b])
const state=fight.tick()
state.mobs=[]
Object.assign(a,{x:1100,y:770,guard:0})
Object.assign(b,{x:1160,y:770,guard:0,hp:10,shield:5})
fight.control(0,{fire:true})
fight.tick()
assert.deepEqual([a.pvpDamage,a.score,b.deaths],[15,1,1])
fight.control(0,{fire:false})
for(let i=0;i<150;i++)fight.tick()
assert.equal(b.deaths,1)
create([a,b])
assert.deepEqual([a.pvpDamage,a.score,b.deaths],[0,0,0])
console.log('Stats reset passed')
if(!process.argv.includes('--live'))process.exit(0)
// Only this process ends the first fixture round early.
let round=0
require.cache[require.resolve('./fight.cjs')].exports=players=>{
 const game=create(players)
 if(++round===1){
  const tick=game.tick
  game.tick=()=>{
   const s=tick()
   s.frame[0].score=3;s.frame[1].deaths=3
   s.ticks=0
   return s
  }
 }
 return game
}
process.env.HOST='127.0.0.1'
process.env.PORT='18798'
require('./server.cjs')
setTimeout(()=>{throw Error('Timeout')},13000)
const clients=[]
function send(i,m){clients[i].send(JSON.stringify(m))}
let stage=0
function join(i,id){
 const s=clients[i]=new WS('ws://127.0.0.1:18798')
 s.on('open',()=>{
  send(i,{name:'Hero'+i,id})
  send(i,{hero:i?'法师':'剑士'})
  send(i,{ready:true})
 })
 s.on('message',raw=>{
  if(i)return
  const m=JSON.parse(raw)
  if(!clients[1])join(1,m.id)
  if(stage===0&&m.ticks===0){stage++;send(0,{again:true})}
  else if(stage===1&&m.votes){assert.deepEqual(m.votes,[true,false]);stage++;send(0,{again:false})}
  else if(stage===2&&m.votes){assert.deepEqual(m.votes,[false,false]);stage++;send(1,{again:true})}
  else if(stage===3&&m.votes){assert.deepEqual(m.votes,[false,true]);stage++;send(0,{again:true})}
  else if(stage===4&&m.seconds===3)stage++
  else if(stage===5&&m.frame){
   assert.equal(m.ticks,5399)
   assert.equal(m.frame[0].score,0)
   assert.equal(m.frame[1].deaths,0)
   console.log('Two-player rematch passed')
   process.exit(0)
  }
 })
}
join(0)
