import {TAU} from './geo'
import {METAL,STONE,GLASS,LIGHT} from './mesh'
import {print} from './paint'
import {wheel,swings,coaster,track,express} from './park-layout'

const pearl=0xf1eee4,steel=0x425363,teal=0x2c90a1,coal=0x24313e,ice=0x90efff,flame=0xcc4437,warm=0xffc169
function wheelHouse(g,x,y,z,level){
  const f=g.frame(x,y,z,wheel.yaw),h=wheel.axle
  f.box(0,.91,0,18.4,3.42,11.5,0x667d87,STONE)
  f.box(0,2.87,0,18.7,.53,11.92,0xe7e1d5,METAL)
  f.beam([0,h,-4.5],[0,h,4.5],.92,steel,METAL,16)
  for(const j of [-1,1]){
    const s=f.frame(0,0,0,j<0?Math.PI:0)
    s.beam([0,h,3.75],[0,h,4.45],1.2,pearl,METAL,20,1.06)
    s.beam([0,h,4.43],[0,h,4.5],.93,ice,LIGHT,20)
    s.sphere(0,h,4.5,.84,.84,.22,teal,LIGHT,16)
    for(const side of [-1,1]){
      const X=side*10.05
      s.box(X,.29,5.88,3.45,2.63,3.14,0x83888b,STONE)
      s.beam([X,1.61,5.88],[0,h,3.72],.77,steel,METAL,10,.55)
      s.beam([X,1.65,6.63],[0,h,4.25],.095,ice,LIGHT)
      if(!level){
        s.cylinder(X,1.58,5.88,1.15,.215,coal,METAL,14)
        for(let k=0;k<4;k++){
          const a=k/4+.034,b=a+.021
          s.beam([X*(1-a),1.61+26.07*a,5.88-2.16*a],[X*(1-b),1.61+26.07*b,5.88-2.16*b],.825-.25*a,0xa5bfc6,METAL,12)
        }
      }
    }
    if(level>1)continue
    s.box(0,1.51,5.77,17.9,1.8,.115,0x3b6376,GLASS)
    s.box(0,2.51,6.13,18,.24,1.21,teal,METAL)
    for(let k=-5;k<=5;k++)s.box(k*1.6,1.46,5.88,.13,2.17,.17,pearl,METAL)
    // Roof over the two queues, leaving a gap for the moving cabins.
    s.box(0,6.2,4.29,13.2,.31,4.24,teal,METAL)
    s.box(0,6.09,6.44,13.26,.31,.08,warm,LIGHT)
    for(const X of [-6.18,-3.09,0,3.09,6.18])s.cylinder(X,3.12,5.58,.12,3.05,pearl,METAL)
    s.box(0,5.706,6.28,8.15,.92,.23,coal,METAL)
    print(s,0,5.695,6.417,'КОЛЕСО ОБОЗРЕНИЯ',.615,7.71,pearl,true)
    for(let k=0;k<17;k++)s.box(-1.4,3.04-k*.171,6.14+k*.363,4.2,.202+k*.171,.39,0xcac6be,STONE)
    for(const X of [-3.46,.66]){
      s.beam([X,4.1,5.94],[X,1.21,12.1],.057,steel,METAL)
      for(let k=0;k<9;k++)s.cylinder(X,3.13-k*.341,6.14+k*.726,.043,.98,steel,METAL,5)
    }
    s.box(3.53,1.53,8.55,3.9,3.3,2.68,teal,METAL)
    s.box(3.53,1.96,9.93,3.11,1.59,.12,0x375474,GLASS)
    s.box(3.53,3.33,8.55,4.34,.63,3.42,flame,METAL)
    print(s,3.53,3.32,10.279,'КАССА',.49,3.735,pearl,true)
    for(let k=0;k<4;k++)s.box(2.22+k*.86,1.96,10,.062,1.6,.1,pearl)
  }
}
function rail(f,r,n,h=.94,c=steel){
  for(let j=0;j<n;j++){
    const a=j*TAU/n,b=(j+1)*TAU/n
    const x=r*Math.cos(a),z=r*Math.sin(a)
    f.cylinder(x,.36,z,.042,h,c,METAL,4)
    f.beam([x,h+.34,z],[r*Math.cos(b),h+.34,r*Math.sin(b)],.049,c,METAL,5)
  }
}
function swingMast(g,x,y,z,level){
  const {r,h}=swings.find(s=>s.x===x),f=g.frame(x,y,z)
  f.cylinder(0,-.58,0,r,1.06,0xc3bdae,STONE,24)
  f.cylinder(0,.46,0,1.14,h-.03,pearl,METAL,12,.44)
  f.cylinder(0,h-.5,0,.7,2.8,teal,METAL,12,.076)
  for(let i=0;i<h-2;i+=2)f.cylinder(0,i+.94,0,1.145-i*.7/h,1.03,flame,LIGHT,12,1.138-(i+.99)*.7/h)
  f.sphere(0,h+2.23,0,.38,.38,.38,warm,LIGHT)
  if(!level)rail(f,r,24)
}
function expressHouse(g,x,y,z,level){
  const f=g.frame(x,y,z),r=express.r
  f.cylinder(0,-.62,0,r,1.16,0x749cb0,STONE,24)
  f.cylinder(0,.53,0,.62,5.94,teal,METAL,10)
  for(let j=0;j<24;j++){
    const a=j*TAU/24,b=(j+1)*TAU/24
    const p=[r*Math.cos(a),4.14,Math.sin(a)*r],q=[r*Math.cos(b),4.14,Math.sin(b)*r]
    const c=j%2?pearl:flame
    f.tri(p,q,[0,7.11,0],c)
    f.quad(p,q,[q[0],3.48,q[2]],[p[0],3.48,p[2]],c)
    f.beam(p,q,.09,warm,LIGHT)
    if(j%2)f.cylinder(p[0],.38,p[2],.097,3.29,teal,METAL,6)
  }
  f.sphere(0,7.12,0,.44,.4,.44,warm,LIGHT)
  if(!level)rail(f,r,24,.6)
}
function trackHouse(g,x,y,z,level){
  const f=g.frame(x,y,z,coaster.yaw)
  f.lathe(0,0,0,[[-.6,14.9],[.44,14.9],[.44,0]],0x628659,0,36,.408)
  for(let j=0;j<72;j++){
    const a=j*TAU/72,b=(j+1)*TAU/72
    const [u,v,w]=track(a)
    if(j%3===0)f.cylinder(u,.15,w,.102,v-.18,teal,METAL,6)
    const at=(a,k)=>{const p=track(a);p[0]+=Math.cos(a)*k;p[2]+=Math.sin(a)*k;return p}
    for(const k of [-.45,.45])f.beam(at(a,k),at(b,k),.081,warm,0,5)
    f.beam(at(a,-.58),at(a,.58),.083,flame,METAL,4)
  }
}
export const parkSites=[
  [wheel.x,wheel.z,wheelHouse,2],
  ...swings.map(s=>[s.x,s.z,swingMast,1]),
  [express.x,express.z,expressHouse,1],[coaster.x,coaster.z,trackHouse,1]
]
