import {ground,TAU,clamp,hash,rand,pick} from './geo'
import {WHITE,STONE,METAL,GLASS,WINDOW,LIGHT,WOOD,BRICK,ROOF,GOLD,BARK,UP,WALL,tint} from './mesh'
import {trim,sand,baseStone,patina,bronze,glass,each,letters,stairs,column,cornice,hipped,pediment,arch,portico,glazing,entrance,cross,dome,clockFace} from './architecture'
const PI=Math.PI
function classicWing(f,w,h,d,col,n,r=2){
  f.box(0,h/2-1,0,w,h+2,d,col,STONE)
  f.box(0,-.84,0,w+.41,3.09,d+.42,baseStone,STONE)
  cornice(f,w,d,h)
  for(let s of [0,PI]){
    const side=f.frame(0,0,0,s)
    for(let j=0;j<r;j++)each(n,w-4.3,(x,i)=>{
      const y=1.48+j*(h-1.7)/r,ww=Math.min(2,w/n*.53),hh=(h-1.8)*.69/r
      if(j===r-1)arch(side,x,y,d*.5+.036,ww,hh)
      else{
        side.face(x,y+hh/2,d*.5+.03,ww+.3,hh+.22,trim,STONE)
        side.face(x,y+hh/2,d*.5+.064,ww,hh,glass,WINDOW)
        side.box(x,y+hh/2,d*.5+.14,.08,hh,.11,trim,METAL)
        side.box(x,y+hh*.65,d*.5+.14,ww,.08,.11,trim,METAL)
        side.box(x,y-.095,d*.5+.14,ww+.56,.19,.37,trim,STONE)
      }
      if(j===0&&i<n-1&&i%2===0)side.box(x+(w-4.3)/(n-1)*.5,h/2+.08,d/2+.115,.45,h-.83,.25,trim,STONE)
    })
  }
  hipped(f,w+.3,d+.3,h+.16,Math.min(3,d*.18))
}
function cathedral(g,b,d,level){
  const f=g.frame(284.25,d.y-.07,-1834.2,-.472)
  const fill=0xf4cb76
  classicWing(f.frame(12,0,0),70,13.25,18.85,fill,18)
  f.cylinder(46,-3,0,9.36,16.25,fill,STONE,12)
  f.cylinder(46,13,0,9.97,2.82,patina,ROOF,12,.6)
  const transept=f.frame(-15,0,0)
  classicWing(transept,23,18.2,28,fill,6)
  for(let s of [-1,1]){
    const side=transept.frame(0,0,s*13.55,s<0?PI:0)
    portico(side,18.1,1.1,1.86,14.2,6,true,trim,2.3)
    stairs(side,18.5,7,2.71)
    const link=f.frame(-30,0,s*16.8)
    link.box(0,4.24,0,6.4,10.4,13.8,fill,STONE)
    cornice(link,6.4,13.8,9.48)
    hipped(link.frame(0,0,0,PI/2),14,6.7,9.65,1.4)
  }
  const drum=f.frame(-11,19.3,0)
  drum.cylinder(0,-.61,0,9,1.4,trim,STONE,32)
  drum.cylinder(0,.76,0,7.6,8,fill,STONE,32)
  for(let j=0;j<16;j++){
    let s=drum.frame(0,0,0,j*TAU/16)
    arch(s,0,1.71,7.6,1.42,5.2)
    s.box(1.36,4.52,7.51,.43,7.39,.33,trim,STONE)
  }
  drum.cylinder(0,8.16,0,8.02,.88,trim,STONE,32)
  dome(drum,0,8.94,0,8.17,7.95,0x557f71)
  drum.cylinder(0,16.54,0,1.53,2.33,fill,STONE,12)
  dome(drum,0,18.83,0,1.74,1.45,0x507869,16)
  cross(drum,0,20.22,0,1.37)
  // Square belfry, receding open arcades, gilded needle. Overall height about 73 m.
  const tower=f.frame(-32.1,0,0,PI/2)
  const tiers=[[0,15.8,15,4.52],[16.8,12.85,12.28,5.1],[30.3,10.53,10.24,4.46],[41.7,8.51,8.18,3.88]]
  for(let j=0;j<tiers.length;j++){
    const [y,w,h,aw]=tiers[j],t=tower.frame(0,y,0)
    t.box(0,h*.5,0,w,h+.87,w,fill,STONE)
    cornice(t,w,w,h+.19,trim,1.29)
    for(let k=0;k<4;k++){
      const s=t.frame(0,0,0,k*PI*.5)
      const z=w*.5
      arch(s,0,j?.85:1.02,z+.033,aw,h-1.74,trim,0x1c252a,j===0)
      for(let sign of [-1,1]){
        const px=sign*(w/2-1.28)
        s.box(px,h/2,z+.12,1.6,h-.38,.37,trim,STONE)
        if(level<2)column(s,px,.41,z+.68,.48-j*.045,h-1.19)
        else s.box(px,h*.5,z+.57,.89,h-.91,.98,trim,STONE)
      }
      if(j<2)pediment(s,w+.86,h+.38,z+1.51,2.19,fill,trim,1.7)
      if(!j)stairs(s,9,7,z+1.17)
    }
    t.box(0,h+.63,0,w+.51,.62,w+.51,0x4b7266,ROOF)
  }
  tower.cylinder(0,50.62,0,4.59,1.4,fill,STONE,16)
  tower.cylinder(0,51.91,0,4.92,.41,trim,STONE,16)
  dome(tower,0,52.21,0,4.71,4.4,0x497d70,20)
  tower.cylinder(0,56.52,0,1.51,1.46,bronze,GOLD,16,1.05)
  tower.cylinder(0,57.87,0,1.02,11.49,0xf1bd48,GOLD,16,.092)
  tower.sphere(0,69.49,0,.48,.48,.48,0xf8cd67,GOLD)
  cross(tower,0,69.7,0,1.47)
}
function opera(g,b,d,level){
  const f=g.frame(937,43.14,-1780.38,-.479)
  const c=0xf0d298
  const wing=f.frame(0,0,-1.38,-PI/2)
  classicWing(wing,62,14.6,41.3,c,14,2)
  f.box(0,16.7,-10,31.2,7.4,31.5,0xdcc399,STONE)
  cornice(f.frame(0,0,-10),31.2,31.5,20.61)
  hipped(f.frame(0,0,-10),31.73,31.65,20.85,1.76,0x69756b)
  f.box(0,20.85,-15.43,23,6,14.3,0xd3bd9f,STONE)
  f.box(0,23.89,-15.43,23.88,.61,15.16,0x68746e,ROOF)
  const face=f.frame(0,0,29.78)
  face.box(0,.48,0,42,1.36,8,0xb4a898,STONE)
  face.box(0,7.95,-1.4,40.87,13.74,3,c,STONE)
  stairs(face,32.3,9,3.46,.17,.43)
  for(let side of [-1,1]){
    arch(face,side*16.61,2.1,.16,2.49,6.7)
    face.box(side*16.61,9.79,.36,3.38,.36,.58,trim,STONE)
    face.box(side*18.91,7.98,.35,.68,12.78,.7,trim,STONE)
    face.box(side*14.35,7.98,.35,.68,12.78,.7,trim,STONE)
    column(face,side*12.81,1.6,1.12,.56,11.5)
  }
  each(5,18.62,x=>{
    arch(face,x,1.51,.37,2.5,5.17,trim,0x5a4537,true)
    arch(face,x,7.37,.32,2.02,4.06)
  })
  portico(face,25.6,1.48,4.11,11.5,6,true,trim,5.75)
  face.box(0,13.56,4.93,23.89,.87,.16,0xf2e4c5,STONE)
  if(level<=1)letters(face,0,13.31,5.044,'ТЕАТР ОПЕРЫ И БАЛЕТА',.52,20,0x89663c,.06,GOLD)
  for(let x of [-11.77,0,11.77]){face.box(x,15.15+(!x?3.13:0),4.11,1.16,.46,1.23,trim,STONE)}
}
function riverPort(g,b,d,level){
  const f=g.frame(1271.2,4.55,-2307,-.486)
  const c=0xf0c479
  const w=f.frame(12.2,0,-1.3)
  classicWing(w,91,10.4,23,c,24)
  const core=f.frame(-18,0,0)
  core.box(0,5.58,0,30.42,17.82,28.7,c,STONE)
  cornice(core,30.42,28.7,14.55)
  hipped(core,30.63,29,14.93,1.93,0x677472)
  const extension=f.frame(-48.46,0,2.1)
  extension.box(0,4.09,0,30.9,14.3,15.1,c,STONE)
  cornice(extension,30.9,15.1,11.38)
  hipped(extension,31,15.54,11.5,1.72,0x708684)
  for(const s of [1,-1]){
    const entry=core.frame(0,0,s*14.38,s>0?0:PI)
    for(let j of [-1,1]){
      for(let i=0;i<3;i++)entry.box(j*(9.47+i*2.3),7.07,.19,.51,14.45,.38,trim,STONE)
      arch(entry,j*11.81,4.86,.22,1.83,6.55)
    }
    each(3,11.8,x=>{
      arch(entry,x,4.67,.06,3.9,6.85)
      entrance(entry,x,1.11,.11,4.07,3)
    })
    entry.box(0,4.41,1,18.7,.34,2.13,trim,STONE)
    entry.box(0,12.41,.16,29.95,.46,.35,trim,STONE)
    letters(entry,0,12.97,.27,'РЕЧНОЙ ВОКЗАЛ',1.06,22,0x643828,.21,METAL,.125)
    stairs(entry,21.9,s>0?7:16,.1,.169,.389)
    const colonnade=extension.frame(0,0,s*7.59,s>0?0:PI)
    glazing(colonnade,0,.3,.09,29.67,10.7,14,3)
    each(8,29.24,x=>column(colonnade,x,-.26,.82,.39,11.14))
  }
  f.cylinder(-18,16.2,0,.083,6,0x797972,METAL,7)
}
function theatre(g,b,d,level){
  const f=g.frame(-829,18.1,-905,-.31-PI/2)
  f.box(0,5.88,-2,53.91,15.8,84,0xcbc5bb,STONE)
  f.box(0,15.17,-10,41.54,10.92,43,0xaea797,STONE)
  f.box(0,21,-15,27.8,11.61,22,0xb5aea0,STONE)
  f.box(0,26.89,-15,28.04,.42,22.3,0x5d6265,ROOF)
  f.box(0,13.91,0,55.3,.67,88,trim,STONE)
  f.box(0,14.64,0,55,.96,87.95,0xc5b9a4,STONE)
  const port=f.frame(0,0,40)
  glazing(port,0,1.16,.22,52.41,10.91,38,5,0x3f3d3b,0x354953)
  each(13,52,x=>port.box(x,7.15,3.49,1.16,13.94,1.28,0xf1eee3,STONE))
  each(5,32,x=>entrance(port,x,1.33,.48,4.81))
  port.box(0,12.85,2,55.21,1.67,4.6,trim,STONE)
  letters(port,0,12.29,4.39,'ТЕАТР-ТЕАТР',1.17,20,0xb73127,.072,METAL,.15)
  port.box(0,.95,2,55,.9,5.4,0xbcae9f,STONE)
  stairs(port,54.2,8,4.71,.17,.51)
  for(const s of [-1,1]){
    const wing=f.frame(s*27,0,4,-s*PI/2)
    glazing(wing,0,2,.02,54,8.06,28,4)
    each(18,73.23,x=>wing.box(x,6.8,.38,.94,13.6,1.18,0xdedbd0,STONE))
  }
}

