import {ground,railBed,along,length} from './geo'
import {METAL,STONE,ASPHALT,WHITE} from './mesh'

// Railway above the bend on the way down to the Kama. The maintenance
// walkway shares the railway superstructure. It has no deck on the lane below.
export const shortSpan=1107623223
export function railPortal(g,w,level){
  const p=w[4],l=length(p),[x,z,a]=along(p,l/2),Y=railBed(x,z),f=g.frame(x,Y,z,a)
  const concrete=0xb5ad9f,girder=0x586461,edge=0xd6d2c5
  f.box(0,-.32,.19,l+.68,.49,4.58,concrete,STONE)
  f.box(0,-.079,.16,l+.66,.148,4.14,0x776d62,ASPHALT)
  for(const dir of [-1,1]){
    const end=f.frame(dir*(l/2+.28),0,0,dir<0?Math.PI:0)
    const [X,,Z]=end.point(0,0,0),h=Y-ground(X,Z)+1.05
    end.box(.19,(-h-.77)/2,0,2.02,h-.77,6.43,0x928d80,STONE)
    end.box(.13,-.93,0,2.38,.46,6.92,concrete,STONE)
    end.box(.22,-.46,0,1.34,.83,6.68,0xa49d90,STONE)
    end.box(.12,-h+1.49,0,2.24,1.58,6.62,0x756f67,STONE)
    for(const s of [-1,1]){
      // Splayed return walls retain the ballast shoulders at each abutment.
      const wing=end.frame(.43,0,s*2.94,s*.968)
      wing.quad([0,-h,0],[5.92,-h,0],[5.92,-h+1.7,0],[0,-.43,0],0xaaa498,STONE)
      wing.beam([0,-.43,0],[5.92,-h+1.7,0],.18,edge,STONE,4)
      wing.box(0,(-h-.4)*.5,0,.46,h-.41,.46,edge,STONE)
      if(level)continue
      for(let i=1;i<5;i++){
        const t=i/5
        wing.beam([t*5.92,-h,0],[t*5.92,-.43-t*(h-2.13),0],.024,0x716e65,STONE,4)
      }
      end.box(-.9,-h+2.99,s*2.85,.3,3.48,.42,edge,STONE)
      for(let j=0;j<5;j++)end.box(-.909,-h+1.65+j*.58,s*2.85,.314,.29,.45,0x393f43,METAL)
    }
    f.box(0,-.51,dir*1.34,l,.39,.41,girder,METAL)
    f.box(0,-.14,.19+dir*2.24,l+.75,.36,.22,edge,STONE)
    if(level>1)continue
    const off=.19+dir*2.24
    for(let i=-4;i<=4;i++)f.box(i*l/8,.55,off,.064,1.12,.068,girder,METAL)
    for(const y of [.34,.72,1.08])f.box(0,y,off,l+.1,.053,.063,girder,METAL)
    if(level)continue
    for(let i=-5;i<=5;i++){
      const A=[i*.94-.21,-.303,off+dir*.119],B=[i*.94,-.018,A[2]]
      f.beam(A,B,.084,i%2?0x262e32:0xf2efe5,WHITE,4)
    }
  }
}
