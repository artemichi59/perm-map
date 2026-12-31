import {clamp,hash,rand,ground,nearby,roadY,foot,TAU,pick,lerpAngle} from './geo'
import {lasva,movingLine} from './boulevard'
import {StreetIndex} from './indexing'
import {isTramStop} from './platforms'
import {Depot} from './depot'
import {Railway} from './railway'
import {onRails,reserved,protect,enterGate} from './rail-gates'
import {neighborhood} from './street-types'
import {body,BodyGrid,touches,drivingBlocked} from './contact'
import {sizes,paintColors} from './vehicles'
const PI=Math.PI
const nodeId=(x,z)=>Math.round(x*10)+Math.round(z*10)*1e6
export function phase(a,clock){
  const shift=Math.abs(Math.sin(a))>.7071?18:0
  const t=(clock+shift)%36
  return t<14.5?2:t<17?1:0
}
export const lane=(w,num)=>{
  if(lasva(w))return movingLine
  const n=Math.max(1,w[2]>>3)
  const width=w[1]/n
  let t
  if(w[2]&1)t=Math.round((n-1)*num)-(n-1)/2
  else t=.5+Math.floor(num*Math.max(1,Math.floor(n/2)))
  return clamp(t*width,-w[1]/2+.87,w[1]/2-.87)
}
// Some split roads are tagged two-way along one side of a reserved tramway.
// Resolve those lane conflicts while indexing, once per local road graph.
function usableLanes(e,tracks){
  const {w,a,C,S,l}=e
  const test=s=>Math.abs(C*(s.X-s.x)+S*(s.Z-s.z))>.929*s.l
  const n=Math.max(1,w[2]>>3),one=w[2]&1
  const count=one?n:Math.max(1,Math.floor(n*.5))
  const offsets=[]
  for(let i=0;i<count;i++){
    const shift=lane(w,one?i/Math.max(1,n-1):i/count)
    const points=Math.max(1,Math.ceil(l/17))
    let ok=true
    for(let j=0;j<points;j++){
      const d=l*(j+.5)/points
      const x=a.x+d*C-S*shift,z=a.z+d*S+C*shift
      if(tracks.at(x,z,3.5,'roads',s=>{
        if(!test(s))return false
        const [u,v,b]=foot(x,z,s.x,s.z,s.X,s.Z)
        return b<(s.w[0]===8?2.557:2.987)&&Math.abs(roadY(w,x,z)-roadY(s.w,u,v))<2.49
      })){ok=false;break}
    }
    if(ok)offsets.push(shift)
  }
  if(!offsets.length)return false
  if(offsets.length<count)e.lanes=offsets
  return true
}
function edgeOffset(e,num){
  const off=lane(e.w,num)
  if(!e.lanes)return off
  return e.lanes.reduce((m,x)=>Math.abs(x-off)<Math.abs(m-off)?x:m)
}
function buildGraph(x,z,range){
  const cells=nearby(x,z,range+180)
  const nodes=new Map(),edges=[],signal=new Set(),stops=[]
  const tracks=new StreetIndex(cells.map(c=>({w:c.w.filter(w=>w[0]===7||w[0]===8),s:[],b:[]})),[x-range-512,z-range-512,x+range+512,z+range+512])
  const get=(x,z)=>{
    const id=nodeId(x,z)*4
    if(nodes.has(id))return nodes.get(id)
    const n={x,z,id,out:[]}
    nodes.set(id,n);return n
  }
  // A pair of offset carriageways still joins one logical road node.
  // Share its ID and outgoing edges while retaining the physical endpoints.
  const endpoint=(x,z,joint)=>joint?{...get(joint.x,joint.z),x,z,joint}:get(x,z)
  function edge(a,b,w){
    const dx=b.x-a.x,dz=b.z-a.z
    const l=Math.hypot(dx,dz)
    if(l<.043)return
    const e={a,b,w,l,C:dx/l,S:dz/l,angle:Math.atan2(dz,dx),k:w[0],seed:hash(a.id,b.id)}
    if(tracks.lines.length&&!usableLanes(e,tracks))return
    a.out.push(e);edges.push(e)
  }
  for(const c of cells){
    for(const [k,a,b] of c.n)if(k===3)signal.add(nodeId(a,b));else if(k===4&&!isTramStop(a,b))stops.push([a,b])
    for(const w of c.w){
      const k=w[0]
      if(w[2]&4&&!w.tube||k>3)continue
      const p=w[4]
      let a=endpoint(p[0],p[1],w.splitStart)
      for(let i=2;i<p.length;i+=2){
        const b=endpoint(p[i],p[i+1],i===p.length-2&&w.splitEnd)
        if(Math.hypot(x-b.x,z-b.z)<range+334){
          edge(a,b,w)
          if(!(w[2]&1))edge(b,a,w)
        }
        a=b
      }
    }
  }
  for(const e of edges){
    e.signal=signal.has(nodeId(e.b.x,e.b.z))&&e.k<4
    if(e.k<3){
      for(const [a,b] of stops){
        if(Math.abs(e.b.x-a)<12&&Math.abs(e.b.z-b)<12&&Math.hypot(e.b.x-a,e.b.z-b)<13.6){
          e.stop=true;break
        }
      }
    }
  }
  return {edges,nodes,signal,stops,tracks}
}
function nextEdge(e,r){
  let best=null,max=-Infinity
  for(const t of e.b.out){
    if(t.b===e.a)continue
    const straight=e.C*t.C+e.S*t.S
    if(straight<-.65)continue
    const score=straight*2.1+(t.w[3]&&t.w[3]===e.w[3]?1.05:0)+(t.k===e.k?.42:0)+r()*3.48
    if(score>max){best=t;max=score}
  }
  return best
}