const ivory=0xf2eddf,iron=0x42484b
function tileWall(f,x,y,z,w,h,cc=0xe2dbce,bay=1.28) {
  f.face(x,y+h/2,z,w,h,cc,STONE)
  const m=Math.round(w/bay),n=Math.round(h/(bay*.55))
  for(let j=0;j<=n;j++)f.face(x,y+h*j/n,z+.022,w,.026,tint(cc,.73))
  for(let j=0;j<=m;j++)f.face(x+w*(j/m-.5),y+h/2,z+.022,.023,h,tint(cc,.73))
}
function rail(f,w,z,n,h=.17,s=.38){
  for(const x of [-w/2,w/2]){
    for(let j=0;j<=n;j+=2)f.cylinder(x,(n-j)*h-.12,z+j*s,.041,1.1,0x9c9d97,METAL,6)
    for(const offset of [.45,.98])f.beam([x,n*h+offset,z],[x,offset,z+n*s],.048,0x9c9d97,METAL,6)
  }
}
function ural(g,b,d,level){
  // Фадеева, 7. The two halls meet at the glazed lobby facing the square.
  const f=g.frame(-22744,10.04,-3422,.21),c=0xe5dfcf,cc=0xe9e7dd
  f.box(8,4,-12,29,13,57,c,STONE)
  f.box(8,10.5,-12,29.5,.55,57.4,0x8a8781,ROOF)
  f.box(12,9,-16,22,9,28,0xe2dbca,STONE)
  f.box(12,13.67,-16,22.38,.5,28.46,0x838584,ROOF)
  f.box(15.4,4,7,22.4,13.3,27.4,c,STONE)
  f.box(15.4,10.78,7,22.73,.29,27.7,0xa09b94,ROOF)
  f.box(-12,4,7.4,24,12.99,12.84,c,STONE)
  f.box(-18.8,3.93,22.66,14.4,13.2,43.12,c,STONE)
  f.box(-18.8,10.53,22.66,15.2,.26,43.35,iron,ROOF)
  const main=f.frame(-26,0,22.63,PI/2)
  main.box(0,2.41,.2,42.98,4.76,.59,cc,STONE)
  glazing(main,0,.92,.54,22,3.86,15,2)
  for(let s of [-1,1]){
    tileWall(main,16.2*s,.11,.53,10.5,5.25,c)
    each(3,6,x=>glazing(main,x+16.2*s,1.32,.59,1.81,2.56,2,2))
  }
  each(4,20.4,x=>main.box(x,2.62,2.68,.87,5.1,.87,ivory,STONE))
  for(let x of [-6.6,0,6.6])entrance(main,x,1.02,.68,4.04,3)
  main.box(0,.45,1.96,31.2,1.17,4.14,0xbdb6a7,STONE)
  main.box(0,5.21,2,43,1.2,4.08,cc,STONE)
  main.box(0,8,1.6,43,4.23,3.3,c,STONE)
  tileWall(main,0,4.72,3.27,43,5.76,c)
  main.box(0,10.22,2.1,43.52,.48,4.21,cc,STONE)
  glazing(main,0,5.89,3.33,22.84,3.83,15,3,0xdeddd8,0x314957)
  each(6,19.65,(x,i)=>glazing(main,x+Math.sign(x)*10.1,6.11,3.33,1.92,3.15,2,3))
  for(let x of [-20.8,20.8,-11.71,11.71])main.box(x,7.94,3.58,.46,4.27,.65,cc,STONE)
  main.box(0,5.29,3.79,23.53,1.11,.67,cc,STONE)
  if(level<=1)letters(main,0,4.97,4.21,'ДВОРЕЦ КУЛЬТУРЫ УРАЛ',.56,18,0x7c4642,.081,METAL,.135)
  stairs(main,30.75,6,3.92,.17,.42)
  rail(main,1.65,3.93,6,.17,.42)
  for(const x of [-11.1,11.1])rail(main.frame(x,0,0),1.61,3.93,6,.17,.42)
  const wing=f.frame(-6.51,0,-19.5,PI/2)
  tileWall(wing,0,-.31,.013,41.41,10.75,c)
  glazing(wing,-1.7,1.53,.054,32.64,8.04,18,5,ivory,0x4c656e)
  each(7,32.88,x=>wing.box(x-1.7,5,.22,.31,9.92,.52,cc,STONE))
  wing.box(0,10.39,0,42,.59,1.16,cc,STONE)
  const end=f.frame(-18.8,0,44.28)
  for(let j=0;j<2;j++)each(4,10,x=>glazing(end,x-1,1.27+4.63*j,.04,2,3.08,2,3))
  const side=f.frame(22.58,0,-15,-PI/2)
  each(10,46,x=>{for(let y of [1.4,5.8])glazing(side,x,y,.055,2.32,2.53,2,2)})
}
function kirov(g,b,d,level){
  const f=g.frame(-16393.5,14.45,253,2.39),cc=0xe3e3de
  f.box(0,4.82,-1.16,35.66,17.45,74.72,cc,STONE)
  f.box(0,13.47,-1.16,36.22,.64,74.91,0x8a8f8f,ROOF)
  f.box(0,16.13,-19.15,24.36,7.85,23.2,0xcad0cc,STONE)
  f.box(0,20.21,-19.15,24.94,.47,23.74,0x808485,ROOF)
  const a=f.frame(0,0,36.23)
  a.box(0,.16,2.31,35.93,1.04,5.21,0xb3aba1,STONE)
  stairs(a,35.73,4,4.85,.17,.42)
  a.box(0,2.46,1,35,4.14,2.1,0x465355,GLASS)
  glazing(a,0,.68,2.08,33.78,3.51,25,2,0xd6dcde)
  for(let x of [-10,0,10])entrance(a,x,.68,2.27,4.8)
  each(8,33.86,x=>a.box(x,2.41,3.37,.51,4.39,.53,cc,STONE))
  a.box(0,4.55,2.45,36.79,.75,4.95,ivory,STONE)
  a.box(0,9.28,1.82,36.4,8.94,3.91,cc,STONE)
  glazing(a,0,4.97,3.82,35.4,6.98,30,4,ivory,0x345263)
  each(11,35.85,x=>a.box(x,8.63,4.1,.37,7.84,.53,ivory,STONE))
  a.box(0,12.93,4.02,36.7,2.11,.59,ivory,STONE)
  a.box(0,14.09,2.24,37.11,.29,5.26,0xadaea7,METAL)
  letters(a,0,12.51,4.42,'ДВОРЕЦ КУЛЬТУРЫ ИМЕНИ КИРОВА',.76,32,0xa3312d,.115,METAL,.08)
  a.cylinder(0,14.22,2,.067,5.4,0x6c7272,METAL)
  for(let i=0;i<3;i++)a.face(1.3,19.38-i*.55,2,2.6,.552,[0xf6f3e9,0x325493,0xb8413e][i])
  for(const s of [-1,1]){
    const side=f.frame(s*17.86,0,0,-s*PI/2)
    for(let y of [.1,4.75,9.18])each(16,68,(x,j)=>{
      if(j>4&&j<10)return
      glazing(side,x,y,.025,2.33,2.97,2,2,ivory)
    })
    side.box(0,12.97,.19,77,.87,.44,ivory,STONE)
    each(13,71,x=>side.box(x,5.29,.28,.34,15.89,.66,ivory,STONE))
  }
  const back=f.frame(0,0,-38.55,PI)
  each(8,29.71,x=>{for(let y of [-1.85,3.1,7.83])glazing(back,x,y,.07,2.44,3.28,3,2)})
}
function rotunda(g,b,d,level){
  const f=g.frame(1177.6,d.y,-607.5,-.48)
  f.cylinder(0,-.71,0,6.32,1,baseStone,STONE,36)
  f.cylinder(0,.21,0,5.98,.33,trim,STONE,36)
  for(let i=0;i<12;i++)column(f.frame(0,0,0,TAU*i/12),0,.53,5.06,.31,6.9,ivory)
  f.lathe(0,7.4,0,[[0,5.61],[.35,5.71],[.41,5.84],[.88,5.84],[1,6.06],[1.22,6.06],[1.22,0]],ivory,STONE,36)
  dome(f,0,8.61,0,5.94,2.62,0x537b75,24)
  f.cylinder(0,11.03,0,.21,1.75,0x807367,METAL,8,.034)
  f.sphere(0,12.72,0,.14,.18,.14,0xdba843,GOLD)
}
function planetarium(g,b,d,level){
  const f=g.frame(2455,62.79,-2149,-.47)
  f.cylinder(-7,-2.64,-2.23,10.25,8.72,0xe4dfd2,STONE,36)
  f.cylinder(-7,5.69,-2.23,10.36,.72,0x6d838c,METAL,36)
  dome(f,-7,6.39,-2.23,10.16,8.79,0xbec6c8,32)
  f.box(5,1.78,3.84,22.24,7.51,11.14,ivory,STONE)
  f.box(11.37,1.72,-2.23,10.69,8.18,11.61,0xbfc7cb,STONE)
  f.box(3.62,5.52,4.82,25.63,.4,11.04,ivory,STONE)
  const front=f.frame(4.73,0,9.49)
  glazing(front,0,.28,.045,21.82,4.89,17,3,0xa6aba8)
  entrance(front,0,.65,.2,5.73)
  stairs(front,7,4,.52)
  letters(front,0,5.73,.92,'ПЛАНЕТАРИЙ',1.12,18,0x3878a8,.097,METAL,.25)
  for(let i=-1;i<=1;i++)front.cylinder(i*5.81,5.62,.71,.055,1.53,iron,METAL,6)
  front.box(0,6.12,.83,12.87,.056,.14,iron,METAL)
}
function circus(g,b,d,level){
  const f=g.frame(2718,67.01,-2309,-.48)
  const a=f.frame(-2,0,29)
  a.cylinder(0,-1.24,0,29.85,8.64,0x92a3a4,GLASS,52,30.32)
  a.lathe(0,7.36,0,[[0,30.27],[1.5,31.32],[3.24,31.26],[3.28,27.44],[4.18,26.91],[8.54,23.16],[13.7,16.5],[17.75,5.42],[18.21,1.21],[18.25,0]],0x98a7a8,METAL,52)
  for(let j=0;j<52;j++){
    const r=a.frame(0,0,0,TAU*j/52)
    r.box(0,3.61,30.29,.64,7.85,.89,trim,STONE)
    r.box(0,9.21,31.23,3.83,2.61,.28,(j%3===0?0xe6c9a0:0xe0d4b6),STONE)
    if(j%2===0){
      r.beam([0,10.92,27.53],[0,15.98,23.29],.116,ivory,METAL)
      r.beam([0,15.98,23.29],[0,21.19,16.67],.116,ivory,METAL)
      r.beam([0,21.19,16.67],[0,25.23,5.44],.11,ivory,METAL)
    }
  }
  a.cylinder(0,25,0,3.41,1.33,trim,METAL,16)
  a.cylinder(0,26.2,0,.16,6.23,iron,METAL)
  a.box(0,5.37,29,26.14,.61,8.45,ivory,STONE)
  for(let i=-1;i<=1;i++)entrance(a,i*5.49,.56,30.36)
  stairs(a,26,4,30)
  for(let i=0;i<4;i++){
    let r=a.frame(0,0,0,(1.5-i)*.134)
    letters(r,0,8.19,31.76,'ЦИРК'[i],2.3,3.9,0xb54126,.21,METAL)
  }
  const aux=f.frame(-4,-.5,-18.5)
  aux.box(0,4,0,43,13.9,15.5,0xd9ced0,STONE,0)
  aux.box(-22.88,3.51,-30.7,12.68,13.7,60,0xc6bdb5,STONE)
  aux.box(1,4,15,23,13.8,26.4,0xaba59a,STONE)
  aux.box(46,3.41,-6.69,15.77,13.63,40.08,0xd3c9b7,STONE,.456)
  aux.box(30,3.41,-36.1,56,13.6,8.3,0xd3c9b7,STONE,.456)
  aux.box(0,11.22,0,43.6,.43,16.3,0x909392,ROOF)
  each(11,37,x=>{for(let y of [.82,4.17,7.6])glazing(aux,x,y,-7.83,2.2,2.28,2,1)})
}

