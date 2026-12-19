const {spawn}=require('child_process'),WS=require('ws'),fs=require('fs')
const wait=n=>new Promise(r=>setTimeout(r,n))
const edge=spawn('C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',['--headless','--no-first-run','--disable-gpu','--window-size=1280,800','--remote-debugging-port=9663','--user-data-dir=D:/gamegame/.edgefx','http://127.0.0.1:8798/'],{windowsHide:true,stdio:'ignore'})
async function test(){
 await wait(2400)
 const pages=await (await fetch('http://127.0.0.1:9663/json')).json()
 const s=new WS(pages.find(p=>p.url.includes('8798')).webSocketDebuggerUrl)
 await new Promise(r=>s.once('open',r))
 let id=0
 function call(method,params={}){return new Promise(resolve=>{
 const n=++id
 const f=data=>{const m=JSON.parse(data);if(m.id===n){s.off('message',f);resolve(m.result)}}
 s.on('message',f);s.send(JSON.stringify({id:n,method,params}))
 })}
 async function js(expression){const r=await call('Runtime.evaluate',{expression,returnByValue:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception.description);return r.result.value}
 async function shot(name){await wait(250);fs.writeFileSync(name+'.png',Buffer.from((await call('Page.captureScreenshot')).data,'base64'))}
 await shot('home-new')
 await js('document.querySelectorAll("[data-preview]")[1].click()')
 await shot('skill-guide')
 await js('guide.close();nick.value="暮色";start.click()')
 await wait(350)
 const room=await js('new URL(form.querySelector("input").value).searchParams.get("room")')
 const b=new WS('ws://127.0.0.1:8798')
 b.onopen=()=>{for(const data of [{name:'青焰',id:room},{hero:'剑士'},{ready:true}])b.send(JSON.stringify(data))}
 await js('form.querySelectorAll("button")[2].click()')
 await wait(300)
 await shot('room-new')
 await call('Emulation.setDeviceMetricsOverride',{width:960,height:600,deviceScaleFactor:1,mobile:false})
 await shot('room-compact')
 await js('form.querySelector("#ready").click()')
 await wait(3500)
 console.log(await js('[!!document.querySelector("body>canvas"),document.querySelector("#audio-open").className]'))
 b.close()
 await wait(500)
 console.log(await js('[!!document.querySelector("body>canvas"),form.querySelector("output").textContent]'))
 s.close()
}
test().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>{edge.kill();process.exit()})
