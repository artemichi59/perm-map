// The owner is a hash of a random browser key. The original key stays in the browser.
// Screenshots have a separate table so listing or searching never scans image data.
export const maximumBytes=144*1024
export const statuses=['new','progress','done','archived']
export class Fault extends Error{
  constructor(status,message){super(message);this.status=status}
}
function required(value,message='Проверьте данные сообщения'){
  if(!value)throw new Fault(400,message)
}
function text(value,max){
  required(typeof value==='string'&&value.length<=max)
  const s=value.replace(/[\x00-\x08\x0b-\x1f\x7f\u202a-\u202e\u2066-\u2069]/g,'').trim()
  required(s)
  return s
}
function within(n,min,max){return Number.isFinite(n)&&n>=min&&n<=max}
function imageBytes(value){
  if(value==null)return null
  const prefix='data:image/jpeg;base64,'
  required(typeof value==='string'&&value.startsWith(prefix)&&value.length<=prefix.length+4*Math.ceil(maximumBytes/3))
  let bytes
  try{
    const data=value.slice(prefix.length)
    if(Uint8Array.fromBase64)bytes=Uint8Array.fromBase64(data)
    else{
      const binary=atob(data)
      bytes=new Uint8Array(binary.length)
      for(let i=0;i<binary.length;i++)bytes[i]=binary.charCodeAt(i)
    }
  }catch{throw new Fault(400,'Не удалось прочитать снимок')}
  const n=bytes.length, short=i=>bytes[i]*256+bytes[i+1]
  required(n>=50&&n<=maximumBytes&&short(0)===0xffd8&&short(n-2)===0xffd9)
  // Accept only small JPEGs with a known frame size, never HTML, SVG or arbitrary attachments.
  let frame=false
  for(let p=2;p+4<n&&bytes[p]===255;){
    const kind=bytes[p+1],length=short(p+2)
    required(length>=2&&p+length+2<n)
    if(kind===0xda){required(frame);return bytes.buffer}
    if(kind===0xc0||kind===0xc2){
      required(!frame&&length>=11&&within(short(p+5),1,1280)&&within(short(p+7),1,1280))
      frame=true
    }
    p+=length+2
  }
  throw new Fault(400,'Нужен снимок из игры')
}
function validateView(view){
  required(view&&typeof view==='object')
  const {pose,point,light,weather,season,fov}=view
  const inside=p=>within(p[0],-28672,28672)&&within(p[1],-23040,18944)
  required(Array.isArray(pose)&&pose.length===5&&inside(pose)&&within(pose[2],0,5000)&&within(pose[3],-6.284,6.284)&&within(pose[4],-1.58,1.58))
  required(Array.isArray(point)&&point.length===2&&inside(point)&&within(fov,10,115))
  required(['dawn','day','gold','sunset','dusk','night'].includes(light)&&['clear','cloud','mist','rain','storm','snow'].includes(weather)&&['summer','autumn','winter'].includes(season))
  return {pose,point,light,weather,season,fov}
}
export const schema=`
CREATE TABLE IF NOT EXISTS reports (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  owner TEXT NOT NULL,
  request_id TEXT NOT NULL,
  created INTEGER NOT NULL,
  updated INTEGER NOT NULL,
  place TEXT NOT NULL,
  district TEXT NOT NULL,
  category TEXT NOT NULL,
  message TEXT NOT NULL,
  view TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'new',
  seen_by_owner INTEGER NOT NULL DEFAULT 1,
  seen_by_admin INTEGER NOT NULL DEFAULT 0,
  has_image INTEGER NOT NULL DEFAULT 0,
  UNIQUE(owner, request_id)
);
CREATE INDEX IF NOT EXISTS mine ON reports(owner,updated DESC);
CREATE INDEX IF NOT EXISTS changed ON reports(updated DESC);
CREATE INDEX IF NOT EXISTS by_status ON reports(status,updated DESC);
CREATE INDEX IF NOT EXISTS unread ON reports(seen_by_admin,updated DESC);
CREATE TABLE IF NOT EXISTS screenshots (
  report INTEGER PRIMARY KEY REFERENCES reports(id) ON DELETE CASCADE,
  jpeg BLOB NOT NULL
);
CREATE TABLE IF NOT EXISTS replies (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  report INTEGER NOT NULL REFERENCES reports(id) ON DELETE CASCADE,
  admin INTEGER NOT NULL,
  message TEXT NOT NULL,
  created INTEGER NOT NULL,
  request_id TEXT NOT NULL,
  UNIQUE(report,admin,request_id)
);
CREATE INDEX IF NOT EXISTS by_report ON replies(report,id);
CREATE TABLE IF NOT EXISTS hourly (
  source TEXT PRIMARY KEY,
  expires INTEGER NOT NULL,
  count INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS expiry ON hourly(expires);`

