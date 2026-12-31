import {along,ground,length,closest,clamp} from '../src/geo.js'

// Intersect road centre lines in plan first. Proximity on its own would
// treat a motorway exit, a parallel lane or the end of a ramp as a crossing.
function intersections(p,q){
  const hits=[]
  let chain=0
  for(let i=2;i<p.length;i+=2){
    const x=p[i-2],z=p[i-1],dx=p[i]-x,dz=p[i+1]-z,l=Math.hypot(dx,dz)
    if(l<.01)continue
    for(let j=2;j<q.length;j+=2){
      const X=q[j-2],Z=q[j-1],u=q[j]-X,v=q[j+1]-Z,L=Math.hypot(u,v)
      const det=dx*v-dz*u
      if(L<.01||Math.abs(det)<.21*l*L)continue
      const a=((X-x)*v-(Z-z)*u)/det,b=((X-x)*dz-(Z-z)*dx)/det
      if(a<0||a>1||b<0||b>1)continue
      // A shared OSM node is a real, at-grade connection. This includes
      // T-junctions on long elevated ways that continue past the turn.
      if((a<.00001||a>.99999)&&(b<.00001||b>.99999))continue
      const d=chain+a*l
      if(d<.85||d>length(p)-.85)continue
      hits.push({d,sin:Math.abs(det)/(l*L),cos:Math.abs(dx*u+dz*v)/(l*L)})
    }
    chain+=l
  }
  return hits
}
export function roadCrossings(bi,p,half,local,tests){
  const l=length(p),[x,z]=along(p,l/2),crossings=[]
  for(const c of local)for(const r of c.w){
    if(r[0]>4||r[5]>=0||r[2]&4||closest(r[4],x,z)[2]>l*.5+4)continue
    for(const {d,sin,cos} of intersections(p,r[4])){
      const width=r[1]/2+.79,outer=half+.47
      const approach=(width+outer*cos)/sin+2
      const min=Math.max(0,d-approach),max=Math.min(l,d+approach)
      let top=-Infinity
      // Check both outside corners as well as the centre, including on
      // skew crossings where the width is not along the upper road axis.
      const n=Math.ceil((max-min)*1.5)
      for(let i=0;i<=n;i++)for(const side of [-outer,0,outer]){
        const q=min+(max-min)*i/n,[u,v]=along(p,q,side)
        const [U,V,g]=closest(r[4],u,v)
        if(g>width+.46)continue
        const h=Math.max(ground(u,v),ground(U,V))+6.56
        tests.push([bi,u,v,h,r,U,V])
        top=Math.max(top,h)
      }
      if(top!==-Infinity)crossings.push({min,max,top})
    }
  }
  return crossings
}

// Bound abrupt changes between neighbouring junctions. Walking paths that
// connect by stairs have their own, shorter run and a separate network.
export function easeCrests(ways){
  const queue=[]
  for(const {steps,k,b,info} of ways){
    if(k>4||!info&&!steps.some(q=>q.node.h>q.node.bed+.045))continue
    const start=steps[0].node.bed,end=steps.at(-1).node.bed,len=steps.at(-1).d
    for(const {node,d} of steps){
      if(b&&len>80){
        const t=clamp(d/len)
        // Retain the vertical arch over open water. The approach profiles
        // at a river crossing cannot be extrapolated over the whole river.
        const curve=len>750?4*t*(1-t)*((b[4][1]<-140000?40:23)-(start+end)*.5):0
        node.h=Math.max(node.h,start+(end-start)*t+.082+curve)
      }
      if(node.h>node.bed+.045)queue.push(node)
    }
  }
  for(let i=0;i<queue.length;i++){
    const n=queue[i]
    for(const [q,d] of n.next){
      const base=n.h-.069*d
      if(base>Math.max(q.h+.001,q.bed+.024)){
        q.h=base
        queue.push(q)
      }
    }
  }
}

// Synchronise a footpath and the adjacent deck even where they have different
// node spacing. The stored network stays independent for stairs and sidings.
export function linkWalks(ways){
  const grid=new Map(),cell=(x,z)=>Math.floor(x/16)+4096*Math.floor(z/16)
  for(const {k,steps,width} of ways){
    if(k>4)continue
    for(let j=1;j<steps.length;j++){
      const a=steps[j-1].node,b=steps[j].node
      if(a.h<a.bed+.08&&b.h<b.bed+.08)continue
      const key=cell(a.x,a.z)
      if(!grid.has(key))grid.set(key,[])
      grid.get(key).push({a,b,width})
    }
  }
  const seen=new Set()
  for(const {k,steps} of ways){
    if(k<=4)continue
    for(const {node:q} of steps){
      if(seen.has(q)||q.h<=q.bed+.05)continue
      seen.add(q)
      const key=cell(q.x,q.z)
      let best=4.3,h=q.h
      for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
        const list=grid.get(key+i+j*4096)
        if(!list)continue
        for(const {a,b,width} of list){
          const x=q.x-a.x,z=q.z-a.z,dx=b.x-a.x,dz=b.z-a.z
          const t=clamp((x*dx+z*dz)/(dx*dx+dz*dz))
          const gap=Math.hypot(x-t*dx,z-t*dz)-width/2
          if(gap>=best)continue
          const y=Math.max(a.h,a.bed)*(1-t)+Math.max(b.h,b.bed)*t
          if(Math.abs(y-q.h)>4.2)continue
          best=gap;h=y
        }
      }
      const t=clamp((4.3-best)/1.73)
      q.h+=t*t*(3-2*t)*(h-q.h)
    }
  }
}

// Karbysheva: the two short OSM stairways flanking the rail overpass
// connect the upper sidewalk to the lower paths. The distance along a link
// from the bridge cannot determine the height of the bottom landing.
export function landings(ways){
  const paths=new Map()
  for(const {k,p,steps} of ways){
    if(k===5&&p[0]>5200&&p[0]<5600&&p[1]<-12600&&p[1]>-12800)
      paths.set(Math.round(p[0]*10)+','+Math.round(p.at(-2)*10),steps)
  }
  const grade=(key,base,end)=>{
    const steps=paths.get(key),l=steps.at(-1).d
    for(const {node,d} of steps){
      const t=d/l
      node.h=Math.max(node.bed+.018,base*(1-t)+end*t)
    }
  }
  const south=paths.get('54985,54933'),north=paths.get('54622,54736')
  const y=south[0].node.bed+.018,z=north[0].node.bed+.018
  grade('54985,54933',y,south.at(-1).node.h)
  grade('54985,55047',y,ground(5504.7,-12711.6)+.018)
  grade('54622,54736',z,north.at(-1).node.h)
  for(const {node} of paths.get('53105,54622'))node.h=node.bed+.018
}
