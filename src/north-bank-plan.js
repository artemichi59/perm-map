import {bankUV,stepHeight,low} from './kama-steps.js'

// Two long public paths at the north end of the Zakamsk embankment.
// Keep the approach to the fenced yard beyond the east end unchanged.
export const middle=5.92,upper=11.68,shoreStairs=[697.26,918.55]
export const hillSteps=[[1,12],[8.3,12],[15.73,12]],quaySteps=[[.28,10]]
export const northTile=c=>c.z===-512&&(c.x===-16384||c.x===-15872)||c.x===-16384&&c.z===0
export const riverside=(x,z)=>x> -16088&&x< -15555&&z> -426&&z<81
export function shoreLine(u){
  if(u<502)return 20.4+.058*(u-442)
  if(u<543)return 23.88+.0127*(u-502)
  if(u<697.5)return 24.4-.013*(u-543)
  return 22.39-.005*(u-697.5)
}
const fade=t=>t<=0?0:t>=1?1:t*t*(3-2*t)
export const onStairs=(u,w)=>Math.abs(u-697.26)<w||Math.abs(u-918.55)<w
export function northGrade(x,z,y){
  const [u,v]=bankUV(x,z)
  if(u<=428||u>=1023||v<=-32||v>=43)return y
  const amount=fade((u-428)/28)*fade((1023-u)/35)
  const shore=shoreLine(u)
  const high=upper+(middle-upper)*fade((v+16)/23.4)
  const h=v<=13?high:middle+(low-middle)*fade((v-13)/(shore-17.47))
  const top=v<=shore+4.58?h:low-(low+.14)*fade((v-shore-4.58)/8.47)
  const mix=amount*fade((v+32)/16)*fade((43-v)/6)
  if(onStairs(u,1.933)){
    if(v>=-16&&v<=7.4)return stepHeight(v+16,upper,hillSteps,.4)
    if(v>=13&&v<=16.946)return stepHeight(v-13,middle,quaySteps,.34)
  }
  return y+(top-y)*mix
}
export function northTerrain(x,z,y){
  const [u,v]=bankUV(x,z)
  if(u<455||u>989)return y
  if(!onStairs(u,2.62)&&v>12.85&&v<shoreLine(u)-4.55)y=Math.min(y,low+.3)
  if(v>=shoreLine(u)-4.55&&v<shoreLine(u)+5.36)y=Math.min(y,low-.182)
  if(v>=7.5&&v<=12.9)y=Math.min(y,middle-.151)
  if(onStairs(u,2.71)){
    if(v>=-15.51&&v<7.53)return stepHeight(v+16,upper,hillSteps,.4)-.296
    if(v>=13&&v<17.47)return stepHeight(v-13,middle,quaySteps,.34)-.262
  }
  return y
}
export function bankBarrier(x,z,r){
  if(!riverside(x,z))return false
  const [u,v]=bankUV(x,z)
  if(u<456-r||u>988+r||v< -16-r||v>30)return false
  if(Math.abs(v-shoreLine(u)-4.293)<.088+r)return true
  if(v>=-16&&v<=7.43||v>=13&&v<=16.92){
    if(Math.abs(Math.abs(u-697.26)-1.731)<r+.067||Math.abs(Math.abs(u-918.55)-1.731)<r+.067)return true
  }
  if(v>=12.85-r&&v<=shoreLine(u)-4.624+r)return !onStairs(u,2.07-r)
  return (Math.abs(v-12.856)<r+.09||Math.abs(v-7.59)<r+.119)&&!onStairs(u,2.07-r)
}

export function detailedStair(x,z){
  if(x< -15867||x> -15638||z< -347||z> -138)return false
  const [u,v]=bankUV(x,z)
  return onStairs(u,7.65)&&v>=-22&&v<22
}
