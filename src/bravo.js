import {mainEntry,secondEntry,entryY} from './bravo-plan'
import {rand} from './geo'
import {STONE,METAL,ROOF,WINDOW,GLASS,LIGHT} from './mesh'
import {letters,each} from './architecture'
import {print} from './paint'
const cream=0xe7d59c,silver=0xcaced1,orange=0xe44d21,ivory=0xf6f4ee,
  frame=0x959da0,glass=0x354856,charcoal=0x393e41

// The two halls sit on opposite sides of the same service court. Both
// entrances turn the corner and face the crosswalk by the small kiosks.
function shell(g,b,y,h,color,trim,level){
  const p=b[5],top=y+h
  g.polygon(p,b[6],top,0x898988,ROOF)
  let sign=0
  for(let i=0,j=p.length-2;i<p.length;j=i,i+=2)sign+=p[i]*p[j+1]-p[i+1]*p[j]
  for(let i=0,j=p.length-2;i<p.length;j=i,i+=2){
    const dx=p[i]-p[j],dz=p[i+1]-p[j+1],w=Math.hypot(dx,dz)
    const a=Math.atan2(dz,dx)+(sign>0?0:Math.PI)
    const f=g.frame(p[j]+dx/2,y,p[j+1]+dz/2,a)
    f.face(0,(h-1.4)/2,0,w,h+1.4,color,METAL)
    f.box(0,-.4,0,w+.09,1.65,.16,charcoal,STONE)
    f.box(0,h-.344,0,w+.26,1.04,.32,trim,METAL)
    f.box(0,h+.23,0,w+.34,.146,.4,ivory,METAL)
    if(level>=2)continue
    const n=Math.ceil(w/1.79)
    for(let k=1;k<n;k++)f.face(w*(k/n-.5),(h+.4)/2,.016,.023,h-.42,frame,METAL)
    for(let v=1.79;v<h-.75;v+=1.65)f.face(0,v,.017,w,.028,frame,METAL)
  }
}
function portal(f,x,w,h,level){
  const a=f.frame(x,0,0)
  a.box(0,h/2+.18,.14,w+.2,h-.3,.32,frame,METAL)
  a.face(0,h/2+.18,.32,w-.16,h-.5,glass,WINDOW)
  a.face(0,1.68,.36,3.69,2.66,ivory,METAL)
  for(const s of [-1,1]){
    a.face(s*.877,1.68,.39,1.69,2.51,0x2b3d46,GLASS)
    a.box(s*w/2,h/2,.262,.27,h,.41,ivory,METAL)
    if(level===0){
      a.box(s*.41,1.47,.46,.047,.7,.078,silver,METAL)
      a.face(s*2.27,1.98,.38,.773,.998,s===-1?ivory:0xe3884e,METAL)
      print(a,s*2.27,2.1,.41,s===-1?'10–21':'ВХОД',.163,.721,charcoal)
    }
  }
  for(const v of [2.96,4.49,6.47,8.45])if(v<h)a.box(0,v,.35,w,.105,.097,silver,METAL)
  for(let i=-2;i<=2;i++)a.box(i*w/4,3+(h-3)/2,.35,.081,h-3,.117,silver,METAL)
  a.box(0,.02,1.49,w+.6,.87,3.14,0xaaa799,STONE)
  for(let i=0;i<3;i++)a.box(0,.035-i*.14,3.2+i*.34,w+.62,.56,.353,0xbbb7ab,STONE)
  a.box(0,h+.18,1.41,w+.27,.54,2.92,charcoal,METAL)
  for(const s of [-1,1])a.box(s*(w/2-.14),h/2,2.68,.29,h,.34,silver,METAL)
  each(4,w-1.14,u=>a.box(u,h-.109,1.62,.32,.067,.32,0xffebc8,LIGHT))
}
function badge(f,x,y,z,h,second,level){
  const colors=[0xffe137,second?0x3f57b6:0xf48027,0x259864,0x30aadb,0xdd3a35]
  for(let i=0;i<5;i++){
    const X=x+h*(i-2)*.7,Y=y+[0,.116,0,.084,.043][i]*h,t='БРАВО'[i]
    if(level===0)letters(f,X,Y-.04,z-.043,t,h*1.1,h*.86,charcoal,0)
    letters(f,X,Y,z,t,h*1.018,h*.736,colors[i],.047,LIGHT)
  }
  print(f,x+1.96*h,y+h,z+.011,'★',h*.65,h*.75,0xffe137,true)
  if(second)letters(f,x+2*h,y-.193*h,z,'2',.76*h,.66*h,0x22ad58,.05,LIGHT)
}
function banners(f,x,y,z,w,n,brands,level){
  const dx=w/n
  for(let i=0;i<brands.length;i++){
    const [name,bg,color]=brands[i]
    const X=x+dx*(i%n),Y=y-Math.floor(i/n)*2.97
    f.box(X,Y,z,dx-.64,2.46,.205,bg,METAL)
    if(level<2)print(f,X,Y,z+.139,name,name.length<7?1.422:1.15,dx-1.7,color||ivory,true)
  }
}
function ramp(f,x,y,z){
  const a=f.frame(x,y,z)
  a.quad([0,.448,.8],[8.2,-.08,.8],[8.2,-.08,-.8],[0,.448,-.8],0xb2b1ac,STONE)
  for(const s of [-.78,.78]){
    a.beam([0,1.39,s],[8.26,.86,s],.046,frame,METAL)
    for(let i=0;i<=7;i++){
      const X=i*1.17
      a.box(X,.786-X*.064,s,.054,1.18,.054,frame,METAL)
    }
  }
}
function first(g,b,d,level){
  const [x,z,yaw]=mainEntry,y=entryY(mainEntry),f=g.frame(x,y,z,yaw)
  shell(g,b,y,9.82,cream,0xb6b9b6,level)
  const east=f.frame(0,0,0,-Math.PI/2)
  portal(east,3.14,6.21,4.39,level)
  ramp(east,6.4,0,1.36)
  for(const [a,s] of [[f,-1],[east,1]]){
    const X=s*3.15
    a.face(X,7.3,.21,6.41,5.39,glass,WINDOW)
    for(const u of [-3,-1.46,0,1.46,3])a.box(X+u,7.3,.27,.108,5.4,.146,silver,METAL)
    a.box(X,7.32,.31,6.34,.123,.15,silver,METAL)
    a.box(X-s*1.32,4.41,1.44,9.26,.69,3.08,silver,METAL)
    badge(a,X,4.01,3.082,1.13,false,level)
    if(!level)for(let i=0;i<2;i++)print(a,X-s*4.06,4.54-.255*i,3.016,i?'ЦЕНТР':'ТОРГОВЫЙ',.246,1.92,ivory)
  }
  f.box(-3.353,.025,1.49,8.64,.87,3.14,0xaba89e,STONE)
  f.box(-6.2,2.21,2.68,.24,4.37,.24,ivory,METAL)
  f.box(1.84,2.21,2.68,.24,4.37,.24,ivory,METAL)
  banners(f,-40.8,6.89,.22,38,3,[['ГАЛАМАРТ',0xd55b29],['МИР ТЕХНИКИ',0x245091],['САМ',0xa22124],['ТОВАРЫ ДЛЯ ДОМА',0xeae5cf,0x88524a],['OZON',0x224db8],['ОБУВЬ',0x783040]],level)
  banners(east,11.66,6.77,.27,29.3,3,[['DNS',0xe96026],['МАГИЯ ШТОР',0x654162],['ГАЛАМАРТ',0xe26429],['10:00 – 21:00',ivory,0x634f43],['ПРОФКАРНИЗ',0x2d596c]],level)
  rooftop(f,-25,9.82,-21,level)
}
function second(g,b,d,level){
  const [x,z,yaw]=secondEntry,y=entryY(secondEntry),f=g.frame(x,y,z,yaw)
  shell(g,b,y,10.29,silver,orange,level)
  for(const [a,s] of [[f,1],[f.frame(0,0,0,Math.PI/2),-1]]){
    const X=s*3.94
    portal(a,X,7.28,4.18,level)
    a.box(X,7.18,1.49,8.08,5.94,3.1,orange,METAL)
    a.box(X-s*3.89,5.42,2.96,.56,10.3,.32,silver,METAL)
    a.box(X,10.34,1.5,8.55,.51,3.32,silver,METAL)
    badge(a,X-.32,7.58,3.17,1.45,true,level)
    print(a,X,6.48,3.12,'ТОРГОВЫЙ',.64,5.3,ivory)
    print(a,X,5.74,3.12,'ЦЕНТР',.64,4,ivory)
  }
  f.box(-1.48,7.14,1.43,3.31,6.08,3.36,orange,METAL)
  f.box(-2.9,5.36,2.87,.55,10.1,.54,silver,METAL)
  f.box(-1.43,10.41,1.43,3.56,.56,3.54,silver,METAL)
  f.box(-1.42,.02,1.48,3.4,.87,3.12,0xaaa799,STONE)
  ramp(f,7.76,0,1.36)
  banners(f,14.1,7.29,.262,45.3,4,[['АЛЁНКА',ivory,0xa32220],['FAMILIA',0x433663],['GLORIA JEANS',0x29364c],['KARI',0xb11d59],['ZOLLA',0x6e3a4a],['O’STIN',0x313738],['RC',ivory,0x394c56],['ОДЕЖДА',0x7d385f]],level)
  banners(f.frame(0,0,0,Math.PI/2),-34.1,7.19,.28,30,3,[['KARI',0xb11d59],['BRAVO',0xe4552a],['ZOLLA',0x6e3a4a],['FAMILIA',0x433663],['GLORIA JEANS',0x29364c]],level)
  rooftop(f,27,10.29,-29,level)
}
function rooftop(f,x,h,z,level){
  for(let i=0;i<3;i++){
    const a=f.frame(x+i*6.9,h,z)
    a.box(0,.526,0,4.4,1.15,2.16,0xb7bbbc,METAL)
    if(level<2)for(const k of [-1,1]){
      a.cylinder(k,1.09,0,.72,.092,charcoal,METAL,12)
      for(let j=0;j<6;j++)a.box(k,1.208,0,.094,.069,1.41,frame,METAL,j*.525)
    }
  }
}

