import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import server from './dist/server/index.js'
import {createHash,randomBytes} from 'node:crypto'
const hash=s=>createHash('sha256').update(s).digest('hex')
const hostKey=randomBytes(32).toString('hex')
const db=new DatabaseSync(':memory:')
db.exec(readFileSync('drizzle/0000_awards.sql','utf8'))
db.exec(readFileSync('drizzle/0001_operators.sql','utf8'))
const setup=randomBytes(24).toString('hex'),password=randomBytes(18).toString('hex')
let session=''
db.exec(readFileSync('drizzle/0002_rehearsal.sql','utf8'))
const invite=randomBytes(16).toString('hex')
const env={PRACTICE_INVITE:invite,ADMIN_DIGEST:hash(hostKey),ENROLL_DIGEST:hash(setup),ENROLL_UNTIL:String(Date.now()+360000),DB:{
 prepare(s){const stmt=db.prepare(s);let p=[];return {
 bind(...params){p=params;return this},first(){return stmt.get(...p)},
 run(){return {meta:stmt.run(...p)}}}},
 batch(a){return a.map(q=>q.run())}
}}
const call=async(path,body,token='',expected=200)=>{
 const headers={'X-Event':'signature','X-Pass':token}
 if(path==='setup')headers['X-Host-Key']=hostKey
 if(token==='local')headers.Cookie=session
 if(token!=='local'&&['login','state','vote','join'].includes(path.split('/').at(-1)))headers.Origin='https://dohyun0853.github.io'
 let res=await server.fetch(new Request('https://test.invalid/'+path,{method:'POST',headers,body:JSON.stringify(body)}),env)
 assert.equal(res.status,expected,path)
 if(headers.Origin)assert.equal(res.headers.get('Access-Control-Allow-Origin'),headers.Origin)
 if(path==='host'&&res.ok)session=res.headers.get('Set-Cookie').split(';')[0]
 return res.json()
}
const names=Array.from({length:29},(_,i)=>'member'+i),cats=Array.from({length:11},(_,i)=>({title:'title'+i,list:names.slice(0,i===10?1:4)}))
await call('setup',{names,cats,proofs:names.map(n=>hash(hash(n)))},'local')
await call('state',{},'local',401)
await call('host',{key:hostKey},'local',400)
await call('host',{setup:'wrong',password},'local',403)
await call('host',{setup,password},'local')
await call('host',{setup,password},'local',403)
await call('state',{},'local')
await call('logout',{},'local')
await call('state',{},'local',401)
await call('host',{password:password+'bad'},'local',401)
await call('host',{password},'local')
const preflight=await server.fetch(new Request('https://test.invalid/vote',{method:'OPTIONS',headers:{Origin:'https://dohyun0853.github.io'}}),env)
assert.equal(preflight.status,204)
assert.equal(preflight.headers.get('Access-Control-Allow-Origin'),'https://dohyun0853.github.io')
console.log('PASS: password setup, reuse prevention, logout, password login, Pages origin')
const tokens=await Promise.all(names.map(async n=>(await call('login',{proof:hash(n)})).token))
await call('login',{proof:hash('invalid')},'',401)
const state=()=>call('state',{full:true},tokens[0])
const control=async action=>call('control',{action,rev:(await state()).rev},'local')
await call('control',{action:'intro',rev:2},tokens[0],403)
await control('intro')
const beforePractice=db.prepare('SELECT * FROM event').get()
const guests=await Promise.all(names.map(async (_,i)=>(await call('practice/join',{seat:i+1,invite})).token))
const real=(await call('practice/login',{proof:hash(names[0])})).token
await call('practice/join',{invite:'bad',seat:1},'',403)
await call('practice/state',{full:true},tokens[0],401)
await call('state',{full:true},guests[0],401)
await call('state',{full:true},real,401)
const practiceState=()=>call('practice/state',{full:true},guests[0])
const practiceControl=async action=>call('practice/control',{action,rev:(await practiceState()).rev},'local')
assert.deepEqual((await call('practice/state',{full:true},real)).names,names)
assert.deepEqual((await practiceState()).names,names)
assert.deepEqual((await practiceState()).cats,(await state()).cats)
assert.deepEqual((await practiceState()).files,(await state()).files)
env.BUCKET={get:async name=>name==='p0.jpg'?{body:'photo',size:5}:null}
const image=token=>server.fetch(new Request('https://test.invalid/practice/media/p0.jpg',{headers:{Origin:'https://dohyun0853.github.io','X-Pass':token}}),env)
assert.equal(await (await image(guests[0])).text(),'photo')
assert.equal((await image('missing')).status,401)
assert.equal((await image(tokens[0])).status,401)
assert.equal((await server.fetch(new Request('https://test.invalid/tickets.pdf',{headers:{'X-Pass':guests[0]}}),env)).status,403)
assert.equal((await practiceState()).invite,undefined)
assert.ok((await call('practice/state',{full:true},'local')).invite.endsWith(invite))
await practiceControl('intro')
await practiceControl('open')
const rrev=(await practiceState()).rev
await Promise.all(guests.map((t,i)=>call('practice/vote',{choice:i%4,idx:0,rev:rrev},t)))
await call('practice/vote',{choice:1,idx:0,rev:rrev},real,409)
assert.equal((await practiceState()).total,29)
assert.equal((await practiceState()).history[0],undefined)
await practiceControl('close')
db.exec("UPDATE rehearsal SET stage=json_set(stage,'$.until',0)")
assert.deepEqual((await practiceState()).history[0],[8,7,7,7])
await practiceControl('reset')
assert.equal((await practiceState()).phase,'lobby')
assert.equal((await practiceState()).total,0)
assert.deepEqual(beforePractice,db.prepare('SELECT * FROM event').get())
await call('control',{action:'reset',rev:(await state()).rev},'local',409)
console.log('PASS: separate rehearsal, 29 seats, same roster and photos, reset leaves live event untouched')
for(let idx=0;idx<=10;idx++){
 if(idx<10){
  await control('open')
  const {rev}=await state()
  const vote=(token,i,status)=>call('vote',{choice:i%4,rev,idx},token,status)
  await Promise.all(tokens.map((t,i)=>vote(t,i)))
  await vote(tokens[0],3,409)
  const s=await state()
  assert.equal(s.total,29);assert.equal(s.done,true);assert.equal(s.history[idx],undefined)
  await control('close')
 }else await control('grand')
 const before=await state()
 assert.equal(before.phase,'drum');assert.equal(before.history[idx],undefined)
 assert.deepEqual(before.cats[10].list,[])
 db.exec("UPDATE event SET stage=json_set(stage,'$.until',0)")
 const revealed=await state()
 assert.equal(revealed.phase,'results')
 if(idx<10)assert.deepEqual(revealed.history[idx],[8,7,7,7])
 else assert.deepEqual(revealed.cats[10].list,[names[0]])
 await control(idx<10?'next':'ending')
}
assert.equal((await state()).phase,'ending')
console.log('PASS: 290 votes / 10 rounds / automatic reveal / grand prize / credits')
// Exercise two independent clients, ownership and concurrent edits on a fresh DB.
db.exec(readFileSync('drizzle/0003_winter.sql','utf8'))
const {createHmac}=await import('node:crypto')
const winterCall=async(route,body={},token='',status=200,host=false)=>{
 const headers={'X-Event':'signature','X-Pass':token}
 if(host)headers['X-Host-Key']=hostKey
 else headers.Origin='https://dohyun0853.github.io'
 const result=await server.fetch(new Request('https://test.invalid/lt/'+route,{method:'POST',headers,body:JSON.stringify(body)}),env)
 assert.equal(result.status,status,route)
 if(!host)assert.equal(result.headers.get('Access-Control-Allow-Origin'),headers.Origin)
 return result.json()
}
const pretend=i=>String(810101+i)
const proofsLT=names.map((_,i)=>createHmac('sha256',env.ADMIN_DIGEST).update('winter-lt/v1/'+pretend(i)).digest('hex'))
await winterCall('enroll',{proofs:proofsLT,names},'',200,true)
await winterCall('board',{},'',401)
await winterCall('login',{birth:'000000'},'',401)
const clients=[]
for(let i=0;i<29;i++){
 const user=await winterCall('login',{birth:pretend(i)})
 assert.equal(user.name,names[i]);clients.push(user.token)
}
await winterCall('save',{member:4,body:'first',revision:0},clients[0])
const second=await winterCall('board',{},clients[1])
assert.deepEqual(second.letters,[{member:0,name:names[0],body:'first',revision:1}])
await winterCall('save',{body:'overlap',revision:0},clients[0],409)
await winterCall('save',{body:'new',revision:1},clients[0])
await winterCall('save',{body:'stale',revision:1},clients[0],409)
await winterCall('save',{body:' ',revision:2},clients[0],400)
await winterCall('save',{body:'a'.repeat(2001),revision:2},clients[0],400)
for(let i=1;i<29;i++)await winterCall('save',{body:'letter '+i,revision:0},clients[i])
const full=await winterCall('board',{},clients[0])
assert.equal(full.letters.length,29)
assert.equal(full.letters.find(a=>a.member===0).body,'new')
assert.equal((await winterCall('board',{version:full.version},clients[0])).letters,undefined)
await winterCall('logout',{},clients[0])
await winterCall('board',{},clients[0],401)
console.log('PASS: 29 winter letters, separate sessions, live reads, ownership, conflicts, logout')

