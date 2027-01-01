import './check-visibility'
import './check-shadows'
import {strict as assert} from 'node:assert'
import * as THREE from 'three'
import {cell,nearby,ground,unzip,decodeHeight,initData,foot,along,closest,length} from '../src/geo'
import {StreetIndex,LocalGrid} from '../src/indexing'
import {crossings,passage} from '../src/crossings'
import {RoadTraffic} from '../src/roads'
import {Explorer} from '../src/player'
import {People} from '../src/people'
import {body,touches,personBody,wallAt,drivingBlocked} from '../src/contact'
import {town} from '../src/streets'
import {infrastructure} from '../src/infrastructure'
import {highlights,neighbourhoods} from '../src/places'
import {createPark} from '../src/rides'
import {mesh} from '../src/render'
import {MeshBuilder, BARK} from '../src/mesh'
import {plantGeometry} from '../src/forest'
for(const level of [0,1,2])for(const k of [0,1,2,3,4,5,6,7,18]){
  const g=new MeshBuilder()
  plantGeometry(g,30,10,11,k,12,8,0xaacc88,.439,level)
  const {v,i}=g.data()
  assert.ok(i.every(j=>j<v.length/10)&&v.every(Number.isFinite))
  const code=j=>v[10*j+9]
  const ids=Array.from({length:g.n},(_,j)=>code(j))
  if(!level&&k<6)assert.ok(ids.includes(BARK))
  // All close and intermediate crowns carry a world-space orientation.
  if(level<2)assert.ok(ids.every(c=>c>=256||c===BARK))
  if(level<2&&k!==18)assert.ok(ids.some(c=>c>=65536&&c<131072))
  assert.ok(g.n<=56)
}
import {water as waterShader} from '../src/shaders'
// The ice branch must finish before any wave normal, wake or live reflection.
const ice=waterShader.split('if(frost>.5){')[1]?.split('return;')[0]
assert.ok(ice&&ice.includes('frag=')&&ice.includes('snowDepth'))
assert.doesNotMatch(ice.replace(/\/\/.*$/gm,''),/\b(clock|waves|wake|reflectionMap|hasReflection)\b/)
assert.ok(waterShader.indexOf('return;',waterShader.indexOf('if(frost>.5){'))<waterShader.indexOf('float w=mix(waves'))
const city=unzip(CITY)
initData(CELLS,decodeHeight(HEIGHT),city.br)
import {sites as fuelSites} from '../src/fuel-sites'
import {stationsAt,canopyHeight} from '../src/forecourts'
import {fillingStations} from '../src/fuel'
let islands=0
for(const [,id,,[x,z]] of fuelSites){
  const q=stationsAt(x,z).find(r=>r.x===x&&r.z===z)
  const c=cell(Math.floor(x/512),Math.floor(z/512))
  const idx=new StreetIndex(nearby(x,z,110))
  const g=new MeshBuilder()
  fillingStations(c,g,0)
  assert.ok(g.data()?.v.every(Number.isFinite))
  for(const [j,u] of q.pumps.entries()){
    const X=x+q.c*u,Z=z+q.s*u
    assert.ok(idx.house(X,Z))
    assert.ok(canopyHeight(q)-ground(X,Z)>4.6)
    if(j)assert.ok(u-q.pumps[j-1]>4.79)
    islands++
  }
  if(id===640735061||id===1106833162){
    for(let v=-6;v<=6;v+=.25){
      const X=x-q.s*v,Z=z+q.c*v
      assert.ok(!idx.house(X,Z,1.37))
      assert.ok(!drivingBlocked(idx,body({x:X,y:ground(X,Z),z:Z,a:q.a+Math.PI/2,k:0})))
    }
  }
}
console.log('Checked '+fuelSites.length+' forecourts and '+islands+' pump islands, drove through both sample stations')
const view={camera:new THREE.PerspectiveCamera(),scene:new THREE.Scene(),high:true,season:'summer',light:'day',weather:'clear'}
for(const p of crossings){
  let idx=new StreetIndex(nearby(...p.a,200))
  const deck=passage(...p.a)
  const cell0=cell(...p.a.map(v=>Math.floor(v/512)))
  let g=new MeshBuilder()
  infrastructure(cell0,g,0,idx)
  assert.ok(g.data().v.every(Number.isFinite))
  for(let i=0;i<=100;i++){
    const [x,z]=p.a.map((v,j)=>v+i*(p.b[j]-v)/100)
    assert.ok(passage(x,z)-ground(x,z)>6.7)
    assert.ok(!idx.house(x,z))
    assert.equal(idx.surface(x,z,ground(x,z),true,false),ground(x,z))
    assert.ok(Math.abs(idx.surface(x,z,deck)-deck)<.01)
  }
  for(let j=0;j<2;j++)for(const toe of p.ends[j]){
    const p0=j?p.b:p.a
    let y=ground(...toe)
    for(let i=0;i<=100;i++){
      const [x,z]=toe.map((v,k)=>v+i*(p0[k]-v)/100)
      let Y=idx.surface(x,z,y)
      assert.ok(Math.abs(Y-y)<.22)
      y=Y
    }
    assert.equal(y,deck)
  }
}
console.log('Passages: both elevations and every stair checked')
const divider=new StreetIndex(nearby(-6128,-6061,100))
const mid=divider.closest(-6128,-6061,20,w=>w[0]===17,'walls')
assert.ok(mid&&wallAt(divider,mid.x,mid.z,.21))
assert.ok(!wallAt(divider,-6128,-6061,.9))
assert.ok(!touches(personBody(2,4,2),body({x:2,y:11,z:2,a:0,k:12})))
assert.ok(touches(body({x:1,y:3,z:3,a:1.2,k:3}),body({x:2,y:3,z:2,a:0,k:12})))
function scenario(start,drive,duration,dt,density,culled=false){
  const visible={...view,actor:(x,y,z)=>x>start[0]}
  const traffic=new RoadTraffic(),grid=new LocalGrid()
  const player=new Explorer(grid,view,{traffic},start)
  const idx=grid.get(player.x,player.z)
  const world={items:new Map()}
  for(const c of nearby(player.x,player.z,254)){
    const g=new MeshBuilder()
    const {parked,active}=town(c,g,nearby(c.x+256,c.z+256,504),0,new StreetIndex(nearby(c.x+256,c.z+256,504)))
    world.items.set(c,{level:0,parked,active})
  }
  if(culled)world.parkingRevision=1
  const people=new People(culled?visible:view,world,grid,traffic)
  traffic.park(world,player.x,player.z,null)
  assert.ok(player.switchTo(drive?'drive':'walk'))
  let overlaps=0,between=0,walker=0,stalled=0,frames=0,samples=0
  let closest=Infinity,maxPeds=0,moved=0
  const t0=performance.now()
  for(let t=0;t<duration;t+=dt){
    const {x,z}=player
    const keys={f:!drive&&t<2?1:0,l:0,up:0,down:0}
    player.update(dt,t,keys)
    if(culled&&frames===17)world.parkingRevision++
    traffic.park(world,x,z,player.obstacle)
    if(culled)assert.equal(traffic.parkRevision,world.parkingRevision)
    traffic.update(x,z,t,dt,density,player.obstacle,idx,culled?visible:null)
    people.update(x,z,t,dt,player,{people:1})
    maxPeds=Math.max(people.count,maxPeds)
    const local=[...traffic.cars,...traffic.rail.active.flatMap(r=>r.parts)].filter(c=>Math.hypot(x-c.x,z-c.z)<137)
    for(let k=0;k<local.length;k++){
      const c=local[k]
      if(touches(c,player.obstacle,0))overlaps++
      const dist=Math.hypot(x-c.x,z-c.z)
      closest=Math.min(closest,dist)
      if(c.v>.46)moved++
      if(c.v<.12)stalled++
      samples++
      for(let j=k+1;j<local.length;j++)if((!c.owner||c.owner!==local[j].owner)&&touches(c,local[j],0))between++
      if(traffic.peds.hits(c,0))walker++
    }
    if(traffic.moving.hits(player.obstacle,0)||traffic.parked.hits(player.obstacle,0)||traffic.peds.hits(player.obstacle,0))overlaps++
    frames++
  }
  const cost=(performance.now()-t0)/frames
  console.log(start[0],duration+'s',frames+' frames',Math.round(cost*100)/100+'ms/frame CPU',maxPeds+' people',samples+' vehicle samples',Math.round(100*moved/samples)+'% rolling',{overlaps,between,walker,closest})
  assert.equal(overlaps+between+walker,0)
  assert.ok(samples>200)
  assert.ok(maxPeds>0)
}
scenario([-1713,-3899,2,-1.01,0],true,46,.072,1)
scenario([423,-1210,3,0,0],false,15,.05,.84)
scenario([-6128,-6061,2.5,1.7,0],true,10,.096,1)
scenario([423,-1210,3,0,0],true,12,1/30,1,true)

