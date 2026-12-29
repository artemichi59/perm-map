import {METAL,GLASS,LIGHT,UP} from './mesh'
import {LED,RAILGLASS,TRAMGLASS,DOOR,DOORGLASS} from './rail-spec'
import {TAU} from './geo'
import {print} from './paint'

export const dark=0x171d24,gasket=0x13181c,white=0xf1eee7,ivory=0xe0dcd1,silver=0xb5b8b8,
  grey=0x676d75,truck=0x36363b,steel=0x686866,red=0xcc2426,orange=0xe76b23,
  graphite=0x353b40,yellow=0xffbf28,roof=0xe9e9e4,amber=0xffaa39,head=0xfff5db,tail=0xf8392b,
  glass=0x203442,lit=55,stop=56
export const both=[-1,1]
export const endFrame=(f,x)=>f.frame(x,0,0,-Math.sign(x)*Math.PI/2)
export const sideFrame=(f,w,s)=>f.frame(0,0,s*w,s===1?0:Math.PI)
export function rounded(f,x,y,z,w,h,r,c,m=0){
  const a=x-w/2,b=x+w/2,d=y-h/2,t=y+h/2
  r=Math.min(r,w/2,h/2)
  f.face(x,y,z,w-r*2,h,c,m)
  for(const s of [-1,1]){
    const u=s>0?b:a,q=u-s*r
    f.face(u-s*r*.5,y,z,r,h-2*r,c,m)
    f.tri([q,d,z],[u,d+r,z],[q,d+r,z],c,m)
    f.tri([q,t,z],[u,t-r,z],[q,t-r,z],c,m)
  }
}
export function sideGlass(f,x,y,z,w,h,seed=0,classic=false,q=0){
  rounded(f,x,y,z,w,h,.085,gasket)
  f.face(x,y,z+.008,w-.097,h-.102,glass,(classic?TRAMGLASS:RAILGLASS)+seed*256)
  if(!q){
    f.box(x,y-h*.5+.023,z,w-.119,.033,.038,classic?silver:grey,METAL)
    if(classic){
      f.box(x,y+h*.197,z+.017,w-.067,.047,.035,silver,METAL)
      f.box(x+.1*w,y+h*.343,z+.016,.032,h*.246,.028,silver,METAL)
    }
  }
}
// Recessed sliding doors. Their leaves move in the same local coordinates as
// the exterior. The recess and yellow step remain attached to the carbody.
export function doors(f,x,side,y1,y2,modern,q){
  const h=y2-y1,y=(y2+y1)*.5
  f.box(x,y,.034,1.53,h,.09,dark)
  f.face(x,y,.084,1.37,h-.095,0x2a3238,RAILGLASS+3*256)
  for(const j of both){
    const k=256*((j*side>0?1:0)+(side>0?2:0))
    const u=x+j*.349
    f.box(u,y,.108,.674,h-.033,.032,modern?gasket:orange,DOOR+k)
    f.face(u,modern?y+.029:y+.341,.128,.567,modern?h-.25:h*.573,glass,DOORGLASS+k)
    if(!modern)f.box(u,y+.379,.131,.602,.035,.028,steel,DOOR+k)
    if(!q){
      f.box(x+j*.017,y,.127,.029,h-.033,.043,0x3a3433,DOOR+k)
      f.box(x+j*.718,y,.121,.047,h,.076,modern?dark:0xbc551d,METAL)
    }
  }
  f.box(x,y1-.01,.113,1.46,.058,.136,yellow,METAL)
  if(!q)f.box(x+.82,y+.029,.106,.075,.091,.067,yellow,LIGHT)
}
// Rail wheels run inside the skirts on 1,520 mm track, not at the
// outboard faces like road tires. Two axles, brake discs and springs per bogie.
export function bogie(f,x,big,q){
  const R=big?.465:.344,delta=big?1.18:.91
  if(q>=2){f.box(x,.404,0,delta*2+.58,.67,1.97,truck);return}
  f.box(x,R+.07,0,delta*2+.45,.395,1.374,truck)
  for(const j of both){
    const X=x+j*delta
    if(!q)f.beam([X,R,-.87],[X,R,.87],.108,0x292d31,METAL,8)
    for(const s of both){
      const a=(z,r,d,c,n=12)=>f.beam([X,R,s*z],[X,R,s*(z+d)],r,c,METAL,n)
      a(.662,R,.193,0x565350,q?9:16)
      if(!q)a(.675,R+.022,.04,steel,14)
      a(.836,R*.84,.052,0x25272b)
      const g=f.frame(X,R,s*.901,s===1?0:Math.PI)
      g.sphere(0,0,0,R*.64,R*.64,.054,0x373839,METAL,q?6:10,4)
      g.box(0,.046,.098,.283,.28,.184,0x24272a,METAL)
      g.sphere(0,.039,.204,.112,.112,.047,0x736959,METAL,8,4)
    }
  }
  for(const s of both){
    f.box(x,R+.18,s*.962,delta*2+.27,.124,.16,0x3c3938,METAL)
    if(!q){
      f.box(x,R*.916,s*.984,1.14,.136,.136,0x26292c,METAL)
      for(const u of both)for(let i=0;i<4;i++)f.cylinder(x+.378*u,R*.776+i*.062,s*.994,.105,.043,steel,METAL,7)
    }
  }
}
export function pantograph(f,x,y,double,q,paint=0xa24b2f){
  const h=6.014
  f.box(x,y+.036,0,2.49,.117,1.561,grey,METAL)
  for(const s of both)for(const j of both){
    f.cylinder(x+j*.739,y+.11,s*.538,.11,.195,0x563f36,METAL,7)
    if(!q)f.cylinder(x+j*.739,y+.226,s*.538,.14,.047,0x876152,METAL,7)
  }
  f.box(x,y+.32,0,1.865,.083,1.254,graphite,METAL)
  const mid=(y+h)*.5+.073
  for(const j of double?both:[-1]){
    const k=x+j*(double?1.236:1.09),md=x-j*(double?.54:.937)
    for(const s of both){
      const a=[md,y+.363,s*.387],b=[k,mid,s*.489],c=[x,h-.146,s*.62]
      f.beam(a,b,double?.043:.064,paint,METAL,7)
      f.beam(b,c,.035,paint,METAL,6)
      if(!q){
        f.beam([k,mid,s*.489],[x,h-.146,-s*.62],.018,paint,METAL,4)
        f.sphere(...b,.077,.077,.071,steel,METAL,6,4)
      }
    }
    f.box(k,mid,0,.08,.09,1.124,paint,METAL)
  }
  f.box(x,h-.151,0,.188,.067,1.5,paint,METAL)
  for(const u of both){
    f.box(x+.11*u,h-.025,0,.077,.049,1.61,0x1d2026,METAL)
    for(const s of both)f.beam([x+.11*u,h-.037,s*.78],[x+.11*u,h-.167,s*1.054],.031,0x1c1f25,METAL)
  }
}
export function mirror(f,s,w,h,paint){
  const bar=(x,y,z,u,v,k,r)=>f.beam([x*s,y,z],[u*s,v,k],r,paint,METAL,5)
  bar(w-.142,h+.537,-.31,w+.366,h+.545,-.115,.027)
  bar(w+.366,h+.545,-.115,w+.483,h+.343,.123,.023)
  bar(w+.483,h+.343,.123,w+.483,h+.014,.136,.026)
  f.box((w+.483)*s,h,.129,.236,.49,.156,gasket,METAL)
  f.box((w+.483)*s,h,.035,.201,.422,.048,silver,GLASS)
}
export function disc(f,x,y,z,r,col,m=METAL,n=12){
  // Build the lens along local Z. Axis-aligned ellipsoids turn edge-on
  // at the cab and can completely hide a recessed light behind its rim.
  const point=i=>[x+Math.cos(i*TAU/n)*r,y+Math.sin(i*TAU/n)*r,z]
  for(let i=0;i<n;i++){
    const a=point(i),b=point(i+1)
    f.tri(a,b,[x,y,z+r*.115],col,m)
    f.quad(a,[a[0],a[1],z-r*.36],[b[0],b[1],z-r*.36],b,col,m)
  }
}
export function wipers(f,w,y,z,tilt=0){
  for(const s of both){
    const x=w*s
    f.beam([x,y,z],[x-.335,y+.55,z-.55*tilt],.017,dark,METAL,4)
    f.beam([x-.034,y+.184,z+.02-.184*tilt],[x-.614,y+.927,z+.02-.927*tilt],.021,gasket,METAL,4)
  }
}
export function number(f,text,x,y,z,width,height,c){
  // A dark keyline prevents light lettering merging into sky reflections.
  print(f,x+.007,y-.012,z,text,height,width,0x303138)
  print(f,x,y,z+.003,text,height,width,c)
}
export function ac(f,x,y,w,d,q){
  f.box(x,y+.119,0,w,.239,d,0x9e9fa3,METAL)
  f.box(x,y+.248,0,w-.052,.041,d-.045,0xcacbc7,METAL)
  for(const j of both){
    f.box(x,y+.128,(d*.5+.012)*j,w*.88,.12,.031,0x4c5457,METAL)
    if(q)continue
    f.cylinder(x+j*w*.232,y+.277,0,Math.min(w*.194,d*.38),.033,0x40474c,METAL,12)
    for(let k=-3;k<=3;k++)f.box(x+j*w*.232+k*.106,y+.32,0,.019,.021,Math.min(w*.391,d*.739),silver,METAL)
  }
}
