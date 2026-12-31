import {ground,waterAt,center,TAU} from './geo'
import {WOOD,METAL,LIGHT} from './mesh'
import {access,dockY,dockYaw,pierParts,onMulyanka} from './landing'
const timber=0x9b795a,white=0xe8ece7,steel=0x78878b,rubber=0x29323b,amber=0xff6829

// A polygon describes the entire platform. It is never a straight jetty
// as long as its perimeter. Keep the bends in open polylines, too.
export function pontoon(g,w,level){
  const p=w[4]
  if(onMulyanka(p)){landing(g,level);return}
  if(level>1)return
  const closed=p.length>6&&p[0]===p.at(-2)&&p[1]===p.at(-1)
  const [x,z]=center(p)
  let water=waterAt(x,z)
  if(water==null)for(let i=0;i<p.length&&water==null;i+=2)water=waterAt(p[i],p[i+1])
  const y=(water??ground(x,z))+.634
  if(closed)g.polygon(p.slice(0,-2),null,y,timber,WOOD)
  for(let i=2;i<p.length;i+=2){
    const u=p[i-2],v=p[i-1],X=p[i],Z=p[i+1],d=Math.hypot(X-u,Z-v)
    if(d<.05)continue
    const f=g.frame((X+u)*.5,y,(Z+v)*.5,Math.atan2(Z-v,X-u))
    f.box(0,-.172,0,d+.08,.341,closed?.16:w[1],timber,WOOD)
    f.box(0,-.463,0,d+.03,.27,closed?.124:w[1]*.881,rubber,METAL)
    if(!level&&d>2.3){
      const n=Math.ceil(d/9)
      for(let j=0;j<n;j++)for(const s of closed?[0]:[-1,1]){
        const x=d*((j+.5)/n-.5)
        f.cylinder(x,-1.12,s*(w[1]/2-.095),.096,1.411,steel,METAL,6)
      }
    }
  }
}

function tent(f,detail){
  // A light geodesic pavilion with an open entry facing the walkway.
  const n=12,layers=[[0,2.45],[1.02,2.47],[1.94,2.16],[2.68,1.32],[2.99,0]]
  const point=(j,i)=>{
    const [y,r]=layers[j],a=(i+(j%2?.5:0))*TAU/n
    return [Math.cos(a)*r,y,Math.sin(a)*r]
  }
  for(let j=0;j<4;j++)for(let i=0;i<n;i++){
    if(j<2&&(i===8||i===9))continue
    const a=point(j,i),b=point(j,i+1),c=point(j+1,i),d=point(j+1,i+1)
    f.tri(a,c,b,j<2?0x829fa8:0xe4e2d6,METAL)
    if(j<3)f.tri(c,d,b,j<2?0x6a8797:0xf5f0e3,METAL)
    if(detail){
      f.beam(a,c,.032,white,METAL,4)
      f.beam(b,c,.031,white,METAL,4)
      f.beam(a,b,.028,white,METAL,4)
    }
  }
  f.cylinder(0,.032,0,2.486,.055,0x806349,WOOD,24)
  f.cylinder(0,.06,.24,.061,.61,steel,METAL,6)
  f.cylinder(0,.67,.24,.65,.067,0xc29a68,WOOD,16)
}
function paddleboard(f,x,z,y,c,n){
  f.sphere(x,y,z,.389,.076,1.596,c,METAL,9,8)
  if(n)return
  f.sphere(x,y+.027,z+.04,.324,.065,1.309,white,0,9,6)
  f.sphere(x,y+.066,z+.3,.304,.043,.855,0x395767,0,8,6)
  f.box(x,y+.109,z,.11,.037,.199,rubber)
  for(const d of [-.14,.14])f.beam([x-.21,y+.069,z-1.19],[x+.21,y+.094,z-.87+d],.013,rubber,0,4)
}
function landing(g,level){
  const f=g.frame(-5771,dockY,147.7,dockYaw)
  for(const [a,b,c,d] of pierParts){
    const w=b-a,l=d-c,x=(a+b)*.5,z=(c+d)*.5
    f.box(x,-.193,z,w,.369,l,0x996e43,WOOD)
    if(level<2)f.box(x,-.49,z,w-.112,.284,l-.11,rubber,METAL)
    if(!level){
      const n=Math.ceil(l/.238)
      for(let i=0;i<n;i++){
        const col=[0xb89669,0xbb986c,0xb2936b,0xb49572][(i*7+Math.floor(22*w))%4]
        f.plane(x,0,c+(i+.5)*l/n,w-.014,l/n-.009,col,WOOD)
      }
    }
  }
  tent(f.frame(11.38,0,11.9),!level)
  if(level>=2)return
  for(const [u,v] of access){
    const a=u-1.22,b=u+1.22
    f.quad([a,0,v],[b,0,v],[b,.408,v-4.44],[a,.408,v-4.44],0xb8a487,WOOD)
    for(const side of [a,b]){
      f.beam([side,-.065,v],[side,.343,v-4.44],.112,steel,METAL,4)
      f.beam([side,.939,v],[side,1.347,v-4.44],.039,steel,METAL)
      for(let i=0;i<4;i++)f.cylinder(side,i*.136,v-1.48*i,.031,.942,steel,METAL,5)
    }
  }
  for(const [u,v] of [[-11.56,7],[-11.56,13],[-11.56,18.65],[-7.93,18.65],[-22.53,2],[8.66,15.66],[14.44,20.52],[16.39,20.52],[19.35,4.65],[19.35,9.95]]){
    f.cylinder(u,-1.091,v,.094,1.511,steel,METAL,8)
    f.cylinder(u,.39,v,.12,.11,white,METAL,8)
    f.cylinder(u,-.47,v,.211,.246,rubber,METAL,10)
  }
  for(const x of [-10.56,-9.641,-8.72])paddleboard(f,x,15.6,.077,[amber,0x31bac6,0xd4c543][Math.round((x+10.56)/.92)],level)
  for(const t of [-1,1])f.box(-9.64,.099,15.61+t*1.779,3.101,.189,.114,steel,METAL)
  if(level)return
  for(const x of [-21.1,-16.7,-12.3]){
    f.cylinder(x,0,1.976,.035,1.06,steel,METAL,7)
    if(x<-13)f.beam([x,.947,1.976],[x+4.4,.947,1.976],.031,white,METAL,6)
  }
  const ring=t=>[-16.7+.365*Math.cos(t),.671+.365*Math.sin(t),2.11]
  for(let j=0;j<20;j++)f.beam(ring(j*TAU/20),ring((j+1)*TAU/20),.091,j%5?amber:white,0,6)
  for(const [x,z] of [[-10.166,7.75],[16.44,18.4],[-7.88,12.88]]){
    f.cylinder(x,0,z,.037,.984,steel,METAL,6)
    f.sphere(x,1,z,.122,.141,.121,0xffe6bb,LIGHT)
  }
}