// Travel with the same velocity, steering and collision integrator as the app.
// Geometric surface probes alone would miss obstacles along a stair flight.
function explorer(pose,mode){
  const t=new RoadTraffic(),p=new Explorer(new LocalGrid(),view,{traffic:t},pose)
  assert.ok(p.switchTo(mode))
  return p
}
function travel(p,u,v,d=.044,fast=false){
  const target=Math.hypot(p.x-u,p.z-v)
  let frames=0
  while(Math.hypot(p.x-u,p.z-v)>.17&&frames++<1.9*target/(d*2.2)+12){
    p.yaw=Math.atan2(u-p.x,p.z-v)
    const y=p.y
    p.update(d,d*frames,{f:1,l:0,up:0,down:0,fast})
    assert.ok(Math.abs(p.y-y)<.47,'No large vertical step')
  }
  assert.ok(Math.hypot(p.x-u,p.z-v)<.18,'Unobstructed walk to '+[u,v])
}
import {roadTube,railTube} from '../src/tunnel-plan'
import {terrainMesh} from '../src/ground'
import {tunnelMeshes} from '../src/tunnels'
{
  const A=new THREE.Vector3(),B=A.clone(),C=A.clone(),hit=A.clone()
  for(const [t,cells,lanes] of [
    [roadTube,[cell(-9,-2)],[-10.37,-7.29,-3.59,3.59,7.29,10.37]],
    [railTube,[cell(1,-5),cell(2,-5)],[-3.76,0]]
  ])for(const level of [0,1]){
    const g=new MeshBuilder()
    for(const c of cells){terrainMesh(c,level,g);tunnelMeshes(c,g,level)}
    const {i,v}=g.data()
    const rays=lanes.map(lane=>{
      const [x,z]=t.point(-4,lane)
      return new THREE.Ray(new THREE.Vector3(x,t.base+1.72,z),new THREE.Vector3(t.C,0,t.S))
    })
    for(let j=0;j<i.length;j+=3){
      A.fromArray(v,i[j]*10);B.fromArray(v,i[j+1]*10);C.fromArray(v,i[j+2]*10)
      if(Math.max(A.y,B.y,C.y)<t.base+1.72||Math.min(A.y,B.y,C.y)>t.base+1.72)continue
      for(const ray of rays)if(ray.intersectTriangle(A,B,C,false,hit))assert.ok(ray.origin.distanceTo(hit)>t.L+8,'Tunnel obstructed at '+hit.toArray())
    }
  }
}
{
  const t=roadTube,dt=.055
  let drives=0,walks=0,routes=0
  for(const sign of [-1,1]){
    const yaw=Math.atan2(sign*t.C,-sign*t.S)
    const from=sign>0?-4:t.L+4,to=sign>0?t.L+6:-6
    for(const v of [-10.37,10.37]){
      const p=explorer([...t.point(from,v),2,yaw,0],'walk')
      travel(p,...t.point(to,v),.044,true)
      walks++
    }
    for(const lane of [3.59,7.29])for(const camMode of [0,1,2]){
      const [x,z]=t.point(from,lane*sign)
      const p=explorer([x,z,2,yaw,0],'drive')
      Object.assign(p,{x,z,y:ground(x,z),yaw,body:yaw,camMode})
      for(let j=0;j<192&&sign*(to-t.along(p.x,p.z))>0;j++){
        p.update(dt,dt*j,{f:1,l:0,up:0,down:0,fast:true})
        assert.ok(Math.abs(p.y-t.base)<.15)
        const u=t.along(p.camera.x,p.camera.z)
        if(u>0&&u<t.L)assert.ok(p.camera.y<t.base+t.roof-.3)
      }
      assert.ok(sign*(to-t.along(p.x,p.z))<=0)
      drives++
    }
  }
  for(const t of [roadTube,railTube]){
    const [x,z]=t.point(4,t===roadTube?5.44:0)
    const p=explorer([x,z,t.base+2-ground(x,z),Math.atan2(t.C,-t.S),0],'fly')
    for(let j=0;j<277&&t.along(p.x,p.z)<t.L+3;j++){
      p.update(dt,dt*j,{f:1,l:0,up:0,down:0})
      assert.ok(Math.abs(p.camera.y-t.base-2)<.04)
    }
    assert.ok(t.along(p.x,p.z)>=t.L+3)
  }
  const r=railTube
  for(const line of railLines().filter(l=>l.train)){
    const [dist,loc]=line.near(...r.point(50,0))
    if(dist>120)continue
    assert.ok(dist<.15)
    let last=null
    for(let d=-130;d<130;d+=.5){
      const q=line.point(loc+d)
      if(last)assert.ok(Math.abs(last.y-q.y)<.05)
      if(Math.abs(d)<49)assert.ok(ground(q.x,q.z)-q.y>7.48)
      last=q
    }
    routes++
  }
  assert.equal(routes,6)
  console.log('Two-level tunnels ·',drives,'drives,',walks,'walks, 2 flights and',routes,'rail routes')
}
let ascents=0
for(const pass of crossings)for(const i of [0,1])for(const toe of pass.ends[i])for(const dt of [.044,.096]){
  const route=[i?pass.b:pass.a,i?pass.a:pass.b,pass.ends[1-i][0]]
  const p=explorer([...toe,2,0,0],'walk')
  for(const step of route)travel(p,...step,dt,dt>.05)
  ascents++
}
console.log(ascents+' complete walks across elevated passages')
const roadPose=[-1713,-3899,2,-1.01,0]
function run(p,n,keys,dt=.096,check=()=>{}){
  for(let j=0;j<n;j++){
    p.update(dt,j*dt,{f:0,l:0,up:0,down:0,...keys})
    check()
  }
}
{
  const p=explorer(roadPose,'drive')
  const begin=p.obstacle
  let crossed=false,stopped=false
  run(p,66,{f:1},.096,()=>{
    const y=passage(p.x,p.z)
    if(y!==null){
      crossed=true
      assert.ok(y-p.y>6.22)
      if(!stopped){
        const foot=explorer([p.x,p.z,1.8,p.yaw,0],'walk')
        assert.ok(foot.y<y-6)
        stopped=true
      }
    }
  })
  assert.ok(crossed&&Math.hypot(begin.x-p.x,begin.z-p.z)>85,'Cleared Луговая')
  run(p,28,{brake:true})
  assert.ok(Math.abs(p.velocity)<.01)
  run(p,9,{f:-1})
  assert.ok(p.velocity<0)
  run(p,1,{f:1})
  assert.ok(p.velocity<=0,'Reverse requires slowing down first')
}
for(const mode of ['drive','walk'])for(const type of ['moving','peds','parked']){
  const p=explorer(roadPose,mode),t=p.mobility.traffic
  const org=p.obstacle
  const u=Math.sin(p.yaw),v=-Math.cos(p.yaw)
  const d=mode==='walk'?7:24
  const x=p.x+u*d,z=p.z+v*d,y=ground(x,z)
  const other=type==='peds'?personBody(x,y,z):body({x,y,z,a:p.yaw-Math.PI*.5+.15,k:0})
  t[type].put(other)
  run(p,93,{f:1,fast:true},.096,()=>assert.ok(!touches(p.obstacle,other,0),mode+' / '+type))
  const gap=Math.hypot(p.x-x,p.z-z)
  assert.ok(gap<org.half+other.half+2.2&&gap>.4,mode+' reaches the obstacle and stops '+type+' '+gap)
}
{
  const p=explorer([-6128,-6061.5,2.6,1.604,0],'drive')
  const idx=p.grid.get(p.x,p.z),w=idx.closest(p.x,p.z,15,w=>w[0]===17,'walls')
  assert.ok(w)
  p.yaw=Math.atan2(w.x-p.x,p.z-w.z)
  p.velocity=31
  run(p,12,{f:1},.096,()=>assert.ok(!drivingBlocked(idx,p.obstacle)))
  assert.equal(p.velocity,0,'Divider stops a fast vehicle')
  const d=idx.closest(p.x,p.z,15,q=>q[0]===17,'walls').d
  assert.ok(d>p.obstacle.half)
}
for(const dt of [1/60,1/20,1/15,.096]){
  const p=explorer(roadPose,'drive'),t=p.mobility.traffic,o=p.obstacle
  const gap=o.half+.31+.13
  const person=t.peds.put(personBody(o.x+o.C*gap,o.y,o.z+o.S*gap))
  run(p,Math.round(1/dt),{touchDrive:true,f:-1,l:.07},dt,()=>assert.ok(!touches(p.obstacle,person,0)))
  assert.ok(p.velocity<-3&&Math.hypot(p.x-o.x,p.z-o.z)>1.6,'Can reverse away from person at bumper')
  run(p,Math.ceil(.43/dt),{touchDrive:true,brake:true},dt)
  assert.equal(p.velocity,0)
  assert.ok(p.recoverCar()&&!p.occupied(p.obstacle,.1)&&Math.hypot(p.x-person.x,p.z-person.z)>3)
  t.peds.clear()
  const car=explorer(roadPose,'drive')
  run(car,Math.round(1.75/dt),{touchDrive:true,f:1},dt)
  assert.ok(car.velocity>9)
  run(car,Math.ceil(.89/dt),{touchDrive:true,brake:true},dt)
  assert.equal(car.velocity,0)
  run(car,Math.ceil(1/dt),{touchDrive:true,f:1},dt)
  run(car,Math.ceil(1.5/dt),{touchDrive:true},dt)
  assert.equal(car.velocity,0,'Letting go brings the car to rest')
}
{
  const p=explorer(roadPose,'drive'),t=p.mobility.traffic,o=p.obstacle
  const people=new People(view,{items:new Map()},p.grid,t)
  const a=personBody(o.x+o.C*4.2,o.y,o.z+o.S*4.2)
  const walker={tag:3,speed:0,id:1,rate:.5,l:5,scale:1}
  const state={u:2,dir:1,cycle:0,rate:0,pause:0,a:0,body:a,passing:0,inRoad:true}
  people.states.set(3,state)
  people.put=()=>{} // No actor buffer is needed for this physics probe.
  const dt=1/15
  for(let j=0;j<32;j++){
    t.peds.clear();t.peds.put(state.body)
    p.update(dt,j*dt,{f:1,l:0,touchDrive:true})
    t.player=p.obstacle
    const {x,z}=state.body
    people.people.clear()
    people.walk(walker,p.grid.get(o.x,o.z),o.x,o.z,o.y,220,j*dt,dt)
    assert.ok(Math.hypot(state.body.x-x,state.body.z-z)<=.24)
    assert.ok(!touches(p.obstacle,state.body,0))
  }
  assert.ok(Math.hypot(p.x-o.x,p.z-o.z)>6.5,'Walker steps clear and the car continues')
}
console.log('Passed assisted stops, low-FPS recovery, pedestrian yielding, reverse, median and all contact scenarios')

