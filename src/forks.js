// At a transition between a four-lane way and two two-lane one-ways,
// OSM has a single graph vertex. The physical lanes never converge to it.
// Survey anchors are the node and the preceding centreline in decimetres.
const joints=[
  [-102198,-49242,-102832,-48605], // Светлогорская
  [-128826,-34770,-127761,-35445],[-125773,-36698,-126000,-36549], // Адмирала Ушакова
  [80461,-125813,80412,-125611] // Первомайская
].map(([x,z,X,Z])=>{
  const l=Math.hypot(x-X,z-Z)
  return {x:x*.1,z:z*.1,c:(x-X)/l,s:(z-Z)/l}
})
export function shapeFork(w){
  if(w[0]!==1||w[2]!==17||w.rise||w[5]>=0||Math.abs(w[1]-7.6)>.01)return
  const p=w[4]
  for(const joint of joints){
    const {x,z,c,s}=joint
    const start=p[0]===x&&p[1]===z
    if(!start&&(p.at(-2)!==x||p.at(-1)!==z))continue
    const t=start?1:-1,X=start?p[2]:p.at(-4),Z=start?p[3]:p.at(-3)
    const run=(X-x)*c+(Z-z)*s,side=((Z-z)*c-(X-x)*s)*t
    if(run<15||side<2.95)continue
    // A quadratic gives a tangent entry and a gradual widening to the next
    // surveyed point, even when one side follows a much longer arc.
    const curve=[],n=Math.min(12,Math.ceil(run/9))
    for(let j=0;j<n;j++){
      const u=j/n,d=u*run
      const v=t*(3.65+u*u*(Math.max(3.65,side)-3.65))
      curve.push([x+d*c-v*s,z+d*s+v*c])
    }
    if(start){w.splitStart=joint;p.splice(0,2,...curve.flat())}
    else{w.splitEnd=joint;p.splice(p.length-2,2,...curve.reverse().flat())}
    w[1]=7.3
  }
}

// Find the first point wide enough for a reflective bollard in the median.
// Use the actual curves on both sides so a nearly parallel pair has none.
export function medianNose(w,index){
  const joint=w.splitStart
  if(!joint)return null
  const {c,s}=joint,p=w[4]
  for(let i=2;i<p.length;i+=2){
    if(Math.hypot(p[i]-joint.x,p[i+1]-joint.z)>66)return null
    const q=index.closest(p[i],p[i+1],16,r=>r.splitEnd===joint)
    if(!q||q.d<9.04)continue
    const x=(p[i]+q.x)*.5,z=(p[i+1]+q.z)*.5
    if(!index.overlaps(x,z,.69))return {x,z,yaw:Math.atan2(s,c)+Math.PI/2}
  }
  return null
}
