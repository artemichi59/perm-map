// Along the quay, with +v pointing inland. The survey of the waterline
// follows the rear face of the mooring wall, 3.1 m behind the letters.
export const quayYaw=-.477, quayHeight=2.13
const C=Math.cos(quayYaw),S=Math.sin(quayYaw)
export const quayPoint=(u,v)=>[1221+u*C-v*S,-2354+u*S+v*C]
export const artYaw=-.222, artX=225.6, artZ=-1943, pavilionY=17.91
const A=Math.cos(artYaw),B=Math.sin(artYaw)
const clamp=t=>Math.max(0,Math.min(1,t))
export const artTile=c=>c.x===0&&c.z===-2048
export const quayTile=c=>c.x===1024&&c.z===-2560
export function quayDetail(x,z){
  if(x<1164||x>1278||z< -2396||z> -2312)return false
  const u=(x-1221)*C+(z+2354)*S,v=(z+2354)*C-(x-1221)*S
  return Math.abs(u)<46&&Math.abs(v+3.4)<13.3
}
export const pavilionDetail=(x,z)=>Math.abs(x-227)<18&&Math.abs(z+1925)<18
export function quayGrade(x,z,y){
  const u=(x-1221)*C+(z+2354)*S,v=(z+2354)*C-(x-1221)*S
  const w=clamp((50-Math.abs(u))/18)*clamp((24-v)/12)*clamp((v+26)/9)
  if(!w)return y
  // Keep the bank below water on the river face of the wall.
  const q=quayHeight-3.7*clamp((-v-2.03)/1.37)
  return y+w*((v< -3.4?Math.min(y,q):q)-y)
}
export function artGrade(x,z,y){
  const d=Math.hypot(x-227,z+1925)
  return y+(pavilionY-y)*clamp((9.5-d)/5.44)
}
export function artworkWall(x,z,r){
  if(x>1170&&x<1272&&z> -2386&&z< -2320){
    const u=(x-1221)*C+(z+2354)*S,v=(z+2354)*C-(x-1221)*S
    if(Math.abs(u)<34+r&&Math.abs(v+1.17)<.23+r)return true
    if(Math.abs(u)<10.43+r&&Math.abs(v)<.32+r)return true
    if(Math.abs(Math.abs(u)-12.43)<.28+r&&Math.abs(v)<.33+r)return true
  }
  if(x>215&&x<237&&z> -1951&&z< -1915){
    if(Math.abs((x-artX)*A+(z-artZ)*B)<4.73+r&&Math.abs((z-artZ)*A-(x-artX)*B)<.68+r)return true
    const h=Math.hypot(x-227,z+1925)
    if(Math.abs(h-2.87)<r+.23){
      const angle=Math.atan2(z+1925,x-227)-artYaw
      const delta=angle-Math.round(angle*4/Math.PI)*Math.PI/4
      return Math.hypot(h*Math.cos(delta)-2.87,h*Math.sin(delta))<.23+r
    }
  }
  return false
}
