import {ground} from './geo'
import {localCoords} from './precincts'

export const mainEntry=[-12076.2,-4368.1,-.037],secondEntry=[-12020.2,-4371,-.025]
export const entryY=site=>ground(site[0],site[1])+(site===mainEntry?0:.051)
export const nearEntry=(x,z)=>x> -12087&&x< -11999&&z> -4388&&z< -4361
const siteAt=x=>x< -12051?mainEntry:secondEntry
// The raised platforms wrap both corners. Approach steps follow the actual
// tread depths, with an accessible slope running along the wall to the right.
export function entryFloor(x,z,y){
  const site=siteAt(x),[u,v]=localCoords(site,x,z),first=site===mainEntry
  let h=-1
  if(first&&u>=-7.67&&u<=.98&&v>0&&v<3.06)h=.455
  if(!first&&u>=-3.12&&u<0&&v>=0&&v<3.04)h=.455
  function stair(a,b){
    if(b<0||b>4.04)return
    if(Math.abs(a-(first?3.14:3.94))>(first?3.405:3.94))return
    h=Math.max(h,b<3.05?.455:.315-.14*Math.floor((b-3.05)/.34))
  }
  if(first)stair(-v,u)
  else{stair(u,v);stair(-v,-u)}
  const a=first?-v:u,b=first?u:v,start=first?6.4:7.76
  if(a>=start&&a<start+8.2&&Math.abs(b-1.36)<.81)h=.448-(a-start)*.528/8.2
  return h<0?y:Math.max(y,entryY(site)+h)
}
export function entryBlocked(x,z,r,car=false){
  if(!nearEntry(x,z))return false
  const site=siteAt(x),[u,v]=localCoords(site,x,z),first=site===mainEntry
  if(car){
    if(first)return u> -7.61-r&&u<4.02+r&&v<3.04+r&&v> -6.55-r||Math.abs(u-1.36)<.88+r&&v<0&&v> -14.6-r
    return u> -4.05-r&&u<7.92+r&&v<4.05+r&&v> -7.91-r||Math.abs(v-1.36)<.88+r&&u>0&&u<16+r
  }
  const a=first?-v:u,b=first?u:v,start=first?6.4:7.76
  if(a>start&&a<start+8.17&&Math.abs(Math.abs(b-1.36)-.78)<r+.048)return true
  const post=(i,j)=>Math.abs(u-i)<r+.16&&Math.abs(v-j)<r+.16
  return first?post(-6.2,2.68)||post(1.84,2.68)||post(2.68,-.175)||post(2.68,-6.105):
    post(.44,2.68)||post(7.44,2.68)||post(-2.68,-.44)||post(-2.68,-7.44)||post(-2.9,2.87)
}
