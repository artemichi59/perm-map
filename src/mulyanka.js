import {unzlibSync} from 'fflate'
import {bankGrid} from './mulyanka-plan.js'
import encoded from './mulyanka-field.js'
const {x:X,z:Z,nx,nz,step}=bankGrid
let bank
export const nearRiver=(x,z)=>x>X&&z>Z&&x<X+(nx-1)*step&&z<Z+(nz-1)*step
const clamp=t=>Math.max(0,Math.min(1,t))
export function fromShore(x,z){
  if(!nearRiver(x,z))return 45
  if(!bank){
    const data=Uint8Array.fromBase64?Uint8Array.fromBase64(encoded):Uint8Array.from(atob(encoded),c=>c.charCodeAt(0))
    bank=unzlibSync(data)
  }
  const u=(x-X)/step,v=(z-Z)/step,i=u|0,j=v|0,k=j*nx+i,s=u-i,t=v-j
  const a=bank[k]*(1-s)+bank[k+1]*s,b=bank[k+nx]*(1-s)+bank[k+nx+1]*s
  return (a+(b-a)*t-72)*.25
}
export function bankLevel(x,z,y){
  // Preserve the inland relief, scooping the bed below the fixed pool.
  // Keep the upstream and confluence joins below both surfaces.
  const d=fromShore(x,z)
  if(d>=44)return y
  const w=clamp((44-d)/22)
  const shore=d<=0?-.258+.061*d:Math.max(.038*d-.216,Math.min(.196*d-.258,y))
  const target=shore+(Math.max(y,1.12)-shore)*clamp((d-12)/34)**2
  let bed=y+(target-y)*w*w*(3-2*w)
  if(x< -5878.8&&x> -5887&&z>754.4&&z<761.4){
    const l=Math.hypot((x+5883)*.79,z-757.9)
    bed=Math.max(bed,.51-.25*l)
  }
  return bed
}
export function shorePatch(x,z){
  const d=fromShore(x,z)
  return d> -17.6&&d<23
}

// A narrow silt line follows genuine shoreline segments only. Do not draw
// the straight closing edges of water polygons clipped at a cell boundary.
export function silt(c,ctx){
  ctx.save()
  ctx.lineCap=ctx.lineJoin='round'
  ctx.beginPath()
  for(const [kind,h,p,holes] of c.s)if(kind===1&&h===0)for(const ring of [p,...(holes||[])]){
    for(let i=0,j=ring.length-2;i<ring.length;j=i,i+=2){
      const x=ring[j],z=ring[j+1],u=ring[i],v=ring[i+1]
      if(x===u&&x%512===0||z===v&&z%512===0)continue
      ctx.moveTo(x,z);ctx.lineTo(u,v)
    }
  }
  for(const [w,col] of [[6.85,'rgba(3,2,132,.37)'],[4,'#030284'],[2.71,'#0501ac']]){
    ctx.strokeStyle=col;ctx.lineWidth=w;ctx.stroke()
  }
  ctx.restore()
}
export function riversidePlants(c,level,tree,canGrow,random){
  // Willow scrub and alder on the mapped islands, stopping before the
  // paths and the boat landing. Skip reed clumps outside the near tiles.
  const r=random
  if(c.x===-6144&&c.z===512){
    tree(-5883,758,6,1.44,3.46,0x587133,.141)
    for(const [x,z] of [[-5884.4,757.5],[-5881.24,758.9],[-5882,756.1]])tree(x,z,6,.97,2.167,0x859948,r())
  }
  const step=level===2?12:8
  for(let a=0;a<512;a+=step)for(let b=0;b<512;b+=step){
    const x=c.x+a+r()*step,z=c.z+b+r()*step
    if(x>=c.x+512||z>=c.z+512||!canGrow(x,z))continue
    const d=fromShore(x,z)
    if(d<2.2||d>=29)continue
    const island=x> -6096&&x< -5984&&z> -679&&z< -591
    if(island&&d>5&&r()<.67){
      const h=5+r()*6
      tree(x,z,r()>.45?1:0,h,h*.795,r()<.5?0x729343:0x8ca44a,r())
    }else if(d<10&&r()<.56){
      const h=1.15+r()*1.67
      tree(x,z,6,h,h*2.23,r()<.68?0x728c3e:0x879548,r())
    }
  }
}
