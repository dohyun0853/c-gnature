import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import server from './dist/server/index.js'
import {createHash,randomBytes} from 'node:crypto'
const hash=s=>createHash('sha256').update(s).digest('hex')
const hostKey=randomBytes(32).toString('hex')
const db=new DatabaseSync(':memory:')
db.exec(readFileSync('drizzle/0000_awards.sql','utf8'))
const env={ADMIN_DIGEST:hash(hostKey),DB:{
 prepare(s){const stmt=db.prepare(s);let p=[];return {
 bind(...params){p=params;return this},first(){return stmt.get(...p)},
 run(){return {meta:stmt.run(...p)}}}},
 batch(a){return a.map(q=>q.run())}
}}
const call=async(path,body,token='',expected=200)=>{
 const headers={'X-Event':'signature','X-Pass':token}
 if(token==='local')headers['X-Host-Key']=hostKey
 let res=await server.fetch(new Request('https://test.invalid/'+path,{method:'POST',headers,body:JSON.stringify(body)}),env)
 assert.equal(res.status,expected,path)
 return res.json()
}
const names=Array.from({length:29},(_,i)=>'member'+i),cats=Array.from({length:11},(_,i)=>({title:'title'+i,list:names.slice(0,i===10?1:4)}))
await call('setup',{names,cats,proofs:names.map(n=>hash(hash(n)))},'local')
const tokens=await Promise.all(names.map(async n=>(await call('login',{proof:hash(n)})).token))
await call('login',{proof:hash('invalid')},'',401)
const state=()=>call('state',{full:true},tokens[0])
const control=async action=>call('control',{action,rev:(await state()).rev},'local')
await call('control',{action:'intro',rev:2},tokens[0],403)
await control('intro')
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

