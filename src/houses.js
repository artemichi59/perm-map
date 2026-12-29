import {WOOD,STONE,METAL,BRICK,GLASS,WINDOW,ROOF,GOLD,LIGHT,UP,tint} from './mesh'
import {hash,rand,clamp,ground,pick,TAU} from './geo'
import {arch,cross,hipped,each} from './architecture'
import {steps,slab} from './civic-kit'
import {print} from './paint'

const LOG=43,BOARDS=44,VERT=45,SLATE=46,metal=0x6c7170
const logs=[0x805e42,0x624635,0x766252,0x603e2c,0x684d3c,0x96775f,0x755338,0x684734]
const siding=[0xb7c0ba,0xdcc9a8,0xd4bd85,0xb2be93,0xd3af88,0xa9bcbd,0x93b7c0,0xa0a8a0,0xd8cac5,0x899479]
const trim=[0xf1ebd9,0xd0d6cc,0x5c9389,0xe7e2cc,0x90b0b5,0x437483,0xf8f6eb]
const steel=[0x7d3732,0x566452,0x706768,0x586566,0x8b8a85,0x864236,0x3e575a,0x435b6d,0x396153]
const pi=Math.PI
export function cottage(d){
  return d.k===1&&d.n<=2&&d.w>4.15&&d.d>3.35&&d.w<24&&d.d<17&&d.rect.compact>.823&&!d.holes&&d.extra>.5
}
function sash(f,x,y,z,w,h,col,level,old=false,light=false){
  f.face(x,y,z,w+.21,h+.23,0x433d36)
  f.face(x,y,z+.019,w+.159,h+.168,col)
  f.face(x,y,z+.032,w-.116,h-.139,0x35424a,light?WINDOW:GLASS)
  if(level)return
  f.face(x,y,z+.049,.062,h,col)
  if(w>1.44)for(let t of [-.267,.267])f.face(x+w*t,y,z+.073,.051,h,col)
  f.face(x,y+.236*h,z+.061,w,.063,col)
  f.box(x,y-h*.5-.069,z+.068,w+.29,.124,.209,tint(col,.89),WOOD,0,false)
  f.box(x,y+h*.5+.128,z+.078,w+.328,.134,.238,col,WOOD,0,false)
  if(old){
    for(let t of [-1,1])f.box(x+t*(w*.5+.066),y-.097,z+.059,.132,h+.527,.094,col,WOOD,0,false)
    f.tri([x-w*.52,y+h*.5+.18,z+.13],[x+w*.52,y+h*.5+.18,z+.13],[x,y+h*.5+.427,z+.13],col,WOOD)
    for(let t of [-.331,0,.331])f.face(x+t*w,y+h*.5+.198,z+.15,.064,.058,0x5f6055)
  }
}
export function pitchedRoof(f,w,d,y,h,color,gable,level,hip=0,mansard=false){
  const x=w*.5+.37,z=d*.5+.45
  if(hip){hipped(f,w+.65,d+.81,y,h,color);return}
  const pat=[[z,y-.08],...(mansard?[[z*.668,y+h*.66]]:[]),[0,y+h]]
  for(let side of [-1,1]){
    for(let i=1;i<pat.length;i++){
      const [a,b]=pat[i-1],[c,v]=pat[i]
      const surf=side>0?[[-x,b,a],[x,b,a],[x,v,c],[-x,v,c]]:[[x,b,-a],[-x,b,-a],[-x,v,-c],[x,v,-c]]
      f.quad(...surf,color,SLATE,undefined,[0,0,w,Math.hypot(a-c,v-b)])
      if(level===0)f.quad(...surf.map(([p,q,r])=>[p,q-.105,r]),tint(color,.51),METAL)
      const end=f.frame((x-.369)*side,0,0,-pi*.5*side)
      end.quad([-a,b,0],[a,b,0],[c,v,0],[-c,v,0],gable,VERT,[-end.S,0,end.C])
      if(!level)for(let t of [-1,1])end.beam([t*a,b,.346],[t*c,v,.346],.091,tint(color,1.34),METAL,4)
      if(!level)each(Math.min(12,Math.round(w/1.24)),w,u=>f.quad([u-.024,b+.021,a*side],[u+.024,b+.021,a*side],[u+.024,v+.021,c*side],[u-.024,v+.021,c*side],tint(color,1.27),METAL))
    }
    if(!level)f.box(0,y-.162,z*side,x*2,.212,.175,tint(color,.88),WOOD,0,false)
    if(level<2&&h>1.6){
      const end=f.frame((x-.343)*side,0,0,-pi*.5*side)
      sash(end,0,y+h*.364,.027,clamp(w*.114,.727,1.39),clamp(h*.294,.633,1.04),0xe3e3d7,level)
    }
  }
  if(!level)f.box(0,y+h+.018,0,x*2+.14,.115,.26,tint(color,1.09),METAL)
}
function porch(f,x,y,z,color,roof,level){
  const a=f.frame(x,y,z)
  a.box(0,.316,.686,2.25,.431,1.7,0x776752,WOOD)
  a.box(0,1.564,.099,1.19,2.143,.24,color,WOOD)
  a.face(0,1.576,.227,.978,2.02,tint(color,.641),WOOD)
  a.face(0,2.013,.251,.676,.731,0x3f4b48,GLASS)
  a.box(-.309,1.47,.264,.138,.046,.089,0xd7c7ac,METAL)
  for(let j of [-1,1])a.box(j*.98,1.593,1.437,.136,2.497,.14,color,WOOD)
  a.box(0,2.829,.939,2.543,.19,2.017,roof,ROOF)
  if(!level){
    for(let i=0;i<3;i++)a.box(0,.147-i*.078,1.76+.298*i,1.92,.496-i*.14,.334,0x968879,STONE)
    for(let s of [-1,1]){
      a.beam([s*.98,2.01,1.434],[s*.98,2.713,.737],.064,color,WOOD,4)
      a.box(s*.96,1.367,.82,.092,.105,1.37,color,WOOD)
    }
  }
}
export function drawCottage(g,b,d,level,index){
  const {x,z,base,top,w,a,n,id,extra}=d,D=d.d,H=top-base
  const f=g.frame(x,base,z,a)
  const r=rand(hash(id,7246))
  const type=b[10]?.[0],brick=type==='brick'||type==='bricks'||(!type&&r()<(n===2?.584:.155))
  const old=!brick&&n===1&&r()<.624
  const paint=brick?pick([0xb57152,0x804837,0xc1aa81,0xb58d66,0xa45c43,0xd5c5a9],r):old?pick(logs,r):pick(siding,r)
  const accent=old?pick(trim,r):pick([0xeae4da,0xf1f0ed,0xeeebd8,0x754d3b],r)
  const color=b[10]?.[2],roof=typeof color==='string'&&/^#[\da-f]{6}$/i.test(color)?parseInt(color.slice(1),16):old&&r()<.539?pick([0x868481,0x666360,0x696d71,0x83786c],r):pick(steel,r)
  const mansard=old&&r()<.289||id===161423736
  const hip=b[4]===2&&!old&&!mansard
  f.box(0,(H-.6)/2,0,w,H+.6,D,paint,brick?BRICK:old?LOG:BOARDS,0,false)
  f.box(0,-.427,0,w+.096,1.877,D+.09,0x7c756b,STONE,0,false)
  pitchedRoof(f,w,D,H+.038,extra,roof,old?tint(paint,.834):brick?tint(paint,1.14):paint,level,hip,mansard)
  if(level>1)return
  const street=index?.closest(x,z,47,s=>s[0]<=4)
  let front=0
  if(street)front=(Math.round((Math.atan2(x-street.x,street.z-z)-a)/(pi*.5))+8)%4
  const door=front%2?(front+1)%4:front
  const light=hash(id,8)
  for(let j=0;j<4;j++){
    const u=j%2?D:w,v=(j%2?w:D)/2+.015
    const wall=f.frame(0,0,0,j*pi*.5)
    const bays=clamp(Math.floor(u/(old?2.63:3.23)),1,5)
    const delta=(u-1.27)/bays
    for(let k=0;k<bays;k++){
      const X=(k-(bays-1)*.5)*delta
      if(j===door&&k===bays-1){
        if(!level&&(!street||street.d-v>4.2))porch(wall,X,0,v,tint(accent,.86),roof,level)
        else wall.face(X,1.53,v+.017,1.16,2.39,0x4c4036,WOOD)
      }
      for(let row=0;row<n;row++){
        if(row===0&&j===door&&k===bays-1||j!==front&&row===0&&(j+k+id)%4===0)continue
        const face=level||j!==front?1:0
        sash(wall,X,1.934+row*(H-.41)/n,v+.013,Math.min(delta*.68,old?1.152:1.82),1.526,accent,face,old,(light+j*37+k*11+row)%5===0)
      }
    }
    if(!level){
      for(let s of [-1,1])wall.box((u*.5-.057)*s,H*.5,v,.154,H,.115,old?tint(paint,.773):accent,WOOD,0,false)
      wall.box(0,H-.14,v+.07,u+.27,.191,.364,tint(accent,.79),WOOD,0,false)
      if(j===front&&b[8]){
        const t=u*.5-.568
        wall.box(t,2.535,v+.036,.728,.431,.106,0x234c79,METAL)
        print(wall,t,2.534,v+.119,String(b[8]).split(', ').at(-1),.332,.686,0xffffff)
      }
    }
  }
  if(r()<.748){
    const X=w*.207*(r()<.5?1:-1)
    f.box(X,H+extra*.5+.12,D*.119,.68,extra+1.25,.69,0x89513f,BRICK,0,false)
    f.box(X,H+extra+.834,D*.119,.836,.188,.845,metal,METAL,0,false)
  }
  if(!level&&r()<.42){
    f.cylinder(w*.34,H-.264,-D*.219,.025,extra+2.07,metal,METAL,5)
    for(let i=0;i<3;i++)f.box(w*.34,H+extra+1.711-.149*i,-D*.219,1.49-i*.41,.032,.036,metal,METAL)
  }
}