const columns='id,created,updated,place,district,category,message,view,status,seen_by_owner,seen_by_admin,has_image'
const expand=row=>({...row,view:JSON.parse(row.view)})
const missing=()=>{throw new Fault(404,'Сообщение не найдено')}
function requestId(data){
  required(typeof data.requestId==='string'&&/^[0-9a-f-]{32,40}$/.test(data.requestId))
  return data.requestId
}

export class InboxStore{
  constructor(sql,now=Date.now){this.sql=sql;this.now=now;sql.exec(schema)}
  all(q,...args){return this.sql.exec(q,...args).toArray()}
  one(q,...args){return this.all(q,...args)[0]}
  expire(){
    const t=this.now()
    this.sql.exec('DELETE FROM hourly WHERE expires<?',t)
    this.sql.exec('DELETE FROM reports WHERE id IN (SELECT id FROM reports WHERE updated<? LIMIT 50)',t-180*86400000)
  }
  quota(key,max,amount=1){
    const now=this.now()
    const result=this.one(`INSERT INTO hourly(source,expires,count) VALUES(?,?,?)
      ON CONFLICT(source) DO UPDATE SET count=hourly.count+excluded.count
      WHERE hourly.count+excluded.count<=? RETURNING count`,key,now+3600000,amount,max)
    if(!result)throw new Fault(429,'Слишком много сообщений. Попробуйте позже.')
  }
  create({owner,source},data){
    const request=requestId(data)
    const duplicate=this.one('SELECT id FROM reports WHERE owner=? AND request_id=?',owner,request)
    if(duplicate)return duplicate
    const view=validateView(data.view),place=text(data.place,180),district=text(data.district,100),message=text(data.message,2000)
    required(['map','idea','bug','other'].includes(data.category))
    const jpeg=imageBytes(data.image)
    this.expire()
    this.quota('report/'+source,12)
    this.quota('visitor/'+owner,10)
    this.quota('all',80)
    if(this.sql.databaseSize>800*1024*1024&&jpeg)throw new Fault(507,'Хранилище заполнено. Отправьте без снимка.')
    const now=this.now()
    const result=this.one(`INSERT INTO reports
      (owner,request_id,created,updated,place,district,category,message,view,has_image)
      VALUES(?,?,?,?,?,?,?,?,?,?) RETURNING id`,owner,request,now,now,place,district,data.category,message,JSON.stringify(view),jpeg?1:0)
    if(jpeg)this.sql.exec('INSERT INTO screenshots(report,jpeg) VALUES(?,?)',result.id,jpeg)
    return result
  }
  list({owner,admin},params){
    const where=[],values=[]
    const q=(params.get('q')||'').trim().toLowerCase().slice(0,100),state=params.get('status')
    if(!admin){where.push('owner=?');values.push(owner)}
    if(statuses.includes(state)){where.push('status=?');values.push(state)}
    if(state==='unread')where.push((admin?'seen_by_admin':'seen_by_owner')+'=0')
    if(state==='active')where.push("status IN ('new','progress')")
    const off=Number(params.get('offset'))||0
    required(Number.isSafeInteger(off)&&off>=0&&off<1000000)
    const base=' FROM reports'+(where.length?' WHERE '+where.join(' AND '):'')+' ORDER BY updated DESC,id DESC'
    let items=[]
    if(q){
      // SQLite lower() has no Cyrillic case folding in the Workers runtime.
      for(const row of this.sql.exec('SELECT '+columns+base,...values)){
        if([row.id,row.category,row.place,row.district,row.message].join(' ').toLowerCase().includes(q))items.push(row)
        if(items.length>off+30)break
      }
      items=items.slice(off,off+31)
    }else items=this.all('SELECT '+columns+base+' LIMIT 31 OFFSET ?',...values,off)
    const counts=admin?this.all('SELECT status,count(*) AS n,sum(1-seen_by_admin) AS unread FROM reports GROUP BY status'):null
    return {items:items.slice(0,30).map(expand),more:items.length>30,counts}
  }
  route(auth,path,method,params,data){
    const {admin,owner,source}=auth
    if(path==='/api/reports'){
      if(method==='GET')return this.list(auth,params)
      if(method==='POST'&&!admin)return this.create(auth,data)
    }
    if(path==='/api/unread'&&method==='GET'&&!admin)
      return {unread:!!this.one('SELECT 1 FROM reports WHERE owner=? AND seen_by_owner=0 LIMIT 1',owner)}
    const match=/^\/api\/reports\/([1-9]\d{0,8})(?:\/(image|reply|status|read))?$/.exec(path)
    if(!match)return missing()
    const id=+match[1],op=match[2]
    const row=this.one('SELECT '+columns+' FROM reports WHERE id=?'+(admin?'':' AND owner=?'),...(admin?[id]:[id,owner]))
    if(!row)return missing()
    if(!op&&method==='GET')return {report:expand(row),replies:this.all('SELECT id,admin,message,created FROM replies WHERE report=? ORDER BY id',id)}
    if(op==='image'&&method==='GET'){
      const image=this.one('SELECT jpeg FROM screenshots WHERE report=?',id)
      if(!image)return missing()
      return new Response(image.jpeg,{headers:{'Content-Type':'image/jpeg','Content-Security-Policy':"default-src 'none'; sandbox"}})
    }
    if(!op&&method==='DELETE'&&admin&&row.status==='archived'){
      this.sql.exec('DELETE FROM reports WHERE id=?',id)
      return {removed:true}
    }
    if(method!=='POST')return missing()
    if(op==='read'){
      const field=admin?'seen_by_admin':'seen_by_owner'
      if(!row[field])this.sql.exec('UPDATE reports SET '+field+'=1 WHERE id=?',id)
      return {read:true}
    }
    if(op==='status'&&admin){
      required(statuses.includes(data.status))
      this.sql.exec('UPDATE reports SET status=?,updated=?,seen_by_admin=1,seen_by_owner=0 WHERE id=?',data.status,this.now(),id)
      return {status:data.status}
    }
    if(op!=='reply')return missing()
    const key=requestId(data),body=text(data.message,2000)
    if(this.one('SELECT id FROM replies WHERE report=? AND admin=? AND request_id=?',id,+admin,key))return {id}
    if(!admin){
      this.expire()
      this.quota('reply/'+source,45)
      this.quota('sender/'+owner,30)
      if(this.one('SELECT count(*) AS n FROM replies WHERE report=?',id).n>=100)throw new Fault(409,'Создайте новое обращение.')
    }
    const time=this.now()
    this.sql.exec('INSERT INTO replies(report,admin,message,created,request_id) VALUES(?,?,?,?,?)',id,+admin,body,time,key)
    const status=admin?(statuses.includes(data.status)?data.status:row.status):row.status==='progress'?'progress':'new'
    this.sql.exec('UPDATE reports SET status=?,updated=?,seen_by_admin=?,seen_by_owner=? WHERE id=?',status,time,+admin,+!admin,id)
    return {id}
  }
}
