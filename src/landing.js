// Понтон у 2-й Мулянской, 17. OSM 1446810502, local X runs along
// the waterfront and Z points towards the river. The rectangles partition
// the scanned outline so seams, buoyancy tanks and foot contact all agree.
export const dockYaw=Math.atan2(.6,.8)
export const dockY=.58
export const pierParts=[
  [-22.66,-16.16,-1.16,2.12],[-16.16,-10.65,-2.88,2.12],
  [-10.65,-10.14,-5.28,2.12],[-10.14,-8.74,-5.28,6.72],
  [-11.65,-7.82,6.72,18.76],[-8.74,0,-5.28,3.67],
  [0,2.12,0,3.67],[2.12,4.43,0,6.54],[4.43,8.54,0,3.44],
  [8.54,12.85,0,15.77],[12.85,14.33,-6.76,15.77],
  [14.33,16.5,-6.76,20.63],[16.5,19.46,4.5,10.04]
]
export const access=[[-5.6,-5.28],[14.65,-6.76]]
export function onMulyanka(p){
  // Ways and areas can start at different vertices of the same ring.
  for(let i=0;i<p.length;i+=2)if(Math.abs(p[i]+5791.6)<.11&&Math.abs(p[i+1]-155.7)<.11)return true
  return false
}
export const toRiver=(u,v)=>[-5771+.8*u-.6*v,147.7+.6*u+.8*v]
export const nearPier=(x,z)=>x>-5801&&x< -5742&&z>121&&z<181
export const onPier=(x,z)=>[(x+5771)*.8+(z-147.7)*.6,(z-147.7)*.8-(x+5771)*.6]
export function landingFloor(x,z,r=0){
  if(!nearPier(x,z))return null
  const [u,v]=onPier(x,z)
  for(const [a,b,c,d] of pierParts)if(u>=a-r&&u<=b+r&&v>=c-r&&v<=d+r)return dockY
  for(const [a,b] of access)if(Math.abs(u-a)<=1.22+r&&v>=b-4.44-r&&v<=b+r)return dockY+.092*(b-v)
  return null
}
export function landingBank(x,z,y){
  const [u,v]=onPier(x,z)
  for(const [a,b] of access){
    const w=Math.max(0,Math.min(1,2.41-Math.abs(u-a)*.87,(v-b+11)/6,(b-v)*.75))
    if(w>0)return y+(.91+.102*(b-v-4.44)-y)*w*w*(3-2*w)
  }
  return y
}
export function mooring(x,z,r){
  if(!nearPier(x,z))return false
  const [u,v]=onPier(x,z)
  return Math.hypot(u-11.38,v-11.9)<2.46+r||Math.abs(u+9.64)<1.31+r&&Math.abs(v-15.6)<1.93+r
}
export function landingLane(c){
  // Existing shore drive (182724571), omitted as an unpaved service way in the
  // street network. Keep it out of through traffic while retaining the trail.
  c.w.push([6,3.54,0,0,[-5786.3,93.7,-5784,103.4,-5800,108.5,-5776.4,127.3,-5730.5,159.4,-5694.7,190.4,-5683.9,206.6,-5661.1,241.2,-5658.1,252,-5642.1,264.2,-5607.5,305.3],-1])
  for(const [u,v] of access)c.w.push([6,2.42,0,0,[...toRiver(u,-14.65),...toRiver(u,v-3.65)],-1])
}
