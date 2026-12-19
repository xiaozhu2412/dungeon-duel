const assert=require('node:assert/strict')
const create=require('./fight.cjs'),props=require('./props.cjs')
const layout=props.place()
assert.equal(layout.length,40)
for(const o of layout)assert(layout.some(b=>b.kind===o.kind&&b.x+o.x===2304&&b.y+o.y===1536))
function setup(hero='剑士'){
 const p={hero},g=create([p,{hero:'法师'}])
 const state=g.tick()
 state.mobs=[]
 return {p,g,state,box:state.props[0]}
}
{
 const {p,g,state,box}=setup()
 const other=setup()
 p.input=[1,0]
 for(let i=0;i<20;i++)g.tick()
 assert(p.x<=box.x-39)
 assert(!box.dead)
 g.control(0,{use:true});g.tick()
 assert(box.dead)
 assert(!other.box.dead)
 for(let i=0;i<10;i++)g.tick()
 assert(p.x>box.x)
 assert.equal(state.props.filter(o=>o.dead).length,1)
}
for(const hero of ['剑士','法师']){
 const {p,g,box}=setup(hero)
 p.x=box.x-75
 g.control(0,{angle:0,fire:true})
 for(let i=0;i<18;i++)g.tick()
 assert(box.dead)
 assert.equal(p.score,0)
}
{
 const s={props:layout,drops:[]}
 const random=Math.random
 try{
  Math.random=()=>0
  props.damage(layout[0],25)
  props.update(s);props.update(s)
  assert.equal(s.drops.length,1)
  assert.equal(s.drops[0].kind,'生命')
  Math.random=()=>.99
  props.damage(layout[1],25)
  props.update(s)
  assert.equal(s.drops.length,1)
 }finally{Math.random=random}
}
console.log('Props passed')
