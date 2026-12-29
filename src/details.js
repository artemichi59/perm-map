import {ground,hash,rand,pick,clamp,TAU,inArea,closest} from './geo'
import {wallInfo,buildingData} from './buildings'
import {cottage} from './houses'
import {isLandmark} from './landmarks'
import {STONE,METAL,GLASS,WINDOW,LIGHT,WOOD,BRICK,ROOF,GOLD,WHITE,tint} from './mesh'
import {print,graph} from './paint'

const metal=0x43494d,railCol=0x4c5359,ivory=0xf0eee7
const porch=[0x496661,0x835a4e,0x556457,0x676a74,0x4a5660,0x485148,0x77504a,0x556d78]
const panels=[0xe0dbce,0xddd7cd,0xafa696,0xcbc0b3,0x8a7561,0xd5d0c5,0xefede1,0x93a5ac,0xacbaac,0x9c7267,0x77878b]
const modernPanels=[0x3b4650,0x584f4a,0x727d7e,0x884c34,0xa37549,0x6a6b68]
function position(f,x,z){return [f.x+f.C*x-f.S*z,f.z+f.S*x+f.C*z]}
function elevation(f,x,z){return ground(...position(f,x,z))-f.y}
function blankSide(t,d){
  return d.n>3&&[2,3,4].includes(d.k)&&d.w>2.22*d.d&&Math.abs(Math.cos(t.a-d.a))<.19&&t.l<d.d+2
}
export function numberPlate(f,x,y,z,addr){
  const split=addr.lastIndexOf(', ')
  if(split<0)return
  const name=addr.slice(0,split).replace('улица ','УЛ. ').replace(' улица',' УЛ.').replace(' проспект',' ПР-Т').replace(' бульвар',' БУЛ.').replace('переулок','ПЕР.').replace('набережная','НАБ.')
  const num=addr.slice(split+2)
  const w=clamp(name.length*.103,1.11,2.4),h=.436
  const p=f.frame(x,y,z)
  p.box(0,0,0,w+.55,h,.078,0xebf1f0,METAL)
  p.face(-.242,0,.044,w+.023,h-.036,0x145387)
  p.face(w*.5+.013,0,.044,.453,h-.036,0x124885)
  print(p,-.242,0,.052,name,.19,w-.04,ivory)
  print(p,w*.5+.012,.007,.053,num,.341,.387,ivory)
}
function balcony(f,t,d,x,i,w,level){
  const r=rand(hash(d.id,i*33)),tower=d.k===6,panel=d.k===4||tower
  const depth=panel?1.29:1.01,storeys=d.n
  const common=pick(tower?modernPanels:panels,r)
  const balconyWidth=w*(tower?1:panel?.984:.913)
  const a=f.frame(x,0,0)
  const L=a.frame(-balconyWidth*.5,0,depth*.5,Math.PI*.5)
  const R=a.frame(balconyWidth*.5,0,depth*.5,-Math.PI*.5)
  const j0=storeys<4?1:1
  const slab=tower?.158:.194
  const color=tower?common:0xded9ce
  const style=r()<.72?52:53
  const floor=t.floor
  if(panel){
    for(const wall of [L,R])wall.face(0,(storeys+j0)*floor/2,0,depth,(storeys-j0)*floor,common,STONE)
    if(level===0)for(const s of [-1,1])a.box(s*balconyWidth*.49,(storeys+j0)*floor/2,depth,.122,(storeys-j0)*floor,.113,color,STONE,0,false)
  }
  for(let j=j0;j<storeys;j++){
    const y=j*floor+.06
    const pane=tower||r()<(panel?.7:.51)
    const c=tower||r()>.45?common:pick(panels,r)
    const h=tower?.77:1.04
    const glass=style===52&&r()<.23?53:style
    const mix=pick([0xdee6e3,0xffffff,0xe5dfda,0xf1f5f5],r)
    // Rail and a separate ledge, with individual glazing or a clothes line.
    a.face(0,y+h*.5,depth,balconyWidth,h,c,tower?METAL:STONE)
    if(!panel)for(const side of [L,R])side.face(0,y+h/2,0,depth,h,c,STONE)
    a.face(0,y,depth+.031,balconyWidth+.14,slab,color,STONE)
    if(pane)graph(a,0,y+(floor+h)*.5-.042,depth-.035,balconyWidth,floor-h-.03,tower?54:glass,mix)
    if(level===0){
      a.box(0,y,depth*.52,balconyWidth+.12,slab,depth+.18,color,STONE,0,true)
      a.box(0,y+h,depth,.08+balconyWidth,.068,.146,tint(c,.62),METAL)
      if(pane){
        if(!panel)for(const side of [L,R])graph(side,0,y+(floor+h)*.5-.02,.02,depth,floor-h,52,mix)
        if(!tower&&j<=5&&r()<.107)graph(a,0,y+.62,depth+.061,.65,.48,55)
      }else if(r()<.41){
        a.box(0,y+h+.216,depth-.191,balconyWidth-.14,.04,.046,railCol,METAL)
        for(let s of [-1,0,1])a.box(s*balconyWidth*.46,y+h+.104,depth-.18,.036,.24,.044,metal,METAL)
        if(r()<.56){
          const col=pick([0x823e40,0x6486a0,0xe8ce8b,0x749782,0xe2ded0],r)
          a.face(-w*.16,y+h+.303,depth-.09,.62,.46,col)
        }
      }
    }
  }
  a.plane(0,storeys*floor+.051,depth*.5,balconyWidth+.18,depth+.22,tint(d.roof,.96),ROOF)
  a.face(0,storeys*floor-.031,depth+.115,balconyWidth+.18,.17,color,STONE)
}
function detailsOfDoor(f,privateHouse,floor,col,level,label=''){
  const w=privateHouse?1.02:1.57,hh=privateHouse?2.11:clamp(floor*.8,2.19,2.51)
  const y=Math.max(-.21,elevation(f,0,1)+.22)
  const p=f.frame(0,y,.09)
  const sec=privateHouse?WOOD:METAL
  p.box(0,hh/2,.01,w+.31,hh+.29,.24,0x827e72,STONE)
  p.face(0,hh/2,.143,w+.15,hh+.18,0x2e302f)
  p.face(0,hh/2,.151,w,hh,col,sec)
  const wide=privateHouse?1.8:2.87,z=privateHouse?.86:1.18
  p.box(0,hh+.21,z*.5,wide,.174,z*1.54,privateHouse?col:0xc7c3b5,privateHouse?METAL:STONE)
  p.box(0,-.205,.71,wide-.2,.46,1.53,0x999792,STONE)
  p.box(0,-.399,1.54,wide-.09,.48,.49,0xa5a196,STONE)
  if(level===0){
    if(!privateHouse){
      p.box(.313,hh*.5,.166,.023,hh,.037,0x292d2e,METAL)
      p.face(-.223,hh*.67,.17,.585,.62,0x192d31,WINDOW)
      for(const t of [-.37,-.22,-.07])p.box(t,hh*.67,.194,.032,.63,.045,col,METAL)
      p.box(w*.64,1.39,.116,.165,.316,.117,0x43494e,METAL)
      for(let j=0;j<5;j++)p.face(w*.64,1.28+j*.035,.183,.11,.018,0xa7b3ab)
      p.box(-w*.99,1.53,.048,.67,.72,.12,0x33444e,METAL)
      p.face(-w*.99,1.53,.117,.614,.68,0xc8c3aa)
      for(let j=0;j<5;j++)p.face(-w*1.11+(j%3)*.18,1.695-.27*(j/3|0),.131,.14,.21,j===1?0xbda5aa:ivory)
      p.face(0,hh+.24,1.53,.44,.22,0x305275)
      print(p,0,hh+.24,1.542,label,.21,.39)
    }else{
      for(let j=-1;j<=1;j++)p.box(j*.406,hh*.48,.18,.069,hh*.91,.086,tint(col,1.17),WOOD)
      for(let j of [0,1])p.box(0,.37+1.37*j,.18,1,.085,.086,tint(col,1.11),WOOD)
    }
    p.box(.186,1.08,.233,.043,.34,.093,0xbab3a8,METAL)
    p.box(0,hh+.088,.31,.265,.089,.212,0xffe4b9,LIGHT)
    for(let s of [-1,1])p.beam([s*(wide*.5-.17),hh-.26,.15],[s*(wide*.5-.17),hh+.14,z],.042,0x525359,METAL)
  }
}
function shops(f,t,d,r,level) {
  const height=clamp(t.floor,2.91,4.88),h=height*.725
  const n=Math.max(1,Math.round(t.l/(9+r()*6)))
  let width=(t.l-.28)/n
  const cc=pick([0x605e56,0x66574c,0x796f64,0x938a7e,0xc1af95,0x52636a],r)
  for(let i=0;i<n;i++){
    const x=(i-(n-1)/2)*width
    const y=clamp(elevation(f,x,1),-1.64,.93)
    const a=f.frame(x,y,.19)
    const dp=width*.5-.42
    const shop=pick([0,1,2,3,4,5,6,7,8,9,10,12,13,14,15,17,18,19,23],r)
    const shutters=r()<.26&&width>8
    const wall=tint(cc,.91+r()*.15)
    a.box(0,(height-.56)*.5,-.044,width-.03,height+.85,.36,wall,STONE)
    const num=Math.max(3,Math.round(width/1.9))
    const bay=(width-.56)/num
    const door=r()<.5?Math.floor(num*.5):num-2
    const signW=clamp(width*.66,3.65,6.44)
    const signY=h+.18+(height-h)*.5
    for(let j=0;j<num;j++){
      const pos=(j-(num-1)*.5)*bay
      const tid=32+Math.floor(r()*8)
      const front=a.frame(pos,0,.14)
      if(j===door){
        front.face(0,h*.5+.11,.02,bay-.12,h,0x1c2d32,GLASS)
        front.box(0,h*.5+.12,.09,.089,h,.097,0x767675,METAL)
        front.box(0,.26,.09,bay-.09,.29,.14,0xa19e93,METAL)
        front.box(0,.016,.38,bay*1.26,.252,.942,0x99968f,STONE)
        if(!level){
          for(let s of [-1,1])front.box(s*.14,1.21,.182,.032,.59,.079,0xc9c4bc,METAL)
          front.face(bay*.28,1.46,.091,.24,.34,0xf2e5cd)
          print(front,bay*.28,1.44,.105,'9–21',.09,.23,0x2e2d2d)
        }
      }else{
        graph(front,0,h*.5+.193,.021,bay-.091,h-.19,tid)
        if(!level){
          front.box(0,h*.82+.21,.075,bay,.057,.118,metal,METAL)
          front.box(0,.239,.078,bay,.117,.218,0xbfb5a1,STONE)
        }
      }
      front.box(-bay*.5,h*.5+.085,.058,.093,h,.171,metal,METAL)
    }
    a.box(0,signY,.284,signW,.917,.28,0x383a3c,METAL)
    graph(a,0,signY,.431,signW-.046,.881,shop)
    if(shutters){
      a.box(0,h+.049,.713,width-.33,.097,1.4,0xac6d57,METAL)
      graph(a,0,h-.05,1.42,width-.31,.31,47)
    }
    if(!level&&width>6){
      a.box(-dp+.3,h-.19,.76,.063,1.24,1.04,metal,METAL)
      for(let s of [-1,1]){
        const b=a.frame(-dp+.3,h-.19,.76,s*Math.PI*.5)
        graph(b,0,0,.039,1,1.19,shop)
      }
    }
  }
}
function eaves(f,t,d,level){
  const {n,k,top,base}=d
  const H=top-base
  if(k===1){
    if(!level)for(let s of [-1,1])f.box(s*(t.l*.5-.09),H*.5,.044,.18,H,.195,ivory,WOOD)
    f.box(0,H-.13,.06,t.l+.2,.26,.28,tint(d.color,1.15),WOOD)
  }else{
    const cc=tint(d.color,.83)
    if(t.l>7)for(let s of [-1,1]){
      if(s===1&&t.l<23)continue
      const x=s*(t.l*.5-.24)
      if(level===0){
        f.cylinder(x,.28,.173,.085,H-.32,0x858785,METAL,6)
        f.beam([x,.52,.17],[x,.22,.47],.087,0x828382,METAL,6)
        for(let j=0;j<n;j+=2)f.box(x,.87+j*t.floor,.138,.207,.087,.248,0x56585c,METAL)
      }
    }
    if(k===14||k===5||k===12){
      for(let s of [-1,1])f.box(s*(t.l*.5-.341),H*.5,.154,.543,H-.17,.39,tint(d.color,1.07),STONE)
      if(!level)for(let j=0;j<n;j++)for(let u=0;u<t.bays;u++){
        const x=t.step*(u-(t.bays-1)/2),y=j*t.floor
        f.box(x,y+t.floor*.214,.1,t.step*.656,.123,.309,ivory,STONE)
        if(j>0&&k!==12)f.box(x,y+t.floor*.886,.084,t.step*.727,.166,.479,ivory,STONE)
      }
    }
    if(!level&&n>2&&k<10&&k!==7&&t.bays>=3){
      for(let u=0;u<t.bays;u+=3){
        const x=t.step*(u-(t.bays-1)/2)
        f.face(x,.24,.032,1.19,.268,0x434948)
        for(let j=0;j<4;j++)f.face(x,.153+j*.06,.046,1.19,.023,cc,METAL)
      }
    }
  }
}
export function addFacades(m,b,level,index){
  const d=buildingData(b)
  const {x,z,p,base,k,n,id,w,color,top}=d
  if(k===0||k===10||k===11||k>=13&&k!==14||cottage(d)||isLandmark(id)||w<4||n<1)return
  const r=rand(hash(id,191))
  const walls=[]
  let best=null,high=-1e7
  for(let i=0,j=p.length-2;i<p.length;j=i,i+=2){
    const t=wallInfo(b,j,i)
    if(t.l<3.6)continue
    const f=m.frame(t.x,base,t.z,t.a)
    const a=position(f,0,1.27)
    if(inArea(p,d.holes,...a)||index?.house(...a,.32,b))continue
    const w={t,f,i,blank:blankSide(t,d)}
    const access=index?.closest(...a,48,w=>w[0]<=4||w[0]===14)
    w.public=false
    let score=t.l
    if(access){
      const facing=(access.x-t.x)*-f.S+(access.z-t.z)*f.C
      const parallel=Math.abs(Math.cos(access.a-t.a))
      w.public=facing>.4&&parallel>.57&&access.w[0]!==4&&access.d<38
      if(facing>0)score+=(52-access.d)*.94*parallel+(w.public?20:0)
    }
    if(w.blank)score-=29
    if(score>high){high=score;best=w}
    walls.push(w)
  }
  const residential=k===2||k===3||k===4||k===6||k===14
  const col=pick(porch,r)
  const textured=r()<.46
  const modern=k===6||k===7
  const commercial=(!residential&&(k===9||k===7||k===5&&r()<.75))||residential&&n>2&&r()<.32
  for(const item of walls){
    const {f,t,i}=item,h=top-base
    const r=rand(hash(d.id,i+9100))
    const primary=item===best
    const front=primary||item.public
    const store=level===0&&front&&commercial&&k!==1&&t.l>5.7&&(k===9||item.public)
    if(item.blank&&t.l>7){
      const material=k===2?BRICK:STONE
      f.face(0,h*.5+.08,.04,t.l-.09,h-.2,color,material)
      if(textured&&t.l>=9&&n>4){
        const x=t.l*.255
        f.face(x,h*.5,.061,t.l*.22,h,tint(color,.73),material)
        if(r()<.4){
          const width=Math.min(t.l*.63,9.1)
          graph(f,-t.l*.04,h*.64,.091,width,width*1.13,24+Math.floor(r()*8))
        }
      }
      if(b[8]&&level===0)numberPlate(f,0,2.94,.106,b[8])
      continue
    }
    if(residential&&n>=3&&t.bays>=3&&t.l>=9.2&&(!item.blank)){
      const tower=k===6||k===4
      const count=tower?4:k===14?5:3
      const phase=1+(hash(id,i)%2)
      for(let j=phase;j<t.bays;j+=count){
        const double=tower&&j<t.bays-1&&r()<.68
        const x=(j+.5+(double?.5:0))*t.step-t.l*.5
        const u=t.step*(double?1.94:.975)
        balcony(f,t,d,x,j*100+i,u,level)
      }
    }
    if(modern&&t.l>5&&n>2){
      const paint=modernPanels[hash(id,27)%modernPanels.length]
      for(let j=0;j<t.bays;j+=5){
        const x=t.step*(j+.13)-t.l*.5
        f.box(x,h*.5,.083,.45,h,.216,paint,METAL,0,false)
      }
      f.box(0,h-.19,.092,t.l,.36,.27,paint,METAL,0,false)
    }
    if(!level)eaves(f,t,d,level)
    if(store)shops(f,t,d,r,level)
    else if(primary||residential&&t.l>27&&!item.public){
      const num=k===1||!residential?1:Math.max(1,Math.round(t.l/21))
      const dep=pick([col,tint(col,1.24)],r)
      for(let j=0;j<num;j++){
        const u=t.step*(Math.floor((j+.5)*t.bays/num)+.5)-t.l/2
        if(k===8){
          if(t.l>6)f.box(u,1.7,.088,4.25,3.6,.21,0x525a60,METAL)
          if(!level)for(let h=.16;h<3.4;h+=.24)f.face(u,h,.22,4.12,.054,0x7c8282,METAL)
        }else detailsOfDoor(f.frame(u,0,0),k===1,t.floor,dep,level,(j+1).toString())
      }
    }
    if(front&&b[8]&&level===0&&t.l>5.32){
      const u=t.l*.5-1.89
      numberPlate(f,u,store?Math.max(t.floor,2.92)+.455:clamp(t.floor-.43,2.36,3.88),store?.316:.166,b[8])
    }
    if(!level&&k!==1&&k!==8&&t.bays>4){
      for(let j=0;j<Math.min(18,t.bays*n/12);j++){
        const x=t.step*(Math.floor(r()*t.bays)+.19)-t.l*.5
        const y=t.floor*(Math.floor(r()*n)+.148)
        if(y<t.floor)continue
        f.box(x,y,.19,.758,.56,.376,ivory,METAL)
        graph(f,x,y,.389,.68,.48,55)
      }
      if(r()<.39){
        const px=t.l*.29
        f.cylinder(px,h,.19,.032,2.49,metal,METAL,5)
        for(let i=0;i<4;i++)f.box(px,h+1.74+i*.18,.237,1.08-.157*i,.039,.043,metal,METAL)
      }
    }
  }
}
