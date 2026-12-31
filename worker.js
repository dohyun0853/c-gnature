// The build supplies the public HTML shell. All event data is provisioned at runtime.
const headers={'Cache-Control':'private, no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','X-Robots-Tag':'noindex, noarchive',
 'Content-Security-Policy':"default-src 'self'; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; base-uri 'none'; object-src 'none'; frame-ancestors 'none'"}
const response=(body,mime,status=200,extra={})=>new Response(body,{status,headers:{...headers,'Content-Type':mime,...extra}})
const json=(data,status=200,extra)=>response(JSON.stringify(data),'application/json; charset=utf-8',status,extra)
const ok=()=>json({ok:true})
const need=(v,status=400,msg='요청을 확인해 주세요.')=>{if(!v)throw json({error:msg},status)}
const cookie=(name,v,ttl=43200)=>({'Set-Cookie':name+'='+v+'; Max-Age='+ttl+'; HttpOnly; Path=/; SameSite=Strict; Secure'})
const digest=async s=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))),v=>v.toString(16).padStart(2,'0')).join('')
const random=()=>crypto.randomUUID()+crypto.randomUUID()
const types={'jpg':'image/jpeg','mp4':'video/mp4','mp3':'audio/mpeg','html':'text/html; charset=utf-8'}
const fileAllowed=/^(?:p(?:[0-9]|[12][0-9])\.jpg|v[0-3]\.mp4|gala\.mp3|drum\.mp3|tickets\.(?:html|pdf))$/
const isKey=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x)
const pages='https://dohyun0853.github.io'
const site=pages+'/c-gnature/'
const encoder=new TextEncoder()
async function verifier(password,salt,pepper){
 const key=await crypto.subtle.importKey('raw',encoder.encode(password),'PBKDF2',false,['deriveBits'])
 const bytes=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:encoder.encode(salt),iterations:100000},key,256)
 const secret=await crypto.subtle.importKey('raw',encoder.encode(pepper),{name:'HMAC',hash:'SHA-256'},false,['sign'])
 return Array.from(new Uint8Array(await crypto.subtle.sign('HMAC',secret,bytes)),n=>n.toString(16).padStart(2,'0')).join('')
}
function equal(a,b){
 if(!isKey(a)||!isKey(b))return false
 let diff=0
 for(let i=0;i<64;i++)diff|=a.charCodeAt(i)^b.charCodeAt(i)
 return diff===0
}
// Winter LT has its own credentials, sessions and letters, independent of voting.
async function winter(req,env,path,d,now,sql,provision) {
 const db=env.DB
 if(path==='/lt/enroll'){
  need(await provision(),403)
  need(Array.isArray(d.proofs)&&d.proofs.length===29&&new Set(d.proofs).size===29&&d.proofs.every(isKey))
  const {names}=JSON.parse((await sql('SELECT data FROM event WHERE id=1').first()).data)
  need(names.length===29&&JSON.stringify(names)===JSON.stringify(d.names),409)
  need(!await sql('SELECT member FROM lt_people LIMIT 1').first(),409)
  await db.batch(names.map((name,i)=>sql('INSERT INTO lt_people VALUES(?,?,?)',d.proofs[i],i,name)))
  return ok()
 }
 if(path==='/lt/login'){
  need(typeof d.birth==='string'&&/^[0-9]{6}$/.test(d.birth),400,'생년월일 6자리를 입력해 주세요.')
  const source='lt-'+await digest(req.headers.get('CF-Connecting-IP')||'site')
  const rate=await sql("SELECT 1 FROM attempts WHERE until_ms>? AND ((source=? AND count>=7) OR (source='lt-all' AND count>=45)) LIMIT 1",now,source).first()
  need(!rate,429,'입력 오류가 반복됐어요. 5분 뒤 다시 시도해 주세요.')
  need(isKey(env.ADMIN_DIGEST),503)
  const key=await crypto.subtle.importKey('raw',encoder.encode(env.ADMIN_DIGEST),{name:'HMAC',hash:'SHA-256'},false,['sign'])
  const proof=Array.from(new Uint8Array(await crypto.subtle.sign('HMAC',key,encoder.encode('winter-lt/v1/'+d.birth))),b=>b.toString(16).padStart(2,'0')).join('')
  const user=await sql('SELECT member,name FROM lt_people WHERE proof=?',proof).first()
  if(!user){
   await db.batch([source,'lt-all'].map(id=>sql('INSERT INTO attempts VALUES(?,1,?) ON CONFLICT(source) DO UPDATE SET count=CASE WHEN until_ms<=? THEN 1 ELSE count+1 END, until_ms=CASE WHEN until_ms<=? THEN excluded.until_ms ELSE until_ms END',id,now+300000,now,now)))
   throw json({error:'등록된 생년월일을 확인해 주세요.'},401)
  }
  const token=random()
  await db.batch([sql('DELETE FROM lt_sessions WHERE expires<=?',now),sql('INSERT INTO lt_sessions VALUES(?,?,?)',await digest(token),user.member,now+43200000)])
  return json({...user,token})
 }
 const token=req.headers.get('X-Pass')
 need(token&&token.length===72,401,'생년월일로 다시 입장해 주세요.')
 const tag=await digest(token)
 const user=await sql('SELECT member,name FROM lt_sessions JOIN lt_people USING(member) WHERE digest=? AND expires>?',tag,now).first()
 need(user,401,'다시 입장해 주세요.')
 if(path==='/lt/logout'){
  await sql('DELETE FROM lt_sessions WHERE digest=?',tag).run()
  return ok()
 }
 need(path==='/lt/save'||path==='/lt/board',404)
 if(path==='/lt/save'){
  need(typeof d.body==='string'&&d.body.trim()&&d.body.length<=2000&&!d.body.includes('\u0000'),400,'편지는 1~2,000자까지 작성할 수 있어요.')
  need(Number.isSafeInteger(d.revision)&&d.revision>=0)
  const ret=d.revision===0
   ?await sql('INSERT OR IGNORE INTO lt_letters VALUES(?,?,1)',user.member,d.body.trim()).run()
   :await sql('UPDATE lt_letters SET body=?,revision=revision+1 WHERE member=? AND revision=?',d.body.trim(),user.member,d.revision).run()
  need(ret.meta.changes===1,409,'다른 창에서 글이 바뀌었어요. 편지를 다시 열어 최신 내용을 확인해 주세요.')
 }
 const version=(await sql('SELECT COALESCE(SUM(revision),0) AS v FROM lt_letters').first()).v
 if(path==='/lt/board'&&version===d.version)return json({version,...user})
 const row=await sql("SELECT json_group_array(json_object('member',member,'name',name,'body',body,'revision',revision)) AS letters FROM lt_letters JOIN lt_people USING(member)").first()
 return json({...user,version,letters:JSON.parse(row.letters)})
}
async function handle(req,env){
 const url=new URL(req.url),db=env.DB
 const practice=url.pathname.startsWith('/practice/')
 const path=practice?url.pathname.slice(9):url.pathname
 const table=practice?'rehearsal':'event'
 const photoCookie=practice?'__Host-practice-photo':'__Host-photo'
 if(practice)need(['/','/admin','/screen','/state','/vote','/control','/login','/join'].includes(path)||/^\/media\/(p\d+\.jpg|v\d\.mp4)$/.test(path),404)
 const sql=(s,...p)=>p.length?db.prepare(s).bind(...p):db.prepare(s)
 const now=Date.now()
 const getCookie=name=>(req.headers.get('Cookie')||'').split(/;\s*/).find(v=>v.startsWith(name+'='))?.slice(name.length+1)
 const authorized=async key=>isKey(key)&&isKey(env.ADMIN_DIGEST)&&(await digest(key))===env.ADMIN_DIGEST
 const fromPages=req.headers.get('Origin')===pages
 const session=getCookie('__Host-stage')
 const host=async()=>!fromPages&&session&&!!await sql('SELECT 1 FROM operator_sessions WHERE digest=? AND expires>?',await digest(session),now).first()
 const provision=()=>authorized(req.headers.get('X-Host-Key'))
 let demo=false
 const member=async token=>{
   need(token&&token.length<130,401,'개인 입장권이 필요합니다.')
   let row=await sql(practice?'SELECT member,demo FROM rehearsal_sessions WHERE digest=? AND expires>?':'SELECT member FROM sessions WHERE digest=? AND expires>?',await digest(token),now).first()
   need(row,401,'다시 입장해 주세요.');demo=!!row.demo;return row.member
 }
 if(req.method==='GET'){
  if(['/','/admin','/screen'].includes(path)){
    return response(html.replace('__ROLE__',path==='/'?'guest':path.slice(1)),'text/html; charset=utf-8')
  }
  let name=path==='/tickets'?'tickets.html':path.startsWith('/media/')?path.slice(7):path.slice(1)
  need(fileAllowed.test(name),404)
  if(!await host()){
    need(/^p\d+\.jpg$|^v\d\.mp4$/.test(name),403)
    await member(fromPages?req.headers.get('X-Pass'):getCookie(photoCookie))
  }
  const range=req.headers.get('Range')
  const obj=await env.BUCKET.get(name,range?{range:req.headers}:undefined)
  need(obj,404,'자료가 아직 등록되지 않았습니다.')
  const extra={'Accept-Ranges':'bytes'}
  if(name==='tickets.pdf')extra['Content-Disposition']='attachment; filename="C-gnature-Awards-2026-A4.pdf"'
  if(range&&obj.range){
   const {offset,length}=obj.range
   extra['Content-Range']='bytes '+offset+'-'+(offset+length-1)+'/'+obj.size
   extra['Content-Length']=String(length)
  }else extra['Content-Length']=String(obj.size)
  return response(obj.body,types[name.split('.').pop()],extra['Content-Range']?206:200,extra)
 }
 need(req.method==='POST'&&req.headers.get('X-Event')==='signature',403)
 if(req.headers.has('Origin'))need(req.headers.get('Origin')===url.origin||fromPages,403)
 const length=Number(req.headers.get('content-length')||0)
 if(path.startsWith('/upload/')){
  need(await host()||await provision(),403)
  const name=path.slice(8)
  need(fileAllowed.test(name)&&length>0&&length<=80*1024**2,413,'지원하지 않는 형식이거나 너무 큰 파일입니다.')
  if(name.startsWith('tickets.'))need(await authorized(req.headers.get('X-Host-Key')),403)
  await env.BUCKET.put(name,req.body)
  await sql('UPDATE event SET assets=json_set(assets,?,?) WHERE id=1','$."'+name+'"',now).run()
  return ok()
 }
 need(length<65536,413)
 const d=await req.json()
 need(d&&typeof d==='object')
 if(path.startsWith('/lt/'))return winter(req,env,path,d,now,sql,provision)
 if(path==='/host'){
  need(isKey(env.ADMIN_DIGEST),503)
  const source='host-'+await digest(req.headers.get('CF-Connecting-IP')||'site')
  const attempts=await sql('INSERT INTO attempts VALUES(?,1,?) ON CONFLICT(source) DO UPDATE SET count=CASE WHEN until_ms<=? THEN 1 ELSE count+1 END, until_ms=CASE WHEN until_ms<=? THEN excluded.until_ms ELSE until_ms END RETURNING count',source,now+300000,now,now).first()
  need(attempts.count<=8,429,'여러 번 시도했습니다. 5분 후 다시 시도하세요.')
  const pw=d.password
  need(typeof pw==='string'&&pw.length<=128&&pw.trim().length>=12,400,'공백을 제외하고 12자 이상 입력하세요.')
  const existing=await sql('SELECT salt, verifier FROM operator_password WHERE id=1').first()
  if(d.setup){
   need(!existing&&typeof d.setup==='string'&&equal(await digest(d.setup),env.ENROLL_DIGEST)&&now<Number(env.ENROLL_UNTIL),403,'이미 사용했거나 만료된 설정 링크입니다.')
   const salt=random()
   const saved=await sql('INSERT OR IGNORE INTO operator_password VALUES(1,?,?)',salt,await verifier(pw,salt,env.ADMIN_DIGEST)).run()
   need(saved.meta.changes===1,409,'이미 등록된 관리자입니다.')
  }else{
   need(existing,401,'최초 등록 링크에서 먼저 비밀번호를 설정하세요.')
   need(equal(await verifier(pw,existing.salt,env.ADMIN_DIGEST),existing.verifier),401,'비밀번호를 확인하세요.')
  }
  const id=random()
  await db.batch([sql('DELETE FROM attempts WHERE source=?',source),sql('DELETE FROM operator_sessions WHERE expires<=?',now),
   sql('INSERT INTO operator_sessions VALUES(?,?)',await digest(id),now+43200000)])
  return json({ok:true},200,cookie('__Host-stage',id))
 }
 if(path==='/logout'){
  if(session)await sql('DELETE FROM operator_sessions WHERE digest=?',await digest(session)).run()
  return json({ok:true},200,cookie('__Host-stage','',0))
 }
 if(path==='/setup'){
  need(await authorized(req.headers.get('X-Host-Key')),403)
  const {names,cats,proofs}=d
  need(names.length===29&&cats.length===11&&new Set(proofs).size===29&&proofs.length===29&&proofs.every(isKey))
  need(names.concat(cats.flatMap(c=>[c.title,...c.list])).every(n=>typeof n==='string'&&n.length<60&&!/[<>&"']/.test(n)))
  need(!await sql('SELECT id FROM event WHERE id=1').first(),409)
  const initial={idx:0,phase:'lobby',rev:1,until:0,seen:{},totals:cats.slice(0,10).map(c=>c.list.map(()=>0))}
  await db.batch([sql("INSERT INTO event VALUES(1,?,?,'{}')",JSON.stringify({names,cats}),JSON.stringify(initial)),
    ...proofs.map((p,i)=>sql('INSERT INTO logins VALUES(?,?)',p,i))])
  return ok()
 }
 if(practice&&path==='/join'){
  need(typeof env.PRACTICE_INVITE==='string'&&env.PRACTICE_INVITE.length===32&&d.invite===env.PRACTICE_INVITE,403,'리허설 초대 링크를 확인해 주세요.')
  need(Number.isInteger(d.seat)&&d.seat>=1&&d.seat<=29)
  const token=random()
  await sql('INSERT INTO rehearsal_sessions VALUES(?,?,1,?)',await digest(token),d.seat-1,now+43200000).run()
  return json({token},200,cookie(photoCookie,token))
 }
 if(path==='/login'){
  need(isKey(d.proof),401)
  const source=await digest(req.headers.get('CF-Connecting-IP')||'site')
  const rate=await sql('SELECT count,until_ms FROM attempts WHERE source=?',source).first()
  need(!rate||rate.until_ms<=now||rate.count<40,429,'잠시 후 다시 시도해 주세요.')
  const account=await sql('SELECT member FROM logins WHERE proof=?',await digest(d.proof)).first()
  if(!account){
   await sql('INSERT INTO attempts VALUES(?,1,?) ON CONFLICT(source) DO UPDATE SET count=CASE WHEN until_ms<=? THEN 1 ELSE count+1 END, until_ms=CASE WHEN until_ms<=? THEN excluded.until_ms ELSE until_ms END',source,now+60000,now,now).run()
   throw json({error:'입장 번호 또는 생년월일을 확인하세요.'},401)
  }
  const token=random()
  await sql(practice?'INSERT INTO rehearsal_sessions VALUES(?,?,0,?)':'INSERT INTO sessions VALUES(?,?,?)',await digest(token),account.member,now+43200000).run()
  return json({token},200,cookie(photoCookie,token))
 }
 const token=req.headers.get('X-Pass'),manager=token==='local'&&await host()
 const who=manager?null:await member(token)
 const row=await sql(practice?'SELECT e.data,e.assets,r.stage FROM event e LEFT JOIN rehearsal r ON r.id=e.id WHERE e.id=1':'SELECT * FROM event WHERE id=1').first()
 need(row,503,'행사를 준비 중입니다.')
 const {names,cats}=JSON.parse(row.data),assets=JSON.parse(row.assets)
 const fresh=rev=>({idx:0,phase:'lobby',rev,until:0,seen:{},totals:cats.slice(0,10).map(c=>c.list.map(()=>0))})
 if(practice&&!row.stage){
  await sql('INSERT OR IGNORE INTO rehearsal VALUES(1,?)',JSON.stringify(fresh(1))).run()
  row.stage=(await sql('SELECT stage FROM rehearsal WHERE id=1').first()).stage
 }
 const s=JSON.parse(row.stage)

 const {idx,rev}=s
 const total=Object.keys(s.seen).length
 // Reveal is derived from the server clock. The stage row stays locked to the same round.
 if(s.phase==='drum'&&now>=s.until)s.phase='results'
 if(path==='/state'){
  const published=['results','ending'].includes(s.phase)
  const state={idx,rev:rev*2+Number(published),phase:s.phase,total,done:who!==null&&!!s.seen[who],
   remaining:Math.max(0,s.until-now),media:Math.max(0,...Object.values(assets)),practice,demo}
  if(d.full){
   if(idx<10||!published)cats[10].list=[]
   const files=Object.fromEntries(Object.entries(assets).filter(([k])=>/^(p\d+\.jpg|v\d\.mp4)$/.test(k)))
   Object.assign(state,{names,cats,files,urls:[practice?site+"practice/":site]})
  }
  if(practice&&manager&&d.full&&env.PRACTICE_INVITE)state.invite=site+'practice/#join='+env.PRACTICE_INVITE
  if(d.full||published)state.history=Object.fromEntries(s.totals.slice(0,idx+Number(published)).map((t,i)=>[i,t]))
  return json(state,200,!manager&&d.full?cookie(photoCookie,token):{})
 }
 need(d.rev===rev*2+Number(['results','ending'].includes(s.phase)),409,'진행 단계가 변경되었습니다.')
 if(path==='/vote'){
  need(!manager&&idx===d.idx&&idx<10&&s.phase==='voting',409,'진행 중인 투표가 아닙니다.')
  need(Number.isInteger(d.choice)&&d.choice>=0&&d.choice<cats[idx].list.length)
  // One conditional write for both participation and tally. No ballot table or voter-choice records.
  const seen='$.'+'"seen"."'+who+'"',count='$.totals['+idx+']['+d.choice+']'
  const result=await sql("UPDATE "+table+" SET stage=json_set(stage,?,1,?,json_extract(stage,?)+1) WHERE id=1 AND json_extract(stage,'$.rev')=? AND json_extract(stage,?) IS NULL",seen,count,count,rev,seen).run()
  need(result.meta.changes===1,409,'이미 투표했거나 투표가 마감되었습니다.')
  return ok()
 }
 need(path==='/control'&&manager,403)
 const action=d.action
 if(action==='reset'&&practice){
  const r=await sql("UPDATE rehearsal SET stage=? WHERE id=1 AND json_extract(stage,'$.rev')=?",JSON.stringify(fresh(rev+1)),rev).run()
  need(r.meta.changes===1,409)
  return ok()
 }
 if(s.phase==='lobby'&&action==='intro')s.phase='intro'
 else if(s.phase==='intro'&&idx<10&&action==='open')s.phase='voting'
 else if((s.phase==='voting'&&action==='close'&&total>0)||(idx===10&&s.phase==='intro'&&action==='grand')){
  s.phase='drum';s.until=now+4000
 }else if(s.phase==='results'&&idx<10&&action==='next'){s.phase='intro';s.idx++;s.seen={};s.until=0}
 else if((idx===10&&s.phase==='results'&&action==='ending')||(s.phase==='ending'&&action==='again'))s.phase='ending'
 else throw json({error:'현재 단계에서 진행할 수 없습니다.'},409)
 s.rev++
 // Keep late votes that committed between the read and the close.
 const result=await sql("UPDATE "+table+" SET stage=json_set(stage,'$.rev',?,'$.phase',?,'$.idx',?,'$.until',?,'$.seen',json(CASE WHEN ? THEN '{}' ELSE json_extract(stage,'$.seen') END)) WHERE id=1 AND json_extract(stage,'$.rev')=?",s.rev,s.phase,s.idx,s.until,Number(action==='next'),rev).run()
 need(result.meta.changes===1,409)
 return ok()
}
export default {async fetch(request,env){
 const origin=request.headers.get('Origin'),path=new URL(request.url).pathname
 const cross=origin===pages
 const permitted=path.startsWith('/practice/')?path.slice(9):path
 if(cross&& !(['/login','/state','/vote','/join','/lt/login','/lt/board','/lt/save','/lt/logout'].includes(permitted)||/^\/media\/(p\d+\.jpg|v\d\.mp4)$/.test(permitted)))return json({error:'권한이 없습니다.'},403)
 let result
 try{result=cross&&request.method==='OPTIONS'?new Response(null,{status:204}):await handle(request,env)}
 catch(e){result=e instanceof Response?e:json({error:'서버 연결을 확인해 주세요.'},500)}
 if(cross){
  result.headers.delete('Set-Cookie')
  result.headers.set('Vary','Origin')
  result.headers.set('Access-Control-Allow-Origin',pages)
  result.headers.set('Access-Control-Allow-Headers','Content-Type,X-Event,X-Pass')
  result.headers.set('Access-Control-Allow-Methods','GET, POST, OPTIONS')
  result.headers.set('Access-Control-Max-Age','600')
 }
 return result
}}

