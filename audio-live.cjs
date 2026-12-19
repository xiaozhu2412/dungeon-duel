const {spawn}=require('child_process'),WS=require('ws'),fs=require('fs')
const wait=n=>new Promise(r=>setTimeout(r,n))
const edge=spawn('C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',['--headless','--no-first-run','--disable-gpu','--window-size=960,600','--remote-debugging-port=9663','--user-data-dir=D:/gamegame/.edgefx','http://127.0.0.1:8797/'],{windowsHide:true,stdio:'ignore'})
async function test(){
 await wait(2400)
 const pages=await (await fetch('http://127.0.0.1:9663/json')).json()
 const s=new WS(pages.find(p=>p.url.includes('8797')).webSocketDebuggerUrl)
 await new Promise(r=>s.once('open',r))
 let id=0
 function call(method,params={}){return new Promise(resolve=>{
 const n=++id
 const f=data=>{const m=JSON.parse(data);if(m.id===n){s.off('message',f);resolve(m.result)}}
 s.on('message',f);s.send(JSON.stringify({id:n,method,params}))
 })}
 async function js(expression){const r=await call('Runtime.evaluate',{expression,returnByValue:true,userGesture:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception.description);return r.result.value}
 await js(`window.AudioContext=class extends AudioContext{constructor(){super();window.ac=this}
 createDynamicsCompressor(){const l=super.createDynamicsCompressor();window.meter=this.createAnalyser();l.connect(meter);return l}}
 window.sample=()=>{const a=new Float32Array(meter.fftSize);meter.getFloatTimeDomainData(a);return Math.max(...a.map(Math.abs))}
 window.dispatchEvent(new KeyboardEvent('keydown',{code:'Enter'}))`)
 await wait(450)
 console.log('lobby',await js('[ac.state,sample()]')); console.log(await js('nick.value="Player";start.click();[slashURL.length,startGame.toString().includes("swordWave")]'))
 await wait(400)
 const room=await js('new URL(form.querySelector("input").value).searchParams.get("room")')
 const b=new WS('ws://127.0.0.1:8797')
 b.onopen=()=>{for(const data of [{name:'Guest',id:room},{hero:'法师'},{ready:true}])b.send(JSON.stringify(data))}
 await js('form.querySelectorAll("button")[1].click()')
 await wait(400)
 await js('form.querySelectorAll("button")[3].click()')
 await wait(4100)
 console.log(await js('!!document.querySelector("canvas")'))
 async function shot(name){fs.writeFileSync(name+'.png',Buffer.from((await call('Page.captureScreenshot')).data,'base64'))}
 const esc='window.dispatchEvent(new KeyboardEvent("keydown",{code:"Escape"}))'
 await js(esc)
 await wait(180)
 await shot('audio-menu')
 console.log('battle',await js('[sound.pausedInput,document.querySelector("strong").textContent,sample()]'))
 await js('document.querySelector("#mute").click()')
 await wait(400)
 console.log('mute',await js('sample()'))
 await js('document.querySelector("#mute").click()')
 await js(esc)
 await wait(280)
 console.log('resumed',await js('[sound.pausedInput,sample()]'))
 await js('window.demoFrame=sound.frame;sound.frame=(s,i)=>{s.mobs.push({boss:true,dead:false});demoFrame(s,i);s.mobs.pop()}')
 await wait(700)
 console.log('boss',await js('[document.querySelector("strong").textContent,sample()]'))
 b.close();s.close()
}
test().catch(console.error).finally(()=>{edge.kill();process.exit()})
