// Local coordinates. X is along the railway towards Пермь I. The road is
// on the positive side, street tracks on the negative side and path beyond.
export const dz={x:-2168.025,z:-949.85,a:-1.1451}
export const atUniversity=id=>id===25482017||id===188505942
export const onKama=id=>id===26478036||id===167494000
export const dzPiers=[[-10.74,2.61],[10.6,2.47],[-21.86,6.95],[21.86,6.95]]
const c=Math.cos(dz.a),s=Math.sin(dz.a)
export function pierBlocked(x,z,r){
  if(Math.abs(x-dz.x)>24||Math.abs(z-dz.z)>34)return false
  const u=(x-dz.x)*c+(z-dz.z)*s,v=(z-dz.z)*c-(x-dz.x)*s
  return Math.abs(v)<5.16+r&&dzPiers.some(([p,w])=>Math.abs(u-p)<w*.5+r)
}
export function dzLocal(x,z){
  x-=dz.x;z-=dz.z
  return [x*c+z*s,z*c-x*s]
}
export function dzPoint(x,z){return [dz.x+c*x-s*z,dz.z+s*x+c*z]}
