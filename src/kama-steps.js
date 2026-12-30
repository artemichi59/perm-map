import {memorialObstacle,memorialBase,memorialPad,monumentStair,memorialRuns,stoneY,tread} from './memorial-plan.js'
// A common local frame for the Palace of Culture, the terrace and the
// memorial. Positive v goes down to the water. Dimensions in metres.
export const embankment=[-16352,299,-.735]
const C=Math.cos(embankment[2]),S=Math.sin(embankment[2])
export const bankPoint=(u,v)=>[-16352+C*u-S*v,299+S*u+C*v]
export function bankUV(x,z){
  const i=x+16352,j=z-299
  return [C*i+S*j,C*j-S*i]
}
export const bankTile=c=>c.z===0&&(c.x===-16896||c.x===-16384)
export const nearBank=(x,z)=>x> -16643&&x< -16223&&z>142&&z<504
const sat=t=>Math.max(0,Math.min(1,t))
const ramp=t=>sat(t)**2*(3-2*sat(t))
export const rise=.16,pitch=.4,high=12,terrace=10.72,landing=9.12,low=4.32
// The four runs bend around the end piers. Distances to the first nosing
// of each flight, in the direction of descent.
export const centreFlight=[[0,8]],ends=[[2,9],[9.1,9]],returns=[[4,10],[16.7,10],[29.4,10]]
export const slips=[-77,-26,26,77]
export function stepHeight(d,start,flights,width=pitch){
  let n=0
  for(const [a,count] of flights)n+=Math.max(0,Math.min(Math.floor((d-a)/width)+1,count))
  return start-rise*n
}
// The water polygon jogs around both sides of the apron.
export function toe(u){
  if(u< -79.97)return 24.43-.0086*(u+80)
  if(u< -28.57)return 26.33+.0107*(u+80)
  if(u<27.94)return 31.443-.0192*u
  if(u<80.45)return 26.05-.01*u
  return 22.02+.045*(u-80)
}
export function waterStair(k){
  // Allow for two treads below pool level. The 27th riser meets the water.
  const inner=Math.abs(k)<32,span=toe(k)-15.9,depth=span*(inner?.0261:.0317)
  const flights=inner?[[.47,10],[span*.38,10],[span-depth*6,9]]:[[.27,14],[span-depth*12,15]]
  return {depth,flights,len:span+depth*3}
}

// Retain the service lane behind the palace. A flatter paved court gives
// the memorial wall, vehicle and flame a common datum.
export function bankGrade(x,z,y){
  const [u,v]=bankUV(x,z),a=Math.abs(u)
  if(v< -115||v>39||u< -229||u>120)return y
  if(u< -108&&u> -174&&v< -36){
    const w=ramp((u+174)/15)*ramp((-108-u)/16)*ramp((v+115)/18)*ramp((-36-v)/24)
    y+=(12.99-y)*w
  }
  const memorial=v>=-65&&v<=8&&u> -173&&u< -110
  if(v< -46)return memorial?memorialBase(u,v,y,ramp):y
  const e=ramp((u+229)/32)*ramp((120-u)/24)
  if(a<=70&&v>=-13&&v<=8)return low
  if(v>8){
    const t=toe(u),v0=15.9
    let top=low
    if(v>v0)top=low*Math.max(-.11,(t-v)/(t-v0))
    const width=ramp((t+6-v)/5)
    return y+(top-y)*width*e
  }
  const side=ramp((94-a)/24),inland=ramp((v+46)/28)
  if(a>70){
    const shore=ramp((v+13)/21)
    const level=y+(high-y)*side*inland
    const h=level+(low-level)*shore*e
    return memorial?memorialBase(u,v,h,ramp):h
  }
  return y+(high-y)*inland
}
export function riverFloor(x,z,y){
  if(!nearBank(x,z))return y
  const [u,v]=bankUV(x,z),a=Math.abs(u)
  if(memorialPad(u,v))return stepHeight(v+9.62,stoneY,memorialRuns,tread)
  if(a<=70&&v>=-13&&v<=8){
    if(a>=65&&v<3)return stepHeight(v+13,high,ends)
    if(v>=3)return a>=25?stepHeight(70-a,landing,returns):low
    if(v< -9.8){
      if(a>=21.6&&a<=30.6)return stepHeight(v+13,high,centreFlight)
      return high
    }
    return terrace
  }
  if(v>=15.9&&v<=32&&a<81){
    for(const k of slips)if(Math.abs(u-k)<2.15){
      const {flights,depth}=waterStair(k)
      return stepHeight(v-15.9,low,flights,depth)
    }
  }
  return y
}
// The masonry is a real obstruction, including the short side returns.
// Keep both the top and bottom approaches to each stair clear.
export function riverWall(x,z,r){
  if(!nearBank(x,z))return false
  const [u,v]=bankUV(x,z),a=Math.abs(u)
  if(memorialObstacle(u,v,r))return true
  if(Math.abs(v-15.71)<r+.073&&u>=-102-r&&u<=98+r)return !slips.some(k=>Math.abs(k-u)<2.15-r)
  if(a>70.45+r||v>8.49+r||v< -13.33-r)return false
  if(Math.abs(a-70)<r+.235&&v>=-13-r&&v<=8+r)return true
  if(Math.abs(a-65)<r+.235&&v>=-13-r&&v<=3.1+r)return true
  if(Math.abs(v-3)<r+.23&&a<=65+r)return true
  if(Math.abs(v-8)<r+.24&&a>=25.4-r)return true
  if(a<65&&Math.abs(v+9.79)<r+.18&&(a<=21.6+r||a>=30.6-r))return true
  if(v>=-13-r&&v< -9.69+r&&Math.abs(Math.abs(a-26.1)-4.5)<r+.11)return true
  return false
}
export function bankTerrain(x,z,y){
  const [u,v]=bankUV(x,z),a=Math.abs(u)
  // Keep coarse ground triangles under the landing slabs, with a narrow
  // overlap behind the retaining walls.
  if(Math.abs(u-monumentStair)<3.22&&v>=-10.14&&v<6.51)return Math.max(low-.36,y-1.05)
  if(a<=71&&v>=-12.96&&v<=7.87)return low-.19
  if(u>=-104&&u<=100&&v>7.86&&v<34)return Math.min(low-.193,y-.226,low-.21-.52*Math.max(0,v-15.86))
  if(v>14&&v<32&&slips.some(k=>Math.abs(k-u)<2.43))return y-.53
  return y
}