for(const open of [false,true]){
  const p=explorer(roadPose,'drive'),t=p.mobility.traffic,idx=p.grid.get(p.x,p.z)
  t.update(p.x,p.z,0,.01,1,p.obstacle,idx)
  const e=t.graph.edges.find(e=>e.w[3]==='улица Спешилова'&&e.l>140&&e.C<0&&Math.hypot(p.x-e.a.x,p.z-e.a.z)<75)
  assert.ok(e)
  const station=(p.x-e.a.x)*e.C+(p.z-e.a.z)*e.S
  const follower=t.spawn(e,station-31,0)
  Object.assign(follower,{off:0,offGoal:0,x:p.x-31*e.C,z:p.z-31*e.S,v:14,cruise:14,num:.5})
  t.cars=[follower];t.moving.clear();t.moving.put(follower)
  if(!open)for(const off of [-3.7,3.7]){
    const q=body({x:follower.x-e.S*off+e.C*22,z:follower.z+e.C*off+e.S*22,y:follower.y,a:e.angle,k:1,v:0})
    t.parked.put(q)
  }
  let closest=100,last=-31,advance=0
  for(let j=0;j<112;j++){
    t.update(p.x,p.z,(j+1)*.086,.086,1,p.obstacle,idx)
    assert.ok(t.cars.includes(follower),'No disappearing vehicles')
    assert.ok(!touches(p.obstacle,follower,.01),'Bumper clearance')
    assert.ok(!t.parked.hits(follower,.01))
    const dist=(follower.x-p.x)*e.C+(follower.z-p.z)*e.S
    closest=Math.min(closest,Math.hypot(follower.x-p.x,follower.z-p.z))
    advance=Math.max(advance,dist-last)
    last=dist
  }
  if(open)assert.ok(last>24&&Math.abs(follower.off)>3,'Use a free lane')
  else{
    assert.ok(follower.v<.05&&last<0&&closest>8&&closest<10,'Queue with room to reverse')
    const X=p.x,Z=p.z
    for(let j=0;j<17;j++){
      p.update(.067,10+j*.067,{f:-1,l:.13,touchDrive:true})
      t.update(p.x,p.z,10+j*.067,.067,1,p.obstacle,idx)
      assert.ok(!touches(follower,p.obstacle,0))
    }
    assert.ok(Math.hypot(X-p.x,Z-p.z)>1.8,'Player can back out in a queue')
  }
  assert.ok(advance<1.45,'No excessive acceleration after stopping')
  console.log(open?'Overtake':'Queued',closest.toFixed(2)+' m closest centre distance')
}

