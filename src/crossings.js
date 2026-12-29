import {ground,clamp,foot,T} from './geo'
import {METAL,STONE,GLASS,LIGHT,UP} from './mesh'

// Centre lines in map metres. Landing, landing, then stair toes for each end.
// Direction along a flight runs from the road-level entrance to the top.
export const crossings=[
  {blue:true,a:[-1753.8,-3941.5],b:[-1778,-3902.2],
    ends:[[[-1735,-3930],[-1771.7,-3952.2]],[[-1795.9,-3912.9],[-1758.5,-3890.7]]]},
  {a:[-6977.8,5195.8],b:[-6955.8,5243.5],ends:[[[-6990,5201.4],[-6967.9,5191.2]],[[-6967.6,5249],[-6945.8,5238.9]]]},
  {a:[-7818.3,5560.2],b:[-7799.3,5608.2],ends:[[[-7836,5567]],[[-7812,5613.2],[-7791,5604.9]]]},
  {a:[-9832.3,6426],b:[-9816.3,6466.7],ends:[[[-9842,6429.8],[-9819,6420.8]],[[-9827,6470.9],[-9802,6461.1]]]}
]
function link(a,b,y,Y,half,stairs=false){
  const dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz)
  const run=l-(stairs?2.12:0)
  const height=d=>y+(Y-y)*clamp(d/run)
  return {a,b,y,Y,half,stairs,l,run,ang:Math.atan2(dz,dx),height}
}
function layout(c){
  if(c.spans)return c.spans
  const {a,b,blue}=c
  let h=-1e5
  for(let i=0;i<=20;i++)h=Math.max(h,ground(a[0]+(b[0]-a[0])*i/20,a[1]+(b[1]-a[1])*i/20))
  h+=blue?6.91:7.21
  const main=link(a,b,h,h,blue?1.74:2.04)
  const wings=c.ends.flatMap((toes,i)=>toes.map(p=>link(p,i?b:a,ground(...p)+.04,h,blue?1.53:1.72,true)))
  return c.spans=[main,...wings]
}
export function passage(x,z,ref=null,pad=0,stairsOnly=false){
  for(const c of crossings){
    if(Math.abs(c.a[0]-x)>55||Math.abs(c.a[1]-z)>80)continue
    for(const s of layout(c)){
      if(stairsOnly&&!s.stairs)continue
      const f=foot(x,z,...s.a,...s.b)
      if(f[2]>s.half+pad)continue
      const y=s.height(f[4]*s.l)
      if(ref===null||y-ref<.68&&y-ref>-.91)return y
    }
  }
  return null
}
export function passageBlocked(x,z,y,r=0){
  for(const c of crossings){
    if(Math.abs(c.a[0]-x)>55||Math.abs(c.a[1]-z)>80)continue
    for(const s of layout(c)){
      if(!s.stairs)continue
      const [,,d,,t]=foot(x,z,...s.a,...s.b)
      if(d>s.half+r)continue
      const dy=s.height(t*s.l)-y
      if(dy>.68&&dy<3.3||dy>1&&t*s.l>s.l-2)return true
    }
  }
  return false
}
const pale=0xc9c8be,navy=0x285587,iron=0x464e59
function gallery(g,s,blue,level){
  const {a,y,Y,half:w,run,l,ang,stairs}=s
  const f=g.frame(a[0],0,a[1],ang)
  const body=blue?0x3677b7:stairs?0x9b6849:0xd1d1c8
  const rim=blue?navy:0x555450,side=blue?1.92:2.35
  const thick=stairs?.39:.91
  const n=level===0?Math.ceil(run/1.72):Math.ceil(run/5)
  const pieces=stairs?[[0,run,y,Y],[run,l,Y,Y]]:[[0,l,y,Y]]
  for(const [d,e,h,H] of pieces){
    const roof=(x,h,i)=>[x,h+side+1.1*Math.sin(i*Math.PI/10),w*Math.cos(i*Math.PI/10)]
    for(let i=0;i<10;i++){
      const p=roof(d,h,i),q=roof(e,H,i),r=roof(e,H,i+1),t=roof(d,h,i+1)
      f.quad(p,q,r,t,blue?(i%2?0xa5c4d4:0x94b6c6):0xc9c9c2,blue?GLASS:METAL)
      if(level===0&&(i===3||i===6||i===1||i===9))f.beam(p,q,.048,rim,METAL,4)
    }
    f.quad([d,h,-w],[d,h,w],[e,H,w],[e,H,-w],0xa1998e,STONE,UP)
    f.quad([d,h-thick,w],[d,h-thick,-w],[e,H-thick,-w],[e,H-thick,w],0x6b7983,METAL,[0,-1,0])
    for(const j of [-1,1]){
      const wall=(lo,hi,col,mat=METAL,off=0)=>{
        const v=(w+off)*j
        f.quad([d,h+lo,v],[e,H+lo,v],[e,H+hi,v],[d,h+hi,v],col,mat,[-f.S*j,0,f.C*j])
      }
      wall(-thick,0,blue?navy:0x87827a)
      wall(0,blue?1.15:.93,body)
      if(blue){
        wall(1.15,1.27,navy)
        wall(1.27,1.91,0x7995a4,GLASS)
        wall(-.22,-.15,0xb9c4ce,METAL,.015)
      }else{
        wall(.93,1.12,iron)
        wall(1.12,2.05,0x526773,GLASS)
        wall(2.05,2.35,body)
        wall(.47,.74,stairs?0xc55830:0x46433f,METAL,.026)
      }
      if(level===0){
        for(let v of [0,1.16,side])f.beam([d,h+v,w*j],[e,H+v,w*j],.065,rim,METAL,5)
        for(let v of [.64,1])f.beam([d,h+v,(w-.15)*j],[e,H+v,(w-.15)*j],.036,0xb9babe,METAL)
      }
    }
    if(d===0&&level<2)for(let i=0;i<=n;i++){
      const x=d+(e-d)*i/n,b=h+(H-h)*i/n
      for(const j of [-1,1])f.box(x,b+side/2,w*j,.084,side+.18,.1,rim,METAL)
      if(level===0)for(let k=0;k<10;k++)f.beam(roof(x,b,k),roof(x,b,k+1),.049,rim,METAL,4)
      if(level===0&&i%3===1)f.box(x,b+side+.96,0,.88,.11,.28,0xfff5d9,LIGHT)
    }
  }
  if(stairs){
    if(!level){
      const count=Math.ceil((Y-y)/.167)
      for(let i=0;i<count;i++)f.box((i+.5)*run/count,y+(i+1)*(Y-y)/count-.109,0,run/count+.014,.22,2*w-.08,i%2?0xbab4a9:0xb3aca1,STONE)
    }
    for(const t of [.46,.88]){
      const u=l*t,b=s.height(u),[x,,z]=f.point(u,0,0)
      const h=ground(x,z)-.49
      f.box(u,(h+b)/2-.16,0,blue?.6:1.14,b-h-.28,w*1.45,blue?0xb5b5ae:0x986e57,STONE)
    }
    if(!blue&&l<16){
      // Opaque, ribbed copper-clad lower walls of the enclosed stair towers.
      for(const j of [-1,1]){
        const z=(w+.05)*j
        f.quad([0,y-.5,z],[l,y-.5,z],[l,Y-.12,z],[0,y-.12,z],body,METAL)
        if(!level)for(let d=.42;d<l;d+=.57)f.box(d,(s.height(d)+y)*.5,z,.045,s.height(d)-y+.3,.085,0x654539,METAL)
      }
    }
  }else{
    if(blue&&level<2)for(let j of [-1,1])for(const u of [4.9,8.6,12.3]){
      const panel=f.frame(l/2+j*u,y+.18,-w*j,j<0?0:Math.PI)
      panel.box(0,0,.085,1.18,1.36,.11,0xf0e9de,METAL)
      panel.face(0,0,.151,1.112,1.29,0x1c4eae)
      panel.face(0,-.11,.16,.127,.85,0xfefefe)
      panel.tri([-.232,.17,.163],[.232,.17,.163],[0,.52,.163],0xffffff)
    }
    for(let i=0;i<2;i++){
      const u=l*i,t=i?-1:1,[x,,z]=f.point(u,0,0),h=ground(x,z)-.46
      f.box(u,(h+y)/2-.26,0,2.89,y-h-.48,w*1.73,pale,STONE)
      if(!blue)for(const j of [-1,1])f.beam([u+t*.2,h+.49,j*w*.57],[u+t*4.85,y-.83,j*w*.57],.52,pale,STONE,4)
      f.box(u,y-.36,0,4.25,.68,w*2.1,body,METAL)
      f.box(u-t*1.68,y+.89,0,.14,1.92,2*w,body,METAL)
      f.box(u-t*1.68,y+2.3,0,.14,.97,2*w,0x76909f,GLASS)
    }
  }
}
function office(g,level){
  const points=[[2068.7,190.4],[2093.8,178],[2105.5,207.1]]
  const y=Math.max(...points.map(p=>ground(...p)))+6.44
  for(let k=1;k<3;k++){
    const s=link(points[k-1],points[k],y,y,2.5),l=s.l+3
    const f=g.frame(s.a[0],y,s.a[1],s.ang)
    f.box(s.l/2,1.96,0,l,3.97,5,0xd8d6cd,METAL)
    if(level>2)continue
    for(let j of [-1,1]){
      f.box(s.l/2,2.2,2.51*j,l-.31,1.69,.13,0x648291,GLASS)
      if(level===0)for(let x=-1.3;x<s.l+1.47;x+=1.35){
        f.box(x,2.2,2.595*j,.079,1.72,.085,iron,METAL)
        f.box(x,.67,2.511*j,.024,1.34,.027,0x6e7578,METAL)
      }
    }
  }
}
export function drawCrossings(c,g,level){
  const owned=([x,z])=>x>=c.x&&x<c.x+T&&z>=c.z&&z<c.z+T
  if(owned([2093.8,178]))office(g,level)
  for(const pass of crossings)if(owned(pass.a))for(const s of layout(pass))gallery(g,s,pass.blue,level)
}
