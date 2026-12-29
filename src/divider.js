import {ground,length,along,hash,clamp} from './geo'
import {METAL,STONE,LIGHT,tint} from './mesh'

export function pairedLights(w,put){
  const p=w[4],l=length(p)
  for(let d=19;d<l-3;d+=46){
    const [x,z,a]=along(p,d)
    if(Math.hypot(x+1765.5,z+3921.8)<7)continue
    put(x,z,a)
  }
}
function twin(g,x,z,a){
  const f=g.frame(x,ground(x,z),z,a),silver=0x909090
  f.cylinder(0,.5,0,.164,10.73,silver,METAL,7,.071)
  f.cylinder(0,.4,0,.216,.79,0x7f7b77,STONE,7,.196)
  for(const s of [-1,1]){
    f.beam([0,10.78,0],[0,11.56,1.44*s],.061,silver,METAL)
    f.beam([0,11.56,1.44*s],[0,11.79,2.61*s],.066,silver,METAL)
    f.box(0,11.78,2.77*s,.343,.167,.85,0x636567,METAL)
    f.box(0,11.69,2.77*s,.32,.065,.73,0xffe0a1,LIGHT)
  }
}
export function drawDivider(g,w,level){
  const p=w[4],n=p.length-2
  // Continuous footing, tapered skirt and a narrow top. Each cross-section is
  // shared by adjacent blocks so gaps don't appear on bends or hill crests.
  let prev
  const profile=level?[[.43,-.2],[.14,.91],[-.14,.91],[-.43,-.2]]:[[.41,-.21],[.41,.126],[.208,.428],[.132,.913],[-.132,.913],[-.208,.428],[-.41,.126],[-.41,-.21]]
  for(let i=0;i<=n;i+=2){
    const x=p[i],z=p[i+1],j=Math.max(0,i-2),k=Math.min(n,i+2)
    const f=g.frame(x,ground(x,z),z,Math.atan2(p[k+1]-p[j+1],p[k]-p[j]))
    const row=profile.map(([a,b])=>f.point(0,b,a))
    if(prev){
      const c=tint(0xb5ada0,.89+(hash(x,z)%13)*.01)
      for(let m=1;m<row.length;m++){
        const a=prev[m-1],b=row[m-1],d=prev[m],e=row[m]
        g.quad(a,b,e,d,m===row.length/2?0xcec7bb:c,STONE)
        if(level===0)g.beam(b,e,.012,0x6f6b65,STONE,4)
      }
      if(level===0)for(let side of [-1,1])f.box(-.53,.632,side*.186,.064,.059,.037,0x595655,STONE)
    }
    for(let k=1;k<row.length-1&&(i===0||i===n);k++)g.tri(row[0],row[k],row[k+1],0xa6a39b,STONE)
    prev=row
  }
  pairedLights(w,(x,z,a)=>twin(g,x,z,a))
}
