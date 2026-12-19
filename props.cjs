const arena=require('./arena')
function place(){
 const items=[]
 for(const [a,b,kind] of [[5,3,0],[5,2,1],[2,5,1],[4,6,0],[9,3,1],[10,5,0],[6,9,0],[7,9,1],[2,10,1],[9,14,0],[10,14,0],[4,17,1],[5,18,0],[12,19,1],[15,9,1],[14,13,0],[17,3,0],[16,3,1],[13,6,1],[3,20,0]]){
  for(const [x,y] of [[a*64+32,b*64+32],[2272-a*64,1504-b*64]]){
   if(arena.blocked(x,y,24))throw Error('Invalid prop '+x+','+y)
   items.push({x,y,kind,hp:kind?12:25,prop:true})
  }
 }
 return items
}
function solid(items,x,y,r){
 return items.find(o=>!o.dead&&Math.abs(x-o.x)<r+(o.kind?15:23)&&Math.abs(y-o.y)<r+(o.kind?13:20))
}
function damage(o,n){
 if(o.dead)return
 o.hp-=n;o.hit=5
 if(o.hp<=0)o.dead=1
}
function update(s){
 for(const o of s.props){
  if(o.hit)o.hit--
  if(o.dead===1){
   s.sounds?.push(['break',o.x,o.y])
   if(Math.random()<(o.kind?.45:.65)){
    const pool=['生命','护盾','加速','狂暴']
    s.drops.push({x:o.x,y:o.y,kind:pool[Math.floor(Math.random()*pool.length)],life:600})
   }
   o.dead=2
  }
 }
}
module.exports={place,solid,damage,update}