function onion(f,x,y,z,r,h,paint,material=ROOF){
  const p=[[0,.68],[.06,.69],[.19,.91],[.34,1],[.5,.95],[.61,.78],[.78,.38],[1,.055]]
  f.lathe(x,y,z,p.map(([a,b])=>[a*h,b*r]),paint,material,20)
  for(let i=0;i<12;i++)for(let j=2;j<p.length;j++){
    const a=TAU*i/12
    const v=([k,l])=>[x+Math.cos(a)*l*r,y+k*h,z+Math.sin(a)*l*r]
    f.beam(v(p[j-1]),v(p[j]),.024*r,tint(paint,1.11),METAL,4)
  }
  f.sphere(x,y+h,z,.18*r,.19*r,.18*r,0xe8c273,GOLD)
  cross(f,x,y+h+.18*r,z,clamp(.49*r,.61,1.21))
}
function mosque(g,b,d,level){
  const c=0x7bb492,green=0x346552
  const f=g.frame(-148,36.28,-1574,-.96)
  const a=f.frame(-.5,0,4.55)
  a.box(0,4.53,0,20.43,12.81,19.85,c,STONE)
  a.box(0,.24,0,20.65,1.65,20.09,0x9c9890,STONE)
  cornice(a,20.43,19.85,10.96)
  hipped(a,20.61,19.98,11.05,2.09,green)
  for(let j=0;j<4;j++){
    const wall=a.frame(0,0,0,j*PI/2)
    let z=j%2?10.22:9.97
    for(let y of [1.53,5.77])each(5,15.93,x=>arch(wall,x,y,z,1.98,y>5?4.23:3.1))
    each(6,19.76,x=>wall.box(x,5.71,z+.06,.41,10.04,.41,trim,STONE))
    wall.box(0,5.12,z,.34+20,.29,.45,trim,STONE)
    const sp=wall.frame(10,11.18,9.64)
    sp.cylinder(0,0,0,.66,1.27,c,STONE,8)
    sp.cylinder(0,1.28,0,.72,1.69,green,ROOF,8,.06)
    sp.sphere(0,3,0,.11,.13,.11,0xf3d992,GOLD)
  }
  const annex=f.frame(2,0,-9,-.65)
  annex.box(-1,4.88,0,20.1,12.06,6.81,c,STONE)
  cornice(annex,22,6.87,11.02)
  hipped(annex,22,7.18,11.16,1.98,green)
  const t=f.frame(-2.65,0,-14)
  t.cylinder(0,-.6,0,3.18,16.2,c,STONE,8)
  for(let j=0;j<3;j++){
    const k=t.frame(0,15.38+5.11*j,0),r=3.11-j*.44
    k.cylinder(0,0,0,r+.46,.54,ivory,STONE,8)
    k.cylinder(0,.49,0,r,4.61,c,STONE,8)
    for(let q=0;q<8;q++){
      const side=k.frame(0,0,0,(q+.5)*PI/4)
      arch(side,0,1.09,r*.956,1.01,3.15)
      side.box(r*.35,2.71,r*.943,.21,4.94,.17,ivory,STONE)
    }
  }
  t.cylinder(0,30.62,0,2.79,.53,ivory,STONE,16)
  t.lathe(0,31.06,0,[[0,2.85],[1.13,2.03],[6.87,.64],[8.44,.12]],green,ROOF,16)
  t.cylinder(0,39.12,0,.065,2.01,bronze,GOLD,6)
  t.sphere(0,40.04,0,.31,.35,.31,0xeec671,GOLD)
  let p
  for(let j=0;j<=16;j++){
    const a=(.31+j*.086)*PI,q=[.69*Math.cos(a),41.55+.69*Math.sin(a),0]
    if(p)t.beam(p,q,.026+.133*Math.sin(j*PI/16),0xf5c55f,GOLD,6)
    p=q
  }
}
function peterPaul(g,b,d,level){
  const f=g.frame(1519,25.65,-2133,.06),ochre=0xf5cd7f,green=0x4b8974
  const nave=f.frame(4.48,0,-3.59)
  classicWing(nave,34.82,11.36,15.71,ochre,8,2)
  const t=f.frame(11.4,0,-3.39)
  t.box(0,6.89,0,18.54,18.48,16.25,ochre,STONE)
  cornice(t,18.54,16.25,16.25)
  hipped(t,18.96,16.73,16.61,3.43,green)
  f.cylinder(21,-2.42,-3.55,7.55,12.07,ochre,STONE,12)
  f.cylinder(21,9.54,-3.55,8.16,2.91,green,ROOF,12,.43)
  for(let i=0;i<4;i++){
    const s=t.frame(0,0,0,PI/2*i)
    const z=i%2?9.31:8.23
    each(3,10.61,x=>{arch(s,x,3,z,2.86,5.91);arch(s,x,10.78,z,1.89,3.81)})
    each(4,15.71,x=>s.box(x,8.81,z+.17,.65,14.21,.57,trim,STONE))
    const b=t.frame(7.29*(i%2?1:-1),16.53,6.22*(i<2?-1:1))
    b.cylinder(0,0,0,1.7,3.34,ochre,STONE,12)
    b.cylinder(0,3.3,0,1.97,.43,trim,STONE,12)
    onion(b,0,3.69,0,1.83,3.04,green)
  }
  t.cylinder(0,17.14,0,4.54,6.31,ochre,STONE,12)
  t.cylinder(0,23.19,0,4.97,.59,trim,STONE,12)
  for(let j=0;j<12;j++)arch(t.frame(0,0,0,j*PI/6),0,19.46,4.61,1.12,2.84)
  onion(t,0,23.69,0,4.62,5.58,green)
  const side=f.frame(-5,0,9)
  classicWing(side,26,9.42,11.18,ochre,7)
  const tower=f.frame(-19.16,0,-4.58)
  for(const [y,r,h] of [[-2.88,6.18,13.93],[11.1,4.67,8],[19.17,3.52,6.82]]){
    const piece=tower.frame(0,y,0)
    piece.box(0,h*.5,0,r*2,h,r*2,ochre,STONE)
    cornice(piece,r*2,r*2,h)
    for(let j=0;j<4;j++){
      const face=piece.frame(0,0,0,j*PI/2)
      arch(face,0,y<0?3.36:.42,r+.04,r*.87,h-(y<0?5.41:1.64),trim,0x282b2c,y<0)
      for(let a of [-1,1])column(face,a*(r-.94),.08,r+.31,.34,h-.61)
    }
  }
  tower.cylinder(0,25.98,0,4.58,4.54,green,ROOF,8,1.64)
  onion(tower,0,30.38,0,1.61,3.68,0x55a080)
}
function towerHouse(g,b,d,level){
  const f=g.frame(1400,76.81,584,-.48),blue=0x9ab8c5
  classicWing(f.frame(5.9,0,-17.23),47.94,15.81,20.67,blue,13,4)
  classicWing(f.frame(19.54,0,6.52,PI/2),39.44,15.85,19.72,blue,11,4)
  classicWing(g.frame(1378.76,76.84,589.69,1.54),48,15.69,20.23,blue,13,4)
  classicWing(f.frame(0,0,16.91,.11),45.36,15.69,18.7,blue,12,4)
  const t=f.frame(-13.67,0,-18.54,-.11)
  for(const [y,w,h,count] of [[-.61,16.65,20.31,5],[20.23,12.84,9.33,2],[29.83,9.96,7.38,1]]){
    const tier=t.frame(0,y,0)
    tier.box(0,h*.5,0,w,h+.26,w,blue,STONE)
    cornice(tier,w,w,h,trim,1.21)
    for(let j=0;j<4;j++){
      const s=tier.frame(0,0,0,j*PI/2)
      const z=w*.5+.044
      for(let u=0;u<count;u++)each(3,w*.59,x=>arch(s,x,1.16+u*h/count,z,w*.135,h/count*.65,trim,0x3d4750))
      each(4,w-.88,x=>s.box(x,h*.5,z+.1,.49,h-.1,.47,trim,STONE))
      s.box(0,h-.97,z,w+.47,.28,.58,trim,STONE)
      if(y>29)pediment(s,w+.25,h+.32,z+.46,1.28,trim,trim,.91)
    }
    tier.box(0,h+.38,0,w+.32,.58,w+.32,0x536e78,ROOF)
  }
  t.cylinder(0,37.54,0,6.61,4.86,0x51707a,ROOF,4,1.62)
  t.cylinder(0,42.31,0,1.9,2.22,trim,STONE,8,1.21)
  t.cylinder(0,44.41,0,.88,13.48,0x7c7453,GOLD,8,.054)
  t.sphere(0,57.62,0,.4,.41,.4,0xf3d068,GOLD)
  t.cylinder(0,57.76,0,.054,2.27,bronze,GOLD,6,.001)
}
function gribushin(g,b,d,level){
  const f=g.frame(1393,44.53,-1774,-.48)
  const blue=0xa5c6d7
  classicWing(f.frame(6,0,-10,PI/2),44,7.72,12.92,blue,14,1)
  const t=f.frame(-5.4,0,12)
  t.box(0,3.07,0,35.24,9.3,15.92,blue,STONE)
  cornice(t,35.24,15.92,7.83,ivory)
  hipped(t,35.63,16.13,8.07,2.14,0x687987)
  t.box(0,.65,.06,35.74,1.77,16.24,0xe8e5d9,STONE)
  const wall=t.frame(0,0,8.02)
  each(9,30.91,(x,i)=>{
    arch(wall,x,1.97,.027,1.73,3.63,ivory,0x455e6a)
    for(let j of [-1,1]){
      column(wall,x+j*1.39,1.23,.29,.183,5.61,ivory,9)
      wall.box(x+j*.83,3.36,.18,.15,3.21,.32,ivory,STONE)
      for(let k=0;k<3;k++)wall.sphere(x+j*(.4+.27*k),6.37-.13*k,.19,.32,.17,.26,ivory,STONE,7,4)
    }
    wall.sphere(x,6.13,.28,.31,.49,.33,ivory,STONE)
    wall.box(x,1.62,.22,2.41,.25,.68,ivory,STONE)
    wall.box(x,1.28,.11,1.79,.43,.19,blue,STONE)
    wall.box(x,6.91,.22,3.41,.26,.54,ivory,STONE)
    if(i===0||i===4||i===8){
      wall.box(x,8.47,0,4.91,1.24,.75,ivory,STONE)
      pediment(wall,4.68,8.73,.39,1.07,blue,ivory,.66)
      wall.sphere(x,9.65,.34,.31,.44,.25,ivory,STONE)
    }
  })
  for(let x of [-16,0,16])t.box(x,8.96,-1.42,1.58,3.43,1.6,ivory,STONE)
  const front=f.frame(14.88,0,10)
  classicWing(front,6,7.54,9.13,blue,2,1)
  arch(front,0,.56,4.78,3.18,5.39,trim,0x67422d,true)
  stairs(front,5.1,4,4.74)
}
function soldatov(g,b,d,level){
  const f=g.frame(1195.4,74.12,1017,1.542),fill=0xe6c591
  classicWing(f,49.93,18.53,62.87,fill,14,3)
  classicWing(f.frame(0,0,-12),97,14.53,13.2,fill,27,3)
  for(let s of [-1,1]){
    const a=f.frame(42.6*s,0,2.26,PI*.5)
    classicWing(a,40,14.81,13.06,fill,11,3)
    const end=f.frame(s*42.61,0,22.32)
    each(3,8.55,x=>{for(let y of [1.62,6.12,10.59])arch(end,x,y,.08,1.93,3.17)})
  }
  const port=f.frame(0,0,31.5)
  port.box(0,.72,3.26,34,1.7,7.4,0xbab0a4,STONE)
  stairs(port,34.11,9,6.93,.17,.39)
  each(5,22.61,x=>{arch(port,x,1.52,.38,3.19,5.18,trim,0x543728,true);arch(port,x,8.27,.48,2.78,6.1)})
  portico(port,34.3,1.49,6.25,15.61,8,true,trim,7.07)
  port.box(0,17.64,7.12,33.92,1,.18,ivory,STONE)
  letters(port,0,17.33,7.28,'ДВОРЕЦ КУЛЬТУРЫ',.64,20,0x87623c,.11,GOLD,.23)
  const stage=f.frame(0,0,-14)
  stage.box(0,21.72,0,31.57,6.71,41.34,0xd5c5ae,STONE)
  stage.box(0,25.23,0,31.82,.31,41.62,0x7b7f7a,ROOF)
}

