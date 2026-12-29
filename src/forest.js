import {TAU} from './geo'
import {LEAF,BARK,tint} from './mesh'

// The roots, trunk, branches and crown all share one world-space origin. With
// a fixed azimuth the geometry matches in the main, reflection and shadow passes.
function bole(g,x,y,z,h,w,k,phase){
  const birch=k===1,pine=k===4
  const bark=birch?0xcac4b4:pine?0x93664c:k===3?0x71533b:0x74604b
  const radius=Math.max(.074,Math.min(h*.019,w*(birch?.014:pine?.017:.019))*(.9+.27*phase))
  const lean=(phase-.47)*w*.031
  const sides=6
  g.reserve(sides*4,sides*18)
  const base=g.n
  for(let j=0;j<sides;j++){
    const u=j/sides,angle=TAU*(phase+u),c=Math.cos(angle),s=Math.sin(angle)
    const flare=2.02+.68*Math.cos(angle*3+phase)
    for(let t=0;t<4;t++){
      const v=t===0?-.06:t===1?.036:t===2?.268:pine?.625:.49
      const r=radius*(t===0?flare:t===1?1.18:t===2?.91:.47)
      const color=t===0?tint(bark,.49):t===1&&birch?0x8a8073:bark
      g.vertex(x+lean*v+r*c,y+v*h,z-lean*.65*v+r*s,c,t<2?.23:.014,s,u,v*h,color,BARK)
      if(t===3)break
      const a=base+j*4+t,b=base+((j+1)%sides)*4+t
      g.i[g.count++]=a;g.i[g.count++]=a+1;g.i[g.count++]=b
      g.i[g.count++]=b;g.i[g.count++]=a+1;g.i[g.count++]=b+1
    }
  }
}
function cap(g,x,y,z,w,h,k,phase,col,material,near){
  // A broken contour with a rounded shoulder and uneven, drooping edges.
  const fir=k===3,brush=k>=6,pine=k===4
  const breadth=w*(fir?.825:pine?.769:brush?.816:.795)
  const edge=brush?.464:fir?.26:pine?.626:.607
  const tip=brush?.815:fir?.918:pine?.889:.887
  const n=near?9:5,base=g.n,rows=near?2:1
  g.reserve(n*rows+1,n*(near?9:3))
  g.vertex(x+.031*w*Math.cos(phase*17),y+tip*h,z+.041*w*Math.sin(phase*9),0,1,0,.5,.5,col,material)
  for(let row=0;row<rows;row++)for(let i=0;i<n;i++){
    const a=TAU*i/n,b=a+phase*TAU+(row?.12:0)
    const middle=near&&row===0
    const d=middle?.262:.5/Math.cos(Math.PI/n)
    const c=Math.cos(b),s=Math.sin(b)
    const ridge=Math.sin(3*a+phase*11)
    const radius=d*breadth*(1+.072*ridge+.057*Math.sin(7*b))
    const elevation=(middle?tip-(tip-edge)*(fir?.434:.163):edge+(near?0:.067))+.037*Math.sin(b*4+phase)+.024*ridge
    const u=middle?.244:d
    g.vertex(x+c*radius,y+elevation*h,z+s*radius,c,middle?1.49:.043,s,
      .5+u*Math.cos(a),.5+u*Math.sin(a),col,material)
    const p=base+1+i,q=base+1+(i+1)%n
    if(row===0){
      g.i[g.count++]=base;g.i[g.count++]=q;g.i[g.count++]=p
    }else{
      g.i[g.count++]=p;g.i[g.count++]=q;g.i[g.count++]=p+n
      g.i[g.count++]=q;g.i[g.count++]=q+n;g.i[g.count++]=p+n
    }
  }
}
export function plantGeometry(g,x,y,z,k,h,w,col,phase,level){
  const grass=k===18,brush=k===6||k===7,close=level===0,mat=LEAF+k
  // Use a single upright silhouette beyond the detailed rings. These cells
  // never pass beneath the player. Wind is the only motion in closer cells.
  if(level>=2){
    g.reserve(4,6);g.indices(g.n)
    for(let j=0;j<4;j++)g.vertex(x,y,z,w,h,phase,j===1||j===2?1:0,j<2?0:1,col,mat)
    return
  }
  const bark=close&&!grass&&!brush&&h>2.1
  const tag=mat+256*(1+Math.floor(phase*254))
  if(bark)bole(g,x,y,z,h,w,k,phase)
  const layers=grass||brush||!close?2:3
  const a=TAU*phase
  const limit=bark?(k===4?.31:k===3?.049:.153):0
  const axis=grass?y+.063:y
  g.reserve(layers*4,layers*6)
  for(let i=0;i<layers;i++){
    const theta=a+i*Math.PI/layers,c=Math.cos(theta),s=Math.sin(theta)
    const side=w*.5*(grass?.71:(i===0?1:.84+.14*phase))
    const lean=(.5-phase)*(i===0?.025:i===1?.113:-.13)*w
    const height=grass?h:h*(i===0?.927:.871+.089*phase)
    g.indices(g.n)
    for(let j=0;j<4;j++){
      const u=j===1||j===2?1:-1,v=j<2?limit:1
      const off=u*side*(grass&&j<2?.71:1)
      const x1=x+c*off-s*lean*v,z1=z+s*off+c*lean*v
      g.vertex(x1,axis+height*v,z1,c*u,1.85*v-.881,s*u,i===1?.5-u*.5:.5+u*.5,v,col,bark?tag+131072:tag)
    }
  }
  if(!grass)cap(g,x,y,z,w,h,k,phase,col,tag+65536,close)
}
