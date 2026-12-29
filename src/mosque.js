import {arch,dome,each,cornice,hipped} from './architecture'
import {STONE,GOLD,BRICK,METAL,WINDOW,ROOF,GLASS,tint} from './mesh'
import {TAU} from './geo'

const mint=0x68aa8e,deep=0x326f5e,white=0xf4eedb,glass=0x34484f,lead=0xa3a7ad
const brick=0xb47962,slate=0x575e66,gilt=0xe9b54e
// Local coordinates along Монастырская. The south walls of both buildings
// turn away from the grid. Keep the two parts of the courtyard open.
const plan=(g)=>g.frame(-145.01,36.39,-1589.04,-.306)
const hall=[[-6.41,5.32],[1.62,5.32],[1.78,24.51],[-5.93,31.02],[-18.83,15.78]]
const school=[[-38,-.08],[-23.5,-.155],[-23.5,19.59],[-19.02,25.3],[-32.42,36.22],[-38,29.86]]
function shell(f,path,center,h,rise,color,mat,detail){
  const eave=[center[0],h+rise,center[1]]
  for(let i=0;i<path.length;i++){
    const [x,z]=path[i],[u,v]=path[(i+1)%path.length]
    const w=Math.hypot(x-u,z-v)
    const side=f.frame((u+x)*.5,0,(v+z)*.5,Math.atan2(z-v,x-u))
    side.face(0,h*.5-.88,0,w,h+1.76,color,mat)
    side.box(0,.17,0,w+.076,1.33,.18,0x92928a,STONE)
    side.box(0,h-.121,0,w+.25,.36,.42,white,STONE)
    side.box(0,h+.13,0,w+.33,.172,.57,slate,METAL)
    f.tri([u,h+.162,v],[x,h+.162,z],eave,lead,ROOF)
    f.beam([u,h+.19,v],eave,.048,slate,METAL)
    detail(side,w,i)
  }
}
function crescent(f,y,size){
  f.cylinder(0,y-.12,0,.066,size*1.79,gilt,GOLD,8)
  f.sphere(0,y+.42*size,0,.27*size,.31*size,.27*size,gilt,GOLD,10)
  let p
  for(let j=0;j<=18;j++){
    const a=.29*Math.PI+j*1.42*Math.PI/18,v=[size*.64*Math.cos(a),y+size*(2.28+.64*Math.sin(a)),0]
    if(p)f.beam(p,v,size*(.025+.118*Math.sin(Math.PI*j/18)),gilt,GOLD,5)
    p=v
  }
}
function rosette(f,x,y,r,c,level){
  const frame=f.frame(x,y,.134)
  let prev
  for(let i=0;i<=20;i++){
    const a=TAU*i/20,p=[r*Math.cos(a),r*Math.sin(a),.015]
    if(prev){
      frame.tri([0,0,0],prev,p,glass,WINDOW)
      frame.beam(p,prev,r*.157,i%2&&c===white?0x91b5a5:c,METAL,5)
      if(level===0){
        frame.beam([p[0]*.685,p[1]*.685,.053],[prev[0]*.685,prev[1]*.685,.053],.033,c,METAL,4)
        if(!(i%2))frame.beam([0,0,.044],p,.036,c,METAL,4)
      }
    }
    prev=p
  }
}
function band(f,w,top,level){
  if(level>1)return
  for(let y=1.016;y<top-.75;y+=.762)f.face(0,y,.016,w,.092,white,STONE)
  f.box(0,top-.57,.073,w+.149,.44,.313,deep,STONE)
  if(!level)each(Math.floor(w/.623),w-.49,x=>{
    f.box(x,top-.793,.168,.239,.58,.267,white,STONE)
    f.tri([x-.119,top-1.08,.314],[x+.12,top-1.08,.314],[x,top-1.29,.314],white,STONE)
  })
}
function prayerHall(f,level){
  shell(f,hall,[-6.11,17.73],12.66,2.88,mint,STONE,(s,w,i)=>{
    if(i===0)return
    band(s,w,12.66,level)
    const n=i===2?2:4
    // Skip the first bays concealed by the entrance tower.
    each(n,w-w/n,(u,j)=>{
      if(i===1&&j===n-1||i===4&&j===0)return
      const pane=s.frame(u,0,.069)
      if(level>1){
        pane.face(0,3.788,0,2.19,4.677,glass,GLASS)
        return
      }
      arch(pane,0,1.346,0,2.357,4.778,white,glass)
      pane.box(0,6.758,.069,3.147,.158,.322,white,STONE)
      rosette(pane,0,8.64,1.18,white,level)
      for(const sign of [-1,1]){
        pane.box(sign*1.476,5.412,.023,.219,9.479,.208,deep,STONE)
        pane.box(sign*1.476,10.17,.045,.364,.23,.26,white,STONE)
      }
    })
    s.box(w/2-.112,5.952,.048,.357,11.564,.309,white,STONE)
  })
  const top=f.frame(-6.13,0,17.59)
  top.cylinder(0,13.21,0,5.18,2.94,lead,METAL,32)
  top.cylinder(0,15.43,0,5.26,.911,deep,STONE,32)
  top.cylinder(0,16.312,0,5.411,.294,white,STONE,32)
  if(level<2)for(let i=0;i<48;i++){
    const s=top.frame(0,15.868,0,i*TAU/48)
    s.tri([-.35,0,5.29],[.35,0,5.29],[0,.425,5.29],white,STONE)
    s.tri([.35,0,5.29],[-.35,0,5.29],[0,-.425,5.29],white,STONE)
    s.face(0,0,5.309,.324,.276,mint,STONE)
  }
  dome(top,0,16.437,0,5.258,4.853,0xaeb4bb,level===2?16:32)
  top.lathe(0,21.19,0,[[0,1.226],[.142,1.161],[.44,.4],[.612,.191]],slate,METAL,16)
  crescent(top.frame(0,0,0,-1.04),21.741,.83)
}

