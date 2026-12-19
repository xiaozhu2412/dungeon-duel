const sound=(()=>{
 const defaults={master:65,music:40,sfx:80,muted:false}
 const pref={...defaults}
 const key='duel.audio.v1'
 try{
  const saved=JSON.parse(localStorage.getItem(key))
  for(const name of ['master','music','sfx'])if(Number.isFinite(saved?.[name]))pref[name]=Math.min(100,Math.max(0,saved[name]))
  pref.muted=saved?.muted===true
 }catch{}
 let ctx,noise,next=0,step=0,mode='lobby',release=null
 const buses={}
 function mix(){
  if(!ctx)return
  for(const k of ['master','music','sfx']){
   const level=k==='master'&&pref.muted?0:pref[k]/100
   buses[k].gain.setTargetAtTime(level,ctx.currentTime,.012)
  }
 }
 function unlock(){
  if(!window.AudioContext)return
  if(!ctx){
   ctx=new AudioContext()
   const limiter=ctx.createDynamicsCompressor()
   limiter.connect(ctx.destination)
   for(const k of ['master','music','sfx']){
    buses[k]=ctx.createGain()
    buses[k].gain.value=0
    buses[k].connect(k==='master'?limiter:buses.master)
   }
   noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate)
   const data=noise.getChannelData(0)
   for(let j=0;j<data.length;j++)data[j]=Math.random()*2-1
   mix();setInterval(schedule,40)
  }
  if(ctx.state==='suspended')ctx.resume().catch(()=>{})
 }
 function voice(type,f,end,t,len,vol,bus='sfx'){
  const env=ctx.createGain(),noisy=type==='noise'
  const node=noisy?ctx.createBufferSource():ctx.createOscillator()
  if(noisy){
   node.buffer=noise
   const filter=ctx.createBiquadFilter()
   filter.type='bandpass';filter.frequency.setValueAtTime(f,t)
   filter.frequency.exponentialRampToValueAtTime(end,t+len)
   node.connect(filter).connect(env)
  }else{
   node.type=type;node.frequency.setValueAtTime(f,t)
   if(f!==end)node.frequency.exponentialRampToValueAtTime(end,t+len)
   node.connect(env)
  }
  env.connect(buses[bus])
  env.gain.setValueAtTime(0,t)
  env.gain.linearRampToValueAtTime(vol,t+.005)
  env.gain.exponentialRampToValueAtTime(.0001,t+len)
  node.start(t);node.stop(t+len+.01)
 }
 const freq=n=>440*2**((n-69)/12)
 const phrases=[
  [74,0,69,72,77,76,0,69],[70,74,0,77,81,0,79,77],
  [76,0,72,67,72,76,79,0],[73,76,0,69,73,0,76,81],
  [81,77,0,74,72,69,72,0],[70,0,74,77,79,77,74,70],
  [67,70,74,0,77,76,74,0],[69,73,76,81,79,76,73,0]
 ]
 const raid=[
  [62,74,69,74,77,76,74,69],[63,75,70,75,79,77,75,70],
  [58,70,65,70,74,77,74,70],[57,69,73,76,81,79,76,73]
 ]
 function schedule(){
  if(!ctx||ctx.state!=='running'||mode==='end')return
  const boss=mode==='boss',lobby=mode==='lobby'
  const beat=30/(boss?156:lobby?84:112)
  next=Math.max(next,ctx.currentTime+.01)
  while(next<ctx.currentTime+.14){
   const t=next,k=step%8,bar=Math.floor(step/8)%8
   const root=(boss?[38,39,34,33]:[38,34,36,33,38,34,31,33])[boss?bar%4:bar]
   const note=(boss?raid[bar%4]:phrases[bar])[k]
   const play=(type,n,d,v)=>voice(type,freq(n),freq(n),t,d*beat,v,'music')
   if(note)play('square',note,lobby?1.8:1.35,.089)
   if(!lobby&&k%2)play('triangle',root+24+(k===3?7:0),1.5,.14)
   if(boss||k%2===0)play('triangle',root+(k%4===3?12:0),boss?1.3:2.5,.34)
   if(!lobby){
    if(k%4===0||boss&&k===5)voice('sine',157,40,t,.19,.27,'music')
    if(k%4===2)voice('noise',3600,800,t,.14,.21,'music')
    if(k%2||boss)voice('noise',9000,5700,t,.052,.09,'music')
   }
   step++;next+=beat
  }
 }
 function cue(name,volume=1){
  if(!ctx||ctx.state!=='running'||pref.muted)return
  const t=ctx.currentTime
  const fx=(type,a,b,d,v,delay=0)=>voice(type,a,b,t+delay,d,v*volume)
  const chime=(notes,dt=.074)=>notes.forEach((n,i)=>fx('square',freq(n),freq(n),.18,.12,i*dt))
  switch(name){
   case 'click':chime([74,81],.04);break
   case 'pickup':chime([76,81,88]);break
   case 'hit':fx('noise',2200,220,.13,.38);fx('triangle',168,39,.16,.45);break
   case 'death':chime([62,58,53,45],.12);break
   case 'break':fx('noise',1600,350,.22,.33);break
   case 'blade':fx('noise',6400,520,.17,.38);fx('triangle',910,135,.12,.19);break
   case 'spin':for(let i=0;i<5;i++)fx('noise',5300,420,.24,.32,i*.21);break
   case 'dash':fx('noise',480,5500,.23,.34);fx('triangle',160,740,.18,.24);break
   case 'orb':fx('square',510,1290,.16,.115);break
   case 'blink':chime([69,81,88,93],.048);break
   case 'ice':chime([93,88,95],.04);fx('noise',8000,2700,.33,.17);break
   case 'wave':fx('sawtooth',390,56,.4,.16);fx('noise',500,5000,.36,.36);break
   case 'circle':chime([62,69,74,77,81,86],.082);break
   case 'boss':chime([38,38,45,39],.15);break
   case 'end':chime([69,74,77,81,86],.13);break
  }
 }
 function track(value){
  if(value===mode)return
  mode=value;step=0;next=ctx?ctx.currentTime+.08:0
  if(mode==='boss'||mode==='end')cue(mode)
  status.textContent=titles[mode]
 }
 const titles={lobby:'大厅 · 烛火',battle:'地牢 · 石廊回声',boss:'首领战 · 王冠之怒',end:'对局结束'}
 const panel=document.querySelector('#settings'),open=document.querySelector('#audio-open')
 const status=panel.querySelector('strong'),mute=panel.querySelector('#mute')
 function refresh(){
  for(const el of panel.querySelectorAll('input')){
   el.value=pref[el.name];el.nextElementSibling.textContent=el.value+'%'
  }
  mute.textContent=pref.muted?'恢复声音':'全部静音'
  mute.setAttribute('aria-pressed',String(pref.muted))
  open.textContent=(pref.muted?'静音':'设置')+'  Esc'
  status.textContent=titles[mode]
  try{localStorage.setItem(key,JSON.stringify(pref))}catch{}
  mix()
 }
 function toggle(){
  if(panel.open){panel.close();return}
  release?.();refresh();panel.showModal()
 }
 function inGame(fn){
  release=fn
  open.classList.toggle('playing',!!fn)
  panel.querySelector('p').hidden=!fn
  panel.querySelector('a').hidden=!fn
  panel.querySelector('#back').textContent=fn?'继续游戏':'完成'
  if(!fn)panel.close()
  track(fn?'battle':'lobby')
 }
 for(const el of panel.querySelectorAll('input')){
  el.oninput=()=>{pref[el.name]=Number(el.value);refresh()}
  el.onchange=()=>cue('pickup')
 }
 mute.onclick=()=>{pref.muted=!pref.muted;refresh()}
 panel.querySelector('#back').onclick=()=>panel.close()
 open.onclick=toggle
 window.addEventListener('pointerdown',unlock,true)
 window.addEventListener('keydown',e=>{
  unlock()
  if(e.code==='Escape'&&!document.querySelector('#guide')?.open){
   e.preventDefault();e.stopImmediatePropagation()
   if(!e.repeat)toggle()
  }
 },true)
 document.addEventListener('click',e=>{if(e.target.closest('button'))cue('click')})
 refresh()
 function frame(s,me){
  track(!s.ticks?'end':s.mobs?.some(m=>m.boss&&!m.dead)?'boss':'battle')
  const p=s.frame[me],levels=new Map()
  for(const [name,x,y] of s.sounds||[]){
   const d=Math.hypot(x-p.x,y-p.y)
   if(d>520)continue
   levels.set(name,Math.max(levels.get(name)||0,1-d/580))
  }
  for(const [name,v] of levels)cue(name,v)
 }
 return {inGame,frame,get pausedInput(){return panel.open}}
})()

