import {clamp,ground,lerpAngle,waterAt} from './geo'
import {railTube,nearRailTube} from './tunnel-plan'
import {dzLocal,dzPoint} from './rail-crossing'

export function railCamera(p){
  const r=p.ride,u=r.head,train=r.train
  // Prefer the riverbank when boarding, leaving subsequent orbit control
  // with the rider, even as the track curves away from the water.
  let side=-1
  if(train){
    for(const h of [57,123,190]){
      const left=waterAt(u.x+h*u.S,u.z-h*u.C)!=null
      const right=waterAt(u.x-h*u.S,u.z+h*u.C)!=null
      if(left!==right){side=left?1:-1;break}
    }
  }
  p.orbit=p.camMode===1?0:side*(p.camMode===2?1.987:train?2.595:2.54)
  p.pitch=p.camMode===1?-.054:p.camMode===2?(train?-.706:-.512):train?-.209:-.078
  p.targetFov=p.camMode===1?68:p.camMode===2?51:44.5
  p.fov=p.targetFov
  p.camDistance=1
}

export function trackRail(p){
  const r=p.ride,u=r.head,train=r.train
  const cam=p.camera,cab=p.camMode===1,aerial=p.camMode===2
  const yaw=p.yaw
  // Exterior views lose the whole consist behind stone walls here.
  // Show the front of the train through the bore, then restore the orbit.
  const front=train&&nearRailTube(u.x,u.z)?railTube.along(u.x+u.C*u.half,u.z+u.S*u.half):-999
  const inside=front> -6&&front<railTube.L+6&&Math.abs(railTube.across(u.x,u.z))<2
  if(cab||inside){
    const d=u.half+.68
    cam.x=u.x+d*u.C;cam.z=u.z+d*u.S;cam.y=u.y+(train?3.26:2.22)+u.pitch*d
    cam.yaw=yaw+(cab?p.orbit:0);cam.pitch=(cab?p.pitch:-.068)+u.pitch
    cam.focus=0
    return
  }
  const zoom=p.camDistance,freight=r.model==='freight',long=r.model==='5865'
  const aspect=p.view.camera.aspect
  const adapt=clamp((aspect<.98?1.24:1.53)/aspect,1,3.3)
  const span=freight?34.5:train?37:long?19.1:13.45
  const d=(aerial?Math.max(23,r.span*.795):span)*zoom*adapt
  const focus=(freight?-7.8:train?-5.21:long?-3.68:2.87)*Math.min(1,zoom)
  const tail=r.parts.at(-1)
  const x=aerial?(u.x+tail.x)*.5:u.x+Math.sin(yaw)*focus
  const z=aerial?(u.z+tail.z)*.5:u.z-Math.cos(yaw)*focus
  const y=(aerial?(u.y+tail.y)*.5:u.y+u.pitch*focus)+(train?2.47:1.865)
  let angle=yaw+p.orbit
  if(aerial&&r.parts.length>1)angle=lerpAngle(yaw,Math.atan2(u.x-tail.x,tail.z-u.z),.91)+p.orbit
  const dist=d*Math.cos(p.pitch)
  let X=x-Math.sin(angle)*dist,Z=z+Math.cos(angle)*dist,Y=y-d*Math.sin(p.pitch)
  if(!aerial){
    // Keep the camera in the same opening as the tram as it ducks under
    // the railway. A plinth or the girder must never fill the view.
    if(!train&&Math.abs(x+2168)<62&&Math.abs(z+950)<62){
      const [a,b]=dzLocal(X,Z),[j,k]=dzLocal(x,z)
      const distance=b*k<0?0:Math.min(Math.abs(b),Math.abs(k))
      const k0=clamp((16-distance)/10)
      if(k0>0){
        const W=clamp(a,-8.63,8.54)
        ;[X,Z]=dzPoint(a+(W-a)*k0,b)
        Y=Math.min(Y,y+3.49+(1-k0)*16)
      }
    }
    // In narrow streets bring the camera inside the nearest facade.
    const grid=p.grid.get(x,z)
    const n=Math.ceil(dist/1.28)
    for(let i=2;i<=n;i++){
      const f=i/n,xx=x+(X-x)*f,zz=z+(Z-z)*f
      const b=grid.house(xx,zz,.27)
      if(!b||ground(xx,zz)+b[3]*.1<y+(Y-y)*f-.2)continue
      const k=Math.max(.05,(i-1.05)/n)
      X=x+(X-x)*k;Z=z+(Z-z)*k
      Y=Math.max(Y,y+1.08)
      break
    }
  }
  cam.x=X;cam.z=Z;cam.y=Math.max(Y,ground(X,Z)+.764)
  cam.focus=Math.hypot(x-X,z-Z,y-cam.y)
  cam.yaw=Math.atan2(x-X,Z-z);cam.pitch=Math.atan2(y-cam.y,Math.hypot(x-X,z-Z))
}