function kiosk(g,b,d,level){
  const large=d.id===393119786,market=d.id===1305484665
  const a=market?-.03:-.052,w=market?15.6:large?15.43:8.14,h=large?5.56:4.04
  const f=g.frame(d.x,d.y,d.z,a),front=large?7.19:market?2.37:4.42
  shell(g,b,d.y,h,market?0x515d62:0x76655b,large?0xd83128:0x60706c,level)
  for(const s of [0,Math.PI]){
    const q=f.frame(0,0,0,s)
    q.face(0,1.75,front+.09,w-.62,2.86,glass,WINDOW)
    each(9,w-.48,u=>q.box(u,1.76,front+.12,.095,2.93,.127,silver,METAL))
    q.box(0,3.65,front+.16,w+.052,.99,.4,large?0xc23023:charcoal,METAL)
    if(!level){
      if(market){
        print(q,-3.85,3.69,front+.391,'ЦВЕТЫ',.674,6.01,0xffbdd8,true)
        print(q,3.88,3.69,front+.391,'ПЕКАРНЯ',.689,6.16,0xffce81,true)
      }else print(q,0,3.66,front+.39,large?'SOUTHERN FRIED CHICKEN':'КАФЕ',.712,w-.53,ivory,true)
    }
  }
}
export const bravo={125735604:first,285276751:second,1305484665:kiosk,393119786:kiosk,1305484666:kiosk}
const inCourt=c=>c.x===-12288&&c.z===-4608
export function shoppingLots(c,lot,plans){
  if(!inCourt(c))return
  const r=rand(285276751)
  for(const [x,z,w,d,a] of [
    [-12104.3,-4362.88,34,5.68,-.037],[-11985.6,-4366.93,32.4,5.67,-.031],
    [-12049.51,-4391.53,28.3,15.21,-.037],[-12048,-4369.8,31.3,10.26,-.037],

  ]){
    const p=[]
    for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
      p.push(x+(w*u*Math.cos(a)-d*v*Math.sin(a))/2,z+(w*u*Math.sin(a)+d*v*Math.cos(a))/2)
    }
    lot(p,0,{x,z,a,w,d},r,plans)
  }
}
export function shoppingCourt(ctx,occ,x,z,level){
  if(!inCourt({x,z}))return
  for(const c of [ctx,occ]){
    c.save()
    c.translate(-12050,-4384);c.rotate(-.035)
    c.fillStyle=c===occ?'white':'#787c02'
    c.fillRect(-79,-21,159,31)
    c.fillRect(-75,8,160,22)
    c.fillRect(-20,-45,53,29)
    if(c===ctx&&level===0){
      c.fillStyle='#d3cfc7'
      for(const u of [-21.92,22.61])for(let i=-4;i<=4;i++)c.fillRect(u+i*.93,7.31,.49,3.3)
      for(let i=-4;i<=4;i++)c.fillRect(28.62,23+i*.89,3.5,.5)
    }
    c.restore()
  }
}