{
  const player=new Explorer(new LocalGrid(),view,{traffic:new RoadTraffic()})
  for(const place of [...highlights,...neighbourhoods]){
    player.visit(place)
    assert.ok(player.pose.every(Number.isFinite)&&Number.isFinite(player.focus.y),place.title)
  }
  const rides=createPark(view,mesh)
  for(const d of [1440,540,120,931,2704])rides(17.5,d)
  view.scene.traverse(o=>{
    if(!o.isMesh)return
    assert.ok(o.geometry.attributes.position.data.array.every(Number.isFinite))
    if(o.isInstancedMesh)assert.ok(o.instanceMatrix.array.every(Number.isFinite))
  })
  console.log('Reached all',highlights.length,'guide stops and',neighbourhoods.length,'neighbourhoods, checked both ride meshes')
}

import {stock,consist,carsFor,deckHeight} from '../src/rail-spec'
import {dzPoint,dzLocal,pierBlocked} from '../src/rail-crossing'
import {railBed,bridgeY} from '../src/geo'
import {railLines,boardLabels} from '../src/railway'
import {tramMesh} from '../src/trams'
import {trainMesh} from '../src/trains'
import {Mobility,Glows} from '../src/mobility'

{
  // Reproduce the user's drive from the university side, in both directions.
  for(const [sign,start,heading] of [[1,-36,2.071],[-1,30,2.071-Math.PI]]){
    const p=explorer([...dzPoint(4.46,start),2.45,heading,.02],'drive')
    let did=false
    run(p,54,{f:1},.096,()=>{
      const [u,v]=dzLocal(p.x,p.z)
      if(Math.abs(v)<5.22){
        did=true
        assert.ok(Math.abs(u)<8.52&&u>-.35,'Use the road opening')
        assert.ok(!pierBlocked(p.x,p.z,1.1))
        assert.ok(railBed(p.x,p.z)-1.84-p.y>5.15)
      }
    })
    assert.ok(did&&dzLocal(p.x,p.z)[1]*sign>12,'Cleared both rail decks '+p.pose)
  }
  const lines=railLines()
  assert.equal(lines.filter(l=>!l.train).length,8)
  assert.equal(lines.filter(l=>l.train).length,8)
  for(const line of lines){
    for(const j of line.bridges)if(j>=0)assert.equal(city.br[j][0],line.train?7:8)
    for(let j=1;j<line.d.length;j++)assert.ok(line.d[j]>line.d[j-1])
    if(line.loop)assert.ok(Math.hypot(line.x[0]-line.x.at(-1),line.z[0]-line.z.at(-1))<.5)
    for(let j=0;j<line.length;j+=5)assert.ok(Number.isFinite(line.point(j).y))
  }
  // All bodies at all detail levels must be renderable, with different
  // topology for the three trams and the shorter illuminated car.
  const counts=new Set()
  for(const tag of Object.keys(stock))for(let q=0;q<3;q++){
    const tram=Number.isFinite(+tag)||tag==='middle'||tag==='reverse'
    const mesh=tram?tramMesh(tag,q,true):trainMesh(tag,q)
    assert.ok(mesh.v.length&&mesh.v.every(Number.isFinite),tag)
    if(!q&&Number.isFinite(+tag))counts.add(mesh.v.length)
  }
  assert.equal(counts.size,4)
  console.log('Drove both ways below the twin railway decks, validated',lines.length,'paths and',Object.keys(stock).length*3,'rail meshes')
}

{
  const world={items:new Map(),water:null}
  const view={camera:new THREE.PerspectiveCamera(59,16/9),scene:new THREE.Scene(),high:true,season:'winter',light:'day',weather:'clear',canvas:{height:720},u:{lampTime:{value:.84},density:{value:.0003}}}
  const glows=new Glows(view),m=new Mobility(view,world,glows)
  const p=new Explorer(new LocalGrid(),view,m)
  for(const train of [false,true]){
    const mode=train?'train':'tram',list=carsFor(train,true)
    p.asyncPose([-2155,-937,2,0,0])
    for(const [i,model] of list.entries()){
      assert.ok(p.switchTo(mode,i?null:model))
      const r=p.ride
      assert.equal(r.model,model)
      assert.equal(r.parts.length,consist[model].length)
      assert.ok(r.board>=0&&boardLabels[r.board])
      for(let j=0;j<3;j++){
        assert.equal(p.camMode,j)
        p.update(.033,j)
        glows.begin();m.update(p.x,p.z,j,.033,p);glows.end()
        assert.ok(p.pose.every(Number.isFinite))
        assert.ok(r.active,'Missing ride '+r.model)
        for(const u of r.parts)assert.ok([...m.batches.entries].some(([k,b])=>String(k).startsWith(u.tag+':')&&b.count>0))
        p.viewToggle()
      }
    }
  }
  assert.ok(m.traffic.rail.runs.some(r=>r.model==='5876'))
  m.traffic.rail.season(false)
  assert.ok(m.traffic.rail.runs.every(r=>r.model!=='5876'))
  console.log('All six choices and three camera positions, seasonal fleet and occupied track bodies passed')
}

