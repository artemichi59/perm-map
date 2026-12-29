import {STONE,GLASS,WINDOW,METAL,ROOF,LIGHT,WOOD,GOLD,UP,tint} from './mesh'
import {ground,TAU,rand,hash,clamp} from './geo'
import {each,letters,entrance} from './architecture'
import {print} from './paint'
import {chalk,cream,charcoal,brass,blue,flag,joints,steps,spruce,slab,panes,frames,sign} from './civic-kit'
const ink=0x253341,bronze=0x816341,pearl=0xe0dfd6,steel=0x79828a,stone=0xd8d2c8,red=0xa52f2e
// Repeating cast metal motifs on the department store glazing.
function motif(g,x,y,z,s,row){
  const c=0x9aadb7
  const f=g.frame(x,y,z)
  const line=(x,y,u,v,r=.065)=>f.beam([x*s,y*s,0],[u*s,v*s,0],r*s,c,METAL,4)
  for(const j of [-1,1]){
    if(row===0){
      line(0,-.78,j*.67,.46)
      line(j*.67,.46,j*.74,-.53)
      line(j*.72,-.58,j*.23,-.09)
      line(0,.12,j*.42,.7)
    }else if(row===1){
      line(-.66,.19,.69,.19,.1)
      line(.23,.59,.54,-.06)
      line(j*.89,-.27,j*.42,-.72)
      line(j*.42,-.72,j*.11,-.26)
      line(j*.11,-.26,j*.33,.075)
      line(j*.33,.075,j*.89,-.27)
    }else{
      line(0,-.11,j*.54,.55)
      line(j*.66,.54,j*.76,-.19)
      line(j*.73,-.17,j*.28,.11)
      line(j*.3,-.12,j*.52,-.86)
    }
  }
  if(row===2){line(0,-.22,0,.45,.198);f.sphere(0,.63*s,0,.168*s,.18*s,.065,c,METAL,7,4)}
  if(row===0)line(0,-.75,0,.53,.128)
}
function retailFront(f,w,n,level,pattern=true){
  f.box(0,10.897,0,w,26.38,.45,pearl,STONE)
  f.box(0,5.16,.58,w+.1,1.45,1.83,ink,METAL)
  f.box(0,22.42,.11,w,.24,.678,0xc5c3b9,METAL)
  if(level<2){
    panes(f,0,.43,.276,w-1.55,4.23,n*4,2,level,0x455052,steel)
    each(n,w-w/n,(x,i)=>{
      f.box(x,.12,1.41,.928,8.59,1.16,pearl,STONE)
      if(i%2)entrance(f,x+2.21,.18,.598,3.13,2)
    })
    joints(f,0,5.72,.249,w,17.7,n*3,18)
    for(let x=1;x<w;x+=2.287)f.face(x-w*.5,23.281,.276,.16,.697,ink)
  }
  each(n,w-w/n-1.21,(x,i)=>{
    const dx=w/n*.741
    f.box(x,14.06,.246,dx,16.31,.286,0x313f4a,GLASS)
    if(level>1)return
    panes(f,x,6.12,.407,dx-.166,15.974,4,8,level,0x384757,ink,.099)
    if(pattern){
      for(let j=0;j<3;j++){
        const y=10.31+j*4.674
        f.face(x,y,.584,dx*.568,3.19,0x2c3640,GLASS)
        if(!level){
          motif(f,x,y,.629,1.59,j)
          for(let t of [-1,1])for(let k=-1;k<=1;k++){
            const a=x+t*dx*.384,b=y+k*1.021
            f.box(a,b,.602,.57,.579,.068,0x8d9ba6,METAL,Math.PI*.25)
            f.face(a,b,.673,.241,.26,charcoal,METAL)
          }
        }
      }
      if(!level){
        f.face(x,7.018,.598,dx-.25,1.512,0x2f404b,GLASS)
        each(3,dx*.63,u=>motif(f,x+u,7.039,.701,.694,0))
      }
    }
    if(!level&&i<n-1&&i%2===1)for(let h of [10.57,11.51]){
      f.box(x+w/n*.5,h,.64,1.04,.75,.77,0xcecac1,METAL)
      f.face(x+w/n*.5,h,1.038,.638,.489,0x717579)
    }
  })
}
function tsum(g,b,d,level){
  const f=g.frame(d.x,37.52,d.z,d.a+Math.PI/2)
  slab(g,d,61.47,pearl)
  const a=f.frame(-3.23,0,28.52)
  retailFront(a,49.95,7,level)
  retailFront(f.frame(28.32,0,-3.58,-Math.PI/2),49.71,7,level,false)
  const west=f.frame(-28.43,0,5.53,Math.PI/2)
  if(level<2){
    each(4,14.34,x=>{
      for(let j=0;j<4;j++)frames(west,x-5.31,6.17+4.007*j,.04,3.32,2.95,level,stone)
    })
    panes(west,13,5.94,.023,18.54,15.72,8,4,level,0x344353,ink)
    joints(a,0,22.57,.245,49.9,1.32,39,2)
    each(5,16.96,t=>a.box(t,25.607,-.49,.078,3.7,.187,steel,METAL))
    const green=0x116246
    sign(a,0,24.77,.18,'ЦУМ',3.228,18.97,green,level)
    sign(f.frame(27.87,0,-5.47,-Math.PI/2),0,24.77,.2,'ЦУМ',3.228,18.97,green,level)
    a.box(-11.99,5.16,1.545,25.72,1.253,.167,0x5c4335,WOOD)
    print(a,-12,5.147,1.693,'КАФЕ',.866,7.2,0xf5e4bb,true)
    print(a,9.78,5.147,1.594,'ЦЕНТРАЛЬНЫЙ УНИВЕРМАГ',.656,18.43,cream,true)
    steps(a,0,.383,2,39,9,.136,.367)
    for(let n=0;n<5;n++)f.box((n-2)*7,24.383,12,3.25,1.67,5.2,0x969b98,METAL)
    f.box(10,24.83,-6,8.1,2.36,7.1,0x999894,METAL)
    each(12,46,x=>a.box(x,24.576,-.21,.049,1.12,.061,steel,METAL))
    a.box(0,25.111,-.21,48.83,.066,.061,steel,METAL)
  }
}
function diamond(f,x,y,z,w,level){
  f.box(x,y,z,w+.36,w+.36,.4,0xb0a89b,STONE)
  f.face(x,y,z+.237,w,w,0x312e2d,GLASS)
  if(level>1)return
  for(let j=1;j<=3;j++){
    const a=w*j/6
    for(let u of [-1,1])for(let v of [-1,1])f.beam([x+u*a,y,z+.31],[x,y+a*v,z+.31],.079,j===2?0xc2b7a0:0x85795f,METAL,4)
  }
  for(let i of [-1,1])f.beam([x-w/2,y+i*w/2,z+.34],[x+w/2,y-i*w/2,z+.34],.048,brass,METAL,4)
}
function hotelWing(f,w,level,main=false){
  const dx=w/Math.round(w/4.42),n=Math.round(w/4.42)
  const white=0xe1e0d5
  f.box(0,12.143,0,w,25.327,.46,0xd1cfc6,STONE)
  f.box(0,28.46,1.05,w+1.32,12.05,3.62,white,STONE)
  f.box(0,22.72,1.2,w+1.411,.54,3.65,0xa49d8e,STONE)
  f.box(0,34.53,1.23,w+1.26,.35,3.87,0xb5b3af,STONE)
  f.box(0,34.88,.65,w+1.04,.348,1.23,white,STONE)
  if(level===2)return
  panes(f,0,.15,.252,w-.51,4.39,n*2,2,level,0x34424b,0x878982)
  f.box(0,4.98,1.05,w,.863,1.91,0xadada3,STONE)
  for(let i=0;i<=n;i++){
    const x=dx*(i-n*.5)
    const u=x+dx*.5
    if(i%2===0)f.box(x,2.39,1.23,.85,5.61,1.952,white,STONE)
    if(i%4===0)f.box(x,13.79,.324,.76,17.79,.97,white,STONE)
    if(i===n)break
    for(let j=0;j<5;j++){
      const R=hash(i,j)
      frames(f,u,5.95+j*3.37,.276,dx-.538,2.321,level,white,tint(0x6c7979,.81+.003*(R%117)))
      if(!level)f.face(u,6.284+j*3.37,.359,dx-.681,.496,0x949595,METAL)
    }
    for(let j=0;j<2;j++)for(let t of [-1,1])frames(f,u+t*dx*.248,24.266+j*3.38,2.914,dx*.39,2.51,level,white,0x465664)
  }
  for(let j=0;j<=4;j++)f.box(0,5.621+j*3.37,.342,w,.482,.27,white,STONE)
  if(!level)joints(f,0,22.829,2.893,w,11.49,n*2,10,0xc9c9c3)
  if(main)for(let x of [-64.52,-25.74,9.84,47.16])diamond(f,x,27.275,3,5.45,level)
}
function hotel(g,b,d,level){
  const f=g.frame(d.x,38.42,d.z,d.a+Math.PI),w=162
  slab(g,d,44.5,0xd5d4c7)
  f.box(-.06,16.71,16.3,w,35.41,16.59,0xd2d2c7,STONE)
  f.box(-.06,28.54,16.11,w+.68,12.12,18.09,pearl,STONE)
  f.box(-.08,34.74,16.12,w-.12,.33,17.26,0x8d8c83,ROOF)
  f.box(-78,15.62,-6,16.43,36.3,37.82,pearl,STONE)
  f.box(27,15.41,-8,20.31,36.26,36.4,stone,STONE)
  const face=f.frame(0,0,24.87)
  hotelWing(face,w,level,true)
  hotelWing(f.frame(-86.28,0,-3.65,Math.PI/2),43.85,level)
  hotelWing(f.frame(80.86,0,6.04,-Math.PI/2),37.62,level)
  const core=f.frame(28,0,26.13)
  core.box(0,18.13,-.34,13.08,36.51,6.9,pearl,STONE)
  core.box(0,5.38,4.02,19.12,1.68,10.04,0xd9d7cf,STONE)
  core.box(0,4.68,4.16,19.14,.309,10.34,0x8b887d,METAL)
  diamond(core,0,27.46,3.24,5.6,level)
  for(let j=0;j<3;j++)diamond(core,0,9.14+j*5.33,3.22,4.96,level)
  if(level>1)return
  for(let j of [-1,1])core.box(j*8,2.31,7.46,.512,5.08,.569,metallic,METAL)
  entrance(core,0,.129,3.211,9.43,5)
  steps(core,0,.39,7.92,17.98,10,.164,.392)
  print(core,0,5.42,9.11,'ОТЕЛЬ УРАЛ',.749,12.04,bronze)
  // The sign runs above the eastern half of the building.
  const gold=0xd4a32a
  each(14,59.22,u=>face.box(u-16.63,36.54,.706,.159,4.94,.169,metallic,METAL))
  for(let y of [35.82,37.63])face.box(-16.7,y,.84,60.08,.164,.16,metallic,METAL)
  sign(face,-17.19,35.93,1.71,'УРАЛ',5.28,31,gold,level)
  sign(face,-39.39,35.93,1.56,'ОТЕЛЬ',2.78,14.1,gold,level)
  sign(face,6.52,35.93,1.56,'HOTEL',2.78,14.8,gold,level)
  for(let j=0;j<7;j++){
    f.box(j*22-65,35.13,12.13,4.33,1.78,5.62,metallic,METAL)
    f.box(j*22-65,36.02,12.13,4.56,.18,5.94,0x5c5b56,METAL)
  }
  const back=f.frame(-6,0,7.7,Math.PI)
  each(31,131,u=>{for(let v=0;v<8;v++)frames(back,u,6.51+v*3.36,.247,3.26,2.17,level)})
}
const metallic=0x7c7d7b
export const commerce={26381592:tsum,164427994:hotel}