// Reference buildings at the change in surface on Ирбитская.
const green=0x35584f,ochre=0xe3bb76,ivory=0xe7e3d7
function finial(f,x,y,z,r){
  f.cylinder(x,y-.12,z,r*.661,r*.92,green,METAL,12)
  f.lathe(x,y+r*.73,z,[[0,r*.5],[r*.267,r*.938],[r*.569,r],[r*.94,r*.816],[r*1.33,r*.301],[r*1.67,r*.074]],0xe4b857,GOLD,20)
  f.sphere(x,y+r*2.46,z,r*.169,r*.16,r*.169,0xe1b749,GOLD,9,5)
  cross(f,x,y+2.51*r,z,r*.94)
}
function nikolai(g,b,d,level){
  const f=g.frame(d.x,27.59,d.z,d.a)
  f.box(.4,3.36,0,16.85,7.5,14.14,ochre,STONE)
  f.box(.4,.1,0,17.14,1.366,14.36,0xada58c,STONE)
  f.box(.4,6.88,0,17.18,.26,14.54,0xf2db9b,STONE)
  f.box(11.176,2.71,0,6.94,6.54,11.25,ochre,STONE)
  f.cylinder(12.41,-.48,0,5.696,6.393,ochre,STONE,16)
  f.cylinder(12.41,-.35,0,5.795,1.248,0xcbbd9e,STONE,16)
  f.cylinder(12.41,5.871,0,6.067,1.08,green,ROOF,16,1.19)
  f.box(11.09,5.983,0,6.74,.257,11.91,green,ROOF)
  hipped(f.frame(.36,0,0),17.84,15.07,7.01,1.628,green)
  f.box(-13.06,1.68,0,10.15,4.92,6.69,0xdcc89f,STONE)
  pitchedRoof(f.frame(-13.06,0,0),10.45,6.69,4.14,1.4,green,ochre,level)
  const tower=f.frame(-6.68,0,0)
  tower.box(0,5.28,0,5.542,10.81,5.68,ochre,STONE)
  tower.box(0,10.639,0,5.839,.334,5.99,0xe1c88f,STONE)
  for(let i=0;i<4;i++){
    const t=tower.frame(0,0,0,i*pi/2)
    t.tri([-3.149,10.84,3.148],[3.149,10.84,3.148],[0,14.97,0],green,ROOF)
    if(level<2){
      t.face(0,9.451,2.89,1.625,1.463,0x312e26)
      t.lathe(0,8.826,2.972,[[0,.49],[.174,.391],[.524,.195],[.69,.01]],0xa08149,GOLD,10)
      each(6,6.297,x=>t.beam([x,10.82,3.152],[0,14.981,0],.047,0x718376,METAL,4))
    }
  }
  finial(tower,0,14.702,0,.762)
  finial(f,12.45,6.739,0,.76)
  finial(f,.51,8.27,0,.675)
  if(level===2)return
  for(let s of [0,pi]){
    const a=f.frame(0,0,0,s)
    for(let x of [-4.74,3.04,6.11])arch(a,x,2.903,7.142,1.61,3.114,ivory,0x506066)
    each(4,7.99,u=>sash(a,u-13,2.367,3.424,1.33,1.879,ivory,level,false,true))
    f.box(8.784,3.29,s?7.138:-7.138,.135,7.258,.135,0x4e4e3e,METAL)
  }
  for(let j=-3;j<=3;j++){
    const a=pi*j/8
    const w=f.frame(12.41+Math.cos(a)*5.718,0,Math.sin(a)*5.718,a-pi*.5)
    arch(w,0,2.78,.036,1.511,2.744,ivory,0x657177)
  }
  // A gabled entrance and a small gold onion above its dark folded roof.
  const porch=f.frame(-4.1,0,-7.193,pi)
  porch.box(0,2.519,1.838,6.2,4.76,3.78,ochre,STONE)
  porch.box(0,2.03,3.776,2.68,3.18,.273,0x75513a,WOOD)
  porch.box(0,2.053,3.978,.075,3.24,.134,0x9e7b49,METAL)
  for(let s of [-1,1]){
    porch.box(2.776*s,2.23,4.493,.547,4.78,.617,0xe2c087,STONE)
    porch.box(2.776*s,4.21,4.493,.865,.628,.885,ochre,STONE)
    porch.box(2.776*s,3.752,4.941,.221,.331,.19,0xffdd9c,LIGHT)
    cross(porch,2.776*s,1.269,4.819,.58)
  }
  const roof=porch.frame(0,0,2.06,pi*.5)
  pitchedRoof(roof,5.6,6.471,4.741,1.723,green,ivory,level)
  finial(porch,0,6.352,3.29,.511)
  porch.box(0,5.574,5.259,.619,.645,.043,0x715343,METAL)
  porch.face(0,5.57,5.293,.522,.573,0x39475b)
  cross(porch,0,5.396,5.312,.158)
  steps(porch,0,.534,3.969,4.817,5,.134,.34,false)
  if(!level){
    each(20,16.55,x=>{
      for(let t of [-1,1])f.beam([x+.33,7.025,t*7.548],[.33+x*.392,8.65,0],.027,0x63796c,METAL,4)
    })
    print(porch,0,4.237,3.838,'СВЯТИТЕЛЯ НИКОЛАЯ',.212,2.72,0x83562f)
  }
}
function irbit28(g,b,d,level){
  // Long pale, one-storey front with a weathered timber gable, green
  // polycarbonate porch, a carport and an L-shaped wing behind the ridge.
  const f=g.frame(-11964.36,d.base,-5786.37,-.17)
  const plaster=0xe2c89b,slate=0x74736e
  f.box(0,1.369,0,13.58,4.49,7.41,plaster,STONE)
  f.box(0,.045,0,13.73,1.19,7.576,0xab9e85,STONE)
  f.box(3.844,1.511,-6.872,5.97,4.36,6.57,plaster,STONE)
  pitchedRoof(f,13.59,7.56,3.689,3.02,slate,0x554739,level)
  pitchedRoof(f.frame(3.86,0,-5.965,pi*.5),7.95,6.02,3.63,2.37,slate,0x564639,level)
  if(level===2)return
  each(4,8.53,u=>sash(f,u-.788,2.04,3.749,1.283,1.876,ivory,level))
  f.box(0,1.037,3.818,13.723,.065,.094,0xf1dab0,STONE)
  for(let j=0;j<6;j++)f.face(.01,.658+j*.49,3.717,13.5,.026,0xc5ac85)
  const h=f.frame(5.68,0,4.6)
  h.box(0,1.72,.07,2.245,3.25,2.585,0xd9cbaa,STONE)
  h.face(0,1.889,1.42,1.108,2.41,0xa8c8be)
  h.face(0,2.28,1.448,.738,1.041,0x354849,GLASS)
  for(let s of [-1,1])h.box(1.085*s,1.704,1.46,.135,3.35,.146,ivory)
  pitchedRoof(h.frame(0,0,.109,pi*.5),3.09,2.51,3.239,.677,0x5c9992,ivory,level)
  steps(h,0,.749,1.435,2.283,5,.155,.31)
  const port=h.frame(4.94,0,-3)
  for(let t of [-1,1])for(let s of [-1,1])port.box(3.12*t,1.422,3.193*s,.126,3.23,.132,ivory,METAL)
  port.box(0,3.066,0,7.115,.174,7.34,0x416056,SLATE)
  for(let i=0;i<9;i++)port.box(i*.833-3.33,2.932,0,.086,.15,7.556,ivory,METAL)
  h.box(-.719,2.793,1.59,.461,.306,.054,0x345c79,METAL)
  print(h,-.719,2.808,1.638,'28',.22,.435,ivory)
}
export const irbitBuildings={148441148:nikolai,769554511:irbit28}