function rideTest(dt,duration){
  const traffic=new RoadTraffic(),grid=new LocalGrid(),world={items:new Map()}
  const player=new Explorer(grid,view,{traffic},[-2190,-966.6,2.45,2.034,.1])
  const people=new People(view,world,grid,traffic)
  for(const c of nearby(player.x,player.z,254)){
    const tiles=nearby(c.x+256,c.z+256,504)
    const {parked,active}=town(c,new MeshBuilder(),tiles,0,new StreetIndex(tiles))
    world.items.set(c,{level:0,parked,active})
  }
  assert.ok(player.switchTo('tram','5865'))
  const tr=player.ride
  assert.equal(tr.route,'7')
  const begin=tr.s
  let overlap=0,trainAbove=false,passing=false,crossed=false,opened=false,movedOff=false,segments=0
  for(let t=0;t<duration;t+=dt){
    player.update(dt,t)
    const {x,z}=player.camera
    traffic.park(world,x,z,null)
    traffic.update(x,z,t,dt,1,null,grid.get(x,z))
    people.update(x,z,t,dt,player,{people:1})
    assert.ok(tr.active&&player.pose.every(Number.isFinite))
    assert.ok(!pierBlocked(x,z,.17),'Pier in camera')
    if(tr.at&&tr.door>.99){
      assert.equal(tr.v,0)
      assert.equal(tr.at[1],'Университет')
      opened=true
    }
    if(opened&&tr.v>.1&&!tr.door)movedOff=true
    trainAbove=traffic.rail.active.some(r=>r.train&&r.parts.some(u=>Math.hypot(u.x+2168,u.z+950)<14))
    for(const u of tr.parts){
      const [a,b]=dzLocal(u.x,u.z)
      assert.ok(!pierBlocked(u.x,u.z,u.radius))
      if(Math.abs(b)<5){
        assert.ok(railBed(u.x,u.z)-1.84-u.y>6.14,'Pantograph fits')
        crossed=true
        if(trainAbove)passing=true
      }
      if(traffic.peds.hits(u,0)||traffic.parked.hits(u,0)||traffic.moving.near(u.x,u.z,35,q=>q.owner!==tr&&touches(q,u,0)))overlap++
      segments++
      const d=tr.s-u.offset,h=u.wheelbase*.5
      for(const s of [-1,1]){
        const bogie=tr.line.point(d+s*h)
        assert.ok(Math.hypot(bogie.x-u.x-u.C*s*h,bogie.z-u.z-u.S*s*h)<.14)
      }
    }
  }
  assert.equal(overlap,0)
  assert.ok(crossed&&passing&&tr.s-begin>76)
  if(duration>30)assert.ok(opened&&movedOff,'Doors must close and tram depart')
  console.log('Route 7 ·',segments,'section samples,',Math.round(tr.s-begin),'m, zero overlaps, trains above street traffic')
}
rideTest(.096,35)
rideTest(1/60,11)

import {BodyGrid} from '../src/contact'
import sidings from '../src/sidings'
import {stockOnTrack} from '../src/depot'
import {poseUnit} from '../src/railway'
import {nearestRoad,roadY} from '../src/geo'
const parkedStock=new BodyGrid()
let total=0,maxOffset=0,checks=0
for(const row of sidings){
  const group=stockOnTrack(row)
  for(const u of group.parts){
    assert.ok(!parkedStock.hits(u,.02),'Parked stock collision at '+[row[0],u.x,u.z])
    for(const a of [-1,1]){
      const s=stock[u.tag][2]*a*.5
      const track=nearestRoad(u.x+s*u.C,u.z+s*u.S,1.4,w=>w[0]===(group.train?7:8))
      assert.ok(track,'No track at '+[row[0],u.x,u.z])
      maxOffset=Math.max(maxOffset,track.d)
      assert.ok(Math.abs(roadY(track.w,track.x,track.z)+deckHeight-u.y-s*Math.sin(u.pitch))<.5,'Wheel height '+row[0])
    }
    parkedStock.put(u)
    total++
  }
}
for(const line of railLines()){
  const [len,w,wheelbase]=stock[line.train?'express':'5876']
  const u={half:len*.5+.05,radius:w*.5+.035,wheelbase}
  for(let d=0;d<line.length;d+=3){
    poseUnit(line,d,u)
    assert.ok(!parkedStock.hits(u,.07),'Active line intersects storage at '+[line.id,d,u.x,u.z])
    checks++
  }
}
assert.ok(total>300&&maxOffset<.08)
console.log('Checked',total,'parked bodies on',sidings.length,'storage tracks,',checks,'moving train samples. Max wheelset offset',maxOffset.toFixed(2))

import {waterAt} from '../src/geo'
import {apronX,apronZ,apronAngle,span as gateSpan,crest} from '../src/pools'
import {powerhouse,outflow} from '../src/dam'
{
  const f=new MeshBuilder().frame(apronX,0,apronZ,apronAngle)
  let samples=0
  for(let gate=0;gate<23;gate++){
    for(const d of [-4,0,4])for(let s=4;s<=200;s+=4){
      const [x,,z]=f.point((gate+.5)*gateSpan/23+d,0,s)
      const y=waterAt(x,z)
      assert.equal(y,0)
      assert.ok(ground(x,z)<y,'Buried tailwater at '+[x,z])
      samples++
    }
  }
  assert.equal(waterAt(5800,-12910),18.5)
  const idx=new StreetIndex(nearby(5840,-12728,520))
  for(const c of idx.tiles)for(const w of c.w){
    if(w[5]<0||!crest(city.br[w[5]][5]))continue
    for(let d=0;d<=length(w[4]);d+=3){
      const [x,z]=along(w[4],d)
      assert.equal(roadY(w,x,z),crest(city.br[w[5]][5]))
      if(w[0]!==7)assert.ok(Math.abs(idx.surface(x,z,null,true,w[0]===5)-roadY(w,x,z))<.01)
    }
  }
  for(const level of [0,1,2,3]){
    const g=new MeshBuilder()
    powerhouse(g,null,null,level)
    outflow(g,level)
    const {v,i}=g.data()
    assert.ok(v.every(Number.isFinite)&&i.every(n=>n<v.length/10))
  }
  console.log('Checked both Kama pools, the road and footway, and '+samples+' riverbed samples beneath all 23 bays')
}

import {mainEntry,secondEntry,entryY,entryBlocked} from '../src/bravo-plan'
import {walkBlocked} from '../src/contact'
{
  const idx=new StreetIndex(nearby(-12051,-4380,540))
  for(const site of [mainEntry,secondEntry]){
    const [x,z,a]=site,first=site===mainEntry
    const f=new MeshBuilder().frame(x,entryY(site),z,a-(first?Math.PI/2:0))
    for(const ramp of [false,true]){
      let prev=null
      for(let j=0;j<=60;j++){
        const [u,,v]=ramp?f.point((first?6.4:7.76)+8.5-j*.149,0,1.36):f.point(first?3.14:3.94,0,5-.075*j)
        const h=idx.surface(u,v,prev)
        assert.ok(!walkBlocked(idx,u,v,h),'Blocked shopping entrance at '+[u,v])
        if(prev!==null)assert.ok(Math.abs(h-prev)<.34,'Unexpected drop at '+[u,v,h,prev])
        prev=h
      }
      assert.ok(Math.abs(prev-entryY(site)-.455)<.02)
    }
  }
  const c=cell(-24,-9),lot=town(c,new MeshBuilder(),idx.tiles,0,idx)
  const park=lot.parked.filter(([x,z])=>x> -12124&&x< -11961&&z> -4401&&z< -4358)
  assert.ok(park.length>=15)
  for(const [x,z,a] of park)for(const d of [-2.32,0,2.32]){
    assert.ok(!entryBlocked(x+Math.cos(a)*d,z+Math.sin(a)*d,.93,true),'Car over shopping access at '+[x,z])
  }
  console.log('Two shopping entrances, both ramp profiles and '+park.length+' parking positions passed')
}

