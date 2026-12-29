import {MeshBuilder,PLAIN,STONE,METAL,GLASS,WINDOW,LIGHT,WOOD,ROOF,ASPHALT,WHITE,GOLD,RED,BRICK,UP,tint,norm} from './mesh'
import {TAU,clamp,hash,pick,rand} from './geo'
import {graph,print} from './paint'

export const paintColors=[0xe6e6e3,0xc6cbcc,0x3f484e,0x494a4c,0x25282a,0xf3f2e8,0x65707a,0x1f2939,0xbccece,0x888889,0x242e31,0xe1e1e0,0x6d2422,0x314c5d,0xf5ece2,0xb7b7ad,0x455469,0xb53931,0x777c70,0x3e4c6b,0x536e66,0x57514b,0x98938f,0xd2d5ce,0x151a20,0xecdbbd,0xe4c25e]
export const vehicleNames=['седан','кроссовер','хетчбэк','фургон','автобус','трамвай','экспресс','катер','теплоход','парусник','велосипед','грузовик','джип']
export const sizes=[4.56,4.74,4.04,5.68,11.78,16.58,21.7,5.96,47,7.35,1.96,8.34,4.72]
export const widths=[1.81,1.95,1.78,2.07,2.51,2.53,3.2,2.24,8.86,2.54,.68,2.51,1.97]
const rubber=0x242425,slate=0x38434d,dark=0x282e31,black=0x14191c,silver=0xc2c4bf,white=0xe9eae4,light=0xffefbe,red=0xca2016
export const CAR=54,HEAD=55,TAIL=56
// +X is forward and +Z is the passenger side. All dimensions in metres.
function wheel(f,x,z,r,side,q){
  const n=q===0?20:q===1?10:7,start=f.g.n
  const y=r,t=z+side*.072,a=z-side*.156
  f.beam([x,y,a],[x,y,t],r,rubber,PLAIN,n)
  if(q===0)f.beam([x,y,t],[x,y,t+.034*side],r*.99,rubber,PLAIN,n,r*.91)
  const at=(angle,scale=1,offset=.046)=>[x+r*scale*Math.cos(angle),y+r*scale*Math.sin(angle),t+side*offset]
  for(let i=0;i<n;i++){
    const a=i*TAU/n,b=(i+1)*TAU/n
    const normal=[0,0,side]
    f.tri([x,y,t+.026*side],at(a,.982,.024),at(b,.982,.024),rubber,PLAIN,normal)
    f.tri([x,y,t+.042*side],at(a,.642),at(b,.642),q===0?0x626362:0xbcbfb9,METAL,normal)
    if(q===0){
      f.quad(at(a,.55,.051),at(b,.55,.051),at(b,.651,.051),at(a,.651,.051),silver,METAL,normal)
      if(i%4===0||i%4===2)f.quad(at(a,.149,.081),at(b,.155,.081),at(b-.042,.59,.066),at(a+.064,.59,.066),silver,METAL,normal)
      f.tri([x,y,t+.082*side],at(a,.172,.083),at(b,.172,.083),0x9a9c9c,METAL,normal)
    }
  }
  if(!q){
    // Wheel meshes get a pivot. The instancing shader spins the wheel about the
    // axle and yaws the front pair in response to steering.
    const a=f.g.a
    for(let j=start;j<f.g.n;j++){
      const i=j*10
      a[i+6]=x;a[i+7]=r
      a[i+9]=(a[i+9]===METAL?58:59)+256*Math.round((z+4)*100)
    }
  }
}
function tiny(f,k,L,W){
  const H=k===4?3.14:k===3||k===11?2.52:k===0?1.45:1.62
  const long=k>=3
  const l=long?L:L*.636
  f.box(0,H*.43,0,L,H*.55,W,white,CAR,0,false)
  f.box(-.196,H*.718,0,l,H*.44,W*.896,slate,GLASS,0,false)
  f.box(-.237,H*.94,0,l*.872,.138,W*.879,white,CAR,0,false)
  for(let t of [-1,1]){
    const e=f.frame(t*L/2,H*.504,0,-t*Math.PI/2)
    e.face(0,0,.021,W*.76,.18,t===1?light:red,t===1?HEAD:TAIL)
  }
}
// Change width along the longitudinal profile for chamfered bumpers, sill and body shoulders.
function automobile(f,k,q){
  const L=sizes[k],W=widths[k],h=W*.5,u=L*.5
  const suv=k===1||k===12,hatch=k===2
  const roof=suv?1.744:hatch?1.507:1.435
  const sill=suv?1.08:.92
  const a=suv?-1.99:hatch?-1.78:-1.56,b=suv?1.47:hatch?1.26:1.37
  const c=a+(suv||hatch?.29:.67),d=b-(suv?.69:.71)
  const rise=suv?.08:0
  if(q===2){tiny(f,k,L,W);return}
  const sections=[[-u,.836,.872],[-u+.25,.986,.957],[a,.99,1.012],[b,.994,.996],[u-.26,.973,.908],[u,.836,.808]]
  let prev
  for(let [x,w,y] of sections){
    const top=y*sill
    const sec=[[x,.246+rise,-h*w*.943],[x,top-.134,-h*w],[x,top,-h*w*.92],[x,top+.034,0],[x,top,h*w*.92],[x,top-.134,h*w],[x,.246+rise,h*w*.943]]
    if(prev)for(let j=0;j<6;j++){
      f.quad(prev[j],prev[j+1],sec[j+1],sec[j],j===2||j===3?0xffffff:0xf5f5f5,CAR)
    }
    prev=sec
  }
  f.box(0,.264+rise,0,L-.16,.104,W*.914,dark,METAL)
  const H=sill-.005
  const Z=h*.916,R=h*(suv?.845:.779)
  f.quad([a,H,Z],[c,roof,R],[c,roof,-R],[a,H,-Z],slate,GLASS)
  f.quad([b,H,-Z],[d,roof,-R],[d,roof,R],[b,H,Z],slate,GLASS)
  if(!q){
    f.beam([a,sill+.019,-Z],[a,sill+.019,Z],.045,black,METAL,5)
    f.beam([b,sill+.027,-Z],[b,sill+.027,Z],.045,black,METAL,5)
    f.box(-.22,roof+.055,0,.79,.029,1.13,0x344048,GLASS)
    f.beam([c+.175,roof+.045,0],[c+.039,roof+.281,0],.016,black,METAL,5,.007)
    if(hatch||suv){
      f.box(c+.012,roof+.026,0,.289,.095,R*2+.109,0xf3f3f3,CAR)
      f.box(c-.138,roof-.016,0,.048,.049,.61,red,TAIL)
      f.beam([a-.045,H+.15,0],[a-.028,H+.164,Z*.61],.017,black,PLAIN,4)
    }
  }
  f.box((d+c)*.5,roof,0,d-c+.054,.083,2*R+.07,0xffffff,CAR)
  for(let s of [-1,1]){
    const z=Z*s,r=R*s
    f.quad([a,H,z],[b,H,z],[d,roof,r],[c,roof,r],0x26343c,GLASS,[0,.21,s])
    for(const [i,j] of [[a,c],[b,d],[-.12,-.15]]){
      f.beam([i,H,z],[j,roof,r],.047,i===a||i===b?0xffffff:black,i===a||i===b?CAR:METAL,4)
    }
    const ex=f.frame(s*u,0,0,-Math.PI*.5*s)
    const hh=sections[s>0?5:0][2]*sill
    ex.face(0,(hh+.247+rise)/2,0,W*.84,hh-.247-rise,0xffffff,CAR)
    ex.box(0,.352+rise,-.047,W*.91,.177,.17,suv?rubber:0xe8e8e8,suv?PLAIN:CAR)
    ex.face(0,.547+rise,.015,W*.344,.189,black,METAL)
    ex.face(0,.537+rise,.028,.496,.128,0xdedfd6)
    for(let side of [-1,1]){
      const d=s>0?light:red,t=s>0?HEAD:TAIL
      ex.box(side*W*.325,hh-.118,-.068,W*.263,.154,.212,d,t)
      if(q===0)ex.box(side*W*.424,hh-.119,.038,.093,.116,.03,0xe79132,LIGHT)
    }
    if(q===0){
      if(s>0){
        ex.face(0,hh-.135,.036,W*.383,.188,0x171a1d)
        for(let i=0;i<3;i++)ex.box(0,hh-.186+i*.055,.038,W*.374,.012,.021,silver,METAL)
      }
      ex.face(0,.541+rise,.047,.521,.131,0xffffff,66)
      if(s<0){
        ex.box(0,hh-.048,.018,W*.428,.042,.061,silver,METAL)
        ex.box(0,hh-.104,.041,.112,.079,.041,0x848d93,METAL)
        for(const t of [-1,1]){
          ex.face(t*W*.262,hh-.156,.041,.193,.046,0xffefda,5)
          ex.box(t*W*.341,.344+rise,.044,.201,.043,.02,red,TAIL)
        }
        ex.box(-W*.34,.261+rise,-.048,.19,.094,.163,metalGrey,METAL)
        ex.face(-W*.34,.267+rise,.041,.152,.064,0x221e1d)
      }
      f.box(b-.246,H+.117,s*(h+.058),.217,.123,.176,0xffffff,CAR)
      f.box(b-.167,H+.109,s*(h+.147),.046,.094,.166,slate,GLASS)
      for(let x of [a+.278,.079]){
        f.box(x,sill-.17,h*s,.179,.042,.037,0xc8cacc,METAL)
        f.beam([x-.153,.36+rise,h*s*.98],[x-.153,H*.941,h*s],.011,dark,METAL,4)
      }
      f.beam([a,sill+.035,z],[b,sill+.035,z],.022,silver,METAL)
      if(suv)f.box((c+d)/2,roof+.077,r*.88,d-c,.067,.055,metalGrey,METAL)
    }
    if(!q){
      f.box(0,.336+rise,h*s,L*.499,.098,.076,suv?dark:0xb0b2b4,suv?PLAIN:METAL)
      for(let t of [-1,1]){
        const x=t*(u-.815),radius=suv?.415:.358
        for(let j=0;j<9;j++){
          const point=i=>[x+Math.cos(i*Math.PI/9)*radius,radius-.04+Math.sin(i*Math.PI/9)*radius,(h+.016)*s]
          f.beam(point(j),point(j+1),.029,suv?rubber:0xe3e3e3,suv?PLAIN:CAR,4)
        }
      }
    }
    for(const sign of [-1,1])wheel(f,sign*(u-.815),s*(h-.052),suv?.371:.325,s,q)
  }
}
const metalGrey=0x787c7d
function van(f,k,q){
  const L=sizes[k],W=widths[k],u=L*.5,h=W*.5,truck=k===11
  if(q===2){tiny(f,k,L,W);return}
  const height=truck?3.61:2.51,l=L-2.41
  f.box(0,.62,0,L-.17,.64,W*.927,0x414445,METAL)
  f.box(-1.16,(height+.65)/2,0,l,height-.65,W,0xffffff,CAR)
  const front=f.frame(u-1.22,0,0)
  front.box(0,.94,0,2.34,1.2,W-.11,0xffffff,CAR)
  front.box(-.22,1.83,0,1.9,1.06,W-.18,0xffffff,CAR)
  front.box(-.23,1.883,0,1.71,.78,W-.11,slate,GLASS)
  front.quad([.654,2.336,-h+.11],[.98,1.421,-h+.07],[.98,1.421,h-.07],[.654,2.336,h-.11],slate,GLASS)
  front.box(-.217,2.394,0,2.1,.167,W-.095,0xffffff,CAR)
  for(let s of [-1,1]){
    front.box(.37,1.82,s*(h+.125),.097,.283,.19,black,METAL)
    const e=f.frame(u*s,0,0,-s*Math.PI/2)
    e.box(0,.454,-.071,W-.093,.214,.21,dark,METAL)
    for(let j of [-1,1])e.box(j*h*.717,.72,-.057,.318,.215,.189,s>0?light:red,s>0?HEAD:TAIL)
    if(!q)e.face(0,.456,.044,.521,.131,0xffffff,66)
    if(s===1)for(let i=0;i<3;i++)e.box(0,.756+i*.096,-.027,W*.55,.073,.087,dark,METAL)
    else e.box(0,height*.6,-.05,.062,height-.75,.151,metalGrey,METAL)
    for(let x of [u-1.1,1.03-u])wheel(f,x,s*(h-.087),truck?.484:.38,s,q)
    if(truck){
      wheel(f,2.26-u,s*(h-.087),.484,s,q)
      const a=f.frame(-.95,2.29,h*s,s>0?0:Math.PI)
      graph(a,0,0,.012,3.8,2.12,29)
    }else for(let j=0;j<4;j++)f.box(-2.44+j*.782,1.53,h*s,.044,1.4,.024,0xe4e4e4,CAR)
  }
}
function bus(f,k,q){
  const L=sizes[k],W=widths[k],u=L*.5,h=W*.5
  const H=3.17,cc=0xb51c29
  if(q===2){tiny(f,k,L,W);return}
  f.box(0,.849,0,L-.47,1.14,W,cc,METAL)
  f.box(0,H*.59,0,L-.69,H*.62,W-.024,0x243541,GLASS)
  f.box(0,H-.22,0,L-.39,.53,W,cc,METAL)
  f.box(-.88,H+.027,0,L*.75,.106,W*.864,metalGrey,METAL)
  f.box(.21,H+.174,0,3.16,.379,W*.694,silver,METAL)
  const n=Math.round(L/1.44)
  for(const s of [-1,1]){
    const a=f.frame(0,0,h*s,s>0?0:Math.PI)
    a.box(0,1.33,.036,L-.41,.092,.063,white,METAL)
    a.box(0,.456,.02,L-.4,.14,.043,0x77191c,METAL)
    for(let j=0;j<=n;j++){
      const x=(L-.88)*(j/n-.5)
      a.box(x,H*.661,.022,.104,H-1.85,.061,black,METAL)
      if(j<n){
        if(j%3===0)a.face(x+.64,1.93,.023,1.03,1.07,0x314551,WINDOW)
        if(!q)a.box(x+.59,H-.94,.044,1.31,.053,.041,black,METAL)
      }
    }
    if(s===1)for(const i of [-1,0,1]){
      const x=i*(u-1.42)
      a.box(x,H*.485,.049,1.42,H-.74,.081,black,METAL)
      for(let j of [-1,1]){
        a.face(x+j*.328,H*.55,.099,.531,H-1.62,0x293643,GLASS)
        a.box(x+j*.301,.596,.107,.574,.073,.048,white,METAL)
      }
    }
    print(a,-u*.472,.961,.071,'ПЕРМЬ',.366,2.41,white)
    if(!q)print(a,u*.471,.91,.078,'1723',.292,1.35,white)
    for(const dir of [-1,1]){
      const x=dir*(u-2.52)
      wheel(f,x,h*s-.063*s,.474,s,q)
    }
    const front=f.frame(u*s,0,0,-s*Math.PI/2)
    front.box(0,.728,-.138,W-.285,.876,.332,cc,METAL)
    front.box(0,H*.607,-.206,W-.238,H*.568,.347,0x27343c,GLASS)
    front.box(0,H-.148,-.213,W-.147,.271,.471,cc,METAL)
    for(let j of [-1,1]){
      front.box(j*h*.893,H*.56,-.21,.169,H*.667,.318,cc,METAL)
      front.box(j*h*.666,.778,.023,.426,.192,.082,s>0?light:red,s>0?HEAD:TAIL)
    }
    front.face(0,.567,.045,.496,.127,white)
    if(s===1){
      front.face(0,H-.563,.011,W-.499,.458,black)
      print(front,0,H-.55,.022,'68  ЦЕНТР',.293,W-.627,0xffcd68,true)
      if(!q)for(let j of [-1,1])front.beam([j*.384,1.21,.017],[.61+j*.39,1.55,.018],.021,black,METAL,4)
    }
  }
}
export function vehicle(k,q=0){
  const g=new MeshBuilder(3200),f=g.frame(0,0,0)
  if(k<=2||k===12)automobile(f,k,q)
  else if(k===3||k===11)van(f,k,q)
  else if(k===4)bus(f,k,q)
  else boat(f,k,q)
  return g.data()
}

