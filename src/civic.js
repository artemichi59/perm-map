import {STONE,GLASS,WINDOW,METAL,ROOF,LIGHT,WOOD,GOLD,UP,tint} from './mesh'
import {ground,TAU,rand,hash,clamp} from './geo'
import {each,letters,entrance,arch,cornice} from './architecture'
import {print} from './paint'
import {chalk,cream,charcoal,brass,blue,flag,arms,joints,steps,spruce,slab,panes,frames,sign} from './civic-kit'
import {region,concert} from './precincts'
const marble=0xdedfdc,granite=0x716f6b,metal=0x76797b,edge=0xb8b8b4
function poster(f,x,y,z,w,h,level){
  const ink=0x222f43,paper=0xcad4df
  f.box(x,y,z,w,h,.14,paper,STONE)
  if(level>1)return
  const g=f.frame(x,y,z+.085)
  g.face(0,0,0,w-.29,h-.29,ink)
  g.tri([-w*.49,-h*.48,.018],[w*.49,-h*.48,.018],[w*.49,h*.46,.018],0x415673)
  g.tri([-w*.49,h*.47,.021],[-w*.49,-h*.47,.021],[w*.12,h*.47,.021],0xa6bbc6)
  for(let i=0;i<17;i++){
    const v=-w*.456+i*w*.0235
    const a=.43*h-Math.abs(i-8)*.02*h
    g.face(v,.061*h,.048,w*.021,a*1.37,0xe4e3d6)
    if(![2,6].includes(i%7))g.face(v+w*.0115,h*.141,.06,w*.012,a*.72,ink)
  }
  print(g,w*.191,.131*h,.12,'ФИЛАРМОНИЯ',h*.216,w*.529,0xf6f2dd,true)
  print(g,w*.19,-.139*h,.12,'БОЛЬШОЙ ЗАЛ',h*.149,w*.439,0xe2ba76,true)
  g.face(w*.191,-.018*h,.094,w*.5,.047,0xe2ba76)
  if(!level)each(5,w*.91,u=>g.box(u,-h*.479,.22,.68,.073,.44,edge,METAL))
}
function fins(f,z,x,w,level,h=18.2,y=1.1){
  const n=Math.round(w/2.86),dx=w/n,r=rand(hash(x*10,w))
  f.face(x,y+h*.5,z,w,h,0x986958,STONE)
  for(let i=0;i<n;i++){
    const u=x-w*.5+(i+.5)*dx
    if(level<2)for(let j=0;j<4;j++){
      const v=y+.96+j*3.76
      f.face(u,v+1.96,z+.043,dx-.21,3.74,tint(0x996857,.865+.32*r()),STONE)
      frames(f,u,v,z+.089,dx-.79,2.32,level,0xc9c8be,tint(0x526777,.86+r()*.399))
    }
    const a=u-dx*.5
    f.box(a,y+h*.5+.2,z+.32,.91,h+.39,1.09,tint(marble,.925+.115*r()),STONE)
    if(!level)for(let k=1;k<11;k++)f.face(a,y+k*1.67,z+.871,.92,.019,0xb6b5b1)
    if(level<2){
      f.box(a+.37,y+h-.83,z+.26,.07,3.53,1.32,0x7e8282,METAL)
      f.box(a+.64,y+h+.39,z+.3,.61,.171,.77,marble,STONE)
    }
  }
  f.box(x+w*.5,y+h*.5+.2,z+.37,.94,h+.39,1.09,marble,STONE)
  f.box(x,y+h-1.51,z+.346,w,2.97,.401,0xd3d3cd,STONE)
  f.box(x,y+.3,z+.42,w,.71,.88,marble,STONE)
}
function assembly(g,b,d,level){
  const f=g.frame(concert[0],34.41,concert[1],concert[2])
  slab(g,d,53.76,0xd6d4cc)
  f.box(0,-2.72,36.161,134.58,7.76,1.31,0x797b79,STONE)
  fins(f,36.59,-30.41,40.28+31.59,level)
  fins(f,36.57,49.96,36.8,level)
  // Recessed entrance within the monumental frame, limestone ribs and crest.
  const p=f.frame(-54.99,0,37.81)
  for(let t of [-1,1]){
    p.box(t*5.41,10.98,1.37,1.28,22.16,4.55,marble,STONE)
    p.box(t*4.42,10.21,.681,.94,20.42,1.94,0xbfc1bf,STONE)
    if(!level)joints(p,t*5.41,0,3.657,1.28,22,1,16)
  }
  p.box(0,21.56,1.37,12.1,1.16,4.55,marble,STONE)
  p.box(0,21.098,1.12,9.4,.224,3.91,metal,METAL)
  panes(p,0,.09,.815,7.86,18.38,6,6,level,0x6a8493,0x9fa5a6,.152)
  p.box(0,16.28,2.02,4.39,5.13,.4,marble,STONE)
  if(level<2){
    arms(p,0,16.11,2.309,1.29)
    p.box(0,3.65,2.86,11.9,.82,5.1,edge,METAL)
    entrance(p,0,.04,1.09,6.9,4)
    each(2,5.24,x=>flag(f,x-53.8,21.78,28,x>0?1:0,1.15))
  }
  f.box(-53.7,20.64,27.6,12.32,2.96,12.5,0xc8c6ab,METAL)
  if(!level)for(let i=0;i<13;i++)for(let j=0;j<2;j++)f.box(-59.28+i*.94,20.31+j*1.01,33.96,.65,.75,.31,(i+j)%2?0x99927d:0xb7af94,METAL,.61)
  const hall=f.frame(18.62,0,39.06)
  hall.box(0,10.52,1.58,24.7,21.18,3.32,marble,STONE)
  panes(hall,0,.14,3.29,23.6,12.28,16,4,level,0x4c5e62,metal)
  for(let j=0;j<=8;j++)hall.box(-11.55+j*2.89,6.37,3.35,1.019,12.79,1.51,marble,STONE)
  hall.box(0,3.83,5.38,21.6,.975,5.36,marble,STONE)
  hall.box(0,17.16,3.82,25.2,8.53,2.14,marble,STONE)
  poster(hall,0,17.06,4.943,23.86,7.23,level)
  if(level<2){
    for(const x of [-5.78,0,5.78])entrance(hall,x,.045,4.158,4.52,3)
    const side=f.frame(-67.49,0,3,Math.PI/2)
    panes(side,0,1.47,0,55,15.83,22,5,level)
    each(23,55,x=>side.box(x,9.76,.21,.892,19.65,1.15,marble,STONE))
    const end=f.frame(69,0,27.4,-Math.PI/2)
    panes(end,0,1.98,.13,14.75,14.57,6,4,level,blue)
    each(7,14.9,x=>end.box(x,9.5,.22,.69,19.5,1.3,marble,STONE))
    const back=f.frame(0,0,18.59,Math.PI)
    panes(back,0,2.32,.08,102,14.92,43,4,level)
  }
  // Two stairways, terraced planting and staggered conifer groups.
  f.box(.5,-2.991,42,137,6,14,0xa9a8a0,STONE)
  if(level===2)return
  steps(f,18.9,0,49,24.97,26,.151,.39)
  steps(f,-51,0,49,14.98,31,.17,.39)
  for(const [a,u,y,w] of [[-61.3,55,-1.42,6.87],[-18.56,53.14,-.58,49.5],[-18.5,59.9,-1.43,47.8],[49.6,55,-.28,34.7]]){
    f.box(a,y-2.41,u,w,4.81,6.5,0xb8b4a7,STONE)
    f.box(a,y,u,w-.57,.148,6.11,0x616b44)
    for(let j=0;j<w/1.92;j++)f.sphere(a-w*.5+.91+j*1.89,y+.28,u+2,.82,.57,.681,j%2?0x456142:0x6b7746,0,6,4)
  }
  for(const [x,y,z,h] of [[-61,-1.1,55,10],[-41,-.65,53,10.02],[-35,-.64,53,9.4],[-27,-.64,53,12.1],[-19,-.64,53,11.32],[-11,-.66,54,12.42],[-4,-.62,53,10.94],[1,-.67,53,8.4],[34,-.24,55,4],[42,-.24,55,5.3],[51,-.26,55,5.57],[62,-.26,55,6.43]])spruce(f,x,y,z,h,level)
  if(!level)for(let x of [-38,2,30,57]){
    const [u,,v]=f.point(x,0,65)
    const l=f.frame(x,ground(u,v)-34.41,65)
    l.cylinder(0,-.13,0,.117,9.91,metal,METAL,8,.062)
    for(let j of [-1,1]){l.beam([0,8,0],[1.43*j,9.42,0],.043,metal,METAL);l.box(1.49*j,9.43,0,.92,.16,.29,0x818083,METAL);l.box(1.49*j,9.33,0,.81,.054,.24,0xffe6b1,LIGHT)}
    l.box(0,4.94,0,.71,.96,.155,0xa72624,METAL);arms(l,0,4.92,.1,.28)
  }
}
function stage(g,b,d,level){
  const f=g.frame(d.x,d.y,d.z,d.a)
  slab(g,d,d.y+16.6,0xbfb8a9)
  f.box(0,16.86,0,31,.62,25,metal,ROOF)
  f.box(-4,17.41,0,14,1.38,16,0x857f78,METAL)
  if(level<2)each(5,19,v=>f.box(v,17,-10,2,1.1,2,0x6b7275,METAL))
}
function organ(g,b,d,level){
  slab(g,d,d.base+14.2,0xe0dace)
  const f=g.frame(d.x,d.base,d.z,d.a)
  f.box(0,13.97,0,50.64,.63,37.6,marble,STONE)
  const face=f.frame(-18.33,0,19.54)
  face.box(0,10.25,0,14.29,8.69,1.66,cream,STONE)
  panes(face,0,6.62,.86,12.87,6.42,4,3,level)
  for(const x of [-4.71,1.61]){
    face.face(x,9.93,1.01,2.88,6.24,x<0?0x907454:0x5e493a)
    print(face,x,8.57,1.073,x<0?'ОРГАН':'МУЗЫКА',.51,2.52,0xf8e7cd)
    for(let j=0;j<7;j++)face.box(x-1.05+j*.35,10.18,1.053,.11,1.3+Math.abs(j-3)*.62,.105,brass,GOLD)
  }
  if(level>1)return
  for(let i=0;i<7;i++)for(let j=0;j<3;j++)frames(f,-7.31+(i>3?4.9:0)+i*3.87,1.3+3.55*j,18.22,2.12,j===0?1.38:1.9,level)
  if(!level)joints(f,6.8,.1,18.182,36.38,13.51,17,15,0xc4bdae)
  const back=f.frame(0,0,-18.61,Math.PI)
  for(let i=0;i<8;i++)for(let j=0;j<2;j++)frames(back,-19.9+i*5.7,3.1+j*4.35,.81,3.28,2.45,level)
  const edge=f.frame(25.42,0,0,-Math.PI/2)
  panes(edge,0,3.04,.09,28.3,8.61,12,2,level)
  const front=f.frame(-25.46,.5,0,Math.PI/2)
  panes(front,0,.03,0,32.16,11.1,14,3,level)
  front.box(0,4.12,1.9,33.4,.849,4.1,chalk,STONE)
  for(let i of [-10.99,0,10.99])entrance(front,i,.08,.185,6.3)
  sign(front,0,12.2,.31,'ОРГАННЫЙ ЗАЛ',.967,27,0x594735,level)
  steps(front,0,0,1.72,31,10)
}
// A continuous, original abstract band composed on the retaining wall.
function mosaic(f,x,y,z,w,h,seed){
  const tile=f.frame(x,y,z),r=rand(seed)
  tile.box(0,h*.5,0,w,h,.634,0x535971,STONE)
  tile.box(0,h+.068,0,w+.084,.138,.74,0x9b9991,STONE)
  const pal=[0x263245,0x867388,0x475373,0x325378,0x793b57,0x8b8a99,0x768fa5,0x424665,0xbabfc3,0x6a2b38,0x384c62]
  const n=Math.ceil(w/3.2),dx=w/n
  let prev=[-w*.5,0,.328],top=[-w*.5,h,.328]
  for(let i=1;i<=n;i++){
    const end=i===n?w*.5:-w*.5+dx*i
    const q=[end,0,.328],p=[end-(i===n?0:dx*(r()-.46)),h,.328]
    const m=[(prev[0]+end)/2,h*(.13+r()*.7),.331]
    for(let [a,b] of [[prev,q],[q,p],[p,top],[top,prev]])tile.tri(a,b,m,pal[Math.floor(r()*pal.length)])
    if(i%3!==0){
      const b=i%2?prev:top,e=i%2?p:q
      const k=i%3===1?.071:.136
      tile.quad([b[0],b[1],.347],[b[0]+k,b[1],.347],[e[0]+k,e[1],.347],[e[0],e[1],.347],i%2?0xe0dcd4:0x839eb7)
    }
    prev=q;top=p
  }
  each(Math.ceil(w/19),w*.77,(a,i)=>{
    const rad=Math.min(h*.47,1.34),c=i%3===0?0xbd432b:0x132237
    if(i%2)tile.sphere(a,h*.43,.34,rad*.67,rad*.67,.046,c,0,11,5)
    for(let n=0;n<13;n++){
      const pt=t=>[a+Math.cos(t)*rad,h*.52+Math.sin(t)*rad,.372]
      tile.beam(pt(n*.36),pt((n+1)*.36),.082,c,0,4)
    }
  })
}
function soviets(g,b,d,level){
  const f=g.frame(region[0],32.16,region[1],region[2]),h=35.38
  // The central ground-floor projection in the outline is a canopy. Only
  // the long narrow bar extends through all ten levels.
  f.box(0,15.36,-4.93,102.6,39.14,15.31,0xb8b9b6,STONE)
  f.box(0,h-.54,-4.92,102.92,1.09,15.76,0xe2e0db,STONE)
  f.box(0,h+.065,-4.93,101.96,.21,14.57,0x838687,ROOF)
  f.box(20.32,14.8,-14.56,9.43,37.56,6.1,chalk,STONE)
  f.box(20.31,h,-11.2,8.57,2.4,12.77,edge,METAL)
  for(let t of [-1,1]){
    const e=f.frame(51.38*t,0,-4.92,-t*Math.PI/2)
    e.box(0,h/2-1,0,15.92,h+2,.43,0xeeede8,STONE)
    e.box(.02,h*.493,.24,1.02,h*.99,.102,0x7c8793,GLASS)
    if(level===0)joints(e,0,0,.223,15.9,35.3,8,19,0xc2c1bf)
    const a=t===1?f.frame(0,0,2.82):f.frame(0,0,-12.71,Math.PI)
    panes(a,0,.42,0,100.9,33.75,75,10,level,0x7897bf,0x607889,.067)
    a.box(0,.115,.04,101.74,.797,.327,0x3d4447,STONE)
    if(level<2){
      for(let i=0;i<10;i++){
        const y=.46+3.376*i
        a.box(0,y+2.917,.091,100.68,.773,.071,0x85a4c6,GLASS)
        a.face(0,y+2.54,.146,100.69,.066,0x3e576a,METAL)
      }
      for(let i=0;i<=75;i++)a.box((i-37.5)*100.91/75,17.42,.213,i%3===0?.112:.061,33.55,.135,i%3===0?0x979ca1:0x4f677c,METAL)
    }
  }
  f.box(0,1.74,10.25,22.4,3.62,14.81,0x405260,GLASS)
  f.box(0,3.94,10.44,23.4,1,16.05,0x383e42,METAL)
  f.box(0,3.53,10.45,23.7,.091,16.14,0xd4d2ca,STONE)
  f.box(0,4.449,10.38,23.64,.11,16.26,0x969898,METAL)
  for(let j of [-1,1])f.box(j*11.12,1.74,10.28,.613,3.64,14.9,0x42464c,METAL)
  f.box(0,22.26,3.42,34.49,2.03,.511,0xcec9bd,METAL)
  f.box(0,22.26,3.7,34.09,1.711,.166,0x21333f,GLASS)
  f.box(0,31.76,3.39,4.85,6.07,.57,0x31363a,METAL)
  arms(f,0,31.8,3.73,2.09,true)
  flag(f,-7,35.39,1.5,0,1.26);flag(f,7,35.39,1.5,1,1.26)
  f.box(0,-2.998,26.49,113,6,53.02,0xb7b6ae,STONE)
  f.box(-65.15,-3.01,29.5,17.3,6.01,59,0xb7b6ae,STONE)
  if(level>1)return
  sign(f,0,21.998,3.977,'ПРАВИТЕЛЬСТВО ПЕРМСКОГО КРАЯ',.711,32.9,0xc7af76,level)
  for(let i of [-6.36,0,6.36])entrance(f,i,.071,17.793,5.21,3)
  const right=f.frame(20,0,-17.78,Math.PI)
  panes(right,0,1.4,.01,7.51,32.1,4,9,level)
  panes(f,0,.19,17.692,21.13,3.12,19,1,level,blue,metal)
  steps(f,0,.013,53.04,44,18,.163,.4)
  const north=f.frame(-73.8,0,0,Math.PI/2)
  // Local +X here is the promenade depth.
  steps(north,32.5,.01,0,13,19,.183,.4)
  north.beam([32.5,.96,0],[32.5,-2.51,7.61],.067,0xbdbdbe,METAL)
  each(6,7.5,u=>north.cylinder(32.5,-(u+3.75)*.458,u+3.75,.047,1.01,0xb1b1ad,METAL,6))
  // Intermediate terraces step out either side of the centre stair.
  for(const [a,w,h,id] of [[12.91,25.82,2.49,32],[49.02,19.89,2.99,53]]){
    mosaic(north,a,-1.74,.17,w,1.93,id)
    north.box(a,-3.046,3.91,w,2.61,7.21,0x8b969b,STONE)
    north.box(a,-1.76,3.91,w,.08,7.21,0xd7d4c8,STONE)
    mosaic(north,a,-1.74-h,7.34,w,h+.07,id*113)
    const side=north.frame(a+(a<26?.5:-.5)*w,0,3.95,(a<26?-1:1)*Math.PI*.5)
    side.face(0,-2.532,.028,7.51,1.627,0x6793af)
  }
  mosaic(f,-65.15,-3.71,59.22,17.3,3.99,33)
  for(let t of [-1,1]){
    mosaic(f,t*39.42,-3.6,53.29,34.47,3.81,t*1222)
    f.box(t*28.1,.117,17,29.6,.287,7.35,edge,STONE)
    f.box(t*28.1,.253,17,29.12,.145,6.96,0x666f3d)
    each(6,24.32,(u,i)=>spruce(f,t*(u+28.1),.28,16.97,9.79+Math.sin(i*4.48)*2.28,level))
    if(!level)for(let i=0;i<3;i++){
      const x=t*24.19,z=24.61+i*11.8
      f.cylinder(x,.09,z,.082,4.16,0x666565,METAL,6)
      f.sphere(x,4.45,z,.33,.39,.33,0xf1e9cf,LIGHT)
    }
  }
  if(!level){
    for(let i=-15;i<=15;i++)f.plane(i*3.67,.019,26.5,.033,52.7,0x97938d)
    for(let i=1;i<15;i++)f.plane(0,.02,i*3.49,112.75,.038,0x97938d)
  }
}
// Glazed raised connector between the hall and the main building.
function connector(g,b,d,level){
  const f=g.frame(d.x,36.76,d.z,d.a)
  f.box(0,1.62,0,d.w,3.33,d.d,0xbab8ad,STONE)
  for(const t of [0,Math.PI])panes(f.frame(0,0,0,t),0,.62,d.d*.5+.011,d.w-.25,1.97,8,1,level)
}
export const civic={
  89808490:assembly,1380275088:stage,117086281:soviets,81081083:organ,117086282:connector
}

