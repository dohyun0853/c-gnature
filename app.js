const $=q=>document.querySelector(q),$$=q=>Array.from(document.querySelectorAll(q)),num=i=>String(i).padStart(2,'0');
const icon=id=>'<svg class="icon '+id+'" aria-hidden="true"><use href="#'+id+'"/></svg>',star='',arrow=icon('arrow');
const btn=(act,label,c='',n='')=>'<button class="'+c+'" data-act="'+act+'" data-n="'+n+'">'+label+'</button>';
const show=$('#show'),home=$('#home'),panel=$('#panel');
const variant=location.hash.slice(1).toUpperCase(),comparing=/^[ABC]$/.test(variant);
const subtitle='특별함이 모여 새겨진 우리의 일년';
function updateScroll(){
 if(stage!=='home')return;
 let f=cut.matches||!motion?0:Math.min(1,scrollY/(innerHeight*.8));
 $('.hero').style.setProperty('--travel',f);
 document.querySelector('header').classList.toggle('solid',scrollY>50);
}
addEventListener('scroll',updateScroll,{passive:true});
function modal(html){panel.innerHTML=btn('close','<span aria-hidden="true">×</span><span class="sr">닫기</span>','close')+html;if(!panel.open)panel.showModal();panel.scrollTop=0}
function avatar(person){
 let pair=person.split('♡');
 if(pair.length>1)return '<div class="pair">'+pair.map(avatar).join('')+'</div>';
 let n=names.indexOf(person);
 return '<div class="avatar" aria-hidden="true" style="--h:'+((n+3)*47%360)+'deg;--a:'+((n*13)%68)+'deg">'+(photos[person]?'<img src="'+photos[person]+'" alt="">':'<div class="portrait">'+star+'<em>'+(person==='모두'?'29':person)+'</em><span>C:gnature</span></div>')+'</div>';
}
function label(){return '<small>2026 &nbsp; C:GNATURE AWARDS　 /　 '+num(idx+1)+' OF 11</small>'}
function explode(){
 const sparks=document.createElement('div');sparks.className='sparks';show.append(sparks);
 for(let i=0;i<115;i++){
  const el=document.createElement('i'),angle=Math.random()*6.28,r=15+Math.random()*52;
  sparks.append(el);
  el.animate([{transform:'scale(0)'},{opacity:1,offset:.12},{transform:'translate('+Math.cos(angle)*r+'vw,'+(Math.sin(angle)*r+8)+'vh) rotate('+i*124+'deg)',opacity:0}],{duration:1300+Math.random()*1300,easing:'cubic-bezier(.12,.61,.4,1)',fill:'forwards'})
 }
 setTimeout(()=>sparks.remove(),2800)
}
function ending(){
 panel.close();layout('ending','<div class="spiral">'+names.map((p,i)=>'<div style="--i:'+i+'">'+avatar(p)+'<b>'+p+'</b></div>').join('')+'</div><div class="creditTitle"><small>THE 44TH　 /　 2026</small><h2>우리의 일년</h2>'+btn('roll','크레딧 보기 '+arrow,'outline')+'</div>');
 if(motion&&!cut.matches)endingTimer=setTimeout(roll,5400)
}
function roll(){
 layout('rolling','<div class="credits"><div class="crawl"><small>SOONGSIL UNIVERSITY　/　CHEMICAL ENGINEERING</small><h2>C:gnature</h2><p>숭실대학교 화학공학과 제44대 학생회</p><div class="cast">'+names.map(p=>'<div>'+avatar(p)+'<b>'+p+'</b></div>').join('')+'</div>'+star+'<h3>'+subtitle+'</h3><p>함께해 주셔서 감사합니다.</p>'+btn('home','처음으로','outline')+'</div></div>'+btn('rollpause','일시정지','rollbtn'));
 const c=$('.credits'),b=$('.rollbtn');let play=motion&&!cut.matches,prev=performance.now(),position=0;
 function status(){b.textContent=play?'일시정지':'자동 재생'}
 function toggle(){play=!play;position=c.scrollTop;if(c.scrollTop>=c.scrollHeight-c.clientHeight-1)position=0;status()}
 b.onclick=toggle;status();
 for(let ev of ['wheel','touchstart','pointerdown'])c.addEventListener(ev,()=>{play=false;status()},{passive:true});
 function frame(n){if(!c.isConnected)return;if(play&&motion&&!document.hidden){position+=Math.min(n-prev,50)*.062;c.scrollTop=position;if(c.scrollTop>=c.scrollHeight-c.clientHeight-1){play=false;status()}}prev=n;requestAnimationFrame(frame)}
 requestAnimationFrame(frame)
}
const admin=role==='admin',guest=role==='guest',projector=role==='screen',theme=0;
const practice=location.pathname.split('/').includes('practice');
const root=practice?'/practice':'';
const storageKey=practice?'rehearsal-session':'session';
const joinMatch=practice&&guest&&location.hash.match(/^#join=([a-f0-9]{32})$/);
if(joinMatch)sessionStorage.setItem('rehearsal-invite',joinMatch[1]);
const joinKey=practice&&guest?sessionStorage.getItem('rehearsal-invite'):'';
const onPages=location.origin==='https://dohyun0853.github.io';
const backend=onPages?'https://signature-awards-2026.richdate2.chatgpt.site':'';
const downloads=new Map();
function loadMedia(el){
 const path=el.dataset.media;
 if(!path||!path.startsWith('/media/')||!token)return;
 if(!downloads.has(path))downloads.set(path,fetch(backend+root+path,{headers:{'X-Pass':token},credentials:'omit'}).then(async r=>{
  if(!r.ok)throw Error();
  return URL.createObjectURL(await r.blob())
 }));
 downloads.get(path).then(url=>{if(el.isConnected)el.src=url}).catch(()=>{
  downloads.delete(path);
  if(el.isConnected&&!el.dataset.retry){el.dataset.retry='1';setTimeout(()=>loadMedia(el),1000)}
 })
}
const visibleMedia=new IntersectionObserver(entries=>{
 for(const {target,isIntersecting} of entries)if(isIntersecting){visibleMedia.unobserve(target);loadMedia(target)}
});
let names=[],awards=[],photos={},films={},state=null,stage='home',idx=0,endingTimer,selected=-1,updating=false,playTimer,timeout,uploading=false;
let ticket=location.hash.slice(1).toUpperCase(),token=guest?sessionStorage.getItem(storageKey)||'':'local';
if(!guest||joinMatch)ticket='';
if(joinMatch)history.replaceState(null,'',location.pathname);
if(ticket){history.replaceState(null,'',location.pathname);token='';sessionStorage.removeItem(storageKey)}
const controls=$('#controls'),network=$('#network');
const actions={lobby:['intro','첫 부문 소개'],intro:['open','투표 시작'],voting:['close','마감 및 시상'],results:['next','다음 부문 소개'],ending:['again','엔딩 다시 보기']};
const steps={lobby:'입장 대기',intro:'후보 소개',voting:'투표 중',drum:'수상 발표',results:'시상 완료',ending:'엔딩'};
const badge=()=>practice?'리허설':'본행사';
function statusMsg(message){network.hidden=!message;network.textContent=message}
function layout(next,html=''){
 clearTimeout(endingTimer);stage=next;home.hidden=next!=='home';show.hidden=!home.hidden;
 document.body.classList.toggle('inside',home.hidden);
 $('header').classList.toggle('solid',home.hidden);
 visibleMedia.disconnect();
 show.innerHTML=onPages?html.replaceAll(' src="/media/',' data-media="/media/'):practice?html.replaceAll(' src="/media/',' src="/practice/media/'):html;show.className=next;window.scrollTo(0,0);
 if(next==='rolling'){
  $('.crawl [data-act=home]').textContent='시상 결과';
  if(photos['모두'])$('.crawl h3').insertAdjacentHTML('beforebegin','<img class="group" '+(onPages?'data-media':'src')+'="'+(onPages?'':root)+photos['모두']+'" alt="시그니처 단체 사진">')
 }
 if(onPages)$$('#show [data-media]').forEach(el=>el.tagName==='VIDEO'?visibleMedia.observe(el):loadMedia(el));
 if(!home.hidden){resizeArt();paint(clock);updateScroll()}
}
function headerBar(){
 $('header').innerHTML='<span class="word">C<span>:</span>gnature</span>'+(practice?'<small class="rehearsalTag">리허설</small>':'')+'<nav>'+
 (admin&&state?(practice?btn('invite','연습 링크'):'<a href="/practice/admin">리허설</a><a target="_blank" rel="noopener" href="/tickets">입장권 29장</a>'+btn('media','사진·영상'))+'<a target="_blank" rel="noopener" href="'+root+'/screen">상영 화면 ↗</a>':'')+
 (state?btn('menu','시상 순서'):'')+(admin&&state?btn('stop','로그아웃'):'')+(guest&&state?btn('exit','퇴장'):'')+
 (projector?btn('full','전체 화면'):'')+btn('motion',motion?'Ⅱ':'▷','pause')+'</nav>';
 $('.pause').setAttribute('aria-label',motion?'모션 정지':'모션 재생')
}
function lobby(){
 const invite=guest&&!state?btn('enter',(practice?'리허설 입장 ':'시상식 입장 ')+arrow,'primary'):guest?'<p class="standby">입장 완료　·　잠시 후 시작합니다</p>':admin?'<small>진행 PC　 /　 '+badge()+'</small>':'';
 $('#titleblock').innerHTML='<div class="gala"><div class="date">2026</div><h1>C:gnature<span>AWARDS</span></h1><p>'+subtitle+'</p>'+invite+'</div>';
 $('#program').innerHTML=state?'<div><small>2026　 /　 시그니처 어워드</small><h2>Program</h2><p>11개 부문　·　트로피 12개</p></div><div>'+order()+'</div>':'';
 $('#program').hidden=!state||projector;
 $('.scroll').hidden=$('#program').hidden;
 $('.runway').style.height=$('#program').hidden?'100svh':'';
 layout('home')
}
function order(){
 return awards.map((a,i)=>'<div class="line"><small>'+num(i+1)+'</small><b>'+a.title+'</b><span>'+(state.history[i]||i===10&&a.list.length?'시상 완료':i===idx?steps[state.phase]:'대기')+'</span></div>').join('')
}
function init(){
 document.body.classList.add(role);if(practice)document.body.classList.add('practice');
 document.title=(practice?'리허설 · ':'')+'시그니처 어워드 · '+(admin?'관리자':guest?'참가자':'상영 화면');
 headerBar();setupArt();lobby();
 if(!guest)operatorLogin();else if(token)sync(true);else if(ticket)entry(true);else if(joinKey)entry()
}
async function api(path,data={}){
 let apiScope=['host','logout'].includes(path)?'':root;
 let resp=await fetch(backend+apiScope+'/'+path,{method:'POST',credentials:onPages?'omit':'same-origin',headers:{'X-Event':'signature','X-Pass':token,'Content-Type':data instanceof Blob?'application/octet-stream':'application/json'},body:data instanceof Blob?data:JSON.stringify(data),signal:AbortSignal.timeout(data instanceof Blob?120000:12000)});
 let json=await resp.json();
 if(!resp.ok){let e=new Error(json.error);e.status=resp.status;throw e}
 return json
}
function entry(real=false){
 if(joinKey&&!real){seatPicker();return}
 modal('<small>'+(practice?'리허설':'2026')+'　 /　 개인 입장권</small><h2>시그니처 어워드</h2><form id="gate"><label>입장 번호<input id="code" autocomplete="off" required placeholder="QR 또는 카드에 적힌 번호" maxlength="30"></label><label>생년월일 6자리<input type="password" id="birth" inputmode="numeric" maxlength="6" autocomplete="off" pattern="[0-9]{6}" placeholder="YYMMDD" required></label><p role="status" id="hint">익명 투표 · 부문마다 한 표만 행사할 수 있어요.</p><button class="primary" type="submit">입장하기 '+arrow+'</button></form>');
 $('#code').value=ticket;if(ticket)$('#birth').focus();
 $('#gate').onsubmit=async e=>{
  e.preventDefault();const b=$('#gate button');b.disabled=true;
  let code=$('#code').value.toUpperCase().replace(/[ -]/g,'');
  let proof=await sha256(code+':'+$('#birth').value);$('#birth').value='';
  try{
   let auth=await api('login',{proof});ticket=code;token=auth.token;
   sessionStorage.setItem(storageKey,token);panel.close();sync(true)
  }catch(err){b.disabled=false;if($('#hint'))$('#hint').textContent=err.status?err.message:'연결이 끊겼어요. 인터넷 연결을 확인하세요.'}
 }
}
let pollId=0;
async function sync(full=false){
 const req=++pollId;clearTimeout(timeout);
 if(!token)return;
 try{
  let x=await api('state',{full:full||!state});
  if(req!==pollId)return;
  if(state&&!x.cats&&(state.media!==x.media||x.idx===10&&['results','ending'].includes(x.phase)&&!awards[10].list.length||x.rev>state.rev+1||x.phase==='lobby'&&state.phase!=='lobby'))return sync(true);
  statusMsg('');applyState(x);
 }catch(err){
  if(err.status===401&&!guest){hostForm();return}
  if(err.status===401&&guest){token='';sessionStorage.removeItem(storageKey);state=null;headerBar();lobby();entry();return}
  statusMsg('연결을 확인하고 있어요. 자동으로 다시 연결합니다.');console.error(err.message)
 }
 if(token&&req===pollId)timeout=setTimeout(()=>sync(),state?.phase==='drum'?Math.max(55,Math.min(310,state.remaining+10)):admin?780:state?.phase==='voting'?1100:1500)
}
function applyState(x){
 if(state&&x.rev<state.rev)return;
 if(state&&x.rev===state.rev&&x.total<state.total)return;
 const changed=!state||state.rev!==x.rev,refresh=changed||x.done!==state.done||state.media!==x.media;
 if(!!x.practice!==practice)throw Error('진행 모드가 일치하지 않습니다.');
 if(x.cats){
  names=x.names;awards=x.cats;photos={};films={};
  names.forEach((n,i)=>{const key='p'+i+'.jpg';if(x.files[key])photos[n]='/media/'+key+'?v='+x.files[key]});
  if(x.files['p29.jpg'])photos['모두']='/media/p29.jpg?v='+x.files['p29.jpg'];
  awards[5].list.forEach((n,i)=>{let key='v'+i+'.mp4';if(x.files[key])films[n]='/media/'+key+'?v='+x.files[key]})
 }
 state={...state,...x};idx=state.idx;
 if(changed){panel.close();selected=-1;headerBar();dock();if(x.phase==='drum')playDrum(x.remaining);else updateVolume()}
 if(refresh){
  if(x.phase==='lobby')lobby();
  if(x.phase==='intro')intro();
  if(x.phase==='voting')voting();
  if(x.phase==='drum'){
   const waves=Array.from({length:37},(_,i)=>'<i style="--delay:-'+(i*171%910)+'ms;--peak:'+(1.2-Math.abs(18-i)/18)+'"></i>').join('');
   layout('reveal','<div class="center"><small>THE AWARD GOES TO</small><h2>'+awards[idx].title+'</h2><div class="drumring" aria-hidden="true">'+waves+'</div><p>잠시 후 수상자를 발표합니다</p></div>')
  }
  if(x.phase==='results')winner(changed);
  if(x.phase==='ending')ending();
 }
 let p=Math.round(state.total*100/29);
 $$('.tally').forEach(el=>el.textContent=p+'%　'+state.total+' / 29');
 $$('.track .progress').forEach(el=>el.style.width=p+'%');
 const end=$('[data-act="closeVote"]');if(end)end.disabled=!state.total
}
function intro(){
 let a=awards[idx],film=idx===5;
 let candidates=idx===10?'<div class="grand"></div><p>올해의 시그니처를 소개합니다.</p>':'<p>'+(film?'후보별 명장면을 감상하세요.':'후보 어필 시간 · 잠시 후 투표가 열립니다.')+'</p><div class="strip '+(film?'cinema':'')+'">'+a.list.map(p=>'<article>'+(film&&films[p]?'<video controls preload="none" playsinline src="'+films[p]+'"></video>':avatar(p))+'<h3>'+p+'</h3></article>').join('')+'</div>'+(film?'<div class="actions">'+btn('prev','← 이전 영상','outline')+btn('nextfilm','다음 영상 →','outline')+'</div>':'');
 layout('intro','<div class="center">'+label()+'<h2>'+a.title+'</h2>'+candidates+'</div>');
 if(film){let rail=$('.cinema');rail.onscroll=()=>{$$('video').forEach(v=>{if(v.closest('article')!==rail.children[Math.round(rail.scrollLeft/rail.clientWidth)])v.pause()})}}
}
function voting(){
 let a=awards[idx],can=guest&&!state.done;
 let candidates='<div class="choices">'+a.list.map((p,i)=>can?btn('pick',avatar(p)+'<b>'+p+'</b><i>✓</i>','choice',i):'<article>'+avatar(p)+'<h3>'+p+'</h3></article>').join('')+'</div>';
 layout('voting','<div class="center">'+label()+'<h2>'+a.title+'</h2><div class="meter"><div><b><i></i>'+(state.done?'투표 완료':'투표 중')+'</b><span>참여율　<span class="tally"></span></span></div><div class="track"><div class="progress"></div></div></div>'+
 (state.done?'<div class="done"><h3>소중한 한 표가 반영됐어요.</h3><p>투표가 마감되면 수상자를 공개합니다.</p></div>':(can?'<p>익명 투표 · 한 '+(idx===8?'팀':'후보')+'만 선택하세요.</p>':'')+candidates+(can?'<button class="primary" data-act="confirm" disabled>투표하기 '+arrow+'</button>':''))+'</div>')
}
function board(a,v,total){
 return a.list.map((p,i)=>'<div class="resultline"><span>'+p+'</span><div class="track"><div style="width:'+v[i]/total*100+'%"></div></div><b>'+v[i]+'표　'+(100*v[i]/total).toFixed(1)+'%</b></div>').join('')
}
function winner(pop){
 const a=awards[idx],v=state.history[idx],w=idx===10?a.list:a.list.filter((p,i)=>v[i]===Math.max(...v));
 layout('results','<div class="center">'+label()+'<h2>'+a.title+'</h2><div class="winnerlabel">'+(w.length>1?'공동 수상':'WINNER')+'</div><div class="winners">'+w.map(p=>'<div>'+avatar(p)+'<h3>'+p+'</h3></div>').join('')+'</div>'+(idx===10?'':'<details><summary>득표 결과　·　총 '+state.total+'표</summary>'+board(a,v,state.total)+'</details>')+'</div>');
 if(pop&&motion&&!cut.matches)explode()
}
function dock(){
 if(!admin)return;
 const {phase}=state;
 let [action,title]=idx===10&&phase==='intro'?['grand','대상 발표']:idx===10&&phase==='results'?['ending','엔딩 크레딧']:actions[phase]||['','발표 중'];
 controls.hidden=false;
 controls.innerHTML='<div class="operator"><small>'+badge()+'　/　'+steps[phase]+'</small><b>'+num(idx+1)+'　'+awards[idx].title+'</b>'+(phase==='lobby'?'<span>'+state.urls[0]+'</span>':'')+'</div><div class="mixer">'+btn('audio',musicOn?'음악 끄기':'음악 켜기')+'<input id="level" aria-label="음량" type="range" min="0" max="100" value="'+level+'">'+btn('sample','드럼 듣기','audition')+'</div><div class="opactions">'+(state.practice?btn('reset','연습 초기화'):'')+(action?btn(action==='close'?'closeVote':'manage',title+' '+arrow,'primary',action):'<b>발표 중…</b>')+'</div>';
 $('#level').oninput=e=>{level=Number(e.target.value);updateVolume()}
}
async function action(path,data){
 if(updating)return;updating=true;
 try{await api(path,data);panel.close();await sync(true)}
 catch(e){panel.close();statusMsg(e.status?e.message:'서버와 연결이 끊겼습니다. 다시 확인하세요.');setTimeout(()=>sync(true),1800)}
 finally{updating=false}
}
let musicOn=false,level=52,ac,bg,rollGain,player,drummer,buffers,mutedUntil=0,autoMusic=true;
function audioSetup(){
 if(!admin)return;
 if(!ac){
  ac=new AudioContext();bg=ac.createGain();bg.connect(ac.destination);rollGain=ac.createGain();rollGain.connect(ac.destination);
  buffers=Promise.all(['/gala.mp3','/drum.mp3'].map(async u=>ac.decodeAudioData(await (await fetch(u)).arrayBuffer())));
  buffers.catch(()=>statusMsg('음원을 불러오지 못했습니다. 새로고침해 주세요.'))
 }
 ac.resume();updateVolume()
}
function updateVolume(){
 if(!ac)return;
 const quiet=state?.phase==='drum'||Date.now()<mutedUntil||$$('video').some(v=>!v.paused);
 bg.gain.setTargetAtTime(!musicOn?0:level/100*(quiet?.095:.77),ac.currentTime,.12);rollGain.gain.setTargetAtTime(level/100*1.3,ac.currentTime,.03);
 const b=$('[data-act=audio]');if(b)b.textContent=musicOn?'음악 끄기':'음악 켜기'
}
async function music(enable){
 audioSetup();musicOn=enable;updateVolume();
 if(enable&&!player){
  const [buffer]=await buffers;if(player)return;
  player=ac.createBufferSource();player.buffer=buffer;player.loop=true;
  player.connect(bg);player.start()
 }
}
async function playDrum(ms){
 if(!admin||!ac)return;
 let start=performance.now();const [,drum]=await buffers;
 let offset=(4000-ms+performance.now()-start)/1000;
 if(offset>=4.15)return;
 if(drummer)drummer.stop();
 drummer=ac.createBufferSource();drummer.buffer=drum;drummer.connect(rollGain);
 mutedUntil=Date.now()+Math.max(0,4400-offset*1000);updateVolume();drummer.start(0,Math.max(0,offset));
 clearTimeout(playTimer);playTimer=setTimeout(updateVolume,4600-offset*1000)
}
document.addEventListener('play',updateVolume,true);document.addEventListener('pause',updateVolume,true);
function mediaPanel(){
 modal('<small>MEDIA　 /　 행사 PC에 저장</small><h2>사진과 영상</h2><p>이름을 선택하면 기존 사진을 교체합니다. 최대 80MB의 MP4 영상도 추가할 수 있어요.</p><label>대상<select id="subject">'+[...names,'모두'].map((p,i)=>'<option value="p'+i+'.jpg">'+p+(photos[p]?' · 사진 있음':' · 사진 없음')+'</option>').join('')+awards[5].list.map((p,i)=>'<option value="v'+i+'.mp4">명장면상 / '+p+(films[p]?' · 영상 있음':' · 영상 없음')+'</option>').join('')+'</select></label><input id="file" type="file" accept="image/*"><p id="note"></p>'+btn('save','선택한 파일 저장','primary'));
 $('#subject').onchange=()=>{$('#file').value='';$('#file').accept=$('#subject').value.endsWith('.mp4')?'video/mp4':'image/*'}
}
async function save(){
 if(uploading)return;const file=$('#file').files[0],key=$('#subject').value;
 if(!file){$('#note').textContent='파일을 먼저 선택하세요.';return}
 uploading=true;
 try{
  let data=file;$('#note').textContent='저장 중…';
  if(key.endsWith('jpg')){
   const bitmap=await createImageBitmap(file);let c=document.createElement('canvas'),k=Math.min(1,1200/Math.max(bitmap.width,bitmap.height));
   c.width=bitmap.width*k;c.height=bitmap.height*k;c.getContext('2d').drawImage(bitmap,0,0,c.width,c.height);bitmap.close();
   data=await new Promise(resolve=>c.toBlob(resolve,'image/jpeg',.92))
  }
  if(data.size>80*1024*1024)throw Error('파일이 80MB를 초과합니다.');
  await api('upload/'+key,data);panel.close();await sync(true)
 }catch(e){if($('#note'))$('#note').textContent=e.message}finally{uploading=false}
}
function resultsLog(){
 modal('<small>PROGRAM　 /　 11개 부문</small><h2>시상 순서</h2>'+order()+'<h2>마감된 부문</h2>'+Object.entries(state.history).map(([i,v])=>'<details><summary>'+awards[i].title+'</summary>'+board(awards[i],v,v.reduce((a,b)=>a+b,0))+'</details>').join(''))
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-act]');if(!b)return;let {act,n}=b.dataset;
 switch(act){
 case 'enter':entry();break;
 case 'real':entry(true);break;
 case 'invite':shareRehearsal();break;
 case 'copyInvite':navigator.clipboard.writeText(state.invite).then(()=>b.textContent='복사 완료').catch(()=>$('#inviteLink').select());break;
 case 'exit':sessionStorage.removeItem(storageKey);location.reload();break;
 case 'close':panel.close();break;
 case 'full':document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen();break;
 case 'audio':autoMusic=false;music(!musicOn);break;
 case 'sample':if(state?.phase!=='drum'){audioSetup();playDrum(4000)}break;
 case 'media':mediaPanel();break;
 case 'save':save();break;
 case 'menu':resultsLog();break;
 case 'stop':api('logout').then(()=>location.replace(root+'/admin')).catch(()=>statusMsg('로그아웃에 실패했습니다. 연결을 확인해 주세요.'));break;
 case 'scroll':$('#program').scrollIntoView({behavior:cut.matches||!motion?'instant':'smooth'});break;
 case 'motion':motion=!motion;document.body.classList.toggle('paused',!motion);headerBar();if(stage==='ending'){clearTimeout(endingTimer);if(motion)endingTimer=setTimeout(roll,5400)}break;
 case 'roll':roll();break;
 case 'home':resultsLog();break;
 case 'prev':case 'nextfilm':{const rail=$('.cinema');let i=Math.round(rail.scrollLeft/rail.clientWidth);rail.scrollTo({left:((i+(act==='prev'?3:1))%4)*rail.clientWidth,behavior:motion&&!cut.matches?'smooth':'instant'});break}
 case 'pick':selected=Number(n);$$('.choice').forEach((el,i)=>el.setAttribute('aria-pressed',selected===i));$('[data-act=confirm]').disabled=false;break;
 case 'confirm':if(selected>=0)modal('<small>ANONYMOUS VOTE</small><h2>'+awards[idx].list[selected]+'</h2><p>이 후보에게 투표할까요? 제출한 표는 바꿀 수 없습니다.</p>'+btn('submit','한 표 제출하기','primary')+btn('close','다시 선택하기','skip'));break;
 case 'submit':action('vote',{idx,choice:selected,rev:state.rev});break;
 case 'reset':modal('<h2>리허설을 초기화할까요?</h2><p>연습용 표만 지워집니다.</p>'+btn('manage','연습 초기화','primary','reset'));break;
 case 'closeVote':modal('<small>투표 마감</small><h2>'+awards[idx].title+'</h2><p>현재 <b class="tally">'+state.total+' / 29</b> 참여했습니다. 마감 후에는 추가 투표가 불가능합니다.</p>'+btn('manage','마감하고 수상자 발표','primary','close')+btn('close','투표 계속하기','skip'));break;
 case 'manage':
  if(!admin)return;
  if(n==='reset'){autoMusic=true;musicOn=false;updateVolume()}
  else{try{audioSetup();if(autoMusic)music(true)}catch(e){statusMsg('음향 장치를 확인하세요.')}}
  action('control',{action:n,rev:state.rev});break;
 }
});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&token)sync(true)});
window.addEventListener('online',()=>{if(token)sync(true)});


