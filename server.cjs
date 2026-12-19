const http=require('node:http'), fs=require('node:fs'), crypto=require('node:crypto'), {WebSocketServer}=require('ws')
const assets=new Set(require('./slimes.json').flat(1).flat(1).map(([name])=>name))
assets.add('knight-down.png')
assets.add('mage-down.png')
const rooms=new Map()
const server=http.createServer((req,res)=>{
 const file=req.url.split('?')[0].slice(1)||'index.html'
 if(!assets.has(file)&&!/^a(0_[0-4]|1_([0-9]|10|11)|2_[0-5]|3_[0-2]|4_[01])\.png$/.test(file)&&!/^s(0[0-6]|[1-3][0-5])\.png$/.test(file)&&!['audio.js','floor.png','arena.js','game.js','index.html','lobby.js','2c2958c945ca5212549d72bd01ebbc64.jpg','7501c82d44b661aa013a32bb9a8cbe37.jpg'].includes(file)) return res.writeHead(404).end()
 res.setHeader('Content-Type',file.endsWith('png')?'image/png':file.endsWith('jpg')?'image/jpeg':file.endsWith('js')?'text/javascript':'text/html; charset=utf-8')
 fs.createReadStream(__dirname+'/'+file).pipe(res)
})
const sockets=new WebSocketServer({server,maxPayload:1024})
function sync(r){
 const players=[...r.members.values()]
 if(players.length!==2||!players.every(p=>p.ready)){
   clearInterval(r.loop);r.loop=null;clearInterval(r.timer);r.timer=null;r.seconds=null
 }else if(r.seconds==null){
   r.seconds=3
   r.timer=setInterval(()=>{if(--r.seconds===0)clearInterval(r.timer);sync(r)},1000)
 }
 if(r.seconds===0&&!r.loop){
  players.forEach((p,i)=>Object.assign(p,{x:i?2080:224,y:i?1312:224,face:i?1:-1,input:[0,0],walk:false}))
  r.fight=world(players);r.end=false
  r.loop=setInterval(()=>{
   if(r.end)return
   const snapshot=r.fight.tick()
   r.end=!snapshot.ticks
   const msg=JSON.stringify(snapshot)
   for(const s of r.members.keys())if(r.end||s.bufferedAmount<8192)s.send(msg)
   if(r.end)clearInterval(r.loop)
  },1000/30)
 }
 let me=0
 for(const s of r.members.keys()) s.send(JSON.stringify({id:r.id,players,me:me++,seconds:r.seconds}))
}
sockets.on('connection',(s,req)=>{
 s.isAlive=true;s.on('pong',()=>s.isAlive=true)
 const host=(req.headers['x-forwarded-host']||req.headers.host||'').split(',')[0].trim()
 if(req.headers.origin && !['http://'+host,'https://'+host].includes(req.headers.origin))return s.close()
 let r,p
 s.on('message',raw=>{
  let m
  try{m=JSON.parse(raw)}catch{return s.close()}
  if(!m)return
  if(!p){
   if(typeof m.name!=='string'||!m.name.trim()||m.name.length>12)return s.close()
   if(!m.id){
    r={id:crypto.randomUUID(),members:new Map()}
    rooms.set(r.id,r)
   }else r=rooms.get(m.id)
   if(!r||r.members.size>=2){s.send(JSON.stringify({error:r?'房间已满':'房间已关闭'}));return s.close()}
   p={name:m.name.trim(),hero:'',ready:false}
   r.members.set(s,p)
  }else if(r.loop){
   if(r.end){
    if(typeof m.again!=='boolean')return
    p.again=m.again
    const votes=[...r.members.values()].map(v=>v.again)
    if(votes.every(Boolean)){
     for(const v of r.members.values())v.again=false
     r.seconds=null;r.loop=null;r.end=false
     sync(r)
    }else for(const client of r.members.keys())client.send(JSON.stringify({votes}))
    return
   }
   r.fight.control([...r.members.keys()].indexOf(s),m)
   if(Array.isArray(m.input)&&m.input.length===2&&m.input.every(v=>[-1,0,1].includes(v)))p.input=m.input
   return
  }else if(['剑士','法师'].includes(m.hero)&&!p.ready)p.hero=m.hero
  else if(typeof m.ready==='boolean'&&p.hero)p.ready=m.ready
  sync(r)
 })
 s.on('close',()=>{
  if(!p)return
  r.members.delete(s)
  for(const other of r.members.values())other.ready=false
  if(!r.members.size)rooms.delete(r.id)
  sync(r)
 })
})
const heartbeat=setInterval(()=>{
 for(const s of sockets.clients){
  if(!s.isAlive){s.terminate();continue}
  s.isAlive=false;s.ping()
 }
},25000)
heartbeat.unref()
const world=require("./fight.cjs")
const host=process.env.HOST||(process.env.PORT?'0.0.0.0':'127.0.0.1')
server.listen(process.env.PORT||8793,host,()=>console.log(`dungeon-duel listening on http://${host}:${server.address().port}`))






