import lineData from './rail-lines'
import {unzip,railBed,bridgeY,ground,clamp,hash} from './geo'
import {BodyGrid,touches} from './contact'
import {stock,consist,captions,carsFor,deckHeight} from './rail-spec'

const wrap=(d,L)=>(d%L+L)%L
class Line{
  constructor([id,number,dest,change,loop,dp,spans,stops]){
    const train=number==='ГР'||number==='ПЦК'||number==='ЭП'
    Object.assign(this,{id,number,dest,change,loop,train,stops})
    const count=dp.length/2
    const x=this.x=new Float64Array(count),z=this.z=new Float64Array(count),d=this.d=new Float64Array(count)
    const bridges=this.bridges=new Int16Array(count).fill(-1)
    for(const [a,n,j] of spans)bridges.fill(j,a,a+n)
    let u=0,v=0
    for(let i=0;i<count;i++){
      u+=dp[2*i];v+=dp[2*i+1];x[i]=u*.1;z[i]=v*.1
      if(i)d[i]=d[i-1]+Math.hypot(x[i]-x[i-1],z[i]-z[i-1])
    }
    this.length=d[count-1]
  }
  point(m,out={},elev=true){
    const {d,x,z,length:L}=this
    const s=this.loop?wrap(m,L):clamp(m,0,L)
    let lo=0,hi=d.length-1
    while(hi-lo>1){const m=(hi+lo)>>1;if(d[m]<=s)lo=m;else hi=m}
    const k=(s-d[lo])/(d[hi]-d[lo]||1)
    out.x=x[lo]+k*(x[hi]-x[lo]);out.z=z[lo]+k*(z[hi]-z[lo])
    if(elev){
      const bi=this.bridges[lo]
      out.y=(bi>=0?bridgeY(bi,out.x,out.z):this.train?railBed(out.x,out.z):ground(out.x,out.z))+deckHeight
    }
    return out
  }
  next(s){
    for(const h of this.stops)if(h[0]>s+.05)return h
    return this.loop?this.stops[0]:null
  }
  near(x,z){
    let dist=Infinity,loc=0
    for(let i=1;i<this.d.length;i++){
      const u=this.x[i-1],v=this.z[i-1],a=this.x[i]-u,b=this.z[i]-v
      const k=clamp(((x-u)*a+(z-v)*b)/(a*a+b*b||1))
      const d=Math.hypot(x-u-k*a,z-v-k*b)
      if(d<dist){dist=d;loc=this.d[i-1]+k*(this.d[i]-this.d[i-1])}
    }
    return [dist,loc]
  }
}
let lines
export function railLines(){
  return lines??=unzip(lineData).map(data=>new Line(data))
}
const a={},b={},mid={}
// Rigid bodies follow two bogies on the same route. Carriages behind the
// leader sample that route at their own arclength, even through switches.
export function poseUnit(line,s,u){
  const d=u.wheelbase*.5
  line.point(s+d,a);line.point(s-d,b)
  const dx=a.x-b.x,dz=a.z-b.z,l=Math.hypot(dx,dz)||.001
  u.x=(a.x+b.x)*.5;u.z=(a.z+b.z)*.5;u.y=(a.y+b.y)*.5
  u.C=dx/l;u.S=dz/l;u.a=Math.atan2(dz,dx);u.pitch=Math.atan2(a.y-b.y,l)
  return u
}
const colors=[0x375843,0x765244,0x184995,0xa53521,0x9d573c,0x416767]
export class Run{
  constructor(line,id,s,model){
    this.line=line;this.id=id;this.train=line.train
    this.s=s;this.normal=model;this.visible=false;this.active=false
    this.v=this.cruise=this.train?(model==='freight'?13.7:16.3):8.85+(id%5)*.497
    this.wait=0;this.door=0;this.held=0
    this.configure(model)
    this.jump(s)
  }
  configure(model){
    this.model=model;this.label=captions[model]
    this.parts=[]
    let offset=0,prev=0
    for(const tag of consist[model]){
      const [l,w,base]=stock[tag],i=this.parts.length
      if(i)offset+=.5*(prev+l)+(model==='5865'?.8:model==='express'?.46:.86)
      const unit={tag,offset,wheelbase:base,k:this.train?6:5,half:l*.5+.05,radius:w*.5+.035,owner:this,
        tint:colors[hash(this.id,i)%colors.length],id:-1-this.id,v:this.v}
      // Keep a year-round clearance envelope for vehicles carrying a
      // slightly longer body in winter, including while waiting at a stop.
      if(this.normal==='061'&&this.id%2===1){unit.half=8.48;unit.radius=1.31}
      unit.trial={...unit}
      this.parts.push(unit)
      prev=l
    }
    this.span=offset+prev*.5+this.parts[0].half
  }
  jump(s){
    this.s=this.line.loop?wrap(s,this.line.length):clamp(s,this.span+25,this.line.length-40)
    this.wait=0;this.door=0;this.next=this.line.next(this.s)
    this.at=null
    this.place()
  }
  place(){
    for(const u of this.parts)poseUnit(this.line,this.s-u.offset,u)
  }
  get head(){return this.parts[0]}
  get destination(){const l=this.line;return l.dest[l.change&&this.s>=l.change?1:0]}
  get route(){return this.model==='452'?'ВЛ-1':this.line.number}
  get board(){return this.model==='452'?0:this.line.panel+(this.line.change&&this.s>=this.line.change?1:0)}
  get nextStop(){return this.at?.[1]||this.next?.[1]||this.destination}
  plan(dt){
    const {line:l}=this
    let target=this.cruise
    const rate=this.train?1.07:1.66
    let room=Infinity
    if(this.wait>0){
      this.wait=Math.max(0,this.wait-dt)
      this.door=clamp(this.door+(this.wait<1.45?-1:1)*dt*1.42)
      if(!this.wait){this.at=null;this.door=0}
      return 0
    }
    if(this.next&&this.model!=='452'){
      room=this.next[0]-this.s
      if(room<-.2&&l.loop)room+=l.length
      if(room<.092){
        this.at=this.next;this.wait=this.train?14:6.95;this.v=0
        this.next=l.next(this.at[0]+.6)
        if(this.next===this.at)this.next=null
        return 0
      }
      target=Math.min(target,Math.sqrt(2*rate*room))
    }
    l.point(this.s-4.1,a,false);l.point(this.s+6.2,b,false);l.point(this.s+16,mid,false)
    const c1=b.x-a.x,s1=b.z-a.z,c2=mid.x-b.x,s2=mid.z-b.z
    const curve=Math.abs(c1*s2-s1*c2)/100
    target=Math.min(target,Math.sqrt((this.train?10:11.9)/Math.max(.008,curve)))
    this.v+=clamp(target-this.v,-rate*dt*1.8,(this.train?.87:1.35)*dt)
    return Math.min(room,this.v*dt)
  }
}
function occupied(t,a){
  if(t.player&&touches(a,t.player,.12)||t.parked.hits(a,.08)||t.peds.hits(a,.36))return true
  return !!t.moving.near(a.x,a.z,a.half+a.radius+t.moving.maxRadius+2,b=>b.owner!==a.owner&&touches(a,b,.09))
}
export const boardLabels=['ВЛ-1    ЛАБОРАТОРИЯ']
const paths=railLines()
for(const l of paths){
  l.panel=boardLabels.length
  for(const dest of l.dest)boardLabels.push(l.number+'   '+dest.toUpperCase().replace('ПЕРМСКАЯ ЯРМАРКА','ЯРМАРКА'))
}
function assign(target,from,v){
  target.x=from.x;target.y=from.y;target.z=from.z;target.a=from.a;target.pitch=from.pitch
  target.C=from.C;target.S=from.S;target.v=v
}
export class Railway{
  constructor(){
    this.runs=[];this.active=[];this.winter=false;this.rider=null
    this.approach=new BodyGrid()
    for(const l of paths){
      const freight=l.number==='ГР'
      // Dense enough to find a ride. Trains share broad-gauge lines only.
      const count=Math.max(2,Math.round(l.length/(freight?9350:l.train?5550:1740)))
      const step=l.length/count
      for(let i=0;i<count;i++){
        const id=this.runs.length
        const model=l.train?freight?'freight':'express':id%13===4?'452':id%3===1?'5865':'061'
        const pos=step*(i+.14+hash(l.id,i)/4294967296*.71)
        // At startup the outbound No. 7 meets the local train at Dzerzhinskogo.
        const start=l.id===20268930&&i===5?11021:pos
        const r=new Run(l,id,start,model)
        // Different routes can share the same stretch of rail. Separate
        // simultaneous departures before the first district is streamed.
        for(let k=0;k<8;k++){
          const clash=this.runs.some(q=>q.train===r.train&&
            Math.hypot(q.head.x-r.head.x,q.head.z-r.head.z)<r.span+q.span+8&&
            r.parts.some(a=>q.parts.some(b=>touches(a,b,.24))))
          if(!clash)break
          r.jump(r.s-r.span-93)
        }
        this.runs.push(r)
      }
    }
  }
  // When entering a new district, active rolling stock takes precedence over
  // new road traffic. Objects outside the streamed area need no mesh or grid.
  reserve(grid){
    for(const r of this.active)for(const u of r.parts)grid.put(u)
  }
  board(x,z,train,model,t=null){
    let best=null,min=Infinity
    const valid=carsFor(train,this.winter)
    for(const r of this.runs){
      if(r.train!==train||valid.includes(model)&&r.model!==model)continue
      const d=Math.hypot(r.head.x-x,r.head.z-z)+(r.active?-120:0)+(r.held>1?640:0)
      if(d>=min)continue
      if(!r.active&&t){
        r.place()
        if(r.parts.some(u=>occupied(t,u)))continue
      }
      best=r;min=d
    }
    if(best&&!best.active)best.place()
    this.rider=best
    return best
  }
  season(on){
    if(this.winter===on)return
    this.winter=on
    for(const r of this.runs)if(!r.train&&r.normal==='061'&&r.id%2===1){
      r.configure(on?'5876':'061');r.place()
    }
  }
  forecast(r){
    // Short chords on the next stretch of track let other traffic yield
    // before the first axle arrives. They have no solid collision volume.
    const u=r.head,front=r.s+u.half
    const range=Math.min(r.train?82:52,14+4.2*r.v)
    const boxes=r.sweep??=[]
    for(let i=0;i*6<range;i++){
      const b=boxes[i]??={wheelbase:6,half:3.16,radius:u.radius+.34,owner:r}
      poseUnit(r.line,front+3+i*6,b)
      this.approach.put(b)
    }
  }
  update(t,x,z,dt,density){
    this.active.length=0;this.approach.clear()
    for(const r of this.runs){
      const rider=this.rider===r
      const enabled=rider||density>0&&(r.id%13/13<density||r.line.id===20268930||r.train)
      const step=r.plan(dt)
      let s=r.s+step
      if(s>r.line.length-(r.line.loop?0:32)){
        s=r.line.loop?s-r.line.length:r.span+40
        if(!r.line.loop){r.active=false;r.jump(s)}
      }
      r.line.point(s,mid,false)
      const dist=Math.hypot(mid.x-x,mid.z-z)
      if(!enabled||!rider&&dist>1540+r.span){
        r.active=false;r.s=s;r.head.x=mid.x;r.head.z=mid.z
        continue
      }
      let hit=false
      const n=r.active&&dist<316?Math.max(1,Math.ceil(step/.47)):1
      for(let k=1;k<=n&&!hit;k++){
        const j=k===n?s:r.s+k*step/n
        for(const u of r.parts){
          const q=poseUnit(r.line,j-u.offset,u.trial)
          if(occupied(t,q)){hit=true;break}
        }
      }
      if(!hit){
        r.s=s;r.held=0;r.active=true
        for(const u of r.parts)assign(u,u.trial,r.v)
      }else if(r.active){
        r.v=0;r.held+=dt
        for(const u of r.parts)u.v=0
      }else{
        // Never inject rolling stock into an occupied block in the foreground.
        r.s=s;r.head.x=mid.x;r.head.z=mid.z
        if(dist<170&&!rider)r.held=1.1
        continue
      }
      this.active.push(r)
      if(dist<555)this.forecast(r)
      for(const u of r.parts)t.moving.put(u)
    }
  }
}