async function sha256(text){
 const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text));
 return Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('')
}
async function operatorLogin(){
 const setup=new URLSearchParams(location.hash.slice(1)).get('enroll');
 history.replaceState(null,'',location.pathname);
 if(admin&&!practice&&setup&&/^[a-f0-9]{48}$/.test(setup)){hostForm(setup);return}
 sync(true)
}
function hostForm(setup=''){
 clearTimeout(timeout);token='';state=null;pollId++;controls.hidden=true;controls.innerHTML='';
 names=[];photos={};awards=[];films={};statusMsg('');headerBar();lobby();
 if(player){musicOn=false;updateVolume()}
 const title=setup?'관리자 비밀번호 설정':projector?'상영 화면 로그인':practice?'리허설 관리자 로그인':'관리자 로그인';
 const label=setup?'새 비밀번호':'비밀번호';
 panel.innerHTML='<small>2026　/　C:GNATURE AWARDS</small><h2>'+title+'</h2><form id="hostGate">'+
 '<input type="text" name="username" autocomplete="username" value="admin" hidden>'+
 '<label>'+label+'<input id="hostPw" type="password" autocomplete="'+(setup?'new-password':'current-password')+'" minlength="12" maxlength="128" required autofocus></label>'+
 (setup?'<label>새 비밀번호 확인<input type="password" id="hostVerify" autocomplete="new-password" maxlength="128" required></label>':'')+
 '<p id="hint" role="status">'+(setup?'12자 이상 입력하세요. 최초 설정 링크는 한 번만 사용할 수 있습니다.':'행사 진행자만 접속할 수 있습니다.')+'</p>'+
 '<button class="primary" type="submit">'+(setup?'비밀번호 설정 후 입장':'로그인')+'</button></form><a href="'+root+'/" class="skip">참가자 화면으로 이동</a>';
 if(!panel.open)panel.showModal();
 panel.oncancel=e=>e.preventDefault();
 $('#hostGate').onsubmit=async e=>{
  e.preventDefault();
  const password=$('#hostPw').value,button=$('#hostGate button'),hint=$('#hint');
  if(password.trim().length<12){hint.textContent='비밀번호를 12자 이상으로 입력하세요.';return}
  if(setup&&password!==$('#hostVerify').value){hint.textContent='비밀번호가 일치하지 않습니다.';return}
  button.disabled=true;hint.textContent='확인 중입니다…';
  try{
   await api('host',{password,setup});
   panel.oncancel=null;panel.close();panel.innerHTML='';token='local';sync(true)
  }catch(err){
   button.disabled=false;hint.textContent=err.status?err.message:'연결을 확인한 뒤 다시 시도해 주세요.';
   $('#hostPw').value='';if(setup)$('#hostVerify').value='';$('#hostPw').focus()
  }
 }
}