import {basin,squarePoint,facultyDoor} from '../src/nevsky-plan'
import {faculty,waterline} from '../src/nevsky'
import {Catalogue} from '../src/search'
import {buildingData} from '../src/buildings'
{
  const catalog=new Catalogue(city)
  for(const q of ['Тетерев','Фонтан Тетерев','сквер имени Александра Невского','Ласьвинская 18','Аэрокосмический факультет ПНИПУ']){
    const p=catalog.search(q,...basin)[0]
    assert.ok(p?.pose&&Math.hypot(p.x-basin[0],p.z-basin[1])<99,'Unexpected search result for '+q)
  }
  const c=cell(-33,-1),idx=new StreetIndex(nearby(...basin,525)),b=c.b.find(b=>b[0]===144385848)
  const model=new MeshBuilder(),[x,z,a]=facultyDoor
  assert.equal(b[1],12)
  const f=model.frame(x,buildingData(b).base,z,a)
  faculty(model,b,buildingData(b),0)
  town(c,model,idx.tiles,0,idx)
  const {v,i}=model.data()
  assert.ok(v.every(Number.isFinite)&&i.every(n=>n<v.length/10))
  assert.ok(v.some((u,k)=>k%10===9&&u%256===78))
  for(let j=0;j<72;j++){
    const [u,w]=squarePoint(6.65*Math.cos(j*.08727),6.65*Math.sin(j*.08727))
    assert.ok(waterline()>ground(u,w)&&walkBlocked(idx,u,w,ground(u,w)))
  }
  let prev=0
  for(let j=0;j<=336;j++){
    const [u,,w]=f.point(0,0,67.7-j*.2),y=idx.surface(u,w)
    assert.ok(!walkBlocked(idx,u,w,y),'Walk to the faculty blocked at '+[u,w])
    if(j)assert.ok(Math.abs(y-prev)<.2)
    prev=y
  }
  assert.ok(Math.abs(f.y+.284-prev)<.001)
  console.log('Checked square and faculty searches, fountain rim and 337 samples to the front door')
}

import {bankPoint,high,landing,terrace,low,slips,toe} from '../src/kama-steps'
import {embankmentModel} from '../src/kirov-bank'
{
  const tiles=nearby(...bankPoint(0,0),511),idx=new StreetIndex(tiles)
  let count=0
  function stairWalk(a,b,i,j,h,H){
    let prev=h
    for(let k=0;k<=600;k++){
      const [x,z]=bankPoint(a+(i-a)*k/600,b+(j-b)*k/600),y=idx.surface(x,z,prev)
      assert.ok(Math.abs(prev-y)<.169,'Drop at '+[a,b,k,y,prev])
      assert.ok(!walkBlocked(idx,x,z,y),'Blocked stair at '+[a,b,k,x,z])
      prev=y;count++
    }
    assert.ok(Math.abs(prev-H)<.014,'Stair ended at '+prev+' instead of '+H)
  }
  for(const s of [-1,1]){
    stairWalk(s*26.1,-18,s*26.1,1.4,high,terrace)
    stairWalk(s*67.5,-18,s*67.5,5.54,high,landing)
    stairWalk(s*67.5,5.54,s*21,5.54,landing,low)
    stairWalk(s*21,5.54,s*21,12,low,low)
    for(const [u,v] of [[s*65,-6],[s*70,-3],[s*50,8],[s*9,3],[s*46,15.71]])assert.ok(wallAt(idx,...bankPoint(u,v),.25))
  }
  for(const s of slips)stairWalk(s,12,s,toe(s)-.215,low,.16)
  for(const level of [0,1,2]){
    const g=new MeshBuilder()
    embankmentModel(g,level)
    const {v,i}=g.data()
    assert.ok(v.every(Number.isFinite)&&i.every(j=>j<v.length/10))
  }
  console.log(count+' steps along the four upper stair routes, two turns and four slipways')
}

import {monumentStair,stoneY} from '../src/memorial-plan'
import {memorialGeometry} from '../src/memorial'
import {entryPoint,gates,landingY,pitches} from '../src/stadium-plan'
import {stadium,sportsCentre,stadiumWall} from '../src/stadium'
{
  const idx=new StreetIndex(nearby(...bankPoint(-150,-97),471)),c=cell(-33,0)
  const catalog=new Catalogue(city)
  for(const q of ['Прикамье стадион','Вечный огонь','Катюша']){
    const match=catalog.search(q,...bankPoint(-150,-71)).find(row=>row.pose&&row.x< -16000)
    assert.ok(match,q+' must open at the memorial or stadium')
  }
  const walls=c.w.filter(w=>w.stadium)
  assert.equal(walls.length,4)
  for(const w of walls)for(let i=2;i<w[4].length;i+=2){
    const [x,z,X,Z]=w[4].slice(i-2,i+2)
    assert.ok(wallAt(idx,(x+X)/2,(z+Z)/2,.26))
  }
  for(const [u,v,a] of gates){
    const g=d=>bankPoint(u-Math.sin(a)*d,v+Math.cos(a)*d)
    const p=explorer([...g(-4),2,0,0],'walk')
    travel(p,...g(4));travel(p,...g(-4))
  }
  for(const [x,z,a,y,len,width] of pitches)for(const s of [-1,1])for(const t of [-1,1]){
    const ang=a-.735,U=width/2*s,V=len/2*t
    assert.ok(Math.abs(ground(x+Math.cos(ang)*U-Math.sin(ang)*V,z+Math.sin(ang)*U+Math.cos(ang)*V)-y)<.005)
  }
  assert.ok(wallAt(idx,...bankPoint(-171,-239),.26))
  for(const [point,top,bottom,h,H] of [
    [v=>bankPoint(monumentStair,v),-13,8,stoneY,low],
    [v=>entryPoint(0,v),1.43,8,landingY,14.4]
  ]){
    let previous=h
    for(let i=0;i<=511;i++){
      const [x,z]=point(top+(bottom-top)*i/511),y=idx.surface(x,z,previous)
      assert.ok(Math.abs(y-previous)<.191&&!walkBlocked(idx,x,z,y),'Blocked or steep step '+[i,x,z,y,previous])
      previous=y
    }
    assert.ok(Math.abs(previous-H)<.01)
    const p=explorer([...point(top),2,0,0],'walk')
    travel(p,...point(bottom));travel(p,...point(top))
  }
  for(const level of [0,1,2]){
    const g=new MeshBuilder()
    memorialGeometry(g,level);stadium(g,level);sportsCentre(g,null,null,level)
    for(const w of walls)stadiumWall(g,w,level)
    const {v,i}=g.data()
    assert.ok(v.every(Number.isFinite)&&i.every(j=>j<v.length/10))
  }
  console.log('Checked memorial search, 1024 stair samples, both stadium gates, walls, pitches and hall')
}

