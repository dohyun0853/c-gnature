const $=id=>document.getElementById(id), on=(id,fn)=>$(id).onclick=fn,show=(id,v=true)=>$(id).hidden=!v;
const music=$('bgm'),video=$('filmvideo'),popup=$('popup'),motion=!matchMedia('(prefers-reduced-motion: reduce)').matches;
let mode='cover',timer=0,muted=false,playing=false,jumpAt=0,stage='',hideTimer=0,session=0
const player=$('player'),seek=$('seek'),portrait=matchMedia('(orientation:portrait)')
function view(id){
 if(id!=='wall')clearTimeout(poll);mode=id;for(const el of document.querySelectorAll('main>section'))el.hidden=el.id!==id;
 document.body.classList.toggle('reading',id==='guide')
 document.body.classList.toggle('dark',['cinema','invite'].includes(id));show('quick',id!=='wall'&&id!=='cinema');show('snow',id!=='wall');scrollTo(0,0)
}
function equalizer(){
 const active=!muted&&(stage==='clip'||!music.paused)
 $('sound').classList.toggle('on',active);$('sound').classList.toggle('off',!active)
 $('sound').setAttribute('aria-label',active?'소리 끄기':'소리 켜기')
 $('filmmute').textContent=muted?'소리 켜기':'소리 끄기'
}
music.volume=.65;music.onplay=music.onpause=equalizer
function soundtrack(reset=false){
 if(reset)music.currentTime=0
 if(stage!=='clip'&&!muted)music.play().catch(equalizer)
}
function sound(){
 muted=stage==='clip'?!muted:!music.paused&&!muted
 video.muted=muted
 if(muted)music.pause();else if(stage!=='clip')soundtrack(music.ended)
 equalizer();reveal()
}
on('sound',sound);on('filmmute',sound)
function wide(value){
 document.body.classList.toggle('wide',value)
 $('expand').querySelector('span').textContent=value?'화면 축소':'전체화면'
 show('filmmute',value);reveal()
}
function shrink(){
 wide(false)
 if(document.fullscreenElement===$('cinema'))document.exitFullscreen().catch(()=>{})
}
on('expand',async()=>{
 if(document.body.classList.contains('wide'))return shrink()
 wide(true)
 // Keep the rotated, in-page player when the browser does not support element fullscreen.
 try{await $('cinema').requestFullscreen({navigationUI:'hide'})}catch{}
})
document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement)wide(false)})
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&document.body.classList.contains('wide'))shrink()
 if(e.key==='Tab')reveal()
})
function halt(){
 session++;clearTimeout(timer);stage='';playing=false;video.pause();music.pause()
 document.body.classList.remove('watching');shrink();$('cover').classList.remove('rush');jumpAt=0
}
function home(){halt();music.currentTime=0;$('cover').classList.remove('opened');document.querySelector('.stationery').inert=true;view('cover')}
on('home',home)
function unseal(){
 if($('cover').classList.contains('opened'))return
 $('cover').classList.add('opened');document.querySelector('.stationery').inert=false;soundtrack(true)
}
on('start',unseal);on('tap',unseal);on('playfilm',openInvite);on('replay',openInvite)
function openInvite(){
 if(jumpAt)return
 halt()
 const id=session
 $('cover').classList.add('opened');view('cover');jumpAt=performance.now();$('cover').classList.add('rush')
 stage='intro';soundtrack(true)
 // Prime playback on the original tap. Pause before the first shutter sound.
 if(video.error)video.load()
 video.muted=muted;video.currentTime=0
 video.play().then(()=>{if(session===id&&stage==='intro'){video.pause();video.currentTime=0}}).catch(()=>{})
 timer=setTimeout(()=>{
  jumpAt=0;$('cover').classList.remove('rush');view('cinema')
  show('question');show('introSkip');show('verse',false);show('player',false)
  timer=setTimeout(()=>{
   music.pause();stage='clip';show('snow',false);show('question',false);show('introSkip',false)
   show('player');document.body.classList.add('watching')
   video.currentTime=0;progress();equalizer()
   if(document.hidden){video.pause();controls()}else playClip()
  },motion?3250:250)
 },motion?1590:120)
}
function reveal(){
 clearTimeout(hideTimer);document.body.classList.remove('quiet')
 const row=stage==='clip'&&(document.body.classList.contains('wide')||!portrait.matches)
 document.body.classList.toggle('cinemaRow',row)
 if(!row||video.paused)return
 hideTimer=setTimeout(()=>{if(stage==='clip'&&!video.paused)document.body.classList.add('quiet')},2200)
}
addEventListener('resize',reveal)
portrait.addEventListener?.('change',reveal)
player.onpointermove=e=>{if(e.pointerType==='mouse')reveal()}
player.onpointerdown=e=>{if(e.target!==video)reveal()}
player.onfocusin=reveal
function controls(){
 if(stage!=='clip')return
 playing=!video.paused
 $('pause').textContent=playing?'Ⅱ　일시정지':'▶　재생'
 show('resume',!playing);reveal()
}
function statusText(text=''){
 $('filmstatus').textContent=text;show('filmstatus',!!text)
}
function playClip(){
 const id=session
 if(video.error)video.load()
 statusText();video.muted=muted
 video.play().catch(()=>{
  if(id!==session||stage!=='clip')return
  if(video.error)statusText('재생할 수 없어요. 다시 시도해 주세요.')
  controls()
 })
 controls()
}
function togglePlay(){
 if(stage!=='clip')return
 if(video.paused)playClip();else video.pause()
}
video.onclick=()=>document.body.classList.contains('quiet')?reveal():togglePlay()
video.onpause=controls
video.onplaying=()=>{statusText();controls()}
video.onwaiting=()=>{if(stage==='clip'&&!video.paused)statusText('영상을 불러오는 중이에요…')}
video.onerror=()=>{
 if(stage==='clip'){video.pause();controls();statusText('영상을 불러오지 못했어요. 다시 시도해 주세요.')}
}
function clock(sec){return Math.floor(sec/60)+':'+String(Math.floor(sec%60)).padStart(2,'0')}
function progress(){
 const duration=Number.isFinite(video.duration)?video.duration:63.27
 seek.max=duration;seek.value=video.currentTime
 seek.style.setProperty('--pct',100*video.currentTime/duration+'%')
 $('elapsed').textContent=clock(video.currentTime);$('total').textContent=clock(duration)
}
video.ontimeupdate=video.onloadedmetadata=progress
seek.oninput=()=>{if(video.readyState)video.currentTime=Number(seek.value);progress();reveal()}
on('pause',togglePlay);on('resume',playClip);on('skip',finish);on('introSkip',finish)
video.onended=()=>{if(stage==='clip')finish()}
function finish(){
 if(mode!=='cinema'||stage==='close')return
 halt();stage='close';show('snow')
 for(const x of ['question','player','introSkip'])show(x,false)
 show('verse');timer=setTimeout(()=>openGuide(0),2350)
}
const pages=[...document.querySelectorAll('#guide .guidePage')]
const markers=[...document.querySelectorAll('#guide .pager button')]
let pageIndex=0,flip
function openGuide(index){
 if(index<0||index>=pages.length)return
 const entering=mode!=='guide'
 if(!entering&&index===pageIndex)return
 const direction=index<pageIndex?-1:1
 pageIndex=index
 if(entering){halt();view('guide')}
 pages.forEach((page,i)=>{
  page.hidden=i!==index
  if(i===index)markers[i].setAttribute('aria-current','step')
  else markers[i].removeAttribute('aria-current')
 })
 show('guidePrev',index!==0)
 $('guideMail').toggleAttribute('hidden',index!==pages.length-1)
 $('guideLabel').textContent=['일정 보기','규칙 보기','편지함 열기'][index]
 $('guide').scrollTop=0
 pages[index].focus({preventScroll:true})
 flip?.cancel()
 if(motion){
  flip=$('guidePaper').animate([
   {opacity:0,transform:entering?'translateY(18px)':`translateX(${direction*28}px) rotateY(${direction*23}deg)`},
   {opacity:1,transform:'none'}
  ],{duration:460,easing:'cubic-bezier(.18,.75,.25,1)'})
 }
}
markers.forEach((button,index)=>button.onclick=()=>openGuide(index))
on('guidePrev',()=>openGuide(pageIndex-1))
on('guideNext',()=>pageIndex===pages.length-1?wall():openGuide(pageIndex+1))
$('guide').addEventListener('keydown',e=>{
 if(e.key==='ArrowLeft')openGuide(pageIndex-1)
 if(e.key==='ArrowRight')openGuide(pageIndex+1)
})
let touchStart
$('guidePaper').addEventListener('touchstart',e=>{
 touchStart=e.touches.length===1?e.touches[0]:null
},{passive:true})
$('guidePaper').addEventListener('touchend',e=>{
 if(!touchStart)return
 const dx=e.changedTouches[0].clientX-touchStart.clientX
 const dy=e.changedTouches[0].clientY-touchStart.clientY
 touchStart=null
 if(Math.abs(dx)>55&&Math.abs(dx)>2*Math.abs(dy))openGuide(pageIndex+(dx<0?1:-1))
},{passive:true})

