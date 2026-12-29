// Municipal forecourts share a metric coordinate system with the architecture,
// vegetation masks and the pedestrian surface. Local +Z looks out at the street.
export const region=[139.497,-1197.387,1.25867],concert=[294.063,-1271.256,1.2536]
export const civicSquares=[
  [...concert,1,54,139,40],
  [...region,-1,34.6,119,69],
  [...region,-77.63,29,40,97],
  [170.42,-1261.2,4.402,0,22.5,52,10],
  [207,-1052,2.831,-7,48.5,82,21],
  [207,-1052,2.831,-52,11,10,53],
]
export function localCoords(site,x,z){
  const a=x-site[0],b=z-site[1],C=Math.cos(site[2]),S=Math.sin(site[2])
  return [C*a+S*b,C*b-S*a]
}
export function civicArea(x,z){
  if(z> -940||z< -1370||x>347||x< -7)return false
  for(const site of civicSquares){
    const [a,b]=localCoords(site,x,z)
    if(Math.abs(a-site[3])<site[5]*.5+1&&Math.abs(b-site[4])<site[6]*.5+1)return true
  }
  return false
}
export function plazaGround(x,z,y){
  if(x<0||x>329||z< -1345||z> -1075)return y
  const [a,b]=localCoords(region,x,z)
  if(b>-.1&&b<=59&&a<=56.5&&a>=-73.8&&!(a> -56.5&&b>53))return Math.max(y,32.16)
  if(a>=-81.4&&a< -73.8&&b>=0&&b<=59&&(b<26||b>39))return Math.max(y,30.461)
  if(a>=-81.4&&a< -73.8&&b>=26&&b<=39)return Math.max(y,32.16-(Math.ceil((-a-73.8)/.4))*.183)
  if(Math.abs(a)<22&&b>=53&&b<60)return Math.max(y,32.16-(Math.ceil((b-53)/.4))*.163)
  const [u,v]=localCoords(concert,x,z)
  if(v>=34&&v<49&&Math.abs(u)<68)return Math.max(y,34.41)
  if(v>=49&&v<59&&Math.abs(u-19)<12.5)return Math.max(y,34.41-Math.ceil((v-49)/.39)*.151)
  if(v>=49&&v<61&&Math.abs(u+51)<7.5)return Math.max(y,34.41-Math.ceil((v-49)/.39)*.17)
  return y
}