// Hull sections are shared by the launch, sailboat and river passenger vessel.
function boat(f,k,q){
  const L=sizes[k],h=widths[k]*.5,u=L*.5
  const ferry=k===8,sail=k===9,H=ferry?2.14:sail?.79:.68
  const sections=[[-1,.72,.96],[-.87,.98,1],[-.29,1,1],[.42,.98,1],[.72,.81,1.106],[.91,.424,1.25],[1,.014,1.412]]
  let prev
  for(let [x,w,y] of sections){
    const z=h*w,r=x*u,a=y*H
    const sec=[[r,-.66,-z*.61],[r,.097,-z*.88],[r,a*.736,-z*.969],[r,a,-z],[r,a,z],[r,a*.736,z*.969],[r,.097,z*.88],[r,-.66,z*.61]]
    if(prev)for(let j=0;j<7;j++){
      const trim=j===1||j===5
      f.quad(prev[j],prev[j+1],sec[j+1],sec[j],j===3?0x9d866a:trim?0x247e92:j===0||j===6?0x8c3a2a:0xefebe0,j===3?WOOD:METAL)
    }
    if(!prev)f.quad(sec[0],sec[7],sec[4],sec[3],0x256376,METAL,[-1,0,0])
    prev=sec
  }
  if(ferry){
    for(let i=0;i<3;i++){
      const len=[35,29.6,9.3][i],mid=[-1.6,-1.8,5.72][i],width=[7.31,6.7,5.9][i],y=H+i*2.61
      f.box(mid,y+1.24,0,len,2.58,width,white,METAL)
      f.box(mid,y+2.58,0,len+1.52,.25,width+1.11,i===2?0x287499:0xccc7bc,METAL)
      for(let s of [-1,1]){
        let a=f.frame(mid,y,s*(width/2+.027),s<0?Math.PI:0)
        const n=Math.floor(len/1.66)
        if(q<2)for(let j=0;j<n;j++)a.face((j-(n-1)/2)*1.63,1.57,0,1.38,1.06,0x234252,WINDOW)
        else a.face(0,1.57,0,len-.69,1.06,0x234252,GLASS)
        a.box(0,.646,.014,len,.128,.072,0x29729d,METAL)
        const end=f.frame(mid+s*len/2,y,0,-s*Math.PI/2)
        end.face(0,1.56,.027,width-.73,1.14,slate,GLASS)
        if(!q){
          a.box(0,.914,.446,len,.066,.061,white,METAL)
          for(let j=0;j<n;j++)a.box((j-(n-1)/2)*1.642,.46,.441,.042,.954,.043,white,METAL)
        }
      }
    }
    f.cylinder(-8,7.23,0,1.27,3.1,0xe1ded2,METAL)
    f.cylinder(-8,9.54,0,1.31,.95,0xb55742,METAL)
    f.cylinder(-8,10.48,0,1.36,.41,black,METAL)
    f.cylinder(6.6,9.61,0,.141,5.66,white,METAL,8,.034)
    f.box(6.6,13.74,0,.18,.18,3.47,white,METAL)
    for(let s of [-1,1]){
      for(let x of [0,-6,-11])f.box(x,7.84,s*2.53,3,.8,1.133,0xd9d7d0,METAL)
      const a=f.frame(13.2,1.87,s*4.31,s<0?Math.PI:0)
      if(q<2)print(a,0,0,0,'КАМА',.451,4.58,0x184150)
    }
  }else if(sail){
    f.cylinder(1,.7,0,.069,10.1,silver,METAL,8,.034)
    f.box(-.62,1.711,0,3.33,.073,.064,metalGrey,METAL)
    f.tri([.922,1.791,0],[.922,10.1,0],[-2.319,1.91,.79],0xf5e9cb)
    f.tri([1.122,1.691,0],[3.42,1.32,.23],[1.088,9.68,0],0xc36941)
    f.box(-.28,1,0,2.41,.48,1.69,white,METAL)
    f.box(-.24,1.263,0,2.21,.136,1.39,0x294051,GLASS)
  }else{
    f.box(-.46,.726,0,3.59,.21,1.87,0x735a46,WOOD)
    for(let x of [-1.76,-.69])f.box(x,.962,0,.71,.36,1.61,white,METAL)
    f.box(-2.73,.55,0,.59,1.01,.649,0x3b4144,METAL)
    f.box(.891,1,0,.82,.67,1.88,white,METAL)
    f.quad([1.3,1.259,-.93],[.79,1.84,-.77],[.79,1.84,.77],[1.3,1.259,.93],slate,GLASS)
    for(let s of [-1,1]){
      f.beam([1.3,1.25,s*.95],[.79,1.84,s*.77],.043,silver,METAL)
      f.beam([-2.08,.62,s*1.04],[.61,.75,s*1.04],.126,white,METAL)
      f.box(-.621,.921,s*.951,2.76,.31,.18,0xe0dfd6,METAL)
      f.box(-1.85,.992,s*.974,.182,.28,.238,s===1?0x34a86c:red,LIGHT)
    }
    f.box(.79,1.843,0,.081,.064,1.56,silver,METAL)
    f.cylinder(-.084,.84,-.45,.19,.573,0xb55a32,STONE,8,.241)
    f.sphere(-.062,1.522,-.449,.135,.166,.134,0xc88e70,STONE)
    f.sphere(-.07,1.62,-.452,.148,.113,.141,0x433933,WOOD)
  }
}
