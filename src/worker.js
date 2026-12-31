import {initData,cell,nearby,T} from './geo'
import {partition} from './spatial'
import {MeshBuilder} from './mesh'
import {makeGround} from './ground'
import {buildHouse} from './buildings'
import {town} from './streets'
import {StreetIndex} from './indexing'
import {addFacades} from './details'
import {outflow} from './dam'
import {specialSites} from './landmarks'
import {infrastructure} from './infrastructure'
self.onmessage=e=>{
  const task=e.data
  if(task.init){initData(task.cells,task.height,task.bridges);return}
  const {u,v,level,key}=task
  try{
    const c=cell(u,v)
    const local=level===3?[c]:nearby(c.x+256,c.z+256,504)
    const land=new MeshBuilder(1600),water=new MeshBuilder(),plants=new MeshBuilder(3000),solid=new MeshBuilder(6000)
    const ext=level<2&&c.w.some(w=>w.rise||w[5]>=0)?160:100
    const index=level<2?new StreetIndex(local,[c.x-ext,c.z-ext,c.x+T+ext,c.z+T+ext]):null
    const streets=index?town(c,solid,local,level,index):null
    const map=makeGround(c,local,level,land,water,plants,streets,index)
    for(const b of c.b)buildHouse(solid,b,level,index)
    if(level<2)for(const b of c.b)addFacades(solid,b,level,index)
    infrastructure(c,solid,level,index)
    specialSites(c,solid,level)
    if(c.x===5632&&c.z===-12800)outflow(water,level)
    const out={land:land.data(),water:water.data(),plants:plants.data(),solid:solid.data()}
    const send=[]
    for(const o of Object.values(out))if(o){
      o.tree=partition(o,c.x,c.z,o===out.plants)
      send.push(o.v.buffer,o.i.buffer,o.tree.buffer)
    }
    const lights=streets?.lighting||null
    if(map)send.push(map)
    if(lights)send.push(lights)
    self.postMessage({u,v,key,level,map,lights,parked:streets?.parked,active:streets?.active,spots:streets?.spots,...out},send)
  }catch(error){
    self.postMessage({key,level,error:error.message+' '+error.stack})
  }
}