import {bankBlocks} from '../src/river-blocks'
import {northWalk} from '../src/north-bank'
import {shoreLine,shoreStairs,upper,middle} from '../src/north-bank-plan'
{
  const tiles=nearby(...bankPoint(749,0),504),idx=new StreetIndex(tiles)
  const cat=new Catalogue(city)
  for(const number of ['52','54','66','68','68А']){
    const result=cat.search('Кировоградская '+number,...bankPoint(913,-85))
    assert.ok(result.some(p=>p.number===number&&p.pose&&bankBlocks[p.ref]),'Missing address '+number)
  }
  const bank=tiles.flatMap(c=>c.b.filter(b=>bankBlocks[b[0]]))
  assert.equal(bank.length,8)
  assert.deepEqual(bank.find(b=>b[0]===169564274).slice(1,3),[8,1])
  for(const level of [0,1,2]){
    const g=new MeshBuilder()
    for(const b of bank)bankBlocks[b[0]](g,b,buildingData(b),level)
    for(const c of tiles)northWalk(c,g,level)
    const {v,i}=g.data()
    assert.ok(v.every(Number.isFinite)&&i.every(j=>j<v.length/10))
  }
  for(const u of shoreStairs){
    const p=explorer([...bankPoint(u,-16.43),2,0,0],'walk')
    for(const [v,h] of [[10,middle],[20.5,low],[-16.14,upper]]){
      travel(p,...bankPoint(u,v))
      assert.ok(Math.abs(ground(p.x,p.z)-h)<.03)
    }
  }
  for(let j=0;j<=2128;j++){
    const u=456+j/4
    for(const [v,h] of [[10.36,middle],[shoreLine(u)+1,low]]){
      const [x,z]=bankPoint(u,v),y=idx.surface(x,z,h)
      assert.ok(Math.abs(y-h)<.007&&!walkBlocked(idx,x,z,h),'Obstruction on promenade '+[u,v,y])
    }
    assert.ok(wallAt(idx,...bankPoint(u,shoreLine(u)+4.29),.265))
  }
  console.log('Eight riverside buildings, five address views, four complete stair walks and 4258 promenade samples passed')
}

import {quayHeight,quayPoint} from '../src/river-port-plan'
import {kamaArt} from '../src/kama-art'
{
  const catalog=new Catalogue(city)
  const [x,z]=[-167.63,-1764.25]
  for(const q of ['счастье','Счастье не за горами','красные буквы','happiness'])assert.equal(catalog.search(q,x,z)[0].id,'letters')
  const east=catalog.search('счастье сейчас',x,z)[0],west=catalog.search('сейчас',x,z)[0]
  assert.equal(east.id,'nowart')
  assert.ok(east.pose[0]>east.x&&west.pose[0]<west.x)
  const idx=new StreetIndex(nearby(1221,-2354,84))
  for(let u=-29;u<=29;u+=.5){
    for(let v=0;v<11;v+=.5)assert.ok(Math.abs(ground(...quayPoint(u,v))-quayHeight)<.001)
    assert.ok(ground(...quayPoint(u,-4))<0)
    assert.ok(wallAt(idx,...quayPoint(u,-1.17),.26))
    assert.ok(!wallAt(idx,...quayPoint(u,2.1),.26))
  }
  for(let level=0;level<3;level++){
    const g=new MeshBuilder()
    for(const [x,z,make,lod] of kamaArt)if(level<=lod)make(g,x,ground(x,z),z,level)
    const {v,i}=g.data()
    assert.ok(v.every(Number.isFinite)&&i.every(j=>j<v.length/10))
  }
  console.log('Checked both readings of the sculpture, quay access, shore elevation and searches from the bridge')
}
import {gates as campusGates,campusPoint,portico as universityFront,entrance12,columns as campusColumns,crest as monumentSite} from '../src/campus-plan'
{
  const idx=new LocalGrid().get(...monumentSite)
  assert.ok(wallAt(idx,...monumentSite,.27))
  assert.ok(wallAt(idx,...campusPoint(universityFront,campusColumns[2],2.715),.27))
  let routes=0
  for(const a of [...Object.values(campusGates),[...entrance12,56,16.228,[0],4.07],
    [-2517.58,-907.59,-.216,58,3.2,[-1.5],3],
    [-2340.7,-813,1.348,19,5.9,[0],3],
    [-2579.9,-809.4,-.205,5,2,[0],4]]){
    const grid=new LocalGrid().get(a[0],a[1])
    const d=a[4]*.5+1.62
    for(const u of a[5]){
      for(let i=-d;i<d;i+=.075){
        const point=campusPoint(a,u,i)
        assert.ok(!grid.house(...point,.27)&&!wallAt(grid,...point,.27),'Walkable campus passage '+point)
      }
      for(const sign of [1,-1]){
        const p=explorer([...campusPoint(a,u,d*sign),2,0,0],'walk')
        travel(p,...campusPoint(a,u,-d*sign))
        routes++
      }
    }
  }
  const gate=campusGates[48992856]
  assert.ok(idx.house(gate[0],gate[1],.23))
  const p=explorer([...campusPoint(gate,1.61,4.4),2,0,0],'walk')
  travel(p,...campusPoint(universityFront,2.31,26.6))
  travel(p,...campusPoint(universityFront,0,4.31))
  console.log('University entrances:',routes,'walks plus east gate to portico')
}
import {campusModels} from '../src/campus'
{
  const catalog=new Catalogue(city)
  assert.equal(catalog.search('ПГУ корпус 5')[0].ref,624088021)
  assert.equal(catalog.search('Сперанский')[0].title,'М. М. Сперанскому')
  const buildings=new LocalGrid().get(-2522,-909).structures.filter(b=>campusModels[b[0]])
  assert.equal(buildings.length,Object.keys(campusModels).length)
  for(let level=0;level<3;level++){
    const g=new MeshBuilder()
    for(const b of buildings)campusModels[b[0]](g,b,buildingData(b),level)
    const {v,i}=g.data()
    assert.ok(v.every(Number.isFinite)&&i.every(j=>j<v.length/10))
  }
  const g=new MeshBuilder(),f=g.frame(2,0,3,Math.PI/2)
  f.lathe(0,0,0,[[0,3],[1,3]],0,0,8,.333333)
  f.sphere(0,0,0,3,2,1,0,0,12,8)
  const {v}=g.data()
  let maxZ=0
  for(let j=0;j<v.length;j+=10){
    assert.ok(Math.abs(v[j]-2)<=1.001)
    maxZ=Math.max(maxZ,v[j+2])
    assert.ok(Math.abs(Math.hypot(v[j+3],v[j+4],v[j+5])-1)<.001)
  }
  assert.ok(maxZ>5.99)
}
import {dockY,dockYaw,access,toRiver,landingFloor,onMulyanka} from '../src/landing'
import {pontoon} from '../src/pontoons'
{
  let count=0
  for(let z=-1090;z<2308;z+=3.6)for(let x=-6354;x< -5440;x+=3.6){
    const water=waterAt(x,z)
    if(water===null)continue
    assert.equal(water,0)
    assert.ok(ground(x,z)<0,'River bed breaking the water at '+[x,z])
    count++
  }
  assert.ok(count>66500)
  for(const pt of [[-6040,-633],[-5883,758],[-6122,-361]]){
    assert.equal(waterAt(...pt),null)
    assert.ok(ground(...pt)>0)
  }
  const w=cell(-12,0).w.find(w=>w[0]===16&&onMulyanka(w[4]))
  assert.ok(w)
  for(const level of [0,1,2]){
    const g=new MeshBuilder()
    pontoon(g,w,level)
    const {v}=g.data()
    let height=0
    for(let k=0;k<v.length;k+=10){
      assert.ok(Math.hypot(v[k]+5771,v[k+2]-147.7)<28)
      height=Math.max(height,v[k+1])
    }
    assert.ok(height>3.4)
  }
  const catalog=new Catalogue(city)
  assert.equal(catalog.search('Причал на Мулянке')[0].id,'mulyanka')
  const idx=new LocalGrid().get(-5771,147.7)
  for(const [u] of access){
    const end=u>0?18.7:2.55
    const p=explorer([...toRiver(u,-13),2,0,0],'walk')
    travel(p,...toRiver(u,end))
    assert.equal(p.y,dockY)
    travel(p,...toRiver(u,-13))
  }
  for(const [u,v] of [[-9.65,15],[11.45,11.5]])assert.ok(walkBlocked(idx,...toRiver(u,v),dockY))
  const p=explorer([...toRiver(-10,41),1.9,0,0],'boat')
  p.yaw=dockYaw
  for(let j=0;j<112;j++)p.update(.05,.05*j,{f:1,l:0,up:0,down:0})
  assert.ok(Math.hypot(p.x+5771,p.z-147.7)<24&&landingFloor(p.x,p.z,2.2)===null)
  assert.equal(p.velocity,0)
  console.log('Checked',count,'river samples, three islets, both gangways and a boat approaching the landing')
}

