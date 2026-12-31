import {footing} from './krasavinsky'
import {riverPier} from './kommunalny'
import {landingFloor} from './landing'
import {X0,X1,Z0,Z1,clamp,mix,lerpAngle,nearestRoad,ground,waterAt,roadY,along,closest,inArea,nearby,center,contains,hash,TAU,foot} from './geo'
import {buildingData} from './buildings'
import {trackRail,railCamera} from './rail-camera'
import {carsFor} from './rail-spec'
import {fairway} from './mobility'
import {lane} from './roads'
import {body,personBody,drivingBlocked,walkBlocked,roadSurface} from './contact'
import {tunnelCamera,lowerSurface,tubeAt} from './tunnel-plan'
import {passage} from './crossings'
import {startPose} from './places'

const PI=Math.PI
export const modes={
  fly:{label:'Полёт',icon:'fly',key:'1',hint:'Двигайтесь с помощью WASD. Пробел поднимает, C опускает, Shift ускоряет.'},
  walk:{label:'Пешком',icon:'walk',key:'2',hint:'WASD — идти, Shift — бежать, пробел — прыгнуть. Клавиша V меняет вид.'},
  drive:{label:'За рулём',icon:'car',key:'3',hint:'W и S — газ и задний ход, A и D — руль, пробел — тормоз. V меняет камеру.'},
  boat:{label:'Катер',icon:'boat',key:'4',hint:'W и S — ход, A и D — поворот. Катер держится на открытой воде.'},
  tram:{label:'Трамвай',icon:'tram',key:'5',hint:'Нажмите 5 ещё раз, чтобы сменить вагон. V меняет камеру.'},
  roof:{label:'На крыше',icon:'roof',key:'6',hint:'WASD — осмотреться на крыше. Нажмите 7, чтобы стартовать на параплане.'},
  glide:{label:'Параплан',icon:'glide',key:'7',hint:'A и D — поворот, W — разгон, S — замедление. Пробел ловит восходящий поток.'},
  skate:{label:'Коньки',icon:'skate',key:'8',hint:'WASD — скольжение, пробел — тормоз. На Каме в модели наступила зима.'},
  train:{label:'Поезд',icon:'train',key:'9',hint:'Нажмите 9 ещё раз, чтобы перейти с электрички на грузовой поезд. V меняет камеру.'}
}
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
const inBounds=(x,z)=>x>X0+19&&x<X1-19&&z>Z0+19&&z<Z1-19
const capX=x=>clamp(x,X0+22,X1-22),capZ=z=>clamp(z,Z0+22,Z1-22)
const neutral={f:0,l:0,up:0,down:0,fast:false,brake:false,jump:false}
export function lookAt(x,z,targetX,targetZ){return Math.atan2(targetX-x,z-targetZ)}
function unpackPose(pose){
  const [x,z,alt,yaw=0,pitch=0]=pose
  return {x:capX(x),z:capZ(z),y:ground(x,z)+alt,yaw,pitch}
}
function distanceTo(b,x,z){
  return Math.hypot(b.x-x,b.z-z)
}
export function safeGround(index,x,z,wide=.33){
  if(!index.house(x,z,wide)&&(!index.water(x,z)||index.surface(x,z)>ground(x,z)+1.18))return [x,z]
  const candidates=[]
  for(let rad of [4,12,26,53,106,173,267]){
    for(let i=0;i<16;i++){
      const a=TAU*i/16,u=x+Math.cos(a)*rad,v=z+Math.sin(a)*rad
      if(!inBounds(u,v)||index.house(u,v,wide)||index.water(u,v))continue
      if(!index.overlaps(u,v,.24))return [u,v]
      candidates.push([u,v])
    }
    if(candidates.length>2)return candidates[0]
  }
  const road=nearestRoad(x,z,1670,w=>w[0]<=5&&!(w[2]&4))
  return road?[road.x,road.z]:[969,-1719]
}
function waterStart(x,z){
  const level=waterAt(x,z)
  if((level===0||level===18.5)&&[0,1,2,3].every(i=>waterAt(x+Math.cos(i*PI/2)*9,z+Math.sin(i*PI/2)*9)===level))return [x,z]
  let best=closest(fairway,x,z)
  if(best[2]>7500)best=closest(fairway,1140,-2630)
  const a=best[0],b=best[1]
  // Search inwards from the nearest open channel, avoiding the bank.
  const n=Math.min(24,Math.ceil(best[2]/46))
  for(let j=1;j<=n;j++){
    const u=mix(x,a,j/n),v=mix(z,b,j/n)
    if(waterAt(u,v)===0&&[0,1,2,3].every(i=>waterAt(u+Math.cos(i*PI/2)*43,v+Math.sin(i*PI/2)*43)===0))return [u,v]
  }
  return waterAt(a,b)===0?[a,b]:[1164,-2544]
}
export class Explorer{
  constructor(grid,view,mobility,pose=startPose){
    this.grid=grid;this.view=view;this.mobility=mobility
    this.mode='fly';this.time=0;this.fov=59
    this.lastCamera=0;this.cue=null
    this.phase=0;this.distance=0;this.steering=0;this.inputYaw=0;this.lookTime=-10
    this.place=null;this.focus=null;this.flySpeed=1
    this.setPose(pose)
    this.applyCamera()
  }
  setPose(pose){
    this.camera=unpackPose(pose)
    this.x=this.camera.x;this.z=this.camera.z;this.y=this.camera.y
    this.yaw=this.camera.yaw;this.pitch=this.camera.pitch
    this.air=false;this.velocity=0;this.vx=this.vz=this.vy=0;this.steering=0
    this.vehicle=this.avatar=this.obstacle=this.ride=this.building=null
    this.blockedFor=0;this.orbit=0;this.roll=0;this.camMode=0
    this.body=this.yaw;this.camDistance=1;this.speed=0
    this.mode='fly';this.fov=59
    this.targetFov=this.fov
  }
  get pose(){const p=this.camera;return [p.x,p.z,p.y-ground(p.x,p.z),p.yaw,p.pitch]}
  get altitude(){const p=this.camera;return p.y-ground(p.x,p.z)}
  asyncPose(p){
    this.setPose(p)
    this.applyCamera()
  }
  elevatedPose(x,z,h=112,yaw=-.49,pitch=-.52){
    const r=h*.93
    const cx=capX(x-Math.sin(yaw)*r),cz=capZ(z+Math.cos(yaw)*r)
    const y=Math.max(ground(cx,cz)+24,ground(x,z)+h)
    return [cx,cz,y-ground(cx,cz),lookAt(cx,cz,x,z),pitch]
  }
  visit(place,walk=false){
    this.place=place
    const {x,z}=place,idx=this.grid.get(x,z)
    let pose=place.pose,house
    if(place.ref)house=idx.structures.find(b=>b[0]===place.ref)
    house=house||idx.house(x,z)
    if(!pose){
      const d=house?buildingData(house):null
      const h=d?clamp(d.top-d.y+d.w*.42+22,37,187):place.type===9?93:63
      const nearest=idx.closest(x,z,147,w=>w[0]<=3)
      const a=nearest&&nearest.d>9?lookAt(nearest.x,nearest.z,x,z):-.66
      pose=this.elevatedPose(x,z,h,a,-.673)
    }
    const high=buildingDataIf(house)
    this.focus={x,z,y:ground(x,z)+(high?high.top-high.y+high.extra+.46:2.11),title:place.title}
    this.asyncPose(pose)
    if(walk){
      const near=idx.closest(x,z,236,w=>w[0]===5||w[0]===14)||idx.closest(x,z,256)
      let [u,v]=safeGround(idx,near?.x??x,near?.z??z)
      if(place.pose&&place.pose[2]<6&&!place.walkFromPath){u=pose[0];v=pose[1]}
      const a=lookAt(u,v,x,z)
      this.setPose([u,v,1.692,a,0])
      this.switchTo('walk')
    }
    this.applyCamera()
  }
  viewToggle(){
    if(this.mode==='walk'||this.mode==='roof'||this.mode==='skate')this.camMode=this.camMode===1?0:1
    else if(['drive','boat','tram','train','glide'].includes(this.mode))this.camMode=(this.camMode+1)%3
    else this.targetFov=this.targetFov>45?32:59
    if(this.ride){railCamera(this);return}
    this.orbit=0
    if(['drive','boat','tram','train','glide'].includes(this.mode))this.pitch=this.camMode===1?-.062:-.207
  }
  occupied(q,pad=.05){
    const t=this.mobility.traffic
    return t.moving.hits(q,pad)||t.parked.hits(q,pad)||t.peds.hits(q,pad+.1)
  }
  roadSlot(idx,x,z,heading,recover=false){
    // Raceways are accessible from the course but never attract city traffic.
    const circuit=w=>w[0]===18||w[0]===19
    const track=idx.closest(x,z,20,circuit)
    let road=idx.closest(x,z,274,w=>w[0]<=3&&w[1]>3.41)
    if(track&&(!road||track.d<road.d))road=track
    if(!road&&recover)return null
    if(!road)road=nearestRoad(x,z,1250,w=>w[0]<=3&&w[1]>3.3)
    if(!road)road=nearestRoad(638,-1044,170,w=>w[0]===1)
    if(!road)return null
    const a=road.a+((road.w[2]&1)||Math.cos(heading-road.a-PI/2)>=0?0:PI)
    // Try adjacent lanes and progress along the actual polyline. Road bends
    // and one-way restrictions are respected when a spot is occupied.
    const dir=Math.cos(a-road.a)>0?1:-1
    const path=road.w[4],distance=road.dist??0
    let slot=null
    for(const pad of [1.36,.18]){
      for(const d of [0,6.8,-6.8,13,-13,21,-21,32,-32,48,-48,67,-67]){
        const u=road.dist==null?road.x+d*Math.cos(a):along(path,Math.max(0,distance+d*dir))[0]
        const v=road.dist==null?road.z+d*Math.sin(a):along(path,Math.max(0,distance+d*dir))[1]
        const target=d===0?road:idx.closest(u,v,12,circuit(road.w)?circuit:w=>w[0]<=3&&w[1]>3.44)
        if(!target)continue
        const theta=target.a+((target.w[2]&1)||Math.cos(a-target.a)>0?0:PI)
        for(const laneNum of [.57,.16,.96]){
          const shift=circuit(target.w)?0:lane(target.w,laneNum)
          const px=target.x-Math.sin(theta)*shift,pz=target.z+Math.cos(theta)*shift
          const b=body({x:px,z:pz,y:roadY(target.w,px,pz)+.028,a:theta,k:12})
          if(recover&&(Math.hypot(px-x,pz-z)<5||Math.abs(b.y-this.y)>5||!inBounds(px,pz)))continue
          if(this.occupied(b,pad)||drivingBlocked(idx,b)||idx.track(px,pz,b.y,.46))continue
          if(recover){
            // Check ahead of both bumpers, including track crossings. A slot
            // must have space to pull away in the direction it faces.
            const nose=body({x:px+b.C*3.4,z:pz+b.S*3.4,y:b.y,a:theta,k:12})
            if(drivingBlocked(idx,nose)||this.occupied(nose,.43)||idx.track(nose.x,nose.z,b.y,b.radius)||
              idx.track(px-b.C*2,pz-b.S*2,b.y,b.radius)||idx.track(px,pz,b.y,b.radius))continue
          }
          slot=b;break
        }
        if(slot)break
      }
      if(slot)break
    }
    return slot
  }
  recoverCar(){
    if(this.mode!=='drive')return false
    const slot=this.roadSlot(this.grid.get(this.x,this.z),this.x,this.z,this.yaw,true)
    this.blockedFor=this.velocity=this.speed=this.roll=this.steering=this.orbit=0
    if(slot){
      this.x=slot.x;this.z=slot.z;this.y=slot.y;this.yaw=this.body=slot.a+PI/2
      this.pitch=this.camMode===1?-.062:-.226
    }
    this.track(0,neutral);this.applyCamera()
    return !!slot
  }
  switchTo(mode,vehicle){
    if(!modes[mode])return false
    const cam=this.camera,prev=this.mode,previous=this.ride
    if(mode==='fly'){
      this.setPose(this.pose)
      return true
    }
    let x=this.x,z=this.z,y=this.y,idx=this.grid.get(x,z)
    let heading=this.mode==='fly'?cam.yaw:this.yaw
    this.air=false;this.vy=this.vx=this.vz=this.velocity=this.steering=this.speed=0
    this.blockedFor=0;this.orbit=0;this.roll=0;this.camMode=0;this.camDistance=1;this.targetFov=59
    this.vehicle=this.avatar=this.obstacle=this.building=this.ride=null
    this.pitch=0
    if(mode==='walk'){
      if(prev==='roof')y=ground(x,z)
      ;[x,z]=safeGround(idx,x,z)
      idx=this.grid.get(x,z)
      // Leaving the car under an overhead bridge keeps the player on the road.
      y=idx.surface(x,z,prev==='drive'?y:prev==='fly'&&y-ground(x,z)<5?y-1.6:null)
      const clear=(u,v,h)=>!walkBlocked(idx,u,v,h)&&!this.occupied(personBody(u,h,v),.22)
      if(!clear(x,z,y)){
        find:for(let d=.89;d<34;d+=1.12)for(let i=0;i<16;i++){
          const u=x+Math.cos(i*TAU/16)*d,v=z+Math.sin(i*TAU/16)*d,h=idx.surface(u,v,y)
          if(clear(u,v,h)&&!idx.overlaps(u,v,.35)){x=u;z=v;y=h;break find}
        }
      }
      this.pitch=-.047
    }
    if(mode==='drive'){
      const slot=this.roadSlot(idx,x,z,heading)
      if(!slot){this.setPose(this.pose);return false}
      x=slot.x;z=slot.z;y=slot.y;heading=slot.a+PI/2
      this.pitch=-.226
    }
    if(mode==='boat'||mode==='skate'){
      ;[x,z]=waterStart(x,z)
      y=waterAt(x,z)??0
      const path=closest(fairway,x,z)
      heading=path[3]+PI*.5+(Math.cos(heading-path[3]-PI*.5)<0?PI:0)
      this.pitch=mode==='boat'?-.198:-.138
      if(mode==='skate')this.camMode=1
    }
    if(mode==='roof'){
      let roof,score=Infinity
      const grid=nearby(x,z,686)
      for(const tile of grid)for(const b of tile.b){
        if(b[2]<2||b[1]===10||b[1]===15)continue
        const d=buildingData(b)
        if(d.d<6||!inArea(d.p,d.holes,d.x,d.z))continue
        const q=Math.max(0,Math.hypot(x-d.x,z-d.z)-d.w*.43)-Math.min(67,d.top-d.y)*2.1+(d.extra?73:0)
        if(q<score){score=q;roof=d}
      }
      if(!roof){
        this.setPose(this.elevatedPose(x,z,82,heading,-.29));return false
      }
      this.building=roof
      const a=heading
      x=roof.x;z=roof.z
      for(let n=1;n<160;n+=.75){
        const u=x+Math.sin(a)*.75,v=z-Math.cos(a)*.75
        if(!inArea(roof.p,roof.holes,u,v)||closest(roof.p,u,v,true)[2]<.91)break
        x=u;z=v
      }
      y=roof.top+roof.extra+.24
      this.pitch=-.241
    }
    if(mode==='glide'){
      y=Math.max(y,ground(x,z)+(prev==='roof'?21:106))
      this.pitch=-.238
      this.velocity=13.56
    }
    if(mode==='tram'||mode==='train'){
      const fleet=this.mobility.traffic.rail
      fleet.season(this.view.season==='winter')
      const train=mode==='train'
      if(!vehicle&&prev===mode&&previous){
        const list=carsFor(train,fleet.winter)
        vehicle=list[(list.indexOf(previous.model)+1)%list.length]
      }
      const tr=fleet.board(x,z,train,vehicle,this.mobility.traffic)
      if(!tr){this.setPose(this.pose);return false}
      const h=tr.head
      this.ride=tr;x=h.x;z=h.z;y=h.y;heading=h.a+PI/2
      railCamera(this)
    }
    this.mode=mode;this.yaw=this.body=heading
    this.x=x;this.y=y;this.z=z
    this.track(0,neutral)
    this.applyCamera()
    return true
  }
  look(dx,dy){
    const m=this.mode
    const scale=clamp(this.fov/59,.33,1.42)
    if(m==='fly'||m==='walk'||m==='roof'||m==='skate')this.yaw+=dx*scale
    else{
      this.lookTime=this.time
      this.orbit=wrap(this.orbit+dx*scale)
    }
    this.pitch=clamp(this.pitch-dy*scale,m==='fly'?-1.539:-1.24,m==='fly'?1.48:m==='walk'||m==='roof'?1.4:.872)
  }
  pan(dx,dy){
    if(this.mode!=='fly'){this.look(dx*.004,dy*.004);return}
    const perPx=clamp(this.altitude*.00173,.025,8)
    this.x=capX(this.x-(dx*Math.cos(this.yaw)+dy*Math.sin(this.yaw))*perPx)
    this.z=capZ(this.z-(dx*Math.sin(this.yaw)-dy*Math.cos(this.yaw))*perPx)
  }
  zoom(delta,optical=false){
    const n=clamp(delta/109,-4,4)
    if(this.mode==='fly'&&!optical){
      const speed=clamp(this.altitude*.167,.95,165)*n
      this.x=capX(this.x-Math.sin(this.yaw)*Math.cos(this.pitch)*speed)
      this.z=capZ(this.z+Math.cos(this.yaw)*Math.cos(this.pitch)*speed)
      this.y-=Math.sin(this.pitch)*speed
    }else if(this.camMode!==1&&['drive','boat','tram','train','glide'].includes(this.mode)&&!optical)this.camDistance=clamp(this.camDistance*Math.exp(n*.087),.62,2.58)
    else this.targetFov=clamp(this.targetFov+n*3.48,18,87)
  }
  update(dt,time,i=neutral){
    this.time=time
    const idx=this.grid.get(this.x,this.z),mode=this.mode
    const norm=Math.max(1,Math.hypot(i.l,i.f)),f=i.f/norm,l=i.l/norm
    const fast=i.fast
    const s=Math.sin(this.yaw),c=Math.cos(this.yaw)
    const smooth=v=>1-Math.exp(-dt*v)
    const prevX=this.x,prevZ=this.z
    if(mode==='fly'){
      const h=clamp(this.y-ground(this.x,this.z),1,950)
      let speed=(fast?clamp(81+h*2.6,100,660):clamp(7.35+h*.49,9.2,208))*this.flySpeed
      const fwd=f*(.23+.77*Math.cos(this.pitch))
      const lift=i.up-i.down+f*Math.sin(this.pitch)*.62
      this.vx+=((s*fwd+c*l)*speed-this.vx)*smooth(11)
      this.vz+=((-c*fwd+s*l)*speed-this.vz)*smooth(11)
      this.vy+=(lift*speed-this.vy)*smooth(10.1)
      this.x=capX(this.x+this.vx*dt);this.z=capZ(this.z+this.vz*dt)
      const lower=lowerSurface(this.x,this.z,this.y)
      const y=lower??ground(this.x,this.z)
      const b=lower===null&&idx.house(this.x,this.z,0,null,this.y)
      const floor=b?Math.max(y+1.54,buildingData(b).top+buildingData(b).extra+1.51):y+1.41
      const t=lower===null?null:tubeAt(this.x,this.z)
      this.y=clamp(this.y+this.vy*dt,floor,t?t.base+t.roof-.36:1960)
    }else if(mode==='walk'||mode==='roof'||mode==='skate'){
      const ice=mode==='skate',roof=mode==='roof'
      const steps=!ice&&!roof&&passage(this.x,this.z,this.y,.92,true)!==null
      const speed=ice?(fast?16:9.4):steps?(fast?3.33:1.65):fast?6.2:2.291
      const rate=ice?(i.brake?7.1:f||l?1.62:.516):17
      this.vx+=((s*f+c*l)*speed-this.vx)*smooth(rate)
      this.vz+=((-c*f+s*l)*speed-this.vz)*smooth(rate)
      if(ice&&i.brake)this.vx=this.vz=0
      const valid=(x,z)=>{
        if(!inBounds(x,z))return false
        if(ice)return waterAt(x,z)===this.y
        if(roof)return inArea(this.building.p,this.building.holes,x,z)&&closest(this.building.p,x,z,true)[2]>.587
        const alt=idx.surface(x,z,this.y)
        if(walkBlocked(idx,x,z,alt,.271)||this.occupied(personBody(x,alt,z,.293)))return false
        if(alt-this.y>.42)return false
        if(this.y-alt>(this.air?1.39:.58))return false
        if(passage(this.x,this.z,this.y)!==null&&alt>ground(x,z)+.45&&passage(x,z,this.y,-.18)===null)return false
        return true
      }
      const substeps=Math.max(1,Math.ceil(Math.hypot(this.vx,this.vz)*dt/.19))
      for(let j=0;j<substeps;j++){
        const ds=dt/substeps
        if(valid(this.x+this.vx*ds,this.z))this.x+=this.vx*ds
        else this.vx=0
        if(valid(this.x,this.z+this.vz*ds))this.z+=this.vz*ds
        else this.vz=0
        if(!ice&&!roof&&!this.air)this.y=idx.surface(this.x,this.z,this.y)
      }
      const floor=ice?this.y:roof?this.building.top+this.building.extra+.24:idx.surface(this.x,this.z,this.y)
      if(!ice&&!this.air&&i.jump){this.vy=4.77;this.air=true}
      if(!ice){
        if(this.air){this.vy-=dt*12.35;this.y+=this.vy*dt}
        if(this.y<=floor||!this.air){this.y=floor;this.vy=0;this.air=false}
      }
      const pace=Math.hypot(this.vx,this.vz)
      if(pace>.24)this.body=lerpAngle(this.body,Math.atan2(this.vx,-this.vz),smooth(14))
      else this.body=lerpAngle(this.body,this.yaw,smooth(6))
      this.phase+=dt*(ice?4.18:Math.min(10.9,pace*3.8))
    }else if(mode==='drive'||mode==='boat'){
      const boat=mode==='boat',touch=!boat&&i.touchDrive,top=boat?(fast?37:17):touch?22:fast?51:28
      const reverse=i.f*this.velocity<-.035
      const grip=boat?1:this.view.season==='winter'?.64:1-.21*(this.view.u?.wet?.value||0)
      const deplete=force=>{this.velocity-=clamp(this.velocity,-dt*force,dt*force)}
      if(i.brake||reverse)deplete(boat?7.7:(i.brake?(touch?17.5:14.2):touch?13:9.97)*grip)
      else if(i.f){
        const limit=i.f<0?boat?6:touch?5:9.3:top
        if(Math.abs(this.velocity)>limit+.08)deplete(3.81)
        else{
          const force=boat?7.26:((i.f<0?4.93:7.6)-3.7*clamp(Math.abs(this.velocity)/limit))*Math.sqrt(grip)
          this.velocity=clamp(this.velocity+dt*force*i.f,-limit,limit)
        }
      }else deplete(boat?1.34:touch?5.7:1.25+.00248*this.velocity*this.velocity)
      this.autoBrake=false
      if(!boat&&this.velocity&&this.obstacle){
        const car=this.obstacle,dir=Math.sign(this.velocity)
        const length=Math.min(34,car.half+1.4+this.velocity*this.velocity*.061)
        let gap=Infinity
        this.mobility.traffic.peds.near(this.x+dir*s*length*.5,this.z-dir*c*length*.5,length*.5+2,q=>{
          if(Math.abs(q.y-this.y)>2.52)return
          const dx=q.x-this.x,dz=q.z-this.z
          const d=(s*dx-c*dz)*dir
          if(d>0&&d<length&&Math.abs(dx*c+dz*s)<car.radius+q.radius+.035)
            gap=Math.min(gap,d-car.half-q.radius-.46)
        })
        const safe=Math.sqrt(Math.max(0,17*gap))
        if(safe<Math.abs(this.velocity)){
          this.velocity=dir*safe;this.autoBrake=true
        }
      }
      const vel=this.velocity
      this.steering+=(i.l-this.steering)*smooth(boat?3.22:touch?(i.l?8.98:15.7):i.l?6.73:10.3)
      // Bicycle-model steering with a speed-sensitive steering lock.
      const steer=this.steering*(boat?.731:Math.atan((touch?1.18:1.068)/(2+vel*vel*(touch?.039:.026))))
      const rate=boat?steer*clamp(vel/4,-1,1):clamp(vel*Math.tan(steer)/2.72,-1.38,1.38)*Math.sqrt(grip)
      const steps=Math.max(1,Math.ceil((Math.abs(vel)+Math.abs(rate)*2.6)*dt/.29))
      this.roll+=(clamp(-rate*vel*(boat?.015:.0073),-.117,.117)-this.roll)*smooth(6)
      for(let j=0;j<steps;j++){
        // If the inside corner catches an obstacle while backing out,
        // straighten the wheels before giving up on the manoeuvre.
        let yaw,x,z,surface,valid=false
        const t=this.mobility.traffic
        for(let attempt=0;attempt<(!boat&&Math.abs(rate)>.0001?3:1);attempt++){
          yaw=this.yaw+rate*dt/steps*(attempt===0?1:attempt===1?.36:0)
          x=this.x+Math.sin(yaw)*vel*dt/steps;z=this.z-Math.cos(yaw)*vel*dt/steps
          surface=boat?waterAt(x,z):roadSurface(idx,x,z,this.y)
          if(!inBounds(x,z))continue
          if(boat){valid=surface===this.y&&!footing(x,z,2.23)&&!riverPier(x,z,2.23)&&landingFloor(x,z,2.23)===null;break}
          if(Math.abs(vel)>.001){
            if(Math.abs(surface-this.y)>=.83)continue
            const test=body({x,z,y:surface,a:yaw-PI/2,k:12})
            // All body boxes already include a skin. Leave less space than
            // stationary walkers (.125) and other vehicles (.084) reserve.
            if(drivingBlocked(idx,test)||t.moving.hits(test,.036)||t.parked.hits(test,.036)||t.peds.hits(test,.043))continue
          }
          valid=true;break
        }
        if(!valid){this.velocity=0;this.roll*=.47;break}
        this.distance+=vel*dt/steps
        this.x=x;this.z=z;this.y=surface;this.yaw=yaw
      }
      this.blockedFor=!boat&&i.f&&!i.brake&&Math.abs(this.velocity)<.04?this.blockedFor+dt:0
    }else if(mode==='glide'){
      this.steering+=(l-this.steering)*smooth(2.75)
      this.yaw+=dt*this.steering*.736
      this.roll+=(-this.steering*.522-this.roll)*smooth(3.46)
      this.velocity+=((fast?45:15.21)+7.86*f-this.velocity)*smooth(1.43)
      this.x=capX(this.x+Math.sin(this.yaw)*this.velocity*dt)
      this.z=capZ(this.z-Math.cos(this.yaw)*this.velocity*dt)
      const house=idx.house(this.x,this.z)
      const floor=house?buildingData(house).top+buildingData(house).extra+6:ground(this.x,this.z)+4.67
      const lift=Math.sin(this.x*.007+time*.29)*Math.cos(this.z*.016)*1.75
      this.y=clamp(this.y+dt*(-1.68-f*1.46+lift+i.up*14-i.down*8.37),floor,1866)
    }else if(mode==='tram'||mode==='train'){
      const t=this.ride,h=t.head
      this.x=h.x;this.z=h.z;this.y=h.y
      this.yaw=lerpAngle(this.yaw,h.a+Math.PI/2,smooth(this.camMode===1?13:5.33))
      this.velocity=t.v
      this.orbit+=i.l*dt*1.5;this.pitch=clamp(this.pitch+i.f*dt*.544,-1.17,this.camMode===1?.82:.065)
    }
    this.speed+=((dt?Math.hypot(this.x-prevX,this.z-prevZ)/dt:0)-this.speed)*smooth(8)
    if(!this.ride&&this.mode!=='fly'&&this.mode!=='walk'&&time-this.lookTime>2.21&&this.speed>2)this.orbit=lerpAngle(this.orbit,0,smooth(2.41))
    this.fov+=(this.targetFov-this.fov)*smooth(11)
    this.track(dt,i)
    this.applyCamera()
  }
  track(dt,i){
    if(this.ride){trackRail(this);return}
    const {x,y,z,mode,yaw,orbit,pitch,camMode}=this
    const C=Math.cos(yaw),S=Math.sin(yaw),time=this.time
    const c=this.camera
    this.avatar=this.vehicle=this.obstacle=null
    let h=0,d=0,angle=yaw,tilt=pitch,shift=0,height=0
    if(mode==='walk'||mode==='roof'||mode==='skate'){
      const skate=mode==='skate'
      h=1.692+Math.cos(this.phase*2)*.026*clamp(this.speed*.37)
      if(camMode===1){
        h=2.19;d=skate?5.78:3.95;tilt=clamp(pitch-.147,-1.14,.65)
        this.avatar={x,y,z,a:this.body-PI/2,speed:skate?-.8:this.speed>3?1.74:clamp(this.speed*.633),phase:this.phase}
      }
      this.obstacle=personBody(x,y,z,.32)
    }
    if(['drive','boat','glide'].includes(mode)){
      const boat=mode==='boat',glide=mode==='glide'
      angle=yaw+orbit
      const L=boat?2.64:2.01
      let slope=0
      if(mode==='drive'){
        const ix=this.grid.get(x,z)
        slope=clamp((roadSurface(ix,x+S*L,z-C*L,y)-roadSurface(ix,x-S*L,z+C*L,y))/(2*L),-.395,.395)
      }
      if(!glide)this.vehicle={k:boat?7:12,x,y:y+(boat?.029*Math.cos(time*2):.032),z,a:yaw-PI/2,pitch:boat?.033*Math.sin(2*time):slope,bank:this.roll,color:boat?white:0xe7a23a,brake:i.brake||i.f<0||!boat&&this.autoBrake,distance:this.distance,steering:this.steering*Math.atan(.98/(2+this.velocity*this.velocity*.026))}
      if(!boat&&!glide)this.obstacle=body({x,y,z,k:12,a:yaw-PI/2,v:this.velocity,intent:i.brake?0:Math.sign(i.f)})
      if(camMode===1){
        shift=boat?1.37:1.251
        h=boat?1.91:1.63
      }else{
        d=(boat?10.33:glide?13.95:7.92)*this.camDistance
        h=Math.max(1.39,(boat?1.48:glide?2.19:1.43)-Math.sin(pitch)*d)
        d*=Math.cos(pitch)
        if(camMode===2){h+=10;tilt-=.344;d*=1.3}
      }
    }
    let X=capX(x+S*shift-Math.sin(angle)*d),Z=capZ(z-C*shift+Math.cos(angle)*d)
    if(d>0&&!['roof','glide'].includes(mode)){
      const grid=this.grid.get(x,z)
      for(let m=.88;m>0&&grid.house(X,Z,.15);m-=.136){
        X=x+S*shift-Math.sin(angle)*d*m;Z=z-C*shift+Math.cos(angle)*d*m
      }
    }
    const support=lowerSurface(X,Z,y)??ground(X,Z)
    c.x=X;c.z=Z;c.y=Math.max(y+h,support+.427)
    c.yaw=angle;c.pitch=tilt
    if(mode==='drive'||mode==='walk')tunnelCamera(c,x,z,y)
  }
  applyCamera(){
    const v=this.view.camera,p=this.camera
    const f=this.view.u?.follow?.value
    if(f){
      const d=this.ride&&this.camMode!==1?p.focus:0
      f.set(Math.sin(p.yaw)*Math.cos(p.pitch),Math.sin(p.pitch),-Math.cos(p.yaw)*Math.cos(p.pitch),d||0)
    }
    v.position.set(p.x,p.y,p.z)
    v.rotation.set(p.pitch,-p.yaw,this.mode==='glide'?this.roll*.163:0,'YXZ')
    v.fov=this.fov+(v.aspect<.98?11:0)
    v.updateProjectionMatrix();v.updateMatrixWorld()
  }
}
const white=0xf9f1da
function buildingDataIf(b){return b?buildingData(b):null}