export class RoadTraffic{
  constructor(){
    this.cars=[]
    this.x=-1e6;this.z=-1e6
    this.moving=new BodyGrid()
    this.rail=new Railway()
    this.gates=new BodyGrid()
    this.parked=new BodyGrid()
    this.peds=new BodyGrid()
    this.r=rand(172312)
    this.last=-999
    this.nextId=0
  }
  init(x,z,time,density=1){
    const jump=Math.hypot(this.x-x,this.z-z)>1200
    this.x=x;this.z=z;this.last=time
    this.graph=buildGraph(x,z,1390)
    const {edges,nodes}=this.graph
    this.cars=jump?[]:this.cars.filter(c=>{
      if(Math.hypot(c.x-x,c.z-z)>1350)return false
      const e=nodes.get(c.edge.a.id)?.out.find(p=>p.b.id===c.edge.b.id)
      if(!e)return false
      c.edge=e
      if(c.gate){
        c.via=c.via.map(d=>nodes.get(d.a.id)?.out.find(t=>t.b.id===d.b.id)||d)
        c.turn=c.via[0]||null
      }else c.turn=null
      return true
    })
    this.moving.clear()
    for(const car of this.cars)this.moving.put(car)
    this.rail.reserve(this.moving)
    let buses=this.cars.filter(c=>c.k===4).length
    const candidates=[]
    for(const e of edges){
      if(e.l<2.4)continue
      const d=Math.hypot(x-e.a.x,z-e.a.z)
      if(d>1320||d<845&&!jump&&this.cars.length>24)continue
      const r=rand(hash(e.seed,Math.floor(time*.25)))
      const spacing=(e.k===1?54:e.k===2?81:neighborhood(e.w)?589:154)/Math.max(.05,density)
      const caps=Math.max(1,(e.w[2]>>3)/2)
      const step=spacing/(e.k===1?Math.min(1.9,caps):1)
      for(let j=step*r();j<e.l;j+=step*(.82+r()*.46)){
        const v=r()
        const k=v<.032&&e.k<3?4:v<.103?3:v<.144&&e.k<3?11:v<.32?2:v<.61?1:0
        candidates.push([d*(.81+r()*.32)*(k===4?.72:1),e,j,k])
      }
    }
    const max=Math.floor(510*density)
    for(const [,e,j,k] of candidates.sort((a,b)=>a[0]-b[0])){
      if(this.cars.length>=max)break
      if(k===4&&buses>=19)continue
      const car=this.spawn(e,j,k)
      if(this.blocked(car,.82)||this.rail.approach.hits(car,.51)||reserved(this,car,car))continue
      if(this.graph.tracks.track(car.x,car.z,car.y,car.half+.52))continue
      if(Math.hypot(car.x-x,car.z-z)<147&&this.index&&drivingBlocked(this.index,car))continue
      this.moving.put(car)
      if(k===4)buses++
      this.cars.push(car)
    }
  }
  spawn(e,j,k){
    const r=this.r,num=k===4?.96:r(),speed=(.83+.24*r())*(k===4?9.21:neighborhood(e.w)?4.87:e.k===1?13.8:e.k===2?10.32:6.59)
    const off=edgeOffset(e,num)
    const x=e.a.x+e.C*j-e.S*off,z=e.a.z+e.S*j+e.C*off
    const tint=k===4?0xc12929:k===11||k===3&&r()<.702?0xe0dfd5:pick(paintColors,r)
    return body({edge:e,id:this.nextId++,j,k,x,z,a:e.angle,v:speed,cruise:speed,tint,num,off,offGoal:off,distance:0,steering:0,stopUntil:0,wait:0,stopNode:0,slow:false,dead:false,paused:false,y:roadY(e.w,x,z),pitch:0,turn:null})
  }
  blocked(car,pad=.085,skip=null){
    return (this.player&&touches(car,this.player,pad))||this.moving.hits(car,pad,skip)||this.parked.hits(car,pad)||this.peds.hits(car,pad+.16)
  }
  nearest(x,z,kind,max=500){
    let car=null,d=max
    for(const c of this.cars){
      if(kind!==null&&c.k!==kind)continue
      const l=Math.hypot(x-c.x,z-c.z)
      if(l<d){d=l;car=c}
    }
    return car
  }
  // Merge only if there is enough time to clear the lane before the
  // obstruction, a gap behind us, and enough visible road before a turn.
  pass(car,leader,travel,time,signal){
    const e=car.edge,n=e.w[2]>>3,one=e.w[2]&1,lanes=one?n:Math.floor(n*.5)
    if(car.k>3&&car.k!==11||lanes<2||signal||e.k>2||car.v<2.5||car.changeUntil>time||
      Math.abs(car.off-car.offGoal)>.12||travel<22||car.j<5)return
    const dx=leader.x-car.x,dz=leader.z-car.z
    const d=dx*e.C+dz*e.S-leader.half-car.half
    if(d<Math.max(8,car.v*.98)||d>36||Math.abs(leader.C*e.C+leader.S*e.S)<.86)return
    const w=e.w[1]/n
    const gap=14+car.v*.71
    for(const sign of [-1,1]){
      const offset=car.offGoal+w*sign
      if(offset< (one?-e.w[1]*.5+car.radius:car.radius)||offset>e.w[1]*.5-car.radius)continue
      if(e.lanes&&!e.lanes.some(v=>Math.abs(v-offset)<.23))continue
      const spot=offset-car.off
      const x=car.x-e.S*spot,z=car.z+e.C*spot
      const danger=b=>{
        if(b===car||Math.abs(b.y-car.y)>2.52)return false
        const a=b.x-x,c=b.z-z,u=a*e.C+c*e.S
        if(Math.abs(c*e.C-a*e.S)>car.radius+b.radius+.6)return false
        const room=Math.abs(u)-car.half-b.half
        return room<(u>=0?gap:7+Math.max(0,b.v-car.v)*2.4)
      }
      if(this.player&&danger(this.player)||this.moving.near(x,z,49,danger)||
         this.parked.near(x,z,32,danger)||this.peds.near(x,z,32,danger))continue
      const q=body({x,z,y:car.y,a:e.angle,k:car.k})
      if(this.index&&drivingBlocked(this.index,q))continue
      car.num=one?.5+offset/w/(n-1):offset/w/lanes
      car.offGoal=offset;car.changeUntil=time+5.74
      return
    }
  }
  // Reserve the player's space before seeding traffic or drawing parked cars.
  park(world,x,z,player){
    this.player=player
    // Static reservations cover the player's neighbourhood with a travel
    // margin. Rebuild on a tier swap, teleport or after moving a city block.
    if(world.parkingRevision!=null&&this.parkRevision===world.parkingRevision&&
       this.parkWorld===world&&(x-this.parkX)**2+(z-this.parkZ)**2<32**2)return
    this.parkX=x;this.parkZ=z;this.parkWorld=world;this.parkRevision=world.parkingRevision
    this.parked.clear()
    this.depot??=new Depot()
    this.depot.park(this.parked,x,z)
    for(const tile of world.items.values())if(tile.level<=1&&tile.parked){
      for(const p of tile.parked){
        const [u,v,a,k]=p
        if(Math.abs(x-u)>444||Math.abs(z-v)>444){p.hidden=false;p.reserved=false;continue}
        const q=p.body??=body({x:u,z:v,a,k,y:ground(u,v),v:0,parked:true})
        // A parked vehicle remains solid. Reconsider a suppressed parking slot
        // only outside the close view, never pop it in behind a pedestrian.
        if(p.hidden&&Math.hypot(x-u,z-v)<88)continue
        if(!p.reserved||p.hidden){
          p.hidden=!!(this.parked.hits(q,.13)||player&&touches(q,player,.04)||this.moving.hits(q,.04)||this.peds.hits(q,.01))
          p.reserved=!p.hidden
        }else if(this.parked.hits(q,.09))p.hidden=true
        if(!p.hidden)this.parked.put(q)
      }
    }
  }
  update(x,z,time,dt,density=1,player=null,index=null,view=null){
    this.player=player?.radius?player:player?body({...player,y:player.y??ground(player.x,player.z),a:player.a||0},12):null
    this.index=index
    if(density<=0){
      this.cars=[];this.moving.clear();this.gates.clear();this.density=0
      this.rail.update(this,x,z,dt,0)
      return
    }
    if(Math.hypot(x-this.x,z-this.z)>301||time-this.last>12||density!==this.density){
      if(density!==this.density){this.x=-1e6;this.density=density}
      // Reserve all visible track bodies before laying down new road traffic.
      this.moving.clear()
      for(const c of this.cars)this.moving.put(c)
      this.rail.reserve(this.moving)
      this.rail.update(this,x,z,0,density)
      this.init(x,z,time,density)
    }
    this.moving.clear()
    for(const c of this.cars)this.moving.put(c)
    this.rail.reserve(this.moving)
    this.rail.update(this,x,z,dt,density)
    this.moving.clear()
    this.rail.reserve(this.moving)
    this.gates.clear()
    for(const c of this.cars){
      this.moving.put(c)
      if(c.gate&&c.distance>=c.until&&!onRails(this.graph.tracks,c,.1))c.gate=c.via=null
      protect(this,c)
    }
    const elapsed=dt
    for(const car of this.cars){
      const e=car.edge,travel=e.l-car.j,half=car.half
      const dist=Math.hypot(x-car.x,z-car.z)
      if(dist>1540){car.dead=true;continue}
      // The broad phase above keeps every vehicle solid on every frame.
      // Stagger only distant or hidden drivers, never junction reservations
      // on the rails or the player neighbourhood. Bound the integration step.
      dt=elapsed
      if(view?.actor&&dt>0){
        if(!car.gate&&dist>132){
          const hidden=!view.actor(car.x,car.y+1,car.z,18)
          const interval=hidden?.128:dist>590?.064:0
          if(interval){
            const due=car.debt==null?interval*(car.id%13+1)/13:interval
            const accumulated=(car.debt||0)+dt
            if(accumulated<due&&accumulated+dt<=.15){car.debt=accumulated;continue}
          }
        }
        dt=Math.min(.15,dt+Math.max(0,car.debt||0));car.debt=0
      }
      if(!car.turn&&travel<35)car.turn=nextEdge(e,this.r)
      let speed=car.cruise,hard=Infinity,leader=null
      const signal=!car.gate&&e.signal&&phase(e.angle,time)!==2
      if(signal&&travel>half+.2&&travel<42+half){
        const gap=Math.max(0,travel-half-2.23)
        speed=Math.min(speed,Math.sqrt(gap*7.47))
        hard=gap
      }
      if(car.turn&&travel<22){
        const dot=e.C*car.turn.C+e.S*car.turn.S
        if(dot<.862)speed=Math.min(speed,Math.sqrt(9+Math.max(0,dot)*33+Math.max(0,travel-3)*6.8))
      }
      if(!car.gate&&car.k===4&&e.stop&&travel<half+8&&car.stopNode!==e.b.id&&car.stopUntil<time-11){
        car.stopNode=e.b.id;car.stopUntil=time+5.9
      }
      if(!car.gate&&car.stopUntil>time)speed=0
      // A safe following speed anticipates relative braking distance. The hard
      // separation test below is independent of frame rate and wait duration.
      const check=q=>{
        if(q===car||Math.abs(q.y-car.y)>2.5)return
        if(car.gate&&(q.edge&&!q.gate||!q.half))return
        const dx=q.x-car.x,dz=q.z-car.z,F=dx*car.C+dz*car.S
        if(F<.015||F>half+40)return
        const side=Math.abs(dz*car.C-dx*car.S),C=q.C*car.C+q.S*car.S,S=Math.abs(q.S*car.C-q.C*car.S)
        const walk=!q.half
        if(side>car.radius+q.radius*Math.abs(C)+q.half*S+(walk?.68:.16))return
        const gap=F-half-q.half*Math.abs(C)-q.radius*(walk?1:S)
        if(!walk&&Math.abs(C)<.58&&q.id!=null&&car.id<q.id&&(gap>1.8||car.wait>1.24&&q.wait>.8))return
        // At a merge the two envelopes can just touch while either vehicle
        // still has room to roll. Give the vehicle ahead priority. The swept
        // test below still guards every centimetre of actual movement.
        if(!walk&&q.edge&&q.wait>.74&&car.wait>.86&&car.id<q.id&&C>.5&&F<half+q.half-.65)return
        const next=walk?0:Math.max(0,(q.v||0)*C)
        // Leave the driver's car room to reverse out of a dead end or
        // straighten up. Don't push a queue through a crossing behind it.
        const following=q===this.player&&q.k===12&&C>.78&&!car.gate
        const space=Math.max(0,gap-(walk?1.58:following?4.45:1.32))
        if(following&&gap<9&&side<car.radius+q.radius+.1)hard=Math.min(hard,Math.max(0,gap-3.52))
        const safe=Math.max(0,Math.sqrt(4+next*next+space*9)-2)
        if(safe<speed){speed=safe;leader=!walk&&C>.86&&next<car.cruise*.52?q:null}
        if(gap<5&&side<car.radius+q.radius+.05)hard=Math.min(hard,Math.max(0,gap-.38))
      }
      if(this.player&&dist<72)check(this.player)
      if(dist<487){
        this.moving.near(car.x+car.C*15,car.z+car.S*15,27,check)
        if(dist<343){
          this.parked.near(car.x+car.C*12,car.z+car.S*12,17,check)
          this.peds.near(car.x+car.C*10,car.z+car.S*10,16,check)
        }
      }
      if(dist<427&&!car.gate){
        const crossing=this.graph.tracks.track(car.x,car.z,car.y,car.radius*.44)
        if(!crossing)this.rail.approach.near(car.x+car.C*10,car.z+car.S*10,22,q=>{
          if(Math.abs(q.y-car.y)>2.5||q.owner.wait>3.76)return
          const cos=q.C*car.C+q.S*car.S,sin=q.S*car.C-q.C*car.S
          if(Math.abs(sin)<.34)return
          const dx=q.x-car.x,dz=q.z-car.z
          const along=car.C*dx+car.S*dz,cross=car.C*dz-car.S*dx
          const t=-cross/sin
          if(Math.abs(t)>q.half+1.65)return
          const gap=along+t*cos-half-(q.radius+car.radius*Math.abs(cos))/Math.abs(sin)
          // Cars already committed to the crossing must leave it.
          if(gap<-.02)return
          const room=Math.max(0,gap-.69)
          speed=Math.min(speed,Math.sqrt(9.1*room))
          hard=Math.min(hard,room);leader=null
        })
      }
      if(!car.gate&&leader&&dist<244)this.pass(car,leader,travel,time,signal)
      if(!car.turn&&travel<35&&e.k<4){
        // A mapped dead end ends before the bumper reaches the terminal node.
        const room=Math.max(0,travel-half-.61)
        speed=Math.min(speed,Math.sqrt(room*6.4))
        hard=Math.min(hard,room)
      }
      car.wait=car.v<.19?car.wait+dt:0
      if(car.wait>38&&dist>164){car.dead=true;continue}
      car.slow=speed<car.v-.37||speed<.36
      car.v+=clamp(speed-car.v,-dt*6.7,dt*2.68)
      if(car.v*dt>hard)car.v=hard/(dt||1)
      if(car.checkGate>time){car.v=0;car.slow=true;continue}
      if(car.v<.006||dt===0)continue
      let seg=e,j=car.j+dt*car.v
      for(let i=0;j>seg.l&&i<12;i++){
        const next=seg===e?car.turn:car.via?.[i]||nextEdge(seg,this.r)
        if(!next){
          if(dist>68)car.dead=true
          else{j=seg.l;car.v=0;car.slow=true}
          break
        }
        j-=seg.l;seg=next
      }
      if(car.dead)continue
      const offGoal=seg===e?car.offGoal:edgeOffset(seg,car.num)
      const lateral=car.changeUntil>time?Math.min(1.93,.403+car.v*.215):3.84
      // Transfer the lateral displacement relative to the current lane
      // when its reference moves by half a carriageway at a median nose.
      const shift=seg!==e&&(seg.a.joint||e.b.joint)?offGoal-car.offGoal:0
      const prevOff=car.off+shift
      const off=prevOff+clamp((offGoal-prevOff)*Math.min(1,dt*3.4),-dt*lateral,dt*lateral)
      const destX=seg.a.x+seg.C*j-seg.S*off,destZ=seg.a.z+seg.S*j+seg.C*off
      // Smooth offset discontinuities at junctions, limit distance advanced,
      // and steer towards the actual path through the corner.
      const dx=destX-car.x,dz=destZ-car.z
      const t=Math.min(1-Math.exp(-dt*11.6),dt*(car.v*1.36+.27)/(Math.hypot(dx,dz)||1))
      const heading=seg.angle+(car.changeUntil>time?Math.atan2(off-prevOff,dt*(car.v+1.75))*.785:0)
      const turn=lerpAngle(car.a,heading,1-Math.exp(-dt*7.6))-car.a
      const test=car.trial??={k:car.k,half:car.half,radius:car.radius}
      const steps=dist<420?Math.max(1,Math.ceil((Math.hypot(dx,dz)*t+Math.abs(turn)*half)/.58)):1
      let hit=false
      for(let k=1;k<=steps;k++){
        const u=k/steps
        test.x=car.x+dx*t*u;test.z=car.z+dz*t*u;test.a=car.a+turn*u
        test.C=Math.cos(test.a);test.S=Math.sin(test.a)
        test.y=roadY(seg.w,test.x,test.z)+.017
        if(this.blocked(test,.084,car)||reserved(this,test,car)||index&&dist<128&&drivingBlocked(index,test)){hit=true;break}
      }
      if(!hit&&!car.gate&&onRails(this.graph.tracks,test,.62)){
        // Resolve a route once. Avoid changing turns while the car is on rails.
        hit=!enterGate(this,car,seg,j,off,time,s=>nextEdge(s,rand(hash(s.seed,car.id))),edgeOffset,phase)
        if(hit)car.checkGate=time+.147
      }
      if(hit){car.v=0;car.slow=true;continue}
      car.distance+=Math.hypot(test.x-car.x,test.z-car.z)
      car.steering+=(clamp(turn*2.65/(dt*Math.max(car.v,1)),-.44,.44)-car.steering)*(1-Math.exp(-dt*8))
      car.j=j;car.offGoal=offGoal;car.off=off
      if(seg!==e){
        if(car.via){
          const n=car.via.indexOf(seg)
          if(n>=0)car.via.splice(0,n+1)
        }
        car.edge=seg;car.turn=car.via?.[0]||null
      }
      Object.assign(car,test)
      if(dist<403){
        const d=1.86
        const elev=(roadY(seg.w,car.x+car.C*d,car.z+car.S*d)-roadY(seg.w,car.x-car.C*d,car.z-car.S*d))/(2*d)
        car.pitch+=(elev-car.pitch)*(1-Math.exp(-dt*9))
      }
    }
    this.cars=this.cars.filter(c=>!c.dead)
    if(this.cars.length<492*density){
      const edges=this.graph.edges
      for(let i=0;i<6&&edges.length;i++){
        const seg=pick(edges,this.r),d=Math.hypot(seg.a.x-x,seg.a.z-z)
        if(d<623||d>1324||seg.l<12)continue
        if(this.nearest(seg.a.x,seg.a.z,null,43))continue
        if(this.r()<.41){
          const c=this.spawn(seg,0,this.r()<.33?1:0)
          if(!this.blocked(c,.65)&&!this.graph.tracks.track(c.x,c.z,c.y,c.half+.52)){this.cars.push(c);this.moving.put(c)}
        }
        break
      }
    }
  }
}