// White terracotta panels and the blue glass atrium on the north side.
function atriumBay(a,w,n,level){
  a.box(0,9.778,0,w,22.435,.41,chalk,STONE)
  if(!level)joints(a,0,0,.23,w,21,Math.floor(w/1.16),29,0xc0beb4)
  panes(a,0,15.91,.274,w-1.023,3.34,n*3,2,level,0x304964,steel)
  each(n,w-w/n,(x,i)=>{
    const d=w/n
    panes(a,x,6.21,.281,d*.473,7.41,2,4,level,0x3e556e,ink)
    panes(a,x,.12,.281,d*.84,4.38,3,2,level,0x293845,ink)
    if(level>1)return
    if(i===0||i===n-2)entrance(a,x,.133,.498,3.97,2)
    a.box(x,4.611,.463,d*.846,.516,.513,0x2e353b,METAL)
    if(!level){
      print(a,x,4.62,.754,['АТРИУМ','СТИЛЬ','МАРКЕТ','КОЛИЗЕЙ','ГАЛЕРЕЯ'][i%5],.364,d*.71,0xf7f3e8)
      a.box(x,5.226,.589,.292,.147,.755,steel,METAL)
      a.box(x,5.12,.944,.328,.245,.317,cream,LIGHT)
    }
  })
  a.box(0,20.617,.415,w+.489,2.221,1.435,pearl,STONE)
  if(level<2){
    sign(a,w*.182,19.951,1.28,'КОЛИЗЕЙ',1.464,w*.513,0x963233,level)
    sign(a,-w*.047,21.906,.884,'ATRIUM',1.314,w*.324,0x4375ae,level)
    steps(a,0,.115,1.36,w,12,.15,.321)
  }
}
function atrium(g,b,d,level){
  const f=g.frame(d.x,d.base,d.z,d.a)
  slab(g,d,d.top,chalk)
  const east=f.frame(-47.58,0,8.88,Math.PI/2)
  const street=f.frame(-33.736,0,27.11)
  atriumBay(east,35.42,5,level)
  atriumBay(street,27.31,4,level)
  const c=f.frame(-47.62,0,27.47,Math.PI*.25)
  panes(c,0,.14,.32,3.09,20.04,3,14,level,0x524643,0x957c55)
  c.box(0,20.53,.422,3.89,2.91,2.61,chalk,STONE)
  if(!level){
    const p=c.frame(0,20.52,1.743)
    let prev=[.04,-.064,.04]
    for(let i=0;i<12;i++){
      const t=i*.5*.399+.264
      const u=i%4===0||i%4===3?t:-t,v=i%4<2?t:-t
      const pt=i%2?[u,prev[1],.04]:[prev[0],v,.04]
      p.beam(prev,pt,.111,0xab866c,METAL,4);prev=pt
    }
  }
  const atr=f.frame(-10.25,0,41.01)
  atr.box(0,10.41,0,20.23,22.36,3.09,pearl,STONE)
  panes(atr,0,.01,1.62,18.74,20.32,11,11,level,0x2d465f,ink)
  for(let t of [-1,1]){
    const o=atr.frame(t*10.08,0,-6.69,-t*Math.PI*.5)
    panes(o,0,.17,.075,16.07,20.22,8,11,level,0x2d465f,ink)
  }
  atr.box(0,21.46,-2.64,21.06,1.39,9.71,pearl,STONE)
  const wing=f.frame(19.46,0,40.58)
  panes(wing,0,13.63,0,36.42,6.31,19,3,level,0x35465c,steel)
  const side=f.frame(-54.17,0,-18.71,Math.PI/2)
  side.box(0,12.81,0,20.89,16.06,.661,0xe2ded6,STONE)
  if(level>1)return
  entrance(atr,0,.14,1.964,10.08,6)
  atr.box(0,3.89,2.61,14.92,.385,3.68,metallic,METAL)
  steps(atr,0,.291,3.06,18.65,19,.16,.411)
  each(4,17.41,u=>side.box(u,14.26,.432,.18,10.41,.327,metallic,METAL))
  print(side,0,8.07,.51,'БАНК',1.32,16.25,0xa1342b,true)
  entrance(side,0,.083,.46,5.57,3)
  each(3,14.45,(u,i)=>{
    print(wing,-7,11.6-i*1.94,.287,['ГАЛЕРЕЯ','КОЛИЗЕЙ','АТРИУМ'][i],1.24,16.22,[0x5a647e,0x9f3833,0x58657c][i])
    print(wing,9.51,11.6-i*1.94,.287,['КАФЕ','СПОРТ','ОБУВЬ'][i],1.09,10.02,[0xb5893a,0x3f596d,0x765448][i])
  })
  if(!level){
    joints(wing,0,0,.031,40.21,13.42,27,18,0xc3c2bb)
    for(let t of [-1,1])atr.box(t*9.68,10.37,1.689,.937,21.04,.786,pearl,STONE)
  }
  for(let i=0;i<8;i++){
    f.box(-33+i*8,21.43,1,5.11,1.79,6.82,0x939998,METAL)
    f.box(-33+i*8,22.32,1,5.57,.23,7.073,0x727572,METAL)
  }
}
function cinema(g,b,d,level){
  const f=g.frame(d.x,35.53,d.z,d.a+Math.PI)
  slab(g,d,55.85,0xb4b1ab)
  const face=f.frame(0,0,37.1)
  face.box(0,10.12,0,84.4,20.85,.48,0xb5b3b2,METAL)
  const side=f.frame(44.41,0,7.31,-Math.PI/2)
  side.box(0,10.05,0,53,20.52,.91,0xbababe,METAL)
  // A projecting red corner encloses the folded glass foyer.
  face.box(27.35,10.27,.703,33.67,20.54,1.483,red,METAL)
  face.box(28.58,18.251,1.75,31.31,3.54,1.17,0xba3536,METAL)
  side.box(-15.26,10.16,.762,30.61,20.658,1.24,red,METAL)
  side.box(-14.96,18.23,1.77,30.1,3.39,1.16,red,METAL)
  const glass=0x497086
  panes(face,29.09,.11,1.533,16.91,16.56,10,10,level,glass,ink)
  panes(side,-15.71,.096,1.519,14.16,16.53,9,10,level,glass,ink)
  const arc=f.frame(37.44,0,29.78),r=8.781
  for(let j=0;j<7;j++){
    const a=(j+.5)*Math.PI/14,X=Math.sin(a)*r,Z=Math.cos(a)*r
    const p=arc.frame(X,0,Z,-a)
    p.box(0,8.33,-.533,2.082,16.66,1.208,ink,METAL)
    panes(p,0,.11,.114,2.01,16.62,1,10,level,0x62879a,ink)
    p.box(0,18.56,.189,2.39,3.8,1.99,0xb83035,METAL)
  }
  if(level>1)return
  const lobby=arc.frame(6.31,0,6.35,-Math.PI*.25)
  entrance(lobby,0,.152,.339,6.96,4)
  lobby.box(0,3.47,.73,8.51,.228,2.62,steel,METAL)
  steps(lobby,0,.137,1.23,9.14,12,.175,.351)
  for(let t of [-1,1])lobby.cylinder(4.02*t,.034,1.831,.081,3.45,steel,METAL,7)
  sign(face,26.5,20.83,1.836,'КОЛИЗЕЙ',1.735,24,0x752728,level)
  sign(face,25,22.65,1.134,'CINEMA',1.497,15.43,0x4b6082,level)
  sign(side,-13.38,20.83,1.842,'КОЛИЗЕЙ',1.703,22,0x7c2931,level)
  const s=face.frame(-14.09,.944,.5)
  each(5,13.02,(u,i)=>{
    s.box(0,9.65-u,0,39.1,3.089,.49,0xcac8c6,METAL)
    print(s,0,9.65-u,.368,['КИНОТЕАТР','ФУД-КОРТ','МОДА    СПОРТ','СУПЕРМАРКЕТ','РЕСТОРАНЫ'][i],1.744,31.24,[red,0x555366,0x405981,0x693a46,0x795343][i],true)
  })
  if(!level){
    joints(face,27.17,16.99,2.372,32.11,3.13,26,4,0x9e2f32)
    each(7,23.8,u=>face.box(26+u,20.93,1.18,.063,2.29,.129,metallic,METAL))
  }
  for(let i=0;i<7;i++)f.box(i*10-29,21.21,13.63,5.02,2.15,4.05,metallic,METAL)
}
commerce[26381559]=atrium
commerce[26381561]=cinema
