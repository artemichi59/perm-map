import platforms from './tram-platforms'
import {ground,clamp} from './geo'
import {WHITE,STONE,METAL,UP} from './mesh'
import {graph} from './paint'

const stopCode=(x,z)=>Math.round(x*10)+','+Math.round(z*10)
export const isTramStop=(x,z)=>!!platforms[stopCode(x,z)]
// Check the canopy corners, front lip and timetable post. Direction of
// travel follows the OSM track, while shelter fronts face the platform.
export function safeStop(index,x,z,a,roof){
  const s=Math.sin(a),c=Math.cos(a)
  const l=roof?3.53:.48,depth=roof?1.182:.402
  for(let dx of [-l,-l*.5,0,l*.5,l])for(let dz of [-depth,0,depth]){
    const X=x+c*dx-s*dz,Z=z+s*dx+c*dz
    if(index.track(X,Z,ground(X,Z),.065)||index.house(X,Z,.21)||index.water(X,Z)||
      index.overlaps(X,Z,.106,null,w=>w[0]<=3&&w[5]<0))return false
  }
  return true
}
export function placement(index,x,z,sites){
  const tram=platforms[stopCode(x,z)]
  let near=index.closest(x,z,tram?9:31,w=>tram?w[0]===8:w[0]<=3)
  if(!near){
    if(tram)return
    // Terminuses on service loops and pedestrian squares can be distant
    // from through roads. Stay at the mapped platform whenever possible.
    const lane=index.closest(x,z,45,w=>w[0]===4||w[0]===14||w[0]<=3)
    const a=lane?.a||0
    if(safeStop(index,x,z,a,false)&&!index.overlaps(x,z,.55))return {x,z,a,tram:false,roof:false}
    if(!lane)return
    near=lane
  }
  const {a,w}=near,c=Math.cos(a),s=Math.sin(a)
  // A stop_position is on the rail, a platform is next to the rail.
  const [px,pz,bench]=tram?.length?tram:[x,z,0]
  const cross=(pz-near.z)*c-(px-near.x)*s
  const sign=Math.abs(cross)<.23?1:Math.sign(cross)
  const h=a+(sign===1?Math.PI:0)
  const side=tram?Math.max(3.66,Math.abs(cross)):Math.max(w[1]*.5+2.17,Math.abs(cross))
  const shift=clamp((px-near.x)*c+(pz-near.z)*s,-11,11)
  for(const roof of (bench<0?[false]:[true,false])){
    for(const adjust of [0,.85,-.69,1.67,-1.44,2.26])for(const jump of [0,-3.1,3.1,-6.2,6.2]){
      const d=roof?side+adjust:tram?Math.min(3.29,side-.39)+adjust:side+adjust
      if(tram?d<(roof?3.7:2.43):d<w[1]*.5+(roof?1.35:.66))continue
      const u=near.x+(shift+jump)*c-s*d*sign,v=near.z+(shift+jump)*s+c*d*sign
      if(sites.some(p=>Math.hypot(u-p[0],v-p[1])<(roof?6.6:2.09)))continue
      if(!safeStop(index,u,v,h,roof))continue
      return {x:u,z:v,a:h,tram:!!tram,roof,d,bench}
    }
  }
  // Some shared streets have no island between the rail and the live
  // lanes. Put just a flag at the nearest clear kerb. Do not extend
  // a platform back across the lane from that kerb.
  for(const flank of [sign,-sign]){
    const yaw=a+(flank===1?Math.PI:0)
    for(const jump of [0,-4,4,-8,8,-12,12])for(let d=tram?2.57:w[1]*.5+.78;d<=19;d+=.62){
      const u=near.x+(shift+jump)*c-s*d*flank,v=near.z+(shift+jump)*s+c*d*flank
      if(sites.some(p=>Math.hypot(u-p[0],v-p[1])<2.09)||index.overlaps(u,v,.36)||!safeStop(index,u,v,yaw,false))continue
      return {x:u,z:v,a:yaw,tram:!!tram,roof:false,d,bench,kerb:true}
    }
  }
}
export function stopSign(sign,tram){
  sign.cylinder(0,-.24,0,.046,3.48,0x707477,METAL,7)
  sign.box(0,2.83,0,.62,.964,.072,0xb8babc,METAL)
  for(let j of [0,Math.PI])graph(sign.frame(0,0,0,j),0,2.83,.046,.604,.953,tram?44:42)
}
// Low boarding apron with a contrasting, continuous tactile edge. Limit the
// apron to actual clear space beside the track, trimming ends at junctions.
export function apron(g,site,index,level){
  const {x,z,a,d,roof}=site
  const width=Math.min(roof?3.26:1.71,d-1.66),s=Math.sin(a),c=Math.cos(a)
  const front=d-1.66
  let prev
  const extent=roof?9:12
  const corner=(u,v,y)=>{const X=x+c*u-s*v,Z=z+s*u+c*v;return [X,ground(X,Z)+y,Z]}
  for(let i=-extent;i<=extent;i+=1.5){
    const [u,h,v]=corner(i,front-width,.01)
    const [r,t,b]=corner(i,front,.01)
    if(index.house(u,v,.12)||index.overlaps(u,v,.04,null,w=>w[0]<=3)||
       index.track(r,b,t,-.47)||index.track(u,v,h,-.47)){prev=null;continue}
    if(prev!=null){
      const strip=(u,v,y,Y,col,mat)=>g.quad(corner(prev,u,y),corner(i,u,y),corner(i,v,Y),corner(prev,v,Y),col,mat,y===Y?UP:undefined)
      strip(front-width,front,.119,.119,0xafaba1,STONE)
      strip(front,front,.119,-.16,0xd0cabd,STONE)
      strip(front-width,front-width,.119,-.16,0x8d8a7f,STONE)
      if(!level)strip(front-.49,front-.23,.144,.144,0xe8c55e,WHITE)
    }
    prev=i
  }
}
