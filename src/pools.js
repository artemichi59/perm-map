// Coordinates along the downstream face (u) and away from the spillway (v).
// Both OSM water polygons are correct here. The 16 m DEM blends two pools
// separated by just 60 m, and needs a break in slope at the downstream wall.
export const apronX=5641.4,apronZ=-12711.7,span=Math.hypot(386.6,32.5)
export const apronAngle=Math.atan2(-32.5,386.6)
const C=Math.cos(apronAngle),S=Math.sin(apronAngle)
export const crest=id=>id===80266276?20.65:id===492372144?20.84:
  id===80266278||id===187691511?20.95:0
const sat=v=>Math.min(1,Math.max(0,v))
// Simplified banks below the two wing walls. The intervening reach stays at
// the lower pool, even where the upstream reservoir is just across the road.
const west=[5641.4,-12711.7,5645.7,-12642.2,5647,-12631,5644,-12624,5639,-12621,5620.5,-12620,5623,-12579,5618,-12563,5610,-12538,5601,-12484,5605,-12430]
const east=[6028,-12744.2,6028,-12726,6035,-12698,6037,-12692,6040,-12691,6089,-12700,6154,-12697,6166,-12696,6148,-12677,6147,-12672,6159,-12623,6172,-12595,6214,-12559,6232,-12534,6285,-12513,6340,-12511,6368,-12508,6390,-12496,6418,-12472,6420,-12430]
// Signed distance in metres. In particular the stepped returns of the quay
// must grade at the same rate as the long edges, irrespective of direction.
function edge(p,x,z,sign){
  let dist=1e10,inside=false
  for(let i=2;i<p.length;i+=2){
    const u=p[i-2],v=p[i-1],dx=p[i]-u,dz=p[i+1]-v
    if((z>v)!==(z>v+dz)&&x<u+(z-v)*dx/dz)inside=!inside
    const t=sat(((x-u)*dx+(z-v)*dz)/(dx*dx+dz*dz))
    dist=Math.min(dist,(x-u-t*dx)**2+(z-v-t*dz)**2)
  }
  return Math.sqrt(dist)*(inside?sign:-sign)
}
export function tailwater(x,z,y){
  const u=(x-apronX)*C+(z-apronZ)*S,v=(z-apronZ)*C-(x-apronX)*S
  const outside=Math.max(-u,u-span)
  // Keep the last terrain triangle behind the outlet faces. A road slab
  // and a raised footway span the cut and provide their own collision.
  if(outside<=0&&v>-7&&v<0)return -.44
  if(v<0){
    // Flat rail and traffic decks, easing back into the surveyed approaches.
    const rail=v<-43
    const offset=rail?Math.abs(v+68):Math.abs(v+6)
    const amount=sat((rail?14-offset:19-offset)/7)*sat((47-outside)/39)
    const bed=rail?20.95:20.65
    return y+((outside<0?bed-.46:bed)-y)*amount
  }
  const w=z< -12711.7?-u:edge(west,x,z,1)
  const e=edge(east,x,z,-1)
  const side=Math.max(w,e)
  const bank=Math.min(y,(side-.75)*.48)
  const shore=Math.max(-.44,bank)
  const apron=sat((v-3)/40)
  const top=y+(20.65-y)*sat((45-outside)/40)
  const lip=outside>0?top*(1-apron)*sat((side-.4)/6):0
  const blend=sat((-12422-z)/50)*sat((80-side)/38)
  return y+(Math.max(lip-.44,shore)-y)*blend
}

