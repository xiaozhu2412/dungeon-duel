const WS=require("ws")
function connect(name,id){
const s=new WS("ws://127.0.0.1:8793")
s.onopen=()=>s.send(JSON.stringify({name,id}))
let first=true
s.onmessage=e=>{
const m=JSON.parse(e.data)
if(m.frame){
 if(!s.sent){s.send(JSON.stringify({input:[-1,0]}));s.sent=Date.now()}
 if(Date.now()-s.sent>1200){console.log(name,m.frame[0].x);require("assert")(m.frame[0].x>=80&&m.frame[0].x<87);if(id)setTimeout(()=>s.close(),100)}
 return
}
if(m.error){console.log(m.error);return}
const p=m.players[m.me]
if(first){
 first=false
 if(!id)connect("B",m.id)
 else connect("C",m.id)
 s.send(JSON.stringify({hero:"mage".replace("mage",String.fromCharCode(27861,24072))}))
 s.send(JSON.stringify({ready:true}))
}
if(!id)console.log(m.players,m.seconds)

if(!id&&m.players.length===1&&p.hero&&!p.ready&&s.done)s.close()
if(m.seconds===0)s.done=true
}}
connect("A")



