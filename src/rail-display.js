import {MeshBuilder} from './mesh'
import {tramMesh} from './trams'
import {trainMesh} from './trains'
import {lerpAngle} from './geo'

function gangway(train,q){
  const g=new MeshBuilder(300),f=g.frame(0,0,0)
  const w=train?2.64:2.331,h=train?3.017:2.858,y=train?2.599:1.741
  f.box(0,y,0,1.07,h,w,0x24242b,74)
  if(q<2){
    const count=train?6:10
    for(let i=0;i<count;i++){
      const x=(i+.5)/count-.5
      f.box(x,y,0,.46/count,h+.084,w+.09,0x4d5154,74)
      if(!q)f.box(x-.13/count,y,0,.18/count,h+.097,w+.105,0x626466,74)
    }
  }
  return g.data()
}
function joint(batches,a,b,train,q){
  const A=a.half-.135,B=b.half-.135
  const x1=a.x-a.C*A,z1=a.z-a.S*A,x2=b.x+b.C*B,z2=b.z+b.S*B
  const y1=a.y-A*Math.sin(a.pitch),y2=b.y+B*Math.sin(b.pitch)
  const yaw=lerpAngle(a.a,b.a,.5),tilt=(a.pitch+b.pitch)*.5
  const width=(x1-x2)*Math.cos(yaw)+(z1-z2)*Math.sin(yaw)
  const id='joint'+(train?'R':'T')+q
  const m=batches.entries.get(id)||batches.init(id,gangway(train,q),192,q<2,true)
  batches.add(m,(x1+x2)*.5,(y1+y2)*.5,(z1+z2)*.5,yaw,0xffffff,tilt,0,1,
    width,Math.sin(yaw-a.a),Math.sin(a.pitch-tilt))
}

function lamps(t,u,night,d){
  const {x,y,z,S,C,half,owner:r,tag,pitch}=u
  const mul=night*.88+.12
  const glow=(l,h,s,c,w,mul)=>t.glows.add(x+l*C-s*S,y+h+l*pitch,z+l*S+s*C,c,w,mul)
  if(tag==='5876'&&d<218){
    const side=Math.sign((t.eyeZ-z)*C-(t.eyeX-x)*S)
    const amp=.12+night*.62
    for(let i=-12;i<=12;i++)glow(i*.527,3,1.257*side,i%3?0x709aff:0xff99fa,1.173,amp)
    for(let i of [-4.04,4.04])for(let j=-2;j<=2;j++)for(let k=0;k<4;k++){
      glow(i+j*.461,1.14+k*.429,1.408*side,k===2?0x57e6ff:0x318dff,1.086,amp*.8)
    }
  }
  for(const dir of [1,-1]){
    if(dir===1?u!==r.head:u!==r.parts[r.parts.length-1])continue
    if(((t.eyeX-x)*C+(t.eyeZ-z)*S)*dir<half-.5)continue
    const l=(half+(tag==='loco'?.29:.079))*dir,front=dir===1
    const h=r.model==='061'?.82:r.model==='452'?.907:r.model==='express'?1.264:r.model==='freight'?1.68:1.039
    const w=r.model==='061'?.66:r.model==='452'?.808:r.train?1:.974
    for(const s of [-w,w])glow(l,h,s,front?0xffedce:0xff3725,front?2.389:1.59,mul*(front?1.39:.93))
    if(front&&r.train)glow(tag==='loco'?l-.075:l-1.409,3.92,0,0xffefce,3.83,mul*1.94)
  }
}
function unitBatch(t,tag,q,train){
  const id=tag+':'+q
  return t.batches.entries.get(id)||t.batches.init(id,train?trainMesh(tag,q):tramMesh(tag,q,t.traffic.rail.winter),q===2?384:144,q<2,true)
}

export function drawRails(t,x,z){
  const {batches,traffic,view}=t
  const night=view.u.lampTime.value
  for(const r of traffic.rail.active){
    let prev
    for(const u of r.parts){
      const d=Math.hypot(x-u.x,z-u.z,view.camera.position.y-u.y)
      if(d>1750||view.actor&&!view.actor(u.x,u.y+2,u.z,u.half+4,d<415?6:0)){prev=u;continue}
      const q=d<(r.train?111:87)?0:d<(r.train?411:302)?1:2
      const m=unitBatch(t,u.tag,q,r.train)
      batches.add(m,u.x,u.y,u.z,u.a,u.tint,u.pitch,0,1,r.v<.5?1:0,r.board,r.door)
      if(prev&&r.model!=='freight')joint(batches,prev,u,r.train,q)
      if(d<465){
        t.contactShadow(u.x,u.y-.118,u.z,u.C,u.S,u.pitch,u.half*2.281,u.radius*2.79)
        lamps(t,u,night,d)
      }
      t.count++
      prev=u
    }
  }
  for(const r of traffic.depot?.near||[]){
    let prev
    for(const u of r.parts){
      const d=Math.hypot(x-u.x,z-u.z,view.camera.position.y-u.y)
      if(d>1450||view.actor&&!view.actor(u.x,u.y+2,u.z,u.half+4,d<415?6:0)){prev=u;continue}
      const q=d<75?0:d<268?1:2
      const m=unitBatch(t,u.tag,q,r.train)
      batches.add(m,u.x,u.y,u.z,u.a,u.tint,u.pitch,0,1,-1,-1,0)
      if(prev&&r.linked)joint(batches,prev,u,r.train,q)
      if(d<480)t.contactShadow(u.x,u.y-.116,u.z,u.C,u.S,u.pitch,u.half*2.22,u.radius*2.85)
      prev=u
      t.count++
    }
  }
}
