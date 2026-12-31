// Course polylines have sparse corners. Round each bend within the width of
// the original track. Keep endpoints exact at junctions and cell boundaries.
export function roundCourse(p){
  const q=p.slice(0,2)
  for(let i=2;i<p.length-2;i+=2){
    const x=p[i],z=p[i+1],a=p[i-2]-x,b=p[i-1]-z,c=p[i+2]-x,d=p[i+3]-z
    const l=Math.hypot(a,b),r=Math.hypot(c,d)
    if(!l||!r)continue
    const angle=Math.acos(Math.max(-1,Math.min(1,-(a*c+b*d)/(l*r))))
    if(angle<.11){q.push(x,z);continue}
    const run=Math.min(l*.45,r*.45,8.2,6.4/Math.sin(angle*.5))
    const n=Math.max(3,Math.ceil(angle*3.2))
    for(let j=0;j<=n;j++){
      const t=j/n,u=(1-t)**2*run/l,v=t*t*run/r
      q.push(x+u*a+v*c,z+u*b+v*d)
    }
  }
  q.push(...p.slice(-2))
  return q
}

// Two karting clubs are tagged leisure=pitch. Suppress football goals and
// field lines, including where the perimeter is split by a tile seam.
export function courseArea(s){
  const x=s[2][0],z=s[2][1]
  if(s[0]===4&&x>=-12617&&x<=-9608&&z>=-40615&&z<=-37608||
     s[0]===6&&x>=-61699&&x<=-59156&&z>=21208&&z<=23418||
     s[0]===4&&x>=-60048&&x<=-59361&&z>=22788&&z<=23418)s[0]=18
}

// Approximate low rollers and table tops on the longer straights. Shared by
// the fine terrain mesh, wheel contacts, walking and the flight ground floor.
const features=[
  [-10445,-4546.9,.595,13,1.54],
  [-10453,-4647.2,.446,17,2.14],
  [-10349.3,-4593,1.419,14,1.37],
  [-10331.6,-4580.8,1.406,10,.92],
  [-10265.2,-4611.9,-1.076,10,1.08],
  [-10216.9,-4727,-1.533,16,1.91],
  [-10288,-4684.6,-1.38,11,1.19],
  [-10303,-4660.4,-.421,13,1.45],
  [-10393,-4528.5,-.26,9,.93],
  [-10370,-4613.4,.098,10,.79]
].map(([x,z,a,r,h])=>({x,z,c:Math.cos(a),s:Math.sin(a),r,h}))
const smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t)
export const courseTile=c=>(c.x===-10752||c.x===-10240)&&(c.z===-5120||c.z===-4608)
export const refineCourse=(x,z)=>features.some(f=>Math.abs(x-f.x)<f.r+13&&Math.abs(z-f.z)<f.r+13)
export function courseGrade(x,z,y){
  for(const f of features){
    const a=x-f.x,b=z-f.z
    if(Math.abs(a)>f.r+8||Math.abs(b)>f.r+8)continue
    const u=Math.abs(f.c*a+f.s*b),v=Math.abs(f.c*b-f.s*a)
    if(u<f.r&&v<7.35)y+=f.h*smooth((1-u/f.r)*1.24)*smooth((7.35-v)/4.57)
  }
  return y
}

function groove(p,offset){
  const q=[]
  for(let i=0;i<p.length;i+=2){
    const j=Math.max(i-2,0),k=Math.min(i+2,p.length-2)
    const x=p[k]-p[j],z=p[k+1]-p[j],r=offset/(Math.hypot(x,z)||1)
    q.push(p[i]-r*z,p[i+1]+r*x)
  }
  return q
}

export function raceSurface(ctx,occ,level,types,stroke){
  // Each pass spans the whole circuit so joins don't show caps at the splits.
  for(const kind of [18,19]){
    const ways=types[kind],dirt=kind===19
    if(!ways.length)continue
    for(const [,width,,,p] of ways){
      stroke(occ,p,width+5.1,'#fff')
      stroke(ctx,p,width+(dirt?3.34:1),dirt?'#270085':'#960e0b')
    }
    for(const [,width,,,p] of ways)stroke(ctx,p,width+.88,dirt?'#5100ec':'#d40008')
    for(const [,width,,,p] of ways)stroke(ctx,p,width-.52,dirt?'#1600fa':'#fa0005')
    if(level>1)continue
    for(const [,width,,,p] of ways){
      if(dirt){
        for(const [off,w] of [[-2.24,.47],[-.84,.83],[.31,.34],[1.72,.58]]){
          stroke(ctx,groove(p,off),w,'#7500b6')
          if(level===0)stroke(ctx,groove(p,off+.018),w*.36,'#930083')
        }
      }else if(level===0){
        for(const side of [-1,1])stroke(ctx,groove(p,side*(width/2-.28)),.295,'#bdbab4')
      }
    }
  }
}

// The city colour raster averages the infield with the racing surface. A
// per-vertex grass fraction restores mottled turf between the packed strips.
export function trackTurf(x,z){
  let a=0
  if(x> -10555&&x< -10164&&z> -4840&&z< -4500){
    a=1-((x+10348)/183)**2-((z+4621)/105)**2
    a=Math.max(a,1-((x+10246)/78)**2-((z+4691)/133)**2)
  }else if(x> -1310&&x< -938&&z> -4101&&z< -3695){
    a=1-Math.max(Math.abs(x+1112)/166,Math.abs(z+3910)/159)
  }else if(x> -6190&&x< -5900&&z>2095&&z<2361){
    a=1-((x+6040)/137)**2-((z-2229)/127)**2
  }
  return a<=0?0:Math.round(Math.min(1,a*7)*(113+25*Math.sin(x*.11+z*.08)))
}