function permOne(g,b,d,level){
  const f=g.frame(1262,11.62,-2237.6,-.48),red=0xbf6443
  const w=f.frame(0,0,0)
  w.box(0,3.71,0,114,10.93,16.62,red,BRICK)
  cornice(w,114,16.62,9.14)
  hipped(w,114.59,16.72,9.35,3.01,0x576965)
  for(let side of [1,-1]){
    const t=f.frame(0,0,side*8.35,side===1?0:PI)
    each(32,109.21,(x,i)=>{
      arch(t,x,1.56,.048,1.91,5.71,ivory,0x3b4c59)
      if(i%3===0)t.box(x+1.66,4.37,.14,.52,8.44,.43,0xb75b42,BRICK)
    })
    t.box(0,1.28,.14,113.95,.26,.31,ivory,STONE)
    t.box(0,7.84,.19,114,.2,.56,ivory,STONE)
    t.box(0,8.35,.23,114,.12,.5,0xfff1d7,STONE)
  }
  for(let x of [-51.7,51.7]){
    const side=f.frame(x,0,0,PI*.5)
    classicWing(side,18.45,10.68,10.96,red,5,1)
  }
  const a=f.frame(-4.6,0,8.21)
  a.box(0,5.46,0,21.51,13.79,11.36,red,BRICK)
  cornice(a,21.52,11.36,12.41)
  hipped(a,22.03,11.7,12.64,3.72,0x455b5b)
  each(5,16.72,(x,i)=>{
    arch(a,x,.85,5.76,2.72,7.39,trim,glass,i===2)
    a.box(x,8.73,5.95,3.63,.37,.51,ivory,STONE)
    if(i!==2)arch(a,x,9.36,5.73,1.66,1.91,ivory)
  })
  for(let s of [1,-1]){
    a.box(9.83*s,6.54,6.02,1.49,13.51,1.23,red,BRICK)
    for(let y of [1.76,4.1,7.89,9.21,12.83])a.box(9.83*s,y,6.08,1.81,.41,1.46,trim,STONE)
    a.cylinder(9.83*s,13.17,6,1.21,3.04,0x45605e,ROOF,4,.068)
  }
  a.box(0,10.81,5.88,4.25,3.84,.43,red,BRICK)
  clockFace(a,0,10.67,6.14,1.44)
  pediment(a,5.32,12.71,6.64,1.63,red,ivory,1.93)
  a.box(0,5.33,6.54,10,.41,2.61,0x51645d,METAL)
  a.box(0,6.11,7.67,10,1.53,.56,0x5b4538,WOOD)
  letters(a,0,5.67,8.02,'ПЕРМЬ I',.96,9,0xf2dec8,.082,METAL,.23)
  stairs(a,12.8,6,6.09)
}
function permTwo(g,b,d,level){
  const f=g.frame(-2881,23.61,-529,.06)
  classicWing(f.frame(-26,0,0),100,9.23,16.2,0xe4ded1,25)
  classicWing(f.frame(-65.5,0,0),23,10.26,21.23,0xe7ded4,6)
  const t=f.frame(38.87,0,.11,-PI/2)
  t.box(0,6.67,0,36.77,15.36,33.41,0xc6bdb2,STONE)
  t.box(0,14.49,0,38.47,1.32,35.44,ivory,STONE)
  t.box(0,15.11,0,37.12,.35,34.05,0x747e81,ROOF)
  for(let j=0;j<3;j++){
    const side=t.frame(0,0,0,(j-1)*PI/2)
    const z=j===1?16.78:18.44
    const width=j===1?36:32
    tileWall(side,0,-.3,z,width,14.16,0xd6cfc3,1.71)
    glazing(side,0,4.39,z+.036,width-1,8.73,22,5,0xd9d6c9,0x50656c)
    each(9,width-.28,x=>side.box(x,8.97,z+.44,.38,9.44,1.04,ivory,STONE))
    glazing(side,0,.26,z+.04,width-1,3.43,18,2)
    if(j===1){
      each(4,22.86,x=>entrance(side,x,.24,z+.22,4.1))
      stairs(side,32,4,z+.31)
      side.box(0,4.12,z+1.41,37.77,.58,4.17,ivory,STONE)
      letters(side,0,15.49,z-.54,'ПЕРМЬ II',2.34,30,0xc0332d,.24,METAL,.19)
      each(8,16,x=>side.cylinder(x,15.2,z-.94,.078,2.53,iron,METAL))
    }
  }
}
function mitrofan(g,b,d,level){
  const f=g.frame(292,40.08,-1782,-.47),ochre=0xf0d192
  classicWing(f.frame(4,0,3.53),44.76,10.61,18.46,ochre,13,2)
  classicWing(f.frame(-13.91,0,-6.21,PI/2),38.59,10.64,10.07,ochre,11,2)
  const front=f.frame(-18.99,0,-5.8,PI/2)
  each(10,34,x=>front.box(x,5.34,.07,.36,10.58,.34,ivory,STONE))
  portico(front,11.38,.83,1.11,8.22,4,true,trim,1.92)
  arch(front,0,.85,.48,2.57,4.57,ivory,0x573934,true)
  stairs(front,10.82,5,1.44)
  const cupola=f.frame(17,12,3.46)
  cupola.cylinder(0,0,0,3.73,1.88,trim,STONE,16)
  dome(cupola,0,1.85,0,4,2.92,patina,16)
  cupola.cylinder(0,4.6,0,.81,1.39,trim,STONE,12)
  onion(cupola,0,5.94,0,.83,1.06,0xdca940,GOLD)
}
import {irbitBuildings} from './houses'
import {commerce} from './commerce'
import {civic} from './civic'
import {zakama} from './zakama'
import {fillingStations} from './fuel'
import {stationBuilding} from './forecourts'
import {kuryaBuildings} from './kurya'
const models={
  ...kuryaBuildings,
  ...civic,...commerce,...irbitBuildings,...zakama,
  45897459:mitrofan,
  45897469:cathedral,26235773:opera,45959721:riverPort,25347372:theatre,
  112591444:kirov,138261705:ural,80629002:rotunda,24223153:planetarium,
  24268029:circus,123312401:mosque,53155395:peterPaul,[-5991849]:towerHouse,
  [-13347535]:gribushin,78630738:soldatov,1101463435:permOne,1131075531:permTwo
}
export const isLandmark=id=>!!models[id]||stationBuilding(id)
export function customBuilding(g,b,d,level){
  if(stationBuilding(d.id))return true
  const build=models[d.id]
  if(!build||level>2)return false
  build(g,b,d,level)
  return true
}
function shoreLetters(g,x,y,z,level){
  const f=g.frame(x,1.94,z,-.477)
  f.box(0,-1.57,-.53,31,3.35,3.52,0x89847e,STONE)
  f.box(0,.023,0,30,.39,2.07,0xc4beb0,STONE)
  f.box(0,.268,0,23.76,.14,.53,0x5e5551,METAL)
  letters(f,0,.37,.17,'СЧАСТЬЕ НЕ ЗА ГОРАМИ',1.55,22.82,0xf32714,.24,METAL,.026)
  each(16,22.14,x=>{
    f.box(x,-.04,-.16,.128,1.18,.217,0x943729,METAL)
    f.beam([x,.61,-.19],[x,.189,-.84],.067,0xa64036,METAL,5)
  })
  for(const s of [-1,1]){
    const w=f.frame(13.19*s,0,-1.1)
    w.cylinder(0,.04,0,.263,.6,0x393939,METAL)
    w.cylinder(0,.64,0,.33,.13,0x454343,METAL)
    const side=f.frame(24.81*s,0,-1.52)
    for(let j=-9;j<=9;j++)side.cylinder(j,.015,0,.042,1.22,iron,METAL,6)
    for(let y of [.32,.79,1.19])side.box(0,y,0,18,.077,.067,iron,METAL)
    side.box(0,-1.88,.11,18.08,4.12,1.13,0xa7a6a1,STONE)
  }
}
function saltEars(g,x,y,z,level){
  const f=g.frame(x,y,z,1.08),c=0x775439,dark=0x43352b
  f.cylinder(0,-.26,0,.74,.37,0x868687,STONE,20)
  f.lathe(0,.11,0,[[0,.39],[.09,.39],[.17,.17],[.79,.091],[.9,.14],[1.04,.08]],c,METAL,16)
  const ring=f.frame(0,1.54,0)
  for(let i=0;i<32;i++){
    const a=j=>[.353*Math.sin(j*PI/16),.431*Math.cos(j*PI/16),0]
    ring.beam(a(i),a(i+1),.054,c,METAL,8)
  }
  for(let s of [-1,1]){
    ring.sphere(.457*s,.01,0,.169,.312,.075,c,METAL,13,9)
    ring.sphere(.46*s,.036,.058,.104,.184,.045,dark,METAL,10,7)
    ring.sphere(.438*s,-.007,.1,.069,.119,.036,c,METAL)
  }
  const p=f.frame(0,0,2.62,PI)
  p.cylinder(0,-.4,0,.83,.52,0x888581,STONE,20)
  for(let s of [-1,1]){
    p.beam([s*.16,.19,.02],[s*.11,.91,-.08],.091,dark,METAL,8,.122)
    p.sphere(s*.164,.16,.064,.087,.082,.189,dark,METAL)
    p.beam([s*.14,1.26,0],[s*.26,.96,.14],.074,c,METAL,9)
    p.beam([s*.26,.96,.14],[s*.19,1.21,.35],.067,c,METAL)
    for(let u of [-1,1])p.beam([s*.36,.12,.41+u*.27],[0,1.13,.41],.02,c,METAL)
  }
  p.lathe(0,.74,-.04,[[0,.24],[.43,.16],[.56,.213],[.71,.101]],c,METAL,12,.75)
  p.sphere(0,1.547,.074,.121,.159,.128,c,METAL)
  p.cylinder(0,1.643,.061,.22,.045,dark,METAL)
  p.cylinder(0,1.681,.061,.139,.11,c,METAL)
  p.box(0,1.248,.42,.41,.32,.28,dark,WOOD)
  p.beam([0,1.25,.52],[0,1.25,.71],.093,c,METAL,12)
  p.face(0,1.25,.713,.132,.132,0x191819,GLASS)
}
function bear(g,x,y,z){
  const f=g.frame(x,y,z,-.57),c=0x644c3b
  f.box(0,-.21,0,2.83,.75,1.64,0x88786b,STONE)
  f.sphere(0,1,0,.91,.515,.51,c,METAL,18,10)
  f.sphere(.47,1.25,0,.47,.42,.45,c,METAL,16,10)
  for(let i of [-1,1]){
    for(let j of [-1,1]){
      const x=i*.55+j*.115,a=j*.244
      f.beam([x,.31,a],[i*.49,.95,a],.139,c,METAL,12,.234)
      f.sphere(x+.049,.263,a,.212,.119,.145,c,METAL)
    }
    f.sphere(.76,1.54,i*.185,.091,.109,.079,c,METAL)
    f.sphere(1.04,1.34,i*.182,.039,.043,.041,0x2e211d,METAL)
  }
  f.sphere(.873,1.278,0,.341,.289,.29,c,METAL,17,9)
  f.sphere(1.134,1.196,0,.219,.139,.159,0x916a43,METAL)
  f.sphere(1.323,1.209,0,.065,.071,.099,0xd8a35d,GOLD)
  f.sphere(-.88,1.16,0,.163,.1,.116,c,METAL)
}
import {parkSites} from './park'
const monuments=[...parkSites,
  [1221,-2354,shoreLetters,2],[575,-1085,saltEars,1],[435,-1160,bear,1]
]
export function specialSites(c,g,level){
  fillingStations(c,g,level)
  for(const [x,z,make,lod] of monuments)if(level<=lod&&x>=c.x&&x<c.x+512&&z>=c.z&&z<c.z+512)make(g,x,ground(x,z),z,level)
}
