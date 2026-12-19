const form=document.querySelector('form'), nick=form.querySelector('input'), start=form.querySelector('button'), info=form.querySelector('output')
const id=new URLSearchParams(location.search).get('room')
if(id)start.textContent='加入房间 →'
info.textContent=id?'好友邀请你加入双人对决':'创建房间后即可分享邀请链接'
form.onsubmit=e=>{
 e.preventDefault()
 if(location.protocol==='file:'){location.href='http://127.0.0.1:8793/';return}
 start.disabled=true
 info.textContent='正在连接…'
 const s=new WebSocket(location.origin.replace(/^http/,'ws'))
 const send=data=>s.send(JSON.stringify(data))
 s.onopen=()=>send({name:nick.value,id})
 let error,shown=false,game
 s.onclose=()=>{game?.stop();
  start.disabled=false
  if(!shown)info.textContent=error||'连接失败，请重试'
  else {form.querySelector('output').textContent='连接已断开，请返回主页';form.querySelectorAll('button').forEach(b=>b.disabled=true)}
 }
 s.onmessage=event=>{
  const state=JSON.parse(event.data)
  if(state.frame){game?.update(state);return}
  if(state.seconds===0){game=startGame(state,send);return}
  game?.stop();game=null
  if(state.error){error=state.error;return}
  const {players,me,seconds}=state, self=players[me]
  if(!shown){
   shown=true
   form.innerHTML='<label>邀请链接<input readonly></label><button type="button">复制邀请链接</button><p></p><p></p><div style="display:flex;gap:10px"><button type="button">剑士</button><button type="button">法师</button></div><button type="button"></button><output aria-live="polite"></output><a href="/">退出房间</a>'
   const link=form.querySelector('input')
   link.value=location.origin+'/?room='+state.id
   const [copy,a,b,ready]=form.querySelectorAll('button')
   copy.onclick=async()=>{
    try{await navigator.clipboard.writeText(link.value);copy.textContent='已复制'}
    catch{link.select();copy.textContent='请按 Ctrl+C 复制'}
   }
   for(const btn of [a,b])btn.onclick=()=>send({hero:btn.textContent})
   ready.onclick=()=>send({ready:ready.textContent==='准备'})
  }
  form.querySelectorAll('p').forEach((el,i)=>{
   const p=players[i]
   el.textContent=p?(i===me?'我 · ':'对手 · ')+p.name+' / '+(p.hero||'选角中')+(p.ready?' ✓':''):'等待好友加入…'
  })
  const [,a,b,ready]=form.querySelectorAll('button')
  for(const btn of [a,b]){
   btn.disabled=self.ready
   btn.style.background=self.hero===btn.textContent?'#be3432':''
  }
  ready.disabled=!self.hero
  ready.textContent=self.ready?'取消准备':'准备'
  form.querySelector('output').textContent=seconds===null?'双方选角并准备后倒计时':seconds?'开战倒计时 '+seconds:'双方就绪 · 战斗场景待接入'
 }
}




