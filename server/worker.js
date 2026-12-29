import {DurableObject} from 'cloudflare:workers'
import {InboxStore,Fault} from './database.js'

const encode=new TextEncoder()
const hex=bytes=>Array.from(new Uint8Array(bytes),n=>n.toString(16).padStart(2,'0')).join('')
const hash=async value=>hex(await crypto.subtle.digest('SHA-256',encode.encode(value)))
const fail=(status=401,message='Нужен ключ доступа')=>{throw new Fault(status,message)}
function equal(a,b){
  if(!a||!b||a.length!==b.length)return false
  const x=encode.encode(a),y=encode.encode(b)
  return x.length===y.length&&crypto.subtle.timingSafeEqual(x,y)
}
async function signature(secret,value){
  const key=await crypto.subtle.importKey('raw',encode.encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign'])
  return hex(await crypto.subtle.sign('HMAC',key,encode.encode(value)))
}
async function bounded(request,max){
  const length=request.headers.get('content-length')
  if(length&&+length>max)fail(413,'Снимок слишком большой')
  if(!request.body)return ''
  const reader=request.body.getReader(),decoder=new TextDecoder()
  let text='',size=0
  for(;;){
    const {value,done}=await reader.read()
    if(done)break
    size+=value.length
    if(size>max){await reader.cancel();fail(413,'Слишком большой запрос')}
    text+=decoder.decode(value,{stream:true})
  }
  return text+decoder.decode()
}
function result(value){
  return value instanceof Response?value:Response.json(value)
}
function error(e){
  if(e instanceof Fault)return Response.json({error:e.message},{status:e.status})
  return Response.json({error:'Пока не удалось выполнить запрос. Попробуйте ещё раз.'},{status:503})
}
const cookieName='__Host-perm-inbox'
const cookie=(value,ttl)=>cookieName+'='+value+'; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age='+ttl
async function handle(req,env,url){
  const path=url.pathname,method=req.method,origin=req.headers.get('Origin')
  const localFile=origin==='null'
  const admin=req.headers.get('X-Perm-Admin')==='1'
  if(path==='/api/version'&&method==='GET')return {channel:env.CHANNEL,version:'1.1'}
  if(origin&&origin!==url.origin&&!localFile)fail(403,'Другой источник запроса')
  if(method==='OPTIONS'&&localFile)return new Response(null,{status:204})
  if(!env.ADMIN_KEY||env.ADMIN_KEY.length<40)fail(503,'Приём сообщений ещё не настроен.')
  if(path==='/api/login'&&method==='POST'){
    const form=new URLSearchParams(await bounded(req,512))
    if(!equal(form.get('key'),env.ADMIN_KEY)){
      if(admin)fail(401,'Проверьте ключ доступа')
      return Response.redirect(url.origin+'/admin/?error=1',303)
    }
    const expiry=Date.now()+12*3600000,session=expiry+'.'+await signature(env.ADMIN_KEY,'admin/'+url.origin+'/'+expiry)
    const headers={'Set-Cookie':cookie(session,43200)}
    if(admin)return Response.json({ok:true},{headers})
    return new Response(null,{status:303,headers:{...headers,Location:'/admin/'}})
  }
  if(localFile&&admin)fail(403)
  if(admin&&path==='/api/logout'&&method==='POST')return Response.json({ok:true},{headers:{'Set-Cookie':cookie('',0)}})
  if(admin){
    const session=(req.headers.get('cookie')||'').split(';').map(v=>v.trim()).find(v=>v.startsWith(cookieName+'='))?.slice(cookieName.length+1)
    const [expiry,mac]=session?.split('.')||[]
    if(!/^\d{13}$/.test(expiry)||+expiry<Date.now()||!equal(mac,await signature(env.ADMIN_KEY,'admin/'+url.origin+'/'+expiry)))fail()
  }else if(!/^Bearer [a-f0-9]{64}$/.test(req.headers.get('Authorization')||''))fail()
  if(!['GET','POST','DELETE'].includes(method))fail(405,'Метод не поддерживается')
  const headers=new Headers()
  if(!admin){
    headers.set('x-owner',await hash(req.headers.get('Authorization')))
    if(method==='POST'){
      // Daily pseudonym for write quotas. We store neither IP addresses nor visitor keys.
      const ip=req.headers.get('CF-Connecting-IP')||'local'
      headers.set('x-source',await signature(env.ADMIN_KEY,'rate/'+Math.floor(Date.now()/86400000)+'/'+ip))
    }
  }else headers.set('x-admin','1')
  let body
  if(method==='POST'){
    if(!/^application\/json(?:;|$)/i.test(req.headers.get('Content-Type')||''))fail(415,'Нужен JSON')
    body=await bounded(req,path==='/api/reports'?212000:12500)
  }
  const inbox=env.INBOX.getByName('perm')
  return inbox.fetch(url.href,{method,headers,body})
}

export class Inbox extends DurableObject{
  constructor(ctx,env){super(ctx,env);this.db=new InboxStore(ctx.storage.sql)}
  async fetch(req){
    try{
      const url=new URL(req.url)
      const auth={admin:req.headers.get('x-admin')==='1',owner:req.headers.get('x-owner'),source:req.headers.get('x-source')}
      let data={}
      if(req.method==='POST'){
        try{data=await req.json()}catch{fail(400,'Некорректное сообщение')}
        if(!data||Array.isArray(data)||typeof data!=='object')fail(400,'Некорректное сообщение')
      }
      const run=()=>this.db.route(auth,url.pathname,req.method,url.searchParams,data)
      return result(req.method==='GET'?run():this.ctx.storage.transactionSync(run))
    }catch(e){return error(e)}
  }
}

export default {
  async fetch(req,env){
    const url=new URL(req.url)
    if(!url.pathname.startsWith('/api/'))return env.ASSETS.fetch(req)
    let answer
    try{answer=result(await handle(req,env,url))}catch(e){answer=error(e)}
    const out=new Response(answer.body,answer)
    out.headers.set('Cache-Control','no-store, private')
    out.headers.set('X-Content-Type-Options','nosniff')
    out.headers.set('Referrer-Policy','no-referrer')
    out.headers.set('X-Frame-Options','DENY')
    out.headers.set('Vary','Origin')
    if(req.headers.get('Origin')==='null'&&!['/api/login','/api/logout'].includes(url.pathname)){
      out.headers.set('Access-Control-Allow-Origin','null')
      out.headers.set('Access-Control-Allow-Methods','GET,POST,OPTIONS')
      out.headers.set('Access-Control-Allow-Headers','Authorization,Content-Type')
    }
    return out
  }
}
