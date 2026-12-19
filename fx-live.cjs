const {spawn}=require('child_process'),WS=require('ws'),fs=require('fs')
const wait=n=>new Promise(r=>setTimeout(r,n))
const edge=spawn('C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',['--headless','--no-first-run','--disable-gpu','--window-size=1280,800','--remote-debugging-port=9663','--user-data-dir=D:/gamegame/.edgefx','http://127.0.0.1:8799/'],{windowsHide:true,stdio:'ignore'})
async function test(){
 await wait(2400)
 const pages=await (await fetch('http://127.0.0.1:9663/json')).json()
 const s=new WS(pages.find(p=>p.url.includes('8799')).webSocketDebuggerUrl)
 await new Promise(r=>s.once('open',r))
 let id=0
 function call(method,params={}){return new Promise(resolve=>{
 const n=++id
 const f=data=>{const m=JSON.parse(data);if(m.id===n){s.off('message',f);resolve(m.result)}}
 s.on('message',f);s.send(JSON.stringify({id:n,method,params}))
 })}
 async function js(expression){const r=await call('Runtime.evaluate',{expression,returnByValue:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception.description);return r.result.value}
 async function shot(name){await wait(250);fs.writeFileSync(name+'.png',Buffer.from((await call('Page.captureScreenshot')).data,'base64'))}
 const p=[{hero:'法师',name:'暮色'},{hero:'剑士',name:'青焰'}]
 const g=require('./fight.cjs')(p)
 const state=g.tick()
 state.ticks=2701
 state.mobs=[]
 Object.assign(p[0],{x:975,y:800,score:3,slimes:7,deaths:1,pvpDamage:410})
 Object.assign(p[1],{x:1340,y:745,score:1,slimes:5,deaths:3,pvpDamage:210})
 await js('window.preview=startGame('+JSON.stringify({players:p,me:0})+',()=>{})')
 await wait(800)
 const tick=async()=>await js('preview.update('+JSON.stringify(g.tick())+')')
 await tick()
 await wait(450)
 g.control(0,{skill:3,angle:0,range:170})
 await tick()
 await shot('king-preview')
 state.drops.push({x:p[0].x,y:p[0].y,kind:'狂暴',life:400})
 state.mobs[0].hp=1
 g.control(0,{fire:true,angle:0})
 for(let j=0;j<10;j++)await tick()
 await shot('loot-preview')
 state.ticks=1;await tick()
 await wait(650)
 await shot('victory-preview')
 await js('preview.stop()')
 await js('nick.value="暮色";start.click()')
 await wait(500)
 const room=await js('new URL(form.querySelector("input").value).searchParams.get("room")')
 const b=new WS('ws://127.0.0.1:8799')
 b.onopen=()=>{for(const data of [{name:'青焰',id:room},{hero:'剑士'},{ready:true}])b.send(JSON.stringify(data))}
 await js('form.querySelectorAll("button")[1].click()')
 await wait(300)
 await js('form.querySelector("#ready").click()')
 await wait(3900)
 await shot('skills-live')
 b.close();s.close()
}
test().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>{edge.kill();process.exit()})
