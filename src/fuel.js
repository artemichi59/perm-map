import {METAL,GLASS,STONE,WINDOW,LIGHT,ROOF} from './mesh'
import {print} from './paint'
import {ground} from './geo'
import {canopyHeight,stationsAt} from './forecourts'

const ivory=0xf4f4ee,steel=0x999fa2,dark=0x333943,rubber=0x23212a,red=0xd62628,led=0xe4f5ff
const colors=name=>name.includes('ЛУКОЙЛ')?[red,0xa31720]:
  name.includes('НЕФТЕХИМ')?[0x193e82,red]:name.includes('ГАЗПРОМ')?[0x1253a1,0x50bce1]:
  name.includes('TEBOIL')?[0x183771,red]:name.includes('V&V')?[0x16664a,0xffb52e]:[0x3b526e,0xf9a829]
const pi=Math.PI
function dispenser(f,height,main,accent,i,level){
  // The slab and crash guards follow the grade. The columns meet the
  // underside of a single horizontal roof, even on sloping approaches.
  f.box(0,-.086,0,1.045,.51,4.38,0xb6b4ad,STONE)
  f.box(0,.125,0,1.06,.086,4.396,0xebbf53,METAL)
  f.box(0,height*.5,-.79,.463,height,.697,ivory,METAL)
  f.box(0,.612,-.79,.486,.96,.72,dark,METAL)
  f.box(0,1.18,.59,.654,2.01,1.523,main,METAL)
  f.box(0,1.443,.59,.684,1.247,1.536,ivory,METAL)
  f.box(0,2.208,.59,.73,.238,1.631,main,METAL)
  f.box(0,height-.505,-.79,.97,.98,1.08,main,METAL)
  if(level>1)return
  for(const side of [-1,1]){
    const face=f.frame(0,0,-.79,side>0?0:pi)
    print(face,0,height-.495,.55,String(i*2+(side>0?1:2)),.696,.79,ivory,true)
    const g=f.frame(.348*side,0,.59,-side*pi/2)
    g.face(0,1.563,.013,.712,.48,dark,METAL)
    g.face(0,1.579,.022,.552,.29,0x99b4bc,GLASS)
    if(level)continue
    print(g,0,1.579,.031,'0.00',.115,.48,led,true)
    for(const [j,c] of [0x388452,0xea9e29,0x3269a0].entries()){
      const u=(j-1)*.392
      g.face(u,1.03,.009,.34,.341,c,0)
      print(g,u,1.034,.018,['92','95','ДТ'][j],.211,.31,ivory)
    }
    for(const t of [-1,1]){
      g.box(t*.574,1.508,.024,.178,.719,.097,rubber,METAL)
      g.box(t*.574,1.499,.098,.108,.357,.128,t>0?0x24984a:red,METAL)
      let p=[t*.62,1.44,.147]
      for(const u of [[.745,.798,.182],[.91,.428,.156],[1.04,.511,.109],[1.059,1.377,.059],[1.01,1.969,.048],[.77,2.143,-.065]]){
        const v=[t*u[0],u[1],u[2]]
        g.beam(p,v,.026,rubber,0,5);p=v
      }
    }
    for(const u of [-.31,.31]){
      f.cylinder(u,.147,1.943*side,.057,.727,0xe3bc3a,METAL,6)
      f.cylinder(u,.406,1.943*side,.061,.135,dark,METAL,6)
    }
    f.beam([-.318,.858,1.943*side],[.318,.858,1.943*side],.062,0xf2bd35,METAL)
    f.box(.248*side,2.34,-.79,.077,.49,.383,accent,METAL)
  }
}
function canopy(g,q,main,accent,level){
  const {x,z,w,d,a,pumps,name}=q,y=canopyHeight(q)
  const f=g.frame(x,y,z,a)
  f.box(0,.379,0,w,.756,d,main,METAL)
  f.box(0,-.018,0,w-.106,.129,d-.126,ivory,METAL)
  f.box(0,.747,0,w+.056,.105,d+.05,ivory,METAL)
  f.box(0,.816,0,w-.554,.053,d-.555,0xb9bdbe,ROOF)
  f.box(0,.071,0,w+.083,.152,d+.083,accent,METAL)
  if(level<2){
    f.box(0,.166,0,w+.094,.041,d+.094,led,LIGHT)
    for(const t of [-1,1])for(const u of [0,1]){
      const l=u?d:w
      const row=u?f.frame(t*w/2,.421,0,-t*pi/2):f.frame(0,.421,t*d/2,t>0?0:pi)
      const len=Math.min(l-1.08,Math.max(2.04,name.length*.468))
      print(row,0,.01,.044,name,.53,len,ivory,true)
      if(!level){
        for(let i=1;i<Math.floor(l/2.3);i++)row.face(l*(i/Math.floor(l/2.3)-.5),.003,.012,.016,.54,0x5e5c61)
        for(const s of [-1,1])row.face(s*(l*.5-.356),0,.013,.106,.417,ivory)
      }
    }
    if(!level)for(let i=1;i<w/1.56;i++)f.box(-w/2+i*1.56,-.088,0,.03,.03,d-.29,steel,METAL)
  }
  pumps.forEach((u,i)=>{
    const [px,,pz]=f.point(u,0,0)
    const base=ground(px,pz)
    dispenser(g.frame(px,base,pz,a),y-base,main,accent,i,level)
    if(level<2)for(const side of [-1,1])for(const v of [-.32,.32])
      f.box(u+side*1.31,-.123,d*v,.79,.086,.557,led,LIGHT)
  })
}
function kiosk(g,q,main,accent,level){
  const [x,z,w,d,a]=q.shop
  // The side facing the islands gets the glazed entrance and cashier window.
  const angle=Math.atan2(q.z-z,q.x-x)
  const wide=Math.abs(Math.cos(angle-a))<.708
  const W=wide?w:d,D=wide?d:w
  const yaw=a+(wide?(Math.sin(angle-a)>0?0:pi):(Math.cos(angle-a)>0?-pi/2:pi/2))
  const f=g.frame(x,ground(x,z),z,yaw)
  f.box(0,1.12,0,W,4.39,D,0xd5d5ce,METAL)
  f.box(0,.028,0,W+.049,.692,D+.058,0x6b737b,STONE)
  f.box(0,3.626,0,W+.36,.694,D+.387,main,METAL)
  f.box(0,3.269,0,W+.381,.127,D+.436,accent,METAL)
  f.box(0,4.01,0,W+.446,.127,D+.47,0xb9bec4,ROOF)
  const front=f.frame(0,0,D*.5)
  front.box(0,1.643,.063,W-.72,2.311,.178,dark,METAL)
  if(level>1)return
  const rear=f.frame(0,0,-D*.5,pi)
  print(rear,0,3.633,.206,q.name,.466,W-.77,ivory,true)
  rear.box(-W*.213,1.208,.066,1.31,2.42,.145,0x626b72,METAL)
  rear.box(-W*.213+.409,1.149,.178,.189,.079,.073,ivory,METAL)
  for(let j=0;j<6;j++)rear.box(W*.209,1.244+j*.116,.045,1.127,.064,.09,steel,METAL)
  const n=Math.max(3,Math.round((W-.77)/1.412)),dx=(W-.77)/n
  for(let j=0;j<n;j++){
    const u=(j-(n-1)/2)*dx
    if(j===1){
      front.box(u,1.298,.192,dx,2.66,.12,dark,METAL)
      front.face(u,1.445,.259,dx-.149,2.104,0x456474,GLASS)
      front.box(u+.26,1.31,.341,.041,.532,.159,ivory,METAL)
      front.box(u,.082,.57,dx+.82,.168,1.23,0xc4c1b8,STONE)
    }else front.face(u,1.637,.16,dx-.094,2.082,0x536b77,j%3?GLASS:WINDOW)
  }
  print(front,0,3.644,.211,W<10?'МАРКЕТ':'МАРКЕТ    •    КОФЕ',.471,W-.72,ivory,true)
  for(const s of [-1,1]){
    const wall=f.frame(W*.5*s,0,0,-pi/2*s)
    wall.box(0,1.643,.056,D*.701,2.309,.131,dark,METAL)
    const m=Math.max(2,Math.floor(D/2))
    for(let j=0;j<m;j++)wall.face((j-(m-1)/2)*D*.7/m,1.646,.132,D*.7/m-.105,2.106,0x495c67,GLASS)
    if(!level){
      const fan=f.frame(W*s*.309,4.099,0)
      fan.box(0,.252,0,1.45,.52,1.094,0x8c969e,METAL)
      for(let j=0;j<7;j++)fan.box(0,.541,j*.116-.348,1.194,.051,.057,dark,METAL)
    }
  }
}
function totem(f,name,main,accent){
  f.box(0,2.153,0,1.776,5.531,.411,dark,METAL)
  f.box(0,5.312,0,2.001,1.151,.482,main,METAL)
  f.box(0,1.072,0,1.89,.386,.446,accent,METAL)
  for(const side of [-1,1]){
    const t=f.frame(0,0,0,side>0?0:pi)
    print(t,0,5.364,.25,name,.367,1.812,ivory,true)
    for(const [j,txt] of ['АИ-92','АИ-95','ДТ','АЗС'].entries()){
      t.face(0,4.216-j*.842,.217,1.68,.726,j===3?main:0x202933,0)
      print(t,0,4.216-j*.842,.229,txt,.423,1.496,j===3?ivory:0xf9d57c,true)
    }
    f.box(side*.898,2.845,0,.091,3.83,.442,ivory,METAL)
  }
}
export function fillingStations(c,g,level){
  if(level>2)return
  for(const q of stationsAt(c.x,c.z)){
    if(q.x<c.x||q.x>=c.x+512||q.z<c.z||q.z>=c.z+512)continue
    const [main,accent]=colors(q.name)
    if(q.pumps.length)canopy(g,q,main,accent,level)
    if(q.shop.length)kiosk(g,q,main,accent,level)
    if(q.sign.length&&level<2)totem(g.frame(q.sign[0],ground(...q.sign),q.sign[1],q.a),q.name,main,accent)
  }
}
