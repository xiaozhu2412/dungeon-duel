const form=document.querySelector('form'), nick=form.querySelector('input'), start=form.querySelector('button'), info=form.querySelector('output')
const id=new URLSearchParams(location.search).get('room')
const guide=document.querySelector('#guide')
const roles={
 剑士:{type:'近战突袭',hp:120,shield:30,skills:[
  ['挥剑','向前挥砍，造成 25 点伤害。','0.4s'],
  ['突进','沿瞄准方向冲刺，对沿途敌人造成 28 点伤害。','3s'],
  ['旋风斩','持续旋转 1.2 秒，伤害周围敌人并抵消飞行物。','6s'],
  ['剑气','发射月牙剑气，造成 55 点伤害。','15s'],
  ['背水一战','生命低于 30% 时，普通攻击速度提高 50%。','']
 ]},
 法师:{type:'远程控制',hp:90,shield:40,skills:[
  ['魔法球','发射法球，命中造成 15 点伤害。','0.37s'],
  ['闪现','闪现后召唤两枚追踪光弹，优先锁定对手。','4s'],
  ['冰冻','造成 23 点伤害，冻结目标 2 秒。','6s'],
  ['魔法阵','在目标区域持续 3 秒，每半秒造成 13 点伤害。','15s'],
  ['护盾再生','脱战 4 秒后，每秒恢复 5 点护盾。','']
 ]}
}
function showSkills(root,hero){
 const role=roles[hero]
 const buttons=root.querySelectorAll('.choices button')
 buttons.forEach(btn=>btn.setAttribute('aria-pressed',String(btn.textContent===hero)))
 const moves=root.querySelector('.moves')
 if(moves.dataset.role===hero)return
 moves.dataset.role=hero
 moves.innerHTML='<div class="identity"><b>'+role.type+'</b><span>生命 '+role.hp+'　护盾 '+role.shield+'</span></div>'+
 role.skills.map(([name,text,cd],i)=>'<article><kbd>'+['左键','Q','E','R','被动'][i]+'</kbd><div><strong>'+name+'</strong><span>'+text+'</span></div><em>'+cd+'</em></article>').join('')
}
const idle={}
for(const [hero,prefix,n] of [['剑士','s0',7],['法师','s2',6]]){
 idle[hero]=Array.from({length:n},(_,i)=>{
  const img=new Image();img.src=prefix+i+'.png';return img
 })
}
function poses(){
 const t=matchMedia('(prefers-reduced-motion: reduce)').matches?0:Math.floor(performance.now()/165)
 for(const canvas of document.querySelectorAll('[data-preview] canvas,.stage canvas')){
  if(!canvas.offsetWidth)continue
  const hero=canvas.dataset.hero||canvas.parentElement.dataset.preview
  if(!hero)continue
  const seq=idle[hero],img=seq[t%seq.length]
  if(!img.complete||!img.naturalWidth)continue
  const c=canvas.getContext('2d')
  c.imageSmoothingEnabled=false;c.clearRect(0,0,65,65);c.save()
  if(canvas.closest('.seat:first-child')||canvas.parentElement.dataset.preview==='剑士'){c.translate(65,0);c.scale(-1,1)}
  if(hero==='剑士')c.drawImage(img,372,332,272,260,0,3,65,62)
  else c.drawImage(img,108,36,260,260,0,0,65,65)
  c.restore()
 }
}
setInterval(()=>{if(!document.hidden&&!document.querySelector('#audio-open.playing'))poses()},160)
for(const btn of document.querySelectorAll('[data-preview],#manual')){
 btn.onclick=()=>{showSkills(guide,btn.dataset.preview||'剑士');guide.showModal();guide.querySelector('[aria-pressed="true"]').focus({preventScroll:true})}
}
for(const btn of guide.querySelectorAll('.choices button'))btn.onclick=()=>showSkills(guide,btn.textContent)
document.querySelector('#close-guide').onclick=()=>guide.close()
if(id)start.textContent='加入房间 →'
info.textContent=id?'好友邀请你加入双人对决':'创建房间后，分享链接邀请好友'
function playerSeat(title){
 return '<div class="seat"><div class="tag">'+title+'</div><h3></h3><div class="stage"><canvas width="65" height="65"></canvas><i>?</i></div><strong></strong><span></span></div>'
}
function enterRoom(state,send){
 guide.close()
 document.body.classList.add('inside')
 document.querySelector('main').classList.add('room')
 form.innerHTML=`
 <div class="topline"><h2>选择角色<em></em></h2>
 <div class="share"><input readonly aria-label="邀请链接"><button type="button" id="copy">复制邀请链接</button></div></div>
 <div class="seats">${playerSeat('01　/　我方')}
 <div class="loadout"><div class="choices"><button type="button">剑士</button><button type="button">法师</button></div><div class="moves"></div></div>
 ${playerSeat('02　/　对手')}</div>
 <div class="bottomline"><a href="/">退出房间</a><output aria-live="polite"></output><button type="button" id="ready">准备</button></div>`
 const link=form.querySelector('input'),copy=form.querySelector('#copy')
 link.value=location.origin+'/?room='+state.id
 link.onclick=()=>link.select()
 let timer
 copy.onclick=async()=>{
  clearTimeout(timer)
  try{await navigator.clipboard.writeText(link.value);copy.textContent='已复制 ✓'}
  catch{link.select();copy.textContent='按 Ctrl+C 复制'}
  timer=setTimeout(()=>copy.textContent='复制邀请链接',2200)
 }
 for(const btn of form.querySelectorAll('.choices button'))btn.onclick=()=>send({hero:btn.textContent})
 const ready=form.querySelector('#ready')
 ready.onclick=()=>send({ready:ready.dataset.ready!=='true'})
}
function renderRoom({players,me,seconds}){
 const self=players[me],other=players[1-me]
 form.querySelector('.topline em').textContent=players.length+' / 2'
 form.querySelectorAll('.seat').forEach((node,i)=>{
  const p=i?other:self
  node.querySelector('h3').textContent=p?.name||'等待好友'
  const canvas=node.querySelector('canvas')
  canvas.dataset.hero=p?.hero||''
  canvas.hidden=!p?.hero
  node.querySelector('i').hidden=!!p?.hero
  node.querySelector('strong').textContent=p?.hero||(!p?'空位':'未选择')
  const status=node.querySelector('span')
  status.textContent=!p?'分享链接邀请好友':p.ready?'✓ 已准备':p.hero?'尚未准备':'选择角色中'
  status.classList.toggle('ready',!!p?.ready)
 })
 poses()
 showSkills(form,self.hero||'剑士')
 for(const btn of form.querySelectorAll('.choices button')){
  btn.disabled=self.ready
  if(!self.hero)btn.setAttribute('aria-pressed','false')
 }
 const ready=form.querySelector('#ready')
 ready.disabled=!self.hero
 ready.dataset.ready=String(self.ready)
 ready.classList.toggle('cancel',self.ready)
 ready.textContent=self.ready?'取消准备':'准备'
 form.querySelector('output').textContent=seconds!=null?seconds+' 秒后开战':!self.hero?'点击剑士或法师选角，双方可以选择同一职业':!other?'等待好友加入':self.ready?'等待对手准备':'选好角色后点击准备'
}
form.onsubmit=e=>{
 e.preventDefault()
 if(location.protocol==='file:'){location.href='http://127.0.0.1:8793/';return}
 if(start.disabled)return
 start.disabled=true
 info.textContent='正在连接…'
 const s=new WebSocket(location.origin.replace(/^http/,'ws'))
 const send=data=>{if(s.readyState===WebSocket.OPEN)s.send(JSON.stringify(data))}
 s.onopen=()=>send({name:nick.value.trim(),id})
 let error,shown=false,game
 s.onclose=()=>{
  game?.stop()
  if(!shown){
   start.disabled=false
   info.textContent=error||'连接失败，请重试'
   if(error&&id){
    const back=document.createElement('a');back.href='/';back.textContent=' 返回主页'
    info.append(back)
   }
  }else{
   form.querySelector('output').textContent='连接已断开，请退出房间后重新加入'
   form.querySelectorAll('button').forEach(b=>b.disabled=true)
  }
 }
 s.onmessage=event=>{
  const state=JSON.parse(event.data)
  if(state.votes){game?.votes(state.votes);return}
  if(state.frame){game?.update(state);return}
  if(state.seconds===0){document.title='地牢决斗 · 地牢混战';game=startGame(state,send);return}
  if(game)document.title='地牢决斗 · 选择角色'
  game?.stop();game=null
  if(state.error){error=state.error;return}
  if(!shown){shown=true;enterRoom(state,send);document.title='地牢决斗 · 选择角色'}
  renderRoom(state)
 }
}