const snow=$('snow'),ctx=snow.getContext('2d');let w,h,last=0;
function resize(){w=innerWidth;h=innerHeight;let d=Math.min(devicePixelRatio,2);snow.width=w*d;snow.height=h*d;ctx.setTransform(d,0,0,d,0,0)}
resize();addEventListener('resize',resize);
const points=Array.from({length:370},()=>({x:Math.random()-.5,y:Math.random()-.5,z:Math.random()*.96+.04,r:Math.random()*.85+.28,a:Math.random()*6.28}))
function loop(now){
 requestAnimationFrame(loop);
 if(snow.hidden||(!motion&&last))return;
 const dt=Math.min((now-last)/1000,.065);last=now;
 const rush=jumpAt?Math.min(1,(now-jumpAt)/1600):0, speed=.012+2.15*rush*rush;
 ctx.clearRect(0,0,w,h);ctx.fillStyle='#fff';
 for(let p of points){
   let old=p.z;p.z-=dt*speed;if(p.z<.04){p.z=old=1;p.x=Math.random()-.5;p.y=Math.random()-.5}
   p.y+=dt*.016;if(p.y>.5)p.y=-.5;
   let x=p.x*w+Math.sin(now/1400+p.a)*6,y=p.y*h,X=w*.51+x/p.z,Y=h*.54+y/p.z,r=Math.min(4,p.r/p.z);
   if(X<0||Y<0||X>w||Y>h)continue;
   ctx.globalAlpha=.25+.57*p.r;ctx.beginPath();
   if(rush>.15){ctx.strokeStyle='white';ctx.lineWidth=r;ctx.moveTo(w*.51+x/old,h*.54+y/old);ctx.lineTo(X,Y);ctx.stroke()}
   else{ctx.arc(X,Y,r,0,Math.PI*2);ctx.fill()}
 }
 if(rush>.64){ctx.globalAlpha=Math.min(1,(rush-.64)*3.2);ctx.fillRect(0,0,w,h)}
 ctx.globalAlpha=1
}
requestAnimationFrame(loop);
const api='https://signature-awards-2026.richdate2.chatgpt.site/lt/'
const sessionKey='winter-lt-session'
const colors=['#fff3cc','#e6edff','#fde6e4','#e4f3e6','#f4e8fc','#fffdf3']
let token='',me=null,version=-1,letters=new Map(),poll,epoch=0
try{token=sessionStorage.getItem(sessionKey)||''}catch{}
function remember(value){
 token=value
 try{if(token)sessionStorage.setItem(sessionKey,token);else sessionStorage.removeItem(sessionKey)}catch{}
}
async function request(action,data={},auth=token){
 const c=new AbortController(),timeout=setTimeout(()=>c.abort(),12500)
 try{
  const res=await fetch(api+action,{method:'POST',credentials:'omit',cache:'no-store',headers:{'Content-Type':'application/json','X-Event':'signature','X-Pass':auth},body:JSON.stringify(data),signal:c.signal})
  const value=await res.json()
  if(!res.ok)throw Object.assign(new Error(value.error||'다시 시도해 주세요.'),{status:res.status})
  return value
 }catch(e){
  if(e.status)throw e
  throw new Error('서버에 연결할 수 없어요. 인터넷 연결을 확인하고 다시 시도해 주세요.')
 }finally{clearTimeout(timeout)}
}
function lock(message=''){
 epoch++;clearTimeout(poll);remember('');popup.close();$('inside').replaceChildren()
 me=null;$('compose').disabled=true;letters.clear();version=-1;$('grid').replaceChildren();$('who').textContent='';$('birth').value=''
 show('insideWall',false);show('gate');$('err').textContent=message
}
function update(data){
 if(data.version<version)return
 me=data.member;$('compose').disabled=false
 $('who').textContent=data.name+' 님'
 show('gate',false);show('insideWall')
 if(data.letters&&version!==data.version){
  letters=new Map(data.letters.map(n=>[n.member,n]));version=data.version;paint()
 }
 $('sync').textContent='실시간으로 연결됐어요'
}
function schedule(ms=2800){
 clearTimeout(poll)
 if(mode==='wall'&&token&&!document.hidden)poll=setTimeout(syncBoard,ms)
}
async function syncBoard(){
 clearTimeout(poll)
 if(mode!=='wall'||!token)return
 const id=epoch
 try{
  const data=await request('board',{version})
  if(id!==epoch)return
  update(data);schedule()
 }catch(e){
  if(id!==epoch)return
  if(e.status===401){lock(e.message);return}
  if(me===null){$('err').textContent='편지함을 다시 연결하고 있어요.';show('gate')}
  else $('sync').textContent='연결을 다시 시도하고 있어요.'
  schedule(5000)
 }
}
$('gate').onsubmit=async e=>{
 e.preventDefault()
 const birth=$('birth').value
 if(!/^[0-9]{6}$/.test(birth))return
 $('err').textContent='';$('enter').disabled=true;$('enter').textContent='확인 중…'
 const id=++epoch
 try{
  const user=await request('login',{birth},'')
  if(id!==epoch)return
  $('birth').value='';remember(user.token);me=user.member;version=-1;letters.clear()
  $('who').textContent=user.name+' 님';$('sync').textContent='편지를 불러오는 중이에요.'
  show('gate',false);show('insideWall')
  await syncBoard()
 }catch(e){if(id===epoch)$('err').textContent=e.message}
 finally{$('enter').disabled=false;$('enter').textContent='편지함 열기'}
}
on('logout',()=>{
 const old=token;lock();request('logout',{},old).catch(()=>{})
})
function wall(){
 halt();view('wall');$('err').textContent=''
 if(token)syncBoard();else lock()
}
on('quick',wall);on('back',()=>{halt();view('cover');$('cover').classList.add('opened');document.querySelector('.stationery').inert=false})
on('compose',edit);on('close',()=>popup.close())
function dialog(content){$('inside').innerHTML=content;if(!popup.open)popup.showModal()}
function paint(){
 $('writeLabel').textContent=letters.has(me)?'내 편지 수정하기':'편지 쓰기'
 $('count').textContent=letters.size
 const grid=$('grid'),focused=document.activeElement?.id
 grid.replaceChildren()
 for(let i=0;i<29;i++){
  const n=i+1,own=i===me,note=letters.get(i)
  const el=document.createElement(note||own?'button':'div')
  el.className='note'+(note?'':' empty')+(own?' mine':'');el.id='n'+n
  el.style.cssText='--sheet:'+colors[(n*5+3)%6]+';--rot:'+((n%5-2)*.55)+'deg'
  el.innerHTML='<span class="num">No. '+String(n).padStart(2,'0')+'</span>'
  if(note){
   const p=document.createElement('p'),b=document.createElement('b')
   p.textContent=note.body;b.innerHTML='<i>From.</i>';b.append(note.name)
   el.append(p,b);el.onclick=()=>read(i)
  }else{
   el.innerHTML+='<svg><use href="#'+(own?'pencil':'mail')+'"/></svg>'
   if(own){el.innerHTML+='<b>내 편지 쓰기</b>';el.onclick=edit}
  }
  grid.append(el)
 }
 grid.insertAdjacentHTML('beforeend','<div class="endmark"><svg class="mark"><use href="#hill"/></svg>C:gnature</div>')
 if(focused&&/^n\d+$/.test(focused))$(focused)?.focus({preventScroll:true})
}
function read(i){
 const note=letters.get(i);if(!note)return
 dialog('<h2>Dear C:gnature</h2><small>편지 '+String(i+1).padStart(2,'0')+' / 29</small><p id="whole"></p><div id="author"></div><button id="done" class="go">닫기</button>'+(i===me?'<button class="again" id="revise">내 편지 수정하기</button>':''))
 $('whole').textContent=note.body;$('author').textContent='From. '+note.name;on('done',()=>popup.close());if(i===me)on('revise',edit)
}
function edit(){
 if(me===null||version<0){syncBoard();return}
 const original=letters.get(me),revision=original?.revision||0
 dialog('<h2>Dear C:gnature</h2><div id="sender"></div><form id="noteform"><label>시그니처에게 하고 싶은 말<textarea id="msg" required maxlength="2000" placeholder="함께한 일 년 중 가장 기억에 남는 순간은 언제였나요?"></textarea></label><div class="bar"><small>이름과 내용이 29명에게 공개돼요.</small><small id="length"></small></div><p class="warn" id="error" role="alert"></p><button class="go" id="save">'+(original?'수정한 편지 저장':'롤링페이퍼에 남기기')+'</button></form>')
 $('sender').textContent='From. '+$('who').textContent
 const msg=$('msg'),save=$('save'),error=$('error')
 msg.value=original?.body||'';msg.oninput=()=>$('length').textContent=msg.value.length+' / 2000';msg.oninput()
 msg.focus()
 $('noteform').onsubmit=async e=>{
  e.preventDefault()
  if(!msg.value.trim()){error.textContent='편지 내용을 채워 주세요.';return}
  const id=epoch;save.disabled=true;error.textContent=''
  try{
   const data=await request('save',{revision,body:msg.value})
   if(id!==epoch)return
   update(data);schedule()
   if($('msg')===msg)popup.close()
   const current=$('n'+(me+1))
   current.scrollIntoView({behavior:motion?'smooth':'instant',block:'center'});current.focus({preventScroll:true})
   if(motion)current.animate([{opacity:0,transform:'translateY(-26px) rotate(4deg)'},{opacity:1,transform:'rotate(0)'}],{duration:700})
  }catch(err){
   if(id!==epoch)return
   if(err.status===401){lock(err.message);return}
   error.textContent=err.message
   if(err.status===409)syncBoard()
  }finally{save.disabled=false}
 }
}
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){clearTimeout(poll);if(stage==='clip')video.pause()}
 else if(mode==='wall')syncBoard()
})
window.addEventListener('online',syncBoard)
window.addEventListener('pageshow',event=>{if(event.persisted)syncBoard()})
