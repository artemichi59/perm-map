import {strict as assert} from 'node:assert'
import {nearby,along,roadY,ground,foot,length,bridgeY,closest} from '../src/geo'
import {chainage} from '../src/grades'
import {StreetIndex} from '../src/indexing'
import {overpass} from '../src/flyovers'
import {MeshBuilder,METAL} from '../src/mesh'

// Check the rail meshes themselves. Merely driving the centreline cannot
// catch a barrier drawn on top of a valid, driveable lane.
function checkBarriers(city){
  let count=0
  for(const [x,z,r] of [[5487,-12770,54],[-10924,-4609,87],[-10535,-1009,40],[-10300,-3681,46]]){
   const tiles=nearby(x,z,470),idx=new StreetIndex(tiles),g=new MeshBuilder()
   g.beam=(a,b,radius,c,m)=>{
    if(m!==METAL||radius<.052)return
    for(let j=0;j<=4;j++){
     const X=a[0]+(b[0]-a[0])*j/4,Y=a[1]+(b[1]-a[1])*j/4,Z=a[2]+(b[2]-a[2])*j/4
     if(Math.hypot(X-x,Z-z)>r)continue
     count++
     const obstruction=idx.at(X,Z,1,'roads',s=>{
       const w=s.w
       if(w[0]>4)return
       const [U,V,D,A,t]=foot(X,Z,s.x,s.z,s.X,s.Z)
       if(t<=0||t>=1||D>w[1]*.5||Math.abs(roadY(w,U,V)-Y)>1.6)return
       const n=w[2]>>3||1,side=((Z-s.z)*(s.X-s.x)-(X-s.x)*(s.Z-s.z))/s.l
       for(let i=0;i<n;i++)if(Math.abs(side-w[1]*((i+.5)/n-.5))<1.135)return true
     })
     assert.ok(!obstruction,'Barrier in travel lane at '+[X,Y,Z])
    }
   }
   for(const w of tiles.flatMap(c=>c.w)){
     if(w[0]>6||!w.rise&&!city.br[w[5]]?.rise||closest(w[4],x,z)[2]>r+14)continue
     overpass(g,w,0,idx,()=>{})
   }
  }
  assert.ok(count>5000)
  return count
}

export function checkDecks(city,explorer,travel){
  const spans=i=>city.br[i][4].map(v=>v*.1)
  const tests=[
    // Northbound and southbound, both levels of the interchanges.
    [9,[-3.7,0,3.7]],[53,[-3.7,0,3.7]],[29,[-3.7,0,3.7]],
    [[...spans(562).slice(0,-2),...spans(564)],[-1.9,1.9]],
    [[...spans(562).slice(0,-2),...spans(563)],[0]],
    [[-10337.2,-3692.3,-10331.1,-3688.1,-10324.7,-3684.9,-10317.4,-3683.7,
      -10308.2,-3683.3,-10295.8,-3684.8,-10287.1,-3686.8,-10274.7,-3691.7,-10246.06,-3706.38],[-1.85,1.85],true],
    [[-10442.8,-1037,-10505.6,-1017.1,-10566.5,-997.5],[-1.9,1.9],true],
    [[-10576,-987.1,-10469,-1017.7],[-1.9,1.9],true],
    [[5484.5,-12713.4,5486,-12722.6,5487,-12733,...spans(84),5482.6,-12794,5480.6,-12800.3,
      5478.6,-12805.5,5475.9,-12810.4,5472.5,-12816],[-1.85,1.85]],
    [[...spans(10),-10976.8,-4585.3],[-1.55,1.55]],
    [[-10971.7,-4579.6,...spans(193)],[-1.55,1.55]],
    [[...spans(10),-10932,-4614,-10951.3,-4607.6,-10966.9,-4603.6,-10973.6,-4602.2,-10988.1,-4600.1],[0]],
    [[-10961.4,-4569,-10957.3,-4574.7,-10953.1,-4579.3,-10945.1,-4586.5,
      -10935.6,-4594.1,...spans(193)],[0]]
  ]
  let drives=0
  for(const [way,lanes,below] of tests)for(const offset of lanes){
    const line=typeof way==='number'?spans(way):way
    const l=length(line),dt=1/30
    const [x,z,a]=along(line,.8,offset)
    const p=explorer([x,z,17,a+Math.PI/2,0],'drive')
    p.x=x;p.z=z;p.y=below?ground(x,z):p.grid.get(x,z).surface(x,z,null,true,false)
    let max=0
    for(let i=0;i<650;i++){
      const d=chainage(line,p.x,p.z)
      if(d>l-.9)break
      const [X,Z]=along(line,d+3.73,offset)
      p.yaw=Math.atan2(X-p.x,p.z-Z)
      const old=p.y
      p.update(dt,i*dt,{f:1,l:0,up:0,down:0,touchDrive:true})
      max=Math.max(max,Math.abs(p.y-old))
    }
    const d=chainage(line,p.x,p.z)
    assert.ok(d>l-.9&&max<.095,'Interrupted drive at '+[p.x,p.z,max])
    if(below)assert.ok(Math.abs(p.y-ground(p.x,p.z))<.05)
    drives++
  }
  const long=spans(543)
  assert.ok(bridgeY(543,...along(long,length(long)*.5))>39.9)
  // From the foot of one stairway, over the street, along the bridge and
  // down the other flight to the road beside Соликамская, 329.
  const path=[[5460.8,-12778.96],[5462.2,-12779.2],[5467.5,-12779.7],[5473.6,-12781.3],[5490.6,-12782.6],[5492.5,-12772.2],[5494.1,-12744.7],[5493.3,-12735],[5498.5,-12713],[5504.7,-12711.6]]
  for(const route of [path,[...path].reverse()]){
    const p=explorer([...route[0],1.6,0,0],'walk')
    for(const [x,z] of route.slice(1))travel(p,x,z)
    assert.ok(Math.abs(p.y-ground(p.x,p.z))<.1)
  }
  console.log('Flyovers:',drives,'drives, two full stair walks and',checkBarriers(city),'railing positions')
}
