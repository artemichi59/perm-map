// Metric axes of the central recessed facade, from the 2Б footprint.
// u follows Закамская to the NE, v runs through the building towards the Kama.
export const originX=-16955.45,originZ=445.95,axis=Math.atan2(-28.1,23.9)
const c=Math.cos(axis),s=Math.sin(axis)
export const portalID=93418036,clubID=93417884
export const openings=[[-11.12,4.77],[0,9.24],[11.12,4.77]]
export const estate=(u,v)=>[originX+c*u-s*v,originZ+s*u+c*v]
export const localEstate=(x,z)=>[c*(x-originX)+s*(z-originZ),-s*(x-originX)+c*(z-originZ)]
export function throughPortal(x,z,r=0){
  const [u,v]=localEstate(x,z)
  return v> -r-2&&v<16.7+r&&openings.some(([center,w])=>Math.abs(center-u)+r<w*.5-.14)
}
export function estatePaths(ctx,occ,x,z){
  if(Math.abs(x+256-originX)>520||Math.abs(z+256-originZ)>536)return
  for(const layer of [ctx,occ]){
    layer.save();layer.translate(originX,originZ);layer.rotate(axis)
    const mask=layer===occ
    function slab(u,v,w,d,col){
      layer.fillStyle=mask?'#fff':col
      const gap=mask?1.05:0
      layer.fillRect(u-w/2-gap,v-d/2-gap,w+2*gap,d+2*gap)
    }
    // Two branches enter the portals on either side of a planted strip.
    slab(0,-12.37,5.32,31,'#ac2908')
    for(const side of [-1,1]){
      slab(side*11.12,-12.12,2.55,31,'#4c8304')
      slab(side*5.9,-17,13.53,2.4,'#3c8c09')
    }
    slab(0,-1.74,36.9,5.24,'#458709')
    slab(0,16.49,36.82,4.52,'#6e6910')
    for(const [u,w] of openings)slab(u,7.26,w,15.68,'#884e09')
    slab(206.4,-65.39,3.57,17.45,'#20950b')
    slab(211,-57.64,30,5.64,'#934612')
    layer.restore()
  }
}
export function clearEntrance(x,z){
  if(Math.abs(x-originX)>200||Math.abs(z-originZ)>251)return false
  const [u,v]=localEstate(x,z)
  return Math.abs(u)<16.54&&v> -35&&v<19||Math.abs(u-206.4)<3.7&&v> -81&&v< -51
}
export function clubFence(p){
  if(Math.abs(p[0]+16900)>56||Math.abs(p[1]-225)>51)return false
  const [u,v]=localEstate(p[0],p[1])
  return Math.abs(u-187.27)<.22&&Math.abs(v+100.01)<.22
}
export function clubGate(x,z,r){
  if(Math.abs(x+16872)>8||Math.abs(z-249)>12)return false
  const [u,v]=localEstate(x,z)
  return Math.abs(u-206.4)<1.48-r&&Math.abs(v+61.4)<1.51+r
}