import * as kras from '../src/krasavinsky'
import {krasavinskyDeck} from '../src/krasavinsky-deck'
{
  const {point,lane,path,chain,size,grade,axis,guard}=kras
  for(const level of [0,1,2,3]){
    const m=new MeshBuilder()
    krasavinskyDeck(m,[...point(size,-7),...point(0,-8)],level)
    assert.ok(m.n>4000&&m.data().v.every(Number.isFinite))
    assert.ok(m.count/3<[125000,56000,11000,11000][level])
  }
  const grid=new LocalGrid()
  // Traverse both raised paths and all six lanes in their traffic direction.
  for(const t of [-1,1])for(const l of [-3.7,0,3.7,'walk']){
    const walk=l==='walk',start=t<0?size+10:-10,dt=1/30
    const spot=d=>point(d,t*(walk?path(d,t):lane(d)+l))
    const [x,z]=spot(start),a=axis+t*Math.PI/2
    const p=explorer([x,z,19,a,0],walk?'walk':'drive')
    p.x=x;p.z=z;p.y=ground(x,z);p.yaw=a
    for(let j=0;j<15000;j++){
      const d=chain(p.x,p.z)
      if(t<0?d< -9:d>size+9)break
      const [u,v]=spot(d+t*7)
      p.yaw=Math.atan2(u-p.x,p.z-v)
      const y=p.y
      p.update(dt,j*dt,{f:1,l:0,up:0,down:0,fast:true})
      assert.ok(Math.abs(y-p.y)<.11)
    }
    assert.ok(t<0?chain(p.x,p.z)< -9:chain(p.x,p.z)>size+9)
  }
  for(let d=1;d<size;d+=1.91)for(const dir of [-1,1]){
    for(const v of [-1.42,1.38]){
      const [x,z]=point(d,dir*(path(d,dir)+v))
      assert.ok(guard(x,grade(d),z,.25)&&!guard(x,ground(x,z)-3,z,.25))
    }
  }
  for(const [x,z,X,Z] of [[-10476.1,-1515.4,-10531.9,-1504.5],[-10392,-3043.8,-10304.9,-3064.7]]){
    for(let i=0;i<300;i++){
      const u=x+(X-x)*i/300,v=z+(Z-z)*i/300,y=ground(u,v),idx=grid.get(u,v)
      assert.ok(grade(chain(u,v))-2.17-y>5.9)
      assert.ok(!wallAt(idx,u,v,1)&&idx.surface(u,v,y,true,false)<y+.03)
    }
  }
  for(const d of kras.piers.slice(7,14)){
    assert.equal(waterAt(...point(d)),null)
    const [x,z]=point(d+44)
    assert.ok(waterAt(x,z)===0&&!wallAt(grid.get(x,z),x,z,1))
  }
  console.log('Krasavinsky bridge: six drives, two sidewalk walks, both local roads, river piers and railings checked')
}

import {checkDecks} from './check-decks'
checkDecks(city,explorer,travel)

import {lane as forkLane} from '../src/roads'
import {medianNose} from '../src/forks'
{
  const junctions=[[-10219.8,-4924.2],[-12882.6,-3477],[-12577.3,-3669.8],[8046.1,-12581.3]]
  for(const [x,z] of junctions){
   const t=new RoadTraffic(),idx=new StreetIndex(nearby(x,z,460))
   t.init(x,z,0,0)
   const legs=t.graph.edges.filter(e=>Math.hypot(e.b.x-x,e.b.z-z)<4.2)
   assert.equal(legs.length,2)
   if(x===-10219.8){
    const start=t.graph.edges.find(e=>e.w.splitStart&&e.a.joint)
    const sign=medianNose(start.w,idx)
    assert.ok(sign&&!idx.overlaps(sign.x,sign.z,.69))
   }
   for(const e of legs)for(const num of [.1,.9]){
    const d=Math.min(6,e.l-.3)
    t.cars=[];t.density=.001
    const car=t.spawn(e,e.l-d,1)
    car.num=num;car.off=car.offGoal=forkLane(e.w,num)
    car.x=e.a.x+e.C*car.j-e.S*car.off;car.z=e.a.z+e.S*car.j+e.C*car.off
    t.cars=[car]
    let max=0,min=1000
    for(let j=0;j<54;j++){
      const a=car.x,b=car.z
      t.update(x,z,j/30,1/30,.001,null,idx)
      max=Math.max(max,Math.abs((car.x-a)*car.S-(car.z-b)*car.C))
      min=Math.min(min,car.v)
    }
    assert.ok(car.distance>18&&min>10&&max<.02,'four-lane transition at '+x)
   }
  }
  console.log('All sixteen highway fork transitions maintain lane position and speed')
}

import {circuits,overview,circuitKind} from '../src/raceway-index'
import {spot} from '../src/places'
{
  const circuit=w=>w[0]===18||w[0]===19
  let count=0,steps=0
  for(const [x,z] of [[-10300,-4700],[-1100,-3930],[380,8600],[-6030,2200]]){
   const cells=nearby(x,z,510),idx=new StreetIndex(cells)
   const traffic=new RoadTraffic()
   traffic.init(x,z,0,0)
   assert.ok(!traffic.graph.edges.some(e=>circuit(e.w)))
   for(const w of cells.flatMap(c=>c.w).filter(circuit)){
    count++
    const p=w[4]
    for(let d=0;d<length(p);d+=1.5){
     const [u,v,a]=along(p,d)
     assert.ok(idx.closest(u,v,.02,circuit))
     const dy=Math.abs(ground(u+.5*Math.cos(a),v+.5*Math.sin(a))-ground(u,v))/.5
     assert.ok(dy<.34)
     steps++
    }
    const [u,v,angle]=along(p,length(p)*.5)
    const player=explorer([u,v,18,angle+Math.PI*.5,-.54],'drive')
    assert.ok(Math.hypot(u-player.x,v-player.z)<1)
    assert.ok(player.recoverCar()&&idx.closest(player.x,player.z,1,circuit))
   }
  }
  assert.equal(count,Object.keys(circuits).length)
  assert.equal(city.r.filter(([k,p])=>k===3&&circuitKind(p,true)>3).length,Object.keys(overview).length)
  const p=explorer(spot('motopark').pose,'drive')
  for(let i=0;i<110;i++)p.update(1/30,i/30,{f:1,l:0,touchDrive:true})
  assert.ok(p.distance>40&&p.velocity>18)
  console.log('Raceway spawn and recovery on',count,'segments and',steps,'ground samples')
}
