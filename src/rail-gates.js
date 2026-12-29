import {touches} from './contact'
import {roadY,clamp} from './geo'

// The tram reservation and its rails exist at their actual elevations.
// This is also used before an engine enters the streamed neighbourhood.
export function onRails(index,q,pad=0){
  const reach=q.half+q.radius+2.6+pad
  return index.at(q.x,q.z,reach,'roads',s=>{
    const C=(s.X-s.x)/s.l,S=(s.Z-s.z)/s.l
    const cos=Math.abs(C*q.C+S*q.S),sin=Math.abs(C*q.S-S*q.C)
    const x=q.x-s.x,z=q.z-s.z
    const width=(s.w[0]===7?2.12:1.476)+(pad+.225)*sin
    if(Math.abs(x*S-z*C)>width+sin*q.half+cos*q.radius)return false
    const d=x*C+z*S,end=q.half*cos+q.radius*sin+width
    if(d < -end||d>s.l+end)return false
    const k=clamp(d,0,s.l)
    return Math.abs(roadY(s.w,s.x+k*C,s.z+k*S)-q.y)<2.52
  })
}
export function reserved(t,q,car){
  return t.gates.near(q.x,q.z,q.half+q.radius+t.gates.maxRadius+.3,
    o=>o.car!==car&&touches(q,o,.13))
}
export function protect(t,car){
  if(!car.gate)return
  for(const q of car.gate){
    if(q.until>=car.distance)t.gates.put(q)
  }
}
// A crossing may extend across several tiny consecutive mapped edges,
// including signals on the far side. Commit to a path through both tracks
// only when that path AND enough road for the tail are clear.
export function enterGate(t,car,edge,d,off,time,choose,offset,phase){
  let s=edge,j=d,r=off,exit=0
  const path=[],boxes=[],tracks=t.graph.tracks
  const length=car.half*2,limit=30+length*1.8
  const step=1.62
  for(let along=0;along<limit;along+=step,j+=step){
    while(j>s.l){
      if(path.length>=20)return false
      j-=s.l
      s=s===car.edge?car.turn:choose(s)
      if(!s)return false
      path.push(s)
    }
    if(s.signal&&along<car.half+9&&phase(s.angle,time)!==2)return false
    r+=clamp(offset(s,car.num)-r,-.64,.64)
    const x=s.a.x+s.C*j-s.S*r,z=s.a.z+s.S*j+s.C*r
    const q={x,z,y:roadY(s.w,x,z),C:s.C,S:s.S,half:car.half,radius:car.radius,
      car,until:car.distance+along+3.8}
    if(t.blocked(q,.26,car)||reserved(t,q,car)||t.rail.approach.hits(q,.1))return false
    boxes.push(q)
    if(onRails(tracks,q,.32))exit=0
    else if((exit+=step)>=3.24){
      car.gate=boxes;car.via=path;car.until=car.distance+along
      protect(t,car)
      return true
    }
  }
  return false
}
