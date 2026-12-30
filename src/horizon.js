// In the outermost ring the land, water and building silhouettes share
// materials. Batch neighbouring cells by material, retaining each cell's
// bounds and index range so a narrow field of view still culls the edges.
import {include} from './spatial'

export function packHorizon(tiles,mesh){
  const parts=new Map(),results=[]
  for(const tile of tiles)for(const m of tile.children){
    const mat=m.sourceMaterial||m.material
    if(!parts.has(mat))parts.set(mat,[])
    parts.get(mat).push(m)
  }
  for(const [material,items] of parts){
    let n=0,k=0
    for(const {geometry:g} of items){n+=g.attributes.position.count;k+=g.index.count}
    const v=new Float32Array(n*10),i=n<65535?new Uint16Array(k):new Uint32Array(k)
    const tree=new Float32Array((1+items.length)*9)
    tree.set([Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity,0,k,tree.length])
    let offset=0,start=0,j=9
    for(const {geometry:g} of items){
      v.set(g.attributes.position.data.array,offset*10)
      const indices=g.index.array
      for(let a=0;a<indices.length;a++)i[start+a]=indices[a]+offset
      tree.set(g.partition.subarray(0,6),j)
      tree[j+6]=start;tree[j+7]=indices.length;tree[j+8]=j+9
      include(tree,g.partition)
      j+=9;start+=indices.length;offset+=g.attributes.position.count
    }
    const merged=mesh({v,i,tree},material,false)
    merged.renderOrder=items[0].renderOrder
    merged.layers.mask=items[0].layers.mask
    results.push(merged)
  }
  return results
}
