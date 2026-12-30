import {Object3D,Frustum,Matrix4} from 'three'
import {packHorizon} from './horizon'
import {classify,include,ranges} from './spatial'

// Top two levels: 2 km blocks, then 512 m streamed cells. Lower levels are
// compact worker-built quadtrees within each mesh. Each camera traverses its
// own volume: a tree behind the player can still shade or reflect in front.
function group(parent){
  const root=new Object3D()
  root.matrixAutoUpdate=root.matrixWorldAutoUpdate=false
  root.bounds=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity]
  parent.add(root)
  return root
}
export function volume(camera,frustum,m){
  return frustum.setFromProjectionMatrix(m.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)).planes
}
export function inVolume(planes,x,y,z,r){
  for(let i=0;i<6;i++){
    const {normal:n,constant:c}=planes[i]
    if(n.x*x+n.y*y+n.z*z+c< -r)return false
  }
  return true
}
export class Visibility{
  constructor(scene,mesh){
    this.mesh=mesh
    this.pending=new Set()
    this.scene=scene
    this.blocks=new Map()
    this.frustum=new Frustum()
    this.m=new Matrix4()
    this.water=new Set()
  }
  fill(tile,meshes){
    for(const mesh of meshes){
      mesh.frustumCulled=false
      mesh.matrixAutoUpdate=mesh.matrixWorldAutoUpdate=false
      const tree=mesh.geometry.partition
      if(tree.length>9){
        mesh.sourceMaterial=mesh.material
        mesh.material=[mesh.material]
      }
      tile.add(mesh)
      include(tile.bounds,tree)
    }
  }
  add(u,v,meshes,level){
    const key=(u>>2)+','+(v>>2)
    let block=this.blocks.get(key)
    if(!block)this.blocks.set(key,block=group(this.scene))
    const tile=group(block)
    this.fill(tile,meshes)
    for(const mesh of meshes)if(mesh.renderOrder===2)this.water.add(mesh.geometry.partition)
    if(level===3){
      tile.order=(u&3)+4*(v&3)
      this.pending.add(block)
    }
    include(block.bounds,tile.bounds)
    return {tile,key}
  }
  unpack(block){
    if(!block.batch)return
    for(const m of block.batch.children)m.geometry.dispose()
    block.remove(block.batch);block.batch=null
    for(const t of block.children)t.packed=false
  }
  compact(){
    // At most one block per frame, after streaming. Pending tiles stay
    // renderable and selectable throughout the transition.
    for(const block of this.pending){
      this.pending.delete(block)
      const cells=block.children.filter(t=>t.order!=null)
      if(cells.length<3)continue
      this.unpack(block)
      const batch=block.batch=group(block)
      this.fill(batch,packHorizon(cells.sort((a,b)=>a.order-b.order),this.mesh))
      for(const t of cells){
        t.packed=true;t.visible=false
        for(const m of t.children)m.geometry.dispose()
      }
      break
    }
  }
  *pickable(){
    for(const b of this.blocks.values())if(b.visible)
      for(const t of b.children)if(t.visible)
        for(const o of t.children)if(o.visible)yield o
  }
  remove({tile,key}){
    const block=tile.parent
    for(const m of tile.children)this.water.delete(m.geometry.partition)
    if(tile.packed){this.unpack(block);this.pending.add(block)}
    block.remove(tile)
    if(!block.children.length){
      this.pending.delete(block);this.scene.remove(block);this.blocks.delete(key)
    }else{
      block.bounds=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity]
      for(const child of block.children)include(block.bounds,child.bounds)
    }
  }
  nearWater(planes,eye,level){
    for(const b of this.water){
      if(level<b[1]||level>b[4])continue
      const x=Math.max(0,b[0]-eye.x,eye.x-b[3]),z=Math.max(0,b[2]-eye.z,eye.z-b[5])
      if(x*x+z*z<805*805&&classify(planes,b)>=0)return true
    }
    return false
  }
  select(camera){
    const p=volume(camera,this.frustum,this.m)
    for(const block of this.blocks.values()){
      const b=classify(p,block.bounds)
      block.visible=b>=0
      if(b<0)continue
      for(const tile of block.children){
        if(tile.packed)continue
        const mask=b&&classify(p,tile.bounds,0,b)
        tile.visible=mask>=0
        if(mask<0)continue
        for(const obj of tile.children){
          if(!obj.layers.test(camera.layers))continue
          const g=obj.geometry
          obj.visible=obj.sourceMaterial?ranges(p,g.partition,g.groups,mask):classify(p,g.partition,0,mask)>=0
        }
      }
    }
  }
}
