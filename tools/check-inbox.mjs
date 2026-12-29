import { DatabaseSync } from 'node:sqlite'
import { strict as assert } from 'node:assert'
import { randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { InboxStore,Fault } from '../server/database.js'

const db=new DatabaseSync(':memory:')
const sql={exec(q,...params){
  if(q.includes('CREATE TABLE'))return db.exec(q)
  const s=db.prepare(q),rows=s.all(...params)
  return {toArray:()=>rows,[Symbol.iterator]:()=>rows.values()}
}}
let now=Date.now()
const store=new InboxStore(sql,()=>now++)
const owner={owner:'A',source:'one',admin:false},other={owner:'B',source:'two',admin:false},admin={admin:true}
const send=(auth,method,suffix='',body={})=>{
  const url=new URL('/api/reports'+suffix,'https://example.com')
  return store.route(auth,url.pathname,method,url.searchParams,body)
}
const post=(auth,path,data)=>send(auth,'POST',path,data)
const get=(auth,path)=>send(auth,'GET',path)
const testImage='data:image/jpeg;base64,'+readFileSync('public/preview.jpg').toString('base64')
const sharp=(await import('sharp')).default
const image='data:image/jpeg;base64,'+(await sharp('public/preview.jpg').resize(720).jpeg().toBuffer()).toString('base64')
const fixture={category:'map',place:'Станция Курья',district:'Кировский',message:'За вокзалом поле',view:{point:[2,3],pose:[1,2,3,0,-1.1],light:'gold',weather:'rain',season:'summer',fov:59},image,requestId:randomUUID()}
const {id}=post(owner,'',fixture)
assert.equal(post(owner,'',fixture).id,id)
assert.equal(get(other,'').items.length,0)
assert.equal(get(owner,'').items[0].place,fixture.place)
assert.equal(get(admin,'?q=КУРЬЯ').items.length,1)
assert.equal(get(admin,'?q=дежурный').items.length,0)
const issue='/'+id
for(const op of ['','/image','/reply','/status','/read'])assert.throws(()=>send(other,op===''||op==='/image'?'GET':'POST',issue+op,{}),e=>e instanceof Fault&&e.status===404)
assert.deepEqual(Buffer.from(await get(admin,issue+'/image').arrayBuffer()),Buffer.from(image.split(',')[1],'base64'))
assert.throws(()=>post(owner,issue+'/status',{status:'done'}),Fault)
assert.equal(get(admin,'?status=unread').items.length,1)
post(admin,issue+'/read',{})
assert.equal(get(admin,'?status=unread').items.length,0)
const msg={message:'Уточнили',status:'done',requestId:randomUUID()}
post(admin,issue+'/reply',msg)
post(admin,issue+'/reply',msg)
assert.equal(get(owner,issue).replies.length,1)
assert.equal(get(owner,issue).report.status,'done')
assert.equal(get(owner,'?status=unread').items.length,1)
post(owner,issue+'/reply',{...msg,message:'Спасибо!'})
assert.equal(get(admin,issue).report.status,'new')
assert.equal(get(admin,issue).replies[1].admin,0)
for(const override of [{view:{}},{view:{...fixture.view,point:[-100000,12]}},{message:' '},{message:'x'.repeat(2001)},{category:'spam'},{image:'data:image/jpeg;base64,AAAA'},{image:'javascript:'}]){
  assert.throws(()=>post(owner,'',{...fixture,requestId:randomUUID(),...override}),Fault)
}
if(testImage.length>210000)assert.throws(()=>post(owner,'',{...fixture,requestId:randomUUID(),image:testImage}),Fault)
assert.throws(()=>send(admin,'DELETE',issue),Fault)
post(admin,issue+'/status',{status:'archived'})
assert.throws(()=>send(owner,'DELETE',issue),Fault)
send(admin,'DELETE',issue)
for(const table of ['screenshots','replies','reports'])assert.equal(db.prepare('SELECT COUNT(*) AS n FROM '+table).get().n,0)
for(let i=0;i<9;i++)post(owner,'',{...fixture,image:null,requestId:randomUUID()})
assert.throws(()=>post(owner,'',{...fixture,image:null,requestId:randomUUID()}),e=>e.status===429)
now+=181*86400000
store.expire()
assert.equal(get(admin,'').items.length,0)
console.log('Private threads, image retrieval, validation, replies, status changes, search, quotas and retention passed.')
