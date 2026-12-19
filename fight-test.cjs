const assert=require('node:assert/strict'),create=require('./fight.cjs')
function setup(){
 const p={hero:'剑士'},v={hero:'法师'},game=create([p,v])
 Object.assign(p,{x:1100,y:768,guard:0})
 Object.assign(v,{x:1180,y:768,guard:0})
 function run(n){let state;while(n-->0)state=game.tick();return state}
 return {p,v,run,cast:game.control}
}
{
 const {p,v,run,cast}=setup()
 cast(0,{fire:true});run(1);assert.equal(v.shield,15)
 run(60);assert.equal(p.score,1);assert(v.dead)
 cast(0,{fire:false});run(150);assert.equal(v.hp,90)
 assert.equal(run(5400).ticks,0)
}
for(const i of [0,1])for(const skill of [0,1,2,3]){
 const {p,v,run,cast}=setup()
 cast(i,{angle:i?Math.PI:0,range:80,skill,fire:!skill})
 run(9)
 const enemy=i?p:v
 if(i&&skill===1)assert(v.x<1100)
 else assert(enemy.shield<(i?30:40))
 if(i&&skill===2)assert(p.frozen)
}
{
 const {p,v,run,cast}=setup()
 cast(0,{skill:2});cast(1,{fire:true});run(9);assert.equal(p.shield,30)
 p.x=750;v.x=850;cast(0,{skill:1});run(1);assert(p.x<768)
}
console.log('combat passed')
