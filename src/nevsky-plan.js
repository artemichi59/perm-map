export const basin=[-16770.1,-126.25],azimuth=.714
const C=Math.cos(azimuth),S=Math.sin(azimuth)
export const squarePoint=(u,v)=>[basin[0]+C*u-S*v,basin[1]+S*u+C*v]
export const nevskyTile=c=>c.x===-16896&&c.z===-512
export const teterevPool=p=>Math.abs(p[0]+16776.7)<.01&&Math.abs(p[1]+125.8)<.01
export const seating=[-.49,.49,Math.PI-.49,Math.PI+.49]
export const radius=18.72
export function squareObstacle(x,z,r){
  if(x<-16811||x>-16730||z<-163||z>-88)return false
  const dx=x-basin[0],dz=z-basin[1],d=Math.hypot(dx,dz)
  if(d<=6.89+r)return true
  if(Math.abs(d-radius)>2.3+r)return false
  for(const a of seating){
    const p=dx*Math.cos(a+azimuth)+dz*Math.sin(a+azimuth)-radius
    const q=dz*Math.cos(a+azimuth)-dx*Math.sin(a+azimuth)
    if(Math.abs(p)<.46+r&&Math.abs(q)<4.65+r)return true
  }
  return false
}
// Two consecutive map ways share the front rail. Leave the entrance open
// on the central path. The rendered railing follows these same segments.
export function schoolFront(c){
  for(const w of c.w.slice()){
    if(w[0]!==9)continue
    const p=w[4]
    const i=p.findIndex((n,j)=>!(j%2)&&Math.abs(n+16731.2)<.01&&Math.abs(p[j+1]+146)<.01)
    if(i<0)continue
    const rail=points=>{const s=[9,.2,0,0,points,-1];s.faculty=true;c.w.push(s)}
    if(i===0){
      rail([...p.slice(0,2),...squarePoint(-.28,-40.71)])
      rail([...squarePoint(-5.32,-40.8),...p.slice(2,4)])
      w[4]=p.slice(2)
    }else{
      rail(p.slice(i-2,i+2))
      w[4]=p.slice(0,i)
    }
  }
}

export const facultyDoor=[-16721.9,-185.6,.7219]
export function facultySteps(x,z,y,h){
  const [u,v,a]=facultyDoor,C=Math.cos(a),S=Math.sin(a)
  const i=Math.abs(C*(x-u)+S*(z-v)),j=C*(z-v)-S*(x-u)
  if(j<0)return y
  if(i<=5.72&&j<3.441)return Math.max(y,h+.284)
  return i<=6.05&&j<3.792?Math.max(y,h+.131):y
}
