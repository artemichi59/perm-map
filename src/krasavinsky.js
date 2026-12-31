// Align the two carriageways and the two separate pedestrian ways of the
// Krasavinsky crossing. Distances run from the left bank towards Zakamsk.
export const crossing=id=>id===24963560||id===30814358||id===500235631||id===626837665
const x0=-10510.55,z0=-1394.3,dx=185.15,dz=-1720.75
export const size=Math.hypot(dx,dz),axis=Math.atan2(dz,dx)
const c=dx/size,s=dz/size
export const point=(u,t=0)=>[x0+u*c-t*s,z0+u*s+t*c]
export const chain=(x,z)=>(x-x0)*c+(z-z0)*s
const lateral=(x,z)=>(z-z0)*c-(x-x0)*s
export const lane=u=>8.079-1.039*u/size
export const path=(u,dir)=>dir<0?17.92-.83*u/size:17.52+.376*u/size
export function grade(u){
  const t=u/size
  return 13.38+2.04*t+41.3*t*(1-t)
}
const ease=t=>t<=0?0:t>=1?1:t*t*(3-2*t)
export const bankZone=(x,z)=>x> -10603&&x< -10227&&(z< -1163&&z> -1426||z< -3083&&z> -3378)
export const bankCell=({x,z})=>x>=-10752&&x<=-10240&&(z===-1536||z===-3072||z===-3584)
export function refine(x,z){
  const u=chain(x,z)
  return (u> -247&&u<43||u>size-43&&u<size+275)&&Math.abs(lateral(x,z))<50
}
// The two local roads run UNDER this viaduct. Bring the fill up to the
// abutment on the land side only, with a short embankment inside the span.
export function ramp(x,z,bed){
  const u=chain(x,z),north=u>size/2,d=north?u-size:-u
  const cross=ease((35-Math.abs(lateral(x,z)))/14)
  if(!cross)return bed
  const r=north?250:219
  const slope=1-ease((d-r*.35)/(r*.65))
  const y=grade(u)-.039
  return bed+cross*ease((d+25)/22)*slope*Math.max(0,y-bed)
}
// Eight long river bays, shorter land spans either side. Keep supports
// out of both cross streets and the smaller service lane at 284 m.
export const piers=[46,89,146,186,226,266,308,432,556,680,804,928,1052,1176,1300,1343,1386,1429,1472,1515,1558,1601,1643,1712]
export const nearSpan=(x,z)=>x> -10537&&x< -10300&&z> -3127&&z< -1383
export function footing(x,z,r){
  if(!nearSpan(x,z))return false
  const u=chain(x,z),t=Math.abs(lateral(x,z))
  if(t>16+r)return false
  for(let i=0;i<piers.length;i++){
    const d=piers[i]
    if(Math.abs(u-d)>r+3)continue
    if(i>=6&&i<=14)return t<13.65+r
    if(Math.abs(u-d)<1.36+r&&Math.abs(t-9)<5.85+r)return true
  }
  return false
}
export function guard(x,y,z,r){
  if(!nearSpan(x,z))return false
  const u=chain(x,z)
  if(u<0||u>size||Math.abs(y-grade(u))>1.6)return false
  const t=lateral(x,z),v=Math.abs(t),w=path(u,t)
  return Math.abs(v-.78)<.16+r||Math.abs(v-w+1.42)<.16+r||Math.abs(v-w-1.38)<.084+r
}
export function floor(x,z,ref,walk){
  const u=chain(x,z)
  const t=lateral(x,z),w=path(u,t),v=Math.abs(t)
  if(u<0||u>size){
    const d=Math.max(-u,u-size)
    return walk&&d<7.5&&Math.abs(v-w)<1.48?grade(u)+.192-d*.029:null
  }
  if(v<.31||v>w+(walk?1.45:-1.26))return null
  const y=grade(u)+(walk&&v>w-1.55?.192:0)
  return ref===null||ref>y-1.65?y:null
}
// The mapped median fence follows a single line across the river. Its
// bridge portion is the deck barrier, not a second fence at water level.
export function bankFence(w){
  const p=w[4]
  if(w[0]!==9||p.length!==4||Math.abs(lateral(p[0],p[1]))>1.6||Math.abs(lateral(p[2],p[3]))>1.6)return true
  const a=chain(p[0],p[1]),b=chain(p[2],p[3])
  if(a>size&&b>size||a<0&&b<0)return true
  if(a>size){p.splice(2,2,...point(size));return true}
  if(b<0){p.splice(0,2,...point(0));return true}
  return false
}
export function deckLights(c,spots){
  if(c.x!==-10752||c.z< -3584||c.z> -1536)return
  for(let u=12;u<size;u+=43)for(const t of [-1,1]){
    const [x,z]=point(u,t*(path(u,t)-4.06))
    if(z>=c.z&&z<c.z+512)spots.push([x,grade(u)+11.63,z,0])
  }
}
