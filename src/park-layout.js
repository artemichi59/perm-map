// Centres and envelopes traced from the local park features. The long side
// of the station is the approach to the wheel, across its plane of rotation.
export const wheel={x:1116.4,z:-438.17,yaw:-.462,axle:27.68,radius:21.97,n:24,period:265}
export const swings=[{x:957.2,z:-551.7,r:5.7,h:8.3},{x:1024.55,z:-482.95,r:6.75,h:22.1}]
export const express={x:1040.45,z:-506.1,r:8.21}
export const coaster={x:1088.1,z:-465,yaw:-.54}
export const track=t=>{
  const x=12.9*Math.cos(t),z=4.32*Math.sin(t)
  return [x,2.25-.91*Math.sin(t)+.404*Math.cos(t*3+.2),z]
}
const {x,z,yaw}=wheel
export const parkPads=[
  [x,z,yaw,0,0,26,16.5],[x,z,yaw,0,0,14,29.3],
  ...[...swings,express].map(({x,z,r})=>[x,z,yaw,0,0,2*r+1,2*r+1]),
  [coaster.x,coaster.z,coaster.yaw,0,0,30,12]
]
// Static regions used for contact only. OSM buildings are indexed separately.
export const parkFences=parkPads.map(([x,z,a,,,w,d],i)=>{
  const ca=Math.cos(a),sa=Math.sin(a)
  const p=[]
  for(let j=0;j<(i>=2?18:4);j++){
    const u=i<2?(j<2?-1:1)*w*.46:Math.cos(Math.PI*j/9)*(w-.84)*.5
    const v=i<2?(j%3?1:-1)*d*.45:Math.sin(Math.PI*j/9)*(d-.84)*.5
    p.push(x+u*ca-v*sa,z+u*sa+v*ca)
  }
  return p
})
