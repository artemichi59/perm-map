import {STONE,BRICK,GLASS,WINDOW,METAL,ROOF,UP} from './mesh'
import {print} from './paint'
import {each,letters} from './architecture'
import {ground,contains} from './geo'

const white=0xeeeae1,red=0xba3833,iron=0x484e55,plinth=0x736d64,glass=0x394f5b
// Side streets and the path along the northern rim define the meadow.
// Keep the scrub west of the signal post and individual mapped trees.
export const field=[
  -12520,-5488,-12472,-5525,-12468,-5574,-12390,-5568,-12341,-5559,
  -12286,-5559,-12249,-5557,-12198,-5559,-12052,-5584,-11958,-5587,
  -11913,-5539,-11898,-5434,-11944,-5368,-12030,-5376,-12133,-5394,
  -12229,-5343,-12253,-5318,-12277,-5313,-12320,-5335,-12375,-5333,
  -12418,-5340,-12485,-5373
]
export function inMeadow(x,z){
  return x>=-12520&&x<=-11898&&z>=-5587&&z<=-5313&&contains(field,x,z)
}
export function windowBay(f,x,y,w,h,level,split=2,lit=false){
  f.box(x,y,.044,w+.18,h+.19,.127,white,STONE)
  f.face(x,y,.113,w,h,glass,lit?WINDOW:GLASS)
  if(level>1)return
  for(let j=1;j<split;j++)f.box(x+w*(j/split-.5),y,.13,.07,h,.059,white,METAL)
  f.box(x,y+h*.219,.13,w,.074,.062,white,METAL)
  f.box(x,y-h*.5-.079,.13,w+.29,.113,.325,0xcac7bb,STONE)
}
function door(f,x,level){
  f.box(x,1.66,.14,2,2.82,.254,iron,METAL)
  for(const s of [-1,1])f.box(x+s*.431,2.01,.284,.73,1.765,.046,glass,GLASS)
  f.box(x,3.204,.813,3.38,.228,2.19,iron,METAL)
  f.box(x,3.22,1.91,3.44,.195,.12,red,METAL)
  if(!level){
    f.box(x,3.066,1,.8,.082,.33,0xffeacc,5)
    for(const s of [-1,1])f.box(x+s*.098,1.468,.34,.03,.579,.098,white,METAL)
  }
  for(let i=0;i<3;i++)f.box(x,-.189-i*.149,.628+.3*i,2.91,.98,1.29+i*.612,0x999791,STONE)
}
function post(g,b,d,level){
  const f=g.frame(d.x,d.base,d.z,.3115)
  // The equipment wing and observation room are offset on the actual lot.
  for(const [x,z,w,h,count] of [[-8.63,.805,27.49,10.67,8],[13.77,-.813,17.27,11.96,5]]){
    const u=f.frame(x,0,z)
    u.box(0,(h-.14)*.5,0,w,h-.11,11.41,0xd1c6ab,BRICK)
    u.box(0,-.24,0,w+.16,1.98,11.56,plinth,STONE)
    u.box(0,h,0,w+.47,.34,11.81,white,STONE)
    u.box(0,h+.221,0,w+.61,.155,11.98,iron,ROOF)
    u.box(0,h-.413,0,w+.044,.25,11.49,red,BRICK)
    for(const s of [-1,1]){
      const a=u.frame(0,0,s*5.706,s>0?0:Math.PI)
      for(let i=0;i<3;i++)each(count,w-3.52,(x,j)=>{
        if(i===0&&j===count-2){door(a,x,level);return}
        if(i===2&&count===5&&s>0)return
        windowBay(a,x,1.994+i*(h-1.86)/3,1.68,i===2?1.81:1.58,level,3,i===2&&j%3===1)
      })
      if(count===5&&s>0){
        const bay=a.frame(0,0,1.083)
        bay.box(0,9.113,-.568,15.5,2.96,1.188,0xb8b6ae,METAL)
        each(7,13.13,x=>windowBay(bay,x,9.24,1.993,2.03,level,2,true))
        bay.box(0,10.692,-.414,15.98,.176,1.97,iron,METAL)
        bay.box(0,7.71,-.42,15.77,.342,1.56,white,STONE)
        bay.box(0,6.841,-.931,6.7,1.19,.268,0x244f73,METAL)
        print(bay,0,6.855,-.783,'КУРЬЯ',.874,6.25,white,true)
      }
      if(level<2)for(const t of [-1,1])a.cylinder(t*(w/2-.32),.37,.115,.092,h-.32,iron,METAL,6)
    }
    const end=u.frame(x<0?-w/2:w/2,0,0,x<0?Math.PI/2:-Math.PI/2)
    for(let i=0;i<3;i++)for(const t of [-1,1])windowBay(end,2.85*t,2+i*(h-1.86)/3,1.49,1.63,level)
    if(level<2){
      u.box(-3,h+.92,0,3.21,1.42,2.59,0x9a958b,STONE)
      for(let i=0;i<4;i++)u.box(-.5+i*1.12,h+.54,-2.9,.635,.71,.636,0xa7a49d,METAL)
    }
  }
  for(const x of [-20,-4,18]){
    const h=x===18?8.4:4.2,y=x===18?12.22:11
    f.cylinder(x,y,2.79,.083,h,0x656963,METAL,6,.035)
    for(const a of [-1,1])f.beam([x,y+h*.68,2.79],[x+a*2.1,y,4.54],.019,iron,METAL,3)
    f.box(x,y+h*.85,2.79,1.37,.051,.052,iron,METAL)
  }
}
function station(g,b,d,level){
  const f=g.frame(d.x,d.base+.074,d.z,.307)
  const wall=0xe5d6b1
  for(const [a,b,back,h,count] of [[-23.58,-5.28,-10.88,5.14,5],[-5.28,8.06,-3.34,4.62,4],[8.06,23.58,.77,4.25,5]]){
    const w=b-a,depth=10-back,m=(a+b)/2,u=f.frame(m,0,(10+back)/2)
    u.box(0,h*.5,0,w,h,depth,wall,STONE)
    u.box(0,-.18,0,w+.15,1.59,depth+.23,plinth,STONE)
    u.box(0,h-.16,0,w+.26,.3,depth+.3,white,STONE)
    u.box(0,h+.047,0,w+.53,.176,depth+.72,iron,ROOF)
    for(const s of [-1,1]){
      if(s<0&&b>8.06)continue
      const face=u.frame(0,0,s*depth/2,s>0?0:Math.PI)
      each(count,w-3.41,(x,j)=>{
        if(a===-5.28&&j===1||a>0&&j===0)return
        if(j===2&&a<0){door(face,x,level);return}
        windowBay(face,x,2.302,1.842,2.266,level,3,j%3===1)
      })
      for(const t of [-1,1])face.box(t*(w/2-.192),(h+.44)/2,.062,.377,h-.44,.149,white,STONE)
    }
    if(a<0){
      const end=u.frame(-w/2,0,0,Math.PI/2)
      each(a<-6?6:3,depth-4.7,x=>windowBay(end,x,2.32,1.45,2.25,level))
    }
  }
  f.box(10.21,2.193,11.4,4.97,4.421,3.05,wall,STONE)
  f.box(10.21,4.43,11.4,5.47,.29,3.66,iron,ROOF)
  door(f.frame(10.21,0,12.95),0,level)
  f.box(-20.68,2.512,-11.9,3.41,5.05,2.13,wall,STONE)
  f.box(-20.68,5.134,-11.9,3.81,.192,2.54,iron,ROOF)
  const canopy=f.frame(-1.82,0,10)
  canopy.box(0,3.544,1.2,15.79,.235,3,white,STONE)
  canopy.box(0,3.643,2.7,15.8,.218,.179,red,METAL)
  each(4,14.59,x=>canopy.cylinder(x,-.19,2.27,.109,3.73,iron,METAL,8))
  canopy.box(0,5.178,.114,10.63,1.562,.364,0x314966,METAL)
  letters(canopy,0,4.67,.376,'КУРЬЯ',1.058,9.1,white,.075,METAL,.186)
}
export const kuryaBuildings={88982264:post,77878128:station}
