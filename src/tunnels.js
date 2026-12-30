import {roadTube,railTube,axisOffset} from './tunnel-plan'
import {STONE,METAL,BALLAST,UP} from './mesh'
import {each} from './architecture'
import {ground,TAU} from './geo'

const lining=83,stonework=84,lamp=85
const zinc=0x9099a1,chalk=0xe5e4e1,dark=0x474949,limestone=0xb3a68c

// Flat concrete portals and central pier at Вишерская. The two one-way
// roads continue under the yard, with separated walkways on the outside.
function keepRight(f){
  f.cylinder(0,.06,1.04,.591,.934,0xd0a024,METAL,12,.467)
  f.box(0,.6,1.53,.716,.68,.119,0xf7b425,METAL)
  const point=(a,d)=>[Math.cos(a)*d,.64+Math.sin(a)*d,1.607]
  for(let i=0;i<16;i++)f.tri([0,.64,1.607],point(i*TAU/16,.329),point((i+1)*TAU/16,.329),0x1e599e,METAL)
  f.beam([-.156,.79,1.624],[.123,.52,1.624],.042,0xffffff,METAL,4)
  f.tri([.157,.48,1.639],[-.083,.48,1.639],[.157,.72,1.639],0xffffff,METAL)
}
function roadPortal(f,level){
  f.box(0,6.115,-.047,25.79,1.737,3.92,chalk,STONE)
  f.box(0,7.036,-1.846,25.9,.574,2.81,0xaba997,STONE)
  f.box(0,6.929,.155,26.02,.185,4.11,0xc9c8c2,STONE)
  f.box(0,2.364,.292,2.493,5.887,1.364,chalk,STONE)
  f.box(0,4.815,.38,2.895,.962,1.35,chalk,STONE)
  for(const s of [-1,1]){
    const x=11.71*s
    // Sloping wing walls and pebble fill along the railway embankment.
    f.box(x+.62*s,2.38,.396,1.27,6.195,2.964,chalk,STONE)
    for(const d of [0,1.18]){
      const X=x+d*s
      f.quad([X,-.34,1.11],[X,-.34,11.04],[X,.425,11.04],[X,6.57,1.11],0xd6d5d2,STONE)
    }
    f.quad([x,6.57,1.11],[x+1.18*s,6.57,1.11],[x+1.18*s,.425,11.04],[x,.425,11.04],0xeae9e7,STONE)
    f.quad([x,.425,11.04],[x+1.18*s,.425,11.04],[x+1.18*s,-.35,11.04],[x,-.35,11.04],0xbcbcb6,STONE)
    if(!level){
      f.beam([x+s*.14,6.64,1.13],[x+s*.14,.51,10.93],.078,0xebedf1,METAL,5)
      f.box(s*5.28,5.134,1.91,5.61,.113,.069,0xd9dde1,METAL)
    }
  }
  if(!level)keepRight(f)
}
function streetTunnel(g,level){
  const t=roadTube,L=t.L,h=t.roof,mid=L/2
  const f=g.frame(t.x,t.base,t.z,t.a)
  f.box(mid,-.279,0,L+4.57,.566,24.2,0x414043,lining)
  f.box(mid,h+.498,0,L+.31,.996,24.91,0x808287,lining)
  f.box(mid,h/2-.08,0,L+.05,h+.35,2.42,0xa6a6a0,lining)
  for(const s of [-1,1]){
    f.box(mid,h/2-.08,s*12.36,L+.04,h+.3,1.31,0xb6b7b4,lining)
    f.box(mid,.054,s*10.48,L+4.6,.192,2.49,0xaaa9a4,lining)
    f.box(mid,.105,s*1.46,L+3.9,.23,.541,0xb0aba2,lining)
    for(const v of [1.86,9.04])f.plane(mid,.014,s*v,L+4,.116,0xf6cb64,lining)
    for(let u=3;u<L;u+=8)f.plane(u,.015,s*5.44,3,.135,0xe2ddd0,lining)
    for(const y of [.36,1.178])f.box(mid,y,s*9.29,L+16,.068,.066,zinc,METAL)
    each(level?26:61,L+16,u=>f.box(mid+u,.612,s*9.29,.078,1.188,.076,zinc,METAL))
    if(level===0){
      each(272,L+16,u=>f.box(mid+u,.766,s*9.29,.029,.802,.026,zinc,METAL))
      f.box(mid,3.96,s*11.61,L,.091,.091,0x57534f,METAL)
      f.box(mid,.871,s*1.239,L,.118,.036,0xefc573,lining)
      for(const v of [2.85,8.53]){
        f.box(mid,h-.033,v*s,L,.095,.13,0x505457,METAL)
        each(14,L-4.95,u=>f.box(mid+u,h-.118,v*s,1.39,.084,.251,0xfff6dd,lamp))
      }
    }
  }
  roadPortal(f.frame(0,0,0,Math.PI/2),level)
  roadPortal(f.frame(L,0,0,-Math.PI/2),level)
}

