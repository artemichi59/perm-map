// Road and two separately mapped pavements, expressed in a common frame.
// +s towards the right bank, +t to the east side of the bridge.
export const riverDeck=id=>id===167488546||id===167488550||id===224949747
export const axis=Math.atan2(-954,-221.3),span=Math.hypot(954,221.3)
const c=Math.cos(axis),s=Math.sin(axis)
export const deckPoint=(u,t=0)=>[-401.1+u*c-t*s,-1722.1+u*s+t*c]
export const station=(x,z)=>c*(x+401.1)+s*(z+1722.1)
export const offset=(x,z)=>c*(z+1722.1)-s*(x+401.1)
const ease=t=>t<=0?0:t>=1?1:t*t*(3-2*t)
// Flatten the railway cut below the south landing. The 16 m elevation
// source blends the tracks and the approach road into one steep hillside.
export function bank(x,z,y){
  const d=z+1739.47+.266*(x+406)
  if(d>18||d< -32)return y
  const a=(1-ease((Math.abs(x+406)-76)/156))*(1-ease(d>0?(d-6)/12:(-d-7)/25))
  const h=14.35-(x+406)*.003
  return y+a*(h-y)
}
export function deckY(d){
  const t=Math.max(0,Math.min(1,d/span))
  return 24.6+(2.78-24.6)*t+4*7.9*t*(1-t)
}
export function safetyRail(x,y,z,r){
  if(x< -635||x> -388||z< -2681||z> -1718)return false
  const u=station(x,z)
  if(u<0||u>span||Math.abs(y-deckY(u))>1.35)return false
  const t=Math.abs(offset(x,z))
  return Math.abs(t-7.84)<r+.137||Math.abs(t-10.48)<r+.085
}
const spans=[43.25,43.25,43.25,43.25,85.12,127,127,127,85.12,43.25,43.25,43.25,43.25,43.25,43.25]
const k=span/spans.reduce((a,b)=>a+b)
export const supports=[0]
for(const n of spans)supports.push(supports.at(-1)+k*n)
export function riverPier(x,z,r){
  if(x< -636||x> -387||z< -2686||z> -1717)return false
  const a=station(x,z)
  if(Math.abs(offset(x,z))>7.35+r)return false
  return supports.some((v,i)=>i&&i<15&&Math.abs(a-v)<(i>=4&&i<=9?2.57:1.62)+r)
}