function minaret(f,level){
  const t=f.frame(-2.413,0,6.487)
  t.box(0,6.61,0,7.21,15.21,7.34,mint,STONE)
  cornice(t,7.14,7.24,14.23,white,.87)
  for(let i=0;i<4;i++){
    const s=t.frame(0,0,0,i*TAU/4).frame(0,0,i%2?3.615:3.687)
    band(s,7.23,14.2,level)
    if(i!==0){
      s.box(0,9.074,.047,3.527,4.44,.111,deep,STONE)
      s.box(0,9.074,.123,3.07,3.94,.076,white,STONE)
      s.box(0,9.074,.184,2.717,3.636,.074,mint,STONE)
      rosette(s.frame(0,0,.142),0,9.142,1.129,white,level)
    }
    const cap=s.frame(2.91,14.31,-.697)
    cap.cylinder(0,0,0,.729,2.783,mint,STONE,8)
    cap.cylinder(0,1.996,0,.861,.338,white,STONE,8)
    cap.lathe(0,2.486,0,[[0,.65],[.397,.841],[.838,.553],[1.408,.128],[1.74,0]],gilt,GOLD,12)
    if(level<2){
      for(let k=0;k<8;k++)cap.frame(0,0,0,(k+.5)*TAU/8).box(0,1.204,.68,.116,1.58,.102,white,STONE)
      crescent(cap,4,.276)
    }
  }
  if(!level)for(let j=0;j<4;j++){
    const u=t.frame(0,0,0,j*TAU/4).frame(0,12.387,3.746)
    for(let i=-7;i<7;i++){
      const height=(i%2?.169:-.169)
      u.beam([i*.479,height,.036],[(i+1)*.479,-height,.036],.077,white,STONE,4)
    }
  }
  for(const [y,r,h] of [[14.321,2.909,8.966],[23.262,2.086,6.844]]){
    t.cylinder(0,y,0,r,h,mint,STONE,8)
    const v=r*.924
    for(let j=0;j<8;j++){
      const b=t.frame(0,y,0,(j+.5)*TAU/8).frame(0,0,v)
      if(level<2){
        arch(b,0,.77,.038,r*.388,h*.588,white,glass)
        for(let s of [-1,1])b.box(s*r*.365,h/2,.044,.096,h,.127,white,STONE)
        b.box(0,h-.842,.062,r*.454,.711,.111,deep,STONE)
        b.face(0,h-.844,.128,r*.382,.491,white,STONE)
      }
    }
    for(let j=0;j<3;j++)t.cylinder(0,y+h-1.474+j*.629,0,r+.11,.181,white,STONE,8)
  }
  t.lathe(0,21.74,0,[[0,2.88],[1.054,3.033],[1.18,3.359],[1.39,3.319],[1.62,3.44],[1.764,3.45]],deep,STONE,8)
  if(level<2)for(let j=0;j<32;j++){
    const s=t.frame(0,0,0,j*TAU/32)
    s.cylinder(0,23.416,3.147,.043,1.041,slate,METAL,5)
    for(const h of [23.812,24.433])s.beam([0,h,3.147],[.615,h,3.09],.039,slate,METAL)
    s.box(0,22.536,2.91,.129,.72,.226,white,STONE)
  }
  t.cylinder(0,29.931,0,2.274,.482,deep,STONE,8)
  t.lathe(0,30.244,0,[[0,1.475],[.457,1.65],[.849,1.971],[1.775,1.93],[4.786,1.324],[8.854,.236],[9.581,0]],gilt,GOLD,24)
  crescent(t.frame(0,0,0,-1.04),39.428,1.032)
  const porch=[[-8.97,.07],[0,.034],[1.515,2.321],[1.602,9.245],[-6.83,9.241],[-9.018,5.7]]
  shell(f,porch,[-3.44,4.372],5.072,1.874,mint,STONE,(s,w,i)=>{
    if(i===1){
      arch(s,0,.257,.161,2.081,3.751,white,deep)
      s.box(0,1.644,.173,1.997,2.792,.164,deep,METAL)
      s.box(0,.057,.48,2.564,.34,1.015,0xada599,STONE)
      for(const v of [-.22,-.506])s.box(0,v,.638-v,2.893,.27,1.62,0xbcb7ad,STONE)
    }else if((i===0||i===2)&&level<2)each(4,w-1.615,u=>arch(s,u,1.434,.121,1.042,2.619,white,glass))
  })
}
function brickWing(g,b,d,level){
  const f=plan(g)
  shell(f,school,[-30.59,16.78],12.378,2.693,brick,BRICK,(s,w,i)=>{
    const n=Math.max(2,Math.round(w/3.82))
    s.box(0,11.51,.07,w,.634,.39,0x955a46,BRICK)
    each(n,w-w/n,x=>{
      if(level>1){
        s.face(x,5.94,.067,1.734,7.382,glass,GLASS)
        return
      }
      const pane=s.frame(x,0,.118)
      for(const h of [1.21,4.812])arch(pane,0,h,0,1.62,2.625,0xbe8d76,glass)
      rosette(pane,0,9.417,.801,tint(brick,.724),level)
      pane.box(w/n*.451,5.811,.044,.414,11.481,.236,tint(brick,.88),BRICK)
    })
  })
  const crown=f.frame(-30.56,0,6)
  crown.cylinder(0,13.039,0,2.805,2.848,0xaab0b2,METAL,8)
  dome(crown,0,15.737,0,2.901,2.194,lead,16)
  crescent(crown,17.89,.46)
  const link=f.frame(-16.202,0,3.061)
  link.box(0,2.244,0,14.621,6.52,6.05,brick,BRICK)
  cornice(link,14.621,6.05,5.508,0xb58371,.631)
  hipped(link,14.99,6.517,5.721,1.178,lead)
  for(const sign of [-1,1]){
    const s=link.frame(0,0,sign*3.072,sign<0?Math.PI:0)
    each(5,11.945,(x,i)=>{
      if(level<2)arch(s,x,.433,.044,1.876,3.857,0xb78b76,glass,i===2)
      if(i>0)s.box(x-1.49,2.577,.079,.369,5.66,.247,tint(brick,.853),BRICK)
    })
  }
}
export const mosqueBuildings={
  123312400:brickWing,
  123312401:(g,b,d,level)=>{
    const f=plan(g)
    prayerHall(f,level)
    minaret(f,level)
  }
}
