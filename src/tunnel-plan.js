// The railway under Монастырская and the road under the freight yard
// have independent lower and upper surfaces. u runs along the bore, v
// across it. Positive v is the driver's right when travelling towards +u.
function axis(x,z,X,Z,extension,half,base,roof){
  const a=Math.atan2(Z-z,X-x),C=Math.cos(a),S=Math.sin(a),L=Math.hypot(X-x,Z-z)+2*extension
  x-=extension*C;z-=extension*S
  return {x,z,a,C,S,L,half,base,roof,
    point:(u,v)=>[x+C*u-S*v,z+S*u+C*v],
    along:(i,j)=>C*(i-x)+S*(j-z),across:(i,j)=>C*(j-z)-S*(i-x)}
}
export const roadTube=axis(-4195.05,-664.7,-4233.15,-597.2,4.74,11.71,5.67,5.25)
export const railTube=axis(950.8,-2119.4,1050.9,-2135,0,5,4.48,6.95)
export const nearRoadTube=(x,z)=>x> -4325&&x< -4070&&z> -765&&z< -453
export const nearRailTube=(x,z)=>x>733&&x<1274&&z> -2235&&z< -2032
export function tubeAt(x,z){
  return nearRoadTube(x,z)?roadTube:nearRailTube(x,z)?railTube:null
}
const unit=x=>Math.max(0,Math.min(1,x))
const ease=x=>{x=unit(x);return x*x*(3-2*x)}
// Follow the bend of each open cutting through the surveyed approach.
function profile(u,nodes){
  for(let i=2;i<nodes.length;i+=2)if(u<=nodes[i]){
    const t=unit((u-nodes[i-2])/(nodes[i]-nodes[i-2]))
    return nodes[i-1]+(nodes[i+1]-nodes[i-1])*t
  }
  return nodes.at(-1)
}
const roadOffsets=[-94,-58,-74,-38,-55,-20,-40,-11,-26,-4.5,-13,-1.12,-4,0,93,0,108,-1.08,126,-3.94,143,-8,160,-16.5,200,-41]
const railOffsets=[-189,-9,-140,-4,-112,-1.8,-77,-1.14,0,-1.8,105,-1.93,121,-1.97,141,-3.25,159,-5.58,182,-9.23,215,-17.98,245,-31,295,-49]
export const axisOffset=(t,u)=>profile(u,t===roadTube?roadOffsets:railOffsets)
const endDistance=(t,u)=>Math.max(-u,u-t.L)
export function tunnelWay(w){
  const p=w[4]
  // Extend the two road centrelines and both pavements to the faces of
  // the 87 m tunnel. Move the adjacent endpoints by the same amount.
  if((w[0]===5||w[0]===2)&&(nearRoadTube(p[0],p[1])||nearRoadTube(p.at(-2),p.at(-1)))){
    const t=roadTube
    // Keep the dog-leg of the west pavement beyond the parapet.
    if(w[0]===5&&p.length>=6&&Math.hypot(p[2]+4176.2,p[3]+669.3)<.2){
      const elbow=t.point(-11.79,-10.91)
      p[2]=elbow[0];p[3]=elbow[1]
    }
    for(const i of [0,p.length-2]){
      const u=t.along(p[i],p[i+1]),v=t.across(p[i],p[i+1])
      if(Math.abs(Math.abs(v)-(w[0]===5?10.3:5.44))>.69||Math.abs(endDistance(t,u)+4.74)>.57)continue
      const [X,Z]=t.point(u<40?0:t.L,Math.sign(v)*(w[0]===5?10.37:5.44))
      p[i]=X;p[i+1]=Z
    }
  }
  if(w[0]===5&&nearRailTube(p[0],p[1])){
    // The corner of the upper pavement skirts the parapet.
    for(const i of [0,p.length-2])if(Math.hypot(p[i]-1047.4,p[i+1]+2141.8)<.17){
      const [x,z]=railTube.point(98.42,-9.84)
      p[i]=x;p[i+1]=z
    }
  }
  if(!(w[2]&4)||p.length!==4)return
  const t=tubeAt(p[0],p[1])
  if(!t||t===roadTube&&w[0]!==2&&w[0]!==5||t===railTube&&w[0]!==7)return
  if([0,2].every(i=>Math.abs(endDistance(t,t.along(p[i],p[i+1])))<5.5&&Math.abs(t.across(p[i],p[i+1]))<t.half))w.tube=t
}
export function portalFence(w){
  const p=w[4]
  if(w[0]!==10)return false
  return Math.hypot(p[0]-1054.3,p[1]+2141.9)<.16||Math.hypot(p[0]-951.1,p[1]+2116.7)<.16||Math.hypot(p[0]-852.4,p[1]+2112.2)<.16||(Math.hypot(p[0]+4250.6,p[1]+588.3)<.25||Math.hypot(p[0]+4173.2,p[1]+666.1)<.25)
}
// Grade approaches down to the lower level only outside the roof.
// The deck must stay in place for the crossing traffic overhead.
export function tunnelGrade(t,x,z,y){
  const u=t.along(x,z),d=endDistance(t,u)
  const road=t===roadTube,len=road?(u<0?70:110):(u<0?166:149)
  if(d>len+3)return y
  const offset=axisOffset(t,u)
  const lateral=Math.abs(t.across(x,z)-offset*(road?ease((d-8)/8):1))
  const w=t.half+(road?.69+ease((d-9)/7)*2.37:1.03)
  if(lateral>w+13)return y
  const rim=t.base+t.roof+(road?2.09:1.16)
  let cap=y+Math.max(0,rim-y)*ease((w+11-lateral)/11)*ease((16-d)/12)
  if(Math.abs(d)<7)cap+=(rim-cap)*ease((7-Math.abs(d))/5.27)*ease((t.half+4-lateral)/3.15)
  if(d<-.001)return cap
  const at=t.base+(y-t.base)*ease((d-4)/(len-4))
  // Meet the inclined road wings edge-to-edge. The steep rail cutting
  // stays hidden behind its walls until the two levels meet again.
  const s=.59+Math.min(10,Math.max(0,d-(road?10:u<0?69:53))*.31)
  let edge=ease((w+s-lateral)/s)
  if(road&&d<16){
    const incline=unit((d-.54)/11.21)
    edge+=incline*(1-edge)*ease((w+9-lateral)/8)*ease((16-d)/5)
  }
  const blend=unit((len+3-d)/3)
  return y+blend*(cap-y+(at-cap)*edge)
}
export function underground(t,x,z,ref){
  if(ref===null||ref>t.base+t.roof+.1)return null
  const u=t.along(x,z)
  if(u<0||u>t.L)return null
  const v=Math.abs(t.across(x,z)-axisOffset(t,u))
  if(v>t.half+.2)return null
  return t.base+(t===roadTube&&v>9.25?.151:0)
}
export function tunnelBarrier(x,y,z,r){
  const t=tubeAt(x,z)
  if(!t)return false
  const u=t.along(x,z),d=endDistance(t,u)
  if(d>10+r)return false
  const v=t.across(x,z)-axisOffset(t,u)
  if(y>t.base+t.roof+.4)return Math.abs(d)<.24+r&&Math.abs(v)<t.half+1
  const side=t===roadTube?t.across(x,z):v
  if(d<9+r&&Math.abs(Math.abs(side)-t.half)<.48+r)return true
  return t===roadTube&&((Math.abs(v)<1.32+r&&d<.68+r)||(Math.abs(Math.abs(side)-9.26)<.11+r&&d<8.21+r))
}
export function tubeTile(c){
  if((c.x===512||c.x===1024)&&c.z===-2560)return railTube
  if(c.x===-4608&&c.z===-1024)return roadTube
  return null
}
export function refineTube(t,x,z){
  const u=t.along(x,z),d=endDistance(t,u)
  return d>=-15&&d<(t===roadTube?95:118)&&Math.abs(t.across(x,z)-axisOffset(t,u))<t.half+17
}
export function insideSeam(t,x,z){
  const u=t.along(x,z)
  return endDistance(t,u)<1&&Math.abs(t.across(x,z)-axisOffset(t,u))<t.half+1
}
// Omit only the vertical step between the upper and lower terrain.
// The solid portal and lining overlap the mesh on each side of the cut.
export function cutTube(t,x,z){
  const u=t.along(x,z)
  return Math.abs(endDistance(t,u))<1.24&&Math.abs(t.across(x,z)-axisOffset(t,u))<t.half+1
}
export function lowerSurface(x,z,y){
  const t=tubeAt(x,z)
  return t?underground(t,x,z,y):null
}
export function roadMouth(x,z,margin){
  if(!nearRoadTube(x,z))return false
  const t=roadTube
  return Math.abs(endDistance(t,t.along(x,z)))<margin&&Math.abs(t.across(x,z))<t.half+1
}
// The exterior camera shortens its arm when the driver enters a tunnel.
export function tunnelCamera(c,x,z,y){
  if(!nearRoadTube(x,z)||y>roadTube.base+2.15)return
  const t=roadTube,u=t.along(x,z),v=t.across(x,z)
  if(endDistance(t,u)>16||Math.abs(v)>t.half+2)return
  const U=t.along(c.x,c.z),D=endDistance(t,U)
  if(D>=8)return
  const side=v<0?-1:1,edge=Math.max(1.65,Math.min(t.half-.43,t.across(c.x,c.z)*side))
  const blend=ease(1-D/8)
  const [X,Z]=t.point(U,edge*side)
  c.x+=(X-c.x)*blend;c.z+=(Z-c.z)*blend
  const target=Math.min(t.base+4.47,c.y)
  c.y=target+(c.y-target)*(1-blend)
  if(c.y>t.base+3.29)c.pitch=Math.max(c.pitch,-.36-(1-blend))
}
