import {apronX,apronZ,span,apronAngle} from './pools'
import {STONE,GLASS,METAL,ROOF,WHITE,LIGHT,ASPHALT,BALLAST,WINDOW} from './mesh'
import {letters,each} from './architecture'

// View from downstream. Offsets run east along the crest and out towards
// the lower Kama. All heights refer to the lower pool, not a building pad.
const pitch=span/23,concrete=0x958d80,lintel=0xc1bdb2,stone=0xe8e2d7,
  white=0xf6f1e6,steel=0x555b5d,green=0x587068,shade=0x393837
const station=g=>g.frame(apronX,0,apronZ,apronAngle)
function hall(f,level) {
  const W=525.4,mid=162.6
  f.box(mid,14,-36.95,W,24.3,37.3,concrete,STONE)
  f.box(mid,31.35,-36.95,W+.25,12.2,37.3,stone,STONE)
  f.box(mid,37.25,-36.95,W+1.43,1.02,38.31,white,STONE)
  f.box(mid,37.8,-36.95,W+.63,.32,37.72,0x939895,ROOF)
  if(level===3)return
  for(const s of [0,Math.PI]){
    const a=f.frame(mid,0,-36.95,s)
    a.box(0,25.66,18.74,W+.37,.98,1.08,0xb6b1a9,STONE)
    a.box(0,36.39,18.82,W+.6,.28,.7,white,STONE)
    a.box(0,37.63,18.84,W+.7,.19,.94,lintel,STONE)
    each(31,30*16.92,(x,i)=>{
      const n=6
      if(i===15){
        if(level<2)letters(a,0,30,18.92,'КАМСКАЯ ГЭС',1.68,14.1,0x435a67,.129)
      }else{
        a.face(x,31,18.7,12.03,8.42,0xb8b3a7,STONE)
        a.face(x,30.98,18.72,11.51,7.96,0x536872,WINDOW)
        for(let j=1;j<n;j++)a.face(x+11.51*(j/n-.5),31,18.82,.29,8.04,white,STONE)
        for(const y of [29.72,32.78])a.face(x,y,18.81,11.6,.22,white,METAL)
        if(!level)for(let j=0;j<n;j++){
          a.face(x+11.51*((j+.5)/n-.5),31,18.8,.075,7.97,white,METAL)
          a.box(x+11.51*((j+.5)/n-.5),26.88,18.84,1.94,.18,.44,white,STONE)
        }
      }
      if(level<2){
        a.box(x+7.72,31.15,18.73,.35,10.51,.25,white,STONE)
        for(let j=1;j<=5;j++)a.face(x,25.87+j*1.73,18.69,16.91,.044,0xc8c5ba,STONE)
        a.box(x,22.97,18.74,12.84,4.3,.43,0x858680,METAL)
        a.face(x,23.81,18.98,11.85,1.86,0x364749,GLASS)
        for(let k=-5;k<=5;k++)a.face(x+k*1.062,23.81,19.01,.084,1.86,lintel,METAL)
      }
    })
  }
  for(const s of [-1,1]){
    const e=f.frame(mid+s*W/2,0,-36.95,-s*Math.PI/2)
    each(4,24,x=>{
      e.face(x,31,0.21,5.1,8.12,0x47616a,GLASS)
      for(let k=-1;k<=1;k++)e.face(x+1.28*k,31,.22,.18,8.21,white,METAL)
      e.face(x,31,.248,5.3,.21,white,METAL)
    })
  }
  // Roof gantries and twin longitudinal service rails.
  for(const z of [-47,-27])f.box(mid,38.08,z,W-.7,.24,.4,steel,METAL)
  for(const x of [-47,95,345]){
    for(const z of [-47,-27]){
      f.box(x,38.62,z,10,1,1.4,steel,METAL)
      for(const s of [-1,1])f.beam([x+4*s,38.85,z],[x+2*s,45.02,z],.71,green,METAL,4)
    }
    for(const s of [-1,1])f.box(x+s*2,45,-37,1.45,1.8,24,green,METAL)
    f.box(x,46.6,-39,6,2.2,5,0x98a5a3,METAL)
    f.box(x,44.4,-24,4.5,2.7,2.4,0x98a5a3,METAL)
    f.face(x,44.7,-22.77,4,1.29,0x43575f,GLASS)
  }
}
function decks(f,level){
  const x=span/2
  f.box(x,19.49,-67.83,span+16,2.84,14.4,0x87827c,STONE)
  f.plane(x,20.95,-67.83,span+12,12.3,0x7c796d,BALLAST)
  f.box(x,18.91,-4.49,span+14,3.38,12.85,0x8a8377,STONE)
  f.box(x,20.46,-5.44,span+10,.38,9.88,0x505355,ASPHALT)
  f.box(x,20.63,.4,span+9,.42,2.96,0xb6b6b2,STONE)
  f.box(x,20.61,-11.64,span+9,.46,2.64,0x989995,STONE)
  if(level>=2)return
  for(const z of [1.66,-10.26,-74.68]){
    for(const h of [.5,.82,1.24])f.box(x,20.81+h,z,span+8,.086,.094,0xbabdb7,METAL)
    for(let j=0;j<=155;j++)f.box(j*span/155,21.43,z,.114,1.26,.144,green,METAL)
  }
  for(const side of [-1,1])f.plane(x,20.681,-5.46+side*3.941,span+8,.13,0xe4e0cf,WHITE)
  for(let j=1;j<51;j++)f.plane(j*span/51,20.681,-5.48,3,.142,0xd9d6cd,WHITE)
  for(let j=0;j<=12;j++){
    const u=j*span/12
    f.cylinder(u,20.62,-11.1,.155,8.31,steel,METAL,7,.081)
    f.beam([u,28.75,-11.1],[u,29.5,-8.49],.072,steel,METAL)
    f.box(u,29.54,-8,.43,.19,1.37,steel,METAL)
    f.box(u,29.43,-8,.4,.081,1.35,0xffedc8,LIGHT)
  }
}
export function powerhouse(g,b,d,level){
  const f=station(g)
  hall(f,level)
  decks(f,level)
  // One deep sill with a row of recessed mouths. Projecting cutwaters
  // protect the piers and leave the flow visible from boats and low flights.
  f.box(span/2,6.78,-5.87,span+5,20.84,16.56,shade,STONE)
  f.box(span/2,15.44,.4,span+2,3.91,5.9,0x786f60,STONE)
  f.box(span/2,18.81,1,span+6,1.5,3.59,lintel,STONE)
  if(level===3)return
  for(let i=0;i<=23;i++){
    const u=i*pitch
    f.box(u,8.61,4.54,3.96,20.9,7.18,concrete,STONE)
    f.box(u,4,8.13,4.15,11.1,4.31,0x777164,STONE)
    f.box(u,16.43,5.05,4.61,2.58,7.45,lintel,STONE)
    f.quad([u-2.04,9.54,10.34],[u+2.04,9.54,10.34],[u+2.04,15.66,8.17],[u-2.04,15.66,8.17],lintel,STONE)
    if(i===23)continue
    const c=u+pitch*.5
    f.face(c,7.6,2.48,pitch-3.89,12.4,0x242b29,METAL)
    f.box(c,13.89,3.42,pitch-3.82,1.45,1.09,0x675e51,METAL)
    if(level<2){
      for(let h=10;h<14;h+=.65)f.box(c,h,2.58,pitch-4,.142,.47,steel,METAL)
      f.box(u,14.93,8.77,.82,.72,.22,0x343d40,METAL)
      f.face(u,14.92,8.9,.54,.36,0xffc372,LIGHT)
      f.face(c,16.13,3.39,8.4,.17,0x483e38,METAL)
    }
  }
  for(const s of [-1,1]){
    const x=s<0?-.94:span+.84,t=s<0?84:45
    f.box(x,4.21,t*.5,3.43,12.5,t,concrete,STONE)
    f.box(x,10.61,t*.5,3.89,.5,t+.46,lintel,STONE)
    f.box(x,14.02,7.43,4.26,12,17.49,concrete,STONE)
    f.box(x,19.74,7.43,4.74,1.1,17.83,lintel,STONE)
  }
}
// A curved, descending sheet. The shared water shader advects foam down
// its surface and across the actual lower river instead of a separate decal.
export function outflow(g,level){
  if(level===3)return
  const f=station(g)
  const cross=[[2.38,8.93,2.14],[5.4,8.62,2.14],[8.2,7.6,2.14],[11,5.23,2.14],
    [13.34,1.89,1.79],[15.65,2.12,1.33],[18.81,.76,.77],[24,-.45,.09]]
  const cols=level?4:10
  for(let i=0;i<23;i++){
    const X=i*pitch
    // Close both sides beneath the lip. The sheets widen downstream.
    const point=(row,col)=>{
      const [v,h,inset]=row
      const edge=col<0||col>cols
      const t=Math.max(0,Math.min(1,col/cols))
      const x=X+inset*(1-2*t)+pitch*t
      return [x,edge?-.61:h+.18*Math.sin(x*2.1+v),v]
    }
    for(let j=1;j<cross.length;j++)for(let k=-1;k<=cols;k++){
      const a=cross[j-1],b=cross[j]
      f.quad(point(b,k),point(b,k+1),point(a,k+1),point(a,k),0xffffff,77)
    }
  }
}

