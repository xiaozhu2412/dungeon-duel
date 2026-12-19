const {spawn}=require('child_process'),WS=require('ws'),fs=require('fs')
const wait=n=>new Promise(r=>setTimeout(r,n))
const edge=spawn('C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',['--headless','--no-first-run','--disable-gpu','--window-size=960,600','--remote-debugging-port=9663','--user-data-dir=D:/gamegame/.edgefx','http://127.0.0.1:8793/'],{windowsHide:true,stdio:'ignore'})
async function test(){
 await wait(2400)
 const pages=await (await fetch('http://127.0.0.1:9663/json')).json()
 const s=new WS(pages.find(p=>p.url.includes('8793')).webSocketDebuggerUrl)
 await new Promise(r=>s.once('open',r))
 let id=0
 function call(method,params={}){return new Promise(resolve=>{
 const n=++id
 const f=data=>{const m=JSON.parse(data);if(m.id===n){s.off('message',f);resolve(m.result)}}
 s.on('message',f);s.send(JSON.stringify({id:n,method,params}))
 })}
 async function js(expression){const r=await call('Runtime.evaluate',{expression,returnByValue:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception.description);return r.result.value}
 console.log(await js('nick.value="Player";start.click();[slashURL.length,startGame.toString().includes("swordWave")]'))
 await wait(400)
 const room=await js('new URL(form.querySelector("input").value).searchParams.get("room")')
 const b=new WS('ws://127.0.0.1:8793')
 b.onopen=()=>{for(const data of [{name:'Guest',id:room},{hero:'法师'},{ready:true}])b.send(JSON.stringify(data))}
 await js('form.querySelectorAll("button")[1].click()')
 await wait(400)
 await js('form.querySelectorAll("button")[3].click()')
 await wait(4100)
 console.log(await js('!!document.querySelector("canvas")'))
 await js('window.dispatchEvent(new MouseEvent("mousemove",{clientX:165,clientY:520}));window.dispatchEvent(new KeyboardEvent("keydown",{code:"KeyQ"}))')
 await wait(110)
 await js('window.dispatchEvent(new MouseEvent("mousemove",{clientX:820,clientY:330}));window.dispatchEvent(new KeyboardEvent("keydown",{code:"KeyE"}))')
 await wait(190)
 fs.writeFileSync('live-pve.png',Buffer.from((await call('Page.captureScreenshot')).data,'base64'))
 b.close();s.close()
}
test().catch(console.error).finally(()=>{edge.kill();process.exit()})

