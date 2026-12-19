const assert=require('node:assert/strict'),create=require('./fight.cjs')
function setup(){
 const a={hero:'法师'},b={hero:'剑士'}
 const g=create([a,b]),s=g.tick()
 Object.assign(a,{x:930,y:768,guard:0})
 Object.assign(b,{x:1370,y:768,guard:0})
 const m=s.mobs[0]
 Object.assign(m,{x:1120,y:855})
 s.mobs=[m]
 return {a,b,g,s,m,run(n){while(n--)g.tick()}}
}
{
 const {g,s,b,m,run}=setup()
 g.control(0,{skill:1,angle:0});run(1)
 assert.equal(s.fx.filter(e=>e.kind==='seeker').length,2)
 run(35);assert.equal(b.shield,6);assert.equal(m.hp,40)
}
{
 const {g,b,m,run}=setup()
 b.x=2050;g.control(0,{skill:1,angle:0});run(25)
 assert.equal(m.hp,16)
}
{
 const {g,b,s,run}=setup()
 s.mobs=[];b.x=1020
 g.control(0,{skill:2,angle:0})
 for(let n=0;n<10&&!b.frozen;n++)run(1)
 assert.equal(b.frozen,60)
 b.input=[1,0]
 for(let n=0;n<60;n++){
  g.control(1,{fire:true,skill:1});run(1)
  assert.equal(b.x,1020);assert.deepEqual(b.cd,[0,0,0,0])
 }
 run(1);assert(b.x>1020);assert(b.cd[0]>0)
}
console.log('Mage tests passed')
