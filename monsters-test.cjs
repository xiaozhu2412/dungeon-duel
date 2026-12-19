const assert=require('node:assert/strict'), create=require('./fight.cjs')
function setup(){
 const a={hero:'剑士'},b={hero:'法师'},game=create([a,b])
 const run=n=>{let s;while(n--)s=game.tick();return s}
 return {a,b,game,run}
}
{
 const {a,b,game,run}=setup()
 const s=run(1),m=s.mobs[0]
 m.x=a.x+60;m.y=a.y
 game.control(0,{fire:true,angle:0})
 run(1)
 assert.equal(m.hp,15);assert.equal(m.aggro,0)
 run(12);assert(m.dead);assert.equal(a.score,0)
}
{
 const {a,b,run}=setup()
 const s=run(1)
 a.guard=0;a.hp=1;a.shield=0
 Object.assign(s.mobs[0],{x:a.x+10,y:a.y,charge:2,struck:[],angle:Math.PI})
 run(1);assert(a.dead);assert.equal(b.score,0)
}
{
 const {a,b,game,run}=setup()
 a.guard=b.guard=6000
 const s=run(2699)
 assert(!s.mobs.some(m=>m.boss))
 run(1)
 const boss=s.mobs.find(m=>m.boss)
 assert(boss);assert.equal(boss.hp,650)
 const count=s.mobs.length
 Object.assign(a,{x:boss.x-65,y:boss.y})
 boss.hp=1;game.control(0,{fire:true,angle:0})
 run(1);assert(boss.dead);assert.equal(s.mobs.length,count+2)
 const crown=s.drops.find(d=>d.kind==='王冠')
 assert(crown)
 game.control(0,{fire:false});a.x=crown.x;a.y=crown.y
 run(1);assert.equal(a.buffs.王冠,450)
 a.dead=150;run(150);assert.equal(a.buffs.王冠,300)
 run(300);assert(!a.buffs.王冠)
 assert.equal(run(2700).ticks,0)
}
console.log('PvE checks passed')
