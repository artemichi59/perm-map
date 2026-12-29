import {STONE,ROOF,METAL,GLASS,WINDOW,WOOD,LIGHT,tint} from './mesh'
import {ground,rand,hash} from './geo'
import {letters,each,hipped} from './architecture'
import {axis,originX,originZ,openings,estate,portalID,clubID} from './zakam-plan'

const white=0xf2efe1,plaster=0xe9c370,pale=0xf1ce7f,socle=0x9b9da0,iron=0x40484b,roof=0x737d80
const pi=Math.PI
function pane(f,x,y,z,w,h,level,split=2,frame=white){
  const id=hash(Math.round(f.x*3+x*39),Math.round(y*10+f.z))
  const colour=tint(0x4d6370,.68+(id%35)*.013)
  const glass=id%5<2?WINDOW:GLASS
  if(level>1){f.face(x,y,z+.027,w,h,colour,glass);return}
  f.face(x,y,z+.025,w+.12,h+.1,0x7e745f,STONE)
  f.face(x,y,z+.04,w,h,frame,STONE)
  f.face(x,y,z+.054,w-.162,h-.17,colour,glass)
  if(level)return
  f.box(x,y-h*.5-.022,z+.105,w+.21,.102,.222,frame,STONE)
  f.box(x,y+h*.5+.06,z+.073,w+.151,.081,.163,frame,STONE)
  for(let j=1;j<split;j++)f.face(x+w*(j/split-.5),y,z+.066,.064,h,frame)
  f.face(x,y+h*.199,z+.071,w,.041,frame)
  if(id%4===2)f.face(x+.11-w*.38,y,z+.062,.218,h-.172,0xa9a494)
}
function skyline(f,w,h,level){
  f.box(0,h-.16,.115,w+.12,.28,.39,white,STONE)
  if(level>1)return
  f.box(0,h-.476,.071,w+.084,.112,.265,0xe5dcc6,STONE)
  f.box(0,h+.04,.188,w+.33,.138,.541,0xc4c2bc,METAL)
  if(!level)each(Math.round(w/.574),w-.391,x=>f.box(x,h-.304,.176,.176,.218,.168,white,STONE))
}
function entry(f,x,level){
  f.face(x,1.297,.046,1.81,2.64,white,STONE)
  f.face(x,1.20,.077,1.48,2.47,0x354049,METAL)
  f.box(x,2.616,.51,2.415,.139,1.19,0x697b80,METAL)
  if(!level){
    f.face(x,1.52,.109,1.21,1.18,0x627782,GLASS)
    f.face(x+.15,1.297,.125,.048,2.36,iron)
    f.box(x-.085,1.15,.143,.052,.374,.108,0xb2ada1,METAL)
    for(const s of [-1,1])f.beam([x+s*.906,2.08,.03],[x+s*.906,2.573,.913],.038,iron,METAL)
  }
}
function gallery(f,x,level,shade){
  const g=f.frame(x,0,0)
  for(let j=1;j<=3;j++){
    const y=3.24*j+.145
    const cover=j!==1||shade<.73
    const paint=shade>.73?0xddd9c7:shade>.38?0xeae8df:0xbabcaf
    g.box(0,y,.578,3.91,.205,1.297,white,STONE)
    g.box(0,y+.582,1.139,3.86,1.053,.117,paint,STONE)
    for(const s of [-1,1]){
      g.box(s*1.873,y+.586,.579,.143,1.06,1.16,paint,STONE)
      if(cover)pane(g.frame(s*1.922,0,.582,-s*pi/2),0,y+1.91,0,1.165,1.75,level,1,paint)
    }
    if(cover)pane(g,0,y+1.91,1.152,3.893,1.749,level,5,paint)
    else if(!level)for(let k=0;k<3;k++)g.box(0,y+1.13+k*.096,1.15,3.83,.031,.065,iron,METAL)
  }
  g.box(0,12.89,.612,4.03,.17,1.381,0x817568,METAL)
}
function apartments(f,w,level,entrances){
  const r=rand(hash(f.x*10,f.z*10))
  const n=Math.max(1,Math.round((w-1.7)/3.42))
  each(n,Math.max(.05,w-3.85),(x,i)=>{
    const loggia=w>21&&i>0&&i<n-1&&i%7===4
    for(let j=0;j<4;j++){
      if(!j&&i%7===2&&entrances&&w>19)entry(f,x,level)
      else pane(f,x,1.86+j*3.226,0,i%5===2?1.39:1.71,1.787,level)
    }
    if(loggia&&level<2)gallery(f,x,level,r())
    if(!level&&i%6===0&&w>10){
      const u=x-1.356
      f.cylinder(u,-1.71,.15,.087,14.45,0x999b94,METAL,6)
      for(let k=1;k<=3;k++)f.box(u,k*3,.16,.21,.044,.215,0x737773,METAL)
    }
  })
  skyline(f,w,13.64,level)
}
// The two long sides follow the surveyed footprint. Retain its offsets,
// including the return wings, rather than filling in the recessed centre.
function wingEdges(g,p,y,skip,level,paint){
  const n=p.length/2
  for(let i=0;i<n;i++){
    if(skip?.includes(i))continue
    const j=(i+1)%n,dx=p[j*2]-p[2*i],dz=p[j*2+1]-p[i*2+1],w=Math.hypot(dx,dz)
    const a=Math.atan2(dz,dx)+pi
    const f=g.frame(p[i*2]+dx*.5,y,p[2*i+1]+dz*.5,a)
    for(const [b,t,c] of [[-5,3.21,socle],[3.21,13.64,paint]])f.face(0,(b+t)*.5,0,w,t-b,c,STONE)
    f.box(0,3.21,.069,w+.075,.136,.218,white,STONE)
    if(w>5.5)apartments(f,w,level,w>38)
    else skyline(f,w,13.64,level)
  }
  g.polygon(p,null,y+13.65,roof,ROOF)
}
function address(f,x,y,number){
  f.box(x,y,.113,1.764,.54,.094,0x23497a,METAL)
  letters(f,x-.198,y-.081,.176,'ЗАКАМСКАЯ',.146,1.092,white,.006)
  letters(f,x+.578,y-.132,.176,number,.277,.47,white,.006)
}
function centralFace(f,level){
  // First and second floors span the three entrances. Small casements
  // repeat above them. The fifth floor has a continuous glazed loggia.
  f.box(0,6.923,.11,29.166,.278,.46,white,STONE)
  for(const [u,w] of openings){
    for(const s of [-1,1])f.box(u+s*(w*.5+.083),3.027,.069,.194,7.204,.176,white,STONE)
    f.box(u,6.525,.087,w+.43,.185,.206,white,STONE)
  }
  for(const s of [-1,1]){
    const u=s*6.682
    f.box(u,3.16,.072,3.96,.16,.213,white,STONE)
    if(level<2){
      f.face(u,4.944,.043,2.681,1.594,0xd5ad65,STONE)
      for(const j of [-1,1]){
        f.box(u,4.944+.75*j,.112,2.833,.165,.166,white,STONE)
        f.box(u+j*1.335,4.944,.112,.161,1.571,.166,white,STONE)
      }
      entry(f,u,level)
      f.box(u,2.782,.231,2.45,.219,.534,white,STONE)
      for(const j of [-1,1])f.box(u+j*1.071,1.214,.136,.213,2.82,.328,white,STONE)
    }
    for(const row of [0,1])pane(f,s*16.047,1.89+row*3.226,0,1.6,1.81,level)
  }
  for(const row of [0,1])each(10,32.27,x=>pane(f,x,8.394+row*3.024,0,1.418,1.77,level))
  f.box(0,12.976,.096,36.971,.262,.351,white,STONE)
  f.box(0,13.262,.409,36.552,.371,.926,white,STONE)
  each(12,33.244,(x,i)=>{
    pane(f,x,14.583,.717,3.052,2.328,level,4,i%4===3?0xdfded7:white)
    if(!level)f.box(x-1.481,14.556,.866,.091,2.48,.111,white,STONE)
  })
  f.box(0,15.858,.421,36.79,.22,1.168,white,STONE)
  skyline(f.frame(0,0,.728),36.912,16.348,level)
  if(!level)address(f,-15.894,3.446,'2Б')
}

