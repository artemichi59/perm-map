import {bankPoint,bankUV} from './kama-steps.js'

// Прикамье. The two buildings on Кировоградская form parts of the
// perimeter. Leave the mapped service gate and the riverfront entrance open.
export const stadiumTile=c=>c.x===-16896&&c.z===0
export const turfY=14.4,practiceY=12.73,courtY=15.1
export const pitches=[[-16601.05,202.4,.018,turfY,104,66],[-16656.3,285.3,.015,practiceY,94,62]]
export const basket=[-16503.95,202.55,.024,courtY]
export const gates=[[-257.02,-279.89,-1.551,5.16],[-179.79,-157.25,.034,7.45]]
export function stadiumProfile(c){
  c.w=c.w.filter(w=>w[0]!==9||![-167430,-166234,-164815,-166952].includes(Math.round(w[4][0]*10)))
  for(const path of [
    [[-229.2,-329.5],[-256.1,-328.8],[-256.97,-282.47]],
    [[-257.07,-277.31],[-259.6,-148.5],[-202.7,-147.9],[-202.32,-154.3],[-187.3,-154],[-187.3,-157.51],[-183.515,-157.38]],
    [[-176.065,-157.12],[-168.8,-156.88],[-168.8,-155.2],[-131.8,-153.3],[-131.7,-147.5],[-30.8,-145.4],[-29.6,-222.7],[-24.8,-222.6],[-24.8,-328.7],[-33.9,-328.8]],
    [[-165.9,-328.2],[-70.9,-325.2]]
  ]){
    const w=[9,.33,0,0,path.flatMap(([u,v])=>bankPoint(u,v)),-1]
    w.stadium=true;c.w.push(w)
  }
}
// The pitch is level. Blend into the surveyed grades before the streets
// around the block. Shorter transitions between fields are under the stands.
const smooth=t=>t<0?0:t>1?1:t*t*(3-2*t)
export function stadiumGrade(x,z,y){
  const [u,v]=bankUV(x,z)
  if(u< -265||u> -23||v< -339||v> -140)return y
  const a=Math.abs(u+120+.018*(v+238.5)),b=Math.abs(v+238.5-.018*(u+120))
  const main=smooth((57-a)/12)*smooth((99-b)/12)
  const side=smooth((45-Math.abs(u+216.6+.015*(v+214)))/10)*smooth((61-Math.abs(v+214))/10)
  const court=smooth((25-Math.abs(u+48+.024*(v+174)))/8)*smooth((33-Math.abs(v+174))/10)
  y+=(practiceY-y)*side
  y+=(courtY-y)*court
  return y+(turfY-y)*main
}
export function stadiumSport(x,z){
  return Math.abs(z-202.4)<.8&&(Math.abs(x+16601)<.8||Math.abs(x+16504)<.8)||Math.hypot(x+16656.3,z-285.3)<.8
}

export const hallFloor=15.63,hallYaw=-.735+Math.PI/2+.0097,landingY=hallFloor+.23
const C=Math.cos(hallYaw),S=Math.sin(hallYaw)
export function entryPoint(u,v){
  return [-16579.4+C*(u+29.8)-S*(v+18.55),126.2+S*(u+29.8)+C*(v+18.55)]
}
export function stadiumStep(x,z,y){
  const u=C*(x+16579.4)+S*(z-126.2)-29.8,v=C*(z-126.2)-S*(x+16579.4)-18.55
  const j=Math.max(0,Math.ceil((v-3.32)/.324))
  return Math.abs(u)<5.635+j*.175&&v>=-.26&&j<=8?Math.max(y,landingY-.16*j):y
}
export function grandstand(x,z,r){
  if(x< -16678||x> -16601||z<175||z>270)return false
  const [u,v]=bankUV(x,z)
  return Math.abs(u+171.22+.018*(v+239.4))<2.9+r&&Math.abs(v+239.4-.018*(u+171.22))<30+r
}
