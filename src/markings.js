import {ground,roadY,foot,nearestRoad,clamp,T} from './geo'

// Each paint strip lies on the terrain mesh. Split it at the three families of
// grid edges so that a crest or a gutter never swallows a broken white line.
// The two UV coordinates are signed distance to the stripe and distance along it.
function split(p,axis,line){
  const left=[],right=[]
  let a=p.at(-1),u=a[axis]-line
  for(const b of p){
    const v=b[axis]-line
    if(u*v<0){
      const t=u/(u-v),c=a.map((x,i)=>x+t*(b[i]-x))
      left.push(c);right.push(c)
    }
    if(v<=0)left.push(b)
    if(v>=0)right.push(b)
    a=b;u=v
  }
  return [left,right]
}
function paint(m,p,x,z,code){
  for(const axis of [0,1]){
    const a=axis?z:x,b=a+T
    const w=p.map(q=>q[axis])
    if(Math.max(...w)<=a||Math.min(...w)>=b)return
    if(Math.min(...w)<a)p=split(p,axis,a)[1]
    if(Math.max(...w)>b)p=split(p,axis,b)[0]
    if(p.length<3)return
  }
  const emit=(poly,axis)=>{
    if(poly.length<3)return
    if(axis===3){
      const start=m.n,n=poly.length
      m.reserve(n,(n-2)*3)
      for(const [u,v,,l,t] of poly)m.vertex(u,ground(u,v)+.012,v,0,1,0,l,t,code,47)
      for(let j=2;j<n;j++){
        m.i[m.count++]=start;m.i[m.count++]=start+j-1;m.i[m.count++]=start+j
      }
      return
    }
    const w=poly.map(q=>q[axis])
    const max=Math.max(...w)
    for(let u=(Math.floor(Math.min(...w)/16)+1)*16;u<max-.00001;u+=16){
      const [a,b]=split(poly,axis,u)
      emit(a,axis+1);poly=b
      if(poly.length<3)return
    }
    emit(poly,axis+1)
  }
  emit(p,0)
}
function vertex(x,z,across,along){return [x,z,x+z,across,along]}
const code=(w,fade,cycle=0)=>Math.round(w*.5*255)*65536+Math.round(fade*255)*256+cycle
import {roadMouth} from './tunnel-plan'
import {lasva} from './boulevard'
export function lanePaint(m,c,ways,local,index){
  const {x,z}=c
  const crossing=[]
  for(const tile of local)for(const [k,u,v] of tile.n)if(k===2&&u>x-35&&u<x+T+35&&v>z-35&&v<z+T+35){
    const r=nearestRoad(u,v,10,w=>w[0]<=3,local)
    if(!r||r.w[5]>=0||r.w[6]||r.w.rise&&roadY(r.w,u,v)>ground(u,v)+.45||crossing.some(q=>Math.hypot(q.x-r.x,q.z-r.z)<4.8))continue
    crossing.push(r)
  }
  const overlap=(u,v,a,b,w)=>{
    if(crossing.some(r=>Math.abs((r.x-u)*a+(r.z-v)*b)<2.6&&Math.hypot(r.x-u,r.z-v)<r.w[1]*.56+1))return true
    return index?.at(u,v,.61,'roads',s=>{
      if(s.w===w||s.w[0]>3||s.w[5]>=0)return false
      if(Math.abs((s.X-s.x)*b-(s.Z-s.z)*a)<s.l*.29)return false
      return foot(u,v,s.x,s.z,s.X,s.Z)[2]<s.w[1]*.5+.41
    })
  }
  for(const k of [1,2,3,13])for(const w of ways[k]){
    if(k===3&&!lasva(w))continue
    const [,width,flags,name,p,,profile]=w
    const n=flags>>3,runway=k===13
    if(profile||!runway&&n<2&&k!==3)continue
    const yak=name==='Якутская улица',half=width*.5
    const specs=[]
    if(k===3)specs.push([.466,code(.108,.616,8),.36])
    else if(runway)specs.push([0,code(1,.98,28),.91])
    else for(let j=1;j<n;j++){
      if(!(flags&1)&&j===n*.5&&n>2){
        for(const t of [-.168,.168])specs.push([t,code(.134,.87),.167])
      }else specs.push([width*(j/n-.5),code(.154,yak?.225:.875,10),.43])
    }
    if(runway||width>6.5&&k===1&&!yak)for(const t of [-1,1])specs.push([t*(half-.385),code(runway?.61:.146,.747),.46])
    let station=0
    for(let j=2;j<p.length;j+=2){
      const A=p[j-2],B=p[j-1],U=p[j],V=p[j+1]
      const l=Math.hypot(U-A,V-B)
      if(l<.05)continue
      const a=(U-A)/l,b=(V-B)/l
      const edge=(i,side)=>{
        const k=i+2*side
        if(k<0||k>=p.length)return [-b,a]
        const u=(p[k]-p[i])*side,v=(p[k+1]-p[i+1])*side
        const h=Math.hypot(u,v)||1,t=Math.max(1.28,1+(u*a+v*b)/h)
        return [-(b+v/h)/t,(a+u/h)/t]
      }
      const [s,t]=edge(j-2,-1),[S,R]=edge(j,1)
      for(const [offset,style,r] of specs){
        const point=(f,q)=>{
          const w=offset+q,X=A+(U-A)*f+(s+(S-s)*f)*w,Z=B+(V-B)*f+(t+(R-t)*f)*w
          return vertex(X,Z,q,station+l*f)
        }
        const blocked=f=>{const [X,Z]=point(f,0);return !runway&&(roadMouth(X,Z,2.21)||!!overlap(X,Z,a,b,w))}
        const count=runway?1:Math.ceil(l/2.85)
        let from=0,prev=blocked(0)
        for(let i=1;i<=count;i++){
          const next=blocked(i/count)
          if(prev!==next){
            let left=(i-1)/count,right=i/count
            for(let k=0;k<5;k++){
              if(blocked((left+right)/2)===prev)left=(left+right)/2
              else right=(left+right)/2
            }
            const f=(left+right)/2
            if(!prev)paint(m,[point(from,-r),point(from,r),point(f,r),point(f,-r)],x,z,style)
            from=f;prev=next
          }
        }
        if(!prev)paint(m,[point(from,-r),point(from,r),point(1,r),point(1,-r)],x,z,style)
      }
      station+=l
    }
  }
  for(const r of crossing){
    const a=Math.cos(r.a),b=Math.sin(r.a),w=r.w[1],n=Math.max(1,Math.floor((w-.18)/1.017)),gap=(w-.24)/n
    for(let i=0;i<n;i++){
      const v=(i-(n-1)*.5)*gap
      const q=(u,l)=>vertex(r.x+a*u-b*(v+l),r.z+b*u+a*(v+l),l,u)
      paint(m,[q(-1.95,-.48),q(-1.95,.48),q(1.95,.48),q(1.95,-.48)],x,z,code(.536,.89))
    }
  }
}