function seatPicker(){
 const seat=Number(sessionStorage.getItem('test-seat'))||1;
 modal('<small>REHEARSAL　 /　 투표 연습</small><h2>리허설 입장</h2><p>휴대폰마다 다른 번호를 골라 주세요. 이 화면에서는 실제 이름과 사진 대신 연습용 후보가 표시됩니다.</p><form id="practiceEntry"><label>연습 번호<select id="seat">'+Array.from({length:29},(_,i)=>'<option value="'+(i+1)+'" '+(seat===i+1?'selected':'')+'>'+num(i+1)+'번</option>').join('')+'</select></label><p id="hint" role="status">본행사 투표에는 반영되지 않습니다.</p><button class="primary" type="submit">연습 시작하기</button></form>'+btn('real','개인 입장권으로 실제 사진 확인','skip'));
 $('#practiceEntry').onsubmit=async e=>{
  e.preventDefault();const seat=Number($('#seat').value),b=$('#practiceEntry button');b.disabled=true;
  try{
   const auth=await api('join',{invite:joinKey,seat});
   token=auth.token;sessionStorage.setItem(storageKey,token);sessionStorage.setItem('test-seat',String(seat));panel.close();sync(true)
  }catch(err){b.disabled=false;if($('#hint'))$('#hint').textContent=err.status?err.message:'인터넷 연결을 확인하세요.'}
 }
}
function shareRehearsal(){
 if(!admin||!practice||!state.invite)return;
 modal('<small>REHEARSAL　 /　 참가자 초대</small><h2>연습 링크 공유</h2><p>각자 다른 연습 번호를 선택하면 최대 29명이 참여할 수 있어요. 개인 사진은 입장권으로 인증한 사람에게만 보입니다.</p><input aria-label="연습 링크" readonly id="inviteLink">'+btn('copyInvite','링크 복사','primary')+'<a target="_blank" rel="noopener" id="testOnPC" class="skip">참가자 화면 열기</a>');
 $('#inviteLink').value=state.invite;$('#testOnPC').href=state.invite
}
