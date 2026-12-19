const create=require('./fight.cjs')
const assert=require('node:assert/strict')
function scene(hero){
 const a={hero},b={hero:'剑士'},game=create([a,b])
 const state=game.tick()
 state.mobs=[]
 Object.assign(a,{x:1100,y:768,guard:0})
 Object.assign(b,{x:1180,y:768,guard:0})
 return {a,b,game,state}
}
for(const [hero,names] of [['剑士',['blade','dash','spin','wave']],['法师',['orb','blink','ice','circle']]]){
 names.forEach((name,skill)=>{
  const {game}=scene(hero)
  game.control(0,{skill,fire:!skill,angle:0,range:80})
  const events=[]
  for(let i=0;i<8;i++)events.push(...game.tick().sounds.map(s=>s[0]))
  assert.equal(events.filter(n=>n===name).length,1,name)
  if(!skill)assert.equal(events.filter(n=>n==='hit').length,1)
 })
}
{
 const {game,state,a,b}=scene('剑士')
 state.drops.push({x:a.x,y:a.y,kind:'生命',life:120})
 assert.deepEqual(game.tick().sounds,[['pickup',a.x,a.y]])
 assert.equal(game.tick().sounds.length,0)
 b.hp=5;b.shield=0
 game.control(0,{fire:true})
 assert.deepEqual(game.tick().sounds.map(s=>s[0]),['blade','death'])
}
console.log('Audio events passed')