// Ленина, 23. The historical corner fronts both Ленина and Сибирская.
function cityWing(f,w,n,main,level){
  const pink=0xb87970,red=0x9b5f58,trim=0xefece4,foot=0x684640
  const dx=(w-1.3)/n
  f.box(0,10.24,0,w,21.63,.357,pink,STONE)
  f.box(0,1.63,.119,w,5.36,.393,red,STONE)
  f.box(0,-.124,.123,w,1.824,.592,foot,STONE)
  for(const [y,h,t] of [[.89,.11,.61],[4.33,.24,.84],[4.58,.19,1],[15.45,.24,.82],[15.72,.125,.72],[20.37,.29,.91],[20.76,.26,1.16],[21.12,.17,1.39]])f.box(0,y,.13,w+.31,h,t,trim,STONE)
  if(level===2)return
  if(!level)joints(f,0,1,.34,w,3.13,n*2,5,0x86514d)
  for(let j=0;j<=n;j++){
    const x=(j-n*.5)*dx,u=x+dx*.5
    const side=j===0||j===n
    const large=main&&Math.abs(x)<11
    f.box(x,10.02,.363,side?1.25:large?.862:.68,10.71,.44,trim,STONE)
    if(!level){
      each(4,side?.947:.533,t=>f.box(x+t,10.04,.591,.057,10.29,.064,0xdcdad2,STONE))
      f.box(x,15.21,.447,side?1.51:1.03,.35,.63,trim,STONE)
      f.box(x,4.96,.43,side?1.45:.91,.41,.53,trim,STONE)
    }
    f.box(x,18.11,.24,.334,4.55,.333,trim,STONE)
    if(j%2===1)f.box(x,21.56,-.036,.88,.91,.55,0xdbd4c8,STONE)
    if(j===n)continue
    if(!main||Math.abs(u)>6.01)frames(f,u,1.52,.375,1.68,2.093,level,trim,0x414950)
    if(!level)arch(f,u,5.68,.298,1.52,3.32,trim,blue)
    else frames(f,u,5.68,.384,1.52,3.32,level,trim,blue)
    frames(f,u,11.26,.284,1.72,3.31,level,trim)
    frames(f,u,16.48,.309,1.71,3.11,level,trim)
    if(!level){
      f.box(u,19.72,.357,2.12,.132,.29,trim,STONE)
      f.box(u,10.83,.357,1.91,.093,.166,trim,STONE)
    }
  }
  if(!main){
    const a=f.frame(8.9,0,.575,Math.PI*.5)
    a.box(-1.03,5.86,0,2.1,1.64,.257,0x292724,METAL)
    for(let j of [-1,1]){
      const clock=a.frame(-1.1,5.86,.14*j,j===1?0:Math.PI)
      clock.face(0,0,.01,1.81,1.494,0xe0d7b1)
      clock.beam([0,0,.042],[.21,.361,.042],.045,0x343632,METAL,4)
      clock.beam([0,0,.043],[-.4,-.24,.043],.038,0x343632,METAL,4)
      each(13,TAU,t=>clock.box(Math.cos(t)*.615,Math.sin(t)*.615,.04,.054,.062,.047,0x3a372f,METAL))
    }
    return
  }
  f.box(0,10.91,.48,20.58,20.95,.626,0xb97870,STONE)
  for(let i=-2;i<=2;i++){
    const u=i*dx
    frames(f,u,16.52,.883,1.79,3.18,level,trim)
    frames(f,u,11.22,.883,1.79,3.27,level,trim)
    frames(f,u,5.45,.883,1.92,3.41,level,trim)
  }
  each(6,dx*5,x=>{
    f.box(x,12.63,.989,.856,15.49,.68,trim,STONE)
    f.box(x,20.11,1.2,1.07,.476,.66,trim,STONE)
    if(!level)each(4,.594,u=>f.box(x+u,12.44,1.331,.079,14.6,.067,0xd5d1ca,STONE))
  })
  f.box(0,21.01,.548,21.36,.813,2.05,trim,STONE)
  f.box(0,22.43,.339,18.66,2.26,1.15,trim,STONE)
  each(5,14.48,u=>f.box(u,22.53,.927,3.04,1.76,.169,pink,STONE))
  f.box(0,23.68,.39,19.025,.276,1.45,trim,STONE)
  arms(f,0,22.37,1.161,.811)
  flag(f,0,23.75,0,0,.898);flag(f,-3.72,23.75,0,1,.798);flag(f,3.72,23.75,0,2,.789)
  f.box(0,2.34,1.064,12.63,4.61,1.45,foot,STONE)
  f.box(0,4.524,1.693,13.142,.545,3.18,trim,STONE)
  for(let x of [-3.57,0,3.57]){
    f.box(x,1.98,1.86,2.21,3.46,.31,0x38251e,WOOD)
    for(let s of [-1,1]){
      f.face(x+s*.505,2.52,2.036,.815,1.88,0x343232,GLASS)
      f.box(x+s*.091,1.88,2.143,.044,.496,.091,brass,GOLD)
    }
  }
  steps(f,0,.36,1.99,11,5,.137,.29,false)
  print(f,0,4.545,3.38,'АДМИНИСТРАЦИЯ ГОРОДА ПЕРМИ',.378,11.34,0x5d4931)
  for(let s of [-1,1]){
    f.box(s*5.44,2.451,1.85,1.022,1.022,.192,brass,METAL)
    f.box(s*6.99,2.919,.978,.286,.69,.49,0xf9dea9,LIGHT)
  }
  f.box(w*.5-3.16,3.84,.46,2.39,.481,.091,0x234f84)
  print(f,w*.5-3.16,3.851,.525,'ЛЕНИНА 23',.312,2.235,0xffffff)
}
function cityHall(g,b,d,level){
  const f=g.frame(d.x,47.88,d.z,d.a-Math.PI)
  slab(g,d,68.88,0xaa736b)
  cityWing(f.frame(6.98,0,24.47),60.14,15,true,level)
  cityWing(f.frame(37.16,0,1.64,-Math.PI/2),45.51,11,false,level)
  f.box(7,21.46,12.46,59.76,.96,22.32,0x71777b,ROOF)
  f.box(27,21.42,-9.66,18.59,.89,23.09,0x747779,ROOF)
  if(level>1)return
  const back=f.frame(27.6,0,-21.41,Math.PI)
  const side=f.frame(-23.36,0,6.47,Math.PI/2)
  for(const [a,n] of [[back,4],[side,8]])each(n,n*3.38,x=>{
    for(let i=0;i<4;i++)frames(a,x,1.5+5.08*i,.056,1.62,2.69,level)
  })
  const gate=f.frame(-30.16,0,15.32)
  each(2,8.91,x=>{
    gate.box(x,2.33,0,1.21,5.35,.789,0xb1756a,STONE)
    for(let y of [4.73,5.06,5.29])gate.box(x,y,0,1.69,.151,1.12,cream,STONE)
  })
  if(!level){
    each(38,7.74,t=>gate.box(t,1.89,0,.051,4.1-.063*t*t,.095,0x443c38,METAL))
    for(let y of [.37,1.76,3.16])gate.box(0,y,0,7.86,.056,.147,0x473e39,METAL)
  }
}
civic[136743145]=cityHall