const spring=4.72,rise=2.36,span=5
const arc=(a,r=0,z=0)=>[(span+r)*Math.cos(a),spring+(rise+r)*Math.sin(a),z]
function facade(f,level){
  const n=level?12:24
  for(let i=0;i<n;i++){
    const a=i*Math.PI/n,b=(i+1)*Math.PI/n
    const A=arc(a,0,.763),B=arc(b,0,.763)
    f.quad(A,B,[B[0],7.981,.763],[A[0],7.981,.763],limestone,stonework)
    f.quad(A,B,arc(b,0,-2.36),arc(a,0,-2.36),0x67645c,STONE)
    f.quad([A[0],7.981,.763],[B[0],7.981,.763],[B[0],7.981,-2.37],[A[0],7.981,-2.37],0xabb09c,STONE)
    if(!level){
      const key=i===n/2-1||i===n/2
      const k=key?.63:.471
      f.quad(arc(a+.003,0,.854),arc(b-.003,0,.854),arc(b-.003,k,.854),arc(a+.003,k,.854),key?0xcbc2aa:i%2?0xa2937d:0xb2a58f,STONE)
    }
  }
  for(const s of [-1,1]){
    f.box(6.49*s,3.725,-.743,2.99,8.38,3.261,limestone,stonework)
    f.box(5.28*s,2.28,.884,.564,4.99,.215,0xb4a790,STONE)
    f.box(5.34*s,spring,.902,.682,.255,.31,0xbab5aa,STONE)
    f.box(7.63*s,3.62,.826,.66,8.03,.371,limestone,stonework)
    f.box(7.63*s,7.677,.893,.835,.361,.457,0xb9b1a1,STONE)
  }
  f.box(0,8.061,-.547,16.09,.206,3.4,0xa89e8e,STONE)
  if(!level){
    each(13,15.72,x=>f.box(x,8.665,.652,.062,1.072,.063,dark,METAL))
    for(const h of [8.357,9.156])f.box(0,h,.653,15.87,.071,.069,dark,METAL)
    each(79,15.71,x=>f.box(x,8.738,.656,.022,.78,.022,dark,METAL))
  }
}
function railCut(g,t,end,s,level){
  const L=end?78:95,step=level?4:2
  let prev
  for(let i=0;i<L+step;i+=step){
    const u=end?t.L+i:-i,offset=axisOffset(t,u)
    const [x,z]=t.point(u,s*5.22+offset),[X,Z]=t.point(u,s*7.69+offset)
    const floor=ground(x,z),outer=ground(X,Z)
    const k=Math.min(1,(L-i)/17)
    const h=Math.max(floor+.05,floor+(outer-floor)*k+.081)
    const p=[x,floor-.274,z],q=[x,h,z],back=[X,outer-.162,Z]
    if(prev){
      g.quad(prev.p,prev.q,q,p,limestone,stonework)
      g.quad(prev.q,q,back,prev.back,0x91896f,STONE,UP)
      if(!level){
        g.beam(prev.q,q,.128,0x867e6d,STONE,5)
        if(i%4===0||i>=L)g.cylinder(x,h,z,.045,1.075,dark,METAL,5)
        for(const v of [.297,1.074])g.beam([prev.q[0],prev.q[1]+v,prev.q[2]],[x,h+v,z],.031,dark,METAL,4)
      }
    }
    prev={p,q,back}
  }
}
// The live line is drawn by track(). Keep the old second track visibly
// separate and end it at a buffer before the tracks converge.
function siding(g,t,end,level){
  const L=end?86:74,step=level?4:2
  let prev
  for(let i=0;i<L+step;i+=step){
    const d=Math.min(i,L),u=end?t.L+d:-d,v=axisOffset(t,u)-1.89
    const [x,z]=t.point(u,i?v:-3.76)
    const y=i?ground(x,z):t.base
    const f=g.frame(x,y,z,t.a)
    if(prev){
      const w=1.86
      g.quad(prev.point(0,.032,-w),f.point(0,.032,-w),f.point(0,.032,w),prev.point(0,.032,w),0x72685c,BALLAST,UP,[i-step,-w,d,w])
      for(const s of [-.76,.76])g.beam(prev.point(0,.113,s),f.point(0,.113,s),.078,0x7f6954,METAL,4)
    }
    if(d===L&&!level){
      for(const s of [-.76,.76]){
        f.box(0,.55,s,.16,1.05,.14,dark,METAL)
        f.beam([0,.94,s],[end?1.28:-1.28,.139,s],.109,dark,METAL,4)
      }
      f.box(0,1,0,.216,.249,2.05,0x912a1c,METAL)
      f.box(0,1,0,.224,.254,.694,chalk,METAL)
    }
    prev=f
    if(d===L)break
  }
}
function railwayTunnel(g,level){
  const t=railTube,L=t.L,mid=L/2,f=g.frame(t.x,t.base,t.z,t.a).frame(0,0,-1.88)
  f.box(mid,-.217,0,L+4.52,.436,10.97,0x5f5b51,STONE)
  for(const s of [-1,1])f.box(mid,2.16,s*5.32,L,5.14,.645,0x78746d,stonework)
  const p=(a,u)=>{const [v,h]=arc(a);return [u,h,v]}
  for(let i=0;i<18;i++){
    const a=i*Math.PI/18,b=(i+1)*Math.PI/18
    f.quad(p(b,0),p(a,0),p(a,L),p(b,L),0x706c62,STONE)
  }
  for(const s of [-1,1]){
    const v=1.88*s
    f.quad([0,.029,v-1.85],[L,.029,v-1.85],[L,.029,v+1.85],[0,.029,v+1.85],s>0?0x777064:0x56514c,BALLAST,UP,[0,-1.85,L,1.85])
    for(const d of [-.76,.76])f.box(mid,.119,v+d,L+.074,.128,.126,s>0?0xb0a99f:0x766354,METAL)
    if(!level){
      each(11,L-3,u=>f.box(mid+u,3.8,s*4.863,1.34,.187,.21,0xe4c190,lamp))
    }
    for(const end of [false,true])railCut(g,t,end,s,level)
  }
  for(const end of [false,true])siding(g,t,end,level)
  f.box(mid,6.2,1.88,L,.046,.046,0x302f2f,METAL)
  f.box(mid,6.56,1.88,L,.032,.032,dark,METAL)
  facade(f.frame(0,0,0,Math.PI/2),level)
  facade(f.frame(L,0,0,-Math.PI/2),level)
}
export function tunnelMeshes(c,g,level){
  if(level>1)return
  if(c.x===-4608&&c.z===-1024)streetTunnel(g,level)
  if(c.x===512&&c.z===-2560)railwayTunnel(g,level)
}
