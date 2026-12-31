import {guard,footing} from './krasavinsky'
import {safetyRail,riverPier} from './kommunalny'
import {pierBlocked} from './rail-crossing'
import {sizes,widths} from './vehicles'
import {ground,clamp,foot} from './geo'
import {passageBlocked} from './crossings'

// Rectangles for vehicles, circles for people, shared by the traffic solver,
// walking, driving and placement. The two horizontal dimensions are in metres.
export function body(o,k=o.k){
  o.half=(sizes[k]||4.72)*.5+.065
  o.radius=(widths[k]||1.97)*.5+.034
  o.C=Math.cos(o.a);o.S=Math.sin(o.a)
  return o
}
export function personBody(x,y,z,r=.31){
  return {x,y,z,radius:r,half:0,C:1,S:0}
}
function circleBox(a,b,dx,dz,pad){
  const s=Math.max(0,Math.abs(dx*b.C+dz*b.S)-b.half)
  const t=Math.max(0,Math.abs(dz*b.C-dx*b.S)-b.radius)
  return s*s+t*t<(a.radius+pad)**2
}
// Separating axis test including oblique turns and vehicle overhangs.
export function touches(a,b,pad=.035){
  if(a===b||Math.abs(a.y-b.y)>2.52)return false
  const x=b.x-a.x,z=b.z-a.z
  const aa=a.half,bb=b.half,ar=a.radius,br=b.radius
  const lim=aa+bb+ar+br+pad
  if(x*x+z*z>lim*lim)return false
  if(!aa)return !bb?x*x+z*z<(ar+br+pad)**2:circleBox(a,b,x,z,pad)
  if(!bb)return circleBox(b,a,x,z,pad)
  const c=Math.abs(a.C*b.C+a.S*b.S),s=Math.abs(a.S*b.C-a.C*b.S)
  return Math.abs(x*a.C+z*a.S)<aa+bb*c+br*s+pad&&Math.abs(z*a.C-x*a.S)<ar+bb*s+br*c+pad&&
    Math.abs(x*b.C+z*b.S)<bb+aa*c+ar*s+pad&&Math.abs(z*b.C-x*b.S)<br+aa*s+ar*c+pad
}
const step=12,stride=8192,bin=(x,z)=>Math.floor(x/step)+Math.floor(z/step)*stride
export class BodyGrid{
  constructor(){this.map=new Map();this.spare=[];this.maxRadius=0}
  clear(){
    for(const arr of this.map.values()){arr.length=0;this.spare.push(arr)}
    this.map.clear();this.maxRadius=0
  }
  put(b){
    const id=bin(b.x,b.z)
    let arr=this.map.get(id)
    if(!arr){arr=this.spare.pop()||[];this.map.set(id,arr)}
    arr.push(b)
    this.maxRadius=Math.max(this.maxRadius,b.half+b.radius)
    return b
  }
  near(x,z,range,fn){
    if(!this.map.size)return null
    const X=Math.floor((x+range)/step),Z=Math.floor((z+range)/step)
    for(let j=Math.floor((z-range)/step);j<=Z;j++)for(let i=Math.floor((x-range)/step);i<=X;i++){
      const a=this.map.get(i+j*stride)
      if(a)for(const b of a)if(fn(b))return b
    }
    return null
  }
  hits(o,pad=.06,skip=null){
    return this.near(o.x,o.z,o.half+o.radius+this.maxRadius+pad+2,b=>b!==skip&&touches(o,b,pad))
  }
}
import {mooring} from './landing'
import {campusBarrier} from './campus-plan'
import {tunnelBarrier} from './tunnel-plan'
import {artworkWall} from './river-port-plan'
import {bankBarrier} from './north-bank-plan'
import {grandstand} from './stadium-plan'
import {riverWall} from './kama-steps'
import {squareObstacle} from './nevsky-plan'
import {entryBlocked} from './bravo-plan'
import {clubGate} from './zakam-plan'
export function wallAt(idx,x,z,r){
  if(clubGate(x,z,r))return false
  return campusBarrier(x,z,r)||artworkWall(x,z,r)||riverWall(x,z,r)||grandstand(x,z,r)||bankBarrier(x,z,r)||squareObstacle(x,z,r)||pierBlocked(x,z,r)||footing(x,z,r)||riverPier(x,z,r)||idx.at(x,z,r+.37,'walls',s=>{
    const gap=s.w[0]===17?.39:s.w[0]===9?.067:.155
    return foot(x,z,s.x,s.z,s.X,s.Z)[2]<r+gap
  })
}
export function drivingBlocked(idx,b){
  const {x,z,y,C,S,half:h,radius:w}=b
  // Overlapping circles cover the body, including the front/rear bumpers.
  const n=Math.max(2,Math.ceil((h-.41)*2/(w*1.14)))
  for(let i=0;i<=n;i++){
    const k=(h-.47)*(2*i/n-1),u=x+C*k,v=z+S*k
    if(tunnelBarrier(u,y,v,w)||guard(u,y,v,w)||safetyRail(u,y,v,w)||y-ground(u,v)<1.97&&(wallAt(idx,u,v,w)||passageBlocked(u,v,y,w)||idx.water(u,v)&&idx.surface(u,v,y)<ground(u,v)+.12))return true
    if(entryBlocked(u,v,w,true)||idx.house(u,v,w))return true
  }
  // Corners eliminate diagonal leaks at fences and building edges.
  for(let i of [-1,1])for(let j of [-1,1]){
    const u=x+C*(h-.09)*i-S*(w-.09)*j,v=z+S*(h-.09)*i+C*(w-.09)*j
    if(idx.house(u,v,.12)||y-ground(u,v)<1.95&&wallAt(idx,u,v,.14))return true
  }
  return false
}
// A road-level query must never catch a footbridge overhead.
export function roadSurface(idx,x,z,y){return idx.surface(x,z,y,true,false)}
export function walkBlocked(idx,x,z,y,r=.255){
  const low=y<ground(x,z)+1.18
  return mooring(x,z,r)||tunnelBarrier(x,y,z,r)||entryBlocked(x,z,r)||guard(x,y,z,r)||safetyRail(x,y,z,r)||idx.house(x,z,r)||low&&(wallAt(idx,x,z,r)||passageBlocked(x,z,y,r)||idx.water(x,z))
}
