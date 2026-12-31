// Covered entrances and links in the Заимка campus. The openings follow
// the mapped pairs of paths through each building.
const fifth=48992856,west=48992861,south=48992859
export const gates={
  [fifth]:[-2266.45,-985.71,-1.879,7.56,5.82,[-1.61,1.61],2.29],
  [west]:[-2750.2,-912.61,1.362,6.75,4.9,[-1.12],2.76],
  [south]:[-2726.5,-798.8,1.367,8.91,5.51,[-.84],3.42]
}
export const entrance12=[-2482.95,-1020.3,-.202]
export const portico=[-2317.76,-974.16,-1.771]
export const crest=[-2289.8,-979.6]
export const columns=[2.83,6.12,9.41,12.7,15.99]
export const eastCampus=c=>c.x===-2560&&c.z===-1024
export const campusTile=c=>(c.x===-2560||c.x===-3072)&&(c.z===-1024||c.z===-1536)
export function local([x,z,a],X,Z){
  const c=Math.cos(a),s=Math.sin(a)
  return [(X-x)*c+(Z-z)*s,(Z-z)*c-(X-x)*s]
}
export function campusPoint([x,z,a],u,v){
  return [x+Math.cos(a)*u-Math.sin(a)*v,z+Math.sin(a)*u+Math.cos(a)*v]
}
export function campusBuilding(b){
  if(b[0]===624088021){
    b[2]=2;b[3]=105
    // Keep the colonnade footprint clear of the recessed entrance wall.
    const p=b[5]
    for(let i=p.length-2;i>=0;i-=2){
      const [u,v]=local(portico,p[i],p[i+1])
      if(v>1.18&&Math.abs(u)<22)p.splice(i,2)
    }
  }
  if(gates[b[0]]||b[0]===48992862||b[0]===624255585)b[4]=0
  if(b[0]===624088031){b[3]=106;b[4]=0}
  if(b[0]===48996623){b[3]=83;b[4]=0}
}
export function campusWay(w){
  const [k,,,,p]=w
  if(k===4&&Math.hypot(p[0]+2481.6,p[1]+1013.4)<.16){
    w[2]&=~4;w.gate=true
  }
  if(k!==9)return
  if(Math.hypot(p[0]+2320,p[1]+1047.9)<.11||Math.hypot(p[0]+2262.5,p[1]+983)<.11)w.university=true
}
// A continuous fence crosses the service lane. Leave room for the barrier arm.
export function campusAccess(c){
  const w=c.w.find(w=>w[0]===9&&Math.hypot(w[4][0]+2725.1,w[4][1]+779.2)<.1)
  if(!w)return
  const [x,z,X,Z,...rest]=w[4],at=x0=>[x0,z+(Z-z)*(x0-x)/(X-x)]
  w[4]=[x,z,...at(-2583)]
  const right=w.slice()
  right[4]=[...at(-2576.83),X,Z,...rest]
  c.w.push(right)
}
const walkways=[[-2517.58,-907.59,-.216,29.3],[-2340.7,-813,1.348,9.6]]
export function campusTreeConflict(x,z,r){
  for(const gate of Object.values(gates)){
    const [u,v]=local(gate,x,z)
    if(Math.abs(u)<.5*gate[3]+r&&Math.abs(v)<.5*gate[4]+r+2.8)return true
  }
  for(const a of walkways){
    const [u,v]=local(a,x,z)
    if(Math.abs(u)<a[3]+r&&Math.abs(v)<2.85+r)return true
  }
  return false
}
export function campusOpening(id,x,z,r,y){
  if(id===624088031||id===48996623)return y===null||y<(id===624088031?19.55:17.1)
  const gate=gates[id]
  if(gate){
    if(y!==null&&y>14.16+(id===south?1.96:id===west?.41:0))return false
    const [along]=local(gate,x,z)
    return gate[5].some(c=>Math.abs(along-c)+r<gate[6]*.5)
  }
  if(id===46462393&&(y===null||y<15.42)){
    const [along]=local(entrance12,x,z)
    return Math.abs(along)+r<2.035
  }
  return false
}
export function campusBarrier(x,z,r){
  if(x< -2730||x> -2240||z< -1066||z> -746)return false
  if(Math.hypot(x-crest[0],z-crest[1])<.61+r)return true
  if(x> -2327&&x< -2288&&Math.abs(z+974)<29){
    const [u,v]=local(portico,x,z)
    if(Math.abs(v-2.715)<1.15+r&&columns.some(a=>Math.hypot(Math.abs(u)-a,v-2.715)<.799+r))return true
  }
  return false
}
export function campusGrade(x,z,y){
  const [u,v]=local(portico,x,z)
  const w=Math.min(1,(33-Math.abs(u))*.073,(v+14)*.1,(25-v)*.071)
  return w<=0?y:y+(12.353-y)*w*w*(3-2*w)
}
