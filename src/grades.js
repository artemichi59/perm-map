import profiles from './road-lifts.js'

// Only ways meeting a grade-separated crossing carry a profile. Way coordinates
// in the compressed city data are decimetres. The node IDs here survive tiling.
export function wayKey(k,p){
  return [k,p[0],p[1],p.at(-2),p.at(-1),p.length].join(',')
}
export function assignProfile(w){
  if(w[5]<0&&w[0]<=6)w.rise=profiles[1][wayKey(w[0],w[4])]
}
export function gradeControls(bridge){
  return profiles[0][bridge[5]]
}
export function heightAlong(curve,d){
  let lo=0,hi=curve.length/2-1
  if(d<=curve[0])return curve[1]
  if(d>=curve[2*hi])return curve[2*hi+1]
  while(hi-lo>1){
    const m=(hi+lo)>>1
    if(d>curve[2*m])lo=m
    else hi=m
  }
  lo*=2
  return curve[lo+1]+(curve[lo+3]-curve[lo+1])*(d-curve[lo])/(curve[lo+2]-curve[lo])
}
// Project onto the road centre so left and right wheels see the same grade.
export function chainage(p,x,z){
  let s=0,d=0,best=Infinity
  for(let i=2;i<p.length;i+=2){
    const dx=p[i]-p[i-2],dz=p[i+1]-p[i-1],u=x-p[i-2],v=z-p[i-1]
    const l2=dx*dx+dz*dz,l=Math.sqrt(l2)
    if(!l)continue
    const t=Math.max(0,Math.min(1,(dx*u+dz*v)/l2)),b=(dx*t-u)**2+(dz*t-v)**2
    if(b<best){best=b;s=d+t*l}
    d+=l
  }
  return s
}
