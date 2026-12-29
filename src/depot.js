import sidings from './sidings'
import {stock,railColors,deckHeight} from './rail-spec'
import {nearby,roadY,hash,nearestRoad} from './geo'

// The layout is stable across sessions. Only the nearby yards need bodies.
// A parked consist has no departures, boarding prompts, lighting or driver.
const radius=1450,cache=new Map()
export function stockOnTrack(row){
  if(cache.has(row))return cache.get(row)
  const [id,x,z,X,Z,tags]=row
  const length=Math.hypot(X-x,Z-z),dx=(X-x)/length,dz=(Z-z)/length
  const train=!['452','061','5865'].includes(tags[0])
  const gap=train?(tags[0]==='express'?.46:.86):.8
  const local=nearby((X+x)*.5,(Z+z)*.5,length/2+250)
  const contact=t=>{
    const q=nearestRoad(x+t*dx,z+t*dz,.88,w=>w[0]===(train?7:8),local)
    return [q.x,roadY(q.w,q.x,q.z),q.z]
  }
  const parts=[]
  let d=0
  for(const tag of tags){
    const [l,w,b]=stock[tag],m=d+l/2
    const [u,y0,v]=contact(m-b/2),[U,y1,V]=contact(m+b/2)
    const a=Math.atan2(V-v,U-u),C=Math.cos(a),S=Math.sin(a)
    const y=(y0+y1)*.5+deckHeight,pitch=Math.atan2(y1-y0,b)
    parts.push({x:(u+U)*.5,z:(v+V)*.5,a,C,S,y,pitch,k:train?6:5,tag,half:l*.5+.05,radius:w*.5+.035,
      tint:railColors[hash(id,parts.length)%railColors.length],v:0,parked:true})
    d+=l+gap
  }
  const r={train,parts,linked:tags[0]==='express'||tags[0]==='5865'}
  cache.set(row,r)
  return r
}
export class Depot{
  constructor(){this.near=[];this.x=-1e6;this.z=0}
  park(grid,x,z){
    if((this.x-x)**2+(this.z-z)**2>90**2){
      this.x=x;this.z=z;this.near.length=0
      for(const row of sidings){
        const [,a,b,c,d]=row
        if(Math.abs(x-(a+c)*.5)>radius+235||Math.abs(z-(b+d)*.5)>radius+235)continue
        this.near.push(stockOnTrack(row))
      }
    }
    for(const r of this.near)for(const u of r.parts){
      if(Math.abs(x-u.x)<420&&Math.abs(z-u.z)<420)grid.put(u)
    }
  }
}
