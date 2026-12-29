import {dz,dzPiers,dzPoint,dzLocal} from './rail-crossing'
import {ground,railBed,along,bridges,length,TAU} from './geo'
import {STONE,METAL,BRICK,WOOD,LIGHT,UP} from './mesh'

const steel=0x484b50,rust=0x763f35,granite=0x776f66,stone=0xb5ae9e,grit=0x746858
const inTile=(c,x,z)=>x>=c.x&&z>=c.z&&x<c.x+512&&z<c.z+512
function university(g,level){
  const Y=railBed(dz.x,dz.z),f=g.frame(dz.x,Y,dz.z,dz.a)
  // Rail datum at y=0. The lower flange of the through girders is at -1.84.
  f.box(0,-.185,0,51.17,.37,10.22,grit,8)
  for(const [x,w] of dzPiers){
    const [X,Z]=dzPoint(x,0),h=Y-ground(X,Z)-1.72
    f.box(x,-2.09-h*.5,0,w,h+.77,10.36,granite,STONE)
    f.box(x,-2.03,0,w+.31,.38,10.68,stone,STONE)
    f.box(x,-2.299,0,w+.14,.16,10.47,0x5c534b,STONE)
    if(!level)for(let j=1;j<h/.42;j++){
      const y=-2.32-.42*j
      for(const t of [-1,1]){
        f.box(x+t*w*.5,y,0,.022,.029,10.37,0x4a4845)
        f.box(x,y,5.181*t,w,.029,.031,0x58514e)
      }
    }
  }
  for(const s of [-1,1]){
    f.box(17.64*s,-.58,0,15.49,.51,10.13,0xa6a08f,STONE)
    f.box(23.54*s,-1.24,0,3.92,1.28,10.15,granite,STONE)
    f.box(14.56*s,-1.679,0,9.14,.27,10.01,0x858475,STONE)
    for(const t of [-1,1]){
      for(let i=0;i<2;i++)f.box((10.58+i*7.97)*s,-1.21,4.69*t,.59,1.27,.7,0xa0998d,STONE)
      f.box(17.72*s,-.17,5.07*t,15.26,.5,.29,stone,STONE)
      f.box(0,-1.71,4.69*t,20.81,.263,.45,rust,METAL)
      f.box(0,-.407,4.87*t,21.12,.293,.39,rust,METAL)
    }
    if(level<2){
      // Sloped, vegetated approach with a long retaining wall along the road.
      for(const t of [-1,1]){
        const a=f.point(18.4*s,-3.53,t*5.04),b=f.point(18.8*s,-7.06,t*24.7)
        const A=[a[0],ground(a[0],a[2])-.22,a[2]],B=[b[0],ground(b[0],b[2])-.22,b[2]]
        g.quad(A,B,b,a,0xb9b5a9,STONE)
        g.beam(a,b,.129,stone,STONE,5)
        g.quad(a,b,f.point(28*s,-5.43,t*18.6),f.point(25*s,-.38,t*5.1),0x73804b,6,UP)
      }
    }
  }
  for(const t of [-1,1]){
    f.box(0,.096,t*5.08,50.73,.16,.21,steel,METAL)
    if(level<2){
      for(const y of [.54,1.12])f.box(0,y,t*5.076,50.7,.053,.06,0x938a78,METAL)
      for(let i=0;i<=32;i++)f.box(-25.26+50.52*i/32,.6,t*5.075,.058,1.15,.06,0x776e63,METAL)
      for(let i=0;i<10;i++){
        const x=-10.02+i*2.004
        f.beam([x,-.45,4.75*t],[x+1.002,-1.66,4.75*t],.095,rust,METAL,4)
        f.beam([x+1.002,-1.66,4.75*t],[x+2.004,-.45,4.75*t],.095,rust,METAL,4)
        f.box(x,-1.04,4.76*t,.099,1.34,.112,rust,METAL)
      }
    }
  }
  for(let t=-1;t<2;t++)f.box(.03,-.96,t*3.77,20.93,1.16,.42,0x533832,METAL)
  if(!level)for(let j=0;j<=11;j++){
    f.box(-9.67+j*1.77,-1.493,0,.25,.32,9.57,rust,METAL)
    if(j%3===0)f.box(-9.67+j*1.77,-1.66,0,.27,.072,1.04,0xf4cf87,LIGHT)
  }
}
function kama(g,level){
  const b=bridges.find(b=>b[5]===26478036),p=b[4].map(n=>n/10)
  const l=length(p),[x,z,a]=along(p,l*.5),y=railBed(x,z)
  // Twin through-trusses on shared masonry piers, each with its own ties.
  const f=g.frame(x,y,z,a),w=l-8.95,A=0x6d8186,B=0x485a60
  const spans=[-w/2,...Array.from({length:9},(_,i)=>(i-4)*106.2),w/2]
  for(const [j,X] of spans.entries()){
    f.box(X,-y*.53,-4.95,4.91,y+4.44,18.48,0x938878,STONE)
    f.box(X,-1.97,-4.95,5.46,.82,18.88,0xc2bba9,STONE)
    f.box(X,-y+.46,-4.95,5.82,2.04,19.44,0x564d43,STONE)
    for(const k of [-1,1])f.cylinder(X,-y-1,-4.95+k*9.16,2.52,y-.74,0x8d8474,STONE,9,2.31)
    if(!j)continue
    const start=spans[j-1],span=X-start,mid=(start+X)/2,short=span<81
    for(const off of [0,-9.92]){
      f.box(mid,-.8,off,span,1.66,6.98,B,METAL)
      f.box(mid,-.19,off,span,.38,6.83,grit,8)
      for(const t of [-1,1]){
        const z=off+t*3.19
        f.box(mid,-.34,z,span,.714,.61,A,METAL)
        if(short)continue
        const h=13.3
        f.box(mid,h,z,span-16,.59,.5,A,METAL)
        for(let k=0;k<=12;k++){
          const x0=start+k*span/12
          if(k>0&&k<12&&level<3)f.box(x0,h*.5,z,.396,h,.436,A,METAL)
          if(k===12)continue
          const lo=k%2?h:0
          f.beam([x0,lo,z],[x0+span/12,h-lo,z],.37,A,METAL,4)
          if(level<2){
            f.beam([x0-.164,lo,z+.113],[x0+span/12-.164,h-lo,z+.113],.088,B,METAL,4)
            f.box(x0,.42,z,.074,1.39,.104,B,METAL)
            if(t>0&&k>0&&k<11){
              f.box(x0,h,off,.28,.28,6.61,B,METAL)
              f.beam([x0,h,off+(k%2?3:-3)],[x0+span/12,h,off+(k%2?-3:3)],.119,A,METAL,4)
            }
          }
        }
        if(level<2)f.box(mid,1.08,z,span,.1,.1,0xb4b7ac,METAL)
      }
    }
  }
  for(const [off,s] of [[0,-1],[-9.92,1]])f.box((w*.5+2.28)*s,-.8,off,4.63,1.66,6.98,B,METAL)
}
export function railLandmarks(c,g,level){
  if(inTile(c,dz.x,dz.z))university(g,level)
  if(inTile(c,-4651.5,-1653))kama(g,level)
}