export function passages(g,b,d,level){
  const y=14.965
  const f=g.frame(originX,y,originZ,axis)
  wingEdges(g,b[5],y,[2,9],level,plaster)
  // Box ends are the actual tunnel walls. There is no facade, shadow
  // caster or ground collider across any of these three voids.
  let first=-18.45
  for(const [u,w] of [...openings,[18.45,0]]){
    const end=u-w*.5
    f.box((first+end)/2,.9,7.342,end-first,4.63,14.684,socle,STONE)
    f.box((first+end)/2,4.877,7.342,end-first,3.327,14.684,plaster,STONE)
    first=u+w*.5
  }
  f.box(0,11.437,7.342,36.902,9.814,14.684,plaster,STONE)
  for(const [u,w] of openings){
    f.box(u,6.474,7.342,w,.114,14.654,0xd1ccb4,STONE)
    if(level>1)continue
    for(const side of [-1,1]){
      const x=u+side*(w*.5-.056)
      f.box(x,3.215,7.34,.126,.102,14.54,0xc6bea8,STONE)
      f.box(x,.079,7.34,.122,.6,14.57,0x616561,STONE)
      // Folded gate leaves run along the inner wall, clear of the way.
      const a=f.frame(x-side*.08,0,12.948,side*pi/2)
      for(const j of [-1,1])a.box(j*1.44,1.367,0,.093,3.21,.14,iron,METAL)
      for(const h of [.139,2.347,2.707])a.box(0,h,0,2.92,.063,.071,iron,METAL)
      if(!level)each(16,2.739,x=>a.box(x,1.452,0,.031,2.794,.039,iron,METAL))
    }
    for(const z of [3.7,10.87]){
      f.box(u,6.37,z,1.43,.109,.341,0x85817b,METAL)
      f.box(u,6.31,z,1.229,.064,.24,0xffedc1,LIGHT)
    }
  }
  centralFace(f.frame(0,0,0,pi),level)
  centralFace(f.frame(0,0,14.684),level)
  for(const side of [-1,1]){
    const w=side===1?8.549:7.96
    const lower=f.frame(side*(18.45+w*.5),0,14.674)
    lower.face(0,-.393,.015,w+.06,7.212,socle,STONE)
    lower.face(0,8.423,.015,w+.06,10.421,plaster,STONE)
    apartments(lower,w,level,false)
    const casing=f.frame(18.42*side,0,7.34,-side*pi*.5)
    casing.box(0,14.63,.045,16.454,2.59,.193,white,STONE)
    skyline(casing,16.27,16.348,level)
  }
  hipped(f.frame(0,0,7.34),37.612,16.768,16.346,1.136,0x788083)
  // Shallow metal roofs, fire walls and stacks on the flanking blocks.
  for(const sign of [-1,1]){
    const r=f.frame(sign*54.85,0,sign===1?-.297:-.479)
    hipped(r,73.88,sign===1?11.82:14.357,13.646,1.405,roof)
    for(const u of [-27,-9,9,27]){
      r.box(u,14.46,1.69,1.722,2.76,1.093,pale,STONE)
      r.box(u,15.89,1.69,1.885,.211,1.28,0x68635d,METAL)
    }
  }
}
function sideBlock(g,b,d,level){
  const y=b[0]===93418032?13.865:14.169
  wingEdges(g,b[5],y,null,level,b[0]===93418032?0xe0b672:0xe8bf77)
  const p=b[5]
  const a=Math.atan2(p[5]-p[3],p[4]-p[2])
  const size=Math.hypot(p[5]-p[3],p[4]-p[2])
  const r=g.frame(p[2],y,p[3],a).frame(size/2,0,6.14)
  hipped(r,size+.85,12.988,13.65,1.356,roof)
  each(5,size-12,x=>r.box(x,14.367,1.59,1.382,2.463,.959,white,STONE))
}
function club(g,b,d,level){
  const [x,z]=estate(206.396,-80.31)
  const y=ground(x,z)+.12
  const f=g.frame(x,y,z,axis+.009)
  const paint=0xe0e5db,green=0x47786a,blue=0x254882
  f.box(0,2.91,0,34.56,8.38,13.375,paint,STONE)
  f.box(0,.033,0,34.658,1.246,13.458,0x999fa2,STONE)
  f.box(0,3.665,0,34.707,.136,13.554,0xd3d5ce,STONE)
  f.box(0,7.056,0,34.951,.242,13.886,white,STONE)
  hipped(f,35.785,14.603,7.18,2.874,0x768782)
  for(const i of [-1,1]){
    f.box(9.46*i,8.847,-1.693,1.003,2.553,.842,0xbbbaa8,STONE)
    const q=f.frame(0,0,i*6.706,i===1?0:pi)
    for(const side of [-1,1]){
      for(let row=0;row<2;row++){
        for(const u of [7.59,12.461,15.896])pane(q,u*side,2.14+row*3.263,0,u>14?1.211:2.821,1.858,level,u>14?2:4)
        pane(q,3.032*side,2.125+row*3.261,0,2.329,1.995,level,3)
      }
      q.box(1.441*side,3.558,.134,.374,6.85,.36,white,STONE)
      q.box(4.495*side,3.543,.134,.337,6.832,.337,white,STONE)
    }
    pane(q,0,5.4,0,2.38,1.94,level,3)
    entry(q,0,level)
    const s=f.frame(17.313*i,0,0,-i*pi/2)
    for(const u of [-3.591,0,3.591])for(const h of [2.152,5.441])pane(s,u,h,0,1.766,1.816,level)
  }
  const t=f.frame(0,0,6.769)
  t.box(0,2.952,.918,3.54,.198,2.042,blue,METAL)
  t.box(0,3.924,.246,3.367,.602,.125,blue,METAL)
  if(!level){
    letters(t,0,3.774,.331,'ОЛИМП',.32,2.749,white,.022)
    letters(t,0,2.884,1.959,'ИСТОК',.157,1.731,white,.013)
    address(t,5.471,3.229,'9А')
    for(const s of [-1,1])t.cylinder(s*1.454,-.27,1.747,.061,3.241,blue,METAL,6)
    t.box(0,4.736,.279,.779,.822,.085,0x1f4166,METAL)
    t.sphere(0,4.736,.345,.31,.31,.104,0xc0a969,STONE,10,6)
  }
  if(level>1)return
  for(const side of [-1,1]){
    const length=side===1?21.87:19.247
    const n=5
    const field=length/n
    for(let i=0;i<=n;i++){
      const u=side*(1.485+field*i),v=18.928+u*.051
      const p=f.point(u,0,v)
      const h=ground(p[0],p[2])-y
      f.box(u,h+.661,v,.41,1.986,.44,paint,STONE)
      f.box(u,h+1.646,v,.539,.161,.545,white,STONE)
      if(i===n)continue
      const a=f.frame(u+side*field*.5,h,v+side*field*.026,.051)
      for(const height of [.327,1.163])a.box(0,height,0,field,.094,.1,0x36544a,WOOD)
      each(level?15:19,field-.397,(x,i)=>a.box(x,.772,0,level?.185:.147,1.376+.065*Math.sin(i*.287),.063,tint(green,i%3===0?.9:1),WOOD))
    }
  }
}
export const zakama={[portalID]:passages,93418032:sideBlock,93418034:sideBlock,[clubID]:club}
